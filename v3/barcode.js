/* ============================================================
   barcode.js — الباركود و IMEI والبيع السريع المتتالي وإعداداته
   يُحمَّل بعد invround.js وقبل invcolor.js.
   ============================================================ */
/* ============================ الباركود و IMEI والبيع السريع المتتالي ============================ */
let BS = null, BI = 0, BCODE = '', BDP = null, BC_AC = null, BC_LAST = { c: '', t: 0 };
let BC_RUN = 0, BC_CB = null, BC_CONT = null, BC_TORCH = 0, BC_IN_RUN = 0;
const BCX = [], BCM = [];   // ملف الصيانة والمستعمل يضيفان أزراراً (BCX) ونتائج مطابقة (BCM)
const BCXD = { qs: 'e', camCol: 1, add: 'e', camLive: 1, camLrn: 0, camNew: 1 };
const BC_QS_LBL = { e: 'متاح للجميع', a: 'للمدير فقط', o: 'مخفي' };
const BC_SND_LBL = { all: 'صوت + اهتزاز', vib: 'اهتزاز فقط', off: 'صامت' };
const bcx = k => { const o = typeof S != 'undefined' && S && S.cfg && S.cfg.bcx; return !o || o[k] === undefined ? BCXD[k] : o[k]; };
const bcQsAllowed = () => { const m = bcx('qs'); return m == 'e' || (m == 'a' && isAdmin()); };
const bcAddAllowed = () => { const m = bcx('add'); return m == 'e' || (m == 'a' && isAdmin()); };
const bcUHs = () => (typeof meU == 'function' && meU() && Array.isArray(meU().hs)) ? meU().hs : [];
const bcQOn = () => bcQsAllowed() && typeof bcQ == 'function' && bcQ();
function bcSndMode() { try { const v = localStorage.getItem('shopBcSnd'); return v == 'vib' || v == 'off' ? v : 'all'; } catch (e) { return 'all'; } }
function bcAudioWarm() {
  if (bcSndMode() !== 'all') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    BC_AC = BC_AC || new Ctx();
    if (BC_AC.state === 'suspended') BC_AC.resume().catch(() => { });
  } catch (e) { }
}
function bcStop() {
  clearTimeout(BI); BI = 0; BC_TORCH = 0;
  if (BS) { BS.getTracks().forEach(t => t.stop()); BS = null; }
}
/* نغمة صوتية قصيرة (Beep) + اهتزاز لمسي خفيف عند المسح بدون ملفات صوتية خارجية */
function bcBeep(ok = true) {
  const m = bcSndMode();
  if (m === 'off') return;
  if (typeof vib == 'function') vib(ok ? 35 : [40, 60, 40]);
  if (m !== 'all') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    BC_AC = BC_AC || new Ctx();
    if (BC_AC.state === 'suspended') BC_AC.resume().catch(() => { });
    const o = BC_AC.createOscillator(), g = BC_AC.createGain();
    o.type = ok ? 'sine' : 'triangle';
    o.frequency.value = ok ? 920 : 320;
    g.gain.setValueAtTime(0.16, BC_AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, BC_AC.currentTime + (ok ? 0.09 : 0.18));
    o.connect(g); g.connect(BC_AC.destination);
    o.start(); o.stop(BC_AC.currentTime + (ok ? 0.09 : 0.18));
  } catch (e) { }
}
let BDX = null;
function loadPoly() {   // ماسح بديل (للمتصفحات التي لا تدعم المسح الأصلي مثل Safari وBrave)
  if (window.BarcodeDetectorPolyfill) return Promise.resolve(true);
  if (BDP) return BDP;
  return BDP = new Promise(res => {
    const s = document.createElement('script'); s.src = 'https://fastly.jsdelivr.net/npm/barcode-detector@2.3.1/dist/iife/pure.min.js';
    s.onload = () => res(!!window.BarcodeDetectorPolyfill); s.onerror = () => { BDP = null; res(false); }; document.head.appendChild(s);
  });
}
async function bdNew() {   // الأصلي إن كان يعمل فعلاً، وإلا البديل
  if (BDX) return BDX;
  if ('BarcodeDetector' in window && !window.BarcodeDetectorPolyfill) {
    try { const t = new window.BarcodeDetector(), c = document.createElement('canvas'); c.width = c.height = 8; await t.detect(c); return BDX = t; } catch (e) { }
  }
  if (await loadPoly()) { try { return BDX = new window.BarcodeDetectorPolyfill(); } catch (e) { } }
  return null;
}
function camErr(e) {   // سبب فشل الكاميرا بكلام مفهوم
  const n = (e && e.name) || '';
  if (!window.isSecureContext) return 'الكاميرا تحتاج رابطاً آمناً (https)';
  if (n == 'NotAllowedError' || n == 'SecurityError' || n == 'PermissionDeniedError') return 'الكاميرا محظورة: اسمح بها من إعدادات الموقع في المتصفح، ومن إعدادات الهاتف ← الأذونات ← الكاميرا';
  if (n == 'NotFoundError' || n == 'OverconstrainedError') return 'لم يتم العثور على كاميرا في هذا الجهاز';
  if (n == 'NotReadableError' || n == 'AbortError') return 'الكاميرا مشغولة بتطبيق آخر، أغلقه وأعد المحاولة';
  return 'تعذر فتح الكاميرا' + (n ? ' (' + n + ')' : '');
}
const isImei = c => /^\d{14,17}$/.test(dg(c || '').trim());
function bcFindItems(code) {
  const bc = dg(code || '').trim(), nc = nz(bc), hs = bcUHs();
  if (!bc) return [];
  return S.items.filter(i => {
    if (i.sec == 'glass' || i.sold || hs.includes(i.sec)) return false;
    if (i.code && dg(i.code).trim() === bc) return true;
    if (nc.length >= 6 && i.imei) {
      const toks = String(i.imei).split(/[\s·,،]+/).map(nz).filter(Boolean);
      return toks.some(t => t === nc || (nc.length >= 8 && t.includes(nc)));
    }
    return false;
  });
}
/* اختيار الرمز الأنسب عند ظهور عدة باركودات معاً على علبة الهاتف */
function bcPickDetected(r, mode, curVal = '') {
  const vals = (r || []).map(x => String(x.rawValue || '').trim()).filter(Boolean);
  if (!vals.length) return '';
  if (mode == 'imei') {
    return vals.find(v => isImei(v) && !curVal.includes(v))
      || vals.find(v => isImei(v))
      || vals.find(v => !curVal.includes(v))
      || vals[0];
  }
  return vals.find(v => bcFindItems(v).length > 0) || vals.find(v => isImei(v)) || vals[0];
}
function bcShowManual(msg, focus = true) {
  const vb = $('bc_vbox'), st = $('bc_stat'), man = $('bc_man'), mi = $('bc_mi');
  if (msg && st) { st.textContent = msg; st.hidden = false; }
  if (vb && msg) vb.hidden = true;
  if (man) man.hidden = false;
  if (focus && mi) setTimeout(() => mi.focus(), 80);
}
function bcToggleManual() {
  const man = $('bc_man'), mi = $('bc_mi'); if (!man) return;
  man.hidden = !man.hidden;
  if (!man.hidden && mi) setTimeout(() => mi.focus(), 60);
}
function bcManualGo() {
  const mi = $('bc_mi'); if (!mi) return;
  const c = dg(mi.value).trim();
  if (!c) return toast('اكتب الباركود أو IMEI أولاً');
  if (BC_CONT && BC_CONT(c)) { mi.value = ''; return; }
  bcStop(); finish(c);
}
function bcToggleQuickInCam() {
  if (!bcQsAllowed()) return;
  bcAudioWarm();
  upd(() => { S.cfg.bcQuick = bcQOn() ? 0 : Date.now(); });
  const qm = bcQOn(), t = $('bc_sh_t'), s = $('bc_sub'), b = $('bc_q_btn');
  if (t) t.innerHTML = qm ? I('zap') + ' البيع السريع المتتالي (−1)' : 'وجّه الكاميرا نحو الباركود';
  if (s) s.hidden = !qm;
  if (b) { b.className = 'tag ' + (qm ? 'on' : ''); b.innerHTML = I('zap') + (qm ? ' البيع السريع: مفعّل' : ' تفعيل البيع السريع (−1)'); }
}
function bcToggleTorch() {
  if (!BS) return;
  const tr = BS.getVideoTracks()[0]; if (!tr) return;
  const next = !BC_TORCH;
  tr.applyConstraints({ advanced: [{ torch: next }] }).then(() => {
    BC_TORCH = next ? 1 : 0;
    const b = $('bc_torch'); if (b) b.classList.toggle('on', !!BC_TORCH);
  }).catch(() => toast('الكشاف غير مدعوم على هذه الكاميرا'));
}
function bcScan(cb, onContinuous) {
  if ($('bcv') && SH) return;
  bcAudioWarm();
  const runId = ++BC_RUN;
  BC_CB = cb; BC_CONT = onContinuous; BC_LAST = { c: '', t: 0 }; BC_TORCH = 0;
  const qMode = bcQOn(), qBtn = bcQsAllowed() ? `<button type="button" id="bc_q_btn" class="tag ${qMode ? 'on' : ''}" onclick="bcToggleQuickInCam()">${I('zap')}${qMode ? ' البيع السريع: مفعّل' : ' تفعيل البيع السريع (−1)'}</button>` : '';
  $('sh').innerHTML = `<div class="bar"></div><h3 id="bc_sh_t">${qMode ? I('zap') + ' البيع السريع المتتالي (−1)' : 'وجّه الكاميرا نحو الباركود'}</h3>`
    + `<div id="bc_sub" class="m" ${qMode ? '' : 'hidden'}>تبقى الكاميرا مفتوحة لخصم عدة سلع متتالية</div>`
    + `<div class="bc-bar">${qBtn}<button type="button" class="tag" onclick="bcToggleManual()">${I('keyboard')} إدخال يدوي</button></div>`
    + `<div id="bc_vbox" class="bc-vbox"><video id="bcv" class="bc-v" autoplay playsinline muted></video><div class="bc-aim"></div><button type="button" id="bc_torch" class="bc-torch" hidden onclick="bcToggleTorch()">${I('bulb')} كشاف</button></div>`
    + `<div id="bc_stat" class="m bc-stat">جارٍ تجهيز الكاميرا والماسح…</div>`
    + `<div id="bc_log" class="bc-log"></div>`
    + `<div id="bc_man" class="bc-man" hidden><div class="row2"><input id="bc_mi" class="f1" placeholder="اكتب الباركود أو IMEI…" onkeydown="if(event.key==='Enter')bcManualGo()"><button type="button" class="btn sm" onclick="bcManualGo()">تنفيذ</button></div></div>`
    + `<div class="acts"><button class="btn s" onclick="finish(null)">إغلاق</button></div>`;
  sheetOpen(v => { BC_RUN++; bcStop(); BC_CB = null; BC_CONT = null; if (v) cb(v); });
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    bcShowManual(camErr({ name: window.isSecureContext ? 'NotFoundError' : 'SecurityError' }));
    return;
  }
  const camP = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
  Promise.all([bdNew(), camP]).then(([d, s]) => {
    if (!SH || runId !== BC_RUN) { if (s) s.getTracks().forEach(t => t.stop()); return; }
    if (!d) {
      if (s) s.getTracks().forEach(t => t.stop());
      bcShowManual('تعذّر تجهيز ماسح الكاميرا (تحقق من الإنترنت في أول تشغيل) — اكتب الرمز يدوياً أدناه:');
      return;
    }
    BS = s;
    const v = $('bcv'), st = $('bc_stat'), tb = $('bc_torch'), tr = s.getVideoTracks()[0];
    if (!v) { bcStop(); return; }
    v.srcObject = s; v.play().catch(() => { });
    if (tr) {
      try { tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { }); } catch (e) { }
      try { if (tb && tr.getCapabilities && tr.getCapabilities().torch) tb.hidden = false; } catch (e) { }
    }
    if (st) st.textContent = 'ضع الباركود داخل الإطار…';
    const loop = () => {
      if (!BS || runId !== BC_RUN) return;
      if (v.readyState < 2 || !v.videoWidth) { BI = setTimeout(loop, 180); return; }
      d.detect(v).then(r => {
        if (!BS || runId !== BC_RUN) return;
        if (r && r.length) {
          const c = bcPickDetected(r, onContinuous ? 'home' : 'scan');
          if (c && !(BC_LAST.c === c && Date.now() - BC_LAST.t < 2200)) {
            BC_LAST = { c, t: Date.now() };
            if (onContinuous && onContinuous(c)) { BI = setTimeout(loop, 350); return; }
            bcStop(); finish(c); return;
          }
        }
        BI = setTimeout(loop, 260);
      }).catch(() => { if (BS && runId === BC_RUN) BI = setTimeout(loop, 350); });
    };
    BI = setTimeout(loop, 200);
  }).catch(e => {
    if (runId !== BC_RUN) return;
    bcShowManual(camErr(e));
  });
}
let INL = null, INT = 0;
function stopInlineScan() {
  BC_IN_RUN++;
  clearTimeout(INT); INT = 0;
  if (INL) { INL.getTracks().forEach(t => t.stop()); INL = null; }
  const b = $('inline_bc_box'); if (b) b.remove();
}
function scanIntoInput(inputId) {   // مسح داخل نموذج مفتوح (حقل IMEI)
  if ($('inline_bc_box')) return stopInlineScan();
  const inp = $(inputId); if (!inp) return;
  bcAudioWarm();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast(camErr({ name: window.isSecureContext ? 'NotFoundError' : 'SecurityError' }), 0, 12000);
  const runId = ++BC_IN_RUN;
  (inp.closest('label') || inp.parentElement).insertAdjacentHTML('afterend', '<div id="inline_bc_box" class="card bc-in-box"><div class="m">وجّه الكاميرا نحو باركود IMEI على العلبة أو الشاشة (*#06#)</div><div class="bc-vbox"><video id="inline_bcv" class="bc-in-v" autoplay playsinline muted></video><div class="bc-aim"></div></div><button type="button" class="btn s sm bc-in-x" onclick="stopInlineScan()">إلغاء المسح</button></div>');
  const camP = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
  Promise.all([bdNew(), camP]).then(([det, st]) => {
    const v = $('inline_bcv');
    if (!v || runId !== BC_IN_RUN) { if (st) st.getTracks().forEach(t => t.stop()); return; }
    if (!det) { if (st) st.getTracks().forEach(t => t.stop()); stopInlineScan(); return toast('تعذّر تجهيز ماسح الباركود: تحقق من الاتصال بالإنترنت أو اكتب الرقم يدوياً', 0, 12000); }
    INL = st; v.srcObject = st; v.play().catch(() => { });
    const tr = st.getVideoTracks()[0];
    if (tr) { try { tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { }); } catch (e) { } }
    const loop = () => {
      if (!INL || runId !== BC_IN_RUN) return;
      if (v.readyState < 2 || !v.videoWidth) { INT = setTimeout(loop, 180); return; }
      det.detect(v).then(r => {
        if (!INL || runId !== BC_IN_RUN) return;
        if (r && r.length) {
          const cur = inp.value.trim(), val = bcPickDetected(r, 'imei', cur);
          if (val) {
            inp.value = cur && !cur.includes(val) ? cur + ' · ' + val : val;
            try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { }
            bcBeep(true); stopInlineScan(); toast('تم التقاط الرمز: ' + val);
            return;
          }
        }
        INT = setTimeout(loop, 260);
      }).catch(() => { if (INL && runId === BC_IN_RUN) INT = setTimeout(loop, 350); });
    };
    INT = setTimeout(loop, 200);
  }).catch(e => { if (runId === BC_IN_RUN) { stopInlineScan(); toast(camErr(e), 0, 15000); } });
}
HK.hide.push(() => { stopInlineScan(); bcStop(); });
const bcLbl = i => i.sec == 'phones' ? [i.brand, i.name, i.color, i.ram, i.cap, i.cond && i.cond != 'جديد' ? i.cond : ''].filter(Boolean).join(' ') : i.sec == 'case' ? 'بوشيط ' + csNm(i) : acName(i);
/* اختيار سريع للون/نوع البوشيط عند البيع السريع بالباركود إذا كان له عدة ألوان متوفرة */
function bcPickCsVar(it) {
  const avs = [...(it.v || [])].sort((a, b) => (b.n > 0) - (a.n > 0));
  if (!avs.length) return toast('لا توجد ألوان لهذا البوشيط');
  setTimeout(() => {
    $('sh').innerHTML = `<div class="bar"></div><h3>بيع سريع (−1): بوشيط ${esc(it.name)}</h3><p class="m">اختر النوع/اللون الذي بيع:</p>`
      + avs.map(x => `<button class="btn s" onclick="finish('${x.id}')">${esc([x.g, x.c].filter(Boolean).join(' · ') || 'عام')} ${x.n > 0 ? '(المتوفر: ' + x.n + ')' : '⚠ عدده 0'}</button>`).join('')
      + `<button class="btn s" onclick="finish(null)">إلغاء</button>`;
    sheetOpen(vid => {
      if (!vid) return;
      const v = (it.v || []).find(x => x.id == vid); if (!v) return;
      const lbl = [v.g, v.c].filter(Boolean).join(' · ') || 'عام';
      if (v.n <= 0) return toast('عدد «' + lbl + '» هو 0 في النظام — لم يُخصم شيء. صحّح العدد (ضغطة مطولة على دائرة اللون)');
      if (bcQOn()) S.cfg.bcQuick = Date.now();
      V.bc = it.code || BCODE; Q = '';
      commit(`بيع سريع (−1): بوشيط ${csNm(it)} (${lbl})`, () => { const w = v.n; v.n = Math.max(0, v.n - 1); csOut(it, v, w); touch(it); });
    });
  }, 350);
}
/* تنفيذ البيع السريع (-1) عند مسح باركود صنف واحد موجود */
function bcQuickSell(it) {
  if (it.sec == 'phones') {
    if (av(it) <= 0) return !toast('لا توجد قطع متاحة للبيع من ' + bcLbl(it));
    const rem = it.cnt - 1;
    commit('بيع سريع (−1): ' + bcLbl(it) + ' ← بقي ' + rem, () => { it.cnt = Math.max(0, it.cnt - 1); phSoldFix(it); touch(it); });
    return true;
  } else if (it.sec == 'acc') {
    if (typeof it.cnt == 'number') {
      if (it.cnt <= 0) return !toast('العدد 0 بالفعل في ' + bcLbl(it));
      const rem = it.cnt - 1;
      commit('بيع سريع (−1): ' + bcLbl(it) + ' ← بقي ' + rem, () => { it.cnt = Math.max(0, it.cnt - 1); touch(it); });
      return true;
    }
    return false;
  } else if (it.sec == 'case' && (it.v || []).length) {
    const avs = it.v.filter(x => x.n > 0);
    if (avs.length !== 1) return false;
    const v = avs[0];
    commit('بيع سريع (−1): بوشيط ' + csNm(it), () => { const w = v.n; v.n = Math.max(0, v.n - 1); csOut(it, v, w); touch(it); });
    return true;
  }
  return false;
}
function bcUnlink(id) {
  const i = find(id); if (!i || !i.code) return;
  commit('تم فك ربط الباركود', () => { delete i.code; i.by = S.me; });
}
function bcClearRes() { delete V.bc; render(); }
function bcResHtml(code) {
  BCODE = String(code || '').trim();
  if (!BCODE) return '';
  const m = bcFindItems(BCODE), x = BCM.map(f => f(BCODE)).join('');
  const hdr = `<div class="bc-res-hd"><span class="m">نتيجة المسح: <bdi><b>${esc(BCODE)}</b></bdi></span><div class="row2"><button type="button" class="btn s sm" onclick="bcHome()">${I('scan')} مسح آخر</button><button type="button" class="bkx" onclick="bcClearRes()" aria-label="إغلاق">✕</button></div></div>`;
  if (m.length || x) {
    const cards = m.map(i => itemCard(i) + (i.code && dg(i.code).trim() === dg(BCODE).trim() ? `<div class="bc-ul-row"><button type="button" class="tag" onclick="bcUnlink('${i.id}')">فك ربط هذا الباركود</button></div>` : '')).join('');
    return hdr + cards + x;
  }
  const im = isImei(BCODE), hs = bcUHs(), canAdd = bcAddAllowed(), B = (fn, ic2, l, p) => `<button class="btn ${p ? '' : 's'} sm" onclick="${fn}()">${I(ic2)} ${l}</button>`;
  const addBtns = canAdd
    ? (im
      ? (!hs.includes('phones') ? B('bcNewPh', 'mobile', '+ هاتف جديد', 1) : '') + (!hs.includes('acc') ? B('bcNewAcc', 'plug', '+ إكسسوار') : '') + (!hs.includes('case') ? B('bcNewCs', 'box', '+ بوشيط') : '')
      : (!hs.includes('acc') ? B('bcNewAcc', 'plug', '+ إكسسوار جديد', 1) : '') + (!hs.includes('case') ? B('bcNewCs', 'box', '+ بوشيط جديد', 1) : '') + (!hs.includes('phones') ? B('bcNewPh', 'mobile', '+ هاتف جديد') : ''))
    : '';
  const extraBtns = BCX.map(f => f(BCODE, im)).join('');
  const hasLink = ['phones', 'case', 'acc'].some(k => !hs.includes(k));
  const actsHtml = (addBtns || extraBtns) ? `<div class="m">اختر ما تريد فعله بهذا الرمز:</div><div class="sub">${addBtns}${extraBtns}</div>` : (!hasLink ? '<div class="m">هذا الرمز غير مسجل في الأقسام المتاحة لك.</div>' : '');
  return hdr + `<div class="card"><div class="m">${im ? 'رقم IMEI غير مسجل' : 'باركود غير مسجل'}: <bdi><b>${esc(BCODE)}</b></bdi></div>${actsHtml}${hasLink ? '<button class="btn s sm bc-link-btn" onclick="bcLink()">ربطه بصنف موجود في المخزون</button>' : ''}</div>`;
}
function bcHome() {
  bcScan(c => {
    BCODE = String(c || '').trim();
    Q = ''; V.bc = BCODE;
    const qi = $('q_inp'); if (qi) qi.value = '';
    const m = bcFindItems(BCODE), x = BCM.map(f => f(BCODE)).join('');
    bcBeep(!!(m.length || x));
    render();
    if (bcQOn() && m.length == 1 && !x && m[0].sec == 'case' && (m[0].v || []).filter(v => v.n > 0).length > 1) bcPickCsVar(m[0]);
  }, c => {
    /* المعالج المستمر عندما يكون وضع البيع السريع مفعلاً */
    if (!bcQOn()) return false;
    const m = bcFindItems(c), x = BCM.map(f => f(c)).join('');
    if (m.length == 1 && !x) {
      const it = m[0];
      if (it.sec == 'acc' && typeof it.cnt != 'number') return false;
      if (it.sec == 'case') {
        const avs = (it.v || []).filter(v => v.n > 0);
        if (avs.length > 1) return false;   // نخرج من الكاميرا لاختيار اللون المباع
        if (!avs.length) {
          bcBeep(false);
          const lg = $('bc_log');
          if (lg) lg.innerHTML = `<div class="card rs">كل ألوان بوشيط ${esc(csNm(it))} نفدت (0)</div>`;
          toast('كل ألوان هذا البوشيط نفدت (0)');
          return true;
        }
      }
      BCODE = c; Q = ''; V.bc = c;
      S.cfg.bcQuick = Date.now();
      const ok = bcQuickSell(it);
      bcBeep(ok);
      if (ok) {
        let rem = it.sec == 'case' ? csTot(it) : it.cnt;
        if (it.sec == 'acc' && gkc(it.kind).g) {
          const g = agList().find(d => d.id == gkey(it));
          if (g && g.tot !== null) rem = (g.est ? '≈' : '') + g.tot + ' (المجموعة)';
        }
        const lg = $('bc_log');
        if (lg) lg.innerHTML = `<div class="card rp-ok bc-ok-card"><b>${I('check')} خُصم 1: ${esc(bcLbl(it))}</b><div class="m">المتبقي: ${esc(String(rem))} — وجّه الكاميرا للسلعة التالية</div></div>`;
        return true;
      }
      return true;
    }
    return false;   // باركود غير مسجل أو له عدة نتائج: نخرج من الكاميرا لعرض الخيارات
  });
}
function bcNewPh() { if (!bcAddAllowed()) return toast('غير متاح لك'); const rec = { imei: isImei(BCODE) ? BCODE : '', code: isImei(BCODE) ? '' : BCODE, cnt: 1 }; $('sh').innerHTML = ''; sheetOpen(v => phDone(v, rec)); phForm(rec); }
function bcNewAcc() { if (!bcAddAllowed()) return toast('غير متاح لك'); const rec = { code: BCODE }; $('sh').innerHTML = ''; sheetOpen(v => acDone(v, rec)); acForm(rec); }
function bcNewCs() { if (!bcAddAllowed()) return toast('غير متاح لك'); CSCODE = BCODE; csAdd(); }
function bcLink() { $('sh').innerHTML = '<div class="bar"></div><h3>ربط الرمز بعنصر</h3><label>ابحث عن العنصر<input oninput="bcF(this.value)"></label><div id="pr"></div><button class="btn s" onclick="finish(null)">إلغاء</button>'; sheetOpen(() => { }); bcF(''); }
function bcF(q) {
  const n = nz(q), hs = bcUHs();
  const L = S.items.filter(i => i.sec != 'glass' && !i.sold && !hs.includes(i.sec) && (!n || nzHit(nzOf(i, nzText), q, n))).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 10);
  $('pr').innerHTML = L.map(i => `<button class="card row2" onclick="bcSet('${i.id}')"><b>${esc(bcLbl(i))}</b></button>`).join('') || '<p class="m">لا توجد أصناف مطابقة</p>';
}
function bcSet(id) {
  const i = find(id); if (!i) return;
  if (i.sec == 'phones' && isImei(BCODE)) {
    commit('تم ربط رقم IMEI بالهاتف', () => {
      i.imei = i.imei ? (nz(i.imei).includes(nz(BCODE)) ? i.imei : i.imei + ' · ' + BCODE) : BCODE;
      i.by = S.me;
    });
    finish(null);
    return;
  }
  const bcNorm = dg(BCODE).trim();
  if (i.code && dg(i.code).trim() !== bcNorm) {
    const oldCode = i.code;
    finish(null);
    setTimeout(() => sure('هذا الصنف مربوط مسبقاً بالباركود (' + oldCode + '). استبداله بالباركود الجديد؟', 'استبدال', false).then(y => {
      if (y) commit('تم استبدال الباركود', () => { i.code = bcNorm; i.by = S.me; });
    }), 380);
    return;
  }
  commit('تم ربط الباركود بنجاح', () => { i.code = bcNorm; i.by = S.me; });
  finish(null);
}
function bcToggleQuick() {
  bcAudioWarm();
  if (!bcQsAllowed()) return toast('البيع السريع غير متاح لك');
  upd(() => S.cfg.bcQuick = bcQOn() ? 0 : Date.now());
}
HOME.tools.push(() => bcQsAllowed()
  ? `<div class="pair-grid"><button class="btn s" onclick="bcHome()">${I('scan')} مسح باركود</button><button class="btn ${bcQOn() ? '' : 's'}" onclick="bcToggleQuick()" title="خصم قطعة تلقائياً عند المسح (15 دقيقة)">${I('zap')} ${bcQOn() ? 'البيع السريع مفعّل' : 'بيع سريع (−1)'}</button></div>`
  : `<button class="btn s" onclick="bcHome()">${I('scan')} مسح باركود</button>`);
