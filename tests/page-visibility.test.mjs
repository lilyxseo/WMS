import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PAGE_VISIBILITY_KEY,
  sanitizeHiddenPages,
  readHiddenPages,
  writeHiddenPages,
  pageForRoute,
  isRouteHidden,
  applyPageVisibility,
} from '../assets/js/page-visibility.js';

const catalog = [
  { page: 'dashboard', route: '/', label: 'Dashboard', group: 'Utama', locked: true },
  { page: 'search', route: '/search', label: 'Cari SKU', group: 'Data' },
  { page: 'stats', route: '/accuracy', label: 'Akurasi Stok', group: 'Monitoring Stok' },
  { page: 'anomaly', route: '/warning', label: 'Warning', group: 'Monitoring Stok' },
  { page: 'barang-reject-masuk', route: '/barang-reject/masuk', label: 'Barang Masuk', group: 'Barang Reject' },
  { page: 'settings', route: '/settings', label: 'Pengaturan', group: 'Sistem', locked: true },
];

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    map,
  };
}

test('hidden pages persist and locked/unknown pages are sanitized out', () => {
  const storage = fakeStorage();
  assert.equal(writeHiddenPages(new Set(['search', 'dashboard', 'settings']), storage), true);
  assert.deepEqual([...readHiddenPages(storage)], ['search']);
  assert.deepEqual(
    [...sanitizeHiddenPages(['search', 'tidak-ada', 42, null, ''], new Set(['search']))],
    ['search'],
  );
  const broken = fakeStorage({ [PAGE_VISIBILITY_KEY]: '{bukan json' });
  assert.deepEqual([...readHiddenPages(broken)], []);
});

test('route guard covers menu routes and aliases, never dashboard/settings/detail', () => {
  const hidden = new Set(['search', 'stats', 'anomaly', 'barang-reject-masuk']);
  assert.equal(pageForRoute('/accuracy-dashboard', catalog), 'stats');
  assert.equal(isRouteHidden('/search', catalog, hidden), true);
  assert.equal(isRouteHidden('/accuracy', catalog, hidden), true);
  assert.equal(isRouteHidden('/anomaly', catalog, hidden), true);
  assert.equal(isRouteHidden('/barang-reject/masuk', catalog, hidden), true);
  assert.equal(isRouteHidden('/barang-reject', catalog, hidden), false);
  assert.equal(isRouteHidden('/', catalog, hidden), false);
  assert.equal(isRouteHidden('/settings', catalog, new Set(['settings'])), false);
  assert.equal(isRouteHidden('/sku/ABC-123', catalog, hidden), false);
  assert.equal(isRouteHidden('/profile', catalog, hidden), false);
});

function fakeLink(page, { hidden = false, display = '' } = {}) {
  const attrs = new Set();
  return {
    dataset: { page },
    hidden,
    style: { display },
    toggleAttribute(name, force) { if (force) attrs.add(name); else attrs.delete(name); },
    hasAttribute: (name) => attrs.has(name),
  };
}

test('apply hides inactive menus and empty groups, keeps role-hidden separate', () => {
  const dataLinks = [fakeLink('search'), fakeLink('catalog')];
  const sistemLinks = [fakeLink('activity-log', { display: 'none' }), fakeLink('settings'), fakeLink(undefined)];
  const groups = [
    { links: dataLinks, attrs: new Set(), querySelectorAll: () => dataLinks,
      toggleAttribute(name, force) { if (force) this.attrs.add(name); else this.attrs.delete(name); } },
    { links: sistemLinks, attrs: new Set(), querySelectorAll: () => sistemLinks,
      toggleAttribute(name, force) { if (force) this.attrs.add(name); else this.attrs.delete(name); } },
  ];
  const allLinks = [...dataLinks, ...sistemLinks.filter((link) => link.dataset.page)];
  const doc = {
    querySelectorAll: (selector) => (selector === '.menu-group' ? groups : allLinks),
  };
  applyPageVisibility(doc, new Set(['search', 'catalog', 'settings']));
  assert.equal(dataLinks[0].hasAttribute('data-page-inactive'), true);
  assert.equal(groups[0].attrs.has('data-menu-inactive'), true);
  // Settings terkunci selalu tampil sehingga grup Sistem tetap ada.
  assert.equal(sistemLinks[1].hasAttribute('data-page-inactive'), false);
  assert.equal(groups[1].attrs.has('data-menu-inactive'), false);
  // Menu terbatas role tidak ditandai nonaktif oleh pengaturan ini.
  assert.equal(sistemLinks[0].hasAttribute('data-page-inactive'), false);
});

test('settings card, boot apply, route guard, and shortcut skip are wired', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../assets/css/settings.css', import.meta.url), 'utf8');
  assert.match(html, /Halaman Aktif/);
  assert.match(html, /id="pageVisibilitySettings"/);
  assert.match(main, /initPageVisibility\(\)/);
  assert.match(main, /isRouteHidden\(path,collectNavPages\(\),readHiddenPages\(\)\)/);
  assert.match(main, /renderPageVisibilitySettings\(document\.getElementById\('pageVisibilitySettings'\)\)/);
  assert.match(main, /!link\.hasAttribute\('data-page-inactive'\)/);
  assert.match(css, /\.side-link\[data-page-inactive\],\.menu-group\[data-menu-inactive\]\{display:none!important\}/);
  // Semua menu sidebar terdaftar sebagai halaman yang bisa diatur.
  const pages = [...html.matchAll(/data-page="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(pages.length, 32);
  assert.equal(new Set(pages).size, 32);
});
