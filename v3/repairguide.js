/* repairguide.js — الصيانة (3/3): دليل أسعار الإصلاح، طلبات الزبائن، الأرشفة، وإعدادات الصيانة. يُحمَّل بعد repairform.js وقبل report.js */
const gdCard = g => `<div class="card cmp"><div class="ph-top"><b class="ph-nm"><bdi>${esc(g.m)}</bdi></b><div class="ph-pr-wrap">${prBadge(g.p)}${g.p2 ? `<span class="m">أصلي:</span>${prBadge(g.p2)}` : ''}</div></div><div class="row2 gd-sub"><span class="m f1">${esc(g.f)}${g.n ? ' · ' + esc(g.n) : ''}</span>${can('price') ? `<button class="btn s sm" onclick="gdEd('${g.id}')">تعديل</button>` : ''}${can('del') ? `<button class="btn s sm del" onclick="gdDel('${g.id}')">حذف</button>` : ''}</div></div>`;
const gdMatch = (g, q, n, fn) => (!fn || nz(g.f).includes(fn)) && (!n || nzHit(nz(g.m + ' ' + g.f + ' ' + (g.n || '')), q, n));
const gdList = (q, flt) => {
  const n = nz(q || ''), fn = nz(flt || '');
  const rows = S.guide.filter(g => gdMatch(g, q, n, fn)).sort((a, b) => a.m.localeCompare(b.m, undefined, { numeric: true }));
  const pg = pgSlice('gd', rows, 40);
  if (rows.length) return pg.items.map(gdCard).join('') + pg.more;
  const allHit = n && fn ? S.guide.filter(g => gdMatch(g, q, n, '')).length : 0;
  const hint = allHit ? `<div class="card row2"><span class="f1 m">${arCnt(allHit, 'نتيجة مطابقة', 'نتيجتان مطابقتان', 'نتائج مطابقة', 'نتيجة مطابقة')} في «الكل»</span><button type="button" class="btn s sm" onclick="V.gf='';delete PG.gd;render()">البحث في الكل</button></div>` : '';
  return emptyBox('لا توجد تسعيرات مطابقة', can('price') ? 'اضغط على «+ إضافة تسعيرة» في الأعلى لإضافة سعر إصلاح جديد' : '') + hint;
};
function gdF(q) {
  V.q = q; delete PG.gd;
  const el = $('gdl'), c = $('gd_q_clr');
  if (el) el.innerHTML = gdList(V.q, V.gf || '');
  if (c) c.hidden = !String(q || '').trim();
}
function gdClrQ() {
  const i = $('gd_q'); if (i) { i.value = ''; i.focus(); }
  gdF('');
}
VW.gd = () => {
  const gf = V.gf || '', fc = {};
  (S.guide || []).forEach(g => { const nf = nz(g.f); S.tags.fault.forEach(f => { if (nf.includes(nz(f))) fc[f] = (fc[f] || 0) + 1; }); });
  return {
    t: 'دليل أسعار الإصلاح',
    h: (can('price') ? '<button class="btn" onclick="gdEd(null)">+ إضافة تسعيرة</button>' : '')
      + `<div class="sec-panel">`
      + `<div class="sec-tags">${[`<button class="tag ${!gf ? 'on' : ''}" onclick="V.gf='';delete PG.gd;render()">الكل (${S.guide.length})</button>`, ...S.tags.fault.map(f => `<button class="tag ${gf == f ? 'on' : ''}" onclick="V.gf=(V.gf==${esc(JSON.stringify(f))}?'':${esc(JSON.stringify(f))});delete PG.gd;render()">${esc(f)}${fc[f] ? ` (${fc[f]})` : ''}</button>`)].join('')}</div>`
      + `<div class="q-wrap gd-q"><input id="gd_q" placeholder="ابحث: موديل الهاتف أو الماركة أو العطل..." value="${esc(V.q || '')}" oninput="gdF(this.value)"><button id="gd_q_clr" type="button" class="q-clr" ${V.q ? '' : 'hidden'} onclick="gdClrQ()" aria-label="مسح البحث">✕</button></div>`
      + `</div><div id="gdl">${gdList(V.q, gf)}</div>`
  };
};
function syncGdTags() {
  const m = (($('gd_m') || {}).value || '').trim(), f = (($('gd_f') || {}).value || '').trim();
  document.querySelectorAll('.gd-br-tg').forEach((b, j) => b.classList.toggle('on', rpBrandPrefix(m, S.tags.brand[j])));
  document.querySelectorAll('.gd-fl-tg').forEach((b, j) => b.classList.toggle('on', f === S.tags.fault[j]));
}
window.pickGdBrand = j => {
  const b = S.tags.brand[j], el = $('gd_m'); if (!el) return;
  let cur = el.value.trim();
  const o = S.tags.brand.find(x => rpBrandPrefix(cur, x));
  if (o && o.toLowerCase() === b.toLowerCase()) el.value = cur.slice(o.length).trim();
  else { if (o) cur = cur.slice(o.length).trim(); el.value = b + (cur ? ' ' + cur : ' '); }
  syncGdTags(); el.focus();
};
window.pickGdFault = j => {
  const f = S.tags.fault[j], el = $('gd_f'); if (!el) return;
  el.value = el.value.trim() === f ? '' : f;
  syncGdTags();
};
function gdEd(id, pre) {
  if (!can('price')) return toast('للمدير فقط');
  const g0 = id ? S.guide.find(x => x.id == id) : null;
  if (id && !g0) return toast('هذه التسعيرة لم تعد موجودة');
  const g = pre || g0 || {};
  $('sh').innerHTML = `<div class="bar"></div><h3>${id ? 'تعديل تسعيرة' : 'تسعيرة جديدة'}</h3>`
    + `<label>الموديل (اختر الماركة أو اكتب الموديل)<input id="gd_m" data-sug="rd" value="${esc(g.m || '')}" placeholder="مثال: Samsung A15" oninput="syncGdTags()"></label>`
    + `<div class="rp-chip-box">${S.tags.brand.map((b, j) => `<button type="button" class="tag gd-br-tg" onclick="pickGdBrand(${j})">${esc(b)}</button>`).join('')}</div>`
    + `<label>العطل (اختر من الأسفل أو اكتب)<input id="gd_f" value="${esc(g.f ?? (id ? '' : 'تغيير شاشة'))}" oninput="syncGdTags()"></label>`
    + `<div class="rp-chip-box">${S.tags.fault.map((x, j) => `<button type="button" class="tag gd-fl-tg" onclick="pickGdFault(${j})">${esc(x)}</button>`).join('')}</div>`
    + `<div class="row2"><label class="f1">السعر العادي (درهم)<input id="gd_p" type="tel" value="${esc(g.p || '')}"></label><label class="f1">سعر الأصلي / فئة 2 (اختياري)<input id="gd_p2" type="tel" value="${esc(g.p2 || '')}"></label></div>`
    + `<label>ملاحظة (اختياري)<input id="gd_n" value="${esc(g.n || '')}"></label>`
    + `<div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button><button class="btn" onclick="gdSave()">حفظ</button></div>`;
  syncGdTags();
  sheetOpen(v => {
    if (!v) return;
    const live = id ? S.guide.find(x => x.id == id) : null;
    if (id && !live) return toast('حُذفت التسعيرة من جهاز آخر');
    const dup = (S.guide || []).find(x => (!id || x.id != id) && nz(x.m) === nz(v.m) && nz(x.f) === nz(v.f));
    if (dup) {
      setTimeout(() => {
        $('sh').innerHTML = `<div class="bar"></div><h3>تسعيرة مطابقة موجودة</h3>`
          + `<p class="m">يوجد مسبقاً سعر لـ <b><bdi>${esc(dup.m)}</bdi> — ${esc(dup.f)}</b> (${esc(dh(dup.p))}${dup.p2 ? ' · أصلي ' + esc(dh(dup.p2)) : ''}). ماذا تريد؟</p>`
          + `<button class="btn" onclick="finish('upd')">تحديث التسعيرة الموجودة</button>`
          + `<button class="btn s" onclick="finish('add')">حفظ كسطر إضافي مستقل</button>`
          + `<div class="acts"><button class="btn s" onclick="finish('back')">رجوع للتعديل</button></div>`;
        sheetOpen(ch => {
          if (ch == 'upd') commit('تم تحديث التسعيرة', () => { Object.assign(dup, v); if (live && live !== dup) S.guide = S.guide.filter(x => x.id != live.id); });
          else if (ch == 'add') commit(id ? 'تم تعديل التسعيرة' : 'تمت إضافة التسعيرة', () => { if (live) Object.assign(live, v); else S.guide.push({ id: uid(), ...v }); });
          else if (ch == 'back') setTimeout(() => gdEd(id, v), 260);
        });
      }, 260);
      return;
    }
    commit(id ? 'تم تعديل التسعيرة' : 'تمت إضافة التسعيرة', () => { if (live) Object.assign(live, v); else S.guide.push({ id: uid(), ...v }); });
  });
}
window.gdSave = () => {
  const m = $('gd_m').value.trim(), f = $('gd_f').value.trim(), pr = $('gd_p').value.trim(), p2r = $('gd_p2').value.trim(), n = $('gd_n').value.trim();
  if (!m || !f || !pr) return toast('الموديل والعطل والسعر مطلوبة');
  const p = rpNumStr(pr) !== '' ? rpNumStr(pr) : dg(pr).trim();
  const p2 = p2r ? (rpNumStr(p2r) !== '' ? rpNumStr(p2r) : dg(p2r).trim()) : '';
  finish({ m, f, p, p2, n });
};
function gdDel(id) { const g = S.guide.find(x => x.id == id); if (g) del('guide', id, g.m + ' ' + g.f); }
/* ---------- طلبات الزبائن: حقول منفصلة (السلعة t · الاسم cn · الهاتف tel · العدد cnt) + الحالة (nt: أُبلغ) ---------- */
const RQ_PH = /(?:00)?(?:\+?212[\s\-.]*0?|0)[\s\-.]*[567](?:[\s\-.]*\d){8}/g;
const rqStrip = x => dg(x).replace(RQ_PH, '').replace(/[-–—:،.]/g, ' ').replace(/\s+/g, ' ').trim();
function rqTel(txt) {
  const m = dg(txt || '').match(/(?:00)?(?:\+?212[\s\-.]*0?|0)[\s\-.]*[567](?:[\s\-.]*\d){8}/);
  return m ? rqPh(m[0]) : '';
}
function rqPh(s) {
  let d = dg(s || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('002120')) d = '0' + d.slice(6);
  else if (d.startsWith('00212')) d = '0' + d.slice(5);
  else if (d.startsWith('2120')) d = '0' + d.slice(4);
  else if (d.startsWith('212')) d = '0' + d.slice(3);
  else if (d.length == 9 && /^[567]/.test(d)) d = '0' + d;
  return d;
}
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
const rqLive = q => !q.nt && rqFresh(q);
const rqForReport = q => rqFresh(q) && (!q.nt || S.cfg.rqn === 0);
function rqGroups(all) {
  const M = new Map();
  (S.req || []).forEach(q => {
    if (!all && !rqForReport(q)) return;
    const it = rqGet(q).item, k = nz(it) || q.id;
    let g = M.get(k); if (!g) { g = { item: it, n: 0, ids: [], at: 0 }; M.set(k, g); }
    g.n += rqCnt(q); g.ids.push(q.id); g.at = Math.max(g.at, q.la || 0, q.at || 0);
  });
  return [...M.values()].sort((a, b) => b.n - a.n || b.at - a.at);
}
const rqAgeTxt = t => typeof dbtAgeTxt == 'function' ? dbtAgeTxt(Math.floor((Date.now() - (t || Date.now())) / 864e5)) : fd(t);
let RQS_C = { v: -1, l: [] };
function rqSugList() {
  if (RQS_C.v !== ST.ver) {
    const set = new Set();
    (S.req || []).slice().sort((a, b) => (b.la || b.at || 0) - (a.la || a.at || 0)).forEach(q => { const t = rqGet(q).item; if (t) set.add(t); });
    rndAll().forEach(i => {
      if (i._jl == 'tp') return;
      if (i._jl == 'ag') { if (i.d.title) set.add(i.d.title); return; }
      if (i.sec == 'phones') set.add([i.brand, i.name].filter(Boolean).join(' '));
      else if (i.sec == 'case') set.add('بوشيط ' + csNm(i));
      else if (i.sec == 'glass') { const g = S.gg.find(x => x.id == i.gid); if (g) gMods(g, i.ty).forEach(m => set.add('أنتي كاس ' + m)); }
      else if (i.sec == 'acc') set.add(acName(i));
    });
    RQS_C = { v: ST.ver, l: [...set].filter(Boolean).slice(0, 400) };
  }
  return RQS_C.l;
}
SUG.rq = () => {
  const el = $('f_t');
  return el && el.value.trim() ? rqSugList() : [];
};
function rqStockText(i) {
  const t = jlTextOf(i);
  if (i._jl == 'ag') return 'اكسسوار كابل شاحن ' + t;
  if (i.sec == 'phones') return 'هاتف تيليفون ' + t;
  if (i.sec == 'glass') return 'زجاج انتي كاس glass ' + t;
  if (i.sec == 'case') return 'بوشيط جراب pochette ' + t;
  if (i.sec == 'acc') return 'اكسسوار ' + t;
  return t;
}
function rqStock(txt) {
  if (String(txt || '').trim().length < 2) return [];
  return rndAll().filter(i => {
    if (i._jl == 'tp') return false;
    if (!i._jl && i.sec == 'phones' && av(i) <= 0) return false;
    if (jlIsZero(i)) return false;
    return rqMatch(txt, rqStockText(i));
  }).slice(0, 3).map(i => jlNameOf(i));
}
function rqForm(v, title) {
  const p = ask(title, [
    { k: 't', l: 'السلعة أو الموديل المطلوب (مثال: بوشيط A54 / شاشة iPhone 13)', v: v.t },
    { k: 'cn', l: 'اسم الزبون (اختياري)', v: v.cn },
    { k: 'tel', l: 'هاتفه (اختياري — لإبلاغه بالواتساب فور توفرها)', t: 'tel', v: v.tel }
  ]);
  const tEl = $('f_t');
  if (tEl && $('sh')) {
    tEl.dataset.sug = 'rq'; tEl.setAttribute('autocomplete', 'off');
    if (S.cfg.rqa !== 0) {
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
    if (!v.t) { toast('اكتب اسم السلعة المطلوبة'); await new Promise(x => setTimeout(x, 240)); continue; }
    if (v.tel && rqPh(v.tel).length < 8) { toast('رقم الهاتف غير صالح (8 أرقام على الأقل)'); await new Promise(x => setTimeout(x, 240)); continue; }
    break;
  }
  const tel = rqPh(v.tel);
  if (!tel && !v.cn && S.cfg.rqm !== 0) {
    const m = S.req.find(q => { const g = rqGet(q); return !q.nt && !g.tel && !g.cn && nz(g.item) == nz(v.t); });
    if (m) { const n = rqCnt(m) + 1; return commit('زِيد عدد الطلب إلى ×' + n, () => { m.cnt = n; m.la = Date.now(); m.lb = S.me; }); }
  }
  commit('تم تسجيل الطلب', () => S.req.push({ id: uid(), v: 2, t: v.t, ...(v.cn ? { cn: v.cn } : {}), ...(tel ? { tel } : {}), by: S.me, at: Date.now() }));
}
async function rqEd(id) {
  const q = S.req.find(x => x.id == id); if (!q) return toast('هذا الطلب لم يعد موجوداً');
  const g = rqGet(q); let v = { t: g.item, cn: g.cn, tel: g.tel, cnt: String(rqCnt(q)) };
  for (;;) {
    const p = ask('تعديل طلب الزبون', [
      { k: 't', l: 'السلعة المطلوبة', v: v.t },
      { k: 'cn', l: 'اسم الزبون (اختياري)', v: v.cn },
      { k: 'tel', l: 'هاتفه (اختياري)', t: 'tel', v: v.tel },
      { k: 'cnt', l: 'عدد الزبائن الذين سألوا (للطلب بلا هاتف)', t: 'tel', v: v.cnt }
    ]);
    const tEl = $('f_t'), telEl = $('f_tel'), cntLbl = $('f_cnt') && $('f_cnt').closest('label');
    if (tEl) { tEl.dataset.sug = 'rq'; tEl.setAttribute('autocomplete', 'off'); }
    if (telEl && cntLbl) {
      const syncCnt = () => { cntLbl.hidden = !!telEl.value.trim(); };
      telEl.addEventListener('input', syncCnt); syncCnt();
    }
    const r = await p;
    if (!r) return;
    v = { t: r.t.trim(), cn: r.cn.trim(), tel: r.tel.trim(), cnt: (r.cnt != null ? r.cnt : v.cnt).trim() };
    if (!v.t) { toast('اكتب اسم السلعة المطلوبة'); await new Promise(x => setTimeout(x, 240)); continue; }
    if (v.tel && rqPh(v.tel).length < 8) { toast('رقم الهاتف غير صالح (8 أرقام على الأقل)'); await new Promise(x => setTimeout(x, 240)); continue; }
    break;
  }
  const live = S.req.find(x => x.id == id);
  if (!live) return toast('حُذف الطلب من جهاز آخر');
  const tel = rqPh(v.tel), n = tel ? 1 : Math.max(1, parseInt(dg(v.cnt), 10) || 1);
  commit('تم تعديل الطلب', () => {
    live.v = 2; live.t = v.t;
    if (v.cn) live.cn = v.cn; else delete live.cn;
    if (tel) live.tel = tel; else delete live.tel;
    if (n > 1) live.cnt = n; else delete live.cnt;
  });
}
const rqCanDel = () => !S.cfg.rqd || can('del');
function rqD(id) {
  if (!rqCanDel()) return toast('مسح الطلبات للمدير فقط');
  const q = S.req.find(x => x.id == id); if (!q) return;
  const g = rqGet(q), n = rqCnt(q);
  const lbl = (g.item || 'طلب زبون').slice(0, 60) + (n > 1 ? ' ×' + n : '');
  commit('تم مسح الطلب', () => {
    S.req = S.req.filter(r => r.id != id);
    if (typeof logAct == 'function') logAct('حذف طلب زبون', lbl);
  });
}
function rqCalled(id) {
  const q = S.req.find(x => x.id == id);
  if (q && !q.nt) { q.nt = Date.now(); q.nb = S.me; save(); if (typeof stFlush == 'function') stFlush(); setTimeout(() => { if (!SH) render(); }, 700); }
}
function rqMark(id) {
  const q = S.req.find(x => x.id == id); if (!q) return;
  commit('تم تسجيل الإبلاغ', () => { q.nt = Date.now(); q.nb = S.me; });
  const el = $('rqa_' + id);
  if (el) { el.remove(); if (SH && !$('sh').querySelector('[id^="rqa_"]')) finish(null); }
}
function rqUnmark(id) {
  const q = S.req.find(x => x.id == id); if (!q || !q.nt) return;
  commit('أُعيد الطلب لقائمة «بانتظار الإبلاغ»', () => { delete q.nt; delete q.nb; });
}
function rqWA(id) {
  const q = S.req.find(x => x.id == id); if (!q) return;
  const g = rqGet(q), ph = g.tel; if (!ph) return toast('لا يوجد رقم هاتف في هذا الطلب');
  const wph = rnum(ph); if (wph.length < 8) return toast('رقم الهاتف غير صالح');
  const msg = typeof waMsg == 'function'
    ? waMsg('req', { الطلب: g.item || 'السلعة المطلوبة' })
    : `مرحباً، بخصوص طلبك (${g.item || 'السلعة المطلوبة'}) فقد توفرت لدينا في ${shopName()}. مرحباً بك!`;
  if (!q.nt) { q.nt = Date.now(); q.nb = S.me; }
  save(); render();
  if (typeof stFlush == 'function') stFlush();
  location.href = 'https://wa.me/' + wph + '?text=' + encodeURIComponent(msg);
}
const rqBtns = (q, mini) => {
  const ph = rqGet(q).tel, delOk = rqCanDel();
  return (ph ? `<a href="tel:${esc(ph)}" class="btn s sm rp-icb" onclick="rqCalled('${q.id}')">${I('phone')} اتصال</a><button class="btn sm" onclick="rqWA('${q.id}')">${I('send')} إبلاغ واتساب</button>` : '')
    + (!q.nt ? `<button class="btn s sm" onclick="rqMark('${q.id}')">✓ أُبلغ</button>` : (mini ? '' : `<button class="btn s sm" onclick="rqUnmark('${q.id}')">${I('undo')} إلغاء الإبلاغ</button>`))
    + (mini ? '' : `<button class="btn s sm" onclick="rqEd('${q.id}')">تعديل</button>`)
    + (delOk ? `<button class="btn s sm del" onclick="${mini ? `reqDismiss('${q.id}')` : `rqD('${q.id}')`}">${mini ? 'مسح الطلب' : 'مسح'}</button>` : '');
};
function rqCard(q) {
  const g = rqGet(q), n = rqCnt(q), hasLa = q.la && q.la > (q.at || 0) + 60000;
  const age = hasLa ? `${rqAgeTxt(q.at)} · آخرها ${rqAgeTxt(q.la)}` : rqAgeTxt(q.at);
  const who = [q.by, q.lb && q.lb != q.by ? 'وتكرر بواسطة ' + q.lb : ''].filter(Boolean).join(' · ');
  return `<div class="card ${q.nt ? 'rp-ok' : ''}"><div class="row2"><b class="f1"><bdi>${esc(g.item)}</bdi>${n > 1 ? ` <span class="rq-n">×${n}</span>` : ''}</b></div>`
    + `<div class="m">${g.cn ? '<bdi>' + esc(g.cn) + '</bdi> · ' : ''}${g.tel ? 'هاتف: <bdi>' + esc(g.tel) + '</bdi> · ' : ''}<bdi>${esc(age)}</bdi>${who ? ' · ' + esc(who) : ''}${q.nt ? ` · <span class="jl-ok">أُبلغ ${esc(rqAgeTxt(q.nt))}${q.nb ? ' · ' + esc(q.nb) : ''} ✓</span>` : ''}</div>`
    + `<div class="sub">${rqBtns(q)}</div></div>`;
}
const rqHit = (q, qRaw, n) => nzHit(nz(rqText(q)), qRaw, n);
const rqLastAt = q => Math.max(q.la || 0, q.at || 0);
function rqList() {
  const n = nz(V.q || ''), f = V.rqf || 'a';
  const base = (S.req || []).slice().sort((a, b) => (!!a.nt - !!b.nt) || (rqLastAt(b) - rqLastAt(a)));
  const fltFn = x => f == 'w' ? !x.nt : f == 't' ? rqGet(x).tel : f == 'n' ? !!x.nt : true;
  let L = base.filter(fltFn);
  if (n) L = L.filter(q => rqHit(q, V.q, n));
  if (!L.length) {
    const allHit = n && f != 'a' ? base.filter(q => rqHit(q, V.q, n)).length : 0;
    const hint = allHit ? `<div class="card row2"><span class="f1 m">${arCnt(allHit, 'نتيجة مطابقة', 'نتيجتان مطابقتان', 'نتائج مطابقة', 'نتيجة مطابقة')} في «الكل»</span><button type="button" class="btn s sm" onclick="V.rqf='a';V.rqlim=40;render()">البحث في الكل</button></div>` : '';
    return emptyBox('لا توجد طلبات زبائن مطابقة', f == 'a' && !n ? 'اضغط على «+ تسجيل طلب زبون» لتدوين أي سلعة سأل عنها زبون ولم يجدها' : '') + hint;
  }
  const limN = V.rqlim || 40, vis = L.slice(0, limN), rem = L.length - vis.length;
  return vis.map(rqCard).join('') + (rem > 0 ? `<button type="button" class="btn s" onclick="V.rqlim=(V.rqlim||40)+40;rqF()">عرض المزيد (+${Math.min(40, rem)} من ${rem} متبقية)</button>` : '');
}
function rqF() { if ($('rql')) $('rql').innerHTML = rqList(); const c = $('rq_q_clr'); if (c) c.hidden = !String(V.q || '').trim(); }
function rqClrQ() { V.q = ''; V.rqlim = 40; const i = $('rq_q'); if (i) { i.value = ''; i.focus(); } rqF(); }
const rqOpenQ = e => go('req', { q: decodeURIComponent(e) });
VW.req = () => {
  const A = S.req || [], waitN = A.filter(q => !q.nt).length, live = A.filter(rqLive).length, telN = A.filter(q => rqGet(q).tel).length, nt = A.filter(q => q.nt).length, f = V.rqf || 'a';
  const chip = (k, l, cnt) => `<button class="tag ${f == k ? 'on' : ''}" onclick="V.rqf='${k}';V.rqlim=40;render()">${l} (${cnt})</button>`;
  return {
    t: 'طلبات الزبائن',
    h: (isAdmin() ? `<div class="pair-grid"><button class="btn" onclick="rq()">+ تسجيل طلب زبون</button><button class="btn s" onclick="go('st_req')">${I('sl')} إعدادات الطلبات</button></div>` : `<button class="btn" onclick="rq()">+ تسجيل طلب زبون (سأل ولم نجد)</button>`)
      + `<div class="m rq-sum">الكل: <b>${A.length}</b> · بانتظار الإبلاغ: <b>${live}</b> · أُبلغوا: <b>${nt}</b></div>`
      + `<div class="q-wrap"><input id="rq_q" placeholder="ابحث في الطلبات: سلعة، اسم، أو رقم..." value="${esc(V.q || '')}" oninput="V.q=this.value;V.rlim=40;rqF()"><button id="rq_q_clr" type="button" class="q-clr" ${V.q ? '' : 'hidden'} onclick="rqClrQ()" aria-label="مسح البحث">✕</button></div>`
      + `<div class="sec-panel dbt-tabs"><div class="sec-tags">${chip('a', 'الكل', A.length)}${chip('w', 'بانتظار الإبلاغ', waitN)}${chip('t', 'برقم هاتف', telN)}${chip('n', 'أُبلغوا', nt)}</div></div>`
      + `<div id="rql">${rqList()}</div>`
  };
};
const rpHideBar = () => typeof meU == 'function' && meU() && ((Array.isArray(meU().hs) && meU().hs.includes('rp')) || meU().lite);
function bcNewRp() { $('sh').innerHTML = ''; const rec = { imei: BCODE }; sheetOpen(v => rDone(v, rec)); rForm(rec); }
BCX.push(() => rpHideBar() ? '' : `<button class="btn s sm" onclick="bcNewRp()">${I('tool')} + استلام صيانة</button>`);
BCM.push(c => {
  if (rpHideBar()) return '';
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
    snapPre().then(() => {
      const a2 = rpOld(), ids = new Set(a2.map(x => x.id));
      if (!ids.size) return;
      S.rp = S.rp.filter(x => !ids.has(x.id));
      a2.forEach(x => { if (typeof delImg == 'function') delImg(x.id); });
      if (typeof logAct == 'function') logAct('أرشفة يدوية', a2.length + ' صيانة مسلّمة قديمة');
      save(); render(); toast('تمت أرشفة ' + a2.length + ' صيانة');
    });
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
MORE.push({ g: 'sec', o: 50, l: 'الصيانة', d: 'الأعطال، الأمانات، الضمان، حدود التأخير، وخيارات الصيانة', fn: "go('st_c',{c:'rp'})", ok: () => typeof invCatRows == 'function' ? invCatRows('rp').length > 0 : isAdmin() });