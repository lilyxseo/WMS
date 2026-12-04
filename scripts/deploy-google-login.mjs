import {readFile} from 'node:fs/promises';

const { SUPABASE_PROJECT_REF: project, SUPABASE_ACCESS_TOKEN: token,
  WMS_GOOGLE_LOGIN_CLIENT_ID: clientId, WMS_GOOGLE_LOGIN_CLIENT_SECRET: clientSecret } = process.env;
if (!project || !token) throw new Error('Supabase management configuration is missing.');
if (Boolean(clientId) !== Boolean(clientSecret)) throw new Error('Set both Google login secrets together.');

const base = `https://api.supabase.com/v1/projects/${project}`;
const hook = 'pg-functions://postgres/public/wms_before_user_created';
const origins = ['https://gotoliving.app', 'https://www.gotoliving.app'];
const redirects = origins.map(origin => `${origin}/?login=google`);
async function manage(path, method = 'GET', body) {
  const response = await fetch(base + path, {
    method, headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
    ...(body ? {body: JSON.stringify(body)} : {}), signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Supabase ${method} ${path} returned HTTP ${response.status}.`);
  return response.status === 204 ? null : response.json();
}

const config = await manage('/config/auth');
if (config.hook_before_user_created_enabled && config.hook_before_user_created_uri !== hook) {
  throw new Error('An existing before-user-created hook must be reviewed before enabling Google login.');
}
if (!clientId && !config.external_google_enabled) {
  throw new Error('Google login is disabled. Configure WMS_GOOGLE_LOGIN_CLIENT_ID and WMS_GOOGLE_LOGIN_CLIENT_SECRET.');
}

const migration = await readFile(new URL('../supabase/migrations/20261201000000_google_login_existing_accounts.sql', import.meta.url), 'utf8');
await manage('/database/query', 'POST', {query: migration});
const allowed = String(config.uri_allow_list || '').split(',').map(value => value.trim()).filter(Boolean);
await manage('/config/auth', 'PATCH', {
  hook_before_user_created_enabled: true,
  hook_before_user_created_uri: hook,
  uri_allow_list: [...new Set([...allowed, ...redirects])].join(','),
  ...(clientId ? {external_google_enabled: true, external_google_client_id: clientId, external_google_secret: clientSecret} : {}),
});
const applied = await manage('/config/auth');
if (!applied.external_google_enabled || !applied.hook_before_user_created_enabled
    || applied.hook_before_user_created_uri !== hook
    || redirects.some(url => !String(applied.uri_allow_list).split(',').map(item => item.trim()).includes(url))) {
  throw new Error('Supabase Google provider or callback configuration could not be verified.');
}
console.log('Supabase Google provider, existing-account hook, and production callbacks verified.');

// Report counts only. Auth logs can include email addresses and provider details.
const accountCounts = await manage('/database/query', 'POST', {query: `
  select count(*) filter (where a.id is null) as profiles_without_auth,
         count(*) filter (where a.id is not null and a.email_confirmed_at is null) as unconfirmed_emails,
         count(*) filter (where a.id is not null and lower(u.email) is distinct from lower(a.email)) as mismatched_emails,
         count(*) filter (where a.id is not null and a.email_confirmed_at is not null
           and lower(u.email) = lower(a.email)) as eligible_profiles
  from public.users u left join auth.users a on a.id = u.id
`});
console.log('::notice title=Google login eligibility::' + JSON.stringify(accountCounts));
try {
  const end = new Date();
  const start = new Date(end.getTime()-12*60*60*1000);
  const params = new URLSearchParams({
    iso_timestamp_start:start.toISOString(),
    iso_timestamp_end:end.toISOString(),
    sql:"select event_message, timestamp from auth_logs order by timestamp desc limit 500",
  });
  const logs = await manage(`/analytics/endpoints/logs.all?${params}`);
  if (!Array.isArray(logs.result)) throw new Error('No log results');
  const counts = {unregistered:0, invalidClient:0, redirectMismatch:0, unconfirmed:0, tokenExchange:0, oauthDenied:0};
  for (const {event_message:message} of logs.result) {
    if (/belum terdaftar|email yang sudah terdaftar/i.test(message)) counts.unregistered++;
    if (/invalid.client|unauthorized.client/i.test(message)) counts.invalidClient++;
    if (/redirect.uri.mismatch|redirect_uri is not allowed/i.test(message)) counts.redirectMismatch++;
    if (/email not confirmed|unverified email/i.test(message)) counts.unconfirmed++;
    if (/unable to exchange external code|error exchanging.*token/i.test(message)) counts.tokenExchange++;
    if (/access_denied|oauth.*denied/i.test(message)) counts.oauthDenied++;
  }
  console.log('::notice title=Recent OAuth failures::' + JSON.stringify(counts));
  if (process.env.GITHUB_STEP_SUMMARY) {
    const {appendFile} = await import('node:fs/promises');
    await appendFile(process.env.GITHUB_STEP_SUMMARY,
      '## Google sign-in diagnostics\n\n' + JSON.stringify({eligibility:accountCounts, failures:counts}) + '\n');
  }
} catch (error) {
  const http = /returned HTTP (\d{3})/.exec(error.message)?.[1];
  console.log('::notice title=OAuth diagnostic availability::Recent Auth logs unavailable' + (http ? ' (HTTP ' + http + ')' : '') + '.');
}
