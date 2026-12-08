/* ============================================================
   ctl.js — تحكم المدير: سجل النشاط، صلاحيات لكل موظف، إعدادات التقرير للموظف،
   الوضع المبسّط، إخفاء وترتيب الأقسام، أجهزة المحل، رسالة المعلم.
   يُحمَّل بعد adminset.js وقبل app.js.
   ============================================================ */
const meU = () => S.users.find(u => u.name == S.me) || null;
/* ---------- سجل النشاط (للمدير فقط · يتزامن مشفّراً) ---------- */
const LOGMAX = 800;
const CCOLL = { rp: 'صيانة', debt: 'دين', req: 'طلب زبون', used: 'شراء مستعمل' };   // سجلات الزبائن: لا نكتب أسماءها في السجل
const logLbl = (coll, label) => CCOLL[coll] ? CCOLL[coll] + ' (سجل زبون)' : String(label || '');
function logPrune() {
  try {
    const cut = Date.now() - lgDays() * 864e5; let L = (S.log || []).filter(x => x && x.t > cut);
    if (L.length > LOGMAX) L = L.sort((a, b) => b.t - a.t).slice(0, LOGMAX);
    if (L.length != (S.log || []).length) S.log = L;
  } catch (e) { }
}
function logAct(a, d) {
  try {
    const L = S.log = S.log || [];
    L.push({ id: uid(), t: Date.now(), by: S.me || '', a, d: String(d || '').slice(0, 120) });
    if (L.length > LOGMAX + 40) logPrune();
  } catch (e) { }
}
/* تغيير الأسعار: نكتشفه عند الحفظ بمقارنة الأسعار بآخر لقطة (لا نسجّل أثناء المزامنة) */
let PW = null;
function pwLbl(i) {
  if (!i) return '';
  if (i.sec == 'acc' && typeof acName == 'function') return acName(i);
  if (i.sec == 'glass') {
    const g = (S.gg || []).find(x => x.id == i.gid);
    const ms = g ? (typeof gMods == 'function' ? gMods(g, i.ty) : g.models) : [];
    return 'زجاج ' + (i.ty || '') + (ms.length ? ': ' + ms.slice(0, 2).join(' / ') : '');
  }
  if (i.sec == 'case' && typeof csNm == 'function') return 'بوشيط ' + csNm(i);
  return [i.brand, i.name, i.cap].filter(Boolean).join(' ') || i.sec || '';
}
function pwMap() {
  const m = {};
  (S.items || []).forEach(i => { if (i && i.id) m['i' + i.id] = [String(i.price ?? '').trim(), pwLbl(i)]; });
  (S.guide || []).forEach(g => {
    if (!g || !g.id) return;
    const lbl = 'تسعيرة ' + (g.m || '') + ' ' + (g.f || '');
    m['d' + g.id] = [String(g.p ?? '').trim(), lbl];
    m['d2_' + g.id] = [String(g.p2 ?? '').trim(), lbl + ' (أصلي)'];
  });
  return m;
}
function pwWatch() {
  try {
    const n = pwMap(), busy = typeof SYS != 'undefined' && SYS.busy;
    if (PW && !busy) {
      let c = 0;
      for (const k in n) {
        if ((k in PW) && PW[k][0] !== n[k][0] && (PW[k][0] || n[k][0]) && c++ < 6) {
          logAct('تغيير سعر', n[k][1] + ': ' + (PW[k][0] || '—') + ' ← ' + (n[k][0] || '—'));
        }
      }
    }
    PW = n;
  } catch (e) { }
}
HK.save.push(pwWatch);
logPrune(); PW = pwMap();
let CTL_LQ = '', CTL_LU = '', CTL_LL = 80;
function ctlLogHtml() {
  const nq = nz(CTL_LQ || '');
  let L = (S.log || []).slice().sort((a, b) => b.t - a.t);
  if (CTL_LU) L = L.filter(x => (x.by || '') == CTL_LU);
  if (nq) L = L.filter(x => nzHit(nz([x.a, x.by, x.d].join(' ')), CTL_LQ, nq));
  const vis = L.slice(0, CTL_LL), rem = L.length - vis.length;
  return (vis.map(x => `<div class="card"><div class="row2"><b>${esc(x.a)}</b><span class="m"><bdi>${fd(x.t)}</bdi></span></div><div class="m">${esc(x.by || '—')}${x.d ? ' · ' + esc(x.d) : ''}</div></div>`).join('')
    || emptyBox(nq || CTL_LU ? 'لا توجد عمليات مطابقة' : 'لا توجد عمليات مسجلة بعد'))
    + (rem > 0 ? `<button type="button" class="btn s" onclick="ctlLogMore()">عرض المزيد (+${Math.min(80, rem)} من ${rem} متبقية)</button>` : '');
}
function ctlLogF(q) {
  CTL_LQ = q; CTL_LL = 80;
  const b = $('ctl_lgl'); if (b) b.innerHTML = ctlLogHtml();
}
function ctlLogMore() {
  CTL_LL += 80;
  const b = $('ctl_lgl'); if (b) b.innerHTML = ctlLogHtml();
}
function ctlRpLgTog() {
  if (!isAdmin()) return toast('للمدير فقط');
  upd(() => { S.cfg.rpLg = +S.cfg.rpLg ? 0 : 1; logAct('سجل التسليم', S.cfg.rpLg ? 'تشغيل' : 'إيقاف'); });
}
VW.st_log = () => {
  if (!isAdmin()) return { t: 'سجل النشاط', h: '<p class="m">للمدير فقط.</p>' };
  const A = S.log || [], users = [...new Set(A.map(x => x.by).filter(Boolean))];
  if (CTL_LU && !users.includes(CTL_LU)) CTL_LU = '';
  const uTags = users.length > 1
    ? `<div class="sec-tags log-tags"><button class="tag ${!CTL_LU ? 'on' : ''}" onclick="CTL_LU='';CTL_LL=80;render()">الكل (${A.length})</button>${users.map(u => `<button class="tag ${CTL_LU == u ? 'on' : ''}" onclick="CTL_LU=${esc(JSON.stringify(u))};CTL_LL=80;render()">${esc(u)}</button>`).join('')}</div>`
    : '';
  return {
    t: 'سجل النشاط',
    h: `<p class="m">آخر ${lgDays()} يوماً · ${A.length} عملية · يسجّل الحذف والاسترجاع وتغيير الأسعار والمستخدمين والصلاحيات والاستعادة.</p>`
      + swRow('تسجيل التسليم وتعذّر أو رفض الإصلاح', 'ctlRpLgTog()', !!+S.cfg.rpLg, 'مطفأ افتراضياً لكثرتها يومياً. يُسجَّل رقم التذكرة والجهاز والموظف فقط، بلا اسم الزبون ولا رقمه')
      + uTags
      + `<input placeholder="ابحث في السجل: عملية، مستخدم، صنف..." value="${esc(CTL_LQ)}" oninput="ctlLogF(this.value)">`
      + `<div id="ctl_lgl">${ctlLogHtml()}</div>`
  };
};
/* ---------- صلاحيات لكل مستخدم + وضع مبسّط + إخفاء أقسام + إعدادات التقرير ---------- */
const HKEYS = () => [...SECS.map(s => [s[0], s[1]]), ['rp', 'تبويب الصيانة'], ['rep', 'تبويب التقرير']];
function uRcHtml(i, u) {
  if (u.admin || typeof RC_U_META == 'undefined') return '';
  const ur = u.rc || {}, hs0 = u.hs || [], glHs = (S.cfg.rc && Array.isArray(S.cfg.rc.hs)) ? S.cfg.rc.hs : [];
  const rcN = (ur.hs ? ur.hs.length : 0) + Object.keys(ur).filter(k => k != 'hs').length;
  const secsH = RC_U_META.secs.map(([k, l]) => {
    const sk = RC_U_META.hsMap[k] || k, hidU = hs0.includes(sk), hidG = glHs.includes(k);
    const on = !hidU && !hidG && !((ur.hs || []).includes(k));
    const sub = hidU ? 'القسم مخفي عنه في «إخفاء أقسام عنه» أعلاه' : hidG ? 'مخفي من إعدادات التقرير العام' : '';
    return swRow(l, `uRcSec(${i},'${k}')`, on, sub);
  }).join('');
  const optsH = RC_U_META.opts.map(([k, l, dep]) => {
    const v = ur[k], defTxt = RC_U_META.gDef(k) ? 'ظاهر' : 'مخفي';
    const depRk = dep == 'tp' ? 'topup' : dep;
    const depOff = dep && (hs0.includes(dep) || ((dep == 'phones' || dep == 'tp') && (glHs.includes(depRk) || (ur.hs || []).includes(depRk))));
    const sub = 'العام: ' + defTxt + (depOff ? ' · القسم التابع له مخفي' : '');
    return `<div class="card row2"><div class="f1"><b>${esc(l)}</b><div class="m">${esc(sub)}</div></div><button class="btn s sm" onclick="uRcKey(${i},'${k}','opt')">${v === 1 ? 'ظاهر له' : v === 0 ? 'مخفي عنه' : 'حسب العام'}</button></div>`;
  }).join('');
  const actsH = RC_U_META.acts.map(([k, l]) => {
    const v = ur[k], g = RC_U_META.gDef(k) || 'e';
    const defTxt = g == 'e' ? 'الجميع' : g == 'o' ? 'مخفي' : 'المدير فقط';
    return `<div class="card row2"><div class="f1"><b>${esc(l)}</b><div class="m">العام: ${esc(defTxt)}</div></div><button class="btn s sm" onclick="uRcKey(${i},'${k}','act')">${v === 1 ? 'مسموح له' : v === 0 ? 'ممنوع عليه' : 'حسب العام'}</button></div>`;
  }).join('');
  return `<details class="card det-gap"><summary><b>إعدادات التقرير لهذا الموظف</b>${rcN ? `<span class="m">(${rcN} تخصيص)</span>` : '<span class="m">(حسب العام)</span>'}</summary><div class="det-body">`
    + (hs0.includes('rep') ? '<p class="rs">تنبيه: تبويب التقرير مخفي حالياً عن هذا الموظف في «إخفاء أقسام عنه» أعلاه.</p>' : '')
    + '<p class="m">«حسب العام» يتبع إعداد التقرير العام. التخصيص هنا يغلب الإعداد العام لهذا الموظف فقط.</p>'
    + '<h3>الأقسام الظاهرة له في التقرير</h3>' + secsH
    + '<h3>عناصر التقرير ومحتواه</h3>' + optsH
    + '<h3>أزرار وإجراءات التقرير</h3>' + actsH
    + (rcN ? `<button class="btn s" onclick="uRcReset(${i})">إرجاع إعدادات التقرير لهذا الموظف للوضع العام</button>` : '')
    + '</div></details>';
}
function uRcSec(i, k) {
  if (!isAdmin()) return toast('للمدير فقط');
  const u = S.users[i]; if (!u || u.admin || typeof RC_U_META == 'undefined') return;
  const sk = RC_U_META.hsMap[k] || k;
  if ((u.hs || []).includes(sk)) return toast('هذا القسم مخفي عن الموظف من «إخفاء أقسام عنه» أعلاه');
  if (S.cfg.rc && Array.isArray(S.cfg.rc.hs) && S.cfg.rc.hs.includes(k)) return toast('هذا القسم مخفي من إعدادات التقرير العام');
  const lbl = (RC_U_META.secs.find(x => x[0] == k) || [, k])[1];
  upd(() => {
    u.rc = { ...(u.rc || {}) };
    const a = Array.isArray(u.rc.hs) ? u.rc.hs.slice() : [], j = a.indexOf(k);
    if (j < 0) a.push(k); else a.splice(j, 1);
    if (a.length) u.rc.hs = a; else delete u.rc.hs;
    if (!Object.keys(u.rc).length) delete u.rc;
    logAct('تقرير الموظف', u.name + ': قسم ' + lbl + (j < 0 ? ' ← مخفي' : ' ← ظاهر'));
  });
}
function uRcKey(i, k, kind) {
  if (!isAdmin()) return toast('للمدير فقط');
  const u = S.users[i]; if (!u || u.admin || typeof RC_U_META == 'undefined') return;
  const cur = (u.rc || {})[k], nx = cur === undefined ? 1 : cur == 1 ? 0 : undefined;
  const meta = (kind == 'act' ? RC_U_META.acts : RC_U_META.opts).find(x => x[0] == k);
  const lbl = (meta && meta[1]) || k;
  const stTxt = nx === 1 ? (kind == 'act' ? 'مسموح' : 'ظاهر') : nx === 0 ? (kind == 'act' ? 'ممنوع' : 'مخفي') : 'حسب العام';
  upd(() => {
    u.rc = { ...(u.rc || {}) };
    if (nx === undefined) delete u.rc[k]; else u.rc[k] = nx;
    if (!Object.keys(u.rc).length) delete u.rc;
    logAct('تقرير الموظف', u.name + ': ' + lbl + ' ← ' + stTxt);
  });
}
function uRcReset(i) {
  if (!isAdmin()) return toast('للمدير فقط');
  const u = S.users[i]; if (!u || !u.rc) return;
  upd(() => { delete u.rc; logAct('تقرير الموظف', u.name + ': إرجاع للوضع العام'); });
}
VW.st_uacc = () => {
  const i = +V.i, u = S.users[i];
  if (!isAdmin() || !u) return { t: 'صلاحيات المستخدم', h: '<p class="m">للمدير فقط.</p>' };
  const pm = u.pm || {}, hs0 = u.hs || [];
  return {
    t: 'صلاحيات: ' + u.name,
    h: (u.admin ? '<p class="m">هذا مدير: له كل الصلاحيات، ويمكنك هنا ضبط الوضع المبسّط والأقسام المخفية فقط.</p>' : '<p class="m">«حسب العام» يتبع إعداد الصلاحيات العام. اضغط لتبديل: حسب العام ← مسموح له ← ممنوع عليه.</p>')
      + (u.admin ? '' : Object.keys(PL).map(k => `<div class="card row2"><div class="f1"><b>${PL[k]}</b><div class="m">العام: ${S.perm[k] == 'e' ? 'الجميع' : 'المدير فقط'}</div></div><button class="btn s sm" onclick="uPm(${i},'${k}')">${pm[k] == 1 ? 'مسموح له' : pm[k] === 0 ? 'ممنوع عليه' : 'حسب العام'}</button></div>`).join(''))
      + `<h3>الوضع المبسّط</h3><div class="card row2"><div class="f1"><b>رئيسية وتقرير وبحث فقط</b><div class="m">يخفي بقية التبويبات والأقسام عن هذا المستخدم (تبسيط للعرض وليس حماية).</div></div><button class="btn s sm" onclick="uLite(${i})">${u.lite ? 'مفعّل' : 'متوقف'}</button></div>`
      + `<h3>إخفاء أقسام عنه</h3><div class="rp-chip-box">${HKEYS().map(([k, n]) => `<button type="button" class="tag ${hs0.includes(k) ? 'on' : ''}" onclick="uHs(${i},'${k}')">${n}</button>`).join('')}</div><p class="m">الأقسام المضاءة مخفية عنه في الرئيسية والبحث والتبويبات.</p>`
      + uRcHtml(i, u)
  };
};
function uPm(i, k) {
  if (!isAdmin()) return toast('للمدير فقط');
  const u = S.users[i]; if (!u) return;
  const cur = (u.pm || {})[k], nx = cur === undefined ? 1 : cur == 1 ? 0 : undefined;
  upd(() => { u.pm = { ...(u.pm || {}) }; if (nx === undefined) delete u.pm[k]; else u.pm[k] = nx; if (!Object.keys(u.pm).length) delete u.pm; logAct('صلاحية مستخدم', u.name + ': ' + PL[k] + ' ← ' + (nx == 1 ? 'مسموح' : nx === 0 ? 'ممنوع' : 'حسب العام')); });
}
function uLite(i) { if (!isAdmin()) return toast('للمدير فقط'); const u = S.users[i]; if (!u) return; upd(() => { if (u.lite) delete u.lite; else u.lite = 1; logAct('وضع مبسّط', u.name + ': ' + (u.lite ? 'تفعيل' : 'إيقاف')); }); }
function uHs(i, k) {
  if (!isAdmin()) return toast('للمدير فقط');
  const u = S.users[i]; if (!u) return;
  const hLbl = (HKEYS().find(x => x[0] == k) || [, k])[1];
  upd(() => { const a = (u.hs || []).slice(), j = a.indexOf(k); if (j < 0) a.push(k); else a.splice(j, 1); if (a.length) u.hs = a; else delete u.hs; logAct('إخفاء قسم', u.name + ': ' + hLbl + (j < 0 ? ' ← مخفي' : ' ← ظاهر')); });
}
const homeLite = () => !!(meU() || {}).lite;
function navList() {
  const u = meU() || {}, a = u.hs || [];
  let L = NV.filter(n => !((n[0] == 'rp' || n[0] == 'rep') && a.includes(n[0])));
  if (u.lite) L = L.filter(n => n[0] == 'home' || n[0] == 'rep' || (n[0] == 'st' && isAdmin()));
  return L;
}
/* أقسام الرئيسية: المخفي من المدير لا يظهر، والترتيب الشخصي لهذا الجهاز، وإخفاء الأقسام للمدير فقط */
const hmLay = () => (S.cfg.hm || {})[S.me] || {};
const hmHid = () => isAdmin() ? (hmLay().h || []) : [];
function hmOrder() {
  const a = (meU() || {}).hs || [], o = hmLay().o || [];
  const ix = k => { const p = o.indexOf(k); return p < 0 ? 100 + SECS.findIndex(s => s[0] == k) : p; };
  return SECS.map(s => s[0]).filter(k => !a.includes(k)).sort((x, y) => ix(x) - ix(y));
}
const secsVis = () => { const h = hmHid(); return hmOrder().filter(k => !h.includes(k)).map(k => SECS.find(s => s[0] == k)); };
const SRCHK = { usd: 'used', dbt: 'debt' };
function srchVis() {
  const a = [...((meU() || {}).hs || []), ...hmHid()].map(k => SRCHK[k] || k);
  if (a.includes('rp')) a.push('gd');
  if (['phones', 'glass', 'case', 'acc', 'gd'].every(k => a.includes(k))) a.push('prc');
  return SRCH.filter(p => !a.includes(p.k));
}
function hmSet(p) { upd(() => { S.cfg.hm = { ...(S.cfg.hm || {}) }; S.cfg.hm[S.me] = { ...(S.cfg.hm[S.me] || {}), ...p }; }); }
function hmMove(k, d) { const o = hmOrder(), i = o.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; hmSet({ o }); }
function hmTog(k) { if (!isAdmin()) return toast('إخفاء الأقسام للمدير فقط'); const h = (hmLay().h || []).slice(), j = h.indexOf(k); if (j < 0) h.push(k); else h.splice(j, 1); hmSet({ h }); }
function hmReset() { upd(() => { if (S.cfg.hm) { S.cfg.hm = { ...S.cfg.hm }; delete S.cfg.hm[S.me]; } }); }
VW.st_hm = () => {
  const o = hmOrder(), adm = isAdmin(), h = hmHid();
  return {
    t: 'ترتيب الرئيسية',
    h: `<p class="m">${adm ? 'يخص هذا الهاتف وهذا المستخدم فقط. الأقسام التي أخفاها المدير عنك لا تظهر هنا.' : 'ترتيب الأقسام في رئيسية هذا الهاتف فقط. إخفاء الأقسام يحدده المدير.'}</p>`
      + (o.map((k, i) => { const off = adm && h.includes(k); return `<div class="card row2"><div class="f1"><b class="${off ? 'hm-off' : ''}">${esc(SECS.find(s => s[0] == k)[1])}</b></div><button class="btn s sm" onclick="hmMove('${k}',-1)" ${i ? '' : 'disabled'}>↑</button><button class="btn s sm" onclick="hmMove('${k}',1)" ${i < o.length - 1 ? '' : 'disabled'}>↓</button>${adm ? `<button class="btn s sm" onclick="hmTog('${k}')">${off ? 'إظهار' : 'إخفاء'}</button>` : ''}</div>`; }).join('') || emptyBox('لا توجد أقسام ظاهرة لك'))
      + (o.length ? '<button class="btn s" onclick="hmReset()">إعادة الترتيب الافتراضي</button>' : '')
  };
};
/* ---------- أجهزة المحل ---------- */
const DEVOLD = 3 * 864e5;
function devName() { const u = navigator.userAgent || ''; return /iPhone|iPad/.test(u) ? 'آيفون' : /Android/.test(u) ? 'أندرويد' : /Windows|Macintosh|Linux/.test(u) ? 'حاسوب' : 'جهاز'; }
function devTouch() {
  try {
    let id = localStorage.getItem('shopDev'); if (!id) { id = uid(); localStorage.setItem('shopDev', id); }
    const L = S.dev = S.dev || [], n = Date.now(); let d = L.find(x => x.id == id), v = asAppVer();
    if (d && n - d.t < 18e5 && d.v == v && d.who == (S.me || '')) return;
    if (!d) { d = { id, nm: devName() }; L.push(d); }
    d.t = n; d.who = S.me || ''; d.v = v; save();
  } catch (e) { }
}
function devRename(id) {
  if (!isAdmin()) return toast('للمدير فقط');
  const d = (S.dev || []).find(x => x.id == id); if (!d) return;
  ask('تسمية الجهاز', [{ k: 'n', l: 'اسم الجهاز (مثال: هاتف الكونطوار)', v: d.nm || '' }]).then(v => {
    if (!v || !v.n.trim()) return;
    upd(() => { d.nm = v.n.trim().slice(0, 40); logAct('تسمية جهاز', d.nm); });
  });
}
function devForget(id) { if (!isAdmin()) return toast('للمدير فقط'); upd(() => { S.dev = (S.dev || []).filter(x => x.id != id); }); }
VW.st_dev = () => {
  if (!isAdmin()) return { t: 'أجهزة المحل', h: '<p class="m">للمدير فقط.</p>' };
  const me = localStorage.getItem('shopDev'), cur = asAppVer(), n = Date.now();
  const L = (S.dev || []).slice().sort((a, b) => b.t - a.t);
  return {
    t: 'أجهزة المحل',
    h: '<p class="m">كل هاتف يظهر هنا بعد أن يزامن مرة. «غائب» يعني لم يزامن منذ 3 أيام، و«قديم» يعني إصداره أقدم من هذا الجهاز.</p>'
      + (L.map(d => { const old = n - d.t > DEVOLD, ver = (parseInt(String(d.v || '').replace(/\D/g, '')) || 0) < (parseInt(String(cur || '').replace(/\D/g, '')) || 0); return `<div class="card row2"><div class="f1"><b>${esc(d.nm || 'جهاز')}${d.id == me ? ' (هذا الجهاز)' : ''}</b><div class="m">${esc(d.who || '—')} · <bdi>${fd(d.t)}</bdi> · ${esc(d.v || '')}${old ? ' · <b class="st-bad">غائب</b>' : ''}${ver ? ' · <b class="st-warn">قديم</b>' : ''}</div></div><button class="btn s sm" onclick="devRename('${d.id}')">تسمية</button>${d.id == me ? '' : `<button class="btn s sm" onclick="devForget('${d.id}')">نسيان</button>`}</div>`; }).join('') || emptyBox('لا توجد أجهزة مسجلة بعد: تظهر بعد أول مزامنة'))
      + '<h3>هاتف ضائع أو مسروق؟</h3><div class="card"><div class="m">1) غيّر كلمة سر حساب المحل في Supabase، فيطلب كل جهاز إعادة إدخالها وينقطع المفقود عن المزامنة.<br>2) غيّر رمز المدير من «المستخدمين».<br>3) إن كان رمز التشفير معروفاً لمن لا يجب أن يعرفه فأعد إعداد المزامنة برمز جديد على كل الأجهزة.</div></div>'
  };
};
/* ---------- رسالة المعلم ---------- */
const msgActive = () => { const m = S.cfg.msg; return m && m.tx && (!m.exp || m.exp > Date.now()) ? m : null; };
function msgEd() {
  if (!isAdmin()) return toast('للمدير فقط');
  const m = S.cfg.msg || {}, D = [['يوم', 864e5], ['3 أيام', 3 * 864e5], ['أسبوع', 7 * 864e5], ['بلا نهاية', 0]];
  ask('رسالة للفريق', [{ k: 't', l: 'النص (فارغ = حذف الرسالة)', t: 'area', v: m.tx || '' }, { k: 'd', l: 'تظهر لمدة', t: 'sel', o: D.map(x => x[0]), v: '3 أيام' }]).then(v => {
    if (!v) return;
    const tx = (v.t || '').trim().slice(0, 300);
    upd(() => { if (!tx) delete S.cfg.msg; else { const d = D.find(x => x[0] == v.d); S.cfg.msg = { id: uid(), tx, exp: d && d[1] ? Date.now() + d[1] : 0 }; } logAct('رسالة المعلم', tx ? 'نُشرت' : 'حُذفت'); });
  });
}
function msgX(id) { try { localStorage.setItem('shopMsgX', id); } catch (e) { } render(); }
function ctlMsg() {
  const m = msgActive(); let x = ''; try { x = localStorage.getItem('shopMsgX'); } catch (e) { }
  if (!m || x == m.id) return '';
  return `<div class="card adm-msg"><div class="row2"><b>رسالة المعلم</b><button class="bkx" onclick="msgX('${m.id}')" aria-label="إغلاق">✕</button></div><div class="adm-msg-tx">${esc(m.tx)}</div></div>`;
}
/* ---------- التنظيف التلقائي وتقدير الامتلاء ---------- */
function trashDays() { return +(S.cfg.trD) || 30; }
function lgDays() { return +(S.cfg.lgD) || 60; }
const CLN_T = [[7, '7 أيام'], [30, '30 يوماً'], [90, '90 يوماً']], CLN_L = [[30, '30 يوماً'], [60, '60 يوماً'], [180, '180 يوماً']];
const clnLbl = (L, v) => (L.find(x => x[0] == v) || [0, v + ' يوم'])[1];
function clnEd(k) {
  if (!isAdmin()) return toast('للمدير فقط');
  const T = k == 'trD' ? CLN_T : CLN_L, cur = k == 'trD' ? trashDays() : lgDays();
  ask(k == 'trD' ? 'مدة حفظ المحذوفات' : 'مدة حفظ سجل النشاط', [{ k: 'd', l: 'الحفظ لمدة', t: 'sel', o: T.map(x => x[1]), v: clnLbl(T, cur) }]).then(v => {
    const o = v && T.find(x => x[1] == v.d);
    if (o) upd(() => { S.cfg[k] = o[0]; if (k == 'lgD') logPrune(); });
  });
}
function clnAuto() {
  if (!isAdmin()) return toast('للمدير فقط');
  if (+S.cfg.rpAuto) return upd(() => { S.cfg.rpAuto = 0; logAct('أرشفة تلقائية', 'إيقاف'); });
  const n = typeof rpOld == 'function' ? rpOld().length : 0;
  sure('تفعيل الحذف التلقائي للصيانات المسلّمة الأقدم من ' + rpArchLbl() + ' (وبعد انتهاء ضمانها)؟' + (n ? ' يوجد الآن ' + n + ' صيانة مؤهلة وستُحذف تدريجياً (حتى 100 في كل فتح للتطبيق) من كل الأجهزة.' : '') + ' تُؤخذ نسخة تلقائية داخل الهاتف قبل كل حذف، ويُنصح بحفظ نسخة خارجية أولاً.', 'تفعيل').then(y => { if (y) upd(() => { S.cfg.rpAuto = 1; logAct('أرشفة تلقائية', 'تفعيل'); }); });
}
function autoClean() {
  try {
    if (LOAD_BAD || !+(S.cfg.rpAuto) || typeof rpOld != 'function' || typeof snapPre != 'function') return;
    if ($('lg') || $('lk') || SH || (typeof SYS != 'undefined' && SYS.busy)) { setTimeout(autoClean, 30000); return; }
    const a = rpOld().slice(0, 100); if (!a.length) return;
    snapPre().then(() => {
      if (LOAD_BAD || !+(S.cfg.rpAuto) || SH || (typeof SYS != 'undefined' && SYS.busy)) { setTimeout(autoClean, 30000); return; }
      const a2 = rpOld().slice(0, 100); if (!a2.length) return;
      const ids = new Set(a2.map(x => x.id)); S.rp = S.rp.filter(x => !ids.has(x.id));
      a2.forEach(x => { if (typeof delImg == 'function') delImg(x.id); });
      logAct('أرشفة تلقائية', a2.length + ' صيانة مسلّمة قديمة'); save();
      if (typeof cleanOldRpMedia == 'function') cleanOldRpMedia();
      const act = (document.activeElement || {}).tagName || '';
      if (!SH && !/INPUT|TEXTAREA|SELECT/.test(act)) render();
    }).catch(() => { });
  } catch (e) { }
}
setTimeout(autoClean, 4000);
function stFillCard() {
  const n = ST.len, rp = S.rp || [], idb = IDBW.on;
  const avg = rp.length ? Math.round(JSON.stringify(rp).length / rp.length) : 0;
  const cut = Date.now() - 60 * 864e5, pd = rp.filter(r => r.t0 > cut).length / 60;
  const cap = idb ? Math.max(0, (IDBW.quota || 0) - (IDBW.usage || 0)) : Math.max(0, 5e6 - n);
  const days = pd > 0 && avg && cap ? Math.floor(cap / (avg * pd)) : 0;
  const est = idb && !IDBW.quota ? 'واسعة جداً' : !days ? 'لا يمكن التقدير بعد' : days > 3650 ? 'أكثر من 10 سنوات' : days > 400 ? '~' + (days / 365).toFixed(1) + ' سنة' : '~' + days + ' يوماً';
  const R = (l, v) => `<div class="row2 st-fill-r"><b>${l}</b><span class="m">${v}</span></div>`;
  return `<h3>الذاكرة</h3><div class="card">${R('نوع التخزين', idb ? 'IndexedDB (واسع)' : 'localStorage (حدّه نحو 5 ميغا)')}${R('حجم بيانات المحل', (n / 1e6).toFixed(1) + ' ميغا')}${R('متوسط حجم الصيانة', avg + ' حرفاً')}${R('معدل الاستلام (آخر 60 يوماً)', pd.toFixed(1) + ' يومياً')}${R('تمتلئ الذاكرة بعد نحو', est)}<div class="m st-fill-r">تقدير تقريبي من الصيانات وحدها، ويتغير بالأرشفة والتنظيف.</div></div>`;
}
VW.st_clean = () => {
  if (!isAdmin()) return { t: 'التنظيف التلقائي', h: '<p class="m">للمدير فقط.</p>' };
  const R = (l, d, on, v) => `<div class="card row2"><div class="f1"><b>${l}</b><div class="m">${d}</div></div><button class="btn s sm" onclick="${on}">${v}</button></div>`;
  return {
    t: 'التنظيف التلقائي',
    h: '<p class="m">يبقي التطبيق خفيفاً ولا يمتلئ، دون أن تحذف شيئاً بيدك.</p>'
      + R('حذف الصيانات المسلّمة القديمة تلقائياً', 'بعد مدة الأرشفة وانتهاء الضمان، من كل الأجهزة', 'clnAuto()', +S.cfg.rpAuto ? 'مفعّل' : 'متوقف')
      + R('مدة أرشفة الصيانات المسلّمة', 'تُحسب من يوم التسليم', 'rpArchEd()', typeof rpArchLbl == 'function' ? rpArchLbl() : '')
      + R('مدة حفظ المحذوفات', 'ثم تُحذف نهائياً من سلة المحذوفات', "clnEd('trD')", clnLbl(CLN_T, trashDays()))
      + R('مدة حفظ سجل النشاط', 'ما قبلها يُمسح تلقائياً', "clnEd('lgD')", clnLbl(CLN_L, lgDays()))
      + stFillCard()
  };
};
/* ---------- حماية الدخول ---------- */
const ADMIN_PMIN = 6;
const lkTries = () => +(S.cfg.lkN) || 5, lkWait = () => +(S.cfg.lkW) || 10;
const SEC_N = [[3, '3 محاولات'], [5, '5 محاولات'], [10, '10 محاولات']], SEC_W = [[10, '10 ثوانٍ'], [30, '30 ثانية'], [60, 'دقيقة'], [300, '5 دقائق']];
function secEd(k) {
  if (!isAdmin()) return toast('للمدير فقط');
  const T = k == 'lkN' ? SEC_N : SEC_W, cur = k == 'lkN' ? lkTries() : lkWait();
  ask(k == 'lkN' ? 'المحاولات الخاطئة قبل الانتظار' : 'مدة الانتظار بعد الأخطاء', [{ k: 'd', l: k == 'lkN' ? 'عدد المحاولات' : 'مدة الانتظار', t: 'sel', o: T.map(x => x[1]), v: clnLbl(T, cur) }]).then(v => { const o = v && T.find(x => x[1] == v.d); if (o) upd(() => { S.cfg[k] = o[0]; logAct('حماية الدخول', (k == 'lkN' ? 'المحاولات: ' : 'الانتظار: ') + o[1]); }); });
}
VW.st_sec = () => {
  if (!isAdmin()) return { t: 'حماية الدخول', h: '<p class="m">للمدير فقط.</p>' };
  const R = (l, d, on, v) => `<div class="card row2"><div class="f1"><b>${l}</b><div class="m">${d}</div></div><button class="btn s sm" onclick="${on}">${v}</button></div>`;
  return {
    t: 'حماية الدخول',
    h: '<p class="m">تسري على شاشة الدخول والقفل السريع. العدّاد يبقى حتى لو أُغلق التطبيق وأُعيد فتحه.</p>'
      + R('المحاولات الخاطئة قبل الانتظار', 'ثم يُمنع الدخول مؤقتاً', "secEd('lkN')", clnLbl(SEC_N, lkTries()))
      + R('مدة الانتظار', 'قبل السماح بمحاولة جديدة', "secEd('lkW')", clnLbl(SEC_W, lkWait()))
      + `<div class="card"><div class="m">رمز المدير الجديد لا يقل عن ${ADMIN_PMIN} أرقام (رمز الموظف 4 على الأقل). رمز المدير الحالي إن كان أقصر يبقى يعمل حتى تغيّره من «المستخدمين». ورموز الموظفين يحددها المدير وحده وتتزامن.</div></div>`
  };
};
/* ---------- التسجيل في قائمة المزيد ---------- */
MORE.push(
  { g: 'dev', o: 15, l: 'ترتيب الرئيسية', d: 'ترتيب الأقسام في رئيسية هذا الجهاز', fn: "go('st_hm')" },
  { g: 'work', o: 5, l: 'رسالة المعلم', d: 'ملاحظة قصيرة تظهر في رئيسية الجميع وتنتهي تلقائياً', fn: 'msgEd()', ao: 1, n: () => msgActive() ? 'مفعّلة' : '' },
  { g: 'adm', o: 7, l: 'سجل النشاط', d: 'من حذف واسترجع وغيّر الأسعار والصلاحيات', fn: "go('st_log')", ao: 1, n: () => (S.log || []).length || '' },
  { g: 'adm', o: 8, l: 'التنظيف التلقائي', d: 'أرشفة الصيانات القديمة، مدة المحذوفات والسجل، وتقدير امتلاء الذاكرة', fn: "go('st_clean')", ao: 1, n: () => +S.cfg.rpAuto ? 'مفعّل' : '' },
  { g: 'adm', o: 9, l: 'حماية الدخول', d: 'عدد المحاولات الخاطئة ومدة الانتظار', fn: "go('st_sec')", ao: 1, n: () => lkTries() + ' / ' + lkWait() + ' ث' },
  { g: 'adm', o: 40, l: 'أجهزة المحل', d: 'آخر ظهور وإصدار كل هاتف، وما تفعله عند ضياع هاتف', fn: "go('st_dev')", ao: 1, n: () => (S.dev || []).length || '' }
);