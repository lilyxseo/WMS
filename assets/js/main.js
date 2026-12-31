import {mountHistoryGt} from './history-gt.js?v=__APP_VERSION__';
import {mountInventoryHistory} from './inventory-history.js?v=__APP_VERSION__';
import {mountGtOrders} from './orderan-gt.js?v=__APP_VERSION__&sheet=1863892024&sku=2';
import {BALIKAN_BASE_COLUMNS} from './balikan-columns.js';
import {assetEditorFields,assetToday} from './asset-editor.js';
import {createMovementDelivery} from './movement-delivery.js?v=__APP_VERSION__';
import {createMovementStockSearch} from './movement-stock-search.js?v=__APP_VERSION__';
import {mountSkuNetsuiteStock} from './sku-netsuite-stock.js?v=__APP_VERSION__';
import {renderMonthlyInsight} from './monthly-insight-view.js';
import { mountAdvanceSearch } from './advance-search.js';
import {archiveSpreadsheetRule,archiveFilterValues} from './archive-filters.js?v=__APP_VERSION__';
import {createSearchResponseCache} from './search-response-cache.js?v=__APP_VERSION__';
import {installClientEvents} from './client-events.js?v=__APP_VERSION__&history=3';
import {createInventoryRefreshCoordinator} from './inventory-refresh.js?v=__APP_VERSION__';
import { mountCatalog, mountSkuCatalogPhoto } from './catalog.js?v=__APP_VERSION__';
import {renderNotificationSettings} from './notification-settings.js?v=__APP_VERSION__';
import {parseEntryContentRows} from './entry-import-content.js?v=__APP_VERSION__';
import {normalizeScanValue} from './utils/scan-value.js?v=__APP_VERSION__';
import {writeDraftValue} from './draft-storage.js?v=__APP_VERSION__';
import {createAccountDraft,accountDraftMarkup} from './account-drafts.js?v=__APP_VERSION__';
import { parseArchiveGrid, extendArchiveGrid, archiveAddress, archiveCellDescriptor } from './archive-grid.js?v=__APP_VERSION__';
import { mountFileManager } from './file-manager.js?v=__APP_VERSION__';
import { createNotifications } from './notifications.js?v=__APP_VERSION__';
import { mountArchiveSourceManager } from './archive-source-manager.js?v=__APP_VERSION__';
import { BUILTIN_ARCHIVE_SOURCES, archiveDeveloperRole } from './archive-source-config.js?v=__APP_VERSION__';
import { mountBalikanEntry } from './balikan-entry.js?v=__APP_VERSION__';
import { mountTableFilters,filterMatches,sortFilterValues } from './table-filters.js?v=__APP_VERSION__';
import { mountEditableTables } from './editable-table-grid.js?v=__APP_VERSION__&scroll=2';
import { mountStockEntry } from './stock-entry.js?v=__APP_VERSION__';
import { mountAccentColors } from './accent-colors.js?v=__APP_VERSION__';
import { initPageVisibility, applyPageVisibility, collectNavPages, readHiddenPages, isRouteHidden, renderPageVisibilitySettings } from './page-visibility.js?v=__APP_VERSION__';
import { mountSettingsDatabase, databaseStatus } from './settings-database.js';
import { isInventoryPicRole } from './utils/role-access.js';
import { queryInventoryWarnings } from './utils/warning-query.js?v=__APP_VERSION__';
import { warningRowsMarkup, openWarningEvidence } from './warning-view.js?v=__APP_VERSION__';
import { mountAllSkuNotes } from './all-sku-notes.js?v=__APP_VERSION__';
import { mountSkuNotes } from './sku-notes.js?v=__APP_VERSION__';
import { googleLoginError } from "./google-login.js?v=__APP_VERSION__&errors=2";
import { googleLoginCallback, loginWithGoogle, restoreSession, getAuthenticatedUser, bindLogoutButtons, loginWithEmailPassword, supabase, getAuthHeaders } from "./supabase.js?v=__APP_VERSION__&oauth=2";
import { API_KEY, SPREADSHEET_ID, SHEETS, FILTERS, APP_CONFIG, SIGNUP_ACCESS_PASSWORD } from "./config.js";
import { buildAutoInsight } from "./utils/insight-helper.js";
import { logActivity, logActivityResult, logLogin, logLogout, logPageView } from "./activity-log.js?history=3";
import { TransactionPageCache, transactionPageKey, transactionSummaryKey } from "./transaction-page-cache.js";
const ids=["searchInput","quickResultCard","statsFilter","refreshToggleHeader","darkBtnHeader","openSidebar","closeSidebar","sidebarOverlay","sheetInfo","spreadsheetInfo","dashboardCards","recentMove","statsCards","statsChart","loadedState","countPerSheet","filterRow","lastSync","settingsApiState","sidebarApi","detail","locationsSummary","locSearchInput","locStatusFilter","locTypeFilter","locSort","locPageSize","locationsTable","locationsEmpty","locationDetail","inSearch","inResults","outSearch","outResults","inFiltersToggle","outFiltersToggle","anomalySummary","anomalySeverity","anomalyType","anomalySource","anomalySearch","anomalyTable","stokMinusSummary","stokMinusPanel","stokMinusTable","cycleCountApp","movementApp","settingsLastRefresh","settingsTotalRows","settingsSystemStatus","settingsSystemDot","settingsDataSources","settingsCacheStatus","settingsCacheTime","archiveApp","assetStoreApp","mainContentSkeleton","mainContentPages","sidebarToggle","balikanSheetSelect","balikanSearchInput","balikanSummary","balikanTable","btnScanBalikan","balikanSortSelect","btnResetBalikanFilter","btnExportBalikanCsv","balikanAutoCheckToggle","balikanSearchHistory","abcAnalisisApp","stockAgingApp","importPdfTransferApp","barangRejectApp","rejectPermissionBadge"];
ids.forEach(id=>window[id]=document.getElementById(id));
const statusEl=document.getElementById("status");
const ANOMALY_CACHE_KEY="anomalyCacheV1";
const CACHE_KEYS={lastSync:"inventory_last_sync",version:"inventory_cache_version",searchHistory:"inventory_recent_search",balikanSearchHistory:"inventory_balikan_store_search_history"};
const SIDEBAR_MENU_STATE_KEY="inventory_sidebar_menu_state";
const MODULE_CACHE_KEYS={inventory:"inventoryCache",movement:"movementCache",barangMasuk:"barangMasukCache",barangKeluar:"barangKeluarCache",kartuStock:"kartuStockCache",rpl:"rplCache",bulky:"bulkyCache",balikanStore:"balikanStoreCache",cycleCount:"cycleCountCache",activityLog:"activityLogCache"};
const ABC_ANALYSIS_CACHE_KEY="ABC_ANALYSIS_CACHE";
const CACHE_VERSION="2";
const INVENTORY_VERSION_CHECK_INTERVAL_MS=60*1000;
const IDB_NAME="inventory_cache_db";
const IDB_VERSION=1;
const IDB_STORE="sheets";
const DATA = {}; let CACHE_SKU = new Map(); let currentFilter="Semua", lastResults=[], lastQuery="", selectedQuickSku="", apiConnected=false, currentSku="", isSyncing=false, searchModalOpen=false, prevRouteBeforeSearch="/";
const REFRESH_STATE={isRefreshing:false,lastRefreshAt:0,refreshQueue:[],dataVersion:0,cacheVersion:0,modules:{},pendingRenderModules:new Set(),refreshPromise:null};
window.REFRESH_STATE=REFRESH_STATE;
let manualRefreshNoticeTimer=null;
const scheduleManualRefreshRender=debounce((mode)=>{
if(mode==='in'||mode==='out')rerenderTableWithScrollRestore(mode,true);
},180);
const BARCODE_STATE={barcodeToSku:new Map(),barcodeToName:new Map(),loaded:false,updatedAt:0};
const SEARCH_STATE={inputValue:"",filterValue:"",page:1,pageSize:50,minChars:2,debounceMs:250,debounceTimer:null,idleTimer:null,abortController:null,runToken:0,lastRenderedHtml:"",completedQuery:null,completedSource:null};
const SCANNER_STATE={generation:0,session:null,instance:null,isScannerRunning:false,isClosing:false,hasScanned:false,targetInputId:"searchInput",resultHandler:null,lastSearchSku:"",lastSearchNavigationAt:0,libraryPromise:null};
const SEARCH_SCAN_NAVIGATION_LOCK_MS=750;
const PAGE_REQUEST_TIMEOUT_MS=12000;
function pageLog(page,event,detail){const suffix=detail===undefined?'':` ${typeof detail==='object'?JSON.stringify(detail):detail}`;console.info(`[${page}] ${event}${suffix}`);}
function timeoutError(){const error=new Error('Gagal memuat data');error.name='TimeoutError';return error;}
async function awaitPageAuth(page){const started=performance.now();let timer;try{const headers=await Promise.race([getAuthHeaders(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(timeoutError()),PAGE_REQUEST_TIMEOUT_MS);})]);pageLog(page,'authReadyMs',Math.round(performance.now()-started));if(!headers?.Authorization)throw new Error('Sesi tidak valid');return headers;}finally{clearTimeout(timer);}}
async function fetchPageJson(page,url,options={}){const started=performance.now(),controller=new AbortController(),external=options.signal;const abort=()=>controller.abort();external?.addEventListener('abort',abort,{once:true});const timer=setTimeout(()=>controller.abort('timeout'),PAGE_REQUEST_TIMEOUT_MS);pageLog(page,'requestStart',url.split('?')[0]);try{const {res,data}=await fetchJsonSafe(url,{...options,signal:controller.signal});pageLog(page,'responseStatus',res.status);pageLog(page,'apiMs',Math.round(performance.now()-started));return {res,data};}catch(error){const normalized=controller.signal.aborted&&!external?.aborted?timeoutError():error;pageLog(page,'error',normalized?.message||String(normalized));throw normalized;}finally{clearTimeout(timer);external?.removeEventListener('abort',abort);}}
const BALIKAN_AUTO_CHECK_KEY="balikan_auto_check_on_scan";
const BALIKAN_ALL_TRIP_VALUE="__all_trip__";
const BALIKAN_STATE={sheets:[],sheetCache:{},sheetChecksums:{},dynamicColumnCache:{},allTripLoading:false,requestId:0,requestController:null,resetInProgress:false,resetPromise:null,lastRefreshAt:0,highlightRowNumber:null,highlightSheetName:"",sortBy:"default",autoCheckOnScan:true,exactScanSku:"",selectedSkuRowNumber:null,selectedSkuSheetName:"",selectedSkuValue:"",lastCheckedRowId:null,lastCheckedSheetName:"",lastCheckedSku:"",lastCheckedVersion:0,lastCheckedFadeTimer:null,pendingEdits:{},pendingEditMeta:{},saveStatus:{},saveTimer:null,saveInProgress:false,saveRequested:false,isRendering:false,isRefreshing:false,pendingRender:false,lastRenderedChecksum:"",lastDataChecksum:"",lastRenderedHeaderKey:"",renderTimer:null,searchDebounceTimer:null,shortcutCheckPending:false};
const PDF_TRANSFER_STATE={header:{},items:[],warnings:[],debugRows:[],rawText:"",csvText:"",csvRows:[],detectedColumns:[],failedRows:[],logs:[],isParsing:false,isImporting:false,configLoaded:false,configAvailable:false,configError:"",importResult:null,duplicate:null,lastFileName:"",selectedFile:null};
const ACTIVITY_LOG_STATE={view:'all',page:1,pageSize:25,filters:{module:"",action:"",user:"",status:"",search:"",from:"",to:""}};
const BARANG_REJECT_CACHE_KEY="barangRejectCacheV1";
const barangRejectCacheTTL=5*60*1000;
let barangRejectCache=null;
let isBarangRejectLoading=false;
let lastBarangRejectFetchAt=0;
let barangRejectQuotaToastShown=false;
const BARANG_REJECT_STATE={activeTab:"dashboard",stock:[],masuk:[],keluar:[],lastSync:0,loading:false,refreshing:false,error:"",sort:{key:"qty",dir:"desc"},filters:{stockSearch:"",stockSku:"",stockNama:"",stockLokasi:"",masukSearch:"",masukTanggalFrom:"",masukTanggalTo:"",masukLokasi:"",keluarSearch:"",keluarTanggalFrom:"",keluarTanggalTo:"",keluarStatus:"",keluarPic:""},columnFilters:{masuk:{},keluar:{}},filterDebounceTimer:null,page:{stock:1,masuk:1,keluar:1},pageSize:25,submittingIn:false,submittingOut:false};
if(window.lucide&&typeof window.lucide.createIcons==="function"&&!window.__lucideSafePatched){
const _createIconsOriginal=window.lucide.createIcons.bind(window.lucide);
window.lucide.createIcons=(...args)=>{
try{return _createIconsOriginal(...args);}
catch(err){console.warn("lucide.createIcons skipped:",err?.message||err);return null;}
};
window.__lucideSafePatched=true;
}
const MODULE_CACHE_MEMORY={};
const LARGE_CACHE_KEYS=new Set([MODULE_CACHE_KEYS.inventory,MODULE_CACHE_KEYS.movement,MODULE_CACHE_KEYS.barangMasuk,MODULE_CACHE_KEYS.barangKeluar,MODULE_CACHE_KEYS.kartuStock,MODULE_CACHE_KEYS.rpl,MODULE_CACHE_KEYS.bulky,MODULE_CACHE_KEYS.balikanStore]);
const HAS_INDEXED_DB=typeof window!=="undefined"&&typeof window.indexedDB!=="undefined";
function isLargeCacheKey(key){return LARGE_CACHE_KEYS.has(key);}
async function saveLargeCacheToDb(key,data){
if(!HAS_INDEXED_DB)return;
try{
const db=await openCacheDb();
await new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,"readwrite");const st=tx.objectStore(IDB_STORE);st.put({sheet:key,rows:Array.isArray(data)?data:[],updatedAt:Date.now(),version:CACHE_VERSION});tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error);});
}catch(err){console.warn("IndexedDB save module cache failed",key,err);}
}
async function loadLargeCacheFromDb(key){
if(!HAS_INDEXED_DB)return [];
try{
const db=await openCacheDb();
const row=await new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,"readonly");const rq=tx.objectStore(IDB_STORE).get(key);rq.onsuccess=()=>resolve(rq.result||null);rq.onerror=()=>reject(rq.error);});
return Array.isArray(row?.rows)?row.rows:[];
}catch(err){console.warn("IndexedDB load module cache failed",key,err);return [];} 
}
async function hydrateModuleCachesFromDb(){
for(const key of LARGE_CACHE_KEYS){
const rows=await loadLargeCacheFromDb(key);
if(Array.isArray(rows)&&rows.length)MODULE_CACHE_MEMORY[key]=rows;
}
}
window.BALIKAN_ROWS=[];
window.currentTripSheet="";
window.balikanSearchKeyword="";
let authChecking=true;
let user=null;
let devProfile=null;
let runtimeConfig={previewBypassLogin:false,environment:"unknown"};
let authRequestGeneration=0;
window.mainDataCache=window.mainDataCache||null;
window.mainDataPromise=window.mainDataPromise||null;
let appInitialized=false;
const CURRENT_USER_KEY="user";
function getCurrentUser(){
try{return JSON.parse(localStorage.getItem(CURRENT_USER_KEY)||"{}");}catch(_err){return {};}
}
function currentUserIdentity(){
const current=getCurrentUser()||{};
return {
user_id:String(current.id||current.user_id||user?.id||""),
user_name:String(current.name||current.full_name||current.username||current.email||user?.email||""),
role:String(current.role||current.user_role||"")
};
}
function setCurrentUser(payload){
const normalized=payload&&typeof payload==="object"?payload:{};
localStorage.setItem("currentUser",JSON.stringify(normalized));
localStorage.setItem(CURRENT_USER_KEY,JSON.stringify(normalized));
sessionStorage.setItem("currentUser",JSON.stringify(normalized));
window.currentUser=normalized;
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.currentUser=normalized;
syncDeveloperMenuVisibility();
}
function clearCurrentUser(){
localStorage.removeItem(CURRENT_USER_KEY);
localStorage.removeItem("currentUser");
sessionStorage.removeItem(CURRENT_USER_KEY);
sessionStorage.removeItem("currentUser");
window.currentUser=null;
if(window.APP_STATE){window.APP_STATE.currentUser=null;window.APP_STATE.user=null;window.APP_STATE.authUser=null;}
syncDeveloperMenuVisibility();
}
function isDeveloperUser(){
  const readJson = (storage, key) => {
    try { return JSON.parse(storage.getItem(key) || "null"); } catch (_err) { return null; }
  };
  const sources = [
    window.currentUser,
    window.APP_STATE?.currentUser,
    getCurrentUser(),
    readJson(localStorage, "currentUser"),
    readJson(localStorage, "user"),
    readJson(sessionStorage, "currentUser"),
    readJson(sessionStorage, "user"),
    readJson(localStorage, "dev_auth_session")?.user,
    readJson(localStorage, "dev_auth_session")?.session
  ];
  return sources.some(src => src?.isDeveloper === true) || document.cookie.split(';').some(part => part.trim().toLowerCase() === 'developer=true');
}
function isDeveloperRoleLike(){
const current=getCurrentUser()||{};
const role=String(current.role||current.user_role||"").toLowerCase();
return role.includes("admin")||role.includes("developer")||role.includes("dev");
}
function isActivityLogAllowed(){
return isDeveloperUser()||isPreviewBypassLoginEnabled()||isDeveloperRoleLike()||isInventoryPicRole(getCurrentUserRole());
}
window.currentUser=getCurrentUser();
const nativeFetch=window.fetch.bind(window);
const searchResponseCache=createSearchResponseCache({getOwner:()=>authRequestGeneration});
const clientEvents=installClientEvents({getOwner:()=>user?authRequestGeneration+':'+user.id:'',send:async(events,owner)=>{const generation=authRequestGeneration,headers=await getAuthHeaders();if(!user||authRequestGeneration+':'+user.id!==owner||generation!==authRequestGeneration)return;const response=await nativeFetch('/api/client-events',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({events}),keepalive:true,signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Diagnostic storage unavailable');}});
globalThis.__clientEvents=clientEvents;
const AUTHENTICATED_INVENTORY_PATHS=new Set(['/api/inventory-history','/api/history-gt','/api/orderan-gt','/api/cycle-count/search','/api/movement/search','/api/movement','/api/advance-search-sources','/api/notification-health','/api/activity-feed','/api/asset-store','/api/catalog-image','/api/catalog','/api/work-drafts','/api/operations','/api/activity-users','/api/notification-settings','/api/files','/api/archive-sources','/api/archive-data','/api/stock-minus-totals','/api/dashboard-summary','/api/dashboard-recent-transactions','/api/dashboard-monthly-insight','/api/movement/summary','/api/inventory-sync-status','/api/inventory-version','/api/dashboard-stock-totals','/api/inventory-accuracy','/api/balikan-store/all','/api/barang-reject','/api/reject-entry','/api/sync/inventory/netsuite','/api/sync/inventory/all','/api/sync/inventory/kartu-stok','/api/sync/inventory/barang-masuk','/api/sync/inventory/barang-keluar','/api/sync/inventory/rpl','/api/sync/inventory/bulky','/api/kartu-stok','/api/barang-masuk','/api/barang-keluar','/api/rpl','/api/bulky','/api/inventory-sku-detail','/api/sku-notes','/api/barcode-lookup']);
window.fetch=async(input,init={})=>{
  const url=typeof input==='string'?input:String(input?.url||'');
  if(url.startsWith('/api/')){
    const headers=new Headers(init.headers||(input instanceof Request?input.headers:{}));
    const authHeaders=await getAuthHeaders().catch(()=>({}));
    Object.entries(authHeaders).forEach(([key,value])=>{if(!headers.has(key))headers.set(key,value);});
    const apiPath=url.split('?')[0];if(!headers.has('X-WMS-Page'))headers.set('X-WMS-Page',location.pathname);if(!headers.has('X-WMS-Editor')&&document.activeElement?.closest('[data-grid-editor],.sheet-editable-table'))headers.set('X-WMS-Editor','INLINE_EDIT');
    if(AUTHENTICATED_INVENTORY_PATHS.has(apiPath)&&!headers.has('Authorization')){
      throw new Error(`Sesi autentikasi diperlukan untuk ${apiPath}`);
    }
    return clientEvents.request((url,options)=>searchResponseCache.request(nativeFetch,url,options),input,{...init,headers});
  }
  return nativeFetch(input,init);
};

function toUserSnapshot(profile,authUser){
const name=String(profile?.full_name||profile?.name||profile?.username||authUser?.user_metadata?.full_name||authUser?.email||"").trim();
const email=String(profile?.email||authUser?.email||"").trim();
const role=String(profile?.role||authUser?.role||"").trim();
return {name,email,role};
}
function getCurrentUserRole() {
  const readJson = (storage, key) => {
    try { return JSON.parse(storage.getItem(key) || "null"); } catch (_err) { return null; }
  };
  const sources = [
    window.currentUser,
    window.APP_STATE?.currentUser,
    window.APP_STATE?.user,
    window.APP_STATE?.authUser,
    readJson(localStorage, "currentUser"),
    readJson(localStorage, "user"),
    readJson(sessionStorage, "currentUser"),
    readJson(sessionStorage, "user")
  ];

  const found = sources.find(u => u && u.role);
  return found?.role || "";
}
window.getCurrentUserRole=getCurrentUserRole;
const READ_ONLY_TOOLTIP="Akses read-only. Hanya PIC atau Developer yang bisa mengubah data.";
function isPicRole(){
  return String(getCurrentUserRole()||"").toLowerCase().includes("pic");
}
function canCrud(){
  const isDeveloper=isDeveloperUser();
  const isPic=String(getCurrentUserRole()||"").toLowerCase().includes("pic");
  return isDeveloper||isPic;
}
function canRead(){return true;}
function canCreate(){return canCrud();}
function canUpdate(){return canCrud();}
function canDelete(){return canCrud();}
function getPermissions(){
  const crud=canCrud();
  return {canCreate:crud,canRead:true,canUpdate:crud,canDelete:crud,canSync:crud,canCrud:crud};
}
window.canRead=canRead;
window.canCreate=canCreate;
window.canUpdate=canUpdate;
window.canDelete=canDelete;
window.canCrud=canCrud;
window.getPermissions=getPermissions;
function renderReadOnlyBadge(){
  if(canCrud())return "";
  return `<span class='read-only-badge' title='${READ_ONLY_TOOLTIP}'>Read-only</span>`;
}
function applyRoleBasedUi(){
  const crud=canCrud();
  document.body?.classList.toggle("is-read-only",!crud);
  document.querySelectorAll('[data-crud-action], [data-mv-delete], [data-mv-bulk-delete], [data-mv-bulk-edit], #sheetSubmitBtn, #pdfTransferImportBtn').forEach(el=>{
    if(!crud){
      el.setAttribute('title',READ_ONLY_TOOLTIP);
      el.setAttribute('aria-disabled','true');
      if('disabled' in el)el.disabled=true;
      el.classList.add('is-read-only-disabled');
    }else{
      if(el.getAttribute('title')===READ_ONLY_TOOLTIP)el.removeAttribute('title');
      el.removeAttribute('aria-disabled');
      el.classList.remove('is-read-only-disabled');
    }
  });
}
function guardCrudAction(action='CRUD',page=location.pathname){
  if(canCrud())return true;
  toast(READ_ONLY_TOOLTIP,'error');
  logActivitySafe({action:`DENIED_${action}`,module:page,detail:READ_ONLY_TOOLTIP,status:'FAILED',metadata:{user:currentUserIdentity(),reason:'READ_ONLY_ROLE',page,timestamp:new Date().toISOString()}});
  return false;
}
window.guardCrudAction=guardCrudAction;
function setAppAuthState(state){
const appRoot=document.getElementById("appRoot");
if(!appRoot)return;
appRoot.classList.remove("is-auth-checking","is-logged-out","is-logged-in");
appRoot.classList.add(state);
}

function isTruthyFlag(value){
const normalized=String(value??'').trim().toLowerCase();
return value===true||normalized==='true'||normalized==='1'||normalized==='yes';
}

function isPreviewBypassLoginEnabled(){
const environment=String(runtimeConfig.environment||"unknown").trim().toLowerCase();
const trustedPreviewEnvironments=new Set(["preview","deploy-preview","branch-deploy","development","dev","local"]);
return trustedPreviewEnvironments.has(environment)&&isTruthyFlag(runtimeConfig.previewBypassLogin);
}
function isTrustedDevelopmentEnvironment(){
const environment=String(runtimeConfig.environment||"unknown").trim().toLowerCase();
return new Set(["preview","deploy-preview","branch-deploy","development","dev","local"]).has(environment);
}

document.addEventListener('click',e=>{
  const target=e.target?.closest?.('[data-crud-action], [data-mv-delete], [data-mv-bulk-delete], [data-mv-bulk-edit], #sheetSubmitBtn, #pdfTransferImportBtn, [data-action="delete"], [data-action="edit"]');
  if(target&&!guardCrudAction(target.dataset?.crudAction||target.dataset?.action||'CRUD')){e.preventDefault();e.stopImmediatePropagation();}
},true);
document.addEventListener('submit',e=>{
  const id=e.target?.id||'';
  if((id==='sheetInputForm'||id==='rejectInForm'||e.target?.matches?.('[data-crud-form]'))&&!guardCrudAction('SUBMIT')){e.preventDefault();e.stopImmediatePropagation();}
},true);
document.addEventListener('dblclick',e=>{
  if(e.target?.closest?.('[data-mv-cell], [contenteditable="true"], .editable-cell')&&!guardCrudAction('INLINE_EDIT')){e.preventDefault();e.stopImmediatePropagation();}
},true);

async function loadRuntimeConfig(){
const endpoints=['/api/runtime-config','/.netlify/functions/api/runtime-config','/functions/api/runtime-config'];
let loaded=null;
for(const url of endpoints){
try{
const res=await fetch(url,{cache:'no-store'});
const data=await res.json().catch(()=>null);
if(!res.ok||!data||typeof data!=='object')continue;
loaded=data;
break;
}catch(_err){}
}
if(!loaded){
runtimeConfig={previewBypassLogin:false,environment:"unknown"};
console.warn('Runtime config unavailable, fallback login normal');
return;
}
runtimeConfig={previewBypassLogin:isTruthyFlag(loaded.previewBypassLogin),environment:String(loaded.environment||"unknown").toLowerCase()};
}

const INVENTORY_PRELOAD_SHEETS=["Kartu Stock","RPL","BULKY"];
const BARANG_COLUMNS=["tanggal","from","to","sku","namaBarang","qty","status","pic","keterangan"];
function isBarangHeaderLike(row){
const values=Array.isArray(row)?row:(row&&typeof row==="object"?BARANG_COLUMNS.map(key=>row[key]):[]);
const normalized=values.map(v=>String(v??"").trim().toLowerCase().replace(/\s+/g,""));
return normalized.includes("tanggal")&&normalized.includes("sku")&&(normalized.includes("namabarang")||normalized.includes("nama"));
}
function normalizeBarangRows(rows,startRowNumber=2){
const sourceRows=Array.isArray(rows)?rows:[];
const headerOffset=sourceRows.length&&isBarangHeaderLike(sourceRows[0])?1:0;
return sourceRows
.map((row,index)=>({row,rowNumber:(Number(row?.rowNumber)||startRowNumber+index)-headerOffset}))
.filter(({row})=>row&&!(Array.isArray(row)?row.every(cell=>!String(cell??"").trim()):false))
.filter(({row})=>!isBarangHeaderLike(row))
.map(({row,rowNumber})=>{
if(row&&typeof row==="object"&&!Array.isArray(row))return {...row,rowNumber:Number(rowNumber)||Number(row.rowNumber)||startRowNumber};
const item={rowNumber};
BARANG_COLUMNS.forEach((key,index)=>{item[key]=Array.isArray(row)?row[index]??"":"";});
return item;
});
}
function normalizeBackendRows(payload){
if(Array.isArray(payload?.data))return normalizeBarangRows(payload.data,Number(payload?.startRow)||2);
if(Array.isArray(payload?.rows))return normalizeBarangRows(payload.rows,Number(payload?.startRow)||2);
if(Array.isArray(payload?.values))return normalizeBarangRows(payload.values,Number(payload?.startRow)||2);
return [];
}
function mergeLatestRows(oldRows=[],latestRows=[]){
const map=new Map();
oldRows.forEach(row=>map.set(Number(row?.rowNumber),row));
latestRows.forEach(row=>map.set(Number(row?.rowNumber),row));
return Array.from(map.values()).sort((a,b)=>Number(a?.rowNumber)-Number(b?.rowNumber));
}
function removeDeletedRows(oldRows=[],deletedRowNumbers=[]){
const deletedSet=new Set((deletedRowNumbers||[]).map(Number));
return (oldRows||[]).filter(row=>!deletedSet.has(Number(row?.rowNumber)));
}
function setModuleCache(key,rows){
const normalized=Array.isArray(rows)?rows:[];
MODULE_CACHE_MEMORY[key]=normalized;
if(isLargeCacheKey(key)){saveLargeCacheToDb(key,normalized);return;}
localStorage.setItem(key,JSON.stringify(normalized));
}
function getModuleCache(key){
if(Array.isArray(MODULE_CACHE_MEMORY[key]))return MODULE_CACHE_MEMORY[key];
if(isLargeCacheKey(key))return [];
try{return JSON.parse(localStorage.getItem(key)||"[]");}catch(_err){return [];}
}
function safeJsonParse(value,fallback=null,logError=true){
try{
if(!value||typeof value!=="string")return fallback;
return JSON.parse(value);
}catch(_err){
if(logError)console.warn("Invalid JSON cache/response:",value);
return fallback;
}
}
function setCacheSafe(key,data){
if(!Array.isArray(data)||data.length===0){console.warn("Skip empty cache",key);return;}
if(isLargeCacheKey(key)){setModuleCache(key,data);return;}
localStorage.setItem(key,JSON.stringify({timestamp:Date.now(),data}));
}
function getCacheData(key){
if(isLargeCacheKey(key))return getModuleCache(key);
const raw=localStorage.getItem(key);
const parsed=safeJsonParse(raw,null);
if(Array.isArray(parsed))return parsed;
if(parsed&&Array.isArray(parsed.data))return parsed.data;
if(raw!=null)localStorage.removeItem(key);
return [];
}
async function fetchJsonSafe(url,options={}){
const res=await fetch(url,options);
const text=await res.text();
const shouldLogInvalidJson=options?.silentInvalidJson!==true;
const contentType=String(res.headers.get('content-type')||'').toLowerCase();
const data=contentType.includes('json')?safeJsonParse(text,null,shouldLogInvalidJson):null;
if(data===null){
if(shouldLogInvalidJson)console.error("API returned non JSON:",url,`HTTP ${res.status}`,contentType||'unknown content-type');
return {res,data:{success:false,data:[],message:res.status>=500?`Layanan sementara tidak tersedia (HTTP ${res.status})`:"Response API bukan JSON"}};
}
return {res,data};
}
// Barcode master is session-only; remove the legacy oversized payload from prior releases.
localStorage.removeItem("inventory_barcode_master");
["barangMasukCache","barangKeluarCache","inventoryCache","movementCache","appDataCache"].forEach(key=>{const raw=localStorage.getItem(key);if(raw==="API OK")localStorage.removeItem(key);});
if(HAS_INDEXED_DB)["barangMasukCache","barangKeluarCache","inventoryCache","movementCache"].forEach(key=>{if(localStorage.getItem(key)!==null)localStorage.removeItem(key);});

let preloadPromise=null;
let isInitialDataLoaded=false;
let isPreloadStarted=false;
let isPreloadFinished=false;
let isUserLoggedIn=false;
let isAuthStateReady=false;
let isInitialDataApplied=false;
let isRendering=false;
let hasInitializedDataFlow=false;
let isSummaryOnlyLoaded=false;
let DASHBOARD_SUMMARY=null;
let DASHBOARD_RECENT={barangMasuk:[],barangKeluar:[]};
let DASHBOARD_MONTHLY_INSIGHT=null;
const DASHBOARD_SECTION_ERROR={summary:'',recent:'',insight:''};
const DASHBOARD_LOAD_STATE={summary:'idle',recent:'idle',insight:'idle'};
const DASHBOARD_REQUESTS={summary:null,recent:null,insight:null,generation:0,controllers:{summary:null,recent:null,insight:null}};
let dashboardSummaryRequestId=0;
let stockEntryController=null;
let settingsDatabaseController=null;
let inventorySyncStatusRequestId=0;
let inventorySyncStatusState="idle";
const LOADED_DETAIL_PAGES=new Set();
let hasRenderedInitial=false;
let lastRenderedData="";
const CACHE_FRESH_TTL_MS=3*60*1000;
function preparePublicShell(){
// Deliberately metadata/assets only: no inventory endpoint is touched pre-auth.
document.documentElement.dataset.cacheVersion=CACHE_VERSION;
if('requestIdleCallback' in window)window.requestIdleCallback(()=>void import('./router.js'),{timeout:1500});
}
async function hydrateAllDataOnInit({force=false,useCacheFirst=!force}={}){
if(!isAuthStateReady||!user)return null;
const authHeaders=await getAuthHeaders().catch(()=>({}));
if(!authHeaders.Authorization)return null;
const shouldUseCache=!!useCacheFirst&&!force;
const loadInventoryData=async()=>{
if(shouldUseCache&&hasValidData(window.mainDataCache))return window.mainDataCache;
return preloadInventoryData();
};
const loadBarangMasukData=async()=>{
if(shouldUseCache){const cached=normalizeBarangRows(getCacheData(MODULE_CACHE_KEYS.barangMasuk));if(cached.length)return cached;}
return loadBarangMasuk({mode:"full"});
};
const loadBarangKeluarData=async()=>{
if(shouldUseCache){const cached=normalizeBarangRows(getCacheData(MODULE_CACHE_KEYS.barangKeluar));if(cached.length)return cached;}
return loadBarangKeluar({mode:"full"});
};
const loadMovementData=async()=>{
if(shouldUseCache){const cached=getCacheData(MODULE_CACHE_KEYS.movement);if(cached.length)return cached;}
const {res,data:json}=await fetchJsonSafe('/api/movement?mode=full');
if(!res.ok||json?.success===false){console.error("INIT ERROR movement",json?.message||res.statusText);return [];}
const rows=Array.isArray(json?.data)?json.data:(Array.isArray(json?.rows)?json.rows:[]);
setCacheSafe(MODULE_CACHE_KEYS.movement,rows);return rows;
};
const results=await Promise.allSettled([
loadInventoryData(),loadBarangMasukData(),loadBarangKeluarData(),loadMovementData()
]);
results.forEach((res,i)=>{if(res.status==="rejected")console.error("INIT ERROR INDEX",i,res.reason);});
const [inventoryRes,barangMasukRes,barangKeluarRes,movementRes]=results;
const inventory=inventoryRes.status==="fulfilled"?inventoryRes.value:{};
const barangMasukRows=barangMasukRes.status==="fulfilled"?barangMasukRes.value:[];
const barangKeluarRows=barangKeluarRes.status==="fulfilled"?barangKeluarRes.value:[];
const movementRows=movementRes.status==="fulfilled"?movementRes.value:[];
applyData(inventory,{deferRender:true});
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.inventory=inventory;
window.APP_STATE.barangMasuk=Array.isArray(barangMasukRows)?barangMasukRows:[];
window.APP_STATE.barangKeluar=Array.isArray(barangKeluarRows)?barangKeluarRows:[];
window.APP_STATE.movement=Array.isArray(movementRows)?movementRows:[];
setCacheSafe(MODULE_CACHE_KEYS.barangMasuk,window.APP_STATE.barangMasuk);
setCacheSafe(MODULE_CACHE_KEYS.barangKeluar,window.APP_STATE.barangKeluar);
setCacheSafe(MODULE_CACHE_KEYS.kartuStock,Array.isArray(DATA["Kartu Stock"])?DATA["Kartu Stock"]:[]);
setCacheSafe(MODULE_CACHE_KEYS.rpl,Array.isArray(DATA["RPL"])?DATA["RPL"]:[]);
setCacheSafe(MODULE_CACHE_KEYS.bulky,Array.isArray(DATA["BULKY"])?DATA["BULKY"]:[]);
DATA["Barang Masuk"]=window.APP_STATE.barangMasuk;
DATA["Barang Keluar"]=window.APP_STATE.barangKeluar;
await saveCache(DATA);
return window.APP_STATE;
}
function preloadInventoryData(){return preloadMainData();}
function preloadMainData(){
if(window.mainDataCache){
console.log("[preloadData] gunakan cache global yang sudah ada");
return Promise.resolve(window.mainDataCache);
}
if(window.mainDataPromise){
console.log("[preloadData] gunakan promise global yang sedang berjalan");
return window.mainDataPromise;
}
console.time("preloadData");
window.mainDataPromise=(async()=>{
const entries=await Promise.all(INVENTORY_PRELOAD_SHEETS.map(async sheet=>{
const raw=await fetchSheet(sheet);
await new Promise(resolve=>scheduleUIWork(resolve));
const rows=await routeFetchedSourceRows(sheet,raw,{chunked:true});
return [sheet,rows];
}));
const freshData=Object.fromEntries(entries);
window.mainDataCache=freshData;
console.log("[preloadData] selesai fetch baru");
return freshData;
})().catch(err=>{
window.mainDataCache=null;
window.mainDataPromise=null;
throw err;
}).finally(()=>{
console.timeEnd("preloadData");
});
return window.mainDataPromise;
}

async function fetchUserProfile(authUserId,{verify=false}={}){
if(!authUserId)return null;
const query=supabase.from("users").select("full_name, role, username, email").eq("id",authUserId);
if(verify)query.abortSignal(AbortSignal.timeout(8000));
const {data,error}=await query.maybeSingle();
if(error){if(verify)throw error;console.error("Gagal mengambil profile user",error);return null;}
return data||null;
}

function profileInitials(name){return String(name||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toLocaleUpperCase('id-ID')||'—';}
function renderSidebarProfile(profile,authUser){
const accountMeta=document.querySelector(".account-meta");
if(!accountMeta)return;
const nameEl=accountMeta.querySelector("strong");
const roleEl=accountMeta.querySelector("small");
const fallbackEmail=String(profile?.email||authUser?.email||"").trim();
const fallbackUsername=String(profile?.username||"").trim();
const displayName=String(profile?.full_name||profile?.name||"").trim()||fallbackUsername||fallbackEmail;
const displayRole=String(profile?.role||"").trim()||"User";
if(nameEl){nameEl.textContent=displayName||"-";nameEl.title=displayName;}
const initials=document.getElementById('sidebarProfileInitials');if(initials)initials.textContent=profileInitials(displayName);
if(roleEl){roleEl.textContent=displayRole;roleEl.title=displayRole;}
}

function renderAuthState(){
const loadingScreen=document.getElementById("authLoadingScreen");
const appRoot=document.getElementById("appRoot");
const loginView=document.getElementById("loginView");
if(authChecking){
setAppAuthState("is-auth-checking");
if(loadingScreen){loadingScreen.hidden=false;loadingScreen.style.display="flex";loadingScreen.style.pointerEvents="auto";}
if(appRoot){appRoot.hidden=true;appRoot.style.display="none";}
if(loginView){loginView.hidden=true;loginView.style.display="none";}
return;
}
if(!user){
clearCurrentUser();
setAppAuthState("is-logged-out");
if(loadingScreen){loadingScreen.hidden=true;loadingScreen.style.display="none";loadingScreen.style.pointerEvents="none";}
if(appRoot){appRoot.hidden=true;appRoot.style.display="none";}
if(loginView){loginView.hidden=false;loginView.style.display="grid";}
return;
}
if(loadingScreen){
loadingScreen.hidden=true;
loadingScreen.style.display="none";
loadingScreen.style.pointerEvents="none";
}
setAppAuthState("is-logged-in");
if(loginView){loginView.hidden=true;loginView.style.display="none";}
if(appRoot){appRoot.hidden=false;appRoot.style.display="block";}
setCurrentUser({id:user?.id||null,isDeveloper:user?.id==="developer",name:"",email:String(user?.email||""),role:""});
}
async function bootApplication(){
const requestGeneration=++authRequestGeneration;
authChecking=true;
isAuthStateReady=false;
applyTheme();
mountAccentColors(document.getElementById('accentPicker'));
initPageVisibility();
renderAuthState();
preparePublicShell();
await loadRuntimeConfig();
let session=null, googleProfile=null, callbackMessage="";
try{
if(isPreviewBypassLoginEnabled()){
user={id:'preview-bypass',email:'preview@local'};
devProfile={full_name:'Developer',role:'Mode Development',username:'developer',email:'preview@local'};
}else{
session=await restoreSession({allowDeveloperSession:!googleLoginCallback&&isTrustedDevelopmentEnvironment()});
if(googleLoginCallback){
 history.replaceState(history.state,"",googleLoginCallback.cleanUrl);
 if(googleLoginCallback.error||!session){
  callbackMessage=googleLoginError(googleLoginCallback.error);
  session=null;
 }
}
if(requestGeneration!==authRequestGeneration)return;
if(session){
if(session?.isDeveloper){
user={id:"developer"};
devProfile=session.user||null;
}else{
// `getSession()` has already restored (and, when necessary, refreshed) the
// persisted Supabase session.  A temporary failure of the additional remote
// user validation must not throw that valid local session away on reload.
// API endpoints still validate the bearer token before returning protected data.
try{
const {data:userData,error:userErr}=await getAuthenticatedUser();
if(requestGeneration!==authRequestGeneration)return;
if(userErr)throw userErr;
user=userData?.user||session?.user||null;
}catch(userValidationError){
console.warn("Auth user validation failed; using restored session user",userValidationError);
user=session?.user||null;
if(!user)throw userValidationError;
}
}
}else{
user=null;
}
if(user&&(googleLoginCallback||user.app_metadata?.provider==="google")){
 googleProfile=await fetchUserProfile(user.id,{verify:true});
 if(!googleProfile?.role){
  user=null;
  callbackMessage=googleLoginError("wms_profile_missing");
  void supabase.auth.signOut({scope:"local"}).catch(()=>{});
 }
}
}
}catch(err){
console.error("Auth session check failed",err);
if(googleLoginCallback){
 history.replaceState(history.state,"",googleLoginCallback.cleanUrl);
 callbackMessage||=googleLoginError(googleLoginCallback.error);
}
user=null;
}finally{
if(requestGeneration!==authRequestGeneration)return;
authChecking=false;
isAuthStateReady=true;
renderAuthState();
}
isUserLoggedIn=!!user;
if(!user){bindLoginView(callbackMessage);if(window.lucide)lucide.createIcons();return;}
const profile=devProfile||googleProfile||await fetchUserProfile(user.id);
console.log("Profile public.users:",profile);
if(!profile){
console.warn("Profile tidak ditemukan / tidak bisa diakses. Pastikan RLS public.users mengizinkan select untuk user id sendiri.");
}
renderSidebarProfile(profile,user);
const loginUserSnapshot=toUserSnapshot(profile,user);
setCurrentUser({...getCurrentUser(),...loginUserSnapshot,isDeveloper:Boolean(session?.isDeveloper)});
clientEvents.login(!googleLoginCallback);
void loadFreshWarnings().catch(()=>{});
if(!appInitialized){
bindNav();bindEvents();bindLogoutButtons();setupSidebar();syncDeveloperMenuVisibility();renderFilters();applyRoleBasedUi();setMainContentLoading(true);document.getElementById("sheetInfo").textContent=SHEETS.join(", ");document.getElementById("spreadsheetInfo").textContent=SPREADSHEET_ID;renderRecentHistory();renderQuickResultCard(null,"","hint");renderState("results",`Ketik minimal ${SEARCH_STATE.minChars} huruf untuk mencari.`);routeFromPath(location.pathname);window.addEventListener("popstate",()=>routeFromPath(location.pathname));appInitialized=true;
}else{
syncDeveloperMenuVisibility();
}
await initAppData();
if(window.lucide)lucide.createIcons();
}

// Static module dependencies (notably runtime config) can finish after the DOM
// event has already fired. In that case an event listener alone never runs.
if(document.readyState==="loading"){
window.addEventListener("DOMContentLoaded",bootApplication,{once:true});
}else{
void bootApplication();
}
window.addEventListener("auth:logout",async()=>{
const logoutIdentity=currentUserIdentity();
rejectEntryController?.dispose();rejectEntryController=null;isBarangRejectLoading=false;BARANG_REJECT_STATE.loading=false;BARANG_REJECT_STATE.refreshing=false;REJECT_REQUEST_IDS.clear();
STATS_STATE.controller?.abort();STATS_STATE._normalizedRows=null;STATS_STATE.loadedAt=0;STATS_STATE.loading=false;STATS_STATE.promise=null;
++authRequestGeneration;
notificationCenter?.clear();
historyGtController?.dispose();historyGtController=null;inventoryHistoryController?.dispose();inventoryHistoryController=null;gtOrdersController?.dispose();gtOrdersController=null;advanceSearchController?.dispose();advanceSearchController=null;document.getElementById('advanceSearchApp')?.replaceChildren();
allSkuNotesController?.dispose();allSkuNotesController=null;document.getElementById('allSkuNotesApp')?.replaceChildren();
warningEvidenceController?.dispose();warningEvidenceController=null;skuCatalogPhotoController?.dispose();skuCatalogPhotoController=null;catalogController?.dispose();catalogController=null;document.getElementById("catalogApp")?.replaceChildren();
fileManagerController?.dispose();fileManagerController=null;document.getElementById("fileManagerRoot")?.replaceChildren();
archiveManagerController?.dispose();archiveManagerController=null;archiveSourcesPromise=null;archiveSourcesLoaded=false;archiveSourcesError='';++ARCHIVE_STATE.requestId;ARCHIVE_STATE.loadingList=false;ARCHIVE_STATE.loadingData=false;ARCHIVE_SOURCES.splice(0,ARCHIVE_SOURCES.length,...BUILTIN_ARCHIVE_SOURCES.map(source=>({...source})));ARCHIVE_STATE.selectedSpreadsheetKey='';ARCHIVE_STATE.selectedSheet='';ARCHIVE_STATE.cache={};ARCHIVE_STATE.sheetList=[];
document.getElementById('assetStoreEditor')?.remove();document.getElementById('profileForm')?.reset();

INVENTORY_VERSION_STATE.controller?.abort();
++INVENTORY_VERSION_STATE.generation;INVENTORY_VERSION_STATE.inFlight=null;
SPREADSHEET_LIVE_STATE.page='';SPREADSHEET_LIVE_STATE.checkedAt=0;
INVENTORY_VERSION_STATE.versions=null;INVENTORY_VERSION_STATE.pendingSources.clear();
TRANSACTION_PAGE_CACHE.clearSource('barang_masuk');
TRANSACTION_PAGE_CACHE.clearSource('barang_keluar');
TRANSACTION_PREFETCH_IN_FLIGHT.clear();
TRANSACTION_PREFETCH_FAILED.clear();
LOCATION_STATE.summary=null;LOCATION_STATE.rows=[];LOCATION_STATE.pageCache.clear();LOCATION_STATE.detailCache.clear();
clearTimeout(ANOMALY_STATE._searchDebounce);
warningScan.controller?.abort();
warningScan={controller:null,pending:null,result:null};
Object.assign(ANOMALY_STATE,{rows:[],total:0,page:1,summary:null,checkedAt:null,isLoading:false,error:'',partial:false});
anomalySummary?.replaceChildren();
renderAnomalyRowsOnly();
Object.keys(MODULE_CACHE_MEMORY).forEach(key=>delete MODULE_CACHE_MEMORY[key]);
Object.keys(DATA).forEach(key=>delete DATA[key]);
if(window.APP_STATE){window.APP_STATE.inventory={};window.APP_STATE.barangMasuk=[];window.APP_STATE.barangKeluar=[];window.APP_STATE.movement=[];}
for(const key of [...LARGE_CACHE_KEYS,ANOMALY_CACHE_KEY])localStorage.removeItem(key);
void clearCache();
++dashboardSummaryRequestId;
++inventorySyncStatusRequestId;
settingsDatabaseController?.dispose();settingsDatabaseController=null;
const notificationSettingsRoot=document.getElementById('notificationSettings');if(notificationSettingsRoot){notificationSettingsRoot.replaceChildren();notificationSettingsRoot.hidden=true;notificationSettingsRoot.onchange=null;}
stockEntryController?.dispose();stockEntryController=null;balikanEntryController?.dispose();balikanEntryController=null;
BALIKAN_STATE.requestId+=1;BALIKAN_STATE.requestController?.abort();window.currentTripSheet='';window.BALIKAN_ROWS=[];BALIKAN_STATE.sheetCache={};BALIKAN_STATE.dynamicColumnCache={};
user=null;
devProfile=null;
authChecking=false;
isUserLoggedIn=false;
isAuthStateReady=false;
hasInitializedDataFlow=false;
preloadPromise=null;
isPreloadStarted=false;
isPreloadFinished=false;
window.mainDataPromise=null;
DASHBOARD_SUMMARY=null;
isSummaryOnlyLoaded=false;
window.__inventorySyncStatus=null;
inventorySyncStatusState="idle";
clearCurrentUser();

showLoginView();
await logLogout({...logoutIdentity,module:"Auth",page:location.pathname,details:{method:"MANUAL"}});
});

function bindLoginView(callbackMessage=""){
const form=document.getElementById("loginForm"),emailEl=document.getElementById("email"),passwordEl=document.getElementById("password"),loginBtn=document.getElementById("loginBtn"),errorMsg=document.getElementById("formError"),errorText=errorMsg?.querySelector("span"),togglePasswordBtn=document.getElementById("togglePassword"),signupForm=document.getElementById("signupForm"),signupError=document.getElementById("signupError"),signupErrorText=signupError?.querySelector("span"),signupLink=document.getElementById("signupLink"),loginLink=document.getElementById("loginLink"),googleLoginBtn=document.getElementById("googleLoginBtn"),divider=document.querySelector(".divider"),rememberRow=document.querySelector(".remember-row"),loginLine=document.getElementById("loginLine"),signupBtn=document.getElementById("signupBtn"),signupAccessModal=document.getElementById("signupAccessModal"),signupAccessForm=document.getElementById("signupAccessForm"),signupAccessPassword=document.getElementById("signupAccessPassword"),signupAccessError=document.getElementById("signupAccessError"),signupAccessErrorText=signupAccessError?.querySelector("span");
if(!form||form.dataset.bound==="1")return;
let signupAccessGranted=false;
const showError=(message)=>{if(!errorMsg||!errorText)return;errorText.textContent=message||"";errorMsg.hidden=!message;errorMsg.style.display=message?"flex":"none";if(window.lucide)lucide.createIcons();};
const showSignupError=(message)=>{if(!signupError||!signupErrorText)return;signupErrorText.textContent=message||"";signupError.hidden=!message;signupError.style.display=message?"flex":"none";if(window.lucide)lucide.createIcons();};
const setLoading=(isLoading)=>{const labelEl=loginBtn.querySelector("span");const spinnerEl=loginBtn.querySelector(".btn-spinner");loginBtn.disabled=isLoading;loginBtn.classList.toggle("is-loading",isLoading);if(labelEl)labelEl.textContent=isLoading?"Memproses":"Login";if(spinnerEl)spinnerEl.hidden=!isLoading;loginBtn.style.cursor=isLoading?"not-allowed":"";};
const setSignupLoading=(isLoading)=>{const labelEl=signupBtn?.querySelector("span");const spinnerEl=signupBtn?.querySelector(".btn-spinner");if(!signupBtn)return;signupBtn.disabled=isLoading;signupBtn.classList.toggle("is-loading",isLoading);if(labelEl)labelEl.textContent=isLoading?"Memproses":"Sign Up";if(spinnerEl)spinnerEl.hidden=!isLoading;};
const showAuthMode=(mode)=>{const isSignup=mode==="signup";if(signupForm)signupForm.hidden=!isSignup;form.hidden=isSignup;if(googleLoginBtn)googleLoginBtn.hidden=isSignup;if(divider)divider.hidden=isSignup;if(rememberRow)rememberRow.hidden=isSignup;if(loginLine)loginLine.hidden=!isSignup;if(signupLink?.parentElement)signupLink.parentElement.hidden=isSignup;showError("");showSignupError("");if(window.lucide)lucide.createIcons();};
const showSignupAccessError=(message)=>{if(!signupAccessError||!signupAccessErrorText)return;signupAccessErrorText.textContent=message||"";signupAccessError.hidden=!message;};
const closeSignupAccessModal=()=>{if(!signupAccessModal)return;signupAccessModal.hidden=true;document.body.classList.remove("signup-access-open");signupAccessForm?.reset();showSignupAccessError("");signupLink?.focus();};
const openSignupAccessModal=()=>{if(!signupAccessModal)return;signupAccessModal.hidden=false;document.body.classList.add("signup-access-open");showSignupAccessError("");if(window.lucide)lucide.createIcons();requestAnimationFrame(()=>signupAccessPassword?.focus());};
const emailRegex=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mapSignupError=(err)=>{const msg=String(err?.message||"").toLowerCase();if(msg.includes("email")&&(msg.includes("already")||msg.includes("registered")||msg.includes("exists")||msg.includes("duplicate")))return "Email sudah dipakai.";if(msg.includes("username")&&(msg.includes("exists")||msg.includes("duplicate")||msg.includes("already")))return "Username sudah dipakai.";if(err?.code==="23505"&&String(err?.details||"").toLowerCase().includes("username"))return "Username sudah dipakai.";if(err?.code==="23505")return "Email sudah dipakai.";return err?.message||"Sign up gagal. Coba lagi.";};
const ensureSignupIdentityAvailable=async(email,username)=>{const [{data:emailUsers,error:emailError},{data:usernameUsers,error:usernameError}]=await Promise.all([supabase.from("users").select("id").eq("email",email).limit(1),supabase.from("users").select("id").eq("username",username).limit(1)]);if(emailError)throw emailError;if(usernameError)throw usernameError;if(emailUsers?.length)throw new Error("Email already registered");if(usernameUsers?.length)throw new Error("Username already exists");};
togglePasswordBtn?.addEventListener("click",(e)=>{e.preventDefault();passwordEl.type=passwordEl.type==="password"?"text":"password";const isVisible=passwordEl.type==="text";togglePasswordBtn.setAttribute("aria-pressed",String(isVisible));togglePasswordBtn.innerHTML=`<i data-lucide="${isVisible?"eye":"eye-off"}"></i>`;if(window.lucide)lucide.createIcons();});
signupLink?.addEventListener("click",(e)=>{e.preventDefault();openSignupAccessModal();});
signupAccessForm?.addEventListener("submit",(e)=>{e.preventDefault();if(signupAccessPassword?.value!==SIGNUP_ACCESS_PASSWORD){showSignupAccessError("Password akses salah. Silakan coba lagi.");signupAccessPassword?.select();return;}signupAccessGranted=true;closeSignupAccessModal();showAuthMode("signup");document.getElementById("signupFullName")?.focus();});
signupAccessModal?.querySelectorAll("[data-signup-access-close]").forEach(el=>el.addEventListener("click",closeSignupAccessModal));
document.addEventListener("keydown",(e)=>{if(e.key==="Escape"&&!signupAccessModal?.hidden)closeSignupAccessModal();});
loginLink?.addEventListener("click",(e)=>{e.preventDefault();signupAccessGranted=false;showAuthMode("login");});
form.addEventListener("submit",async (e)=>{e.preventDefault();showError("");setLoading(true);const requestGeneration=++authRequestGeneration;try{const loginInput=emailEl.value.trim();const {data,error}=await loginWithEmailPassword(loginInput,passwordEl.value);if(error)throw error;if(requestGeneration!==authRequestGeneration)return;if(data?.mode==="dev"){user={id:"developer"};devProfile=data.user;}else{const {data:sessionData,error:sessionError}=await supabase.auth.getSession();if(sessionError)throw sessionError;if(!sessionData?.session?.access_token)throw new Error("Sesi login tidak memiliki access token.");const {data:userData,error:userErr}=await supabase.auth.getUser();if(userErr)throw userErr;user=userData?.user||null;devProfile=null;}authChecking=false;isAuthStateReady=true;isUserLoggedIn=!!user;hasInitializedDataFlow=false;DASHBOARD_SUMMARY=null;isSummaryOnlyLoaded=false;window.__inventorySyncStatus=null;inventorySyncStatusState="idle";renderAuthState();if(user){const profile=devProfile||await fetchUserProfile(user.id);renderSidebarProfile(profile,user);const loginUserSnapshot=toUserSnapshot(profile,user);setCurrentUser({...getCurrentUser(),...loginUserSnapshot,isDeveloper:data?.mode==="dev"||profile?.isDeveloper===true});clientEvents.login(false);void loadFreshWarnings().catch(()=>{});if(!appInitialized){bindNav();bindEvents();bindLogoutButtons();setupSidebar();syncDeveloperMenuVisibility();renderFilters();applyRoleBasedUi();setMainContentLoading(true);document.getElementById("sheetInfo").textContent=SHEETS.join(", ");document.getElementById("spreadsheetInfo").textContent=SPREADSHEET_ID;renderRecentHistory();renderQuickResultCard(null,"","hint");renderState("results",`Ketik minimal ${SEARCH_STATE.minChars} huruf untuk mencari.`);routeFromPath(location.pathname);window.addEventListener("popstate",()=>routeFromPath(location.pathname));appInitialized=true;}else{syncDeveloperMenuVisibility();setMainContentLoading(true);}void initAppData();applyRoleBasedUi();}}catch(err){logLogin({module:"Auth",page:"/login",failed:true,username:emailEl.value.trim(),result:"FAILED",details:{username:emailEl.value.trim(),reason:"INVALID_CREDENTIALS"}});showError(err?.message||"Login gagal. Coba lagi.");}finally{setLoading(false);}});
signupForm?.addEventListener("submit",async(e)=>{e.preventDefault();showSignupError("");if(!signupAccessGranted){showAuthMode("login");openSignupAccessModal();return;}const fullNameInput=document.getElementById("signupFullName"),usernameInput=document.getElementById("signupUsername"),emailInput=document.getElementById("signupEmail"),passwordInput=document.getElementById("signupPassword"),confirmPasswordInput=document.getElementById("signupConfirmPassword");const fullName=fullNameInput?.value?.trim()||"";const username=usernameInput?.value?.trim()||"";const email=emailInput?.value?.trim().toLowerCase()||"";const password=passwordInput?.value||"";const confirmPassword=confirmPasswordInput?.value||"";if(!fullName||!username||!email||!password||!confirmPassword)return showSignupError("Semua field wajib diisi.");if(username.includes(" "))return showSignupError("Username tidak boleh mengandung spasi.");if(!emailRegex.test(email))return showSignupError("Format email tidak valid.");if(password!==confirmPassword)return showSignupError("Confirm password harus sama.");setSignupLoading(true);try{await ensureSignupIdentityAvailable(email,username);const {data:authData,error:signupErr}=await supabase.auth.signUp({email,password});console.log("auth signup result",authData,signupErr);if(signupErr)throw signupErr;const authUserId=authData?.user?.id;if(!authUserId)throw new Error("Gagal mendapatkan ID user.");console.log("user id",authUserId);const profilePayload={id:authUserId,email,username,full_name:fullName,role:"Warga KST"};console.log("payload public.users",profilePayload);const {error:profileErr}=await supabase.from("users").upsert(profilePayload,{onConflict:"id"});if(profileErr){console.log("error save profile",profileErr);const profileMsg=String(profileErr?.message||"").toLowerCase();if(profileErr?.code==="42501"||profileMsg.includes("row-level security")||profileMsg.includes("rls"))return showSignupError("Akun berhasil dibuat, tapi profile gagal disimpan.");throw profileErr;}await logActivity({user_id:authUserId,user_name:fullName||username||email,role:"Warga KST",action:"REGISTER_SUCCESS",module:"Auth",detail:`User baru terdaftar: ${username||email}`,reference:authUserId,status:"SUCCESS",metadata:{email,username}});signupForm.reset();signupAccessGranted=false;showAuthMode("login");showError("Registrasi berhasil. Silakan login.");}catch(err){showSignupError(mapSignupError(err));}finally{setSignupLoading(false);}});
googleLoginBtn?.addEventListener("click",async()=>{
 showError("");
 googleLoginBtn.disabled=true;
 googleLoginBtn.setAttribute("aria-busy","true");
 try{
  await loginWithGoogle();
 }catch(error){
  const unavailable=/provider is not enabled|unsupported provider/i.test(error?.message||"");
  showError(googleLoginError(unavailable?"google_provider_disabled":error?.code));
  googleLoginBtn.disabled=false;
  googleLoginBtn.removeAttribute("aria-busy");
 }
});
window.addEventListener("pageshow",()=>{
 if(googleLoginBtn){googleLoginBtn.disabled=false;googleLoginBtn.removeAttribute("aria-busy");}
});
showAuthMode("login");
showError(callbackMessage);
form.dataset.bound="1";
}
function handleSequentialPageShortcut(event){
 if(!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.isComposing||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)||(!isUserLoggedIn&&!isPreviewBypassLoginEnabled()))return;
 event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
 if([...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some(dialog=>dialog.getClientRects().length))return;
 const links=[...document.querySelectorAll('.side-link[data-route][data-page]')].filter(link=>!link.hidden&&!link.disabled&&link.style.display!=='none'&&!link.hasAttribute('data-page-inactive')&&(link.dataset.page!=='activity-log'||isActivityLogAllowed())&&(link.dataset.page!=='archive-sources'||canManageArchiveSources()));
 const page=getActivePage(),active=page==='detail'?'search':page==='barang-reject'?getBarangRejectNavPage():page,index=links.findIndex(link=>link.dataset.page===active);
 if(index<0)return;const next=links[index+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)];if(next){navigateTo(next.dataset.route);closeSidebarMobile();}
}
function bindNav(){
 document.addEventListener('keydown',handleSequentialPageShortcut,true);
 document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const menu=document.querySelector('[data-account-menu]');if(menu&&!menu.hidden){menu.hidden=true;const toggle=document.querySelector('[data-account-menu-toggle]');toggle?.setAttribute('aria-expanded','false');toggle?.focus();}});
document.querySelectorAll("[data-open-profile]").forEach(button=>button.addEventListener("click",()=>{const menu=document.querySelector("[data-account-menu]");if(menu)menu.hidden=true;document.querySelector("[data-account-menu-toggle]")?.setAttribute("aria-expanded","false");navigateTo("/profile");closeSidebarMobile();}));
document.querySelectorAll(".side-link[data-route]").forEach(btn=>btn.addEventListener("click",()=>{if(btn.dataset.route==="/activity-log"&&!isActivityLogAllowed()){navigateTo("/dashboard");closeSidebarMobile();return;}navigateTo(btn.dataset.route);closeSidebarMobile();}));
document.querySelectorAll("[data-sidebar-parent]").forEach(btn=>btn.addEventListener("click",()=>toggleSidebarMenu(btn.dataset.sidebarParent)));
}
async function refreshMovementTableData(mode,{deletedRowNumbers=[]}={}){
const sheetName=mode==='in'?'Barang Masuk':'Barang Keluar';
await refreshSheetByLatestMerge(sheetName,{deletedRowNumbers});
TABLE_STATE[mode].selected.clear();
renderDataTablePage(mode,sheetName,false);
}

function bindEvents(){setupEditableTableGrid();searchInput?.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey){event.preventDefault();void openSearchResultOnEnter();}});searchInput?.addEventListener("input",e=>scheduleSearchFilter(e.target?.value||""));statsFilter?.addEventListener("change",updateStats);darkBtnHeader?.addEventListener("click",toggleDark);refreshToggleHeader?.addEventListener("click",triggerManualRefresh);const din=debounce(()=>loadTransactionTablePage("in",{page:1,search:inSearch?.value}),400),dout=debounce(()=>loadTransactionTablePage("out",{page:1,search:outSearch?.value}),400);inSearch?.addEventListener("input",din);outSearch?.addEventListener("input",dout);window.addEventListener("resize",()=>{document.querySelectorAll("[data-col-filter-menu]:not([hidden])").forEach(menu=>positionColumnFilterMenu(menu));document.querySelectorAll(".mv-columns.open").forEach(panel=>positionColumnMenu(panel.id.replace("mv-cols-","")));});document.addEventListener("change",e=>{const t=e.target;if(t?.matches("[data-mv-filter]")){const m=t.dataset.mvMode,st=TABLE_STATE[m];if(t.id===`mv-sort-${m}`){st.remoteSort=null;st.sort=t.value||"latest";st.page=1;loadTransactionTablePage(m,{page:1});}else{st.pageSize=Number(t.value)||25;st.page=1;loadTransactionTablePage(m,{page:1,limit:st.pageSize});}}if(t?.closest("[data-col-filter-menu]")&&t?.matches('input[type="checkbox"]')){const menu=t.closest("[data-col-filter-menu]");const mode=menu.dataset.mode,col=menu.dataset.col;const selected=[...menu.querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value);const st=mode==='balikan'?ensureBalikanFilterState():(TABLE_STATE[mode]||{});ensureColumnFilterState(mode);if(!st.columnFilters)st.columnFilters={};st.columnFilters[col]=selected;st.openFilterCol=col;if(mode==='balikan')scheduleBalikanRender(false,250);else rerenderTableWithScrollRestore(mode,true);}});document.addEventListener("input",e=>{const t=e.target;if(!t?.matches("[data-col-filter-search]"))return;const q=clean(t.value);const menu=t.closest("[data-col-filter-menu]");menu?.querySelectorAll("[data-opt-item]").forEach(item=>{item.style.display=!q||clean(item.textContent).includes(q)?"":"none";});});document.addEventListener("click",e=>{const syncRetry=e.target.closest("[data-retry-sync-status]");if(syncRetry){loadInventorySyncStatus().catch(err=>console.error("Inventory sync status retry failed",err));return;}const dashboardRetry=e.target.closest("[data-retry-dashboard-summary]");if(dashboardRetry){DASHBOARD_SECTION_ERROR.summary='';loadDashboardSummary().catch(err=>console.error("Dashboard summary retry failed",err));return;}if(e.target.closest('[data-retry-dashboard-recent]')){DASHBOARD_SECTION_ERROR.recent='';loadDashboardRecentTransactions().catch(()=>{DASHBOARD_SECTION_ERROR.recent='Gagal memuat data';updateDashboard();});return;}if(e.target.closest('[data-retry-dashboard-insight]')){DASHBOARD_SECTION_ERROR.insight='';loadDashboardMonthlyInsight().catch(()=>{DASHBOARD_SECTION_ERROR.insight='Gagal memuat data';updateDashboard();});return;}if(e.target.closest('[data-retry-search]')){runSearch();return;}const btn=e.target.closest("[data-search-page]");if(!btn)return;changeSearchPage(Number(btn.dataset.searchPage)||0);});anomalySeverity?.addEventListener("change",()=>applyAnomalyFilters(true));
searchInput?.addEventListener("focus",()=>{if(!searchModalOpen)openSearchModal();});
document.getElementById("btnScanSku")?.addEventListener("click",()=>{logActivitySafe({action:"SCAN_BARCODE_SKU",module:"Search",detail:"User membuka scanner barcode SKU",status:"SUCCESS"});openBarcodeScanner("searchInput",handleSearchScanResult);});
btnScanBalikan?.addEventListener("click",()=>openBalikanScanner());
balikanSheetSelect?.addEventListener("change",async(e)=>{await selectBalikanSheet(e.target.value||"");});
balikanSearchInput?.addEventListener("input",e=>{window.balikanSearchKeyword=e.target.value||"";BALIKAN_STATE.exactScanSku="";BALIKAN_STATE.selectedSkuRowNumber=null;BALIKAN_STATE.selectedSkuSheetName="";BALIKAN_STATE.selectedSkuValue="";syncBalikanSkuStepper();clearTimeout(BALIKAN_STATE.searchDebounceTimer);BALIKAN_STATE.searchDebounceTimer=setTimeout(()=>saveBalikanSearchHistory(window.balikanSearchKeyword),320);scheduleBalikanRender(false,300);});
document.querySelector('.balikan-sku-stepper')?.addEventListener('click',e=>{const button=e.target.closest('[data-balikan-sku-step]');if(button&&!button.disabled)stepBalikanSku(Number(button.dataset.balikanSkuStep));});
syncBalikanSkuStepper();
renderBalikanSearchHistory();
balikanSearchHistory?.addEventListener("click",e=>{const removeBtn=e.target.closest("[data-balikan-history-remove]");if(removeBtn){e.stopPropagation();removeBalikanSearchHistory(decodeURIComponent(removeBtn.dataset.balikanHistoryRemove||""));return;}const chip=e.target.closest("[data-balikan-history]");if(chip){applyBalikanSearchHistory(decodeURIComponent(chip.dataset.balikanHistory||""));return;}if(e.target.closest("[data-balikan-history-clear]"))clearBalikanSearchHistory();});
balikanSortSelect?.addEventListener("change",e=>{BALIKAN_STATE.sortBy=e.target.value||"default";scheduleBalikanRender(false,250);});
btnResetBalikanFilter?.addEventListener("click",resetBalikanSearch);
btnExportBalikanCsv?.addEventListener("click",()=>exportBalikanFilteredCsv());
balikanSummary?.addEventListener("click",e=>{const btn=e.target.closest('[data-balikan-location-select]');if(btn)handleBalikanLocationSelect(btn);});
balikanAutoCheckToggle?.addEventListener("change",e=>toggleBalikanAutoCheck(e.target?.checked===true));
initBalikanAutoCheckPreference();syncBalikanAutoCheckToggle();
document.getElementById("scannerCloseBtn")?.addEventListener("click",closeScannerModal);
document.getElementById("scannerCloseBtnText")?.addEventListener("click",closeScannerModal);
document.querySelector("[data-scanner-close]")?.addEventListener("click",closeScannerModal);
document.getElementById("scannerRetryBtn")?.addEventListener("click",()=>openScannerModal());
document.getElementById("scannerFileBtn")?.addEventListener("click",()=>document.getElementById("scannerFileInput")?.click());
document.getElementById("scannerFileInput")?.addEventListener("change",event=>{const file=event.target.files?.[0];event.target.value='';if(file)void openScannerModal(file);});
window.addEventListener("keydown",handleSearchShortcuts);
const clearHistoryBtn=document.getElementById("clearSearchHistory");
clearHistoryBtn?.addEventListener("click",clearSearchHistory);
document.getElementById("recentSearch")?.addEventListener("click",e=>{const btn=e.target.closest("[data-history]");if(!btn)return;searchInput.value=decodeURIComponent(btn.dataset.history||"");SEARCH_STATE.inputValue=searchInput.value;SEARCH_STATE.filterValue=searchInput.value;runSearch();});
anomalyType?.addEventListener("change",()=>applyAnomalyFilters(true));anomalySearch?.addEventListener("input",e=>scheduleAnomalySearch(e.target?.value||""));
bindSheetInputForm();
bindArchiveEvents();
bindAssetStoreEvents();
document.addEventListener("click",e=>{const btn=e.target.closest("[data-mv-action]");if(btn){const mode=btn.dataset.mvMode;const action=btn.dataset.mvAction;if(action==="reset")return resetMovementFilter(mode);if(action==="retry")return loadTransactionTablePage(mode,{page:TABLE_STATE[mode].page});if(action==="export")return exportFilteredCsv(mode);if(action==="prev"||action==="next")return paginateRows(mode,action);if(action==="toggle-filter"){document.getElementById(`mv-filters-${mode}`)?.classList.toggle("open");}if(action==="columns"){toggleColumnMenu(mode);return;}return;}
if(e.target.closest(".document-link-btn"))return;
const mvCell=e.target.closest('[data-mv-cell]');if(mvCell){const mode=mvCell.dataset.mode,row=Number(mvCell.dataset.row),field=mvCell.dataset.field;const item=TABLE_STATE[mode].rows.find(r=>r.rowNumber===row);if(item)startInlineEdit(mvCell,item,field,item[field],{showSaveButton:false,onSave:async({value,oldValue,td})=>{td.classList.add('is-saving');td.innerHTML="<span class='btn-spinner-inline' aria-hidden='true'></span>";let out={};let res;try{res=await fetch(mode==='in'?'/api/barang-masuk/bulk-update':'/api/barang-keluar/bulk-update',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rowNumbers:[row],updates:{[field]:value}})});out=await res.json();if(!res.ok||!out?.success)throw new Error(out?.message||'Gagal update');item[field]=value;const moduleName=mode==='in'?'barang-masuk':'barang-keluar';const sheetName=mode==='in'?'Barang Masuk':'Barang Keluar';const localRows=updateLocalRow(moduleName,row,field,value);const targetRows=updateCacheRow(moduleName,row,field,value);DATA[sheetName]=localRows;saveCache(DATA);td.innerHTML='';td.textContent=value||'-';td.dataset.value=value||'';td.dataset.oldValue=value||'';console.log('INLINE SUCCESS UPDATE UI',{rowNumber:row,field,newValue:value,tdText:td.textContent});toast('Data berhasil diupdate','success');logActivitySafe({action:mode==='in'?'EDIT_BARANG_MASUK':'EDIT_BARANG_KELUAR',module:mode==='in'?'Barang Masuk':'Barang Keluar',detail:`Edit ${field} row ${row}`,status:'SUCCESS'});}finally{td.classList.remove('is-saving');}}});return;}
const mvDelete=e.target.closest('[data-mv-delete]');if(mvDelete){const mode=mvDelete.dataset.mvDelete,row=Number(mvDelete.dataset.row);showConfirmModal({title:'Hapus Data',message:'Yakin ingin hapus data ini?',confirmText:'Hapus',cancelText:'Batal',type:'danger',onConfirm:async()=>{const st=TABLE_STATE[mode];st.deletingRows.add(row);renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);try{const res=await fetch(mode==='in'?`/api/barang-masuk/${row}`:`/api/barang-keluar/${row}`,{method:'DELETE'});const out=await res.json();if(!res.ok||!out?.success)throw new Error(out?.message||'Gagal hapus');await refreshMovementTableData(mode,{deletedRowNumbers:[row]});toast('Data berhasil dihapus','success');logActivitySafe({action:mode==='in'?'DELETE_BARANG_MASUK':'DELETE_BARANG_KELUAR',module:mode,status:'SUCCESS'});}catch(err){toast('Gagal menghapus data','error');}finally{st.deletingRows.delete(row);renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);}}});return;}
const bulkDelete=e.target.closest('[data-mv-bulk-delete]');if(bulkDelete){const mode=bulkDelete.dataset.mvBulkDelete,selectedSet=getSelectedSet(mode),rows=[...selectedSet];if(!rows.length)return;showConfirmModal({title:'Bulk Delete',message:`Hapus ${rows.length} item?`,confirmText:'Hapus',cancelText:'Batal',type:'danger',onConfirm:async()=>{const st=TABLE_STATE[mode];st.bulkDeleting=true;renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);try{const res=await fetch(mode==='in'?'/api/barang-masuk/bulk-delete':'/api/barang-keluar/bulk-delete',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rowNumbers:rows})});const out=await res.json();if(!res.ok||!out?.success)throw new Error(out?.message||'Gagal bulk delete');await refreshMovementTableData(mode,{deletedRowNumbers:rows});toast('Data berhasil dihapus','success');}catch(err){toast('Gagal menghapus data','error');}finally{st.bulkDeleting=false;renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);}}});return;}
const bulkEdit=e.target.closest('[data-mv-bulk-edit]');if(bulkEdit){const mode=bulkEdit.dataset.mvBulkEdit,selectedSet=getSelectedSet(mode),rows=[...selectedSet];if(!rows.length)return;const formHtml=`<div class='mv-bulk-edit-modal'><div class='subtitle'>${rows.length} item dipilih</div><div class='mv-bulk-edit-grid'><label>Tanggal<input id='mvBulkTanggal' class='search-lg' placeholder='Tanggal'></label><label>From<input id='mvBulkFrom' class='search-lg' placeholder='From'></label><label>To<input id='mvBulkTo' class='search-lg' placeholder='To'></label><label>SKU<input id='mvBulkSku' class='search-lg' placeholder='SKU'></label><label>Nama Barang<input id='mvBulkNamaBarang' class='search-lg' placeholder='Nama Barang'></label><label>Qty<input id='mvBulkQty' class='search-lg' placeholder='Qty' type='number'></label><label>Status<input id='mvBulkStatus' class='search-lg' placeholder='Status'></label><label>PIC<input id='mvBulkPic' class='search-lg' placeholder='PIC'></label><label>Keterangan<input id='mvBulkKeterangan' class='search-lg' placeholder='Keterangan'></label></div></div>`;showConfirmModal({title:'Bulk Edit',message:formHtml,allowHtmlMessage:true,confirmText:'Simpan Perubahan',cancelText:'Batal',onConfirm:()=>{const updates={};const map=[['tanggal','mvBulkTanggal'],['from','mvBulkFrom'],['to','mvBulkTo'],['sku','mvBulkSku'],['namaBarang','mvBulkNamaBarang'],['qty','mvBulkQty'],['status','mvBulkStatus'],['pic','mvBulkPic'],['keterangan','mvBulkKeterangan']];for(const [key,id] of map){const raw=(document.getElementById(id)?.value??'');const value=String(raw).trim();if(value!=="")updates[key]=key==='qty'?Number(value):value;}if(!Object.keys(updates).length){toast('Isi minimal 1 field untuk update','error');return;}fetch(mode==='in'?'/api/barang-masuk/bulk-update':'/api/barang-keluar/bulk-update',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rowNumbers:rows,updates})}).then(async r=>({ok:r.ok,out:await r.json()})).then(({ok,out})=>{if(!ok||!out?.success)throw new Error(out?.message||'Gagal bulk edit');TABLE_STATE[mode].rows.forEach(r=>{if(selectedSet.has(r.rowNumber))Object.assign(r,updates);});selectedSet.clear();renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);toast('Bulk edit berhasil','success');}).catch(err=>toast(err?.message||'Gagal bulk edit','error'));}});return;}
const accountToggle=e.target.closest("[data-account-menu-toggle]"),accountMenu=document.querySelector("[data-account-menu]");
if(accountToggle){if(accountMenu){accountMenu.hidden=!accountMenu.hidden;accountToggle.setAttribute("aria-expanded",String(!accountMenu.hidden));}return;}
if(accountMenu&&!e.target.closest(".account-card")){accountMenu.hidden=true;document.querySelector("[data-account-menu-toggle]")?.setAttribute("aria-expanded","false");}
const closeBtn=e.target.closest("[data-mv-columns-close]");if(closeBtn){closeColumnMenus();return;}
if(!e.target.closest(".mv-column-dropdown-wrap"))closeColumnMenus();
const toggle=e.target.closest("[data-col-filter-toggle]");if(toggle){const mode=toggle.dataset.mode,col=toggle.dataset.col;document.querySelectorAll(`[data-col-filter-menu][data-mode="${mode}"]`).forEach(menu=>menu.hidden=true);const menu=document.querySelector(`[data-col-filter-menu][data-mode="${mode}"][data-col="${col}"]`);if(menu){menu.hidden=!menu.hidden;const st=TABLE_STATE[mode];if(st)st.openFilterCol=menu.hidden?"":col;if(mode==='balikan'){const balikanState=ensureBalikanFilterState();balikanState.openFilterCol=menu.hidden?'':col;}if(!menu.hidden)positionColumnFilterMenu(menu);}return;}
if(e.target.closest("[data-col-filter-menu]")){const menu=e.target.closest("[data-col-filter-menu]");const mode=menu.dataset.mode,col=menu.dataset.col;const st=mode==='balikan'?ensureBalikanFilterState():(TABLE_STATE[mode]||{});ensureColumnFilterState(mode);if(e.target.matches("[data-col-filter-clear]")){st.columnFilters[col]=[];st.openFilterCol=col;if(mode==='balikan')scheduleBalikanRender(false,0);else rerenderTableWithScrollRestore(mode,true);}if(e.target.matches("[data-col-filter-all]")){const rowsSource=mode==='balikan'?((BALIKAN_STATE.filterState?.rows)||[]):(st.rows||[]);const applier=mode==='balikan'?applyBalikanTableFilters:applyTableFilters;st.columnFilters[col]=getUniqueOptions(applier(rowsSource,mode,col),col);st.openFilterCol=col;if(mode==='balikan')scheduleBalikanRender(false,0);else rerenderTableWithScrollRestore(mode,true);}return;}
document.querySelectorAll("[data-col-filter-menu]").forEach(menu=>menu.hidden=true);Object.values(TABLE_STATE).forEach(st=>{if(st)st.openFilterCol="";});ensureBalikanFilterState().openFilterCol="";});}
document.addEventListener('change',e=>{const sel=e.target.closest('[data-mv-select]');if(sel){const mode=sel.dataset.mvSelect,row=Number(sel.dataset.row),selectedSet=getSelectedSet(mode);if(sel.checked)selectedSet.add(row);else selectedSet.delete(row);renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);return;}const all=e.target.closest('[data-mv-select-all]');if(all){const mode=all.dataset.mvSelectAll;const st=TABLE_STATE[mode],selectedSet=getSelectedSet(mode);const pageRows=st.filtered;pageRows.forEach(r=>all.checked?selectedSet.add(r.rowNumber):selectedSet.delete(r.rowNumber));renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);}});
window.addEventListener("keydown",e=>{if(e.key==="Escape")closeColumnMenus();});
function getBarangRejectNavPage(){return `barang-reject-${BARANG_REJECT_STATE.activeTab==='dashboard'?'dashboard':BARANG_REJECT_STATE.activeTab==='masuk'?'masuk':BARANG_REJECT_STATE.activeTab==='keluar'?'keluar':'input'}`;}
const PAGE_DATA_LOADS=new Map();
let detailHydrationPromise=null;
let detailHydrationNeedsRefresh=false;
function renderMetricPlaceholders(labels){return labels.map(label=>`<div class='metric'><div class='k'>${esc(label)}</div><div class='v'><span class='mv-skeleton-cell short'></span></div></div>`).join('');}
function renderDataSkeletonRows(columns,rows=6){return Array.from({length:rows},()=>`<tr class='mv-skeleton-row' aria-hidden='true'>${Array.from({length:columns},()=>"<td><span class='mv-skeleton-cell'></span></td>").join('')}</tr>`).join('');}
function renderPageDataStatus(page){
const root=document.getElementById(`page-${page}`);if(!root)return;
const state=PAGE_DATA_LOADS.get(page);let status=root.querySelector('[data-page-data-status]');
if(!state?.loading&&!state?.error){status?.remove();root.removeAttribute('data-data-loading');return;}
if(!status){status=document.createElement('div');status.dataset.pageDataStatus='';status.className='page-data-status';status.setAttribute('role','status');const dataArea=root.querySelector('.table-wrap');if(dataArea)dataArea.before(status);else root.appendChild(status);}
root.toggleAttribute('data-data-loading',!!state.loading);status.replaceChildren();
const label=document.createElement('span');label.textContent=state.error?'Data belum dapat dimuat. '+state.error:'Memuat data…';status.appendChild(label);
if(state.error){const retry=document.createElement('button');retry.className='btn-ghost';retry.textContent='Coba lagi';retry.onclick=()=>{void startPageDataLoad(page);};status.appendChild(retry);}
}
function startPageDataLoad(page){
const pending=PAGE_DATA_LOADS.get(page);if(pending?.promise)return pending.promise;
const state={loading:true,error:'',promise:null};PAGE_DATA_LOADS.set(page,state);renderPageDataStatus(page);
state.promise=Promise.resolve().then(()=>loadDetailPageData(page)).then(()=>{LOADED_DETAIL_PAGES.add(page);window.__isDataReady=true;}).catch(error=>{state.error=error?.message||'Gagal memuat data';console.error('Page data load failed',error);}).finally(()=>{
state.loading=false;state.promise=null;
if(getActivePage()===page)rerenderCurrentPage({force:true});
renderPageDataStatus(page);
});return state.promise;
}
function showPage(page){syncBalikanShortcutListeners(page==="balikan-store");if(page!=='history-gt'){historyGtController?.dispose();historyGtController=null;}if(page!=='riwayat-gudang'){inventoryHistoryController?.dispose();inventoryHistoryController=null;}if(page!=='orderan-gt'&&page!=='detail'){gtOrdersController?.dispose();gtOrdersController=null;}if(page!=='advance-search'){advanceSearchController?.dispose();advanceSearchController=null;}if(page==='file-manager')if(page!=='anomaly'){warningEvidenceController?.dispose();warningEvidenceController=null;}if(page!=='detail'){skuCatalogPhotoController?.dispose();skuCatalogPhotoController=null;}if(page==='balikan-store')setupBalikanEntry();if(SCANNER_STATE.session&&SCANNER_STATE.session.ownerPage!==page)void closeScannerModal();
document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));document.getElementById(`page-${page}`)?.classList.remove("hidden");
document.querySelectorAll(".side-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page||(page==="barang-reject"&&b.dataset.page===getBarangRejectNavPage())));
syncActiveSidebarParent(page);invalidateInactiveTransactionRequests(page);setMainContentLoading(false);
if(page==="barang-reject"){ensureBarangRejectLoaded();renderBarangRejectPage();return;}
if(page==="detail"){return;}
if(page==='history-gt'){
 historyGtController ??= mountHistoryGt(document.getElementById('historyGtApp'),{read:async signal=>{
  const {res,data}=await fetchJsonSafe('/api/history-gt',{signal,cache:'no-store'});
  if(!res.ok||!data?.success)throw Error(data?.message||'Gagal memuat History GT.');
  return data;
 }});
 return;
}
if(page==='orderan-gt'){
 gtOrdersController ??= mountGtOrders(document.getElementById('orderanGtApp'),{navigate:navigateTo,read:async signal=>{
  const {res,data}=await fetchJsonSafe('/api/orderan-gt',{signal,cache:'no-store'});
  if(!res.ok||!data?.success)throw Error(data?.message||'Gagal memuat Orderan GT.');
  if(data.source?.sheetId!==1863892024)throw Error('Versi data PERMINTAAN GT belum tersedia. Coba perbarui beberapa saat lagi.');
  return data;
 }});
 return;
}
if(page==='riwayat-gudang'){
 inventoryHistoryController ??= mountInventoryHistory(document.getElementById('inventoryHistoryApp'),{read:async (params,signal)=>{
  const {res,data}=await fetchJsonSafe('/api/inventory-history?'+params,{signal,cache:'no-store'});
  if(!res.ok||!data?.success)throw Error(data?.message||'Gagal memuat riwayat gudang.');
  return data;
 }});
 return;
}
if(page==='advance-search'){renderAdvanceSearchPage();return;}
if(page==="locations"){setMainContentLoading(false);renderLocationsPage();return;}
if(page==="sku-notes"){setMainContentLoading(false);renderAllSkuNotesPage({refresh:true});return;}
if(page==="stock-aging"){renderStockAgingPage();return;}
if(page==="stats"){void updateStats();return;}
if(page==="search"){pageLog('CariData','init');restoreSearchResults();return;}
if(page==="catalog"){setMainContentLoading(false);renderCatalogPage();return;}
if(page==="file-manager"){renderFileManagerPage();return;}
if(page==="archive-sources"){renderArchiveManagerPage();return;}
if(page==="arsip"){pageLog('Arsip','init');renderArchivePage();return;}
if(page==="profile"){loadPersonalProfile();return;}
if(page==="asset-store"){pageLog('Asset','init');renderAssetStorePage();return;}
if(page==="barang-masuk"||page==="barang-keluar"){setMainContentLoading(false);loadDetailPageData(page).then(()=>{LOADED_DETAIL_PAGES.add(page);window.__isDataReady=true;}).catch(err=>{if(err?.name!=="AbortError")console.error("Transaction page load failed",err);});return;}
if(page==='dashboard'&&!DASHBOARD_SUMMARY){pageLog('Dashboard','init');setMainContentLoading(false);void loadDashboardPayload().catch(err=>console.error('Dashboard revalidation failed',err));}
// Render controls and headings before any inventory hydration starts.
const dataPages=['abc-analisis','stok-minus','cycle-count','movement','balikan-store'];
if(dataPages.includes(page)&&!LOADED_DETAIL_PAGES.has(page)&&!PAGE_DATA_LOADS.get(page)?.promise)PAGE_DATA_LOADS.set(page,{loading:true,error:'',promise:null});
rerenderCurrentPage({force:true});
if(['dashboard','settings','anomaly','activity-log','sku-notes','import-pdf-transfer','sheet-input'].includes(page))return;
if(!["dashboard","search"].includes(page)&&!LOADED_DETAIL_PAGES.has(page))void startPageDataLoad(page);
}
function pageTitleFromPath(path){return String(path||"/").replace(/^\//,"").split("/").filter(Boolean).map(x=>x.replaceAll("-"," ").replace(/\b\w/g,c=>c.toUpperCase())).join(" / ")||"Dashboard";}
let lastLoggedPath=null;
function navigateTo(path){const from=location.pathname;if(path===from){routeFromPath(path);return;}history.pushState({},"",path);routeFromPath(path);}
function navigateToSku(sku){const cleanSku=String(sku||"" ).trim();if(!cleanSku)return;navigateTo(`/sku/${encodeURIComponent(cleanSku)}`);}
function goBackToPreviousPage(){if(window.history.length>1){window.history.back();return;}navigateTo('/search');}
function showLoginView(){
syncBalikanShortcutListeners(false);
if(isPreviewBypassLoginEnabled()){routeFromPath(location.pathname);return;}
authChecking=false;
user=null;
const loginForm=document.getElementById("loginForm");
const emailInput=document.getElementById("email");
const passwordInput=document.getElementById("password");
const rememberMeInput=document.getElementById("rememberMe");
if(loginForm)loginForm.reset();
if(emailInput)emailInput.value="";
if(passwordInput)passwordInput.value="";
if(rememberMeInput)rememberMeInput.checked=false;
renderAuthState();
bindLoginView();
}

function routeFromPath(path){
if(!user){
if(isPreviewBypassLoginEnabled()){history.replaceState({},"","/");return showPage("dashboard");}
return showLoginView();
}
if(isRouteHidden(path,collectNavPages(),readHiddenPages())){history.replaceState({},"","/");return showPage("dashboard");}
globalThis.__clientEvents?.visit(path);
if(path==="/")return showPage("dashboard");if(path==="/riwayat-gudang")return showPage("riwayat-gudang");if(path==="/history-gt")return showPage("history-gt");if(path==="/orderan-gt")return showPage("orderan-gt");if(path==="/catalog")return showPage("catalog");if(path==="/search")return showPage("search");if(path==="/advance-search")return showPage("advance-search");if(path==="/sku-notes")return showPage("sku-notes");if(path==="/barang-reject"||path==="/barang-reject/dashboard"){BARANG_REJECT_STATE.activeTab="dashboard";return showPage("barang-reject");}if(path==="/barang-reject/masuk"){BARANG_REJECT_STATE.activeTab="masuk";return showPage("barang-reject");}if(path==="/barang-reject/keluar"){BARANG_REJECT_STATE.activeTab="keluar";return showPage("barang-reject");}if(path==="/barang-reject/input"){BARANG_REJECT_STATE.activeTab="input";return showPage("barang-reject");}if(path==="/barang-masuk")return showPage("barang-masuk");if(path==="/barang-keluar")return showPage("barang-keluar");if(path==="/accuracy-dashboard"||path==="/accuracy"||path==="/dashboard-akurasi")return showPage("stats");if(path==="/abc-analisis")return showPage("abc-analisis");if(path==="/stock-aging")return showPage("stock-aging");if(path==="/statistics"){history.replaceState({},"","/");return showPage("dashboard");}if(path==="/locations"||path==="/location"||path==="/lokasi")return showPage("locations");if(path==="/profile")return showPage("profile");if(path==="/settings")return showPage("settings");if(path==="/sheet-input")return showPage("sheet-input");if(path==="/file-manager")return showPage("file-manager");if(path==="/archive-sources"){if(!canManageArchiveSources()){history.replaceState({},"","/");return showPage("dashboard");}return showPage("archive-sources");}if(path==="/arsip")return showPage("arsip");if(path==="/asset-store")return showPage("asset-store");if(path==="/cycle-count")return showPage("cycle-count");if(path==="/movement")return showPage("movement");if(path==="/balikan-store")return showPage("balikan-store");if(path==="/import-pdf-transfer")return showPage("import-pdf-transfer");if(path==="/activity-log"){if(!isActivityLogAllowed()){history.replaceState({},"","/");return showPage("dashboard");}return showPage("activity-log");}if(path==="/ai-assistant"){if(!window.__aiAssistantDeveloper){history.replaceState({},"","/");return showPage("dashboard");}return showPage("ai-assistant");}if(path==="/anomaly"){history.replaceState({},"","/warning");return showPage("anomaly");}if(path==="/warning")return showPage("anomaly");if(path==="/stok-minus")return showPage("stok-minus");if(path.startsWith("/sku/")){currentSku=decodeURIComponent(path.split("/sku/")[1]||"");showPage("detail");if(currentSku)showDetail(currentSku);return;}showPage("dashboard");}
function canManageArchiveSources(){return archiveDeveloperRole(getCurrentUserRole())||isDeveloperUser();}
function syncDeveloperMenuVisibility(){
const archiveMenu=document.querySelector('[data-page="archive-sources"]');if(archiveMenu)archiveMenu.hidden=!canManageArchiveSources();
const activityLogMenu=document.querySelector('.side-link[data-page="activity-log"]');
if(activityLogMenu)activityLogMenu.style.display=isActivityLogAllowed()?"":"none";
const aiAssistantMenu=document.querySelector('[data-page="ai-assistant"]');if(aiAssistantMenu)aiAssistantMenu.hidden=!window.__aiAssistantDeveloper;
applyPageVisibility();
}
function setupSidebar(){openSidebar.onclick=()=>document.body.classList.add("sidebar-open");closeSidebar.onclick=()=>closeSidebarFn();sidebarOverlay.onclick=()=>closeSidebarFn();initSidebarMenus();initSidebarCollapse();window.addEventListener("resize",handleDesktopSidebarMode);}
function getSidebarMenuState(){
const defaults={data:false,"monitoring-stok":false,inventory:false,"barang-reject":false,sistem:false};
const saved=safeJsonParse(localStorage.getItem(SIDEBAR_MENU_STATE_KEY),null,false);
return saved&&typeof saved==="object"?{...defaults,...saved}:defaults;
}
function setSidebarMenuOpen(key,isOpen,{persist=true}={}){
if(!key)return;
const group=document.querySelector(`[data-menu-group="${key}"]`),button=document.querySelector(`[data-sidebar-parent="${key}"]`);
if(!group||!button)return;
group.classList.toggle("is-open",isOpen);
button.setAttribute("aria-expanded",String(isOpen));
if(persist){const state=getSidebarMenuState();state[key]=isOpen;localStorage.setItem(SIDEBAR_MENU_STATE_KEY,JSON.stringify(state));}
}
function toggleSidebarMenu(key){
const group=document.querySelector(`[data-menu-group="${key}"]`);
setSidebarMenuOpen(key,!group?.classList.contains("is-open"));
}
function syncActiveSidebarParent(page){
document.querySelectorAll("[data-menu-group]").forEach(group=>{
const hasActive=!!group.querySelector(".side-link.active");
group.classList.toggle("has-active",hasActive);
if(hasActive)setSidebarMenuOpen(group.dataset.menuGroup,true,{persist:false});
});
}
function initSidebarMenus(){
const state=getSidebarMenuState();
document.querySelectorAll("[data-sidebar-parent]").forEach(btn=>setSidebarMenuOpen(btn.dataset.sidebarParent,state[btn.dataset.sidebarParent]!==false,{persist:false}));
const active=document.querySelector(".side-link[data-page].active");
if(active)syncActiveSidebarParent(active.dataset.page);
}

function initSidebarCollapse(){const saved=localStorage.getItem("sidebar_collapsed")==="true";const desktop=window.innerWidth>=900;document.body.classList.toggle("sidebar-collapsed",desktop&&saved);if(!sidebarToggle)return;sidebarToggle.onclick=()=>{if(window.innerWidth<900)return;const collapsed=document.body.classList.toggle("sidebar-collapsed");localStorage.setItem("sidebar_collapsed",String(collapsed));};}
function handleDesktopSidebarMode(){if(window.innerWidth<900){document.body.classList.remove("sidebar-collapsed");return;}const saved=localStorage.getItem("sidebar_collapsed")==="true";document.body.classList.toggle("sidebar-collapsed",saved);}
function closeSidebarFn(){document.body.classList.remove("sidebar-open");}
function closeSidebarMobile(){if(window.innerWidth<900)closeSidebarFn();}
async function openCacheDb(){
return await new Promise((resolve,reject)=>{
const req=indexedDB.open(IDB_NAME,IDB_VERSION);
req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(IDB_STORE))db.createObjectStore(IDB_STORE,{keyPath:"sheet"});};
req.onsuccess=()=>resolve(req.result);
req.onerror=()=>reject(req.error||new Error("Gagal membuka IndexedDB"));
});
}
async function loadCache(){
try{
const db=await openCacheDb();
const rows=await new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,"readonly");const rq=tx.objectStore(IDB_STORE).getAll();rq.onsuccess=()=>resolve(rq.result||[]);rq.onerror=()=>reject(rq.error);});
const parsed={};
for(const sheet of [...INVENTORY_PRELOAD_SHEETS,"Barang Masuk","Barang Keluar"]){const hit=rows.find(r=>r.sheet===sheet);parsed[sheet]=Array.isArray(hit?.rows)?hit.rows:[];}
return parsed;
}catch(err){console.warn("IndexedDB load failed, fallback ke fetch API langsung", err);return null;}
}
async function saveCache(data){
try{
const db=await openCacheDb();
await new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,"readwrite");const st=tx.objectStore(IDB_STORE);for(const sheet of [...INVENTORY_PRELOAD_SHEETS,"Barang Masuk","Barang Keluar"]){st.put({sheet,rows:Array.isArray(data?.[sheet])?data[sheet]:[],updatedAt:Date.now(),version:CACHE_VERSION});}tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error);});
localStorage.setItem(CACHE_KEYS.lastSync,String(Date.now()));
localStorage.setItem(CACHE_KEYS.version,CACHE_VERSION);
updateSyncTime();
}catch(err){console.warn("IndexedDB save failed", err); }
}
function isCacheFresh(ttlMs=CACHE_FRESH_TTL_MS){const ts=Number(localStorage.getItem(CACHE_KEYS.lastSync)||0);return !!ts&&(Date.now()-ts)<ttlMs;}
function hasValidData(data){
return data && typeof data==="object" && Object.keys(data).some(key=>Array.isArray(data[key])&&data[key].length>0);
}
async function clearCache(){
try{const db=await openCacheDb();await new Promise((resolve,reject)=>{const tx=db.transaction(IDB_STORE,"readwrite");const rq=tx.objectStore(IDB_STORE).clear();rq.onsuccess=()=>resolve(true);rq.onerror=()=>reject(rq.error);});}catch(_){}
localStorage.removeItem(CACHE_KEYS.lastSync);localStorage.removeItem(CACHE_KEYS.version);
}
function applyData(newData,{fromCache=false,deferRender=true}={}){
window.APP_STATE=window.APP_STATE||{};
const preservedMasuk=Array.isArray(window.APP_STATE.barangMasuk)?window.APP_STATE.barangMasuk:(Array.isArray(DATA["Barang Masuk"])?DATA["Barang Masuk"]:[]);
const preservedKeluar=Array.isArray(window.APP_STATE.barangKeluar)?window.APP_STATE.barangKeluar:(Array.isArray(DATA["Barang Keluar"])?DATA["Barang Keluar"]:[]);
for(const sheet of SHEETS){
if(sheet==="Barang Masuk"){DATA[sheet]=Array.isArray(newData?.[sheet])&&newData[sheet].length?newData[sheet]:preservedMasuk;continue;}
if(sheet==="Barang Keluar"){DATA[sheet]=Array.isArray(newData?.[sheet])&&newData[sheet].length?newData[sheet]:preservedKeluar;continue;}
DATA[sheet]=Array.isArray(newData?.[sheet])?newData[sheet]:[];
}
window.APP_STATE.barangMasuk=Array.isArray(DATA["Barang Masuk"])?DATA["Barang Masuk"]:[];
window.APP_STATE.barangKeluar=Array.isArray(DATA["Barang Keluar"])?DATA["Barang Keluar"]:[];
window.APP_STATE.data={...(newData||{}),barangMasuk:window.APP_STATE.barangMasuk,barangKeluar:window.APP_STATE.barangKeluar};
console.log("STATE SUMMARY",{
barangMasuk:window.APP_STATE.barangMasuk?.length||0,
barangKeluar:window.APP_STATE.barangKeluar?.length||0
});
const hasAnyData = SHEETS.some(sheet => (DATA[sheet]||[]).length>0);
window.__isDataReady = hasAnyData;
console.log("DATA READY", window.__isDataReady);
scheduleRebuildSkuCache();
apiConnected=true;
updateRefreshMeta({changed:true,fromCache});
updateApiState();
updateSyncTime();
updateSettings();
if(deferRender){scheduleUIWork(()=>rerenderCurrentPage({fromCache}));return;}
setMainContentLoading(false);
rerenderCurrentPage({fromCache});
}

function applyManualRefreshLastSync(){
const nowTs=Date.now();
localStorage.setItem(CACHE_KEYS.lastSync,String(nowTs));
console.log("MANUAL REFRESH UPDATE LAST SYNC",nowTs);
updateSyncTime();
if(typeof updateSettingsDashboard==='function')updateSettingsDashboard();
console.log("LAST SYNC UPDATED",localStorage.getItem(CACHE_KEYS.lastSync));
}

function scheduleUIWork(cb,{timeout=120,delay=16}={}){
const runner=()=>setTimeout(cb,delay);
if(typeof window.requestIdleCallback==="function")return window.requestIdleCallback(runner,{timeout});
return setTimeout(cb,delay);
}
function runChunked(items,worker,{chunkSize=500,timeout=80}={}){
const list=Array.isArray(items)?items:[];let index=0;
return new Promise((resolve,reject)=>{
const step=()=>{
try{const end=Math.min(index+chunkSize,list.length);for(;index<end;index++)worker(list[index],index);if(index<list.length){scheduleUIWork(step,{timeout,delay:0});return;}resolve();}
catch(err){reject(err);}
};
scheduleUIWork(step,{timeout,delay:0});
});
}
function updateRefreshMeta({module,changed=false,fromCache=false}={}){
const now=Date.now();
if(fromCache)REFRESH_STATE.cacheVersion+=1;
if(changed){REFRESH_STATE.dataVersion+=1;if(module)REFRESH_STATE.modules[module]=(REFRESH_STATE.modules[module]||0)+1;}
if(changed||fromCache)REFRESH_STATE.lastRefreshAt=now;
}
function setRefreshIndicator(active,msg="Refreshing..."){
REFRESH_STATE.isRefreshing=!!active;
if(active){setStatus("loading",msg);refreshToggleHeader?.classList.add("is-syncing");refreshToggleHeader?.setAttribute("aria-label",msg);if(refreshToggleHeader)refreshToggleHeader.title=msg;}
else{refreshToggleHeader?.classList.remove("is-syncing");syncRefreshButton();}
updateSyncUI();
}
let renderTimer=null;
function scheduleRenderDashboard(){
clearTimeout(renderTimer);
renderTimer=setTimeout(()=>{renderDashboard();},100);
}
function getActivePage(){
const active=document.querySelector(".page:not(.hidden)");
return active?.id?.replace("page-","")||"dashboard";
}
function renderDashboard(){updateDashboard();}

function getBarangMasukRows(){return Array.isArray(window.APP_STATE?.barangMasuk)?window.APP_STATE.barangMasuk:[];}
function getBarangKeluarRows(){return Array.isArray(window.APP_STATE?.barangKeluar)?window.APP_STATE.barangKeluar:[];}
function sheetChecksum(rows){
const list=Array.isArray(rows)?rows:[];
const last=list.length?list[list.length-1]:null;
const tail=(last&&typeof last==="object")?Object.values(last).slice(0,4).join("|"):String(last??"");
return `${list.length}:${tail}`;
}
function buildRenderSignature(page=getActivePage()){
const masuk=getBarangMasukRows();
const keluar=getBarangKeluarRows();
const mLast=masuk.length?String(masuk[masuk.length-1]?.rowNumber??masuk[masuk.length-1]?.sku??""):"";
const kLast=keluar.length?String(keluar[keluar.length-1]?.rowNumber??keluar[keluar.length-1]?.sku??""):"";
const kartu=(DATA["Kartu Stock"]||[]);
const rpl=(DATA["RPL"]||[]);
const bulky=(DATA["BULKY"]||[]);
return `${page}|m:${masuk.length}:${mLast}|k:${keluar.length}:${kLast}|ks:${sheetChecksum(kartu)}|rpl:${sheetChecksum(rpl)}|bulky:${sheetChecksum(bulky)}|ready:${window.__isDataReady?"1":"0"}`;
}

function updateLocalRow(moduleName,rowNumber,field,value){
const stateKey=moduleName==='barang-masuk'?'barangMasuk':'barangKeluar';
window.APP_STATE=window.APP_STATE||{};
const rows=Array.isArray(window.APP_STATE[stateKey])?window.APP_STATE[stateKey]:[];
const row=rows.find(r=>Number(r.rowNumber)===Number(rowNumber));
if(row)row[field]=value;
window.APP_STATE[stateKey]=rows;
return rows;
}
function updateCacheRow(moduleName,rowNumber,field,value){
const cacheKey=moduleName==='barang-masuk'?MODULE_CACHE_KEYS.barangMasuk:MODULE_CACHE_KEYS.barangKeluar;
const rows=getCacheData(cacheKey)||[];
const row=rows.find(r=>Number(r.rowNumber)===Number(rowNumber));
if(row)row[field]=value;
setCacheSafe(cacheKey,rows);
setModuleCache(cacheKey,rows);
return rows;
}

function rerenderCurrentPage({fromCache=false,force=false}={}){
if(isRendering)return;
const currentPage=getActivePage();
const nextSignature=buildRenderSignature(currentPage);
if(!force&&hasRenderedInitial&&nextSignature===lastRenderedData)return;
isRendering=true;
try{
setMainContentLoading(false);
const page=currentPage;
if(page==="dashboard")updateDashboard();
if(page==="stats")updateStats();
if(page==="abc-analisis")renderAbcAnalisisPage();
if(page==="stock-aging")renderStockAgingPage();
if(page==="locations")renderLocationsPage();
if(page==="detail"&&currentSku)showDetail(currentSku);
if(page==="search"&&String(lastQuery||"").trim()){SEARCH_STATE.filterValue=lastQuery;runSearch();}
if(page==="barang-masuk")renderDataTablePage("in","Barang Masuk",true);
if(page==="barang-keluar")renderDataTablePage("out","Barang Keluar",true);
if(page==="anomaly")renderAnomalyPage();
if(page==="stok-minus")renderStokMinusPage();
if(page==="cycle-count")renderCycleCountPage();
if(page==="movement")renderMovementPage();
if(page==="barang-reject")renderBarangRejectPage();
if(page==="import-pdf-transfer")renderImportPdfTransferPage();
if(page==="activity-log")renderActivityLogPage();
if(page==="sku-notes")renderAllSkuNotesPage();
if(page==="settings")renderSettingsPage();
if(page==="sheet-input")bindSheetInputForm();
if(page==="catalog")renderCatalogPage();
if(page==="file-manager")renderFileManagerPage();
if(page==="archive-sources")renderArchiveManagerPage();
if(page==="arsip")renderArchivePage();
if(page==="asset-store")renderAssetStorePage();
if(page==="balikan-store")renderBalikanTable(true);
if(fromCache)setStatus("ready","");
hasRenderedInitial=true;
lastRenderedData=nextSignature;
renderPageDataStatus(page);
}finally{
isRendering=false;
}
}
async function refreshInventoryFull(){
setStatus("loading","Inventory refreshing...");
const freshData={};
const sheet="Kartu Stock";
const raw=await fetchSheet(sheet);
await new Promise(resolve=>scheduleUIWork(resolve));
freshData[sheet]=await routeFetchedSourceRows(sheet,raw,{chunked:true});
console.log("FETCH RESULT",sheet,Array.isArray(raw)?raw.length:0);
console.log("PARSED DATA",sheet,freshData[sheet].length);
return freshData;
}
async function refreshRplFull(){
const raw=await fetchSheet("RPL");
const rows=await routeFetchedSourceRows("RPL",raw,{chunked:true});
return rows;
}
async function refreshBulkyFull(){
const raw=await fetchSheet("BULKY");
const rows=await routeFetchedSourceRows("BULKY",raw,{chunked:true});
console.log("FETCH RESULT BULKY",Array.isArray(raw)?raw.length:0);
return rows;
}
async function refreshBarangMasukFull(){
const {res,data:json}=await fetchJsonSafe('/api/barang-masuk?mode=full');
if(!res.ok||!json?.success)throw new Error(json?.message||res.statusText||'Gagal refresh Barang Masuk');
const data=normalizeBackendRows(json);
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.barangMasuk=data;
setCacheSafe("barangMasukCache",data);
return data;
}
async function refreshBarangKeluarFull(){
const {res,data:json}=await fetchJsonSafe('/api/barang-keluar?mode=full');
if(!res.ok||!json?.success)throw new Error(json?.message||res.statusText||'Gagal refresh Barang Keluar');
const data=normalizeBackendRows(json);
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.barangKeluar=data;
setCacheSafe("barangKeluarCache",data);
return data;
}
async function refreshTransaksiFull({render=true}={}){
const [barangMasukRes,barangKeluarRes]=await Promise.allSettled([
refreshBarangMasukFull(),
refreshBarangKeluarFull()
]);
if(barangMasukRes.status==='fulfilled'){
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.barangMasuk=barangMasukRes.value;
DATA['Barang Masuk']=barangMasukRes.value;
setCacheSafe('barangMasukCache',barangMasukRes.value);
}else console.error('REFRESH ERROR BARANG MASUK',barangMasukRes.reason);
if(barangKeluarRes.status==='fulfilled'){
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.barangKeluar=barangKeluarRes.value;
DATA['Barang Keluar']=barangKeluarRes.value;
setCacheSafe('barangKeluarCache',barangKeluarRes.value);
}else console.error('REFRESH ERROR BARANG KELUAR',barangKeluarRes.reason);
if(render){
renderDataTablePage("in","Barang Masuk",true);
renderDataTablePage("out","Barang Keluar",true);
scheduleRenderDashboard();
}
return {barangMasukRes,barangKeluarRes};
}
async function refreshInventoryGroupFull(){
const [inventoryRes,rplRes,bulkyRes]=await Promise.allSettled([
refreshInventoryFull(),
refreshRplFull(),
refreshBulkyFull()
]);
const parsedKartuStock=inventoryRes.status==='fulfilled'&&Array.isArray(inventoryRes.value?.["Kartu Stock"])?inventoryRes.value["Kartu Stock"]:[];
const parsedRpl=rplRes.status==='fulfilled'&&Array.isArray(rplRes.value)?rplRes.value:[];
const parsedBulky=bulkyRes.status==='fulfilled'&&Array.isArray(bulkyRes.value)?bulkyRes.value:[];
DATA["Kartu Stock"]=parsedKartuStock;
DATA["RPL"]=parsedRpl;
DATA["BULKY"]=parsedBulky;
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.inventory={"Kartu Stock":parsedKartuStock,"RPL":parsedRpl,"BULKY":parsedBulky};
window.APP_STATE.data={...(window.APP_STATE.data||{}),...window.APP_STATE.inventory};
console.log("MANUAL REFRESH APPLY INVENTORY",{kartuStock:parsedKartuStock.length,rpl:parsedRpl.length,bulky:parsedBulky.length});
if(rplRes.status==='rejected')console.error('REFRESH ERROR RPL',rplRes.reason);
if(bulkyRes.status==='rejected')console.error('REFRESH ERROR BULKY',bulkyRes.reason);
return {inventoryRes,rplRes,bulkyRes,parsedKartuStock,parsedRpl,parsedBulky};
}
async function syncData({force=false,silent=true}={}){
if(REFRESH_STATE.isRefreshing||isSyncing){REFRESH_STATE.refreshQueue.push({force,silent,skippedAt:Date.now()});return REFRESH_STATE.refreshPromise||false;}
isSyncing=true;
setRefreshIndicator(true,"Refreshing...");
if(!force&&!silent&&Object.keys(DATA).length===0){setStatus("loading","Memuat data dari Google Sheets...");setMainContentLoading(true);}
if(silent)setStatus("loading","Sinkronisasi...");
try{
const prevMasuk=Array.isArray(DATA["Barang Masuk"])?DATA["Barang Masuk"]:[];
const prevKeluar=Array.isArray(DATA["Barang Keluar"])?DATA["Barang Keluar"]:[];
const prevKartu=Array.isArray(DATA["Kartu Stock"])?DATA["Kartu Stock"]:[];
const prevRpl=Array.isArray(DATA["RPL"])?DATA["RPL"]:[];
const prevBulky=Array.isArray(DATA["BULKY"])?DATA["BULKY"]:[];
const [inventorySyncRes,transaksiSyncRes]=await Promise.allSettled([
refreshInventoryGroupFull(),
refreshTransaksiFull({render:false}),
refreshBalikanStoreFull({background:true,force:true})
]);
const nextMasuk=Array.isArray(window.APP_STATE?.barangMasuk)?window.APP_STATE.barangMasuk:prevMasuk;
const nextKeluar=Array.isArray(window.APP_STATE?.barangKeluar)?window.APP_STATE.barangKeluar:prevKeluar;
if(transaksiSyncRes?.status==='rejected')console.error('REFRESH ERROR TRANSAKSI',transaksiSyncRes.reason);
const inventorySync=inventorySyncRes?.status==='fulfilled'?inventorySyncRes.value:null;
const nextKartu=Array.isArray(inventorySync?.parsedKartuStock)?inventorySync.parsedKartuStock:(Array.isArray(DATA["Kartu Stock"])?DATA["Kartu Stock"]:prevKartu);
const nextRpl=Array.isArray(inventorySync?.parsedRpl)?inventorySync.parsedRpl:(Array.isArray(DATA["RPL"])?DATA["RPL"]:prevRpl);
const nextBulky=Array.isArray(inventorySync?.parsedBulky)?inventorySync.parsedBulky:(Array.isArray(DATA["BULKY"])?DATA["BULKY"]:prevBulky);
const masukChanged=sheetChecksum(prevMasuk)!==sheetChecksum(nextMasuk);
const keluarChanged=sheetChecksum(prevKeluar)!==sheetChecksum(nextKeluar);
const kartuChanged=sheetChecksum(prevKartu)!==sheetChecksum(nextKartu);
const rplChanged=sheetChecksum(prevRpl)!==sheetChecksum(nextRpl);
const bulkyChanged=sheetChecksum(prevBulky)!==sheetChecksum(nextBulky);
const dataChanged=masukChanged||keluarChanged||kartuChanged||rplChanged||bulkyChanged;
DATA["Barang Masuk"]=nextMasuk;
console.log("MANUAL REFRESH APPLY BARANG MASUK",{rows:nextMasuk.length});
DATA["Barang Keluar"]=nextKeluar;
console.log("MANUAL REFRESH APPLY BARANG KELUAR",{rows:nextKeluar.length});
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.inventory={
"Kartu Stock":nextKartu,
"RPL":nextRpl,
"BULKY":nextBulky
};
window.APP_STATE.data={...(window.APP_STATE.data||{}),...window.APP_STATE.inventory,barangMasuk:nextMasuk,barangKeluar:nextKeluar};
window.mainDataCache={
"Kartu Stock":nextKartu,
"RPL":nextRpl,
"BULKY":nextBulky,
"Barang Masuk":nextMasuk,
"Barang Keluar":nextKeluar
};
scheduleRebuildSkuCache();

if(force){
if(dataChanged){
console.log("SAVE CACHE AFTER MANUAL REFRESH",{kartuStock:nextKartu.length,rpl:nextRpl.length,bulky:nextBulky.length,barangMasuk:nextMasuk.length,barangKeluar:nextKeluar.length});
await saveCache(DATA);
const cacheAfterSave=await loadCache();
console.log("CACHE AFTER SAVE Kartu Stock/RPL/BULKY",{
kartuStock:Array.isArray(cacheAfterSave?.["Kartu Stock"])?cacheAfterSave["Kartu Stock"].length:0,
rpl:Array.isArray(cacheAfterSave?.["RPL"])?cacheAfterSave["RPL"].length:0,
bulky:Array.isArray(cacheAfterSave?.["BULKY"])?cacheAfterSave["BULKY"].length:0
});
const runRender=()=>{
if(masukChanged)scheduleManualRefreshRender("in");
if(keluarChanged)scheduleManualRefreshRender("out");
console.log("RENDER AFTER MANUAL REFRESH",{page:getActivePage(),fromCache:false});
updateDashboard();
rerenderCurrentPage({fromCache:false});
};
if(typeof requestIdleCallback==='function')requestIdleCallback(runRender,{timeout:700});
else setTimeout(runRender,16);
}else{
if(manualRefreshNoticeTimer)clearTimeout(manualRefreshNoticeTimer);
setStatus('ok','Data sudah terbaru');
manualRefreshNoticeTimer=setTimeout(()=>setStatus('ok',''),1800);
}
}else{
const active=getActivePage();
if(active==="barang-masuk")scheduleManualRefreshRender("in");
else if(active==="barang-keluar")scheduleManualRefreshRender("out");
scheduleRenderDashboard();
if(dataChanged)await saveCache(DATA);
}
if(dataChanged)updateRefreshMeta({changed:true,module:"all"});
if(force)applyManualRefreshLastSync();
setStatus('ok','');
return true;
}catch(err){
apiConnected=false;updateApiState();
const hasCache=!!(await loadCache());
if(hasCache){setStatus('error','Gagal sync, memakai cache');return false;}
setStatus('error','Gagal memuat data: '+err.message);renderError('results','Data belum berhasil dimuat');renderState('dashboardCards','Data belum berhasil dimuat');throw err;
}finally{
isSyncing=false;
REFRESH_STATE.refreshPromise=null;
setRefreshIndicator(false);
hideInitialLoader();
setMainContentLoading(false);
}
}
function refreshTransaksiPageInBackground(page){
if(page!=="barang-masuk"&&page!=="barang-keluar")return;
const mode=page==="barang-masuk"?"in":"out";
setRefreshIndicator(true,"Refreshing...");
loadTransactionTablePage(mode,{page:TABLE_STATE[mode].page}).catch(err=>console.error("Background transaction page refresh error",err)).finally(()=>setRefreshIndicator(false));
}
function beginDashboardSection(section){
DASHBOARD_LOAD_STATE[section]='loading';
DASHBOARD_SECTION_ERROR[section]='';
updateDashboard();
}
function finishDashboardSection(section,generation,error){
if(generation!==DASHBOARD_REQUESTS.generation)return;
DASHBOARD_LOAD_STATE[section]=error?'error':'success';
DASHBOARD_SECTION_ERROR[section]=error?(error?.message||'Gagal memuat data'):'';
DASHBOARD_REQUESTS[section]=null;
DASHBOARD_REQUESTS.controllers[section]=null;
updateDashboard();
}
async function loadDashboardSummary(){
// await getAuthHeaders() is bounded by awaitPageAuth; fetchJsonSafe('/api/dashboard-summary' receives {headers,cache:'no-store'} through fetchPageJson.
if(DASHBOARD_REQUESTS.summary)return DASHBOARD_REQUESTS.summary;
const generation=DASHBOARD_REQUESTS.generation,requestId=++dashboardSummaryRequestId,authGeneration=authRequestGeneration,startedAt=performance.now();
beginDashboardSection('summary');
const controller=new AbortController();DASHBOARD_REQUESTS.controllers.summary=controller;
const promise=(async()=>{try{const headers=await awaitPageAuth('Dashboard');const dashboardToday=getTodayDateKey();const {res,data}=await fetchPageJson('Dashboard','/api/dashboard-summary'+`?today=${encodeURIComponent(dashboardToday)}`,{headers,cache:'no-store',signal:controller.signal});if(generation!==DASHBOARD_REQUESTS.generation||requestId!==dashboardSummaryRequestId||authGeneration!==authRequestGeneration)return DASHBOARD_SUMMARY;if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal memuat ringkasan dashboard');DASHBOARD_SUMMARY=data.summary||{};updateDashboard();isSummaryOnlyLoaded=true;isInitialDataLoaded=true;window.__isDataReady=true;apiConnected=true;hideInitialLoader();setMainContentLoading(false);updateApiState();pageLog('Dashboard','renderMs',Math.round(performance.now()-startedAt));finishDashboardSection('summary',generation,null);return DASHBOARD_SUMMARY;}catch(error){finishDashboardSection('summary',generation,error);throw error;}})();
DASHBOARD_REQUESTS.summary=promise;return promise;
}
async function loadDashboardRecentTransactions(){
if(DASHBOARD_REQUESTS.recent)return DASHBOARD_REQUESTS.recent;
const generation=DASHBOARD_REQUESTS.generation;beginDashboardSection('recent');
const controller=new AbortController();DASHBOARD_REQUESTS.controllers.recent=controller;
const promise=(async()=>{try{const headers=await awaitPageAuth('Dashboard');const {res,data}=await fetchPageJson('Dashboard','/api/dashboard-recent-transactions',{headers,cache:'no-store',signal:controller.signal});if(generation!==DASHBOARD_REQUESTS.generation)return DASHBOARD_RECENT;if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal memuat transaksi terbaru');DASHBOARD_RECENT={barangMasuk:Array.isArray(data.barangMasuk)?data.barangMasuk:[],barangKeluar:Array.isArray(data.barangKeluar)?data.barangKeluar:[]};finishDashboardSection('recent',generation,null);return DASHBOARD_RECENT;}catch(error){finishDashboardSection('recent',generation,error);throw error;}})();
DASHBOARD_REQUESTS.recent=promise;return promise;
}
async function loadDashboardMonthlyInsight(){
if(DASHBOARD_REQUESTS.insight)return DASHBOARD_REQUESTS.insight;
const generation=DASHBOARD_REQUESTS.generation;beginDashboardSection('insight');
const controller=new AbortController();DASHBOARD_REQUESTS.controllers.insight=controller;
const promise=(async()=>{try{const headers=await awaitPageAuth('Dashboard');const {res,data}=await fetchPageJson('Dashboard','/api/dashboard-monthly-insight',{headers,cache:'no-store',signal:controller.signal});if(generation!==DASHBOARD_REQUESTS.generation)return DASHBOARD_MONTHLY_INSIGHT;if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal memuat insight bulanan');DASHBOARD_MONTHLY_INSIGHT=data.insight||null;finishDashboardSection('insight',generation,null);return DASHBOARD_MONTHLY_INSIGHT;}catch(error){finishDashboardSection('insight',generation,error);throw error;}})();
DASHBOARD_REQUESTS.insight=promise;return promise;
}
let dashboardAccuracyState={owner:null,value:null,promise:null};
function dashboardAccuracyCard(){return {name:'Akurasi Stok',value:dashboardAccuracyState.owner===authRequestGeneration&&Number.isFinite(dashboardAccuracyState.value)?dashboardAccuracyState.value.toFixed(2)+'%':'—'};}
async function loadDashboardAccuracy(){
 const owner=authRequestGeneration;
 if(dashboardAccuracyState.owner!==owner)dashboardAccuracyState={owner,value:null,promise:null};
 if(dashboardAccuracyState.promise)return dashboardAccuracyState.promise;
 const state=dashboardAccuracyState;
 state.promise=(async()=>{try{
  const {res,data}=await fetchJsonSafe('/api/inventory-accuracy?summary=1',{cache:'no-store',signal:AbortSignal.timeout(30000)});
  if(owner!==authRequestGeneration||state!==dashboardAccuracyState)return;
  state.value=res.ok&&data?.success&&data.ready&&typeof data.accuracy==='number'&&Number.isFinite(data.accuracy)?data.accuracy:null;
 }catch{if(owner===authRequestGeneration&&state===dashboardAccuracyState)state.value=null;}
 finally{if(owner===authRequestGeneration&&state===dashboardAccuracyState){state.promise=null;const value=dashboardCards?.querySelector('[data-dashboard-accuracy] .v');if(value)value.textContent=dashboardAccuracyCard().value;const card=dashboardCards?.querySelector('[data-dashboard-accuracy]');if(card)card.setAttribute('aria-label','Akurasi Stok: '+dashboardAccuracyCard().value);}}
 })();return state.promise;
}
let dashboardStockState={owner:null,data:null,promise:null};
function dashboardStockCard(name,field){return {name,stockField:field,value:dashboardStockState.owner===authRequestGeneration&&dashboardStockState.data?dashboardStockState.data[field]:'—'};}
async function loadDashboardStockTotals(){
 const owner=authRequestGeneration;
 if(dashboardStockState.owner!==owner)dashboardStockState={owner,data:null,promise:null};
 const state=dashboardStockState;if(state.promise)return state.promise;
 state.promise=(async()=>{try{const {res,data}=await fetchJsonSafe('/api/dashboard-stock-totals',{cache:'no-store',signal:AbortSignal.timeout(30000)});if(owner!==authRequestGeneration||state!==dashboardStockState)return;state.data=res.ok&&data?.success&&Number.isFinite(data.activeSku)&&Number.isFinite(data.totalQty)?data:null;}catch{if(owner===authRequestGeneration&&state===dashboardStockState)state.data=null;}finally{if(owner===authRequestGeneration&&state===dashboardStockState){state.promise=null;for(const field of ['activeSku','totalQty']){const card=dashboardCards?.querySelector(`[data-dashboard-stock="${field}"]`),value=state.data?state.data[field].toLocaleString('id-ID'):'—';if(card){card.querySelector('.v').textContent=value;card.setAttribute('aria-label',(field==='activeSku'?'SKU Stok Aktif':'Total Qty Stok')+': '+value);}}}}})();return state.promise;
}
async function loadDashboardPayload(){
void loadDashboardStockTotals();
void loadDashboardAccuracy();
const requests=[loadDashboardSummary(),loadDashboardRecentTransactions(),loadDashboardMonthlyInsight()];
const results=await Promise.allSettled(requests);
const summaryFailure=results[0].status==='rejected'?results[0].reason:null;
results.slice(1).forEach(result=>{if(result.status==='rejected')console.error('Dashboard optional section failed',result.reason);});
if(summaryFailure)throw summaryFailure;
return DASHBOARD_SUMMARY;
}
function renderInventorySyncStatus(){
if(!lastSync)return;
if(inventorySyncStatusState==="loading"){lastSync.textContent="Memuat status sinkronisasi…";return;}
if(inventorySyncStatusState==="error"){lastSync.innerHTML="Status gagal dimuat · <button type='button' class='link-button' data-retry-sync-status>Coba lagi</button>";return;}
const dbSync=window.__inventorySyncStatus?.last_success_at;
if(!dbSync){lastSync.textContent="Belum sinkron";return;}
lastSync.textContent="Sinkron: "+new Date(dbSync).toLocaleString("id-ID",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
}
async function loadInventorySyncStatus(){
const requestId=++inventorySyncStatusRequestId;
const authGeneration=authRequestGeneration;
inventorySyncStatusState="loading";
renderInventorySyncStatus();
try{
const headers=await getAuthHeaders();
const {res,data}=await fetchJsonSafe('/api/inventory-sync-status',{headers});
if(requestId!==inventorySyncStatusRequestId||authGeneration!==authRequestGeneration)return null;
if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal memuat status sinkronisasi');
window.__inventorySyncStatus=data.syncStatus||null;
inventorySyncStatusState="loaded";
renderInventorySyncStatus();
return window.__inventorySyncStatus;
}catch(err){
if(requestId!==inventorySyncStatusRequestId||authGeneration!==authRequestGeneration)return null;
inventorySyncStatusState="error";
renderInventorySyncStatus();
throw err;
}
}
async function loadDetailPageData(page){
if(page==='cycle-count')return ensureCycleHistoryLoaded();
if(page==='movement')return ensureMovementHistoryLoaded();
if(page==='barang-masuk')return loadTransactionTablePage('in',{page:TABLE_STATE.in.page});
if(page==='barang-keluar')return loadTransactionTablePage('out',{page:TABLE_STATE.out.page});
if(page==='balikan-store'){await loadBalikanSheets();return window.BALIKAN_ROWS;}
if(page==='locations')return renderLocationsPage();
// Analytics must not trust legacy ledger caches containing only the first 50 rows.
if(page==='abc-analisis')return hydrateAllDataOnInit({force:true,useCacheFirst:false});
if(!detailHydrationPromise)detailHydrationPromise=hydrateAllDataOnInit({force:detailHydrationNeedsRefresh,useCacheFirst:!detailHydrationNeedsRefresh}).then(data=>{if(data)detailHydrationNeedsRefresh=false;return data;}).finally(()=>{detailHydrationPromise=null;});
return detailHydrationPromise;
}
async function initAppData(){
if(hasInitializedDataFlow)return;
hasInitializedDataFlow=true;
// Start metadata polling even on lightweight routes that return before hydration.
startInventoryVersionWatcher();
console.log("INIT APP START");
console.log("CURRENT ROUTE", location.pathname);
window.APP_STATE=window.APP_STATE||{};

// Keep sync status independent of the active route request.
void loadInventorySyncStatus().catch(error=>console.error("Inventory sync status failed",error));
const summaryFailure=null;

// The landing dashboard is summary-only. Detailed inventory is lazy-loaded only
// after navigating to a table/detail module, so startup avoids full-mode requests.
if(location.pathname==="/"||location.pathname==="/dashboard"){
if(summaryFailure){hasInitializedDataFlow=false;console.error("Dashboard summary failed",summaryFailure);setStatus("error",summaryFailure.message);dashboardCards.innerHTML=`<div class='state error'>Ringkasan dashboard gagal dimuat. <button type='button' class='link-button' data-retry-dashboard-summary>Coba lagi</button></div>`;hideInitialLoader();setMainContentLoading(false);}
return;
}
if(location.pathname==="/cycle-count"||location.pathname==="/movement"){hideInitialLoader();setMainContentLoading(false);return;}
if(location.pathname==="/barang-masuk"||location.pathname==="/barang-keluar"){
// routeFromPath has already exposed the shell and started this request. Never
// make authentication/startup keep the transaction page behind a global loader.
hideInitialLoader();setMainContentLoading(false);return;
}
if(location.pathname==="/locations"||location.pathname==="/location"||location.pathname==="/lokasi"){hideInitialLoader();setMainContentLoading(false);return;}
if(location.pathname.startsWith("/sku/")){
// SKU detail owns its narrowly filtered request; never hydrate full inventory or
// transaction caches merely because a detail URL was opened directly.
hideInitialLoader();setMainContentLoading(false);return;
}

const independentRoutes=['/riwayat-gudang','/history-gt','/orderan-gt','/catalog','/file-manager','/archive-sources','/sku-notes','/search','/arsip','/asset-store','/stock-aging','/warning','/activity-log','/settings','/profile','/import-pdf-transfer','/balikan-store','/sheet-input'];
if(independentRoutes.includes(location.pathname)||location.pathname.startsWith('/barang-reject')){hideInitialLoader();setMainContentLoading(false);return;}

await hydrateModuleCachesFromDb();
const idbCache=await loadCache();
if(idbCache&&typeof idbCache==="object"){
if(Array.isArray(idbCache["Kartu Stock"])&&idbCache["Kartu Stock"].length)setModuleCache(MODULE_CACHE_KEYS.kartuStock,idbCache["Kartu Stock"]);
if(Array.isArray(idbCache["RPL"])&&idbCache["RPL"].length)setModuleCache(MODULE_CACHE_KEYS.rpl,idbCache["RPL"]);
if(Array.isArray(idbCache["BULKY"])&&idbCache["BULKY"].length)setModuleCache(MODULE_CACHE_KEYS.bulky,idbCache["BULKY"]);
if(Array.isArray(idbCache["Barang Masuk"])&&idbCache["Barang Masuk"].length)setModuleCache(MODULE_CACHE_KEYS.barangMasuk,idbCache["Barang Masuk"]);
if(Array.isArray(idbCache["Barang Keluar"])&&idbCache["Barang Keluar"].length)setModuleCache(MODULE_CACHE_KEYS.barangKeluar,idbCache["Barang Keluar"]);
}
const cachedBarangMasuk=getCacheData(MODULE_CACHE_KEYS.barangMasuk)||[];
const cachedBarangKeluar=getCacheData(MODULE_CACHE_KEYS.barangKeluar)||[];
const cachedKartuStock=getCacheData(MODULE_CACHE_KEYS.kartuStock)||[];
const cachedRpl=getCacheData(MODULE_CACHE_KEYS.rpl)||[];
const cachedBulky=getCacheData(MODULE_CACHE_KEYS.bulky)||[];
const cachedInventory={
  "Kartu Stock":Array.isArray(cachedKartuStock)?cachedKartuStock:[],
  "RPL":Array.isArray(cachedRpl)?cachedRpl:[],
  "BULKY":Array.isArray(cachedBulky)?cachedBulky:[]
};
const cachedMovement=getCacheData(MODULE_CACHE_KEYS.movement)||[];

window.APP_STATE.barangMasuk=Array.isArray(cachedBarangMasuk)?cachedBarangMasuk:[];
window.APP_STATE.barangKeluar=Array.isArray(cachedBarangKeluar)?cachedBarangKeluar:[];
window.APP_STATE.inventory=cachedInventory;
window.APP_STATE.movement=Array.isArray(cachedMovement)?cachedMovement:[];

console.log("CACHE LOAD",{
barangMasuk:window.APP_STATE.barangMasuk.length,
barangKeluar:window.APP_STATE.barangKeluar.length,
inventory:(window.APP_STATE.inventory?.["Kartu Stock"]?.length||0)+(window.APP_STATE.inventory?.["RPL"]?.length||0)+(window.APP_STATE.inventory?.["BULKY"]?.length||0),
movement:window.APP_STATE.movement.length
});

if(window.APP_STATE.barangMasuk.length||window.APP_STATE.barangKeluar.length||window.APP_STATE.inventory["Kartu Stock"].length||window.APP_STATE.inventory["RPL"].length||window.APP_STATE.inventory["BULKY"].length){
if(window.APP_STATE.inventory&&typeof window.APP_STATE.inventory==="object"){
applyData(window.APP_STATE.inventory,{fromCache:true,deferRender:true});
}
console.log("CACHE LOAD KARTU STOCK",(DATA["Kartu Stock"]||cachedInventory||[]).length);
console.log("CACHE LOAD RPL",(DATA["RPL"]||[]).length);
console.log("CACHE LOAD BULKY",(DATA["BULKY"]||[]).length);
isInitialDataApplied=true;
isInitialDataLoaded=true;
hideInitialLoader();
setMainContentLoading(false);
console.log("RENDER FROM CACHE");
return;
}

if(hasValidData(window.mainDataCache)){
console.log("[initAppData] data dari window.mainDataCache");
await hydrateAllDataOnInit({force:false});
isInitialDataApplied=true;
isInitialDataLoaded=true;
hideInitialLoader();
setMainContentLoading(false);
rerenderCurrentPage();
return;
}


if(preloadPromise){
try{
await preloadPromise;
if(window.APP_STATE?.inventory||window.APP_STATE?.barangMasuk?.length||window.APP_STATE?.barangKeluar?.length){
isInitialDataApplied=true;
isInitialDataLoaded=true;
hideInitialLoader();
setMainContentLoading(false);
rerenderCurrentPage({fromCache:true});
return;
}
}catch(err){
console.warn("Menunggu preload gagal, lanjut fallback",err);
}
}
const cachedData=await loadCache();
console.log("CACHE DATA", cachedData);
if(hasValidData(cachedData)){
window.mainDataCache=cachedData;
await hydrateAllDataOnInit({force:false});
isInitialDataApplied=true;
isInitialDataLoaded=true;
hideInitialLoader();
setMainContentLoading(false);
rerenderCurrentPage({fromCache:true});
if(window.mainDataPromise&&!isCacheFresh()){
window.mainDataPromise.then(async (preloadedData)=>{
if(!hasValidData(preloadedData))return;
console.log("[initAppData] refresh dari window.mainDataPromise setelah cache");
applyData(preloadedData,{deferRender:true});
await saveCache(preloadedData);
rerenderCurrentPage();
updateRefreshMeta({changed:true,module:"movement"});
}).catch(err=>console.warn("Preload utama gagal setelah cache",err));
}
return;
}

if(window.mainDataPromise){
try{
const preloadedData=await window.mainDataPromise;
console.log("[initAppData] data dari window.mainDataPromise");
if(hasValidData(preloadedData)){
window.mainDataCache=preloadedData;
await hydrateAllDataOnInit({force:false});
isInitialDataApplied=true;
isInitialDataLoaded=true;
hideInitialLoader();
setMainContentLoading(false);
rerenderCurrentPage();
return;
}
}catch(err){
console.warn("Preload utama gagal, lanjut cache/fetch biasa",err);
}
}

try{
await hydrateAllDataOnInit({force:true});
isInitialDataLoaded=true;
}catch(err){
console.warn("Fallback fetch gagal", err);
}
if(!window.__isDataReady){
setStatus("error","Data belum siap dimuat");
}
}
function getLastSyncTs(){return Number(localStorage.getItem(CACHE_KEYS.lastSync)||0);}
function isInventoryAutoRefreshTime(now=Date.now()){
const hour=new Date(now+7*60*60*1000).getUTCHours();
return hour>=7&&hour<18;
}
const INVENTORY_VERSION_STATE={lastInteractionAt:0,versions:null,inFlight:null,controller:null,generation:0,timer:null,lastCheckAt:0,pendingSources:new Set()};
function comparableInventoryVersions(payload){return Object.fromEntries(Object.entries(payload||{}).filter(([key])=>key.endsWith('Version')));}
function changedInventorySources(previous,next){return Object.keys(next).filter(key=>previous?.[key]!==next[key]);}
async function refreshVisibleInventoryPage(changed,generation){
const page=getActivePage();if(!['barang-masuk','barang-keluar','stats','dashboard','detail','locations','search','stok-minus','abc-analisis','stock-aging'].includes(page))return false;const inventoryChanged=changed.some(key=>key!=='warningVersion');if(!inventoryChanged)return false;if((page==='stock-aging'&&STOCK_AGING_STATE.loading)||(page==='stats'&&STATS_STATE.loading))return false;
const scroll=captureActivePageScroll(page);
setRefreshIndicator(true,'Memperbarui data...');
try{
if(page==='barang-masuk'&&changed.includes('barangMasukVersion')){TRANSACTION_PAGE_CACHE.clearSource('barang_masuk');await loadTransactionTablePage('in',{page:TABLE_STATE.in.page,force:true,background:true});}
else if(page==='barang-keluar'&&changed.includes('barangKeluarVersion')){TRANSACTION_PAGE_CACHE.clearSource('barang_keluar');await loadTransactionTablePage('out',{page:TABLE_STATE.out.page,force:true,background:true});}
else if(page==='stats'&&changed.some(key=>['kartuStokVersion','netsuiteVersion'].includes(key))){await updateStats({force:true});}
else if(page==='search'){await refreshSearch();}
else if(page==='stok-minus'){await refreshStokMinus();}
else if(page==='abc-analisis'){await refreshAbc();}
else if(page==='stock-aging'){await loadStockAging(true);}
else if(page==='dashboard'){await refreshDashboard();}
else if(page==='detail'&&currentSku){await showDetail(currentSku,{background:true});}
else if(page==='locations'&&changed.some(key=>['kartuStokVersion','rplVersion','bulkyVersion'].includes(key))){await refreshLokasi();}
// Automatic revalidation stays quiet; keep the current scroll position.
if(generation===INVENTORY_VERSION_STATE.generation)await restoreActivePageScroll(page,scroll);
}finally{if(generation===INVENTORY_VERSION_STATE.generation)setRefreshIndicator(false);}
}
function inventoryAutoRefreshBlocked(){const focused=document.activeElement;return !!editableTablesController?.hasChanges()||!!editableTablesController?.isEditing?.()||!!INLINE_EDIT_STATE?.isEditing||!!focused?.closest?.('td.editing,td:has(.inline-editor),td:has(.sheet-grid-editor),[data-col-filter-menu]')||!!document.querySelector?.('[role="dialog"][aria-modal="true"]')||Date.now()-(INVENTORY_VERSION_STATE.lastInteractionAt||0)<1000;}
async function checkInventoryVersion(){
if(!user||document.hidden||navigator.onLine===false)return;
if(INVENTORY_VERSION_STATE.inFlight)return INVENTORY_VERSION_STATE.inFlight;
const controller=new AbortController();INVENTORY_VERSION_STATE.controller=controller;const generation=++INVENTORY_VERSION_STATE.generation;
INVENTORY_VERSION_STATE.inFlight=(async()=>{try{const {res,data}=await fetchJsonSafe('/api/inventory-version',{signal:controller.signal});if(!res.ok||data?.success===false)throw new Error(data?.message||'Gagal memeriksa versi inventory');if(generation!==INVENTORY_VERSION_STATE.generation)return;const next=comparableInventoryVersions(data),previous=INVENTORY_VERSION_STATE.versions;INVENTORY_VERSION_STATE.versions=next;INVENTORY_VERSION_STATE.lastCheckAt=Date.now();if(data.syncStatus?.last_success_at&&Number.isFinite(Date.parse(data.syncStatus.last_success_at))){window.__inventorySyncStatus=data.syncStatus;inventorySyncStatusState='loaded';renderInventorySyncStatus();}if(previous){const changed=changedInventorySources(previous,next);if(changed.some(key=>key!=='warningVersion')){DASHBOARD_SUMMARY=null;DASHBOARD_MONTHLY_INSIGHT=null;SEARCH_STATE.completedQuery=null;if(typeof searchResponseCache!=='undefined')searchResponseCache.clear();try{localStorage.removeItem(STOK_MINUS_CACHE_KEY);localStorage.removeItem(ABC_ANALYSIS_CACHE_KEY);}catch{}detailHydrationNeedsRefresh=true;STOCK_AGING_STATE.loaded=false;for(const page of ['abc-analisis','stok-minus','movement','cycle-count'])LOADED_DETAIL_PAGES.delete(page);}if(changed.includes('barangMasukVersion'))TRANSACTION_PAGE_CACHE.markSourceStale('barang_masuk');if(changed.includes('barangKeluarVersion'))TRANSACTION_PAGE_CACHE.markSourceStale('barang_keluar');if(changed.some(key=>['kartuStokVersion','rplVersion','bulkyVersion'].includes(key))){LOCATION_STATE.summary=null;LOCATION_STATE.pageCache.clear();LOCATION_STATE.detailCache.clear();}changed.forEach(key=>INVENTORY_VERSION_STATE.pendingSources.add(key));}if(INVENTORY_VERSION_STATE.pendingSources.size&&!inventoryAutoRefreshBlocked()){const pending=[...INVENTORY_VERSION_STATE.pendingSources];const applied=await refreshVisibleInventoryPage(pending,generation);if(applied!==false&&generation===INVENTORY_VERSION_STATE.generation)pending.forEach(key=>INVENTORY_VERSION_STATE.pendingSources.delete(key));}}catch(err){if(err?.name!=='AbortError')console.warn('[InventoryVersion]',err?.message||err);}finally{if(generation===INVENTORY_VERSION_STATE.generation){INVENTORY_VERSION_STATE.inFlight=null;INVENTORY_VERSION_STATE.controller=null;}}})();
return INVENTORY_VERSION_STATE.inFlight;
}
const SPREADSHEET_LIVE_STATE={page:'',checkedAt:0,inFlight:false};
async function refreshVisibleSpreadsheetPage(){
if(!user||document.hidden||navigator.onLine===false||SPREADSHEET_LIVE_STATE.inFlight||inventoryAutoRefreshBlocked())return;
const page=getActivePage();
// These sheets have no committed inventory version; revalidate only the open page.
if(!['balikan-store','asset-store','arsip','barang-reject','movement','cycle-count'].includes(page))return;
if(page==='balikan-store'&&(hasBalikanUnfinishedLocalChange()||BALIKAN_STATE.isRefreshing||!window.currentTripSheet))return;
const now=Date.now();if(SPREADSHEET_LIVE_STATE.page!==page){SPREADSHEET_LIVE_STATE.page=page;SPREADSHEET_LIVE_STATE.checkedAt=page==='balikan-store'?0:now;}
if(now-SPREADSHEET_LIVE_STATE.checkedAt<60000)return;
if(REFRESH_STATE.isRefreshing||isSyncing)return;
SPREADSHEET_LIVE_STATE.inFlight=true;SPREADSHEET_LIVE_STATE.checkedAt=now;
const generation=authRequestGeneration,scroll=captureActivePageScroll(page);
try{await SOFT_REFRESH_ROUTES[page]();if(generation===authRequestGeneration)await restoreActivePageScroll(page,scroll);}catch(error){console.warn('[SpreadsheetLive]',error?.message||error);}finally{SPREADSHEET_LIVE_STATE.inFlight=false;}
}
function checkInventoryVersionDuringWorkHours(){
if(isInventoryAutoRefreshTime())return checkInventoryVersion();
}
function startInventoryVersionWatcher(){
if(INVENTORY_VERSION_STATE.timer)return;
INVENTORY_VERSION_STATE.timer=setInterval(()=>{const workHours=isInventoryAutoRefreshTime();if(workHours)void checkInventoryVersion();if(workHours||getActivePage()==='balikan-store')void refreshVisibleSpreadsheetPage();},INVENTORY_VERSION_CHECK_INTERVAL_MS);
document.addEventListener('visibilitychange',()=>{if(document.hidden)INVENTORY_VERSION_STATE.controller?.abort();else checkInventoryVersionDuringWorkHours();});
window.addEventListener('focus',()=>{if(Date.now()-INVENTORY_VERSION_STATE.lastCheckAt>5000)checkInventoryVersionDuringWorkHours();});
window.addEventListener('offline',()=>INVENTORY_VERSION_STATE.controller?.abort());
window.addEventListener('online',checkInventoryVersionDuringWorkHours);
document.addEventListener('input',()=>{INVENTORY_VERSION_STATE.lastInteractionAt=Date.now();});
checkInventoryVersionDuringWorkHours();
}

async function loadAllData(manual=true,silent=false){return syncData({force:!!manual,silent:!!silent});}
async function loadBarangMasuk(_opts={}){
const {mode="full",limit=1000}=_opts||{};
const qs=mode==="latest"?`?mode=latest&limit=${Number(limit)||1000}`:`?mode=full`;
const {res,data:json}=await fetchJsonSafe(`/api/barang-masuk${qs}`);
if(!res.ok||!json?.success)throw new Error((json&&json.message)||res.statusText||'Gagal membaca Barang Masuk dari Supabase');
const barangMasukRows=normalizeBackendRows(json);
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.barangMasuk=barangMasukRows;
setModuleCache(MODULE_CACHE_KEYS.barangMasuk,window.APP_STATE.barangMasuk);
setCacheSafe(MODULE_CACHE_KEYS.barangMasuk,window.APP_STATE.barangMasuk);
console.log("DASHBOARD BARANG MASUK", window.APP_STATE.barangMasuk?.length);
return barangMasukRows;
}
async function loadBarangKeluar(_opts={}){
const {mode="full",limit=1000}=_opts||{};
const qs=mode==="latest"?`?mode=latest&limit=${Number(limit)||1000}`:`?mode=full`;
const {res,data:json}=await fetchJsonSafe(`/api/barang-keluar${qs}`);
if(!res.ok||!json?.success)throw new Error((json&&json.message)||res.statusText||'Gagal membaca Barang Keluar dari Supabase');
const barangKeluarRows=normalizeBackendRows(json);
window.APP_STATE=window.APP_STATE||{};
window.APP_STATE.barangKeluar=barangKeluarRows;
setModuleCache(MODULE_CACHE_KEYS.barangKeluar,window.APP_STATE.barangKeluar);
setCacheSafe(MODULE_CACHE_KEYS.barangKeluar,window.APP_STATE.barangKeluar);
console.log("DASHBOARD BARANG KELUAR", window.APP_STATE.barangKeluar?.length);
return barangKeluarRows;
}
const FRONTEND_SOURCE_ROUTES=Object.freeze({
'Kartu Stock':{kind:'supabase',endpoint:'/api/kartu-stok?mode=full'},
'Kartu Stok':{kind:'supabase',endpoint:'/api/kartu-stok?mode=full'},
'Barang Masuk':{kind:'supabase',endpoint:'/api/barang-masuk?mode=full'},
'Barang Keluar':{kind:'supabase',endpoint:'/api/barang-keluar?mode=full'},
'RPL':{kind:'supabase',endpoint:'/api/rpl?mode=full'},
'BULKY':{kind:'supabase',endpoint:'/api/bulky?mode=full'},
'BARCODE':{kind:'sheets'}
});
function getFrontendSourceRoute(sourceName){
const route=FRONTEND_SOURCE_ROUTES[sourceName];
if(route)return route;
throw new Error(`${sourceName}: source frontend tidak didukung`);
}
async function fetchSheet(sheetName){
const route=getFrontendSourceRoute(sheetName);
if(sheetName==='Barang Masuk')return loadBarangMasuk({mode:'full'});
if(sheetName==='Barang Keluar')return loadBarangKeluar({mode:'full'});
if(route.kind==='supabase'){
const {res,data:json}=await fetchJsonSafe(route.endpoint);
if(!res.ok||!json?.success)throw new Error(json?.message||res.statusText||`Gagal membaca ${sheetName} dari Supabase`);
if(sheetName==='Kartu Stock'||sheetName==='Kartu Stok')window.__kartuStokSyncStatus=json.syncStatus||null;
if(sheetName==='BULKY'){
window.__bulkyLastSync=json.lastSync||null;
window.__bulkySyncStatus=json.syncStatus||null;
}
return Array.isArray(json.rows)?json.rows:(Array.isArray(json.data)?json.data:[]);
}
// BARCODE is a separate, non-inventory source that has not migrated to Supabase.
const range=`${sheetName}!A1:ZZ`;
const url=`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}?key=${API_KEY}`;
const {res,data:json}=await fetchPageJson('Inventory',url);
if(!res.ok||json.error) throw new Error(`${sheetName}: ${(json.error&&json.error.message)||res.statusText}`);
return json.values||[];
}
function parseSheet(values){if(!Array.isArray(values)||!values.length)return[];const h=detectHeaderIndex(values);if(h<0)return[];const headers=values[h].map((v,i)=>normalizeHeader(v)||`col_${i+1}`);const rows=[];for(let r=h+1;r<values.length;r++){const row=values[r]||[];if(!row.length||row.every(c=>!String(c||"").trim()))continue;const obj={};headers.forEach((k,i)=>obj[k]=row[i]||"");rows.push(obj);}return rows;}
function routeFetchedSourceRows(sourceName,payload,{chunked=false}={}){
const route=getFrontendSourceRoute(sourceName);
if(route.kind==='supabase'){
if(!Array.isArray(payload)||payload.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw new TypeError(`${sourceName}: respons Supabase harus berupa object rows`);
return payload;
}
return chunked?parseSheetChunked(payload):parseSheet(payload);
}
async function parseSheetChunked(values){
if(!Array.isArray(values)||!values.length)return[];
const h=detectHeaderIndex(values);if(h<0)return[];
const headers=values[h].map((v,i)=>normalizeHeader(v)||`col_${i+1}`);const rows=[];const body=values.slice(h+1);
await runChunked(body,(row)=>{if(!row?.length||row.every(c=>!String(c||"").trim()))return;const obj={};headers.forEach((k,i)=>obj[k]=row[i]||"");rows.push(obj);},{chunkSize:600,timeout:120});
return rows;
}
function splitBarcodeTokens(raw){
return String(raw||"").split(/[\n,;|]+/).map(v=>cleanScannedSku(v)).filter(Boolean);
}
function parseBarcodeSheet(values){
if(!Array.isArray(values)||values.length<2)return[];
const rows=[];
for(let r=1;r<values.length;r++){
const row=Array.isArray(values[r])?values[r]:[];
const sku=String(row[0]||"").trim();
const nama=String(row[2]||"").trim();
if(!sku)continue;
const barcodeSet=new Set();
for(let i=1;i<row.length;i++)splitBarcodeTokens(row[i]).forEach(code=>barcodeSet.add(code));
const barcodes=[...barcodeSet];
if(!barcodes.length)continue;
rows.push({sku,nama,barcodes});
}
return rows;
}
function rebuildBarcodeMap(rows=[]){
BARCODE_STATE.barcodeToSku=new Map();
BARCODE_STATE.barcodeToName=new Map();
for(const item of rows){
const sku=String(item?.sku||"").trim();
const nama=String(item?.nama||"").trim();
const list=Array.isArray(item?.barcodes)?item.barcodes:splitBarcodeTokens(item?.barcode||"");
for(const barcode of list){
const key=cleanScannedSku(barcode);
if(!sku||!key)continue;
BARCODE_STATE.barcodeToSku.set(key,sku);
if(nama)BARCODE_STATE.barcodeToName.set(key,nama);
}
}
BARCODE_STATE.loaded=true;
BARCODE_STATE.updatedAt=Date.now();
}
async function loadBarcodeMaster({force=false}={}){
if(!force&&BARCODE_STATE.loaded&&BARCODE_STATE.barcodeToSku.size)return BARCODE_STATE;
try{
const raw=await fetchSheet("BARCODE");
const rows=parseBarcodeSheet(raw);
rebuildBarcodeMap(rows);
console.log("BARCODE MASTER LOADED",rows.length);
}catch(err){
console.warn("Gagal load BARCODE master",err);
if(!BARCODE_STATE.loaded){
BARCODE_STATE.barcodeToSku=new Map();
BARCODE_STATE.barcodeToName=new Map();
BARCODE_STATE.loaded=true;
}
}
return BARCODE_STATE;
}
function detectHeaderIndex(values){if(!Array.isArray(values))return-1;const req=["sku","nama","nama barang","item","description","qty","tanggal","from","to","lokasi"];let bi=-1,bs=0;for(let i=0;i<Math.min(values.length,25);i++){if(!Array.isArray(values[i]))continue;const t=values[i].map(clean).join("|");let s=0;req.forEach(k=>t.includes(clean(k))&&s++);if(s>bs){bs=s;bi=i;}}return bs>=1?bi:-1;}
function withAlphaNumericSearchVariants(value){const base=normalizeSearch(value);const joined=base.replace(/(\d)\s+([a-z])/g,"$1$2").replace(/([a-z])\s+(\d)/g,"$1$2");return joined&&joined!==base?`${base} ${joined}`:base;}
function getRowSearchText(row){return withAlphaNumericSearchVariants([
  getVal(row,["sku","kode sku","item code"]),
  getVal(row,["barcode","kode barcode"]),
  getVal(row,["nama barang","nama","item","item name","description"]),
  getVal(row,["lokasi","location","rak","bin","area"]),
  getVal(row,["keterangan","catatan","remark","remarks","note","notes"]),
  getVal(row,["status","status barang","status proses"]),
  getVal(row,["invent","inventory","inventaris"]),
  Object.values(row||{}).filter(value=>typeof value!=="object").join(" ")
].join(" "));}
let skuCacheBuildToken=0;
function rebuildSkuCache(){scheduleRebuildSkuCache();}
function scheduleRebuildSkuCache(){
const token=++skuCacheBuildToken;const next=new Map();const sheets=[...INVENTORY_PRELOAD_SHEETS,"Barang Masuk","Barang Keluar"];
(async()=>{
for(const sheet of sheets){
const rows=DATA[sheet]||[];
await runChunked(rows,(row)=>{const sku=getVal(row,["sku"]);const name=getVal(row,["nama barang","nama","item","description"]);const key=clean(sku||name);if(!key)return;if(!next.has(key))next.set(key,{sku:sku||"-",nama:name||"-",sources:new Set(),rows:[],_searchText:"",_skuClean:"",_nameClean:"",_skuDigits:""});const it=next.get(key);it.sources.add(sheet);it.rows.push({sheet,row});},{chunkSize:700,timeout:120});
if(token!==skuCacheBuildToken)return;
}
await runChunked([...next.values()],(it)=>{const rowsText=(it.rows||[]).map(x=>getRowSearchText(x?.row)).filter(Boolean).join(" ");it._skuClean=normalizeSearch(it.sku||"");it._nameClean=normalizeSearch(it.nama||"");it._skuDigits=String(it.sku||"").replace(/\D/g,"");it._searchText=normalizeSearch(`${it.sku||""} ${it.nama||""} ${rowsText}`);},{chunkSize:500,timeout:120});
if(token===skuCacheBuildToken)CACHE_SKU=next;
})().catch(err=>console.warn("SKU cache build failed",err));
}
function restoreSearchResults(){
 const query=String(SEARCH_STATE.inputValue||searchInput?.value||SEARCH_STATE.filterValue||'');
 SEARCH_STATE.inputValue=query;SEARCH_STATE.filterValue=query;if(searchInput)searchInput.value=query;renderFilters();
 if(normalizeSearch(query).length<(SEARCH_STATE.minChars||2)){renderQuickResultCard(null,query,'hint');renderState('results',`Ketik minimal ${SEARCH_STATE.minChars} huruf untuk mencari.`);return;}
 if(SEARCH_STATE.completedQuery===query&&SEARCH_STATE.completedSource===currentFilter){renderQuickResultCard(pickQuickResult(lastResults,query),query,lastResults.length?'result':'empty');renderResults(lastResults,query);return;}
 clearTimeout(SEARCH_STATE.debounceTimer);clearTimeout(SEARCH_STATE.idleTimer);void runSearch();
}
function scheduleSearchFilter(nextValue){
SEARCH_STATE.inputValue=String(nextValue||"");
clearTimeout(SEARCH_STATE.debounceTimer);
if(SEARCH_STATE.abortController)SEARCH_STATE.abortController.abort();
const token=++SEARCH_STATE.runToken;
SEARCH_STATE.debounceTimer=setTimeout(()=>{
const run=()=>{if(token!==SEARCH_STATE.runToken)return;SEARCH_STATE.filterValue=SEARCH_STATE.inputValue;runSearch();};

if(SEARCH_STATE.idleTimer)clearTimeout(SEARCH_STATE.idleTimer);
SEARCH_STATE.idleTimer=setTimeout(run,0);
},SEARCH_STATE.debounceMs);
}
async function openSearchResultOnEnter(){
 const query=String(searchInput?.value||'').trim(),owner=authRequestGeneration,source=currentFilter;
 if(query.length<(SEARCH_STATE.minChars||2))return;
 clearTimeout(SEARCH_STATE.debounceTimer);clearTimeout(SEARCH_STATE.idleTimer);++SEARCH_STATE.runToken;
 SEARCH_STATE.inputValue=query;SEARCH_STATE.filterValue=query;
 if(normalizeSearch(SEARCH_STATE.completedQuery||'')!==normalizeSearch(query)||SEARCH_STATE.completedSource!==source)await runSearch();
 if(owner!==authRequestGeneration||getActivePage()!=='search'||String(searchInput?.value||'').trim()!==query||currentFilter!==source||SEARCH_STATE.completedSource!==source||normalizeSearch(SEARCH_STATE.completedQuery||'')!==normalizeSearch(query))return;
 const exact=lastResults.find(row=>clean(row.sku)===clean(query)),selected=lastResults.find(row=>row.sku===selectedQuickSku),result=exact||selected||(lastResults.length===1?lastResults[0]:null);
 if(result?.sku)navigateToSku(result.sku);
}
async function runSearch(){const qRaw=SEARCH_STATE.filterValue||"",q=normalizeSearch(qRaw),prevQuery=lastQuery;lastQuery=qRaw;const minChars=SEARCH_STATE.minChars||2;if(q.length<minChars){SEARCH_STATE.completedQuery=null;SEARCH_STATE.completedSource=null;lastResults=[];SEARCH_STATE.page=1;renderQuickResultCard(null,qRaw,"hint");return renderState("results",`Ketik minimal ${minChars} huruf untuk mencari.`);}const startedAt=performance.now();saveRecentSearch(qRaw);if(SEARCH_STATE.abortController)SEARCH_STATE.abortController.abort();SEARCH_STATE.abortController=new AbortController();const signal=SEARCH_STATE.abortController.signal;const token=++SEARCH_STATE.runToken;renderState("results","Mencari di database...");try{const headers=await awaitPageAuth('CariData');const filter=currentFilter==="Semua"?"":`&source=${encodeURIComponent(currentFilter)}`;const {res,data}=await fetchPageJson('CariData',`/api/inventory-search?q=${encodeURIComponent(qRaw)}${filter}`,{headers,signal,cache:'no-store'});if(signal.aborted||token!==SEARCH_STATE.runToken)return;if(!res.ok||!data?.success)throw new Error(data?.message||"Pencarian gagal");const nextResults=Array.isArray(data.rows)?data.rows:[];if(nextResults.length!==lastResults.length||normalizeSearch(prevQuery)!==q)SEARCH_STATE.page=1;lastResults=nextResults;SEARCH_STATE.completedQuery=qRaw;SEARCH_STATE.completedSource=currentFilter;renderQuickResultCard(pickQuickResult(lastResults,qRaw),qRaw,nextResults.length?"result":"empty");renderResults(lastResults,qRaw);pageLog('CariData','renderMs',Math.round(performance.now()-startedAt));}catch(err){if(err?.name!=="AbortError"&&token===SEARCH_STATE.runToken){pageLog('CariData','error',err?.message||err);const node=document.getElementById('results');if(node)node.innerHTML=`<div class='state error'>Gagal memuat data. <button type='button' class='btn-ghost' data-retry-search>Coba Lagi</button></div>`;}}}

const SCANNER_LIBRARY_URLS=[
"/assets/vendor/html5-qrcode-2.3.8.min.js",
"https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js",
"https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"
];
async function ensureScannerLibrary(){
if(typeof window.Html5Qrcode==="function")return;
if(SCANNER_STATE.libraryPromise)return SCANNER_STATE.libraryPromise;
SCANNER_STATE.libraryPromise=(async()=>{
for(const src of SCANNER_LIBRARY_URLS){
try{
await new Promise((resolve,reject)=>{const script=document.createElement("script");const timer=setTimeout(()=>{script.remove();reject(new Error("LOAD_TIMEOUT"));},12000);script.src=src;script.async=true;script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error("LOAD_FAILED"));};document.head.appendChild(script);});
if(typeof window.Html5Qrcode==="function")return;
}catch(_){}
}
throw new Error("Library scanner gagal dimuat. Periksa koneksi internet lalu coba lagi.");
})().catch(err=>{SCANNER_STATE.libraryPromise=null;throw err;});
return SCANNER_STATE.libraryPromise;
}
function getScannerConfig(){
const supported=window.Html5QrcodeSupportedFormats;
const config={
fps:15,
qrbox:(viewfinderWidth,viewfinderHeight)=>{
const minEdge=Math.min(viewfinderWidth,viewfinderHeight);
return {width:Math.floor(viewfinderWidth*0.9),height:Math.floor(minEdge*0.8)};
},
disableFlip:false,
useBarCodeDetectorIfSupported:false
};
if(supported)config.formatsToSupport=[supported.QR_CODE,supported.CODE_128,supported.CODE_39,supported.CODE_93,supported.ITF,supported.CODABAR,supported.DATA_MATRIX,supported.PDF_417,supported.EAN_13,supported.EAN_8,supported.UPC_A,supported.UPC_E].filter(Number.isInteger);
return config;
}

function playScanSuccessFeedback(){
try{navigator.vibrate?.(100);}catch{}
}
function cleanScannedSku(text){
return normalizeScanValue(text);
}
function normalizeScannedSku(scannedValue){
return normalizeScanValue(scannedValue);
}
function findSkuByBarcode(barcode){
const key=cleanScannedSku(barcode);
if(!key)return null;
const sku=BARCODE_STATE.barcodeToSku.get(key);
if(!sku)return null;
return {barcode:key,sku:String(sku).trim()};
}
async function resolveScannedSku(rawText){
const cleaned=cleanScannedSku(rawText);
if(!cleaned)return {scanned:"",sku:"",mapped:false};
const headers=await getAuthHeaders();
if(!headers.Authorization)throw new Error("AUTH_REQUIRED");
const response=await nativeFetch(`/api/barcode-lookup?barcode=${encodeURIComponent(cleaned)}`,{headers,signal:AbortSignal.timeout(15000),cache:"no-store"});
const contentType=String(response.headers.get("content-type")||"").toLowerCase();
if(!contentType.includes("application/json")){
const text=String(await response.text()).trim();
throw new Error(`Barcode lookup failed: HTTP ${response.status}${text?` ${text}`:""}`);
}
const payload=await response.json();
if(!response.ok||payload?.success!==true)throw new Error(payload?.error||`Barcode lookup failed: HTTP ${response.status}`);
if(payload?.found===true&&String(payload.sku||'').trim())return {scanned:cleaned,sku:String(payload.sku).trim(),mapped:true};
// A TRIP can contain an SKU that is not present in the stock/barcode master yet.
const local=(window.BALIKAN_ROWS||[]).find(row=>String(row.sku||'').trim().toUpperCase()===cleaned.toUpperCase());
return {scanned:cleaned,sku:local?String(local.sku).trim():cleaned,mapped:!!local};
}
function triggerSearchSku(sku){
SEARCH_STATE.inputValue=sku;
SEARCH_STATE.filterValue=sku;
runSearch();
}
function openSkuDetailIfFound(sku){
const key=clean(sku);
const exact=lastResults.find(r=>clean(r.sku)===key);
if(!exact)return false;
navigateTo('/sku/'+encodeURIComponent(exact.sku));
return true;
}
async function handleSearchScanResult(scannedValue){
let result;try{result=await resolveScannedSku(scannedValue);}catch(error){toast('Gagal mencocokkan hasil scan. Coba lagi.','error');return;}
if(!result.mapped){toast('Barcode atau SKU tidak ditemukan: '+result.scanned,'error');return;}
const sku=normalizeScannedSku(result.sku);
if(!sku)return;
const now=Date.now();
if(SCANNER_STATE.lastSearchSku===sku&&now-SCANNER_STATE.lastSearchNavigationAt<SEARCH_SCAN_NAVIGATION_LOCK_MS)return;
SCANNER_STATE.lastSearchSku=sku;
SCANNER_STATE.lastSearchNavigationAt=now;
const input=document.getElementById("searchInput");
if(input)input.value=sku;
navigateTo(`/sku/${encodeURIComponent(sku)}`);
logActivity({
...currentUserIdentity(),
action:"SCAN_BARCODE_SKU",
module:"Search",
detail:`User scan SKU: ${sku}`,
reference:sku,
status:"SUCCESS",
metadata:{
sku,
source:"barcode_scanner"
}
}).catch(()=>{});
toast(`SKU berhasil dipindai: ${sku}`,"success");
}
async function openBarcodeScanner(targetInputId="searchInput",onResult=handleSearchScanResult){
SCANNER_STATE.targetInputId=targetInputId;
SCANNER_STATE.resultHandler=typeof onResult==="function"?onResult:handleSearchScanResult;
return openScannerModal();
}
function scannerStatus(message,isError=false){
 const status=document.getElementById('scannerStatus');
 if(status){status.textContent=message;status.classList.toggle('error',isError);}
 const retry=document.getElementById('scannerRetryBtn');
 if(retry)retry.hidden=!isError;
}
function scannerCameraError(error){
 const reason=String(error?.name||'')+' '+String(error?.message||error||'');
 if(/notallowed|permission|denied|securityerror/i.test(reason))return 'Izin kamera ditolak. Izinkan akses kamera pada browser atau aplikasi, lalu coba lagi.';
 if(/notfound|devicesnotfound|no camera|overconstrained/i.test(reason))return 'Kamera tidak ditemukan. Coba kamera lain atau scan dari foto.';
 if(/notreadable|trackstarterror|in use|could not start/i.test(reason))return 'Kamera tidak dapat dibuka. Tutup aplikasi lain yang sedang menggunakan kamera, lalu coba lagi.';
 return 'Kamera belum dapat dibuka. Coba lagi atau scan dari foto.';
}
function scannerSessionCurrent(session){
 return SCANNER_STATE.session===session&&SCANNER_STATE.generation===session.generation;
}
async function releaseScannerSession(session){
 if(!session||session.pending)return;
 if(session.releasePromise)return session.releasePromise;
 session.releasePromise=(async()=>{
  const videos=Array.from(session.reader.querySelectorAll('video'));
  const tracks=videos.flatMap(video=>Array.from(video.srcObject?.getTracks?.()||[]));
  if(session.instance){
   try{await session.instance.stop();}catch{}
   try{session.instance.clear();}catch{}
  }
  tracks.forEach(track=>{try{track.stop();}catch{}});
  session.reader.remove();
 })();
 return session.releasePromise;
}
async function completeScannerResult(session,decodedText){
 if(!scannerSessionCurrent(session)||session.handled||!String(decodedText??'').trim())return;
 // html5-qrcode can report a match just before start() settles. Wait for
 // startup to complete so that the camera can be stopped reliably.
 if(session.pending){session.earlyResult=decodedText;return;}
 session.handled=true;SCANNER_STATE.hasScanned=true;
 playScanSuccessFeedback();
 const resultHandler=session.resultHandler;
 await closeScannerModal();
 if(getActivePage()!==session.ownerPage)return;
 try{await resultHandler?.(decodedText);}catch(error){console.error('Scan result failed',error);toast('Hasil scan belum dapat diproses. Coba lagi.','error');}
}
async function openScannerModal(file=null){
 if(SCANNER_STATE.isClosing||(!file&&(SCANNER_STATE.session?.pending||SCANNER_STATE.isScannerRunning)))return;
 const modal=document.getElementById('scannerModal'),host=document.getElementById('barcode-reader');
 if(!modal||!host)return;
 const ownerPage=getActivePage(),resultHandler=SCANNER_STATE.resultHandler;
 if(SCANNER_STATE.session)await closeScannerModal();
 if(getActivePage()!==ownerPage)return;
 const generation=++SCANNER_STATE.generation;
 // Each attempt has its own element. A pending permission request from a
 // previous attempt must never clear or stop the next attempt's camera.
 const reader=document.createElement('div'),readerId='barcode-reader-'+generation;
 reader.id=readerId;reader.className='scanner-session-reader';host.appendChild(reader);
 const session={generation,ownerPage,resultHandler,reader,instance:null,pending:true,handled:false,earlyResult:null};
 SCANNER_STATE.session=session;SCANNER_STATE.hasScanned=false;
 modal.hidden=false;
 document.body.classList.add('scanner-modal-open');
 scannerStatus(file?'Membaca barcode dari foto…':'Menyiapkan scanner…');
 if(window.lucide)window.lucide.createIcons();
 let started=false;
 try{
  await ensureScannerLibrary();
  if(!scannerSessionCurrent(session))return;
  if(!file&&!navigator.mediaDevices?.getUserMedia){
   scannerStatus('Kamera tidak tersedia pada perangkat ini. Gunakan HTTPS atau scan dari foto.',true);
   return;
  }
  const config=getScannerConfig();
  const scanner=new window.Html5Qrcode(readerId,{formatsToSupport:config.formatsToSupport,verbose:false,experimentalFeatures:{useBarCodeDetectorIfSupported:false}});
  session.instance=scanner;SCANNER_STATE.instance=scanner;
  if(file){
   session.earlyResult=await scanner.scanFile(file,true);
  }else{
   scannerStatus('Mengaktifkan kamera. Izinkan akses jika diminta…');
   const onSuccess=decodedText=>{void completeScannerResult(session,decodedText);};
   try{
    // Prefer the rear camera without requiring it. Higher resolution is
    // optional, and the generic retry also supports webcams and WebViews.
    await scanner.start({facingMode:'environment'},{...config,videoConstraints:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}},onSuccess,()=>{});
   }catch(error){
    if(!scannerSessionCurrent(session))return;
    if(/notallowed|permission|denied|securityerror/i.test(String(error?.name||'')+' '+String(error?.message||error)))throw error;
    await scanner.start({facingMode:'environment'},{...config,videoConstraints:{}},onSuccess,()=>{});
   }
   started=true;
   if(!scannerSessionCurrent(session))return;
   SCANNER_STATE.isScannerRunning=true;
   scannerStatus('Arahkan QR atau barcode ke kotak pemindaian.');
   // Safari/WebViews may expose the method but not implement getCapabilities.
   // Autofocus is optional; it must never disable a working camera.
   try{
    const capabilities=scanner.getRunningTrackCapabilities?.();
    if(capabilities?.focusMode?.includes('continuous'))Promise.resolve(scanner.applyVideoConstraints?.({advanced:[{focusMode:'continuous'}]})).catch(()=>{});
   }catch{}
   const video=reader.querySelector('video');
   if(video){
    video.setAttribute('playsinline','');
    video.setAttribute('webkit-playsinline','');
    video.muted=true;video.autoplay=true;
    try{Promise.resolve(video.play()).catch(()=>{});}catch{}
   }
  }
 }catch(error){
  if(scannerSessionCurrent(session)){
   console.warn('[Scanner] '+(file?'image decode':'camera startup')+' failed',error);
   scannerStatus(file?'Barcode tidak terbaca dari foto. Gunakan foto yang lebih jelas atau coba kamera.':session.instance?scannerCameraError(error):'Scanner gagal dimuat. Periksa koneksi lalu coba lagi.',true);
  }
 }finally{
  session.pending=false;
  if(!scannerSessionCurrent(session)||(!started&&!session.earlyResult)){
   await releaseScannerSession(session);
   if(scannerSessionCurrent(session)){SCANNER_STATE.instance=null;SCANNER_STATE.isScannerRunning=false;}
  }else if(session.earlyResult){
   await completeScannerResult(session,session.earlyResult);
  }
 }
}
async function closeScannerModal(){
 const session=SCANNER_STATE.session;
 if(!session)return;
 ++SCANNER_STATE.generation;
 SCANNER_STATE.session=null;SCANNER_STATE.instance=null;
 SCANNER_STATE.isClosing=true;SCANNER_STATE.isScannerRunning=false;SCANNER_STATE.hasScanned=false;
 const modal=document.getElementById('scannerModal');
 if(modal)modal.hidden=true;
 session.reader.classList.add('scanner-session-disposing');
 document.body.classList.remove('scanner-modal-open');
 // Do not wait for an unresolved permission prompt; the startup path will
 // release its own reader and media tracks as soon as the request settles.
 try{await releaseScannerSession(session);}
 finally{SCANNER_STATE.isClosing=false;}
}

function pickQuickResult(items,query){
const q=clean(query||"");
if(!q){selectedQuickSku="";return null;}
const selected=selectedQuickSku?[...(items||[])].find(r=>clean(r.sku)===clean(selectedQuickSku)):null;
if(selected)return selected;
if((items||[]).length===1)return items[0];
const exact=(items||[]).find(r=>clean(r.sku)===q||clean(r.nama)===q||(/^[0-9]{4}$/.test(q)&&String(r.sku||"").replace(/\D/g,"").endsWith(q)));
return exact||null;
}
function sumRowQty(row,sheet){
const keys=sheet==="Kartu Stock"?["stok akhir","closing stock","ending stock","saldo akhir","qty","stok"]:["qty","quantity","jumlah","stok akhir","stock","stok"];
for(const key of keys){const val=getVal(row,[key]);if(String(val??"").trim()!=="")return parseNumber(val);}
return 0;
}
function buildQuickResultSummary(item){
if(!item)return null;
const sku=item.sku||"-",nama=item.nama||"-";
const distribution={"Kartu Stock":0,RPL:0,BULKY:0};
const locationTotals=new Map();
const addLocation=(location,qty)=>{const label=String(location||'').trim();if(!label)return;const key=label.toUpperCase(),previous=locationTotals.get(key)||{location:label,qty:0};previous.qty+=parseNumber(qty);locationTotals.set(key,previous);};
if(Array.isArray(item.summary?.locationStocks))item.summary.locationStocks.forEach(({location,qty})=>addLocation(location,qty));
for(const sheet of Object.keys(distribution))distribution[sheet]=parseNumber(item.summary?.distribution?.[sheet]);
(item.rows||[]).forEach(({sheet,row})=>{
const loc=getVal(row,["lokasi","location","rak","bin","area","from","to"]);
if(Object.prototype.hasOwnProperty.call(distribution,sheet)){const qty=sumRowQty(row,sheet);distribution[sheet]+=qty;addLocation(loc,qty);}
});
const locations=[...locationTotals.values()].filter(row=>row.qty>0).map(row=>row.location).sort((a,b)=>a.localeCompare(b));
const totalQty=Object.values(distribution).reduce((n,v)=>n+(Number(v)||0),0);
let status={label:"Stok Kritis",icon:"🔴",cls:"critical"};
if(totalQty>=20)status={label:"Stok Aman",icon:"🟢",cls:"safe"};
else if(totalQty>=5)status={label:"Stok Menipis",icon:"🟡",cls:"low"};
return {sku,nama,distribution,locations,totalQty,totalLocations:locations.length,status};
}
function renderQuickResultCard(item,query,mode="hint"){
const node=document.getElementById("quickResultCard");
if(!node)return;
if(!clean(query||"")){
node.innerHTML=`<div class='quick-result-card quick-result-empty'><div class='quick-empty-icon'>💡</div><div><strong>Cari SKU, 4 digit akhir SKU, barcode, atau nama barang.</strong><div class='subtitle'>Contoh:<br>5750<br>milk frother<br>storage box</div></div></div>`;
return;
}
if(!item){node.innerHTML=mode==="empty"?`<div class='quick-result-card quick-result-empty'><div class='quick-empty-icon'>🔎</div><div><strong>Belum ada Quick Result.</strong><div class='subtitle'>Pilih salah satu hasil pencarian untuk melihat ringkasan instan.</div></div></div>`:"";return;}
const s=buildQuickResultSummary(item);if(!s)return;
const locText=s.locations.length?s.locations.join(", "):"-";
node.innerHTML=`<div class='quick-result-card' data-quick-sku='${encAttr(s.sku)}'>
  <div class='quick-main'><div class='quick-name'>📦 ${esc(s.nama)}</div><div class='quick-sku'>SKU: <strong>${esc(s.sku)}</strong></div><div class='quick-total'>Total Stok: <strong>${esc(s.totalQty)} pcs</strong></div></div>
  <div class='quick-locations'><div class='quick-label'>Lokasi stok aktif</div><div class='quick-location-text' title='${encAttr(locText)}'>${esc(locText)}</div><div class='quick-ops'><span>Total Lokasi: <strong>${s.totalLocations}</strong></span><span>Total Qty: <strong>${s.totalQty}</strong></span><span class='quick-stock-status ${s.status.cls}'>${s.status.icon} ${s.status.label}</span></div></div>
  <div class='quick-distribution'><div class='quick-label'>Distribusi</div><div>Kartu Stock : <strong>${esc(s.distribution["Kartu Stock"])} pcs</strong></div><div>RPL : <strong>${esc(s.distribution.RPL)} pcs</strong></div><div>BULKY : <strong>${esc(s.distribution.BULKY)} pcs</strong></div></div>
  <div class='quick-actions' aria-label='Action cepat'><button class='copy-mini-btn quick-icon-btn' type='button' title='Copy SKU' aria-label='Copy SKU' onclick="copyText(decodeURIComponent('${encAttr(s.sku)}'),'SKU disalin',this)">📋<span>SKU</span></button><button class='copy-mini-btn quick-icon-btn' type='button' title='Copy Nama Barang' aria-label='Copy Nama Barang' onclick="copyText(decodeURIComponent('${encAttr(s.nama)}'),'Nama barang disalin',this)">📋<span>Nama</span></button><button class='copy-mini-btn quick-icon-btn' type='button' title='Copy Semua Lokasi' aria-label='Copy Semua Lokasi' onclick="copyText(decodeURIComponent('${encAttr(locText)}'),'Lokasi disalin',this)">📋<span>Lokasi</span></button></div>
</div>`;
}
function selectQuickResult(sku){selectedQuickSku=sku||"";const picked=[...(lastResults||[])].find(r=>clean(r.sku)===clean(sku));renderQuickResultCard(picked,lastQuery,picked?"result":"empty");}

function changeSearchPage(delta){if(!delta)return;const totalPage=Math.max(1,Math.ceil(lastResults.length/SEARCH_STATE.pageSize));SEARCH_STATE.page=Math.max(1,Math.min(totalPage,SEARCH_STATE.page+delta));renderResults(lastResults,lastQuery);}
function renderResults(items,query){if(!items.length){renderQuickResultCard(null,query,"empty");return renderState("results","Data tidak ditemukan.");}const total=items.length;const totalPage=Math.max(1,Math.ceil(total/SEARCH_STATE.pageSize));if(SEARCH_STATE.page>totalPage)SEARCH_STATE.page=totalPage;const startIdx=(SEARCH_STATE.page-1)*SEARCH_STATE.pageSize;const pageItems=items.slice(startIdx,startIdx+SEARCH_STATE.pageSize);const start=total?startIdx+1:0,end=Math.min(startIdx+SEARCH_STATE.pageSize,total);const resultsNode=document.getElementById("results");if(!resultsNode)return;resultsNode.innerHTML=`<div class='subtitle'>${total} hasil.</div><div class='result-list'></div><div class='mv-pagination'><span>Menampilkan ${start}–${end} dari ${total} data</span><div class='row'><button class='btn-ghost' data-search-page='-1'>Prev</button><button class='btn-ghost' data-search-page='1'>Next</button></div></div>`;const listNode=resultsNode.querySelector(".result-list");pageItems.forEach(r=>{const card=document.createElement("div");card.className="result-card";card.tabIndex=0;card.setAttribute("role","button");card.addEventListener("click",e=>{if(e.target.closest("button"))return;selectQuickResult(r.sku);});card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectQuickResult(r.sku);}});const badgesHtml=r.sources.filter(s=>!['Barang Masuk','Barang Keluar'].includes(s)).map(s=>`<span class='badge ${badgeClass(s)}'>${esc(s)}</span>`).join(" ");card.innerHTML=`<div class='result-head'><div><strong data-highlight='nama'></strong><div>SKU: <span data-highlight='sku'></span></div></div><div>${badgesHtml}</div></div><div class='row'><button class='btn-ghost copy-mini-btn' data-copy-sku onclick="copySku(decodeURIComponent('${encAttr(r.sku)}'),this)"><span aria-hidden='true'>⧉</span><span>Copy SKU</span></button><button class='btn-primary' onclick="navigateTo('/sku/'+encodeURIComponent(decodeURIComponent('${encAttr(r.sku)}')))">Lihat Detail</button></div>`;const namaEl=card.querySelector("[data-highlight='nama']");const skuEl=card.querySelector("[data-highlight='sku']");highlightText(r.nama,query).forEach(node=>namaEl.append(node));highlightText(r.sku,query).forEach(node=>skuEl.append(node));listNode?.append(card);});}
let inventoryHistoryController=null;
let gtOrdersController=null;
let historyGtController=null;
let advanceSearchController=null;
function renderAdvanceSearchPage(){advanceSearchController?.dispose();const generation=authRequestGeneration;advanceSearchController=mountAdvanceSearch(document.getElementById('advanceSearchApp'),{isCurrent:()=>generation===authRequestGeneration&&getActivePage()==='advance-search',account:inventoryDraftOwner(),confirmDelete:confirmSkuNoteDelete});}
let allSkuNotesController=null;
function confirmSkuNoteDelete(options){if(document.getElementById('confirmModalRoot'))showConfirmModal(options);else toast('Dialog konfirmasi belum tersedia. Muat ulang halaman.','error');}
function renderAllSkuNotesPage({refresh=false}={}){const generation=authRequestGeneration;const previous=allSkuNotesController;allSkuNotesController=mountAllSkuNotes(document.getElementById('allSkuNotesApp'),{account:inventoryDraftOwner()+'|'+authRequestGeneration,draftAccount:inventoryDraftOwner(),isCurrent:()=>generation===authRequestGeneration,fetchFn:accountDraftFetch(generation),confirmDelete:confirmSkuNoteDelete,navigate:navigateToSku});if(refresh&&previous===allSkuNotesController)void allSkuNotesController?.refresh();}
let skuDetailRequestId=0,skuDetailFilterSku='',skuCatalogPhotoController=null,warningEvidenceController=null;
async function showDetail(identifier,{background=false,throwOnError=false}={}){
const sku=String(identifier||"").trim();
skuCatalogPhotoController?.dispose();skuCatalogPhotoController=null;
if(!sku)return renderState("detail","Detail tidak tersedia.");
if(skuDetailFilterSku!==sku){tableFiltersController?.reset(document.getElementById("page-detail"));skuDetailFilterSku=sku;}
const requestId=++skuDetailRequestId;
if(!background)renderState("detail","Memuat detail SKU...");
try{
const {res,data}=await fetchJsonSafe(`/api/inventory-sku-detail?sku=${encodeURIComponent(sku)}`,{cache:'no-store'});
if(requestId!==skuDetailRequestId||currentSku!==sku)return;
if(!res.ok||!data?.success)throw new Error(data?.message||"Gagal memuat detail SKU");
if(!data.found)return renderState("detail",`SKU ${sku} tidak ditemukan.`);
renderSkuDetailPayload(data);
}catch(err){
if(requestId!==skuDetailRequestId||currentSku!==sku)return;
if(!background)detail.innerHTML=`<div class="state error">Gagal memuat detail SKU<br><button type="button" class="btn-primary" onclick="showDetail(decodeURIComponent('${encAttr(sku)}'))">Coba Lagi</button></div>`;
if(throwOnError)throw err;
}
}
let skuDetailWorkflowPending=false;
function renderSkuWorkflowActions(){
 if(!getPermissions().canCreate)return '';
 return `<div class="detail-workflow-actions" aria-label="Buat transaksi untuk SKU ini"><button type="button" class="btn-primary" data-sku-workflow="movement">Buat Movement</button><button type="button" class="btn-ghost" data-sku-workflow="cycle-count">Buat Cycle Count</button><span>Pilih lokasi dan lengkapi data di halaman input.</span></div>`;
}
async function openSkuWorkflow(kind,button){
 if(!['movement','cycle-count'].includes(kind)||skuDetailWorkflowPending)return;
 if(!getPermissions().canCreate){toast('Hanya PIC atau Developer yang bisa membuat transaksi.','error');return;}
 const sku=String(currentSku||'').trim(),generation=authRequestGeneration;
 if(!sku||SKU_DETAIL_EDIT_STATE.sku!==sku||getActivePage()!=='detail')return;
 skuDetailWorkflowPending=true;if(button)button.disabled=true;
 try{
  restoreInventoryDraft(kind);
  const cloud=accountInventoryDraft(kind);await cloud?.ready;
  if(generation!==authRequestGeneration||currentSku!==sku||getActivePage()!=='detail'||!getPermissions().canCreate)return;
  const state=inventoryDraftState(kind);
  if(state.submitting||['sending','uncertain'].includes(state.delivery)){
   navigateTo('/'+kind);toast('Periksa status dan History sesi yang sedang berjalan sebelum membuat transaksi baru.','warning');return;
  }
  if(cloud&&['loading','conflict','error'].includes(cloud.state.status)){
   navigateTo('/'+kind);toast(cloud.state.message||'Selesaikan pemuatan atau konflik draft terlebih dahulu.','warning');return;
  }
  if(!state.sessionActive){
   if(!prepareInventorySession(kind))return;
   state.sessionActive=true;state.sessionItems=[];
   if(kind==='cycle-count')state.tanggal=formatInputDate(new Date());
  }
  clearTimeout(state.searchTimer);state.searchInput=sku;state.search=sku;
  persistInventoryDraft(kind);navigateTo('/'+kind);
 }catch(error){if(generation===authRequestGeneration)toast(error.message||'Halaman input belum dapat dibuka. Coba lagi.','error');}
 finally{skuDetailWorkflowPending=false;if(button)button.disabled=false;}
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-sku-workflow]');if(button)void openSkuWorkflow(button.dataset.skuWorkflow,button);});
const SKU_DETAIL_EDIT_STATE={sku:'',rows:{in:[],out:[]},payload:null};
function renderSkuDetailPayload(payload){
const sku=String(payload.sku||"").trim();
const bySheet=payload.sources||{};
SKU_DETAIL_EDIT_STATE.sku=sku;SKU_DETAIL_EDIT_STATE.payload=payload;for(const [mode,sheet] of [['in','Barang Masuk'],['out','Barang Keluar']])SKU_DETAIL_EDIT_STATE.rows[mode]=(bySheet[sheet]||[]).map((row,index)=>({...row,rowNumber:Number(payload.rowRefs?.[sheet]?.[index])||0,_rawCells:getTransactionPresentationCells(row,sheet)}));
const allRows=Object.values(bySheet).flatMap(rows=>Array.isArray(rows)?rows:[]);
const nama=String(getVal(allRows.find(row=>getVal(row,["nama barang","namaBarang","nama_barang"]))||{},["nama barang","namaBarang","nama_barang"])||sku);
const sel={sku,nama,sources:Object.entries(bySheet).filter(([,rows])=>Array.isArray(rows)&&rows.length).map(([name])=>name)};
const inRows=bySheet["Barang Masuk"]||[],outRows=bySheet["Barang Keluar"]||[];
const tIn=inRows.reduce((n,r)=>n+parseNumber(getVal(r,["qty"])),0),tOut=outRows.reduce((n,r)=>n+parseNumber(getVal(r,["qty"])),0);
const kartuRows=bySheet["Kartu Stock"]||[];
const tAvailable=kartuRows.reduce((n,r)=>n+parseNumber(getVal(r,["stok akhir","closing stock","ending stock","saldo akhir"])),0);
const tStokBulky=(bySheet["BULKY"]||[]).reduce((n,r)=>n+parseNumber(getVal(r,["stok akhir","closing stock","ending stock","saldo akhir","qty","stok","quantity"])),0);
const tStokRetail=(bySheet["RPL"]||[]).reduce((n,r)=>n+parseNumber(getVal(r,["stok akhir","closing stock","ending stock","saldo akhir","qty","stok","quantity"])),0);
const locationSet=new Set();
for(const r of (bySheet["Kartu Stock"]||[])){const stokAkhir=parseNumber(getVal(r,["stok akhir","closing stock","ending stock","saldo akhir"]));if(stokAkhir<=0)continue;for(const k of Object.keys(r||{})){const nk=clean(k);if(["lokasi","location","rak","bin","area"].some(x=>nk.includes(x))){const v=r[k];if(v)locationSet.add(String(v).trim());}}}
const summary=[["Total Stok Akhir",tAvailable],["Stok Retail",tStokRetail],["Stok Bulky",tStokBulky],["Total Qty Masuk",tIn],["Total Qty Keluar",tOut],["Baris Kartu Stock",bySheet["Kartu Stock"].length]];
const sourceList=Array.isArray(sel.sources)?sel.sources:[...sel.sources||[]];
let html=`<div class='detail-profile'><div class='detail-hero'><div class='detail-top'><div><div class='detail-name'>${esc(nama)}</div><div class='detail-sku'>SKU: <strong>${esc(sku)}</strong> <button class='btn-ghost copy-mini-btn' data-copy-sku onclick="copySku(decodeURIComponent('${encAttr(sku)}'),this)"><span aria-hidden='true'>⧉</span><span>Copy SKU</span></button><span id='skuCatalogPhotoRoot' hidden></span></div></div><button class='btn-primary' onclick="goBackToPreviousPage()"><span aria-hidden='true'>←</span><span>Kembali ke hasil pencarian</span></button></div><div class='source-row'>${sourceList.map(s=>`<span class='badge ${badgeClass(s)}'>${esc(s)}</span>`).join(" ")}</div></div>`;
html+=renderSkuWorkflowActions();
html+=`<div class='summary-grid'><div id='skuNetsuiteStock' class='summary-card sku-netsuite-stock' role='status'></div>${summary.map(([k,v])=>`<div class='summary-card' data-detail-metric='${k==='Total Qty Masuk'?'in':k==='Total Qty Keluar'?'out':''}'><div class='k'>${k}</div><div class='v'>${esc(v)}</div></div>`).join("")}</div>`;
html+=`<div class='detail-note'><div class='note-box'><div class='note-title'>Lokasi</div><div class='note-value'>${locationSet.size?[...locationSet].slice(0,12).map(esc).join(", "):"-"}</div></div></div>`;
html+=`<div id="skuNotesRoot"></div>`;
for(const sheet of [...INVENTORY_PRELOAD_SHEETS,"Barang Masuk","Barang Keluar"]){const rows=bySheet[sheet];html+=`<details class='source-card' data-detail-source='${sheet==='Barang Masuk'?'in':sheet==='Barang Keluar'?'out':''}' ${rows.length?'open':''}><summary><span><span class='badge ${badgeClass(sheet)}'>${sheet}</span></span><span>${rows.length} baris</span></summary><div class='source-body'>${renderSkuDetailTable(sheet,rows)}</div></details>`;}

html+="</div>";detail.innerHTML=html;const netsuiteGeneration=authRequestGeneration;mountSkuNetsuiteStock(document.getElementById('skuNetsuiteStock'),{sku,isCurrent:()=>netsuiteGeneration===authRequestGeneration&&currentSku===sku&&getActivePage()==='detail'});skuCatalogPhotoController?.dispose();const photoGeneration=authRequestGeneration;skuCatalogPhotoController=mountSkuCatalogPhoto(document.getElementById('skuCatalogPhotoRoot'),{sku,isCurrent:()=>photoGeneration===authRequestGeneration&&currentSku===sku&&getActivePage()==='detail',fetchFn:async(url,options)=>{const {res,data}=await fetchJsonSafe(url,options);return {ok:res.ok,json:async()=>data};}});mountSkuNotes(document.getElementById("skuNotesRoot"),{sku,account:inventoryDraftOwner(),confirmDelete:confirmSkuNoteDelete});}
const SKU_DETAIL_LOCATION_FIELDS=new Set(["lokasi","lokasi bulky","lokasi_bulky","lokasiBulky"]);
function getSkuDetailPresentationCells(row){const source=row&&typeof row==="object"?row:{};const canonical=String(source.lokasi??"").trim();const bulky=String(source.lokasi_bulky??source.lokasiBulky??source["lokasi bulky"]??"").trim();const cells={lokasi:canonical||bulky};for(const [key,value] of Object.entries(source)){if(!SKU_DETAIL_LOCATION_FIELDS.has(key))cells[key]=value;}return cells;}
const SKU_DETAIL_INTERNAL_COLUMNS=new Set(["rownumber","sourcerownumber","syncedat"]);
function isSkuDetailInternalColumn(key){return SKU_DETAIL_INTERNAL_COLUMNS.has(String(key??"").replace(/[^a-z0-9]/gi,"").toLowerCase());}
function getSkuDetailVisibleCells(row){const cells={};for(const [key,value] of Object.entries(row&&typeof row==="object"?row:{})){if(!isSkuDetailInternalColumn(key))cells[key]=value;}return cells;}
function renderSkuDetailTable(sheet,rows){
 if(['Barang Masuk','Barang Keluar'].includes(sheet)&&typeof canCrud==='function'&&canCrud()){
  const mode=sheet==='Barang Masuk'?'in':'out',items=SKU_DETAIL_EDIT_STATE.rows[mode],columns=sheet==='Barang Masuk'?BARANG_MASUK_PRESENTATION_COLUMNS:BARANG_KELUAR_PRESENTATION_COLUMNS;
  if(items.length&&items.some(row=>row.rowNumber>1))return `<div class="table-wrap"><table data-sku-detail-ledger="${mode}"><thead><tr>${columns.map(field=>`<th>${esc(TRANSACTION_COLUMN_LABELS[field]||field)}</th>`).join('')}<th>Aksi</th></tr></thead><tbody>${items.map(row=>`<tr>${columns.map(field=>`<td ${row.rowNumber>1&&!['stockout','dokumen'].includes(field)?`class="editable-cell" data-detail-ledger="${mode}" data-row="${row.rowNumber}" data-field="${field}"`:''}>${renderPresentationValue(field,row._rawCells[field])}</td>`).join('')}<td>${row.rowNumber>1?`<button type="button" class="btn-ghost sku-detail-delete" data-detail-delete="${mode}" data-row="${row.rowNumber}" aria-label="Hapus transaksi ${esc(row.sku)}">Hapus</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
 }
 const inventoryPresentation=INVENTORY_PRELOAD_SHEETS.includes(sheet)?getSkuDetailPresentationCells:null;return renderTable(rows,row=>getSkuDetailVisibleCells(inventoryPresentation?inventoryPresentation(row):row));}
function refreshSkuDetailLedger(mode){
 const state=SKU_DETAIL_EDIT_STATE,sheet=mode==='in'?'Barang Masuk':'Barang Keluar';
 state.rows[mode]=state.rows[mode].filter(row=>String(row.sku).trim()===state.sku);
 const rows=state.rows[mode].map(({rowNumber,_rawCells,...row})=>row);state.payload.sources[sheet]=rows;state.payload.rowRefs[sheet]=state.rows[mode].map(row=>row.rowNumber);
 const source=document.querySelector(`[data-detail-source="${mode}"]`);if(source){source.querySelector('.source-body').innerHTML=renderSkuDetailTable(sheet,rows);source.querySelector('summary>span:last-child').textContent=`${rows.length} baris`;}
 const total=rows.reduce((sum,row)=>sum+parseNumber(row.qty),0),metric=document.querySelector(`[data-detail-metric="${mode}"] .v`);if(metric)metric.textContent=String(total);
}
function deleteSkuDetailTransaction(mode,rowNumber,button){
 if(!canCrud()||!['in','out'].includes(mode))return;
 const state=SKU_DETAIL_EDIT_STATE,row=state.rows[mode].find(item=>item.rowNumber===rowNumber),sku=state.sku,generation=authRequestGeneration;if(!row||rowNumber<=1)return;
 const expected={sku:String(row.sku??sku),cells:Object.fromEntries(Object.entries(row._rawCells).filter(([field])=>field!=='stockout'))};
 showConfirmModal({title:'Hapus transaksi?',message:`${mode==='in'?'Barang Masuk':'Barang Keluar'} · ${sku} · Qty ${row.qty}. Transaksi akan dihapus dari spreadsheet.`,confirmText:'Hapus transaksi',cancelText:'Batal',type:'danger',onConfirm:async()=>{
  if(generation!==authRequestGeneration||state.sku!==sku)return;if(button.disabled)return;button.disabled=true;let deleted=false;
  try{const moduleName=mode==='in'?'barang-masuk':'barang-keluar',{res,data}=await fetchJsonSafe(`/api/${moduleName}/${rowNumber}`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({expected})});if(!res.ok||!data?.success)throw Error(data?.message||'Penghapusan belum terkonfirmasi. Periksa transaksi sebelum mencoba lagi.');deleted=true;if(generation!==authRequestGeneration)return;
   TRANSACTION_PAGE_CACHE.clearSource(transactionSource(mode));DASHBOARD_SUMMARY=null;
   state.rows[mode]=state.rows[mode].filter(item=>item!==row);for(const item of state.rows[mode])if(item.rowNumber>rowNumber)item.rowNumber--;if(state.sku===sku)refreshSkuDetailLedger(mode);
   logActivitySafe({action:mode==='in'?'DELETE_BARANG_MASUK':'DELETE_BARANG_KELUAR',module:'Detail SKU',detail:`Hapus transaksi SKU ${sku}`,status:'SUCCESS'});toast('Transaksi dihapus.','success');
   await syncInventorySourcesForRefresh({onlySources:[mode==='in'?'barangMasuk':'barangKeluar'],shouldContinue:()=>generation===authRequestGeneration});if(generation===authRequestGeneration&&currentSku===sku)await showDetail(sku,{background:true,throwOnError:true});
  }catch(error){if(generation===authRequestGeneration)toast(deleted?'Transaksi sudah dihapus, tetapi data terbaru belum dapat dimuat. Muat ulang detail SKU.':error.message,'error');}finally{button.disabled=false;}
 }});
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-detail-delete]');if(button)deleteSkuDetailTransaction(button.dataset.detailDelete,Number(button.dataset.row),button);});
function isSafeDocumentUrl(value){try{const url=new URL(String(value||"").trim());return url.protocol==="https:"||url.protocol==="http:";}catch(_error){return false;}}
function renderDocumentValue(value){return isSafeDocumentUrl(value)?`<a class='document-link-btn' href='${esc(String(value).trim())}' target='_blank' rel='noopener noreferrer' aria-label='Lihat Dokumen'><span aria-hidden='true'>📄</span><span>Lihat</span></a>`:`<span class='document-empty' aria-label='Dokumen tidak tersedia'>Tidak Ada</span>`;}
function renderStockoutValue(value){const normalized=String(value??"").trim().toLowerCase();if(!normalized)return `<span class='stockout-empty' aria-label='Status stock out tidak tersedia'>—</span>`;const isStockout=value===true||["true","yes","ya","1"].includes(normalized);const label=isStockout?"Stock Out":"Tidak Stock Out";return `<span class='stockout-badge ${isStockout?"is-yes":"is-no"}' role='img' aria-label='${label}' title='${label}'><span aria-hidden='true'>${isStockout?"✓":"×"}</span></span>`;}
function renderPresentationValue(key,value){return key==="dokumen"?renderDocumentValue(value):key==="stockout"?renderStockoutValue(value):esc(value??"");}
function renderTable(rows,presentRow=null){if(!rows.length) return `<div class='empty-card'><strong>Data kosong</strong><div>Tidak ada baris untuk sumber ini.</div></div>`;const presented=presentRow?rows.map(presentRow):rows;const headers=Object.keys(presented[0]);let h=`<div class='table-wrap'><table><thead><tr>${headers.map(x=>`<th>${esc(String(x).toUpperCase())}</th>`).join("")}</tr></thead><tbody>`;presented.forEach(r=>h+=`<tr>${headers.map(k=>`<td class='${k==="dokumen"||k==="stockout"?"presentation-cell":""}'>${renderPresentationValue(k,r[k])}</td>`).join("")}</tr>`);h+=`</tbody></table></div><div class='mv-pagination'><span>Menampilkan ${rows.length} dari ${rows.length} data</span></div>`;return h;}

function renderInsightCard(insight){
if(insight?.version===2)return renderMonthlyInsight(insight);
if(!insight||insight.empty)return `<div class='insight-card insight-card--empty'><div class='state'>Belum ada data untuk dianalisis</div></div>`;
if(Array.isArray(insight.insights)){
const insightRows=insight.insights.slice(0,10).map(it=>`<li class='auto-insight-list-item tone-${esc(it.tone||'info')}'><span class='auto-insight-list-icon'>${it.icon||'•'}</span><span class='auto-insight-list-text'>${it.text||''}</span></li>`).join('');
const entries=insightRows.match(/<li[\s\S]*?<\/li>/g)||[],items=entries.slice(0,3).join(''),extra=entries.slice(3).join('');
const important=insight.important?`<div class='auto-insight-important tone-${esc(insight.important.tone||'info')}'><strong>${insight.important.icon||'💡'} Insight Terpenting Hari Ini:</strong> <span>${insight.important.text||''}</span></div>`:'';
return `<section class='insight-card auto-insight-panel auto-insight-panel--compact'><div class='auto-insight-title'><div><h4>${esc(insight.title||'💡 Auto Insight Bulanan')}</h4><p>${esc(insight.subtitle||'Insight otomatis berdasarkan aktivitas gudang bulan ini.')}</p></div><span class='auto-insight-period'>${esc(insight.monthLabel||'Bulan ini')}</span></div>${important}<ul class='auto-insight-list'>${items||'<li class="auto-insight-list-item tone-info"><span class="auto-insight-list-icon">💡</span><span class="auto-insight-list-text">Belum ada insight prioritas untuk bulan ini.</span></li>'}</ul>${extra?`<details class="dashboard-insight-more"><summary>Lihat ${entries.length-3} insight lainnya</summary><ul class="auto-insight-list">${extra}</ul></details>`:''}</section>`;
}
return `<div class='insight-card'>${(insight.categories||[]).map(cat=>`<div class='insight-group'><h4>${cat.title}</h4><ul>${cat.items.map(it=>`<li><span class='insight-dot'>•</span><span>${it}</span></li>`).join("")}</ul></div>`).join("")}</div>`;
}
function normalizeStatus(value){return String(value??"").trim().toLowerCase();}
function isBarangMasukCountRow(row){return normalizeStatus(getVal(row,["status","status movement","status_movement","movement status"]))==="barang masuk";}
function isBarangMasukTableRow(row){const status=normalizeStatus(getVal(row,["status","status movement","status_movement","movement status"]));return status==="barang masuk"||status==="movement";}
function debugBarangMasukRows(rows,label="Barang Masuk",predicate=isBarangMasukCountRow){
const normalizedRows=Array.isArray(rows)?rows:[];
const included=normalizedRows.filter(predicate);
const uniqueStatuses=[...new Set(normalizedRows.map(row=>normalizeStatus(getVal(row,["status","status movement","status_movement","movement status"]))).filter(Boolean))].slice(0,20);
console.table([{source:label,totalRawRows:normalizedRows.length,totalStatusBarangMasuk:included.length,totalExcludedRows:normalizedRows.length-included.length,uniqueStatusSamples:uniqueStatuses.join(", ")}]);
return included;
}
function dashboardSectionState(section,loadingText,errorText){if(DASHBOARD_LOAD_STATE[section]==='loading')return `<div class='state'>${loadingText}</div>`;if(DASHBOARD_LOAD_STATE[section]==='error')return `<div class='state error'>${errorText} <button data-retry-dashboard-${section} class='link-button'>Coba Lagi</button></div>`;return '';}
function dashboardMetricsMarkup(cards){
 const metrics={
  'Barang Masuk':['/barang-masuk','in','M3 12h14m-5-5 5 5-5 5m7-12v14'],
  'Barang Keluar':['/barang-keluar','out','M5 5v14m3-7h13m-5-5 5 5-5 5'],
  'Total Movement':['/movement','movement','M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4'],
  'Stok Minus':['/stok-minus','minus','M12 8v4m0 4h.01M10 4 2 18a1 1 0 0 0 1 2h18a1 1 0 0 0 1-2L14 4a2 2 0 0 0-4 0Z'],
  'Lokasi tersisa':['/locations','stock','M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Z M12 9v2'],
  'Total SKU':['/search','stock','M4 7l8-4 8 4v10l-8 4-8-4V7Zm0 0 8 4 8-4m-8 4v10'],
  'Total Qty Stok':['/search','stock','M4 4h16v5H4zm0 8h16v8H4zm6 4h4'],
  'SKU Stok Aktif':['/search','stock','M20 11v8H4V5h11m-6 6 3 3 8-8'],
  'Akurasi Stok':['/accuracy','stock','M12 3a9 9 0 1 0 9 9A9 9 0 0 0 12 3Zm-4 9 3 3 5-6']
 };
 const priority=['Barang Masuk','Barang Keluar','Total Movement','Stok Minus'];
 const rank=name=>priority.includes(name)?priority.indexOf(name):priority.length;
 return [...cards].sort((a,b)=>rank(a.name)-rank(b.name)).map(c=>{
  const [route,tone,icon]=metrics[c.name]||[];
  const tag=route?'a':'div';
  const value=typeof c.value==='number'?c.value.toLocaleString('id-ID'):c.value;
  return `<${tag} class='metric' data-dashboard-tone='${tone||'stock'}' ${c.stockField?`data-dashboard-stock="${c.stockField}"`:''} ${c.name==='Akurasi Stok'?'data-dashboard-accuracy':''} ${route?`href="${route}" onclick="if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();navigateTo(this.pathname)}" aria-label="${esc(c.name)}: ${esc(value)}"`:''}>
   <div class='dashboard-metric-head'><div class='k'>${esc(c.name)}</div>${icon?`<span class='dashboard-metric-icon'><svg aria-hidden='true' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'><path d='${icon}'/></svg></span>`:''}</div>
   <div class='dashboard-metric-value'><div class='v'>${esc(value)}</div>${c.delta?`<div class='${c.deltaClass||"metric-delta"}'>${esc(c.delta)}</div>`:''}</div>
  </${tag}>`;
 }).join('');
}
function renderDashboardActivity(recent,insight){
 return `<section id='dashboard-recent' class='dashboard-activity' aria-labelledby='dashboard-recent-title'><h2 id='dashboard-recent-title'>Transaksi terbaru</h2>${recent}</section><section id='dashboard-insight' class='dashboard-activity' aria-label='Insight bulanan'>${insight}</section>`;
}
function updateDashboard(){
const insightHtml=DASHBOARD_MONTHLY_INSIGHT?renderInsightCard(DASHBOARD_MONTHLY_INSIGHT):(dashboardSectionState('insight','Memuat insight bulanan…','Gagal memuat insight.')||"<div class='state'>Belum ada insight bulanan.</div>");
const recentHtml=DASHBOARD_LOAD_STATE.recent==='success'
 ?`<div class='dashboard-sections'>${renderDashboardTableSection("Barang Masuk",DASHBOARD_RECENT.barangMasuk)}${renderDashboardTableSection("Barang Keluar",DASHBOARD_RECENT.barangKeluar)}</div>`
 :(dashboardSectionState('recent','Memuat transaksi terbaru…','Gagal memuat transaksi terbaru.')||"<div class='state'>Belum ada transaksi terbaru.</div>");
if(!DASHBOARD_SUMMARY){
 dashboardCards.innerHTML=DASHBOARD_LOAD_STATE.summary==='error'?dashboardSectionState('summary','Memuat ringkasan dashboard…','Gagal memuat data'):renderMetricPlaceholders(['Barang Masuk','Barang Keluar','Total Movement','Stok Minus','Total SKU','Total Qty Stok','SKU Stok Aktif','Akurasi Stok']);
 recentMove.innerHTML=renderDashboardActivity(recentHtml,insightHtml);
 return;
}
if(isSummaryOnlyLoaded){const s=DASHBOARD_SUMMARY;const cards=[
{name:"Total SKU",value:s.totalSku||0},dashboardStockCard('Total Qty Stok','totalQty'),dashboardStockCard('SKU Stok Aktif','activeSku'),dashboardAccuracyCard(),
{name:"Barang Masuk",value:s.barangMasuk||0,delta:`+${s.barangMasukHariIni||0} hari ini`,deltaClass:"metric-delta metric-delta--in"},
{name:"Barang Keluar",value:s.barangKeluar||0,delta:`+${s.barangKeluarHariIni||0} hari ini`,deltaClass:"metric-delta metric-delta--out"},
{name:"Total Movement",value:s.totalMovement||0,delta:`+${s.totalMovementHariIni||0} hari ini`,deltaClass:"metric-delta metric-delta--neutral"},
{name:"Stok Minus",value:s.minusStock||0}
];dashboardCards.innerHTML=dashboardMetricsMarkup(cards);recentMove.innerHTML=renderDashboardActivity(recentHtml,insightHtml);return;}const skuSet=new Set();const totals={};SHEETS.forEach(s=>{const sourceRows=s==="Barang Masuk"?getBarangMasukRows():s==="Barang Keluar"?getBarangKeluarRows():(DATA[s]||[]);totals[s]=sourceRows.length;if(s==="Barang Masuk")totals[s]=sourceRows.filter(r=>clean(getVal(r,["sku"]))).length;if(s==="Kartu Stock")sourceRows.forEach(r=>{const sku=getVal(r,["sku"]);if(sku)skuSet.add(clean(sku));});});
const lokasiTerpakaiSet=new Set();(DATA["Kartu Stock"]||[]).forEach(r=>{const lokasiRaw=getVal(r,["lokasi","location","rak","bin","area"]);const stokAkhir=parseNumber(getVal(r,["stok akhir","closing stock","ending stock","saldo akhir"]));if(!lokasiRaw||stokAkhir<=0)return;const parsed=parseLocationCode(lokasiRaw);if(parsed.valid&&!parsed.blocked)lokasiTerpakaiSet.add(parsed.raw);});
const TOTAL_LOKASI_AKTIF=getAllValidLocations().length,lokasiTerpakai=lokasiTerpakaiSet.size,lokasiTersisa=Math.max(TOTAL_LOKASI_AKTIF-lokasiTerpakai,0);
const barangMasukRows=debugBarangMasukRows(getBarangMasukRows(),"Dashboard",isBarangMasukCountRow);
console.log("RENDER BARANG MASUK", getBarangMasukRows().length);
const inSummary=getDailyMovementSummary(barangMasukRows,"all");
const outSummary=getDailyMovementSummary(getBarangKeluarRows(),"pengeluaran");
console.log("RENDER BARANG KELUAR", getBarangKeluarRows().length);
const movementSummary=getDailyStatusSummary(getBarangMasukRows(),"movement");
const cards=[
{name:"Total SKU",value:skuSet.size},
dashboardStockCard('Total Qty Stok','totalQty'),
dashboardStockCard('SKU Stok Aktif','activeSku'),
dashboardAccuracyCard(),
{name:"Barang Masuk",value:inSummary.totalCount,delta:`+${inSummary.todayCount} hari ini`,deltaClass:"metric-delta metric-delta--in"},
{name:"Barang Keluar",value:outSummary.totalCount,delta:`+${outSummary.todayCount} hari ini`,deltaClass:"metric-delta metric-delta--out"},
{name:"Total Movement",value:movementSummary.totalCount,delta:`+${movementSummary.todayCount} hari ini`,deltaClass:"metric-delta metric-delta--neutral"},
{name:"Lokasi tersisa",value:lokasiTersisa}
];
dashboardCards.innerHTML=dashboardMetricsMarkup(cards);
const inRows=getLatestRows("Barang Masuk",50,true),outRows=getLatestRows("Barang Keluar",50);
const dashInsight=buildAutoInsight({"Barang Masuk":getBarangMasukRows(),"Barang Keluar":getBarangKeluarRows(),"Kartu Stock":DATA["Kartu Stock"]||[],"RPL":DATA["RPL"]||[],"BULKY":DATA["BULKY"]||[]},{movementRows:window.APP_STATE?.movement||[],accuracyRows:window.ACCURACY_ROWS||[],anomalyRows:window.ANOMALY_ROWS||[],stokMinusRows:window.STOK_MINUS_ROWS||[],balikanRows:window.BALIKAN_ROWS||[],barangReject:BARANG_REJECT_STATE});
recentMove.innerHTML=renderDashboardActivity(`<div class='dashboard-sections'>
${renderDashboardTableSection("Barang Masuk",inRows)}
${renderDashboardTableSection("Barang Keluar",outRows)}
</div>`,renderInsightCard(dashInsight));}
function getLatestRows(sheetName,limit=50,requireSku=false){let rows=(sheetName==="Barang Masuk"?getBarangMasukRows():sheetName==="Barang Keluar"?getBarangKeluarRows():(DATA[sheetName]||[])).slice();if((sheetName==="Barang Masuk"||sheetName==="Barang Keluar")){const latestRows=rows.map((row,index)=>({row,index})).sort((a,b)=>(Number(b.row?.rowNumber??b.row?.source_row_number)||b.index)-(Number(a.row?.rowNumber??a.row?.source_row_number)||a.index)).slice(0,limit).map(item=>item.row);if(rows.length>0&&latestRows.length===0)console.warn(`BUG latestRows kosong padahal rows ada untuk ${sheetName}`);return latestRows;}if(requireSku)rows=rows.filter(r=>clean(getVal(r,["sku"])));return rows.reverse().slice(0,limit);}
function getDailyStatusSummary(rows,expectedStatus){
const todayKey=getTodayDateKey();
let totalCount=0,todayCount=0;
for(const row of rows){
const status=clean(getVal(row,["status","status movement","status_movement","movement status"]));
if(!status.includes(clean(expectedStatus)))continue;
const dateKey=parseDateKey(getVal(row,["tanggal","date","created at","waktu"]));
if(!dateKey)continue;
totalCount++;
if(dateKey===todayKey)todayCount++;
}
return{totalCount,todayCount};
}
function getDailyMovementSummary(rows,expectedType){
const todayKey=getTodayDateKey();
let totalQty=0,todayQty=0;
let totalCount=0,todayCount=0;
for(const row of rows){
if(expectedType!=="all"&&clean(getVal(row,["keterangan","description","tipe"]))!==clean(expectedType))continue;
const qty=Math.abs(parseNumber(getVal(row,["qty"])));
const dateKey=parseDateKey(getVal(row,["tanggal","date","created at","waktu"]));
if(!dateKey)continue;
totalCount++;
totalQty+=qty;
if(dateKey===todayKey){todayQty+=qty;todayCount++;}
}
return{totalQty,todayQty,totalCount,todayCount};
}
function getTodayDateKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function parseSheetDate(value){
if(!value)return null;
const str=String(value).trim();
if(/^\d{4}-\d{2}-\d{2}/.test(str)){const d=new Date(str);return Number.isNaN(d.getTime())?null:d;}
const parts=str.split("/");
if(parts.length===3){
const a=Number(parts[0]),b=Number(parts[1]);let y=Number(parts[2]);
if(y<100)y+=2000;
const d=new Date(y,a-1,b);
return Number.isNaN(d.getTime())?null:d;
}
const d=new Date(str);
return Number.isNaN(d.getTime())?null:d;
}
function parseDateKey(value){
const d=parseSheetDate(value);if(!d)return "";
return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
let dashboardTransactionView=window.matchMedia?.('(max-width: 760px)').matches?'cards':'table';
try {
 const saved=window.localStorage?.getItem('wms-dashboard-transaction-view');
 if(saved==='table'||saved==='cards')dashboardTransactionView=saved;
} catch {}

window.setDashboardTransactionView=mode=>{
 dashboardTransactionView=mode==='table'?'table':'cards';
 try {window.localStorage?.setItem('wms-dashboard-transaction-view',dashboardTransactionView);} catch {}
 document.querySelectorAll('[data-dashboard-view]').forEach(section=>{section.dataset.dashboardView=dashboardTransactionView;section.querySelectorAll('[data-dashboard-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dashboardMode===dashboardTransactionView)));});
};
function renderDashboardTableSection(title,rows){
 const recent=rows.slice(0,50),kind=title==='Barang Masuk'?'in':'out',route=kind==='in'?'/barang-masuk':'/barang-keluar';
 const view=typeof dashboardTransactionView==='undefined'?'table':dashboardTransactionView;
 return `<section class='dashboard-section' id='dashboard-${kind}' data-dashboard-view='${view}' aria-labelledby='dashboard-${kind}-title'><div class='card'>
  <header class='section-header'><div><h3 id='dashboard-${kind}-title'>${esc(title)}</h3><small class='section-subtitle'>${recent.length} transaksi terbaru</small></div>
  <a href='${route}' class='dashboard-ledger-link' onclick="if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){event.preventDefault();navigateTo(this.pathname)}" aria-label='Lihat semua ${esc(title)}'>Lihat semua <span aria-hidden='true'>→</span></a></header>
  ${recent.length?`<div class='dashboard-view-toggle' role='group' aria-label='Tampilan ${esc(title)}'>${['cards','table'].map(mode=>`<button type='button' data-dashboard-mode='${mode}' aria-pressed='${view===mode}' onclick="setDashboardTransactionView('${mode}')">${mode==='cards'?'Ringkas':'Tabel'}</button>`).join('')}</div>`:''}
  ${renderDashboardSheetTable(recent,title)}</div></section>`;
}
function renderDashboardSheetTable(rows,title){if(!rows.length)return `<div class='empty-card'><strong>Data kosong</strong><div>Belum ada data pada section ${esc(title)}.</div></div>`;const isMovement=title==="Barang Masuk"||title==="Barang Keluar";if(isMovement){const headers=["Tanggal","From","To","SKU","Nama Barang","Qty","Status","PIC","Keterangan"];const extract=(row,i,key)=>{if(Array.isArray(row))return row[i]??"";return row?.[key]??row?.[String(i)]??"";};const mobile=[];const tr=rows.map(row=>{const mapped={tanggal:extract(row,0,"tanggal"),from:extract(row,1,"from"),to:extract(row,2,"to"),sku:extract(row,3,"sku"),namaBarang:getVal(row,["namaBarang","nama barang","nama","item","description"])||extract(row,4,"namaBarang"),qty:extract(row,5,"qty"),status:extract(row,6,"status"),pic:extract(row,7,"pic"),keterangan:extract(row,8,"keterangan")};mobile.push(`<article class="dashboard-mobile-transaction"><div class="dashboard-mobile-product"><button type="button" data-sku="${esc(encodeURIComponent(String(mapped.sku)))}" onclick="navigateToSku(decodeURIComponent(this.dataset.sku))"><strong>${esc(mapped.sku)}</strong><span>${esc(mapped.namaBarang)}</span></button><div class="dashboard-mobile-qty"><strong>${esc(mapped.qty)}</strong><small>Qty</small></div></div><div class="dashboard-mobile-route"><span>${esc(mapped.from)||'—'}</span><span aria-hidden="true">→</span><span>${esc(mapped.to)||'—'}</span></div><div class="dashboard-mobile-date">${esc(formatDateOnly(mapped.tanggal))}</div><details><summary>Detail transaksi</summary><dl><div><dt>Status</dt><dd>${esc(mapped.status)||'—'}</dd></div><div><dt>PIC</dt><dd>${esc(mapped.pic)||'—'}</dd></div><div><dt>Keterangan</dt><dd>${esc(mapped.keterangan)||'—'}</dd></div></dl></details></article>`);return `<tr><td>${esc(formatDateOnly(mapped.tanggal))}</td><td>${esc(mapped.from)}</td><td>${esc(mapped.to)}</td><td>${esc(mapped.sku)}</td><td>${esc(mapped.namaBarang)}</td><td>${esc(mapped.qty)}</td><td>${esc(mapped.status)}</td><td>${esc(mapped.pic)}</td><td>${esc(mapped.keterangan)}</td></tr>`;}).join("");const th=headers.map(h=>`<th>${esc(h)}</th>`).join("");return `<div class='dashboard-desktop-table'><div class='table-scroll' tabindex='0' role='region' aria-label='Tabel ${esc(title)}'><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div></div><div class='dashboard-mobile-list'>${mobile.join('')}</div>`;}const headers=[];rows.forEach(row=>Object.keys(row||{}).forEach(k=>{if(!headers.includes(k))headers.push(k);}));const th=headers.map(h=>`<th>${esc(String(h).toUpperCase())}</th>`).join("");const tr=rows.map(row=>`<tr>${headers.map(k=>`<td>${esc(formatDisplayDate(row[k]??""))}</td>`).join("")}</tr>`).join("");return `<div class='table-scroll'><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;}
function normMv(row,type,sheet){
const sku=getVal(row,["sku"])||"-";
const nama=getVal(row,["nama barang","nama","item","description"])||"-";
const qty=parseNumber(getVal(row,["qty"]));
const tanggal=getVal(row,["tanggal","date","created at","waktu"])||"-";
return{sku,nama,qty,tanggal,type,sheet,row};
}
const STATS_STATE={page:1,pageSize:25,searchInputValue:"",debouncedSearchValue:"",sort:"absDesc",status:"all",isFiltering:false,_normalizedRows:null,_debounceTimer:null,_idleTimer:null,loading:false,loadedAt:0,promise:null,controller:null};
function computeStatsFromNormalized(rows){const compared=rows.filter(row=>row.selisih!==null),accurate=compared.filter(row=>row.selisih===0).length;return {totalSku:rows.length,skuAkurat:accurate,skuTidakAkurat:compared.length-accurate,unknown:rows.length-compared.length,akurasi:compared.length?accurate/compared.length*100:null,selisihTotal:compared.reduce((sum,row)=>sum+Math.abs(row.selisih),0)};}
function renderStatsSummaryFromComputed(summary){statsCards.innerHTML=[["Total SKU",summary.totalSku,""],["Akurat (%)",summary.akurasi===null?'—':`${summary.akurasi.toFixed(2)}%`,"ok"],["SKU Selisih",summary.skuTidakAkurat,"err"],["Belum dibandingkan",summary.unknown,"warn"],["Total Selisih Absolut",summary.selisihTotal,"warn"]].map(([label,value,kind])=>`<div class="metric ${kind}"><div class="k">${label}</div><div class="v">${esc(value)}</div></div>`).join('');}
function renderStatsLayoutSkeleton(){if(document.getElementById("statsTbody"))return;statsChart.innerHTML=`<details class='stats-help'><summary>Cara hitung</summary><p>Stok akhir Kartu Stok dibandingkan saldo akhir NetSuite per SKU. SKU dengan saldo belum lengkap tidak dihitung dalam persentase akurasi.</p></details><p id='statsReference' class='subtitle' role='status'></p><div class='mv-toolbar stats-toolbar'>
<label class='stats-search-field'><span>Cari SKU / Nama / Lokasi</span><input id='statsSearch' placeholder='Ketik kata kunci...' value='${esc(STATS_STATE.searchInputValue)}'></label>
<select id='statsStatus' aria-label='Status akurasi'><option value='all'>Semua status</option><option value='mismatch'>Selisih</option><option value='match'>Akurat</option><option value='unknown'>Belum dibandingkan</option></select><select id='statsSort' aria-label='Urutkan data'><option value='absDesc'>Selisih terbesar</option><option value='absAsc'>Selisih terkecil</option><option value='sku'>SKU A-Z</option></select>
<select id='statsSize' aria-label='Jumlah data per halaman'><option value='25'>25 / halaman</option><option value='50'>50 / halaman</option><option value='100'>100 / halaman</option></select><small id='statsFilterState' class='stats-filtering-indicator'>Memuat data...</small></div>
<div class='stats-table-shell'><div class='table-wrap table-wrap-full stats-table-wrap'><table><thead><tr><th>LOKASI</th><th>SKU</th><th>NAMA BARANG</th><th>KARTU STOK</th><th>NETSUITE</th><th>SELISIH</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody id='statsTbody'><tr><td colspan='8'><div class='state'>Memuat akurasi stok...</div></td></tr></tbody></table></div></div>
<div class='mv-pagination stats-pagination'><span id='statsPagingText'>Menampilkan 0 dari 0 data</span><div class='row'><button class='btn-ghost' id='statsPrev'>Prev</button><button class='btn-ghost' id='statsNext'>Next</button></div></div>`;
document.getElementById("statsSearch")?.addEventListener("input",e=>{STATS_STATE.searchInputValue=e.target.value;clearTimeout(STATS_STATE._debounceTimer);STATS_STATE._debounceTimer=setTimeout(scheduleStatsFilter,350);renderStatsFilteringState();});
document.getElementById("statsStatus").value=STATS_STATE.status;
document.getElementById("statsStatus").onchange=event=>{STATS_STATE.status=event.target.value;STATS_STATE.page=1;updateStatsTableOnly();};
document.getElementById("statsSort")&&(document.getElementById("statsSort").value=STATS_STATE.sort);
document.getElementById("statsSize")&&(document.getElementById("statsSize").value=String(STATS_STATE.pageSize));
document.getElementById("statsSort")?.addEventListener("change",e=>{STATS_STATE.sort=e.target.value;updateStatsTableOnly();});
document.getElementById("statsSize")?.addEventListener("change",e=>{STATS_STATE.pageSize=Number(e.target.value)||25;STATS_STATE.page=1;updateStatsTableOnly();});
document.getElementById("statsPrev")?.addEventListener("click",()=>{STATS_STATE.page=Math.max(1,STATS_STATE.page-1);updateStatsTableOnly();});
document.getElementById("statsNext")?.addEventListener("click",()=>{const maxPage=Math.max(1,Math.ceil(getFilteredStatsRows().length/STATS_STATE.pageSize));STATS_STATE.page=Math.min(maxPage,STATS_STATE.page+1);updateStatsTableOnly();});}

function renderStatsFilteringState(){const el=document.getElementById("statsFilterState");if(el)el.textContent=STATS_STATE.isFiltering?"Memfilter...":"";}
function scheduleStatsFilter(){
  STATS_STATE.isFiltering=true;renderStatsFilteringState();
  if(STATS_STATE._idleTimer){clearTimeout(STATS_STATE._idleTimer);STATS_STATE._idleTimer=null;}
  const run=()=>{STATS_STATE._idleTimer=setTimeout(()=>{STATS_STATE.debouncedSearchValue=STATS_STATE.searchInputValue;STATS_STATE.page=1;STATS_STATE.isFiltering=false;updateStatsTableOnly();renderStatsFilteringState();},0);};
  if(typeof window.requestIdleCallback==="function")window.requestIdleCallback(run,{timeout:400});else run();
}
function getFilteredStatsRows(){
  const rows=STATS_STATE._normalizedRows||[];
  const q=clean(STATS_STATE.debouncedSearchValue||"");
  const sorter={absDesc:(a,b)=>b.selisihAbs-a.selisihAbs,absAsc:(a,b)=>a.selisihAbs-b.selisihAbs,sku:(a,b)=>a.sku.localeCompare(b.sku)};
  return rows.filter(r=>(!q||q.split(/\s+/).every(token=>r._searchText.includes(token)))&&(STATS_STATE.status==='all'||(STATS_STATE.status==='unknown'?r.selisih===null:STATS_STATE.status==='match'?r.selisih===0:r.selisih!==null&&r.selisih!==0))).sort((a,b)=>a.selisih===null&&b.selisih!==null?1:b.selisih===null&&a.selisih!==null?-1:(sorter[STATS_STATE.sort]||sorter.absDesc)(a,b));
}
function updateStatsTableOnly(){
  const tableRows=getFilteredStatsRows();
  const maxPage=Math.max(1,Math.ceil(tableRows.length/STATS_STATE.pageSize));if(STATS_STATE.page>maxPage)STATS_STATE.page=maxPage;
  const paged=tableRows.slice((STATS_STATE.page-1)*STATS_STATE.pageSize,STATS_STATE.page*STATS_STATE.pageSize);
  const tbody=document.getElementById("statsTbody");const paging=document.getElementById("statsPagingText");
  if(tbody)tbody.innerHTML=paged.map(r=>`<tr class='${r.selisih!==null&&r.selisih!==0?"row-mismatch":""}'><td title='${esc(r.lokasiText)}'><div class='stats-location-text'>${esc(r.lokasiText)}</div></td><td>${esc(r.sku)}</td><td><div class='nama-barang'>${esc(r.nama)}</div></td><td>${r.stok_kartu??'—'}</td><td>${r.stok_netsuite??'—'}</td><td class='${r.selisih!==null&&r.selisih!==0?"txt-danger":""}'>${r.selisih??'—'}</td><td>${esc(r.status)}</td><td class='action-cell'><button class='detail-mini-btn' type='button' onclick="navigateToSku(decodeURIComponent('${encAttr(r.sku)}'))">Lihat SKU</button></td></tr>`).join("")||`<tr><td colspan='8'><div class='state'>Tidak ada data.</div></td></tr>`;
  document.getElementById('statsPrev').disabled=STATS_STATE.page<=1;document.getElementById('statsNext').disabled=STATS_STATE.page>=maxPage;
  if(paging)paging.textContent=`Menampilkan ${(tableRows.length?((STATS_STATE.page-1)*STATS_STATE.pageSize+1):0)}–${Math.min(STATS_STATE.page*STATS_STATE.pageSize,tableRows.length)} dari ${tableRows.length} data`;
}
async function updateStats({force=false}={}){
 renderStatsLayoutSkeleton();
 if(STATS_STATE.loading)return STATS_STATE.promise;
 if(!force&&STATS_STATE._normalizedRows&&Date.now()-STATS_STATE.loadedAt<60000){renderStatsSummaryFromComputed(computeStatsFromNormalized(STATS_STATE._normalizedRows));updateStatsTableOnly();return;}
 const owner=authRequestGeneration,controller=new AbortController();STATS_STATE.controller=controller;STATS_STATE.loading=true;
 const reference=document.getElementById('statsReference');if(reference)reference.textContent='Memuat perbandingan Kartu Stok dan NetSuite…';
 if(!STATS_STATE._normalizedRows){statsCards.innerHTML=renderMetricPlaceholders(['Total SKU','Akurat (%)','SKU Selisih','Belum dibandingkan','Total Selisih Absolut']);document.getElementById('statsTbody').innerHTML=renderDataSkeletonRows(8);}
 STATS_STATE.promise=(async()=>{try{
  const {res,data}=await fetchJsonSafe('/api/inventory-accuracy',{cache:'no-store',signal:controller.signal});
  if(owner!==authRequestGeneration)return;
  if(!res.ok||!data?.success)throw Error(data?.message||'Akurasi stok belum dapat dimuat.');
  if(!data.ready)throw Error('Data sedang diperbarui atau belum lengkap. Coba lagi sebentar.');
  STATS_STATE._normalizedRows=data.rows.map(row=>({...row,lokasiText:row.lokasi_text,selisihAbs:row.selisih===null?0:Math.abs(row.selisih),_searchText:clean(`${row.sku} ${row.nama} ${row.lokasi_text}`)}));STATS_STATE.loadedAt=Date.now();
  renderStatsSummaryFromComputed(computeStatsFromNormalized(STATS_STATE._normalizedRows));updateStatsTableOnly();
  if(reference)reference.textContent=(data.sources||[]).map(source=>`${source.source==='netsuite'?'NetSuite':'Kartu Stok'}: ${formatDateTime(source.last_success_at)}`).join(' · ')+(data.reportDates?.length?` · Laporan: ${data.reportDates.map(formatDateOnly).join(', ')}`:'');
 }catch(error){if(owner!==authRequestGeneration||error.name==='AbortError')return;STATS_STATE.loadedAt=0;if(reference)reference.textContent=STATS_STATE._normalizedRows?'Menampilkan data terakhir. '+error.message:error.message;if(STATS_STATE._normalizedRows){renderStatsSummaryFromComputed(computeStatsFromNormalized(STATS_STATE._normalizedRows));updateStatsTableOnly();}else{statsCards.innerHTML=renderMetricPlaceholders(['Total SKU','Akurat (%)','SKU Selisih','Belum dibandingkan','Total Selisih Absolut']);document.getElementById('statsTbody').innerHTML="<tr><td colspan='8'><div class='state'>Perbandingan belum tersedia. <button type='button' class='btn-ghost' onclick='retryStockAccuracy()'>Coba lagi</button></div></td></tr>";document.getElementById('statsPagingText').textContent='Belum ada hasil perbandingan';}
 }finally{if(owner===authRequestGeneration){STATS_STATE.loading=false;STATS_STATE.promise=null;renderStatsFilteringState();}}})();
 return STATS_STATE.promise;
}
window.retryStockAccuracy=()=>updateStats({force:true});
function normalizeDateKey(raw){
  const s=String(raw||"").trim();
  if(!s)return "";
  const normalized=s.replace(/\./g,"/").replace(/-/g,"/");
  const m=normalized.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if(m){
    const d=Number(m[1]),mo=Number(m[2]);let y=Number(m[3]);if(y<100)y+=2000;
    if(d>=1&&d<=31&&mo>=1&&mo<=12)return `${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  }
  const dt=new Date(s);if(Number.isNaN(dt.getTime()))return "";
  return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`;
}
function updateSettings(){loadedState.textContent=apiConnected?"Loaded":"Belum loaded";countPerSheet.textContent=SHEETS.map(s=>`${s}: ${(DATA[s]||[]).length}`).join(" | ");updateSettingsDashboard();}
function formatSyncDate(ts){if(!ts)return "-";return new Date(ts).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"});}
function getSystemStatusMeta(){
  if(isSyncing)return {label:"Loading",dot:"loading"};
  if(!apiConnected)return {label:"Error",dot:"error"};
  return {label:"Normal",dot:"ok"};
}
function updateSettingsDashboard(){
  if(!settingsDataSources)return;
  const totalRows=Object.values(DATA).reduce((n,rows)=>n+(Array.isArray(rows)?rows.length:0),0),lastTs=getLastSyncTs(),current=getCurrentUser()||{};
  settingsLastRefresh.textContent=formatSyncDate(lastTs);settingsTotalRows.textContent=`${totalRows.toLocaleString('id-ID')} baris`;
  settingsCacheStatus.textContent=lastTs?'Tercatat':'Belum tersimpan';settingsCacheTime.textContent=formatSyncDate(lastTs);
  const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
  set('settingsUserName',current.name||current.full_name||current.email||'—');set('settingsUserRole',getCurrentUserRole()||'—');
  set('settingsUserAccess',(getPermissions().canCrud?'CRUD':'Baca saja')+(isDeveloperRoleLike()?' & fitur Developer':''));
  const version=document.getElementById('settingsBuildVersion');if(version)version.textContent=version.dataset.build&&!version.dataset.build.includes('__APP_VERSION__')?version.dataset.build.slice(0,8):'Lokal';
  const theme=document.getElementById('settingsTheme');if(theme)theme.value=document.documentElement.getAttribute('data-theme')||'dark';
}
function updateSettingsDatabaseHealth(state){
 const healthy=state.rows.length===5&&state.rows.every(row=>databaseStatus(row).kind==='ok');
 const pending=state.syncing||REFRESH_STATE.isRefreshing||isSyncing||state.rows.some(row=>databaseStatus(row).kind==='pending');
 if(settingsSystemStatus)settingsSystemStatus.textContent=state.error?'Status gagal dimuat':pending?'Sinkronisasi berjalan':healthy?'Semua sumber siap':state.loading?'Memuat status':'Perlu pemeriksaan';
 if(settingsSystemDot)settingsSystemDot.className=`status-dot ${state.error?'error':pending||state.loading?'loading':healthy?'ok':'error'}`;
}
function renderSettingsPage(){
 const notificationRoot=document.getElementById("notificationSettings"),owner=authRequestGeneration;if(notificationRoot){notificationRoot.hidden=!canManageArchiveSources();if(!canManageArchiveSources()){notificationRoot.replaceChildren();notificationRoot.onchange=null;}if(canManageArchiveSources())void renderNotificationSettings(notificationRoot,{isCurrent:()=>owner===authRequestGeneration,fetchFn:async(url,options={})=>{const {res,data}=await fetchJsonSafe(url,options);return {ok:res.ok,status:res.status,json:async()=>data};}});}
 updateSettingsDashboard();
 renderPageVisibilitySettings(document.getElementById('pageVisibilitySettings'));
 const root=document.getElementById('settingsDatabase');if(!root)return;
 if(!settingsDatabaseController)settingsDatabaseController=mountSettingsDatabase(root,{synchronize:syncSettingsDatabase,canSync:()=>getPermissions().canSync,isBusy:()=>!!(REFRESH_STATE.refreshPromise||REFRESH_STATE.isRefreshing||isSyncing),isActive:()=>getActivePage()==='settings',generation:()=>authRequestGeneration,onChange:updateSettingsDatabaseHealth});
 else{settingsDatabaseController.render();void settingsDatabaseController.refresh();}
}
async function syncSettingsDatabase(onProgress,onlySources){
 if(!getPermissions().canSync)throw new Error('Sinkronisasi manual tersedia untuk PIC atau Developer.');
 if(REFRESH_STATE.refreshPromise||REFRESH_STATE.isRefreshing||isSyncing)throw new Error('Sinkronisasi lain sedang berjalan. Tunggu hingga selesai.');
 const generation=authRequestGeneration;
 REFRESH_STATE.refreshPromise=(async()=>{
  setRefreshIndicator(true,'Menyinkronkan database…');
  try{
   const result=await syncInventorySourcesForRefresh({onProgress,onlySources,shouldContinue:()=>generation===authRequestGeneration});
   if(generation!==authRequestGeneration)return result;
   invalidateInventoryDerivedCaches();LOADED_DETAIL_PAGES.clear();window.mainDataCache=null;detailHydrationNeedsRefresh=true;
   logActivitySafe({action:'SYNC_DATABASE',module:'Pengaturan',detail:`Sinkron database: ${Object.values(result.sources).filter(item=>item.success).length}/${Object.keys(result.sources).length} sumber berhasil`,status:result.success?'SUCCESS':'FAILED',metadata:{sources:Object.fromEntries(Object.entries(result.sources).map(([name,item])=>[name,{success:!!item.success,skipped:!!item.skipped}]))}});
   await loadInventorySyncStatus().catch(()=>null);
   updateSettingsDashboard();return result;
  }finally{setRefreshIndicator(false);REFRESH_STATE.refreshPromise=null;}
 })();
 return REFRESH_STATE.refreshPromise;
}
function setSettingsTheme(theme){if(['dark','light'].includes(theme)&&document.documentElement.getAttribute('data-theme')!==theme)toggleDark();updateSettingsDashboard();}
window.setSettingsTheme=setSettingsTheme;
function renderFilters(){const searchFilters=FILTERS.filter(f=>!["Barang Masuk","Barang Keluar"].includes(f));filterRow.innerHTML=searchFilters.map(f=>`<button class='chip ${f===currentFilter?"active":""}' onclick="setFilter(decodeURIComponent('${encAttr(f)}'))">${esc(f)}</button>`).join("");if(!searchFilters.includes(currentFilter)){currentFilter="Semua";}}
function setFilter(f){currentFilter=f;renderFilters();SEARCH_STATE.filterValue=SEARCH_STATE.inputValue||searchInput?.value||lastQuery||"";runSearch();}
function setMainContentLoading(){
// Data requests never replace the page shell, including during startup.
if(mainContentSkeleton)mainContentSkeleton.classList.add('hidden');
if(mainContentPages)mainContentPages.classList.remove('hidden');
}
function initDashboard(){setMainContentLoading(true);}
function setStatus(type,text){statusEl.textContent=type==="loading"?`⏳ ${text}`:(type==="error"?`❌ ${text}`:text)}
function updateSyncUI(){
settingsDatabaseController?.render();
const refreshBtn=document.querySelector("[data-refresh-btn]");
const refreshing=!!(isSyncing||REFRESH_STATE.isRefreshing);
if(refreshBtn){refreshBtn.classList.toggle("is-syncing",refreshing);refreshBtn.disabled=refreshing;}
if(refreshToggleHeader){refreshToggleHeader.classList.toggle("is-syncing",refreshing);refreshToggleHeader.disabled=refreshing;}
}
function renderState(id,text){document.getElementById(id).innerHTML=`<div class='state'>${esc(text)}</div>`;} function renderError(id,text){document.getElementById(id).innerHTML=`<div class='state error'>${esc(text)}</div>`;}
function updateSyncTime(){renderInventorySyncStatus();updateSettingsDashboard();}
function updateApiState(){const t=apiConnected?"Terhubung":"Tidak terhubung";settingsApiState.textContent=t;sidebarApi.textContent="";updateSettingsDashboard();}
async function clearSystemCache(){
  showConfirmModal({title:'Hapus Cache',message:'Hapus cache inventory di perangkat ini? Draft movement dan cycle count tetap disimpan.',confirmText:'Hapus',cancelText:'Batal',type:'danger',onConfirm:async()=>{await clearCache();for(const key of Object.values(MODULE_CACHE_KEYS)){localStorage.removeItem(key);delete MODULE_CACHE_MEMORY[key];}window.mainDataCache=null;LOADED_DETAIL_PAGES.clear();detailHydrationNeedsRefresh=true;updateSettingsDashboard();toast("Cache berhasil dibersihkan","success");}});
}
function showCopyButtonFeedback(btn){if(!btn)return;const label=btn.querySelector('span:last-child');if(!label)return;const prev=label.textContent;btn.classList.add('is-copied');label.textContent='Copied';clearTimeout(btn._copyTimer);btn._copyTimer=setTimeout(()=>{label.textContent=prev;btn.classList.remove('is-copied');},1200);}
function copySku(sku,btn){navigator.clipboard.writeText(sku||"").then(()=>{showCopyButtonFeedback(btn);toast(`SKU ${sku} disalin`);});}
function copyText(value,message,btn){navigator.clipboard.writeText(value||"").then(()=>{showCopyButtonFeedback(btn);toast(message);});}
function applyTheme(){const saved=localStorage.getItem("theme");const theme=saved||"dark";document.documentElement.setAttribute("data-theme",theme);document.body.classList.toggle("dark",theme==="dark");syncThemeButton();syncRefreshButton();}
function toggleDark(){const nextTheme=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";document.documentElement.setAttribute("data-theme",nextTheme);document.body.classList.toggle("dark",nextTheme==="dark");localStorage.setItem("theme",nextTheme);syncThemeButton();}
function syncThemeButton(){if(!darkBtnHeader)return;const dark=document.documentElement.getAttribute("data-theme")==="dark";darkBtnHeader.innerHTML=`<i data-lucide="${dark?"sun":"moon-star"}"></i>`;if(window.lucide)lucide.createIcons();}

function captureActivePageScroll(page){
const root=document.getElementById(`page-${page}`),positions=[];
root?.querySelectorAll('.table-wrap,.table-scroll,[data-preserve-scroll]').forEach((element,index)=>positions.push({index,id:element.id||'',top:element.scrollTop,left:element.scrollLeft}));
return {windowX:window.scrollX,windowY:window.scrollY,positions};
}
async function restoreActivePageScroll(page,snapshot){
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
if(getActivePage()!==page)return;
const root=document.getElementById(`page-${page}`),scrollables=[...(root?.querySelectorAll('.table-wrap,.table-scroll,[data-preserve-scroll]')||[])];
snapshot.positions.forEach(position=>{const element=position.id?document.getElementById(position.id):scrollables[position.index];if(element){element.scrollTop=position.top;element.scrollLeft=position.left;}});
window.scrollTo(snapshot.windowX,snapshot.windowY);
}
async function refreshDashboard(){Object.values(DASHBOARD_REQUESTS.controllers).forEach(controller=>controller?.abort());DASHBOARD_REQUESTS.generation++;DASHBOARD_REQUESTS.summary=DASHBOARD_REQUESTS.recent=DASHBOARD_REQUESTS.insight=null;await loadDashboardPayload();}
async function refreshTransactionPage(mode){const source=transactionSource(mode);TRANSACTION_PAGE_CACHE.clearSource(source);TRANSACTION_PREFETCH_FAILED.clear();return loadTransactionTablePage(mode,{page:TABLE_STATE[mode].page,search:mode==='in'?inSearch?.value:outSearch?.value,force:true,background:true});}
function refreshBarangMasuk(){return refreshTransactionPage('in');}
function refreshBarangKeluar(){return refreshTransactionPage('out');}
async function refreshLokasi(){if(LOCATION_STATE.refreshPromise)return LOCATION_STATE.refreshPromise;const button=document.querySelector('#page-locations [data-location-refresh]');if(button){button.disabled=true;button.setAttribute('aria-busy','true');}LOCATION_STATE.refreshPromise=(async()=>{try{LOCATION_STATE.summary=null;LOCATION_STATE.pageCache.clear();LOCATION_STATE.detailCache.clear();const results=await Promise.allSettled([loadLocationSummary(),loadLocationPage(LOCATION_STATE.page)]);if(LOCATION_STATE.selected)await selectLocationDetail(encodeURIComponent(LOCATION_STATE.selected),LOCATION_STATE.detailPage||1,{background:true});const failed=results.find(result=>result.status==='rejected');if(failed)throw failed.reason;}finally{LOCATION_STATE.refreshPromise=null;if(button){button.disabled=false;button.removeAttribute('aria-busy');}}})();return LOCATION_STATE.refreshPromise;}
async function refreshWarning(){return loadWarningPage({preserveScroll:true,throwOnError:true,force:true});}
async function refreshCycleCount(){delete MODULE_CACHE_MEMORY[MODULE_CACHE_KEYS.cycleCount];await loadCycleCountHistory({force:true});renderCycleCountPage();}
async function refreshMovement(){delete MODULE_CACHE_MEMORY[MODULE_CACHE_KEYS.movement];MOVEMENT_STATE.suggestionCache={key:'',rows:[],count:0};MOVEMENT_HISTORY_REMOTE.loaded=false;const results=await Promise.allSettled([refreshInventoryGroupFull(),ensureMovementHistoryLoaded(),refreshMovementTotal()]);const failure=results.find(result=>result.status==='rejected');if(failure)throw failure.reason;if(getActivePage()==='movement'&&MOVEMENT_STATE.sessionActive)movementStockSearch?.search(MOVEMENT_STATE.search,{force:true});renderMovementPage();}
async function refreshBalikanStore(){delete MODULE_CACHE_MEMORY[MODULE_CACHE_KEYS.balikanStore];return loadBalikanRows({background:true,force:true,throwOnError:true});}
async function refreshSkuDetail(sku=currentSku){if(!sku)throw new Error('SKU tidak tersedia');return showDetail(sku,{background:true,throwOnError:true});}
async function refreshSearch(){searchResponseCache.clear();if((SEARCH_STATE.inputValue||searchInput?.value||'').trim())await runSearch();}
async function softRefreshArchive(){await loadArchiveSources({force:true});ARCHIVE_STATE.controller?.abort();ARCHIVE_STATE.requestId++;return refreshArchive();}
async function softRefreshAsset(){return refreshAssetStore();}
async function refreshBarangReject(){const result=await loadBarangRejectData({force:true,background:true});if(!result)throw new Error('Gagal memuat Barang Reject');}
async function refreshAccuracy(){return updateStats({force:true});}
async function refreshStokMinus(){await refreshInventoryGroupFull();localStorage.removeItem(STOK_MINUS_CACHE_KEY);return refreshStokMinusInBackground();}
async function refreshAbc(){await Promise.all([refreshInventoryGroupFull(),refreshTransaksiFull({render:false})]);return renderAbcAnalisisPage(true);}
const SOFT_REFRESH_ROUTES={dashboard:refreshDashboard,'history-gt':()=>historyGtController?.refresh(),'orderan-gt':()=>gtOrdersController?.refresh(),'advance-search':()=>advanceSearchController?.refresh(),'barang-masuk':refreshBarangMasuk,'barang-keluar':refreshBarangKeluar,locations:refreshLokasi,anomaly:refreshWarning,stats:refreshAccuracy,'stok-minus':refreshStokMinus,'abc-analisis':refreshAbc,'stock-aging':()=>loadStockAging(true),'cycle-count':refreshCycleCount,movement:refreshMovement,'balikan-store':refreshBalikanStore,detail:()=>refreshSkuDetail(currentSku),search:refreshSearch,arsip:softRefreshArchive,'file-manager':()=>fileManagerController?.refresh(),catalog:()=>catalogController?.refresh(),'archive-sources':()=>archiveManagerController?.refresh(),'asset-store':softRefreshAsset,'barang-reject':refreshBarangReject,'activity-log':renderActivityLogPage,'sku-notes':()=>{renderAllSkuNotesPage();return allSkuNotesController?.refresh();},profile:()=>loadPersonalProfile(),settings:()=>settingsDatabaseController?.refresh()};
window.SOFT_REFRESH_ROUTES=SOFT_REFRESH_ROUTES;

function invalidateInventoryDerivedCaches(){
DASHBOARD_SUMMARY=null;DASHBOARD_RECENT={barangMasuk:[],barangKeluar:[]};DASHBOARD_MONTHLY_INSIGHT=null;
TRANSACTION_PAGE_CACHE.clearSource('barang_masuk');TRANSACTION_PAGE_CACHE.clearSource('barang_keluar');TRANSACTION_PREFETCH_FAILED.clear();
LOCATION_STATE.summary=null;LOCATION_STATE.pageCache.clear();LOCATION_STATE.detailCache.clear();
MOVEMENT_STATE.suggestionCache={key:'',rows:[],count:0};MOVEMENT_HISTORY_REMOTE.loaded=false;
for(const key of Object.values(MODULE_CACHE_KEYS))delete MODULE_CACHE_MEMORY[key];
localStorage.removeItem(STOK_MINUS_CACHE_KEY);localStorage.removeItem(BARANG_REJECT_CACHE_KEY);
INVENTORY_VERSION_STATE.versions=null;INVENTORY_VERSION_STATE.lastCheckAt=0;
}

const MANUAL_SYNC_SOURCES=Object.freeze([
['kartuStok','/api/sync/inventory/kartu-stok'],
['barangMasuk','/api/sync/inventory/barang-masuk'],
['barangKeluar','/api/sync/inventory/barang-keluar'],
['rpl','/api/sync/inventory/rpl'],
['bulky','/api/sync/inventory/bulky'],
['netsuite','/api/sync/inventory/netsuite']
]);
const runInventoryRefresh=createInventoryRefreshCoordinator();
async function syncInventorySourcesForRefresh({onProgress=()=>{},onlySources,shouldContinue=()=>true,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
const jobs=onlySources?MANUAL_SYNC_SOURCES.filter(([name])=>onlySources.includes(name)):MANUAL_SYNC_SOURCES;
const generation=authRequestGeneration;return runInventoryRefresh({jobs,fetchJson:fetchJsonSafe,onProgress,shouldContinue:()=>generation===authRequestGeneration&&shouldContinue(),pause,owner:String(generation)});
}

async function triggerManualRefresh(){
searchResponseCache.clear();
if(REFRESH_STATE.refreshPromise)return REFRESH_STATE.refreshPromise;
const generation=authRequestGeneration,activePage=getActivePage?.()||'dashboard',scrollState=captureActivePageScroll(activePage);
const refresh=SOFT_REFRESH_ROUTES[activePage]||(()=>rerenderCurrentPage({fromCache:false}));
logActivitySafe({action:'MANUAL_REFRESH',module:activePage,detail:'Soft refresh dimulai',status:'SUCCESS'});
REFRESH_STATE.refreshPromise=(async()=>{
setRefreshIndicator(true,'Memperbarui database...');
try{
const syncResult=await syncInventorySourcesForRefresh();
if(generation!==authRequestGeneration)return false;
invalidateInventoryDerivedCaches();
await refresh();
await checkInventoryVersion();
await restoreActivePageScroll(activePage,scrollState);
const sourceLabels={kartuStok:'Kartu Stok',barangMasuk:'Barang Masuk',barangKeluar:'Barang Keluar',rpl:'RPL',bulky:'BULKY',netsuite:'NetSuite'};
const failed=Object.entries(syncResult.sources).filter(([,result])=>!result?.success&&!result?.pending).map(([name])=>sourceLabels[name]||name);
if(syncResult.success){setStatus('ok','Data berhasil diperbarui');toast('Semua data berhasil diperbarui','success');}
else if(syncResult.pending&&!failed.length){setStatus('loading','Sinkronisasi masih berjalan');toast('Sinkronisasi masih berjalan. Data tampil otomatis setelah selesai.','info');}
else if(syncResult.partialSuccess||syncResult.pending){setStatus('error','Sebagian data gagal diperbarui');toast(`Gagal memperbarui: ${failed.join(', ')}`,'warning');}
else{setStatus('error','Gagal memperbarui data');toast('Gagal memperbarui data','error');}
if(manualRefreshNoticeTimer)clearTimeout(manualRefreshNoticeTimer);
manualRefreshNoticeTimer=setTimeout(()=>setStatus('ok',''),1800);
return syncResult.success;
}catch(error){
console.error(`[SoftRefresh:${activePage}]`,error);
await restoreActivePageScroll(activePage,scrollState);
setStatus('error','Gagal memperbarui data.');
toast('Gagal memperbarui data.','error');
return false;
}finally{
setRefreshIndicator(false);
REFRESH_STATE.refreshPromise=null;
}
})();
return REFRESH_STATE.refreshPromise;
}
function syncRefreshButton(){if(!refreshToggleHeader)return;refreshToggleHeader.innerHTML=`<i data-lucide="refresh-cw"></i>`;refreshToggleHeader.title="Refresh data manual";refreshToggleHeader.setAttribute("aria-label","Refresh data manual");if(window.lucide)lucide.createIcons();}
function hideInitialLoader(){const ld=document.getElementById("initialLoader");if(ld)ld.remove();}
function toggleCompact(){document.body.classList.toggle("compact");toast("Compact mode diubah");}
let notificationCenter=null;
function toast(msg,type="info",showClose=true){if(!notificationCenter){const root=document.getElementById('toast');if(!root)return;notificationCenter=createNotifications(root);}notificationCenter.show(msg,type,showClose);}

function showConfirmModal({title='Konfirmasi',message='',confirmText='Ya',cancelText='Batal',type='default',allowHtmlMessage=false,onConfirm}={}){
  const root=document.getElementById('confirmModalRoot');
  if(!root){if(typeof onConfirm==='function')onConfirm();return;}
  const confirmClass=type==='danger'?'btn-primary confirm-modal-confirm danger':'btn-primary confirm-modal-confirm';
  root.innerHTML=`<div class='confirm-modal' role='dialog' aria-modal='true' aria-labelledby='confirmModalTitle'><div class='confirm-modal-card'><div class='confirm-modal-head'><div class='confirm-modal-badge' aria-hidden='true'>${type==='danger'?'!':'?'}</div><h4 id='confirmModalTitle' class='confirm-modal-title'>${esc(title)}</h4></div><div class='confirm-modal-message' data-confirm-message></div><div class='confirm-modal-actions'><button type='button' class='btn-ghost' data-confirm-cancel>${esc(cancelText)}</button><button type='button' class='${confirmClass}' data-confirm-ok>${esc(confirmText)}</button></div></div></div>`;
  const messageEl=root.querySelector('[data-confirm-message]');
  if(messageEl){if(allowHtmlMessage)messageEl.innerHTML=String(message||'');else messageEl.textContent=String(message||'');}
  root.classList.add('show');
  root.setAttribute('aria-hidden','false');
  const close=()=>{root.classList.remove('show');root.setAttribute('aria-hidden','true');root.innerHTML='';document.removeEventListener('keydown',onKeydown);};
  const onKeydown=(ev)=>{if(ev.key==='Escape')close();};
  root.querySelector('[data-confirm-cancel]')?.addEventListener('click',close);
  root.querySelector('[data-confirm-ok]')?.addEventListener('click',()=>{close();if(typeof onConfirm==='function')onConfirm();});
  root.querySelector('.confirm-modal')?.addEventListener('click',ev=>{if(ev.target===ev.currentTarget)close();});
  document.addEventListener('keydown',onKeydown);
}
function normalizeLookupKey(value){return String(value||"").toLowerCase().replace(/[^a-z0-9]/g,"");}
function getVal(row,keys){if(Array.isArray(row)){const indexByKey={tanggal:0,date:0,from:1,to:2,sku:3,"nama barang":4,namabarang:4,nama:4,item:4,description:4,qty:5,status:6,pic:7,keterangan:8,notes:8,remark:8};for(const key of keys){const idx=indexByKey[clean(key)]??indexByKey[normalizeLookupKey(key)];if(Number.isInteger(idx)&&row[idx]!=null)return String(row[idx]);}return "";}const cols=Object.keys(row||{});for(const key of keys){const keyClean=clean(key),keyLookup=normalizeLookupKey(key);const f=cols.find(c=>{const colClean=clean(c),colLookup=normalizeLookupKey(c);return colClean===keyClean||colLookup===keyLookup||colClean.includes(keyClean)||colLookup.includes(keyLookup);});if(f&&row[f]!=null)return String(row[f]);}return "";}
function escapeRegExp(value){return String(value||"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
function highlightText(text,keyword){
const raw=String(text??"");
const q=String(keyword??"").trim();
if(!q) return [document.createTextNode(raw)];
const safeKeyword=escapeRegExp(q);
if(!safeKeyword) return [document.createTextNode(raw)];
const regex=new RegExp(`(${safeKeyword})`,"ig");
const exactRegex=new RegExp(`^${safeKeyword}$`,"i");
return raw.split(regex).filter(part=>part!=="").map((part,index)=>{if(exactRegex.test(part)){const mark=document.createElement("mark");mark.className="search-highlight";mark.textContent=part;return mark;}return document.createTextNode(part);});
}
function highlight(text,query){const raw=String(text||"");const q=String(query||"").trim();if(!q) return esc(raw);const words=normalizeSearch(q).split(" ").filter(Boolean).slice(0,6);let out=esc(raw);words.forEach(w=>{const e=escapeRegExp(w);out=out.replace(new RegExp(`(${e})`,"ig"),"<mark>$1</mark>")});return out;}
function normalizeSearch(value){return String(value||"").toLowerCase().trim().replace(/\s+/g," ");}
function normalizeHeader(v){return clean(v).replace(/[^a-z0-9 ]/g,"").replace(/\s+/g," ").trim();} function clean(v){return String(v||"").toLowerCase().trim().replace(/[_-]+/g," ").replace(/\s+/g," ");}
function parseNumber(v){const n=parseFloat(String(v||"").replace(/[^0-9.-]/g,""));return Number.isFinite(n)?n:0;} function esc(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[m]));}
function encAttr(v){return encodeURIComponent(String(v??""));} function badgeClass(s){return s==="Kartu Stock"?"b-kartu":s==="RPL"?"b-rpl":s==="BULKY"?"b-bulky":s==="Barang Masuk"?"b-in":"b-out";}
function debounce(fn,wait){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),wait)}}


const TRANSACTION_PAGE_CACHE=new TransactionPageCache(8);
const TRANSACTION_PREFETCH_IN_FLIGHT=new Set();
const TRANSACTION_PREFETCH_FAILED=new Set();
function transactionSource(mode){return mode==='in'?'barang_masuk':'barang_keluar';}
function transactionFilters(mode){const st=TABLE_STATE[mode];return {...(st?.columnFilters||{}),__remoteRules:st?.remoteRules||{},__remoteSort:st?.remoteSort||null};}
function applyTransactionPayload(mode,payload,{page,limit}={}){const st=TABLE_STATE[mode],rows=normalizeBackendRows(payload);st.page=Number(payload.page)||page;st.pageSize=Number(payload.limit)||limit;st.total=Number(payload.total)||0;st.readOrder=payload.readOrder;st.summary=payload.summary||st.summary||{totalRows:st.total,totalQty:0,totalSku:0};window.APP_STATE=window.APP_STATE||{};if(mode==='in'){window.APP_STATE.barangMasuk=rows;DATA['Barang Masuk']=rows;}else{window.APP_STATE.barangKeluar=rows;DATA['Barang Keluar']=rows;}return rows;}
async function prefetchTransactionPage(mode,{page,limit,query,sort,filters,summaryKey}){const st=TABLE_STATE[mode];if(page<1||page>Math.ceil(st.total/limit))return;const source=transactionSource(mode),key=transactionPageKey({source,page,limit,query,filters,sort});if(TRANSACTION_PAGE_CACHE.get(source,key)||TRANSACTION_PREFETCH_IN_FLIGHT.has(key)||TRANSACTION_PREFETCH_FAILED.has(key))return;TRANSACTION_PREFETCH_IN_FLIGHT.add(key);const params=new URLSearchParams({page:String(page),limit:String(limit),sort,includeSummary:'0'});params.set('cache','1');if(query)params.set('q',query);appendTransactionRules(params,filters);const endpoint=mode==='in'?'/api/barang-masuk':'/api/barang-keluar';try{const {res,data}=await fetchJsonSafe(`${endpoint}?${params}`);if(res.ok&&data?.success)TRANSACTION_PAGE_CACHE.set(source,key,{rows:normalizeBackendRows(data),total:Number(data.total)||0,summary:TRANSACTION_PAGE_CACHE.getSummary(summaryKey)?.summary||null,readOrder:data.readOrder,fetchedAt:Date.now()});else{TRANSACTION_PREFETCH_FAILED.add(key);console.debug(`[${source}] adjacent prefetch stopped`,{status:res.status,reason:data?.reason,code:data?.code});}}catch(err){TRANSACTION_PREFETCH_FAILED.add(key);console.debug(`[${source}] adjacent prefetch stopped`,err?.message||err);}finally{TRANSACTION_PREFETCH_IN_FLIGHT.delete(key);}}
async function loadTransactionTablePage(mode,{page,limit,search,force=false,background=false}={}){
const st=TABLE_STATE[mode],requestId=++st.requestId;st.abortController?.abort();const controller=new AbortController();st.abortController=controller;st.error="";
const nextPage=Math.max(1,Number(page)||st.page||1),nextLimit=[25,50].includes(Number(limit))?Number(limit):st.pageSize;
st.page=nextPage;st.pageSize=nextLimit;
const q=normalizeSearch(search??(mode==='in'?inSearch?.value:outSearch?.value)??'');
const sort=st.sort||'latest';
const source=transactionSource(mode),filters=transactionFilters(mode);const key=transactionPageKey({source,page:nextPage,limit:nextLimit,query:q,filters,sort});const summaryKey=transactionSummaryKey({source,query:q,filters});const cached=!force&&TRANSACTION_PAGE_CACHE.get(source,key);const cachedSummary=TRANSACTION_PAGE_CACHE.getSummary(summaryKey);
if(cached){applyTransactionPayload(mode,{...cached,summary:cached.summary||cachedSummary?.summary},{page:nextPage,limit:nextLimit});st.loading=false;renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);if(TRANSACTION_PAGE_CACHE.isFresh(cached,Date.now(),INVENTORY_VERSION_STATE.versions?.[mode==='in'?'barangMasukVersion':'barangKeluarVersion'])){st.abortController=null;queueMicrotask(()=>prefetchTransactionPage(mode,{page:nextPage+1,limit:nextLimit,query:q,sort,filters,summaryKey}));return cached.rows;}}
st.loading=!cached&&!background;
const params=new URLSearchParams({page:String(nextPage),limit:String(nextLimit),sort,includeSummary:cachedSummary?'0':'1'});params.set('cache','1');if(force||!cachedSummary)params.set('fresh','1');if(q)params.set('q',q);appendTransactionRules(params,filters);
const endpoint=mode==='in'?'/api/barang-masuk':'/api/barang-keluar';
if(!cached&&!background)renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);
try{const {res,data}=await fetchJsonSafe(`${endpoint}?${params}`,{signal:controller.signal,cache:force?'no-store':'default'});if(!res.ok||!data?.success){console.error(`[${source}] page request failed`,{status:res.status,reason:data?.reason,code:data?.code,message:data?.message});throw new Error(data?.message||'Gagal memuat data');}if(requestId!==st.requestId||controller.signal.aborted)return;TRANSACTION_PREFETCH_FAILED.delete(key);
if(data.summary)TRANSACTION_PAGE_CACHE.setSummary(summaryKey,data.summary);const summary=data.summary||cachedSummary?.summary||cached?.summary||{totalRows:Number(data.total)||0,totalQty:0,totalSku:0};const rows=applyTransactionPayload(mode,{...data,summary},{page:nextPage,limit:nextLimit});TRANSACTION_PAGE_CACHE.set(source,key,{rows,total:st.total,summary,readOrder:data.readOrder,fetchedAt:Date.now()});queueMicrotask(()=>prefetchTransactionPage(mode,{page:nextPage+1,limit:nextLimit,query:q,sort,filters,summaryKey}));return rows;
}catch(err){if(requestId!==st.requestId||controller.signal.aborted||err?.name==='AbortError')return;st.error=err?.message||'Gagal memuat data';throw err;
}finally{if(requestId===st.requestId){st.loading=false;st.abortController=null;if(background)rerenderTableWithScrollRestore(mode,true);else renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',true);}}
}
function invalidateInactiveTransactionRequests(page){for(const [mode,st] of Object.entries(TABLE_STATE)){const active=(page==='barang-masuk'&&mode==='in')||(page==='barang-keluar'&&mode==='out');if(active)continue;st.abortController?.abort();st.abortController=null;st.requestId++;st.loading=false;}}
const TRANSACTION_PRESENTATION_COLUMNS=["tanggal","from","to","sku","namaBarang","qty","status","pic","keterangan"];
const BARANG_MASUK_PRESENTATION_COLUMNS=[...TRANSACTION_PRESENTATION_COLUMNS,"no_iseller","netsuite","keterangan_lainnya","lokasi_surat_jalan","stockout","dokumen"];
const BARANG_KELUAR_PRESENTATION_COLUMNS=[...TRANSACTION_PRESENTATION_COLUMNS,"no_iseller","netsuite","keterangan_lainnya","status_lanjutan","lokasi_surat_jalan","no_iseller_awal","dokumen"];
const TRANSACTION_COLUMN_LABELS={tanggal:"TANGGAL",from:"FROM",to:"TO",sku:"SKU",namaBarang:"NAMA BARANG",qty:"QTY",status:"STATUS",pic:"PIC",keterangan:"KETERANGAN",no_iseller:"NO ISELLER",netsuite:"NETSUITE",keterangan_lainnya:"KETERANGAN LAINNYA",status_lanjutan:"STATUS LANJUTAN",lokasi_surat_jalan:"LOKASI SURAT JALAN",no_iseller_awal:"NO ISELLER AWAL",stockout:"STOCKOUT",dokumen:"DOKUMEN"};
function getTransactionPresentationCells(row,sheet="Barang Keluar"){const columns=sheet==="Barang Masuk"?BARANG_MASUK_PRESENTATION_COLUMNS:BARANG_KELUAR_PRESENTATION_COLUMNS;return Object.fromEntries(columns.map(key=>[key,row?.[key]??""]));}
function normalizeMovementRows(sheet,type){const baseRows=sheet==="Barang Masuk"?getBarangMasukRows():sheet==="Barang Keluar"?getBarangKeluarRows():(DATA[sheet]||[]);const scopedRows=(sheet==="Barang Masuk")?debugBarangMasukRows(baseRows,"Halaman Barang Masuk",isBarangMasukTableRow):baseRows;return scopedRows.map((r,sourceIndex)=>{const rawCells=getTransactionPresentationCells(r,sheet);const qty=parseNumber(getVal(r,["qty"]));return {...r,_rawCells:rawCells,_allColumns:Object.keys(rawCells),_searchText:clean(Object.values(rawCells).join(" ")),_type:type,_sheetOrder:sourceIndex,_qty:Number.isFinite(qty)?qty:0};});}
const DEBOUNCED_RENDER={in:debounce(()=>loadTransactionTablePage("in",{page:1,limit:document.getElementById("mv-size-in")?.value}),250),out:debounce(()=>loadTransactionTablePage("out",{page:1,limit:document.getElementById("mv-size-out")?.value}),250)};
function debouncedTableRender(mode){return (DEBOUNCED_RENDER[mode]||(()=>{}))();}
const selectedBarangMasukRows=new Set();
const selectedBarangKeluarRows=new Set();
function getSelectedSet(mode){return mode==="in"?selectedBarangMasukRows:selectedBarangKeluarRows;}
const TABLE_STATE={in:{page:1,pageSize:25,rows:[],filtered:[],openFilterCol:"",selected:selectedBarangMasukRows,deletingRows:new Set(),bulkDeleting:false,total:0,summary:{totalRows:0,totalQty:0,totalSku:0},loading:false,error:"",requestId:0,abortController:null,sort:"latest",cache:{rawHash:"",filterHash:"",sort:"latest",search:"",columnFilterHash:"",filteredRows:[]}},out:{page:1,pageSize:25,rows:[],filtered:[],openFilterCol:"",selected:selectedBarangKeluarRows,deletingRows:new Set(),bulkDeleting:false,total:0,summary:{totalRows:0,totalQty:0,totalSku:0},loading:false,error:"",requestId:0,abortController:null,sort:"latest",cache:{rawHash:"",filterHash:"",sort:"latest",search:"",columnFilterHash:"",filteredRows:[]}}};
const FILTERABLE_COLUMNS=[];
const FILTER_LABELS={};
const EMPTY_FILTER_VALUE="__WMS_EMPTY_VALUE__";
function isEmptyFilterValue(value){return value==null||String(value).trim()==="";}
function sanitizeFilterValue(value){return isEmptyFilterValue(value)?EMPTY_FILTER_VALUE:String(value).trim();}
function getFilterOptionLabel(value){return value===EMPTY_FILTER_VALUE?"(Kosong)":value;}
function getFilterRowValue(row,key,mode=""){if(mode==="balikan"&&key==="sheetName")return getBalikanActiveSheetName(row);return row?.[key];}
function getUniqueOptions(rows,key,mode=""){const values=[...new Set((rows||[]).map(row=>sanitizeFilterValue(getFilterRowValue(row,key,mode))))];const nonEmpty=values.filter(value=>value!==EMPTY_FILTER_VALUE).sort((a,b)=>a.localeCompare(b,"id",{numeric:true}));return [EMPTY_FILTER_VALUE,...nonEmpty];}
function renderColumnFilterOptions(options,selected){return options.map(value=>`<label data-opt-item><input type='checkbox' value='${esc(value)}' ${selected.includes(value)?'checked':''}> <span>${esc(getFilterOptionLabel(value))}</span></label>`).join('');}
function ensureColumnFilterState(mode){if(mode==='balikan')return ensureBalikanFilterState().columnFilters;const st=TABLE_STATE[mode];if(!st)return{};if(!st.columnFilters)st.columnFilters={};FILTERABLE_COLUMNS.forEach(k=>{if(!Array.isArray(st.columnFilters[k]))st.columnFilters[k]=[];});return st.columnFilters;}
function ensureMovementFilterColumns(columns){FILTERABLE_COLUMNS.length=0;columns.forEach(c=>{FILTER_LABELS[c]=TRANSACTION_COLUMN_LABELS[c]||String(c).toUpperCase();});}
function getMovementColumns(rows=[],mode="out"){return rows[0]?Object.keys(rows[0]._rawCells||{}):[...(mode==="in"?BARANG_MASUK_PRESENTATION_COLUMNS:BARANG_KELUAR_PRESENTATION_COLUMNS)];}
function getMovementRowsHash(rows){if(!Array.isArray(rows)||!rows.length)return "0";const first=rows[0],last=rows[rows.length-1];return `${rows.length}|${first?.rowNumber||""}|${last?.rowNumber||""}|${first?._sheetOrder||""}|${last?._sheetOrder||""}`;}
function getColumnFilterHash(filters){return FILTERABLE_COLUMNS.map(c=>`${c}:${(filters?.[c]||[]).join("|")}`).join("||");}
function getMovementFilteredRows(mode,sheetName){
const st=TABLE_STATE[mode];
const isIn=mode==="in";
const nextRows=normalizeMovementRows(sheetName,isIn?"IN":"OUT").map((r,i)=>({...r,rowNumber:Number(r.rowNumber)||i+2}));
const nextHash=getMovementRowsHash(nextRows);
if(st.cache.rawHash!==nextHash){st.rows=nextRows;st.cache.rawHash=nextHash;st.cache.filteredRows=[];}
const search=clean((isIn?inSearch:outSearch)?.value||"");
const columnFilters=ensureColumnFilterState(mode);
const columnFilterHash=getColumnFilterHash(columnFilters);
const sort=st.sort||"latest";
const filterHash=`${st.cache.rawHash}|${search}|${columnFilterHash}|${sort}`;
if(st.cache.filterHash!==filterHash){
const filtered=applyTableFilters(st.rows,mode);
st.cache.filteredRows=filtered;
st.cache.filterHash=filterHash;
}
return st.cache.filteredRows;
}
function rerenderTableByMode(mode,keepPage=true){if(mode==='in'||mode==='out')return renderDataTablePage(mode,mode==='in'?'Barang Masuk':'Barang Keluar',keepPage);if(mode==='balikan')return renderBalikanTable(keepPage);}
function rerenderTableWithScrollRestore(mode,keepPage=true){
  const isBalikan=mode==='balikan';
  const wrapSelector=isBalikan?'.balikan-table-wrapper':`#${mode==='in'?'inResults':'outResults'} .table-wrap`;
  const prevWrapper=document.querySelector(wrapSelector);
  const prevScrollTop=prevWrapper?.scrollTop||0;
  const prevScrollLeft=prevWrapper?.scrollLeft||0;
  rerenderTableByMode(mode,keepPage);
  requestAnimationFrame(()=>{
    const nextWrapper=document.querySelector(wrapSelector);
    if(!nextWrapper)return;
    const maxTop=Math.max(0,nextWrapper.scrollHeight-nextWrapper.clientHeight);
    const maxLeft=Math.max(0,nextWrapper.scrollWidth-nextWrapper.clientWidth);
    nextWrapper.scrollTop=Math.min(prevScrollTop,maxTop);
    nextWrapper.scrollLeft=Math.min(prevScrollLeft,maxLeft);
  });
}
function applyTableFilters(rows,mode,omitCol=""){const tokens=clean((mode==="in"?inSearch:outSearch)?.value||"").split(/\s+/).filter(Boolean);const columnFilters=ensureColumnFilterState(mode);return rows.filter(r=>{if(FILTERABLE_COLUMNS.some(col=>{if(col===omitCol)return false;const selected=columnFilters[col]||[];if(!selected.length)return false;return !selected.includes(sanitizeFilterValue(r?._rawCells?.[col]));}))return false;if(!tokens.every(token=>String(r?._searchText||"").includes(token)))return false;return true;});}
function positionColumnFilterMenu(menu){
  if(!menu)return;
  const anchor=menu.closest(".th-filter-wrap")?.querySelector("[data-col-filter-toggle]");
  if(!anchor)return;
  menu.style.right="auto";menu.style.bottom="auto";
  const margin=8,gap=6;
  const a=anchor.getBoundingClientRect();
  const prevHidden=menu.hidden;
  if(prevHidden){menu.hidden=false;}
  const m=menu.getBoundingClientRect();
  const width=Math.min(m.width,window.innerWidth-(margin*2));
  const height=m.height;
  let left=a.left;
  if(left+width>window.innerWidth-margin){left=window.innerWidth-width-margin;}
  left=Math.max(margin,left);
  const spaceBelow=window.innerHeight-a.bottom-gap;
  const spaceAbove=a.top-gap;
  const openUp=spaceBelow<height&&spaceAbove>spaceBelow;
  let top=openUp?Math.max(margin,a.top-height-gap):Math.min(a.bottom+gap,window.innerHeight-height-margin);
  top=Math.max(margin,top);
  menu.style.left=`${left}px`;
  menu.style.top=`${top}px`;
  if(prevHidden){menu.hidden=true;}
}
function sortTableRows(rows,sort){const m={latest:(a,b)=>(a._sheetOrder??0)-(b._sheetOrder??0),oldest:(a,b)=>(a._sheetOrder??0)-(b._sheetOrder??0),sku:(a,b)=>String(getVal(a,["sku"])||"").localeCompare(String(getVal(b,["sku"])||"")),name:(a,b)=>String(getVal(a,["nama barang","namabarang","namaBarang","nama","item","description"])||"").localeCompare(String(getVal(b,["nama barang","namabarang","namaBarang","nama","item","description"])||"")),qtyDesc:(a,b)=>(b._qty||0)-(a._qty||0),qtyAsc:(a,b)=>(a._qty||0)-(b._qty||0)};return [...rows].sort(m[sort]||m.latest);}
async function paginateRows(mode,action){
 const st=TABLE_STATE[mode],max=Math.max(1,Math.ceil(st.total/st.pageSize));
 const page=action==="prev"?Math.max(1,st.page-1):Math.min(max,st.page+1);
 if(page===st.page)return;
 const route=mode==='in'?'barang-masuk':'barang-keluar',scroll=captureActivePageScroll(route);
 // Keep existing rows mounted while fetching, avoiding a shorter skeleton that
 // clamps the viewport before the next page is ready.
 const pending=loadTransactionTablePage(mode,{page,background:true}),requestId=st.requestId;
 try{return await pending;}
 finally{if(st.requestId===requestId&&getActivePage()===route)await restoreActivePageScroll(route,scroll);}
}
function toggleColumnVisibility(mode){const root=document.getElementById(`mv-cols-${mode}`);const cols=[...root.querySelectorAll('input[type="checkbox"]')].filter(c=>c.checked).map(c=>c.value);renderDataTablePage(mode,mode==="in"?"Barang Masuk":"Barang Keluar",true,cols);}
function closeColumnMenus(){document.querySelectorAll(".mv-columns.open").forEach(el=>el.classList.remove("open"));Object.keys(TABLE_STATE).forEach(k=>TABLE_STATE[k].columnMenuOpen=false);}
function positionColumnMenu(mode){
  const panel=document.getElementById(`mv-cols-${mode}`);if(!panel)return;
  const wrap=panel.closest(".mv-column-dropdown-wrap");if(!wrap)return;
  panel.classList.remove("align-right");
  const rect=panel.getBoundingClientRect();
  if(rect.right>window.innerWidth-8)panel.classList.add("align-right");
}
function toggleColumnMenu(mode){const target=document.getElementById(`mv-cols-${mode}`);if(!target)return;const willOpen=!target.classList.contains("open");closeColumnMenus();if(willOpen){target.classList.add("open");TABLE_STATE[mode].columnMenuOpen=true;positionColumnMenu(mode);}}
function toggleAllColumns(mode,checked){const root=document.getElementById(`mv-cols-${mode}`);if(!root)return;root.querySelectorAll('input[type="checkbox"]').forEach(c=>{c.checked=!!checked;});toggleColumnVisibility(mode);}
function exportFilteredCsv(mode){const st=TABLE_STATE[mode];const cols=st.columns||[];const lines=[cols.join(","),...st.filtered.map(r=>cols.map(c=>`"${String(r?._rawCells?.[c]??"").replaceAll('"','""')}"`).join(","))];const blob=new Blob([lines.join("\n")],{type:"text/csv;charset=utf-8;"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=mode==="in"?"barang-masuk-filtered.csv":"barang-keluar-filtered.csv";a.click();URL.revokeObjectURL(a.href);} 
function renderTransactionLoadingState(mode,resultEl){const st=TABLE_STATE[mode];const columns=st.columns?.length?st.columns:(mode==="in"?BARANG_MASUK_PRESENTATION_COLUMNS:BARANG_KELUAR_PRESENTATION_COLUMNS);const toolbar=`<div class='mv-toolbar'><button class='btn-ghost' data-mv-action='reset' data-mv-mode='${mode}'>Reset Filter</button><select id='mv-sort-${mode}' data-mv-filter data-mv-mode='${mode}'><option value='latest' ${st.sort==='latest'?'selected':''}>Terbaru</option><option value='oldest' ${st.sort==='oldest'?'selected':''}>Terlama</option><option value='sku-asc' ${st.sort==='sku-asc'?'selected':''}>SKU A-Z</option><option value='name-asc' ${st.sort==='name-asc'?'selected':''}>Nama A-Z</option><option value='qty-desc' ${st.sort==='qty-desc'?'selected':''}>Qty terbesar</option><option value='qty-asc' ${st.sort==='qty-asc'?'selected':''}>Qty terkecil</option></select><select id='mv-size-${mode}' data-mv-filter data-mv-mode='${mode}'><option value='25' ${st.pageSize===25?'selected':''}>25</option><option value='50' ${st.pageSize===50?'selected':''}>50</option></select></div>`;const colspan=columns.length+2;const body=st.error?`<tr><td colspan='${colspan}'><div class='state error transaction-table-error'>Gagal memuat data<button class='btn-ghost' type='button' data-mv-action='retry' data-mv-mode='${mode}'>Coba Lagi</button></div></td></tr>`:Array.from({length:8},()=>`<tr class='mv-skeleton-row' aria-hidden='true'><td><span class='mv-skeleton-cell short'></span></td>${columns.map((_,columnIndex)=>`<td><span class='mv-skeleton-cell ${columnIndex===2?'wide':''}'></span></td>`).join('')}<td><span class='mv-skeleton-cell short'></span></td></tr>`).join('');resultEl.innerHTML=`${toolbar}<div class='table-wrap table-wrap-full' aria-busy='${st.loading}' aria-live='polite'><table class='${st.loading?'transaction-loading-table':''}'><thead><tr><th></th>${columns.map(column=>`<th>${esc(TRANSACTION_COLUMN_LABELS[column]||String(column).toUpperCase())}</th>`).join('')}<th>Aksi</th></tr></thead><tbody>${body}</tbody></table>${st.loading?"<div class='transaction-loading-label'>Memuat data...</div>":''}</div><div class='mv-pagination'><span>Halaman ${st.page}</span><div class='row'><button class='btn-ghost' disabled>Prev</button><button class='btn-ghost' disabled>Next</button></div></div>`;}
function renderDataTablePage(mode,sheetName,keepPage=false,selectedCols){const isIn=mode==="in", resultEl=isIn?inResults:outResults;if(!resultEl)return;const st=TABLE_STATE[mode];if(st.loading||st.error){renderTransactionLoadingState(mode,resultEl);return;}st.filtered=getMovementFilteredRows(mode,sheetName);const rows=st.rows;if(!rows.length){const emptyColumns=isIn?BARANG_MASUK_PRESENTATION_COLUMNS:BARANG_KELUAR_PRESENTATION_COLUMNS;resultEl.innerHTML=`<div class='mv-toolbar'><button class='btn-ghost' data-mv-action='reset' data-mv-mode='${mode}'>Reset Filter</button><select id='mv-size-${mode}' data-mv-filter data-mv-mode='${mode}'><option value='25'>25</option><option value='50'>50</option></select></div><div class='table-wrap table-wrap-full'><table><thead><tr>${emptyColumns.map(c=>`<th>${esc(TRANSACTION_COLUMN_LABELS[c])}</th>`).join('')}<th>AKSI</th></tr></thead><tbody><tr><td colspan='${emptyColumns.length+1}'><div class='state'>Belum ada data.</div></td></tr></tbody></table></div><div class='mv-pagination'><span>Menampilkan 0–0 dari 0 data</span><div class='row'><button class='btn-ghost' disabled>Prev</button><button class='btn-ghost' disabled>Next</button></div></div>`;return;}const allCols=getMovementColumns(rows,mode);ensureMovementFilterColumns(allCols);st.columns=allCols;st.pageSize=Number(document.getElementById(`mv-size-${mode}`)?.value||25);if(![25,50].includes(st.pageSize))st.pageSize=25;if(!keepPage)st.page=1;const size=st.pageSize;
const pageRows=st.filtered;const filterHtml=`<div class='mv-toolbar'><button class='btn-ghost' data-mv-action='reset' data-mv-mode='${mode}'>Reset Filter</button><select id='mv-sort-${mode}' data-mv-filter data-mv-mode='${mode}'><option value='latest' ${st.sort==='latest'?'selected':''}>Terbaru</option><option value='oldest' ${st.sort==='oldest'?'selected':''}>Terlama</option><option value='sku-asc' ${st.sort==='sku-asc'?'selected':''}>SKU A-Z</option><option value='name-asc' ${st.sort==='name-asc'?'selected':''}>Nama A-Z</option><option value='qty-desc' ${st.sort==='qty-desc'?'selected':''}>Qty terbesar</option><option value='qty-asc' ${st.sort==='qty-asc'?'selected':''}>Qty terkecil</option></select><select id='mv-size-${mode}' data-mv-filter data-mv-mode='${mode}'><option value='25' ${st.pageSize===25?'selected':''}>25</option><option value='50' ${st.pageSize===50?'selected':''}>50</option></select></div>`;
const filters=ensureColumnFilterState(mode);
const headerWithFilter=(c)=>{if(!FILTERABLE_COLUMNS.includes(c))return `<th>${esc((FILTER_LABELS[c]||c).toUpperCase())}</th>`;const selected=filters[c]||[];const active=selected.length>0;const options=getUniqueOptions(applyTableFilters(rows,mode,c),c);return `<th><div class='th-filter-wrap'>${esc((FILTER_LABELS[c]||c).toUpperCase())}<button class='th-filter-btn ${active?'active':''}' type='button' data-col-filter-toggle data-mode='${mode}' data-col='${c}'><span class='th-filter-icon'>▾</span>${active?`<span class='th-filter-count'>${selected.length}</span>`:''}</button><div class='th-filter-dropdown' data-col-filter-menu data-mode='${mode}' data-col='${c}' hidden><input class='th-filter-search' data-col-filter-search placeholder='Cari nilai...'><div class='th-filter-actions'><button type='button' data-col-filter-clear>Semua</button></div><div class='th-filter-options'>${renderColumnFilterOptions(options,selected)}</div></div></div></th>`;};
const allVisibleSelected=pageRows.length>0&&pageRows.every(r=>st.selected.has(r.rowNumber));const headers=`<th><input type='checkbox' data-mv-select-all='${mode}' ${allVisibleSelected?"checked":""}></th>`+st.columns.map(c=>headerWithFilter(c)).join("")+`<th>Aksi</th>`;const bodyRows=[];for(const r of pageRows){const isDeleting=st.deletingRows?.has(r.rowNumber);bodyRows.push(`<tr class='${st.selected.has(r.rowNumber)?"mv-row-selected":""}'><td><input type='checkbox' data-mv-select='${mode}' data-row='${r.rowNumber}' ${st.selected.has(r.rowNumber)?"checked":""} ${isDeleting?"disabled":""}></td>${st.columns.map(c=>c==="dokumen"?`<td class='presentation-cell document-cell'>${renderDocumentValue(r?._rawCells?.[c])}</td>`:`<td class='editable-cell ${c==="stockout"?"presentation-cell":""}' data-mv-cell='1' data-mode='${mode}' data-row='${r.rowNumber}' data-field='${c}'>${renderPresentationValue(c,r?._rawCells?.[c])}</td>`).join("")}<td><button class='icon-btn danger' data-mv-delete='${mode}' data-row='${r.rowNumber}' title='Delete' aria-label='Delete' ${isDeleting?"disabled":""}>${isDeleting?"<span class='btn-spinner-inline' aria-hidden='true'></span>":"<i data-lucide='trash-2'></i>"}</button></td></tr>`);}const body=bodyRows.join("");const start=st.filtered.length?((st.page-1)*st.pageSize+1):0;const end=st.filtered.length?Math.min(start+st.filtered.length-1,st.total):0;
const selCount=st.selected.size;const bulkBar=selCount?`<div class='mv-toolbar mv-bulkbar ${st.bulkDeleting?"is-loading":""}' data-mv-bulkbar='${mode}'><span class='mv-bulkbar-count'>Selected ${selCount} item</span><button class='btn-ghost mv-bulk-btn' type='button' data-mv-bulk-edit='${mode}' ${st.bulkDeleting?"disabled":""}><i data-lucide='pencil'></i> <span>Edit</span></button><button class='btn-ghost mv-bulk-btn' type='button' data-mv-bulk-delete='${mode}' ${st.bulkDeleting?"disabled":""}>${st.bulkDeleting?"<span class='btn-spinner-inline' aria-hidden='true'></span> <span>Menghapus...</span>":"<i data-lucide='trash-2'></i> <span>Delete</span>"}</button></div>`:"";
resultEl.innerHTML=`${bulkBar}${filterHtml}${st.readOrder==='source-row'?"<p class='subtitle' role='status'>Diurutkan berdasarkan baris terakhir yang tercatat di sumber.</p>":''}<div class='table-wrap table-wrap-full'><table><thead><tr>${headers}</tr></thead><tbody>${body||`<tr><td colspan='${st.columns.length+2}'><div class='state'>Tidak ada data.</div></td></tr>`}</tbody></table></div><div class='mv-pagination'><span>Menampilkan ${start}–${end} dari ${st.total} data</span><div class='row'><button class='btn-ghost' data-mv-action='prev' data-mv-mode='${mode}'>Prev</button><button class='btn-ghost' data-mv-action='next' data-mv-mode='${mode}'>Next</button></div></div>`;if(st.openFilterCol){const menu=resultEl.querySelector(`[data-col-filter-menu][data-mode='${mode}'][data-col='${st.openFilterCol}']`);if(menu){menu.hidden=false;positionColumnFilterMenu(menu);}}if(window.lucide)window.lucide.createIcons();}
function resetMovementFilter(mode){if(mode==="in"){if(inSearch)inSearch.value="";}else{if(outSearch)outSearch.value="";}TABLE_STATE[mode].columnFilters={};TABLE_STATE[mode].remoteRules={};TABLE_STATE[mode].remoteSort=null;if(TABLE_STATE[mode])TABLE_STATE[mode].page=1;if(BALIKAN_STATE.filterState&&mode==='balikan')BALIKAN_STATE.filterState.page=1;if(mode==="in"||mode==="out")return loadTransactionTablePage(mode,{page:1,search:""});rerenderTableByMode(mode,true);}
function getAllValidLocations(){const all=[];for(let zoneCode=65;zoneCode<=72;zoneCode++){const zone=String.fromCharCode(zoneCode);for(let slot=1;slot<=20;slot++){for(let floor=1;floor<=5;floor++){const code=`${zone}${String(slot).padStart(2,"0")}-${floor}`;const parsed=parseLocationCode(code);if(parsed.valid&&!parsed.blocked)all.push(parsed.raw);}}}return all;}
function renderEmptyLocations(){const used=new Set();(DATA["Kartu Stock"]||[]).forEach(r=>{const stokAkhir=parseNumber(getVal(r,["stok akhir","closing stock","ending stock","saldo akhir"]));if(stokAkhir<=0)return;const locRaw=getVal(r,["lokasi","location","rak","bin","area"]);const parsed=parseLocationCode(locRaw);if(parsed.valid&&!parsed.blocked)used.add(parsed.raw);});const empty=getAllValidLocations().filter(code=>!used.has(code));if(!empty.length){emptyLocationResult.innerHTML='<div class="state">Tidak ada lokasi kosong.</div>';return;}const rows=empty.map((code,idx)=>`<tr><td>${idx+1}</td><td>${esc(code)}</td></tr>`).join("");emptyLocationResult.innerHTML=`<div class="detail-note"><div class="note-box"><div class="note-title">Daftar Lokasi Kosong</div><div class="note-value">${empty.length} lokasi kosong</div></div></div><div class="table-wrap"><table class="location-empty-table"><thead><tr><th>No</th><th>Lokasi Kosong</th></tr></thead><tbody>${rows}</tbody></table></div>`;}
function parseLocationCode(value){const raw=String(value||"").trim().toUpperCase();const m=raw.match(/^([A-H])(\d{2})-(\d)$/);if(!m)return{raw,valid:false,reason:"Format tidak valid. Gunakan pola seperti A01-1 sampai H20-5."};const zone=m[1],slot=Number(m[2]),floor=Number(m[3]);if(slot<1||slot>20)return{raw,valid:false,reason:"Nomor lokasi harus 01 sampai 20."};if(floor<1||floor>5)return{raw,valid:false,reason:"Lantai harus 1 sampai 5."};const blocked=slot===7&&floor>=1&&floor<=3;return{raw:`${zone}${String(slot).padStart(2,"0")}-${floor}`,valid:true,blocked,zone,slot,floor};}
function checkLocation(){const result=parseLocationCode(locInput.value);if(!result.valid){locationResult.innerHTML=`<div class="state error">${esc(result.reason)}</div>`;return;}if(result.blocked){locationResult.innerHTML=`<div class="state error">Lokasi <strong>${esc(result.raw)}</strong> tidak bisa digunakan (blokir A07-1 sampai H07-3).</div>`;return;}const rows=(DATA["Kartu Stock"]||[]).filter(r=>{const loc=getVal(r,["lokasi","location","rak","bin","area"]);return clean(loc)===clean(result.raw);});if(!rows.length){locationResult.innerHTML=`<div class="state">Lokasi <strong>${esc(result.raw)}</strong> belum ada data di Kartu Stock.</div>`;return;}const skuMap=new Map();rows.forEach(r=>{const sku=getVal(r,["sku"])||"-";const nama=getVal(r,["nama barang","nama","item","description"])||"-";const stokAwal=parseNumber(getVal(r,["stok awal","opening stock","beginning stock","saldo awal"]));const pengeluaran=parseNumber(getVal(r,["pengeluaran","qty keluar","keluar","out"]));const stokAkhir=parseNumber(getVal(r,["stok akhir","closing stock","ending stock","saldo akhir"]));const key=clean(sku||nama);if(!skuMap.has(key))skuMap.set(key,{sku,nama,stokAwal:0,pengeluaran:0,stokAkhir:0});const item=skuMap.get(key);item.stokAwal+=stokAwal;item.pengeluaran+=pengeluaran;item.stokAkhir+=stokAkhir;});const details=[...skuMap.values()].filter(d=>d.stokAkhir!==0).sort((a,b)=>b.stokAkhir-a.stokAkhir||a.sku.localeCompare(b.sku));if(!details.length){locationResult.innerHTML=`<div class="state">Lokasi <strong>${esc(result.raw)}</strong> hanya memiliki data dengan stok akhir 0.</div>`;return;}locationResult.innerHTML=`<div class="detail-note"><div class="note-box"><div class="note-title">Ringkasan Lokasi ${esc(result.raw)}</div><div class="note-value">${details.length} SKU unik • ${rows.length} baris Kartu Stock</div></div></div><div class="table-wrap"><table><thead><tr><th>SKU</th><th>Nama</th><th>Stok Awal</th><th>Pengeluaran</th><th>Stok Akhir</th><th>DETAIL</th></tr></thead><tbody>${details.map(d=>{const skuValid=String(d.sku||"" ).trim()&&d.sku!=="-";return `<tr><td><div class="copy-cell"><span class="copy-cell-text">${esc(d.sku)}</span><button class="copy-mini-btn" type="button" title="Copy" aria-label="Copy SKU" onclick="copyText(decodeURIComponent('${encAttr(d.sku)}'),'SKU disalin',this)"><span aria-hidden='true'>⧉</span><span>Copy</span></button></div></td><td><div class="copy-cell"><span class="copy-cell-text">${esc(d.nama)}</span><button class="copy-mini-btn" type="button" title="Copy" aria-label="Copy nama barang" onclick="copyText(decodeURIComponent('${encAttr(d.nama)}'),'Nama barang disalin',this)"><span aria-hidden='true'>⧉</span><span>Copy</span></button></div></td><td>${esc(d.stokAwal)}</td><td>${esc(d.pengeluaran)}</td><td>${esc(d.stokAkhir)}</td><td class="action-cell">${skuValid?`<button class="detail-mini-btn" type="button" onclick="navigateToSku(decodeURIComponent('${encAttr(d.sku)}'))">Lihat</button>`:""}</td></tr>`;}).join("")}</tbody></table></div>`;}

const LOCATION_CACHE_LIMIT=8;
const LOCATION_STATE={rows:[],page:1,pageSize:25,total:0,selected:'',loading:false,error:'',emptyPage:1,emptyPageSize:25,emptyTotal:0,summary:null,pageCache:new Map(),detailCache:new Map(),requestToken:0,summaryToken:0,detailToken:0,detailPage:1,detailSearch:'',view:'cards'};
const LOCATION_STATUS_META={Kosong:{cls:'loc-status-empty',icon:'map-pin-off'},Sedikit:{cls:'loc-status-low',icon:'package-minus'},Normal:{cls:'loc-status-normal',icon:'badge-check'},Padat:{cls:'loc-status-dense',icon:'boxes'}};
function renderLocationStatusBadge(status){const meta=LOCATION_STATUS_META[status]||LOCATION_STATUS_META.Normal;return `<span class='loc-status-badge ${meta.cls}' title='Indikasi jumlah SKU dan qty, bukan kapasitas rak'>${esc(status)}</span>`;}
function locationIcon(kind){const paths={arrow:'<path d="M7 17 17 7M7 7h10v10"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',rack:'<path d="m3 8 9-5 9 5v13H3ZM3 10h18M8 10v11M16 10v11M3 15h18"/>'};return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[kind]||paths.arrow}</svg>`;}
function locationNumber(value){return Number(value||0).toLocaleString('id-ID');}
function locationParams(page=LOCATION_STATE.page){return {page:String(page),limit:String(LOCATION_STATE.pageSize),search:normalizeSearch(locSearchInput?.value),status:locStatusFilter?.value||'all',type:locTypeFilter?.value||'all',sort:locSort?.value||'az'};}
function locationCacheKey(params){return new URLSearchParams(params).toString();}
function setLimitedCache(cache,key,value){cache.delete(key);cache.set(key,value);while(cache.size>LOCATION_CACHE_LIMIT)cache.delete(cache.keys().next().value);}
async function fetchLocationJson(path,signal){const headers=await getAuthHeaders();const {res,data}=await fetchJsonSafe(path,{headers,signal,cache:'no-store'});if(!res.ok||!data?.success)throw Error(data?.message||'Gagal memuat data lokasi');return data;}
function drawLocationPlaceholder(){locationDetail.innerHTML=`<div class='loc-detail-placeholder'><span class='loc-placeholder-symbol' aria-hidden='true'>${locationIcon('rack')}</span><h4>Pilih lokasi</h4><p>Lihat SKU dan stok di rak terpilih.</p></div>`;}
function renderLocationShell(){locationsSummary.innerHTML=Array.from({length:4},()=>`<div class='loc-overview-item'><span class='mv-skeleton-cell short'></span><span class='mv-skeleton-cell'></span></div>`).join('');drawLocations();if(!LOCATION_STATE.selected)drawLocationPlaceholder();}
function drawLocationSummary(summary){LOCATION_STATE.summary=summary;const total=Number(summary.totalLocations)||0,empty=Number(summary.emptyLocations)||0,occupied=Math.max(0,total-empty);locationsSummary.innerHTML=[['Total lokasi',total,'all'],['Berisi stok',occupied,''],['Rak kosong',empty,'Kosong'],['SKU berlokasi',summary.totalLocatedSku,'']].map(([label,value,status],index)=>`<${status?'button':'div'} class='loc-overview-item ${index===2?'loc-overview-empty':''}' ${status?`type='button' data-location-status='${status}'`:''}><span>${label}</span><strong>${locationNumber(value)}</strong>${index===2?'<small>Lihat rak kosong</small>':''}</${status?'button':'div'}>`).join('');}
function drawLocations(){const focusedLocation=document.activeElement?.dataset?.locationSelect;const state=LOCATION_STATE,rows=state.rows||[],start=rows.length?(state.page-1)*state.pageSize+1:0,end=Math.min(state.page*state.pageSize,state.total),max=Math.max(1,Math.ceil(state.total/state.pageSize));const empty=`<div class='loc-empty-result'><strong>${state.error?'Daftar belum dapat dimuat':'Tidak ada lokasi yang cocok'}</strong><p>${esc(state.error||'Coba kata kunci atau filter lain.')}</p><button class='btn-ghost' data-location-${state.error?'retry':'reset'}>${state.error?'Coba lagi':'Reset filter'}</button></div>`;
const body=rows.length?(state.view==='cards'?`<div class='loc-rack-grid'>${rows.map(row=>`<button type='button' class='loc-rack ${row.status==='Kosong'?'is-empty':''} ${state.selected===row.lokasi?'is-selected':''}' data-location-select='${esc(row.lokasi)}' aria-pressed='${state.selected===row.lokasi}'><span class='loc-rack-top'><strong>${esc(row.lokasi)}</strong><span aria-hidden='true'>${locationIcon('arrow')}</span></span>${renderLocationStatusBadge(row.status)}<span class='loc-rack-bottom'><span><b>${locationNumber(row.jumlahSku)}</b> SKU</span><span><b>${locationNumber(row.totalQty)}</b> pcs</span></span></button>`).join('')}</div>`:`<div class='table-wrap loc-list-table'><table><thead><tr><th>Lokasi</th><th>SKU</th><th>Qty</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(row=>`<tr class='${state.selected===row.lokasi?'is-selected':''}'><td><button class='loc-table-link' data-location-select='${esc(row.lokasi)}'>${esc(row.lokasi)}</button></td><td>${locationNumber(row.jumlahSku)}</td><td>${locationNumber(row.totalQty)}</td><td>${renderLocationStatusBadge(row.status)}</td><td><button class='btn-ghost' data-location-select='${esc(row.lokasi)}' aria-label='Lihat isi ${esc(row.lokasi)}'>Lihat isi</button></td></tr>`).join('')}</tbody></table></div>`):state.loading?`<div class='loc-rack-grid'>${Array.from({length:6},()=>`<div class='loc-rack loc-rack-skeleton'><span class='mv-skeleton-cell'></span><span class='mv-skeleton-cell short'></span></div>`).join('')}</div>`:empty;
locationsTable.innerHTML=`<div class='loc-browser-heading'><div><h4>${locStatusFilter?.value==='Kosong'?'Rak kosong':'Jelajah lokasi'}</h4><span>${state.loading?'Memperbarui…':`${locationNumber(state.total)} lokasi ditemukan`}</span></div><div class='loc-view-switch' role='group' aria-label='Tampilan lokasi'><button type='button' data-location-view='cards' class='${state.view==='cards'?'active':''}' aria-pressed='${state.view==='cards'}'>Kartu</button><button type='button' data-location-view='table' class='${state.view==='table'?'active':''}' aria-pressed='${state.view==='table'}'>Tabel</button></div></div>${state.error&&rows.length?`<div class='loc-inline-error' role='alert'>${esc(state.error)} <button class='btn-ghost' data-location-retry>Coba lagi</button></div>`:''}<div class='loc-browser-content' aria-busy='${state.loading}'>${body}</div><div class='loc-pagination'><span>${start}–${end} dari ${locationNumber(state.total)}</span><div><button class='btn-ghost' data-location-page='-1' ${state.page<=1||state.loading?'disabled':''} aria-label='Halaman lokasi sebelumnya'>←</button><span>${state.page} / ${max}</span><button class='btn-ghost' data-location-page='1' ${state.page>=max||state.loading?'disabled':''} aria-label='Halaman lokasi berikutnya'>→</button></div></div>`;
if(focusedLocation)[...locationsTable.querySelectorAll('[data-location-select]')].find(button=>button.dataset.locationSelect===focusedLocation)?.focus({preventScroll:true});
document.querySelectorAll('#page-locations [data-location-status]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.locationStatus===locStatusFilter.value)));}
async function loadLocationSummary(){if(LOCATION_STATE.summary){drawLocationSummary(LOCATION_STATE.summary);return;}const generation=authRequestGeneration,token=++LOCATION_STATE.summaryToken,data=await fetchLocationJson('/api/location-summary');if(generation!==authRequestGeneration||token!==LOCATION_STATE.summaryToken)return;drawLocationSummary(data);}
async function loadLocationPage(page){const token=++LOCATION_STATE.requestToken,generation=authRequestGeneration,params=locationParams(page),key=locationCacheKey(params),cached=LOCATION_STATE.pageCache.get(key);LOCATION_STATE.error='';if(cached){Object.assign(LOCATION_STATE,{page:cached.page||page,rows:cached.rows,total:cached.total,loading:false});drawLocations();return cached;}LOCATION_STATE.loading=true;drawLocations();try{const data=await fetchLocationJson(`/api/locations?${new URLSearchParams(params)}`);if(generation!==authRequestGeneration)return;setLimitedCache(LOCATION_STATE.pageCache,key,data);if(token!==LOCATION_STATE.requestToken)return data;const lastPage=Math.max(1,Math.ceil(Number(data.total)/LOCATION_STATE.pageSize));if(Number(data.page)>lastPage)return loadLocationPage(lastPage);Object.assign(LOCATION_STATE,{page:data.page,rows:data.rows||[],total:Number(data.total)||0,loading:false});drawLocations();return data;}catch(error){if(generation===authRequestGeneration&&token===LOCATION_STATE.requestToken)showLocationError(error);throw error;}}
// Empty racks share the same searchable, paginated explorer rather than a second list.
async function loadEmptyLocations(){LOCATION_STATE.emptyTotal=Number(LOCATION_STATE.summary?.emptyLocations)||0;}
function resetLocationFilters(){locSearchInput.value='';locStatusFilter.value='all';locTypeFilter.value='all';locSort.value='az';LOCATION_STATE.page=1;void loadLocationPage(1).catch(()=>{});}
function closeLocationDetail(){const selected=LOCATION_STATE.selected;LOCATION_STATE.selected='';++LOCATION_STATE.detailToken;drawLocations();drawLocationPlaceholder();const button=[...locationsTable.querySelectorAll('[data-location-select]')].find(button=>button.dataset.locationSelect===selected);button?.focus({preventScroll:true});if(window.matchMedia('(max-width:900px)').matches)(button||locationsTable).scrollIntoView({behavior:'smooth',block:'center'});}
function renderLocationsPage(){const root=document.getElementById('page-locations');if(!root.dataset.bound){const reload=debounce(()=>{LOCATION_STATE.page=1;void loadLocationPage(1).catch(()=>{});},400);locSearchInput.addEventListener('input',()=>{++LOCATION_STATE.requestToken;reload();});[locStatusFilter,locTypeFilter,locSort,locPageSize].forEach(el=>el?.addEventListener('change',()=>{LOCATION_STATE.page=1;LOCATION_STATE.pageSize=25;void loadLocationPage(1).catch(()=>{});}));root.addEventListener('click',event=>{const target=event.target.closest('button');if(!target)return;if(target.dataset.locationStatus){locStatusFilter.value=target.dataset.locationStatus;LOCATION_STATE.page=1;void loadLocationPage(1).catch(()=>{});}else if(target.dataset.locationSelect){void selectLocationDetail(encodeURIComponent(target.dataset.locationSelect));}else if(target.dataset.locationView){LOCATION_STATE.view=target.dataset.locationView;drawLocations();}else if(target.hasAttribute('data-location-page'))changeLocationPage(Number(target.dataset.locationPage));else if(target.hasAttribute('data-location-reset'))resetLocationFilters();else if(target.hasAttribute('data-location-retry')){LOCATION_STATE.pageCache.delete(locationCacheKey(locationParams()));void loadLocationPage(LOCATION_STATE.page).catch(()=>{});}else if(target.hasAttribute('data-location-close')){closeLocationDetail();}else if(target.hasAttribute('data-location-detail-page'))void selectLocationDetail(encodeURIComponent(LOCATION_STATE.selected),Number(target.dataset.locationDetailPage),{background:true});else if(target.dataset.locationSku)navigateTo('/sku/'+encodeURIComponent(target.dataset.locationSku));else if(target.hasAttribute('data-location-copy'))copyText(LOCATION_STATE.selected,'Lokasi disalin',target);else if(target.hasAttribute('data-location-export'))exportLocationCsv();else if(target.hasAttribute('data-location-refresh'))void refreshLokasi().catch(error=>toast(error.message,'error'));});const detailReload=debounce(()=>{if(LOCATION_STATE.selected)void selectLocationDetail(encodeURIComponent(LOCATION_STATE.selected),1,{background:true});},400);root.addEventListener('input',event=>{if(event.target.id==='locationDetailSearch'){LOCATION_STATE.detailSearch=event.target.value;++LOCATION_STATE.detailToken;detailReload();}});root.addEventListener('keydown',event=>{if(event.key==='Escape'&&LOCATION_STATE.selected&&!(event.target.id==='locationDetailSearch'&&event.target.value)){event.preventDefault();closeLocationDetail();}});root.dataset.bound='1';}if(!LOCATION_STATE.summary&&!LOCATION_STATE.rows.length)renderLocationShell();if(!LOCATION_STATE.selected)drawLocationPlaceholder();Promise.allSettled([loadLocationSummary(),loadLocationPage(LOCATION_STATE.page)]).then(results=>{if(results[0].status==='rejected'&&!LOCATION_STATE.summary)locationsSummary.innerHTML=`<div class='loc-summary-error'>Ringkasan belum tersedia. <button class='btn-ghost' data-location-refresh>Coba lagi</button></div>`;});}
function showLocationError(error){LOCATION_STATE.loading=false;LOCATION_STATE.error=error?.message||'Gagal memuat daftar lokasi';drawLocations();}
function changeLocationPage(step){const max=Math.max(1,Math.ceil(LOCATION_STATE.total/LOCATION_STATE.pageSize)),next=Math.min(max,Math.max(1,LOCATION_STATE.page+step));if(next!==LOCATION_STATE.page)void loadLocationPage(next).catch(()=>{});}
async function selectLocationDetail(locEncoded,page=1,{background=false}={}){let lokasi;try{lokasi=decodeURIComponent(locEncoded||'');}catch{lokasi=String(locEncoded||'');}if(!lokasi)return;const changed=LOCATION_STATE.selected!==lokasi,token=++LOCATION_STATE.detailToken,generation=authRequestGeneration;LOCATION_STATE.selected=lokasi;if(changed)LOCATION_STATE.detailSearch='';LOCATION_STATE.detailPage=page;drawLocations();if(changed||!document.getElementById('locationDetailContents'))locationDetail.innerHTML=`<div class='loc-detail-head'><div><span class='loc-eyebrow'>ISI LOKASI</span><h3>${esc(lokasi)}</h3></div><div><button class='btn-ghost' data-location-copy title='Salin lokasi' aria-label='Salin lokasi'>${locationIcon('copy')}</button><button class='btn-ghost' data-location-close aria-label='Tutup detail lokasi'>×</button></div></div><label class='loc-detail-search'><span class='sr-only'>Cari SKU di lokasi terpilih</span><input id='locationDetailSearch' type='search' placeholder='Cari SKU / nama di rak ini…' value='${esc(LOCATION_STATE.detailSearch)}'></label><div id='locationDetailContents'></div>`;const contents=document.getElementById('locationDetailContents');contents.setAttribute('aria-busy','true');if(changed||!contents.innerHTML)contents.innerHTML=`<div class='loc-detail-loading'>Memuat isi rak…</div>`;if(!background&&window.matchMedia('(max-width:900px)').matches)locationDetail.scrollIntoView({behavior:'smooth',block:'start'});const params={lokasi,page:String(page),limit:'25',search:LOCATION_STATE.detailSearch.trim()},key=locationCacheKey(params);try{let data=LOCATION_STATE.detailCache.get(key);if(!data){data=await fetchLocationJson(`/api/location-detail?${new URLSearchParams(params)}`);if(generation!==authRequestGeneration)return;setLimitedCache(LOCATION_STATE.detailCache,key,data);}if(generation!==authRequestGeneration||token!==LOCATION_STATE.detailToken)return;const rows=data.rows||[],max=Math.max(1,Math.ceil(data.total/data.limit));if(data.page>max)return selectLocationDetail(encodeURIComponent(lokasi),max,{background:true});contents.innerHTML=`<div class='loc-detail-count'><strong>${locationNumber(data.total)} SKU</strong><span>Stok aktif · Kartu Stok</span></div>${rows.length?`<div class='table-wrap loc-stock-table'><table><thead><tr><th>SKU / Barang</th><th>Qty</th><th></th></tr></thead><tbody>${rows.map(row=>`<tr><td><strong>${esc(row.sku)}</strong><span>${esc(row.nama)}</span></td><td><b>${locationNumber(row.qty)}</b><small>pcs</small></td><td><button class='loc-sku-link' data-location-sku='${esc(row.sku)}' aria-label='Detail SKU ${esc(row.sku)}'>${locationIcon('arrow')}</button></td></tr>`).join('')}</tbody></table></div>`:`<div class='loc-empty-result'><strong>${params.search?'SKU tidak ditemukan':'Rak tanpa stok aktif'}</strong><p>${params.search?'Coba kata kunci lain di lokasi ini.':'Belum ada SKU dengan saldo positif di lokasi ini.'}</p></div>`}<div class='loc-pagination'><span>Halaman ${data.page} / ${max}</span><div><button class='btn-ghost' data-location-detail-page='${data.page-1}' ${data.page<=1?'disabled':''} aria-label='SKU sebelumnya'>←</button><button class='btn-ghost' data-location-detail-page='${data.page+1}' ${data.page>=max?'disabled':''} aria-label='SKU berikutnya'>→</button></div></div>`;contents.setAttribute('aria-busy','false');}catch(error){if(generation===authRequestGeneration&&token===LOCATION_STATE.detailToken){contents.innerHTML=`<div class='loc-empty-result' role='alert'><strong>Isi rak belum dapat dimuat</strong><p>${esc(error.message)}</p><button class='btn-ghost' data-location-detail-page='${page}'>Coba lagi</button></div>`;contents.setAttribute('aria-busy','false');}}}
function exportLocationCsv(){const cols=['lokasi','jumlah_sku','total_qty','status'];const lines=[cols.join(','),...(LOCATION_STATE.rows||[]).map(row=>[row.lokasi,row.jumlahSku,row.totalQty,row.status].map(value=>`"${String(value??'').replaceAll('"','""')}"`).join(','))];const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8;'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`locations-page-${LOCATION_STATE.page}.csv`;link.click();URL.revokeObjectURL(link.href);}
window.renderLocationsPage=renderLocationsPage;window.changeLocationPage=changeLocationPage;window.selectLocationDetail=selectLocationDetail;window.exportLocationCsv=exportLocationCsv;

function getRecentSearches(){try{const raw=localStorage.getItem(CACHE_KEYS.searchHistory);const list=JSON.parse(raw||"[]");return Array.isArray(list)?list.filter(Boolean).slice(0,5):[];}catch(_){return [];}}
function saveRecentSearch(query){const q=String(query||"").trim();if(!q)return;const recent=[q,...getRecentSearches().filter(x=>clean(x)!==clean(q))].slice(0,5);try{localStorage.setItem(CACHE_KEYS.searchHistory,JSON.stringify(recent));}catch(_){}renderRecentHistory();}
function clearSearchHistory(){localStorage.removeItem(CACHE_KEYS.searchHistory);renderRecentHistory();}

const STOK_MINUS_CACHE_KEY="stokMinusCacheV3";
const STOK_MINUS_STATE={q:"",searchInputValue:"",filter:"all",sort:"minusDesc",page:1,pageSize:25,selected:"",rows:[],filteredRows:[],_searchDebounce:null,_idleFilter:null,_refreshTimer:null,isLoading:false,lastRenderToken:0};
function getStokMinusSource(){
  return {
    masuk:getBarangMasukRows(),
    keluar:getBarangKeluarRows(),
    kartu:DATA["Kartu Stock"]||[],
    rpl:DATA["RPL"]||[],
    bulky:DATA["BULKY"]||[]
  };
}
function mapRowsBySku(rows=[]){const map=new Map();for(const row of rows){const sku=String(getVal(row,["sku"])||"").trim();if(!sku)continue;const key=clean(sku);if(!map.has(key))map.set(key,[]);map.get(key).push(row);}return map;}
function buildQtyMap(rows=[]){const map=new Map();for(const r of rows){const sku=String(getVal(r,["sku"])||"").trim();if(!sku)continue;const key=clean(sku);map.set(key,(map.get(key)||0)+Math.abs(parseNumber(getVal(r,["qty"]))));}return map;}
function buildStokMinusRows(source=getStokMinusSource()){
  const inMap=buildQtyMap(source.masuk),outMap=buildQtyMap(source.keluar);
  const masukBySku=mapRowsBySku(source.masuk),keluarBySku=mapRowsBySku(source.keluar),rplBySku=mapRowsBySku(source.rpl),bulkyBySku=mapRowsBySku(source.bulky);
  const grouped=new Map();
  for(const row of source.kartu){const sku=String(getVal(row,["sku"])||"").trim();if(!sku)continue;const stokAkhir=parseNumber(getVal(row,["stok akhir","closing stock","ending stock","saldo akhir"]));if(stokAkhir>=0)continue;const key=clean(sku);const nama=String(getVal(row,["nama barang","nama","item","description"])||"-").trim()||"-";if(!grouped.has(key))grouped.set(key,{sku,nama,stokEstimate:0,kartuRows:[]});const it=grouped.get(key);if(it.nama==="-"&&nama!=="-")it.nama=nama;it.stokEstimate+=stokAkhir;it.kartuRows.push(row);}
  const out=[];for(const [key,it] of grouped.entries()){const totalMasuk=inMap.get(key)||0,totalKeluar=outMap.get(key)||0;const keluarTanpaMasuk=totalKeluar>0&&totalMasuk<=0;out.push({...it,totalMasuk,totalKeluar,selisih:it.stokEstimate,status:keluarTanpaMasuk?"Keluar Tanpa Masuk":"Stok Minus",inRows:masukBySku.get(key)||[],outRows:keluarBySku.get(key)||[],rplRows:rplBySku.get(key)||[],bulkyRows:bulkyBySku.get(key)||[]});}
  return out;
}
function getStokMinusSourceVersion(source=getStokMinusSource()){return [source.masuk.length,source.keluar.length,source.kartu.length,source.rpl.length,source.bulky.length].join("|");}
function getStokMinusCache(){try{const raw=localStorage.getItem(STOK_MINUS_CACHE_KEY);const parsed=JSON.parse(raw||"null");if(!parsed||!Array.isArray(parsed.rows))return null;return parsed;}catch(_){return null;}}
function setStokMinusCache(rows,version){try{localStorage.setItem(STOK_MINUS_CACHE_KEY,JSON.stringify({version,rows,updatedAt:Date.now()}));}catch(_){}} 
function setStokMinusLoading(loading=true,msg="Memproses data stok minus..."){STOK_MINUS_STATE.isLoading=loading;const loadingEl=document.getElementById('stokMinusLoading');if(loadingEl){loadingEl.classList.toggle('hidden',!loading);loadingEl.textContent=msg;}}
function renderStokMinusSummarySkeleton(){stokMinusSummary.innerHTML=renderMetricPlaceholders(['SKU terdampak','Qty minus','Baris stok minus','Cek riwayat masuk']);}
function getStokMinusFilteredRows(){let rows=(STOK_MINUS_STATE.rows||[]).filter(r=>{const q=clean(STOK_MINUS_STATE.q);if(q&&!q.split(/\s+/).every(token=>clean(`${r.sku} ${r.nama} ${(r.kartuRows||[]).map(row=>getVal(row,["lokasi","lokasi bulky","lokasi_bulky"])).join(" ")}`).includes(token)))return false;if(STOK_MINUS_STATE.filter==="minus")return r.status==="Stok Minus";if(STOK_MINUS_STATE.filter==="keluar")return r.status==="Keluar Tanpa Masuk";return true;});return [...rows].sort(STOK_MINUS_STATE.sort==="keluarDesc"?(a,b)=>b.totalKeluar-a.totalKeluar:STOK_MINUS_STATE.sort==="skuAz"?(a,b)=>a.sku.localeCompare(b.sku):(a,b)=>a.stokEstimate-b.stokEstimate);}
function renderStokMinusTableRowsOnly(){
 const rows=getStokMinusFilteredRows();STOK_MINUS_STATE.filteredRows=rows;const max=Math.max(1,Math.ceil(rows.length/STOK_MINUS_STATE.pageSize));STOK_MINUS_STATE.page=Math.max(1,Math.min(STOK_MINUS_STATE.page,max));
 const start=(STOK_MINUS_STATE.page-1)*STOK_MINUS_STATE.pageSize,pageRows=rows.slice(start,start+STOK_MINUS_STATE.pageSize),tbody=document.querySelector('#page-stok-minus #stokMinusTable tbody');
 if(tbody)tbody.innerHTML=pageRows.map(r=>`<tr class="${STOK_MINUS_STATE.selected===r.sku?'stokminus-selected':''}"><td class="stokminus-sku">${esc(r.sku)}</td><td class="cell-nama">${esc(r.nama)}</td><td class="stokminus-number">${r.totalMasuk===null?'—':esc(r.totalMasuk)}</td><td class="stokminus-number">${r.totalKeluar===null?'—':esc(r.totalKeluar)}</td><td class="stokminus-number stokminus-negative">${esc(r.stokEstimate)}</td><td><span class="stokminus-status ${r.status==='Keluar Tanpa Masuk'?'needs-review':''}">${r.historyReady===false?(r.historyError?'Belum tersedia':'Memuat riwayat'):r.status==='Keluar Tanpa Masuk'?'Cek riwayat masuk':'Stok minus'}</span></td><td><button type="button" class="btn-ghost stokminus-track-btn" onclick="navigateToSku(decodeURIComponent('${encAttr(r.sku)}'))">Detail SKU</button></td></tr>`).join('')||`<tr><td colspan="7"><div class="stokminus-empty"><strong>${STOK_MINUS_STATE.q||STOK_MINUS_STATE.filter!=='all'?'Tidak ada hasil sesuai filter':'Tidak ada stok minus'}</strong><span>${STOK_MINUS_STATE.q||STOK_MINUS_STATE.filter!=='all'?'Coba kata lain atau reset filter.':'Tidak ditemukan lokasi dengan stok akhir negatif pada data yang tersedia.'}</span></div></td></tr>`;
 const info=document.querySelector('#page-stok-minus .stokminus-pagination span');if(info)info.textContent=`${rows.length?start+1:0}–${Math.min(start+STOK_MINUS_STATE.pageSize,rows.length)} dari ${rows.length.toLocaleString('id-ID')} SKU • Halaman ${STOK_MINUS_STATE.page}/${max}`;
 const prev=document.getElementById('minusPrev'),next=document.getElementById('minusNext');if(prev)prev.disabled=STOK_MINUS_STATE.page<=1;if(next)next.disabled=STOK_MINUS_STATE.page>=max;
}
function scheduleStokMinusSearchFilter(){if(STOK_MINUS_STATE._idleFilter)clearTimeout(STOK_MINUS_STATE._idleFilter);const run=()=>{STOK_MINUS_STATE.q=STOK_MINUS_STATE.searchInputValue;STOK_MINUS_STATE.page=1;renderStokMinusTableRowsOnly();};if(typeof requestIdleCallback==="function"){requestIdleCallback(run,{timeout:200});return;}STOK_MINUS_STATE._idleFilter=setTimeout(run,0);}
function renderStokMinusSummary(all=[]){
 const qty=all.reduce((sum,row)=>sum+Math.max(0,-row.stokEstimate),0),review=all.filter(row=>row.status==='Keluar Tanpa Masuk').length,locations=all.reduce((sum,row)=>sum+(row.kartuRows||[]).length,0);
 stokMinusSummary.innerHTML=[['SKU terdampak',all.length,'SKU dengan lokasi minus'],['Qty minus',qty,'Akumulasi lokasi bernilai negatif'],['Baris stok minus',locations,'Baris Kartu Stock negatif'],['Cek riwayat masuk',review,'Riwayat masuk belum ditemukan']].map(([label,value,hint])=>`<div class="metric"><div class="k">${label}</div><div class="v">${esc(value.toLocaleString('id-ID'))}</div><small>${hint}</small></div>`).join('');
}
function applyStokMinusRows(rows=[]){STOK_MINUS_STATE.rows=rows;renderStokMinusSummary(rows);renderStokMinusTableRowsOnly();if(STOK_MINUS_STATE.selected)openStokMinusTrace(encAttr(STOK_MINUS_STATE.selected),true);}
async function refreshStokMinusInBackground(){
 const token=++STOK_MINUS_STATE.lastRenderToken,generation=authRequestGeneration,source=getStokMinusSource(),version=getStokMinusSourceVersion(source),computed=buildStokMinusRows(source).map(row=>({...row,totalMasuk:null,totalKeluar:null,historyReady:false,status:'Stok Minus'}));
 applyStokMinusRows(computed);setStokMinusLoading(true,'Menghitung seluruh riwayat masuk dan keluar…');
 try{
  const totals=new Map();for(let start=0;start<computed.length;start+=50){const batch=computed.slice(start,start+50),{res,data}=await fetchJsonSafe('/api/stock-minus-totals',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({skus:batch.map(row=>row.sku)})});if(token!==STOK_MINUS_STATE.lastRenderToken||generation!==authRequestGeneration)return;if(!res.ok||!data?.success||!Array.isArray(data.items))throw Error(data?.message||'Total riwayat belum dapat dimuat.');for(const item of data.items)totals.set(clean(item.sku),item);}
  if(token!==STOK_MINUS_STATE.lastRenderToken||generation!==authRequestGeneration)return;
  const result=computed.map(row=>{const total=totals.get(clean(row.sku));if(!total||!Number.isFinite(total.totalMasuk)||!Number.isFinite(total.totalKeluar))throw Error('Total riwayat tidak lengkap. Muat ulang Stok Minus.');return {...row,...total,historyReady:true,status:total.totalKeluar>0&&total.totalMasuk<=0?'Keluar Tanpa Masuk':'Stok Minus'};});applyStokMinusRows(result);setStokMinusCache(result,version);setStokMinusLoading(false);
 }catch(error){if(token!==STOK_MINUS_STATE.lastRenderToken||generation!==authRequestGeneration)return;applyStokMinusRows(computed.map(row=>({...row,historyError:true})));setStokMinusLoading(true,error.message||'Total riwayat belum dapat dimuat. Muat ulang untuk mencoba kembali.');}
}
function renderStokMinusPage(){renderStokMinusSummarySkeleton();stokMinusTable.innerHTML=`<div class='stokminus-card'><div class='stokminus-toolbar'><input id='minusSearch' class='search-lg' aria-label='Cari SKU, nama barang atau lokasi minus' placeholder='Cari SKU, nama barang, lokasi…' value='${esc(STOK_MINUS_STATE.searchInputValue)}'><select id='minusFilter' aria-label='Filter kategori'><option value='all'>Semua</option><option value='minus'>Stok Minus</option><option value='keluar'>Cek riwayat masuk</option></select><select id='minusSort' aria-label='Urutkan stok minus'><option value='minusDesc'>Minus terbesar</option><option value='keluarDesc'>Keluar terbesar</option><option value='skuAz'>SKU A-Z</option></select><select id='minusSize' aria-label='Jumlah data per halaman'><option value='25'>25</option><option value='50'>50</option><option value='100'>100</option></select><button type='button' class='btn-ghost' onclick='resetStokMinusFilters()'>Reset Filter</button><button type='button' class='btn-ghost stokminus-export' onclick='exportStokMinusCsv()'>Export CSV</button></div><div id='stokMinusLoading' class='state'>Memuat stok minus...</div><div class='table-wrap table-wrap-full stokminus-table-wrap'><table><thead><tr><th class='col-sku'>SKU</th><th class='col-nama'>Nama Barang</th><th>Total Masuk</th><th>Total Keluar</th><th>Qty Minus</th><th>Pemeriksaan</th><th>Aksi</th></tr></thead><tbody></tbody></table></div><div class='mv-pagination stokminus-pagination'><span></span><div class='row'><button id='minusPrev' class='btn-ghost' onclick='changeStokMinusPage(-1)'>Sebelumnya</button><button id='minusNext' class='btn-ghost' onclick='changeStokMinusPage(1)'>Berikutnya</button></div></div></div>`;document.getElementById('minusFilter').value=STOK_MINUS_STATE.filter;document.getElementById('minusSort').value=STOK_MINUS_STATE.sort;document.getElementById('minusSize').value=String(STOK_MINUS_STATE.pageSize);document.getElementById('minusSearch')?.addEventListener('input',e=>{STOK_MINUS_STATE.searchInputValue=e.target.value;clearTimeout(STOK_MINUS_STATE._searchDebounce);STOK_MINUS_STATE._searchDebounce=setTimeout(scheduleStokMinusSearchFilter,400);});document.getElementById('minusFilter')?.addEventListener('change',e=>{STOK_MINUS_STATE.filter=e.target.value;STOK_MINUS_STATE.page=1;renderStokMinusTableRowsOnly();});document.getElementById('minusSort')?.addEventListener('change',e=>{STOK_MINUS_STATE.sort=e.target.value;renderStokMinusTableRowsOnly();});document.getElementById('minusSize')?.addEventListener('change',e=>{STOK_MINUS_STATE.pageSize=Number(e.target.value)||25;STOK_MINUS_STATE.page=1;renderStokMinusTableRowsOnly();});renderStokMinusTableRowsOnly();if(PAGE_DATA_LOADS.get('stok-minus')?.loading&&!getBarangMasukRows().length&&!getBarangKeluarRows().length){const cache=getStokMinusCache();if(cache?.rows?.length)applyStokMinusRows(cache.rows);else{const body=document.querySelector('#stokMinusTable tbody');if(body)body.innerHTML=renderDataSkeletonRows(7);}setStokMinusLoading(true,'Memuat data…');return;}const source=getStokMinusSource();const sourceVersion=getStokMinusSourceVersion(source);const cache=getStokMinusCache();if(cache&&Array.isArray(cache.rows)&&cache.rows.length){applyStokMinusRows(cache.rows);setStokMinusLoading(true,"Menampilkan cache, sinkronisasi data terbaru...");}else{setStokMinusLoading(true,"Menghitung stok minus...");}refreshStokMinusInBackground();}
function resetStokMinusFilters(){Object.assign(STOK_MINUS_STATE,{q:'',searchInputValue:'',filter:'all',sort:'minusDesc',page:1});clearTimeout(STOK_MINUS_STATE._searchDebounce);const input=document.getElementById('minusSearch');if(input)input.value='';document.getElementById('minusFilter').value='all';document.getElementById('minusSort').value='minusDesc';renderStokMinusTableRowsOnly();}
function closeStokMinusTrace(){STOK_MINUS_STATE.selected='';stokMinusPanel.replaceChildren();renderStokMinusTableRowsOnly();}
function changeStokMinusPage(delta){const max=Math.max(1,Math.ceil((STOK_MINUS_STATE.filteredRows||[]).length/STOK_MINUS_STATE.pageSize));STOK_MINUS_STATE.page=Math.min(max,Math.max(1,STOK_MINUS_STATE.page+delta));renderStokMinusTableRowsOnly();}
function getTraceSkuNameVariants(row){const names=new Set();for(const sourceRow of [...(row.kartuRows||[]),...(row.rplRows||[]),...(row.bulkyRows||[]),...(row.inRows||[]),...(row.outRows||[])]){const nama=String(getVal(sourceRow,["nama barang","nama","item","description"])||"").trim();if(nama)names.add(nama);}return [...names];}
function openStokMinusTrace(skuEncoded,keep=false){const sku=decodeURIComponent(skuEncoded||"");STOK_MINUS_STATE.selected=sku;const row=(STOK_MINUS_STATE.rows||[]).find(r=>clean(r.sku)===clean(sku));if(!row){STOK_MINUS_STATE.selected="";stokMinusPanel.innerHTML="";return;}const cause=[];if(row.totalKeluar>row.totalMasuk)cause.push("Total keluar pada riwayat yang tersedia lebih besar dari total masuk");if(row.totalMasuk===0&&row.totalKeluar>0)cause.push("Riwayat masuk belum ditemukan pada data yang tersedia; perlu verifikasi kelengkapan riwayat");if(!row.kartuRows.length)cause.push("SKU tidak ditemukan di Kartu Stock");const nameVariants=getTraceSkuNameVariants(row);if(nameVariants.length>1)cause.push(`Ada variasi nama pada SKU ini (${nameVariants.slice(0,3).join(" / ")}); periksa konsistensinya`);stokMinusPanel.innerHTML=`<div class='card stokminus-trace'><div class='section-header stokminus-trace-heading'><div><small>Penelusuran stok</small><h4>${esc(row.sku)}</h4><p>${esc(row.nama)}</p></div><div class='row'><button type='button' class='btn-primary' onclick="navigateToSku(decodeURIComponent('${encAttr(row.sku)}'))">Detail SKU</button><button type='button' class='btn-ghost' onclick='closeStokMinusTrace()'>Tutup</button></div></div><div class='summary-grid'><div class='summary-card'><div class='k'>Timeline Barang Masuk</div><div class='v'>${row.inRows.length} baris</div></div><div class='summary-card'><div class='k'>Timeline Barang Keluar</div><div class='v'>${row.outRows.length} baris</div></div><div class='summary-card'><div class='k'>Kartu Stock</div><div class='v'>${row.kartuRows.length} baris</div></div><div class='summary-card'><div class='k'>RPL / BULKY</div><div class='v'>${row.rplRows.length+row.bulkyRows.length} baris</div></div></div><div class='detail-note'><div class='note-box'><div class='note-title'>Indikasi untuk ditinjau</div><div class='note-value'>${cause.length?cause.map(esc).join(' • '):'Perlu audit manual per dokumen transaksi.'}</div></div></div>${renderTraceTable('Kartu Stock',row.kartuRows)}${renderTraceTable('RPL',row.rplRows)}${renderTraceTable('BULKY',row.bulkyRows)}${renderTraceTable('Barang Masuk',row.inRows)}${renderTraceTable('Barang Keluar',row.outRows)}</div>`;if(!keep){renderStokMinusTableRowsOnly();stokMinusPanel.scrollIntoView({behavior:'smooth',block:'start'});}}
function renderTraceTable(title,rows){return `<details class='source-card' ${rows.length?'open':''}><summary><span><span class='badge ${badgeClass(title)}'>${esc(title)}</span></span><span>${rows.length} baris</span></summary><div class='source-body'>${renderTable(rows)}</div></details>`;}
function exportStokMinusCsv(){const cols=["sku","nama","total_masuk","total_keluar","selisih","status"];const lines=[cols.join(',')].concat(getStokMinusFilteredRows().map(r=>[r.sku,r.nama,r.totalMasuk,r.totalKeluar,r.stokEstimate,r.status].map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(',')));const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8;'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='stok-minus.csv';a.click();URL.revokeObjectURL(a.href);}
function renderRecentHistory(){const wrap=document.getElementById("recentSearch");if(!wrap)return;const items=getRecentSearches();if(!items.length){wrap.innerHTML="";return;}wrap.innerHTML=`<div class='row recent-searches'>${items.map(x=>`<button class='chip' data-history='${encAttr(x)}'>${esc(x)}</button>`).join("")}</div>`;}
function handleSearchShortcuts(e){if(e.defaultPrevented)return;const key=(e.key||"").toLowerCase();if(key==="escape"&&SCANNER_STATE.session){e.preventDefault();void closeScannerModal();return;}if(getActivePage()==="balikan-store")return;if((e.ctrlKey||e.metaKey)&&key==="k"){e.preventDefault();openSearchModal();return;}if(key==="escape"&&searchModalOpen){e.preventDefault();closeSearchModal();}}
function openSearchModal(){prevRouteBeforeSearch=location.pathname||"/";searchModalOpen=true;if(location.pathname!=='/search')navigateTo('/search');setTimeout(()=>searchInput?.focus(),20);renderRecentHistory();}
function closeSearchModal(){searchModalOpen=false;if(location.pathname==='/search')navigateTo(prevRouteBeforeSearch==='/search'?'/':prevRouteBeforeSearch);}
function syncSearchModalUi(_open){}
window.loadAllData=loadAllData;window.syncData=syncData;window.loadCache=loadCache;window.saveCache=saveCache;window.isCacheFresh=isCacheFresh;window.clearCache=clearCache;window.clearSystemCache=clearSystemCache;window.exportLocationCsv=exportLocationCsv;window.toggleDark=toggleDark;window.toggleCompact=toggleCompact;window.setFilter=setFilter;window.copySku=copySku;window.copyText=copyText;window.showDetail=showDetail;window.navigateTo=navigateTo;window.navigateToSku=navigateToSku;window.goBackToPreviousPage=goBackToPreviousPage;window.showPage=showPage;window.resetMovementFilter=resetMovementFilter;window.renderDataTablePage=renderDataTablePage;window.applyTableFilters=applyTableFilters;window.sortTableRows=sortTableRows;window.paginateRows=paginateRows;window.exportFilteredCsv=exportFilteredCsv;window.getUniqueOptions=getUniqueOptions;window.toggleColumnVisibility=toggleColumnVisibility;window.toggleAllColumns=toggleAllColumns;window.resetStokMinusFilters=resetStokMinusFilters;window.closeStokMinusTrace=closeStokMinusTrace;window.changeStokMinusPage=changeStokMinusPage;window.openStokMinusTrace=openStokMinusTrace;window.exportStokMinusCsv=exportStokMinusCsv;

const ANOMALY_STATE={page:1,pageSize:25,total:0,rows:[],q:"",severity:"all",category:"all",source:"all",sort:"severity",categories:{},summary:null,rendered:false,isLoading:false,error:'',partial:false,checkedAt:null,_searchDebounce:null,lastRenderToken:0};
function sevClass(s){return s==='High'?'b-high':s==='Medium'?'b-medium':'b-low';}
let warningScan={controller:null,pending:null,result:null};
function loadFreshWarnings({force=false}={}){
 const scan=warningScan;
 if(scan.pending)return scan.pending;
 if(scan.result&&!force)return Promise.resolve(scan.result);
 const generation=authRequestGeneration;
 const controller=new AbortController();
 scan.controller=controller;
 scan.pending=(async()=>{
  const headers=await getAuthHeaders();
  const response=await fetch('/api/inventory-warnings?full=true',{headers,cache:'no-store',signal:controller.signal});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.success||!Array.isArray(result.rows))throw Error(result.message||'Data Google Sheets belum dapat dibaca.');
  if(generation!==authRequestGeneration)throw new DOMException('Sesi berubah.','AbortError');
  scan.result=result;
  return result;
 })().finally(()=>{scan.pending=null;scan.controller=null;});
 return scan.pending;
}
function warningQuery(){
 const {page,pageSize,severity,category,source,sort,q}=ANOMALY_STATE;
 return {page,limit:pageSize,severity,category,source,sort,search:q};
}
function setAnomalyLoading(loading=true,msg='Memuat temuan…'){ANOMALY_STATE.isLoading=loading;const wrap=document.getElementById('anomalyLoading');if(wrap){wrap.classList.toggle('hidden',!loading&&!ANOMALY_STATE.error);wrap.textContent=loading?msg:ANOMALY_STATE.error?`Pemeriksaan gagal. ${ANOMALY_STATE.error}${ANOMALY_STATE.rows.length?' Temuan di bawah adalah hasil sebelumnya.':''}`:'';}}
function renderAnomalySummary(){const v=ANOMALY_STATE.summary;if(!v)return;const cards=[['Total temuan',v.total],['Prioritas tinggi',v.high],['Perlu ditinjau',v.medium],['SKU terdampak',v.affectedSku||0]];anomalySummary.innerHTML=cards.map(([label,count],index)=>`<div class='metric' data-warning-metric='${index}'><div class='k'>${esc(label)}</div><div class='v'>${Number(count).toLocaleString('id-ID')}</div></div>`).join('');}
function updateAnomalyTypeOptions(){if(!anomalyType)return;anomalyType.innerHTML='<option value="all">Semua Kategori</option>'+Object.entries(ANOMALY_STATE.categories).map(([key,label])=>`<option value="${esc(key)}">${esc(label)}</option>`).join('');anomalyType.value=ANOMALY_STATE.category;}
function renderAnomalyRowsOnly(){const updated=document.getElementById('warningUpdatedAt');if(updated){
 const shownAt=ANOMALY_STATE.checkedAt;
 updated.textContent=shownAt?'Google Sheets diperiksa '+formatDateTime(shownAt):'';
}const tbody=document.querySelector('#anomalyTable tbody');if(tbody){tbody.innerHTML=warningRowsMarkup(ANOMALY_STATE.rows,{partial:ANOMALY_STATE.partial,error:ANOMALY_STATE.error,loading:ANOMALY_STATE.isLoading});}const pages=Math.max(1,Math.ceil(ANOMALY_STATE.total/ANOMALY_STATE.pageSize)),start=ANOMALY_STATE.rows.length?(ANOMALY_STATE.page-1)*ANOMALY_STATE.pageSize+1:0,end=ANOMALY_STATE.rows.length?start+ANOMALY_STATE.rows.length-1:0;const info=document.getElementById('anomalyInfo');if(info)info.textContent=!ANOMALY_STATE.summary?(ANOMALY_STATE.error?'Jumlah temuan belum tersedia.':'Memuat jumlah temuan…'):`${start}–${end} dari ${ANOMALY_STATE.total.toLocaleString('id-ID')} temuan • Halaman ${ANOMALY_STATE.page}/${pages}`;const prev=document.getElementById('anomalyPrev'),next=document.getElementById('anomalyNext');if(prev)prev.disabled=ANOMALY_STATE.isLoading||ANOMALY_STATE.page<=1;if(next)next.disabled=ANOMALY_STATE.isLoading||ANOMALY_STATE.page>=pages;const pageLabel=document.getElementById('warningPageLabel');if(pageLabel)pageLabel.textContent=`${ANOMALY_STATE.page} / ${pages}`;const activeCount=[ANOMALY_STATE.severity!=='all',ANOMALY_STATE.category!=='all',ANOMALY_STATE.source!=='all',!!ANOMALY_STATE.q.trim()].filter(Boolean).length;const reset=document.querySelector('#page-anomaly [data-warning-reset]');if(reset)reset.hidden=!activeCount;const count=document.getElementById('warningFilterCount');if(count)count.textContent=activeCount||'';document.querySelectorAll('#page-anomaly [data-warning-refresh]').forEach(button=>{button.disabled=ANOMALY_STATE.isLoading;button.setAttribute('aria-busy',String(ANOMALY_STATE.isLoading));});renderAnomalySummary();}
async function loadWarningPage({preserveScroll=false,throwOnError=false,force=false}={}){
 const token=++ANOMALY_STATE.lastRenderToken,authGeneration=authRequestGeneration;
 const wrap=document.querySelector('.anomaly-table-wrap'),top=wrap?.scrollTop||0,left=wrap?.scrollLeft||0;
 ANOMALY_STATE.error='';
 setAnomalyLoading(true);
 renderAnomalyRowsOnly();
 try{
  const payload=await loadFreshWarnings({force});
  if(token!==ANOMALY_STATE.lastRenderToken||authGeneration!==authRequestGeneration)return;
  const result=queryInventoryWarnings(payload.rows,warningQuery());
  Object.assign(ANOMALY_STATE,result,{summary:payload.summary,categories:payload.categories,partial:!!payload.partial,checkedAt:payload.checkedAt});
  updateAnomalyTypeOptions();
  if(preserveScroll&&wrap)requestAnimationFrame(()=>{wrap.scrollTop=top;wrap.scrollLeft=left;});
 }
catch(error){if(token===ANOMALY_STATE.lastRenderToken&&authGeneration===authRequestGeneration&&error.name!=='AbortError'){ANOMALY_STATE.error=error.message||'Koneksi gagal. Coba Refresh.';}if(throwOnError&&error.name!=='AbortError')throw error;}
finally{if(token===ANOMALY_STATE.lastRenderToken&&authGeneration===authRequestGeneration){setAnomalyLoading(false);renderAnomalyRowsOnly();}}
}
function scheduleAnomalySearch(value=''){ANOMALY_STATE.q=value;clearTimeout(ANOMALY_STATE._searchDebounce);++ANOMALY_STATE.lastRenderToken;ANOMALY_STATE.error='';setAnomalyLoading(true);renderAnomalyRowsOnly();ANOMALY_STATE._searchDebounce=setTimeout(()=>{ANOMALY_STATE.page=1;loadWarningPage();},350);}
function applyAnomalyFilters(resetPage=false){clearTimeout(ANOMALY_STATE._searchDebounce);if(resetPage)ANOMALY_STATE.page=1;ANOMALY_STATE.severity=anomalySeverity?.value||'all';ANOMALY_STATE.category=anomalyType?.value||'all';ANOMALY_STATE.source=document.getElementById('anomalySource')?.value||'all';ANOMALY_STATE.sort=document.getElementById('anomalySort')?.value||'severity';loadWarningPage();}
function renderAnomalyPage(){if(!ANOMALY_STATE.rendered){anomalyTable.innerHTML=`<div class='anomaly-toolbar'><div id='anomalyInfo' class='mv-pagination-info'>Memuat temuan…</div><div class='warning-list-controls'><button type='button' class='btn-ghost' data-warning-reset hidden>Reset filter</button><select id='anomalySort' aria-label='Urutan warning'><option value='severity'>Prioritas</option><option value='sku'>SKU A–Z</option><option value='name'>Nama A–Z</option><option value='category'>Kategori</option><option value='newest'>Transaksi terbaru</option></select><select id='anomalySize' aria-label='Temuan per halaman'><option value='25'>25 / halaman</option><option value='50'>50 / halaman</option><option value='100'>100 / halaman</option></select></div></div><div id='anomalyLoading' class='state' role='status'>Memuat temuan…</div><div class='table-wrap table-wrap-full anomaly-table-wrap'><table class='warning-table'><colgroup><col class='warning-col-priority'><col class='warning-col-product'><col class='warning-col-issue'><col class='warning-col-location'><col class='warning-col-proof'><col class='warning-col-action'></colgroup><thead><tr><th>Prioritas</th><th>SKU & Barang</th><th>Temuan</th><th>Lokasi / Sumber</th><th>Bukti</th><th>Aksi</th></tr></thead><tbody></tbody></table></div><footer class='warning-pagination'><span>Halaman <strong id='warningPageLabel'>1 / 1</strong></span><div><button type='button' id='anomalyPrev' class='btn-ghost' data-warning-page='-1' aria-label='Halaman sebelumnya'>← Sebelumnya</button><button type='button' id='anomalyNext' class='btn-ghost' data-warning-page='1' aria-label='Halaman berikutnya'>Berikutnya →</button></div></footer>`;document.getElementById('anomalySize').value=String(ANOMALY_STATE.pageSize);document.getElementById('anomalySize').onchange=e=>{ANOMALY_STATE.pageSize=Number(e.target.value)||25;ANOMALY_STATE.page=1;loadWarningPage();};document.getElementById('anomalySort').onchange=()=>applyAnomalyFilters(true);document.getElementById('anomalySource').onchange=()=>applyAnomalyFilters(true);document.getElementById('page-anomaly').addEventListener('click',event=>{if(event.target.closest('[data-warning-filter-toggle]')){const button=event.target.closest('[data-warning-filter-toggle]'),open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));document.getElementById('warningFilterFields').classList.toggle('is-open',open);return;}if(event.target.closest('[data-warning-reset]')){anomalySeverity.value='all';anomalyType.value='all';document.getElementById('anomalySource').value='all';anomalySearch.value='';ANOMALY_STATE.q='';tableFiltersController?.reset(document.getElementById('page-anomaly'));applyAnomalyFilters(true);return;}if(event.target.closest('[data-warning-refresh]')){loadWarningPage({force:true});return;}const page=event.target.closest('[data-warning-page]');if(page){changeAnomalyPage(Number(page.dataset.warningPage));return;}const evidence=event.target.closest('[data-warning-evidence]');if(evidence&&!evidence.disabled){const row=ANOMALY_STATE.rows.find(item=>item.id===evidence.dataset.warningEvidence);if(row){warningEvidenceController?.dispose();const generation=authRequestGeneration;warningEvidenceController=openWarningEvidence(row,{navigate:navigateToSku,isCurrent:()=>generation===authRequestGeneration&&getActivePage()==='anomaly'});}return;}const button=event.target.closest('[data-warning-id]');if(button&&!button.disabled)openWarningDetail(button.dataset.warningId);});ANOMALY_STATE.rendered=true;}loadWarningPage();}

function changeAnomalyPage(step){if(ANOMALY_STATE.isLoading)return;const max=Math.max(1,Math.ceil(ANOMALY_STATE.total/ANOMALY_STATE.pageSize)),next=Math.min(max,Math.max(1,ANOMALY_STATE.page+step));if(next!==ANOMALY_STATE.page){ANOMALY_STATE.page=next;loadWarningPage();}}
function openWarningDetail(id){const row=ANOMALY_STATE.rows.find(item=>item.id===id);if(row?.sku&&row.sku!=='-')navigateToSku(row.sku);}
window.renderAnomalyPage=renderAnomalyPage;window.changeAnomalyPage=changeAnomalyPage;window.applyAnomalyFilters=applyAnomalyFilters;window.scheduleAnomalySearch=scheduleAnomalySearch;window.openWarningDetail=openWarningDetail;


const CYCLE_KEY="cycle_count_history_v3";
const INVENTORY_DRAFT_OWNERS=new Map();
const ACCOUNT_INVENTORY_DRAFTS=new Map(),APPLYING_ACCOUNT_DRAFTS=new Set();
function accountDraftFetch(generation=authRequestGeneration){return async(input,options={})=>{const headers=await getAuthHeaders();if(generation!==authRequestGeneration)throw Error('Sesi berubah.');return nativeFetch(input,{...options,headers:{...headers,...options.headers}});};}
function accountInventoryDraft(kind){const owner=inventoryDraftOwner(),identity=owner+'|'+authRequestGeneration;if(!owner)return null;const previous=ACCOUNT_INVENTORY_DRAFTS.get(kind);if(previous?.identity===identity)return previous.controller;previous?.controller.dispose();const generation=authRequestGeneration;
 const controller=createAccountDraft({kind,owner,fetchFn:accountDraftFetch(generation),isCurrent:()=>generation===authRequestGeneration,read:()=>inventoryDraftState(kind).sessionActive||(kind==='movement'&&movementDelivery()?.batches.length)?inventoryDraftSnapshot(kind):null,onStatus:()=>queueMicrotask(()=>{updateInventoryDraftNotice(kind);}),apply:payload=>{APPLYING_ACCOUNT_DRAFTS.add(kind);try{if(kind==='movement')movementDelivery()?.merge(payload?.batches||[]);const state=inventoryDraftState(kind);Object.assign(state,{sessionActive:!!payload?.active,sessionItems:inventoryDraftItems(kind,payload?.items),draftId:payload?.draftId||'',searchInput:payload?.searchInput||'',search:payload?.searchInput||'',delivery:['sending','uncertain'].includes(payload?.delivery)?'uncertain':'editing',submitting:false});if(kind==='cycle-count')state.tanggal=payload?.tanggal||'';if(payload){if(!writeDraftValue(localStorage,inventoryDraftKey(kind,owner),JSON.stringify({...payload,owner})))inventoryDraftState(kind).draftSaveFailed=true;}else localStorage.removeItem(inventoryDraftKey(kind,owner));if(getActivePage()===kind)(kind==='movement'?renderMovementPage:renderCycleCountPage)();}finally{APPLYING_ACCOUNT_DRAFTS.delete(kind);}}});ACCOUNT_INVENTORY_DRAFTS.set(kind,{identity,controller});return controller;
}
function renderAccountDraftStatus(kind){const state=ACCOUNT_INVENTORY_DRAFTS.get(kind)?.controller.state;if(kind!=='movement'||['conflict','error'].includes(state?.status))return accountDraftMarkup(kind,state);const labels={loading:'Memuat draft…',saving:'Menyimpan…',local:'Draft lokal',saved:inventoryDraftState(kind).sessionActive?'Draft tersimpan':'Siap'};return `<span title='${esc(state?.message||'')}' data-draft-state='${esc(state?.status||'loading')}'>${labels[state?.status]||labels.loading}</span>`;}
document.addEventListener('click',event=>{const button=event.target.closest('[data-cloud-draft-kind]');if(!button||!['movement','cycle-count'].includes(button.dataset.cloudDraftKind))return;const controller=accountInventoryDraft(button.dataset.cloudDraftKind),choice=button.dataset.cloudDraftChoice;const resolve=async()=>{try{if(choice==='retry')await controller.retry();else await controller.resolve(choice);}catch(error){toast(error.message,'error');}};if(choice==='local')showConfirmModal({title:'Gunakan draft perangkat?',message:'Draft di akun akan diganti dengan draft perangkat ini. Pastikan tidak ada pengiriman di perangkat lain.',confirmText:'Gunakan draft ini',cancelText:'Kembali',onConfirm:resolve});else void resolve();});
function inventoryDraftOwner(){
if(!user)return '';const current=getCurrentUser()||{};
return user.id==='developer'?'developer:'+String(current.email||devProfile?.username||current.name||'developer'):String(user.id||'');
}
function inventoryDraftState(kind){return kind==='cycle-count'?CYCLE_STATE:MOVEMENT_STATE;}
function inventoryDraftKey(kind,owner=inventoryDraftOwner()){return `wms:inventory-draft:v1:${encodeURIComponent(owner)}:${kind}`;}
function inventoryDraftItems(kind,items){
if(!Array.isArray(items))return [];
const text=value=>typeof value==='string'?value:'';
const number=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
return items.filter(item=>item&&typeof item==='object'&&typeof item.sku==='string').map(item=>kind==='cycle-count'?{
sku:text(item.sku),nama:text(item.nama),lokasi:text(item.lokasi),stok:number(item.stok),aktual:number(item.aktual),catatan:text(item.catatan)
}:{sku:text(item.sku),nama:text(item.nama),lokasi:text(item.lokasi),stokAwal:number(item.stokAwal),stokAktual:number(item.stokAktual),to:text(item.to)});
}
function inventoryDraftSnapshot(kind){
const state=inventoryDraftState(kind);
return {version:1,owner:inventoryDraftOwner(),draftId:state.draftId||'',active:!!state.sessionActive,searchInput:String(state.searchInput||''),...(kind==='cycle-count'?{tanggal:String(state.tanggal||'')}:{}),items:inventoryDraftItems(kind,state.sessionItems),delivery:state.delivery||'editing',...(kind==='movement'?{batches:movementDelivery()?.batches||[]}:{})};
}
function inventoryDraftMessage(kind){const state=inventoryDraftState(kind);return state.draftSaveFailed?'Salinan perangkat belum tersedia. Input tetap terbuka; pastikan draft akun tersimpan sebelum menutup halaman.':state.delivery==='uncertain'?'Pengiriman sebelumnya belum terkonfirmasi. Periksa History sebelum mengirim ulang.':state.delivery==='sending'?'Pengiriman sedang diproses. Draft tetap disimpan.':'Draft disimpan otomatis di akun; salinan perangkat tetap tersedia.';}
function showInventoryDraftNotice(kind){const state=inventoryDraftState(kind),cloud=ACCOUNT_INVENTORY_DRAFTS.get(kind)?.controller.state;return !!(state.draftSaveFailed||state.submitting||['sending','uncertain'].includes(state.delivery)||['conflict','error'].includes(cloud?.status));}
function updateInventoryDraftNotice(kind){const el=document.getElementById(kind+'DraftNotice');if(el){const visible=showInventoryDraftNotice(kind);el.hidden=!visible;const html=visible?inventoryDraftNoticeContent(kind):'';if(el.innerHTML!==html)el.innerHTML=html;el.classList.toggle('state-error',visible);el.classList.toggle('draft-local-warning',!!inventoryDraftState(kind).draftSaveFailed);}}
function persistInventoryDraft(kind){
const owner=inventoryDraftOwner(),state=inventoryDraftState(kind);if(!owner||(!state.sessionActive&&!(kind==='movement'&&movementDelivery()?.batches.length)))return false;
try{if(!writeDraftValue(localStorage,inventoryDraftKey(kind,owner),JSON.stringify({...inventoryDraftSnapshot(kind),updatedAt:Date.now()})))throw Error('Draft storage unavailable');state.draftSaveFailed=false;}
catch{if(!state.draftSaveFailed)toast('Salinan draft perangkat belum tersimpan. Input tetap tersedia; periksa status draft akun.','warning');state.draftSaveFailed=true;}
if(!APPLYING_ACCOUNT_DRAFTS.has(kind))ACCOUNT_INVENTORY_DRAFTS.get(kind)?.controller.save(inventoryDraftSnapshot(kind));updateInventoryDraftNotice(kind);return !state.draftSaveFailed;
}
function restoreInventoryDraft(kind){
const owner=inventoryDraftOwner(),identity=owner+'|'+authRequestGeneration;if(!owner||INVENTORY_DRAFT_OWNERS.get(kind)===identity)return;
INVENTORY_DRAFT_OWNERS.set(kind,identity);queueMicrotask(()=>accountInventoryDraft(kind));const state=inventoryDraftState(kind);clearTimeout(state.searchTimer);
Object.assign(state,{sessionActive:false,sessionItems:[],searchInput:'',search:'',submitting:false,draftId:'',delivery:'editing',draftSaveFailed:false});if(kind==='cycle-count')state.tanggal='';
try{const draft=JSON.parse(localStorage.getItem(inventoryDraftKey(kind,owner))||'null');
if(!draft||draft.version!==1||draft.owner!==owner||draft.active!==true||typeof draft.draftId!=='string'||!draft.draftId||!Array.isArray(draft.items))return;
const items=inventoryDraftItems(kind,draft.items);if(items.length!==draft.items.length||items.some(item=>!item.sku||!item.lokasi||!Number.isFinite(kind==='cycle-count'?item.stok:item.stokAwal)))return;
state.sessionActive=true;state.draftId=draft.draftId;state.sessionItems=items;state.searchInput=typeof draft.searchInput==='string'?draft.searchInput:'';state.search=state.searchInput;state.delivery=['sending','uncertain'].includes(draft.delivery)?'uncertain':'editing';if(kind==='cycle-count')state.tanggal=typeof draft.tanggal==='string'?draft.tanggal:'';
}catch{/* An unavailable or malformed local draft never blocks the page. */}
}
function inventoryDraftNoticeContent(kind){const state=inventoryDraftState(kind),showDetail=state.sessionActive&&(state.draftSaveFailed||['sending','uncertain'].includes(state.delivery));return renderAccountDraftStatus(kind)+(showDetail?`<small>${esc(inventoryDraftMessage(kind))}</small>`:'')+(kind==='movement'&&state.delivery==='uncertain'?`<button type='button' class='btn-ghost' onclick='resolveMovementDelivery()'>Periksa status pengiriman</button>`:'');}
function renderInventoryDraftNotice(kind){const visible=showInventoryDraftNotice(kind);return `<div id='${kind}DraftNotice' class='session-draft-status account-draft-status' role='status' ${visible?'':'hidden'}>${visible?inventoryDraftNoticeContent(kind):''}</div>`;}
function clearInventoryDraft(kind,owner=inventoryDraftOwner(),draftId){
if(!owner)return;try{const key=inventoryDraftKey(kind,owner);if(draftId){const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.draftId!==draftId)return;}localStorage.removeItem(key);if(owner===inventoryDraftOwner())ACCOUNT_INVENTORY_DRAFTS.get(kind)?.controller.save(kind==='movement'&&movementDelivery()?.batches.length?{...inventoryDraftSnapshot(kind),active:false,items:[],searchInput:'',draftId:''}:null);}catch{toast('Draft lokal belum berhasil dibersihkan. Periksa History sebelum mengirim ulang.','error');}
}
function prepareInventorySession(kind){
restoreInventoryDraft(kind);const cloud=accountInventoryDraft(kind);if(cloud&&['loading','conflict','error'].includes(cloud.state.status)){toast(cloud.state.message,'warning');return false;}const state=inventoryDraftState(kind);if(state.sessionActive||state.submitting)return false;
state.draftId=crypto.randomUUID();state.delivery='editing';state.draftSaveFailed=false;return true;
}
function inventorySessionFingerprint(kind){const draft=inventoryDraftSnapshot(kind);return JSON.stringify({owner:draft.owner,draftId:draft.draftId,active:draft.active,tanggal:draft.tanggal,items:draft.items});}
function reviewInventorySession(kind){
const state=inventoryDraftState(kind);if(state.submitting||!state.sessionActive)return;if(state.delivery==='uncertain'){if(kind==='movement')resolveMovementDelivery();else toast('Periksa History sebelum mengulang pengiriman yang belum terkonfirmasi.','warning');return;}
if(!getPermissions().canCreate){toast('Hanya PIC atau Developer yang bisa mengirim data.','error');return;}
if(!(kind==='cycle-count'?canSubmitCycle():canSubmitMovement())){toast(kind==='cycle-count'?'Lengkapi Aktual semua item.':'Lengkapi tujuan dan qty semua item.','error');return;}
if(!document.getElementById('confirmModalRoot')){toast('Dialog konfirmasi belum tersedia. Muat ulang halaman; draft tetap disimpan.','error');return;}
persistInventoryDraft(kind);const fingerprint=inventorySessionFingerprint(kind);
const title=kind==='cycle-count'?'Cycle Count':'Movement';
const rows=state.sessionItems.map(item=>kind==='cycle-count'?`<li><strong>${esc(item.sku)} • ${esc(item.nama)}</strong><span>Lokasi: ${esc(item.lokasi)}</span><span>Stok: ${esc(item.stok)} • Aktual: ${esc(item.aktual)} • Selisih: ${Number(item.aktual)-Number(item.stok)}</span>${item.catatan?`<span>Catatan: ${esc(item.catatan)}</span>`:''}</li>`:`<li><strong>${esc(item.sku)} • ${esc(item.nama)}</strong><span>From: ${esc(item.lokasi)} → To: ${esc(item.to)}</span><span>Qty: ${esc(item.stokAktual)}</span></li>`).join('');
const uncertain=state.delivery==='uncertain'?"<p class='state-error'>Pengiriman sebelumnya belum terkonfirmasi. Periksa History terlebih dahulu; data mungkin sudah tersimpan.</p>":'';
showConfirmModal({title:'Konfirmasi '+title,confirmText:'Kirim Data',cancelText:'Kembali',allowHtmlMessage:true,message:`<div class='session-review'><p><strong>${state.sessionItems.length} item</strong>${kind==='cycle-count'?` • Tanggal: ${esc(formatDateOnly(state.tanggal))}`:''}</p>${uncertain}<ul class='session-review-items'>${rows}</ul><p>Tinjau data di atas sebelum mengirim.</p></div>`,onConfirm:()=>{
if(state.submitting)return;if(fingerprint!==inventorySessionFingerprint(kind)){toast('Draft berubah. Tinjau kembali sebelum mengirim.','error');return;}
if(!getPermissions().canCreate){toast('Akses pengiriman tidak tersedia.','error');return;}
return kind==='cycle-count'?sendCycleSession():sendMovementSession();
}});
}
function beginInventorySending(kind){const state=inventoryDraftState(kind);state.submitting=true;state.delivery='sending';persistInventoryDraft(kind);return {owner:inventoryDraftOwner(),draftId:state.draftId};}
function inventoryOperationMatches(kind,operation){return operation.owner===inventoryDraftOwner()&&operation.draftId===inventoryDraftState(kind).draftId;}
function markInventoryUncertain(kind,operation){
try{const key=inventoryDraftKey(kind,operation.owner),saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.draftId===operation.draftId){saved.delivery='uncertain';localStorage.setItem(key,JSON.stringify(saved));if(operation.owner===inventoryDraftOwner())ACCOUNT_INVENTORY_DRAFTS.get(kind)?.controller.save({...saved,updatedAt:undefined});}}catch{}
if(inventoryOperationMatches(kind,operation)){inventoryDraftState(kind).delivery='uncertain';updateInventoryDraftNotice(kind);}
}
function finishInventorySession(kind,operation){
clearInventoryDraft(kind,operation.owner,operation.draftId);if(!inventoryOperationMatches(kind,operation))return false;
const state=inventoryDraftState(kind);state.sessionActive=false;state.searchInput='';state.search='';state.sessionItems=[];state.delivery='editing';if(kind==='cycle-count')state.tanggal='';return true;
}
function disableInventorySessionControls(kind,disabled){
const selector=kind==='cycle-count'?"#ccTanggal,#ccSearch,[data-cc],[data-cc-action],[onclick='ccCancelSession()']":"#movementSearchInput,[data-mvm],[data-mvm-action],[onclick='mvCancelSession()']";
document.querySelectorAll(selector).forEach(el=>{el.disabled=disabled;});
}

const CYCLE_STATE={sessionActive:false,tanggal:"",searchInput:"",search:"",searchTimer:null,sessionItems:[],submitting:false};
let cycleHistoryPage=1;
let cycleHistoryPageSize=10;
let CYCLE_HISTORY_REMOTE={rows:[],total:0,page:1,limit:10,status:"idle",error:"",requestId:0};
const HISTORY_EDIT_STATE={cycle:{},movement:{}};
async function loadCycleCountHistory({force=false}={}){
  if(CYCLE_HISTORY_REMOTE.status==="loading"&&!force)return;
  const requestId=++CYCLE_HISTORY_REMOTE.requestId;
  CYCLE_HISTORY_REMOTE={...CYCLE_HISTORY_REMOTE,status:"loading",error:"",requestId,page:cycleHistoryPage,limit:cycleHistoryPageSize};
  renderCycleHistory();
  try{
    const headers=await getAuthHeaders();
    const res=await fetch(`/api/cycle-count?page=${cycleHistoryPage}&limit=${cycleHistoryPageSize}`,{headers});
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(data?.message||`HTTP ${res.status}`);
    if(!Array.isArray(data?.rows)||!Number.isFinite(Number(data?.total)))throw new Error("Response history cycle count tidak valid");
    if(requestId!==CYCLE_HISTORY_REMOTE.requestId)return;
    CYCLE_HISTORY_REMOTE={rows:data.rows.map(r=>({...r,nama:r.nama_barang??r.nama??""})),total:Number(data.total),page:Number(data.page)||cycleHistoryPage,limit:Number(data.limit)||cycleHistoryPageSize,status:"success",error:"",requestId};
  }catch(err){
    if(requestId!==CYCLE_HISTORY_REMOTE.requestId)return;
    CYCLE_HISTORY_REMOTE={...CYCLE_HISTORY_REMOTE,rows:[],total:0,status:"error",error:err?.message||"Gagal memuat history cycle count",requestId};
  }
  renderCycleHistory();
}
function ensureCycleHistoryLoaded(){
  const samePage=CYCLE_HISTORY_REMOTE.page===cycleHistoryPage&&CYCLE_HISTORY_REMOTE.limit===cycleHistoryPageSize;
  if(CYCLE_HISTORY_REMOTE.status==="success"&&samePage)return Promise.resolve();
  return loadCycleCountHistory();
}
function retryCycleCountHistory(){return loadCycleCountHistory({force:true});}
function getQty(item){const qtySystem=Number(item?.stok_akhir??item?.stokAkhir??item?.qty??item?.availableQty??0);return Number.isFinite(qtySystem)?qtySystem:0;}
function getCycleSourceRows(){return cycleStockSearch?.state.rows||[];}
function getCycleCandidates(){return getCycleSourceRows();}
let cycleStockSearch=null,cycleStockSearchOwner=null;
function ensureCycleStockSearch(){const owner=authRequestGeneration;if(!cycleStockSearch||cycleStockSearchOwner!==owner){cycleStockSearch?.dispose();cycleStockSearchOwner=owner;cycleStockSearch=createMovementStockSearch({endpoint:'/api/cycle-count/search',isCurrent:()=>owner===authRequestGeneration,onState:()=>{if(getActivePage()==='cycle-count')paintCycleSearchResults();}});}return cycleStockSearch;}
function renderCycleSearchResults(){ensureCycleStockSearch().search(CYCLE_STATE.sessionActive?CYCLE_STATE.search:'');paintCycleSearchResults();}

function cycleItemKey(item){return `${clean(item.sku)}__${clean(item.lokasi)}`;}
function cycleDiffBadge(item){const diff=(Number(item.aktual)-Number(item.stok));return diff===0?"<span class='badge b-ok'>Sesuai</span>":"<span class='badge b-warn'>Ada Selisih</span>";}
function formatTanggal(date){const d=new Date(date);const day=String(d.getDate()).padStart(2,"0");const month=String(d.getMonth()+1).padStart(2,"0");const year=d.getFullYear();return `${day}/${month}/${year}`;}
function formatInputDate(date){const d=new Date(date);const month=String(d.getMonth()+1).padStart(2,"0");const day=String(d.getDate()).padStart(2,"0");return `${d.getFullYear()}-${month}-${day}`;}
function canSubmitCycle(){return CYCLE_STATE.sessionItems.length>0&&CYCLE_STATE.sessionItems.every(it=>Number.isFinite(it.aktual));}
function buildCycleHistoryRows(){return [...(CYCLE_HISTORY_REMOTE.rows||[])];}
function renderCycleHistory(){const tbody=document.querySelector('#ccHistoryBody');if(!tbody)return;const info=document.getElementById('ccHistoryInfo');const prev=document.getElementById('ccHistoryPrev');const next=document.getElementById('ccHistoryNext');const sizeSel=document.getElementById('ccHistoryPageSize');const rows=buildCycleHistoryRows();const total=CYCLE_HISTORY_REMOTE.total||0;const start=(cycleHistoryPage-1)*cycleHistoryPageSize;const totalPages=Math.max(1,Math.ceil(total/cycleHistoryPageSize));if(sizeSel)sizeSel.value=String(cycleHistoryPageSize);if(info)info.textContent=`Menampilkan ${total?start+1:0}-${Math.min(start+rows.length,total)} dari ${total} data`;if(prev)prev.disabled=CYCLE_HISTORY_REMOTE.status==="loading"||cycleHistoryPage<=1;if(next)next.disabled=CYCLE_HISTORY_REMOTE.status==="loading"||cycleHistoryPage>=totalPages;if(CYCLE_HISTORY_REMOTE.status==="loading"||CYCLE_HISTORY_REMOTE.status==="idle"){tbody.innerHTML="<tr><td colspan='10'><div class='state'>Memuat history cycle count...</div></td></tr>";return;}if(CYCLE_HISTORY_REMOTE.status==="error"){tbody.innerHTML=`<tr><td colspan='10'><div class='state cc-history-error'><strong>Gagal memuat history cycle count</strong><span>${esc(CYCLE_HISTORY_REMOTE.error)}</span><button class='btn-ghost' type='button' data-cc-history-retry>Coba Lagi</button></div></td></tr>`;return;}if(!total){tbody.innerHTML="<tr><td colspan='10'><div class='state'>Belum ada history cycle count.</div></td></tr>";return;}const frag=document.createDocumentFragment();rows.forEach(r=>{const edit=HISTORY_EDIT_STATE.cycle[r.rowNumber];const tr=document.createElement('tr');const row=edit||r;const diff=(Number(row.aktual)-Number(row.stok))||0;if(edit){tr.innerHTML=`<td><input data-cch-edit='tanggal' data-row='${r.rowNumber}' value='${esc(edit.tanggal||"")}'></td><td><input data-cch-edit='lokasi' data-row='${r.rowNumber}' value='${esc(edit.lokasi||"")}'></td><td><input data-cch-edit='sku' data-row='${r.rowNumber}' value='${esc(edit.sku||"")}'></td><td><input data-cch-edit='nama' data-row='${r.rowNumber}' value='${esc(edit.nama||"")}'></td><td><input type='number' data-cch-edit='stok' data-row='${r.rowNumber}' value='${esc(edit.stok)}'></td><td><input type='number' data-cch-edit='aktual' data-row='${r.rowNumber}' value='${esc(edit.aktual)}'></td><td>${diff}</td><td><input data-cch-edit='catatan' data-row='${r.rowNumber}' value='${esc(edit.catatan||"")}'></td><td>${cycleDiffBadge(edit)}</td><td><button class='btn-ghost' data-cch-action='save' data-row='${r.rowNumber}'>Simpan</button> <button class='btn-ghost' data-cch-action='cancel' data-row='${r.rowNumber}'>Batal</button></td>`;}else{tr.innerHTML=`<td class='editable-cell' data-cch-field='tanggal' data-row='${r.rowNumber}'>${esc(formatDateOnly(r.tanggal))}</td><td class='editable-cell' data-cch-field='lokasi' data-row='${r.rowNumber}'>${esc(r.lokasi)}</td><td class='editable-cell' data-cch-field='sku' data-row='${r.rowNumber}'>${esc(r.sku)}</td><td class='editable-cell' data-cch-field='nama' data-row='${r.rowNumber}'>${esc(r.nama)}</td><td class='editable-cell' data-cch-field='stok' data-row='${r.rowNumber}'>${r.stok}</td><td class='editable-cell' data-cch-field='aktual' data-row='${r.rowNumber}'>${r.aktual}</td><td>${diff}</td><td class='editable-cell' data-cch-field='catatan' data-row='${r.rowNumber}'>${esc(r.catatan||"-")}</td><td>${cycleDiffBadge(r)}</td><td><button class='icon-btn danger' title='Hapus' aria-label='Hapus data' data-cch-action='delete' data-row='${r.rowNumber}'><i data-lucide='trash-2'></i></button></td>`;}frag.appendChild(tr);});tbody.replaceChildren(frag);if(window.lucide&&typeof window.lucide.createIcons==='function')window.lucide.createIcons();}
function paintCycleSearchResults(){const tbody=document.querySelector('#ccSearchResultsBody');if(!tbody)return;const candidates=CYCLE_STATE.sessionActive?getCycleCandidates(CYCLE_STATE.search):[];if(!candidates.length){const status=cycleStockSearch?.state.status,query=String(CYCLE_STATE.search||'').trim();const message=status==='loading'?'Mencari stok…':status==='error'?"Pencarian gagal. <button type='button' class='btn-ghost' data-cycle-search-retry>Coba lagi</button>":query.length>=2?'SKU / nama / lokasi tidak ditemukan pada stok tersedia.':'Ketik minimal 2 karakter SKU / nama / lokasi.';tbody.innerHTML=`<tr><td colspan='5'><div class='state cc-state' role='status'>${message}</div></td></tr>`;return;}const frag=document.createDocumentFragment();candidates.forEach(c=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${esc(c.lokasi)}</td><td>${esc(c.sku)}</td><td>${esc(c.nama)}</td><td>${esc(c.stok_akhir)}</td><td><button class='btn-ghost' data-cc-action='add' data-sku='${encAttr(c.sku)}' data-lok='${encAttr(c.lokasi)}'>Tambah</button></td>`;frag.appendChild(tr);});tbody.replaceChildren(frag);disableInventorySessionControls('cycle-count',CYCLE_STATE.submitting);}
function renderCycleSessionTable(){persistInventoryDraft('cycle-count');disableInventorySessionControls('cycle-count',CYCLE_STATE.submitting);const tbody=document.querySelector('#ccSessionBody');if(!tbody)return;const submitBtn=document.getElementById('ccSubmitBtn');if(submitBtn){submitBtn.disabled=!canSubmitCycle()||CYCLE_STATE.submitting;submitBtn.textContent=CYCLE_STATE.submitting?"Menyimpan...":"Konfirmasi & Kirim";}if(!CYCLE_STATE.sessionItems.length){tbody.innerHTML="<tr><td colspan='9'><div class='state cc-state'>Belum ada item dalam session.</div></td></tr>";return;}const frag=document.createDocumentFragment();CYCLE_STATE.sessionItems.forEach((r,i)=>{const diff=(Number(r.aktual)-Number(r.stok))||0;const tr=document.createElement('tr');tr.dataset.idx=String(i);tr.innerHTML=`<td>${esc(r.lokasi)}</td><td>${esc(r.sku)}</td><td>${esc(r.nama)}</td><td>${r.stok}</td><td><input type='number' data-cc='aktual' data-idx='${i}' value='${r.aktual??""}'></td><td><input data-cc='ct' data-idx='${i}' value='${esc(r.catatan||"")}'></td><td data-cc-cell='diff'>${diff}</td><td data-cc-cell='st'>${cycleDiffBadge(r)}</td><td><button class='btn-ghost' data-cc-action='remove' data-idx='${i}'>Hapus</button></td>`;frag.appendChild(tr);});tbody.replaceChildren(frag);disableInventorySessionControls('cycle-count',CYCLE_STATE.submitting);}
function renderCycleCountPage(){if(!cycleCountApp)return;restoreInventoryDraft('cycle-count');cycleCountApp.innerHTML=`<div class='card cc-card cc-section'><div class='section-header cc-main-header'><div class='cc-action-stack'>${CYCLE_STATE.sessionActive?"<button class='btn-ghost' onclick='ccCancelSession()'>Batal Cycle Count</button>":""}<button class='btn-primary' onclick='ccStartSession()' ${(!getPermissions().canCreate||CYCLE_STATE.sessionActive)?"disabled":""}>Mulai Cycle Count</button>${CYCLE_STATE.sessionActive?"<button id='ccSubmitBtn' class='btn-primary' onclick='ccSubmitSession()'>Konfirmasi & Kirim</button>":""}</div></div>${renderInventoryDraftNotice('cycle-count')}${CYCLE_STATE.sessionActive?`<div class='cc-section'><div class='cc-filter-row'><label><span>Tanggal</span><input id='ccTanggal' type='date' class='search-lg' value='${esc(CYCLE_STATE.tanggal||formatInputDate(new Date()))}'></label><label><span>Cari SKU / nama barang / lokasi</span><input id='ccSearch' class='search-lg' placeholder='Cari SKU / nama barang / lokasi' value='${esc(CYCLE_STATE.searchInput)}'></label></div></div><div class='cc-section'><div class='table-wrap cc-table-wrap cc-search-wrap'><table><thead><tr><th>Lokasi</th><th>SKU</th><th>Nama Barang</th><th>STOK</th><th>Aksi</th></tr></thead><tbody id='ccSearchResultsBody'></tbody></table></div></div><div class='cc-section'><h4>Cycle Count Berjalan</h4><div class='table-wrap cc-table-wrap cc-session-wrap'><table><thead><tr><th>Lokasi</th><th>SKU</th><th>Nama Barang</th><th>STOK</th><th>Aktual</th><th>Catatan</th><th>Selisih</th><th>Status</th><th>Aksi</th></tr></thead><tbody id='ccSessionBody'></tbody></table></div></div>`:`<div class='cc-empty-state'><i data-lucide='clipboard-check'></i><h4>Belum ada cycle count berjalan</h4><p>Klik Mulai Cycle Count untuk memilih SKU dan input stok aktual.</p></div>`}</div><div class='card cc-card cc-section'><div class='section-header'><h4>History Cycle Count</h4></div><div class='table-wrap cc-table-wrap'><table><thead><tr><th>Tanggal</th><th>Lokasi</th><th>SKU</th><th>Nama Barang</th><th>STOK</th><th>Aktual</th><th>Selisih</th><th>Catatan</th><th>Status</th><th>Aksi</th></tr></thead><tbody id='ccHistoryBody'></tbody></table></div><div class='mv-pagination'><span id='ccHistoryInfo'>Menampilkan 0-0 dari 0 data</span><div class='row'><select id='ccHistoryPageSize'><option value='10'>10</option><option value='25'>25</option><option value='50'>50</option></select><button id='ccHistoryPrev' class='btn-ghost'>Prev</button><button id='ccHistoryNext' class='btn-ghost'>Next</button></div></div></div>`;if(window.lucide&&typeof window.lucide.createIcons==="function")window.lucide.createIcons();if(CYCLE_STATE.sessionActive){renderCycleSearchResults();renderCycleSessionTable();}renderCycleHistory();ensureCycleHistoryLoaded();}
window.ccStartSession=()=>{if(!prepareInventorySession('cycle-count'))return;CYCLE_STATE.sessionActive=true;CYCLE_STATE.tanggal=formatInputDate(new Date());CYCLE_STATE.search="";CYCLE_STATE.searchInput="";CYCLE_STATE.sessionItems=[];renderCycleCountPage();};
window.ccCancelSession=()=>{if(CYCLE_STATE.submitting)return;showConfirmModal({title:'Batal Cycle Count',message:'Batalkan cycle count yang sedang berjalan?',confirmText:'Ya, Batalkan',cancelText:'Kembali',type:'danger',onConfirm:()=>{if(CYCLE_STATE.submitting)return;clearInventoryDraft('cycle-count');CYCLE_STATE.sessionActive=false;CYCLE_STATE.tanggal="";CYCLE_STATE.search="";CYCLE_STATE.searchInput="";CYCLE_STATE.sessionItems=[];CYCLE_STATE.submitting=false;renderCycleCountPage();}});};
function addCycleItem(source){if(CYCLE_STATE.submitting)return;const qtySystem=getQty(source);const newItem={...source,stok:qtySystem,aktual:null,catatan:""};const key=cycleItemKey(newItem);if(CYCLE_STATE.sessionItems.some(it=>cycleItemKey(it)===key)){toast('SKU/lokasi sudah ada di session.','error');return;}CYCLE_STATE.sessionItems.push(newItem);renderCycleSessionTable();toast('Item ditambahkan','success');}
window.ccAddItem=(skuEnc,lokEnc)=>{const sku=decodeURIComponent(skuEnc),lokasi=decodeURIComponent(lokEnc);const source=getCycleSourceRows().find(r=>clean(r.sku)===clean(sku)&&clean(r.lokasi)===clean(lokasi));if(!source)return;addCycleItem(source);};
window.ccRemoveItem=(idx)=>{if(CYCLE_STATE.submitting)return;CYCLE_STATE.sessionItems.splice(idx,1);renderCycleSessionTable();};
window.ccSubmitSession=()=>reviewInventorySession('cycle-count');
async function sendCycleSession(){if(CYCLE_STATE.submitting)return;if(!canSubmitCycle()){toast('Lengkapi Aktual semua item.','error');return;}const operation=beginInventorySending('cycle-count');let saved=false;renderCycleSessionTable();try{await accountInventoryDraft('cycle-count')?.flush();const tanggal=CYCLE_STATE.tanggal?formatTanggal(CYCLE_STATE.tanggal):formatTanggal(new Date());const payload={tanggal,items:CYCLE_STATE.sessionItems.map(it=>({lokasi:it.lokasi,sku:it.sku,nama_barang:it.nama,stok:Number(it.stok)||0,aktual:Number(it.aktual),catatan:it.catatan||""}))};const res=await fetch('/api/cycle-count',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});const data=await res.json();if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal menyimpan cycle count');saved=true;if(!finishInventorySession('cycle-count',operation))return;toast('Cycle count berhasil disimpan','success');logActivitySafe({action:'SUBMIT_CYCLE_COUNT',module:'Cycle Count',detail:`Submit cycle count ${payload.items.length} item`,status:'SUCCESS',metadata:{items:payload.items.length}});await loadCycleCountHistory({force:true});if(typeof syncData==='function')await syncData({silent:true});}catch(err){if(!saved)markInventoryUncertain('cycle-count',operation);if(inventoryOperationMatches('cycle-count',operation))toast(saved?'Cycle count tersimpan, tetapi refresh data belum berhasil.':err?.message||'Pengiriman belum terkonfirmasi. Periksa History sebelum mengirim ulang.','error');}finally{if(inventoryOperationMatches('cycle-count',operation)){CYCLE_STATE.submitting=false;renderCycleCountPage();}}}

async function updateHistoryCell(type,module,rowData,field,newValue,oldValue){const wrapper=type==='movement'?document.querySelector('#mvHistoryBody')?.closest('.table-wrap'):document.querySelector('#ccHistoryBody')?.closest('.table-wrap');const scrollTop=wrapper?.scrollTop||0;const scrollLeft=wrapper?.scrollLeft||0;const url=type==='movement'?'/api/movement/cell':'/api/cycle-count/cell';const rowNumber=Number(rowData?.rowNumber);const movementFieldMap={nama:'namaBarang',stok_lokasi_awal:'stokDiLokasiAwal',stok_aktual:'stokAktual'};const apiField=type==='movement'?(movementFieldMap[field]||field):field;const res=await fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({rowNumber,field:apiField,value:newValue})});const data=await res.json();if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal update data');if(type==='movement'){const target=(MOVEMENT_HISTORY_REMOTE.rows||[]).find(r=>Number(r.rowNumber)===rowNumber);if(target)target[field]=newValue;renderMovementHistory();}else{const target=(CYCLE_HISTORY_REMOTE.rows||[]).find(r=>Number(r.rowNumber)===rowNumber);if(target)target[field]=newValue;renderCycleHistory();}await new Promise(resolve=>requestAnimationFrame(resolve));const nextWrapper=type==='movement'?document.querySelector('#mvHistoryBody')?.closest('.table-wrap'):document.querySelector('#ccHistoryBody')?.closest('.table-wrap');if(nextWrapper){nextWrapper.scrollTop=scrollTop;nextWrapper.scrollLeft=scrollLeft;}toast(`${module} berhasil diupdate`,'success');logActivitySafe({action:type==='movement'?'EDIT_MOVEMENT':'EDIT_CYCLE_COUNT',module,detail:`[EDIT] ${field}
SKU: ${rowData?.sku||'-'}
${oldValue||'-'} → ${newValue||'-'}`,status:'SUCCESS',metadata:{rowNumber,sku:rowData?.sku||'',field,oldValue,newValue}});} 
document.addEventListener('input',e=>{if(CYCLE_STATE.submitting&&(e.target?.id==='ccTanggal'||e.target?.id==='ccSearch'||e.target?.dataset?.cc))return;if(e.target?.id==='ccTanggal'){CYCLE_STATE.tanggal=e.target.value||'';persistInventoryDraft('cycle-count');return;}if(e.target?.id==='ccSearch'){CYCLE_STATE.searchInput=e.target.value;persistInventoryDraft('cycle-count');CYCLE_STATE.search=CYCLE_STATE.searchInput;renderCycleSearchResults();return;}if(e.target?.id==='ccHistoryPageSize'){cycleHistoryPageSize=Number(e.target.value)||10;cycleHistoryPage=1;loadCycleCountHistory({force:true});return;}if(e.target?.dataset?.cc){const idx=Number(e.target.dataset.idx);const row=CYCLE_STATE.sessionItems[idx];if(!row)return;if(e.target.dataset.cc==='aktual'){const n=e.target.value.trim()===''?NaN:Number(e.target.value);row.aktual=Number.isFinite(n)?n:null;}if(e.target.dataset.cc==='ct')row.catatan=e.target.value||"";persistInventoryDraft('cycle-count');const tr=e.target.closest('tr');if(tr){const diff=(Number(row.aktual)-Number(row.stok))||0;const diffCell=tr.querySelector("[data-cc-cell='diff']"),stCell=tr.querySelector("[data-cc-cell='st']");if(diffCell)diffCell.textContent=String(diff);if(stCell)stCell.innerHTML=cycleDiffBadge(row);}const submitBtn=document.getElementById('ccSubmitBtn');if(submitBtn)submitBtn.disabled=!canSubmitCycle()||CYCLE_STATE.submitting;}});
document.addEventListener('click',e=>{if(e.target?.closest('[data-cycle-search-retry]')){ensureCycleStockSearch().search(CYCLE_STATE.search,{force:true});return;}const btn=e.target?.closest('[data-cc-action]');if(!btn)return;if(btn.dataset.ccAction==='add')ccAddItem(btn.dataset.sku||"",btn.dataset.lok||"");if(btn.dataset.ccAction==='remove')ccRemoveItem(Number(btn.dataset.idx));});



let catalogController=null,catalogGeneration=-1;
function renderCatalogPage(){const root=document.getElementById('catalogApp');if(!root)return;if(catalogController&&catalogGeneration===authRequestGeneration){catalogController.resume();return;}catalogController?.dispose();const generation=authRequestGeneration;catalogGeneration=generation;catalogController=mountCatalog(root,{navigate:navigateToSku,isCurrent:()=>generation===authRequestGeneration,isVisible:()=>getActivePage()==='catalog',fetchFn:async(url,options)=>{const {res,data}=await fetchJsonSafe(url,options);return {ok:res.ok,status:res.status,json:async()=>data};}});}
let fileManagerController=null,fileManagerGeneration=-1;
function renderFileManagerPage(){const root=document.getElementById('fileManagerRoot');if(!root)return;if(fileManagerController&&fileManagerGeneration===authRequestGeneration)return;fileManagerController?.dispose();const generation=authRequestGeneration;fileManagerGeneration=generation;fileManagerController=mountFileManager(root,{confirm:showConfirmModal,notify:toast,isCurrent:()=>generation===authRequestGeneration});}
const ARCHIVE_SOURCES=BUILTIN_ARCHIVE_SOURCES.map(source=>({...source}));
let archiveSourcesLoaded=false,archiveSourcesPromise=null,archiveSourcesError='',archiveManagerController=null;
async function loadArchiveSources({force=false}={}){
 if(archiveSourcesPromise)return archiveSourcesPromise;if(archiveSourcesLoaded&&!force)return;
 const generation=authRequestGeneration;
 archiveSourcesPromise=(async()=>{try{const {res,data}=await fetchJsonSafe('/api/archive-sources',{cache:'no-store'});if(!res.ok||!data?.success)throw Error(data?.message||'Spreadsheet tambahan belum dapat dimuat.');if(generation!==authRequestGeneration)return;
 const builtins=data.builtins||BUILTIN_ARCHIVE_SOURCES;const seen=new Set(builtins.map(source=>source.spreadsheetId));ARCHIVE_SOURCES.splice(0,ARCHIVE_SOURCES.length,...builtins.map(source=>({...source})),...(data.items||[]).filter(item=>{if(seen.has(item.spreadsheetId))return false;seen.add(item.spreadsheetId);return true;}));archiveSourcesLoaded=true;archiveSourcesError='';
 if(ARCHIVE_STATE.selectedSpreadsheetKey&&!getArchiveActiveSource()){++ARCHIVE_STATE.requestId;ARCHIVE_STATE.loadingList=false;ARCHIVE_STATE.loadingData=false;ARCHIVE_STATE.selectedSpreadsheetKey='';ARCHIVE_STATE.selectedSheet='';ARCHIVE_STATE.sheetList=[];ARCHIVE_STATE.cache={};}
 }catch(error){if(generation===authRequestGeneration)archiveSourcesError=error.message;}finally{if(generation===authRequestGeneration){archiveSourcesPromise=null;if(getActivePage()==='arsip')renderArchivePage();}}})();return archiveSourcesPromise;
}
function renderArchiveManagerPage(){const root=document.getElementById('archiveSourceManager');if(!root||!canManageArchiveSources())return;archiveManagerController?.dispose();const generation=authRequestGeneration;archiveManagerController=mountArchiveSourceManager(root,{isCurrent:()=>generation===authRequestGeneration,confirm:showConfirmModal,notify:toast,onChanged:async()=>{await loadArchiveSources({force:true});logActivitySafe({action:'UPDATE_ARCHIVE_SOURCES',module:'Kelola Arsip',detail:'Memperbarui daftar spreadsheet Arsip',status:'SUCCESS'});}});}
const ARCHIVE_STATE={sheetList:[],selectedSpreadsheetKey:"",selectedSheet:"",cache:{},loadingList:false,loadingData:false,refreshing:false,listError:"",dataError:"",controller:null,requestId:0,searchInput:"",search:"",searchTimer:null,searchToken:0,minSearchLength:2,sortColumn:"",sortDirection:"asc",columnFilter:"all",columnFilters:{},openFilterColumn:"",filterOptionCache:{},filterSearchDraft:{},page:1,pageSize:100,lastLoadedAt:{}};
function getArchiveSourceByKey(key){return ARCHIVE_SOURCES.find(src=>src.key===key)||null;}
function getArchiveActiveSource(){return getArchiveSourceByKey(ARCHIVE_STATE.selectedSpreadsheetKey);}
function buildArchiveCacheKey(spreadsheetId,sheetName){return `${spreadsheetId}::${sheetName}`;}

function bindArchiveEvents(){document.addEventListener('keydown',event=>{if(event.target.id==='archiveAddress'&&event.key==='Enter'){event.preventDefault();archiveGoto(event.target.value);}});document.addEventListener('focusin',event=>{const cell=event.target.closest('[data-archive-row][data-archive-col]');if(!cell)return;const address=document.getElementById('archiveAddress');if(address)address.value=cell.dataset.archiveCol+cell.dataset.archiveRow;const value=document.getElementById('archiveCellValue');if(value){const d=describeEditableTableCell(cell);value.textContent=cell.querySelector('[data-grid-editor]')?.value??(cell.classList.contains('sheet-cell-dirty')?cell.textContent:d?.value??cell.textContent);}});document.addEventListener('click',event=>{if(event.target.closest('[data-retry-archive-sources]'))void loadArchiveSources({force:true});});document.addEventListener("change",e=>{if(e.target?.id==="archiveSpreadsheetSelect"){selectArchiveSpreadsheet(e.target.value);return;}if(e.target?.id==="archiveSheetSelect")selectArchiveSheet(e.target.value);if(e.target?.id==="archiveSortColumn"){if(archiveDraftGuard()){renderArchivePage();return;}ARCHIVE_STATE.sortColumn=e.target.value;ARCHIVE_STATE.page=1;renderArchivePage();}if(e.target?.id==="archiveSortDir"){if(archiveDraftGuard()){renderArchivePage();return;}ARCHIVE_STATE.sortDirection=e.target.value;ARCHIVE_STATE.page=1;renderArchivePage();}if(e.target?.id==="archiveColumnFilter"){if(archiveDraftGuard()){renderArchivePage();return;}ARCHIVE_STATE.columnFilter=e.target.value;ARCHIVE_STATE.page=1;renderArchivePage();}if(e.target?.matches("[data-archive-filter-value]")){updateArchiveValueFilter(e.target.dataset.archiveFilterColumn,e.target.dataset.archiveFilterValue||"",e.target.checked,e.target.hasAttribute("data-archive-filter-empty"));return;}if(e.target?.matches("[data-archive-page-size]")){ARCHIVE_STATE.pageSize=Number(e.target.value)||25;ARCHIVE_STATE.page=1;renderArchiveTableOnly();}});document.addEventListener("input",e=>{if(e.target?.matches("[data-archive-filter-search]")){const raw=String(e.target.value||"");ARCHIVE_STATE.filterSearchDraft[e.target.dataset.archiveFilterSearch]=raw;const query=raw.trim().toLocaleLowerCase("id");e.target.closest("[data-archive-filter-menu]")?.querySelectorAll("[data-archive-filter-item]").forEach(option=>{option.hidden=!!query&&!String(option.textContent||"").toLocaleLowerCase("id").includes(query);});return;}if(e.target?.id!=="archiveSearch")return;if(archiveDraftGuard()){e.target.value=ARCHIVE_STATE.searchInput;return;}ARCHIVE_STATE.searchInput=e.target.value||"";const debounceToken=++ARCHIVE_STATE.searchToken;clearTimeout(ARCHIVE_STATE.searchTimer);ARCHIVE_STATE.searchTimer=setTimeout(()=>{if(debounceToken!==ARCHIVE_STATE.searchToken)return;const rawInput=String(ARCHIVE_STATE.searchInput||"").trim();ARCHIVE_STATE.search=rawInput.length>=ARCHIVE_STATE.minSearchLength?rawInput:"";ARCHIVE_STATE.page=1;renderArchiveTableOnly();},380);});document.addEventListener("keydown",e=>{if(e.key!=="Enter"||!e.target?.matches("[data-archive-filter-search]"))return;e.preventDefault();applyArchiveContainsFilter(e.target.dataset.archiveFilterSearch,e.target.value);});document.addEventListener("click",e=>{if(e.target?.closest("#archiveRefreshBtn"))softRefreshArchive();if(e.target?.closest('[data-retry-archive]')){ARCHIVE_STATE.dataError='';selectArchiveSheet(ARCHIVE_STATE.selectedSheet);return;}if(e.target?.closest('[data-retry-archive-list]')){ARCHIVE_STATE.sheetList=[];ARCHIVE_STATE.listError='';ensureArchiveList();return;}const pg=e.target?.closest("[data-archive-page]");if(pg){ARCHIVE_STATE.page=Math.max(1,ARCHIVE_STATE.page+(Number(pg.dataset.archivePage)||0));renderArchiveTableOnly();return;}const toggle=e.target?.closest("[data-archive-filter-toggle]");if(toggle){toggleArchiveFilter(toggle.dataset.archiveFilterToggle,toggle);return;}const option=e.target?.closest("[data-archive-filter-option]");if(option){setArchiveColumnFilter(option.dataset.archiveFilterColumn,option.dataset.archiveFilterOption,option.dataset.archiveFilterValue||"");return;}const apply=e.target?.closest("[data-archive-filter-apply]");if(apply){const input=document.querySelector(`[data-archive-filter-search="${CSS.escape(apply.dataset.archiveFilterApply)}"]`);applyArchiveContainsFilter(apply.dataset.archiveFilterApply,input?.value||"");return;}const reset=e.target?.closest("[data-archive-filter-reset]");if(reset){resetArchiveColumnFilter(reset.dataset.archiveFilterReset);return;}if(e.target?.closest("[data-archive-reset-all]")){ARCHIVE_STATE.columnFilters={};ARCHIVE_STATE.openFilterColumn="";ARCHIVE_STATE.page=1;renderArchiveTableOnly();return;}if(!e.target?.closest("[data-archive-filter-menu]")){ARCHIVE_STATE.openFilterColumn="";document.querySelectorAll("[data-archive-filter-menu]").forEach(m=>m.hidden=true);}});}
function normalizeArchiveCell(value){return String(value??"").trim();}
function parseArchiveSheetFlexible(values,options){return parseArchiveGrid(values,options);}
async function fetchArchiveSheetList(spreadsheetId){const {res,data}=await fetchJsonSafe('/api/archive-data?'+new URLSearchParams({spreadsheetId}));if(!res.ok||!data?.success)throw Error(data?.message||'Daftar sheet belum dapat dimuat.');return data.sheets;}
async function fetchArchiveSheetData(spreadsheetId,sheetName){const selected=ARCHIVE_STATE.sheetList.find(sheet=>sheet.key===sheetName);if(!selected)throw Error('Sheet tidak ditemukan.');const {res,data}=await fetchJsonSafe('/api/archive-data?'+new URLSearchParams({spreadsheetId,sheet:selected.name}));if(!res.ok||!data?.success)throw Error(data?.message||'Sheet belum dapat dimuat.');return parseArchiveSheetFlexible(data.values||[],data);}
function archiveScope(){const source=getArchiveActiveSource();return source&&ARCHIVE_STATE.selectedSheet?'archive:'+buildArchiveCacheKey(source.spreadsheetId,ARCHIVE_STATE.selectedSheet):'';}
function archiveHasDraft(){const scope=archiveScope();return !!scope&&(editableTablesController?.hasChanges(scope)||false);}
function archiveDraftGuard(){if(!archiveHasDraft())return false;toast('Simpan atau batalkan perubahan Arsip terlebih dahulu.','warning');return true;}
function archiveGoto(address){const source=getArchiveActiveSource(),grid=source&&ARCHIVE_STATE.cache[buildArchiveCacheKey(source.spreadsheetId,ARCHIVE_STATE.selectedSheet)];if(!grid)return;try{const pos=extendArchiveGrid(grid,address);ARCHIVE_STATE.searchInput='';ARCHIVE_STATE.search='';ARCHIVE_STATE.columnFilters={};ARCHIVE_STATE.sortColumn='';ARCHIVE_STATE.page=Math.ceil(pos.row/ARCHIVE_STATE.pageSize);renderArchivePage();requestAnimationFrame(()=>document.querySelector(`[data-archive-row="${pos.row}"][data-archive-col="${pos.address.replace(/\d+$/,'')}"]`)?.focus());}catch(error){toast(error.message,'warning');}}
async function ensureArchiveList(){const source=getArchiveActiveSource();if(!source){ARCHIVE_STATE.sheetList=[];ARCHIVE_STATE.listError="";renderArchivePage();return;}if(ARCHIVE_STATE.sheetList.length||ARCHIVE_STATE.loadingList)return;const generation=authRequestGeneration,key=source.key,requestId=ARCHIVE_STATE.requestId;const current=()=>generation===authRequestGeneration&&key===ARCHIVE_STATE.selectedSpreadsheetKey&&requestId===ARCHIVE_STATE.requestId;ARCHIVE_STATE.loadingList=true;ARCHIVE_STATE.listError="";renderArchivePage();try{const list=await fetchArchiveSheetList(source.spreadsheetId);if(current())ARCHIVE_STATE.sheetList=list;}catch(err){if(current())ARCHIVE_STATE.listError=err.message||"Gagal memuat daftar sheet";}finally{if(current()){ARCHIVE_STATE.loadingList=false;renderArchivePage();}}}
async function selectArchiveSpreadsheet(spreadsheetKey){if(archiveDraftGuard()){const select=document.getElementById("archiveSpreadsheetSelect");if(select)select.value=ARCHIVE_STATE.selectedSpreadsheetKey;return;}++ARCHIVE_STATE.requestId;ARCHIVE_STATE.loadingList=false;ARCHIVE_STATE.loadingData=false;ARCHIVE_STATE.selectedSpreadsheetKey=spreadsheetKey||"";ARCHIVE_STATE.selectedSheet="";ARCHIVE_STATE.sheetList=[];ARCHIVE_STATE.columnFilters={};ARCHIVE_STATE.openFilterColumn="";ARCHIVE_STATE.page=1;ARCHIVE_STATE.dataError="";ARCHIVE_STATE.listError="";if(!spreadsheetKey){renderArchivePage();return;}await ensureArchiveList();}
async function selectArchiveSheet(sheetName){if(archiveDraftGuard()){const select=document.getElementById("archiveSheetSelect");if(select)select.value=ARCHIVE_STATE.selectedSheet;return;}ARCHIVE_STATE.selectedSheet=sheetName||"";ARCHIVE_STATE.searchInput="";ARCHIVE_STATE.search="";ARCHIVE_STATE.sortColumn="";ARCHIVE_STATE.columnFilter="all";clearTimeout(ARCHIVE_STATE.searchTimer);++ARCHIVE_STATE.searchToken;ARCHIVE_STATE.columnFilters={};ARCHIVE_STATE.openFilterColumn="";ARCHIVE_STATE.page=1;ARCHIVE_STATE.dataError="";ARCHIVE_STATE.loadingData=false;const source=getArchiveActiveSource();if(!sheetName||!source){renderArchivePage();return;}const generation=authRequestGeneration,requestId=ARCHIVE_STATE.requestId;const current=()=>generation===authRequestGeneration&&requestId===ARCHIVE_STATE.requestId&&ARCHIVE_STATE.selectedSheet===sheetName;const cacheKey=buildArchiveCacheKey(source.spreadsheetId,sheetName);if(ARCHIVE_STATE.cache[cacheKey]){renderArchivePage();return;}ARCHIVE_STATE.loadingData=true;renderArchivePage();try{const data=await fetchArchiveSheetData(source.spreadsheetId,sheetName);if(current()){ARCHIVE_STATE.cache[cacheKey]=data;ARCHIVE_STATE.lastLoadedAt[cacheKey]=new Date().toISOString();}}catch(err){if(current())ARCHIVE_STATE.dataError=err.message||"Gagal memuat data sheet";}finally{if(current()){ARCHIVE_STATE.loadingData=false;renderArchivePage();}}}
async function refreshArchive(){if(archiveDraftGuard())return;const source=getArchiveActiveSource();const sheet=ARCHIVE_STATE.selectedSheet;if(!source)return;if(!sheet){ARCHIVE_STATE.sheetList=[];await ensureArchiveList();return;}const cacheKey=buildArchiveCacheKey(source.spreadsheetId,sheet);const hadData=!!ARCHIVE_STATE.cache[cacheKey];ARCHIVE_STATE.refreshing=true;ARCHIVE_STATE.loadingData=!hadData;ARCHIVE_STATE.dataError="";renderArchivePage();try{const fresh=await fetchArchiveSheetData(source.spreadsheetId,sheet);ARCHIVE_STATE.cache[cacheKey]=fresh;ARCHIVE_STATE.filterOptionCache={};ARCHIVE_STATE.lastLoadedAt[cacheKey]=new Date().toISOString();const valid=new Set(fresh.columns||[]);ARCHIVE_STATE.columnFilters=Object.fromEntries(Object.entries(ARCHIVE_STATE.columnFilters).filter(([key])=>valid.has(key)));}catch(err){ARCHIVE_STATE.dataError=err.message||"Gagal refresh data";}finally{ARCHIVE_STATE.loadingData=false;ARCHIVE_STATE.refreshing=false;renderArchivePage();}}

function isEmptyArchiveValue(value){return value==null||String(value).trim()==="";}
function archiveFilterIsActive(filter){if(filter?.mode==='spreadsheet')return !!filter.condition||filter.values!==null;return !!filter&&filter.mode!=="all"&&(filter.mode!=="values"||!!filter.includeEmpty||(filter.values||[]).length>0);}
function getArchiveUniqueValues(rows,column,cacheKey){const key=`${cacheKey}|${column}|${rows.length}`;if(ARCHIVE_STATE.filterOptionCache[key])return ARCHIVE_STATE.filterOptionCache[key];const values=[...new Set(rows.filter(r=>!isEmptyArchiveValue(r[column])).map(r=>String(r[column]).trim()))].sort((a,b)=>a.localeCompare(b,"id",{numeric:true}));ARCHIVE_STATE.filterOptionCache[key]=values;return values;}
function matchesArchiveColumnFilter(value,filter){if(filter?.mode==='spreadsheet')return filterMatches(value,filter);if(!archiveFilterIsActive(filter))return true;if(filter.mode==="empty")return isEmptyArchiveValue(value);if(filter.mode==="values"){if(isEmptyArchiveValue(value))return !!filter.includeEmpty;const cell=String(value).trim().toLocaleLowerCase("id");return (filter.values||[]).some(selected=>String(selected).trim().toLocaleLowerCase("id")===cell);}if(isEmptyArchiveValue(value))return false;const cell=String(value).trim();if(filter.mode==="exact")return cell.toLocaleLowerCase("id")===String(filter.value).trim().toLocaleLowerCase("id");return cell.toLocaleLowerCase("id").includes(String(filter.value).trim().toLocaleLowerCase("id"));}
function setArchiveColumnFilter(column,mode,value=""){if(archiveDraftGuard())return;if(mode==="all")delete ARCHIVE_STATE.columnFilters[column];else ARCHIVE_STATE.columnFilters[column]={type:"auto",mode,value};ARCHIVE_STATE.openFilterColumn="";ARCHIVE_STATE.page=1;renderArchiveTableOnly();}
function applyArchiveContainsFilter(column,value){const query=String(value??"").trim();setArchiveColumnFilter(column,query?"contains":"all",query);}
function updateArchiveValueFilter(column,value,checked,isEmpty=false){if(archiveDraftGuard())return;const previous=ARCHIVE_STATE.columnFilters[column];const values=previous?.mode==="values"?[...(previous.values||[])]:[];let includeEmpty=previous?.mode==="values"&&!!previous.includeEmpty;if(isEmpty)includeEmpty=checked;else{const index=values.indexOf(value);if(checked&&index<0)values.push(value);if(!checked&&index>=0)values.splice(index,1);}if(values.length||includeEmpty)ARCHIVE_STATE.columnFilters[column]={type:"auto",mode:"values",values,includeEmpty};else delete ARCHIVE_STATE.columnFilters[column];ARCHIVE_STATE.page=1;renderArchiveTableOnly();requestAnimationFrame(()=>reopenArchiveFilter(column));}
function reopenArchiveFilter(column){const button=[...document.querySelectorAll("[data-archive-filter-toggle]")].find(item=>item.dataset.archiveFilterToggle===column);if(!button)return;toggleArchiveFilter(column,button);const input=button.parentElement?.querySelector("[data-archive-filter-search]");if(input){input.value=ARCHIVE_STATE.filterSearchDraft[column]||"";input.dispatchEvent(new Event("input",{bubbles:true}));}}
function resetArchiveColumnFilter(column){setArchiveColumnFilter(column,"all");}
function toggleArchiveFilter(column,button){const menu=button.parentElement?.querySelector("[data-archive-filter-menu]");if(!menu)return;const willOpen=menu.hidden;document.querySelectorAll("[data-archive-filter-menu]").forEach(item=>item.hidden=true);ARCHIVE_STATE.openFilterColumn=willOpen?column:"";menu.hidden=!willOpen;if(willOpen){const rect=button.getBoundingClientRect(),width=Math.min(260,window.innerWidth-16);menu.style.width=`${width}px`;menu.style.left=`${Math.max(8,Math.min(rect.left,window.innerWidth-width-8))}px`;menu.style.top=`${Math.min(rect.bottom+6,window.innerHeight-menu.offsetHeight-8)}px`;menu.querySelector("input")?.focus();}}
function getArchiveRows(){const source=getArchiveActiveSource();const cacheKey=source&&ARCHIVE_STATE.selectedSheet?buildArchiveCacheKey(source.spreadsheetId,ARCHIVE_STATE.selectedSheet):"";const parsed=ARCHIVE_STATE.cache[cacheKey]||{rows:[],columns:[],headerError:false};const cols=parsed.columns||[];const valid=new Set(cols);for(const key of Object.keys(ARCHIVE_STATE.columnFilters))if(!valid.has(key))delete ARCHIVE_STATE.columnFilters[key];const q=clean(ARCHIVE_STATE.search);let out=(parsed.rows||[]).filter(r=>!q||cols.some(c=>clean(String(r[c]??"")).includes(q)));if(ARCHIVE_STATE.columnFilter!=="all"&&q)out=out.filter(r=>clean(String(r[ARCHIVE_STATE.columnFilter]??"")).includes(q));const filters=ARCHIVE_STATE.columnFilters;out=out.filter(row=>Object.entries(filters).every(([column,filter])=>matchesArchiveColumnFilter(row[column],filter)));const col=ARCHIVE_STATE.sortColumn||"";if(col)out=[...out].sort((a,b)=>sortFilterValues(a[col],b[col],ARCHIVE_STATE.sortDirection==='desc'?-1:1,true)||a.__rowNumber-b.__rowNumber);return {rows:out,columns:cols,headerError:!!parsed.headerError};}
function renderArchiveFilterHeader(column){return `<th scope='col'><div class='th-filter-wrap archive-th-filter'><button type='button' class='archive-column-select' data-grid-select-column='${esc(column)}' aria-label='Pilih kolom ${esc(column)}'>${esc(column)}</button><span hidden>${esc(column)}</span></div></th>`;}
function getArchiveFilterLabel(column,filter){if(filter.mode==='spreadsheet')return `${column}: ${filter.values!==null?filter.values.length+' nilai':''}${filter.condition?' · '+filter.condition+' '+(filter.text||''):''}`;if(filter.mode==="empty")return `${column}: Kosong`;if(filter.mode==="contains")return `${column}: ${filter.value}`;if(filter.mode==="values"){const count=(filter.values||[]).length+(filter.includeEmpty?1:0);return `${column}: ${count} nilai`;}return `${column}: ${filter.value}`;}
function renderArchiveTableOnly(){const mount=document.getElementById("archiveDataSection");if(!mount)return;const source=getArchiveActiveSource();const selected=ARCHIVE_STATE.selectedSheet;const cacheKey=source&&selected?buildArchiveCacheKey(source.spreadsheetId,selected):"";const parsed=ARCHIVE_STATE.cache[cacheKey]||{rows:[],columns:[],headerError:false};const unfiltered=!ARCHIVE_STATE.search&&!ARCHIVE_STATE.sortColumn&&!Object.values(ARCHIVE_STATE.columnFilters).some(archiveFilterIsActive);if(selected&&unfiltered&&parsed.rowCount&&parsed.columns.length)extendArchiveGrid(parsed,'A'+Math.min(parsed.rowCount,ARCHIVE_STATE.page*ARCHIVE_STATE.pageSize));const sourceRows=parsed.rows||[];const {rows,columns,headerError}=selected?getArchiveRows():{rows:[],columns:[],headerError:false};const totalRows=unfiltered?(parsed.rowCount||rows.length):rows.length;const totalPage=Math.max(1,Math.ceil(totalRows/ARCHIVE_STATE.pageSize));if(ARCHIVE_STATE.page>totalPage)ARCHIVE_STATE.page=totalPage;const start=(ARCHIVE_STATE.page-1)*ARCHIVE_STATE.pageSize;const pageRows=rows.slice(start,start+ARCHIVE_STATE.pageSize);const activeSheetName=(ARCHIVE_STATE.sheetList.find(s=>s.key===selected)||{}).name||selected||"-";const lastLoaded=cacheKey&&ARCHIVE_STATE.lastLoadedAt[cacheKey]?new Date(ARCHIVE_STATE.lastLoadedAt[cacheKey]).toLocaleString("id-ID"):"-";const colFilter=document.getElementById("archiveColumnFilter");if(colFilter){const current=ARCHIVE_STATE.columnFilter;colFilter.innerHTML=`<option value='all'>Semua Kolom</option>${columns.map(c=>`<option value='${esc(c)}'>Filter: ${esc(c)}</option>`).join("")}`;colFilter.value=columns.includes(current)||current==="all"?current:"all";ARCHIVE_STATE.columnFilter=colFilter.value||"all";}if(!source){mount.innerHTML="<div class='card archive-section'><div class='state'>Pilih spreadsheet untuk melihat data arsip</div></div>";return;}if(!selected){mount.innerHTML="<div class='card archive-section'><div class='state'>Pilih sheet arsip untuk melihat data</div></div>";return;}if(ARCHIVE_STATE.loadingData&&!sourceRows.length){mount.innerHTML="<div class='card archive-section'><div class='state'>Memuat data sheet...</div></div>";return;}if(ARCHIVE_STATE.dataError&&!sourceRows.length){mount.innerHTML=`<div class='card archive-section'><div class='state error'>Gagal memuat data<br><button class='btn-ghost' data-retry-archive>Coba Lagi</button></div></div>`;return;}const activeFilters=Object.entries(ARCHIVE_STATE.columnFilters).filter(([,filter])=>archiveFilterIsActive(filter));const filterSummary=activeFilters.length?`<div class='archive-active-filters'>${activeFilters.map(([column,filter])=>`<span class='archive-filter-chip'>${esc(getArchiveFilterLabel(column,filter))}<button type='button' data-archive-filter-reset='${esc(column)}' aria-label='Hapus filter ${esc(column)}'>×</button></span>`).join("")}<button class='btn-ghost archive-reset-filter' type='button' data-archive-reset-all>Reset Filter</button></div>`:"";const emptyMessage=activeFilters.length?"Tidak ada data Arsip yang cocok dengan filter.":"Tidak ada data";mount.innerHTML=`<div class='card archive-section'><div class='archive-sheet-meta'><strong>${esc(activeSheetName)}</strong><span>${parsed.rowCount||sourceRows.length} baris × ${parsed.columnCount||columns.length} kolom</span><span>Dimuat ${esc(lastLoaded)}</span></div></div><div class='card archive-section archive-table-card'>${filterSummary}${ARCHIVE_STATE.refreshing?"<div class='subtitle archive-refreshing'>Memperbarui data…</div>":""}${!rows.length&&!activeFilters.length?`<div class='state'>${emptyMessage}${activeFilters.length?"<br><button class='btn-ghost' type='button' data-archive-reset-all>Reset Filter</button>":""}</div>`:`<div class='archive-formula-bar'><input id='archiveAddress' aria-label='Alamat sel, contoh A1' value='A1' placeholder='A1'><span class='archive-fx' aria-hidden='true'>fx</span><output id='archiveCellValue' aria-label='Isi sel'>Pilih sel untuk melihat isi atau rumus</output></div><div class='table-wrap table-wrap-full archive-table-wrap'><table class='archive-sheet-grid' role='grid' aria-label='Sheet arsip' aria-multiselectable='true' data-table-filters='archive'><colgroup><col class='archive-row-number-col'>${columns.map(()=>"<col class='archive-value-col'>").join('')}</colgroup><thead><tr><th class='archive-corner' aria-label='Nomor baris'></th>${columns.map(c=>renderArchiveFilterHeader(c,sourceRows,cacheKey)).join("")}</tr></thead><tbody>${pageRows.map(r=>`<tr><th scope='row' class='archive-row-number' data-grid-row-label data-grid-select-row='${r.__rowNumber}'>${r.__rowNumber}</th>${columns.map(c=>`<td tabindex='0' data-archive-row='${r.__rowNumber}' data-archive-col='${esc(c)}' title='${esc(c+r.__rowNumber)}'>${esc(r[c]??"")}</td>`).join("")}</tr>`).join("")||`<tr><td colspan='${columns.length+1}'><div class='state'>Tidak ada data sesuai filter.</div></td></tr>`}</tbody></table></div><div class='mv-pagination archive-pagination'><span>Menampilkan ${start+1}–${Math.min(start+ARCHIVE_STATE.pageSize,totalRows)} dari ${totalRows} ${activeFilters.length||ARCHIVE_STATE.search?"hasil":"data"}</span><div class='row archive-page-controls'><label>Baris per halaman: <select data-archive-page-size>${[25,50,100,200].map(size=>`<option value='${size}' ${ARCHIVE_STATE.pageSize===size?"selected":""}>${size} / halaman</option>`).join("")}</select></label><button class='btn-ghost' data-archive-page='-1' ${ARCHIVE_STATE.page<=1?"disabled":""}>← Prev</button><span>Halaman ${ARCHIVE_STATE.page} / ${totalPage}</span><button class='btn-ghost' data-archive-page='1' ${ARCHIVE_STATE.page>=totalPage?"disabled":""}>Next →</button></div></div>`}</div>`;}
function renderArchivePage(){if(!archiveApp)return;if(!archiveSourcesLoaded&&!archiveSourcesPromise&&!archiveSourcesError)void loadArchiveSources();const selectedSource=ARCHIVE_STATE.selectedSpreadsheetKey;if(selectedSource&&!ARCHIVE_STATE.sheetList.length&&!ARCHIVE_STATE.loadingList&&!ARCHIVE_STATE.listError)ensureArchiveList();const selectedSheet=ARCHIVE_STATE.selectedSheet;const {columns}=selectedSheet?getArchiveRows():{columns:[]};const sortOps=columns.map(c=>`<option value='${esc(c)}' ${ARCHIVE_STATE.sortColumn===c?"selected":""}>${esc(c)}</option>`).join("");archiveApp.innerHTML=`<div class='archive-layout'><div class='card archive-section'><div class='section-header'><h3 class='page-title'>Arsip</h3><div class='row'><select id='archiveSpreadsheetSelect'><option value=''>Pilih Spreadsheet</option>${ARCHIVE_SOURCES.map(src=>`<option value='${esc(src.key)}' ${src.key===selectedSource?"selected":""}>${esc(src.name)}</option>`).join("")}</select><select id='archiveSheetSelect' ${!selectedSource?'disabled':''}><option value=''>Pilih Sheet Arsip</option>${ARCHIVE_STATE.sheetList.map(s=>`<option value='${esc(s.key)}' ${s.key===selectedSheet?"selected":""}>${esc(s.name)}</option>`).join("")}</select><button id='archiveRefreshBtn' class='btn-ghost'>Refresh Arsip</button></div></div>${archiveSourcesError?`<p class='state error'>${esc(archiveSourcesError)} <button type='button' class='btn-ghost' data-retry-archive-sources>Coba lagi</button></p>`:''}${ARCHIVE_STATE.loadingList?"<div class='state'>Memuat daftar sheet arsip...</div>":ARCHIVE_STATE.listError?`<div class='state error'>Gagal memuat data <button class='btn-ghost' data-retry-archive-list>Coba Lagi</button></div>`:""}</div><div class='card archive-section archive-filter-card'><div class='mv-filters open archive-filters'><input id='archiveSearch' class='search-lg' placeholder='Cari di semua kolom (min. 2 huruf)' value='${esc(ARCHIVE_STATE.searchInput)}'/><details class='archive-view-options'><summary>Filter & urutkan</summary><div class='archive-view-options-fields'><select id='archiveSortColumn'><option value=''>Urutkan Kolom</option>${sortOps}</select><select id='archiveSortDir'><option value='asc' ${ARCHIVE_STATE.sortDirection==='asc'?'selected':''}>ASC</option><option value='desc' ${ARCHIVE_STATE.sortDirection==='desc'?'selected':''}>DESC</option></select><select id='archiveColumnFilter'><option value='all'>Semua Kolom</option>${columns.map(c=>`<option value='${esc(c)}' ${ARCHIVE_STATE.columnFilter===c?'selected':''}>Filter: ${esc(c)}</option>`).join('')}</select></div></details></div></div><div id='archiveDataSection'></div></div>`;renderArchiveTableOnly();}


const MOVEMENT_HISTORY_RANGE="Movement!A1:H";
const MOVEMENT_STATE={sessionActive:false,searchInput:"",search:"",searchTimer:null,sessionItems:[],submitting:false,totalMovement:null,totalMovementLoading:false,totalMovementError:"",suggestionThreshold:5,suggestionPage:1,suggestionPageSize:25,suggestionCache:{key:"",rows:[],count:0}};
async function refreshMovementTotal(){if(MOVEMENT_STATE.totalMovementLoading)return;MOVEMENT_STATE.totalMovementLoading=true;MOVEMENT_STATE.totalMovementError="";renderMovementTotal();try{const headers=await getAuthHeaders();const {res,data}=await fetchJsonSafe('/api/movement/summary',{headers,cache:'no-store'});if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal menghitung Total Movement');MOVEMENT_STATE.totalMovement=Number(data.totalMovement)||0;}catch(err){MOVEMENT_STATE.totalMovementError=err?.message||'Gagal menghitung Total Movement';}finally{MOVEMENT_STATE.totalMovementLoading=false;renderMovementTotal();}}
function renderMovementTotal(){const value=document.getElementById('movementTotalValue'),error=document.getElementById('movementTotalError');if(value)value.textContent=MOVEMENT_STATE.totalMovementLoading&&MOVEMENT_STATE.totalMovement===null?'…':String(MOVEMENT_STATE.totalMovement??0);if(error){error.textContent=MOVEMENT_STATE.totalMovementError;error.hidden=!MOVEMENT_STATE.totalMovementError;}}
let movementHistoryPage=1;
let movementHistoryPageSize=10;
let MOVEMENT_HISTORY_REMOTE={rows:[],error:"",loaded:false};
function isValidMovementDate(value){const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value||""));if(!match)return false;const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);const date=new Date(Date.UTC(year,month-1,day));return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day;}
function normalizeMovementDate(value){const candidate=String(value||"").trim().slice(0,10);return isValidMovementDate(candidate)?candidate:"";}
function canSubmitMovement(){return MOVEMENT_STATE.sessionItems.length>0&&MOVEMENT_STATE.sessionItems.every(it=>String(it.to||"").trim()&&Number.isFinite(it.stokAktual));}
function getLocalStockRows(){return (DATA["Kartu Stock"]||[]).map(r=>{const sku=String(getVal(r,["sku"])||"").trim();const nama=String(getVal(r,["nama barang","nama","item","description"])||"-").trim()||"-";const lokasi=String(getVal(r,["lokasi","location","rak","bin","area"])||"-").trim()||"-";const stok_akhir=getQty({stok_akhir:getVal(r,["stok akhir","stok_akhir","closing stock","ending stock","saldo akhir"]),stokAkhir:getVal(r,["stokAkhir"]),qty:getVal(r,["qty"]),availableQty:getVal(r,["availableQty"])});return {sku,nama,lokasi,stok_akhir};}).filter(r=>r.sku&&Number(r.stok_akhir)!==0);}
let movementSearchIndex={source:null,version:null,length:0,rows:[],entries:[],exact:new Map()};

function getMovementSourceRows(){
 const source=DATA['Kartu Stock']||[],version=String(INVENTORY_VERSION_STATE.versions?.kartuStokVersion||'');
 if(movementSearchIndex.source!==source||movementSearchIndex.version!==version||movementSearchIndex.length!==source.length){
  const rows=getLocalStockRows(),exact=new Map(),entries=rows.map(row=>{const sku=clean(row.sku);if(!exact.has(sku))exact.set(sku,[]);exact.get(sku).push(row);return {row,text:clean(`${row.sku} ${row.nama} ${row.lokasi}`)};});
  movementSearchIndex={source,version,length:source.length,rows,entries,exact};
 }
 return movementSearchIndex.rows;
}
function getMovementCandidates(query){const q=clean(query);if(!q)return[];getMovementSourceRows();const tokens=q.split(/\s+/).filter(Boolean),exact=movementSearchIndex.exact.get(q)||[],found=exact.slice(0,80);if(found.length===80)return found;const exactRows=new Set(exact);for(const entry of movementSearchIndex.entries){if(!exactRows.has(entry.row)&&tokens.every(token=>entry.text.includes(token))){found.push(entry.row);if(found.length===80)break;}}return found;}
function parseLokasiSignature(rawLokasi){const lokasi=String(rawLokasi||"").trim().toUpperCase();const letters=(lokasi.match(/[A-Z]+/g)||[]).join("");const digits=(lokasi.match(/\d/g)||[]).length;return {lokasi,letters,digits,signature:`${letters}|${digits}`};}
function getMovementSuggestionSourceKey(rows){if(!Array.isArray(rows)||!rows.length)return "0";return `${rows.length}|${rows[0]?.sku||""}|${rows[0]?.lokasi||""}|${rows[rows.length-1]?.sku||""}|${rows[rows.length-1]?.lokasi||""}`;}
function computeMovementSuggestions(){const source=getMovementSourceRows();const key=`${MOVEMENT_STATE.suggestionThreshold}|${getMovementSuggestionSourceKey(source)}`;if(MOVEMENT_STATE.suggestionCache.key===key)return MOVEMENT_STATE.suggestionCache;const grouped=new Map();for(const row of source){const sku=String(row.sku||"").trim();if(!sku)continue;const qty=Number(row.stok_akhir)||0;const sig=parseLokasiSignature(row.lokasi);if(!grouped.has(sku))grouped.set(sku,{sku,names:new Map(),locations:[],totalQty:0});const bucket=grouped.get(sku);const nama=String(row.nama||"-").trim()||"-";bucket.names.set(nama,(bucket.names.get(nama)||0)+1);bucket.locations.push({lokasi:row.lokasi||"-",qty,signature:sig.signature,digitCount:sig.digits,nama});bucket.totalQty+=qty;}const suggestions=[];grouped.forEach(item=>{if(item.locations.length<=1)return;const groupsByType=new Map();item.locations.forEach(loc=>{if(!groupsByType.has(loc.signature))groupsByType.set(loc.signature,[]);groupsByType.get(loc.signature).push(loc);});groupsByType.forEach(groupLocs=>{if(groupLocs.length<=1)return;const mergedByLokasi=new Map();groupLocs.forEach(loc=>{const keyLok=String(loc.lokasi||"-").trim().toUpperCase();const existing=mergedByLokasi.get(keyLok);if(existing){existing.qty+=Number(loc.qty)||0;}else{mergedByLokasi.set(keyLok,{lokasi:loc.lokasi,qty:Number(loc.qty)||0,signature:loc.signature,digitCount:loc.digitCount});}});const normalizedLocs=[...mergedByLokasi.values()];if(normalizedLocs.length<=1)return;const sorted=normalizedLocs.sort((a,b)=>b.qty-a.qty);const target=sorted[0];if(!target||target.qty<=0)return;const pickedName=[...item.names.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||"-";for(let i=1;i<sorted.length;i++){const origin=sorted[i];if(origin.qty<=0||origin.qty>=MOVEMENT_STATE.suggestionThreshold)continue;if(item.totalQty<=origin.qty)continue;suggestions.push({sku:item.sku,nama:pickedName,fromLokasi:origin.lokasi,toLokasi:target.lokasi,toQty:target.qty,qtyMove:origin.qty,totalLokasi:normalizedLocs.length});}});});MOVEMENT_STATE.suggestionCache={key,rows:suggestions,count:suggestions.length};return MOVEMENT_STATE.suggestionCache;}
function fillMovementFromSuggestion(index){restoreInventoryDraft('movement');if(MOVEMENT_STATE.submitting)return;const picked=computeMovementSuggestions().rows[index];if(!picked)return;const source=getMovementSourceRows().find(r=>clean(r.sku)===clean(picked.sku)&&clean(r.lokasi)===clean(picked.fromLokasi));if(!source){toast('Data sumber tidak ditemukan','error');return;}if(!MOVEMENT_STATE.sessionActive){if(!prepareInventorySession('movement'))return;MOVEMENT_STATE.sessionActive=true;}if(!addMovementItem(source,{silentSuccess:true}))return;const item=MOVEMENT_STATE.sessionItems[MOVEMENT_STATE.sessionItems.length-1];item.to=picked.toLokasi;item.stokAktual=Number(picked.qtyMove)||0;persistInventoryDraft('movement');renderMovementPage();toast('Saran ditambahkan ke sesi movement','success');}
function renderMovementSuggestionSection(){const cache=computeMovementSuggestions();const rows=cache.rows;const count=cache.count;const size=MOVEMENT_STATE.suggestionPageSize;const totalPages=Math.max(1,Math.ceil(rows.length/size));if(MOVEMENT_STATE.suggestionPage>totalPages)MOVEMENT_STATE.suggestionPage=totalPages;const start=(MOVEMENT_STATE.suggestionPage-1)*size;const pageRows=rows.slice(start,start+size);const indicator=`<div class='muted small'>${count} SKU bisa dioptimalkan</div>`;if(!rows.length)return `<div class='card cc-card cc-section'><div class='section-header'><h4>Saran Movement</h4>${indicator}</div><div class='state'>Tidak ada saran movement</div></div>`;const body=pageRows.map((r,i)=>`<tr><td>${esc(r.sku)}</td><td>${esc(r.nama)}</td><td>${esc(r.fromLokasi)} (${esc(r.qtyMove)})</td><td>${esc(r.toLokasi)} (${esc(r.toQty)})</td><td>${esc(r.qtyMove)}</td><td>${esc(r.totalLokasi)} lokasi</td><td><button class='btn-primary' data-mvm-action='use-suggestion' data-idx='${start+i}'>Buat Movement</button></td></tr>`).join("");return `<div class='card cc-card cc-section'><div class='section-header'><h4>Saran Movement</h4>${indicator}</div><div class='table-wrap cc-table-wrap'><table><thead><tr><th>SKU</th><th>Nama Barang</th><th>Lokasi Asal (qty kecil)</th><th>Lokasi Tujuan (qty terbesar)</th><th>Qty Disarankan</th><th>Total Lokasi Saat Ini</th><th>Aksi</th></tr></thead><tbody>${body}</tbody></table></div><div class='mv-pagination'><span>Menampilkan ${rows.length?start+1:0}-${Math.min(start+size,rows.length)} dari ${rows.length} data</span><div class='row'><select id='mvSuggestionPageSize'><option value='25'>25</option><option value='50'>50</option></select><button id='mvSuggestionPrev' class='btn-ghost'>Prev</button><button id='mvSuggestionNext' class='btn-ghost'>Next</button></div></div></div>`;}
function normalizeMovementHeader(v){return String(v||"").toLowerCase().trim().replace(/\s+/g," ").replace(/ /g,"_");}
function findMovementHeaderRow(values){for(let i=0;i<values.length;i++){const norm=(values[i]||[]).map(normalizeMovementHeader);if(norm.includes("tanggal")&&norm.includes("from")&&norm.includes("to")&&norm.includes("sku"))return i;}return -1;}
function mapMovementHeaderIndex(headerRow){const normalized=(headerRow||[]).map(normalizeMovementHeader);const aliases={nama:["nama","nama_barang"],awal:["awal","stok_lokasi_awal"],aktual:["aktual","stok_aktual"],keterangan:["keterangan"]};const idx={tanggal:normalized.indexOf("tanggal"),from:normalized.indexOf("from"),to:normalized.indexOf("to"),sku:normalized.indexOf("sku"),nama:-1,awal:-1,aktual:-1,keterangan:-1};for(const key of ["nama","awal","aktual","keterangan"]){for(const alias of aliases[key]){const at=normalized.indexOf(alias);if(at>=0){idx[key]=at;break;}}}return idx;}
function parseMovementRows(values,idx,startRow){const rows=[];for(let i=startRow;i<values.length;i++){const r=values[i]||[];if(!r.some(c=>String(c||"").trim()))continue;rows.push({tanggal:normalizeMovementDate(r[idx.tanggal]),from:String(r[idx.from]||""),to:String(r[idx.to]||""),sku:String(r[idx.sku]||""),nama:String(r[idx.nama]||""),stok_lokasi_awal:parseNumber(r[idx.awal]??0),stok_aktual:parseNumber(r[idx.aktual]??0),keterangan:idx.keterangan>=0?String(r[idx.keterangan]||""):"",rowNumber:i+1});}return rows;}
function parseMovementHistoryRows(rawValues){try{const rows=parseRows(rawValues);return {rows:rows.map((r,i)=>({tanggal:normalizeMovementDate(r.tanggal),from:r.lokasi,to:r.retail?String(r.retail):String((rawValues||[])[0]||""),sku:r.sku,nama:r.nama_barang,stok_lokasi_awal:r.bulky,stok_aktual:r.aktual_bulky,keterangan:r.catatan||"",rowNumber:i+4})),error:""};}catch(_){const values=Array.isArray(rawValues)?rawValues:[];if(!values.length)return {rows:[],error:""};const headerRow=findMovementHeaderRow(values);if(headerRow<0)return {rows:[],error:"Header Movement tidak valid: tanggal, from, to, sku"};const idx=mapMovementHeaderIndex(values[headerRow]||[]);const required=["tanggal","from","to","sku","nama","awal","aktual"];const miss=required.filter(k=>idx[k]<0);if(miss.length)return {rows:[],error:`Header Movement tidak valid: ${miss.join(", ")}`};return {rows:parseMovementRows(values,idx,headerRow+1),error:""};}}
async function fetchMovementHistoryRemote(){const headers=await getAuthHeaders(),res=await fetch('/api/movement?mode=history',{headers,cache:'no-store'}),data=await res.json();if(!res.ok||data?.success!==true)throw Error(data?.message||'History Movement belum dapat dimuat.');if(!Array.isArray(data.values))throw Error('Respons history Movement tidak valid.');return parseMovementHistoryRows(data.values);}

async function ensureMovementHistoryLoaded(){if(MOVEMENT_HISTORY_REMOTE.loaded)return;try{const parsed=await fetchMovementHistoryRemote();MOVEMENT_HISTORY_REMOTE={rows:parsed.rows,error:parsed.error||"",loaded:true};}catch(err){MOVEMENT_HISTORY_REMOTE={...MOVEMENT_HISTORY_REMOTE,error:`Gagal fetch Movement: ${err.message||"unknown error"}`,loaded:true};}}
function buildMovementHistoryRows(){return [...(MOVEMENT_HISTORY_REMOTE.rows||[])];}
let movementStockSearch=null,movementStockSearchOwner=null;
function renderMovementSearchResults(){
 persistInventoryDraft('movement');const owner=authRequestGeneration;
 if(!movementStockSearch||movementStockSearchOwner!==owner){movementStockSearch?.dispose();movementStockSearchOwner=owner;movementStockSearch=createMovementStockSearch({isCurrent:()=>owner===authRequestGeneration,onState:()=>{if(getActivePage()==='movement')paintMovementSearchResults();}});}
 movementStockSearch.search(MOVEMENT_STATE.sessionActive?MOVEMENT_STATE.search:'');paintMovementSearchResults();
}
function paintMovementSearchResults(){const tbody=document.querySelector('#mvSearchResultsBody');if(!tbody)return;const candidates=MOVEMENT_STATE.sessionActive?(movementStockSearch?.state.rows||[]):[];if(!candidates.length){const status=movementStockSearch?.state.status,query=String(MOVEMENT_STATE.search||'').trim();const message=status==='loading'?'Mencari stok…':status==='error'?"Pencarian gagal. <button type='button' class='btn-ghost' data-movement-search-retry>Coba lagi</button>":query.length>=2?'SKU / nama / lokasi tidak ditemukan pada stok tersedia.':'Ketik minimal 2 karakter SKU / nama / lokasi.';tbody.innerHTML=`<tr><td colspan='5'><div class='state cc-state' role='status'>${message}</div></td></tr>`;return;}const frag=document.createDocumentFragment();candidates.forEach(c=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${esc(c.lokasi)}</td><td>${esc(c.sku)}</td><td>${esc(c.nama)}</td><td>${esc(c.stok_akhir)}</td><td><button class='btn-ghost' data-mvm-action='add' data-sku='${encAttr(c.sku)}' data-lok='${encAttr(c.lokasi)}'>Tambah</button></td>`;frag.appendChild(tr);});tbody.replaceChildren(frag);disableInventorySessionControls('movement',MOVEMENT_STATE.submitting);}
function renderMovementSessionTable(){const count=document.querySelector('[data-movement-session-count]');if(count)count.textContent=`${MOVEMENT_STATE.sessionItems.length} barang`;persistInventoryDraft('movement');disableInventorySessionControls('movement',MOVEMENT_STATE.submitting);const tbody=document.querySelector('#mvSessionBody');if(!tbody)return;const submitBtn=document.getElementById('mvSubmitBtn');if(submitBtn){submitBtn.disabled=!canSubmitMovement()||MOVEMENT_STATE.submitting;submitBtn.textContent=MOVEMENT_STATE.submitting?"Menyimpan...":"Konfirmasi & Kirim";}if(!MOVEMENT_STATE.sessionItems.length){tbody.innerHTML="<tr><td colspan='7'><div class='state cc-state'>Belum ada item dalam session.</div></td></tr>";return;}const frag=document.createDocumentFragment();MOVEMENT_STATE.sessionItems.forEach((r,i)=>{const tr=document.createElement('tr');tr.innerHTML=`<td data-mvm-readonly>${esc(r.lokasi)}</td><td><input class='mv-compact-input mv-to-input' data-mvm='to' data-idx='${i}' value='${esc(r.to||"")}' placeholder='Lokasi tujuan' inputmode='text' autocomplete='off'></td><td data-mvm-readonly>${esc(r.sku)}</td><td data-mvm-readonly>${esc(r.nama)}</td><td data-mvm-readonly>${esc(r.stokAwal)}</td><td><input class='mv-compact-input mv-stock-input' type='number' data-mvm='akt' data-idx='${i}' value='${r.stokAktual??""}' placeholder='Qty' inputmode='numeric'></td><td><button class='btn-ghost' data-mvm-action='remove' data-idx='${i}'>Hapus</button></td>`;frag.appendChild(tr);});tbody.replaceChildren(frag);disableInventorySessionControls('movement',MOVEMENT_STATE.submitting);}
function renderMovementHistory(){const tbody=document.querySelector('#mvHistoryBody');if(!tbody)return;const info=document.getElementById('mvHistoryInfo');const prev=document.getElementById('mvHistoryPrev');const next=document.getElementById('mvHistoryNext');const sizeSel=document.getElementById('mvHistoryPageSize');const historySorted=[...buildMovementHistoryRows()].reverse();const total=historySorted.length;const totalPages=Math.max(1,Math.ceil(total/movementHistoryPageSize));if(movementHistoryPage>totalPages)movementHistoryPage=totalPages;const start=(movementHistoryPage-1)*movementHistoryPageSize;const end=start+movementHistoryPageSize;const pageRows=historySorted.slice(start,end);if(sizeSel)sizeSel.value=String(movementHistoryPageSize);if(info)info.textContent=`Menampilkan ${total?start+1:0}-${Math.min(end,total)} dari ${total} data`;if(prev)prev.disabled=movementHistoryPage<=1;if(next)next.disabled=movementHistoryPage>=totalPages;if(!total){tbody.innerHTML="<tr><td colspan='9'><div class='state'>Belum ada history movement.</div></td></tr>";return;}const frag=document.createDocumentFragment();pageRows.forEach(r=>{const edit=HISTORY_EDIT_STATE.movement[r.rowNumber];const tr=document.createElement('tr');if(edit){tr.innerHTML=`<td><input type='date' data-mvh-edit='tanggal' data-row='${r.rowNumber}' value='${esc(normalizeMovementDate(edit.tanggal))}' required></td><td><input data-mvh-edit='from' data-row='${r.rowNumber}' value='${esc(edit.from||"")}'></td><td><input data-mvh-edit='to' data-row='${r.rowNumber}' value='${esc(edit.to||"")}'></td><td><input data-mvh-edit='sku' data-row='${r.rowNumber}' value='${esc(edit.sku||"")}'></td><td><input data-mvh-edit='nama' data-row='${r.rowNumber}' value='${esc(edit.nama||"")}'></td><td><input type='number' data-mvh-edit='stok_lokasi_awal' data-row='${r.rowNumber}' value='${esc(edit.stok_lokasi_awal)}'></td><td><input type='number' data-mvh-edit='stok_aktual' data-row='${r.rowNumber}' value='${esc(edit.stok_aktual)}'></td><td>${esc(edit.keterangan||"-")}</td><td><button class='btn-ghost' data-mvh-action='save' data-row='${r.rowNumber}'>Simpan</button> <button class='btn-ghost' data-mvh-action='cancel' data-row='${r.rowNumber}'>Batal</button></td>`;}else{tr.innerHTML=`<td class='editable-cell' data-mvh-field='tanggal' data-row='${r.rowNumber}'>${esc(formatDateOnly(normalizeMovementDate(r.tanggal)))}</td><td class='editable-cell' data-mvh-field='from' data-row='${r.rowNumber}'>${esc(r.from||"-")}</td><td class='editable-cell' data-mvh-field='to' data-row='${r.rowNumber}'>${esc(r.to||"-")}</td><td>${esc(r.sku||"-")}</td><td>${esc(r.nama||"-")}</td><td class='editable-cell' data-mvh-field='stok_lokasi_awal' data-row='${r.rowNumber}'>${esc(r.stok_lokasi_awal)}</td><td class='editable-cell' data-mvh-field='stok_aktual' data-row='${r.rowNumber}'>${esc(r.stok_aktual)}</td><td>${esc(r.keterangan||"-")}</td><td><button class='icon-btn danger' title='Hapus' aria-label='Hapus data' data-mvh-action='delete' data-row='${r.rowNumber}'><i data-lucide='trash-2'></i></button></td>`;}frag.appendChild(tr);});tbody.replaceChildren(frag);if(window.lucide&&typeof window.lucide.createIcons==='function')window.lucide.createIcons();}


async function handleMovementScanSearchResult(scannedSku){
  let result;
  try{result=await resolveScannedSku(scannedSku);}
  catch(err){console.error("Barcode lookup failed",err);showToast('Gagal mencari barcode. Silakan coba lagi.','error');return;}
  const {scanned,sku,mapped}=result;
  if(!scanned){showToast('Barcode tidak ditemukan','error');return;}
  MOVEMENT_STATE.searchInput=sku;
  MOVEMENT_STATE.search=sku;
  const input=document.getElementById('movementSearchInput');
  if(input)input.value=sku;
  renderMovementSearchResults();
  if(!mapped){showToast('Barcode tidak ditemukan','error');return;}
  showToast('SKU berhasil discan. Pilih lokasi awal yang benar.','success');
}

function openMovementScanner(){
  if(!MOVEMENT_STATE.sessionActive){toast('Mulai Movement dulu sebelum scan.','error');return;}
  openBarcodeScanner('movementSearchInput',handleMovementScanSearchResult);
}

function renderMovementEmptyState(){return `<div class='cc-empty-state'><i data-lucide='arrow-right-left'></i><h4>Belum ada movement</h4></div>`;}
function renderMovementSession(){return `<div class='cc-section movement-session-search'><div class='mv-toolbar'><div class='search-bar search-bar-with-scan movement-scan-bar'><input id='movementSearchInput' class='search-lg' aria-label='Cari SKU atau nama barang untuk Movement' placeholder='Cari SKU / nama atau scan…' value='${esc(MOVEMENT_STATE.searchInput)}'><button id='movementScanBtn' class='icon-btn scan-barcode-btn' type='button' title='Scan barcode' aria-label='Scan barcode'><i data-lucide='scan-line'></i></button></div></div></div><div class='cc-section'><div class='table-wrap cc-table-wrap cc-search-wrap'><table><thead><tr><th>Lokasi</th><th>SKU</th><th>Nama Barang</th><th>Qty</th><th>Aksi</th></tr></thead><tbody id='mvSearchResultsBody'></tbody></table></div></div><div class='cc-section'><h4>Movement Berjalan</h4><div class='table-wrap cc-table-wrap cc-session-wrap'><table><thead><tr><th>From</th><th>To</th><th>SKU</th><th>Nama Barang</th><th>Stok Lokasi Awal</th><th>Stok Aktual</th><th>Aksi</th></tr></thead><tbody id='mvSessionBody'></tbody></table></div></div>`;}
function renderMovementPage(){if(!movementApp)return;restoreInventoryDraft('movement');movementApp.innerHTML=`<div class='grid dashboard'><div class='metric'><div class='k'>Total Movement</div><div class='v' id='movementTotalValue'>${MOVEMENT_STATE.totalMovementLoading&&MOVEMENT_STATE.totalMovement===null?'…':esc(MOVEMENT_STATE.totalMovement??0)}</div><small id='movementTotalError' class='state-error' ${MOVEMENT_STATE.totalMovementError?'':'hidden'}>${esc(MOVEMENT_STATE.totalMovementError)}</small></div></div><div class='card cc-card cc-section movement-session-card'><div class='section-header cc-main-header'><div class='movement-session-heading'><div class='movement-session-title'><h4>Input Movement</h4>${MOVEMENT_STATE.sessionActive?`<span class='movement-session-badge' data-movement-session-count>${MOVEMENT_STATE.sessionItems.length} barang</span>`:''}</div></div><div class='cc-action-stack'>${MOVEMENT_STATE.sessionActive?"<button class='btn-ghost' onclick='mvCancelSession()'>Batal</button>":""}${!MOVEMENT_STATE.sessionActive?`<button class='btn-primary' onclick='mvStartSession()' ${!getPermissions().canCreate?'disabled':''}>Mulai Movement</button>`:''}${MOVEMENT_STATE.sessionActive?"<button id='mvSubmitBtn' class='btn-primary' onclick='mvSubmitSession()'>Kirim</button>":""}</div></div>${MOVEMENT_HISTORY_REMOTE.error?`<div class='state cc-state state-error'>${esc(MOVEMENT_HISTORY_REMOTE.error)}</div>`:""}<div id='movementBatches' aria-live='polite'></div>${renderInventoryDraftNotice('movement')}${MOVEMENT_STATE.sessionActive?renderMovementSession():renderMovementEmptyState()}</div>${renderMovementSuggestionSection()}<div class='card cc-card cc-section mv-history-section'><div class='section-header'><h4>History Movement</h4></div><div class='table-wrap cc-table-wrap'><table><thead><tr><th>Tanggal</th><th>From</th><th>To</th><th>SKU</th><th>Nama Barang</th><th>Stok Lokasi Awal</th><th>Stok Aktual</th><th>Keterangan</th><th>Aksi</th></tr></thead><tbody id='mvHistoryBody'></tbody></table></div><div class='mv-pagination'><span id='mvHistoryInfo'>Menampilkan 0-0 dari 0 data</span><div class='row'><select id='mvHistoryPageSize'><option value='10'>10</option><option value='25'>25</option><option value='50'>50</option></select><button id='mvHistoryPrev' class='btn-ghost'>Prev</button><button id='mvHistoryNext' class='btn-ghost'>Next</button></div></div></div>`;if(window.lucide)window.lucide.createIcons();const sizeSel=document.getElementById('mvSuggestionPageSize');if(sizeSel)sizeSel.value=String(MOVEMENT_STATE.suggestionPageSize);if(MOVEMENT_STATE.sessionActive){renderMovementSearchResults();renderMovementSessionTable();}renderMovementBatches();renderMovementHistory();ensureMovementHistoryLoaded().then(renderMovementHistory);if(MOVEMENT_STATE.totalMovement===null&&!MOVEMENT_STATE.totalMovementLoading)refreshMovementTotal();}
window.mvStartSession=()=>{if(!prepareInventorySession('movement'))return;MOVEMENT_STATE.sessionActive=true;MOVEMENT_STATE.search="";MOVEMENT_STATE.searchInput="";MOVEMENT_STATE.sessionItems=[];renderMovementPage();};
window.mvCancelSession=()=>{if(MOVEMENT_STATE.submitting)return;showConfirmModal({title:'Batal Movement',message:'Batalkan movement yang sedang berjalan?',confirmText:'Ya, Batalkan',cancelText:'Kembali',type:'danger',onConfirm:()=>{if(MOVEMENT_STATE.submitting)return;clearInventoryDraft('movement');MOVEMENT_STATE.sessionActive=false;MOVEMENT_STATE.search="";MOVEMENT_STATE.searchInput="";MOVEMENT_STATE.sessionItems=[];MOVEMENT_STATE.submitting=false;renderMovementPage();}});};
function addMovementItem(source,opts={}){if(MOVEMENT_STATE.submitting)return false;const item={lokasi:source.lokasi,sku:source.sku,nama:source.nama,stokAwal:source.stok_akhir,to:"",stokAktual:null};MOVEMENT_STATE.sessionItems.push(item);renderMovementSessionTable();if(!opts.silentSuccess)toast('Item ditambahkan','success');return true;}

function normalizeRole(role){
  const r = String(role || "")
    .toLowerCase()
    .replace("pic", "")
    .replace("role", "")
    .replace("mode", "")
    .trim();

  if (r.includes("dev")) return "developer";
  if (r.includes("inbound")) return "inbound";
  if (r.includes("outbound")) return "outbound";
  if (r.includes("picker")) return "picker";
  if (r.includes("inventory")) return "inventory";

  return r;
}
window.mvSubmitSession=()=>reviewInventorySession('movement');
function resolveMovementDelivery(){
const state=MOVEMENT_STATE;if(state.submitting||!state.sessionActive||state.delivery!=='uncertain')return;
let resolution='';
const operation={owner:inventoryDraftOwner(),draftId:state.draftId},fingerprint=inventorySessionFingerprint('movement');
showConfirmModal({title:'Periksa pengiriman Movement',confirmText:'Terapkan hasil pemeriksaan',cancelText:'Kembali',allowHtmlMessage:true,message:`<div class='session-review movement-delivery-review'><p>Periksa <strong>History Movement di Inventory</strong> dan <strong>Barang Masuk 2026</strong> untuk semua ${state.sessionItems.length} item pada draft ini. Cocokkan SKU, From, To, qty, dan tanggal pengiriman.</p><ul class='session-review-items'>${state.sessionItems.map(item=>`<li><strong>${esc(item.sku)}</strong><span>${esc(item.lokasi)} → ${esc(item.to)} · Qty ${esc(item.stokAktual)}</span></li>`).join('')}</ul><label><input type='radio' name='movementDeliveryResolution' value='complete'> Semua item sudah tersimpan di kedua sumber — selesaikan draft.</label><label><input type='radio' name='movementDeliveryResolution' value='not-sent'> Sudah diperiksa: tidak ada item yang tersimpan di kedua sumber — buka kembali draft untuk ditinjau.</label><p>Jika hanya sebagian tersimpan, atau belum yakin, pilih Kembali. Jangan kirim ulang karena dapat membuat transaksi ganda.</p></div>`,onConfirm:()=>{
if(!inventoryOperationMatches('movement',operation)||state.submitting||state.delivery!=='uncertain'||fingerprint!==inventorySessionFingerprint('movement')){toast('Draft berubah. Periksa kembali status pengiriman.','warning');return;}
const result=resolution;
if(result==='complete'){finishInventorySession('movement',operation);toast('Draft diselesaikan sesuai hasil pemeriksaan Anda.','success');}
else if(result==='not-sent'){state.delivery='editing';persistInventoryDraft('movement');toast('Draft dibuka kembali. Tinjau data sebelum mengirim.','success');}
else{toast('Pilih hasil pemeriksaan terlebih dahulu.','warning');return;}
renderMovementPage();
}});
document.querySelectorAll('input[name="movementDeliveryResolution"]').forEach(input=>input.addEventListener('change',()=>{if(input.checked)resolution=input.value;}));
}
window.resolveMovementDelivery=resolveMovementDelivery;
let movementDeliveryController=null,movementDeliveryOwner=null;
function movementDelivery(){
 const owner=inventoryDraftOwner(),identity=owner+'|'+authRequestGeneration;if(!owner)return null;
 if(movementDeliveryOwner!==identity){const generation=authRequestGeneration;const controller=createMovementDelivery({owner,storage:localStorage,isCurrent:()=>generation===authRequestGeneration&&owner===inventoryDraftOwner(),fetchFn:accountDraftFetch(generation),beforeSend:async()=>{await accountInventoryDraft('movement')?.flush();},onChange:()=>{renderMovementBatches();}});movementDeliveryController=controller;movementDeliveryOwner=identity;}
 return movementDeliveryController;
}
function renderMovementBatches(){const panel=document.getElementById('movementBatches');if(!panel)return;const labels={sending:'Sedang dikirim',saved:'Berhasil',failed:'Gagal',uncertain:'Belum terkonfirmasi'};const batches=movementDelivery()?.batches||[];const html=batches.filter(batch=>batch.status!=='saved').reverse().map(batch=>`<div class='session-draft-status' role='status'><strong>${esc(labels[batch.status]||'Belum terkonfirmasi')} · ${batch.items.length} item</strong><small>${esc(batch.id)} · ${esc(batch.message||'')}</small><details><summary>Lihat batch</summary><ul>${batch.items.map(item=>`<li>${esc(item.sku)} · ${esc(item.from)} → ${esc(item.to)} · Qty ${esc(item.qty)}</li>`).join('')}</ul></details>${Object.entries(batch.destinations||{}).map(([key,value])=>`<small>${key==='inventory'?'History Movement':'Barang Masuk 2026'}: ${esc(value)}</small>`).join('')}${batch.status!=='saved'?`<button type='button' class='btn-ghost' data-movement-batch-check='${esc(batch.id)}'>Periksa status</button>`:''}${batch.status==='failed'?`<button type='button' class='btn-ghost' data-movement-batch-retry='${esc(batch.id)}'>Coba batch ini lagi</button>`:''}</div>`).join('');if(panel.innerHTML!==html)panel.innerHTML=html;}
async function sendMovementSession(){
 if(MOVEMENT_STATE.submitting||MOVEMENT_STATE.delivery==='uncertain'||!canSubmitMovement())return;
 const duplicate=new Set();for(const item of MOVEMENT_STATE.sessionItems){const key=JSON.stringify([clean(item.sku),clean(item.lokasi),clean(item.to)]);if(duplicate.has(key)){toast('Duplikasi SKU + From + To terdeteksi.','error');return;}duplicate.add(key);}
 const pic=String(APP_CONFIG.PIC_BY_ROLE[normalizeRole(getCurrentUserRole())]||APP_CONFIG.PIC_BY_ROLE.inventory).toUpperCase();
 const items=MOVEMENT_STATE.sessionItems.map(it=>({from:it.lokasi,to:String(it.to||'').trim(),sku:it.sku,namaBarang:it.nama,qty:Number(it.stokAktual),pic,stokDiLokasiAwal:Number(it.stokAwal),stokAktual:Number(it.stokAktual)}));
 const generation=authRequestGeneration,owner=inventoryDraftOwner();const delivery=movementDelivery();let id;try{id=delivery.enqueue(items,MOVEMENT_STATE.draftId);}catch(error){toast(error.message,'error');return;}
 // Detach before any await. Completion only changes the immutable journal entry.
 Object.assign(MOVEMENT_STATE,{draftId:crypto.randomUUID(),delivery:'editing',submitting:false,sessionActive:true,sessionItems:[],searchInput:'',search:''});
 persistInventoryDraft('movement');renderMovementSessionTable();renderMovementSearchResults();renderMovementBatches();
 await delivery.send(id);
 if(delivery!==movementDeliveryController||generation!==authRequestGeneration||owner!==inventoryDraftOwner())return;
 persistInventoryDraft('movement');renderMovementBatches();
 // No full inventory sync, history hydration, or page replacement on completion.
 MOVEMENT_HISTORY_REMOTE.loaded=false;
}
document.addEventListener('click',event=>{const check=event.target?.closest('[data-movement-batch-check]'),retry=event.target?.closest('[data-movement-batch-retry]');if(!check&&!retry)return;const generation=authRequestGeneration,owner=inventoryDraftOwner(),delivery=movementDelivery();void (check?delivery.check(check.dataset.movementBatchCheck):delivery.send(retry.dataset.movementBatchRetry)).then(()=>{if(delivery===movementDeliveryController&&generation===authRequestGeneration&&owner===inventoryDraftOwner())persistInventoryDraft('movement');});});

document.addEventListener('input',e=>{if(MOVEMENT_STATE.submitting&&(e.target?.id==='movementSearchInput'||e.target?.dataset?.mvm))return;if(e.target?.id==='movementSearchInput'){MOVEMENT_STATE.searchInput=e.target.value;movementHistoryPage=1;clearTimeout(MOVEMENT_STATE.searchTimer);MOVEMENT_STATE.search=MOVEMENT_STATE.searchInput;renderMovementSearchResults();return;}if(e.target?.id==='mvHistoryPageSize'){movementHistoryPageSize=Number(e.target.value)||10;movementHistoryPage=1;renderMovementHistory();return;}if(e.target?.id==='mvSuggestionPageSize'){MOVEMENT_STATE.suggestionPageSize=Number(e.target.value)||25;MOVEMENT_STATE.suggestionPage=1;renderMovementPage();return;}if(e.target?.dataset?.mvm){const idx=Number(e.target.dataset.idx);const row=MOVEMENT_STATE.sessionItems[idx];if(!row)return;if(e.target.dataset.mvm==='to')row.to=e.target.value||"";if(e.target.dataset.mvm==='akt'){const n=e.target.value.trim()===''?NaN:Number(e.target.value);row.stokAktual=Number.isFinite(n)?n:null;}persistInventoryDraft('movement');const submitBtn=document.getElementById('mvSubmitBtn');if(submitBtn)submitBtn.disabled=!canSubmitMovement()||MOVEMENT_STATE.submitting;}});
document.addEventListener('input',e=>{const field=e.target?.dataset?.mvhEdit;if(!field)return;const edit=HISTORY_EDIT_STATE.movement[Number(e.target.dataset.row)];if(edit)edit[field]=e.target.value;});
document.addEventListener('click',async e=>{const cell=e.target?.closest('[data-mvh-field]');if(cell){const row=(MOVEMENT_HISTORY_REMOTE.rows||[]).find(item=>Number(item.rowNumber)===Number(cell.dataset.row));if(!row)return;HISTORY_EDIT_STATE.movement[row.rowNumber]={...row,tanggal:normalizeMovementDate(row.tanggal)};renderMovementHistory();return;}const button=e.target?.closest('[data-mvh-action]');if(!button)return;const rowNumber=Number(button.dataset.row);if(button.dataset.mvhAction==='cancel'){delete HISTORY_EDIT_STATE.movement[rowNumber];renderMovementHistory();return;}const original=(MOVEMENT_HISTORY_REMOTE.rows||[]).find(item=>Number(item.rowNumber)===rowNumber);if(button.dataset.mvhAction==='save'&&original){const edit=HISTORY_EDIT_STATE.movement[rowNumber];if(!isValidMovementDate(edit?.tanggal)){toast('Tanggal harus berformat YYYY-MM-DD.','error');return;}button.disabled=true;try{for(const field of ['tanggal','from','to','stok_lokasi_awal','stok_aktual'])if(String(edit[field]??'')!==String(original[field]??''))await updateHistoryCell('movement','Movement',original,field,edit[field],original[field]);delete HISTORY_EDIT_STATE.movement[rowNumber];renderMovementHistory();}catch(err){button.disabled=false;toast(err?.message||'Gagal update Movement','error');}return;}if(button.dataset.mvhAction==='delete'&&original){showConfirmModal({title:'Hapus Movement',message:'Yakin ingin menghapus movement ini?',confirmText:'Hapus',cancelText:'Batal',type:'danger',onConfirm:async()=>{const res=await fetch('/api/delete-row',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sheetName:'Movement',rowNumber})});const data=await res.json();if(!res.ok||!data?.success){toast(data?.message||'Gagal menghapus Movement','error');return;}MOVEMENT_HISTORY_REMOTE.rows=MOVEMENT_HISTORY_REMOTE.rows.filter(item=>Number(item.rowNumber)!==rowNumber);renderMovementHistory();}});}});
document.addEventListener('click',e=>{if(e.target?.closest('[data-movement-search-retry]')){movementStockSearch?.search(MOVEMENT_STATE.search,{force:true});return;}if(e.target?.closest('[data-cc-history-retry]')){retryCycleCountHistory();return;}if(e.target?.id==='ccHistoryPrev'){cycleHistoryPage=Math.max(1,cycleHistoryPage-1);loadCycleCountHistory({force:true});return;}if(e.target?.id==='ccHistoryNext'){cycleHistoryPage+=1;loadCycleCountHistory({force:true});return;}if(e.target?.closest('#movementScanBtn')){openMovementScanner();return;}if(e.target?.id==='mvHistoryPrev'){movementHistoryPage=Math.max(1,movementHistoryPage-1);renderMovementHistory();return;}if(e.target?.id==='mvHistoryNext'){movementHistoryPage+=1;renderMovementHistory();return;}if(e.target?.id==='mvSuggestionPrev'){MOVEMENT_STATE.suggestionPage=Math.max(1,MOVEMENT_STATE.suggestionPage-1);renderMovementPage();return;}if(e.target?.id==='mvSuggestionNext'){MOVEMENT_STATE.suggestionPage+=1;renderMovementPage();return;}const btn=e.target.closest('[data-mvm-action]');if(!btn)return;const action=btn.dataset.mvmAction;if(MOVEMENT_STATE.submitting)return;if(action==='remove'){const idx=Number(btn.dataset.idx);MOVEMENT_STATE.sessionItems.splice(idx,1);renderMovementSessionTable();return;}if(action==='add'){const sku=decodeURIComponent(btn.dataset.sku||"");const lokasi=decodeURIComponent(btn.dataset.lok||"");const source=movementStockSearch?.state.rows.find(r=>clean(r.sku)===clean(sku)&&clean(r.lokasi)===clean(lokasi));if(source)addMovementItem(source);return;}if(action==='use-suggestion'){const idx=Number(btn.dataset.idx);if(Number.isFinite(idx))fillMovementFromSuggestion(idx);}});

const ASSET_STORE_SPREADSHEET_ID="1uYIE_St-w1_VLyqSpTdvrThZToJnSkRdTuSMRaWnHyE";
const ASSET_STORE_SOURCE_COLUMN="Nama Sheet";
const ASSET_STORE_STATE={sheetList:[],selectedSheet:"",cache:{},loadingList:false,loadingData:false,listError:"",dataError:"",failedSheets:[],controller:null,searchInput:"",search:"",searchTimer:null,searchToken:0,minSearchLength:2,sortColumn:"",sortDirection:"asc",columnFilter:"all",page:1,pageSize:100,lastLoadedAt:{}};
function bindAssetStoreEvents(){document.addEventListener('click',event=>{const cell=event.target.closest('[data-asset-cell]');if(cell)editAssetStoreCell(cell);});document.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.matches('[data-asset-cell]')){event.preventDefault();editAssetStoreCell(event.target);}});document.addEventListener('click',e=>{const button=e.target.closest('[data-asset-action]');if(button)openAssetStoreEditor(button.dataset.assetAction,button.dataset.sheet||ASSET_STORE_STATE.selectedSheet,Number(button.dataset.row));});document.addEventListener("change",e=>{if(e.target?.id==="assetStoreSheetSelect")selectAssetStoreSheet(e.target.value);if(e.target?.id==="assetStoreSortColumn"){ASSET_STORE_STATE.sortColumn=e.target.value;ASSET_STORE_STATE.page=1;renderAssetStoreTableOnly();}if(e.target?.id==="assetStoreSortDir"){ASSET_STORE_STATE.sortDirection=e.target.value;ASSET_STORE_STATE.page=1;renderAssetStoreTableOnly();}if(e.target?.id==="assetStoreColumnFilter"){ASSET_STORE_STATE.columnFilter=e.target.value;ASSET_STORE_STATE.page=1;renderAssetStoreTableOnly();}});document.addEventListener("input",e=>{if(e.target?.id!=="assetStoreSearch")return;ASSET_STORE_STATE.searchInput=e.target.value||"";const debounceToken=++ASSET_STORE_STATE.searchToken;clearTimeout(ASSET_STORE_STATE.searchTimer);ASSET_STORE_STATE.searchTimer=setTimeout(()=>{if(debounceToken!==ASSET_STORE_STATE.searchToken)return;const rawInput=String(ASSET_STORE_STATE.searchInput||"").trim();ASSET_STORE_STATE.search=rawInput.length>=ASSET_STORE_STATE.minSearchLength?rawInput:"";ASSET_STORE_STATE.page=1;renderAssetStoreTableOnly();},380);});document.addEventListener("click",e=>{if(e.target?.closest("#assetStoreRefreshBtn"))refreshAssetStore();if(e.target?.closest('[data-retry-asset]')){selectAssetStoreSheet(ASSET_STORE_STATE.selectedSheet,{preservePage:true,retryFailed:true});return;}if(e.target?.closest('[data-retry-asset-list]')){ASSET_STORE_STATE.sheetList=[];ASSET_STORE_STATE.listError='';ensureAssetStoreList();return;}const pg=e.target?.closest("[data-asset-store-page]");if(pg){ASSET_STORE_STATE.page=Math.max(1,ASSET_STORE_STATE.page+(Number(pg.dataset.assetStorePage)||0));renderAssetStoreTableOnly();return;}});}
async function fetchAssetStoreSheetList(){const url='/api/asset-store';const {res,data:json}=await fetchPageJson('Asset',url);if(!res.ok||json.error||json.success===false)throw new Error(json.message||(json.error&&json.error.message)||res.statusText||'Gagal memuat daftar sheet');return (json.sheets||[]).map((s,idx)=>({key:String(s?.properties?.title||`Sheet${idx+1}`),name:String(s?.properties?.title||`Sheet ${idx+1}`)})).filter(sheet=>sheet.name.toLowerCase().includes('asset'));}
function parseAssetStoreSheet(json){
 const values=Array.isArray(json.values)?json.values:[];
 const hasValue=row=>row.some(value=>String(value??'').trim()!=='');
 const headerIndex=values.findIndex(hasValue);
 if(headerIndex<0)return {columns:[],rows:[],headerError:false};
 const columns=values[headerIndex].map((value,index)=>String(value??'').trim()||`Column ${index+1}`);
 const rows=[];
 for(let index=headerIndex+1;index<values.length;index++){
  const line=values[index];
  if(!hasValue(line))continue;
  const row={__rowNumber:index+1};
  columns.forEach((column,col)=>{row[column]=line[col]??'';});
  rows.push(row);
 }
 const section=columns.find(column=>/^section$/i.test(column));
 const sectionOptions=json.sectionOptions||[...new Set(rows.map(row=>section&&row[section]).filter(Boolean))];
 return {columns,rows,sectionOptions,headerError:false,loadedInBatch:!Object.hasOwn(json,'sectionOptions')};
}
async function fetchAssetStoreSheetData(sheetName,signal){
 const url='/api/asset-store?'+new URLSearchParams({sheet:sheetName});
 const {res,data}=await fetchPageJson('Asset',url,{signal});
 if(!res.ok||!data?.success)throw Error(data?.message||'Gagal memuat data sheet.');
 return parseAssetStoreSheet(data);
}
async function fetchAssetStoreBatch(names,signal){
 const params=new URLSearchParams(names.map(name=>['sheetBatch',name]));
 const {res,data}=await fetchPageJson('Asset','/api/asset-store?'+params,{signal});
 if(!res.ok||!data?.success||!Array.isArray(data.sheets))throw Error('Gagal memuat batch Asset Store.');
 return data.sheets.map(sheet=>({name:sheet.name,data:parseAssetStoreSheet(sheet)}));
}
async function ensureAssetStoreList(){if(ASSET_STORE_STATE.sheetList.length||ASSET_STORE_STATE.loadingList)return;ASSET_STORE_STATE.loadingList=true;ASSET_STORE_STATE.listError="";renderAssetStorePage();try{ASSET_STORE_STATE.sheetList=await fetchAssetStoreSheetList();}catch(err){ASSET_STORE_STATE.listError=err.message||"Gagal memuat daftar sheet";}finally{ASSET_STORE_STATE.loadingList=false;if(!ASSET_STORE_STATE.selectedSheet&&ASSET_STORE_STATE.sheetList.length)ASSET_STORE_STATE.selectedSheet=ASSET_STORE_STATE.sheetList[0].key;renderAssetStorePage();if(ASSET_STORE_STATE.selectedSheet)selectAssetStoreSheet(ASSET_STORE_STATE.selectedSheet);}}
async function selectAssetStoreSheet(sheetName,{preservePage=false,force=false,retryFailed=false}={}){
 const state=ASSET_STORE_STATE;
 state.controller?.abort();
 const controller=new AbortController();
 state.controller=controller;
 state.selectedSheet=sheetName||"";
 if(!preservePage)state.page=1;
 state.dataError="";
 const sheets=sheetName?[sheetName]:state.sheetList.map(sheet=>sheet.key);
 const failedBefore=new Set(state.failedSheets);
 const unloaded=sheets.filter(name=>force||!state.cache[name]||(sheetName&&state.cache[name].loadedInBatch)||(retryFailed&&failedBefore.has(name)));
 state.failedSheets=[];
 state.loadingData=unloaded.length>0;
 if(!unloaded.length){state.controller=null;renderAssetStorePage();return;}
 renderAssetStoreTableOnly();
 const failures=new Map();
 const loaded=new Set();
 function save(name,data){
  state.cache[name]=data;
  state.lastLoadedAt[name]=new Date().toISOString();
  loaded.add(name);
 }
 if(!sheetName){
  for(let start=0;start<unloaded.length;start+=12){
   const group=unloaded.slice(start,start+12);
   if(group.length<2)continue;
   try{
    const result=await fetchAssetStoreBatch(group,controller.signal);
    if(controller.signal.aborted)return;
    for(const {name,data} of result)if(group.includes(name))save(name,data);
   }catch{
    if(controller.signal.aborted)return;
   }
  }
 }
 const remaining=unloaded.filter(name=>!loaded.has(name));
 let cursor=0;
 async function loadNext(){
  while(!controller.signal.aborted&&cursor<remaining.length){
   const name=remaining[cursor++];
   try{
    const data=await fetchAssetStoreSheetData(name,controller.signal);
    if(controller.signal.aborted)return;
    if(data.headerError)throw Error('Header tidak terdeteksi.');
    save(name,data);
   }catch(error){
    if(controller.signal.aborted)return;
    failures.set(name,error.message||'Gagal memuat data sheet.');
   }
  }
 }
 await Promise.all(Array.from({length:Math.min(3,unloaded.length)},loadNext));
 if(controller.signal.aborted)return;
 state.controller=null;
 state.loadingData=false;
 state.failedSheets=sheets.filter(name=>failures.has(name));
 if(failures.size&&!sheets.some(name=>state.cache[name]))state.dataError=sheetName?failures.get(sheetName):'Semua sheet Asset Store gagal dimuat.';
 renderAssetStorePage();
}
async function refreshAssetStore(){
 await selectAssetStoreSheet(ASSET_STORE_STATE.selectedSheet,{preservePage:true,force:true});
}
async function saveAssetStoreRow(method,payload,{refresh=true}={}){
 const headers=await getAuthHeaders();const response=await fetch('/api/asset-store/rows',{method,headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(payload)});
 const data=await response.json().catch(()=>({}));if(!response.ok||!data.success)throw new Error(data.message||'Hasil penyimpanan belum pasti. Periksa spreadsheet sebelum mengulang.');
 logActivitySafe({action:method==='POST'?'CREATE':method==='DELETE'?'DELETE':'UPDATE',module:'Asset Store',detail:`${payload.sheetName} • baris ${payload.rowNumber||'baru'}`,status:'SUCCESS'});
 toast(data.message,'success');if(refresh){delete ASSET_STORE_STATE.cache[payload.sheetName];await selectAssetStoreSheet(ASSET_STORE_STATE.selectedSheet);}
}
let assetInlineQueue=Promise.resolve();
function editAssetStoreCell(cell){
 if(!guardCrudAction('UPDATE','/asset-store')||cell.querySelector('input'))return;
 const sheet=cell.dataset.sheet,field=cell.dataset.field,parsed=ASSET_STORE_STATE.cache[sheet],row=parsed?.rows.find(item=>item.__rowNumber===Number(cell.dataset.row));
 if(!row||!parsed.columns.includes(field))return;
 const generation=authRequestGeneration;
 startInlineEdit(cell,{...row,rowNumber:row.__rowNumber},field,row[field],{showSaveButton:false,onSave:({value,td})=>{
  const write=assetInlineQueue.catch(()=>{}).then(async()=>{
   if(generation!==authRequestGeneration)throw Error('Sesi berubah. Muat ulang data.');
   const expected=parsed.columns.map(col=>String(row[col]??'')),values=parsed.columns.map(col=>col===field?value:String(row[col]??''));
   td.classList.add('is-saving');td.textContent='Menyimpan…';td.setAttribute('aria-busy','true');
   try{await saveAssetStoreRow('PATCH',{sheetName:sheet,columns:parsed.columns,rowNumber:row.__rowNumber,expected,values},{refresh:false});row[field]=value;}
   finally{td.classList.remove('is-saving');td.setAttribute('aria-busy','false');}
  });assetInlineQueue=write;return write;
 }});
}
function openAssetStoreEditor(action,sheet,rowNumber){
 if(!guardCrudAction(action==='create'?'CREATE':action==='delete'?'DELETE':'UPDATE','/asset-store'))return;
 const parsed=ASSET_STORE_STATE.cache[sheet],row=parsed?.rows.find(item=>item.__rowNumber===rowNumber);
 if(!parsed?.columns?.length||(action!=='create'&&!row)){toast('Pilih sheet dan refresh data terlebih dahulu.','error');return;}
 const payload={sheetName:sheet,columns:parsed.columns,rowNumber,expected:parsed.columns.map(col=>String(row?.[col]??''))};
 if(action==='delete'){showConfirmModal({title:'Hapus Asset',message:`Hapus data pada sheet ${sheet}, baris ${rowNumber}? Isi baris akan dikosongkan.`,confirmText:'Hapus',cancelText:'Batal',type:'danger',onConfirm:async()=>{if(ASSET_STORE_STATE.saving)return;ASSET_STORE_STATE.saving=true;try{await saveAssetStoreRow('DELETE',payload);}catch(error){toast(error.message,'error');}finally{ASSET_STORE_STATE.saving=false;}}});return;}
 if(document.getElementById('assetStoreEditor'))return;
 const modal=document.createElement('div');modal.className='reject-modal-backdrop';modal.id='assetStoreEditor';
 const previousFocus=document.activeElement;
 const editorRow=action==='create'?Object.fromEntries(parsed.columns.map(col=>[col,/^(date|tanggal)$/i.test(col.trim())?assetToday():'' ])):row;
 const initial=parsed.columns.map(col=>String(editorRow?.[col]??''));
 modal.innerHTML=`<section class="reject-drawer asset-editor-drawer" role="dialog" aria-modal="true" aria-labelledby="assetEditorTitle" aria-describedby="assetEditorHelp"><div class="reject-drawer-head"><div><span class="workspace-eyebrow">ASSET STORE</span><h3 id="assetEditorTitle">${action==='create'?'Tambah asset baru':'Edit asset'}</h3></div><button type="button" class="btn-ghost" data-asset-close aria-label="Tutup form asset">Tutup</button></div><div class="asset-editor-context"><span>Sheet tujuan</span><strong>${esc((ASSET_STORE_STATE.sheetList.find(item=>item.key===sheet)||{}).name||sheet)}</strong></div><p id="assetEditorHelp">${action==='create'?'Lengkapi informasi asset yang ingin ditambahkan.':'Perbarui informasi asset di bawah.'} Tanggal terisi otomatis. Kolom lainnya opsional; isi sesuai kebutuhan.</p><form class="reject-form"><fieldset class="asset-editor-fields"><legend>Informasi asset</legend><div class="reject-form-grid">${assetEditorFields(parsed.columns,editorRow,{create:action==='create',sectionOptions:parsed.sectionOptions||[]})}</div></fieldset><p role="alert" tabindex="-1" data-asset-error hidden></p><div class="reject-form-actions asset-editor-footer"><span data-asset-progress aria-live="polite"></span><button type="button" class="btn-ghost" data-asset-close>Batal</button><button type="submit" class="btn-primary">${action==='create'?'Simpan asset':'Simpan perubahan'}</button></div></form></section>`;
 const form=modal.querySelector('form');
 const values=()=>parsed.columns.map((_,i)=>form.elements.namedItem(`field${i}`).value);
 const finishClose=()=>{modal.remove();if(previousFocus?.isConnected)previousFocus.focus();else document.getElementById('assetStoreSheetSelect')?.focus();};
 const close=()=>{if(ASSET_STORE_STATE.saving)return;if(values().some((value,i)=>value!==initial[i])){showConfirmModal({title:'Tutup form asset?',message:'Perubahan yang belum disimpan akan hilang.',confirmText:'Buang perubahan',cancelText:'Lanjut isi',type:'danger',onConfirm:finishClose});return;}finishClose();};
 const updateProgress=()=>{modal.querySelector('[data-asset-progress]').textContent=`${values().filter(value=>value.trim()).length} dari ${parsed.columns.length} kolom terisi`;};
 updateProgress();
 form.addEventListener('input',()=>{updateProgress();const error=modal.querySelector('[data-asset-error]');error.hidden=true;error.textContent='';});
 modal.querySelectorAll('[data-asset-close]').forEach(button=>button.onclick=close);
 modal.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const items=[...modal.querySelectorAll('button,input,textarea,select')].filter(item=>!item.disabled),first=items[0],last=items.at(-1);if(!first)return;if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
 form.onsubmit=async e=>{e.preventDefault();if(ASSET_STORE_STATE.saving)return;const submitted=values(),errorNode=modal.querySelector('[data-asset-error]');const showError=message=>{errorNode.textContent=message;errorNode.hidden=false;errorNode.focus();};if(!submitted.some(value=>value.trim())){showError('Isi minimal satu kolom sebelum menyimpan asset.');return;}ASSET_STORE_STATE.saving=true;const button=form.querySelector('[type=submit]'),label=button.textContent;const controls=[...modal.querySelectorAll('button,input,textarea,select')];controls.forEach(control=>control.disabled=true);form.setAttribute('aria-busy','true');button.textContent='Menyimpan…';errorNode.hidden=true;try{await saveAssetStoreRow(action==='create'?'POST':'PATCH',{...payload,values:submitted});finishClose();}catch(error){controls.forEach(control=>control.disabled=false);showError(error.message||'Asset belum tersimpan. Periksa koneksi lalu coba lagi.');}finally{ASSET_STORE_STATE.saving=false;controls.forEach(control=>control.disabled=false);form.setAttribute('aria-busy','false');button.textContent=label;}};
 document.body.appendChild(modal);modal.querySelector('input,textarea')?.focus();
}
function getAssetStoreRows(){const selected=ASSET_STORE_STATE.selectedSheet;const sheetNames=selected?[selected]:ASSET_STORE_STATE.sheetList.map(s=>s.key);const parsedSheets=sheetNames.map(name=>({name,parsed:ASSET_STORE_STATE.cache[name]})).filter(x=>x.parsed);const columns=parsedSheets.length?[ASSET_STORE_SOURCE_COLUMN,...new Set(parsedSheets.flatMap(x=>x.parsed.columns||[]).filter(column=>column!==ASSET_STORE_SOURCE_COLUMN))]:[];let rows=parsedSheets.flatMap(({name,parsed})=>(parsed.rows||[]).map(row=>({...row,[ASSET_STORE_SOURCE_COLUMN]:name,__sheetName:name})));const headerError=parsedSheets.length>0&&parsedSheets.every(x=>x.parsed.headerError);const totalSource=rows.length;const terms=clean(ASSET_STORE_STATE.search).split(/\s+/).filter(Boolean);
if(terms.length){
 const searchColumns=ASSET_STORE_STATE.columnFilter==='all'?columns:[ASSET_STORE_STATE.columnFilter];
 rows=rows.filter(row=>{
  const values=searchColumns.map(column=>clean(row[column]));
  return terms.every(term=>values.some(value=>value.includes(term)));
 });
}
if(ASSET_STORE_STATE.sortColumn){const col=ASSET_STORE_STATE.sortColumn;rows.sort((a,b)=>String(a[col]??"").localeCompare(String(b[col]??""),"id",{numeric:true,sensitivity:'base'}));if(ASSET_STORE_STATE.sortDirection==='desc')rows.reverse();}return {rows,columns,headerError,totalSource};}
function renderAssetStoreTableOnly(){const host=document.getElementById("assetStoreDataSection");if(!host)return;const selected=ASSET_STORE_STATE.selectedSheet;const {rows,columns,headerError,totalSource}=getAssetStoreRows();const totalPage=Math.max(1,Math.ceil(rows.length/ASSET_STORE_STATE.pageSize));if(ASSET_STORE_STATE.page>totalPage)ASSET_STORE_STATE.page=totalPage;const start=(ASSET_STORE_STATE.page-1)*ASSET_STORE_STATE.pageSize;const pageRows=rows.slice(start,start+ASSET_STORE_STATE.pageSize);const activeSheetName=(ASSET_STORE_STATE.sheetList.find(s=>s.key===selected)||{}).name||selected||"Semua Sheet";const loadedTimes=(selected?[selected]:ASSET_STORE_STATE.sheetList.map(s=>s.key)).map(name=>ASSET_STORE_STATE.lastLoadedAt[name]).filter(Boolean).sort();const lastLoaded=loadedTimes.length?new Date(loadedTimes.at(-1)).toLocaleString("id-ID"):"-";if(ASSET_STORE_STATE.loadingList||ASSET_STORE_STATE.loadingData){host.innerHTML="<div class='card archive-section'><div class='state'>Memuat data sheet...</div></div>";return;}if(ASSET_STORE_STATE.dataError){host.innerHTML=`<div class='card archive-section'><div class='state error'>Gagal memuat data<br><button class='btn-ghost' data-retry-asset>Coba Lagi</button></div></div>`;return;}if(headerError){host.innerHTML="<div class='card archive-section'><div class='state'>Header tidak terdeteksi</div></div>";return;}const failed=ASSET_STORE_STATE.failedSheets;
const partial=failed.length?`<div class="state" role="status">Sheet belum berhasil dimuat: ${failed.map(esc).join(', ')}. <button class="btn-ghost" type="button" data-retry-asset>Coba lagi sheet yang gagal</button></div>`:'';
host.innerHTML=`${partial}<div class='card archive-section'><div class='grid dashboard archive-summary'><div class='metric'><div class='k'>Total Baris Asset</div><div class='v'>${totalSource}</div></div><div class='metric'><div class='k'>Total Kolom</div><div class='v'>${columns.length}</div></div><div class='metric'><div class='k'>Sheet Aktif</div><div class='v'>${esc(activeSheetName)}</div></div><div class='metric'><div class='k'>Terakhir Dimuat</div><div class='v'>${esc(lastLoaded)}</div></div></div></div><div class='card archive-section archive-table-card'>${!rows.length?"<div class='state'>Tidak ada data asset</div>":`<div class='table-wrap table-wrap-full archive-table-wrap'><table><thead><tr>${canCrud()?"<th>Aksi</th>":""}${columns.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${pageRows.map(r=>`<tr>${canCrud()?`<td><div class="row"><button class="btn-ghost" data-asset-action="delete" data-sheet="${esc(r.__sheetName)}" data-row="${r.__rowNumber}" aria-label="Hapus baris ${r.__rowNumber}">Hapus</button></div></td>`:""}${columns.map(c=>`<td ${canCrud()&&c!==ASSET_STORE_SOURCE_COLUMN?`class="editable-cell asset-inline-cell" tabindex="0" data-asset-cell data-sheet="${esc(r.__sheetName)}" data-row="${r.__rowNumber}" data-field="${esc(c)}" aria-label="Edit ${esc(c)}"`:''}>${esc(r[c]??"")}</td>`).join("")}</tr>`).join("")}</tbody></table></div><div class='mv-pagination'><span>Menampilkan ${rows.length?start+1:0}-${Math.min(start+ASSET_STORE_STATE.pageSize,rows.length)} dari ${rows.length}</span><div class='row'><button class='btn-ghost' data-asset-store-page='-1' ${ASSET_STORE_STATE.page<=1?'disabled':''}>Prev</button><button class='btn-ghost' data-asset-store-page='1' ${ASSET_STORE_STATE.page>=totalPage?'disabled':''}>Next</button></div></div>`}</div>`;}
function renderAssetStorePage(){if(!assetStoreApp)return;if(!ASSET_STORE_STATE.sheetList.length&&!ASSET_STORE_STATE.loadingList&&!ASSET_STORE_STATE.listError)ensureAssetStoreList();const selected=ASSET_STORE_STATE.selectedSheet;const {columns}=getAssetStoreRows();const sortOps=columns.map(c=>`<option value='${esc(c)}' ${ASSET_STORE_STATE.sortColumn===c?"selected":""}>${esc(c)}</option>`).join("");assetStoreApp.innerHTML=`<div class='archive-layout'><div class='card archive-section'><div class='section-header'><h3 class='page-title'>Asset Store</h3><div class='row'><select id='assetStoreSheetSelect'><option value=''>Semua Sheet</option>${ASSET_STORE_STATE.sheetList.map(s=>`<option value='${esc(s.key)}' ${s.key===selected?"selected":""}>${esc(s.name)}</option>`).join("")}</select>${canCrud()?`<button class="btn-primary" data-asset-action="create" ${!selected||!ASSET_STORE_STATE.cache[selected]?'disabled':''}>Tambah Asset</button>`:''}<button id='assetStoreRefreshBtn' class='btn-ghost'>Refresh Asset Store</button></div></div>${ASSET_STORE_STATE.loadingList?"<div class='state'>Memuat daftar sheet...</div>":ASSET_STORE_STATE.listError?`<div class='state error'>Gagal memuat data <button class='btn-ghost' data-retry-asset-list>Coba Lagi</button></div>`:""}</div><div class='card archive-section archive-filter-card'><div class='mv-filters open archive-filters'><input id='assetStoreSearch' class='search-lg' placeholder='Cari nama aset, store, atau kombinasi…' value='${esc(ASSET_STORE_STATE.searchInput)}'/><select id='assetStoreSortColumn'><option value=''>Urutkan Kolom</option>${sortOps}</select><select id='assetStoreSortDir'><option value='asc' ${ASSET_STORE_STATE.sortDirection==='asc'?'selected':''}>ASC</option><option value='desc' ${ASSET_STORE_STATE.sortDirection==='desc'?'selected':''}>DESC</option></select><select id='assetStoreColumnFilter'><option value='all'>Semua Kolom</option>${columns.map(c=>`<option value='${esc(c)}' ${ASSET_STORE_STATE.columnFilter===c?'selected':''}>Filter: ${esc(c)}</option>`).join('')}</select></div></div><div id='assetStoreDataSection'></div></div>`;renderAssetStoreTableOnly();}





async function updateHistoryRow(sheetKey,sheetName,rowNumber,values){const res=await fetch('/api/update-row',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({sheetKey,sheetName,rowNumber,values})});const data=await res.json();if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal update row');}
async function deleteHistoryRow(sheetKey,sheetName,rowNumber){const res=await fetch('/api/delete-row',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({sheetKey,sheetName,rowNumber})});const data=await res.json();if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal hapus row');}

const INLINE_EDIT_STATE={isEditing:false,editingRow:null,editingField:"",pendingSave:null,lastInputAt:0};
function createEditableCell(row,field,value,options){const td=document.createElement("td");td.className=`editable-cell ${options?.cellClass||""}`.trim();const rowNumber=Number(row?.rowNumber);const sheetName=getBalikanActiveSheetName(row);const state=getBalikanSaveStatus(rowNumber,field,sheetName);td.dataset.gridBalikanField=field;td.dataset.gridBalikanRow=String(rowNumber);td.dataset.gridBalikanSheet=sheetName;td.dataset.saveState=state?.status||"";td.title=state?.message||"";const display=formatDisplayDate(value)||"-";td.innerHTML=`${esc(display)}${state?.status==="saving"?"<span class='balikan-save-badge'>menyimpan</span>":state?.status==="queued"?"<span class='balikan-save-badge'>pending</span>":state?.status==="saved"?"<span class='balikan-save-badge saved'>tersimpan</span>":state?.status==="error"?"<span class='balikan-save-badge error'>gagal</span>":""}`;td.addEventListener("click",()=>{const latestValue=typeof options?.getLatestValue==="function"?options.getLatestValue({row,field,td}):row?.[field];startInlineEdit(td,row,field,latestValue,options);});return td;}
function startInlineEdit(cellEl,row,field,oldValue,options={}){const td=cellEl.closest('td')||cellEl;if(td.querySelector("input,select,textarea"))return;const saveDelayMs=Number(options.saveDelayMs||2000);const blurDelayMs=Number(options.blurDelayMs||1000);const showSaveButton=options.showSaveButton!==false;const input=document.createElement(options.multiline?"textarea":"input");const saveBtn=document.createElement("button");saveBtn.type="button";saveBtn.className="inline-edit-save-btn";saveBtn.textContent="Save";const prevValue=oldValue??"";input.value=String(prevValue);input.className="inline-edit-input inline-editor";td.classList.add("editing");td.innerHTML="";td.appendChild(input);if(showSaveButton)td.appendChild(saveBtn);input.focus();input.select();let cancelled=false,saving=false,pendingTimer=null,lastInputAt=0;INLINE_EDIT_STATE.isEditing=true;INLINE_EDIT_STATE.editingRow=Number(row?.rowNumber)||null;INLINE_EDIT_STATE.editingField=String(field||"");const clearPending=()=>{const timer=pendingTimer;if(timer){clearTimeout(timer);pendingTimer=null;}if(INLINE_EDIT_STATE.pendingSave===timer)INLINE_EDIT_STATE.pendingSave=null;};const finish=(value)=>{td.classList.remove("editing");td.textContent=value||"-";if(INLINE_EDIT_STATE.editingRow===(Number(row?.rowNumber)||null)&&INLINE_EDIT_STATE.editingField===String(field||"")){INLINE_EDIT_STATE.isEditing=false;INLINE_EDIT_STATE.editingRow=null;INLINE_EDIT_STATE.editingField="";clearPending();}};async function save(reason="manual"){if(cancelled||saving)return;const newValue=input.value.trim();if(newValue===String(prevValue)){options.onCancel?.({row,field,value:prevValue,td});finish(prevValue);return;}saving=true;try{await options.onSave?.({row,field,value:newValue,oldValue:prevValue,td,reason});if(row&&field)row[field]=newValue;finish(newValue);}catch(err){if(row&&field)row[field]=prevValue;options.onCancel?.({row,field,value:prevValue,td});finish(prevValue);toast(err?.message||"Gagal update data","error");}finally{saving=false;}}const queueAutoSave=(reason="typing")=>{clearPending();lastInputAt=Date.now();INLINE_EDIT_STATE.lastInputAt=lastInputAt;pendingTimer=setTimeout(()=>{if(cancelled||saving)return;const idleFor=Date.now()-lastInputAt;if(idleFor<saveDelayMs-50)return;save(reason);},saveDelayMs);INLINE_EDIT_STATE.pendingSave=pendingTimer;};input.addEventListener("input",()=>{options.onInput?.({row,field,value:input.value,td,input});queueAutoSave("typing-idle");});input.addEventListener("blur",()=>{clearPending();pendingTimer=setTimeout(()=>{if(cancelled||saving)return;save("blur-delay");},blurDelayMs);INLINE_EDIT_STATE.pendingSave=pendingTimer;});input.addEventListener("focus",()=>{clearPending();});if(showSaveButton)saveBtn.addEventListener("click",()=>save("button"));input.addEventListener("keydown",(e)=>{if(e.key==="Enter"&&(!options.multiline||e.ctrlKey||e.metaKey)){e.preventDefault();clearPending();save("enter");}if(e.key==="Escape"){cancelled=true;options.onCancel?.({row,field,value:prevValue,td});finish(prevValue);}});}
function balikanSheetPreferenceKey(){const owner=inventoryDraftOwner();return owner?`wms:balikan-sheet:v1:${encodeURIComponent(owner)}`:'';}
function readBalikanSheetPreference(){try{const key=balikanSheetPreferenceKey();return key?localStorage.getItem(key)||'':'';}catch{return '';}}
function saveBalikanSheetPreference(sheet){try{const key=balikanSheetPreferenceKey();if(key){if(sheet)localStorage.setItem(key,sheet);else localStorage.removeItem(key);}}catch{}}
async function loadBalikanSheets(){
  if(!balikanSheetSelect)return;
  const generation=authRequestGeneration;
  balikanSheetSelect.disabled=true;
  balikanSheetSelect.innerHTML='<option value="">Memuat daftar sheet...</option>';
  try{
    const res=await fetch('/api/balikan-store/sheets');
    const data=await res.json();
    if(generation!==authRequestGeneration)return;
    if(!res.ok)throw new Error(data?.message||'Gagal memuat daftar sheet');
    BALIKAN_STATE.sheets=Array.isArray(data?.sheets)?data.sheets.filter(n=>String(n||'').toUpperCase().includes('TRIP')):[];
    balikanSheetSelect.innerHTML='<option value="">Pilih sheet TRIP</option><option value="'+BALIKAN_ALL_TRIP_VALUE+'">Semua Sheet TRIP</option>'+BALIKAN_STATE.sheets.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
    const candidate=window.currentTripSheet||readBalikanSheetPreference();
    const selected=candidate&&(candidate===BALIKAN_ALL_TRIP_VALUE||BALIKAN_STATE.sheets.includes(candidate))?candidate:'';
    if(candidate&&!selected){window.currentTripSheet='';saveBalikanSheetPreference('');}
    if(selected){balikanSheetSelect.value=selected;if(!window.currentTripSheet)await selectBalikanSheet(selected);}
    if(!window.currentTripSheet){
      setBalikanDisplayRows([],[]);
      balikanSummary.textContent='Pilih satu sheet TRIP untuk mulai.';
      balikanTable.innerHTML='<div class="balikan-empty-state"><i data-lucide="table-2"></i><strong>Pilih sheet yang ingin ditampilkan</strong><span>Data baru dimuat setelah sheet dipilih, sehingga halaman tetap cepat.</span></div>';
      if(window.lucide)lucide.createIcons();
    }
  }catch(err){
    balikanSheetSelect.innerHTML='<option value="">Gagal memuat daftar sheet</option>';
    toast(err?.message||'Gagal memuat daftar sheet','error');
    throw err;
  }finally{balikanSheetSelect.disabled=false;}
}
function tagBalikanRows(rows=[],sheetName=""){return (Array.isArray(rows)?rows:[]).map(row=>({...row,sheetName:String(row?.sheetName||sheetName||'').trim()}));}
function getBalikanActiveSheetName(row=null){return String(row?.sheetName||window.currentTripSheet||'').trim();}
async function fetchBalikanSheetRows(sheetName,{force=false,signal}={}){const sheet=String(sheetName||'').trim();if(!sheet)return {rows:[],dynamicColumns:[]};if(!force&&Array.isArray(BALIKAN_STATE.sheetCache[sheet]))return {rows:tagBalikanRows(BALIKAN_STATE.sheetCache[sheet],sheet),dynamicColumns:BALIKAN_STATE.dynamicColumnCache[sheet]||[],fromCache:true};const cache=getBalikanRowsCache(sheet);if(cache&&!force){const rows=tagBalikanRows(cache.rows,sheet);BALIKAN_STATE.sheetCache[sheet]=rows;BALIKAN_STATE.dynamicColumnCache[sheet]=Array.isArray(cache.dynamicColumns)?cache.dynamicColumns:[];BALIKAN_STATE.sheetChecksums[sheet]=cache.checksum||checksumBalikanRows(rows,BALIKAN_STATE.dynamicColumnCache[sheet]);return {rows,dynamicColumns:BALIKAN_STATE.dynamicColumnCache[sheet],fromCache:true};}const url=`/api/balikan-store?sheetName=${encodeURIComponent(sheet)}`;
let {res,data}=await fetchJsonSafe(url,{cache:'no-store',signal});
if([502,503,504].includes(res.status)){
 await new Promise(resolve=>setTimeout(resolve,350));
 signal?.throwIfAborted();
 ({res,data}=await fetchJsonSafe(url,{cache:'no-store',signal}));
}
if(!res.ok||data?.success===false||!Array.isArray(data?.rows))throw new Error(data?.message||`Gagal memuat data ${sheet}`);const rows=tagBalikanRows(Array.isArray(data?.rows)?data.rows:[],sheet);const dynamicColumns=Array.isArray(data?.dynamicColumns)?data.dynamicColumns:[];const checksum=checksumBalikanRows(rows,dynamicColumns);BALIKAN_STATE.sheetCache[sheet]=rows;BALIKAN_STATE.dynamicColumnCache[sheet]=dynamicColumns;BALIKAN_STATE.sheetChecksums[sheet]=checksum;setBalikanRowsCache(sheet,{rows,dynamicColumns,checksum,updatedAt:Date.now()});return {rows,dynamicColumns,fromCache:false};}
async function fetchAllBalikanTripRows({force=false,signal,onProgress}={}){
 const sheets=[...BALIKAN_STATE.sheets],results=new Map(),missing=[];
 for(const sheet of sheets){if(!force&&BALIKAN_STATE.sheetCache[sheet])results.set(sheet,{rows:tagBalikanRows(BALIKAN_STATE.sheetCache[sheet],sheet),dynamicColumns:BALIKAN_STATE.dynamicColumnCache[sheet]||[]});else missing.push(sheet);}
 let failures=[];
 if(missing.length){const {res,data}=await fetchJsonSafe('/api/balikan-store/all?'+new URLSearchParams({sheets:JSON.stringify(missing)}),{cache:'no-store',signal});if(!res.ok)throw Error(data?.message||'Gagal memuat semua TRIP');failures=data.failures||[];
 for(const result of data.sheets||[]){const sheet=result.sheetName,rows=tagBalikanRows(result.rows||[],sheet),dynamicColumns=result.dynamicColumns||[],checksum=checksumBalikanRows(rows,dynamicColumns);BALIKAN_STATE.sheetCache[sheet]=rows;BALIKAN_STATE.dynamicColumnCache[sheet]=dynamicColumns;BALIKAN_STATE.sheetChecksums[sheet]=checksum;results.set(sheet,{rows,dynamicColumns});}
 }
 const loaded=sheets.map(sheet=>results.get(sheet)).filter(Boolean),dynamicByKey=new Map();loaded.forEach(result=>result.dynamicColumns.forEach(column=>{if(!dynamicByKey.has(column.key))dynamicByKey.set(column.key,column);}));onProgress?.(loaded.length,sheets.length);
 return {rows:loaded.flatMap(result=>result.rows),dynamicColumns:[...dynamicByKey.values()],failures};
}

function setBalikanDisplayRows(rows=[],dynamicColumns=[]){window.BALIKAN_ROWS=tagBalikanRows(rows);window.BALIKAN_DYNAMIC_COLUMNS=Array.isArray(dynamicColumns)?dynamicColumns:[];BALIKAN_STATE.lastDataChecksum=checksumBalikanRows(window.BALIKAN_ROWS,window.BALIKAN_DYNAMIC_COLUMNS);BALIKAN_STATE.lastRefreshAt=Date.now();setCacheSafe(MODULE_CACHE_KEYS.balikanStore,window.BALIKAN_ROWS);applyPendingBalikanEditsToRows();renderBalikanTable(true);balikanEntryController?.refresh();}
async function selectBalikanSheet(sheetName){
  const sheet=String(sheetName||'').trim();
  window.currentTripSheet=sheet;
  balikanEntryController?.refresh();
  saveBalikanSheetPreference(sheet);
  if(balikanSheetSelect)balikanSheetSelect.value=sheet;
  BALIKAN_STATE.requestId+=1;
  BALIKAN_STATE.requestController?.abort();
  BALIKAN_STATE.requestController=null;
  Object.assign(BALIKAN_STATE,{highlightRowNumber:null,highlightSheetName:'',selectedSkuRowNumber:null,selectedSkuSheetName:'',selectedSkuValue:''});
  if(!sheet){
    setBalikanDisplayRows([],[]);
    balikanSummary.textContent='Pilih satu sheet TRIP untuk mulai.';
    balikanTable.innerHTML='<div class="balikan-empty-state"><i data-lucide="table-2"></i><strong>Belum ada sheet dipilih</strong><span>Pilih satu sheet di atas untuk memuat datanya.</span></div>';
    if(window.lucide)lucide.createIcons();
    return;
  }
  return loadBalikanRows({force:sheet!==BALIKAN_ALL_TRIP_VALUE});
}
async function loadBalikanRows(options={}){
  const {background=false,force=false,throwOnError=false}=options||{};
  const requestedSheet=String(window.currentTripSheet||'').trim();
  if(!requestedSheet){if(!background)await selectBalikanSheet('');return {skipped:true,reason:'sheet-required'};}
  const requestId=++BALIKAN_STATE.requestId;
  BALIKAN_STATE.requestController?.abort();
  const controller=new AbortController();
  BALIKAN_STATE.requestController=controller;
  BALIKAN_STATE.isRefreshing=true;
  balikanSheetSelect?.classList.add('is-loading');
  if(balikanSheetSelect)balikanSheetSelect.disabled=true;
  const isAllTrip=requestedSheet===BALIKAN_ALL_TRIP_VALUE;
  BALIKAN_STATE.allTripLoading=isAllTrip;
  if(!background){balikanSummary.textContent=isAllTrip?'Menyiapkan semua sheet TRIP...':`Memuat ${requestedSheet}...`;balikanTable.innerHTML='<div class="balikan-loading"><span class="btn-spinner-inline"></span> Mengambil data sheet...</div>';}
  try{
    if(balikanSortSelect)balikanSortSelect.value=BALIKAN_STATE.sortBy||'default';
    syncBalikanAutoCheckToggle();
    const result=isAllTrip
      ?await fetchAllBalikanTripRows({force,signal:controller.signal,onProgress:(done,total)=>{if(!background&&requestId===BALIKAN_STATE.requestId)balikanSummary.textContent=`Memuat semua sheet TRIP ${done}/${total}...`;}})
      :await fetchBalikanSheetRows(requestedSheet,{force,signal:controller.signal});
    const {rows,dynamicColumns}=result;
    if(requestId!==BALIKAN_STATE.requestId||requestedSheet!==window.currentTripSheet)return {skipped:true,reason:'stale-request'};
    setBalikanDisplayRows(rows,dynamicColumns);
    if(isAllTrip&&result.failures?.length)toast(`${result.failures.length} sheet gagal dimuat. Data sheet lain tetap ditampilkan.`,'warning');
    return rows;
  }catch(err){
    if(err?.name==='AbortError'||requestId!==BALIKAN_STATE.requestId)return {skipped:true,reason:'aborted'};
    if(!background)toast(err?.message||'Gagal memuat data Balikan Store','error');
    if(throwOnError)throw err;
    return {error:err};
  }finally{
    if(requestId===BALIKAN_STATE.requestId){BALIKAN_STATE.isRefreshing=false;BALIKAN_STATE.allTripLoading=false;BALIKAN_STATE.requestController=null;balikanSheetSelect?.classList.remove('is-loading');if(balikanSheetSelect)balikanSheetSelect.disabled=false;}
  }
}

function hasBalikanUnfinishedLocalChange(){return INLINE_EDIT_STATE.isEditing||BALIKAN_STATE.saveInProgress||Object.keys(BALIKAN_STATE.pendingEdits||{}).length>0||!!balikanTable?.querySelector('.inline-edit-input');}
async function refreshBalikanStoreFull({background=true,force=true}={}){if(hasBalikanUnfinishedLocalChange())return {skipped:true,reason:'local-edit'};await loadBalikanRows({background,force});return {skipped:false,rows:Array.isArray(window.BALIKAN_ROWS)?window.BALIKAN_ROWS.length:0};}

function isCheckedValue(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return value === true || v === "true" || v === "1" || v === "yes" || v === "ya" || v === "checked" || v === "✓" || v === "☑";
}
function filterBalikanRows(rows,keyword){const q=String(keyword||"").toLowerCase().trim();if(!q)return rows;return rows.filter(row=>String(row.sku||"").toLowerCase().includes(q)||String(row.namaBarang||"").toLowerCase().includes(q)||String(row.lokasi||"").toLowerCase().includes(q)||String(row.status||"").toLowerCase().includes(q)||String(row.keterangan||"").toLowerCase().includes(q));}
function scrollToBalikanRow(rowNumber,sheetName=""){const el=document.getElementById(getBalikanDomRowId(rowNumber,sheetName));if(el)el.scrollIntoView({behavior:"smooth",block:"center",inline:"nearest"});}


function formatBalikanFieldName(field){const map={qty:'Qty',rakTujuan:'Rak Tujuan',lokasi:'Lokasi',stokBulky:'Stok Bulky',stokRetail:'Stok Retail',status:'Status',keterangan:'Keterangan'};return map[field]||field;}
function getBalikanTableColumns(){const dynamic=(window.BALIKAN_DYNAMIC_COLUMNS||[]).map(col=>[col.key,col.header||col.key]);return [...BALIKAN_BASE_COLUMNS,...dynamic.filter(([key])=>!BALIKAN_BASE_COLUMNS.some(([baseKey])=>baseKey===key))];}
function getBalikanUniqueOptions(rows,col){const version=`${BALIKAN_STATE.lastDataChecksum}|${getBalikanTableColumns().map(([key])=>key).join('|')}`;if(BALIKAN_STATE.filterOptionsVersion!==version){BALIKAN_STATE.filterOptionsVersion=version;BALIKAN_STATE.filterOptionsByColumn={};}const cache=BALIKAN_STATE.filterOptionsByColumn||(BALIKAN_STATE.filterOptionsByColumn={});if(!cache[col])cache[col]=getUniqueOptions(rows,col,'balikan');return cache[col];}
function ensureBalikanFilterState(){if(!BALIKAN_STATE.filterState)BALIKAN_STATE.filterState={page:1,pageSize:50,openFilterCol:'',columnFilters:{},rows:[],filtered:[]};const st=BALIKAN_STATE.filterState;if(![25,50,100].includes(Number(st.pageSize)))st.pageSize=50;if(!Number.isFinite(Number(st.page))||Number(st.page)<1)st.page=1;getBalikanTableColumns().forEach(([k])=>{if(!Array.isArray(st.columnFilters[k]))st.columnFilters[k]=[];});return st;}
function getBalikanCacheKey(sheetName){return `${MODULE_CACHE_KEYS.balikanStore}:v2:${String(sheetName||'default')}`;}
function checksumBalikanRows(rows=[],dynamicColumns=[]){try{return JSON.stringify({cols:(dynamicColumns||[]).map(c=>[c.key,c.header]),rows:(rows||[]).map(r=>[r.rowNumber,r.no,r.sku,r.namaBarang,r.qty,r.rakTujuan,r.lokasi,r.stokBulky,r.stokRetail,r.status,r.keterangan,r.checked,r.locations,r.lastInboundLocation,...(dynamicColumns||[]).map(c=>r?.[c.key])])});}catch(_err){return `${rows?.length||0}:${Date.now()}`;}}
function getBalikanRowsCache(sheetName){try{const parsed=JSON.parse(localStorage.getItem(getBalikanCacheKey(sheetName))||'null');return parsed&&Array.isArray(parsed.rows)?parsed:null;}catch(_err){return null;}}
function setBalikanRowsCache(sheetName,payload){try{localStorage.setItem(getBalikanCacheKey(sheetName),JSON.stringify(payload));}catch(_err){}}
function normalizeBalikanRawSearch(value){return String(value||"").toLowerCase().trim().replace(/\s+/g," ");}
function getBalikanSearchTokens(query){return normalizeBalikanRawSearch(query).split(' ').filter(Boolean);}
function getBalikanSkuBarcodeSearchValues(row){
  const values=[row?.sku,row?.barcode];
  Object.entries(row||{}).forEach(([key,value])=>{
    if(/barcode|sku|kode/i.test(key))values.push(value);
  });
  return values.map(normalizeBalikanRawSearch).filter(Boolean);
}
function matchesBalikanSkuBarcodeRaw(row,query){
  const q=normalizeBalikanRawSearch(query);
  if(!q)return false;
  return getBalikanSkuBarcodeSearchValues(row).some(value=>value.includes(q));
}
function normalizeBalikanLocationSearchValue(value){
  return decodeBalikanLocationValue(value)
    .toLowerCase()
    .trim()
    .replace(/[\u2010-\u2015]/g,'-')
    .replace(/[\/_]+/g,'-')
    .replace(/\s*-\s*/g,'-')
    .replace(/\s+/g,' ')
    .replace(/\s/g,'-')
    .replace(/-+/g,'-')
    .replace(/^-|-$/g,'');
}
function isBalikanLocationSearchQuery(query){
  const raw=String(query||'').trim();
  const normalized=normalizeBalikanLocationSearchValue(raw);
  if(!normalized)return false;
  if(/\b(area|ruang|rak|bin|hold|tr)\b/i.test(raw))return true;
  if(/[\s\-\/_]/.test(raw)&&/[a-z]/i.test(raw)&&/\d/.test(raw))return true;
  return /^[a-z]{1,6}\d{1,4}-\d/.test(normalized)||/^[a-z]{1,6}-\d{1,4}(?:-[a-z0-9]+)+$/i.test(normalized);
}
function getBalikanRowLocationSearchValues(row){
  const parts=splitBalikanLocationNames(row?.lokasi);
  const values=parts.length?parts:[row?.lokasi];
  return values.map(normalizeBalikanLocationSearchValue).filter(Boolean);
}
function isBalikanPartialLocationQuery(queryNormalized){
  return String(queryNormalized||'').split('-').filter(Boolean).length<=2;
}
function matchesBalikanLocationQuery(row,queryNormalized){
  if(!queryNormalized)return true;
  const allowPartial=isBalikanPartialLocationQuery(queryNormalized);
  return getBalikanRowLocationSearchValues(row).some(location=>location===queryNormalized||(allowPartial&&(location.startsWith(`${queryNormalized}-`)||location.includes(queryNormalized))));
}
const balikanSearchTextCache=new WeakMap();
function getBalikanSearchText(row){const signature=`${row?.sku??''} ${row?.barcode??''} ${row?.namaBarang??''} ${row?.lokasi??''} ${row?.status??''} ${row?.keterangan??''} ${Object.values(row||{}).join(' ')}`,cached=balikanSearchTextCache.get(row);if(cached?.signature===signature)return cached.text;const text=normalizeSearch(signature);balikanSearchTextCache.set(row,{signature,text});return text;}

function applyBalikanTableFilters(rows,mode='balikan',omitCol=''){const st=ensureBalikanFilterState();const rawQuery=window.balikanSearchKeyword||'';const q=normalizeBalikanRawSearch(rawQuery);const qTokens=getBalikanSearchTokens(q);const isLocationQuery=isBalikanLocationSearchQuery(rawQuery)&&qTokens.length===1;const locationQuery=normalizeBalikanLocationSearchValue(rawQuery);const exactScanSku=normalizeBalikanRawSearch(BALIKAN_STATE.exactScanSku||'');const selectedSku=normalizeBalikanRawSearch(BALIKAN_STATE.selectedSkuValue||'');const activeColumns=getBalikanTableColumns().map(([col])=>[col,st.columnFilters[col]||[]]).filter(([col,selected])=>col!==omitCol&&selected.length);return rows.filter(r=>{if(activeColumns.some(([col,selected])=>!selected.includes(sanitizeFilterValue(getFilterRowValue(r,col,'balikan')))))return false;if(exactScanSku&&normalizeBalikanRawSearch(r.sku)!==exactScanSku)return false;if(selectedSku&&q===selectedSku&&normalizeBalikanRawSearch(r.sku)!==selectedSku)return false;if(qTokens.length){if(matchesBalikanSkuBarcodeRaw(r,q))return true;if(isLocationQuery){if(!matchesBalikanLocationQuery(r,locationQuery))return false;}else{const rowText=getBalikanSearchText(r);if(!qTokens.every(token=>rowText.includes(token)))return false;}}return true;});}



function toNumberSafe(value){
  const parsed=Number(String(value??'').replace(/[^0-9.-]/g,''));
  return Number.isFinite(parsed)?parsed:0;
}
function decodeBalikanLocationValue(locationValue){
  const raw=String(locationValue??'').trim();
  if(!raw)return '';
  if(!/%[0-9A-Fa-f]{2}/.test(raw))return raw;
  try{return decodeURIComponent(raw).trim();}
  catch(_err){return raw;}
}
function normalizeBalikanLocation(locationValue){
  return clean(decodeBalikanLocationValue(locationValue));
}
function splitBalikanLocationNames(lokasiValue){
  return decodeBalikanLocationValue(lokasiValue)
    .split(/\r?\n|[;,|/]+|\s+dan\s+/i)
    .map(part=>decodeBalikanLocationValue(part))
    .filter(Boolean);
}
function buildBalikanLocationStockIndex(){
  const stockIndex=new Map();
  (DATA["Kartu Stock"]||[]).forEach(row=>{
    const skuKey=clean(getVal(row,["sku"]));
    if(!skuKey)return;
    const qty=toNumberSafe(getVal(row,["stok akhir","closing stock","ending stock","saldo akhir","qty","stok","quantity"]));
    splitBalikanLocationNames(getVal(row,["lokasi","location","rak","bin","area"])).forEach(lokasi=>{
      const key=`${skuKey}|${normalizeBalikanLocation(lokasi)}`;
      stockIndex.set(key,(stockIndex.get(key)||0)+qty);
    });
  });
  return stockIndex;
}
function getBalikanLocationSummary(rows=[]){
  const totals=new Map();
  const countedSkuLocations=new Set();
  const stockIndex=buildBalikanLocationStockIndex();
  (rows||[]).forEach(row=>{
    const sku=String(row?.sku??'').trim();
    const skuKey=clean(sku);
    if(!skuKey)return;
    splitBalikanLocationNames(row?.lokasi).forEach(lokasi=>{
      const lokasiKey=normalizeBalikanLocation(lokasi);
      const countedKey=`${skuKey}|${lokasiKey}`;
      if(!lokasiKey||countedSkuLocations.has(countedKey))return;
      countedSkuLocations.add(countedKey);
      totals.set(lokasi,(totals.get(lokasi)||0)+(stockIndex.get(countedKey)||0));
    });
  });
  return [...totals.entries()].map(([lokasi,qty])=>({lokasi,qty})).sort((a,b)=>b.qty-a.qty||a.lokasi.localeCompare(b.lokasi,'id'));
}
function getBalikanSkuLocationOptions(row){
  const locations=new Map();
  const addLocation=(lokasi,qty=null)=>{
    const rawLocation=decodeBalikanLocationValue(lokasi);
    const displayLabel=rawLocation;
    const key=normalizeBalikanLocation(rawLocation);
    if(!key)return;
    const existing=locations.get(key);
    if(existing){
      if(qty!==null&&qty!==undefined&&String(qty).trim()!=='')existing.qty=(existing.qty??0)+toNumberSafe(qty);
      return;
    }
    const hasQty=qty!==null&&qty!==undefined&&String(qty).trim()!=='';
    locations.set(key,{lokasi:displayLabel,rawLocation,displayLabel,qty:hasQty?toNumberSafe(qty):null});
  };
  (Array.isArray(row?.locations)?row.locations:[]).forEach(item=>addLocation(item?.lokasi,item?.qty));
  splitBalikanLocationNames(row?.lokasi).forEach(lokasi=>addLocation(lokasi,null));
  return [...locations.values()].sort((a,b)=>(b.qty??-Infinity)-(a.qty??-Infinity)||a.lokasi.localeCompare(b.lokasi,'id'));
}
function getBalikanLocationCardRow(rows=[]){
  const list=Array.isArray(rows)?rows:[];
  const selectedRowNumber=Number(BALIKAN_STATE.selectedSkuRowNumber)||0;
  if(selectedRowNumber){
    const selected=list.find(row=>Number(row?.rowNumber)===selectedRowNumber&&(!BALIKAN_STATE.selectedSkuSheetName||getBalikanActiveSheetName(row)===BALIKAN_STATE.selectedSkuSheetName));
    if(selected)return selected;
  }
  return list.length===1?list[0]:null;
}
function isBalikanLocationRowSelected(row){
  if(!row)return false;
  const st=ensureBalikanFilterState();
  const visibleRows=Array.isArray(st.filtered)?st.filtered:[];
  if(visibleRows.length===1){
    const single=visibleRows[0];
    return Number(row?.rowNumber)===Number(single?.rowNumber)&&getBalikanActiveSheetName(row)===getBalikanActiveSheetName(single);
  }
  const selectedRowNumber=Number(BALIKAN_STATE.selectedSkuRowNumber)||0;
  if(!selectedRowNumber)return false;
  return Number(row?.rowNumber)===selectedRowNumber&&(!BALIKAN_STATE.selectedSkuSheetName||getBalikanActiveSheetName(row)===BALIKAN_STATE.selectedSkuSheetName);
}
function getBalikanStatusBadgeClass(status){
  const normalized=clean(status);
  if(normalized==='sesuai')return 'is-sesuai';
  if(normalized==='lebih kirim')return 'is-lebih-kirim';
  if(normalized==='kurang kirim')return 'is-kurang-kirim';
  return '';
}
function renderBalikanStatusBadge(row){
  if(!isBalikanLocationRowSelected(row))return '';
  const status=String(row?.status??'').trim();
  const cls=getBalikanStatusBadgeClass(status);
  if(!status||!cls)return '';
  return `<span class='balikan-status-badge ${cls}'>${esc(status)}</span>`;
}
function renderBalikanLocationCardContent(rows=[]){
  const list=Array.isArray(rows)?rows:[];
  const row=getBalikanLocationCardRow(list);
  if(!row){
    const count=list.length;
    const bySheet=new Map();
    list.forEach(item=>{const sheet=getBalikanActiveSheetName(item)||'-';if(clean(item?.lokasi))bySheet.set(sheet,(bySheet.get(sheet)||0)+1);});
    const sheetHtml=[...bySheet.entries()].map(([sheet,total])=>`<div class='balikan-location-sheet-row'><span class='balikan-sheet-badge'>${esc(sheet)}</span><strong>${total} lokasi</strong></div>`).join('');
    return `<div class='k'>Lokasi</div><div class='v'>${count?`${count} lokasi ditemukan`:'Pilih 1 SKU dulu'}</div><div class='subtitle'>${count?'Seluruh hasil tampil dihitung lintas sheet. Tap SKU di tabel untuk memilih row sebelum update lokasi.':'Tidak ada baris hasil pencarian.'}</div>${sheetHtml?`<div class='balikan-location-sheet-list'>${sheetHtml}</div>`:''}`;
  }
  const locations=getBalikanSkuLocationOptions(row);
  if(!locations.length)return `<div class='k'>Lokasi</div><div class='v'>Tidak ada lokasi</div><div class='subtitle'>Lokasi kosong tidak bisa dipilih.</div>`;
  const activeKey=normalizeBalikanLocation(row?.lokasi);
  const hasActive=locations.some(item=>normalizeBalikanLocation(item.rawLocation||item.lokasi)===activeKey);
  const canUpdate=getPermissions().canUpdate!==false;
  const sheetBadge=`<span class='balikan-sheet-badge'>${esc(getBalikanActiveSheetName(row)||'-')}</span>`;
  const statusBadge=renderBalikanStatusBadge(row);
  const selectedMeta=isBalikanLocationRowSelected(row)?`${sheetBadge}${statusBadge}`:sheetBadge;
  return `<div class='k'>Lokasi</div><div class='v balikan-location-title'><span>${esc(row.sku||'-')}</span> ${selectedMeta}</div><div class='subtitle'>${locations.length} lokasi ditemukan. Tap lokasi untuk update kolom LOKASI.</div><div class='balikan-location-list'>${locations.map((item,index)=>{
    const displayLabel=decodeBalikanLocationValue(item.displayLabel||item.lokasi);
    const rawLocation=decodeBalikanLocationValue(item.rawLocation||item.lokasi);
    const itemKey=normalizeBalikanLocation(rawLocation);
    const active=hasActive&&itemKey===activeKey;
    const inactive=hasActive&&!active;
    const lastUsed=!!itemKey&&itemKey!=='masih di inbound'&&itemKey===normalizeBalikanLocation(row.lastInboundLocation);
    const qtyLabel=item.qty===null||item.qty===undefined?'—':`${item.qty} pcs`;
    return `<button type='button' class='balikan-location-item ${active?'is-active':''} ${inactive?'is-inactive':''}' title='${index<9?`Alt + ${index+1} • `:''}${esc(displayLabel)}' ${index<9?`aria-keyshortcuts='Alt+${index+1}'`:''} data-balikan-location-select='1' data-sheet-name='${esc(getBalikanActiveSheetName(row))}' data-row-number='${Number(row.rowNumber)||0}' data-location='${esc(rawLocation)}' ${!itemKey||!canUpdate?'disabled':''} aria-pressed='${active?'true':'false'}'><span class='balikan-location-name'>${esc(displayLabel)}${lastUsed?" <small class='balikan-last-location'>(terakhir digunakan)</small>":''} :</span><strong>${qtyLabel}</strong></button>`;
  }).join('')}</div>`;
}
function getBalikanInventFieldKey(){
  const cols=Array.isArray(window.BALIKAN_DYNAMIC_COLUMNS)?window.BALIKAN_DYNAMIC_COLUMNS:[];
  const found=cols.find(col=>clean(col?.header)==='invent'||clean(col?.key)==='invent');
  return found?.key||'invent';
}
function isBalikanInventField(field){
  const normalized=clean(field);
  if(normalized==='invent')return true;
  const cols=Array.isArray(window.BALIKAN_DYNAMIC_COLUMNS)?window.BALIKAN_DYNAMIC_COLUMNS:[];
  return cols.some(col=>String(col?.key||'')===String(field||'')&&clean(col?.header)==='invent');
}
function getBalikanInventValue(row){
  if(!row)return '';
  const direct=String(row?.invent??'').trim();
  if(direct)return direct;
  const key=getBalikanInventFieldKey();
  return String(row?.[key]??'').trim();
}
function renderBalikanKeteranganCardContent(rows=[]){
  const list=Array.isArray(rows)?rows:[];
  const row=getBalikanLocationCardRow(list);
  const text=String(row?.keterangan??'').trim();
  return `<div class='k'>Keterangan</div><div class='v balikan-keterangan-value ${text?'':'is-empty'}'>${text?esc(text):'Tidak ada keterangan'}</div>`;
}
function renderBalikanInventCardContent(rows=[]){
  const list=Array.isArray(rows)?rows:[];
  const row=getBalikanLocationCardRow(list);
  const value=getBalikanInventValue(row);
  return `<div class='k'>Invent</div><div class='v balikan-invent-value ${value?'':'is-empty'}'>${value?esc(value):'-'}</div>`;
}
function updateBalikanLocationCard(rows=[]){
  const card=document.getElementById('balikanLocationCard');
  if(!card)return;
  card.innerHTML=renderBalikanLocationCardContent(rows);
}
function updateBalikanKeteranganCard(rows=[]){
  const card=document.getElementById('balikanKeteranganCard');
  if(!card)return;
  card.innerHTML=renderBalikanKeteranganCardContent(rows);
}
function updateBalikanInventCard(rows=[]){
  const card=document.getElementById('balikanInventCard');
  if(!card)return;
  card.innerHTML=renderBalikanInventCardContent(rows);
}
function updateBalikanSummaryCardsFromCurrentRows(){
  const st=ensureBalikanFilterState();
  const baseRows=(window.BALIKAN_ROWS||[]).map(r=>({...r}));
  const rows=sortBalikanRows(applyBalikanTableFilters(baseRows),BALIKAN_STATE.sortBy||'default');
  st.rows=baseRows;
  st.filtered=rows;
  renderBalikanSummaryInfo(rows,baseRows);
}
function updateBalikanLocationCardFromCurrentRows(){
  updateBalikanSummaryCardsFromCurrentRows();
}

function parseBalikanSkuSequence(value){
  const text=String(value??'');
  const match=text.match(/^(.*?)(\d+)$/);
  if(!match)return null;
  return {prefix:match[1],digits:match[2],value:BigInt(match[2])};
}
function syncBalikanSkuStepper(){
  const input=document.querySelector('#balikanSearchInput')||balikanSearchInput;
  const sequence=parseBalikanSkuSequence(input?.value||'');
  document.querySelectorAll('#page-balikan-store [data-balikan-sku-step]').forEach(button=>{
    const delta=BigInt(Number(button.dataset.balikanSkuStep)||0);
    const nextValue=sequence?sequence.value+delta:0n;
    const upperLimit=sequence?10n**BigInt(sequence.digits.length):0n;
    button.disabled=!sequence||nextValue<0n||nextValue>=upperLimit;
  });
}
function stepBalikanSku(delta){
  const input=document.querySelector('#balikanSearchInput')||balikanSearchInput;
  const sequence=parseBalikanSkuSequence(input?.value||'');
  if(!input||!sequence)return;
  const nextValue=sequence.value+BigInt(delta);
  if(nextValue<0n||nextValue>=10n**BigInt(sequence.digits.length))return;
  const keyword=sequence.prefix+nextValue.toString().padStart(sequence.digits.length,'0');
  input.value=keyword;
  window.balikanSearchKeyword=keyword;
  BALIKAN_STATE.exactScanSku='';
  BALIKAN_STATE.selectedSkuRowNumber=null;
  BALIKAN_STATE.selectedSkuSheetName='';
  BALIKAN_STATE.selectedSkuValue='';
  const baseRows=(window.BALIKAN_ROWS||[]).map(row=>({...row}));
  const matches=sortBalikanRows(applyBalikanTableFilters(baseRows),BALIKAN_STATE.sortBy||'default');
  if(matches.length===1){
    const row=matches[0];
    BALIKAN_STATE.selectedSkuRowNumber=Number(row.rowNumber)||null;
    BALIKAN_STATE.selectedSkuSheetName=getBalikanActiveSheetName(row);
    BALIKAN_STATE.selectedSkuValue=String(row.sku||'').trim();
  }
  clearTimeout(BALIKAN_STATE.searchDebounceTimer);
  saveBalikanSearchHistory(keyword);
  syncBalikanSkuStepper();
  renderBalikanTable(true);
  window.setTimeout(()=>input.focus(),0);
}

function getBalikanSearchHistory(){try{const raw=localStorage.getItem(CACHE_KEYS.balikanSearchHistory);const list=JSON.parse(raw||"[]");return Array.isArray(list)?list.map(item=>String(item||"").trim()).filter(Boolean).slice(0,10):[];}catch(_err){return [];}}
function renderBalikanSearchHistory(){const wrap=document.getElementById("balikanSearchHistory");if(!wrap)return;const items=getBalikanSearchHistory();if(!items.length){wrap.innerHTML="";return;}wrap.innerHTML=`<div class='balikan-history-head'><span>History pencarian</span><button class='btn-ghost balikan-history-clear' type='button' data-balikan-history-clear>Clear history</button></div><div class='balikan-history-chips'>${items.map(item=>`<button class='balikan-history-chip' type='button' data-balikan-history='${encAttr(item)}'><span>${esc(item)}</span><span class='balikan-history-remove' role='button' tabindex='-1' aria-label='Hapus ${esc(item)}' data-balikan-history-remove='${encAttr(item)}'>×</span></button>`).join("")}</div>`;}
function saveBalikanSearchHistory(query){const q=String(query||"").trim();if(!q)return;const items=[q,...getBalikanSearchHistory().filter(item=>clean(item)!==clean(q))].slice(0,10);try{localStorage.setItem(CACHE_KEYS.balikanSearchHistory,JSON.stringify(items));}catch(_err){}renderBalikanSearchHistory();}
function removeBalikanSearchHistory(query){const q=String(query||"").trim();const items=getBalikanSearchHistory().filter(item=>clean(item)!==clean(q));try{localStorage.setItem(CACHE_KEYS.balikanSearchHistory,JSON.stringify(items));}catch(_err){}renderBalikanSearchHistory();}
function clearBalikanSearchHistory(){try{localStorage.removeItem(CACHE_KEYS.balikanSearchHistory);}catch(_err){}renderBalikanSearchHistory();}
function applyBalikanSearchHistory(query){const q=String(query||"").trim();if(!q)return;window.balikanSearchKeyword=q;BALIKAN_STATE.exactScanSku="";BALIKAN_STATE.selectedSkuRowNumber=null;BALIKAN_STATE.selectedSkuSheetName="";BALIKAN_STATE.selectedSkuValue="";const input=document.querySelector("#balikanSearchInput")||balikanSearchInput;if(input){input.value=q;input.focus();}syncBalikanSkuStepper();saveBalikanSearchHistory(q);renderBalikanTable(false);}

function getBalikanVisibleLocationTargetRow(){
  const baseRows=(window.BALIKAN_ROWS||[]).map(r=>({...r}));
  const rows=sortBalikanRows(applyBalikanTableFilters(baseRows),BALIKAN_STATE.sortBy||'default');
  return getBalikanLocationCardRow(rows);
}
function selectBalikanSkuRow(rowNumber,sheetName=""){
  const nextRow=Number(rowNumber)||null;
  const nextSheet=String(sheetName||'').trim();
  if(!nextRow)return;
  const selectedRow=(window.BALIKAN_ROWS||[]).find(row=>Number(row?.rowNumber)===nextRow&&(!nextSheet||getBalikanActiveSheetName(row)===nextSheet));
  const sku=String(selectedRow?.sku??'').trim();
  if(!sku)return;
  const prevRow=Number(BALIKAN_STATE.selectedSkuRowNumber)||null;
  const prevSheet=String(BALIKAN_STATE.selectedSkuSheetName||'');
  if(prevRow&&(prevRow!==nextRow||prevSheet!==nextSheet)){
    document.getElementById(getBalikanDomRowId(prevRow,prevSheet))?.classList.remove('balikan-row-selected-sku');
  }
  BALIKAN_STATE.selectedSkuRowNumber=nextRow;
  BALIKAN_STATE.selectedSkuSheetName=getBalikanActiveSheetName(selectedRow);
  BALIKAN_STATE.selectedSkuValue=sku;
  BALIKAN_STATE.exactScanSku='';
  window.balikanSearchKeyword=sku;
  const searchInput=document.querySelector('#balikanSearchInput')||balikanSearchInput;
  if(searchInput)searchInput.value=sku;
  saveBalikanSearchHistory(sku);
  const nextEl=document.getElementById(getBalikanDomRowId(nextRow,BALIKAN_STATE.selectedSkuSheetName));
  if(nextEl)nextEl.classList.add('balikan-row-selected-sku');
  renderBalikanTable(true);
  window.setTimeout(()=>scrollToBalikanRow(nextRow,BALIKAN_STATE.selectedSkuSheetName),0);
}
async function handleBalikanLocationSelect(btn){
  const rawLocation=decodeBalikanLocationValue(btn?.dataset?.location||'');
  const location=rawLocation;
  if(!location){
    toast('Lokasi kosong tidak bisa dipilih.','error');
    return;
  }
  const row=getBalikanVisibleLocationTargetRow();
  if(!row){
    toast('Pilih 1 SKU dulu','error');
    updateBalikanLocationCardFromCurrentRows();
    return;
  }
  const oldValue=String(row.lokasi??'');
  if(normalizeBalikanLocation(oldValue)===normalizeBalikanLocation(location)){
    updateBalikanLocationCardFromCurrentRows();
    return;
  }
  btn.disabled=true;
  try{
    await updateBalikanCell(getBalikanActiveSheetName(row),row,'lokasi',location,oldValue);
    updateBalikanLocationCardFromCurrentRows();
    showToast(`Lokasi aktif diubah ke ${location}`,'success');
  }catch(err){
    toast(err?.message||'Gagal memilih lokasi','error');
    updateBalikanLocalRow(row.rowNumber,'lokasi',oldValue);
    updateBalikanCellText(row.rowNumber,'lokasi',oldValue);
    updateBalikanLocationCardFromCurrentRows();
  }finally{
    btn.disabled=false;
  }
}
function renderBalikanSummaryInfo(rows,baseRows){
  if(!balikanSummary)return;
  const totalRows=baseRows.length;
  const visibleRows=rows.length;
  const checkedCount=rows.filter(r=>isCheckedValue(r.checked)).length;
  const uncheckedCount=Math.max(0,visibleRows-checkedCount);
  const checkedPct=visibleRows?((checkedCount/visibleRows)*100):0;
  const totalQty=rows.reduce((sum,r)=>sum+toNumberSafe(r.qty),0);
  const sheetCount=new Set(rows.map(r=>getBalikanActiveSheetName(r)).filter(Boolean)).size;
  const progressState=checkedPct>=80?'high':checkedPct>=50?'medium':'low';
  balikanSummary.innerHTML=`<div class='grid dashboard archive-summary balikan-summary-grid balikan-summary-compact'>    <div class='metric'><div class='k'>Baris Ditampilkan</div><div class='v'>${visibleRows}</div></div>    <div class='metric balikan-metric-progress'><div class='k'>Checklist</div><div class='v'>${checkedCount} (${checkedPct.toFixed(1)}%)</div></div>    <div class='metric'><div class='k'>Belum Checklist</div><div class='v'>${uncheckedCount}</div></div>    <div class='metric'><div class='k'>Total Qty</div><div class='v'>${totalQty}</div></div>    <div id='balikanKeteranganCard' class='metric balikan-keterangan-card' aria-live='polite'>${renderBalikanKeteranganCardContent(rows)}</div>    <div id='balikanInventCard' class='metric balikan-invent-card' aria-live='polite'>${renderBalikanInventCardContent(rows)}</div>    <div id='balikanLocationCard' class='metric balikan-location-card' aria-live='polite'>${renderBalikanLocationCardContent(rows)}</div>  </div><div class='balikan-progress-track balikan-progress-${progressState}' role='progressbar' aria-label='Progress checklist Balikan Store' aria-valuemin='0' aria-valuemax='100' aria-valuenow='${checkedPct.toFixed(1)}'><span class='balikan-progress-fill' style='width:${checkedPct.toFixed(1)}%'></span></div>`;
}

function syncBalikanAutoCheckToggle(){if(!balikanAutoCheckToggle)return;const perms=getPermissions();const isOn=BALIKAN_STATE.autoCheckOnScan!==false;balikanAutoCheckToggle.checked=isOn;balikanAutoCheckToggle.setAttribute("aria-checked",isOn?"true":"false");const statusEl=document.getElementById("balikanAutoCheckStatus");if(statusEl)statusEl.textContent=isOn?"ON":"OFF";const wrap=balikanAutoCheckToggle.closest(".balikan-switch-wrap");if(wrap){wrap.classList.toggle("is-on",isOn);wrap.classList.toggle("is-off",!isOn);wrap.style.display=perms.canUpdate?"":"none";}}
function initBalikanAutoCheckPreference(){try{const saved=localStorage.getItem(BALIKAN_AUTO_CHECK_KEY);if(saved===null)return;BALIKAN_STATE.autoCheckOnScan=saved!=="0";}catch(_err){}}
function toggleBalikanAutoCheck(isOn){const next=typeof isOn==="boolean"?isOn:!(BALIKAN_STATE.autoCheckOnScan!==false);BALIKAN_STATE.autoCheckOnScan=next;try{localStorage.setItem(BALIKAN_AUTO_CHECK_KEY,next?"1":"0");}catch(_err){}syncBalikanAutoCheckToggle();}
function sortBalikanRows(rows,sortBy='default'){const list=[...rows];const map={default:(a,b)=>(Number(a.rowNumber)||0)-(Number(b.rowNumber)||0),skuAsc:(a,b)=>String(a.sku||'').localeCompare(String(b.sku||'')),skuDesc:(a,b)=>String(b.sku||'').localeCompare(String(a.sku||'')),namaAsc:(a,b)=>String(a.namaBarang||'').localeCompare(String(b.namaBarang||'')),namaDesc:(a,b)=>String(b.namaBarang||'').localeCompare(String(a.namaBarang||'')),qtyDesc:(a,b)=>parseNumber(b.qty)-parseNumber(a.qty),qtyAsc:(a,b)=>parseNumber(a.qty)-parseNumber(b.qty),checkedFirst:(a,b)=>Number(isCheckedValue(b.checked))-Number(isCheckedValue(a.checked)),uncheckedFirst:(a,b)=>Number(isCheckedValue(a.checked))-Number(isCheckedValue(b.checked))};return list.sort(map[sortBy]||map.default);}
function isKeyboardTypingTarget(target){
  const editor=target instanceof Element?target.closest('input, textarea, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'):null;
  if(!editor)return false;
  // Checkboxes, switches and other non-text inputs keep focus after a click,
  // but must not be treated as text editors.
  return !editor.matches('input')||!['checkbox','radio','button','submit','reset','image','range','color','file','hidden'].includes(String(editor.type||'text').toLowerCase());
}
function focusBalikanSearch(){const input=document.querySelector('#balikanSearchInput')||balikanSearchInput;if(!input)return;input.focus();input.select();}
function balikanShortcutContextBlocked(target){
  if([...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some(dialog=>dialog.getClientRects().length))return true;
  return target instanceof Element&&!!target.closest('#balikanEntryApp form, [data-col-filter-menu], .inline-edit-save-btn, [data-grid-editor]');
}
function consumeBalikanShortcut(event){event.preventDefault();event.stopPropagation();}
function syncBalikanSingleCheckShortcut(rows){
  const button=document.getElementById('btnBalikanSingleCheck');if(!button)return;
  const single=rows.length===1&&getPermissions().canUpdate!==false;
  button.hidden=!single;button.style.display=single?'':'none';
  button.disabled=!single||BALIKAN_STATE.shortcutCheckPending||isCheckedValue(rows[0]?.checked)||!!PAGE_DATA_LOADS.get('balikan-store')?.loading||!!BALIKAN_STATE.isRefreshing;
  button.textContent=BALIKAN_STATE.shortcutCheckPending?'Menyimpan…':isCheckedValue(rows[0]?.checked)?'Sudah dicentang':'Centang';
  button.onclick=()=>{void autoCheckSingleBalikanResult();};
}
async function autoCheckSingleBalikanResult(){
  if(BALIKAN_STATE.shortcutCheckPending){toast('Checklist sedang disimpan. Coba lagi sebentar.','info');return;}
  if(PAGE_DATA_LOADS.get('balikan-store')?.loading||BALIKAN_STATE.isRefreshing){toast('Data sedang diperbarui. Coba lagi sebentar.','info');return;}
  const {rows}=getBalikanVisibleRows();
  if(rows.length!==1||getPermissions().canUpdate===false){if(rows.length===0)toast('Data tidak ditemukan','error');else if(rows.length>1)toast('Persempit pencarian hingga tersisa satu hasil untuk centang cepat.','info');return;}
  const row=rows[0];
  if(isCheckedValue(row.checked)){showToast('Sudah dipilih','success');resetBalikanSearch();focusBalikanSearch();return;}
  const search=document.querySelector('#balikanSearchInput')||balikanSearchInput;
  const query=String(window.balikanSearchKeyword||''),searchValue=String(search?.value||''),sheet=String(window.currentTripSheet||''),owner=authRequestGeneration;
  BALIKAN_STATE.shortcutCheckPending=true;
  syncBalikanSingleCheckShortcut(rows);
  try{
    await window.toggleBalikanCheck(getBalikanActiveSheetName(row),Number(row.rowNumber),true);
    // A delayed response must not clear the next SKU the user has typed,
    // change focus during an inline edit, or reset another sheet/page.
    const active=document.activeElement;
    if(owner===authRequestGeneration&&getActivePage()==='balikan-store'&&sheet===String(window.currentTripSheet||'')&&query===String(window.balikanSearchKeyword||'')&&searchValue===String((document.querySelector('#balikanSearchInput')||balikanSearchInput)?.value||'')&&(!isKeyboardTypingTarget(active)||active===search)&&!balikanShortcutContextBlocked(active)){
      resetBalikanSearch();
      focusBalikanSearch();
    }
  }catch(_err){}finally{BALIKAN_STATE.shortcutCheckPending=false;if(owner===authRequestGeneration&&getActivePage()==='balikan-store')syncBalikanSingleCheckShortcut(getBalikanVisibleRows().rows);}
}
function handleBalikanShortcutKeydown(event){
  if(event.defaultPrevented||event.repeat||event.isComposing||event.keyCode===229||balikanShortcutContextBlocked(event.target))return;
  const search=document.querySelector('#balikanSearchInput')||balikanSearchInput;
  const inSearch=event.target===search,typing=isKeyboardTypingTarget(event.target);
  if(typing&&!inSearch)return;
  const key=String(event.key||''),plain=!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey;
  const select=event.target instanceof Element&&!!event.target.closest('select');
  if((event.ctrlKey||event.metaKey)&&!event.altKey&&!event.shiftKey&&key.toLowerCase()==='k'){
    consumeBalikanShortcut(event);focusBalikanSearch();return;
  }
  if(event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){
    if(event.code==='Backquote'||key==='`'){
      consumeBalikanShortcut(event);void autoCheckSingleBalikanResult();return;
    }
    const digit=/^Digit[1-9]$/.test(event.code||'')?Number(event.code.slice(-1)):/^[1-9]$/.test(key)?Number(key):0;
    if(digit){
      consumeBalikanShortcut(event);
      const buttons=document.querySelectorAll('#balikanLocationCard [data-balikan-location-select]');
      const button=buttons[digit-1];
      if(!button||button.disabled||getPermissions().canUpdate===false||PAGE_DATA_LOADS.get('balikan-store')?.loading||BALIKAN_STATE.isRefreshing)return;
      const row=getBalikanLocationCardRow(getBalikanVisibleRows().rows);
      const location=row?getBalikanSkuLocationOptions(row)[digit-1]:null;
      if(!row||button.dataset.sheetName!==getBalikanActiveSheetName(row)||Number(button.dataset.rowNumber)!==Number(row.rowNumber)||normalizeBalikanLocation(button.dataset.location)!==normalizeBalikanLocation(location?.rawLocation||location?.lokasi))return;
      void handleBalikanLocationSelect(button);return;
    }
  }
  if(!plain)return;
  if(key==='/'&&(!inSearch||!String(search?.value||''))){
    consumeBalikanShortcut(event);focusBalikanSearch();return;
  }
  if(key==='Enter'&&!select){
    // The page-level shortcut works after clicking a row, checkbox or button.
    // Retain native button/link activation when there is no single result.
    const nativeAction=event.target instanceof Element&&!!event.target.closest('button, a[href], [role="button"]');
    if(nativeAction&&!inSearch&&(event.target.matches(':focus-visible')||getBalikanVisibleRows().rows.length!==1))return;
    consumeBalikanShortcut(event);void autoCheckSingleBalikanResult();return;
  }
  if(key==='Escape'&&!select){consumeBalikanShortcut(event);resetBalikanSearch();return;}
  if(key===' '&&!typing){
    // Keep the checkbox's native Space behavior; only synthesize a click
    // when the row itself (not another interactive control) has focus.
    if(event.target instanceof Element&&event.target.closest('input, button, a[href], select, [role="button"]'))return;
    const row=event.target instanceof Element?event.target.closest('#balikanTable tr[data-row-number]'):null;
    const checkbox=row?.querySelector('.balikan-check');
    if(!checkbox||checkbox.disabled)return;
    consumeBalikanShortcut(event);
    checkbox.checked=!checkbox.checked;
    checkbox.dispatchEvent(new Event('change',{bubbles:true}));
  }
}
let balikanShortcutsActive=false;
function syncBalikanShortcutListeners(active){
  if(active===balikanShortcutsActive)return;
  // Capture once at the document, independent of which table control owns
  // focus or is replaced by a table render. Remove with the same phase.
  if(active)document.addEventListener('keydown',handleBalikanShortcutKeydown,true);
  else document.removeEventListener('keydown',handleBalikanShortcutKeydown,true);
  balikanShortcutsActive=active;
}
function resetBalikanSearch(){
  clearTimeout(BALIKAN_STATE.searchDebounceTimer);
  window.balikanSearchKeyword='';
  Object.assign(BALIKAN_STATE,{exactScanSku:'',highlightRowNumber:null,highlightSheetName:'',selectedSkuRowNumber:null,selectedSkuSheetName:'',selectedSkuValue:''});
  ensureBalikanFilterState().page=1;
  if(balikanSearchInput)balikanSearchInput.value='';
  syncBalikanSkuStepper();
  renderBalikanTable(false);
  focusBalikanSearch();
}
function exportBalikanFilteredCsv(){const st=ensureBalikanFilterState();const baseRows=(window.BALIKAN_ROWS||[]).map(r=>({...r}));const filtered=sortBalikanRows(applyBalikanTableFilters(baseRows),BALIKAN_STATE.sortBy||'default');const dynamicCols=Array.isArray(window.BALIKAN_DYNAMIC_COLUMNS)?window.BALIKAN_DYNAMIC_COLUMNS:[];const cols=['no','sku','namaBarang','qty','rakTujuan','lokasi','stokBulky','stokRetail','status','keterangan',...dynamicCols.map(c=>c.key),'checked'];const header=['No','SKU','Nama Barang','Qty','Rak Tujuan','Lokasi','Stok Bulky','Stok Retail','Status','Keterangan',...dynamicCols.map(c=>c.header),'Centang'];const lines=[header.join(','),...filtered.map(row=>cols.map(c=>`"${String(row[c]??'').replaceAll('"','""')}"`).join(','))];const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8;'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);const sheet=String(window.currentTripSheet||'balikan-store').replace(/[^a-z0-9-_]+/gi,'-');a.download=`${sheet}-filtered.csv`;a.click();URL.revokeObjectURL(a.href);toast('Export CSV berhasil','success');logActivitySafe({action:'EXPORT_CSV_BALIKAN',module:'Balikan Store',detail:`Export CSV ${filtered.length} baris`,status:'SUCCESS'});}
function getBalikanEditKey(rowNumber,field,sheetName=""){return `${String(sheetName||window.currentTripSheet||'')}:${Number(rowNumber)}:${String(field||"")}`;}
function setBalikanSaveStatus(rowNumber,field,status,message="",sheetName=""){const key=getBalikanEditKey(rowNumber,field,sheetName);if(status)BALIKAN_STATE.saveStatus[key]={status,message};else delete BALIKAN_STATE.saveStatus[key];updateBalikanCellState(rowNumber,field,sheetName);}
function getBalikanSaveStatus(rowNumber,field,sheetName=""){return BALIKAN_STATE.saveStatus[getBalikanEditKey(rowNumber,field,sheetName)]||null;}
function updateBalikanLocalRow(rowNumber,field,value,sheetName=""){const targetSheet=String(sheetName||window.currentTripSheet||'').trim();const apply=(list)=>{if(!Array.isArray(list))return;const target=list.find(item=>Number(item.rowNumber)===Number(rowNumber)&&(!targetSheet||getBalikanActiveSheetName(item)===targetSheet));if(target&&field)target[field]=value;};apply(window.BALIKAN_ROWS);const st=ensureBalikanFilterState();apply(st.rows);if(targetSheet&&Array.isArray(BALIKAN_STATE.sheetCache[targetSheet])){apply(BALIKAN_STATE.sheetCache[targetSheet]);setBalikanRowsCache(targetSheet,{rows:BALIKAN_STATE.sheetCache[targetSheet],dynamicColumns:BALIKAN_STATE.dynamicColumnCache[targetSheet]||[],checksum:checksumBalikanRows(BALIKAN_STATE.sheetCache[targetSheet],BALIKAN_STATE.dynamicColumnCache[targetSheet]||[]),updatedAt:Date.now()});}BALIKAN_STATE.lastDataChecksum=checksumBalikanRows(window.BALIKAN_ROWS||[],window.BALIKAN_DYNAMIC_COLUMNS||[]);BALIKAN_STATE.filterOptionsVersion='';setCacheSafe(MODULE_CACHE_KEYS.balikanStore,window.BALIKAN_ROWS||[]);if(field)updateBalikanSummaryCardsFromCurrentRows();}
function applyPendingBalikanEditsToRows(){const pending=BALIKAN_STATE.pendingEdits||{};Object.entries(pending).forEach(([sheetName,byRow])=>{Object.entries(byRow||{}).forEach(([rowNumber,fields])=>{Object.entries(fields||{}).forEach(([field,value])=>updateBalikanLocalRow(rowNumber,field,value,sheetName));});});}
function renderBalikanTableWhenIdle(){if(balikanTable?.querySelector('.inline-edit-input')){setTimeout(renderBalikanTableWhenIdle,100);return;}renderBalikanTable(true);}
function queueBalikanSave(delayMs=350){if(BALIKAN_STATE.saveTimer)clearTimeout(BALIKAN_STATE.saveTimer);BALIKAN_STATE.saveTimer=setTimeout(()=>flushBalikanPendingEdits(),delayMs);}
function queueBalikanEdit(sheetName,row,field,value,oldValue){const rowNumber=Number(row?.rowNumber);if(!Number.isInteger(rowNumber)||rowNumber<=1)throw new Error('rowNumber tidak valid');const targetSheet=String(sheetName||getBalikanActiveSheetName(row)||'').trim();if(!targetSheet)throw new Error('Sheet Balikan Store belum dipilih');if(!BALIKAN_STATE.pendingEdits[targetSheet])BALIKAN_STATE.pendingEdits[targetSheet]={};if(!BALIKAN_STATE.pendingEdits[targetSheet][rowNumber])BALIKAN_STATE.pendingEdits[targetSheet][rowNumber]={};BALIKAN_STATE.pendingEdits[targetSheet][rowNumber][field]=value;const key=getBalikanEditKey(rowNumber,field,targetSheet);if(!BALIKAN_STATE.pendingEditMeta[key])BALIKAN_STATE.pendingEditMeta[key]={oldValue,rowSnapshot:{sku:row?.sku||'',sheetName:targetSheet}};BALIKAN_STATE.pendingEditMeta[key]={...BALIKAN_STATE.pendingEditMeta[key],sheetName:targetSheet,rowNumber,field,value};setBalikanSaveStatus(rowNumber,field,'queued','Menunggu disimpan',targetSheet);updateBalikanLocalRow(rowNumber,field,value,targetSheet);updateBalikanCellText(rowNumber,field,value,targetSheet);queueBalikanSave();setTimeout(renderBalikanTableWhenIdle,0);}
async function flushBalikanPendingEdits(){if(BALIKAN_STATE.saveInProgress){BALIKAN_STATE.saveRequested=true;return;}const pending=BALIKAN_STATE.pendingEdits||{};const batches=Object.entries(pending).map(([sheetName,byRow])=>({sheetName,edits:Object.entries(byRow||{}).map(([rowNumber,updates])=>({rowNumber:Number(rowNumber),updates:{...(updates||{})}})).filter(edit=>Number.isInteger(edit.rowNumber)&&Object.keys(edit.updates).length)})).filter(batch=>batch.sheetName&&batch.edits.length);if(!batches.length)return;BALIKAN_STATE.saveInProgress=true;BALIKAN_STATE.saveRequested=false;batches.forEach(batch=>batch.edits.forEach(edit=>Object.keys(edit.updates).forEach(field=>setBalikanSaveStatus(edit.rowNumber,field,'saving','Menyimpan',batch.sheetName))));try{let successCount=0,failedCount=0;for(const batch of batches){const res=await fetch('/api/balikan-store/bulk-update',{method:'POST',headers:{'Content-Type':'application/json','X-WMS-Editor':'LOCATION_PICKER'},body:JSON.stringify({sheetName:batch.sheetName,edits:batch.edits})});const data=await res.json().catch(()=>({}));if(!res.ok||!data?.success)throw new Error(data?.message||`Gagal update data ${batch.sheetName}`);const failed=new Map((data.failed||[]).map(item=>[`${Number(item.rowNumber)}:${String(item.field||'')}`,item]));batch.edits.forEach(edit=>{Object.entries(edit.updates).forEach(([field,value])=>{const key=getBalikanEditKey(edit.rowNumber,field,batch.sheetName);const fail=failed.get(`${edit.rowNumber}:${field}`);if(fail){failedCount++;setBalikanSaveStatus(edit.rowNumber,field,'error',fail.message||'Gagal update data',batch.sheetName);return;}const latestValue=BALIKAN_STATE.pendingEdits?.[batch.sheetName]?.[edit.rowNumber]?.[field];if(latestValue===value){delete BALIKAN_STATE.pendingEdits[batch.sheetName][edit.rowNumber][field];delete BALIKAN_STATE.pendingEditMeta[key];if(!Object.keys(BALIKAN_STATE.pendingEdits[batch.sheetName][edit.rowNumber]).length)delete BALIKAN_STATE.pendingEdits[batch.sheetName][edit.rowNumber];if(!Object.keys(BALIKAN_STATE.pendingEdits[batch.sheetName]).length)delete BALIKAN_STATE.pendingEdits[batch.sheetName];setBalikanSaveStatus(edit.rowNumber,field,'saved','Tersimpan',batch.sheetName);setTimeout(()=>{const current=getBalikanSaveStatus(edit.rowNumber,field,batch.sheetName);if(current?.status==='saved')setBalikanSaveStatus(edit.rowNumber,field,'','',batch.sheetName);},1200);}updateBalikanLocalRow(edit.rowNumber,field,value,batch.sheetName);successCount++;});});}if(successCount)showToast(`${successCount} perubahan Balikan Store tersimpan`,'success');if(failedCount)toast(`${failedCount} perubahan gagal disimpan. Cek baris bertanda gagal.`,'error');}catch(err){batches.forEach(batch=>batch.edits.forEach(edit=>Object.keys(edit.updates).forEach(field=>setBalikanSaveStatus(edit.rowNumber,field,'error',err?.message||'Gagal update data',batch.sheetName))));toast(err?.message||'Gagal update data','error');}finally{BALIKAN_STATE.saveInProgress=false;if(BALIKAN_STATE.saveRequested)queueBalikanSave(500);}}
async function updateBalikanCell(sheetName,row,field,value,oldValue){const targetSheet=String(sheetName||getBalikanActiveSheetName(row)||'').trim();queueBalikanEdit(targetSheet,row,field,value,oldValue);logActivitySafe({action:'EDIT_BALIKAN_STORE_QUEUE',module:'Balikan Store',detail:`[QUEUE EDIT] ${formatBalikanFieldName(field)}
Sheet: ${targetSheet||'-'}
SKU: ${row?.sku||'-'}
${oldValue||'-'} → ${value||'-'}`,status:'PENDING',metadata:{sheetName:targetSheet,rowNumber:row?.rowNumber,sku:row?.sku||'',field,oldValue,newValue:value}});}
function getBalikanVisibleRows(){const st=ensureBalikanFilterState();const baseRows=(window.BALIKAN_ROWS||[]).map(r=>({...r}));st.rows=baseRows;const rows=sortBalikanRows(applyBalikanTableFilters(baseRows),BALIKAN_STATE.sortBy||'default');st.filtered=rows;const totalPages=Math.max(1,Math.ceil(rows.length/st.pageSize));if(st.page>totalPages)st.page=totalPages;const start=(st.page-1)*st.pageSize;return {st,baseRows,rows,pageRows:rows.slice(start,start+st.pageSize),totalPages,start};}
function scheduleBalikanRender(keepPage=true,delayMs=300){clearTimeout(BALIKAN_STATE.renderTimer);BALIKAN_STATE.renderTimer=setTimeout(()=>renderBalikanTable(keepPage),delayMs);}
function getBalikanColumnClass(field,header=""){const name=String(header||field||"").toLowerCase();if(name==='keterangan')return 'column-keterangan';if(name==='lokasi')return 'column-lokasi';if(name==='raktujuan'||name==='rak tujuan')return 'column-rak-tujuan';if(name==='invent')return 'column-invent';return '';}
function getBalikanEditorOptions(field,header=""){const cellClass=getBalikanColumnClass(field,header);return {cellClass,multiline:!!cellClass};}
function buildBalikanHeaderHtml(baseRows){const st=ensureBalikanFilterState();const filters=st.columnFilters;const headerWithFilter=(col,label)=>{const selected=filters[col]||[];const active=selected.length>0;const options=getBalikanUniqueOptions(baseRows,col);return `<th class='${getBalikanColumnClass(col,label)}'><div class='th-filter-wrap'>${esc(label)}<button class='th-filter-btn ${active?'active':''}' type='button' data-col-filter-toggle data-mode='balikan' data-col='${esc(col)}' title='Filter ${esc(label)}' aria-label='Filter ${esc(label)}'><span class='th-filter-icon'>▾</span>${active?`<span class='th-filter-count'>${selected.length}</span>`:''}</button><div class='th-filter-dropdown' data-col-filter-menu data-mode='balikan' data-col='${esc(col)}' hidden><input class='th-filter-search' data-col-filter-search placeholder='Cari nilai...' aria-label='Cari nilai ${esc(label)}'><div class='th-filter-actions'><button type='button' data-col-filter-clear>Semua</button></div><div class='th-filter-options'>${renderColumnFilterOptions(options,selected)}</div></div></div></th>`;};return `<div class="balikan-table-wrapper"><table class="data-table balikan-table"><thead><tr>${getBalikanTableColumns().map(([key,label])=>headerWithFilter(key,label)).join('')}</tr></thead><tbody></tbody></table></div><div id="balikanPager" class="mv-pagination"></div>`;}
function renderBalikanTable(keepPage=true){if(BALIKAN_STATE.isRendering){BALIKAN_STATE.pendingRender=true;return;}BALIKAN_STATE.isRendering=true;try{const st=ensureBalikanFilterState();if(!keepPage)st.page=1;const {baseRows,rows,pageRows,totalPages}=getBalikanVisibleRows();renderBalikanSummaryInfo(rows,baseRows);syncBalikanSingleCheckShortcut(rows);if(!baseRows.length){balikanTable.innerHTML=buildBalikanHeaderHtml([]);const body=balikanTable.querySelector('tbody');if(body){const cols=getBalikanTableColumns().length;body.innerHTML=PAGE_DATA_LOADS.get('balikan-store')?.loading?renderDataSkeletonRows(cols):`<tr><td colspan='${cols}'><div class='state'>${window.currentTripSheet?'Data kosong.':'Pilih sheet TRIP untuk menampilkan data.'}</div></td></tr>`;}BALIKAN_STATE.lastRenderedChecksum='';return;}const headerKey=checksumBalikanRows(baseRows,window.BALIKAN_DYNAMIC_COLUMNS||[])+JSON.stringify(st.columnFilters);if(BALIKAN_STATE.lastRenderedHeaderKey!==headerKey||!balikanTable.querySelector('tbody')){balikanTable.innerHTML=buildBalikanHeaderHtml(baseRows);BALIKAN_STATE.lastRenderedHeaderKey=headerKey;BALIKAN_STATE.lastRenderedChecksum='';}renderVisibleBalikanRows(pageRows,totalPages); }finally{BALIKAN_STATE.isRendering=false;if(BALIKAN_STATE.pendingRender){BALIKAN_STATE.pendingRender=false;scheduleBalikanRender(true,0);}}}
function getBalikanDomRowId(rowNumber,sheetName=""){return `balikan-row-${clean(sheetName||'sheet').replace(/[^a-z0-9_-]+/g,'-')}-${Number(rowNumber)}`;}
function createBalikanRow(row){const tr=document.createElement("tr");const rowNumber=Number(row.rowNumber);const sheetName=getBalikanActiveSheetName(row);tr.id=getBalikanDomRowId(rowNumber,sheetName);tr.dataset.rowNumber=String(rowNumber);tr.dataset.sheetName=sheetName;tr.tabIndex=0;tr.setAttribute('aria-label',`SKU ${String(row.sku||'-')}, tekan Spasi untuk ${isCheckedValue(row.checked)?'hapus centang':'centang'}`);if(BALIKAN_STATE.highlightRowNumber===rowNumber&&(!BALIKAN_STATE.highlightSheetName||BALIKAN_STATE.highlightSheetName===sheetName))tr.classList.add("balikan-row-highlight-static");if(isBalikanLocationRowSelected(row))tr.classList.add("balikan-row-selected-sku");if(BALIKAN_STATE.lastCheckedRowId===rowNumber&&(!BALIKAN_STATE.lastCheckedSheetName||BALIKAN_STATE.lastCheckedSheetName===sheetName)){tr.classList.add("balikan-row-highlight-active");if(BALIKAN_STATE.lastCheckedVersion>0)tr.dataset.highlightVersion=String(BALIKAN_STATE.lastCheckedVersion);}const tdCheck=document.createElement("td");tdCheck.className="col-check";const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.className="balikan-check";checkbox.checked=isCheckedValue(row.checked);checkbox.disabled=!getPermissions().canUpdate;checkbox.setAttribute('aria-label',`Pilih SKU ${String(row.sku||'-')}`);if(getPermissions().canUpdate){checkbox.addEventListener("change",()=>{toggleBalikanCheck(sheetName,row.rowNumber,checkbox.checked);});}tdCheck.appendChild(checkbox);tr.appendChild(tdCheck);const tdSheet=document.createElement("td");tdSheet.innerHTML=`<span class="balikan-sheet-badge">${esc(sheetName||'-')}</span>`;tr.appendChild(tdSheet);const tdNo=document.createElement("td");tdNo.textContent=String(row.no??"");tdNo.dataset.gridReadonly="no";tr.appendChild(tdNo);const tdSku=document.createElement("td");tdSku.dataset.gridReadonly="sku";tdSku.appendChild(document.createTextNode(String(row.sku??"")));const skuBtn=document.createElement("button");skuBtn.type="button";skuBtn.className="balikan-sku-filter-action";skuBtn.dataset.gridAction="filter-sku";skuBtn.setAttribute("aria-label",`Filter SKU ${String(row.sku??"")}`);skuBtn.innerHTML='<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2 3h12L9.5 8v4l-3 1V8z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';skuBtn.title="Pilih dan filter SKU ini";skuBtn.addEventListener("click",()=>selectBalikanSkuRow(rowNumber,sheetName));tdSku.appendChild(skuBtn);tr.appendChild(tdSku);const tdNama=document.createElement("td");tdNama.textContent=String(row.namaBarang??"");tdNama.dataset.gridReadonly="namaBarang";tr.appendChild(tdNama);const editableFields=['qty','rakTujuan','lokasi','stokBulky','stokRetail','status','keterangan'];editableFields.forEach(field=>{const cell=createEditableCell(row,field,row[field],{...getBalikanEditorOptions(field),getLatestValue:({row,field})=>row?.[field],onInput:({row,field,value})=>{if(field==='status'||field==='keterangan'||isBalikanInventField(field))updateBalikanLocalRow(row.rowNumber,field,value,getBalikanActiveSheetName(row));},onCancel:({row,field,value})=>{if(field==='status'||field==='keterangan'||isBalikanInventField(field))updateBalikanLocalRow(row.rowNumber,field,value,getBalikanActiveSheetName(row));},onSave:async({row,field,value,oldValue})=>{await updateBalikanCell(getBalikanActiveSheetName(row),row,field,value,oldValue);},showSaveButton:false});cell.dataset.field=field;tr.appendChild(cell);});const dynamicCols=Array.isArray(window.BALIKAN_DYNAMIC_COLUMNS)?window.BALIKAN_DYNAMIC_COLUMNS:[];dynamicCols.forEach((col,colIndex)=>{const isInventCol=String(col?.key||'').toLowerCase()==='invent'||String(col?.header||'').toLowerCase()==='invent';const isRightMost=colIndex===dynamicCols.length-1;if(isInventCol||isRightMost){const cell=createEditableCell(row,col.key,row?.[col.key],{...getBalikanEditorOptions(col.key,col.header),getLatestValue:({row})=>row?.[col.key],onInput:({row,field,value})=>{if(isBalikanInventField(field))updateBalikanLocalRow(row.rowNumber,field,value,getBalikanActiveSheetName(row));},onCancel:({row,field,value})=>{if(isBalikanInventField(field))updateBalikanLocalRow(row.rowNumber,field,value,getBalikanActiveSheetName(row));},onSave:async({row,field,value,oldValue})=>{await updateBalikanCell(getBalikanActiveSheetName(row),row,field,value,oldValue);},showSaveButton:false});cell.dataset.field=col.key;tr.appendChild(cell);return;}const td=document.createElement("td");td.textContent=String(formatDisplayDate(row?.[col.key]??""));tr.appendChild(td);});return tr;}
function renderVisibleBalikanRows(givenRows=null,givenTotalPages=null){const calc=givenRows?null:getBalikanVisibleRows();const st=ensureBalikanFilterState();const pageRows=givenRows||(calc?.pageRows||[]);const totalPages=givenTotalPages||calc?.totalPages||1;const tbody=balikanTable?.querySelector('tbody');if(!tbody)return;const checksum=JSON.stringify({selectedSkuRowNumber:BALIKAN_STATE.selectedSkuRowNumber||null,selectedSkuValue:BALIKAN_STATE.selectedSkuValue||'',rows:pageRows.map(r=>[getBalikanActiveSheetName(r),r.rowNumber,r.checked,r.qty,r.rakTujuan,r.lokasi,r.stokBulky,r.stokRetail,r.status,r.keterangan])});if(BALIKAN_STATE.lastRenderedChecksum===checksum){renderBalikanPager(totalPages);return;}const frag=document.createDocumentFragment();pageRows.forEach(row=>frag.appendChild(createBalikanRow(row)));tbody.replaceChildren(frag);BALIKAN_STATE.lastRenderedChecksum=checksum;renderBalikanPager(totalPages);}
function renderBalikanPager(totalPages){const st=ensureBalikanFilterState();const pager=document.getElementById('balikanPager');if(!pager)return;const visibleCount=st.filtered?.length||0;const sheetCount=new Set((st.filtered||[]).map(r=>getBalikanActiveSheetName(r)).filter(Boolean)).size;const from=visibleCount?((st.page-1)*st.pageSize+1):0;const to=visibleCount?Math.min(st.page*st.pageSize,visibleCount):0;pager.innerHTML=`<span>Menampilkan ${from}-${to} dari ${visibleCount.toLocaleString('id-ID')} data${sheetCount?` (${sheetCount} sheet TRIP)`:''}</span><button class='btn-ghost' type='button' data-balikan-page='${Math.max(1,st.page-1)}' ${st.page<=1?'disabled':''}>Prev</button><span>Halaman ${st.page} / ${totalPages}</span><select data-balikan-page-size><option value='25' ${st.pageSize===25?'selected':''}>25 row</option><option value='50' ${st.pageSize===50?'selected':''}>50 row</option><option value='100' ${st.pageSize===100?'selected':''}>100 row</option></select><button class='btn-ghost' type='button' data-balikan-page='${Math.min(totalPages,st.page+1)}' ${st.page>=totalPages?'disabled':''}>Next</button>`;pager.querySelectorAll('[data-balikan-page]').forEach(btn=>btn.addEventListener('click',()=>{st.page=Number(btn.dataset.balikanPage)||1;renderBalikanTable(true);}));pager.querySelector('[data-balikan-page-size]')?.addEventListener('change',e=>{st.pageSize=Number(e.target.value)||50;st.page=1;renderBalikanTable(false);});}
function updateBalikanCellText(rowNumber,field,value,sheetName=""){const cell=document.querySelector(`#${CSS.escape(getBalikanDomRowId(rowNumber,sheetName))} [data-field="${CSS.escape(String(field||''))}"]`);if(cell&&!cell.querySelector('input,select'))cell.childNodes[0]?cell.childNodes[0].textContent=String(value||'-'):cell.textContent=String(value||'-');}
function updateBalikanCellState(rowNumber,field,sheetName=""){const cell=document.querySelector(`#${CSS.escape(getBalikanDomRowId(rowNumber,sheetName))} [data-field="${CSS.escape(String(field||''))}"]`);if(!cell)return;const state=getBalikanSaveStatus(rowNumber,field,sheetName);cell.dataset.saveState=state?.status||'';cell.title=state?.message||'';cell.querySelector('.balikan-save-badge')?.remove();if(state?.status){const badge=document.createElement('span');badge.className=`balikan-save-badge ${state.status==='saved'?'saved':state.status==='error'?'error':''}`;badge.textContent=state.status==='saving'?'menyimpan':state.status==='queued'?'pending':state.status==='saved'?'tersimpan':'gagal';cell.appendChild(badge);}}
function applyBalikanLastCheckedHighlight(rowNumber,sku,sheetName=""){const nextRow=Number(rowNumber)||null;const nextSheet=String(sheetName||'').trim();if(!nextRow)return;const prevRow=BALIKAN_STATE.lastCheckedRowId;const prevSheet=String(BALIKAN_STATE.lastCheckedSheetName||'');const prevEl=prevRow?document.getElementById(getBalikanDomRowId(prevRow,prevSheet)):null;if(prevEl&&(prevRow!==nextRow||prevSheet!==nextSheet)){prevEl.classList.remove("balikan-row-highlight-active");prevEl.classList.add("balikan-row-highlight-fading");const fadeVersion=String(BALIKAN_STATE.lastCheckedVersion+1);prevEl.dataset.highlightVersion=fadeVersion;window.setTimeout(()=>{if(prevEl.dataset.highlightVersion!==fadeVersion)return;prevEl.classList.remove("balikan-row-highlight-fading");},700);}BALIKAN_STATE.lastCheckedVersion=(BALIKAN_STATE.lastCheckedVersion||0)+1;BALIKAN_STATE.lastCheckedRowId=nextRow;BALIKAN_STATE.lastCheckedSheetName=nextSheet;BALIKAN_STATE.lastCheckedSku=String(sku||"");if(BALIKAN_STATE.lastCheckedFadeTimer){clearTimeout(BALIKAN_STATE.lastCheckedFadeTimer);BALIKAN_STATE.lastCheckedFadeTimer=null;}const nextEl=document.getElementById(getBalikanDomRowId(nextRow,nextSheet));if(nextEl){nextEl.classList.remove("balikan-row-highlight-fading");nextEl.classList.add("balikan-row-highlight-active");nextEl.dataset.highlightVersion=String(BALIKAN_STATE.lastCheckedVersion);}BALIKAN_STATE.lastCheckedFadeTimer=window.setTimeout(()=>{const activeEl=document.getElementById(getBalikanDomRowId(BALIKAN_STATE.lastCheckedRowId,BALIKAN_STATE.lastCheckedSheetName));if(!activeEl)return;const version=String(BALIKAN_STATE.lastCheckedVersion);if(activeEl.dataset.highlightVersion!==version)return;activeEl.classList.remove("balikan-row-highlight-active");activeEl.classList.add("balikan-row-highlight-fading");window.setTimeout(()=>{if(activeEl.dataset.highlightVersion!==version)return;activeEl.classList.remove("balikan-row-highlight-fading");},900);},1600);}


async function updateBalikanCheck(sheetName,rowNumber,checked){const targetSheet=String(sheetName||window.currentTripSheet||'').trim();const row=(window.BALIKAN_ROWS||[]).find(r=>Number(r.rowNumber)===Number(rowNumber)&&(!targetSheet||getBalikanActiveSheetName(r)===targetSheet));const oldChecked=isCheckedValue(row?.checked);const activeCheckbox=document.querySelector(`#${CSS.escape(getBalikanDomRowId(rowNumber,targetSheet))} .balikan-check`);updateBalikanLocalRow(rowNumber,'checked',checked?'TRUE':'FALSE',targetSheet);if(activeCheckbox)activeCheckbox.checked=checked===true;try{const res=await fetch('/api/balikan-store/check',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({sheetName:targetSheet,rowNumber,checked})});const data=await res.json();if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal update centang');updateBalikanLocalRow(rowNumber,'checked',checked?'TRUE':'FALSE',targetSheet);if(checked===true)applyBalikanLastCheckedHighlight(Number(rowNumber),row?.sku,targetSheet);toast('Centang berhasil diupdate','success');logActivitySafe({action:'UPDATE_BALIKAN_STORE_CHECK',module:'Balikan Store',detail:`[CHECK]
Sheet: ${targetSheet||'-'}
SKU: ${row?.sku||'-'}
${oldChecked?'FALSE':'TRUE'} → ${checked?'TRUE':'FALSE'}`,status:'SUCCESS',metadata:{sheetName:targetSheet,rowNumber,sku:row?.sku||'',oldValue:oldChecked,newValue:checked,source:'table_check'}});}catch(err){updateBalikanLocalRow(rowNumber,'checked',oldChecked?'TRUE':'FALSE',targetSheet);if(activeCheckbox)activeCheckbox.checked=oldChecked;throw err;}}
window.toggleBalikanCheck=async(sheetName,rowNumber,checked)=>{try{await updateBalikanCheck(sheetName,Number(rowNumber),checked===true);}catch(err){toast(err?.message||'Gagal update centang','error');renderBalikanTable();throw err;}};

function openBalikanScanner(){openBarcodeScanner("balikanSearchInput",handleBalikanScanResult);}
window.openBalikanScanner=openBalikanScanner;

async function handleBalikanScanResult(decodedText){if(navigator.vibrate)navigator.vibrate(100);let result;try{result=await resolveScannedSku(decodedText);}catch(err){console.error("Barcode lookup failed",err);toast("Gagal mencari barcode. Silakan coba lagi.","error");return;}const {scanned,sku,mapped}=result;if(!scanned){toast("Barcode tidak ditemukan","error");return;}window.balikanSearchKeyword=sku;BALIKAN_STATE.exactScanSku=sku;const searchInput=document.querySelector("#balikanSearchInput");if(searchInput)searchInput.value=sku;saveBalikanSearchHistory(sku);const row=(window.BALIKAN_ROWS||[]).find(item=>String(item.sku||"").trim().toLowerCase()===String(sku||"").trim().toLowerCase());if(!mapped){BALIKAN_STATE.highlightRowNumber=null;toast("Barcode tidak ditemukan","error");renderBalikanTable(false);return;}if(!row){BALIKAN_STATE.highlightRowNumber=null;toast("SKU tidak ditemukan di Balikan Store: "+sku,"error");renderBalikanTable(false);return;}BALIKAN_STATE.highlightRowNumber=Number(row.rowNumber);BALIKAN_STATE.highlightSheetName=getBalikanActiveSheetName(row);renderBalikanTable(false);if(BALIKAN_STATE.autoCheckOnScan!==false){await toggleBalikanCheck(getBalikanActiveSheetName(row),Number(row.rowNumber),true);showToast('SKU berhasil discan dan dicentang: '+sku,'success');}else{showToast('SKU berhasil discan: '+sku,'success');}setTimeout(()=>{const el=document.getElementById(getBalikanDomRowId(row.rowNumber,getBalikanActiveSheetName(row)));if(el){el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("row-highlight");}},300);}

function bindSheetInputForm(){
 const root=document.getElementById('stockEntryApp');if(!root||stockEntryController||!inventoryDraftOwner())return;
 const generation=authRequestGeneration;
 stockEntryController=mountStockEntry(root,{compact:true,owner:inventoryDraftOwner(),draftFetch:accountDraftFetch(generation),isCurrent:()=>generation===authRequestGeneration,confirm:showConfirmModal,parsePdf:readTransferPdf,onError:message=>toast(message,'error'),onSaved:async data=>{
  if(generation!==authRequestGeneration)return;
  invalidateInventoryDerivedCaches();LOADED_DETAIL_PAGES.clear();detailHydrationNeedsRefresh=true;
  logActivitySafe({action:'CREATE',module:'Form Input',detail:`Input ${data.result.count} baris, ${data.result.qty} qty`,status:'SUCCESS',metadata:{requestId:data.id,ledgers:data.result.ledgers}});
  const sources=data.result.ledgers.map(item=>item.status==='Barang Masuk'?'barangMasuk':'barangKeluar');
  const synced=await syncInventorySourcesForRefresh({onlySources:sources,shouldContinue:()=>generation===authRequestGeneration});
  if(!synced.success)throw new Error('Ledger tersimpan; sinkronisasi database belum selesai.');
 }});
}


function getBarangRejectCache(){if(barangRejectCache)return barangRejectCache;barangRejectCache=safeJsonParse(localStorage.getItem(BARANG_REJECT_CACHE_KEY),null,false)||null;return barangRejectCache;}
function setBarangRejectCache(payload){barangRejectCache={...payload,lastSync:Number(payload?.lastSync)||Date.now()};try{localStorage.setItem(BARANG_REJECT_CACHE_KEY,JSON.stringify(barangRejectCache));}catch(err){console.warn('Gagal simpan cache Barang Reject',err);}}
function isBarangRejectCacheFresh(cache=getBarangRejectCache()){const ts=Number(cache?.lastSync)||0;return !!cache&&(Date.now()-ts)<barangRejectCacheTTL;}
function isBarangRejectQuotaError(message){return /quota|read requests per minute|rate limit/i.test(String(message||''));}
function showBarangRejectQuotaToastOnce(){if(barangRejectQuotaToastShown)return;barangRejectQuotaToastShown=true;toast('Google Sheets quota limit. Coba lagi beberapa menit.','error');setTimeout(()=>{barangRejectQuotaToastShown=false;},barangRejectCacheTTL);}
function applyBarangRejectData(payload,{fromCache=false}={}){BARANG_REJECT_STATE.stock=Array.isArray(payload?.stock)?payload.stock:[];BARANG_REJECT_STATE.masuk=Array.isArray(payload?.masuk)?payload.masuk:[];BARANG_REJECT_STATE.keluar=Array.isArray(payload?.keluar)?payload.keluar:[];BARANG_REJECT_STATE.lastSync=Number(payload?.lastSync)||Date.now();BARANG_REJECT_STATE.error=String(payload?.warning||'');if(!fromCache)setBarangRejectCache({stock:BARANG_REJECT_STATE.stock,masuk:BARANG_REJECT_STATE.masuk,keluar:BARANG_REJECT_STATE.keluar,lastSync:BARANG_REJECT_STATE.lastSync});}
async function loadBarangRejectData({force=false,background=false}={}){const generation=authRequestGeneration;const cached=getBarangRejectCache();if(!force&&isBarangRejectCacheFresh(cached)){applyBarangRejectData(cached,{fromCache:true});return cached;}if(isBarangRejectLoading)return cached||barangRejectCache;isBarangRejectLoading=true;lastBarangRejectFetchAt=Date.now();BARANG_REJECT_STATE.refreshing=true;if(!background)BARANG_REJECT_STATE.loading=true;renderBarangRejectPage();try{const res=await fetch(`/api/barang-reject${force?'?force=1':''}`,{cache:'no-store'});const data=await res.json().catch(() => ({}));if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal memuat Barang Reject');if(generation!==authRequestGeneration)return null;applyBarangRejectData(data);logActivitySafe({action:'REFRESH_BARANG_REJECT',module:'Barang Reject',detail:'Refresh data Barang Reject',status:'SUCCESS'});return data;}catch(err){if(generation!==authRequestGeneration)return null;const msg=err?.message||'Gagal memuat Barang Reject';if(cached){applyBarangRejectData(cached,{fromCache:true});BARANG_REJECT_STATE.error=isBarangRejectQuotaError(msg)?'Menampilkan cache terakhir karena Google Sheets quota limit.':msg;}else{BARANG_REJECT_STATE.error=msg;}if(isBarangRejectQuotaError(msg))showBarangRejectQuotaToastOnce();else if(!background)toast(msg,'error');logActivitySafe({action:'REFRESH_BARANG_REJECT',module:'Barang Reject',detail:BARANG_REJECT_STATE.error,status:'FAILED'});return cached||null;}finally{if(generation!==authRequestGeneration)return;BARANG_REJECT_STATE.loading=false;BARANG_REJECT_STATE.refreshing=false;isBarangRejectLoading=false;renderBarangRejectPage();}}
async function fetchBarangRejectData(options={}){return loadBarangRejectData(options);}
function ensureBarangRejectLoaded(){const cache=getBarangRejectCache();if(cache&&(!BARANG_REJECT_STATE.stock.length&&!BARANG_REJECT_STATE.masuk.length&&!BARANG_REJECT_STATE.keluar.length))applyBarangRejectData(cache,{fromCache:true});if(!isBarangRejectCacheFresh(cache)&&!isBarangRejectLoading&&!BARANG_REJECT_STATE.refreshing&&!BARANG_REJECT_STATE.error)queueMicrotask(()=>loadBarangRejectData({background:!!cache}));}
function rejectTokensMatch(row,query){const q=normalizeSearch(query);if(!q)return true;const hay=normalizeSearch([row.sku,row.namaBarang,row.lokasi,row.from,row.to,row.pic,row.status,row.statusBarang,row.statusProses,row.keterangan,row.noIseller,row.netsuite,row.keteranganLainnya,row.lokasiSuratJalan,row.stckoutReject].join(' '));const skuText=normalizeSearch(row.sku);return skuText.includes(q)||q.split(/\s+/).filter(Boolean).every(tok=>hay.includes(tok));}
function rejectDateKey(value){const raw=String(value||'').trim(),match=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return match?`${match[3]}-${match[1].padStart(2,'0')}-${match[2].padStart(2,'0')}`:raw.slice(0,10);}
function rejectMonthKey(value){return rejectDateKey(value).slice(0,7);}
function thisMonthRows(rows){const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());return rows.filter(row=>{const date=rejectDateKey(row.tanggal);return date.slice(0,7)===today.slice(0,7)&&date<=today;});}
function sumQty(rows){return rows.reduce((a,r)=>a+(Number(r.qty)||0),0);}
function topBy(rows,key){const m=new Map();rows.forEach(r=>{const v=String(r[key]||'-').trim()||'-';m.set(v,(m.get(v)||0)+(Number(r.qty)||1));});return [...m.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||'-';}
function rejectQtyTone(v){return Number(v)>=0?'b-in':'b-out';}
function renderRejectCards(){const summary=rejectStockSummary(BARANG_REJECT_STATE.stock),cards=[['Total SKU Reject',summary.totalSku,'package-x','SKU unik, termasuk stok 0'],['SKU Stok Aktif',summary.activeSku,'package-check','Saldo total SKU > 0'],['Total Qty Reject',summary.totalQty,'boxes','Total saldo di semua lokasi'],['Masuk Bulan Ini',sumQty(thisMonthRows(BARANG_REJECT_STATE.masuk)),'package-plus','Qty diterima'],['Keluar Bulan Ini',sumQty(thisMonthRows(BARANG_REJECT_STATE.keluar)),'package-minus','Qty dikeluarkan'],['Lokasi Stok Aktif',summary.activeLocations,'map-pin','Lokasi dengan stok > 0']];return `<div class="grid dashboard reject-dashboard-cards">${cards.map(([label,value,icon,hint])=>`<div class="metric card" title="${esc(hint)}"><div class="metric-head"><span class="k">${label}</span><i data-lucide="${icon}"></i></div><div class="v">${BARANG_REJECT_STATE.loading&&!BARANG_REJECT_STATE.lastSync?"<span class='mv-skeleton-cell short'></span>":Number(value).toLocaleString('id-ID')}</div></div>`).join('')}</div>`;}

function topRejectEntries(rows,key,limit=5){const m=new Map();(rows||[]).forEach(r=>{const label=String(r?.[key]||'-').trim()||'-';m.set(label,(m.get(label)||0)+(Number(r?.qty)||0));});return [...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,limit);}
function orderRejectSheetRows(rows){return [...(Array.isArray(rows)?rows:[])].sort((a,b)=>(Number(b?.rowNumber)||0)-(Number(a?.rowNumber)||0));}
function rejectInsightIcon(label){if(/keluar|berkurang|minus/i.test(label))return 'alert-triangle';if(/sku|stok|pcs/i.test(label))return 'package';return 'sparkles';}
function renderRejectMiniList(title,items,{empty='Belum ada data'}={}){return `<article class="card reject-insight-card reject-modern-card reject-auto-insight"><div class="reject-card-title"><i data-lucide="sparkles"></i><h4>${esc(title)}</h4></div><div class="reject-insight-list reject-insight-list--modern">${items.length?items.slice(0,5).map(item=>`<div class="reject-insight-row reject-insight-row--modern"><span class="reject-insight-icon"><i data-lucide="${rejectInsightIcon(item[0])}"></i></span><span>${esc(item[0])}</span>${item[1]!==''?`<strong class="badge b-warn">${esc(item[1])}</strong>`:''}</div>`).join(''):`<div class="state">${esc(empty)}</div>`}</div></article>`;}
function renderRejectDashboardDetails(){if(BARANG_REJECT_STATE.loading&&!BARANG_REJECT_STATE.lastSync)return "<div class='reject-insight-grid reject-insight-grid--compact'><article class='card'><h4>Auto Insight Reject</h4><div class='skeleton-line'></div></article></div>";const stock=BARANG_REJECT_STATE.stock.filter(r=>(Number(r.qty)||0)>0);const skuSet=new Set(stock.map(r=>String(r.sku||'').trim()).filter(Boolean));const totalStock=sumQty(stock);const locSet=new Set(stock.map(r=>String(r.lokasi||'').trim()).filter(Boolean));const masukMonth=sumQty(thisMonthRows(BARANG_REJECT_STATE.masuk));const keluarMonth=sumQty(thisMonthRows(BARANG_REJECT_STATE.keluar));const delta=Math.abs(masukMonth-keluarMonth);const insights=[];if(keluarMonth>masukMonth)insights.push([`🚨 Barang keluar reject lebih tinggi ${delta.toLocaleString('id-ID')} pcs. Stok reject bulan ini berkurang.`, '']);else if(masukMonth>keluarMonth)insights.push([`📈 Barang masuk reject lebih tinggi ${delta.toLocaleString('id-ID')} pcs. Stok reject bulan ini bertambah.`, '']);else insights.push(['✅ Masuk dan keluar reject bulan ini seimbang.', '']);insights.push([`📦 ${skuSet.size.toLocaleString('id-ID')} SKU reject aktif. Total stok reject saat ini ${totalStock.toLocaleString('id-ID')} pcs.`, '']);insights.push([`📍 ${locSet.size.toLocaleString('id-ID')} lokasi reject aktif terpantau.`, '']);return `<div class="reject-insight-grid reject-insight-grid--compact">${renderRejectMiniList('Auto Insight Reject',insights,{empty:'Belum ada insight'})}</div>`;}
function renderRejectChart(rows,label,cls){const grouped=new Map();rows.forEach(r=>grouped.set(rejectMonthKey(r.tanggal),(grouped.get(rejectMonthKey(r.tanggal))||0)+(Number(r.qty)||0)));const data=[...grouped.entries()].sort().slice(-12);const max=Math.max(1,...data.map(([,v])=>v));return `<article class="card reject-chart"><h4>${esc(label)}</h4><div class="reject-bars">${BARANG_REJECT_STATE.loading&&!BARANG_REJECT_STATE.lastSync?"<div class='skeleton-line'></div>":(data.length?data:[['-',0]]).map(([m,v])=>`<div class="reject-bar-item"><div class="reject-bar ${cls}" style="height:${Math.max(6,(v/max)*140)}px" title="${esc(m)}: ${v}"></div><small>${esc(m)}</small><strong>${v}</strong></div>`).join('')}</div></article>`;}
function renderRejectDashboard(){const rows=BARANG_REJECT_STATE.stock.filter(row=>rejectTokensMatch(row,BARANG_REJECT_STATE.filters.stockSearch)&&(BARANG_REJECT_STATE.filters.stockStatus!=='active'||Number(row.qty)>0)),pageRows=paginateReject(rows,'stock');const recent=kind=>{const list=orderRejectSheetRows(BARANG_REJECT_STATE[kind]).slice(0,5);return `<article class="card reject-recent"><div class="section-header"><h4>${kind==='masuk'?'Barang Masuk':'Barang Keluar'} Terbaru</h4><button class="btn-ghost" data-reject-navigate="${kind}">Lihat semua</button></div><div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>SKU / Barang</th><th>From</th><th>To</th><th>Qty</th></tr></thead><tbody>${list.map(row=>`<tr><td>${esc(formatDateOnly(row.tanggal))}</td><td><strong>${esc(row.sku)}</strong><small>${esc(row.namaBarang)}</small></td><td>${esc(row.from)}</td><td>${esc(row.to)}</td><td>${row.qty}</td></tr>`).join('')||'<tr><td colspan="5">Belum ada transaksi.</td></tr>'}</tbody></table></div></article>`;};return `${renderRejectCards()}<article class="card reject-stock-panel"><div class="section-header"><div><h4>Stok Reject per Lokasi</h4></div><button class="btn-primary" data-reject-open-form="masuk" ${canCrud()?'':'hidden'}>Form Input</button></div><div class="reject-stock-toolbar"><label class="reject-search-field"><i data-lucide="search" aria-hidden="true"></i><input type="search" class="search-lg" data-reject-filter="stockSearch" aria-label="Cari stok Reject" placeholder="Cari SKU, nama barang, atau lokasi…" value="${esc(BARANG_REJECT_STATE.filters.stockSearch)}"></label><select data-reject-stock-status aria-label="Filter saldo stok Reject"><option value="all">Semua saldo</option><option value="active" ${BARANG_REJECT_STATE.filters.stockStatus==='active'?'selected':''}>Stok aktif</option></select></div><div class="table-wrap reject-stock-table"><table><thead><tr><th>Lokasi</th><th>SKU</th><th>Nama Barang</th><th>Stok</th><th>Status</th></tr></thead><tbody>${BARANG_REJECT_STATE.loading&&!BARANG_REJECT_STATE.lastSync?renderDataSkeletonRows(5):pageRows.map(row=>`<tr><td>${esc(row.lokasi)}</td><td>${esc(row.sku)}</td><td>${esc(row.namaBarang)}</td><td>${row.qty}</td><td>${row.qty>0?'Stok aktif':row.qty<0?'Stok minus':'Stok 0'}</td></tr>`).join('')||'<tr><td colspan="5"><div class="state">Tidak ada stok sesuai pencarian.</div></td></tr>'}</tbody></table></div>${rejectPager('stock',rows.length)}</article><div class="reject-recent-grid">${recent('masuk')}${recent('keluar')}</div><details class="reject-chart-details"><summary>Tren transaksi per bulan</summary><div class="reject-chart-grid">${renderRejectChart(BARANG_REJECT_STATE.masuk,'Barang Masuk','in')}${renderRejectChart(BARANG_REJECT_STATE.keluar,'Barang Keluar','out')}</div></details>`;}

function sortRejectRows(rows,kind){const {key,dir}=BARANG_REJECT_STATE.sort;const factor=dir==='asc'?1:-1;return [...rows].sort((a,b)=>String(a[key]??'').localeCompare(String(b[key]??''),'id')*factor);}
function dateInRange(value,from,to){const raw=rejectDateKey(value);if(from&&raw<from)return false;if(to&&raw>to)return false;return true;}
function paginateReject(rows,kind){const size=BARANG_REJECT_STATE.pageSize,max=Math.max(1,Math.ceil(rows.length/size));BARANG_REJECT_STATE.page[kind]=Math.min(max,Math.max(1,Number(BARANG_REJECT_STATE.page[kind])||1));const page=BARANG_REJECT_STATE.page[kind];return rows.slice((page-1)*size,page*size);}
function rejectPager(kind,total){const page=BARANG_REJECT_STATE.page[kind]||1,size=BARANG_REJECT_STATE.pageSize,max=Math.max(1,Math.ceil(total/size));return `<div class="mv-pagination reject-pager"><span>${total?(page-1)*size+1:0}–${Math.min(page*size,total)} dari ${total.toLocaleString('id-ID')} data · Halaman ${page}/${max}</span><div class="row"><select data-reject-size aria-label="Data per halaman">${[25,50,100].map(count=>`<option value="${count}" ${size===count?'selected':''}>${count} data</option>`).join('')}</select><button class="btn-ghost" data-reject-page="${kind}" data-dir="prev" ${page<=1?'disabled':''}>Sebelumnya</button><button class="btn-ghost" data-reject-page="${kind}" data-dir="next" ${page>=max?'disabled':''}>Berikutnya</button></div></div>`;}
function thRejectStatic(label){return `<th>${esc(label)}</th>`;}
function rejectActionButtons(kind,r){return canCrud()?`<td class="reject-actions"><button type="button" class="icon-btn danger" data-reject-delete="${kind}" data-row="${Number(r.rowNumber)}" title="Hapus transaksi" aria-label="Hapus transaksi"><i data-lucide="trash-2"></i></button></td>`:'<td>—</td>';}

function rejectStatusBadge(status){const s=String(status||'-');const tone=/done|selesai|complete|approved|keluar/i.test(s)?'b-in':/pending|proses|hold/i.test(s)?'b-warn':'b-out';return `<span class="badge ${tone}">${esc(s)}</span>`;}
const REJECT_IN_COLUMNS=[['Tanggal','tanggal','date'],['From','from'],['To','to'],['SKU','sku'],['Nama Barang','namaBarang'],['Qty','qty','number'],['Status','statusBarang','select'],['PIC','pic'],['Keterangan','keterangan'],['No iSeller','noIseller'],['Netsuite','netsuite'],['Keterangan Lainnya','keteranganLainnya'],['Lokasi Surat Jalan','lokasiSuratJalan'],['STCKOUT Reject','stckoutReject']];
const REJECT_OUT_COLUMNS=[['Tanggal','tanggal','date'],['From','from'],['To','to'],['SKU','sku'],['Nama Barang','namaBarang'],['Qty','qty','number'],['Status Barang','statusBarang','select'],['PIC','pic'],['Keterangan','keterangan'],['No iSeller','noIseller'],['Netsuite','netsuite'],['Keterangan Lainnya','keteranganLainnya'],['Status Proses','statusProses','select'],['Lokasi Surat Jalan','lokasiSuratJalan']];
function rejectColumnFilters(kind){BARANG_REJECT_STATE.columnFilters=BARANG_REJECT_STATE.columnFilters||{masuk:{},keluar:{}};BARANG_REJECT_STATE.columnFilters[kind]=BARANG_REJECT_STATE.columnFilters[kind]||{};return BARANG_REJECT_STATE.columnFilters[kind];}
function rejectColumnFilterValue(kind,key){return rejectColumnFilters(kind)[key]||'';}
function rejectColumnOptions(rows,key){return [...new Set((rows||[]).map(r=>String(r[key]||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id')).slice(0,30);}
function renderRejectHeaderFilter(kind,col,rows){const [label,key,type]=col;const value=rejectColumnFilterValue(kind,key);if(type==='select'){const opts=rejectColumnOptions(rows,key);return `<div class="reject-th-filter"><select data-reject-col-filter="${kind}" data-col="${key}" aria-label="Filter ${esc(label)}"><option value="">Semua</option>${opts.map(o=>`<option value="${esc(o)}" ${o===value?'selected':''}>${esc(o)}</option>`).join('')}</select>${value?`<button type="button" data-reject-clear-col="${kind}" data-col="${key}" aria-label="Clear ${esc(label)}">×</button>`:''}</div>`;}return `<div class="reject-th-filter"><input type="${type==='date'?'date':'search'}" data-reject-col-filter="${kind}" data-col="${key}" placeholder="filter ${esc(label.toLowerCase())}" value="${esc(value)}" aria-label="Filter ${esc(label)}">${value?`<button type="button" data-reject-clear-col="${kind}" data-col="${key}" aria-label="Clear ${esc(label)}">×</button>`:''}</div>`;}
function thRejectFilter(label,kind,col,rows){return `<th><div class="reject-th-label">${esc(label)}</div>${renderRejectHeaderFilter(kind,col,rows)}</th>`;}
function rejectColumnMatch(row,kind,cols){const filters=rejectColumnFilters(kind);return cols.every(([,key,type])=>{const q=String(filters[key]||'').trim();if(!q)return true;const val=String(row[key]??'').trim();if(type==='date')return val.slice(0,10)===q;return clean(val).includes(clean(q));});}
function renderRejectCell(r,col){const [label,key,type]=col;const val=key==='qty'?Number(r[key])||0:r[key];if(type==='select')return rejectStatusBadge(val);if(key==='qty')return `<strong>${val}</strong>`;return esc(val);}
function renderRejectTableRows(rows,cols,kind){return rows.map(r=>`<tr>${cols.map(col=>`<td data-label="${esc(col[0])}" data-reject-field="${col[1]}" ${canCrud()?`data-reject-ledger="${kind}" data-row="${Number(r.rowNumber)}" data-field="${col[1]}"`: ''}>${renderRejectCell(r,col)}</td>`).join('')}${rejectActionButtons(kind,r)||'<td data-label="Aksi">-</td>'}</tr>`).join('');}
function filteredRejectRows(kind){const f=BARANG_REJECT_STATE.filters;return (BARANG_REJECT_STATE[kind]||[]).filter(row=>rejectTokensMatch(row,f[kind+'Search'])&&dateInRange(row.tanggal,f[kind+'TanggalFrom'],f[kind+'TanggalTo'])&&(!f[kind+'Status']||String(row.statusBarang||'')===f[kind+'Status']));}
let rejectLedgerView='compact',rejectLedgerFiltersOpen=null;
function setRejectLedgerView(view){
 rejectLedgerView=view==='table'?'table':'compact';
 const ledger=document.querySelector('.reject-ledger');if(!ledger)return;
 ledger.dataset.view=rejectLedgerView;
 ledger.querySelectorAll('[data-reject-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.rejectView===rejectLedgerView)));
}
function renderRejectToolbar(kind,{searchKey}){
 const f=BARANG_REJECT_STATE.filters,filtersOpen=rejectLedgerFiltersOpen??!(typeof window!=='undefined'&&window.matchMedia?.('(max-width:700px)').matches),filterCount=['TanggalFrom','TanggalTo','Status'].filter(field=>f[kind+field]).length;
 return `<div class="reject-ledger-tools" data-ui-tools="1"><div class="reject-ledger-search-row"><label class="reject-search-field"><i data-lucide="search" aria-hidden="true"></i><input type="search" class="search-lg" data-reject-filter="${searchKey}" aria-label="Cari transaksi reject" placeholder="Cari SKU, nama, lokasi…" value="${esc(f[searchKey])}"></label><div class="reject-ledger-actions"><button type="button" class="btn-ghost" data-reject-export="${kind}"><i data-lucide="download"></i>Export</button><button type="button" class="btn-primary" data-reject-open-form="${kind}" ${!canCrud()?'hidden':''}><i data-lucide="plus"></i>Form Input</button></div></div><details class="reject-ledger-filter-details" ${filtersOpen?'open':''}><summary><span>Filter</span><span class="reject-filter-indicator">${filterCount?filterCount+' aktif':'Tanggal & status'}</span></summary><div class="reject-ledger-filters"><label>Dari tanggal<input type="date" data-reject-filter="${kind}TanggalFrom" value="${esc(f[kind+'TanggalFrom']||'')}"></label><label>Sampai tanggal<input type="date" data-reject-filter="${kind}TanggalTo" value="${esc(f[kind+'TanggalTo']||'')}"></label><label>Status<select data-reject-filter="${kind}Status"><option value="">Semua status</option>${[...new Set(BARANG_REJECT_STATE[kind].map(row=>row.statusBarang).filter(Boolean))].map(status=>`<option value="${esc(status)}" ${f[kind+'Status']===status?'selected':''}>${esc(status)}</option>`).join('')}</select></label><button type="button" class="btn-ghost" data-reject-reset="${kind}">Reset Filter</button></div></details></div>`;
}
function renderRejectMobileRows(rows,cols,kind){
 return rows.map(row=>`<article class="reject-transaction"><div class="reject-transaction-head"><div><span class="reject-transaction-sku">${esc(row.sku||'—')}</span><strong>${esc(row.namaBarang||'—')}</strong></div><div class="reject-transaction-qty"><strong>${esc(Number(row.qty)||0)}</strong><small>qty</small></div></div><div class="reject-transaction-meta"><span>${esc(row.tanggal?formatDateOnly(row.tanggal):'—')}</span>${rejectStatusBadge(row.statusBarang)}</div><div class="reject-transaction-route"><div><small>From</small><span>${esc(row.from||'—')}</span></div><span aria-hidden="true">→</span><div><small>To</small><span>${esc(row.to||'—')}</span></div></div><details><summary>Detail transaksi</summary><dl>${cols.filter(([,key])=>!['sku','namaBarang','qty','tanggal','statusBarang','from','to'].includes(key)).map(([label,key])=>`<div><dt>${esc(label)}</dt><dd>${esc(formatDisplayDate(row[key]??''))||'—'}</dd></div>`).join('')}</dl>${canCrud()?`<button type="button" class="btn-ghost reject-transaction-delete" data-reject-delete="${kind}" data-row="${Number(row.rowNumber)}"><i data-lucide="trash-2"></i>Hapus transaksi</button>`:''}</details></article>`).join('');
}
function renderRejectLedger(kind,cols){
 const rows=orderRejectSheetRows(filteredRejectRows(kind)),pageRows=paginateReject(rows,kind),loading=BARANG_REJECT_STATE.loading&&!BARANG_REJECT_STATE.lastSync;
 const empty=BARANG_REJECT_STATE[kind].length?'Tidak ada transaksi sesuai filter.':`Belum ada barang ${kind} reject.`;
 return `<div class="reject-ledger" data-view="${rejectLedgerView}">${renderRejectToolbar(kind,{searchKey:kind+'Search'})}<div class="reject-ledger-overview"><span><strong>${loading?'—':rows.length.toLocaleString('id-ID')}</strong> transaksi <span class="reject-ledger-total">· <strong>${loading?'—':sumQty(rows).toLocaleString('id-ID')}</strong> qty</span></span><div class="reject-view-toggle" role="group" aria-label="Tampilan transaksi"><button type="button" data-reject-view="compact" aria-pressed="${rejectLedgerView==='compact'}">Ringkas</button><button type="button" data-reject-view="table" aria-pressed="${rejectLedgerView==='table'}">${canCrud()?'Tabel / Edit':'Tabel'}</button></div></div><div class="card reject-card"><div class="table-wrap reject-table-wrap" tabindex="0" role="region" aria-label="Tabel barang ${kind} reject, geser untuk melihat semua kolom"><table><thead><tr>${cols.map(c=>thRejectStatic(c[0])).join('')}${thRejectStatic('Aksi')}</tr></thead><tbody>${loading?renderDataSkeletonRows(cols.length+1):pageRows.length?renderRejectTableRows(pageRows,cols,kind):`<tr><td colspan="${cols.length+1}"><div class="state">${empty}</div></td></tr>`}</tbody></table></div><div class="reject-mobile-transactions">${loading?'<div class="state" role="status">Memuat transaksi…</div>':pageRows.length?renderRejectMobileRows(pageRows,cols,kind):`<div class="state">${empty}</div>`}</div>${rejectPager(kind,rows.length)}</div></div>`;
}
function renderRejectIn(){return renderRejectLedger('masuk',REJECT_IN_COLUMNS);}
function renderRejectOut(){return renderRejectLedger('keluar',REJECT_OUT_COLUMNS);}

function todayIso(){return new Date().toISOString().slice(0,10);}
let rejectEntryController=null,rejectSearchTimer;
const REJECT_REQUEST_IDS=new Map();
function rejectStockSummary(rows){const skuTotals=new Map(),slotTotals=new Map();let totalQty=0,invalid=0;for(const row of rows){const sku=String(row.sku||'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').trim().toUpperCase();if(!sku)continue;const location=String(row.lokasi||'').trim().toUpperCase(),qty=Number(row.qty);if(!skuTotals.has(sku))skuTotals.set(sku,0);if(!Number.isFinite(qty)){invalid++;continue;}totalQty+=qty;skuTotals.set(sku,skuTotals.get(sku)+qty);const key=JSON.stringify([sku,location]);slotTotals.set(key,(slotTotals.get(key)||0)+qty);}return {totalSku:skuTotals.size,activeSku:[...skuTotals.values()].filter(qty=>qty>0).length,totalQty,activeLocations:new Set([...slotTotals].filter(([key,qty])=>qty>0&&JSON.parse(key)[1]).map(([key])=>JSON.parse(key)[1])).size,invalid};}
function renderRejectInput(){return `<div id="rejectEntryApp"></div>`;}
function mountRejectInput(){const root=document.getElementById('rejectEntryApp');if(!root||rejectEntryController)return;const generation=authRequestGeneration;rejectEntryController=mountStockEntry(root,{owner:inventoryDraftOwner(),draftFetch:accountDraftFetch(generation),endpoint:'/api/reject-entry',storageScope:'reject-entry',compact:true,extraFields:[['noIseller','NO ISELLER'],['keteranganLainnya','KETERANGAN LAINNYA']],fieldLabels:{status:'Status'},defaultValues:{keterangan:'REJECT STORE'},readOnlyFields:['tanggal'],contextLabel:'transaksi Reject',isCurrent:()=>generation===authRequestGeneration,confirm:showConfirmModal,parsePdf:readTransferPdf,onError:message=>toast(message,'error'),onSaved:async data=>{if(generation!==authRequestGeneration)return;logActivitySafe({action:'CREATE',module:'Barang Reject',detail:`Input ${data.result.count} baris, ${data.result.qty} qty`,status:'SUCCESS'});await loadBarangRejectData({force:true,background:true});}});}
function renderBarangRejectPage(){if(getActivePage()!=='barang-reject')return;const root=document.getElementById('barangRejectApp');if(!root)return;const heading=document.getElementById('rejectPageTitle');if(heading)heading.textContent=({dashboard:'Barang Reject',masuk:'Barang Masuk Reject',keluar:'Barang Keluar Reject',input:'Form Input Reject'})[BARANG_REJECT_STATE.activeTab]||'Barang Reject';const updated=document.getElementById('rejectUpdatedAt');if(updated)updated.textContent=BARANG_REJECT_STATE.lastSync?formatDateTime(BARANG_REJECT_STATE.lastSync):'';if(BARANG_REJECT_STATE.activeTab==='input'&&root.querySelector('#rejectEntryApp')){mountRejectInput();return;}rejectEntryController?.dispose();rejectEntryController=null;document.querySelectorAll('.side-link[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===getBarangRejectNavPage()));document.getElementById('rejectPermissionBadge')?.toggleAttribute('hidden',canCrud());syncActiveSidebarParent('barang-reject');const body=BARANG_REJECT_STATE.activeTab==='dashboard'?renderRejectDashboard():BARANG_REJECT_STATE.activeTab==='masuk'?renderRejectIn():BARANG_REJECT_STATE.activeTab==='keluar'?renderRejectOut():renderRejectInput();root.innerHTML=`${BARANG_REJECT_STATE.error?`<div class="state error">${esc(BARANG_REJECT_STATE.error)}</div>`:''}${body}`;bindBarangRejectEvents();if(BARANG_REJECT_STATE.activeTab==='input')mountRejectInput();if(window.lucide)lucide.createIcons();}
async function deleteRejectTransaction(kind,rowNumber){if(!canCrud())return;const row=BARANG_REJECT_STATE[kind]?.find(item=>Number(item.rowNumber)===rowNumber);if(!row)return;const fields=kind==='masuk'?REJECT_IN_COLUMNS:REJECT_OUT_COLUMNS,expected=Object.fromEntries(fields.map(([,field])=>[field,row[field]??''])),payload={operation:'delete',kind,deletion:{rowNumber,expected}},key=JSON.stringify(payload);showConfirmModal({title:'Hapus transaksi Reject?',message:`${row.sku} · ${row.namaBarang} · ${row.qty} qty. Saldo stok juga akan disesuaikan.`,confirmText:'Hapus transaksi',cancelText:'Batal',onConfirm:async()=>{if(!REJECT_REQUEST_IDS.has(key))REJECT_REQUEST_IDS.set(key,crypto.randomUUID());try{const generation=authRequestGeneration,{res,data}=await fetchJsonSafe('/api/reject-entry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:REJECT_REQUEST_IDS.get(key),...payload})});if(generation!==authRequestGeneration)return;if(!res.ok||!data?.success)throw Error(data?.message||'Penghapusan belum terkonfirmasi. Periksa data sebelum mengulang.');REJECT_REQUEST_IDS.delete(key);await loadBarangRejectData({force:true,background:true});toast('Transaksi Reject dihapus dan stok diperbarui.','success');}catch(error){toast(error.message,'error');}}});}
function bindBarangRejectEvents(){const filters=document.querySelector('.reject-ledger-filter-details');if(filters)filters.ontoggle=()=>{if(filters.isConnected)rejectLedgerFiltersOpen=filters.open;};document.querySelectorAll('[data-reject-view]').forEach(button=>button.onclick=()=>setRejectLedgerView(button.dataset.rejectView));const refreshBtn=document.getElementById('rejectRefreshBtn');if(refreshBtn){refreshBtn.disabled=isBarangRejectLoading||BARANG_REJECT_STATE.refreshing;refreshBtn.onclick=()=>loadBarangRejectData({force:true});}document.querySelectorAll('[data-reject-filter]').forEach(input=>{const change=()=>{const key=input.dataset.rejectFilter,focused=document.activeElement===input,start=input.selectionStart,end=input.selectionEnd,direction=input.selectionDirection,scroll=input.scrollLeft;BARANG_REJECT_STATE.filters[key]=input.value;BARANG_REJECT_STATE.page.stock=BARANG_REJECT_STATE.page.masuk=BARANG_REJECT_STATE.page.keluar=1;renderBarangRejectPage();const replacement=document.querySelector(`[data-reject-filter="${key}"]`);if(focused&&replacement){replacement.focus({preventScroll:true});if(start!==null&&replacement.setSelectionRange)try{replacement.setSelectionRange(start,end,direction);replacement.scrollLeft=scroll;}catch{}}};input.oninput=()=>{BARANG_REJECT_STATE.filters[input.dataset.rejectFilter]=input.value;clearTimeout(rejectSearchTimer);if(input.tagName==='SELECT'||input.type==='date')change();else rejectSearchTimer=setTimeout(change,250);};});document.querySelectorAll('[data-reject-page]').forEach(btn=>btn.onclick=()=>{const kind=btn.dataset.rejectPage;BARANG_REJECT_STATE.page[kind]=Math.max(1,(BARANG_REJECT_STATE.page[kind]||1)+(btn.dataset.dir==='next'?1:-1));renderBarangRejectPage();});document.querySelectorAll('[data-reject-size]').forEach(input=>input.onchange=()=>{BARANG_REJECT_STATE.pageSize=Number(input.value);BARANG_REJECT_STATE.page.stock=BARANG_REJECT_STATE.page.masuk=BARANG_REJECT_STATE.page.keluar=1;renderBarangRejectPage();});document.querySelectorAll('[data-reject-export]').forEach(btn=>btn.onclick=()=>exportBarangRejectCsv(btn.dataset.rejectExport));document.querySelectorAll('[data-reject-open-form]').forEach(btn=>btn.onclick=()=>navigateTo('/barang-reject/input'));document.querySelectorAll('[data-reject-navigate]').forEach(btn=>btn.onclick=()=>navigateTo('/barang-reject/'+btn.dataset.rejectNavigate));document.querySelector('[data-reject-stock-status]')?.addEventListener('change',event=>{BARANG_REJECT_STATE.filters.stockStatus=event.target.value;BARANG_REJECT_STATE.page.stock=1;renderBarangRejectPage();});document.querySelectorAll('[data-reject-reset]').forEach(button=>button.onclick=()=>{clearTimeout(rejectSearchTimer);const kind=button.dataset.rejectReset;for(const field of ['Search','TanggalFrom','TanggalTo','Status'])BARANG_REJECT_STATE.filters[kind+field]='';BARANG_REJECT_STATE.page[kind]=1;tableFiltersController?.reset(document.getElementById('page-barang-reject'));renderBarangRejectPage();});document.querySelectorAll('[data-reject-delete]').forEach(button=>button.onclick=()=>deleteRejectTransaction(button.dataset.rejectDelete,Number(button.dataset.row)));}


function exportBarangRejectCsv(kind){const cols=kind==='keluar'?REJECT_OUT_COLUMNS:REJECT_IN_COLUMNS;const rows=filteredRejectRows(kind);const lines=[cols.map(c=>c[0]).join(','),...rows.map(r=>cols.map(c=>`"${String(r[c[1]]??'').replaceAll('"','""')}"`).join(','))];const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8;'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`barang-reject-${kind}.csv`;a.click();URL.revokeObjectURL(a.href);toast('Export CSV Barang Reject berhasil','success');}

async function logActivitySafe(payload){try{await logActivity({...currentUserIdentity(),...payload});}catch(_){}}
async function withActivity(payload,fn){return logActivityResult({...currentUserIdentity(),...payload},fn);}
async function getActivityLogAccessHeaders(){const devRaw=localStorage.getItem("dev_auth_session");if(devRaw){try{const dev=JSON.parse(devRaw);if(dev?.session?.access_token)return {Authorization:`Bearer ${dev.session.access_token}`};}catch(_err){}}if(isPreviewBypassLoginEnabled())return {"X-Preview-Bypass-Login":"true"};const {data}=await supabase.auth.getSession();return data?.session?.access_token?{Authorization:`Bearer ${data.session.access_token}`}:{ };}

function getPdfJsLib(){
if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
if(window.__pdfjsLibPromise)return window.__pdfjsLibPromise;
window.__pdfjsLibPromise=import('/assets/vendor/pdfjs/4.6.82/pdf.min.mjs').then(lib=>{
lib.GlobalWorkerOptions.workerSrc='/assets/vendor/pdfjs/4.6.82/pdf.worker.min.mjs';window.pdfjsLib=lib;return lib;
}).catch(error=>{window.__pdfjsLibPromise=null;throw error;});
return window.__pdfjsLibPromise;
}
async function readTransferPdf(file){
const pdfjs=await getPdfJsLib(),task=pdfjs.getDocument({data:await file.arrayBuffer()});let pdf;
try{
pdf=await task.promise;
const pdfRows=[],textRows=[];let textItemCount=0;
for(let p=1;p<=pdf.numPages;p++){
const page=await pdf.getPage(p),tc=await page.getTextContent();textItemCount+=tc.items.length;
const pageRows=groupPdfItemsByRows(tc.items);pdfRows.push(...pageRows);
pageRows.forEach(row=>{const text=row.items.map(x=>x.str).join(' ').replace(/\s+/g,' ').trim();if(text)textRows.push(text);});
page.cleanup();
}
let csvRows=pdfRowsToCsvRows(pdfRows);if(!csvRows.length)csvRows=textRowsToTransferCsvRows(textRows);
let parsed=parseTransferCsvRows(parseCsvText(rowsToCsv(csvRows)));
if(!parsed.items.length){const fallback=textRowsToTransferCsvRows(textRows);if(fallback.length){csvRows=fallback;parsed=parseTransferCsvRows(parseCsvText(rowsToCsv(csvRows)));}}
if(!parsed.items.length||detectPdfTableColumns(pdfRows).headerRowIndex<0){const content=parseEntryContentRows(pdfRows.map((row,index)=>({number:index+1,values:row.items.map(item=>item.str)})));parsed={...parsed,...content,warnings:content.items.length?[]:['Data barang belum dapat dikenali. Periksa SKU, nama barang, dan Qty pada dokumen.']};}
return {...parsed,csvRows,textRows,textItemCount,pageCount:pdf.numPages};
}finally{await task.destroy();}
}
function isSkuCandidate(text){return /^[A-Za-z0-9][A-Za-z0-9\-\/.]{2,}$/.test(String(text||"").trim());}
function getNamaProdukBySkuFromKartuStock(sku){
const skuKey=clean(String(sku||""));
if(!skuKey)return "";
const kartuRows=Array.isArray(DATA?.["Kartu Stock"])?DATA["Kartu Stock"]:[];
const hit=kartuRows.find(row=>clean(String(getVal(row,["sku","kode sku","item code","kode barang"])||""))===skuKey);
return String(getVal(hit,["nama barang","nama","item","description","item name"])||"").trim();
}
function buildKartuStockSkuMap(){
const map=new Map();
const kartuRows=Array.isArray(DATA?.["Kartu Stock"])?DATA["Kartu Stock"]:[];
for(const row of kartuRows){
const rawSku=String(getVal(row,["sku","kode sku","item code","kode barang"])||"").trim();
if(!rawSku)continue;
const normalized=clean(rawSku);
if(!normalized)continue;
if(!map.has(normalized)){
map.set(normalized,{sku:rawSku,nama:String(getVal(row,["nama barang","nama","item","description","item name"])||"").trim()});
}
}
return map;
}
function normalizeSkuKey(value){
return clean(String(value||"")).replace(/[^a-z0-9]/g,"");
}
function cleanupTransferHeaderValue(value){
let text=String(value||"").trim();
text=text.replace(/\bTanggal\s+Dibuat\b.*$/i,"").trim();
text=text.replace(/\bPerkiraan\s+Tanggal\s+Sampai\b.*$/i,"").trim();
return text.replace(/\s{2,}/g," ").trim();
}
function csvEscape(value){
const text=String(value??"");
return /[",\n\r]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;
}
function rowsToCsv(rows){return (rows||[]).map(row=>(row||[]).map(csvEscape).join(',')).join('\n');}
function parseCsvText(text){
const rows=[];let row=[];let cell="";let quoted=false;
const input=String(text||"");
for(let i=0;i<input.length;i++){
const ch=input[i];
if(quoted){
if(ch==='"'&&input[i+1]==='"'){cell+='"';i++;}
else if(ch==='"'){quoted=false;}
else cell+=ch;
}else{
if(ch==='"')quoted=true;
else if(ch===','){row.push(cell);cell="";}
else if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell="";}
else if(ch==='\r'){}
else cell+=ch;
}
}
row.push(cell);rows.push(row);
return rows.filter(r=>r.some(c=>String(c||"").trim()));
}
function normalizeTransferCsvHeader(value){return clean(String(value||"")).replace(/[^a-z0-9]+/g,' ').trim();}
function isTransferCsvNumber(value){return /^-?\d+(?:[.,]\d+)?$/.test(String(value??'').trim().replace(/\./g,'').replace(',', '.'));}
function splitCollapsedTransferCsvLine(line){
const text=String(line||'').replace(/\s+/g,' ').trim();
if(!text||/^(sku|nama\s+produk|jumlah|diterima|batal|tolak|catatan)\b/i.test(text))return null;
const tokens=text.split(' ').filter(Boolean);
const skuIndex=tokens.findIndex(tok=>isSkuCandidate(tok));
if(skuIndex<0)return null;
const sku=tokens[skuIndex];
const tail=tokens.slice(skuIndex+1);
const numericIndexes=[];
for(let i=0;i<tail.length;i++)if(isTransferCsvNumber(tail[i]))numericIndexes.push(i);
if(!numericIndexes.length)return [sku,tail.join(' '),'','','','',''];
let qtyIndex=numericIndexes[0];
if(numericIndexes.length>=4){
const consecutiveStart=numericIndexes.find((idx,pos)=>numericIndexes[pos+1]===idx+1&&numericIndexes[pos+2]===idx+2&&numericIndexes[pos+3]===idx+3);
if(consecutiveStart!==undefined)qtyIndex=consecutiveStart;
}
const namaProduk=tail.slice(0,qtyIndex).join(' ').trim();
const qty=tail[qtyIndex]||'';
const diterima=tail[qtyIndex+1]||'';
const batal=tail[qtyIndex+2]||'';
const tolak=tail[qtyIndex+3]||'';
const catatan=tail.slice(qtyIndex+4).join(' ').trim();
return [sku,namaProduk,qty,diterima,batal,tolak,catatan];
}
function repairTransferCsvRow(row){
const cells=(row||[]).map(c=>String(c||'').trim());
const nonEmpty=cells.filter(Boolean);
if(nonEmpty.length!==1)return null;
return splitCollapsedTransferCsvLine(nonEmpty[0]);
}
function isTransferNoteText(value){return /\b(RUSAK|MATI|PATAH|TIDAK|NYALA|KOTOR|MACET|PECAH|HILANG|SOBEK|RETAK)\b/i.test(String(value||''));}
function splitQtyAndNoteFromText(value){
const text=String(value||'').replace(/\s+/g,' ').trim();
const match=text.match(/^(.*?)(\d+)\s+((?:RUSAK|MATI|PATAH|TIDAK|NYALA|KOTOR|MACET|PECAH|HILANG|SOBEK|RETAK)\b.*)$/i);
if(!match)return null;
return {prefix:match[1].trim(),qty:match[2],note:match[3].trim()};
}
function appendTransferText(base,value){const text=String(value||'').replace(/\s+/g,' ').trim();return text?`${String(base||'').trim()} ${text}`.trim():String(base||'').trim();}
function cleanTransferFooterText(value){return String(value||'').replace(/\b(?:Disiapkan|Dikirimkan|Diterima)\s+Oleh\b.*$/i,'').replace(/\s+/g,' ').trim();}
function isTransferFooterText(value){return /\b(?:Disiapkan|Dikirimkan|Diterima)\s+Oleh\b/i.test(String(value||''));}
function isTransferHeaderLikeLine(line){return /\b(SKU|Nama\s+Produk|Nama\s+Barang|Jumlah|Qty|Diterima|Batal|Tolak|Catatan)\b/i.test(String(line||''));}
function hasTransferQtyValue(split){return split&&String(split[2]||'').trim()&&isTransferCsvNumber(split[2]);}
function findTransferTextTableStart(textRows){
const rows=textRows||[];
for(let i=0;i<Math.min(rows.length,90);i++){
const combined=rows.slice(i,i+4).join(' ');
if(/\bSKU\b/i.test(combined)&&/(Nama\s+Produk|Nama\s+Barang|Produk|Description)/i.test(combined)&&/(Jumlah|Qty|Diterima|Batal|Tolak)/i.test(combined))return i;
}
const firstData=rows.findIndex(row=>hasTransferQtyValue(splitCollapsedTransferCsvLine(row)));
return firstData>0?firstData-1:firstData;
}
function textRowsToTransferCsvRows(textRows){
const startIdx=findTransferTextTableStart(textRows);
if(startIdx<0)return [];
const csvRows=[['SKU','Nama Produk','Jumlah','Diterima','Batal','Tolak','Catatan']];
let foundData=false;
for(let i=startIdx+1;i<textRows.length;i++){
const line=String(textRows[i]||'').replace(/\s+/g,' ').trim();
if(!line)continue;
if(foundData&&/^(grand\s+total|total|status\s+transfer|nomor\s+referensi|perkiraan\s+tanggal)\b/i.test(line))break;
const split=splitCollapsedTransferCsvLine(line);
if(split&&hasTransferQtyValue(split)){csvRows.push(split);foundData=true;continue;}
if(!foundData&&isTransferHeaderLikeLine(line))continue;
if(foundData&&split){csvRows.push(split);continue;}
if(foundData)csvRows.push([line,'','','','','','']);
}
return csvRows.length>1?csvRows:[];
}
function mapTransferCsvDataRow(row,map){
let cells=row||[];
let rowMap=map;
const isStructured=Array.isArray(cells)&&cells.length>1;
const rowText=cells.map(c=>String(c||'').trim()).filter(Boolean).join(' ');
const repaired=!isStructured?repairTransferCsvRow(cells):null;
if(repaired){cells=repaired;rowMap={sku:0,namaProduk:1,qty:2,diterima:3,batal:4,tolak:5,catatan:6};}
let sku=String(cells[rowMap.sku]||'').trim();
let namaProduk=String(rowMap.namaProduk!==undefined?cells[rowMap.namaProduk]||'':'').trim();
let qtyRaw=String(rowMap.qty!==undefined?cells[rowMap.qty]||'':'').trim().replace(/\./g,'').replace(',', '.');
let diterima=String(rowMap.diterima!==undefined?cells[rowMap.diterima]||'':'').trim();
let batal=String(rowMap.batal!==undefined?cells[rowMap.batal]||'':'').trim();
let tolak=String(rowMap.tolak!==undefined?cells[rowMap.tolak]||'':'').trim();
let catatan=String(rowMap.catatan!==undefined?cells[rowMap.catatan]||'':'').trim();
if(!isStructured&&!repaired&&(!sku||!qtyRaw||Number.isNaN(Number(qtyRaw)))){
const split=splitCollapsedTransferCsvLine(rowText);
if(split){
cells=split;sku=split[0];namaProduk=split[1];qtyRaw=String(split[2]||'').replace(/\./g,'').replace(',', '.');diterima=split[3];batal=split[4];tolak=split[5];catatan=split[6];
}
}
const catatanQty=splitQtyAndNoteFromText(catatan);
if(catatanQty&&(!qtyRaw||Number.isNaN(Number(qtyRaw))||Number(qtyRaw)>99)){
namaProduk=appendTransferText(namaProduk,catatanQty.prefix);
qtyRaw=catatanQty.qty;
catatan=catatanQty.note;
}
const mid=[{field:'qty',value:qtyRaw},{field:'diterima',value:diterima},{field:'batal',value:batal},{field:'tolak',value:tolak}];
if(!qtyRaw||Number.isNaN(Number(qtyRaw))){
let qtyIdx=-1;
for(let i=mid.length-1;i>=0;i--){if(isTransferCsvNumber(mid[i].value)){qtyIdx=i;break;}}
if(qtyIdx>=0){
qtyRaw=String(mid[qtyIdx].value).replace(/\./g,'').replace(',', '.');
for(let i=0;i<mid.length;i++){
if(i===qtyIdx)continue;
const value=mid[i].value;
if(!value)continue;
if(i<qtyIdx)namaProduk=appendTransferText(namaProduk,value);
else if(isTransferNoteText(value))catatan=appendTransferText(catatan,value);
else namaProduk=appendTransferText(namaProduk,value);
}
diterima='';batal='';tolak='';
}
}else{
for(const part of [diterima,batal,tolak]){
if(!part)continue;
if(isTransferNoteText(part))catatan=appendTransferText(catatan,part);
else namaProduk=appendTransferText(namaProduk,part);
}
diterima='';batal='';tolak='';
}
namaProduk=cleanTransferFooterText(namaProduk);
catatan=cleanTransferFooterText(catatan);
const qty=Number(qtyRaw);
const reasons=[];
if(!sku)reasons.push('SKU kosong');
if(!qtyRaw||Number.isNaN(qty))reasons.push('Jumlah/Qty bukan angka');
return {item:{sku,namaProduk,qty,diterima,batal,tolak,catatan},row:cells,reason:reasons.join(', ')};
}
function detectTransferCsvColumnMap(headers){
const aliases={
sku:['sku','kode sku','kode barang','item code'],
namaProduk:['nama produk','nama barang','produk','nama','item','description','item name'],
qty:['jumlah','qty','quantity','kuantitas'],
diterima:['diterima','received'],
batal:['batal','cancel','cancelled'],
tolak:['tolak','ditolak','reject','rejected'],
catatan:['catatan','note','notes','keterangan']
};
const normalized=(headers||[]).map(normalizeTransferCsvHeader);
const map={};
const detected=[];
for(const [field,names] of Object.entries(aliases)){
const idx=normalized.findIndex(h=>names.some(name=>h===name||h.includes(name)));
if(idx>=0){map[field]=idx;detected.push(`${headers[idx]||`Kolom ${idx+1}`} → ${field}`);}
}
return {map,detected,normalized};
}
function findTransferCsvHeaderIndex(rows){
let best={idx:-1,score:0,map:{},detected:[]};
(rows||[]).slice(0,40).forEach((row,idx)=>{
const hit=detectTransferCsvColumnMap(row||[]);
const score=(hit.map.sku!==undefined?3:0)+(hit.map.qty!==undefined?3:0)+(hit.map.namaProduk!==undefined?2:0)+Object.keys(hit.map).length;
if(score>best.score)best={idx,score,map:hit.map,detected:hit.detected};
});
return best.score>=4?best:{idx:-1,score:0,map:{},detected:[]};
}
function parseTransferCsvRows(csvRows){
const headerHit=findTransferCsvHeaderIndex(csvRows);
const warnings=[];
const failedRows=[];
if(headerHit.idx<0){
warnings.push('Format tabel PDF tidak cocok. Periksa file atau edit preview sebelum import.');
return {headerIndex:-1,headers:[],items:[],warnings,failedRows,detectedColumns:[]};
}
const headers=csvRows[headerHit.idx]||[];
const {map,detected}=detectTransferCsvColumnMap(headers);
if(map.sku===undefined)warnings.push('Kolom SKU tidak terdeteksi.');
if(map.qty===undefined)warnings.push('Kolom Jumlah/Qty tidak terdeteksi.');
[['namaProduk','Nama Produk'],['diterima','Diterima'],['batal','Batal'],['tolak','Tolak'],['catatan','Catatan']].forEach(([field,label])=>{if(map[field]===undefined)warnings.push(`Kolom ${label} tidak terdeteksi; nilai akan kosong.`);});
const items=[];
for(let r=headerHit.idx+1;r<csvRows.length;r++){
let row=csvRows[r]||[];
const rowText=row.map(c=>String(c||'').trim()).filter(Boolean).join(' ');
if(!rowText)continue;
if(/^(grand\s+total|total|status\s+transfer|nomor\s+referensi)\b/i.test(rowText))break;
const mapped=mapTransferCsvDataRow(row,map);
if(mapped.reason){failedRows.push({rowNumber:r+1,row:mapped.row,reason:mapped.reason});continue;}
items.push(mapped.item);
}
if(!items.length)warnings.push('Tidak ada row valid dari CSV. Import diblokir sampai minimal ada satu row valid.');
return {headerIndex:headerHit.idx,headers,items,warnings,failedRows,detectedColumns:detected};
}
function getPdfItemX(item){return Number(item?.transform?.[4]||0);}
function getPdfItemY(item){return Number(item?.transform?.[5]||0);}
function groupPdfItemsByRows(items){
const sorted=(items||[]).filter(it=>String(it?.str||'').trim()).sort((a,b)=>getPdfItemY(b)-getPdfItemY(a)||getPdfItemX(a)-getPdfItemX(b));
const rows=[];
for(const item of sorted){
const y=getPdfItemY(item);
let row=rows.find(r=>Math.abs(r.y-y)<=3);
if(!row){row={y,items:[]};rows.push(row);}
row.items.push(item);
}
rows.forEach(r=>r.items.sort((a,b)=>getPdfItemX(a)-getPdfItemX(b)));
return rows;
}
function findPdfHeaderAnchor(flat,field){
const byRaw=pattern=>flat.find(entry=>pattern.test(entry.raw));
const byNorm=pattern=>flat.find(entry=>pattern.test(entry.norm));
if(field==='no')return byRaw(/^#$/)||byNorm(/^(no|nomor)$/);
if(field==='namaProduk')return byNorm(/produk|nama\s+produk|nama\s+barang|description/);
if(field==='sku')return byNorm(/kode\s+barang|sku|kode\s+sku|item\s+code/);
if(field==='qty')return byNorm(/^(jumlah|qty|quantity|kuantitas)$/)||byNorm(/jumlah|qty|quantity|kuantitas/);
if(field==='diterima')return byNorm(/diterima|received/);
if(field==='batal')return byNorm(/batal|cancel/);
if(field==='tolak')return byNorm(/tolak|reject/);
if(field==='catatan')return byNorm(/catatan|note|keterangan/);
return null;
}
function detectPdfTableColumns(pdfRows){
const fields=['no','namaProduk','sku','qty','diterima','batal','tolak','catatan'];
const labels={no:'#',namaProduk:'Nama Produk',sku:'SKU',qty:'Jumlah',diterima:'Diterima',batal:'Batal',tolak:'Tolak',catatan:'Catatan'};
for(let ri=0;ri<Math.min(pdfRows.length,120);ri++){
const windowRows=pdfRows.slice(ri,ri+5);
const combined=normalizeTransferCsvHeader(windowRows.map(row=>row.items.map(it=>it.str).join(' ')).join(' '));
const hasProduct=/produk|nama\s+produk|nama\s+barang|description/.test(combined);
const hasSku=/sku|kode\s+barang|kode\s+sku|item\s+code/.test(combined);
const hasQty=/jumlah|qty|quantity|kuantitas/.test(combined);
if(!(hasProduct&&hasSku&&hasQty))continue;
const flat=[];
windowRows.forEach((row,offset)=>row.items.forEach(it=>flat.push({it,rowIndex:ri+offset,raw:String(it.str||'').trim(),norm:normalizeTransferCsvHeader(it.str),x:getPdfItemX(it)})));
const anchors=[];
for(const field of fields){
const found=findPdfHeaderAnchor(flat,field);
if(found)anchors.push({field,label:labels[field],x:found.x,rowIndex:found.rowIndex});
}
if(anchors.some(a=>a.field==='namaProduk')&&anchors.some(a=>a.field==='sku')&&anchors.some(a=>a.field==='qty')){
anchors.sort((a,b)=>a.x-b.x);
return {headerRowIndex:Math.max(...anchors.map(a=>a.rowIndex)),columns:anchors};
}
}
return {headerRowIndex:-1,columns:[]};
}
function appendPdfCell(target,field,value){
const text=String(value||'').replace(/\s+/g,' ').trim();
if(!text)return;
target[field]=target[field]?`${target[field]} ${text}`:text;
}
function pdfRowsToCsvRows(pdfRows){
const detected=detectPdfTableColumns(pdfRows);
if(detected.headerRowIndex<0)return [];
const columns=detected.columns;
const boundaries=columns.map((col,idx)=>idx===0?-Infinity:(columns[idx-1].x+col.x)/2).concat([Infinity]);
const outputFields=['sku','namaProduk','qty','diterima','batal','tolak','catatan'];
const outputHeaders=['SKU','Nama Produk','Jumlah','Diterima','Batal','Tolak','Catatan'];
const getRowCells=(row)=>{
const rowCells={};
for(const item of row.items){
const text=String(item.str||'').trim();
if(!text)continue;
const x=getPdfItemX(item);
let ci=0;
for(let b=0;b<columns.length;b++){if(x>=boundaries[b]&&x<boundaries[b+1]){ci=b;break;}}
const field=columns[ci]?.field;
if(field)appendPdfCell(rowCells,field,text);
}
return rowCells;
};
const isIgnoredRow=(rowText)=>/^(transfer\s*#|dari\b|kepada\b|nomor\s+referensi|tanggal\s+dibuat|perkiraan\s+tanggal|status\s+transfer)/i.test(rowText)||isTransferFooterText(rowText)||isTransferHeaderLikeLine(rowText)&&/(kode\s+barang|sku|jumlah|qty)/i.test(rowText);
const isSummaryQtyOnlyRow=(rowCells)=>isTransferCsvNumber(rowCells.qty)&&!String(rowCells.no||'').trim()&&!String(rowCells.sku||'').trim()&&!String(rowCells.namaProduk||'').trim()&&!String(rowCells.diterima||'').trim()&&!String(rowCells.batal||'').trim()&&!String(rowCells.tolak||'').trim()&&!String(rowCells.catatan||'').trim();
const skuRowIndexes=[];
for(let ri=detected.headerRowIndex+1;ri<pdfRows.length;ri++){
const row=pdfRows[ri];
const rowText=row.items.map(it=>it.str).join(' ').replace(/\s+/g,' ').trim();
if(!rowText||isIgnoredRow(rowText))continue;
if(/^(grand\s+total|total)\b/i.test(rowText))break;
const rowCells=getRowCells(row);
const sku=String(rowCells.sku||'').trim();
if(sku&&isSkuCandidate(sku))skuRowIndexes.push(ri);
}
const records=[];
for(let si=0;si<skuRowIndexes.length;si++){
const start=skuRowIndexes[si];
const end=skuRowIndexes[si+1]||pdfRows.length;
const record={};
for(let ri=start;ri<end;ri++){
const row=pdfRows[ri];
const rowText=row.items.map(it=>it.str).join(' ').replace(/\s+/g,' ').trim();
if(!rowText||isIgnoredRow(rowText))continue;
if(ri>start&&/^(grand\s+total|total)\b/i.test(rowText))break;
const rowCells=getRowCells(row);
if(ri>start&&isSummaryQtyOnlyRow(rowCells))break;
if(ri===start){
appendPdfCell(record,'sku',rowCells.sku);
appendPdfCell(record,'namaProduk',rowCells.namaProduk);
if(isTransferCsvNumber(rowCells.qty))appendPdfCell(record,'qty',rowCells.qty);else appendPdfCell(record,'namaProduk',rowCells.qty);
appendPdfCell(record,'diterima',rowCells.diterima);
appendPdfCell(record,'batal',rowCells.batal);
appendPdfCell(record,'tolak',rowCells.tolak);
appendPdfCell(record,'catatan',rowCells.catatan);
continue;
}
appendPdfCell(record,'namaProduk',rowCells.namaProduk);
if(rowCells.qty){
if(!record.qty&&isTransferCsvNumber(rowCells.qty))appendPdfCell(record,'qty',rowCells.qty);
else appendPdfCell(record,'namaProduk',rowCells.qty);
}
for(const field of ['diterima','batal','tolak']){
const value=String(rowCells[field]||'').trim();
if(!value)continue;
if(isTransferCsvNumber(value)&&!String(record[field]||'').trim())appendPdfCell(record,field,value);
else appendPdfCell(record,'namaProduk',value);
}
appendPdfCell(record,'catatan',rowCells.catatan);
}
if(outputFields.some(field=>String(record[field]||'').trim()))records.push(record);
}
const csvRows=[outputHeaders];
for(const record of records){
const row=outputFields.map(field=>String(record[field]||'').trim());
if(row.some(Boolean))csvRows.push(row);
}
return csvRows.length>1?csvRows:[];
}
function formatPdfTransferFileSize(size){
const n=Number(size)||0;
if(!n)return "-";
if(n<1024*1024)return `${Math.max(1,Math.round(n/1024))} KB`;
return `${(n/(1024*1024)).toFixed(2)} MB`;
}
function setPdfTransferSelectedFile(file){
if(!file)return;
if(!/\.pdf$/i.test(file.name||"")&&file.type!=="application/pdf"){toast('File harus PDF','error');return;}
PDF_TRANSFER_STATE.selectedFile=file;
PDF_TRANSFER_STATE.lastFileName=file.name||'';
PDF_TRANSFER_STATE.warnings=[];
renderImportPdfTransferPage();
}
async function loadImportPdfConfiguration(){
if(PDF_TRANSFER_STATE.configLoaded)return;
try{const res=await fetch('/api/import-pdf-transfer');const out=await res.json();PDF_TRANSFER_STATE.configAvailable=!!(res.ok&&out?.success&&out?.configured);PDF_TRANSFER_STATE.configError=PDF_TRANSFER_STATE.configAvailable?'':(out?.message||'Spreadsheet Import PDF belum dikonfigurasi.');}catch(err){PDF_TRANSFER_STATE.configAvailable=false;PDF_TRANSFER_STATE.configError=err?.message||'Spreadsheet Import PDF belum dikonfigurasi.';}finally{PDF_TRANSFER_STATE.configLoaded=true;renderImportPdfTransferPage();}
}
function validatePdfTransferNumber(value){const name=String(value||'').trim();if(!name)return {valid:false,message:'Nomor Transfer belum tersedia.'};if(name.length>100)return {valid:false,message:'Nomor Transfer maksimal 100 karakter untuk nama sheet.'};if(/[\\/:?*\[\]]/.test(name))return {valid:false,message:'Nomor Transfer mengandung karakter yang tidak diizinkan Google Sheets: \\ / : ? * [ ]'};return {valid:true,name};}
function renderImportPdfTransferPage(){
const root=document.getElementById("importPdfTransferApp");if(!root)return;
if(!PDF_TRANSFER_STATE.configLoaded)queueMicrotask(loadImportPdfConfiguration);
const items=PDF_TRANSFER_STATE.items||[],totalQty=items.reduce((n,r)=>n+(Number(r.qty)||0),0),file=PDF_TRANSFER_STATE.selectedFile,fileName=file?.name||PDF_TRANSFER_STATE.lastFileName||'',fileMeta=file?`${formatPdfTransferFileSize(file.size)} • PDF`:fileName?'Siap diproses':'Belum ada file';
const transferCheck=validatePdfTransferNumber(PDF_TRANSFER_STATE.header?.nomorTransfer),transferNumber=transferCheck.valid?transferCheck.name:'';
const statusText=PDF_TRANSFER_STATE.isParsing?'Membaca PDF dan menyiapkan preview...':PDF_TRANSFER_STATE.isImporting?'Membuat sheet baru dan mengimport data...':items.length?'Preview siap diedit sebelum import':'Upload PDF transfer untuk mulai parsing.';
const canImport=!PDF_TRANSFER_STATE.isImporting&&items.length>0&&transferCheck.valid&&PDF_TRANSFER_STATE.configAvailable;
const result=PDF_TRANSFER_STATE.importResult;
root.innerHTML=`<div class='pdf-import-shell'><section class='pdf-upload-card'><div class='pdf-upload-head'><div><h4>Upload Dokumen Transfer</h4><p>Upload file PDF transfer, sistem akan membaca tabel dan menyiapkan preview yang bisa diedit sebelum import.</p></div><span class='pdf-status-pill ${items.length?'ready':PDF_TRANSFER_STATE.isParsing?'loading':''}'>${PDF_TRANSFER_STATE.isParsing?'Parsing':items.length?'Preview siap':'Menunggu PDF'}</span></div><div class='pdf-upload-grid'><label class='pdf-dropzone' id='pdfTransferDropzone' for='pdfTransferFile'><input id='pdfTransferFile' type='file' accept='.pdf,application/pdf' hidden/><span class='pdf-drop-icon'>PDF</span><strong>${fileName?esc(fileName):'Pilih atau drag PDF Transfer'}</strong><small>${esc(fileMeta)}</small><em>Klik area ini untuk memilih file PDF</em></label><div class='pdf-upload-side'><div class='pdf-flow-steps'><span class='active'>1 Upload</span><span class='${items.length?'active':''}'>2 Preview</span><span class='${result?'active':''}'>3 Import</span></div><div class='pdf-action-grid'><button id='pdfTransferParseBtn' class='btn-primary' ${PDF_TRANSFER_STATE.isParsing||!fileName?'disabled':''}>${PDF_TRANSFER_STATE.isParsing?'Memproses...':'Parse PDF'}</button><button id='pdfTransferImportBtn' class='btn-primary' ${!canImport?'disabled':''}>${PDF_TRANSFER_STATE.isImporting?'Importing...':'Import Data'}</button><button id='pdfTransferResetBtn' class='btn-ghost'>Reset</button></div><p class='pdf-helper-text'>${esc(statusText)}</p></div></div></section>${result?`<section class='card pdf-section-card'><div class='state'><strong>Import berhasil.</strong><p>Sheet: ${esc(result.sheetName)} · SKU: ${result.importedRows} · Total Qty: ${result.totalQty}</p><div class='row'>${result.sheetUrl?`<a class='btn-primary' href='${esc(result.sheetUrl)}' target='_blank' rel='noopener'>Lihat Sheet</a>`:''}<button id='pdfTransferNewBtn' class='btn-ghost'>Import PDF Baru</button></div></div></section>`:''}<section class='pdf-summary-grid'><div class='pdf-summary-card'><span>Total SKU</span><strong>${items.length}</strong></div><div class='pdf-summary-card'><span>Total Qty</span><strong>${totalQty}</strong></div><div class='pdf-summary-card'><span>File</span><strong>${fileName?esc(fileName):'-'}</strong></div>${transferNumber?`<div class='pdf-summary-card'><span>Sheet Baru</span><strong>${esc(transferNumber)}</strong></div>`:''}</section><section class='card pdf-section-card'><div class='pdf-section-title'><div><h4>Header Transfer</h4><p>Nomor Transfer menentukan nama sheet baru dan dapat diperbaiki sebelum import.</p></div></div><div class='grid dashboard pdf-header-grid'>${[['Nomor Transfer','nomorTransfer'],['Dari','dari'],['Kepada','kepada'],['Nomor Referensi','nomorReferensi']].map(([label,key])=>`<label>${label}<input data-pdf-header='${key}' class='search-lg' value='${esc(PDF_TRANSFER_STATE.header?.[key]||'')}'/>${key==='nomorTransfer'?`<small>${transferCheck.valid?`Sheet akan dibuat sebagai: ${esc(transferCheck.name)} — dibuat otomatis saat import`:esc(transferCheck.message)}</small>`:''}</label>`).join('')}</div>${PDF_TRANSFER_STATE.configError?`<div class='state pdf-warning'>${esc(PDF_TRANSFER_STATE.configError)}</div>`:''}</section>${PDF_TRANSFER_STATE.duplicate?`<section class='card pdf-section-card'><div class='state pdf-warning'><strong>Sheet ${esc(PDF_TRANSFER_STATE.duplicate.sheetName)} sudah tersedia.</strong><p>Transfer ${esc(PDF_TRANSFER_STATE.duplicate.sheetName)} sudah pernah dibuat. Data existing tidak diubah.</p><div class='row'><button id='pdfDuplicateCancel' class='btn-ghost'>Batalkan</button>${PDF_TRANSFER_STATE.duplicate.sheetUrl?`<a class='btn-primary' href='${esc(PDF_TRANSFER_STATE.duplicate.sheetUrl)}' target='_blank' rel='noopener'>Buka Sheet Existing</a>`:''}</div></div></section>`:''}<section class='card pdf-section-card'><div class='pdf-section-title'><div><h4>Preview Item</h4><p>Double click sel untuk mengedit data sebelum import.</p></div><span>${items.length} SKU • Qty ${totalQty}</span></div><div class='table-wrap pdf-preview-table'><table><thead><tr><th>SKU</th><th>Nama Produk</th><th>Jumlah</th><th>Diterima</th><th>Batal</th><th>Tolak</th><th>Catatan</th></tr></thead><tbody>${items.map((it,idx)=>`<tr>${['sku','namaProduk','qty','diterima','batal','tolak','catatan'].map(k=>`<td contenteditable='true' data-pdf-item='${idx}' data-field='${k}'>${esc(String(it[k]??''))}</td>`).join('')}</tr>`).join('')||"<tr><td colspan='7'><div class='state'>Belum ada item. Upload dan parse PDF terlebih dahulu.</div></td></tr>"}</tbody></table></div>${PDF_TRANSFER_STATE.warnings.length?`<div class='state pdf-warning'>Warning: ${PDF_TRANSFER_STATE.warnings.map(esc).join(' | ')}</div>`:''}</section></div>`;
document.getElementById('pdfTransferFile')?.addEventListener('change',e=>setPdfTransferSelectedFile(e.target.files?.[0]));const dropzone=document.getElementById('pdfTransferDropzone');dropzone?.addEventListener('dragover',e=>{e.preventDefault();dropzone.classList.add('dragover');});dropzone?.addEventListener('dragleave',()=>dropzone.classList.remove('dragover'));dropzone?.addEventListener('drop',e=>{e.preventDefault();dropzone.classList.remove('dragover');setPdfTransferSelectedFile(e.dataTransfer?.files?.[0]);});document.getElementById('pdfTransferParseBtn')?.addEventListener('click',parsePdfTransferFile);document.getElementById('pdfTransferImportBtn')?.addEventListener('click',importPdfTransferData);document.getElementById('pdfDuplicateCancel')?.addEventListener('click',()=>{PDF_TRANSFER_STATE.duplicate=null;renderImportPdfTransferPage();});const reset=()=>{Object.assign(PDF_TRANSFER_STATE,{header:{},items:[],warnings:[],debugRows:[],rawText:'',csvText:'',csvRows:[],detectedColumns:[],failedRows:[],logs:[],isParsing:false,isImporting:false,importResult:null,duplicate:null,lastFileName:'',selectedFile:null});renderImportPdfTransferPage();};document.getElementById('pdfTransferResetBtn')?.addEventListener('click',reset);document.getElementById('pdfTransferNewBtn')?.addEventListener('click',reset);root.querySelectorAll('[data-pdf-header]').forEach(el=>el.addEventListener('input',e=>{PDF_TRANSFER_STATE.header[e.target.dataset.pdfHeader]=e.target.value;PDF_TRANSFER_STATE.importResult=null;PDF_TRANSFER_STATE.duplicate=null;if(e.target.dataset.pdfHeader==='nomorTransfer')renderImportPdfTransferPage();}));root.querySelectorAll('[data-pdf-item]').forEach(el=>el.addEventListener('input',e=>{const idx=Number(e.target.dataset.pdfItem),key=e.target.dataset.field;PDF_TRANSFER_STATE.items[idx][key]=e.target.textContent;}));
}
async function parsePdfTransferFile(){
const file=PDF_TRANSFER_STATE.selectedFile||document.getElementById('pdfTransferFile')?.files?.[0];if(!file)return toast('Pilih file PDF dulu','error');
PDF_TRANSFER_STATE.selectedFile=file;PDF_TRANSFER_STATE.isParsing=true;PDF_TRANSFER_STATE.logs=[];PDF_TRANSFER_STATE.warnings=[];PDF_TRANSFER_STATE.items=[];PDF_TRANSFER_STATE.failedRows=[];PDF_TRANSFER_STATE.detectedColumns=[];PDF_TRANSFER_STATE.csvRows=[];PDF_TRANSFER_STATE.csvText='';PDF_TRANSFER_STATE.debugRows=[];PDF_TRANSFER_STATE.lastFileName=file.name||'';renderImportPdfTransferPage();
try{
const parsed=await readTransferPdf(file),{textRows,csvRows}=parsed;
PDF_TRANSFER_STATE.logs.push(`PDF page count: ${parsed.pageCount}`,`Total text items PDF: ${parsed.textItemCount}`);
PDF_TRANSFER_STATE.debugRows=textRows.slice(0,80);
PDF_TRANSFER_STATE.csvRows=csvRows;PDF_TRANSFER_STATE.csvText=rowsToCsv(csvRows);PDF_TRANSFER_STATE.rawText=PDF_TRANSFER_STATE.csvText;
PDF_TRANSFER_STATE.logs.push(`Total row CSV: ${csvRows.length}`);
const header={};const findVal=(label)=>{const rx=new RegExp(`(?:${label})\\s*[:\\-]?\\s*(.+)$`,'i');const hit=textRows.find(r=>rx.test(r));return hit?(hit.match(rx)?.[1]||'').trim():''};
const topRows=textRows.slice(0,12);const transferTop=topRows.find(r=>/transfer(?:\s+number)?\s*[:#-]?\s*#?t-\d+/i.test(r))||"";
header.nomorTransfer=(transferTop.match(/(#?T-\d+)/i)?.[1]||findVal('Nomor Transfer|No Transfer').match(/#?T-\d+/i)?.[0]||'').trim();
header.dari=cleanupTransferHeaderValue(findVal('Dari'));
header.kepada=cleanupTransferHeaderValue(findVal('Kepada'));
header.nomorReferensi=findVal('Nomor Referensi|No Referensi|Reference');
PDF_TRANSFER_STATE.header=header;
PDF_TRANSFER_STATE.items=parsed.items;
PDF_TRANSFER_STATE.warnings=parsed.warnings;
PDF_TRANSFER_STATE.failedRows=parsed.failedRows;
PDF_TRANSFER_STATE.detectedColumns=parsed.detectedColumns;
PDF_TRANSFER_STATE.logs.push(`Kolom yang terdeteksi: ${parsed.detectedColumns.join(' | ')||'-'}`);
PDF_TRANSFER_STATE.logs.push(`Parsed row valid: ${parsed.items.length}`);
PDF_TRANSFER_STATE.logs.push(`Row gagal mapping + alasan: ${parsed.failedRows.length}`);
if(!parsed.items.length)PDF_TRANSFER_STATE.logs.push(`Sample PDF rows untuk debug: ${textRows.slice(0,20).join(' || ')||'-'}`);
if(parsed.items.length)toast('CSV berhasil dibaca dan preview siap diedit','success');
else toast('CSV terbaca, tapi belum ada row valid','error');
}catch(err){PDF_TRANSFER_STATE.logs.push(`ERROR: ${err.message||err}`);toast('Gagal convert PDF ke CSV','error');}
finally{PDF_TRANSFER_STATE.isParsing=false;renderImportPdfTransferPage();}
}
function getValidatedPdfTransferRowsForImport(){
const failed=[];
const valid=[];
(PDF_TRANSFER_STATE.items||[]).forEach((row,idx)=>{
const sku=String(row.sku||'').trim();
const qty=Number(String(row.qty??'').trim().replace(/\./g,'').replace(',', '.'));
const reasons=[];
if(!sku)reasons.push('SKU kosong');
if(String(row.qty??'').trim()===''||Number.isNaN(qty))reasons.push('Jumlah/Qty bukan angka');
if(reasons.length)failed.push({rowNumber:idx+1,row:Object.values(row),reason:reasons.join(', ')});
else valid.push({...row,sku,qty});
});
return {valid,failed};
}
async function importPdfTransferData(){if(PDF_TRANSFER_STATE.isImporting)return;const transferCheck=validatePdfTransferNumber(PDF_TRANSFER_STATE.header?.nomorTransfer);if(!transferCheck.valid){toast(transferCheck.message,'error');return;}const {valid,failed}=getValidatedPdfTransferRowsForImport();if(failed.length){PDF_TRANSFER_STATE.failedRows=failed;PDF_TRANSFER_STATE.warnings=[`Masih ada ${failed.length} row preview gagal validasi. Perbaiki sebelum import.`];renderImportPdfTransferPage();toast('Perbaiki row yang gagal validasi sebelum import','error');return;}if(!valid.length){toast('Tidak ada row CSV valid untuk import','error');return;}if(!PDF_TRANSFER_STATE.configAvailable){toast('Spreadsheet Import PDF belum dikonfigurasi.','error');return;}PDF_TRANSFER_STATE.isImporting=true;PDF_TRANSFER_STATE.duplicate=null;renderImportPdfTransferPage();
try{const header=PDF_TRANSFER_STATE.header;const res=await fetch('/api/import-pdf-transfer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({transferNumber:transferCheck.name,header:{from:header.dari||'',to:header.kepada||'',referenceNumber:header.nomorReferensi||''},rows:valid})});const out=await res.json();if(res.status===409&&out?.code==='TRANSFER_ALREADY_EXISTS'){PDF_TRANSFER_STATE.duplicate=out;toast(out.message,'error');return;}if(!res.ok||!out?.success)throw new Error(out?.message||'Gagal import');PDF_TRANSFER_STATE.importResult=out;toast('Import berhasil.','success');logActivitySafe({action:'IMPORT',module:'Import PDF Transfer',detail:`Import PDF Transfer ${out.sheetName} berhasil membuat sheet baru dan mengimport ${out.importedRows} SKU.`,status:'SUCCESS',metadata:{transferNumber:out.sheetName,sheetName:out.sheetName,rowCount:out.importedRows,totalQty:out.totalQty,result:'SUCCESS'}});
}catch(err){toast(err.message||'Sheet berhasil diproses tetapi data gagal diimport.','error');}finally{PDF_TRANSFER_STATE.isImporting=false;renderImportPdfTransferPage();}
}
function activityMeta(row){const m=row?.metadata&&typeof row.metadata==='object'?{...row.metadata}:{};for(const k of ['details'])if(typeof m[k]==='string'){try{m[k]=JSON.parse(m[k]);}catch{}}return m;}
async function fetchActivityLogs(){await globalThis.__clientEvents?.flush();const f=ACTIVITY_LOG_STATE.filters,qs=new URLSearchParams({limit:String(ACTIVITY_LOG_STATE.pageSize),offset:String((ACTIVITY_LOG_STATE.page-1)*ACTIVITY_LOG_STATE.pageSize)});for(const [k,v] of Object.entries(f)){if(v)qs.set(k==='user'?(v.startsWith('id:')?'user_id':'user_name'):k,k==='user'&&v.startsWith('id:')?v.slice(3):v);}const headers=await getActivityLogAccessHeaders();const res=await fetch(`${ACTIVITY_LOG_STATE.view==='all'?'/api/activity-feed':ACTIVITY_LOG_STATE.view==='history'?'/api/activity-log':'/api/operations'}?${qs}`,{headers,cache:'no-store',signal:AbortSignal.timeout(20000)});const data=await res.json();if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal memuat log');const rows=Array.isArray(data.data)?data.data.map(row=>ACTIVITY_LOG_STATE.view==='history'?{...row,metadata:{...(row.metadata||{}),verified:false}}:row):[];rows.total=Number.isInteger(data.total)?data.total:null;return rows;}
function activitySyncLabel(value){return {READY:'Snapshot WMS diperbarui',WAITING:'Menunggu sinkronisasi WMS',ERROR:'Sinkronisasi perlu diperiksa',DIRECT:'Data tersimpan langsung',NOT_WRITTEN:'Belum ada penulisan terkonfirmasi',UNKNOWN:'Status sinkronisasi belum tersedia'}[value]||'';}
function activityBadge(value,kind='action'){const key=String(value||'-').toUpperCase(),labels={SUCCESS:'Berhasil',PENDING:'Sedang diproses',UNCERTAIN:'Belum terkonfirmasi',PARTIAL:'Berhasil sebagian',FAILED:'Gagal',DENIED:'Ditolak',LOGIN:'Login',AUTO_LOGIN:'Login otomatis',PAGE_VIEW:'Buka halaman',GRID_EDIT:'Edit tabel',CREATE:'Tambah data',UPDATE:'Edit data',DELETE:'Hapus data',BATCH_UPDATE:'Edit massal',REFRESH:'Muat ulang',IMPORT:'Import',EXPORT:'Export',CHECKLIST:'Checklist',UNCHECK:'Batal checklist',LOGOUT:'Logout',SESSION_EXPIRED:'Sesi berakhir'};return `<span class="activity-badge ${kind}-${key.toLowerCase().replaceAll('_','-')}" title="${esc(key)}">${esc(labels[key]||key.replaceAll('_',' '))}</span>`;}
function activityDetail(row,{full=false}={}){const m=activityMeta(row),changes=Array.isArray(m.details?.changes)?m.details.changes:[],labels={lokasi:'Lokasi',checked:'Centang',qty:'Qty',rakTujuan:'Rak tujuan',stokBulky:'Stok Bulky',stokRetail:'Stok Retail',namaBarang:'Nama barang',stokDiLokasiAwal:'Stok lokasi awal',stokAktual:'Stok aktual',__rowDeleted:'Hapus baris'},value=v=>v==null||v===''?'(kosong)':String(v);if(changes.length)return (full?changes:changes.slice(0,2)).map(c=>{const applied=c.status==='APPLIED'||!c.status&&row.status==='SUCCESS',note=applied?'':c.status==='FAILED'||['FAILED','DENIED'].includes(row.status)?'Tidak diterapkan':'Belum terkonfirmasi';return `<div class="activity-change-item">${c.sku?`<strong class="activity-change-sku">SKU ${esc(c.sku)}</strong>`:''}${c.namaBarang?`<span class="activity-change-name">${esc(c.namaBarang)}</span>`:''}<small>${esc(c.sheet||m.details?.sheet||'')}${c.rowNumber?' · Baris '+esc(c.rowNumber):''}</small><div class="activity-change"><b>${esc(labels[c.field]||c.field)}</b>: ${applied?`<del>${esc(value(c.oldValue))}</del>`:`<span>${esc(value(c.oldValue))}</span>`} <span>→</span> ${applied?`<ins>${esc(value(c.newValue))}</ins>`:`<span>${esc(value(c.newValue))}</span>`}</div>${note?`<small class="activity-change-pending">${esc(note)} · nilai tujuan yang diminta</small>`:''}</div>`;}).join('')+(!full&&changes.length>2?`<small>+${changes.length-2} perubahan lainnya · pilih Lihat</small>`:'');return `<span class="activity-detail-text">${esc(row.detail||'-')}</span>${m.verified?`<small>${m.details?.captureComplete?'Tidak ada nilai yang berubah.':'Nilai sebelum/sesudah tidak tercatat untuk aktivitas ini.'}${m.details?.sheet?' Sheet: '+esc(m.details.sheet):''}${m.details?.rows?.length?' · Baris '+esc(m.details.rows.join(', ')):''}</small>`:''}`;}
function openActivityModal(row,opener){
  const m=activityMeta(row),changes=m.details?.changes||[],action=String(row.action||'').toLowerCase().replaceAll('_','-');
  document.getElementById('activityModal')?.remove();
  const activityId=row.reference||row.id||'-',sessionId=m.sessionId||'-',entityId=m.entityId||'';
  const copyValue=(value,label)=>value&&value!=='-'?`<button class="activity-copy" type="button" data-copy="${esc(value)}" aria-label="Salin ${label}" title="Salin ${label}">⧉</button>`:'';
  document.body.insertAdjacentHTML('beforeend',`<div id="activityModal" class="activity-modal-backdrop" role="presentation"><section class="activity-modal" role="dialog" aria-modal="true" aria-labelledby="activityModalTitle" aria-describedby="activityModalDescription" tabindex="-1"><header><div><h3 id="activityModalTitle">Detail Aktivitas</h3>${activityBadge(row.action)}</div><button class="icon-btn activity-modal-close" type="button" data-close-activity aria-label="Tutup detail aktivitas">×</button></header><div class="activity-modal-body"><p id="activityModalDescription" class="activity-description action-${action}">${esc(row.detail||'-')}</p><dl><div><dt>Activity ID</dt><dd class="activity-id"><span>${esc(activityId)}</span>${copyValue(activityId,'Activity ID')}</dd></div><div><dt>Timestamp</dt><dd>${esc(formatDateTime(row.created_at))+' WIB'}</dd></div><div><dt>User / Role</dt><dd>${esc(row.user_name||'-')} <span class="activity-separator">•</span> ${esc(row.role||'-')}</dd></div><div><dt>Developer</dt><dd>${m.isDeveloper?'<span class="activity-badge developer-yes">Developer</span>':'<span class="activity-badge developer-no">Tidak</span>'}</dd></div><div><dt>Session</dt><dd class="activity-id"><span>${esc(sessionId)}</span>${copyValue(sessionId,'Session ID')}</dd></div><div><dt>Module / Page</dt><dd>${esc(row.module||'-')} <span class="activity-separator">•</span> ${esc(m.page||'-')}</dd></div><div><dt>Result</dt><dd>${activityBadge(row.status,'result')}</dd></div><div><dt>Entity</dt><dd class="activity-id"><span>${esc(m.entityType||'-')}${entityId?` · ${esc(entityId)}`:''}</span>${copyValue(entityId,'Entity ID')}</dd></div><div><dt>Source</dt><dd><span class="activity-badge activity-source">${esc(m.source||'-')}</span></dd></div></dl>${m.verified?`<section class='activity-operation-proof'><h4>Pencatatan server</h4><p>${esc(m.endpoint||'')} · HTTP ${esc(m.httpStatus??'-')} · ${esc(m.durationMs??'-')} ms</p><p>${esc(activitySyncLabel(m.syncState))}</p><p>Referensi transaksi: ${esc(m.requestReference||row.id)}</p><p>Sheet: ${esc(m.details?.sheet||'-')} · Baris: ${esc((m.details?.rows||[]).join(', ')||'-')} · Kolom: ${esc((m.details?.fields||[]).join(', ')||'-')}</p></section>`:''}${changes.length?`<section><h4>Perubahan</h4>${activityDetail(row,{full:true})}</section>`:''}${m.details?.error?`<div class="state error">${esc(m.details.error)}</div>`:''}</div></section></div>`);
  const backdrop=document.getElementById('activityModal'),closeButton=backdrop.querySelector('[data-close-activity]');
  const previousOverflow=document.body.style.overflow,previousPadding=document.body.style.paddingRight,scrollbarWidth=window.innerWidth-document.documentElement.clientWidth;
  document.body.style.overflow='hidden';if(scrollbarWidth>0)document.body.style.paddingRight=`${scrollbarWidth}px`;
  const onKeydown=e=>{if(e.key==='Escape')close();if(e.key==='Tab'){const nodes=[...backdrop.querySelectorAll('button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]')];const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}};
  const close=()=>{if(backdrop.classList.contains('is-closing'))return;backdrop.classList.add('is-closing');document.removeEventListener('keydown',onKeydown);document.body.style.overflow=previousOverflow;document.body.style.paddingRight=previousPadding;setTimeout(()=>{backdrop.remove();opener?.focus();},160);};
  backdrop.onclick=e=>{if(e.target===backdrop)close();};closeButton.onclick=close;document.addEventListener('keydown',onKeydown);
  backdrop.querySelectorAll('[data-copy]').forEach(button=>button.onclick=async()=>{try{await navigator.clipboard.writeText(button.dataset.copy);button.textContent='✓';setTimeout(()=>button.textContent='⧉',1200);}catch{}});
  requestAnimationFrame(()=>{backdrop.classList.add('is-open');closeButton.focus();});
}
let activityUserDirectory={generation:-1,users:[],loadedAt:0,promise:null};
function activityUserOptions(selected='',rows=[]){
 const users=activityUserDirectory.generation===authRequestGeneration?activityUserDirectory.users:[];
 const options=new Map(users.map(user=>['id:'+user.id,`${user.name}${user.username?' (@'+user.username+')':''}`]));
 for(const row of rows){const id=row.user_id?'id:'+row.user_id:row.user_name;if(id&&!options.has(id))options.set(id,row.user_name||'User');}
 if(selected&&!options.has(selected))options.set(selected,selected.startsWith('id:')?'User terpilih':selected);
 return '<option value="">Semua user</option>'+[...options].sort((a,b)=>a[1].localeCompare(b[1],'id')).map(([value,label])=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`).join('');
}
async function loadActivityUserDirectory(){
 const generation=authRequestGeneration;if(activityUserDirectory.generation!==generation)activityUserDirectory={generation,users:[],loadedAt:0,promise:null};
 const state=activityUserDirectory;if(state.promise||Date.now()-state.loadedAt<120000)return state.promise;
 state.promise=(async()=>{try{const headers=await getActivityLogAccessHeaders();const response=await fetch('/api/activity-users','/api/notification-settings',{headers,cache:'no-store'}),data=await response.json();if(generation!==authRequestGeneration)return;if(!response.ok||!data.success)throw Error();state.users=data.users||[];state.loadedAt=Date.now();const select=document.getElementById('alUser');if(select){const selected=select.value;select.innerHTML=activityUserOptions(selected,activityLogPageCache?.rows||[]);}}catch{const select=document.getElementById('alUser');if(generation===authRequestGeneration&&select)select.title='Daftar akun belum dimuat. Muat ulang untuk mencoba lagi.';}finally{state.promise=null;}})();return state.promise;
}
let activityLogRequestId=0,activityAutoRefreshTimer;
let activityLogPageCache=null;
async function renderActivityLogPage(){
if(!document.getElementById('activityLogApp'))return;if(!activityAutoRefreshTimer&&typeof window!=='undefined'&&typeof window.setInterval==='function')activityAutoRefreshTimer=window.setInterval(()=>{if(user&&!document.hidden&&getActivePage()==='activity-log'&&!document.getElementById('activityModal')&&!document.activeElement?.closest('.activity-filters'))void renderActivityLogPage();},15000);
const requestId=++activityLogRequestId,authGeneration=authRequestGeneration;
const cacheKey=JSON.stringify({view:ACTIVITY_LOG_STATE.view,page:ACTIVITY_LOG_STATE.page,pageSize:ACTIVITY_LOG_STATE.pageSize,filters:ACTIVITY_LOG_STATE.filters,authGeneration});
const cached=activityLogPageCache?.key===cacheKey?activityLogPageCache.rows:[];
drawActivityLogPage(cached,'',true);
if(typeof loadActivityUserDirectory==='function')void loadActivityUserDirectory();
let rows=[],error='';try{rows=await fetchActivityLogs();}catch(err){error=err?.message||'Gagal memuat aktivitas';}
if(requestId!==activityLogRequestId||authGeneration!==authRequestGeneration||getActivePage()!=='activity-log')return;
if(!error)activityLogPageCache={key:cacheKey,rows};
drawActivityLogPage(error?cached:rows,error,false);
}
function drawActivityLogPage(rows=[],err='',loading=false){const root=document.getElementById('activityLogApp');if(!root)return;const initialLoading=loading&&!rows.length;const today=rows,login=new Set(rows.map(row=>row.user_id||row.user_name).filter(Boolean)).size,crud=rows.filter(x=>/CREATE|UPDATE|EDIT|DELETE|INPUT|SUBMIT|CHECK|MOVEMENT|GRID_EDIT/.test(x.action)).length,bad=rows.filter(x=>['FAILED','DENIED','UNCERTAIN','PARTIAL'].includes(x.status)).length;const actions=[...new Set(['','CLIENT_ERROR','UI_ACTION','API_REQUEST','LOGIN','AUTO_LOGIN','PAGE_VIEW','CREATE','UPDATE','DELETE','CHECKLIST','UNCHECK','IMPORT','EXPORT','MOVEMENT','BATCH_UPDATE','UNDO','REDO','REFRESH','LOGOUT','SESSION_EXPIRED','SEARCH','GRID_EDIT','SUBMIT_MOVEMENT','EDIT_MOVEMENT','DELETE_MOVEMENT','SUBMIT_CYCLE_COUNT','EDIT_CYCLE_COUNT','DELETE_CYCLE_COUNT','CREATE_BARANG_MASUK','EDIT_BARANG_MASUK','DELETE_BARANG_MASUK','EDIT_BARANG_KELUAR','DELETE_BARANG_KELUAR','REFRESH_BARANG_REJECT',ACTIVITY_LOG_STATE.filters.action,...rows.map(row=>row.action)].filter(value=>typeof value==='string'))];const total=Number.isInteger(rows.total)?rows.total:null,start=rows.length?(ACTIVITY_LOG_STATE.page-1)*ACTIVITY_LOG_STATE.pageSize+1:0,end=start?start+rows.length-1:0;const markup=`<div class='activity-feed-tabs'><button class='btn-ghost ${ACTIVITY_LOG_STATE.view==='all'?'active':''}' data-activity-view='all'>Semua aktivitas</button><button class='btn-ghost ${ACTIVITY_LOG_STATE.view==='operations'?'active':''}' data-activity-view='operations'>Transaksi & sinkronisasi</button><button class='btn-ghost ${ACTIVITY_LOG_STATE.view==='history'?'active':''}' data-activity-view='history'>Login, navigasi & aktivitas</button></div>${globalThis.__clientEvents?.state?.pending?`<p class="subtitle" role="status">${esc(globalThis.__clientEvents.state.error||'Aktivitas sedang disimpan…')}</p>`:''}<div class="activity-summary"><div><span>Log di halaman ini</span><b>${initialLoading?"<span class='mv-skeleton-cell short'></span>":today.length}</b></div><div><span>Pengguna di halaman ini</span><b>${initialLoading?"<span class='mv-skeleton-cell short'></span>":login}</b></div><div><span>Perubahan data di halaman ini</span><b>${initialLoading?"<span class='mv-skeleton-cell short'></span>":crud}</b></div><div class="activity-summary-alert"><span>Perlu diperiksa</span><b>${initialLoading?"<span class='mv-skeleton-cell short'></span>":bad}</b></div></div><div class="card activity-panel"><div class="activity-panel-heading"><div><h4>Riwayat Aktivitas</h4><p>Jejak perubahan data dan aktivitas pengguna · Waktu WIB</p></div><span>${loading?'Memuat aktivitas…':`${total===null?rows.length:total.toLocaleString('id-ID')} log${total===null?' ditampilkan':' ditemukan'}`}</span></div><div class="activity-filters"><label class="activity-search"><span>Pencarian</span><input type="search" id="alSearch" placeholder="Cari SKU, user, lokasi, sheet, Activity ID…" value="${esc(ACTIVITY_LOG_STATE.filters.search)}"></label><label><span>Aktivitas</span><select id="alAction">${actions.map(a=>`<option value="${a}">${a||'Semua Aktivitas'}</option>`).join('')}</select></label><label><span>Modul</span><input id="alModule" placeholder="Semua modul" value="${esc(ACTIVITY_LOG_STATE.filters.module)}"></label><label><span>User</span><select id="alUser" aria-label="Filter user">${typeof activityUserOptions==='function'?activityUserOptions(ACTIVITY_LOG_STATE.filters.user,rows):'<option value="">Semua user</option>'}</select></label><label><span>Result</span><select id="alStatus"><option value="">Semua Result</option><option>SUCCESS</option><option>FAILED</option><option>DENIED</option><option>PENDING</option><option>PARTIAL</option><option>UNCERTAIN</option></select></label><label><span>Mulai tanggal</span><input id="alFrom" type="date" value="${esc(ACTIVITY_LOG_STATE.filters.from)}"></label><label><span>Sampai tanggal</span><input id="alTo" type="date" value="${esc(ACTIVITY_LOG_STATE.filters.to||'')}"></label><div class="activity-filter-actions"><button id="alApply" class="btn-primary">Terapkan</button><button id="alReset" class="btn-ghost">Reset</button></div></div><div class="activity-quick-filters"><div><button class="btn-ghost" data-activity-period="today">Hari ini</button><button class="btn-ghost" data-activity-period="week">7 hari</button><button class="btn-ghost" data-activity-period="all">Semua tanggal</button></div><button id="alRefresh" class="btn-ghost" ${loading?'disabled':''}>Muat ulang</button></div><div id="activityDataError" class="state error" ${err?'':'hidden'}>${esc(err)}</div><div class="table-wrap activity-table-wrap"><table class="activity-table"><thead><tr><th>Waktu · WIB</th><th>User</th><th>Aktivitas</th><th>Modul / Asal</th><th>Detail</th><th>Result</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody aria-busy='${loading}'>${initialLoading?renderDataSkeletonRows(7):rows.length?rows.map((x,i)=>`<tr class="activity-row ${x.status==='FAILED'||x.status==='DENIED'?'activity-row-attention':''}"><td data-label="Waktu">${esc(formatDateTime(x.created_at))}</td><td data-label="Pengguna"><b>${esc(x.user_name||'-')}</b><small>${esc(x.role||'')}</small></td><td data-label="Aktivitas">${activityBadge(x.action)}</td><td data-label="Modul">${esc(x.module||'-')}<small>${esc(activityMeta(x).source||'WEB')} · ${esc(activityMeta(x).editor||activityMeta(x).page||'-')}</small></td><td data-label="Detail">${activityDetail(x)}</td><td data-label="Hasil">${activityBadge(x.status,'result')}${activityMeta(x).verified?`<small>${esc(activitySyncLabel(activityMeta(x).syncState))}</small>`:''}</td><td data-label="Aksi"><button class="btn-ghost" data-view-activity="${i}" aria-label="Lihat detail aktivitas">Lihat</button></td></tr>`).join(''):`<tr><td colspan="7"><div class="state">Tidak ada log sesuai filter. Coba ubah pencarian atau rentang tanggal.</div></td></tr>`}</tbody></table></div><div class="mv-pagination activity-pagination"><span>${start}–${end}${total===null?'':` dari ${total.toLocaleString('id-ID')}`} log · Halaman ${ACTIVITY_LOG_STATE.page}${total===null?'':` / ${Math.max(1,Math.ceil(total/ACTIVITY_LOG_STATE.pageSize))}`}</span><div class="row"><select id="alPageSize" aria-label="Log per halaman">${[25,50,100].map(size=>`<option value="${size}" ${ACTIVITY_LOG_STATE.pageSize===size?'selected':''}>${size} log</option>`).join('')}</select><button id="alPrev" class="btn-ghost" ${ACTIVITY_LOG_STATE.page===1?'disabled':''}>Sebelumnya</button><button id="alNext" class="btn-ghost" ${loading||(total===null?rows.length<ACTIVITY_LOG_STATE.pageSize:end>=total)?'disabled':''}>Berikutnya</button></div></div></div>`;const preserveFilters=root.dataset.activityAuthGeneration===String(authRequestGeneration)&&root.dataset.activityView===ACTIVITY_LOG_STATE.view&&root.querySelector('.activity-filters');if(preserveFilters){
const next=document.createElement('div');next.innerHTML=markup;
for(const selector of ['.activity-summary','.activity-panel-heading > span','.activity-table-wrap tbody','.activity-pagination','#activityDataError']){const target=root.querySelector(selector),fresh=next.querySelector(selector);if(target&&fresh){target.innerHTML=fresh.innerHTML;target.hidden=fresh.hidden;if(selector.endsWith('tbody'))target.setAttribute('aria-busy',String(loading));}}
}else{root.innerHTML=markup;root.dataset.activityAuthGeneration=String(authRequestGeneration);root.dataset.activityView=ACTIVITY_LOG_STATE.view;}
if(!preserveFilters)for(const id of ['Action','Status'])document.getElementById(`al${id}`).value=ACTIVITY_LOG_STATE.filters[id.toLowerCase()];
const control=id=>document.getElementById('al'+id);
const apply=()=>{if(['LOGIN','AUTO_LOGIN','PAGE_VIEW','LOGOUT','SESSION_EXPIRED','CLIENT_ERROR','UI_ACTION','API_REQUEST'].includes(control('Action').value))ACTIVITY_LOG_STATE.view='history';const from=control('From').value,to=control('To').value;if(from&&to&&from>to){toast('Tanggal akhir harus sama atau setelah tanggal awal.','error');return;}ACTIVITY_LOG_STATE.filters={...ACTIVITY_LOG_STATE.filters,search:control('Search').value.trim(),action:control('Action').value,module:control('Module').value.trim(),user:control('User').value.trim(),status:control('Status').value,from,to};ACTIVITY_LOG_STATE.page=1;renderActivityLogPage();};
root.querySelectorAll('[data-activity-view]').forEach(button=>button.onclick=()=>{ACTIVITY_LOG_STATE.view=button.dataset.activityView;ACTIVITY_LOG_STATE.page=1;ACTIVITY_LOG_STATE.filters.status='';renderActivityLogPage();});control('Apply').onclick=apply;control('User').onchange=apply;
control('Reset').onclick=()=>{for(const key of Object.keys(ACTIVITY_LOG_STATE.filters))ACTIVITY_LOG_STATE.filters[key]='';for(const id of ['Search','Action','Module','User','Status','From','To'])control(id).value='';ACTIVITY_LOG_STATE.page=1;renderActivityLogPage();};
control('Refresh').disabled=loading;control('Refresh').onclick=()=>renderActivityLogPage();
control('PageSize').onchange=()=>{ACTIVITY_LOG_STATE.pageSize=Number(control('PageSize').value);ACTIVITY_LOG_STATE.page=1;renderActivityLogPage();};
root.querySelector('.activity-filters').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();apply();}};
root.querySelectorAll('[data-activity-period]').forEach(button=>button.onclick=()=>{const period=button.dataset.activityPeriod,today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());control('From').value=period==='all'?'':period==='week'?new Date(Date.parse(today)-6*86400000).toISOString().slice(0,10):today;control('To').value=period==='all'?'':today;apply();});
control('Prev').disabled=loading||ACTIVITY_LOG_STATE.page===1;control('Prev').onclick=()=>{ACTIVITY_LOG_STATE.page=Math.max(1,ACTIVITY_LOG_STATE.page-1);renderActivityLogPage();};control('Next').onclick=()=>{if(total===null?rows.length===ACTIVITY_LOG_STATE.pageSize:end<total){ACTIVITY_LOG_STATE.page++;renderActivityLogPage();}};root.querySelectorAll('[data-view-activity]').forEach(b=>b.onclick=()=>openActivityModal(rows[Number(b.dataset.viewActivity)],b));}


window.showToast=(message,type="success")=>toast(message,type);

function formatDateOnly(value){if(!value)return"-";const raw=String(value).trim();let m=raw.match(/^(\d{4})-(\d{2})-(\d{2})/);if(!m){const slash=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(slash)m=[slash[0],slash[3],slash[1].padStart(2,"0"),slash[2].padStart(2,"0")];}if(!m)return raw;const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));if(Number.isNaN(d.getTime())||d.getUTCDate()!==+m[3])return raw;return new Intl.DateTimeFormat("id-ID",{timeZone:"UTC",day:"2-digit",month:"short",year:"numeric"}).format(d);}
function formatDisplayDate(value){if(value==null||value==="")return value;const raw=String(value).trim();if(/^\d{4}-\d{2}-\d{2}$/.test(raw)||/^\d{4}-\d{2}-\d{2}T00:00:00(\.000)?Z$/.test(raw))return formatDateOnly(raw);if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)){const d=new Date(raw);return Number.isNaN(d.getTime())?raw:formatDateTime(raw);}return value;}
function formatDateTime(value){if(!value)return"-";return new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(value));}
async function refreshSheetByLatestMerge(sheetName,{deletedRowNumbers=[]}={}){
const isMasuk=sheetName==="Barang Masuk";
const latestRows=isMasuk?await loadBarangMasuk({mode:"latest",limit:1000}):await loadBarangKeluar({mode:"latest",limit:1000});
const prevRows=isMasuk?getBarangMasukRows():getBarangKeluarRows();
const cleanedRows=deletedRowNumbers.length?removeDeletedRows(prevRows,deletedRowNumbers):prevRows;
const mergedRows=mergeLatestRows(cleanedRows,latestRows);
if(isMasuk){window.APP_STATE.barangMasuk=mergedRows;DATA["Barang Masuk"]=mergedRows;setModuleCache(MODULE_CACHE_KEYS.barangMasuk,mergedRows);}
else{window.APP_STATE.barangKeluar=mergedRows;DATA["Barang Keluar"]=mergedRows;setModuleCache(MODULE_CACHE_KEYS.barangKeluar,mergedRows);}
await saveCache(DATA);
rebuildSkuCache();
}
const STOCK_AGING_STATE={rows:[],summary:null,loading:false,loaded:false,error:"",search:"",bucket:"all",sort:"oldest",page:1,pageSize:25,generatedAt:""};
const STOCK_AGING_LABELS={active:"Aktif (0–30 hari)",slow:"Slow Moving (31–60 hari)",aging:"Aging (61–90 hari)",dead:"Dead Stock (>90 hari)"};
function stockAgingFilteredRows(){
  const q=clean(STOCK_AGING_STATE.search);let rows=STOCK_AGING_STATE.rows.filter(row=>(STOCK_AGING_STATE.bucket==='all'||row.bucket===STOCK_AGING_STATE.bucket)&&(!q||clean(`${row.sku} ${row.namaBarang} ${(row.locations||[]).join(' ')}`).includes(q)));
  const sort=STOCK_AGING_STATE.sort;
  return [...rows].sort((a,b)=>sort==='stock-desc'?b.stock-a.stock:sort==='stock-asc'?a.stock-b.stock:sort==='sku'?String(a.sku).localeCompare(String(b.sku),undefined,{numeric:true}):(b.daysSinceMovement??Number.MAX_SAFE_INTEGER)-(a.daysSinceMovement??Number.MAX_SAFE_INTEGER));
}
function stockAgingBadge(bucket){return `<span class='aging-status aging-status--${bucket}'>${esc(STOCK_AGING_LABELS[bucket]||bucket)}</span>`;}
function renderStockAgingBody(){
  if(!stockAgingApp)return;const state=STOCK_AGING_STATE;
  const searchInput=document.getElementById('agingSearch'),searchFocus=searchInput&&document.activeElement===searchInput?{start:searchInput.selectionStart,end:searchInput.selectionEnd,direction:searchInput.selectionDirection,left:searchInput.scrollLeft}:null;
  const initialLoading=!state.loaded&&!state.error;
  const s=state.summary||{},filtered=stockAgingFilteredRows(),totalPages=Math.max(1,Math.ceil(filtered.length/state.pageSize));state.page=Math.min(state.page,totalPages);const start=(state.page-1)*state.pageSize,pageRows=filtered.slice(start,start+state.pageSize);
  const cards=[['all','boxes','Total SKU',s.totalSku||0,`${Number(s.totalUnits||0).toLocaleString('id-ID')} unit stok`],['slow','gauge','Slow Moving',s.slow||0,'31–60 hari'],['aging','timer','Aging',s.aging||0,'61–90 hari'],['dead','triangle-alert','Dead Stock',s.dead||0,`${Number(s.deadUnits||0).toLocaleString('id-ID')} unit tertahan`]];
  stockAgingApp.innerHTML=`<div class='aging-hero'><div><span class='aging-eyebrow'>MONITORING STOK</span><h3>Stock Aging & Dead Stock</h3><p>Prioritaskan stok lama berdasarkan aktivitas pengeluaran terakhir.</p></div><div class='aging-legend'><span><i class='dot dot--active'></i>0–30 hari</span><span><i class='dot dot--slow'></i>31–60 hari</span><span><i class='dot dot--aging'></i>61–90 hari</span><span><i class='dot dot--dead'></i>&gt;90 hari</span></div></div>
  <div class='aging-summary'>${cards.map(([bucket,icon,label,value,hint])=>`<button class='aging-metric ${state.bucket===bucket?'is-active':''}' data-aging-bucket='${bucket}'><span class='aging-metric-icon'><i data-lucide='${icon}'></i></span><span><small>${label}</small><strong>${initialLoading?"<span class='mv-skeleton-cell short'></span>":state.error&&!state.loaded?'—':Number(value).toLocaleString('id-ID')}</strong><em>${hint}</em></span></button>`).join('')}</div>
  <div class='aging-panel'><div class='aging-toolbar'><label class='aging-search'><i data-lucide='search'></i><input id='agingSearch' type='search' value='${esc(state.search)}' placeholder='Cari SKU, nama barang, atau lokasi…'></label><select id='agingBucket' aria-label='Filter kategori'><option value='all'>Semua kategori</option>${Object.entries(STOCK_AGING_LABELS).map(([v,l])=>`<option value='${v}' ${state.bucket===v?'selected':''}>${l}</option>`).join('')}</select><select id='agingSort' aria-label='Urutkan'><option value='oldest' ${state.sort==='oldest'?'selected':''}>Paling lama tidak bergerak</option><option value='stock-desc' ${state.sort==='stock-desc'?'selected':''}>Stok terbesar</option><option value='stock-asc' ${state.sort==='stock-asc'?'selected':''}>Stok terkecil</option><option value='sku' ${state.sort==='sku'?'selected':''}>SKU A–Z</option></select><button class='btn-ghost' id='agingExport'><i data-lucide='download'></i><span>Export CSV</span></button></div>
  <div class='aging-table-meta'><span>${initialLoading?'Memuat data…':`<strong>${filtered.length.toLocaleString('id-ID')}</strong> SKU ditemukan`}</span><span>${state.generatedAt?`Diperbarui ${formatDateTime(state.generatedAt)}`:''}${state.loading?' · Memperbarui…':''}</span></div>
  <div class='table-wrap aging-table-wrap'><table><thead><tr><th>SKU / Barang</th><th>Stok</th><th>Lokasi</th><th>Aktivitas Terakhir</th><th>Umur Stok</th><th>Status</th><th></th></tr></thead><tbody aria-busy='${initialLoading}'>${initialLoading?renderDataSkeletonRows(7):state.error&&!state.loaded?`<tr><td colspan='7'><div class='state error'>${esc(state.error)} <button class='btn-ghost' id='agingRetry'>Coba lagi</button></div></td></tr>`:pageRows.map(row=>`<tr><td><strong>${esc(row.sku)}</strong><small>${esc(row.namaBarang||'-')}</small></td><td><b>${Number(row.stock).toLocaleString('id-ID')}</b><small>unit</small></td><td><div class='aging-locations'>${(row.locations||[]).slice(0,3).map(x=>`<span>${esc(x)}</span>`).join('')||'<span>—</span>'}${row.locations?.length>3?`<small>+${row.locations.length-3}</small>`:''}</div></td><td>${row.neverMoved?`<span class='aging-never'>Belum pernah keluar</span>`:`${esc(row.lastMovement)}<small>Transaksi keluar terakhir</small>`}</td><td><strong>${row.neverMoved?'—':`${row.daysSinceMovement} hari`}</strong></td><td>${stockAgingBadge(row.bucket)}</td><td><button class='icon-btn' data-aging-sku='${encAttr(row.sku)}' title='Buka detail SKU' aria-label='Buka detail ${esc(row.sku)}'><i data-lucide='arrow-up-right'></i></button></td></tr>`).join('')||`<tr><td colspan='7'><div class='aging-no-result'><i data-lucide='search-x'></i><strong>Tidak ada stok yang cocok</strong><span>Coba ubah pencarian atau kategori.</span></div></td></tr>`}</tbody></table></div>
  <div class='mv-pagination aging-pagination'><span>Menampilkan ${filtered.length?start+1:0}–${Math.min(start+state.pageSize,filtered.length)} dari ${filtered.length}</span><div class='row'><select id='agingPageSize'><option value='25'>25 / halaman</option><option value='50' ${state.pageSize===50?'selected':''}>50 / halaman</option><option value='100' ${state.pageSize===100?'selected':''}>100 / halaman</option></select><button class='btn-ghost' id='agingPrev' ${state.page<=1?'disabled':''}>Prev</button><span>${state.page} / ${totalPages}</span><button class='btn-ghost' id='agingNext' ${state.page>=totalPages?'disabled':''}>Next</button></div></div></div>`;
  bindStockAgingEvents(filtered,totalPages);document.getElementById('agingRetry')?.addEventListener('click',()=>loadStockAging(true));if(window.lucide)lucide.createIcons();
  if(searchFocus){const input=document.getElementById('agingSearch');if(input){input.focus({preventScroll:true});if(Number.isInteger(searchFocus.start)&&Number.isInteger(searchFocus.end))input.setSelectionRange(searchFocus.start,searchFocus.end,searchFocus.direction||'none');input.scrollLeft=searchFocus.left;}}
}
function bindStockAgingEvents(filtered,totalPages){
  document.querySelectorAll('[data-aging-bucket]').forEach(el=>el.onclick=()=>{STOCK_AGING_STATE.bucket=el.dataset.agingBucket;STOCK_AGING_STATE.page=1;renderStockAgingBody();});
  document.getElementById('agingSearch')?.addEventListener('input',e=>{STOCK_AGING_STATE.search=e.target.value;STOCK_AGING_STATE.page=1;clearTimeout(STOCK_AGING_STATE.searchTimer);STOCK_AGING_STATE.searchTimer=setTimeout(()=>renderStockAgingBody(),250);});
  document.getElementById('agingBucket').onchange=e=>{STOCK_AGING_STATE.bucket=e.target.value;STOCK_AGING_STATE.page=1;renderStockAgingBody();};
  document.getElementById('agingSort').onchange=e=>{STOCK_AGING_STATE.sort=e.target.value;STOCK_AGING_STATE.page=1;renderStockAgingBody();};
  document.getElementById('agingPageSize').onchange=e=>{STOCK_AGING_STATE.pageSize=Number(e.target.value)||25;STOCK_AGING_STATE.page=1;renderStockAgingBody();};
  document.getElementById('agingPrev').onclick=()=>{STOCK_AGING_STATE.page=Math.max(1,STOCK_AGING_STATE.page-1);renderStockAgingBody();};document.getElementById('agingNext').onclick=()=>{STOCK_AGING_STATE.page=Math.min(totalPages,STOCK_AGING_STATE.page+1);renderStockAgingBody();};
  document.querySelectorAll('[data-aging-sku]').forEach(el=>el.onclick=()=>navigateToSku(decodeURIComponent(el.dataset.agingSku)));
  document.getElementById('agingExport').onclick=()=>{const cols=['SKU','Nama Barang','Stok','Lokasi','Aktivitas Terakhir','Umur Hari','Kategori'];const csv=[cols,...filtered.map(r=>[r.sku,r.namaBarang,r.stock,(r.locations||[]).join(' | '),r.lastMovement||'Belum pernah keluar',r.daysSinceMovement??'',STOCK_AGING_LABELS[r.bucket]])].map(row=>row.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download=`stock-aging-${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(a.href);toast(`${filtered.length} baris berhasil diexport`);};
}
async function loadStockAging(force=false){if(STOCK_AGING_STATE.loading||(!force&&STOCK_AGING_STATE.loaded))return;STOCK_AGING_STATE.loading=true;STOCK_AGING_STATE.error='';renderStockAgingBody();try{const headers=await awaitPageAuth('StockAging'),{res,data}=await fetchPageJson('StockAging','/api/inventory-aging',{headers,cache:'no-store'});if(!res.ok||!data?.success)throw new Error(data?.message||'Gagal memuat umur stok');STOCK_AGING_STATE.rows=Array.isArray(data.rows)?data.rows:[];STOCK_AGING_STATE.summary=data.summary||{};STOCK_AGING_STATE.generatedAt=data.generatedAt||new Date().toISOString();STOCK_AGING_STATE.loaded=true;if(data.partial)toast('Sebagian sumber data tidak tersedia','warning');}catch(error){STOCK_AGING_STATE.error=error?.message||'Gagal memuat umur stok';if(STOCK_AGING_STATE.loaded)toast(STOCK_AGING_STATE.error,'error');}finally{STOCK_AGING_STATE.loading=false;renderStockAgingBody();}}
function renderStockAgingPage(){renderStockAgingBody();void loadStockAging();}

const ABC_STATE={search:"",category:"all",attention:"all",generatedAt:0,periodMonths:3,orderType:"Semua",selectedTo:[],excludeTo:["REJECT","RUSAK"],sortBy:"Prioritas Order",toSearch:"",toDropdownOpen:false,selectedRows:new Set(),page:1,pageSize:25,bgComputing:false,rows:[],top10:[],toOptions:[],filteredCount:0,sourceHasData:false,lastSignature:""};
function isStoreOrder(to){const v=String(to||"").toUpperCase();return v.includes("100")||v.includes("-BT-");}
function parseDateSafe(value){const d=new Date(value);return Number.isNaN(d.getTime())?null:d;}
function toNum(v){const n=Number(v);return Number.isFinite(n)?n:0;}
function getToValue(row){return String(getVal(row,["to","tujuan","destination"])||row?.to||"").trim();}
function computePriority(freq,stock,maxFreq){if(stock!==null&&stock<=0&&freq>0)return "HIGH PRIORITY";if(freq>=Math.max(2,Math.ceil(maxFreq*0.6)))return "HIGH PRIORITY";if(freq>=Math.max(1,Math.ceil(maxFreq*0.3)))return "MEDIUM";return "LOW";}
function computeRekom(cat,stock,priority,coverage){
if(stock===null)return "CEK DATA STOK";
if(stock<=0)return "SEGERA ORDER";
if(coverage<=7)return "SEGERA ORDER";
if(coverage<30)return "RESTOCK PRIORITAS";
if(coverage>90)return "TINJAU STOK BERLEBIH";
return "CUKUP";
}
function getAbcSortWeight(r){
const rekomWeight={"SEGERA ORDER":0,"RESTOCK PRIORITAS":1,"CEK DATA STOK":2,"CUKUP":3,"TINJAU STOK BERLEBIH":5}[r?.rekom]??9;
const prioWeight={"HIGH PRIORITY":0,"MEDIUM":1,"LOW":2}[r?.priority]??9;
const abcWeight={A:0,B:1,C:2}[r?.abc]??9;
return {rekomWeight,prioWeight,abcWeight};
}
function sortAbcRows(rows){
const list=[...(rows||[])];
if(ABC_STATE.sortBy==="Paling Banyak Keluar")return list.sort((a,b)=>b.qtyKeluar-a.qtyKeluar);
if(ABC_STATE.sortBy==="Paling Sedikit Keluar")return list.sort((a,b)=>a.qtyKeluar-b.qtyKeluar);
if(ABC_STATE.sortBy==="Stok Terkecil")return list.sort((a,b)=>(a.stokSaatIni===null)-(b.stokSaatIni===null)||a.stokSaatIni-b.stokSaatIni||b.qtyKeluar-a.qtyKeluar);
if(ABC_STATE.sortBy==="Stok Terbesar")return list.sort((a,b)=>(a.stokSaatIni===null)-(b.stokSaatIni===null)||b.stokSaatIni-a.stokSaatIni||b.qtyKeluar-a.qtyKeluar);
if(ABC_STATE.sortBy==="Kategori ABC")return list.sort((a,b)=>({A:0,B:1,C:2}[a.abc]-({A:0,B:1,C:2}[b.abc])||b.qtyKeluar-a.qtyKeluar));
return list.sort((a,b)=>{
const wa=getAbcSortWeight(a),wb=getAbcSortWeight(b);
const scoreA=(wa.abcWeight===0?0:wa.abcWeight===1?1:2)+(wa.prioWeight===0?-0.4:wa.prioWeight===1?0:0.4)+(wa.rekomWeight<=1?-0.2:0);
const scoreB=(wb.abcWeight===0?0:wb.abcWeight===1?1:2)+(wb.prioWeight===0?-0.4:wb.prioWeight===1?0:0.4)+(wb.rekomWeight<=1?-0.2:0);
return scoreA-scoreB
||wa.prioWeight-wb.prioWeight
||wa.rekomWeight-wb.rekomWeight
||wa.abcWeight-wb.abcWeight
||b.qtyKeluar-a.qtyKeluar
||a.stokSaatIni-b.stokSaatIni;
});
}
function buildAbcAnalysis(){
const now=Date.now();
const keluar=getBarangKeluarRows(),stokRows=Array.isArray(DATA["Kartu Stock"])?DATA["Kartu Stock"]:(Array.isArray(DATA["Kartu Stok"])?DATA["Kartu Stok"]:[]);
const cutoff=new Date();cutoff.setDate(cutoff.getDate()-ABC_STATE.periodMonths*30);
const filteredByType=keluar.filter(r=>{const to=getToValue(r);if(!to)return false;if(ABC_STATE.excludeTo.some(x=>to.toUpperCase().includes(String(x).toUpperCase())))return false;const store=isStoreOrder(to);if(ABC_STATE.orderType==="Orderan Store"&&!store)return false;if(ABC_STATE.orderType==="Orderan GT"&&store)return false;return true;});
const toOptions=[...new Set(filteredByType.map(r=>getToValue(r)).filter(Boolean))].sort();
const selectedAvailable=(ABC_STATE.selectedTo||[]).filter(v=>toOptions.includes(v));
if(selectedAvailable.length!==(ABC_STATE.selectedTo||[]).length)ABC_STATE.selectedTo=[...selectedAvailable];
const selectedSet=new Set(selectedAvailable);
const filtered=filteredByType.filter(r=>{const d=parseDateSafe(r.tanggal);if(!d||d<cutoff||d.getTime()>now)return false;const to=getToValue(r);if(!to)return false;if(!selectedSet.size)return true;return selectedSet.has(to);});
const bySku=new Map();let total=0;
for(const r of filtered){const sku=String(r.sku||"").trim();if(!sku)continue;const qty=toNum(r.qty);if(qty<=0)continue;const obj=bySku.get(sku)||{sku,namaBarang:String(r.namaBarang||sku),qtyKeluar:0,frekuensi:0};obj.qtyKeluar+=qty;obj.frekuensi++;bySku.set(sku,obj);total+=qty;}
const stockMap=new Map();for(const r of stokRows){const sku=String(getVal(r,["sku","kode sku","item code"])||r?.sku||"").trim();if(!sku)continue;const rawStock=getVal(r,["stok akhir","closing stock","ending stock","saldo akhir","qty","stok","quantity"]);if(!String(rawStock).trim()||!/[0-9]/.test(String(rawStock)))continue;const qty=parseNumber(rawStock);if(!Number.isFinite(qty))continue;stockMap.set(sku,(stockMap.get(sku)||0)+qty);}
const maxFreq=Math.max(1,...[...bySku.values()].map(row=>row.frekuensi));
const ranked=[...bySku.values()].sort((a,b)=>b.qtyKeluar-a.qtyKeluar||a.sku.localeCompare(b.sku,undefined,{numeric:true}));
let cum=0;ranked.forEach(it=>{const pct=total?it.qtyKeluar/total:0;it.abc=cum<0.8-1e-10?"A":cum<0.95-1e-10?"B":"C";cum+=pct;it.kontribusi=pct;it.cum=cum;it.stokSaatIni=stockMap.has(it.sku)?stockMap.get(it.sku):null;it.dailyDemand=it.qtyKeluar/(ABC_STATE.periodMonths*30);it.coverage=it.stokSaatIni===null?null:Math.max(0,it.stokSaatIni)/it.dailyDemand;it.priority=computePriority(it.frekuensi,it.stokSaatIni,maxFreq);it.rekom=computeRekom(it.abc,it.stokSaatIni,it.priority,it.coverage);});
const rows=sortAbcRows(ranked);
const top10=ranked.slice(0,10);
const sourceHasData=keluar.length>0;
const result={version:4,ts:now,key:`${ABC_STATE.periodMonths}|${ABC_STATE.orderType}|${ABC_STATE.selectedTo.join(",")}|${ABC_STATE.sortBy}`,rows,top10,toOptions,sourceHasData,filteredCount:filtered.length};
try{localStorage.setItem(ABC_ANALYSIS_CACHE_KEY,JSON.stringify(result));}catch{}return result;
}
function getAbcRenderSignature(data){
return JSON.stringify({k:data?.key,rows:(data?.rows||[]).map(r=>[r.sku,r.namaBarang,r.qtyKeluar,r.frekuensi,r.stokSaatIni,r.coverage,r.abc,r.priority,r.rekom]),to:data?.toOptions||[],f:data?.filteredCount||0});
}
function readAbcCache(){try{const data=safeJsonParse(localStorage.getItem(ABC_ANALYSIS_CACHE_KEY),null);return data?.version===4&&data.key===`${ABC_STATE.periodMonths}|${ABC_STATE.orderType}|${ABC_STATE.selectedTo.join(",")}|${ABC_STATE.sortBy}`?data:null;}catch{return null;}}
function scheduleAbcBackgroundCompute(){
if(ABC_STATE.bgComputing)return;
ABC_STATE.bgComputing=true;updateAbcLoadingUi(true);
const generation=authRequestGeneration;
setTimeout(()=>{if(generation!==authRequestGeneration){ABC_STATE.bgComputing=false;return;}const fresh=buildAbcAnalysis();ABC_STATE.bgComputing=false;updateAbcLoadingUi(false);syncAbcStateFromData(fresh);updateAbcToOptionsOnly();updateAbcSummaryAndBodyOnly();},0);
}
function syncAbcStateFromData(data){
ABC_STATE.generatedAt=data.ts||0;ABC_STATE.rows=data.rows||[];const available=new Set(ABC_STATE.rows.map(row=>row.sku));ABC_STATE.selectedRows=new Set([...ABC_STATE.selectedRows].filter(sku=>available.has(sku)));ABC_STATE.top10=data.top10||[];ABC_STATE.toOptions=data.toOptions||[];ABC_STATE.filteredCount=data.filteredCount||0;ABC_STATE.sourceHasData=!!data.sourceHasData;ABC_STATE.lastSignature=getAbcRenderSignature(data);
const maxPage=ABC_STATE.pageSize===-1?1:Math.max(1,Math.ceil(ABC_STATE.rows.length/ABC_STATE.pageSize));if(ABC_STATE.page>maxPage)ABC_STATE.page=maxPage;
}
function renderAbcAnalisisPage(forceRefresh=false){
if(!abcAnalisisApp)return;
const cached=readAbcCache();
if(cached&&!forceRefresh)syncAbcStateFromData(cached);else{ABC_STATE.generatedAt=0;ABC_STATE.rows=[];ABC_STATE.top10=[];ABC_STATE.toOptions=[];ABC_STATE.filteredCount=0;ABC_STATE.sourceHasData=true;}
renderAbcShell();
if(PAGE_DATA_LOADS.get('abc-analisis')?.loading){if(ABC_STATE.rows.length)updateAbcSummaryAndBodyOnly();else renderAbcSkeletonBody();return;}
if(ABC_STATE.rows.length)updateAbcSummaryAndBodyOnly();else renderAbcSkeletonBody();
scheduleAbcBackgroundCompute();
}
function renderAbcShell(){
if(!abcAnalisisApp)return;

const periodOpt=[1,2,3,4,5,6].map(v=>`<option ${ABC_STATE.periodMonths===v?"selected":""} value="${v}">${v} bulan terakhir</option>`).join("");
const sortOpt=["Prioritas Order","Paling Banyak Keluar","Paling Sedikit Keluar","Stok Terkecil","Stok Terbesar","Kategori ABC"].map(v=>`<option ${ABC_STATE.sortBy===v?"selected":""}>${v}</option>`).join("");
const selectedToSet=new Set(ABC_STATE.selectedTo||[]);
const toOptionFiltered=(ABC_STATE.toOptions||[]).filter(v=>clean(v).includes(clean(ABC_STATE.toSearch||"")));
const toSummary=selectedToSet.size?`${selectedToSet.size} tujuan dipilih`:"Semua Tujuan";
const toListHtml=buildAbcToOptionsHtml(toOptionFiltered,selectedToSet);
abcAnalisisApp.innerHTML=`<header class='abc-hero'><div><span class='abc-eyebrow'>MONITORING STOK</span><h3>ABC Analisis</h3><p>Kenali barang utama. Tentukan stok yang perlu ditinjau.</p></div><div class='abc-hero-actions'><button id='abcExport' class='btn-ghost'>Export CSV</button><button id='abcRefreshBtn' class='btn-primary'>Refresh</button></div></header>
<div id='abcSummary' class='abc-summary'></div><div id='abcDistribution' class='abc-distribution'></div>
<div class='abc-workspace'><div class='abc-filter-panel'><div class='abc-search-row'><input id='abcSearch' type='search' class='search-lg' aria-label='Cari SKU atau nama barang' placeholder='Cari SKU atau nama, pisahkan dengan koma…' value='${esc(ABC_STATE.search)}'><select id='abcCategory' aria-label='Kategori ABC'><option value='all'>Semua kategori</option>${['A','B','C'].map(cat=>`<option value='${cat}' ${ABC_STATE.category===cat?'selected':''}>Kategori ${cat}</option>`).join('')}</select><select id='abcAttention' aria-label='Kondisi stok'>${[['all','Semua kondisi'],['restock','Perlu restock'],['empty','Stok habis / minus'],['unknown','Stok belum tersedia'],['excess','Tinjau stok berlebih']].map(([v,l])=>`<option value='${v}' ${ABC_STATE.attention===v?'selected':''}>${l}</option>`).join('')}</select></div>
<details class='abc-advanced' ${window.innerWidth>700?'open':''}><summary>Periode, tujuan & urutan <small>${ABC_STATE.periodMonths} bulan terakhir</small></summary><div class='abc-controls'><label><span>Periode</span><select id='abcPeriod'>${periodOpt}</select></label><label><span>Jenis order</span><select id='abcOrderType'><option ${ABC_STATE.orderType==="Semua"?"selected":""}>Semua</option><option ${ABC_STATE.orderType==="Orderan GT"?"selected":""}>Orderan GT</option><option ${ABC_STATE.orderType==="Orderan Store"?"selected":""}>Orderan Store</option></select></label><div id='abcToWrap' class='abc-to-wrap'><span class='abc-control-label'>Tujuan</span><button id='abcToToggle' class='btn-ghost abc-to-toggle' aria-expanded='${ABC_STATE.toDropdownOpen}' aria-controls='abcToMenu'><span class='abc-to-summary'>${esc(toSummary)}</span><span aria-hidden='true'>⌄</span></button><div id='abcToMenu' class='abc-to-menu' ${ABC_STATE.toDropdownOpen?'':'hidden'}><input id='abcToSearch' class='search-lg abc-to-search' aria-label='Cari tujuan' placeholder='Cari tujuan…' value='${esc(ABC_STATE.toSearch||"")}' autocomplete='off'><div class='abc-to-actions'><button id='abcToSelectAll' class='btn-ghost abc-to-mini-btn'>Pilih semua</button><button id='abcToClear' class='btn-ghost abc-to-mini-btn'>Hapus pilihan</button></div><div id='abcToOptions' class='abc-to-options'>${toListHtml}</div></div></div><label><span>Urutkan</span><select id='abcSortBy'>${sortOpt}</select></label><button id='abcResetBtn' class='btn-ghost'>Reset filter</button></div></details></div>
<div class='abc-table-meta'><div><strong id='abcResultCount'></strong><span id='abcLoadingBadge' role='status'></span></div><div><span id='abcSelectedCount'></span><button id='abcCopyBtn' class='btn-ghost'>Salin pilihan</button><select id='abcPageSize' aria-label='Jumlah data per halaman'><option value='25' ${ABC_STATE.pageSize===25?'selected':''}>25 / halaman</option><option value='50' ${ABC_STATE.pageSize===50?'selected':''}>50 / halaman</option><option value='all' ${ABC_STATE.pageSize===-1?'selected':''}>Semua</option></select></div></div>
<div class='table-wrap abc-table-wrap'><table><thead><tr><th><input type='checkbox' id='abcSelectAll' aria-label='Pilih semua pada halaman ini' class='balikan-check'></th><th>SKU / Nama Barang</th><th>Qty Keluar</th><th>Kontribusi</th><th>Kumulatif</th><th>Kategori</th><th>Stok Saat Ini</th><th>Estimasi Cukup</th><th>Prioritas</th><th>Indikasi Stok</th></tr></thead><tbody id='abcTbody'></tbody></table></div><div id='abcPager' class='mv-pagination'></div></div>
<div class='abc-footnotes'><details class='abc-method'><summary>Cara membaca analisis</summary><p>Kategori A mencakup sekitar 80% volume keluar, B hingga 95%, dan C sisanya. SKU yang melintasi ambang tetap masuk kategori sebelumnya. Pencarian dan filter kategori tidak mengubah klasifikasi.</p><p>Estimasi cukup = stok Kartu Stok ÷ rata-rata Qty keluar per hari pada ${ABC_STATE.periodMonths*30} hari terakhir. ≤7 hari: segera order; &lt;30 hari: restock; &gt;90 hari: tinjau stok berlebih. Ini indikasi historis, bukan prediksi atau keputusan order otomatis. Stok yang tidak ditemukan ditandai belum tersedia.</p><p>Prioritas memakai frekuensi baris pengeluaran pada periode terpilih. Tujuan REJECT/RUSAK, Qty nonpositif, dan tanggal masa depan dikecualikan. Jenis order Store mengikuti penanda 100 atau -BT- pada tujuan. SKU tanpa pengeluaran pada periode tidak masuk klasifikasi.</p></details><details class='abc-top-panel'><summary>10 SKU teratas</summary><ol id='abcTop10'></ol></details></div>`;
document.getElementById('abcSearch').oninput=debounce(event=>{if(!event.target.isConnected)return;ABC_STATE.search=event.target.value;ABC_STATE.page=1;updateAbcSummaryAndBodyOnly();},180);
document.getElementById('abcCategory').onchange=event=>{ABC_STATE.category=event.target.value;ABC_STATE.page=1;updateAbcSummaryAndBodyOnly();};
document.getElementById('abcExport').onclick=exportAbcCsv;
document.getElementById('abcAttention').onchange=e=>{ABC_STATE.attention=e.target.value;ABC_STATE.page=1;updateAbcSummaryAndBodyOnly();};
const debouncedSearch=debounce(v=>{ABC_STATE.toSearch=v;updateAbcToOptionsOnly();},180);
document.getElementById("abcPeriod").onchange=e=>{ABC_STATE.periodMonths=Number(e.target.value)||3;ABC_STATE.page=1;renderAbcAnalisisPage(true);};
document.getElementById("abcOrderType").onchange=e=>{ABC_STATE.orderType=e.target.value;ABC_STATE.page=1;ABC_STATE.selectedTo=[];ABC_STATE.toSearch="";ABC_STATE.toDropdownOpen=false;renderAbcAnalisisPage(true);};
const toToggle=document.getElementById("abcToToggle");if(toToggle)toToggle.onclick=e=>{e.stopPropagation();ABC_STATE.toDropdownOpen=!ABC_STATE.toDropdownOpen;document.getElementById('abcToMenu').hidden=!ABC_STATE.toDropdownOpen;toToggle.setAttribute('aria-expanded',String(ABC_STATE.toDropdownOpen));if(ABC_STATE.toDropdownOpen)document.getElementById('abcToSearch')?.focus();};
const toSearchEl=document.getElementById("abcToSearch");if(toSearchEl){toSearchEl.oninput=e=>{e.stopPropagation();debouncedSearch(e.target.value||"");};toSearchEl.onclick=e=>e.stopPropagation();}
document.getElementById("abcToMenu")?.addEventListener("click",e=>e.stopPropagation());
document.getElementById("abcToSelectAll")?.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();const filteredOptions=(ABC_STATE.toOptions||[]).filter(v=>clean(v).includes(clean(ABC_STATE.toSearch||"")));const next=new Set(ABC_STATE.selectedTo||[]);filteredOptions.forEach(v=>next.add(v));ABC_STATE.selectedTo=[...next];ABC_STATE.page=1;applyAbcToSelectionChange();});
document.getElementById("abcToClear")?.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();ABC_STATE.selectedTo=[];ABC_STATE.page=1;applyAbcToSelectionChange();});
bindAbcToOptionEvents();
document.getElementById('abcToWrap').onkeydown=event=>{if(event.key==='Escape'){ABC_STATE.toDropdownOpen=false;document.getElementById('abcToMenu').hidden=true;toToggle.setAttribute('aria-expanded','false');toToggle.focus();}};
if(!window.__abcToOutsideClickBound){document.addEventListener("click",e=>{if(!ABC_STATE.toDropdownOpen)return;const wrap=document.getElementById("abcToWrap");if(wrap&&wrap.contains(e.target))return;ABC_STATE.toDropdownOpen=false;const menu=document.getElementById('abcToMenu');if(menu)menu.hidden=true;document.getElementById('abcToToggle')?.setAttribute('aria-expanded','false');});window.__abcToOutsideClickBound=true;}
document.getElementById("abcSortBy").onchange=e=>{ABC_STATE.sortBy=e.target.value||"Prioritas Order";ABC_STATE.rows=sortAbcRows(ABC_STATE.rows);ABC_STATE.page=1;updateAbcSummaryAndBodyOnly();};
document.getElementById("abcPageSize").onchange=e=>{ABC_STATE.pageSize=e.target.value==="all"?-1:(Number(e.target.value)||25);ABC_STATE.page=1;updateAbcSummaryAndBodyOnly();};
document.getElementById("abcRefreshBtn").onclick=async()=>{const button=document.getElementById('abcRefreshBtn');button.disabled=true;button.textContent='Memperbarui…';try{await refreshAbc();}catch(error){toast(error.message||'Gagal memperbarui analisis','error');}finally{const current=document.getElementById('abcRefreshBtn');if(current){current.disabled=false;current.textContent='Refresh';}}};
document.getElementById("abcResetBtn").onclick=()=>{ABC_STATE.search="";ABC_STATE.category="all";ABC_STATE.attention="all";ABC_STATE.selectedRows.clear();tableFiltersController?.reset(document.getElementById("page-abc-analisis"));ABC_STATE.periodMonths=3;ABC_STATE.orderType="Semua";ABC_STATE.selectedTo=[];ABC_STATE.sortBy="Prioritas Order";ABC_STATE.toSearch="";ABC_STATE.toDropdownOpen=false;ABC_STATE.page=1;renderAbcAnalisisPage(true);};
document.getElementById("abcCopyBtn").onclick=()=>{const selected=(ABC_STATE.rows||[]).filter(r=>ABC_STATE.selectedRows.has(r.sku));if(!selected.length){toast("Pilih minimal 1 baris untuk di-copy","warning");return;}const lines=["SKU\tNama Barang\tTotal Qty Keluar\t% Kontribusi\tCumulative %\tKategori ABC\tStok Saat Ini\tEstimasi Cukup\tPriority Order\tStatus Rekomendasi",...selected.map(r=>`${r.sku}\t${r.namaBarang}\t${r.qtyKeluar}\t${(r.kontribusi*100).toFixed(2)}%\t${(r.cum*100).toFixed(2)}%\t${r.abc}\t${r.stokSaatIni??'Belum tersedia'}\t${abcCoverageLabel(r)}\t${r.priority}\t${r.rekom}`)];navigator.clipboard.writeText(lines.join("\n")).then(()=>{toast(`${selected.length} baris ABC disalin`,`success`);logActivitySafe({action:'COPY_DATA_ABC',module:'ABC Analisis',detail:`Copy ${selected.length} baris`,status:'SUCCESS'});}).catch(()=>{toast("Gagal copy ke clipboard","error");logActivitySafe({action:'COPY_DATA_ABC',module:'ABC Analisis',detail:'Copy data ABC gagal',status:'FAILED'});});};
updateAbcSummaryAndBodyOnly();
}
function renderAbcSkeletonBody(){const tbody=document.getElementById("abcTbody");if(!tbody)return;tbody.innerHTML=Array.from({length:8}).map(()=>"<tr><td colspan='10'><div class='skeleton-line' style='height:12px;margin:8px 0'></div></td></tr>").join("");}
function buildAbcToOptionsHtml(filteredOptions,selectedToSet){
if(!filteredOptions.length)return "<div class='state abc-to-empty'>Tujuan tidak ditemukan.</div>";
return filteredOptions.map(v=>`<label class='abc-to-option'><input type='checkbox' class='balikan-check' data-abc-to='${encAttr(v)}' ${selectedToSet.has(v)?"checked":""}><span>${esc(v)}</span></label>`).join("");
}
function bindAbcToOptionEvents(){
document.querySelectorAll("[data-abc-to]").forEach(el=>{el.addEventListener("change",e=>{e.stopPropagation();const toValue=decodeURIComponent(String(e.target?.dataset?.abcTo||""));if(!toValue)return;const next=new Set(ABC_STATE.selectedTo||[]);if(e.target.checked)next.add(toValue);else next.delete(toValue);ABC_STATE.selectedTo=[...next];ABC_STATE.page=1;applyAbcToSelectionChange();});});
}
function updateAbcToOptionsOnly(){
const wrap=document.getElementById("abcToWrap");
if(!wrap)return;
const selectedToSet=new Set(ABC_STATE.selectedTo||[]);
const filtered=(ABC_STATE.toOptions||[]).filter(v=>clean(v).includes(clean(ABC_STATE.toSearch||"")));
const optionsRoot=document.getElementById("abcToOptions");
if(optionsRoot)optionsRoot.innerHTML=buildAbcToOptionsHtml(filtered,selectedToSet);
bindAbcToOptionEvents();
}
function applyAbcToSelectionChange(){
const fresh=buildAbcAnalysis();
syncAbcStateFromData(fresh);
renderAbcShell();
updateAbcSummaryAndBodyOnly();
}
function updateAbcLoadingUi(show){const el=document.getElementById("abcLoadingBadge");if(el)el.textContent=show?"Memperbarui data...":"";}
function getAbcVisibleRows(){
const queries=String(ABC_STATE.search||'').split(',').map(q=>clean(q).split(/\s+/).filter(Boolean)).filter(q=>q.length);
return (ABC_STATE.rows||[]).filter(row=>(ABC_STATE.category==='all'||row.abc===ABC_STATE.category)&&(!queries.length||queries.some(tokens=>tokens.every(token=>clean(`${row.sku} ${row.namaBarang}`).includes(token))))&&(ABC_STATE.attention==='all'||!ABC_STATE.attention||ABC_STATE.attention==='restock'&&['SEGERA ORDER','RESTOCK PRIORITAS'].includes(row.rekom)||ABC_STATE.attention==='empty'&&row.stokSaatIni!==null&&row.stokSaatIni<=0||ABC_STATE.attention==='unknown'&&row.stokSaatIni===null||ABC_STATE.attention==='excess'&&row.rekom==='TINJAU STOK BERLEBIH'));
}
function abcCoverageLabel(row){return row.coverage===null||!Number.isFinite(row.coverage)?'Belum tersedia':row.coverage<1&&row.coverage>0?'<1 hari':`${Math.floor(row.coverage).toLocaleString('id-ID')} hari`;}
function exportAbcCsv(){const rows=getAbcVisibleRows(),cells=[['SKU','Nama Barang','Qty Keluar','Kontribusi %','Kumulatif %','Kategori','Stok','Estimasi Cukup','Prioritas','Rekomendasi'],...rows.map(r=>[r.sku,r.namaBarang,r.qtyKeluar,(r.kontribusi*100).toFixed(2),(r.cum*100).toFixed(2),r.abc,r.stokSaatIni??'Belum tersedia',abcCoverageLabel(r),r.priority,r.rekom])];const csv=cells.map(row=>row.map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(',')).join('\n'),url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'})),link=document.createElement('a');link.href=url;link.download='abc-analisis.csv';link.click();URL.revokeObjectURL(url);toast(`${rows.length} SKU diexport`,'success');}
function updateAbcMetrics(){const rows=ABC_STATE.rows||[],total=rows.reduce((sum,row)=>sum+row.qtyKeluar,0),root=document.getElementById('abcSummary');if(root)root.innerHTML=[['all','Total SKU',rows.length,`${total.toLocaleString('id-ID')} qty keluar`],...['A','B','C'].map(cat=>{const list=rows.filter(row=>row.abc===cat),qty=list.reduce((sum,row)=>sum+row.qtyKeluar,0);return [cat,`Kategori ${cat}`,list.length,`${total?(qty/total*100).toFixed(1):'0'}% volume keluar`];})].map(([cat,label,count,hint])=>`<button type="button" data-abc-category="${cat}" class="abc-metric ${ABC_STATE.category===cat?'is-active':''}" aria-pressed="${ABC_STATE.category===cat}"><small>${label}</small><strong>${ABC_STATE.generatedAt?count.toLocaleString('id-ID'):'—'}</strong><span>${hint}</span></button>`).join('');root?.querySelectorAll('[data-abc-category]').forEach(button=>button.onclick=()=>{ABC_STATE.category=button.dataset.abcCategory;ABC_STATE.page=1;document.getElementById('abcCategory').value=ABC_STATE.category;updateAbcSummaryAndBodyOnly();});const distribution=document.getElementById('abcDistribution');if(distribution)distribution.innerHTML=`<div class='abc-distribution-heading'><span>Komposisi volume keluar</span><span>${ABC_STATE.periodMonths*30} hari · ${ABC_STATE.filteredCount.toLocaleString('id-ID')} baris transaksi</span></div><div class='abc-volume-bar' aria-hidden='true'>${['A','B','C'].map(cat=>{const qty=rows.filter(row=>row.abc===cat).reduce((sum,row)=>sum+row.qtyKeluar,0);return `<span class='abc-volume-${cat}' style='width:${total?qty/total*100:0}%'></span>`;}).join('')}</div><div class='abc-distribution-caption'><span>A · Utama &nbsp; B · Menengah &nbsp; C · Lainnya</span><span>${ABC_STATE.generatedAt?`Dihitung ${formatDateTime(ABC_STATE.generatedAt)}`:'Menunggu data'}</span></div>`;
const top=document.getElementById('abcTop10');if(top)top.innerHTML=(ABC_STATE.top10||[]).map(row=>`<li><span>${esc(row.namaBarang)} <small>${esc(row.sku)}</small></span><strong>${row.qtyKeluar.toLocaleString('id-ID')} qty</strong></li>`).join('')||'<li>Belum ada pengeluaran sesuai periode.</li>';}
function updateAbcSummaryAndBodyOnly(){
updateAbcMetrics();
const dataRows=getAbcVisibleRows();const isAllPageSize=ABC_STATE.pageSize===-1;const pageSize=isAllPageSize?Math.max(dataRows.length,1):ABC_STATE.pageSize;ABC_STATE.page=Math.max(1,Math.min(ABC_STATE.page,Math.ceil(dataRows.length/pageSize)||1));const start=isAllPageSize?0:(ABC_STATE.page-1)*pageSize;const pageRows=isAllPageSize?dataRows:dataRows.slice(start,start+pageSize);
const selectedInPage=pageRows.filter(r=>ABC_STATE.selectedRows.has(r.sku)).length;
const selAllEl=document.getElementById("abcSelectAll");
if(selAllEl){
selAllEl.checked=selectedInPage>0&&selectedInPage===pageRows.length;
selAllEl.indeterminate=selectedInPage>0&&selectedInPage<pageRows.length;
selAllEl.onchange=e=>{const checked=!!e.target.checked;pageRows.forEach(r=>{if(checked)ABC_STATE.selectedRows.add(r.sku);else ABC_STATE.selectedRows.delete(r.sku);});updateAbcSummaryAndBodyOnly();};
}
const count=document.getElementById('abcResultCount');if(count)count.textContent=`${dataRows.length.toLocaleString('id-ID')} SKU ditemukan`;
const selected=document.getElementById('abcSelectedCount');if(selected)selected.textContent=ABC_STATE.selectedRows.size?`${ABC_STATE.selectedRows.size} dipilih`:'';
const copy=document.getElementById('abcCopyBtn');if(copy)copy.disabled=!ABC_STATE.selectedRows.size;
const tbody=document.getElementById("abcTbody");if(tbody)tbody.innerHTML=pageRows.map(r=>`<tr><td><input type='checkbox' aria-label='Pilih ${esc(r.sku)}' class='balikan-check' data-abc-row='${encAttr(r.sku)}' ${ABC_STATE.selectedRows.has(r.sku)?"checked":""}></td><td><button class='abc-product btn-link' data-abc-sku='${encAttr(r.sku)}'><strong>${esc(r.sku)}</strong><span>${esc(r.namaBarang)}</span></button></td><td class='abc-number'><b>${r.qtyKeluar.toLocaleString('id-ID')}</b><small>${r.frekuensi} baris keluar</small></td><td class='abc-number'>${(r.kontribusi*100).toFixed(2)}%<span class='abc-mini-bar' aria-hidden='true'><i style='width:${Math.min(100,r.kontribusi*100)}%'></i></span></td><td class='abc-number'>${(r.cum*100).toFixed(2)}%</td><td><span class="abc-category abc-category-${r.abc}">${r.abc}</span></td><td class='abc-number ${r.stokSaatIni!==null&&r.stokSaatIni<=0?'abc-stock-empty':''}'>${r.stokSaatIni===null?'—':r.stokSaatIni.toLocaleString('id-ID')}</td><td class='abc-coverage'>${abcCoverageLabel(r)}</td><td><span class='abc-priority ${r.priority==='HIGH PRIORITY'?'is-high':''}'>${r.priority==='HIGH PRIORITY'?'Tinggi':r.priority==='MEDIUM'?'Sedang':'Rendah'}</span></td><td><span class='abc-stock-status ${['SEGERA ORDER','RESTOCK PRIORITAS'].includes(r.rekom)?'needs-review':''}'>${esc(r.rekom==='CEK DATA STOK'?'Stok belum tersedia':r.rekom==='SEGERA ORDER'?'Segera order':r.rekom==='RESTOCK PRIORITAS'?'Perlu restock':r.rekom==='CUKUP'?'Cukup':'Tinjau stok berlebih')}</span></td></tr>`).join("")||"<tr><td colspan='10'><div class='state'>Tidak ada SKU sesuai periode atau filter. Coba ubah pencarian atau tujuan.</div></td></tr>";
tbody?.querySelectorAll("[data-abc-row]").forEach(el=>{el.onchange=e=>{const sku=decodeURIComponent(String(e.target?.dataset?.abcRow||""));if(!sku)return;if(e.target.checked)ABC_STATE.selectedRows.add(sku);else ABC_STATE.selectedRows.delete(sku);updateAbcSummaryAndBodyOnly();};});
tbody?.querySelectorAll("[data-abc-sku]").forEach(el=>{el.onclick=e=>{const sku=decodeURIComponent(String(e.currentTarget?.dataset?.abcSku||""));if(!sku)return;navigateTo(`/sku/${encodeURIComponent(sku)}`);};});
const pager=document.getElementById("abcPager");const totalPage=isAllPageSize?1:Math.max(1,Math.ceil(dataRows.length/pageSize));if(pager)pager.innerHTML=`<span>${dataRows.length?start+1:0}–${Math.min(start+pageSize,dataRows.length)} dari ${dataRows.length} SKU · Halaman ${isAllPageSize?1:ABC_STATE.page}/${totalPage}</span><div class='row'><button id='abcPrev' class='btn-ghost' ${isAllPageSize||ABC_STATE.page<=1?"disabled":""}>Sebelumnya</button><button id='abcNext' class='btn-ghost' ${isAllPageSize||ABC_STATE.page>=totalPage?"disabled":""}>Berikutnya</button></div>`;
document.getElementById("abcPrev")?.addEventListener("click",()=>{if(isAllPageSize)return;ABC_STATE.page=Math.max(1,ABC_STATE.page-1);updateAbcSummaryAndBodyOnly();});
document.getElementById("abcNext")?.addEventListener("click",()=>{if(isAllPageSize)return;ABC_STATE.page=Math.min(totalPage,ABC_STATE.page+1);updateAbcSummaryAndBodyOnly();});
}

let personalProfileRequest=0,personalProfileSaving=false;
function updatePersonalProfileSummary(profile){
 const name=profile.full_name||profile.username||'Akun Anda';
 const text=(id,value)=>{const element=document.getElementById(id);if(element)element.textContent=value;};
 text('profileAvatar',profileInitials(name));text('profileDisplayName',name);text('profileRoleBadge',profile.role||'Pengguna');text('profileDisplayEmail',profile.email||'Email belum tersedia');
 const badge=document.getElementById('profilePhoneBadge');if(badge){badge.dataset.connected=String(!!profile.phone);badge.innerHTML='<span aria-hidden="true"></span>';badge.append(document.createTextNode(profile.phone?'Nomor tersimpan':'Belum ada nomor'));}
 text('profilePhoneSummary',profile.phone?'+'+profile.phone:'Tambahkan nomor agar bot dapat mengenali akun Anda.');
}
async function loadPersonalProfile(){
 const form=document.getElementById('profileForm'),status=document.getElementById('profileStatus'),reload=document.getElementById('profileReload'),cancel=document.getElementById('profileCancel');if(!form||personalProfileSaving)return;
 const request=++personalProfileRequest,generation=authRequestGeneration,fields=['full_name','username','phone'];
 const message=(text,state='idle')=>{status.textContent=text;status.dataset.state=state;};
 form.reset();form.onsubmit=null;form.oninput=null;message('Memuat profil…','loading');form.setAttribute('aria-busy','true');reload.disabled=true;cancel.disabled=true;if(window.lucide)window.lucide.createIcons();
 updatePersonalProfileSummary({});
 form.querySelectorAll('input,button[type=submit]').forEach(input=>input.disabled=true);
 try{
  const response=await fetch('/api/profile',{headers:await getAuthHeaders(),cache:'no-store'}),data=await response.json();
  if(request!==personalProfileRequest||generation!==authRequestGeneration)return;
  if(!response.ok||!data.success)throw Error(data.message||'Gagal memuat profil.');
  let profile=data.profile;
  const button=document.getElementById('profileSave');
  const dirty=()=>fields.some(field=>String(form.elements.namedItem(field).value)!==String(profile[field]||''));
  const controls=()=>{const changed=dirty();button.disabled=personalProfileSaving||!changed;cancel.disabled=personalProfileSaving||!changed;reload.disabled=personalProfileSaving;fields.forEach(field=>form.elements.namedItem(field).disabled=personalProfileSaving||(field==='phone'&&!profile.phoneAvailable));};
  const fill=()=>{for(const field of [...fields,'email','role'])form.elements.namedItem(field).value=profile[field]||'';form.elements.email.disabled=false;form.elements.role.disabled=false;updatePersonalProfileSummary(profile);controls();};
  fill();message(profile.phoneAvailable?'Semua perubahan telah tersimpan.':'Kolom nomor WhatsApp belum tersedia. Hubungi administrator.',profile.phoneAvailable?'idle':'error');
  form.oninput=()=>{controls();message(dirty()?'Ada perubahan yang belum disimpan.':'Semua perubahan telah tersimpan.');};
  cancel.onclick=()=>{if(personalProfileSaving)return;fill();message('Perubahan dibatalkan.');};
  reload.onclick=()=>{if(dirty())showConfirmModal({title:'Muat ulang profil?',message:'Perubahan yang belum disimpan akan dibatalkan.',confirmText:'Muat ulang',cancelText:'Kembali',onConfirm:()=>loadPersonalProfile()});else loadPersonalProfile();};
  form.onsubmit=async e=>{
   e.preventDefault();if(personalProfileSaving||!dirty()||generation!==authRequestGeneration)return;
   const payload={full_name:form.elements.full_name.value,username:form.elements.username.value};if(profile.phoneAvailable)payload.phone=form.elements.phone.value;
   personalProfileSaving=true;controls();button.textContent='Menyimpan…';form.setAttribute('aria-busy','true');message('Menyimpan perubahan…','loading');
   try{
    const response=await fetch('/api/profile',{method:'PATCH',headers:{...await getAuthHeaders(),'Content-Type':'application/json'},body:JSON.stringify(payload)}),data=await response.json();
    if(generation!==authRequestGeneration)return;if(!response.ok||!data.success)throw Error(data.message||'Gagal menyimpan profil.');
    profile=data.profile;fill();renderSidebarProfile(profile,user);setCurrentUser({...getCurrentUser(),...toUserSnapshot(profile,user)});message('Profil berhasil diperbarui.','success');
    logActivitySafe({action:'UPDATE_PROFILE',module:'Profil',detail:'Memperbarui profil pribadi',status:'SUCCESS'});
   }catch(error){if(generation===authRequestGeneration)message(error.message,'error');}
   finally{personalProfileSaving=false;if(generation===authRequestGeneration){controls();button.textContent='Simpan perubahan';form.setAttribute('aria-busy','false');}}
  };
 }catch(error){if(request===personalProfileRequest&&generation===authRequestGeneration){message(error.message,'error');reload.onclick=()=>loadPersonalProfile();}}
 finally{if(request===personalProfileRequest&&generation===authRequestGeneration){form.setAttribute('aria-busy','false');reload.disabled=false;}}
}

function workspaceColumnKind(label){
 const value=String(label||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 if(/^(qty|quantity|jumlah|stok|stock|saldo|total qty|stok awal|stok akhir|pengeluaran|selisih|internal stock transfer|replenishment)( |$)/.test(value))return 'number';
 if(/^sku( |$)/.test(value))return 'sku';
 if(/^(lokasi|location|rak|from|to)( |$)/.test(value))return 'location';
 if(/^(nama barang|nama produk|description)/.test(value))return 'name';return '';
}
function polishWorkspaceTables(root){
 const tables=[...(root.matches?.('table')?[root]:[]),...(root.querySelectorAll?.('table')||[])];
 const parent=root.closest?.('table');if(parent&&!tables.includes(parent))tables.push(parent);
 for(const table of tables){
  if(table.closest('#stockEntryApp,.sheet-input-grid')||table.matches('.balikan-table'))continue;
  table.classList.add('workspace-table');
  const headers=[...(table.tHead?.rows[0]?.cells||[])],kinds=headers.map(cell=>workspaceColumnKind(cell.textContent));
  headers.forEach((cell,index)=>{if(kinds[index])cell.classList.add('ui-col-'+kinds[index]);});
  for(const row of table.querySelectorAll('tbody tr:not([data-ui-row])')){row.dataset.uiRow='1';[...row.cells].forEach((cell,index)=>{if(kinds[index]&&cell.colSpan===1)cell.classList.add('ui-col-'+kinds[index]);});}
 }
}
function polishWorkspaceTools(root){
 const groups=[...(root.matches?.('.mv-filters,.mv-toolbar:not(.mv-bulkbar),.archive-filters')?[root]:[]),...(root.querySelectorAll?.('.mv-filters,.mv-toolbar:not(.mv-bulkbar),.archive-filters')||[])];
 for(const group of groups){
  if(group.dataset.uiTools||!group.querySelector('select')||group.closest('#stockEntryApp')||group.matches('.balikan-controls'))continue;
  group.dataset.uiTools='1';group.classList.add('workspace-tools');if([...group.children].some(child=>child.matches('input:not([type=checkbox])')))group.classList.add('workspace-tools-with-search');
  if(!group.id)group.id='workspaceTools'+(++workspaceToolsId);
  const button=document.createElement('button');button.type='button';button.className='btn-ghost workspace-filter-toggle';button.textContent='Filter & tampilan';button.setAttribute('aria-controls',group.id);button.setAttribute('aria-expanded','false');group.classList.add('workspace-tools-collapsible');
  button.onclick=()=>{const expanded=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(expanded));group.classList.toggle('workspace-tools-expanded',expanded);};
  group.before(button);
 }
}
let workspaceToolsId=0;
function mountWorkspacePresentation(){
 const root=document.getElementById('mainContentPages');if(!root)return;
 const pending=new Set();let frame=0;
 const polish=node=>{polishWorkspaceTables(node);polishWorkspaceTools(node);};polish(root);
 const observer=new MutationObserver(records=>{for(const record of records){if(record.addedNodes.length&&record.target instanceof Element)pending.add(record.target);}if(!pending.size||frame)return;frame=requestAnimationFrame(()=>{frame=0;const nodes=[...pending];pending.clear();nodes.forEach(polish);});});
 observer.observe(root,{childList:true,subtree:true});
}
mountWorkspacePresentation();

function describeEditableTableCell(cell){
 if(cell.closest('#stockEntryApp,#rejectEntryApp'))return null;
 let scope,field,row,value,number=false,sheet='',rowNumber;
 const input=cell.querySelector('input:not([data-grid-editor]),textarea:not([data-grid-editor])'),d=cell.dataset;
 if(cell.hasAttribute('data-mvm-readonly'))return {scope:'movement-session',value:cell.textContent,editable:false,selectable:true};
 if(d.gridReadonly&&cell.closest('#page-balikan-store')){const tr=cell.closest('tr'),sheet=tr?.dataset.sheetName,rowNumber=Number(tr?.dataset.rowNumber),row=(window.BALIKAN_ROWS||[]).find(item=>Number(item.rowNumber)===rowNumber&&getBalikanActiveSheetName(item)===sheet);if(!row)return null;return {scope:'balikan',key:JSON.stringify(['balikan-read',sheet,rowNumber,d.gridReadonly]),field:d.gridReadonly,rowNumber,sheet,rowRef:row,value:row[d.gridReadonly]??'',editable:false,selectable:true};}
 if(d.archiveCol){const source=getArchiveActiveSource(),grid=source&&ARCHIVE_STATE.cache[buildArchiveCacheKey(source.spreadsheetId,ARCHIVE_STATE.selectedSheet)];return archiveCellDescriptor(cell,grid,archiveScope(),ARCHIVE_STATE.selectedSheet,source?.spreadsheetId);}
if(input?.disabled)return null;
 if(d.detailLedger){scope='sku-detail-'+d.detailLedger;field=d.field;rowNumber=Number(d.row);row=SKU_DETAIL_EDIT_STATE.rows[d.detailLedger]?.find(item=>item.rowNumber===rowNumber);if(!row||!row._rawCells||['stockout','dokumen'].includes(field))return null;value=row._rawCells[field];}
 else if(d.rejectLedger){scope='reject-'+d.rejectLedger;field=d.field;rowNumber=Number(d.row);row=BARANG_REJECT_STATE[d.rejectLedger]?.find(item=>Number(item.rowNumber)===rowNumber);value=row?.[field];}
 else if(d.mvCell){scope='transaction-'+d.mode;field=d.field;rowNumber=Number(d.row);row=TABLE_STATE[d.mode]?.rows.find(item=>item.rowNumber===rowNumber);value=row?._rawCells?.[field];}
 else if(cell.hasAttribute('data-asset-cell')){scope='asset';sheet=d.sheet;field=d.field;rowNumber=Number(d.row);row=ASSET_STORE_STATE.cache[sheet]?.rows.find(item=>item.__rowNumber===rowNumber);value=row?.[field];}
 else if(d.gridBalikanField){scope='balikan';sheet=d.gridBalikanSheet;field=d.gridBalikanField;rowNumber=Number(d.gridBalikanRow);if(['queued','saving','error'].includes(cell.dataset.saveState))return null;row=(window.BALIKAN_ROWS||[]).find(item=>Number(item.rowNumber)===rowNumber&&getBalikanActiveSheetName(item)===sheet);value=row?.[field];}
 else if(d.mvhField||input?.dataset.mvhEdit){scope='movement-history';field=d.mvhField||input.dataset.mvhEdit;rowNumber=Number(d.row||input.dataset.row);row=MOVEMENT_HISTORY_REMOTE.rows.find(item=>Number(item.rowNumber)===rowNumber);if(!['tanggal','from','to','stok_lokasi_awal','stok_aktual'].includes(field))return null;value=field==='tanggal'?normalizeMovementDate(row?.[field]):row?.[field];}
 else if(d.cchField||input?.dataset.cchEdit){scope='cycle-history';field=d.cchField||input.dataset.cchEdit;rowNumber=Number(d.row||input.dataset.row);row=CYCLE_HISTORY_REMOTE.rows.find(item=>Number(item.rowNumber)===rowNumber);value=row?.[field];}
 else if(input?.dataset.cc){if(CYCLE_STATE.submitting)return null;scope='cycle-session';field=input.dataset.cc==='ct'?'catatan':'aktual';rowNumber=Number(input.dataset.idx);row=CYCLE_STATE.sessionItems[rowNumber];value=row?.[field];}
 else if(input?.dataset.mvm){if(MOVEMENT_STATE.submitting)return null;scope='movement-session';field=input.dataset.mvm==='akt'?'stokAktual':'to';rowNumber=Number(input.dataset.idx);row=MOVEMENT_STATE.sessionItems[rowNumber];value=row?.[field];}
 else if(cell.hasAttribute('data-pdf-item')&&cell.isContentEditable){if(PDF_TRANSFER_STATE.isImporting)return null;scope='pdf-draft';rowNumber=Number(d.pdfItem);field=d.field;row=PDF_TRANSFER_STATE.items[rowNumber];value=row?.[field];}
 else return null;
 if(!row||!field)return null;
 number=['qty','aktual','stok','stokAktual','stok_lokasi_awal','stok_aktual','stokBulky','stokRetail','diterima','batal','tolak'].includes(field)||/^(qty|quantity|jumlah|harga|nilai)$/i.test(field);
 const identity=scope.endsWith('-session')?row.sku+'|'+row.lokasi:rowNumber;
 return {scope,key:JSON.stringify([scope,sheet,identity,field]),field,rowNumber,sheet,rowRef:row,skuBefore:String(row.sku??row.SKU??''),rejectExpected:scope.startsWith('reject-')?Object.fromEntries((scope==='reject-masuk'?REJECT_IN_COLUMNS:REJECT_OUT_COLUMNS).map(([,field])=>[field,row[field]??''])):null,rowSnapshot:scope==='asset'?ASSET_STORE_STATE.cache[sheet].columns.map(col=>String(row[col]??'')):null,value:value??'',number,validate(value){
  if(value.length>10000)throw Error('Nilai maksimal 10000 karakter.');if(value.startsWith('='))throw Error('Rumus belum didukung pada tabel data.');
  if(number&&value.trim()!==''&&(!Number.isFinite(Number(value))||Number(value)<0))throw Error('Qty/stok harus berupa angka nol atau positif.');
  if(scope==='movement-history'&&field==='tanggal'&&!isValidMovementDate(value))throw Error('Tanggal harus berformat YYYY-MM-DD.');
 }};
}
async function saveEditableTableChanges(scope,patches,acknowledge){
 const generation=authRequestGeneration;
 if(scope.startsWith('archive:')){
  const first=patches[0];if(scope!==archiveScope()||patches.some(patch=>patch.spreadsheetId!==first.spreadsheetId||patch.sheet!==first.sheet))throw Error('Sheet aktif berubah.');
  const response=await fetch('/api/archive-data',{method:'POST',headers:{...await getAuthHeaders(),'Content-Type':'application/json'},body:JSON.stringify({spreadsheetId:first.spreadsheetId,sheet:first.sheet,edits:patches.map(patch=>({row:patch.rowNumber,column:archiveAddress(patch.field+'1').column,before:patch.before,value:patch.value}))}),signal:AbortSignal.timeout(90000)}),result=await response.json().catch(()=>({}));
  if(!response.ok||!result.success)throw Error(result.message||'Penyimpanan belum terkonfirmasi. Periksa sheet sebelum mengulang.');if(generation!==authRequestGeneration)throw Error('Sesi berubah.');
  for(const patch of patches){patch.rowRef.__raw[patch.field]=patch.value;patch.rowRef[patch.field]=result.cells?.find(cell=>cell.address===patch.field+patch.rowNumber)?.value??patch.value;acknowledge(patch);if(patch.cell?.isConnected)patch.cell.textContent=String(patch.rowRef[patch.field]);}
  ARCHIVE_STATE.filterOptionCache={};ARCHIVE_STATE.lastLoadedAt[buildArchiveCacheKey(first.spreadsheetId,first.sheet)]=new Date().toISOString();logActivitySafe({action:'UPDATE_ARCHIVE_CELLS',module:'Arsip',detail:`${first.sheet}: ${patches.length} sel diperbarui`,status:'SUCCESS'});return;
 }
 const typed=patch=>patch.number?(patch.value.trim()===''?'':Number(patch.value)):patch.value;
 const request=async(path,body,method='POST')=>{
  if(generation!==authRequestGeneration)throw Error('Sesi berubah.');
  let headers;try{headers=await getAuthHeaders();}catch{throw Error('Sesi belum dapat diverifikasi. Data belum dikirim; draf tetap tersedia. Coba kembali setelah koneksi pulih.');}
  if(generation!==authRequestGeneration)throw Error('Sesi berubah.');
  // Allow the server's audit, row verification and Google write to complete.
  const timeoutMs=scope.startsWith('transaction-')||scope.startsWith('sku-detail-')?180000:90000;
  let response,data;
  try{response=await fetch(path,{method,headers:{...headers,'Content-Type':'application/json','X-WMS-Editor':'INLINE_EDIT'},body:JSON.stringify(body),signal:AbortSignal.timeout(timeoutMs)});data=await response.json();}
  catch(error){if(['TimeoutError','AbortError','SyntaxError'].includes(error?.name)||error instanceof TypeError)throw Error('Penyimpanan belum terkonfirmasi karena koneksi lambat atau terputus. Draf tetap tersedia. Periksa data sumber dan Activity Log sebelum mengirim ulang.');throw error;}
  if(!response.ok||!data?.success)throw Error(data?.message||'Penyimpanan belum terkonfirmasi. Periksa data sumber sebelum mengirim ulang.');if(generation!==authRequestGeneration)throw Error('Sesi berubah.');return data;
 };
 for(const patch of patches){
  let live=patch.rowRef;
  if(scope==='balikan')live=(window.BALIKAN_ROWS||[]).find(row=>Number(row.rowNumber)===patch.rowNumber&&getBalikanActiveSheetName(row)===patch.sheet);
  if(scope==='movement-history'||scope==='cycle-history')live=(scope==='movement-history'?MOVEMENT_HISTORY_REMOTE:CYCLE_HISTORY_REMOTE).rows.find(row=>Number(row.rowNumber)===patch.rowNumber);
  const value=scope==='movement-history'&&patch.field==='tanggal'?normalizeMovementDate(live?.[patch.field]):(scope.startsWith('transaction-')||scope.startsWith('sku-detail-'))?live?._rawCells?.[patch.field]:live?.[patch.field];
  if(scope!=='asset'&&(!live||String(live.sku??live.SKU??'')!==patch.skuBefore||String(value??'')!==patch.before))throw Error('Data sumber berubah. Batalkan draf lalu pilih ulang data.');
 }
 const groups=new Map();for(const patch of patches){const key=JSON.stringify([patch.sheet,patch.rowNumber]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(patch);}
 if(scope.endsWith('-session')||scope==='pdf-draft'){
  const rows=scope==='cycle-session'?CYCLE_STATE.sessionItems:scope==='movement-session'?MOVEMENT_STATE.sessionItems:PDF_TRANSFER_STATE.items;
  if(patches.some(patch=>!rows.includes(patch.rowRef)))throw Error('Baris sesi berubah atau sudah dihapus. Batalkan perubahan lalu pilih ulang.');
  if((scope==='cycle-session'&&CYCLE_STATE.submitting)||(scope==='movement-session'&&MOVEMENT_STATE.submitting)||(scope==='pdf-draft'&&PDF_TRANSFER_STATE.isImporting))throw Error('Transaksi sedang dikirim.');
  patches.forEach(patch=>{patch.rowRef[patch.field]=typed(patch);acknowledge(patch);});
  if(scope==='cycle-session')renderCycleSessionTable();else if(scope==='movement-session')renderMovementSessionTable();else renderImportPdfTransferPage();return;
 }
 if(scope.startsWith('reject-')){
  const kind=scope.slice(7),edits=[...groups.values()].map(items=>({rowNumber:items[0].rowNumber,expected:items[0].rejectExpected,updates:Object.fromEntries(items.map(patch=>[patch.field,typed(patch)]))})),payload={operation:'update',kind,edits},key=JSON.stringify(payload);if(!REJECT_REQUEST_IDS.has(key))REJECT_REQUEST_IDS.set(key,crypto.randomUUID());const data=await request('/api/reject-entry',{id:REJECT_REQUEST_IDS.get(key),...payload});for(const patch of patches){patch.rowRef[patch.field]=typed(patch);acknowledge(patch);}REJECT_REQUEST_IDS.delete(key);await loadBarangRejectData({force:true,background:true});
 }else if(scope==='balikan'){
  const sheets=new Map();for(const rowPatches of groups.values()){const sheet=rowPatches[0].sheet;if(!sheets.has(sheet))sheets.set(sheet,[]);sheets.get(sheet).push(rowPatches);}
  for(const [sheet,rows]of sheets){const data=await request('/api/balikan-store/bulk-update',{sheetName:sheet,edits:rows.map(items=>({rowNumber:items[0].rowNumber,updates:Object.fromEntries(items.map(p=>[p.field,typed(p)]))}))});
   const failed=data.failed||[];for(const items of rows)for(const patch of items){if(failed.some(item=>Number(item.rowNumber)===patch.rowNumber&&(!item.field||item.field===patch.field)))continue;updateBalikanLocalRow(patch.rowNumber,patch.field,typed(patch),sheet);acknowledge(patch);}if(failed.length)throw Error('Sebagian kolom Balikan Store gagal disimpan.');
  }const visible=getBalikanVisibleRows();renderBalikanSummaryInfo(visible.rows,visible.baseRows);
 }else if(scope==='asset'){
  for(const items of groups.values()){
   const {sheet,rowNumber}=items[0],parsed=ASSET_STORE_STATE.cache[sheet],row=parsed?.rows.find(item=>item.__rowNumber===rowNumber);if(!row)throw Error('Baris Asset berubah. Muat ulang data.');
   if(items.some(patch=>String(row[patch.field]??'')!==patch.before||JSON.stringify(parsed.columns.map(col=>String(row[col]??'')))!==JSON.stringify(patch.rowSnapshot)))throw Error('Data Asset berubah. Batalkan draf lalu edit ulang.');
   const expected=parsed.columns.map(field=>String(row[field]??'')),values=parsed.columns.map(field=>items.find(p=>p.field===field)?.value??String(row[field]??''));
   await request('/api/asset-store/rows',{sheetName:sheet,columns:parsed.columns,rowNumber,expected,values},'PATCH');items.forEach(patch=>{row[patch.field]=patch.value;acknowledge(patch);});
  }
 }else if(scope.startsWith('transaction-')||scope.startsWith('sku-detail-')){
  const mode=scope.endsWith('-in')?'in':'out',moduleName=mode==='in'?'barang-masuk':'barang-keluar';
  for(const items of groups.values()){
   const rowNumber=items[0].rowNumber,fromDetail=scope.startsWith('sku-detail-');if(fromDetail&&(SKU_DETAIL_EDIT_STATE.rows[mode].every(row=>row!==items[0].rowRef)))throw Error('Detail SKU berubah. Batalkan draf sebelum menyimpan.');const expectedRows=fromDetail?{[rowNumber]:{sku:items[0].skuBefore,cells:{tanggal:items[0].rowRef._rawCells.tanggal??'',from:items[0].rowRef._rawCells.from??'',to:items[0].rowRef._rawCells.to??'',...Object.fromEntries(items.map(patch=>[patch.field,patch.before]))}}}:undefined;await request(`/api/${moduleName}/bulk-update`,{rowNumbers:[rowNumber],updates:Object.fromEntries(items.map(patch=>[patch.field,typed(patch)])),...(expectedRows?{expectedRows}:{})});
   items.forEach(patch=>{const value=typed(patch);patch.rowRef[patch.field]=value;patch.rowRef._rawCells[patch.field]=value;updateLocalRow(moduleName,rowNumber,patch.field,value);updateCacheRow(moduleName,rowNumber,patch.field,value);if(scope.startsWith('sku-detail-')){const detailRows=SKU_DETAIL_EDIT_STATE.rows[mode],index=detailRows.indexOf(patch.rowRef),sheet=mode==='in'?'Barang Masuk':'Barang Keluar';if(index>=0&&SKU_DETAIL_EDIT_STATE.payload?.sources?.[sheet]?.[index])SKU_DETAIL_EDIT_STATE.payload.sources[sheet][index][patch.field]=value;}acknowledge(patch);});
  }TRANSACTION_PAGE_CACHE.clearSource(transactionSource(mode));DASHBOARD_SUMMARY=null;if(scope.startsWith('sku-detail-')){refreshSkuDetailLedger(mode);logActivitySafe({action:mode==='in'?'EDIT_BARANG_MASUK':'EDIT_BARANG_KELUAR',module:'Detail SKU',detail:`Edit ${patches.length} sel transaksi SKU ${SKU_DETAIL_EDIT_STATE.sku}`,status:'SUCCESS'});void syncInventorySourcesForRefresh({onlySources:[mode==='in'?'barangMasuk':'barangKeluar'],shouldContinue:()=>generation===authRequestGeneration}).catch(()=>{});}
 }else{
  const movement=scope==='movement-history',rows=movement?MOVEMENT_HISTORY_REMOTE.rows:CYCLE_HISTORY_REMOTE.rows;
  for(const patch of patches){const field=movement?({stok_lokasi_awal:'stokDiLokasiAwal',stok_aktual:'stokAktual'}[patch.field]||patch.field):patch.field;
   await request(`/api/${movement?'movement':'cycle-count'}/cell`,{rowNumber:patch.rowNumber,field,value:typed(patch)},'PATCH');const row=rows.find(item=>Number(item.rowNumber)===patch.rowNumber);if(row)row[patch.field]=typed(patch);const draft=(movement?HISTORY_EDIT_STATE.movement:HISTORY_EDIT_STATE.cycle)[patch.rowNumber];if(draft)draft[patch.field]=typed(patch);acknowledge(patch);
  }if(movement){patches.forEach(p=>delete HISTORY_EDIT_STATE.movement[p.rowNumber]);renderMovementHistory();}else{patches.forEach(p=>delete HISTORY_EDIT_STATE.cycle[p.rowNumber]);renderCycleHistory();}
 }
 logActivitySafe({action:'GRID_EDIT',module:scope,detail:`Menyimpan ${patches.length} perubahan sel`,status:'SUCCESS'});
}
function applyMovementDraftChanges(scope,patches){
 const cycle=scope==='cycle-session',kind=cycle?'cycle-count':'movement',state=cycle?CYCLE_STATE:MOVEMENT_STATE;
 if(!['cycle-session','movement-session'].includes(scope)||!canCrud()||!state.sessionActive||state.submitting)throw Error('Sesi tidak tersedia.');
 if(patches.some(({target})=>!state.sessionItems.includes(target.rowRef)))throw Error('Baris sesi berubah. Pilih ulang barang.');
 patches.forEach(({target,value})=>target.validate?.(String(value)));
 patches.forEach(({target,value})=>{target.rowRef[target.field]=target.number?(String(value).trim()===''?(cycle?null:''):Number(value)):String(value);});
 persistInventoryDraft(kind);
 if(cycle){
  const changedRows=new Set(patches.map(({target})=>target.rowRef));
  for(const row of changedRows){
   const index=state.sessionItems.indexOf(row),tr=document.querySelector(`#ccSessionBody tr[data-idx='${index}']`);if(!tr)continue;
   const diff=tr.querySelector("[data-cc-cell='diff']"),status=tr.querySelector("[data-cc-cell='st']"),value=String((Number(row.aktual)-Number(row.stok))||0),badge=cycleDiffBadge(row);
   if(diff&&diff.textContent!==value)diff.textContent=value;
   if(status&&status.innerHTML!==badge)status.innerHTML=badge;
  }
 }
 const button=document.getElementById(cycle?'ccSubmitBtn':'mvSubmitBtn');if(button)button.disabled=!(cycle?canSubmitCycle():canSubmitMovement())||state.submitting;
}
function editableTableActionScope(target){
 const detailDelete=target.closest('[data-detail-delete]');if(detailDelete)return 'sku-detail-'+detailDelete.dataset.detailDelete;
 const rejectDelete=target.closest('[data-reject-delete]');if(rejectDelete)return 'reject-'+rejectDelete.dataset.rejectDelete;
 if(target.closest('#ccSubmitBtn,[data-cc-action="remove"]'))return 'cycle-session';
 if(target.closest('#mvSubmitBtn,[data-mvm-action="remove"]'))return 'movement-session';
 if(target.closest('#pdfTransferImportBtn,#pdfTransferResetBtn'))return 'pdf-draft';
 if(target.closest('[data-mvh-action]'))return 'movement-history';
 if(target.closest('[data-cch-action]'))return 'cycle-history';
 if(target.closest('[data-asset-action="delete"]'))return 'asset';
 const transaction=target.closest('[data-mv-delete],[data-mv-bulk-delete],[data-mv-bulk-edit]');
 if(transaction)return 'transaction-'+(transaction.dataset.mvDelete||transaction.dataset.mvBulkDelete||transaction.dataset.mvBulkEdit);
 return null;
}
let editableTablesController,tableFiltersController;
function setupEditableTableGrid(){
 if(editableTablesController)return;editableTablesController=mountEditableTables({root:document.getElementById('mainContentPages'),describe:describeEditableTableCell,save:saveEditableTableChanges,canEdit:canCrud,notify:toast,confirm:showConfirmModal,owner:inventoryDraftOwner,actionScope:editableTableActionScope,immediateDraft:scope=>scope==='movement-session'||scope==='cycle-session',applyDraft:applyMovementDraftChanges,autoSave:scope=>scope==='balikan'});
 tableFiltersController=mountTableFilters(document.getElementById('mainContentPages'),{remoteForTable:table=>archiveRemoteFilters(table)||transactionRemoteFilters(table)});
 window.addEventListener('auth:logout',()=>{movementStockSearch?.dispose();movementStockSearch=null;movementStockSearchOwner=null;editableTablesController?.reset();tableFiltersController?.reset();});
}

let balikanEntryController;
function setupBalikanEntry(){
 const root=document.getElementById('balikanEntryApp');if(!root||balikanEntryController||!inventoryDraftOwner())return;
 const generation=authRequestGeneration;
 balikanEntryController=mountBalikanEntry(root,{owner:inventoryDraftOwner(),getSheet:()=>window.currentTripSheet&&window.currentTripSheet!==BALIKAN_ALL_TRIP_VALUE?window.currentTripSheet:'',getColumns:()=>BALIKAN_STATE.dynamicColumnCache[window.currentTripSheet]||[],canWrite:()=>canCrud()&&!!BALIKAN_STATE.sheetCache[window.currentTripSheet],isCurrent:()=>generation===authRequestGeneration,confirm:showConfirmModal,notify:toast,beforeSave:()=>!editableTablesController?.hasChanges()&&!Object.values(BALIKAN_STATE.pendingEdits||{}).some(rows=>Object.keys(rows||{}).length),onSaved:async data=>{
  if(generation!==authRequestGeneration)return;
  logActivitySafe({action:'CREATE_BALIKAN_STORE',module:'Balikan Store',detail:`Tambah ${data.result.count} baris ke ${data.result.sheetName}`,status:'SUCCESS',metadata:{requestId:data.id}});
  delete BALIKAN_STATE.sheetCache[data.result.sheetName];delete BALIKAN_STATE.sheetChecksums[data.result.sheetName];
  if(window.currentTripSheet===data.result.sheetName){Object.assign(BALIKAN_STATE,{highlightRowNumber:null,highlightSheetName:'',selectedSkuRowNumber:null,selectedSkuSheetName:'',selectedSkuValue:'',saveStatus:{},lastCheckedRowId:null,lastCheckedSheetName:''});BALIKAN_STATE.lastRenderedChecksum='';await loadBalikanRows({force:true,throwOnError:true});}
 }});
}

function appendTransactionRules(params,filters){const rules=filters?.__remoteRules||{};if(Object.keys(rules).length)params.set('columnRules',JSON.stringify(rules));const sort=filters?.__remoteSort;if(sort){params.set('columnSort',sort.field);params.set('columnDirection',String(sort.dir));}}
function transactionRemoteFilters(table){
 const container=table.closest('#inResults,#outResults');if(!container)return null;const mode=container.id==='inResults'?'in':'out',st=TABLE_STATE[mode],headers=[...table.tHead.rows[0].cells],offset=headers[0]?.querySelector('input[type=checkbox]')?1:0,fields=st.columns?.length?st.columns:(mode==='in'?BARANG_MASUK_PRESENTATION_COLUMNS:BARANG_KELUAR_PRESENTATION_COLUMNS),field=col=>fields[col-offset],index=key=>fields.indexOf(key)+offset;
 return {state:()=>({rules:Object.fromEntries(Object.entries(st.remoteRules||{}).filter(([key])=>fields.includes(key)).map(([key,rule])=>[index(key),rule])),sort:st.remoteSort&&fields.includes(st.remoteSort.field)?{col:index(st.remoteSort.field),dir:st.remoteSort.dir}:null}),
 values:async(col,signal)=>{const key=field(col);if(!key)return [];const params=new URLSearchParams({facet:key,limit:'25',includeSummary:'0',q:(mode==='in'?inSearch:outSearch)?.value||''});appendTransactionRules(params,transactionFilters(mode));const {res,data}=await fetchJsonSafe((mode==='in'?'/api/barang-masuk':'/api/barang-keluar')+'?'+params,{signal});if(!res.ok||!data?.success||!Array.isArray(data.facetValues))throw Error('Pilihan filter belum tersedia');return data.facetValues;},
 apply:async(rules,sort)=>{st.remoteRules=Object.fromEntries(Object.entries(rules).filter(([col])=>field(Number(col))).map(([col,rule])=>[field(Number(col)),rule]));st.remoteSort=sort&&field(sort.col)?{field:field(sort.col),dir:sort.dir}:null;await loadTransactionTablePage(mode,{page:1});}};
}

function archiveRemoteFilters(table){
 if(!table.matches('.archive-sheet-grid'))return null;
 const source=getArchiveActiveSource(),grid=source&&ARCHIVE_STATE.cache[buildArchiveCacheKey(source.spreadsheetId,ARCHIVE_STATE.selectedSheet)];if(!grid)return null;
 const fields=grid.columns||[],field=col=>fields[col-1];
 return {state:()=>({rules:Object.fromEntries(fields.flatMap((key,index)=>{const rule=archiveSpreadsheetRule(ARCHIVE_STATE.columnFilters[key]);return rule?[[index+1,rule]]:[];})),sort:ARCHIVE_STATE.sortColumn?{col:fields.indexOf(ARCHIVE_STATE.sortColumn)+1,dir:ARCHIVE_STATE.sortDirection==='desc'?-1:1}:null}),
 values:async col=>archiveFilterValues(grid,field(col),{filters:ARCHIVE_STATE.columnFilters,search:ARCHIVE_STATE.search,columnFilter:ARCHIVE_STATE.columnFilter}),
 apply:async(rules,sort)=>{if(archiveDraftGuard())return false;ARCHIVE_STATE.columnFilters=Object.fromEntries(Object.entries(rules).filter(([col])=>field(Number(col))).map(([col,rule])=>[field(Number(col)),{mode:'spreadsheet',...rule}]));ARCHIVE_STATE.sortColumn=sort&&field(sort.col)||'';ARCHIVE_STATE.sortDirection=sort?.dir===-1?'desc':'asc';ARCHIVE_STATE.page=1;ARCHIVE_STATE.openFilterColumn='';renderArchiveTableOnly();}};
}
