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
