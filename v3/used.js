/* ============================================================
   used.js — شراء المستعمل (سجل الشراء · الإدخال للمخزون · الروپريز · صفحة الإعدادات st_usd)
   يُحمَّل بعد sync.js وقبل extra.js (يستعمل xn / xTel / xCustLookup منه وقت التشغيل فقط).
   البيانات: S.used (تُزامَن وتُشفَّر مع بيانات الزبائن) · الإعدادات: S.cfg.usd · الصلاحية: PL.usd
   ربط السجل بالمخزون: حقل usSrc على بطاقة الهاتف (= معرّف سجل الشراء)، والحالة تُشتق منه لا من علامة محفوظة.
   ============================================================ */
/* ---------- خزنة صور المستعمل (تشترك مع IndexedDB في core.js) ---------- */
const uImg = u => u && u.img && u.img.startsWith('data:') ? u.img : (u && IMG[u.id] || '');
HK.save.push(() => {
  (S.used || []).forEach(u => {
    if (!u || !u.id) return;
    if (typeof u.img === 'string' && u.img.startsWith('data:image')) { putImg(u.id, u.img); u.img = 'idb:' + u.id; }
    else if (!u.img && IMG[u.id]) delImg(u.id);
  });
});
/* ---------- الإعدادات (يضبطها المدير من: المزيد ← شراء المستعمل) ---------- */
const USD0 = { cin: 1, imei: 1, tel: 0, img: 0, chk: 0, vl: 1, dup: 1, rn: 3, rd: 7, sr: 1, cn: 0, edh: 24, fl: 1, st: 1, ds: 0, rb: 1, bx: 1, rp: 1, hb: 1, pdd: 14, px: 1000, pimg: 0, invA: 0 };
const USD_CHK0 = ['iCloud / حساب Google مفتوح', 'الشاشة واللمس', 'البطارية', 'الكاميرا والبصمة', 'العلبة والشاحن'];
const usdC = k => { const v = (S.cfg.usd || {})[k]; return v === undefined ? USD0[k] : v; };
const usdChkL = () => Array.isArray((S.cfg.usd || {}).chkL) ? S.cfg.usd.chkL : USD_CHK0;
const USM = ['اختياري', 'تنبيه عند النقص', 'إجباري'];
/* ---------- الصلاحيات ---------- */
const usFull = () => can('usd');                        // رؤية بيانات البائع (CIN، الهاتف، السعر، الصور)
const usCanInv = () => !usdC('invA') || usFull();
const usCanEd = u => {
  if (isAdmin()) return true;
  const h = usdC('edh'), inWin = !h || Date.now() - (u.at || 0) < h * 36e5;
  return usFull() ? inWin : !!(h && u.by == S.me && inWin);   // غير المصرّح له: سجله هو فقط وخلال المدة
};
const usHid = () => typeof meU == 'function' && meU() && ((Array.isArray(meU().hs) && meU().hs.includes('usd')) || meU().lite);
const usDiffVal = d => (dg(d || '').trim().startsWith('-') ? -1 : 1) * xn(d);
/* ---------- حالة السجل (مشتقة من بطاقة الهاتف المرتبطة) ---------- */
let USC = { v: -1 };
const usdCache = () => {
  if (USC.v !== ST.ver) {
    USC = { v: ST.ver, st: new Map(), src: new Map(), im: [] };
    S.items.forEach(i => { if (i.usSrc) USC.src.set(i.usSrc, i); if (i.sec == 'phones' && i.cond == 'مستعمل' && i.imei) USC.im.push([nz(i.imei), i]); });
  }
  return USC;
};
function usdSt(u) {
  const c = usdCache(); let r = c.st.get(u.id); if (r) return r;
  let it = c.src.get(u.id) || (u.invId && S.items.find(x => x.id == u.invId)) || null;
  if (!it && u.imei) {
    const toks = String(u.imei).split(/[\s·,،]+/).map(nz).filter(t => t.length >= 6);
    if (toks.length) { const f = c.im.find(p => toks.some(t => p[0].includes(t))); if (f) it = f[1]; }
  }
  const s = it ? (it.sold || (+it.cnt || 0) <= 0 ? 'sold' : 'in') : u.ig ? 'ign' : (u.inv && u.invId) ? 'gone' : 'pend';
  r = { s, it }; c.st.set(u.id, r); return r;
}
const usState = u => usdSt(u).s;
const usItem = u => usdSt(u).it;
const USL = { pend: 'لم يدخل المخزون', in: 'في المخزون', sold: 'مباع ✓', gone: 'خرج من المخزون', ign: 'لن يدخل المخزون' };
function usPendN(k) {   // عدد السجلات المعلّقة (لم تدخل المخزون) ضمن مدة الاعتبار؛ k = مفتاح الإعداد الذي يفعّل العدّ
  if (k && !usdC(k)) return 0;
  const d = usdC('pdd'), lo = d ? Date.now() - d * 864e5 : 0;
  return (S.used || []).filter(u => u && (u.at || 0) >= lo && usState(u) == 'pend').length;
}
const usRpLine = () => { const n = usPendN('rp'); return n ? 'مستعمل: ' + arCnt(n, 'هاتف مشترى', 'هاتفان مشتريان', 'هواتف مشتراة', 'هاتفاً مشتراً') + ' لم يدخل المخزون' : ''; };
const usRpHtml = () => { const n = usPendN('rp'); return n ? `<div class="card ntc"><span class="f1">${I('alert')} <b>المستعمل:</b> ${arCnt(n, 'هاتف مشترى', 'هاتفان مشتريان', 'هواتف مشتراة', 'هاتفاً مشتراً')} لم يدخل المخزون</span><button class="btn s sm" onclick="go('usd',{uf:'pend'})">افتح</button></div>` : ''; };
/* ---------- مسح صور السجلات القديمة (اختياري، الافتراضي لا يمسح؛ يبقى السجل وتُمسح الصورة فقط) ---------- */
const USD_PI = [0, 90, 180, 365];
let USD_CLNT = 0;
function usdClean(force) {
  if ((typeof LOAD_BAD != 'undefined' && LOAD_BAD) || !S.users || !S.users.length) return;
  if (typeof SYS != 'undefined' && SYS.busy) return;
  const now = Date.now();
  if (!force && now - USD_CLNT < 60000) return;
  USD_CLNT = now;
  const d = usdC('pimg'); if (!d) return;
  const lo = now - d * 864e5; let chg = 0;
  (S.used || []).forEach(u => {
    if (u && u.id && (u.at || 0) < lo && (u.img || IMG[u.id])) { u.img = ''; u.imgx = 1; delImg(u.id); chg = 1; }
  });
  if (chg) save();
}
HK.render.push(() => usdClean(false));
/* ---------- فحوص الإدخال ---------- */
function usDup(imei, selfId) {
  const me = selfId ? S.used.find(x => x.id == selfId) : null, own = me ? usItem(me) : null;
  for (const t of String(imei || '').split(/[\s·,،]+/)) {
    const n = nz(t); if (n.length < 6) continue;
    if (S.items.some(i => i !== own && i.imei && nz(i.imei).includes(n))) return 'المخزون';
    if (S.rp.some(r => r.imei && nz(r.imei).includes(n))) return 'الصيانة';
    if (S.used.some(u => u.id != selfId && u.imei && nz(u.imei).includes(n))) return 'سجل شراء المستعمل';
  }
  return '';
}
const usdLuhn = s => { let t = 0; for (let i = 0; i < s.length; i++) { let d = +s[s.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } t += d; } return t % 10 == 0; };
function usdImeiWarn(imei) {
  const o = [];
  String(imei || '').split(/[\s·,،]+/).map(t => dg(t).trim()).filter(Boolean).forEach(t => {
    if (!/^\d{10,}$/.test(t)) return;
    if (t.length != 15) o.push('الرقم «' + t + '» ليس 15 رقماً (IMEI عادةً 15 رقماً)');
    else if (!usdLuhn(t)) o.push('الرقم «' + t + '» لا يطابق قاعدة IMEI (خطأ في الكتابة؟)');
  });
  return o;
}
function usdRepeat(v, selfId) {   // كم سجلاً سابقاً لنفس البائع (CIN أو الهاتف) خلال المدة
  const cin = nz(v.cin || ''), ph = waNum(v.tel || '').slice(-8), lo = Date.now() - usdC('rd') * 864e5;
  if (!cin && ph.length < 8) return 0;
  return S.used.filter(u => u.id != selfId && (u.at || 0) >= lo && ((cin && nz(u.cin || '') == cin) || (ph.length >= 8 && waNum(u.tel || '').slice(-8) == ph))).length;
}
const usdWarn = list => new Promise(res => {
  $('sh').innerHTML = `<div class="bar"></div><h3>تنبيه قبل الحفظ</h3>` + list.map(x => `<div class="card rs">${esc(x)}</div>`).join('')
    + `<div class="acts"><button class="btn s" onclick="finish(null)">رجوع للتعديل</button><button class="btn" onclick="finish(1)">حفظ كما هو</button></div>`;
  sheetOpen(res);
}).then(v => !!v);
/* ---------- الصور: التقاط أو معرض، وإمكانية إضافة صورة أخرى تُكدَّس تحت الأولى (صورة واحدة محفوظة) ---------- */
let UR = {}, UI = '', UCAMS = null, UAPP = 0, UCH = new Set(), UPR = 0, UCAM_RUN = 0;
const usdCur = () => UI.startsWith('data:') ? UI : (UI && UR.id && IMG[UR.id]) || '';
function usCamStop() {
  UCAM_RUN++;
  if (UCAMS) { UCAMS.getTracks().forEach(t => t.stop()); UCAMS = null; }
  const b = $('ucam_box'); if (b) b.remove();
}
HK.hide.push(usCamStop);
function usShowIm() { const m = $('u_im'); if (!m) return; m.src = usdCur(); m.hidden = false; ['u_imx', 'u_ima'].forEach(i => { if ($(i)) $(i).hidden = false; }); }
function usImDel() { UI = ''; const m = $('u_im'); if (m) { m.hidden = true; m.removeAttribute('src'); } ['u_imx', 'u_ima'].forEach(i => { if ($(i)) $(i).hidden = true; }); }
function usdDraw(src) {
  const w0 = src.videoWidth || src.naturalWidth || src.width, h0 = src.videoHeight || src.naturalHeight || src.height;
  if (!w0 || !h0) return Promise.resolve();
  const px = usdC('px'), k = Math.min(1, px / Math.max(w0, h0)), nw = Math.round(w0 * k), nh = Math.round(h0 * k), cur = UAPP ? usdCur() : '';
  const fin = ex => {
    const W = Math.max(nw, ex ? ex.width : 0), H = nh + (ex ? ex.height : 0);
    if (ex && H > px * 3.2) return toast('وصلت الحد الأقصى للصور في السجل');
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    let y = 0; if (ex) { x.drawImage(ex, Math.round((W - ex.width) / 2), 0); y = ex.height; }
    x.drawImage(src, Math.round((W - nw) / 2), y, nw, nh);
    UI = c.toDataURL('image/jpeg', H > px * 1.5 ? .58 : .62); usShowIm();
  };
  if (!cur) { fin(null); return Promise.resolve(); }
  return new Promise(res => { const e = new Image(); e.onload = () => { fin(e); res(); }; e.onerror = () => { fin(null); res(); }; e.src = cur; });
}
function usIM(f) {
  if (!f) return;
  const im = new Image(), u = URL.createObjectURL(f);
  im.onload = () => { URL.revokeObjectURL(u); usdDraw(im).then(() => { UAPP = 0; }); };
  im.onerror = () => { URL.revokeObjectURL(u); UAPP = 0; toast('تعذر قراءة الصورة'); };
  im.src = u;
}
function usCam(app) {
  if ($('ucam_box')) return usCamStop();
  UAPP = app ? 1 : 0;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return $('u_i').click();
  const runId = ++UCAM_RUN;
  $('u_im').insertAdjacentHTML('beforebegin', '<div id="ucam_box" class="card rp-cam-box"><video id="ucam_v" autoplay playsinline muted class="rp-cam-v"></video><div class="row2"><button type="button" class="btn sm f1" onclick="usCamSnap()">التقاط</button><button type="button" class="btn s sm" onclick="usCamStop()">إلغاء</button></div></div>');
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }).then(s => {
    const v = $('ucam_v');
    if (!v || runId !== UCAM_RUN) { s.getTracks().forEach(t => t.stop()); return; }
    UCAMS = s; v.srcObject = s; v.play().catch(() => { });
  }).catch(e => {
    if (runId !== UCAM_RUN) return;
    usCamStop(); toast(typeof camErr == 'function' ? camErr(e) : 'تعذر فتح الكاميرا', 0, 15000); $('u_i').click();
  });
}
function usCamSnap() {
  const v = $('ucam_v'); if (!v || !v.videoWidth) return toast('انتظر ظهور الصورة ثم اضغط التقاط');
  const k = Math.min(1, usdC('px') / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
  c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  usCamStop(); usdDraw(c).then(() => { UAPP = 0; });
}
/* ---------- النموذج ---------- */
function syncUsBrand() {
  const cur = (($('u_dev') || {}).value || '').trim().toLowerCase();
  const active = S.tags.brand.find(x => x && cur.startsWith(String(x).toLowerCase())) || '';
  document.querySelectorAll('.us-br').forEach((b, idx) => b.classList.toggle('on', S.tags.brand[idx] === active));
}
function pickUsBrand(j) {
  const b = S.tags.brand[j], el = $('u_dev'); if (!el) return;
  let cur = el.value.trim();
  const o = S.tags.brand.find(x => x && cur.toLowerCase().startsWith(String(x).toLowerCase()));
  if (o) cur = cur.slice(o.length).trim();
  el.value = o === b ? cur : (b + (cur ? ' ' + cur : ' '));
  syncUsBrand(); el.focus();
}
function usdChkTog(j) {
  const x = usdChkL()[j]; if (x === undefined) return;
  if (UCH.has(x)) UCH.delete(x); else UCH.add(x);
  const b = document.querySelectorAll('.us-ck')[j]; if (b) b.classList.toggle('on', UCH.has(x));
}
function usDiffWarn() {
  const n = $('u_dn'), el = $('u_diff'); if (!n || !el) return;
  const d = el.value.trim() === '' ? 0 : usDiffVal(el.value);
  n.hidden = d >= 0;
  if (d < 0) n.textContent = 'سعر المستعمل أعلى من سعر الهاتف: المحل هو من يدفع ' + (-d) + ' للزبون (الفرق بالسالب)';
}
function usOpen(rec) {
  UR = rec || {}; UI = UR.img || ''; UAPP = 0; UCH = new Set(UR.chk || []);
  const soldIt = UR.repOf ? S.items.find(x => x.id == UR.repOf) : null;
  UPR = UR.repPr || (soldIt ? (typeof phPrice == 'function' ? phPrice(soldIt.price) : xn(soldIt.price)) : 0);
  const shownImg = usdCur(), L = usdChkL(), mk = k => usdC(k) == 2 ? ' *' : '';
  $('sh').innerHTML = `<div class="bar"></div><h3>${UR.id ? 'تعديل شراء مستعمل' : (UR.repOf ? 'روپريز: استلام هاتف الزبون' : 'شراء هاتف مستعمل')}</h3>`
    + (typeof rpDatalists == 'function' ? rpDatalists() : '')
    + (UR.repTxt ? `<div class="card rp-sum-box"><b>مقابل بيع:</b> ${esc(UR.repTxt)}</div>` : '')
    + `<label>الجهاز / الموديل<input id="u_dev" data-sug="rd" value="${esc(UR.dev || '')}" placeholder="اختر ماركة من الأسفل أو اكتب الموديل (مثال: Samsung A54)" oninput="syncUsBrand()"></label>`
    + `<div class="rp-chip-box">${S.tags.brand.map((b, j) => `<button type="button" class="tag us-br" onclick="pickUsBrand(${j})">${esc(b)}</button>`).join('')}</div>`
    + `<div class="row2"><label class="f1">سعر شراء المستعمل<input id="u_price" type="tel" inputmode="decimal" value="${esc(UR.price || '')}" oninput="usCalcDiff()"></label>${UR.repOf ? `<label class="f1">الفرق المقبوض (الصولد)<input id="u_diff" type="tel" inputmode="decimal" value="${esc(UR.diff || '')}" oninput="usDiffWarn()"></label>` : ''}</div>`
    + (UR.repOf ? '<div id="u_dn" class="rs" hidden></div>' : '')
    + `<div class="row2"><label class="f1">اسم البائع<input id="u_name" autocomplete="off" value="${esc(UR.name || '')}"></label><label class="f1">رقم البطاقة (CIN)${mk('cin')}<input id="u_cin" value="${esc(UR.cin || '')}" placeholder="مثال: D123456"></label></div>`
    + `<label>هاتف البائع${mk('tel')}<input id="u_tel" type="tel" value="${esc(UR.tel || '')}" oninput="xCustLookup('u_name','u_tel',0)"></label>`
    + `<label>IMEI / الرقم التسلسلي${mk('imei')}<div class="row2 us-mt"><input id="u_imei" value="${esc(UR.imei || '')}" placeholder="امسح الباركود أو *#06#" class="f1"><button type="button" class="btn s sm" onclick="scanIntoInput('u_imei')">${I('scan')} مسح</button></div></label>`
    + (L.length ? `<div><label>الفحص عند الشراء (اضغط ما تم التحقق منه)${mk('chk')}</label><div class="rp-chip-box">${L.map((x, j) => `<button type="button" class="tag us-ck ${UCH.has(x) ? 'on' : ''}" onclick="usdChkTog(${j})">${esc(x)}</button>`).join('')}</div></div>` : '')
    + `<div><label>صورة البطاقة الوطنية / الهاتف (محمية)${mk('img')}</label><div class="row2"><button type="button" class="btn s sm" onclick="usCam()">التقاط صورة</button><button type="button" class="btn s sm" onclick="UAPP=0;$('u_i').click()">من المعرض</button><button type="button" id="u_ima" class="btn s sm" onclick="usCam(1)" ${shownImg ? '' : 'hidden'}>+ صورة أخرى</button><button type="button" id="u_imx" class="btn s sm del" onclick="usImDel()" ${shownImg ? '' : 'hidden'}>حذف الصورة</button></div><img id="u_im" ${shownImg ? `src="${shownImg}"` : 'hidden'} class="rp-sheet-im"><input id="u_i" type="file" accept="image/*" hidden onchange="usIM(this.files[0]);this.value=''"></div>`
    + `<label>ملاحظة (الحالة، الملحقات...)<textarea id="u_note">${esc(UR.note || '')}</textarea></label>`
    + `<div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button><button class="btn" onclick="usSub()">حفظ</button></div>`;
  syncUsBrand(); usDiffWarn();
  sheetOpen(v => { if (v) usCommit(UR, v); });
}
function usCalcDiff() {
  if (!UPR || !$('u_diff')) return;
  const d = Math.round((UPR - xn($('u_price').value)) * 100) / 100;
  $('u_diff').value = String(d);
  usDiffWarn();
}
function usSub() {
  const dev = $('u_dev').value.trim(), name = $('u_name').value.trim();
  if (!dev || !name) return toast('اكتب الجهاز واسم البائع');
  finish({
    dev, name,
    cin: $('u_cin').value.trim().toUpperCase(),
    tel: $('u_tel').value.trim(),
    imei: $('u_imei').value.trim(),
    price: $('u_price').value.trim(),
    diff: $('u_diff') ? $('u_diff').value.trim() : (UR.diff || ''),
    repOf: UR.repOf || '',
    repTxt: UR.repTxt || '',
    ...(UPR && UR.repOf ? { repPr: UPR } : {}),
    img: UI,
    chk: usdChkL().filter(x => UCH.has(x)),
    note: $('u_note').value.trim()
  });
}
async function usCommit(rec, v) {
  const live = rec.id ? S.used.find(x => x.id == rec.id) : null;
  if (rec.id && !live) return toast('حُذف هذا السجل من جهاز آخر');
  const isNew = !live;
  const back = msg => { if (msg) toast(msg, null, 6000); setTimeout(() => usOpen({ ...rec, ...v }), 260); };   // يعيد فتح النموذج بما كُتب (المرجع الحقيقي يُعدَّل دائماً عبر المعرّف)
  if (live && !usCanEd(live)) return toast('لا يمكنك تعديل هذا السجل (انتهت مدة التعديل أو ليس لك)');
  const stop = [], warn = [];
  const need = (k, ok, l) => { const m = usdC(k); if (!isNew || ok || !m) return; (m == 2 ? stop : warn).push(m == 2 ? 'مطلوب: ' + l : 'لم تُدخل: ' + l); };
  need('cin', v.cin, 'رقم البطاقة (CIN)'); need('imei', v.imei, 'IMEI'); need('tel', v.tel, 'هاتف البائع'); need('img', v.img, 'صورة البطاقة أو الهاتف');
  const L = usdChkL(), un = L.filter(x => !(v.chk || []).includes(x));
  if (isNew && usdC('chk') && L.length && un.length) (usdC('chk') == 2 ? stop : warn).push((usdC('chk') == 2 ? 'مطلوب إكمال الفحص: ' : 'لم تُفحص: ') + un.join('، '));
  if (isNew && v.repOf) { const it = S.items.find(x => x.id == v.repOf); if (!it || av(it) <= 0) stop.push('الهاتف المباع لم يعد متاحاً في المخزون'); }
  if (stop.length) return back(stop.join(' — '));
  if (usdC('vl')) {
    if (isNew || v.imei != live.imei) usdImeiWarn(v.imei).forEach(x => warn.push(x));
    if (v.cin && (isNew || v.cin != live.cin) && !/^[A-Z]{1,2}\d{5,7}$/.test(v.cin.replace(/\s/g, ''))) warn.push('شكل رقم البطاقة غير معتاد (مثال: D123456)');
  }
  if (usdC('dup') && v.imei && (isNew || v.imei != live.imei)) { const d = usDup(v.imei, live && live.id); if (d) warn.push('رقم IMEI موجود مسبقاً في ' + d); }
  const rn = usdC('rn');
  if (isNew && rn) { const rc = usdRepeat(v, ''); if (rc + 1 >= rn) warn.push('البائع نفسه سجّل ' + arCnt(rc, 'هاتف', 'هاتفين', 'هواتف', 'هاتفاً') + ' خلال ' + arCnt(usdC('rd'), 'يوم', 'يومين', 'أيام', 'يوماً') + ': هذا الهاتف رقم ' + (rc + 1)); }
  if (warn.length) {
    await new Promise(r => setTimeout(r, 240));
    if (!(await usdWarn(warn))) return back();
  }
  if (live) {
    commit('تم التعديل', () => {
      if (!v.img && IMG[live.id]) delImg(live.id);
      if (v.img && v.img.startsWith('data:image')) { putImg(live.id, v.img); v.img = 'idb:' + live.id; }
      Object.assign(live, v, { lb: S.me });
      if (v.img) delete live.imgx;
    });
    return;
  }
  const id = uid();
  if (v.img && v.img.startsWith('data:image')) { putImg(id, v.img); v.img = 'idb:' + id; }
  const o = { id, ...v, by: S.me, at: Date.now() };
  S.used.push(o);
  let took = 0;
  if (v.repOf) {
    const it = S.items.find(x => x.id == v.repOf);
    if (it && av(it) > 0) { it.cnt = Math.max(0, it.cnt - 1); phSoldFix(it); touch(it); took = 1; }
  }
  save(); render();
  toast(v.repOf ? 'تم تسجيل الروپريز وخصم الهاتف المباع' : 'تم تسجيل الشراء', () => {
    S.used = S.used.filter(x => x.id != o.id);
    delImg(o.id);
    if (took) { const it = S.items.find(x => x.id == v.repOf); if (it) { it.cnt += 1; phSoldFix(it); } }
  });
}
const usAdd = pre => usOpen(pre || {});
function usEd(id) { const u = S.used.find(x => x.id == id); if (!u) return; if (!usCanEd(u)) return toast('لا يمكنك تعديل هذا السجل (انتهت مدة التعديل أو ليس لك)'); usOpen(u); }
function usDel(id) {
  const u = S.used.find(x => x.id == id); if (!u) return;
  if (!can('del')) return toast('الحذف للمدير فقط');
  const hasRepIt = !!(u.repOf && S.items.find(x => x.id == u.repOf));
  const invIt = usItem(u), inStk = !!(invIt && !invIt.sold);
  const msg = 'حذف «شراء ' + u.dev + '» ؟'
    + (hasRepIt ? ' (سيُعاد الهاتف المباع في الروپريز إلى المخزون)' : '')
    + (inStk ? ' (ملاحظة: ما زال لهذا الهاتف بطاقة في المخزون لن تُحذف تلقائياً)' : '');
  sure(msg, 'حذف').then(y => {
    if (!y) return;
    const i = S.used.findIndex(x => x.id == id); if (i < 0) return;
    const o = S.used.splice(i, 1)[0], t = { id: uid(), coll: 'used', obj: o, label: 'شراء ' + o.dev, t: Date.now(), by: S.me || '' };
    const repIt = o.repOf ? S.items.find(x => x.id == o.repOf) : null;
    if (repIt) { repIt.cnt += 1; phSoldFix(repIt); repIt.by = S.me; }
    S.trash.push(t);
    if (typeof logAct == 'function') logAct('حذف', logLbl('used', 'شراء ' + o.dev));
    save(); render();
    toast('تم الحذف', () => restore(t.id, 1));
  });
}
function usIgn(id, on) {
  if (!usCanInv()) return toast('استبعاد المستعمل للمصرّح لهم فقط');
  const u = S.used.find(x => x.id == id); if (!u) return;
  commit(on ? 'تم الاستبعاد من المخزون' : 'تم إلغاء الاستبعاد', () => { if (on) u.ig = 1; else delete u.ig; });
}
function usZoom(id) {
  const u = S.used.find(x => x.id == id), src = u && uImg(u); if (!src || !usFull()) return;
  $('sh').innerHTML = `<div class="bar"></div><h3>${esc(u.dev + ' — ' + u.name)}</h3><img src="${src}" class="rp-zoom-im"><div class="acts"><button class="btn s" onclick="finish(null)">إغلاق</button></div>`;
  sheetOpen(() => { });
}
/* ---------- الإدخال للمخزون ---------- */
function usDevStrip(dev, br) {
  const d = String(dev || '').trim();
  if (!br) return d;
  if (d.toLowerCase().startsWith(br.toLowerCase()) && (!d[br.length] || /\s/.test(d[br.length]))) return d.slice(br.length).trim() || d;
  const m = d.match(/^(\S+)\s+(.+)$/);
  if (m && nz(m[1]) == nz(br)) return m[2].trim() || d;
  return d;
}
function usInv(id) {
  if (!usCanInv()) return toast('إدخال المستعمل للمخزون للمصرّح لهم فقط');
  const u = S.used.find(x => x.id == id); if (!u) return;
  const st = usState(u);
  if (st == 'in') return toast('هذا الهاتف في المخزون مسبقاً');
  if (st == 'sold') return toast('هذا الهاتف مسجّل كمباع');
  $('sh').innerHTML = '';
  const br = (typeof brOfName == 'function' ? brOfName(u.dev) : '') || '', cn = usdC('cn') && u.price;
  const nm = usDevStrip(u.dev, br);
  const noteText = [u.note || '', cn ? 'سعر الشراء: ' + u.price : ''].filter(Boolean).join(' · ');
  sheetOpen(v => {
    if (!v) return;
    delete v._more; v.usSrc = u.id;      // الربط بمعرّف صريح؛ الحالة تُشتق من وجود البطاقة
    phDone(v, PR);
  });
  phForm({ brand: br, name: nm, imei: u.imei || '', price: '', note: noteText, cond: 'مستعمل', cnt: 1, _fromUsed: 1 });
  if ($('pp')) $('pp').placeholder = 'اكتب سعر البيع' + (u.price && usFull() ? ' (اشتريته بـ ' + u.price + ')' : '');
}
/* ---------- الروپريز ---------- */
window.usFromRep = function (itemId) {
  const it = S.items.find(x => x.id == itemId); if (!it) return;
  if (typeof av == 'function' && av(it) <= 0) return toast('لا توجد قطع متاحة من هذا الهاتف');
  const title = [it.brand, it.name, it.color, it.cap].filter(Boolean).join(' ');
  const pr = typeof phPrice == 'function' ? phPrice(it.price) : xn(it.price);
  usOpen({ repOf: it.id, repTxt: title + (it.price ? ' (' + it.price + ')' : ''), repPr: pr });
};
function usRepPick() {
  $('sh').innerHTML = `<div class="bar"></div><h3>اختر الهاتف الذي يشتريه الزبون</h3><input id="urp_q" placeholder="ابحث بالماركة أو الموديل أو IMEI" oninput="usRepF()"><div id="urp_l"></div><div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button></div>`;
  sheetOpen(() => { }); usRepF();
}
function usRepF() {
  const q = ($('urp_q') || {}).value || '', n = nz(q);
  const L = S.items.filter(i => i.sec == 'phones' && !i.sold && av(i) > 0 && (!n || nzHit(nz([i.brand, i.name, i.color, i.ram, i.cap, i.cond, i.imei, i.code].join(' ')), q, n))).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 12);
  if ($('urp_l')) $('urp_l').innerHTML = L.map(i => `<button type="button" class="card row2 us-pick" onclick="usRepGo('${i.id}')"><div class="f1"><b><bdi>${esc([i.brand, i.name].filter(Boolean).join(' '))}</bdi></b><div class="m">${esc([i.color, i.ram, i.cap, i.cond].filter(Boolean).join(' · '))}</div></div>${i.price ? prBadge(i.price) : ''}</button>`).join('') || '<p class="m">لا توجد هواتف متاحة مطابقة</p>';
}
function usRepGo(id) { finish(null); setTimeout(() => usFromRep(id), 380); }
/* ---------- البطاقات ---------- */
const usChip = u => { const s = usState(u); return `<span class="us-st ${s}">${USL[s]}</span>`; };
function usActs(u) {
  const s = usState(u), it = usItem(u), b = [];
  if (usCanInv() && (s == 'pend' || s == 'gone')) b.push(`<button class="btn s sm" onclick="usInv('${u.id}')">إدخال للمخزون</button>`);
  if (usCanInv() && s == 'pend') b.push(`<button class="btn s sm" onclick="usIgn('${u.id}',1)">لن يدخل المخزون</button>`);
  if (usCanInv() && s == 'ign') b.push(`<button class="btn s sm" onclick="usIgn('${u.id}',0)">إلغاء الاستبعاد</button>`);
  if (s == 'in' && it) b.push(`<button class="btn s sm" onclick="phGO('${it.id}')">فتح بطاقة الهاتف</button>`);
  if (usCanEd(u)) b.push(`<button class="btn s sm" onclick="usEd('${u.id}')">تعديل</button>`);
  if (can('del')) b.push(`<button class="btn s sm del rp-icb" onclick="usDel('${u.id}')">حذف</button>`);
  return b.length ? `<div class="sub">${b.join('')}</div>` : '';
}
const usMeta = u => `<div class="rp-meta"><div class="rp-meta-line"><span><bdi class="ltr">${fd(u.at)}</bdi></span><b><bdi>${esc(u.by || '')}</bdi></b></div></div>`;
const usedCard = u => {
  if (!usFull()) return usedLite(u);
  const im = uImg(u), rn = usdC('rn'), rep = rn ? usdRepeat(u, u.id) + 1 : 0, L = usdChkL(), un = L.filter(x => !(u.chk || []).includes(x));
  const dv = u.diff ? usDiffVal(u.diff) : 0;
  return `<div class="card"><div class="row2 us-wrap">${im ? `<img onclick="usZoom('${u.id}')" src="${im}" class="rp-th">` : ''}<div class="f1"><b><bdi>${esc(u.dev)}</bdi></b>${usdC('st') ? usChip(u) : ''}<div class="m">البائع: ${esc(u.name)}</div></div>${u.tel ? xTel(u.tel) : ''}${u.price ? prBadge(u.price) : ''}</div>`
    + (u.cin ? `<div class="m us-cin us-mt">${I('idcard')} CIN: <bdi>${esc(u.cin)}</bdi></div>` : `<div class="rs us-mt">بدون رقم بطاقة وطنية (CIN)</div>`)
    + (rn && rep >= rn ? `<div class="rs us-mt">بائع متكرر: ${arCnt(rep, 'هاتف', 'هاتفين', 'هواتف', 'هاتفاً')} خلال ${arCnt(usdC('rd'), 'يوم', 'يومين', 'أيام', 'يوماً')}</div>` : '')
    + (u.repTxt ? `<div class="m">روپريز مقابل: ${esc(u.repTxt)}${u.diff ? ' · الفرق ' + (dv < 0 ? 'دفعه المحل' : 'المقبوض') + ': <b>' + esc(String(Math.abs(dv))) + ' درهم</b>' : ''}</div>` : '')
    + (u.imei ? `<div class="m">IMEI: <bdi class="ltr">${esc(u.imei)}</bdi></div>` : '')
    + (Array.isArray(u.chk) && L.length ? (un.length ? `<div class="m">لم يُفحص: ${esc(un.join('، '))}</div>` : '<div class="m">تم فحص كل البنود ✓</div>') : '')
    + (u.imgx && !u.img ? '<div class="m">حُذفت الصورة تلقائياً بعد المدة المحددة</div>' : '')
    + (u.note ? `<div class="m">${esc(u.note)}</div>` : '')
    + usMeta(u) + usActs(u) + '</div>';
};
const usedLite = u => `<div class="card"><div class="row2"><div class="f1"><b><bdi>${esc(u.dev)}</bdi></b>${usdC('st') ? usChip(u) : ''}${u.imei ? `<div class="m">IMEI: <bdi class="ltr">${esc(u.imei)}</bdi></div>` : ''}${u.note ? `<div class="m">${esc(u.note)}</div>` : ''}</div></div>` + usMeta(u) + usActs(u) + '</div>';
const usGoQ = id => { const u = S.used.find(x => x.id == id); if (u) go('usd', { q: u.imei || u.dev }); };
const usedMini = u => `<div class="card row2 us-pick" onclick="usGoQ('${u.id}')"><div class="f1"><b><bdi>${esc(u.dev)}</bdi></b>${usChip(u)}<div class="m">مشترى مستعمل · <bdi class="ltr">${fd(u.at)}</bdi></div></div></div>`;
const usHay = u => (usFull() ? [u.dev, u.name, u.cin, u.tel, u.imei, u.note, u.repTxt] : [u.dev, u.imei, u.note]).concat(u.repOf ? ['روپريز'] : [], [USL[usState(u)]]).join(' ');
const usMatch = (u, n, q) => nzHit(nz(usHay(u)), q, n);
/* ---------- الشاشة: شرائح الفلترة والقائمة ---------- */
const usdFlt = { pend: u => usState(u) == 'pend', nocin: u => !u.cin, noimg: u => !u.img && !u.imgx, rep: u => !!u.repOf };
function usChips() {
  if (!usFull() && (V.uf == 'nocin' || V.uf == 'noimg')) V.uf = '';
  const L = S.used || [], c = k => L.filter(usdFlt[k]).length;
  const A = [['', 'الكل', L.length], ['pend', 'لم يدخل المخزون', c('pend')], ...(usFull() ? [['nocin', 'بدون CIN', c('nocin')], ['noimg', 'بدون صورة', c('noimg')]] : []), ['rep', 'روپريز', c('rep')]];
  return A.map(([k, l, n]) => `<button class="tag ${(V.uf || '') == k ? 'on' : ''}" onclick="V.uf='${k}';V.lim=40;usF()">${l} (${n})</button>`).join('');
}
function usListHtml() {
  if (!usFull() && (V.uf == 'nocin' || V.uf == 'noimg')) V.uf = '';
  let L = (S.used || []).slice(); const qRaw = V.q || '', n = nz(qRaw);
  if (V.uf && usdFlt[V.uf]) L = L.filter(usdFlt[V.uf]);
  if (n) L = L.filter(u => usMatch(u, n, qRaw));
  const np = u => usState(u) == 'pend' ? 1 : 0;
  L.sort(usdC('ds') ? (a, b) => np(b) - np(a) || (b.at || 0) - (a.at || 0) : (a, b) => (b.at || 0) - (a.at || 0));
  if (!L.length) {
    const allHit = n && V.uf ? (S.used || []).filter(u => usMatch(u, n, qRaw)).length : 0;
    const hint = allHit ? `<div class="card row2"><span class="f1 m">${arCnt(allHit, 'سجل مطابق', 'سجلان مطابقان', 'سجلات مطابقة', 'سجلاً مطابقاً')} في «الكل»</span><button type="button" class="btn s sm" onclick="V.uf='';V.lim=40;usF()">البحث في الكل</button></div>` : '';
    return emptyBox(n || V.uf ? 'لا توجد سجلات مطابقة' : 'لا توجد سجلات شراء مستعمل بعد', n || V.uf ? '' : 'اضغط على «+ تسجيل شراء هاتف مستعمل» في الأعلى') + hint;
  }
  const limN = V.lim || 40, rem = L.length - limN;
  return L.slice(0, limN).map(usedCard).join('') + (rem > 0 ? `<button class="btn s" onclick="V.lim=(V.lim||40)+40;usF()">عرض المزيد (+${Math.min(40, rem)} من ${rem} متبقية)</button>` : '');
}
function usF() {
  if ($('usc')) $('usc').innerHTML = usChips();
  if ($('usl')) $('usl').innerHTML = usListHtml();
  const c = $('us_q_clr'); if (c) c.hidden = !String(V.q || '').trim();
}
function usClrQ() { V.q = ''; V.lim = 40; const i = $('us_q'); if (i) { i.value = ''; i.focus(); } usF(); }
VW.usd = () => ({
  t: 'شراء المستعمل',
  h: `<button class="btn" onclick="usAdd()">+ تسجيل شراء هاتف مستعمل</button>`
    + (usdC('rb') || usFull() ? `<div class="pair-grid">${usdC('rb') ? `<button class="btn s" onclick="usRepPick()">${I('swap')} روپريز (تبديل)</button>` : ''}${usFull() ? `<button class="btn s" onclick="usExp()">تصدير السجل</button>` : ''}</div>` : '')
    + `<div class="sec-panel">${usdC('fl') ? `<div class="sec-tags" id="usc">${usChips()}</div>` : ''}<div class="q-wrap ${usdC('fl') ? 'gd-q' : ''}"><input id="us_q" placeholder="${usFull() ? 'ابحث بالاسم، رقم البطاقة CIN، IMEI أو الموديل' : 'ابحث بالموديل أو IMEI'}" value="${esc(V.q || '')}" oninput="V.q=this.value;V.lim=40;usF()"><button id="us_q_clr" type="button" class="q-clr" ${V.q ? '' : 'hidden'} onclick="usClrQ()" aria-label="مسح البحث">✕</button></div></div>`
    + `<div id="usl">${usListHtml()}</div>`
});
/* ---------- تصدير السجل (CSV بلا صور) ---------- */
function usExp() {
  if (!usFull()) return toast('التصدير للمصرّح لهم فقط');
  $('sh').innerHTML = `<div class="bar"></div><h3>تصدير سجل شراء المستعمل</h3><p class="m">ملف CSV بدون الصور، يحوي بيانات البائعين غير مشفّرة: احفظه في مكان آمن.</p><div class="sub">${[[1, 'اليوم'], [7, '7 أيام'], [30, '30 يوماً'], [0, 'الكل']].map(([d, l]) => `<button class="btn s" onclick="usExpGo(${d})">${l}</button>`).join('')}</div><div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button></div>`;
  sheetOpen(() => { });
}
function usExpGo(d) {
  if (!usFull()) return;
  const lo = d == 1 ? new Date().setHours(0, 0, 0, 0) : d ? Date.now() - d * 864e5 : 0;
  const q = x => { let s = String(x == null ? '' : x); if (/^[\t\r=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const H = ['التاريخ', 'الجهاز', 'IMEI', 'اسم البائع', 'CIN', 'هاتف البائع', 'سعر الشراء', 'الفرق (روپريز)', 'الحالة', 'الموظف', 'ملاحظة'];
  const rows = S.used.filter(u => (u.at || 0) >= lo).sort((a, b) => (a.at || 0) - (b.at || 0)).map(u => [fd(u.at).replace(/\u200E/g, ''), u.dev, u.imei, u.name, u.cin, u.tel, u.price, u.diff, USL[usState(u)], u.by, u.note].map(q).join(','));
  if (!rows.length) return toast('لا توجد سجلات في هذه المدة');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + [H.map(q).join(','), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'used-purchases-' + new Date().toISOString().slice(0, 10) + '.csv';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  finish(null); toast('تم تجهيز الملف (' + rows.length + ' سجل)');
}
/* ---------- صفحة إعدادات المدير (st_usd) ---------- */
function usdSet(k, v) { if (!isAdmin()) return toast('للمدير فقط'); upd(() => { S.cfg.usd = S.cfg.usd || {}; if (v === undefined) delete S.cfg.usd[k]; else S.cfg.usd[k] = v; }); }
const usdCyc = (k, n) => usdSet(k, (usdC(k) + 1) % n);
const usdTog = k => usdSet(k, usdC(k) ? 0 : 1);
function usdPimg() {
  if (!isAdmin()) return toast('للمدير فقط');
  const nx = USD_PI[(USD_PI.indexOf(usdC('pimg')) + 1) % USD_PI.length];
  if (!nx) return usdSet('pimg', 0);
  const n = (S.used || []).filter(u => (u.img || IMG[u.id]) && (u.at || 0) < Date.now() - nx * 864e5).length;
  sure('مسح صور المستعمل الأقدم من ' + nx + ' يوماً؟' + (n ? ' سيُمسح الآن ' + arCnt(n, 'صورة', 'صورتان', 'صور', 'صورة') + ' ولا يمكن استرجاعها.' : ''), 'تفعيل').then(y => { if (y) { usdSet('pimg', nx); usdClean(true); } });
}
const usdPx = () => usdSet('px', ({ 800: 1000, 1000: 1400 })[usdC('px')] || 800);
function usdNum(k, l) {
  if (!isAdmin()) return toast('للمدير فقط');
  ask(l, [{ k: 'v', l: k == 'rd' ? 'عدد الأيام (1 فأكثر)' : 'القيمة (0 = إيقاف أو بلا حد)', t: 'tel', v: usdC(k) }]).then(v => {
    if (!v || v.v.trim() === '') return;
    const n = ci(v.v);
    if (k == 'rd' && n < 1) return toast('اكتب يوماً واحداً على الأقل');
    usdSet(k, n);
  });
}
function usdChkEd() {
  if (!isAdmin()) return toast('للمدير فقط');
  ask('قائمة الفحص عند الشراء', [{ k: 'v', l: 'بند في كل سطر (حتى 12 بنداً). اتركها فارغة لإخفاء القائمة', t: 'area', v: usdChkL().join('\n') }]).then(v => {
    if (v) usdSet('chkL', [...new Set(v.v.split(/\n+/).map(x => x.trim()).filter(Boolean))].slice(0, 12));
  });
}
function usdReset() {
  if (!isAdmin()) return toast('للمدير فقط');
  sure('إرجاع كل خيارات «شراء المستعمل» إلى الإعدادات الافتراضية؟', 'إرجاع').then(y => {
    if (y) upd(() => { delete S.cfg.usd; if (typeof logAct == 'function') logAct('إعادة ضبط شراء المستعمل', 'الإعدادات الافتراضية'); });
  });
}
VW.st_usd = () => {
  if (!isAdmin()) return { t: 'خيارات شراء المستعمل', h: '<p class="m">هذه الصفحة للمدير فقط.</p>' };
  const ed = isAdmin(), hasChkCustom = !!(S.cfg.usd && Array.isArray(S.cfg.usd.chkL)), hasAnyCustom = !!(S.cfg.usd && Object.keys(S.cfg.usd).length);
  return {
    t: 'خيارات شراء المستعمل',
    h: '<p class="m">اضغط على أي بند لتغييره؛ التغيير يصل كل الأجهزة. عرض بيانات البائعين (CIN والهاتف والسعر والصور) يُضبط من: المزيد ← الصلاحيات.</p>'
      + '<h3>ما يُطلب عند تسجيل الشراء</h3>'
      + [['cin', 'رقم البطاقة الوطنية (CIN)'], ['imei', 'IMEI'], ['tel', 'هاتف البائع'], ['img', 'صورة البطاقة أو الهاتف'], ['chk', 'إكمال قائمة الفحص']].map(([k, l]) => row(l, `usdCyc('${k}',3)`, USM[usdC(k)])).join('')
      + row('قائمة الفحص (البنود)', 'usdChkEd()', usdChkL().length + ' بنداً')
      + (hasChkCustom ? row('استرجاع قائمة الفحص الافتراضية', "usdSet('chkL')") : '')
      + '<h3>التنبيهات</h3>'
      + swRow('تحقق من شكل IMEI والبطاقة', "usdTog('vl')", usdC('vl'), 'تنبيه فقط، لا يمنع الحفظ')
      + swRow('تنبيه IMEI مكرر', "usdTog('dup')", usdC('dup'))
      + row('تنبيه البائع المتكرر: عدد الهواتف (0 = إيقاف)', "usdNum('rn','عدد الهواتف الذي يُنبَّه عنده')", usdC('rn') || 'متوقف')
      + row('…خلال كم يوماً', "usdNum('rd','المدة بالأيام')", usdC('rd') + ' أيام')
      + '<h3>الخصوصية والتعديل</h3>'
      + swRow('حصر «إدخال للمخزون» و«لن يدخل المخزون» بالمصرّح لهم بـ «شراء المستعمل» أو المدير', "usdTog('invA')", usdC('invA'))
      + swRow('ظهور المستعمل في البحث الموحّد والباركود (بعرض مختصر)', "usdTog('sr')", usdC('sr'))
      + swRow('نسخ سعر الشراء إلى ملاحظة الهاتف عند الإدخال للمخزون', "usdTog('cn')", usdC('cn'), 'يراه كل من يفتح بطاقة الهاتف')
      + row('مدة السماح بتعديل السجل (ساعات، 0 = بلا حد للمصرّح له ولا تعديل لغيره)', "usdNum('edh','ساعات التعديل')", usdC('edh') + ' ساعة')
      + '<h3>الشاشة</h3>'
      + swRow('شرائح الفلترة', "usdTog('fl')", usdC('fl'))
      + swRow('شارة حالة السجل على البطاقة', "usdTog('st')", usdC('st'))
      + row('الترتيب', "usdCyc('ds',2)", ['الأحدث أولاً', 'غير المُدخلة للمخزون أولاً'][usdC('ds')])
      + swRow('زر «روپريز» في شاشة المستعمل', "usdTog('rb')", usdC('rb'))
      + swRow('زر «+ شراء مستعمل» عند مسح IMEI غير مسجّل', "usdTog('bx')", usdC('bx'))
      + '<h3>التقرير والرئيسية</h3>'
      + swRow('سطر «لم يدخل المخزون» في تقرير المعلم', "usdTog('rp')", usdC('rp'))
      + swRow('رقم التنبيه على بطاقة القسم في الرئيسية', "usdTog('hb')", usdC('hb'))
      + row('يُعدّ معلّقاً إن مرّت عليه أقل من (أيام، 0 = بلا حد)', "usdNum('pdd','عدد الأيام')", usdC('pdd') ? usdC('pdd') + ' يوماً' : 'بلا حد')
      + '<h3>الصور</h3>'
      + row('دقة الصورة', 'usdPx()', usdC('px') + ' بكسل')
      + row('مسح صور السجلات القديمة بعد', 'usdPimg()', usdC('pimg') ? usdC('pimg') + ' يوماً' : 'لا تُمسح')
      + '<p class="m">الدقة الأعلى أوضح لقراءة رقم البطاقة لكنها تستهلك مساحة المزامنة أكثر. المسح يزيل الصورة فقط ويبقى السجل؛ وقد تكون الصورة مرجعك الوحيد لهوية البائع، فاختر مدة تناسب المحل.</p>'
      + (ed && hasAnyCustom ? '<button class="btn s" onclick="usdReset()">إرجاع إعدادات شراء المستعمل الافتراضية</button>' : '')
  };
};
MORE.push({ g: 'sec', o: 45, ao: 1, l: 'شراء المستعمل', d: 'إلزامية الحقول وقائمة الفحص والتنبيهات والخصوصية والتقرير', fn: "go('st_usd')" });
/* ---------- التسجيل في البحث والباركود ---------- */
SRCH.push({ k: 'used', l: 'مستعمل', run: (n, Q) => usdC('sr') ? S.used.filter(u => usMatch(u, n, Q)).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 20).map(usedMini) : [] });
BCM.push(c => { const n = nz(c); if (usHid() || !usdC('sr') || n.length < 6) return ''; return S.used.filter(u => u.imei && String(u.imei).split(/[\s·,،]+/).map(nz).some(t => t && (t === n || (n.length >= 8 && t.includes(n)))) && usState(u) != 'in').map(usedMini).join(''); });
function bcNewUs() { usAdd({ imei: BCODE }); }
BCX.push(() => !usHid() && usdC('bx') ? `<button class="btn s sm" onclick="bcNewUs()">${I('cused')} + شراء مستعمل</button>` : '');