import { makeControlCenterSyncHandler } from './_control-center-sync-run.mjs';
import { syncKartuStok } from './sync/inventory/_kartu-stok-service.js';
import { syncBarangMasuk } from './sync/inventory/_barang-masuk-service.js';
import { syncBarangKeluar } from './sync/inventory/_barang-keluar-service.js';
import { syncBulky } from './sync/inventory/_bulky-service.js';
import { syncNetsuite } from './sync/inventory/_netsuite-service.js';
import { syncRpl } from './sync/inventory/_rpl-service.js';
export const onRequest=makeControlCenterSyncHandler(Object.freeze({
  kartu_stok:syncKartuStok, barang_masuk:syncBarangMasuk, barang_keluar:syncBarangKeluar,
  bulky:syncBulky, netsuite:syncNetsuite, rpl:syncRpl
}));
