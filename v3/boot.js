/* ============================================================
   boot.js — أول ملف يُحمَّل. يقرأ بيانات المحل من IndexedDB (AzizShopMain)
   ثم يشغّل بقية الملفات بالترتيب نفسه المكتوب في index.html (type="text/x-defer").
   حالة الطوارئ فقط: إن كان المخزن فارغاً ووُجد shop3 في localStorage (جهاز عمل عليه التطبيق
   قبل أن يتوفر IndexedDB) نبدأ منه وتُكتب النسخة في IndexedDB عند أول حفظ.
   ============================================================ */
(function () {
  const B = window.__BOOT = { raw: null, idb: false };
  const LS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const flagged = LS('shopIdb') == '1';   // سبق نقل هذا الجهاز إلى IndexedDB
  let started = 0, scriptErr = 0;
  const open = () => new Promise((res, rej) => {
    const r = indexedDB.open('AzizShopMain', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
  });
  const get = (db, k) => new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const limit = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  async function read() {
    const db = await open();
    try {
      const v = await get(db, 'shop3');
      if (typeof v == 'string' && v) B.raw = v;
      else { const old = LS('shop3'); if (old) B.raw = old; }   // طوارئ فقط (انظر أعلى الملف)
      B.idb = true;
      try { localStorage.setItem('shopIdb', '1'); } catch (e) { }
    } finally {
      try { db.close(); } catch (e) { }
    }
  }
  function loadFail() {
    if (scriptErr) return;
    scriptErr = 1;
    document.body.innerHTML = '<div class="lockbox"><div class="card"><b>تعذّر تحميل ملفات التطبيق</b><p class="m">تحقق من الاتصال بالإنترنت ثم أعد المحاولة. بياناتك محفوظة ولم تُمسّ.</p><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div></div>';
  }
  function run() {
    if (started) return; started = 1;
    document.querySelectorAll('script[type="text/x-defer"]').forEach(o => {
      const s = document.createElement('script');
      s.src = o.getAttribute('src');
      s.async = false;
      s.onerror = loadFail;
      document.body.appendChild(s);
    });
  }
  function fail() {
    B.idb = false; B.raw = null;
    if (!flagged) return run();   // لم يُنقل بعد: نكمل بالطريقة القديمة (localStorage)
    document.body.innerHTML = '<div class="lockbox"><div class="card"><b>تعذّر فتح مخزن بيانات المحل</b><p class="m">أغلق التطبيق وأعد فتحه. بياناتك محفوظة ولم تُمسّ. إن تكرر ذلك فتحقق من المساحة الفارغة في الهاتف.</p><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div></div>';
  }
  const ready = new Promise(r => document.readyState == 'loading' ? document.addEventListener('DOMContentLoaded', () => r()) : r());
  Promise.all([limit(read(), 8000), ready]).then(run, fail);
})();