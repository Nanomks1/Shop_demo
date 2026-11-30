/* ============================================================
   ctl.js — تحكم المدير: سجل النشاط، صلاحيات لكل موظف، الوضع المبسّط،
   إخفاء وترتيب الأقسام، حسابي، أجهزة المحل، رسالة المعلم.
   يُحمَّل بعد adminset.js وقبل app.js.
   ============================================================ */
const meU = () => S.users.find(u => u.name == S.me) || null;

/* ---------- سجل النشاط (للمدير فقط · آخر 60 يوماً · يتزامن مشفّراً) ---------- */
const LOGKEEP = 60 * 864e5, LOGMAX = 800;
const CCOLL = { rp: 'صيانة', debt: 'دين', req: 'طلب زبون', used: 'شراء مستعمل' };   // سجلات الزبائن: لا نكتب أسماءها في السجل
const logLbl = (coll, label) => CCOLL[coll] ? CCOLL[coll] + ' (سجل زبون)' : String(label || '');
function logAct(a, d) {
  try { const L = S.log = S.log || []; L.push({ id: uid(), t: Date.now(), by: S.me || '', a, d: String(d || '').slice(0, 120) }); } catch (e) { }
}
function logPrune() {
  try {
    const cut = Date.now() - LOGKEEP; let L = (S.log || []).filter(x => x && x.t > cut);
    if (L.length > LOGMAX) L = L.sort((a, b) => b.t - a.t).slice(0, LOGMAX);
    if (L.length != (S.log || []).length) S.log = L;
  } catch (e) { }
}
/* تغيير الأسعار: نكتشفه عند الحفظ بمقارنة الأسعار بآخر لقطة (لا نسجّل أثناء المزامنة) */
let PW = null;
const pwLbl = i => (i.sec == 'acc' && typeof acName == 'function') ? acName(i) : ([i.brand, i.name, i.cap].filter(Boolean).join(' ') || i.sec || '');
function pwMap() {
  const m = {};
  (S.items || []).forEach(i => { if (i && i.price) m['i' + i.id] = [String(i.price), pwLbl(i)]; });
  (S.gg || []).forEach(g => { if (g && g.price) m['g' + g.id] = [String(g.price), 'أنتي كاس ' + (g.models || []).slice(0, 2).join('، ')]; });
  (S.guide || []).forEach(g => { if (g && g.p) m['d' + g.id] = [String(g.p), 'تسعيرة ' + (g.m || '') + ' ' + (g.f || '')]; });
  return m;
}
function pwWatch() {
  try {
    const n = pwMap(), busy = typeof SYS != 'undefined' && SYS.busy;
    if (PW && !busy) { let c = 0; for (const k in n) { if (PW[k] && PW[k][0] != n[k][0] && c++ < 6) logAct('تغيير سعر', n[k][1] + ': ' + PW[k][0] + ' ← ' + n[k][0]); } }
    PW = n;
  } catch (e) { }
}
HK.save.push(pwWatch);
logPrune(); PW = pwMap();
VW.st_log = () => {
  if (!isAdmin()) return { t: 'سجل النشاط', h: '<p class="m">للمدير فقط.</p>' };
  const A = S.log || [], L = A.slice().sort((a, b) => b.t - a.t).slice(0, 150);
  return {
    t: 'سجل النشاط',
    h: `<p class="m">آخر 60 يوماً · ${A.length} عملية${A.length > 150 ? ' (يُعرض الأحدث 150)' : ''} · يسجّل الحذف والاسترجاع وتغيير الأسعار والمستخدمين والصلاحيات والاستعادة.</p>`
      + (L.map(x => `<div class="card"><div class="row2"><b>${esc(x.a)}</b><span class="m"><bdi>${fd(x.t)}</bdi></span></div><div class="m">${esc(x.by || '—')}${x.d ? ' · ' + esc(x.d) : ''}</div></div>`).join('') || emptyBox('لا توجد عمليات مسجلة بعد'))
  };
};

