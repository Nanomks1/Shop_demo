/* ============================================================
   invcolor.js — الألوان: اقتراح ألوان الموديل أولاً + قراءة اللون من الصورة (كاميرا حية أو معرض داخل التطبيق)
   يُحمَّل بعد barcode.js (يستعمل camErr و bcx) ويعتمد على csHex من invpochette.js.
   ============================================================ */
/* ---------- تفعيل وإخفاء زر «من الصورة» وفق إعداد المدير ---------- */
const colCamOn = () => typeof bcx == 'function' ? !!bcx('camCol') : true;
const colLive = () => typeof bcx == 'function' ? !!bcx('camLive') : true;    // كشف اللون حياً أثناء فتح الكاميرا
const colLrn = () => typeof bcx == 'function' ? !!bcx('camLrn') : false;      // التعلّم من التأكيدات (مطفأ افتراضياً)
const colNw = () => typeof bcx == 'function' ? !!bcx('camNew') : true;        // اقتراح درجات جديدة غير مسجلة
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
const COL_BASE = ['أسود', 'أبيض', 'فضي', 'رمادي', 'أزرق', 'كحلي', 'سماوي', 'تركوازي', 'أخضر', 'أصفر', 'ذهبي', 'برتقالي', 'أحمر', 'وردي', 'بنفسجي', 'ليلكي', 'بني', 'بيج',
  'تيتانيوم', 'غرافيت', 'أخضر داكن', 'نعناعي', 'أزرق فاتح', 'ذهبي وردي', 'مرجاني', 'عنابي', 'زيتي', 'كريمي', 'بنفسجي غامق', 'برونزي'];
