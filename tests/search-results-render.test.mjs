import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('successful inventory search leaves the API results visible', async () => {
  const source = await readFile(new URL('../assets/js/main.js', import.meta.url), 'utf8');
  const rows = [{sku: '682500000788', nama: 'GOTO PORTABLE MINI FAN EZORA PINK'}];
  const results = {innerHTML: ''};
  const logs = [];
  const context = vm.createContext({
    performance, AbortController, currentFilter: 'Semua', lastQuery: '', lastResults: [],
    SEARCH_STATE: {filterValue: 'ezora pink', minChars: 2, runToken: 0},
    normalizeSearch: value => value.trim().toLowerCase(),
    saveRecentSearch() {}, renderState() {}, renderQuickResultCard() {}, pickQuickResult() {},
    awaitPageAuth: async () => ({}),
    fetchPageJson: async () => ({res: {ok: true}, data: {success: true, rows}}),
    renderResults: items => { results.innerHTML = items.map(item => item.nama).join(', '); },
    pageLog: (...args) => logs.push(args),
    document: {getElementById: () => results},
  });
  const start = source.indexOf('async function runSearch()');
  vm.runInContext(source.slice(start, source.indexOf('\n', start)), context);
  await context.runSearch();
  assert.equal(results.innerHTML, rows[0].nama);
  assert.deepEqual(logs.map(([, event]) => event), ['renderMs']);
});
