// Pengaturan "Halaman Aktif": memilih halaman/menu sidebar yang ditampilkan.
// Pilihan tersimpan persisten di perangkat ini (localStorage), sama seperti
// tema dan warna aksen. Dashboard dan Pengaturan selalu tampil agar pengguna
// tidak terkunci dari halaman pengaturan itu sendiri.
export const PAGE_VISIBILITY_KEY = 'wms.hiddenPages.v1';
export const ALWAYS_VISIBLE_PAGES = new Set(['dashboard', 'settings']);

// Alias rute lama yang menunjuk halaman yang sama dengan rute menu sidebar.
const ROUTE_ALIASES = Object.freeze({
  '/dashboard': 'dashboard',
  '/accuracy-dashboard': 'stats',
  '/dashboard-akurasi': 'stats',
  '/anomaly': 'anomaly',
  '/location': 'locations',
  '/lokasi': 'locations',
  '/barang-reject': 'barang-reject-dashboard',
  '/barang-reject/dashboard': 'barang-reject-dashboard',
});

export function sanitizeHiddenPages(value, knownPages = null) {
  const list = Array.isArray(value) ? value : [];
  const hidden = new Set();
  for (const page of list) {
    if (typeof page !== 'string' || !page) continue;
    if (ALWAYS_VISIBLE_PAGES.has(page)) continue;
    if (knownPages && !knownPages.has(page)) continue;
    hidden.add(page);
  }
  return hidden;
}

export function readHiddenPages(storage = globalThis.localStorage, knownPages = null) {
  try {
    return sanitizeHiddenPages(JSON.parse(storage?.getItem(PAGE_VISIBILITY_KEY) || '[]'), knownPages);
  } catch {
    return new Set();
  }
}

export function writeHiddenPages(hidden, storage = globalThis.localStorage) {
  try {
    storage?.setItem(PAGE_VISIBILITY_KEY, JSON.stringify([...sanitizeHiddenPages([...hidden])]));
    return true;
  } catch {
    return false;
  }
}

// Katalog halaman dari menu sidebar yang benar-benar ada di DOM, urut tampil.
export function collectNavPages(doc = document) {
  return [...doc.querySelectorAll('.side-link[data-page][data-route]')].map((link) => {
    const groupEl = link.closest('.menu-group');
    const parentLabel = groupEl?.querySelector('[data-sidebar-parent] span')?.textContent?.trim();
    const categoryLabel = groupEl?.querySelector('.menu-category')?.textContent?.trim();
    return {
      page: link.dataset.page,
      route: link.dataset.route,
      label: link.querySelector('span')?.textContent?.trim() || link.title || link.dataset.page,
      group: parentLabel || (categoryLabel === 'MAIN' ? 'Utama' : categoryLabel) || 'Lainnya',
      groupKey: groupEl?.dataset.menuGroup || 'main',
      locked: ALWAYS_VISIBLE_PAGES.has(link.dataset.page),
      // Menu yang disembunyikan hak akses/role, bukan oleh pengaturan ini.
      restricted: link.hidden || link.style.display === 'none',
    };
  });
}