/* درجات الأسماء غير الموجودة في جدول invpochette.js؛ تُنسخ إلى S.cfg.colHex عند اعتماد اللون لتظهر دائرته في كل مكان */
const COL_XH = Object.fromEntries(Object.entries({
  'تيتانيوم': '#8e8b85', 'غرافيت': '#374151', 'أخضر داكن': '#166534', 'نعناعي': '#a7e3d0', 'أزرق فاتح': '#93c5fd', 'ذهبي وردي': '#e8b4a0',
  'مرجاني': '#fb7185', 'عنابي': '#7f1d1d', 'زيتي': '#556b2f', 'كريمي': '#f5ecd7', 'بنفسجي غامق': '#4c1d95', 'برونزي': '#b08d57'
}).map(([k, v]) => [nz(k), v]));
const colHx = n => csHex(n) || COL_XH[nz(n)] || '';
const COL_FAR = 30;   // مسافة (Lab موزونة) أبعد منها يُعدّ اللون «غير مألوف» فلا يُقترح حياً
const COL_HEXRE = /^#[0-9a-f]{6}$/i;
function colLab(c) {
  const f = v => { v /= 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; };
  const R = f(c[0]), G = f(c[1]), B = f(c[2]), h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = h((R * .4124 + G * .3576 + B * .1805) / .95047), y = h(R * .2126 + G * .7152 + B * .0722), z = h((R * .0193 + G * .1192 + B * .9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const colRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const colRgbHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const colDE = (a, b) => Math.hypot(.6 * (a[0] - b[0]), a[1] - b[1], a[2] - b[2]);
/* عيّنات يتعلّمها الكشف من تأكيداتك: S.cfg.colSmp[اسم اللون] = حتى 5 قراءات RGB (الأحدث أولاً) */
function colSmpAdd(n, rgb) {
  if (!S.cfg) return;
  const m = S.cfg.colSmp = S.cfg.colSmp || {}, a = (m[n] || []).filter(x => Array.isArray(x) && x.length == 3);
  a.unshift(rgb.slice(0, 3).map(v => Math.round(v))); m[n] = a.slice(0, 5);
}
const colSmpCount = () => Object.values((S.cfg && S.cfg.colSmp) || {}).reduce((t, a) => t + (Array.isArray(a) ? a.length : 0), 0);
async function colSmpReset() {
  if (!isAdmin()) return toast('للمدير فقط');
  if (!colSmpCount()) return;
  if (!await sure('مسح كل ما تعلّمه الكشف من ألوان محلك؟ لن تتأثر الأصناف المسجلة.', 'مسح')) return;
  upd(() => { delete S.cfg.colSmp; });
}
/* ألوان مسجلة بلا درجة ولا عيّنة: لا تدخل المقارنة حتى يُحدَّد لها لون */
const colNoHex = () => S.tags.color.map((n, i) => [n, i]).filter(([n]) => !colHx(n) && !(((S.cfg && S.cfg.colSmp) || {})[n] || []).length);
/* أقرب 3 ألوان لقيمة RGB: من ألوان المحل (درجتها + عيّناتها المتعلَّمة)، ومن الدرجات الجديدة إن سُمح بإضافة وسوم */
function colNear(rgb) {
  const L0 = colLab(rgb), seen = new Set(), out = [], sm = (S.cfg && S.cfg.colSmp) || {};
  const add = (n, isNew) => {
    const k = nz(n); if (seen.has(k)) return;
    const h = colHx(n), ok = COL_HEXRE.test(h), ss = (sm[n] || []).filter(x => Array.isArray(x) && x.length == 3);
    const pts = ss.map(colLab); if (ok) pts.push(colLab(colRgb(h)));
    if (!pts.length) return; seen.add(k);
    out.push({ n, h: ok ? h : colRgbHex(ss[0]), d: Math.min(...pts.map(p => colDE(L0, p))), isNew });
  };
  S.tags.color.forEach(n => add(n, false));
  if (can('tags') && colNw()) COL_BASE.forEach(n => add(n, true));
  return out.sort((x, y) => x.d - y.d).slice(0, 3);
}
let CCS = null, COLC = [], COL_URL = '', COL_RUN = 0, COLRGB = null, COL_LT = 0, COL_FRZ = 0, COL_ST = {};
function colCamStop() {
  COL_RUN++; clearTimeout(COL_LT); COL_FRZ = 0; COLRGB = null;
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
    + `<div class="cc-res" id="colres">${colLive() ? '<div class="cc-row"><span id="colsw" class="cc-sw"></span><b class="f1" id="colst">ضع لون الهاتف أو الغطاء داخل المربع وثبّت الهاتف: يظهر الاقتراح تلقائياً. تجنّب انعكاس الضوء.</b></div>' : '<p class="m">ضع لون الهاتف أو الغطاء داخل المربع، ثم اضغط «التقاط اللون». تجنّب انعكاس الضوء.</p>'}</div>`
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
    colLiveStart(runId);
  }).catch(e => {
    if ($('colcam') && runId === COL_RUN) colCamFallback(camErr(e));
  });
}
function colFromFile(f) {
  if (!f || !$('colcam')) return;
  clearTimeout(COL_LT);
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
/* قراءة صامتة لمتوسط مربع التوجيه (للزر وللكشف الحي): null إن لم تكن الصورة جاهزة */
function colSample() {
  const v = $('colv'), im = $('colimg'), aim = document.querySelector('#colcam .cc-aim');
  const useImg = !!(im && !im.hidden && im.naturalWidth > 0);
  const src = useImg ? im : v;
  const w0 = useImg ? (im.naturalWidth || 0) : (v ? v.videoWidth || 0 : 0);
  const h0 = useImg ? (im.naturalHeight || 0) : (v ? v.videoHeight || 0 : 0);
  if (!src || !aim || !w0 || !h0) return null;
  const vr = src.getBoundingClientRect(), ar = aim.getBoundingClientRect();
  if (!vr.width || !vr.height || !ar.width) return null;
  const sc = Math.max(vr.width / w0, vr.height / h0), side = Math.max(8, Math.round(ar.width / sc));
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, w0 / 2 - side / 2, h0 / 2 - side / 2, side, side, 0, 0, 16, 16);
  const d = x.getImageData(0, 0, 16, 16).data, px = [];
  for (let k = 0; k < d.length; k += 4) px.push([d[k], d[k + 1], d[k + 2], d[k] * .299 + d[k + 1] * .587 + d[k + 2] * .114]);
  px.sort((p, q) => p[3] - q[3]);
  /* تجاهل أغمق 10% (الظل) وألمع 20% (انعكاس الضوء) لأخذ الـ 70% الوسطى */
  const lo = Math.floor(px.length * .10), hi = Math.max(lo + 1, Math.ceil(px.length * .80));
  const use = px.slice(lo, hi);
  return [0, 1, 2].map(k => Math.round(use.reduce((t, p) => t + p[k], 0) / use.length));
}
function colShot() {
  const rgb = colSample();
  if (!rgb) return toast('الكاميرا لم تجهز بعد');
  colShow(rgb, false);
}
/* عرض النتيجة: live = اقتراح تلقائي (بلا أزرار اقتراح إن كان اللون غير مألوف)، وإلا التقاط يدوي (أقرب 3 دائماً) */
function colShow(rgb, live) {
  const r = $('colres'); if (!r) return;
  COLRGB = rgb; COLC = colNear(rgb);
  const far = !COLC.length || COLC[0].d > COL_FAR;
  let h = `<div class="cc-row"><span id="colsw" class="cc-sw" style="background:rgb(${rgb.join(',')})"></span><b class="f1" id="colst">${live ? (far ? 'لون غير مألوف — ثبّت الهاتف أو أضفه باسم جديد' : 'اقتراح تلقائي — اضغط الأقرب لتأكيده:') : 'اللون الملتقط — اختر الأقرب:'}</b></div>`;
  const btns = (live && far) ? [] : COLC.map((c, k) => `<button type="button" class="tag" onclick="colPick(${k})"><span class="cc-sw s" style="background:${c.h}"></span>${esc(c.n)}${c.isNew ? ' (جديد)' : ''}</button>`);
  if (far && can('tags')) btns.push('<button type="button" class="tag" onclick="colNewOpen()">＋ اسم جديد لهذا اللون</button>');
  if (btns.length) h += `<div>${btns.join('')}</div>`;
  else if (!COLC.length) h += '<p class="m">لا توجد ألوان معروفة للمقارنة: أضف ألواناً بأسماء شائعة (أسود، أبيض، أزرق...) من الإعدادات.</p>';
  else if (far) h += '<p class="m">اطلب من المدير إضافة هذا اللون.</p>';
  r.innerHTML = h;
}
/* ---------- الكشف الحي: قراءة كل نصف ثانية، واقتراح بعد استقرار 3 قراءات متقاربة ---------- */
function colLiveOff() {
  clearTimeout(COL_LT);
  const e = $('colst');
  if (e) e.textContent = 'توقف الكشف الحي على هذا الجهاز — استعمل «التقاط اللون».'; else toast('توقف الكشف الحي — استعمل «التقاط اللون»');
}
function colLiveStart(runId) {
  if (!colLive()) return;
  COL_ST = { ref: null, n: 0, key: '', bad: 0, fz: 0, ct: -1 };
  const tick = () => {
    if (runId !== COL_RUN || !$('colcam') || !CCS) return;
    COL_LT = setTimeout(tick, 500);
    if (document.hidden || COL_FRZ) return;
    const st = COL_ST, v = $('colv'), ct = v ? v.currentTime : 0, rgb = colSample();
    st.fz = ct === st.ct ? st.fz + 1 : 0; st.ct = ct;
    st.bad = rgb ? 0 : st.bad + 1;
    if (st.bad >= 8 || st.fz >= 8) return colLiveOff();   // نحو 4 ثوانٍ بلا صورة متحركة
    if (!rgb) return;
    const sw = $('colsw'); if (sw) sw.style.background = `rgb(${rgb.join(',')})`;
    const lab = colLab(rgb);
    if (st.ref && colDE(lab, st.ref) < 8) st.n++; else { st.ref = lab; st.n = 1; }
    if (st.n < 3) return;
    const nr = colNear(rgb), key = nr.length ? nr[0].n + (nr[0].d > COL_FAR ? '!' : '') : '-';
    if (key !== st.key) { st.key = key; colShow(rgb, true); }
  };
  COL_LT = setTimeout(tick, 500);
}
/* ---------- اسم جديد لدرجة غير مألوفة (لمن يملك صلاحية الوسوم) ---------- */
function colNewOpen() {
  if (!can('tags')) return toast('إضافة لون جديد للمدير فقط');
  const r = $('colres'); if (!r || !COLRGB) return;
  COL_FRZ = 1;
  r.innerHTML = `<div class="cc-row"><span class="cc-sw" style="background:rgb(${COLRGB.join(',')})"></span><b class="f1">اكتب اسم هذا اللون:</b></div>`
    + `<div class="row2"><input id="colnm" type="text" maxlength="24" placeholder="مثال: تيتانيوم" autocomplete="off" enterkeyhint="done" onkeydown="if(event.key=='Enter')colNewSave()"><button type="button" class="btn s" onclick="colNewSave()">حفظ</button><button type="button" class="btn s" onclick="colNewCancel()">إلغاء</button></div>`;
  const e = $('colnm'); if (e) setTimeout(() => { try { e.focus(); } catch (x) { } }, 60);
}
function colNewCancel() {
  COL_FRZ = 0; COL_ST.key = ''; COL_ST.n = 0;
  if (COLRGB) colShow(COLRGB, false);
}
function colNewSave() {
  if (!can('tags') || !COLRGB) return;
  const e = $('colnm'), n = (e ? e.value : '').trim().replace(/\s+/g, ' ').slice(0, 24);
  if (!n) return toast('اكتب اسم اللون');
  const ex = S.tags.color.find(x => nz(x) == nz(n)), nm = ex || n;
  if (!ex) S.tags.color.push(n);
  if (!colHx(nm)) S.cfg.colHex = { ...(S.cfg.colHex || {}), [nm]: colRgbHex(COLRGB) };
  if (colLrn()) colSmpAdd(nm, COLRGB);
  save(); FS.v.color = nm;
  if (ex) toast('اللون موجود مسبقاً، اخترته: ' + nm);
  colCamStop(); chipsR();
}
function colPick(k) {
  const c = COLC[k]; if (!c) return;
  if (!S.tags.color.includes(c.n)) {
    if (!can('tags')) return toast('إضافة لون جديد للمدير فقط');
    S.tags.color.push(c.n);
    if (!csHex(c.n) && COL_HEXRE.test(c.h)) S.cfg.colHex = { ...(S.cfg.colHex || {}), [c.n]: c.h };   // تُحفظ الدرجة ليظهر لون الدائرة في كل مكان
  }
  if (colLrn() && COLRGB) colSmpAdd(c.n, COLRGB);
  save(); FS.v.color = c.n; colCamStop(); chipsR();
}
