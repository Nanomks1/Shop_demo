/* ============================================================
   store.js — التخزين الرئيسي لبيانات المحل في IndexedDB (AzizShopMain / kv / shop3)
   بدل localStorage (حدّه نحو 5 ميغا). يُحمَّل قبل core.js ولا يعتمد على أي ملف.
   الكتابة مؤجَّلة 250ms ومجمّعة، وتُفرَّغ فوراً عند إخفاء الصفحة وقبل إعادة التحميل.
   إن تعذّر IndexedDB قبل أي نقل نعمل كما كان على localStorage.
   ============================================================ */
const IDBW = { on: !!(window.__BOOT && window.__BOOT.idb), last: null, pend: null, t: 0, busy: null, err: 0, quota: 0, usage: 0 };
if (IDBW.on) { IDBW.last = window.__BOOT.raw; window.__BOOT.raw = null; }
const stRaw = () => IDBW.on ? IDBW.last : localStorage.getItem('shop3');
const stPct = n => IDBW.on ? Math.min(100, Math.round(n / ((IDBW.quota || 5e8) / 100))) : Math.round(n / 5e4);
let ST_DB = null;
function stDb() {
  return ST_DB || (ST_DB = new Promise((res, rej) => {
    const r = indexedDB.open('AzizShopMain', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => {
      const db = r.result;
      db.onclose = () => { ST_DB = null; };
      db.onversionchange = () => { try { db.close(); } catch (e) { } ST_DB = null; };
      res(db);
    };
    r.onerror = () => { ST_DB = null; rej(r.error); };
    r.onblocked = () => { ST_DB = null; rej(new Error('blocked')); };
  }));
}
const stWrite = j => stDb().then(db => new Promise((res, rej) => {
  let t;
  try { t = db.transaction('kv', 'readwrite'); }
  catch (e) { ST_DB = null; try { db.close(); } catch (_) { } return rej(e); }
  t.objectStore('kv').put(j, 'shop3');
  t.oncomplete = () => res();
  t.onerror = t.onabort = () => { ST_DB = null; rej(t.error || new Error('abort')); };
}));
function stPut(j) {
  if (!IDBW.on) { localStorage.setItem('shop3', j); return; }
  IDBW.last = j; IDBW.pend = j;
  if (!IDBW.t) IDBW.t = setTimeout(stFlush, 250);
}
function stFlush() {
  clearTimeout(IDBW.t); IDBW.t = 0;
  if (!IDBW.on || IDBW.pend == null) return IDBW.busy || Promise.resolve();
  const j = IDBW.pend; IDBW.pend = null;
  IDBW.busy = (IDBW.busy || Promise.resolve()).then(() => stWrite(j).then(() => { IDBW.err = 0; }, () => {
    if (IDBW.pend == null) IDBW.pend = j;
    IDBW.err++; if (!IDBW.t) IDBW.t = setTimeout(stFlush, 3000);
    if (IDBW.err == 1 || IDBW.err % 20 == 0) { try { toast('تعذّر حفظ البيانات في ذاكرة الهاتف: خذ نسخة احتياطية وأعد فتح التطبيق', null, 10000); } catch (e) { } }
  }));
  return IDBW.busy;
}
const reloadNow = () => {
  try { if (typeof tpFlush == 'function') tpFlush(); } catch (e) { }
  return stFlush().then(() => location.reload(), () => location.reload());
};
addEventListener('pagehide', () => { stFlush(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState == 'hidden') stFlush(); });
try { if (IDBW.on && navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { IDBW.quota = e.quota || 0; IDBW.usage = e.usage || 0; }).catch(() => { }); } catch (e) { }