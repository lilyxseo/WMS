import test from 'node:test';
import assert from 'node:assert/strict';
import {warningEvidenceMarkup,warningRowsMarkup} from '../assets/js/warning-view.js';
import {onRequestGet} from '../functions/api/inventory-warnings.js';
import {REQUIRED_HEADERS as stockHeaders} from '../functions/api/sync/inventory/_kartu-stok-service.js';
import {REQUIRED_HEADERS as rplHeaders} from '../functions/api/sync/inventory/_rpl-service.js';
import {REQUIRED_HEADERS as bulkyHeaders} from '../functions/api/sync/inventory/_bulky-service.js';
import {REQUIRED_HEADERS as inHeaders} from '../functions/api/sync/inventory/_barang-masuk-service.js';
import {REQUIRED_HEADERS as outHeaders} from '../functions/api/sync/inventory/_barang-keluar-service.js';
import {BARANG_KELUAR_SHEET_NAME} from '../functions/api/sync/inventory/_barang-keluar-service.js';

const env = {SUPABASE_URL:'https://auth.test',SUPABASE_SECRET_KEY:'sb_secret_test',PREVIEW_BYPASS_LOGIN:'true',SHEET_ID_2026:'inventory'};
const request = (query = 'full=true') => new Request('https://wms.test/api/inventory-warnings?'+query,{headers:{'x-preview-bypass-login':'true'}});

test('Warning calculates fresh findings from the five Sheets and rejects incomplete comparisons', async t => {
  const original = globalThis.fetch;
  t.after(() => globalThis.fetch = original);
  let closing = -3, failedTab = '';
  const outboundRow = (date,from) => [date,from,'STORE','GTSHSN','STAND HANGER',1,'DONE','','PENGELUARAN'];
  const reads = [];
  globalThis.fetch = async (url,options) => {
    if (url === 'https://auth.test/functions/v1/app-google-auth') return Response.json({access_token:'test'});
    const address = new URL(url);
    assert.equal(address.hostname,'sheets.googleapis.com');
    assert.equal(options.headers.Authorization,'Bearer test');
    const tab = decodeURIComponent(address.pathname.split('/values/')[1]).split("'")[1];
    reads.push(tab);
    if (tab === failedTab) return Response.json({}, {status:503});
    const sheets = {
      'Kartu Stock':[stockHeaders,['A01-1','A','Item A',1,0,0,4,closing],['A02-1','','No SKU',1,0,0,0,1]],
      'stok retail':[rplHeaders],
      'stok bulky':[bulkyHeaders],
      'Barang Masuk':[inHeaders,['12/31/2025','UPDATE STOCK','RUANG TR 1','682200006771','Battery','f','Barang Masuk']],
      [BARANG_KELUAR_SHEET_NAME]:[
        [...outHeaders,'STATUS'],
        outboundRow('12/09/2026','MASIH DI INBOUND'),
        outboundRow('12/10/2026','MASIH DI INBOUND'),
        outboundRow('12/08/2026','B01-1'),
        ['12/09/2026','B01-1','STORE','BADQTY','Item','abc'],
        ['12/09/2026','B01-1','STORE','EMPTYQTY','Item',''],
      ],
    };
    assert.ok(sheets[tab],tab);
    return Response.json({values:sheets[tab]});
  };

  const first = await onRequestGet({request:request(),env});
  assert.equal(first.status,200);
  const initial = await first.json();
  assert.equal(initial.source,'google_sheets');
  assert.equal(initial.summary.byCategory.NEGATIVE_STOCK,1);
  assert.equal(initial.summary.byCategory.EMPTY_SKU,1);
  assert.equal(reads.length,5);
  assert.equal(initial.summary.byCategory.INVALID_TRANSACTION_QTY,2);
  const invalid = initial.rows.filter(row => row.category === 'INVALID_TRANSACTION_QTY');
  assert.deepEqual(invalid.map(row => row.sku),['682200006771','BADQTY']);
  assert.match(invalid[0].evidence,/Barang Masuk baris 2.*"f"/);

  const outbound = initial.rows.filter(row => row.category === 'OUTBOUND_UNKNOWN_STOCK_LOCATION');
  assert.equal(initial.summary.byCategory.OUTBOUND_UNKNOWN_STOCK_LOCATION,2);
  const repeated = outbound.find(row => row.location === 'MASIH DI INBOUND');
  assert.deepEqual(repeated.occurrences.map(item => item.sourceRow),[2,3]);
  assert.match(warningRowsMarkup([repeated]),/2 kejadian/);
  assert.match(warningEvidenceMarkup(repeated),/Baris 2.*Baris 3/s);
  const searched = await (await onRequestGet({request:request('category=OUTBOUND_UNKNOWN_STOCK_LOCATION&search=2026-12-10&sort=newest'),env})).json();
  assert.equal(searched.total,1);
  assert.equal(searched.rows[0].location,'MASIH DI INBOUND');

  closing = 1;
  const next = await (await onRequestGet({request:request(),env})).json();
  assert.equal(next.summary.byCategory.NEGATIVE_STOCK,0);
  assert.equal(next.summary.byCategory.STOCK_BALANCE_MISMATCH,1);

  failedTab = 'Barang Masuk';
  const failure = await onRequestGet({request:request(),env});
  assert.equal(failure.status,502);
  const error = await failure.json();
  assert.match(error.message,/Barang Masuk/);
  assert.equal(error.rows,undefined);
});
