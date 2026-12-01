export function googleLoginError(code) {
  if (code === 'access_denied') return 'Login Google dibatalkan atau akun Google ini belum memiliki akses WMS.';
  if (code === 'google_provider_disabled') return 'Login Google belum diaktifkan. Hubungi administrator WMS.';
  if (code === 'wms_profile_missing') return 'Gunakan akun Google dengan email yang sudah terdaftar di WMS.';
  return 'Login Google gagal. Coba lagi atau masuk dengan kata sandi.';
}

export function readGoogleLoginCallback(href) {
  const url = new URL(href);
  if (url.searchParams.get('login') !== 'google') return null;
  const fragment = new URLSearchParams(url.hash.slice(1));
  const error = url.searchParams.get('error') || fragment.get('error');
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