/* ---------- صلاحيات لكل مستخدم + وضع مبسّط + إخفاء أقسام ---------- */
const HKEYS = () => [...SECS.map(s => [s[0], s[1]]), ['rp', 'تبويب الصيانة'], ['rep', 'تبويب التقرير']];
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
  upd(() => { const a = (u.hs || []).slice(), j = a.indexOf(k); if (j < 0) a.push(k); else a.splice(j, 1); if (a.length) u.hs = a; else delete u.hs; logAct('إخفاء قسم', u.name + ': ' + k + (j < 0 ? ' ← مخفي' : ' ← ظاهر')); });
}
const homeLite = () => !!(meU() || {}).lite;
function navList() {
  const u = meU() || {}, a = u.hs || [];
  let L = NV.filter(n => !((n[0] == 'rp' || n[0] == 'rep') && a.includes(n[0])));
  if (u.lite) L = L.filter(n => n[0] == 'home' || n[0] == 'rep' || (n[0] == 'st' && isAdmin()));
  return L;
}
/* أقسام الرئيسية: المخفي من المدير لا يظهر، والمخفي والترتيب الشخصي لهذا الجهاز */
const hmLay = () => (S.cfg.hm || {})[S.me] || {};
function hmOrder() {
  const a = (meU() || {}).hs || [], o = hmLay().o || [];
  const ix = k => { const p = o.indexOf(k); return p < 0 ? 100 + SECS.findIndex(s => s[0] == k) : p; };
  return SECS.map(s => s[0]).filter(k => !a.includes(k)).sort((x, y) => ix(x) - ix(y));
}
const secsVis = () => { const h = hmLay().h || []; return hmOrder().filter(k => !h.includes(k)).map(k => SECS.find(s => s[0] == k)); };
const SRCHK = { usd: 'used', dbt: 'debt' };
function srchVis() { const a = [...((meU() || {}).hs || []), ...(hmLay().h || [])].map(k => SRCHK[k] || k); return SRCH.filter(p => !a.includes(p.k)); }
function hmSet(p) { upd(() => { S.cfg.hm = { ...(S.cfg.hm || {}) }; S.cfg.hm[S.me] = { ...(S.cfg.hm[S.me] || {}), ...p }; }); }
function hmMove(k, d) { const o = hmOrder(), i = o.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; hmSet({ o }); }
function hmTog(k) { const h = (hmLay().h || []).slice(), j = h.indexOf(k); if (j < 0) h.push(k); else h.splice(j, 1); hmSet({ h }); }
function hmReset() { upd(() => { if (S.cfg.hm) { S.cfg.hm = { ...S.cfg.hm }; delete S.cfg.hm[S.me]; } }); }
VW.st_hm = () => {
  const o = hmOrder(), h = hmLay().h || [];
  return {
    t: 'ترتيب الرئيسية',
    h: '<p class="m">يخص هذا الهاتف وهذا المستخدم فقط. الأقسام التي أخفاها المدير عنك لا تظهر هنا.</p>'
      + o.map((k, i) => { const off = h.includes(k); return `<div class="card row2"><div class="f1"><b style="${off ? 'opacity:.5' : ''}">${esc(SECS.find(s => s[0] == k)[1])}</b></div><button class="btn s sm" onclick="hmMove('${k}',-1)" ${i ? '' : 'disabled'}>↑</button><button class="btn s sm" onclick="hmMove('${k}',1)" ${i < o.length - 1 ? '' : 'disabled'}>↓</button><button class="btn s sm" onclick="hmTog('${k}')">${off ? 'إظهار' : 'إخفاء'}</button></div>`; }).join('')
      + '<button class="btn s" onclick="hmReset()">إعادة الترتيب الافتراضي</button>'
  };
};

