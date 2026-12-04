export function googleLoginError(code) {
  if (code === 'google_cancelled') return 'Login Google dibatalkan. Pilih akun Google dan lanjutkan hingga kembali ke WMS.';
  if (code === 'google_account_unconfirmed') return 'Email akun WMS belum terverifikasi. Verifikasi email WMS, lalu coba login Google lagi.';
  if (code === 'access_denied') return 'Google atau Supabase menolak login. Coba pilih kembali Gmail yang terdaftar di WMS.';
  if (code === 'google_session_expired') return 'Sesi login Google kedaluwarsa. Mulai lagi dari tombol Login with Google di tab ini.';
  if (code === 'google_provider_disabled') return 'Login Google belum diaktifkan. Hubungi administrator WMS.';
  if (code === 'wms_profile_missing') return 'Akun dengan Gmail tersebut belum terdaftar di WMS.';
  return 'Login Google gagal. Coba lagi atau masuk dengan kata sandi.';
}

export function readGoogleLoginCallback(href) {
  const url = new URL(href);
  if (url.searchParams.get('login') !== 'google') return null;
  const fragment = new URLSearchParams(url.hash.slice(1));
  const param = key => url.searchParams.get(key) || fragment.get(key);
  const description = param('error_description') || '';
  let error = param('error_code') || param('error');
  if (/belum terdaftar|email yang sudah terdaftar|wms_google_unregistered/i.test(description) || error === 'signup_disabled') {
    error = 'wms_profile_missing';
  } else if (error === 'email_not_confirmed' || /email (?:is )?not confirmed|unverified email/i.test(description)) {
    error = 'google_account_unconfirmed';
  } else if (['flow_state_not_found','flow_state_expired','bad_code_verifier'].includes(error)) {
    error = 'google_session_expired';
  } else if (error === 'access_denied' && /(?:user|resource owner).*(?:cancel|denied)|cancelled by user/i.test(description)) {
    error = 'google_cancelled';
  }
  for (const key of ['login', 'code', 'error', 'error_code', 'error_description']) url.searchParams.delete(key);
  url.hash = '';
  return {error, cleanUrl: url.pathname + url.search};
}

export async function startGoogleLogin(auth, origin, navigate = url => location.assign(url)) {
  const redirect = new URL('/', origin);
  redirect.searchParams.set('login', 'google');
  const {data, error} = await auth.signInWithOAuth({
    provider: 'google',
    options: {redirectTo: redirect.href, skipBrowserRedirect: true, queryParams: {prompt: 'select_account'}},
  });
  if (error || !data?.url) throw error || new Error('OAuth redirect unavailable');
  navigate(data.url);
}
