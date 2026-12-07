/* ============================================================
   adminset.js — تحكمات المدير للعمل اليومي: هوية المحل وأيام العطلة،
   الجولة اليومية، قاموس البحث والمترادفات، قوالب رسائل الواتساب، والتشخيص.
   يُحمَّل بعد backup.js وقبل app.js.
   ============================================================ */
const AS_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AS_WA_DEF = {
  rp_ok: 'مرحباً {الزبون}، هاتفك {الجهاز} جاهز في المحل.{التكلفة}\n— {المحل}',
  rp_fail: 'مرحباً {الزبون}، للأسف تعذّر إصلاح هاتفك {الجهاز}. يمكنك استلامه من المحل.{التكلفة}\n— {المحل}',
  rp_ref: 'مرحباً {الزبون}، هاتفك {الجهاز} جاهز للاستلام بدون إصلاح.{التكلفة}\n— {المحل}',
  debt: 'السلام عليكم {الزبون}، نتمنى أن تكونوا بخير.\nتذكير ودي بخصوص الحساب: {التفاصيل}.\n— {المحل}',
  req: 'مرحباً، بخصوص طلبك ({الطلب}) فقد توفرت لدينا في {المحل}. مرحباً بك!'
};
const AS_WA_META = [
  ['rp_ok', 'صيانة: جاهز (تم الإصلاح)', ['الزبون', 'الجهاز', 'التكلفة', 'المحل'], { الزبون: 'أحمد', الجهاز: 'Samsung A15 (تذكرة #A104)', التكلفة: ' تكلفة الإصلاح: 200 درهم.' }],
  ['rp_fail', 'صيانة: تعذّر الإصلاح', ['الزبون', 'الجهاز', 'التكلفة', 'المحل'], { الزبون: 'أحمد', الجهاز: 'Samsung A15 (تذكرة #A104)', التكلفة: '' }],
  ['rp_ref', 'صيانة: رفض الإصلاح', ['الزبون', 'الجهاز', 'التكلفة', 'المحل'], { الزبون: 'أحمد', الجهاز: 'Samsung A15 (تذكرة #A104)', التكلفة: '' }],
  ['debt', 'تذكير الدين (الكريدي)', ['الزبون', 'التفاصيل', 'المحل'], { الزبون: 'كريم', التفاصيل: 'المبلغ المتبقي هو 150 درهم (تغيير شاشة)' }],
  ['req', 'توفر طلب زبون (سأل ولم نجد)', ['الطلب', 'المحل'], { الطلب: 'بوشيط Samsung A54' }]
];
function waMsg(key, vars) {
  const tpl = (S && S.cfg && S.cfg.wa && S.cfg.wa[key]) || AS_WA_DEF[key] || '';
  const all = { المحل: shopName(), ...(vars || {}) };
  return tpl.replace(/\{([^}]+)\}/g, (_, k) => all[k] != null ? String(all[k]) : '');
}
/* ---------- 1. هوية المحل وأيام العطلة الموحّدة ---------- */
function asShopEd() {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  ask('اسم المحل', [{ k: 'n', l: 'يظهر في عنوان التطبيق وتوقيع رسائل الواتساب', v: shopName() }]).then(v => {
    if (!v) return;
    const n = v.n.trim();
    upd(() => {
      if (!n || n == 'المحل') delete S.cfg.shop;
      else S.cfg.shop = n;
    });
  });
}
function asNcTog() {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  upd(() => { S.cfg.nc = S.cfg.nc === 0 ? 1 : 0; });
}
addEventListener('contextmenu', e => {
  if (S.cfg.nc === 0 || !e.target.closest) return;
  if (e.target.closest('input,textarea,select,a[href],[contenteditable]')) return;
  if (e.target.closest('button,.card,.tag,summary,[onclick]')) e.preventDefault();
});
function asOffTog(i) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  const cur = offDays().slice(), k = cur.indexOf(i);
  k < 0 ? cur.push(i) : cur.splice(k, 1);
  cur.sort((a, b) => a - b);
  upd(() => {
    S.cfg.offDays = cur;
    if (S.cfg.rc) S.cfg.rc.nd = cur.slice();
  });
}
VW.st_shop = () => {
  if (!isAdmin() && S.users.length) return NOADM;
  const od = offDays();
  return {
    t: 'هوية المحل وأيام العطلة',
    h: '<p class="m">تتزامن هذه الإعدادات تلقائياً على كل أجهزة المحل.</p>'
      + '<h3>اسم المحل</h3>'
      + row('الاسم الظاهر والتوقيع', 'asShopEd()', shopName())
      + '<h3>أيام العطلة الأسبوعية</h3>'
      + '<p class="m">في أيام العطلة يتوقف تذكير التقرير اليومي وتذكير التعبئة الصباحي تلقائياً.</p>'
      + `<div class="card"><div class="rp-chip-box">${AS_DAYS.map((n, i) => `<button type="button" class="tag ${od.includes(i) ? 'on' : ''}" onclick="asOffTog(${i})">${n}</button>`).join('')}</div>`
      + `<div class="m">${od.length ? 'أيام العطلة المختارة: <b>' + od.map(i => AS_DAYS[i]).join('، ') + '</b>' : 'لا توجد أيام عطلة محددة (التذكيرات تعمل كل الأيام)'}</div></div>`
      + '<h3>الضغط المطوّل</h3>'
      + swRow('منع قائمة النسخ واللصق على الأزرار والبطاقات', 'asNcTog()', S.cfg.nc !== 0, 'حقول الإدخال وأرقام الهواتف تبقى تسمح بالنسخ واللصق دائماً')
  };
};
/* ---------- 2. الجرد والجولة اليومية ---------- */
const AS_JR_SECS = [['phones', 'الهواتف'], ['glass', 'الأنتي كاس'], ['case', 'البوشيط'], ['acc', 'الإكسسوارات'], ['tp', 'التعبئة']];
const AS_JR_ALL = { e: 'متاح للجميع', a: 'للمدير فقط', o: 'مخفي' };
function asJrTog(k) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  upd(() => {
    S.cfg.jrx = { ...(S.cfg.jrx || {}) };
    S.cfg.jrx[k] = jlx(k) ? 0 : 1;
  });
}
function asJrAll() {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  const ord = ['e', 'a', 'o'], nx = ord[(ord.indexOf(jlx('all')) + 1) % ord.length];
  upd(() => { S.cfg.jrx = { ...(S.cfg.jrx || {}), all: nx }; });
}
function asJrSo() {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  upd(() => { S.cfg.jrx = { ...(S.cfg.jrx || {}), so: jlx('so') == 'n' ? 'o' : 'n' }; });
}
function asJrSec(s) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  if (s == 'tp') return typeof tpxTog == 'function' ? tpxTog('jl') : null;
  const hs = (jlx('hs') || []).slice(), idx = hs.indexOf(s);
  if (idx < 0) hs.push(s); else hs.splice(idx, 1);
  upd(() => { S.cfg.jrx = { ...(S.cfg.jrx || {}), hs }; });
}
VW.st_rnd = () => {
  if (!isAdmin() && S.users.length) return NOADM;
  const stl = typeof rnd == 'function' ? rnd(false).length : 0;
  return {
    t: 'الجرد والجولة اليومية',
    h: '<p class="m">تنبهك الجولة اليومية بالأصناف التي لم تُؤكَّد منذ المدة المحددة (متزامن لكل الأجهزة). البيع والإضافة خارج الجولة لا يُعدّان تأكيداً.</p>'
      + `<div class="card row2"><div class="f1"><b>الحالة الآن</b><div class="m">${stl ? arCnt(stl, 'صنف غير مؤكد', 'صنفان غير مؤكدين', 'أصناف غير مؤكدة', 'صنفاً غير مؤكد') : 'كل الأصناف مؤكدة حديثاً ✓'}</div></div><button class="btn sm" onclick="go('jl')">افتح الجرد</button></div>`
      + row('يُعتبر الصنف غير مؤكد بعد (أيام)', "limEd('stale')", lim('stale') + ' يوم')
      + row('حصة جولة اليوم (عدد الأصناف)', "limEd('jq')", lim('jq') ? lim('jq') + ' صنف' : 'بلا حد')
      + '<p class="m">الحصة: أقدم عدد من الأصناف غير المؤكدة تظهر في جولة اليوم، ويُؤجَّل الباقي لأيام قادمة حتى لا تظهر المئات دفعة واحدة. 0 = تظهر كلها.</p>'
      + '<h3>الأقسام المشمولة في تنبيه «غير مؤكد»</h3>'
      + '<p class="m">الأزرق = يظهر في تنبيهات «غير مؤكد». الأقسام المعطّلة تبقى متاحة متى أردت في «جرد شامل للقسم».</p>'
      + `<div class="card"><div class="rp-chip-box">${AS_JR_SECS.map(([s, l]) => `<button type="button" class="tag ${jlSecOn(s) ? 'on' : ''}" onclick="asJrSec('${s}')">${l}</button>`).join('')}</div></div>`
      + '<h3>سلوك الجرد والتأكيد</h3>'
      + swRow('استبعاد الموقوف شراؤها من تنبيه «غير مؤكد»', "asJrTog('ns')", !!jlx('ns'), 'تبقى ظاهرة في «جرد شامل للقسم»')
      + swRow('استبعاد الأصناف المنتهية (العدد 0) من تنبيه «غير مؤكد»', "asJrTog('nz')", !!jlx('nz'), 'المنتهي يظل في التقرير اليومي وفي «جرد شامل»')
      + swRow('تأكيد الصنف تلقائياً عند تعديل عدده (− / +) داخل الجرد', "asJrTog('ac')", !!jlx('ac'))
      + swRow('إبقاء الصف ظاهراً بعد تأكيده حتى الخروج من الشاشة', "asJrTog('kp')", !!jlx('kp'), 'عند الإيقاف يختفي الصف بمجرد تأكيده')
      + swRow('إظهار اسم من أكّد الصنف بجانب «مؤكد اليوم»', "asJrTog('cfb')", !!jlx('cfb'))
      + row('زر «تأكيد كل القائمة الظاهرة»', 'asJrAll()', AS_JR_ALL[jlx('all')] || AS_JR_ALL.e)
      + row('الترتيب الافتراضي في «جرد شامل للقسم»', 'asJrSo()', jlx('so') == 'n' ? 'حسب الماركة والاسم (كالرفوف)' : 'الأقدم تأكيداً أولاً')
  };
};
/* ---------- كاشف الأثمنة الفوري ---------- */
const AS_PRC_SECS = [['phones', 'الهواتف'], ['glass', 'الأنتي كاس'], ['case', 'البوشيط'], ['acc', 'الإكسسوارات'], ['gd', 'أسعار الإصلاح']];
function asPrcTog(k) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  upd(() => {
    S.cfg.prc = { ...(S.cfg.prc || {}) };
    S.cfg.prc[k] = jlPrc(k) ? 0 : 1;
  });
}
function asPrcSec(s) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  const hs = (jlPrc('hs') || []).slice(), idx = hs.indexOf(s);
  if (idx < 0) hs.push(s); else hs.splice(idx, 1);
  upd(() => { S.cfg.prc = { ...(S.cfg.prc || {}), hs }; });
}
VW.st_prc = () => (!isAdmin() && S.users.length) ? NOADM : ({
  t: 'كاشف الأثمنة الفوري',
  h: '<p class="m">بطاقة «ملخص الأثمنة والتوفر» التي تظهر أعلى البحث الرئيسي للمراجعة السريعة للأسعار والتوفر (متزامن لكل الأجهزة).</p>'
    + swRow('تفعيل كاشف الأثمنة الفوري وشريحة «الأثمنة» في البحث', "asPrcTog('on')", !!jlPrc('on'))
    + '<h3>الأقسام الظاهرة في كاشف الأثمنة</h3>'
    + '<p class="m">الأزرق = يظهر في البطاقة. الأقسام المخفية عن موظف معيّن تبقى مخفية عنه تلقائياً.</p>'
    + `<div class="card"><div class="rp-chip-box">${AS_PRC_SECS.map(([s, l]) => `<button type="button" class="tag ${jlPrcSecOn(s) ? 'on' : ''}" onclick="asPrcSec('${s}')">${l}</button>`).join('')}</div></div>`
    + '<h3>خيارات العرض</h3>'
    + swRow('استبعاد الأصناف المنتهية (العدد 0 / نفد) من البطاقة', "asPrcTog('nz')", !!jlPrc('nz'), 'عند التفعيل تظهر السلع المتوفرة فقط وأسعار الإصلاح')
});
/* ---------- الديون: حد التأخر وتاريخ الوعد ---------- */
VW.st_dbt = () => (!isAdmin() && S.users.length) ? NOADM : ({
  t: 'الديون',
  h: '<p class="m">يظهر عمر كل دين على بطاقته ويحمرّ عند التأخر (متزامن لكل الأجهزة). صلاحيات الديون (الدفعة والتعديل، وتسجيل دين جديد فقط) من إعدادات الصلاحيات.</p>'
    + row('يُعتبر الدين متأخراً بعد (أيام)', "limEd('dbo')", lim('dbo') + ' يوم')
    + swRow('تاريخ وعد بالسداد (اختياري)', 'asDbtPd()', dbtPd(), 'يظهر في بطاقة الدين ويحمرّ ويُعدّ متأخراً إذا فات')
    + swRow('عرض عمر الدين وآخر تذكير على البطاقة', "asTogCfg('dba')", S.cfg.dba !== 0)
    + row('الترتيب الافتراضي للديون المفتوحة', 'asDbtSo()', DBT_SO[S.cfg.dbs || 'n'].replace('ترتيب: ', ''))
    + swRow('حصر تذكير الديون بالواتساب بمن له صلاحية الديون', 'asDbtWaTog()', !!S.cfg.dbwa, 'عند التفعيل لا يظهر زر واتساب الديون لبقية الموظفين')
    + swRow('تنبيه قبل تكرار تذكير الواتساب خلال 24 ساعة', "asTogCfg('dbwt')", S.cfg.dbwt !== 0, 'يمنع إرسال تذكيرين للزبون في اليوم نفسه بالخطأ')
});
/* مفتاح إعداد عام: الافتراضي مفعّل، والصفر يوقفه */
function asTogCfg(k) { if (!isAdmin() && S.users.length) return toast('للمدير فقط'); upd(() => { S.cfg[k] = S.cfg[k] === 0 ? 1 : 0; }); }
function asDbtSo() { if (!isAdmin() && S.users.length) return toast('للمدير فقط'); upd(() => { S.cfg.dbs = { n: 'o', o: 'a', a: 'n' }[S.cfg.dbs || 'n']; }); }
function asDbtWaTog() { if (!isAdmin() && S.users.length) return toast('للمدير فقط'); upd(() => { S.cfg.dbwa = S.cfg.dbwa ? 0 : 1; }); }
function asReqDelTog() { if (!isAdmin() && S.users.length) return toast('للمدير فقط'); upd(() => { S.cfg.rqd = S.cfg.rqd ? 0 : 1; }); }
/* ---------- طلبات الزبائن ---------- */
VW.st_req = () => (!isAdmin() && S.users.length) ? NOADM : ({
  t: 'طلبات الزبائن',
  h: '<p class="m">تحكم في ظهور الطلبات في التقرير والتنبيهات (متزامن لكل الأجهزة).</p>'
    + row('إخفاء الطلب من التقرير بعد (أيام)', "limEd('rqh')", lim('rqh') ? lim('rqh') + ' يوم' : 'لا يُخفى')
    + swRow('إخفاء الطلبات التي أُبلغ أصحابها من التقرير', "asTogCfg('rqn')", S.cfg.rqn !== 0, 'تبقى في شاشة الطلبات وفي الإحصائيات')
    + swRow('تنبيه عند وصول سلعة مطلوبة', "asTogCfg('rqp')", S.cfg.rqp !== 0, 'نافذة تظهر عند إضافة سلعة تطابق طلباً')
    + swRow('تلميح «متوفرة أصلاً» أثناء كتابة الطلب', "asTogCfg('rqa')", S.cfg.rqa !== 0)
    + swRow('دمج الطلبات المتكررة بلا هاتف في بطاقة واحدة (×عدد)', "asTogCfg('rqm')", S.cfg.rqm !== 0, 'الطلب الذي له هاتف أو اسم يبقى مستقلاً ليُبلَّغ صاحبه')
    + swRow('حصر مسح الطلبات بمن له صلاحية الحذف فقط', 'asReqDelTog()', !!S.cfg.rqd, 'عند التفعيل يكتفي الباقون بزر «أُبلغ» دون مسح الطلب')
});
function asDbtPd() { if (!isAdmin() && S.users.length) return toast('للمدير فقط'); upd(() => { S.cfg.dbp = dbtPd() ? 0 : 1; }); }
/* ---------- 3. قاموس البحث والمترادفات ---------- */
let AS_DQ = '';
function asDictList() {
  const q = nzRaw(AS_DQ || '').trim(), ed = isAdmin() || !S.users.length;
  const custom = (S.cfg && S.cfg.al) || {}, cKeys = Object.keys(custom), custN = new Set(cKeys.map(k => nzRaw(k).trim()));
  const match = (k, v) => !q || nzRaw(k).includes(q) || nzRaw(v).includes(q);
  const cRows = cKeys.filter(k => match(k, custom[k])).map(k => {
    const v = custom[k], isOff = v === '', inBase = (nzRaw(k).trim() in AL_N);
    const badge = isOff ? '<span class="rp-badge bad">معطّل</span>' : inBase ? '<span class="rp-badge warn">معدّل</span>' : '<span class="rp-badge ok">مضاف</span>';
    return `<div class="dict-row"><div class="f1"><b><bdi>${esc(k)}</bdi></b> <span class="m">←</span> <bdi class="ltr">${isOff ? '—' : esc(v)}</bdi> ${badge}</div>`
      + (ed ? `<button class="btn s sm" onclick="asDictEd('${encodeURIComponent(k).replace(/'/g, '%27')}')">تعديل</button><button class="btn s sm del" onclick="asDictDel('${encodeURIComponent(k).replace(/'/g, '%27')}')">${inBase ? 'استرجاع' : 'حذف'}</button>` : '')
      + `</div>`;
  }).join('');
  const baseKeys = Object.keys(AL_BASE).filter(k => !custN.has(nzRaw(k).trim()) && match(k, AL_BASE[k]));
  const bRows = baseKeys.map(k => `<div class="dict-row"><div class="f1"><b><bdi>${esc(k)}</bdi></b> <span class="m">←</span> <bdi class="ltr">${esc(AL_BASE[k])}</bdi></div>`
    + (ed ? `<button class="btn s sm" onclick="asDictEd('${encodeURIComponent(k).replace(/'/g, '%27')}')">تعديل</button>` : '') + `</div>`).join('');
  return (cKeys.length ? `<h3>مترادفاتك المضافة والمعدّلة (${cKeys.length})</h3><div class="card rlist">${cRows || '<p class="m">لا توجد نتائج في إضافاتك</p>'}</div>` : '')
    + `<details class="card" ${q ? 'open' : ''}><summary><b>القاموس الأساسي المدمج</b> <span class="m">(${baseKeys.length} كلمة)</span></summary><div class="rlist" style="padding:4px 0 0">${bRows || '<p class="m">لا نتائج</p>'}</div></details>`;
}
function asDictF(q) {
  AS_DQ = q;
  const b = $('as_dl'); if (b) b.innerHTML = asDictList();
}
function asDictTest(q) {
  const b = $('as_dt'); if (!b) return;
  const t = String(q || '').trim(), w = t ? nzWords(t) : [];
  b.innerHTML = t ? `يفهمها البحث كـ: <b class="ltr">${esc(w.length > 1 ? w.join(' · ') : nz(t))}</b>` : 'اكتب أي كلمة بالدارجة أو العربية لترى كيف يوحّدها البحث فوراً.';
}
function asDictEd(encK) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  const oldK = encK ? decodeURIComponent(encK) : '', oldN = nzRaw(oldK).trim(), inBase = !!(oldK && (oldN in AL_N));
  const custom = (S.cfg && S.cfg.al) || {};
  const curV = oldK ? (oldK in custom ? custom[oldK] : (oldN in custom ? custom[oldN] : AL_N[oldN] || AL_BASE[oldK] || '')) : '';
  const F = [
    { k: 'k', l: 'الكلمة التي قد يكتبها الموظف (دارجة / عربي / فرنسي)', v: oldK },
    { k: 'v', l: 'الكلمة المقابلة الموحّدة (مثال: glass أو headset أو samsung)' + (inBase ? ' — اتركها فارغة لتعطيل المترادف' : ''), v: curV }
  ];
  ask(oldK ? 'تعديل مترادف' : 'إضافة مترادف للبحث', F).then(v => {
    if (!v) return;
    const nk = nzRaw(v.k).trim(), nv = nzRaw(v.v).trim();
    if (nk.length < 2) return toast('اكتب كلمة من حرفين على الأقل');
    if (!nv && !(nk in AL_N)) return toast('اكتب الكلمة المقابلة');
    upd(() => {
      S.cfg.al = { ...(S.cfg.al || {}) };
      if (oldK && oldK != nk) delete S.cfg.al[oldK];
      if ((nk in AL_N) && nv === AL_N[nk]) delete S.cfg.al[nk];
      else S.cfg.al[nk] = nv;
      if (!Object.keys(S.cfg.al).length) delete S.cfg.al;
    });
  });
}
function asDictDel(encK) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  const k = decodeURIComponent(encK);
  upd(() => {
    if (!S.cfg.al) return;
    delete S.cfg.al[k];
    if (!Object.keys(S.cfg.al).length) delete S.cfg.al;
  });
}
function asDictReset() {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  sure('إرجاع قاموس البحث إلى الكلمات الافتراضية فقط؟', 'إرجاع').then(y => {
    if (y) upd(() => { delete S.cfg.al; });
  });
}
VW.st_dict = () => {
  if (!isAdmin() && S.users.length) return NOADM;
  const ed = isAdmin() || !S.users.length, hasC = !!(S.cfg.al && Object.keys(S.cfg.al).length);
  return {
    t: 'قاموس البحث والمترادفات',
    h: '<p class="m">يساعد البحث على فهم الكلمات بالدارجة والعربية والفرنسية والإنجليزية (مثلاً: «گلاس» ← «glass»، «كيت» ← «headset»). يتزامن لكل الأجهزة.</p>'
      + (ed ? '<button class="btn" onclick="asDictEd(\'\')">+ إضافة مترادف جديد</button>' : '<p class="m">التعديل للمدير فقط.</p>')
      + '<div class="card"><label style="margin-top:0">تجربة فورية للبحث</label><input placeholder="جرّب: افيشور ايفون 13 أو شارجور تايب سي..." oninput="asDictTest(this.value)"><div id="as_dt" class="m" style="margin-top:6px">اكتب أي كلمة بالدارجة أو العربية لترى كيف يوحّدها البحث فوراً.</div></div>'
      + `<input placeholder="ابحث داخل القاموس..." value="${esc(AS_DQ)}" oninput="asDictF(this.value)">`
      + `<div id="as_dl">${asDictList()}</div>`
      + (ed && hasC ? '<button class="btn s" style="margin-top:10px" onclick="asDictReset()">إرجاع القاموس الافتراضي</button>' : '')
  };
};
/* ---------- 4. قوالب رسائل الواتساب ---------- */
function asWaIns(tag) {
  const el = $('wa_txt'); if (!el) return;
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, s) + tag + el.value.slice(e);
  el.focus();
  try { el.setSelectionRange(s + tag.length, s + tag.length); } catch (x) { }
}
function asWaEd(key) {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  const meta = AS_WA_META.find(x => x[0] == key); if (!meta) return;
  const cur = (S.cfg.wa && S.cfg.wa[key]) || AS_WA_DEF[key];
  $('sh').innerHTML = `<div class="bar"></div><h3>${esc(meta[1])}</h3>`
    + '<p class="m">اضغط على أي متغير لإدراجه في الرسالة (يُستبدل تلقائياً عند الإرسال):</p>'
    + `<div class="wa-vars">${meta[2].map(v => `<button type="button" class="tag" onclick="asWaIns('{${v}}')">{${esc(v)}}</button>`).join('')}</div>`
    + `<label>نص الرسالة<textarea id="wa_txt" rows="5">${esc(cur)}</textarea></label>`
    + `<div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button><button class="btn s" onclick="finish('__DEF__')">الافتراضي</button><button class="btn" onclick="finish($('wa_txt').value.trim())">حفظ</button></div>`;
  sheetOpen(v => {
    if (v === null) return;
    upd(() => {
      S.cfg.wa = { ...(S.cfg.wa || {}) };
      if (!v || v === '__DEF__' || v === AS_WA_DEF[key]) delete S.cfg.wa[key];
      else S.cfg.wa[key] = v;
      if (!Object.keys(S.cfg.wa).length) delete S.cfg.wa;
    });
  });
}
function asWaReset() {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  sure('إرجاع كل رسائل الواتساب للنصوص الافتراضية؟', 'إرجاع').then(y => {
    if (y) upd(() => { delete S.cfg.wa; });
  });
}
VW.st_wa = () => {
  if (!isAdmin() && S.users.length) return NOADM;
  const ed = isAdmin() || !S.users.length, custom = (S.cfg && S.cfg.wa) || {};
  return {
    t: 'قوالب رسائل الواتساب',
    h: '<p class="m">تخصيص نصوص رسائل الواتساب اليدوية (الصيانة، الديون، وطلبات الزبائن). اضغط على أي رسالة لتعديلها.</p>'
      + AS_WA_META.map(([k, title, , sample]) => `<div class="card ${ed ? 'rp-click' : ''}" ${ed ? `onclick="asWaEd('${k}')"` : ''}><div class="row2"><b>${esc(title)}</b>${custom[k] ? '<span class="rp-badge ok">مخصّص</span>' : '<span class="m">افتراضي</span>'}</div><div class="wa-pv">${esc(waMsg(k, sample))}</div></div>`).join('')
      + (ed && Object.keys(custom).length ? '<button class="btn s" onclick="asWaReset()">إرجاع كل الرسائل للافتراضي</button>' : '')
  };
};
/* ---------- 5. حالة النظام والتشخيص ---------- */
function asAppVer() {
  try {
    const lk = document.querySelector('link[href*="style.css?v="]');
    const m = lk && lk.getAttribute('href').match(/\?v=(\d+)/);
    return m ? 'v' + m[1] : 'v3';
  } catch (e) { return 'v3'; }
}
function asDiagText() {
  const n = ST.len, p = stPct(n);
  const er = JSON.parse(localStorage.getItem('shopErr') || '[]');
  const sy = typeof syCfg == 'function' && syCfg().on ? (SYM[SYS.st] || SYS.st) : 'متوقفة';
  return [
    'تقرير تشخيص التطبيق (بدون بيانات زبائن)',
    'الإصدار: ' + asAppVer(),
    'التخزين: ' + p + '% (' + (n / 1e6).toFixed(2) + 'M' + (IDBW.on ? '' : ' / 5M') + ')',
    'خزنة الصور: ' + Object.keys(IMG).length,
    'المزامنة: ' + sy,
    'السجلات: هواتف ' + ph().length + ' | زجاج ' + (S.gg || []).length + ' | بوشيط ' + S.items.filter(i => i.sec == 'case').length + ' | إكسسوارات ' + S.items.filter(i => i.sec == 'acc').length + ' | صيانة ' + (S.rp || []).length + ' | ديون ' + (S.debt || []).length + ' | مستعمل ' + (S.used || []).length + ' | سلة ' + (S.trash || []).length,
    'الأخطاء (' + er.length + '):',
    ...(er.length ? er : ['لا توجد أخطاء مسجلة'])
  ].join('\n');
}
function asDiagCopy() {
  if (!navigator.clipboard || !navigator.clipboard.writeText) return toast('النسخ التلقائي غير مدعوم في هذا المتصفح');
  navigator.clipboard.writeText(asDiagText()).then(() => toast('تم نسخ تقرير التشخيص (خالي من بيانات الزبائن)')).catch(() => toast('تعذّر النسخ'));
}
function asDiagClear() {
  if (!isAdmin() && S.users.length) return toast('للمدير فقط');
  try { localStorage.removeItem('shopErr'); } catch (e) { }
  render(); toast('تم مسح سجل الأخطاء');
}
VW.st_diag = () => {
  if (!isAdmin() && S.users.length) return NOADM;
  const n = ST.len, p = stPct(n);
  const er = JSON.parse(localStorage.getItem('shopErr') || '[]');
  const sy = typeof syCfg == 'function' && syCfg().on ? (SYM[SYS.st] || SYS.st) : 'متوقفة';
  const sh = typeof syHealth == 'function' ? syHealth() : {};
  const syx = sh.on ? `<div class="row2" style="margin-top:6px"><b>آخر مزامنة ناجحة</b><span class="m"><bdi>${sh.ok ? fd(sh.ok) : '—'}</bdi></span></div>` + (SYS.st == 'err' && SYS.msg ? `<div class="m" style="margin-top:6px;color:#dc2626">${esc(SYS.msg)}</div>` : '') : '';
  const cnts = [
    ['الهواتف', ph().length], ['مجموعات الزجاج', (S.gg || []).length],
    ['البوشيط', S.items.filter(i => i.sec == 'case').length], ['الإكسسوارات', S.items.filter(i => i.sec == 'acc').length],
    ['الصيانة', (S.rp || []).length], ['الديون', (S.debt || []).length],
    ['المستعمل', (S.used || []).length], ['الطلبات', (S.req || []).length], ['التعبئة', (S.tp || []).length]
  ];
  return {
    t: 'حالة النظام والتشخيص',
    h: `<div class="card"><div class="row2"><b>الإصدار الحالي</b><span class="tk-b">${esc(asAppVer())}</span></div><div class="row2" style="margin-top:6px"><b>المزامنة</b><span class="m">${esc(sy)}</span></div>${syx}<div class="row2" style="margin-top:6px"><b>آخر نسخة خارجية</b><span class="m"><bdi>${S.cfg.lb ? fd(S.cfg.lb) : 'لم تُحفظ بعد'}</bdi></span></div></div>`
      + `<h3>المساحة والصور</h3><div class="card"><div class="row2"><b>الذاكرة المحلية: ${p}%</b><span class="m">${(n / 1e6).toFixed(2)} ${IDBW.on ? 'مليون حرف' : 'من 5 مليون حرف'}</span></div><div class="meter"><div style="width:${Math.min(100, p)}%;background:${p > 70 ? '#dc2626' : 'var(--p)'}"></div></div><div class="m" style="margin-top:8px">صور الصيانة والمستعمل في خزنة IndexedDB: <b>${Object.keys(IMG).length}</b> (لا تستهلك من حد الـ 5 ميجابايت).</div></div>`
      + stFillCard() + `<h3>ملخص السجلات</h3><div class="jl-sum-grid">${cnts.map(([l, c]) => `<div class="jl-sum-pill"><b>${c}</b><small>${l}</small></div>`).join('')}</div>`
      + `<h3>سجل آخر الأخطاء (${er.length})</h3><div class="card">${er.length ? er.map(x => `<div class="m" style="margin:4px 0">• ${esc(x)}</div>`).join('') : '<div class="m">لا توجد أخطاء مسجلة — التطبيق يعمل بسلاسة ✓</div>'}</div>`
      + `<div class="pair-grid"><button class="btn" onclick="asDiagCopy()">نسخ تقرير التشخيص</button>${er.length && (isAdmin() || !S.users.length) ? '<button class="btn s del" onclick="asDiagClear()">مسح السجل</button>' : ''}</div>`
  };
};
/* ---------- التسجيل في قائمة المزيد ---------- */
MORE.push(
  { g: 'work', o: 10, ao: 1, l: 'هوية المحل وأيام العطلة', d: 'اسم المحل وتوقيعه، وأيام العطلة الموحّدة للتقرير والتعبئة', fn: "go('st_shop')", n: () => shopName() },
  { g: 'work', o: 30, ao: 1, l: 'الجرد والجولة اليومية', d: 'مدة التنبيه، الأقسام المشمولة، وسلوك التأكيد والترتيب', fn: "go('st_rnd')", n: () => lim('stale') + ' يوم' },
  { g: 'work', o: 35, ao: 1, l: 'الديون', d: 'حد التأخر وتاريخ الوعد بالسداد', fn: "go('st_dbt')", n: () => lim('dbo') + ' يوم' },
  { g: 'work', o: 36, ao: 1, l: 'طلبات الزبائن', d: 'مدة ظهورها في التقرير، التنبيهات، ودمج المتكرر', fn: "go('st_req')", n: () => (S.req || []).filter(rqLive).length + ' بانتظار الإبلاغ' },
  { g: 'work', o: 40, ao: 1, adv: 1, l: 'قاموس البحث والمترادفات', d: 'إضافة وتعديل كلمات الدارجة والعربية والفرنسية لفهم البحث', fn: "go('st_dict')", n: () => (S.cfg.al && Object.keys(S.cfg.al).length) ? '+' + Object.keys(S.cfg.al).length : '' },
  { g: 'work', o: 42, ao: 1, adv: 1, l: 'كاشف الأثمنة الفوري', d: 'تفعيل بطاقة الأثمنة أعلى البحث، الأقسام الظاهرة، واستبعاد المنتهي', fn: "go('st_prc')", n: () => jlPrc('on') ? 'مفعّل' : 'متوقف' },
  { g: 'work', o: 50, ao: 1, adv: 1, l: 'قوالب رسائل الواتساب', d: 'تخصيص رسائل الجاهزية وتذكير الدين وتوفر طلب الزبون', fn: "go('st_wa')" },
  { g: 'adm', o: 50, ao: 1, adv: 1, loc: 1, l: 'حالة النظام والتشخيص', d: 'المساحة، خزنة الصور، الإصدار، وسجل الأخطاء', fn: "go('st_diag')", n: () => (typeof syHealth == 'function' && syHealth().bad ? '⚠ ' : '') + asAppVer() }
);