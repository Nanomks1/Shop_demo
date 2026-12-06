/* ============================================================
   invcolor.js — الألوان: اقتراح ألوان الموديل أولاً + قراءة اللون من الصورة (كاميرا أو معرض داخل التطبيق)
   يُحمَّل بعد barcode.js (يستعمل camErr و bcx) ويعتمد على csHex من invpochette.js.
   ============================================================ */
/* ---------- تفعيل وإخفاء زر «من الصورة» وفق إعداد المدير ---------- */
const colCamOn = () => typeof bcx == 'function' ? !!bcx('camCol') : true;
function colSyncAttr() { document.documentElement.dataset.colcam = colCamOn() ? '1' : '0'; }
colSyncAttr();
HK.render.push(colSyncAttr);
/* ---------- اقتراح الألوان لكل موديل (تظهر أولاً بعلامة ★) ---------- */
const colTop = cnt => Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 4);
function colSugPh() {   // الهواتف: ألوان نفس الموديل المسجلة سابقاً (تشمل المباع)، وإلا الأكثر استعمالاً
  const el = $('pm'), n = nz(el ? el.value : ''), b = FS.v.brand, mine = {}, all = {};
  S.items.forEach(i => {
    if (i.sec != 'phones' || !i.color) return;
    all[i.color] = (all[i.color] || 0) + 1;
    if (n && nz(i.name) == n && (!b || i.brand == b)) mine[i.color] = (mine[i.color] || 0) + 1;
  });
  const m = colTop(mine);
  return m.length ? { t: 'سبق لهذا الموديل', a: m } : { t: 'الأكثر استعمالاً', a: colTop(all) };
}
function colSugCs(id) {   // البوشيط: ألوان الموديل (الأقل مخزوناً أولاً)، وإلا الأكثر استعمالاً
  const i = id ? find(id) : null, own = i ? (csN(i).v || []).filter(x => x.c).sort((a, b) => a.n - b.n).map(x => x.c) : [];
  if (own.length) return { t: 'ألوان هذا الموديل', a: own };
  const all = {};
  S.items.forEach(x => { if (x.sec == 'case') (x.v || []).forEach(y => { if (y.c) all[y.c] = (all[y.c] || 0) + 1; }); });
  return { t: 'الأكثر استعمالاً', a: colTop(all) };
}
let CRT = 0;
function colRef() { clearTimeout(CRT); CRT = setTimeout(() => { if ($('cc') && !FS.add) chipsR(); }, 250); }   // تحديث الاقتراح أثناء كتابة الموديل دون مسح حقل الإضافة
/* ---------- اللون من الصورة ---------- */
const COL_BASE = ['أسود', 'أبيض', 'فضي', 'رمادي', 'أزرق', 'كحلي', 'سماوي', 'تركوازي', 'أخضر', 'أصفر', 'ذهبي', 'برتقالي', 'أحمر', 'وردي', 'بنفسجي', 'ليلكي', 'بني', 'بيج'];
function colLab(c) {
  const f = v => { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; };
  const R = f(c[0]), G = f(c[1]), B = f(c[2]), h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = h((R * .4124 + G * .3576 + B * .1805) / .95047), y = h(R * .2126 + G * .7152 + B * .0722), z = h((R * .0193 + G * .1192 + B * .9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const colRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/* أقرب 3 ألوان لقيمة RGB: من ألوان المحل المعروفة، ومن الأساسية الجديدة إن سُمح بإضافة وسوم */
function colNear(rgb) {
  const L0 = colLab(rgb), seen = new Set(), out = [];
  const add = (n, isNew) => {
    const h = csHex(n), k = nz(n);
    if (!/^#[0-9a-f]{6}$/i.test(h) || seen.has(k)) return; seen.add(k);
    const L1 = colLab(colRgb(h)), d = Math.hypot(.6 * (L0[0] - L1[0]), L0[1] - L1[1], L0[2] - L1[2]);
    out.push({ n, h, d, isNew });
  };
  S.tags.color.forEach(n => add(n, false));
  if (can('tags')) COL_BASE.forEach(n => add(n, true));
  return out.sort((a, b) => a.d - b.d).slice(0, 3);
}
let CCS = null, COLC = [], COL_URL = '', COL_RUN = 0;
function colCamStop() {
  COL_RUN++;
  if (CCS) { CCS.getTracks().forEach(t => t.stop()); CCS = null; }
  if (COL_URL) { try { URL.revokeObjectURL(COL_URL); } catch (e) { } COL_URL = ''; }
  const o = $('colcam'); if (o) o.remove();
  if (typeof ovSyncInert == 'function') ovSyncInert();
}
HK.hide.push(() => { clearTimeout(CRT); colCamStop(); });
function colCamFallback(msg) {
  const box = $('colbox'), sb = $('colshot'), res = $('colres');
  if (box) box.hidden = true;
  if (sb) sb.hidden = true;
  if (res) res.innerHTML = `<p class="rs">${esc(msg)}</p><p class="m" style="margin-top:4px">يمكنك اختيار صورة للهاتف أو البوشيط من المعرض لاكتشاف لونه تلقائياً:</p>`;
}
function colCam() {
  if (!colCamOn()) return toast('ميزة اللون من الصورة معطّلة من الإعدادات');
  colCamStop();
  const runId = ++COL_RUN;
  const o = document.createElement('div'); o.id = 'colcam'; o.className = 'colcam'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'التقاط اللون');
  o.innerHTML = `<div id="colbox" class="cc-box"><video id="colv" autoplay playsinline muted></video><img id="colimg" hidden alt="صورة اللون"><div class="cc-aim"></div></div>`
    + `<div class="cc-res" id="colres"><p class="m">ضع لون الهاتف أو الغطاء داخل المربع، ثم اضغط «التقاط اللون». تجنّب انعكاس الضوء.</p></div>`
    + `<div class="cc-acts"><button type="button" class="btn s" onclick="colCamStop()">إغلاق</button><button type="button" class="btn s" onclick="$('col_fi').click()">من المعرض</button><button type="button" id="colshot" class="btn" onclick="colShot()">التقاط اللون</button></div>`
    + `<input id="col_fi" type="file" accept="image/*" hidden onchange="colFromFile(this.files[0]);this.value=''">`;
  document.body.appendChild(o);
  if (typeof ovSyncInert == 'function') ovSyncInert();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    colCamFallback(camErr({ name: window.isSecureContext ? 'NotFoundError' : 'SecurityError' }));
    return;
  }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }).then(s => {
    if (!$('colcam') || runId !== COL_RUN) { s.getTracks().forEach(t => t.stop()); return; }
    CCS = s;
    const v = $('colv');
    if (v) { v.srcObject = s; v.play().catch(() => { }); }
  }).catch(e => {
    if ($('colcam') && runId === COL_RUN) colCamFallback(camErr(e));
  });
}
function colFromFile(f) {
  if (!f || !$('colcam')) return;
  if (CCS) { CCS.getTracks().forEach(t => t.stop()); CCS = null; }
  if (COL_URL) { try { URL.revokeObjectURL(COL_URL); } catch (e) { } }
  COL_URL = URL.createObjectURL(f);
  const im = $('colimg'), v = $('colv'), box = $('colbox'), sb = $('colshot');
  if (!im) return;
  im.onload = () => {
    if (v) v.hidden = true;
    im.hidden = false;
    if (box) box.hidden = false;
    if (sb) sb.hidden = false;
    colShot();
  };
  im.onerror = () => {
    try { URL.revokeObjectURL(COL_URL); } catch (e) { }
    COL_URL = '';
    toast('تعذر قراءة الصورة');
  };
  im.src = COL_URL;
}
function colShot() {
  const v = $('colv'), im = $('colimg'), aim = document.querySelector('#colcam .cc-aim');
  const useImg = !!(im && !im.hidden && im.naturalWidth > 0);
  const src = useImg ? im : v;
  const w0 = useImg ? (im.naturalWidth || 0) : (v ? v.videoWidth || 0 : 0);
  const h0 = useImg ? (im.naturalHeight || 0) : (v ? v.videoHeight || 0 : 0);
  if (!src || !aim || !w0 || !h0) return toast('الكاميرا لم تجهز بعد');
  const vr = src.getBoundingClientRect(), ar = aim.getBoundingClientRect();
  if (!vr.width || !vr.height || !ar.width) return;
  const sc = Math.max(vr.width / w0, vr.height / h0), side = Math.max(8, Math.round(ar.width / sc));
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, w0 / 2 - side / 2, h0 / 2 - side / 2, side, side, 0, 0, 16, 16);
  const d = x.getImageData(0, 0, 16, 16).data, px = [];
  for (let k = 0; k < d.length; k += 4) px.push([d[k], d[k + 1], d[k + 2], d[k] * .299 + d[k + 1] * .587 + d[k + 2] * .114]);
  px.sort((p, q) => p[3] - q[3]);
  /* تجاهل أغمق 10% (الظل) وألمع 20% (انعكاس الضوء) لأخذ الـ 70% الوسطى */
  const lo = Math.floor(px.length * .10), hi = Math.max(lo + 1, Math.ceil(px.length * .80));
  const use = px.slice(lo, hi), rgb = [0, 1, 2].map(k => Math.round(use.reduce((s, p) => s + p[k], 0) / use.length));
  COLC = colNear(rgb);
  $('colres').innerHTML = `<div class="cc-row"><span class="cc-sw" style="background:rgb(${rgb.join(',')})"></span><b class="f1">اللون الملتقط — اختر الأقرب:</b></div>`
    + (COLC.length ? `<div>${COLC.map((c, k) => `<button type="button" class="tag" onclick="colPick(${k})"><span class="cc-sw s" style="background:${c.h}"></span>${esc(c.n)}${c.isNew ? ' (جديد)' : ''}</button>`).join('')}</div>` : '<p class="m">لا توجد ألوان معروفة للمقارنة: أضف ألواناً بأسماء شائعة (أسود، أبيض، أزرق...) من الإعدادات.</p>');
}
function colPick(k) {
  const c = COLC[k]; if (!c) return;
  if (!S.tags.color.includes(c.n)) {
    if (!can('tags')) return toast('إضافة لون جديد للمدير فقط');
    S.tags.color.push(c.n); save();
  }
  FS.v.color = c.n; colCamStop(); chipsR();
}