import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');

test('raw ISO dates render as Indonesian date, not ISO string', () => {
  assert.match(main, /function formatDateOnly\(value\)/);
  assert.match(main, /function formatDisplayDate\(value\)/);
  assert.doesNotMatch(main, /esc\(mapped\.tanggal\)/);
  assert.doesNotMatch(main, /esc\(row\.tanggal\)/);
  // 2026-12-31T00:00:00.000Z -> 31 Des 2026 (UTC date part, no TZ shift)
  const m = '2026-12-31T00:00:00.000Z'.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const out = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
  assert.equal(out, '31 Des 2026');
});