export function pageForRoute(path, catalog) {
  const clean = String(path || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (clean === '/') return 'dashboard';
  if (ROUTE_ALIASES[clean]) return ROUTE_ALIASES[clean];
  return catalog.find((item) => item.route === clean)?.page || null;
}

export function isRouteHidden(path, catalog, hidden) {
  const page = pageForRoute(path, catalog);
  return !!page && !ALWAYS_VISIBLE_PAGES.has(page) && hidden.has(page);
}

// Terapkan pilihan ke sidebar: menu nonaktif hilang, grup yang semua
// menunya nonaktif (dan tanpa tautan lain seperti Download APK) ikut hilang.
// Memakai atribut sendiri agar tidak bentrok dengan hidden hak akses/role.
export function applyPageVisibility(doc = document, hidden = readHiddenPages()) {
  const links = [...doc.querySelectorAll('.side-link[data-page]')];
  for (const link of links) {
    const inactive = hidden.has(link.dataset.page) && !ALWAYS_VISIBLE_PAGES.has(link.dataset.page);
    link.toggleAttribute('data-page-inactive', inactive);
  }
  for (const group of doc.querySelectorAll('.menu-group')) {
    const visible = [...group.querySelectorAll('.side-link')].some(
      (link) => !link.hasAttribute('data-page-inactive') && !link.hidden && link.style.display !== 'none',
    );
    group.toggleAttribute('data-menu-inactive', !visible);
  }
  return hidden;
}

export function initPageVisibility(doc = document) {
  applyPageVisibility(doc);
  globalThis.addEventListener?.('storage', (event) => {
    if (event.key === PAGE_VISIBILITY_KEY) applyPageVisibility(doc);
  });
}

export function renderPageVisibilitySettings(root, { doc = document, storage = globalThis.localStorage } = {}) {
  if (!root) return;
  const catalog = collectNavPages(doc);
  const known = new Set(catalog.map((item) => item.page));
  let hidden = readHiddenPages(storage, known);

  root.replaceChildren();
  const toolbar = doc.createElement('div');
  toolbar.className = 'settings-pages-toolbar';
  const count = doc.createElement('strong');
  count.className = 'settings-pages-count';
  count.setAttribute('aria-live', 'polite');
  const showAll = doc.createElement('button');
  showAll.type = 'button';
  showAll.className = 'btn-ghost';
  showAll.textContent = 'Tampilkan semua';
  const hideAll = doc.createElement('button');
  hideAll.type = 'button';
  hideAll.className = 'btn-ghost';
  hideAll.textContent = 'Sembunyikan semua';
  toolbar.append(count, showAll, hideAll);
  root.append(toolbar);

  const groupsWrap = doc.createElement('div');
  groupsWrap.className = 'settings-pages-groups';
  root.append(groupsWrap);

  const checkboxes = new Map();
  const groupCounts = new Map();
  const groups = [...new Set(catalog.map((item) => item.group))];
  for (const group of groups) {
    const section = doc.createElement('section');
    section.className = 'settings-pages-group';
    const head = doc.createElement('div');
    head.className = 'settings-pages-group-head';
    const title = doc.createElement('h5');
    title.textContent = group;
    const groupCount = doc.createElement('small');
    groupCounts.set(group, groupCount);
    head.append(title, groupCount);
    section.append(head);
    for (const item of catalog.filter((entry) => entry.group === group)) {
      const row = doc.createElement('label');
      row.className = 'settings-pages-item';
      const text = doc.createElement('span');
      text.className = 'settings-pages-item-text';
      const name = doc.createElement('span');
      name.textContent = item.label;
      text.append(name);
      const note = item.locked ? 'Selalu tampil' : item.restricted ? 'Terbatas hak akses' : '';
      if (note) {
        const small = doc.createElement('small');
        small.textContent = note;
        text.append(small);
      }
      const input = doc.createElement('input');
      input.type = 'checkbox';
      input.className = 'settings-pages-switch';
      input.checked = item.locked || !hidden.has(item.page);
      input.disabled = item.locked;
      input.setAttribute('aria-label', `Tampilkan halaman ${item.label} (${group})`);
      input.addEventListener('change', () => {
        if (input.checked) hidden.delete(item.page);
        else hidden.add(item.page);
        persist();
      });
      checkboxes.set(item.page, input);
      row.append(text, input);
      section.append(row);
    }
    groupsWrap.append(section);
  }

  function refreshCounts() {
    const shown = catalog.filter((item) => item.locked || !hidden.has(item.page)).length;
    count.textContent = `${shown} dari ${catalog.length} halaman ditampilkan`;
    for (const group of groups) {
      const items = catalog.filter((item) => item.group === group);
      const groupShown = items.filter((item) => item.locked || !hidden.has(item.page)).length;
      groupCounts.get(group).textContent = `${groupShown}/${items.length} aktif`;
    }
    showAll.disabled = hidden.size === 0;
    hideAll.disabled = catalog.every((item) => item.locked || hidden.has(item.page));
  }

  function persist() {
    hidden = sanitizeHiddenPages([...hidden], known);
    writeHiddenPages(hidden, storage);
    applyPageVisibility(doc, hidden);
    refreshCounts();
  }

  showAll.addEventListener('click', () => {
    hidden = new Set();
    for (const input of checkboxes.values()) input.checked = true;
    persist();
  });
  hideAll.addEventListener('click', () => {
    hidden = new Set(catalog.filter((item) => !item.locked).map((item) => item.page));
    for (const item of catalog) checkboxes.get(item.page).checked = item.locked;
    persist();
  });

  refreshCounts();
}
