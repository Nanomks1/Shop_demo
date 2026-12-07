/* ============================================================
   home.js — الرئيسية، البحث الموحّد، المزيد والإعدادات، الأيقونة العائمة
   يُحمَّل بعد extra.js وقبل users.js.
   ============================================================ */
/* ---------- الأقسام الـ 8 ---------- */
const SECS = [
  ['phones', 'الهواتف', 'cphone'],
  ['glass', 'الأنتي كاس', 'cglass'],
  ['case', 'البوشيط', 'ccase'],
  ['acc', 'الإكسسوارات', 'cacc'],
  ['tp', 'التعبئة', 'ctopup'],
  ['req', 'طلبات الزبائن', 'creq'],
  ['usd', 'شراء مستعمل', 'cused'],
  ['dbt', 'الديون', 'cdebt']
];
const hmUHs = () => (typeof meU == 'function' && meU() && Array.isArray(meU().hs)) ? meU().hs : [];
/* شارة عدد النواقص على كل قسم (تُحسب مرة لكل رسم للرئيسية) */
let NBC = {};
const scn = k => { if (k == 'usd') { const u = typeof usPendN == 'function' ? usPendN('hb') : 0; return u ? `<span class="scn" aria-label="${u} بانتظار الإدخال للمخزون">${u}</span>` : ''; } const n = NBC[{ case: 'pochette', tp: 'topup' }[k] || k] || 0; return n ? `<span class="scn" aria-label="${n} ناقص">${n}</span>` : ''; };
const secGo = k => ['tp', 'req', 'usd', 'dbt'].includes(k) ? `go('${k}')` : `go('sec',{k:'${k}'})`;
/* ---------- البحث الموحّد + بطاقة كاشف الأثمنة الفوري (بدون تكرار) ---------- */
let SC = '', SQ_T = 0;   // نطاق البحث الحالي + مؤقت تهدئة الكتابة
const scopeChips = () => {
  const vis = srchVis().filter(p => p.k != 'prc' || (typeof jlPrc != 'function' || jlPrc('on')));
  if (SC && !vis.some(p => p.k == SC)) SC = '';
  return [['', 'الكل'], ...vis.map(p => [p.k, p.l])].map(([k, l]) => `<button class="tag ${SC == k ? 'on' : ''}" onclick="scSet('${k}')">${l}</button>`).join('');
};
/* مصادر بحث إضافية: الصيانة، طلبات الزبائن، دليل أسعار الإصلاح */
SRCH.push(
  { k: 'rp', l: 'صيانة', run: (n, Q) => S.rp.filter(r => nzHit(nzOf(r, rpText), Q, n)).sort((x, y) => (y.t0 || 0) - (x.t0 || 0)).slice(0, 20).map(rc) },
  { k: 'req', l: 'طلبات الزبائن', run: (n, Q) => S.req.filter(q => nzHit(nz(typeof rqText == 'function' ? rqText(q) : q.t), Q, n)).sort((a, b) => (!!a.nt - !!b.nt) || (Math.max(b.la || 0, b.at || 0) - Math.max(a.la || 0, a.at || 0))).slice(0, 20).map(q => typeof rqCard == 'function' ? rqCard(q) : `<div class="card"><div class="m">${fd(q.at)} · ${esc(q.by || '')}</div><div>${esc(q.t)}</div><div class="sub">${rqTel(q.t) ? `<button class="btn s sm" onclick="rqWA('${q.id}')">واتساب</button>` : ''}<button class="btn s sm" onclick="rqD('${q.id}')">مسح</button></div></div>`) },
  { k: 'gd', l: 'أسعار الإصلاح', run: (n, Q) => S.guide.filter(g => nzHit(nz(g.m + ' ' + g.f + ' ' + (g.n || '')), Q, n)).sort((a, b) => String(a.m || '').localeCompare(String(b.m || ''), undefined, { numeric: true })).slice(0, 20).map(gdCard) }
);
function scSet(k) { SC = k; const b = $('sc'); if (b) b.innerHTML = scopeChips(); sq(Q, 1); }
function srch(q) {
  const n = nz(q); if (!n) return '';
  const vis = srchVis();
  if (SC && (!vis.some(p => p.k == SC) || (SC == 'prc' && typeof jlPrc == 'function' && !jlPrc('on')))) SC = '';
  const o = [];
  if (!SC && n.length >= 2 && typeof window.priceLookupHtml == 'function') {
    const topCard = window.priceLookupHtml(q);
    if (topCard) o.push(topCard);
  }
  vis.forEach(p => {
    if (SC ? SC != p.k : p.k == 'prc') return;
    const r = p.run(n, q);
    if (r.length) o.push((SC ? '' : `<h3>${p.l} <span class="m">(${r.length})</span></h3>`) + r.join(''));
  });
  const canReq = !homeLite() && !hmUHs().includes('req');
  return o.join('') || (emptyBox('لا توجد نتائج مطابقة لبحثك') + (canReq ? `<button class="btn" onclick="rq(${esc(JSON.stringify(String(q)))})">+ سجّله كطلب زبون</button>` : ''));
}
function sq(q, now) {
  if (q && !QP) { QP = 1; history.pushState({ V, q: 1 }, ''); }
  Q = q;
  const hasQ = !!(q && String(q).trim());
  if (hasQ && V.bc) delete V.bc;
  const cBtn = $('q_clr'); if (cBtn) cBtn.hidden = !hasQ;
  const hm = $('hm'); if (hm) hm.hidden = hasQ;
  clearTimeout(SQ_T);
  const run = () => { const r = $('res'); if (r) r.innerHTML = hasQ ? srch(q) : (V.bc && typeof bcResHtml == 'function' ? bcResHtml(V.bc) : ''); };
  if (!hasQ || now) run();
  else SQ_T = setTimeout(run, 90);
}
function qClear() {
  const i = $('q_inp'); if (i) { i.value = ''; i.focus(); }
  sq('', 1);
}
function goSearch() { go('home'); setTimeout(() => { const i = $('q_inp') || document.querySelector('main input'); if (i) i.focus(); }, 60); }
/* ---------- شريط النظرة السريعة في الرئيسية ---------- */
function homeQuickBar() {
  const hs = hmUHs(), pills = [];
  const P = (cls, on, icn, n, l, sub) => `<button class="qpill ${cls}" onclick="${on}"><div class="qic">${ic(icn)}</div><div class="qn">${n}</div><div class="ql">${l}</div>${sub ? `<div class="qs">${sub}</div>` : ''}</button>`;
  if (!hs.includes('rp')) {
    const rpIn = S.rp.filter(r => r.st == 'in').length;
    const rpRd = S.rp.filter(r => r.st == 'rd').length, rpOk = S.rp.filter(r => r.st == 'rd' && r.res != 'fail' && r.res != 'ref').length;
    pills.push(P('rp', `go('rp',{tab:'${rpOk ? 'rd' : rpRd ? 'nf' : 'in'}'})`, 'tool', rpIn + rpRd, 'في الصيانة', rpRd ? rpRd + ' جاهز للتسليم' : ''));
  }
  if (!hs.includes('rep')) {
    const need = typeof repNeedCount == 'function' ? repNeedCount() : (typeof invLines == 'function' ? invLines(false).length : 0);
    pills.push(P(need ? 'al' : 'ok', "go('rep')", need ? 'alert' : 'check', need, 'نواقص المخزون', need ? '' : 'مكتمل'));
  }
  if (!hs.includes('req')) {
    const rq = (S.req || []).filter(q => typeof rqLive == 'function' ? rqLive(q) : true).length;
    pills.push(P(rq ? 'rp' : 'ok', "go('req')", 'chat', rq, 'طلبات الزبائن', ''));
  }
  const tl = todayLine();
  if (!pills.length && !tl) return '';
  return `<div class="qwrap">${pills.length ? `<div class="qbar cmp">${pills.join('')}</div>` : ''}${tl}</div>`;
}
function todayLine() {
  if (!S.rp.length || hmUHs().includes('rp')) return '';
  const day = new Date(); day.setHours(0, 0, 0, 0); const t = day.getTime();
  const a = S.rp.filter(r => r.t0 >= t).length, b = S.rp.filter(r => r.st == 'dn' && r.t2 >= t).length;
  return `<div class="m qtd">اليوم: استلمنا <b>${a}</b> · سلّمنا <b>${b}</b></div>`;
}
/* ---------- الرئيسية ---------- */
const bkHide = () => { try { localStorage.setItem('bkHide', Date.now()); } catch (e) { } render(); };
VW.home = () => {
  NBC = typeof repNeedBy == 'function' ? repNeedBy() : {};
  let bkF0 = 0; try { bkF0 = +localStorage.getItem('bkFirst') || 0; if (!bkF0) { bkF0 = Date.now(); localStorage.setItem('bkFirst', bkF0); } } catch (e) { }
  const old = isAdmin() && (S.items.length || S.rp.length) && Date.now() - Math.max(S.cfg.lb || 0, bkF0) > 7 * 864e5;
  let hid = 0; try { hid = Date.now() - (+localStorage.getItem('bkHide') || 0) < 864e5; } catch (e) { }
  const bk = old && !hid ? `<div class="bkb">${I('alert')}<span>لم تُحفظ نسخة خارجية منذ أسبوع</span><button class="btn sm" onclick="BKP()">حفظ</button><button class="bkx" onclick="bkHide()" aria-label="إغلاق">✕</button></div>` : '';
  const sh = isAdmin() && typeof syHealth == 'function' ? syHealth() : {};
  const sb = sh.bad ? `<div class="bkb clk" onclick="go('st_diag')">${I('alert')}<span>${sh.err ? 'المزامنة متوقفة: ' + esc(SYS.msg || 'خطأ') : 'لم تنجح المزامنة منذ ' + syAgo(sh.ago)}</span><button class="btn sm" onclick="event.stopPropagation();go('st_diag')">التفاصيل</button></div>` : '';
  const call = L => L.map(f => f()).join('');
  const T = HOME.tools.map(f => f()), A = HOME.after.map(f => f());
  const hs = hmUHs(), scanOk = ['phones', 'case', 'acc', 'rp', 'usd'].some(k => !hs.includes(k));
  const scan = scanOk ? T.filter(h => h.includes('bcHome()')).join('') : '';
  const more = T.filter(h => !h.includes('bcHome()')).join('') + A.join('');
  const visSecs = secsVis();
  const secsH = visSecs.length
    ? '<h3 class="zl">الأقسام</h3>' + (S.cfg.hl == 'grid'
      ? `<div class="grid">${visSecs.map(([k, n, i]) => `<button class="card sc cs2" onclick="${secGo(k)}">${ic(i)}<span class="ct"><b>${n}</b></span>${scn(k)}</button>`).join('')}</div>`
      : `<div class="hl">${visSecs.map(([k, n, i]) => `<button class="hr" onclick="${secGo(k)}">${ic(i)}<span class="ct"><b>${n}</b></span>${scn(k)}</button>`).join('')}</div>`)
    : '';
  return {
    t: shopName(),
    h: ctlMsg() + sb + bk + (homeLite() ? '' : call(HOME.top))
      + `<div class="sec-panel hm-srch"><div class="q-wrap"><input id="q_inp" placeholder="ابحث: هاتف، زجاج، بوشيط، تذكرة، زبون…" value="${esc(Q)}" oninput="sq(this.value)"><button id="q_clr" type="button" class="q-clr" ${Q ? '' : 'hidden'} onclick="qClear()" aria-label="مسح البحث">✕</button></div>`
      + `<div id="sc" class="sec-tags nowrap">${scopeChips()}</div></div><div id="res"></div>`
      + '<div id="hm">' + (homeLite() ? todayLine() : homeQuickBar() + scan + secsH + more) + '</div>',
    a: () => sq(Q, 1)
  };
};
/* ---------- المزيد: 4 مجموعات واضحة + شريط أدوات عمل سريعة ---------- */
const MG = [
  ['sec', 'أقسام المحل والمخزون', 'الهواتف، الأنتي كاس، البوشيط، الإكسسوارات، الصيانة، والتعبئة (تتزامن لكل الأجهزة)', 'grid'],
  ['work', 'العمل اليومي والبحث والرسائل', 'اسم المحل وأيام العطلة، التقرير، الجولة اليومية، قاموس البحث، وقوالب الواتساب (لكل الأجهزة)', 'sl'],
  ['dev', 'هذا الجهاز (المظهر والقفل)', 'الثيم ولون الثيم والخطوط وحجم العرض والزر العائم، وتثبيت الترويسة والقفل التلقائي (لهذا الهاتف فقط)', 'palette'],
  ['adm', 'الإدارة والأمان والبيانات', 'المستخدمون والصلاحيات، المزامنة، النسخ الاحتياطي، المحذوفات، والتشخيص', 'users']
];
const ST_TOOLS = [
  ['الإحصائيات', "go('stat')", 'chart', 'الأعطال وطلبات الزبائن', 'stat'],
  ['دليل الأسعار', "go('gd')", 'bookmark', 'أسعار إصلاح الهواتف', '']
];
const MORE_MAP = { data: 'adm', usr: 'adm', look: 'dev', rep: 'work', shop: 'sec' };
const moreOk = x => (!x.ao || isAdmin()) && (!x.cn || can(x.cn)) && (!x.sec || isAdmin() || !hmUHs().includes(x.sec)) && (!x.ok || x.ok());
const moreGrp = x => MG.some(m => m[0] == x.g) ? x.g : (MORE_MAP[x.g] || 'work');
const moreDesc = x => x.d || (x.fn && x.fn.includes('st_sync') ? 'ربط هاتفين أو أكثر ليتطابقوا في البيانات' : '');
const STX = [
  ['الإحصائيات (الأعطال وطلبات الزبائن)', "go('stat')", 'أدوات العمل', 'تحليل رسم بياني', () => can('stat')],
  ['دليل أسعار الإصلاح', "go('gd')", 'أدوات العمل', 'تسعيرة شاشة بطارية', () => !hmUHs().includes('rp')],
  ['اسم المحل والتوقيع', "go('st_shop')", 'العمل اليومي', 'هوية اسم المحل', () => isAdmin()],
  ['أيام العطلة الأسبوعية (بلا تذكير)', "go('st_shop')", 'العمل اليومي', 'عطلة أحد جمعة تقرير تعبئة', () => isAdmin()],
  ['قاموس البحث والمترادفات', "go('st_dict')", 'العمل اليومي', 'كلمات دارجة فرنسي إنجليزي عربي', () => isAdmin()],
  ['كاشف الأثمنة الفوري (تشغيل وإيقاف والأقسام)', "go('st_prc')", 'العمل اليومي', 'اسعار ملخص اثمنة بحث', () => isAdmin()],
  ['قوالب رسائل الواتساب', "go('st_wa')", 'العمل اليومي', 'نص رسالة جاهز دين طلب زبون', () => isAdmin()],
  ['الباركود والألوان (البيع السريع، التقاط اللون)', "go('st_bc')", 'العمل اليومي', 'مسح باركود كاميرا لون', () => isAdmin()],
  ['الجولة اليومية: غير مؤكد بعد (أيام)', "go('st_rnd')", 'العمل اليومي', 'جرد تأكيد مخزون', () => isAdmin()],
  ['حالة الاستلام والأمانات في الصيانة', "go('st_tg',{g:'rpchk'})", 'الصيانة', 'شريحة سيم ميموري بوشيط شاشة مكسورة', () => can('tags') && (isAdmin() || !hmUHs().includes('rp'))],
  ['مدة الضمان الافتراضية وحدود التأخير والأرشفة', "go('st_c',{c:'rp'})", 'الصيانة', 'متأخر منسي ضمان أرشفة', () => isAdmin()],
  ['الكمية الافتراضية لشراء البوشيط', "go('st_c',{c:'cs'})", 'البوشيط', 'شراء سريع كمية', () => isAdmin()],
  ['لون الدائرة لألوان الهواتف والبوشيط', "go('st_tg',{g:'color'})", 'الألوان', 'دائرة تخصيص لون', () => can('tags') && (isAdmin() || !hmUHs().includes('phones') || !hmUHs().includes('case'))],
  ['تعديل اسم الموظف والصلاحيات', "go('st_users')", 'الإدارة', 'مستخدمون صلاحية ديون أرشيف محذوفات', () => isAdmin()],
  ['رقم واتساب المعلم (للتقرير الشامل)', "go('st_rep')", 'التقرير اليومي', 'واتساب معلم ارسال مباشر', () => isAdmin()],
  ['ساعة تذكير التقرير', "go('st_rep')", 'التقرير اليومي', 'موعد تنبيه إرسال', () => isAdmin()],
  ['عنوان التقرير وعبارة الختام', "go('st_rep')", 'التقرير اليومي', 'توقيع', () => isAdmin()],
  ['ما يظهر في التقرير', "go('st_rep')", 'التقرير اليومي', 'أسعار طلبات ديون جولة', () => isAdmin()],
  ['الثيم ولون الثيم (فاتح / ليلي / AMOLED)', "go('st_look')", 'هذا الجهاز', 'لون داكن ليل نهار اموليد بارز هادئ مخصص', () => true],
  ['حجم الخط وحجم العرض (تكبير العناصر)', "go('st_look')", 'هذا الجهاز', 'كبير صغير تكبير العناصر ازرار شاشة', () => true],
  ['الزر العائم (+)', "go('st_look')", 'هذا الجهاز', 'أيقونة إضافة', () => true],
  ['تثبيت الترويسة دائماً (عدم إخفائها)', "go('st_look')", 'هذا الجهاز', 'هيدر شريط علوي تمرير', () => true],
  ['صوت واهتزاز مسح الباركود', "go('st_look')", 'هذا الجهاز', 'صوت اهتزاز مسح باركود صامت', () => typeof bcSndMode == 'function'],
  ['رأس مال التعبئة المرجعي', "go('st_tp')", 'التعبئة', 'راس مال صندوق توازن', () => isAdmin()],
  ['الفئات المفعّلة للبطاقات (5 / 10 / 20 / 50...)', "go('st_tp')", 'التعبئة', 'فئة تعطيل اخفاء اضافة', () => isAdmin()],
  ['حد «متوفر» و«قارب» لبطاقات التعبئة', "go('st_tp')", 'التعبئة', '5 10 20 50 درهم', () => isAdmin()],
  ['حدود رصيد هاتف التعبئة', "go('st_tp')", 'التعبئة', 'منخفض نافد', () => isAdmin()],
  ['ساعة وتفعيل تذكير التعبئة الصباحي', "go('st_tp')", 'التعبئة', 'صباح تذكير تنبيه', () => isAdmin()],
  ['خيارات التعبئة (تراجع، جرد، خصم الصندوق)', "go('st_tpx')", 'التعبئة', 'تراجع جرد وقت صندوق', () => isAdmin()],
  ['حالة النظام والتشخيص وسجل الأخطاء', "go('st_diag')", 'الإدارة', 'مساحة صور إصدار خطأ', () => isAdmin()]
];
const stItems = () => {
  const o = [];
  MG.forEach(([k, t]) => MORE.filter(x => moreGrp(x) == k && moreOk(x)).forEach(x => o.push({ l: x.l, fn: x.fn, p: t, kw: moreDesc(x) })));
  if (typeof invCatRows == 'function') {
    Object.keys(CATS).forEach(k => invCatRows(k).forEach(([l, fn]) => o.push({ l, fn, p: CATS[k][0], kw: '' })));
  }
  STX.filter(x => !x[4] || x[4]()).forEach(([l, fn, p, kw]) => o.push({ l, fn, p, kw }));
  return o;
};
function stQ(q) {
  const n = nz(q), g = $('stg'), r = $('str'), c = $('st_q_clr');
  if (c) c.hidden = !String(q || '').trim();
  if (!g || !r) return;
  g.style.display = n ? 'none' : '';
  if (!n) { r.innerHTML = ''; return; }
  const seen = {}, L = stItems().filter(x => { const k = x.l + x.fn; if (seen[k]) return false; seen[k] = 1; return nzHit(nz(x.l + ' ' + x.kw + ' ' + x.p), q, n); });
  r.innerHTML = L.map(x => `<button class="card row2 st-row" onclick="${x.fn}"><b class="st-lbl">${esc(x.l)}</b><span class="m st-val">${esc(x.p)}</span></button>`).join('') || '<p class="m">لا نتائج</p>';
}
function stQClr() {
  const i = $('st_q'); if (i) { i.value = ''; i.focus(); }
  stQ('');
}
VW.st = () => {
  const hs = hmUHs(), tools = ST_TOOLS.filter(t => (!t[4] || can(t[4])) && (t[1] != "go('gd')" || !hs.includes('rp')));
  return {
    t: 'المزيد',
    h: `<div class="q-wrap"><input id="st_q" placeholder="ابحث في الإعدادات: قاموس، واتساب، عطلة، ضمان، حد..." oninput="stQ(this.value)"><button id="st_q_clr" type="button" class="q-clr" hidden onclick="stQClr()" aria-label="مسح البحث">✕</button></div><div id="str"></div><div id="stg">`
      + (tools.length ? `<div class="st-tools">${tools.map(([l, fn, icon, sub]) => `<button class="card st-tbtn" onclick="${fn}"><div class="st-ic">${ic(icon)}</div><div class="f1"><b>${l}</b><div class="m">${sub}</div></div></button>`).join('')}</div>` : '')
      + '<h3 class="zl">الإعدادات</h3>'
      + MG.filter(([k]) => MORE.some(x => moreGrp(x) == k && moreOk(x))).map(([k, t, d, icon]) => `<button class="card st-card" onclick="go('st_grp',{g:'${k}'})"><div class="st-ic">${ic(icon)}</div><div class="st-txt"><b>${t}</b><div class="m">${d}</div></div><span class="st-arr">${ic('back')}</span></button>`).join('')
      + '</div>'
  };
};
VW.st_grp = () => {
  const g = V.g || 'sec', info = MG.find(x => x[0] == g) || MG[0];
  const L = MORE.filter(x => moreGrp(x) == g && moreOk(x)).sort((a, b) => (a.o || 50) - (b.o || 50));
  if (!L.length) return { t: info[1], h: emptyBox('لا توجد إعدادات متاحة لك في هذه المجموعة') };
  const R = x => {
    const sub = x.n ? x.n() : '', d = moreDesc(x);
    return `<button class="card st-card" onclick="${x.fn}"><div class="st-txt"><b>${esc(x.l)}</b><div class="m">${esc(d)}${d ? ' · ' : ''}<b>${(x.loc || moreGrp(x) == 'dev') ? 'هذا الجهاز فقط' : 'يتزامن'}</b></div></div>${sub ? `<span class="m st-val">${esc(sub)}</span>` : ''}<span class="st-arr">${ic('back')}</span></button>`;
  };
  const A = L.filter(x => x.adv), B = L.filter(x => !x.adv);
  return {
    t: info[1],
    h: `<p class="m">${info[2]}</p>` + B.map(R).join('')
      + (A.length ? `<details class="card det-gap"><summary><b>تخصيص متقدم</b> <span class="m">(${A.length}) — نادراً ما تحتاجها</span></summary><div class="det-body">${A.map(R).join('')}</div></details>` : '')
  };
};
MORE.push(
  { g: 'dev', o: 10, l: 'المظهر والعرض', d: 'الثيم ولونه، الخطوط، تدريج العرض، تثبيت الترويسة، صوت الباركود، والزر العائم (لهذا الجهاز)', fn: "go('st_look')", n: () => {
    const c = thCfg(), fs = FS_OLD[S.cfg.fs] || +S.cfg.fs || 18, acN = thAcName(c.ac);
    return ({ ibm: 'IBM Plex', rubik: 'Rubik', baloo: 'Baloo 2', sys: 'النظام' }[c.fn] || 'IBM Plex') + (acN ? ' · ' + acN : '') + ' · ' + fs + 'px · ' + c.ds + '%';
  } },
  { g: 'dev', o: 20, l: 'القفل التلقائي', d: 'يقفل التطبيق بعد مدة بلا استعمال أو عند الخروج منه (لهذا الجهاز)', fn: 'lkEd()', n: () => lkTxt(lkSecs()) },
  { g: 'adm', o: 5, l: 'المستخدمون والصلاحيات', d: 'إضافة موظفين وتعديل أسمائهم وتحديد صلاحياتهم', fn: "go('st_users')", ao: 1 },
  { g: 'adm', o: 6, l: 'شاشة الدخول', d: 'موحّدة: أسماء الجميع ولوحة الرمز في شاشة واحدة، أو القديمة (موظف ثم مدير)', fn: 'lgUTog()', ao: 1, adv: 1, n: () => lgU() ? 'موحّدة' : 'القديمة' },
  { g: 'adm', o: 20, l: 'النسخ الاحتياطي والاستعادة', d: 'حفظ نسخة مشفرة من البيانات أو استعادتها', fn: "go('st_bk')", ao: 1, loc: 1 },
  { g: 'adm', o: 30, l: 'سلة المحذوفات', d: 'استرجاع ما حُذف مؤخراً (المدة من إعدادات التنظيف)', fn: "go('st_trash')", cn: 'trash', n: () => S.trash.length || '' },
  { g: 'work', o: 90, adv: 1, cn: 'tags', l: 'كل الوسوم (قائمة كاملة)', d: 'كل القوائم (ماركات، ألوان، سعات، أمانات...) في مكان واحد', fn: "go('st_tags')" }
);
/* ---------- المظهر: 4 ثيمات متقنة، لون الثيم، 3 خطوط عربية، تدريج ناعم للخط (0.5px) والعرض (2.5%) مع معاينة حية ---------- */
const THMD = [['a', 'تلقائي (يتبع الهاتف)'], ['l', 'نهاري دائماً'], ['d', 'ليلي دائماً']];
const TH_LB_L = [
  ['warm', 'نهاري هادئ (دافئ)', 'خلفية عاجية مريحة للعين (الافتراضي: زمردي)'],
  ['light', 'نهاري بارز (ناصع)', 'خلفية بيضاء عالية التباين (الافتراضي: أزرق)']
];
const TH_LB_D = [
  ['lcd', 'ليلي شاشات LCD', 'خلفية فحمية هادئة (الافتراضي: مريمي)'],
  ['amoled', 'ليلي AMOLED احترافي', 'خلفية سوداء 100% للبطارية (الافتراضي: فولاذي)']
];
const TH_FN_OPTS = [
  ['ibm', 'IBM Plex Sans', 'متوازن ودقيق للأرقام والعربية'],
  ['rubik', 'Rubik', 'عصري عريض وواضح جداً'],
  ['baloo', 'Baloo Bhaijaan 2', 'حروف ناعمة وعناوين بارزة'],
  ['sys', 'خط الهاتف الأصلي', 'الخط الافتراضي للنظام']
];
const FS_STEPS = [
  [15.5, '15.5'], [16, '16'], [16.5, '16.5'], [17, '17'], [17.5, '17.5'],
  [18, '18 (افتراضي)'], [18.5, '18.5'], [19, '19'], [19.5, '19.5'], [20, '20'], [20.5, '20.5']
];
const DS_STEPS = [
  [90, '90%'], [92.5, '92.5%'], [95, '95%'], [97.5, '97.5%'],
  [100, '100% (افتراضي)'], [102.5, '102.5%'], [105, '105%'], [107.5, '107.5%'], [110, '110%']
];
function szSliderHtml(title, sub, steps, curVal, onPick) {
  let idx = steps.findIndex(s => s[0] == curVal);
  if (idx < 0) idx = steps.reduce((best, s, i) => Math.abs(s[0] - curVal) < Math.abs(steps[best][0] - curVal) ? i : best, 0);
  const prev = idx > 0 ? steps[idx - 1][0] : null;
  const next = idx < steps.length - 1 ? steps[idx + 1][0] : null;
  return `<div class="sz-card"><div class="sz-head"><b>${title}</b><span>${steps[idx][1]}</span></div><div class="sz-sub">${sub}</div>`
    + `<div class="sz-ctrl">`
    + `<button type="button" class="sz-step" ${prev === null ? 'disabled' : `onclick="${onPick(prev)}"`} aria-label="تصغير">−</button>`
    + `<div class="sz-track">${steps.map(([v, l], i) => `<button type="button" class="sz-seg ${i <= idx ? 'fill' : ''} ${i === idx ? 'cur' : ''}" onclick="${onPick(v)}" title="${l}"><i></i></button>`).join('')}</div>`
    + `<button type="button" class="sz-step" ${next === null ? 'disabled' : `onclick="${onPick(next)}"`} aria-label="تكبير">+</button>`
    + `</div></div>`;
}
VW.st_look = () => {
  const fabOn = S.cfg.fab !== 0, c = thCfg(), fs = FS_OLD[S.cfg.fs] || +S.cfg.fs || 18;
  const curHex = thAcCurHex(c), isCust = !!(c.ac && c.ac.startsWith('#'));
  const acBtn = k => `<button type="button" class="ac-btn ${c.ac == k ? 'on' : ''}" onclick="thSet({ac:'${k}'})"><div class="ac-hd"><span class="ac-dot" data-sw="${k}"></span><b>${TH_AC_META[k][0]}</b></div></button>`;
  const miniPv = `<div class="card cmp pv-mini"><div class="ph-top"><b class="ph-nm"><bdi>Samsung A07</bdi></b><div class="ph-pr-wrap">${prBadge('1500')}<span class="dotl" data-sw="y"></span></div></div><div class="ph-bot"><div class="ph-specs">${memBadge('4GB', '64GB')}<span class="tot-b">المجموع <b>2</b></span></div><div class="cs-sws"><span class="csw"><span class="csd" data-sw="blk">1</span><small class="m">أسود</small></span><span class="csw"><span class="csd" data-sw="wht">1</span><small class="m">أبيض</small></span></div></div><div class="pv-acts"><span class="tag on">نشط</span><button type="button" class="btn sm">زر أساسي</button><button type="button" class="btn s sm">ثانوي</button></div></div>`;
  return {
    t: 'المظهر والعرض',
    h: '<p class="m">تُطبَّق إعدادات المظهر ولون الثيم والخط وحجم العرض على هذا الجهاز فقط.</p>'
      + '<h3>نوع الخط</h3>'
      + `<div class="th-grid two">${TH_FN_OPTS.map(([k, n, d]) => `<button type="button" class="th-opt col ${c.fn == k ? 'on' : ''}" onclick="thSet({fn:'${k}'})"><b>${n}</b><small class="m">${d}</small></button>`).join('')}</div>`
      + '<h3>الوضع والثيمات الأربع</h3>'
      + `<div class="sec-tags">${THMD.map(([k, n]) => `<button class="tag ${c.md == k ? 'on' : ''}" onclick="thSet({md:'${k}'})">${n}</button>`).join('')}</div>`
      + (c.md != 'd' ? `<h3>ثيم النهار ${c.md == 'a' ? '(يُفعَّل نهاراً)' : ''}</h3><div class="th-grid two">${TH_LB_L.map(([k, n, d]) => `<button type="button" class="th-opt col ${c.lt == k ? 'on' : ''}" onclick="thSet({lt:'${k}'})"><div class="ac-hd"><span class="ac-dot" data-sw="${k}"></span><b>${n}</b></div><small class="m">${d}</small></button>`).join('')}</div>` : '')
      + (c.md != 'l' ? `<h3>ثيم الليل ${c.md == 'a' ? '(يُفعَّل ليلاً)' : ''}</h3><div class="th-grid two">${TH_LB_D.map(([k, n, d]) => `<button type="button" class="th-opt col ${c.dt == k ? 'on' : ''}" onclick="thSet({dt:'${k}'})"><div class="ac-hd"><span class="ac-dot" data-sw="${k}"></span><b>${n}</b></div><small class="m">${d}</small></button>`).join('')}</div>` : '')
      + '<h3>لون الثيم</h3>'
      + `<div class="ac-grid"><button type="button" class="ac-btn ${c.ac == '0' ? 'on' : ''}" onclick="thSet({ac:'0'})"><div class="ac-hd"><span class="ac-dot" data-sw="auto"></span><b>تلقائي (لون الثيم)</b></div></button>`
      + `<label id="ac_cust_btn" class="ac-btn ac-pick-wrap ${isCust ? 'on' : ''}"><div class="ac-hd"><span class="ac-dot" data-sw="cust"></span><b>لون مخصص…</b></div><input type="color" value="${esc(curHex)}" aria-label="اختر لون ثيم مخصص" oninput="thPvAc(this.value)" onchange="thSet({ac:this.value})"></label></div>`
      + `<div class="m ac-sub">ألوان بارزة</div><div class="ac-grid">${['v1', 'v2', 'v3', 'v4'].map(acBtn).join('')}</div>`
      + `<div class="m ac-sub">ألوان هادئة</div><div class="ac-grid">${['c1', 'c2', 'c3', 'c4'].map(acBtn).join('')}</div>`
      + '<h3>حجم الخط وحجم العرض (معاينة حية)</h3>'
      + miniPv
      + szSliderHtml('حجم الخط (قفزة دقيقة 0.5px)', 'تدرّج ناعم جداً لإيجاد المقاس المناسب تماماً لعينك', FS_STEPS, fs, v => `upd(()=>S.cfg.fs=${v})`)
      + szSliderHtml('كثافة وحجم العرض (قفزة 2.5%)', 'ضبط المسافات وارتفاع الأزرار والبطاقات', DS_STEPS, c.ds, v => `thSet({ds:${v}})`)
      + ((fs != 18 || c.ds != 100) ? `<button class="btn s sm sz-reset" onclick="S.cfg.fs=18;thSet({ds:100})">إرجاع الحجم الافتراضي (18px · 100%)</button>` : '')
      + '<h3>عرض الأقسام والترويسة</h3>'
      + `<div class="sec-tags">${[['list', 'قائمة'], ['grid', 'شبكة']].map(([k, n]) => `<button class="tag ${(S.cfg.hl == 'grid' ? 'grid' : 'list') == k ? 'on' : ''}" onclick="upd(()=>S.cfg.hl='${k}')">${n}</button>`).join('')}</div>`
      + swRow('ألوان مميّزة لأيقونات الأقسام', `upd(()=>S.cfg.sic=${S.cfg.sic === 0 ? 1 : 0})`, S.cfg.sic !== 0, 'عند الإيقاف تأخذ الأيقونات لون الثيم')
      + swRow('تثبيت الترويسة دائماً (عدم إخفائها عند التمرير)', `upd(()=>S.cfg.hh=${S.cfg.hh === 0 ? 1 : 0})`, S.cfg.hh === 0, 'عند الإيقاف تختفي الترويسة عند النزول وتعود عند الصعود')
      + (typeof bcSndMode == 'function' ? '<h3>تنبيه مسح الباركود</h3>' + row('صوت واهتزاز المسح', 'bcSndSet()', BC_SND_LBL[bcSndMode()]) : '')
      + '<h3>الأيقونة العائمة السريعة</h3>'
      + swRow('زر عائم للإضافة السريعة في الرئيسية', `fabReset();upd(()=>S.cfg.fab=${fabOn ? 0 : 1})`, fabOn)
      + (fabOn ? swRow('تثبيت الزر العائم في مكانه (منع السحب)', 'fabLockToggle()', fabLocked()) : '')
  };
};
/* ---------- الأيقونة العائمة الذكية (FAB — في الرئيسية فقط) ---------- */
function fabActsList() {
  const hs = hmUHs(), L = [];
  if (!hs.includes('phones')) L.push([1, 'mobile', '+ إضافة هاتف', 1]);
  if (!hs.includes('rp')) L.push([2, 'tool', '+ استلام صيانة', 0]);
  if (['phones', 'case', 'acc', 'rp', 'usd'].some(k => !hs.includes(k))) L.push([3, 'scan', 'مسح باركود أو IMEI', 0]);
  if (!hs.includes('req')) L.push([4, 'chat', 'تسجيل طلب زبون', 0]);
  const tpOn = typeof tpJournOn == 'function' && tpJournOn();
  const jlOk = typeof JL_TABS != 'undefined' && typeof jlVisSec == 'function' && JL_TABS.some(([k]) => k != 'all' && jlVisSec(k) && (k != 'tp' || tpOn));
  if (jlOk) L.push([5, 'check', 'الجرد والجولة اليومية', 0]);
  return L;
}
function fabAct() {
  const L = fabActsList(); if (!L.length) return;
  $('sh').innerHTML = `<div class="bar"></div><h3>إجراء سريع</h3>`
    + L.map(([id, icon, lbl, pri]) => `<button class="btn ${pri ? '' : 's'}" onclick="finish(${id})">${I(icon)} ${lbl}</button>`).join('')
    + `<button class="btn s" onclick="finish(null)">إلغاء</button>`;
  sheetOpen(w => {
    if (w == 1) phAdd();
    else if (w == 2) rEd(null);
    else if (w == 3) bcHome();
    else if (w == 4) rq();
    else if (w == 5) go('jl');
  });
}
const FABK = 'fabPos', FABL = 'fabLk'; let FABM = 0;
const fabLocked = () => { try { return localStorage.getItem(FABL) == '1'; } catch (e) { return false; } };
function fabLockToggle() { try { fabLocked() ? localStorage.removeItem(FABL) : localStorage.setItem(FABL, '1'); } catch (e) { } render(); }
function fabBounds(el) {
  const w = el.offsetWidth || 50, h = el.offsetHeight || 50;
  const hd = document.querySelector('header'), nv = $('nv');
  const minY = Math.max(70, ((hd && hd.offsetHeight) || 54) + 8);
  const maxY = Math.max(minY, innerHeight - h - ((nv && nv.offsetHeight) || 60) - 8);
  return { w, h, minY, maxY };
}
function fabPlace() {
  const el = $('fab'); if (!el) return;
  let p = null; try { p = JSON.parse(localStorage.getItem(FABK) || 'null'); } catch (e) { }
  if (!p || (p.s != 'l' && p.s != 'r')) { el.style.left = el.style.top = el.style.bottom = el.style.right = ''; return; }
  const { w, minY, maxY } = fabBounds(el);
  const x = p.s == 'l' ? 14 : innerWidth - w - 14, y = Math.min(Math.max(minY, (+p.y || 0) * innerHeight), maxY);
  Object.assign(el.style, { left: x + 'px', top: y + 'px', bottom: 'auto', right: 'auto' });
}
function fabReset() { try { localStorage.removeItem(FABK); } catch (e) { } fabPlace(); }
function fabBind(el) {
  let st = null;
  const mv = e => {
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.m && Math.hypot(dx, dy) < 8) return;
    st.m = true;
    const { w, minY, maxY } = fabBounds(el);
    Object.assign(el.style, { left: Math.min(Math.max(4, st.l + dx), innerWidth - w - 4) + 'px', top: Math.min(Math.max(minY, st.t + dy), maxY) + 'px', bottom: 'auto', right: 'auto' });
  };
  const up = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (st && st.m) {
      const r = el.getBoundingClientRect();
      try { localStorage.setItem(FABK, JSON.stringify({ s: r.left + r.width / 2 < innerWidth / 2 ? 'l' : 'r', y: +(r.top / innerHeight).toFixed(4) })); } catch (e) { }
      FABM = Date.now(); fabPlace();
    }
    st = null;
  };
  el.addEventListener('pointerdown', e => {
    if (fabLocked()) return;
    try { el.setPointerCapture(e.pointerId); } catch (_) { }
    const r = el.getBoundingClientRect();
    st = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, m: false };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  el.addEventListener('click', e => { if (Date.now() - FABM < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
}
function fabUpd() {
  let el = $('fab');
  if (!el) {
    document.body.insertAdjacentHTML('beforeend', '<div id="fab" hidden></div>');
    el = $('fab'); fabBind(el);
  }
  const show = S.cfg.fab !== 0 && V.v == 'home' && !homeLite() && fabActsList().length > 0;
  el.hidden = !show;
  if (!show) return;
  el.innerHTML = `<button class="fab-b" onclick="fabAct()" aria-label="إضافة">${ic('plus')}</button>`;
  fabPlace();
}
addEventListener('resize', fabPlace);
HK.render.push(fabUpd);
HK.render.push(() => {
  document.querySelectorAll('.rtabs, .sec-tags, #sc').forEach(c => {
    const t = c.querySelector('.tag.on'); if (!t || c.scrollWidth <= c.clientWidth + 2) return;
    const x = c.getBoundingClientRect(), y = t.getBoundingClientRect();
    c.scrollBy({ left: (y.left + y.width / 2) - (x.left + x.width / 2), top: 0 });
  });
});
/* ---------- الحدود ---------- */
const LMIN1 = ['alk', 'stale', 'rpSlow', 'rpLate', 'rpKeep', 'csBuy', 'dbo'];
const limShow = k => k == 'gmin' ? lim(k) - 1 : lim(k);
function limEd(k) {
  if (!isAdmin()) return toast('للمدير فقط');
  const L = (LM.find(x => x[0] == k) || [])[1] || 'تعديل القيمة';
  ask(L, [{ k: 'v', l: 'القيمة', t: 'tel', v: limShow(k) }]).then(v => {
    if (!v || v.v.trim() === '') return;
    const n = parseInt(dg(v.v), 10);
    if (isNaN(n) || n < (LMIN1.includes(k) ? 1 : 0)) return toast('اكتب رقماً صحيحاً');
    upd(() => S.cfg[k] = k == 'gmin' ? n + 1 : n);
  });
}
/* ---------- الوسوم ---------- */
VW.st_tags = () => {
  if (!can('tags')) return { t: 'الوسوم', h: '<p class="m">هذه الصفحة للمدير أو المصرّح لهم بإدارة الوسوم فقط.</p>' };
  const hs = isAdmin() ? [] : hmUHs();
  const secOf = {
    brand: ['phones', 'glass', 'case', 'rp', 'usd'], color: ['phones', 'case'],
    cap: ['phones'], ram: ['phones'], kind: ['acc'], conn: ['acc'], tier: ['acc'], pw: ['acc'],
    glass: ['glass'], fault: ['rp'], rpchk: ['rp']
  };
  const keys = Object.keys(TG).filter(g => !secOf[g] || secOf[g].some(s => !hs.includes(s)));
  return {
    t: 'الوسوم',
    h: keys.map(g => row(TG[g], `go('st_tg',{g:'${g}'})`, (S.tags[g] || []).length)).join('') || emptyBox('لا توجد وسوم متاحة لصلاحياتك')
  };
};
function tgAdd(g) {
  if (!can('tags')) return toast('للمدير فقط');
  ask('وسم جديد: ' + TG[g], [{ k: 't', l: 'الاسم' }]).then(v => {
    const t = v && v.t.trim();
    if (t && !(S.tags[g] || []).includes(t)) upd(() => { S.tags[g] = S.tags[g] || []; S.tags[g].push(t); if (g == 'brand' && typeof autoBc == 'function') autoBc(t); });
  });
}
/* ---------- المحذوفات ---------- */
VW.st_trash = () => ({
  t: 'المحذوفات (' + trashDays() + ' يوماً)',
  h: !can('trash')
    ? '<p class="m">الاسترجاع من سلة المحذوفات للمدير فقط (يمكن فتحها للجميع من الصلاحيات).</p>'
    : (S.trash.map(t => `<div class="card row2"><div class="f1"><b>${esc(t.label)}</b><div class="m"><bdi>${fd(t.t)}</bdi>${t.by ? ' · ' + esc(t.by) : ''}</div></div><button class="btn s sm" onclick="restore('${t.id}')">استرجاع</button></div>`).join('') || emptyBox('سلة المحذوفات فارغة'))
});