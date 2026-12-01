import test from 'node:test';
import assert from 'node:assert/strict';
import {googleLoginError, readGoogleLoginCallback, startGoogleLogin} from '../assets/js/google-login.js';

test('Google login starts OAuth on the current app origin and asks for account selection', async () => {
  const providerUrl = 'https://database.test/auth/v1/authorize?provider=google';
  const visited = [];
  const auth = {
    async signInWithOAuth(input) {
      assert.deepEqual(input, {
        provider: 'google',
        options: {
          redirectTo: 'https://www.gotoliving.app/?login=google',
          skipBrowserRedirect: true,
          queryParams: {prompt: 'select_account'},
        },
      });
      return {data: {url: providerUrl}};
    },
  };
  await startGoogleLogin(auth, 'https://www.gotoliving.app', url => visited.push(url));
  assert.deepEqual(visited, [providerUrl]);
});

test('OAuth startup errors leave the browser on the login page', async () => {
  const auth = {signInWithOAuth: async () => ({error: Error('Unavailable')})};
  await assert.rejects(startGoogleLogin(auth, 'https://gotoliving.app', () => assert.fail('unexpected redirect')), /Unavailable/);
});

test('callback handling preserves ordinary URLs and removes OAuth credentials and error fields', () => {
  assert.equal(readGoogleLoginCallback('https://gotoliving.app/?code=email-flow'), null);
  assert.deepEqual(readGoogleLoginCallback('https://gotoliving.app/?login=google&code=secret'), {
    error: null, cleanUrl: '/',
  });
  assert.deepEqual(readGoogleLoginCallback('https://gotoliving.app/?login=google&from=home#error=access_denied&error_description=private'), {
    error: 'access_denied', cleanUrl: '/?from=home',
  });
  assert.match(googleLoginError('access_denied'), /akses WMS/);
});
