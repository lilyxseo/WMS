// Inventory sheets define slash dates as MM/DD/YYYY. Keep this deliberately
// strict: accepting Date.parse() here would make ambiguous/localized values
// sort differently between runtimes.
export function normalizeTransactionDate(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return { valid: false, value: null };
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  let year, month, day;
  if (match) {
    [, year, month, day] = match;
  } else {
    match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
    if (!match) return { valid: false, value: null };
    [, month, day, year] = match;
  }
  const y = Number(year), m = Number(month), d = Number(day);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return { valid: false, value: null };
  }
  return { valid: true, value: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}