/* ---------- حسابي ---------- */
VW.st_me = () => {
  const u = meU();
  if (!u) return { t: 'حسابي', h: '<p class="m">لا يوجد مستخدم محدد.</p>' };
  return {
    t: 'حسابي',
    h: `<div class="card"><div class="row2"><b>${esc(u.name)}</b><span class="m">${u.admin ? 'مدير' : 'موظف'}</span></div></div>`
      + (u.admin ? '<button class="btn" onclick="pinCh()">تغيير رمز المدير</button>' : `<button class="btn" onclick="meChPin()">${u.pin ? 'تغيير رمزي' : 'تعيين رمز لي'}</button>`)
      + '<button class="btn s" onclick="go(\'st_hm\')">ترتيب الرئيسية</button>'
  };
};
function meChPin() {
  const u = meU(); if (!u || u.admin) return;
  const F = []; if (u.pin) F.push({ k: 'c', l: 'رمزك الحالي', t: 'password' });
  F.push({ k: 'p', l: 'الرمز الجديد (4 أرقام على الأقل)', t: 'password' });
  ask('تغيير رمزي', F).then(v => {
    if (!v) return;
    if (u.pin && !hv(v.c || '', u.pin)) return toast('الرمز الحالي خاطئ');
    if (!v.p || v.p.length < 4) return toast('الرمز الجديد 4 أرقام على الأقل');
    upd(() => { const x = meU(); if (x && !x.admin) { x.pin = hs(v.p); logAct('تغيير رمز موظف', x.name); } });
    toast('تم تغيير رمزك');
  });
}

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
function devForget(id) { if (!isAdmin()) return toast('للمدير فقط'); upd(() => { S.dev = (S.dev || []).filter(x => x.id != id); }); }
VW.st_dev = () => {
  if (!isAdmin()) return { t: 'أجهزة المحل', h: '<p class="m">للمدير فقط.</p>' };
  const me = localStorage.getItem('shopDev'), cur = asAppVer(), n = Date.now();
  const L = (S.dev || []).slice().sort((a, b) => b.t - a.t);
  return {
    t: 'أجهزة المحل',
    h: '<p class="m">كل هاتف يظهر هنا بعد أن يزامن مرة. «غائب» يعني لم يزامن منذ 3 أيام، و«قديم» يعني إصداره أقدم من هذا الجهاز.</p>'
      + (L.map(d => { const old = n - d.t > DEVOLD, ver = d.v != cur; return `<div class="card row2"><div class="f1"><b>${esc(d.nm || 'جهاز')}${d.id == me ? ' (هذا الجهاز)' : ''}</b><div class="m">${esc(d.who || '—')} · <bdi>${fd(d.t)}</bdi> · ${esc(d.v || '')}${old ? ' · <b style="color:#dc2626">غائب</b>' : ''}${ver ? ' · <b style="color:#d97706">قديم</b>' : ''}</div></div>${d.id == me ? '' : `<button class="btn s sm" onclick="devForget('${d.id}')">نسيان</button>`}</div>`; }).join('') || emptyBox('لا توجد أجهزة مسجلة بعد: تظهر بعد أول مزامنة'))
      + '<h3>هاتف ضائع أو مسروق؟</h3><div class="card"><div class="m">1) غيّر كلمة سر حساب المحل في Supabase، فيطلب كل جهاز إعادة إدخالها وينقطع المفقود عن المزامنة.<br>2) غيّر رمز المدير من «حسابي».<br>3) إن كان رمز التشفير معروفاً لمن لا يجب أن يعرفه فأعد إعداد المزامنة برمز جديد على كل الأجهزة.</div></div>'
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
  return `<div class="card" style="border:1px solid var(--p);margin:8px 0"><div class="row2"><b>رسالة المعلم</b><button class="bkx" onclick="msgX('${m.id}')" aria-label="إغلاق">✕</button></div><div style="white-space:pre-wrap;margin-top:4px">${esc(m.tx)}</div></div>`;
}

/* ---------- التسجيل في قائمة المزيد ---------- */
MORE.push(
  { g: 'dev', o: 5, l: 'حسابي', d: 'تغيير رمزي الشخصي', fn: "go('st_me')", n: () => S.me || '' },
  { g: 'dev', o: 15, l: 'ترتيب الرئيسية', d: 'إخفاء الأقسام وترتيبها في رئيسية هذا الجهاز', fn: "go('st_hm')" },
  { g: 'work', o: 5, l: 'رسالة المعلم', d: 'ملاحظة قصيرة تظهر في رئيسية الجميع وتنتهي تلقائياً', fn: 'msgEd()', ao: 1, n: () => msgActive() ? 'مفعّلة' : '' },
  { g: 'adm', o: 7, l: 'سجل النشاط', d: 'من حذف واسترجع وغيّر الأسعار والصلاحيات (آخر 60 يوماً)', fn: "go('st_log')", ao: 1, n: () => (S.log || []).length || '' },
  { g: 'adm', o: 40, l: 'أجهزة المحل', d: 'آخر ظهور وإصدار كل هاتف، وما تفعله عند ضياع هاتف', fn: "go('st_dev')", ao: 1, n: () => (S.dev || []).length || '' }
);
