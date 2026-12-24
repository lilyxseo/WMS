import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Error 1102 (Worker exceeded resource limits) on page loads: _routes.json
// included /*, so every static page navigation invoked the full Pages
// Functions bundle (139 modules) just to set a robots header. Static pages
// must be served without a function invocation; only /api/* needs one.
test('Pages Functions only run for API routes, not static pages', async () => {
  const routes = JSON.parse(await readFile(new URL('../_routes.json', import.meta.url), 'utf8'));
  assert.deepEqual(routes.include, ['/api/*']);
});

test('robots directives live in _headers instead of page middleware', async () => {
  const headers = await readFile(new URL('../_headers', import.meta.url), 'utf8');
  assert.match(headers, /\/\*\n(?:.*\n)*?\s+X-Robots-Tag: noindex, nofollow, noarchive/);
  assert.match(headers, /^\/\n\s+! X-Robots-Tag\n\s+X-Robots-Tag: index, follow/m);
});