/* ---------- إعدادات الباركود والألوان ---------- */
function bcQsSet() {
  if (!isAdmin()) return toast('للمدير فقط');
  const ord = ['e', 'a', 'o'], nx = ord[(ord.indexOf(bcx('qs')) + 1) % ord.length];
  upd(() => { S.cfg.bcx = { ...(S.cfg.bcx || {}), qs: nx }; if (nx == 'o') delete S.cfg.bcQuick; });
}
function bcAddSet() {
  if (!isAdmin()) return toast('للمدير فقط');
  const ord = ['e', 'a', 'o'], nx = ord[(ord.indexOf(bcx('add')) + 1) % ord.length];
  upd(() => { S.cfg.bcx = { ...(S.cfg.bcx || {}), add: nx }; });
}
function bcCamColTog() {
  if (!isAdmin()) return toast('للمدير فقط');
  upd(() => { S.cfg.bcx = { ...(S.cfg.bcx || {}), camCol: bcx('camCol') ? 0 : 1 }; });
}
function bcCamTog(k) {   // الكشف الحي والتعلّم والدرجات الجديدة (camLive / camLrn / camNew)
  if (!isAdmin()) return toast('للمدير فقط');
  upd(() => { S.cfg.bcx = { ...(S.cfg.bcx || {}), [k]: bcx(k) ? 0 : 1 }; });
}
function bcSndSet() {
  const ord = ['all', 'vib', 'off'], nx = ord[(ord.indexOf(bcSndMode()) + 1) % ord.length];
  try { localStorage.setItem('shopBcSnd', nx); } catch (e) { }
  if (nx == 'all') bcAudioWarm();
  render();
}
VW.st_bc = () => ({
  t: 'الباركود والألوان',
  h: '<p class="m">تحكم المدير بصلاحية البيع السريع وإنشاء الأصناف من الباركود والتقاط اللون بالكاميرا (يتزامن على كل الأجهزة)، وضبط صوت المسح لهذا الهاتف.</p>'
    + '<h3>البيع السريع (−1)</h3>'
    + row('صلاحية استخدام «البيع السريع (−1)»', 'bcQsSet()', BC_QS_LBL[bcx('qs')] || BC_QS_LBL.e)
    + '<h3>إضافة أصناف جديدة من الباركود</h3>'
    + row('صلاحية «+ هاتف / إكسسوار / بوشيط» عند مسح رمز غير مسجل', 'bcAddSet()', BC_QS_LBL[bcx('add')] || BC_QS_LBL.e)
    + '<h3>التقاط اللون</h3>'
    + swRow('زر «من الصورة» لاختيار لون الهاتف والبوشيط', 'bcCamColTog()', !!bcx('camCol'), 'يظهر بجانب أزرار الألوان عند إضافة أو تعديل صنف')
    + swRow('كشف اللون حياً أثناء فتح الكاميرا', "bcCamTog('camLive')", !!bcx('camLive'), 'يقترح اللون تلقائياً بعد استقراره، والإضافة بضغطتك دائماً. زر «التقاط اللون» يبقى متاحاً')
    + swRow('اقتراح درجات جديدة غير مسجلة', "bcCamTog('camNew')", !!bcx('camNew'), 'تيتانيوم، غرافيت، نعناعي... لمن يملك صلاحية الوسوم')
    + swRow('تعلّم الألوان من تأكيداتك', "bcCamTog('camLrn')", !!bcx('camLrn'), 'يحفظ حتى 5 قراءات لكل لون لتتكيف المقارنة مع إضاءة المحل ودرجات الهواتف')
    + (typeof colSmpCount == 'function' && colSmpCount() ? row('مسح ما تعلّمه الكشف', 'colSmpReset()', colSmpCount() + ' قراءة') : '')
    + (typeof colNoHex == 'function' && colNoHex().length ? '<h3>ألوان بلا درجة (لا تُقترح حتى تحدد لها لوناً)</h3>' + colNoHex().slice(0, 8).map(([n, i]) => row(n, `colHexEd(${i})`, 'اختر الدرجة')).join('') : '')
    + '<h3>صوت واهتزاز المسح (هذا الجهاز فقط)</h3>'
    + row('التنبيه عند التقاط باركود', 'bcSndSet()', BC_SND_LBL[bcSndMode()])
});
MORE.push({ g: 'work', o: 45, ao: 1, adv: 1, l: 'الباركود والألوان', d: 'صلاحية البيع السريع والإنشاء، صوت المسح، وزر التقاط اللون من الكاميرا', fn: "go('st_bc')", n: () => BC_QS_LBL[bcx('qs')] });