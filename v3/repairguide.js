/* repairguide.js — الصيانة (3/3): دليل أسعار الإصلاح، طلبات الزبائن، الأرشفة، وإعدادات الصيانة. يُحمَّل بعد repairform.js وقبل report.js */
const gdCard = g => `<div class="card cmp"><div class="ph-top"><b class="ph-nm"><bdi>${esc(g.m)}</bdi></b><div class="ph-pr-wrap">${prBadge(g.p)}${g.p2 ? `<span class="m">أصلي:</span>${prBadge(g.p2)}` : ''}</div></div><div class="row2" style="margin-top:4px;flex-wrap:wrap"><span class="m f1">${esc(g.f)}${g.n ? ' · ' + esc(g.n) : ''}</span>${can('price') ? `<button class="btn s sm" onclick="gdEd('${g.id}')">تعديل</button><button class="btn s sm del" onclick="gdDel('${g.id}')">حذف</button>` : ''}</div></div>`;
const gdList = (q, flt) => {
  const n = nz(q || ''), fn = nz(flt || '');
  return S.guide.filter(g => (!fn || nz(g.f).includes(fn)) && (!n || nzHit(nz(g.m + ' ' + g.f + ' ' + (g.n || '')), q, n))).sort((a, b) => a.m.localeCompare(b.m)).map(gdCard).join('') || emptyBox('لا توجد تسعيرات مطابقة', can('price') ? 'اضغط على «+ إضافة تسعيرة» في الأعلى لإضافة سعر إصلاح جديد' : '');
};
VW.gd = () => {
  const gf = V.gf || '';
  return {
    t: 'دليل أسعار الإصلاح',
    h: (can('price') ? '<button class="btn" onclick="gdEd(null)">+ إضافة تسعيرة</button>' : '')
      + `<div class="sec-panel">`
      + `<div class="sec-tags">${[`<button class="tag ${!gf ? 'on' : ''}" onclick="V.gf='';render()">الكل (${S.guide.length})</button>`, ...S.tags.fault.map(f => `<button class="tag ${gf == f ? 'on' : ''}" onclick="V.gf=${esc(JSON.stringify(f))};render()">${esc(f)}</button>`)].join('')}</div>`
      + `<input class="rp-srch" placeholder="ابحث: موديل الهاتف أو الماركة أو العطل..." value="${esc(V.q || '')}" oninput="V.q=this.value;$('gdl').innerHTML=gdList(V.q,V.gf)">`
      + `</div><div id="gdl">${gdList(V.q, gf)}</div>`
  };
};
window.pickGdBrand = j => {
  const b = S.tags.brand[j], el = $('gd_m'); if (!el) return; let cur = el.value.trim();
  const o = S.tags.brand.find(x => x && cur.toLowerCase().startsWith(String(x).toLowerCase()));
  if (o && o.toLowerCase() === b.toLowerCase()) el.value = cur.slice(o.length).trim();
  else { if (o) cur = cur.slice(o.length).trim(); el.value = b + (cur ? ' ' + cur : ' '); }
  el.focus();
};
window.pickGdFault = j => { const el = $('gd_f'); if (el) el.value = S.tags.fault[j]; };
function gdEd(id) {
  if (!can('price')) return toast('للمدير فقط');
  const g = id ? S.guide.find(x => x.id == id) : {};
  $('sh').innerHTML = `<div class="bar"></div><h3>${id ? 'تعديل تسعيرة' : 'تسعيرة جديدة'}</h3>`
    + `<label>الموديل (اختر الماركة أو اكتب الموديل)<input id="gd_m" data-sug="rd" value="${esc(g.m || '')}" placeholder="مثال: Samsung A15"></label>`
    + `<div class="rp-chip-box">${S.tags.brand.map((b, j) => `<button type="button" class="tag" onclick="pickGdBrand(${j})">${esc(b)}</button>`).join('')}</div>`
    + `<label>العطل (اختر من الأسفل أو اكتب)<input id="gd_f" value="${esc(g.f || 'تغيير شاشة')}"></label>`
    + `<div class="rp-chip-box">${S.tags.fault.map((x, j) => `<button type="button" class="tag" onclick="pickGdFault(${j})">${esc(x)}</button>`).join('')}</div>`
    + `<div class="row2"><label class="f1">السعر العادي (درهم)<input id="gd_p" type="tel" value="${esc(g.p || '')}"></label><label class="f1">سعر الأصلي / فئة 2 (اختياري)<input id="gd_p2" type="tel" value="${esc(g.p2 || '')}"></label></div>`
    + `<label>ملاحظة (اختياري)<input id="gd_n" value="${esc(g.n || '')}"></label>`
    + `<div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button><button class="btn" onclick="gdSave()">حفظ</button></div>`;
  sheetOpen(v => {
    if (!v) return;
    upd(() => { if (id) Object.assign(g, v); else S.guide.push({ id: uid(), ...v }); });
  });
}
window.gdSave = () => {
  const m = $('gd_m').value.trim(), f = $('gd_f').value.trim(), p = $('gd_p').value.trim(), p2 = $('gd_p2').value.trim(), n = $('gd_n').value.trim();
  if (!m || !f || !p) return toast('الموديل والعطل والسعر مطلوبة');
  finish({ m, f, p, p2, n });
};
function gdDel(id) { const g = S.guide.find(x => x.id == id); if (g) del('guide', id, g.m + ' ' + g.f); }
/* ---------- طلبات الزبائن: حقول منفصلة (السلعة t · الاسم cn · الهاتف tel · العدد cnt) + الحالة (nt: أُبلغ) ---------- */
const RQ_PH = /(?:00)?(?:\+?212|0)[\s\-.]*[567](?:[\s\-.]*\d){8}/g;
const rqStrip = x => dg(x).replace(RQ_PH, '').replace(/[-–—:،.]/g, ' ').replace(/\s+/g, ' ').trim();
function rqTel(txt) {   // استخراج رقم من نص حر (للسجلات القديمة)
  const m = dg(txt || '').match(/(?:00)?(?:\+?212|0)[\s\-.]*[567](?:[\s\-.]*\d){8}/);
  return m ? m[0].replace(/\D/g, '') : '';
}
/* هاتف الإدخال: يقبل 06… و+212… و00212… وتسعة أرقام بلا صفر، ويُحفظ بصيغة محلية */
function rqPh(s) {
  let d = dg(s || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00212')) d = '0' + d.slice(5); else if (d.startsWith('212')) d = '0' + d.slice(3); else if (d.length == 9 && /^[567]/.test(d)) d = '0' + d;
  return d;
}
/* قراءة الطلب: الجديد (v=2) حقول منفصلة، والقديم يُستخرج من النص الحر «سلعة — اسم هاتف» */
function rqGet(q) {
  if (q.v == 2) return { item: q.t || '', cn: q.cn || '', tel: q.tel || '' };
  const t = String(q.t || ''), k = t.indexOf(' — ');
  const item = rqStrip(k >= 0 ? t.slice(0, k) : t), cn = k >= 0 ? rqStrip(t.slice(k + 3)) : '';
  return { item: item || rqStrip(t) || t, cn, tel: rqTel(t) };
}
const rqCnt = q => Math.max(1, +q.cnt || 1);
const rqText = q => { const g = rqGet(q); return g.item + ' ' + g.cn + ' ' + g.tel; };
const rqTelOf = q => rqGet(q).tel;
const rqDays = q => Math.floor((Date.now() - Math.max(q.la || 0, q.at || 0)) / 864e5);
const rqFresh = q => { const h = +lim('rqh') || 0; return !h || rqDays(q) <= h; };
const rqLive = q => !q.nt && rqFresh(q);                                   // بانتظار الإبلاغ وغير قديم
const rqForReport = q => rqFresh(q) && (!q.nt || S.cfg.rqn === 0);          // يظهر في التقرير
function rqGroups(all) {   // تجميع الطلب الواحد (بالاسم المطبَّع) مع مجموع العدد
  const M = new Map();
  (S.req || []).forEach(q => {
    if (!all && !rqForReport(q)) return;
    const it = rqGet(q).item, k = nz(it) || q.id;
    let g = M.get(k); if (!g) { g = { item: it, n: 0, ids: [], at: 0 }; M.set(k, g); }
    g.n += rqCnt(q); g.ids.push(q.id); g.at = Math.max(g.at, q.at || 0);
  });
  return [...M.values()].sort((a, b) => b.n - a.n || b.at - a.at);
}
const rqAgeTxt = t => typeof dbtAgeTxt == 'function' ? dbtAgeTxt(Math.floor((Date.now() - (t || Date.now())) / 864e5)) : fd(t);
function rqSugList() {   // اقتراحات الإدخال من موديلات المحل وطلبات سابقة
  const set = new Set();
  rndAll().forEach(i => {
    if (i._jl == 'tp') return;
    if (i._jl == 'ag') { if (i.d.title) set.add(i.d.title); return; }
    if (i.sec == 'phones') set.add([i.brand, i.name].filter(Boolean).join(' '));
    else if (i.sec == 'case') set.add('بوشيط ' + csNm(i));
    else if (i.sec == 'glass') { const g = S.gg.find(x => x.id == i.gid); if (g) gMods(g, i.ty).forEach(m => set.add('أنتي كاس ' + m)); }
    else if (i.sec == 'acc') set.add(acName(i));
  });
  (S.req || []).forEach(q => { const t = rqGet(q).item; if (t) set.add(t); });
  return [...set].filter(Boolean).slice(0, 400);
}
function rqStock(txt) {   // أصناف متوفرة تطابق ما يكتبه الموظف الآن
  if (String(txt || '').trim().length < 2) return [];
  return rndAll().filter(i => i._jl != 'tp' && !jlIsZero(i) && rqMatch(txt, jlTextOf(i))).slice(0, 3).map(i => jlNameOf(i));
}
function rqForm(v, title) {
  const p = ask(title, [
    { k: 't', l: 'السلعة أو الموديل المطلوب (مثال: بوشيط A54 / شاشة iPhone 13)', v: v.t },
    { k: 'cn', l: 'اسم الزبون (اختياري)', v: v.cn },
    { k: 'tel', l: 'هاتفه (اختياري — لإبلاغه بالواتساب فور توفرها)', t: 'tel', v: v.tel }
  ]);
  const tEl = $('f_t');
  if (tEl && $('sh')) {
    $('sh').insertAdjacentHTML('beforeend', `<datalist id="rq_dl">${rqSugList().map(x => `<option value="${esc(x)}">`).join('')}</datalist>`);
    tEl.setAttribute('list', 'rq_dl'); tEl.setAttribute('autocomplete', 'off');
    if (S.cfg.rqa !== 0) {   // تلميح غير مانع: السلعة متوفرة أصلاً
      const lb = tEl.closest('label'), h = document.createElement('div');
      h.id = 'rq_hint'; h.className = 'm rq-hint'; h.hidden = true;
      if (lb) lb.insertAdjacentElement('afterend', h);
      let tm = 0;
      const up = () => { const r = rqStock(tEl.value); h.hidden = !r.length; h.textContent = r.length ? '⚠ يبدو أنها متوفرة في المحل: ' + r.join('، ') : ''; };
      tEl.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(up, 250); });
      up();
    }
  }
  return p;
}
async function rq(pre) {
  let v = { t: typeof pre == 'string' ? pre : '', cn: '', tel: '' };
  for (;;) {
    const r = await rqForm(v, 'تسجيل طلب زبون (سأل ولم نجد)');
    if (!r) return;
    v = { t: r.t.trim(), cn: r.cn.trim(), tel: r.tel.trim() };
    if (!v.t) { toast('اكتب اسم السلعة المطلوبة'); continue; }
    if (v.tel && rqPh(v.tel).length < 8) { toast('رقم الهاتف غير صالح (8 أرقام على الأقل)'); continue; }
    break;
  }
  const tel = rqPh(v.tel);
  if (!tel && !v.cn && S.cfg.rqm !== 0) {   // طلب متكرر بلا هاتف ولا اسم: يزداد العدد بدل تكرار البطاقة
    const m = S.req.find(q => { const g = rqGet(q); return !q.nt && !g.tel && !g.cn && nz(g.item) == nz(v.t); });
    if (m) { const n = rqCnt(m) + 1; return commit('زِيد عدد الطلب إلى ×' + n, () => { m.cnt = n; m.la = Date.now(); }); }
  }
  commit('تم تسجيل الطلب', () => S.req.push({ id: uid(), v: 2, t: v.t, ...(v.cn ? { cn: v.cn } : {}), ...(tel ? { tel } : {}), by: S.me, at: Date.now() }));
}
async function rqEd(id) {
  const q = S.req.find(x => x.id == id); if (!q) return;
  const g = rqGet(q); let v = { t: g.item, cn: g.cn, tel: g.tel, cnt: String(rqCnt(q)) };
  for (;;) {
    const r = await ask('تعديل طلب الزبون', [
      { k: 't', l: 'السلعة المطلوبة', v: v.t },
      { k: 'cn', l: 'اسم الزبون (اختياري)', v: v.cn },
      { k: 'tel', l: 'هاتفه (اختياري)', t: 'tel', v: v.tel },
      { k: 'cnt', l: 'عدد الزبائن الذين سألوا (للطلب بلا هاتف)', t: 'tel', v: v.cnt }
    ]);
    if (!r) return;
    v = { t: r.t.trim(), cn: r.cn.trim(), tel: r.tel.trim(), cnt: r.cnt.trim() };
    if (!v.t) { toast('اكتب اسم السلعة المطلوبة'); continue; }
    if (v.tel && rqPh(v.tel).length < 8) { toast('رقم الهاتف غير صالح (8 أرقام على الأقل)'); continue; }
    break;
  }
  const tel = rqPh(v.tel), n = tel ? 1 : Math.max(1, parseInt(dg(v.cnt), 10) || 1);
  commit('تم تعديل الطلب', () => {
    q.v = 2; q.t = v.t;
    if (v.cn) q.cn = v.cn; else delete q.cn;
    if (tel) q.tel = tel; else delete q.tel;
    if (n > 1) q.cnt = n; else delete q.cnt;
  });
}
function rqD(id) {
  commit('تم مسح الطلب', () => { S.req = S.req.filter(r => r.id != id); });
  if (SH && $('sh') && !$('sh').querySelector('[id^="rqa_"]')) setTimeout(() => { if (SH) finish(null); }, 60);
}
/* الإبلاغ: واتساب أو اتصال يسجّلان «أُبلغ» تلقائياً، وزر ✓ للإبلاغ المباشر */
function rqCalled(id) {
  const q = S.req.find(x => x.id == id);
  if (q && !q.nt) { q.nt = Date.now(); q.nb = S.me; save(); setTimeout(() => { if (!SH) render(); }, 700); }
}
function rqMark(id) {
  const q = S.req.find(x => x.id == id); if (!q) return;
  commit('تم تسجيل الإبلاغ', () => { q.nt = Date.now(); q.nb = S.me; });
  const el = $('rqa_' + id);
  if (el) { el.remove(); if (SH && !$('sh').querySelector('[id^="rqa_"]')) finish(null); }
}
function rqWA(id) {
  const q = S.req.find(x => x.id == id); if (!q) return;
  const g = rqGet(q), ph = g.tel; if (!ph) return toast('لا يوجد رقم هاتف في هذا الطلب');
  const msg = typeof waMsg == 'function'
    ? waMsg('req', { الطلب: g.item || 'السلعة المطلوبة' })
    : `مرحباً، بخصوص طلبك (${g.item || 'السلعة المطلوبة'}) فقد توفرت لدينا في ${shopName()}. مرحباً بك!`;
  if (!q.nt) { q.nt = Date.now(); q.nb = S.me; }
  save();
  location.href = 'https://wa.me/' + rnum(ph) + '?text=' + encodeURIComponent(msg);
}
const rqBtns = (q, mini) => {
  const ph = rqGet(q).tel;
  return (ph ? `<a href="tel:${esc(ph)}" class="btn s sm rp-icb" onclick="rqCalled('${q.id}')">${I('phone')} اتصال</a><button class="btn sm" onclick="rqWA('${q.id}')">${I('send')} إبلاغ واتساب</button>` : '')
    + (!q.nt ? `<button class="btn s sm" onclick="rqMark('${q.id}')">✓ أُبلغ</button>` : '')
    + (mini ? '' : `<button class="btn s sm" onclick="rqEd('${q.id}')">تعديل</button>`)
    + `<button class="btn s sm del" onclick="${mini ? `reqDismiss('${q.id}')` : `rqD('${q.id}')`}">${mini ? 'مسح الطلب' : 'مسح'}</button>`;
};
function rqCard(q) {
  const g = rqGet(q), n = rqCnt(q);
  return `<div class="card ${q.nt ? 'rp-ok' : ''}"><div class="row2"><b class="f1">${esc(g.item)}${n > 1 ? ` <span class="rq-n">×${n}</span>` : ''}</b></div>`
    + `<div class="m">${g.cn ? '<bdi>' + esc(g.cn) + '</bdi> · ' : ''}${g.tel ? 'هاتف: <bdi>' + esc(g.tel) + '</bdi> · ' : ''}<bdi>${esc(rqAgeTxt(q.at))}</bdi>${q.by ? ' · ' + esc(q.by) : ''}${q.nt ? ` · <span class="jl-ok">أُبلغ ${esc(rqAgeTxt(q.nt))}${q.nb ? ' · ' + esc(q.nb) : ''} ✓</span>` : ''}</div>`
    + `<div class="sub">${rqBtns(q)}</div></div>`;
}
function rqList() {
  const n = nz(V.q || ''), f = V.rqf || 'a';
  let L = (S.req || []).slice().sort((a, b) => (!!a.nt - !!b.nt) || (b.at || 0) - (a.at || 0));
  if (n) L = L.filter(q => nzHit(nz(rqText(q)), V.q, n));
  if (f == 't') L = L.filter(q => rqGet(q).tel); else if (f == 'n') L = L.filter(q => q.nt);
  return L.map(rqCard).join('') || emptyBox('لا توجد طلبات زبائن مطابقة', 'اضغط على «+ تسجيل طلب زبون» لتدوين أي سلعة سأل عنها زبون ولم يجدها');
}
function rqF() { if ($('rql')) $('rql').innerHTML = rqList(); const c = $('rq_q_clr'); if (c) c.hidden = !V.q; }
function rqClrQ() { V.q = ''; const i = $('rq_q'); if (i) { i.value = ''; i.focus(); } rqF(); }
const rqOpenQ = e => go('req', { q: decodeURIComponent(e) });
VW.req = () => {
  const A = S.req || [], live = A.filter(rqLive).length, nt = A.filter(q => q.nt).length, f = V.rqf || 'a';
  const chip = (k, l) => `<button class="tag ${f == k ? 'on' : ''}" onclick="V.rqf='${k}';render()">${l}</button>`;
  return {
    t: 'طلبات الزبائن',
    h: `<button class="btn" onclick="rq()">+ تسجيل طلب زبون (سأل ولم نجد)</button>`
      + `<div class="m rq-sum">الكل: <b>${A.length}</b> · بانتظار الإبلاغ: <b>${live}</b> · أُبلغوا: <b>${nt}</b></div>`
      + `<div class="q-wrap"><input id="rq_q" placeholder="ابحث في الطلبات: سلعة، اسم، أو رقم..." value="${esc(V.q || '')}" oninput="V.q=this.value;rqF()"><button id="rq_q_clr" type="button" class="q-clr" ${V.q ? '' : 'hidden'} onclick="rqClrQ()" aria-label="مسح البحث">✕</button></div>`
      + `<div class="sec-panel dbt-tabs"><div class="sec-tags">${chip('a', 'الكل')}${chip('t', 'برقم هاتف')}${chip('n', 'أُبلغوا')}</div></div>`
      + `<div id="rql">${rqList()}</div>`
  };
};
function bcNewRp() { $('sh').innerHTML = ''; const rec = { imei: BCODE }; sheetOpen(v => rDone(v, rec)); rForm(rec); }
BCX.push(() => `<button class="btn s sm" onclick="bcNewRp()">${I('tool')} + استلام صيانة</button>`);
BCM.push(c => {
  const nc = nz(c); if (nc.length < 6) return '';
  return S.rp.filter(r => r.imei && String(r.imei).split(/[\s·,،]+/).map(nz).some(t => t === nc || (nc.length >= 8 && t.includes(nc)))).map(r => rc(r)).join('');
});
const rpArchDays = () => +(S.cfg && S.cfg.rpArchD) || 365;
const rpArchLbl = () => (RP_ARCH_O.find(x => x[0] == rpArchDays()) || [0, rpArchDays() + ' يوم'])[1];
function rpArchEd() {
  if (!isAdmin()) return toast('للمدير فقط');
  ask('مدة أرشفة الصيانات المسلّمة', [{ k: 'd', l: 'أرشفة الصيانات الأقدم من', t: 'sel', o: RP_ARCH_O.map(x => x[1]), v: rpArchLbl() }]).then(v => {
    const o = v && RP_ARCH_O.find(x => x[1] == v.d);
    if (o) upd(() => { S.cfg.rpArchD = o[0]; });
  });
}
const rpOld = () => { const n = Date.now(), base = rpArchDays(); return S.rp.filter(r => r.st == 'dn' && r.t2 && n - r.t2 > Math.max(base, (+r.war || 0) + 30) * 864e5); };
function rpArch() {
  if (!isAdmin()) return toast('للمدير فقط');
  const a = rpOld(), lb = rpArchLbl(); if (!a.length) return toast('لا توجد صيانات مسلّمة أقدم من ' + lb);
  sure('حذف ' + a.length + ' صيانة مسلّمة منذ أكثر من ' + lb + ' (انتهى ضمانها) من كل الأجهزة؟ يُفضّل أخذ ملف نسخة احتياطية قبل ذلك. تُحفظ نسخة تلقائية داخل الهاتف أولاً.', 'أرشفة').then(y => {
    if (!y) return;
    snapPre().then(() => { const ids = new Set(a.map(x => x.id)); S.rp = S.rp.filter(x => !ids.has(x.id)); save(); render(); toast('تمت أرشفة ' + a.length + ' صيانة'); });
  });
}
CATS.rp = ['الصيانة', [
  tg('أعطال الصيانة', 'fault'),
  tg('حالة الاستلام والأمانات', 'rpchk'),
  ['دليل أسعار الإصلاح', "go('gd')"],
  ['مدة الضمان الافتراضية', "limEd('rpWar')", () => lim('rpWar') ? lim('rpWar') + ' يوم' : 'بدون ضمان'],
  ['تنبيه «متأخر في المحل» بعد', "limEd('rpSlow')", () => lim('rpSlow') + ' أيام'],
  ['تنبيه «منسي في الجاهز» بعد', "limEd('rpLate')", () => lim('rpLate') + ' يوم'],
  ['مدة حفظ الصورة والرمز بعد التسليم', "limEd('rpKeep')", () => lim('rpKeep') + ' يوم'],
  ['مدة أرشفة الصيانات القديمة', 'rpArchEd()', () => rpArchLbl()],
  ['أرشفة الصيانات المسلّمة القديمة الآن', 'rpArch()', () => rpOld().length + ' صيانة'],
  ['خيارات الصيانة (تشغيل وإيقاف)', "go('st_rpx')", () => rpxSummary()]
], 'rp'];
MORE.push({ g: 'sec', o: 50, l: 'الصيانة', d: 'الأعطال، الأمانات، الضمان، حدود التأخير، وخيارات الصيانة', fn: "go('st_c',{c:'rp'})" });