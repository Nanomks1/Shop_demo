/* ============================================================
   core.js — الأساس: الحالة، التخزين، الأمان، النوافذ، التنقل
   لا توجد شاشات هنا. بقية الملفات تسجّل نفسها عبر السجلات:
   VW (الشاشات) · HK (خطّافات الحفظ/الإغلاق) · HOME (أزرار الرئيسية)
   MORE (قائمة المزيد) · SRCH (مصادر البحث) · LM (حدود قابلة للتعديل)
   ============================================================ */
/* ---------- أدوات عامة ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const vib = (ms = 25) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };
/* أرقام عربية→لاتينية، وتطبيع أرقام الهاتف لواتساب (يقبل 0612…، +212…، 00212…، 612… ) */
const dg = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const waNum = t => { let d = dg(t).replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('2120')) return '212' + d.slice(4); if (d[0] == '0') return '212' + d.slice(1); if (d.length == 9 && /^[567]/.test(d)) return '212' + d; return d; };
const fd = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `\u200E${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const fdDate = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`; };
const fdTime = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())}`; };
const arCnt = (n, s1, s2, pl, acc) => { n = +n || 0; if (n === 0) return '0 ' + s1; if (n === 1) return '1 ' + s1; if (n === 2) return s2 || ('2 ' + pl); if (n >= 3 && n <= 10) return n + ' ' + pl; return n + ' ' + (acc || s1); };
const agoTxt = (t, pre = 'منذ ') => { if (!t) return ''; const d = Math.max(0, Math.floor((Date.now() - t) / 864e5)); return d === 0 ? 'اليوم' : d === 1 ? pre + 'يوم' : d === 2 ? pre + 'يومين' : pre + arCnt(d, 'يوم', 'يومين', 'أيام', 'يوماً'); };
/* شارة السعر المؤطرة (1500 DH) وكبسولة الذاكرة الموحدة (4 / 64 GB) للعرض في البطاقات */
function prBadge(p, emptyHtml = '') {
  const s = dg(p ?? '').trim();
  if (!s) return emptyHtml;
  const raw = s.replace(/\s*(?:درهم|د\.م|د|dh)\s*$/i, '').replace(/٫/g, '.').trim();
  const num = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw) ? raw.replace(/,/g, '') : raw.replace(',', '.');
  if (/^\d+(?:\.\d+)?$/.test(num)) return `<span class="pr-b">${esc(num)}<small>DH</small></span>`;
  return `<span class="pr-b wait">${esc(s)}</span>`;
}
function memBadge(ram, cap) {
  const r = dg(ram || '').replace(/\s*(?:gb|جيجا|جيغا)\s*/i, '').trim();
  const cRaw = dg(cap || '').trim(), hasTb = /tb|تيرا/i.test(cRaw);
  const c = cRaw.replace(/\s*(?:gb|جيجا|جيغا)\s*/i, '').trim();
  if (!r && !c) return '';
  const unit = hasTb ? '' : '<small>GB</small>';
  if (r && c) return `<span class="mem-b">${esc(r)}<span class="sep">/</span>${esc(c)}${unit}</span>`;
  return `<span class="mem-b">${esc(r || c)}${unit}</span>`;
}
/* الأيقونات */
const IC={home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',tool:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',sl:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',back:'<path d="M5 12h14M12 5l7 7-7 7"/>'};
Object.assign(IC,{lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 7v10M12 7v10M16 7v10"/>',mobile:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',box:'<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1.73-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1.73 1.73z"/><path d="M12 22V12M3.3 7l8.7 5 8.7-5"/>',plug:'<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/>',check:'<path d="M20 6 9 17l-5-5"/>',bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',tag:'<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',chat:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',send:'<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',cloud:'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>'});
Object.assign(IC,{search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'});
const ic = n => (typeof CI != 'undefined' && CI[n]) ? `<svg class="ic ci" viewBox="0 0 24 24" aria-hidden="true"${typeof CIH != 'undefined' && CIH[n] ? ` style="--hue:${CIH[n]}"` : ''}>${CI[n]}</svg>` : `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const I = n => ic(n).replace('class="ic', 'class="ic s');
/* ---------- أيقونات SVG إضافية حديثة (بدون إيموجي) ---------- */
Object.assign(IC, {
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.97 6.01 17.46 2 12 2z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  keyboard: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.001M10 8h.001M14 8h.001M18 8h.001M8 12h.001M12 12h.001M16 12h.001M7 16h10"/>',
  hash: '<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'
});
/* ---------- السجلات (تسجّل فيها الملفات الأخرى بدل تعديل بعضها) ---------- */
const VW = {};                                  // الشاشات: VW.name = () => ({t:'العنوان', h:'html', a:()=>{}})
const HK = { save: [], saved: [], hide: [], render: [] };   // save: قبل الحفظ · saved: بعده · hide: عند إغلاق النافذة
const HOME = { top: [], tools: [], after: [] }; // دوال تعيد html لأزرار الرئيسية
const MORE = [];                                // عناصر قائمة المزيد: {g, l, fn, n, o}
const SRCH = [];                                // مصادر البحث: {k, l, run(n) -> [html]}
const ST = { ver: 0, dirty: 0 };                // ver: يتغير مع كل حفظ (ذاكرة البحث) · dirty: يحتاج مزامنة
/* ---------- الثوابت ---------- */
const TG = { brand: 'الماركات', color: 'الألوان', cap: 'السعات', ram: 'RAM', kind: 'نوع الإكسسوار', conn: 'الموصل', tier: 'الفئات السعرية', glass: 'أنواع الزجاج', pw: 'القدرة (واط)', fault: 'أعطال الصيانة', rpchk: 'حالة الاستلام والأمانات' };
const PL = { del: 'الحذف', price: 'تعديل الأسعار', tags: 'إدارة الوسوم', fields: 'إدارة الحقول', trash: 'الاسترجاع من المحذوفات', stat: 'عرض الإحصائيات', rpDone: 'تعديل الصيانة المسلّمة (الأرشيف)', debt: 'إدارة الديون (دفعة وتعديل وتسجيل)', debtAdd: 'تسجيل دين جديد فقط (دون دفع أو تعديل)', usd: 'عرض بيانات البائعين في شراء المستعمل (CIN والهاتف والسعر والصور) وتصدير السجل' };
const DT = { g: '#16a34a', y: '#d97706', r: '#dc2626' }, TX = { g: 'متوفر', y: 'قارب على النفاد', r: 'نفد' };
const DL0 = { low: 1, gmin: 10, cl: 3, stale: 7, alk: 5 };
const LM = [
  ['low', 'هاتف: «قارب النفاد» عند عدد ≤ (الحد العام)'],
  ['gmin', 'أنتي كاس: «قارب النفاد» عند مجموع ≤ (الحد العام)'],
  ['cl', 'بوشيط: «قارب النفاد» عند مجموع ≤ (الحد العام)'],
  ['stale', 'الجولة: يُعتبر الصنف غير مؤكد بعد (أيام)']
];
/* ---------- البحث: توحيد الكتابة + قاموس المترادفات (مدمج + إضافات المدير S.cfg.al) ---------- */
const AL_BASE={'ايفون':'iphone','سامسونج':'samsung','سامسونغ':'samsung','شاومي':'xiaomi','ريدمي':'redmi','ريلمي':'realme','هواوي':'huawei','اوبو':'oppo','فيفو':'vivo','تكنو':'tecno','انفنكس':'infinix','انفينيكس':'infinix','ايتل':'itel','نوكيا':'nokia','بوكو':'poco','هونر':'honor','تايب سي':'typec','تايبسي':'typec','ميكرو':'micro','لايتننق':'lightning','لايتنينج':'lightning','باور بانك':'powerbank','باوربانك':'powerbank','كارت ميموري':'memorycard','ماكس':'max','برو':'pro','بلس':'plus','بلاس':'plus','الترا':'ultra','لايت':'lite','نوت':'note','سي':'c','اس':'s','تي':'t','اكس':'x','ايه':'a','جي':'g','كابل':'cable','كابلو':'cable','كابلات':'cable','câble':'cable','شاحن':'charger','شارجور':'charger','شارجر':'charger','شارجيور':'charger','chargeur':'charger','سماعة':'headset','سماعات':'headset','ecouteur':'headset','écouteur':'headset','اكوتور':'headset','ايربودز':'airpods','بوشيط':'pochette','بوشيت':'pochette','جراب':'pochette','انتي كاس':'glass','انتيكاس':'glass','زجاج':'glass','verre':'glass','فلاشة':'usb','افيشور':'شاشة','ميموار':'memorycard','باتري':'بطارية','تيربو':'charger','يو اس بي':'usb','جالاكسي':'galaxy','جلاكسي':'galaxy','لايتنينغ':'lightning'};
const nzRaw = s => String(s || '').toLowerCase().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[\u064B-\u0652\u0640]/g, '').replace(/ة/g, 'ه').replace(/گ/g, 'ك').replace(/ڤ/g, 'ف').replace(/پ/g, 'ب').replace(/چ/g, 'ج').replace(/[éèêë]/g, 'e').replace(/[àâä]/g, 'a').replace(/[ôö]/g, 'o').replace(/[îï]/g, 'i').replace(/[ùûü]/g, 'u').replace(/ç/g, 'c');
const AL_N = (() => { const o = {}; for (const k in AL_BASE) o[nzRaw(k)] = nzRaw(AL_BASE[k]); return o; })();   // القاموس الأساسي بعد التطبيع (ة/ه والحروف المشكّلة والدارجة)
let _alVer = -1, _alMap = AL_N, _alKeys = Object.keys(AL_N).sort((a, b) => b.length - a.length);
function nzDict() {
  if (_alVer === ST.ver) return;
  _alVer = ST.ver;
  const u = typeof S != 'undefined' && S && S.cfg && S.cfg.al;
  if (!u || !Object.keys(u).length) { _alMap = AL_N; }
  else {
    _alMap = { ...AL_N };
    for (const k in u) {
      const nk = nzRaw(k).trim(); if (!nk) continue;
      if (u[k] === '') delete _alMap[nk];
      else _alMap[nk] = nzRaw(u[k]).trim();
    }
  }
  _alKeys = Object.keys(_alMap).sort((a, b) => b.length - a.length);
}
const nz = s => { nzDict(); s = nzRaw(s); for (const k of _alKeys) s = s.split(k).join(_alMap[k]); return s.replace(/[\s\-_]/g, ''); };
const NZC = new WeakMap();   // ذاكرة مؤقتة خارج البيانات (لا تُحفظ ولا تُزامَن)
const nzOf = (o, fn) => { let c = NZC.get(o); if (!c || c.v !== ST.ver) { c = { v: ST.ver, s: nz(fn(o)) }; NZC.set(o, c); } return c.s; };
/* ---- بحث متعدد الكلمات: المترادفات المركّبة أولاً ثم كل كلمة على حدة وبأي ترتيب ---- */
const nzWords = q => { nzDict(); let s = nzRaw(q); for (const k of _alKeys) s = s.split(k).join(_alMap[k]); return s.split(/\s+/).map(w => w.replace(/[-_]/g, '')).filter(Boolean); };
const nzHit = (h, q, n) => { const w = nzWords(q); return w.length > 1 ? w.every(x => h.includes(x)) : h.includes(n != null ? n : nz(q)); };
/* ---------- الحالة ---------- */
const DEF = {
  me: '', users: [], pin: '',
  perm: { del: 'a', price: 'a', tags: 'a', fields: 'a', trash: 'a', stat: 'a', rpDone: 'a', debt: 'e' },
  cfg: { fs: 18, th: 'a:warm:ibm:lcd:0:100' },
  tags: {
    brand: ['Samsung', 'Xiaomi', 'Redmi', 'Realme', 'Oppo', 'Vivo', 'Tecno', 'Infinix', 'iPhone', 'Itel'],
    color: ['أسود', 'أبيض', 'أزرق', 'أحمر', 'أخضر', 'ذهبي', 'فضي', 'وردي'],
    cap: ['32GB', '64GB', '128GB', '256GB', '512GB'],
    ram: ['2GB', '3GB', '4GB', '6GB', '8GB', '12GB'],
    gender: ['رجالي', 'نسائي'],
    kind: ['كابل', 'شاحن', 'رأس شاحن', 'USB', 'كارت ميموري', 'سماعة', 'باور بانك'],
    conn: ['micro', 'type-c', 'lightning'],
    tier: ['10', '15', '20', '25', '30', '40', '50'],
    glass: ['عادي', 'Super Full Glue', 'Privacy'],
    pw: ['10W', '18W', '20W', '25W', '33W', '45W', '65W'],
    fault: ['تغيير شاشة', 'كونكتور الشحن', 'بطارية', 'مشكلة شبكة', 'سقط في الماء', 'صوت / مايك', 'سوفتوير', 'تغيير ظهر'],
    rpchk: ['شاشة مكسورة', 'مطفأ لا يشتغل', 'ترك شريحة SIM', 'ترك كارت ميموري', 'معه بوشيط', 'بدون غطاء', 'البصمة لا تعمل', 'بدون SIM']
  },
  items: [], rp: [], trash: [], req: [], gg: [], guide: [], ag: [], used: [], debt: [], tp: [], fields: [], log: [], dev: []
};
let LOAD_BAD = 0;   // 1 = ملف بيانات هذا الجهاز تالف عند الإقلاع (يوقف المزامنة ويعرض استعادة نسخة تلقائية)
function load(chk) {
  let o = {};
  try {
    o = JSON.parse(stRaw() || '{}');
    if (!o || typeof o != 'object' || Array.isArray(o)) { if (chk) LOAD_BAD = 1; o = {}; }
  } catch (e) { if (chk) LOAD_BAD = 1; o = {}; }
  const d = JSON.parse(JSON.stringify(DEF));
  return { ...d, ...o, tags: { ...d.tags, ...(o.tags || {}) }, perm: { ...d.perm, ...(o.perm || {}) }, cfg: { ...d.cfg, ...(o.cfg || {}) } };
}
let S = load(1);
ST.len = (stRaw() || '').length;   // حجم آخر نسخة محفوظة (حرفاً)
const shopName = () => (S && S.cfg && S.cfg.shop && String(S.cfg.shop).trim()) || 'المحل';
const offDays = () => (S && S.cfg && Array.isArray(S.cfg.offDays)) ? S.cfg.offDays : ((S && S.cfg && S.cfg.rc && Array.isArray(S.cfg.rc.nd)) ? S.cfg.rc.nd : []);
const isOffDay = (d = new Date()) => offDays().includes(d.getDay());
let V = { v: 'home' }, Q = '', QP = 0, SH = false, SHR = null, ARM = 0, TT, TTM = 6000, SH_PREV = null;
/* ---------- مخازن IndexedDB (الصور + النسخة التلقائية) ---------- */
function kvStore(db, store) {
  let p = null;
  const open = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open(db, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(store)) r.result.createObjectStore(store); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => { p = null; rej(r.error); };
  }));
  const run = (mode, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction(store, mode), q = fn(t.objectStore(store));
    t.oncomplete = () => res(q && q.result);
    t.onerror = t.onabort = () => rej(t.error);
  }));
  return {
    get: k => run('readonly', s => s.get(k)),
    put: (k, v) => run('readwrite', s => s.put(v, k)),
    del: k => run('readwrite', s => s.delete(k)),
    all: () => open().then(d => new Promise((res, rej) => {
      const o = {}, c = d.transaction(store, 'readonly').objectStore(store).openCursor();
      c.onsuccess = () => { const x = c.result; if (x) { o[x.key] = x.value; x.continue(); } else res(o); };
      c.onerror = () => rej(c.error);
    }))
  };
}
const MEDIA = kvStore('AzizShopMedia', 'imgs'), AUTOBK = kvStore('AzizShopAutoBackup', 'bk');
/* خزنة الصور: الصورة تعيش في IndexedDB، والسجل في الذاكرة وlocalStorage يحمل الوسم 'idb:المعرّف' فقط */
const IMG = {};
const putImg = (id, d) => { if (!id || !d) return; IMG[id] = d; MEDIA.put(id, d).catch(e => errLog('حفظ صورة: ' + (e && e.message || e))); };
const delImg = id => { if (!id || !(id in IMG)) return; delete IMG[id]; MEDIA.del(id).catch(e => errLog('حذف صورة: ' + (e && e.message || e))); };
function imgReplacer(k, v) {
  if (k === 'img' && this && this.id && (typeof this.st === 'string' || typeof this.dev === 'string')) {
    if (typeof v === 'string' && v.startsWith('data:image')) { putImg(this.id, v); this.img = 'idb:' + this.id; return this.img; }
    if (!v && IMG[this.id]) delImg(this.id);
  }
  return v;
}
function imgInit() {
  if (LOAD_BAD || !S.users.length) return;
  let moved = 0;
  [...(S.rp || []), ...(S.used || [])].forEach(r => {
    if (r && r.id && typeof r.img === 'string' && r.img.startsWith('data:image')) {
      putImg(r.id, r.img); r.img = 'idb:' + r.id; moved = 1;
    }
  });
  MEDIA.all().then(all => {
    if (LOAD_BAD || !S.users.length) return;
    const valid = new Set([
      ...(S.rp || []).map(r => r && r.id),
      ...(S.used || []).map(u => u && u.id),
      ...(S.trash || []).filter(t => t.coll == 'rp' || t.coll == 'used').map(t => t.obj && t.obj.id)
    ]);
    Object.keys(all).forEach(id => {
      if (!valid.has(id)) MEDIA.del(id).catch(() => {});
      else IMG[id] = all[id];
    });
    let ch = 0;
    [...(S.rp || []), ...(S.used || [])].forEach(r => {
      if (r && r.id && IMG[r.id]) {
        if (!r.img || r.img.startsWith('data:image')) r.img = 'idb:' + r.id;
        ch = 1;
      }
    });
    if (moved) save();
    const act = (document.activeElement || {}).tagName || '';
    if (ch && !SH && !/INPUT|TEXTAREA|SELECT/.test(act)) render();
  }).catch(e => errLog('قراءة الصور: ' + (e && e.message || e)));
}
/* ---------- الحفظ ---------- */
function save() {
  try {
    HK.save.forEach(f => { try { f(); } catch (e) { } });
    const busy = typeof SYS != 'undefined' && SYS.busy;
    if (!busy) try { const n0 = Date.now(); (S.trash || []).forEach(t => { if (t && !t.by && S.me && n0 - t.t < 6e4) t.by = S.me; }); } catch (e) { }
    const j = JSON.stringify(S, imgReplacer);
    stPut(j); ST.len = j.length;
    try { const th = String((S.cfg || {}).th || ''); if (localStorage.getItem('shopTh') !== th) localStorage.setItem('shopTh', th); } catch (e) { }   // مرآة الثيم لإقلاع بلا وميض
    ST.dirty = 1; ST.ver++;
    HK.saved.forEach(f => { try { f(); } catch (e) { } });
    stWarn(j.length);
  } catch (e) { ST.dirty = 1; ST.ver++; toast('الذاكرة ممتلئة: خذ نسخة احتياطية وأرشف الصيانات القديمة', null, 10000); }
}
/* تنبيه مرة في اليوم عند اقتراب ذاكرة المتصفح (نحو 5 ملايين حرف) من الامتلاء، دون أن يحجب زر «تراجع» */
function stWarn(n) {
  if (IDBW.on || n < 4e6) return;
  try {
    const t = $('ts'); if (t && !t.hidden) return;
    const d = new Date().toLocaleDateString('en-CA');
    if (localStorage.getItem('shopWarnSz') == d) return;
    localStorage.setItem('shopWarnSz', d);
    toast('المساحة ' + Math.round(n / 5e4) + '% من الحد: خذ نسخة احتياطية وأرشف الصيانات القديمة', null, 9000);
  } catch (e) { }
}
/* ---------- الأخطاء ---------- */
const errLog = m => { try { const a = JSON.parse(localStorage.getItem('shopErr') || '[]'); a.unshift(new Date().toLocaleString('ar-MA') + ' — ' + String(m).slice(0, 160)); localStorage.setItem('shopErr', JSON.stringify(a.slice(0, 8))); } catch (e) { } };
let ERT = 0;
const errUi = m => { errLog(m); if (Date.now() - ERT < 4000) return; ERT = Date.now(); toast(/quota|storage/i.test(m) ? 'المساحة ممتلئة: خذ نسخة احتياطية الآن' : 'حدث خطأ غير متوقع، بياناتك محفوظة'); };
addEventListener('error', e => errUi(e.message || e));
addEventListener('unhandledrejection', e => errUi((e.reason && e.reason.message) || e.reason));
/* ---------- الرموز السرية (SHA-256 مملّحة؛ القديمة تُقبل ثم تُحدَّث تلقائياً) ---------- */
const hsL=s=>{let h=5381;for(const c of String(s))h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
const SHK=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function sha256(m){const l=m.length,n=((l+9+63)>>6)<<6,b=new Uint8Array(n);b.set(m);b[l]=128;const dv=new DataView(b.buffer);dv.setUint32(n-8,Math.floor(l*8/4294967296));dv.setUint32(n-4,(l*8)>>>0);
let H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];const w=new Uint32Array(64);
for(let o=0;o<n;o+=64){for(let i=0;i<16;i++)w[i]=dv.getUint32(o+i*4);
for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3))+w[i-7]+(((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10)))|0}
let [a,bb,cc,d,e,f,g,h]=H;
for(let i=0;i<64;i++){const t1=(h+(((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7)))+((e&f)^(~e&g))+SHK[i]+w[i])|0,t2=((((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10)))+((a&bb)^(a&cc)^(bb&cc)))|0;h=g;g=f;f=e;e=(d+t1)|0;d=cc;cc=bb;bb=a;a=(t1+t2)|0}
H=[H[0]+a,H[1]+bb,H[2]+cc,H[3]+d,H[4]+e,H[5]+f,H[6]+g,H[7]+h].map(v=>v|0)}
const r=new Uint8Array(32),rv=new DataView(r.buffer);H.forEach((v,i)=>rv.setUint32(i*4,v>>>0));return r}
let _hc=null,_hr='';
const hs=s=>{s=String(s??'');if(s===_hc)return _hr;const E=new TextEncoder(),salt=E.encode('aziz-shop-pin-v2|');let m=sha256(E.encode('aziz-shop-pin-v2|'+s));
for(let i=0;i<3000;i++){const x=new Uint8Array(m.length+salt.length);x.set(m);x.set(salt,m.length);m=sha256(x)}
_hc=s;_hr='h2:'+Array.from(m,v=>v.toString(16).padStart(2,'0')).join('');return _hr};
/* hv: يتحقق من الرمز (جديد أو قديم، ويدعم الأرقام العربية احتياطاً) وإن كان قديماً يحدّثه إلى الجديد في كل مكان خُزّن فيه */
const hv=(p,st)=>{if(!st)return false;p=String(p??'');const ck=q=>{if(st===hs(q))return true;
if(st===hsL(q)){const n=hs(q);let ch=0;if(S.pin===st){S.pin=n;ch=1}if(S.cfg&&S.cfg.lk===st){S.cfg.lk=n;ch=1}(S.users||[]).forEach(u=>{if(u.pin===st){u.pin=n;ch=1}});if(ch)save();return true}return false};
return ck(p)||(dg(p)!==p&&ck(dg(p)))};
/* ---------- الصلاحيات ---------- */
const admOk = () => { try { return sessionStorage.getItem('admOk') == '1'; } catch (e) { return false; } };
const admSet = v => { try { v ? sessionStorage.setItem('admOk', '1') : sessionStorage.removeItem('admOk'); } catch (e) { } };
const isAdmin = () => !!(S.users.find(u => u.name == S.me) || {}).admin && (!S.pin || admOk());
const can = k => { if (isAdmin()) return true; const o = ((S.users.find(u => u.name == S.me) || {}).pm || {})[k]; return o == 1 ? true : o === 0 ? false : S.perm[k] == 'e'; };   // صلاحية خاصة بالمستخدم (pm) تغلب الإعداد العام
const needAdm = f => function (...a) {
  if (!isAdmin()) return toast('للمدير فقط');
  ask('تأكيد: رمز المدير', [{ k: 'p', l: 'الرمز', t: 'password' }], 'تأكيد').then(v => {
    if (!v) return;
    if (!askGate()) return;
    if (hv(v.p, S.pin)) { TRIES.askpin = null; if (typeof trSave == 'function') trSave(); f.apply(null, a); } else askFail();
  });
};
/* ---------- الإشعار ---------- */
function toast(msg, undo, ms) {
  const t = $('ts');
  t.innerHTML = `<span>${esc(msg)}</span>` + (undo ? '<button id="tu">تراجع</button>' : '');
  t.hidden = false; t.style.transform = ''; t.style.opacity = '';
  if (undo) $('tu').onclick = () => { undo(); save(); render(); t.hidden = true; };
  TTM = ms || 6000; clearTimeout(TT); TT = setTimeout(() => t.hidden = true, TTM);
}
/* سحب الإشعار (يمنى/يسرى/لأسفل) لإزالته + إيقاف المؤقت أثناء اللمس أو التركيز على «تراجع» */
(function () {
  const t = $('ts'); if (!t) return;
  let x0 = 0, y0 = 0, id = null, mv = 0, dx = 0, dy = 0;
  t.addEventListener('pointerdown', e => { clearTimeout(TT); x0 = e.clientX; y0 = e.clientY; id = e.pointerId; mv = 0; dx = dy = 0; });
  t.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0; dy = e.clientY - y0;
    if (!mv) { if (Math.hypot(dx, dy) < 8) return; mv = 1; try { t.setPointerCapture(id); } catch (_) { } }
    t.style.transform = `translate(${dx}px,${Math.max(0, dy)}px)`; t.style.opacity = Math.max(.25, 1 - Math.abs(dx) / 260);
  });
  const end = e => {
    if (e.pointerId !== id) return; id = null;
    if (!mv) { if (!t.hidden) TT = setTimeout(() => t.hidden = true, Math.min(TTM, 4000)); return; }
    if (Math.abs(dx) > 70 || dy > 40) { t.hidden = true; t.style.transform = ''; t.style.opacity = ''; }
    else { t.style.transform = ''; t.style.opacity = ''; TT = setTimeout(() => t.hidden = true, 4000); }
    setTimeout(() => mv = 0, 0);
  };
  t.addEventListener('pointerup', end); t.addEventListener('pointercancel', end);
  t.addEventListener('focusin', () => clearTimeout(TT));
  t.addEventListener('focusout', () => { if (!t.hidden) TT = setTimeout(() => t.hidden = true, 4000); });
  t.addEventListener('click', e => { if (mv) { e.stopPropagation(); e.preventDefault(); } }, true);
})();
/* ---------- التنقل وزر الرجوع ---------- */
function go(v, p) {
  const wasSh = SH;
  if (wasSh) {
    sugClose(); clearTimeout(DRT);
    const ov = $('ov'); if (ov) ov.hidden = true;
    SH = false; ovSyncInert();
    const r = SHR; SHR = null; SH_PREV = null;
    HK.hide.forEach(f => { try { f(); } catch (e) { } });
    if (r) r.res(null);
  }
  sugClose();
  if (V && V.v == 'tp' && typeof tpFlush == 'function') tpFlush();
  V = { v, ...p }; Q = ''; QP = 0;
  if (wasSh) history.replaceState({ V }, ''); else history.pushState({ V }, '');
  render(); scrollTo(0, 0);
}
addEventListener('popstate', e => {
  const s = e.state || {};
  if ($('lk') || $('lg')) { history.pushState({ V, sh: SH ? 1 : 0 }, ''); return; }   // شاشة القفل: الرجوع لا يغلق شيئاً تحتها
  if ($('colcam')) { if (typeof colCamStop == 'function') colCamStop(); history.pushState({ V, sh: SH ? 1 : 0 }, ''); return; }   // كاميرا اللون: الرجوع يغلقها وحدها
  if (SH && SHD && Date.now() - SHARM > 2500) {   // في النافذة كتابة: أول رجوع للتنبيه فقط
    SHARM = Date.now(); toast('اضغط رجوع مرة أخرى لإغلاق النافذة (ما كتبته محفوظ كمسودة)'); history.pushState({ V, sh: 1 }, ''); return;
  }
  if (SH) { hideSheet(); return; }
  if (s.root) {   // وصلنا لأسفل المكدّس: اضغط مرتين للخروج
    if (Date.now() - ARM < 2500) { if (V && V.v == 'tp' && typeof tpFlush == 'function') tpFlush(); history.back(); return; }
    ARM = Date.now(); toast('اضغط رجوع مرة أخرى للخروج'); history.pushState({ V: { v: 'home' } }, ''); return;
  }
  if (V && V.v == 'tp' && typeof tpFlush == 'function') tpFlush();
  V = s.V || { v: 'home' }; Q = ''; QP = 0; render();
});
function startHistory() { history.replaceState({ root: 1 }, ''); history.pushState({ V }, ''); }
/* ---------- النافذة السفلية وحجب الخلفية (inert) ---------- */
function ovSyncInert() {
  const lock = !!($('lk') || $('lg')), cam = !!$('colcam'), open = !!SH;
  [document.querySelector('header'), $('m'), $('nv'), $('fab')].forEach(el => { if (el) el.inert = lock || cam || open; });
  const ov = $('ov'); if (ov) ov.inert = lock || cam;
}
function sheetOpen(res) {
  SH_PREV = document.activeElement;
  SH = true; SHR = { res, val: null }; $('ov').hidden = false; ovSyncInert();
  history.pushState({ V, sh: 1 }, ''); SHD = 0; SHE = draftIsNew(draftFields()); draftRestore();
  requestAnimationFrame(() => { const sh = $('sh'); if (SH && sh && !sh.contains(document.activeElement)) sh.focus({ preventScroll: true }); });
}
function hideSheet() {
  HK.hide.forEach(f => { try { f(); } catch (e) { } });
  sugClose(); clearTimeout(DRT);
  $('ov').hidden = true; SH = false; ovSyncInert();
  const prev = SH_PREV; SH_PREV = null;
  const r = SHR; SHR = null; r && r.res(r.val);
  if (prev && prev.isConnected && prev.offsetParent !== null) { try { prev.focus({ preventScroll: true }); } catch (e) { } }
}
const finish = v => { if (!SHR) return; SHR.val = v; draftClear(); history.back(); };
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if ($('colcam') && typeof colCamStop == 'function') { colCamStop(); return; }
  if (SH && !$('lk') && !$('lg')) finish(null);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (typeof colCamStop == 'function') colCamStop();
  if (typeof stopInlineScan == 'function') stopInlineScan();
  if (typeof camStop == 'function') camStop();
  if (typeof usCamStop == 'function') usCamStop();
  if (typeof bcStop == 'function') bcStop();
  if ($('bcv') && SH && typeof finish == 'function') finish(null);
});
/* ---------- مسودة النافذة: ما كتبته لا يضيع إن أُغلقت النافذة بالخطأ أو انقطع التطبيق ---------- */
let SHD = 0, SHE = 0, SHARM = 0, DRT = 0;   // SHD: كُتب شيء · SHE: فُتحت كإدخال جديد · SHARM: تنبيه الرجوع
const DRK = 'shopDraft', DR_DEF = ['pcnt', 'cq', 'pa', 'rq', 'gd_f', 'r_war'];
const draftFields = () => [...($('sh') ? $('sh').querySelectorAll('input[id],textarea[id]') : [])].filter(e => !['hidden', 'password', 'file', 'checkbox', 'radio', 'button', 'range'].includes(e.type));
const draftIsNew = F => { const nf = F.filter(e => !DR_DEF.includes(e.id)); return nf.length > 0 && nf.every(e => !e.value); };
const draftKey = F => (V && V.v || '') + '|' + F.map(e => e.id).sort().join(',');
function draftSave() {
  if (!SH || !SHE) return;   // نحفظ مسودة نماذج الإدخال الجديد فقط، لا نماذج تعديل عنصر موجود
  const F = draftFields(), vals = {};
  F.forEach(e => { if (e.value) vals[e.id] = e.value; });
  try { if (Object.keys(vals).length) localStorage.setItem(DRK, JSON.stringify({ k: draftKey(F), t: Date.now(), v: vals })); else localStorage.removeItem(DRK); } catch (e) { }
}
function draftClear() { clearTimeout(DRT); SHD = 0; try { localStorage.removeItem(DRK); } catch (e) { } }
function draftReopen() { SHE = draftIsNew(draftFields()); SHD = 0; draftRestore(); }   // نموذج ظهر بعد خطوة «ابحث أولاً» داخل نافذة مفتوحة
function draftRestore() {
  try {
    const F = draftFields(); if (!F.length || !SHE) return;
    const d = JSON.parse(localStorage.getItem(DRK) || 'null');
    if (!d || d.k != draftKey(F) || Date.now() - d.t > 1800000) return;
    let n = 0;
    F.forEach(e => {
      if (d.v[e.id]) {
        e.value = d.v[e.id]; n++;
        try { e.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) { }
      }
    });
    if (n) { SHD = 1; SHE = 1; toast('استُعيد ما كتبته سابقاً في هذه النافذة'); }
  } catch (e) { }
}
document.addEventListener('input', e => {
  if (!SH || !e.target.closest || !e.target.closest('#sh')) return;
  SHD = 1; clearTimeout(DRT); DRT = setTimeout(draftSave, 400);
}, true);
/* ---------- اقتراحات داخل التطبيق (بدل قائمة المتصفح الأصلية): تظهر تحت الحقل بلون الثيم ولا تغطي لوحة المفاتيح ---------- */
const SUG = {};   // اسم المصدر ← دالة ترجع مصفوفة نصوص (يُستعمل في الحقل: data-sug="اسم")
function sugClose() { document.querySelectorAll('.sug').forEach(e => e.remove()); }
function sugShow(inp) {
  sugClose();
  const f = SUG[inp.dataset.sug]; if (!f) return;
  const q = inp.value.trim(), n = x => typeof nz == 'function' ? nz(x) : String(x).toLowerCase();
  let L = []; try { L = f(); } catch (e) { }
  L = [...new Set(L)].filter(x => x && x != q && (!q || n(x).includes(n(q)))).slice(0, 8);
  if (!L.length) return;
  const box = document.createElement('div'); box.className = 'sug';
  box.innerHTML = L.map(x => `<button type="button" tabindex="-1" class="sug-i">${esc(x)}</button>`).join('');
  box.addEventListener('mousedown', ev => ev.preventDefault());   // لا يفقد الحقل التركيز عند اللمس
  box.addEventListener('click', ev => {
    const b = ev.target.closest('.sug-i'); if (!b) return;
    inp.value = b.textContent; sugClose(); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus();
  });
  (inp.closest('label') || inp).after(box);
  box.scrollIntoView({ block: 'nearest' });
}
document.addEventListener('focusin', e => { const t = e.target; if (t.dataset && t.dataset.sug) { t.setAttribute('autocomplete', 'off'); sugShow(t); } });
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.sug && document.activeElement === t) sugShow(t); });
document.addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.sug) setTimeout(sugClose, 300); });
/* ---------- لوحة المفاتيح: النافذة السفلية تتبع المنطقة المرئية فلا تغطيها اللوحة ولا يحدث وميض ---------- */
(() => {
  const vv = window.visualViewport, r = document.documentElement, vk = navigator.virtualKeyboard;
  if (vk) {   // كروم/بريف على أندرويد: اللوحة تعلو الصفحة دون تغيير حجم النافذة، فلا تظهر خلفية التطبيق الأصلية (لون الوميض) وراءها
    try { vk.overlaysContent = true; } catch (e) { }
    const reveal = () => {   // إن غطّت اللوحة الحقل المركَّز نمرّره للأعلى
      const a = document.activeElement, h = vk.boundingRect.height;
      if (!h || !a || !a.matches || !a.matches('input,textarea,select')) return;
      if (a.getBoundingClientRect().bottom > innerHeight - h - 8) a.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    vk.addEventListener('geometrychange', () => { r.style.setProperty('--kb', Math.round(vk.boundingRect.height) + 'px'); setTimeout(reveal, 80); });
    document.addEventListener('focusin', () => setTimeout(reveal, 350));
    return;
  }
  if (!vv) return;
  const f = () => { r.style.setProperty('--vvh', vv.height + 'px'); r.style.setProperty('--vvt', vv.offsetTop + 'px'); };
  vv.addEventListener('resize', f); vv.addEventListener('scroll', f); f();
})();
/* ---------- قياس ارتفاع الترويسة والشريط السفلي تلقائياً عند تغيّر الحجم ---------- */
(() => {
  if (typeof ResizeObserver == 'undefined') return;
  const de = document.documentElement, up = () => {
    const hd = document.querySelector('header'), nv = $('nv');
    if (hd) de.style.setProperty('--hd-h', hd.offsetHeight + 'px');
    if (nv) de.style.setProperty('--nav-h', nv.offsetHeight + 'px');
  };
  const ro = new ResizeObserver(up);
  const hd = document.querySelector('header'), nv = $('nv');
  if (hd) ro.observe(hd); if (nv) ro.observe(nv);
  up();
})();
/* ---------- لوحة الأرقام (مع التبديل إلى لوحة الحروف) ---------- */
function pinPadHtml (id, ph = 'أدخل الرمز', onEnter = '') {
  return `<div class="pin-wrap" id="${id}_wrap"><input id="${id}" type="hidden" value="" autocomplete="off" ${onEnter ? `onkeydown="if(event.key==='Enter')${onEnter}"` : ''}><div id="${id}_pad"><div id="${id}_dots" class="pin-dots" data-ph="${esc(ph)}"><span class="pin-ph">${esc(ph)}</span></div><div class="pin-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" class="pkb" onclick="pkTap('${id}','${n}')">${n}</button>`).join('')}<button type="button" class="pkb fn" onclick="pkTap('${id}','C')">مسح</button><button type="button" class="pkb" onclick="pkTap('${id}','0')">0</button><button type="button" class="pkb fn" aria-label="حذف رقم" onclick="pkTap('${id}','B')">⌫</button></div></div><button type="button" id="${id}_sw" class="pin-sw" onclick="pkMode('${id}')">${I('keyboard')} الرمز فيه حروف؟ اضغط هنا للكتابة</button></div>`;
}
function pkTap(id, k) {
  const el = $(id); if (!el) return;
  if (k == 'C') el.value = '';
  else if (k == 'B') el.value = el.value.slice(0, -1);
  else if (el.value.length < 24) el.value += k;
  const d = $(id + '_dots');
  if (d) {
    const ph = d.getAttribute('data-ph') || 'أدخل الرمز';
    d.innerHTML = el.value.length ? Array(el.value.length).fill('<span class="pin-dot"></span>').join('') : `<span class="pin-ph">${esc(ph)}</span>`;
  }
}
function pkMode (id) {
  const el = $(id), pad = $(id + '_pad'), sw = $(id + '_sw'), d = $(id + '_dots');
  if (!el || !pad || !sw) return;
  const ph = (d && d.getAttribute('data-ph')) || 'أدخل الرمز';
  if (el.type === 'hidden') {
    pad.hidden = true; el.type = 'password'; el.placeholder = ph + ' (حروف وأرقام)'; el.style.marginBottom = '8px';
    sw.innerHTML = I('hash') + ' العودة للوحة الأرقام السريعة'; setTimeout(() => el.focus(), 50);
  } else {
    el.type = 'hidden'; pad.hidden = false; sw.innerHTML = I('keyboard') + ' الرمز فيه حروف؟ اضغط هنا للكتابة'; pkTap(id, '');
  }
}
/* ---------- نماذج الإدخال والتأكيد ---------- */
function ask(title, F, ok = 'حفظ', danger) {
  return new Promise(res => {
    $('sh').innerHTML = `<div class="bar"></div><h3>${esc(title)}</h3>` + F.map(f => f.t == 'password'
      ? `<label>${esc(f.l)}</label>${pinPadHtml('f_' + f.k, f.ph || 'أدخل الرمز', "document.getElementById('so').click()")}`
      : `<label>${esc(f.l)}` + (
        f.t == 'area' ? `<textarea id="f_${f.k}">${esc(f.v)}</textarea>`
          : f.t == 'sel' ? `<select id="f_${f.k}">${f.o.map(o => `<option ${o == f.v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
            : `<input id="f_${f.k}" type="${f.t || 'text'}" value="${esc(f.v)}">`) + '</label>').join('')
      + `<div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button><button class="btn ${danger ? 'd' : ''}" id="so">${esc(ok)}</button></div>`;
    sheetOpen(res);
    $('so').onclick = () => { const o = {}; F.forEach(f => o[f.k] = $('f_' + f.k).value); finish(o); };
    const i = $('sh').querySelector('input:not([type=hidden])');
    if (i && !i.value) setTimeout(() => i.focus(), 150);
  });
}
function sure(msg, ok = 'نعم', danger = true) {
  return new Promise(res => {
    $('sh').innerHTML = `<div class="bar"></div><h3>${esc(msg)}</h3><div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button><button class="btn ${danger ? 'd' : ''}" onclick="finish(1)">${esc(ok)}</button></div>`;
    sheetOpen(res);
  }).then(v => !!v);
}
/* ---------- التعديل مع التراجع والحذف والاسترجاع ---------- */
function upd(fn) { fn(); save(); render(); }
const snap = () => JSON.stringify({ items: S.items, req: S.req, tags: S.tags, cfg: S.cfg, gg: S.gg, guide: S.guide, ag: S.ag, debt: S.debt, tp: S.tp, fields: S.fields, used: (S.used || []).map(u => ({ ...u, img: u.img ? 1 : 0 })), rp: S.rp.map(r => ({ ...r, img: r.img ? 1 : 0 })) });
function commit(label, fn) {
  const b = snap(), trIds = new Set((S.trash || []).map(t => t.id)), im = Object.fromEntries([...S.rp, ...(S.used || [])].map(r => [r.id, [r.img, IMG[r.id]]]));
  fn(); save(); render();
  toast(label, () => {
    const o = JSON.parse(b);
    S.items = o.items; S.req = o.req; S.tags = o.tags; S.cfg = o.cfg || S.cfg; S.gg = o.gg; S.guide = o.guide; S.ag = o.ag; S.debt = o.debt || S.debt; S.tp = o.tp || S.tp; S.fields = o.fields || S.fields;
    S.trash = (S.trash || []).filter(t => trIds.has(t.id));   // لا تبقى نسخة محذوفة بعد التراجع
    const fixIm = r => {
      const m = im[r.id];
      if (m && m[1]) { if (IMG[r.id] !== m[1]) putImg(r.id, m[1]); }
      else if (IMG[r.id]) delImg(r.id);
      return { ...r, img: m && m[0] ? 'idb:' + r.id : '' };
    };
    S.used = (o.used || []).map(fixIm);
    S.rp = o.rp.map(fixIm);
    const keep = new Set([...S.rp.map(r => r.id), ...S.used.map(u => u.id), ...(S.trash || []).map(t => t.obj && t.obj.id)]);
    Object.keys(IMG).forEach(id => { if (!keep.has(id)) delImg(id); });
  });
}
function del(coll, id, label) {
  if (!can('del')) return toast('الحذف للمدير فقط');
  sure('حذف «' + label + '» ؟', 'حذف').then(y => {
    if (!y) return;
    const i = S[coll].findIndex(x => x.id == id); if (i < 0) return;
    const o = S[coll].splice(i, 1)[0], t = { id: uid(), coll, obj: o, label, t: Date.now(), by: S.me || '' };
    S.trash.push(t); logAct('حذف', logLbl(coll, label)); save(); render(); toast('تم الحذف', () => restore(t.id, 1));
  });
}
function restore(id, fromUndo) {
  if (!fromUndo && !can('trash')) return toast('الاسترجاع من المحذوفات للمدير فقط');
  const t = S.trash.find(x => x.id == id); if (!t) return;
  logAct(fromUndo ? 'تراجع عن حذف' : 'استرجاع', logLbl(t.coll, t.label));
  S.trash = S.trash.filter(x => x != t);
  if (t.coll == 'used' && t.obj && t.obj.repOf) {
    const it = S.items.find(x => x.id == t.obj.repOf);
    if (it && av(it) > 0) { it.cnt = Math.max(0, it.cnt - 1); if (typeof phSoldFix == 'function') phSoldFix(it); }
    else if (it) toast('أُعيد السجل لكن الهاتف المباع لم يعد في المخزون: راجع عدده');
  }
  if (t.coll == 'gg' && t.obj && t.obj._it) { const its = t.obj._it; delete t.obj._it; its.forEach(x => { if (!S.items.some(y => y.id == x.id)) S.items.push(x); }); }   // مجموعة الأنتي كاس تعود مع مخزونها
  if (t.coll == 'ag' && t.obj) {
    const its = t.obj._it; delete t.obj._it;
    if (its) its.forEach(x => { if (!S.items.some(y => y.id == x.id)) S.items.push(x); });
    if (t.obj._stub) { save(); render(); return; }
    S.ag = (S.ag || []).filter(x => x.id != t.obj.id);
  }
  if (t.coll == 'debt' && t.obj && t.obj.rp) {   // لا يُربط دينان بتذكرة صيانة واحدة
    const r = (S.rp || []).find(x => x.id == t.obj.rp);
    if (r && r.debt && r.debt != t.obj.id && (S.debt || []).some(x => x.id == r.debt)) { delete t.obj.rp; toast('أُعيد الدين دون ربطه: التذكرة مرتبطة بدين آخر'); }
    else if (r) r.debt = t.obj.id;
  }
  S[t.coll] = S[t.coll] || []; S[t.coll].push(t.obj); save(); render();
}
const row = (l, fn, sub) => `<button class="card row2 st-row" onclick="${fn}"><b class="st-lbl">${esc(l)}</b>${sub !== undefined && sub !== '' ? `<span class="m st-val">${esc(sub)}</span>` : ''}<span class="st-arr">${ic('back')}</span></button>`;
const swRow = (l, fn, on, sub) => `<button type="button" class="card row2 st-row" role="switch" aria-checked="${on ? 'true' : 'false'}" onclick="${fn}"><div class="f1"><b>${esc(l)}</b>${sub ? `<div class="m">${esc(sub)}</div>` : ''}</div><span class="sw-tog ${on ? 'on' : ''}"><i></i></span></button>`;
/* ---------- المظهر: 4 ثيمات متقنة + لون الثيم (8 ألوان + مخصص OKLCH) + الخط + تدريج الخط والعرض ---------- */
const TH_OLD = { a: 'b-a', l: 'b-l', d: 'b-d', g: 'g-l', v: 'v-d', w: 'o-l' }, FS_OLD = { 22: 20.5, 24: 21 }, DS_OLD = { 88: 90, 94: 95, 108: 107.5, 116: 110 };
const TH_L = ['warm', 'light'], TH_D = ['lcd', 'amoled'], TH_FNS = ['ibm', 'rubik', 'baloo', 'sys'];
const DS_VALS = [90, 92.5, 95, 97.5, 100, 102.5, 105, 107.5, 110];
const TH_ACS = ['v1', 'v2', 'v3', 'v4', 'c1', 'c2', 'c3', 'c4'];
const TH_AC_META = {
  v1: ['زمردي', '#0d7a5f', '#4cb08c'], v2: ['أزرق ملكي', '#1d5bd6', '#6096e8'],
  v3: ['بترولي', '#0b7285', '#4eb4c7'], v4: ['فحمي رسمي', '#1e293b', '#b0bccb'],
  c1: ['مريمي هادئ', '#2e6b56', '#5fa88c'], c2: ['فولاذي هادئ', '#345b87', '#6f9bd3'],
  c3: ['أردوازي', '#475569', '#8b9bb0'], c4: ['زيتوني هادئ', '#4a5d32', '#87a069']
};
const TH_DEF_HEX = { warm: '#0d7a5f', light: '#1d5bd6', lcd: '#5fa88c', amoled: '#6f9bd3' };
const thAcNorm = v => { const s = String(v || '').trim().toLowerCase(); return TH_ACS.includes(s) || /^#[0-9a-f]{6}$/.test(s) ? s : '0'; };
const thAcName = ac => !ac || ac == '0' ? '' : (TH_AC_META[ac] ? TH_AC_META[ac][0] : 'مخصص');
const thDark = c => { let dk = c.md == 'd'; if (c.md == 'a') { try { dk = matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { } } return dk; };
const thAcCurHex = c => {
  if (c.ac && c.ac.startsWith('#')) return c.ac;
  const dk = thDark(c);
  if (TH_AC_META[c.ac]) return TH_AC_META[c.ac][dk ? 2 : 1];
  return TH_DEF_HEX[dk ? c.dt : c.lt] || '#0d7a5f';
};
let _thAcC = { k: '', v: null };
function thOklch(hex, dark) {
  const key = hex + '|' + (dark ? 1 : 0);
  if (_thAcC.k === key && _thAcC.v) return _thAcC.v;
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lin = u => (u /= 255) <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
  const srgb = u => { u = Math.min(1, Math.max(0, u)); return Math.round(255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055)); };
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const mix = (fg, bg, a) => fg.map((v, i) => Math.round(v * a + bg[i] * (1 - a)));
  const hx = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  const rl = lin(rgb[0]), gl = lin(rgb[1]), bl = lin(rgb[2]);
  const l0 = Math.cbrt(0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl);
  const m0 = Math.cbrt(0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl);
  const s0 = Math.cbrt(0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl);
  const Lin = 0.2104542553 * l0 + 0.7936177850 * m0 - 0.0040720468 * s0;
  const Ain = 1.9779984951 * l0 - 2.4285922050 * m0 + 0.4505937099 * s0;
  const Bin = 0.0259040371 * l0 + 0.7827717662 * m0 - 0.8086757660 * s0;
  let C = Math.hypot(Ain, Bin), H = C < 0.005 ? 0 : (Math.atan2(Bin, Ain) * 180 / Math.PI + 360) % 360;
  if (C < 0.005) C = 0;
  const ok2lin = (L, c, h) => {
    const rd = h * Math.PI / 180, a = c * Math.cos(rd), b = c * Math.sin(rd);
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b, m_ = L - 0.1055613458 * a - 0.0638541728 * b, s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  };
  const fit = (L, cMax) => {
    if (cMax <= 0) return ok2lin(L, 0, 0).map(srgb);
    let lo = 0, hi = cMax, res = ok2lin(L, 0, H);
    for (let k = 0; k < 14; k++) {
      const mid = (lo + hi) / 2, o = ok2lin(L, mid, H);
      if (o[0] >= -1e-4 && o[0] <= 1.0001 && o[1] >= -1e-4 && o[1] <= 1.0001 && o[2] >= -1e-4 && o[2] <= 1.0001) { lo = mid; res = o; }
      else hi = mid;
    }
    return res.map(srgb);
  };
  let pRgb, ptRgb, onpHex, abStr;
  if (!dark) {
    const cT = C === 0 ? 0 : Math.min(C, 0.22);
    let Lp = Math.min(Math.max(Lin, 0.24), 0.65);
    pRgb = fit(Lp, cT);
    if (cr(lum(pRgb), 1) < 4.7) {
      let lo = 0.20, hi = Lp;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2, r = fit(m, cT); if (cr(lum(r), 1) >= 4.7) { lo = m; pRgb = r; } else hi = m; }
      Lp = lo;
    }
    const abBg = lum(mix(pRgb, [237, 232, 221], 0.13));
    let Lpt = Math.min(Lp, 0.50);
    ptRgb = fit(Lpt, cT);
    if (cr(lum(ptRgb), abBg) < 4.7) {
      let lo = 0.18, hi = Lpt;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2, r = fit(m, cT); if (cr(lum(r), abBg) >= 4.7) { lo = m; ptRgb = r; } else hi = m; }
    }
    onpHex = '#ffffff';
    abStr = `rgba(${pRgb[0]},${pRgb[1]},${pRgb[2]},.13)`;
  } else {
    const cD = C === 0 ? 0 : Math.min(C, 0.135);
    const onpRgb = C === 0 ? [15, 23, 42] : fit(0.20, Math.min(C, 0.025));
    const Lonp = lum(onpRgb), Lc = lum([27, 29, 31]);
    let Lp = Math.min(Math.max(Lin, 0.65), 0.78);
    pRgb = fit(Lp, cD);
    if (cr(lum(pRgb), Lonp) < 5.2 || cr(lum(pRgb), Lc) < 4.8) {
      let lo = Lp, hi = 0.88;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2, r = fit(m, cD); if (cr(lum(r), Lonp) >= 5.2 && cr(lum(r), Lc) >= 4.8) { hi = m; pRgb = r; } else lo = m; }
      Lp = hi;
    }
    const abBg = lum(mix(pRgb, [27, 29, 31], 0.16));
    let Lpt = Math.min(Lp + 0.09, 0.86);
    ptRgb = fit(Lpt, cD);
    if (cr(lum(ptRgb), abBg) < 5.2) {
      let lo = Lpt, hi = 0.93;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2, r = fit(m, cD); if (cr(lum(r), abBg) >= 5.2) { hi = m; ptRgb = r; } else lo = m; }
    }
    onpHex = hx(onpRgb);
    abStr = `rgba(${pRgb[0]},${pRgb[1]},${pRgb[2]},.16)`;
  }
  const out = { p: hx(pRgb), pt: hx(ptRgb), ab: abStr, onp: onpHex };
  _thAcC = { k: key, v: out };
  return out;
}
function thAcApply(de, ac, dark) {
  const norm = thAcNorm(ac), clr = () => ['--p', '--pt', '--ab', '--onp', '--ac-sw'].forEach(k => de.style.removeProperty(k));
  if (norm === '0') { delete de.dataset.ac; clr(); return; }
  if (!norm.startsWith('#')) { de.dataset.ac = norm; clr(); return; }
  delete de.dataset.ac;
  const v = thOklch(norm, dark);
  de.style.setProperty('--p', v.p);
  de.style.setProperty('--pt', v.pt);
  de.style.setProperty('--ab', v.ab);
  de.style.setProperty('--onp', v.onp);
  de.style.setProperty('--ac-sw', norm);
}
function thPvAc(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
  const de = document.documentElement;
  thAcApply(de, hex, thDark(thCfg()));
  const b = $('ac_cust_btn');
  if (b) { document.querySelectorAll('#m .ac-btn.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); }
}
function thCfg() {
  const raw = String(TH_OLD[S.cfg.th] || S.cfg.th || '');
  if (raw.includes(':')) {
    const [md, lt, fn, dt, rawAc, rawDs] = raw.split(':'), ds = DS_OLD[+rawDs] || +rawDs;
    return {
      md: ['a', 'l', 'd'].includes(md) ? md : 'a',
      lt: lt === 'light' ? 'light' : 'warm',
      fn: TH_FNS.includes(fn) ? fn : 'ibm',
      dt: dt === 'amoled' ? 'amoled' : 'lcd',
      ac: thAcNorm(rawAc),
      ds: DS_VALS.includes(ds) ? ds : 100
    };
  }
  const p = raw.split('-'), md = ['a', 'l', 'd'].includes(p[1]) ? p[1] : 'a';
  return { md, lt: 'warm', fn: 'ibm', dt: 'lcd', ac: '0', ds: 100 };
}
function thSet(patch) {
  const de = document.documentElement;
  de.classList.add('notrans');
  void de.offsetHeight;
  const c = { ...thCfg(), ...patch };
  c.ac = thAcNorm(c.ac);
  upd(() => { S.cfg.th = [c.md, c.lt, c.fn, c.dt, c.ac, c.ds].join(':'); });
  requestAnimationFrame(() => requestAnimationFrame(() => de.classList.remove('notrans')));
}
function thGet() {
  const c = thCfg();
  return [c.md == 'd' ? c.dt : c.lt, c.md];
}
function thApply(de) {
  const c = thCfg(), dark = thDark(c);
  const fs = FS_OLD[S.cfg.fs] || +S.cfg.fs || 18;
  const vis = fs * (c.ds / 100);
  de.dataset.md = dark ? 'd' : 'l';
  de.dataset.th = dark ? c.dt : c.lt;
  de.dataset.fn = c.fn;
  de.dataset.nc = S.cfg.nc === 0 ? '0' : '1';
  de.dataset.sic = S.cfg.sic === 0 ? '0' : '1';
  thAcApply(de, c.ac, dark);
  de.dataset.ics = 'float';
  de.dataset.ds = vis >= 19.8 ? 'lg' : vis <= 16.2 ? 'sm' : 'md';
  de.style.setProperty('--fs', fs + 'px');
  de.style.setProperty('--ds', (c.ds / 100).toFixed(3));
  try { const m = document.querySelector('meta[name=color-scheme]'); if (m) m.content = dark ? 'dark' : 'only light'; } catch (e) { }
}
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (thCfg().md == 'a') render(); }); } catch (e) { }
/* ---------- الرسم ---------- */
const NV = [['home', 'chome', 'الرئيسية'], ['rp', 'crepair', 'الصيانة'], ['rep', 'creport', 'التقرير'], ['st', 'cmore', 'المزيد']];
function render() {
  let r;
  try { r = (VW[V.v] || VW.home)(); }
  catch (e) { errUi((e && e.message) || e); r = { t: 'خطأ', h: '<div class="card"><b>تعذّر عرض هذه الشاشة</b><p class="m">بياناتك سليمة. ارجع للرئيسية وحاول مجدداً.</p><button class="btn s" onclick="go(\'home\')">العودة للرئيسية</button></div>' }; }
  const sn = shopName();
  document.title = r.t == sn ? sn : r.t + ' — ' + sn;
  $('ti').textContent = r.t;
  $('bk').hidden = V.v == 'home';
  $('srb').hidden = ['home', 'rp', 'gd', 'req', 'st', 'usd', 'dbt', 'jl'].includes(V.v) || String(r.t || '').length > 9;
  $('me').textContent = S.me;
  $('m').innerHTML = r.h;
  const nvh = (typeof navList == 'function' ? navList() : NV).map(([k, i, l]) => `<button class="${V.v.startsWith(k) ? 'on' : ''}" onclick="go('${k}')">${ic(i)}<span>${l}</span></button>`).join('');
  if ($('nv').dataset.h !== nvh) { $('nv').innerHTML = nvh; $('nv').dataset.h = nvh; }
  const de = document.documentElement;
  thApply(de);
  try { const m = document.querySelector('meta[name=theme-color]'); if (m) { const tc = getComputedStyle(de).getPropertyValue('--c').trim(); if (tc && m.content !== tc) m.content = tc; } } catch (e) { }
  r.a && r.a();
  HK.render.forEach(f => { try { f(); } catch (e) { } });   // بعد كل رسم (مثل الزر العائم)
}
$('ov').onclick = e => {
  if (e.target.id != 'ov') return;
  if (SHD && Date.now() - SHARM > 2500) {
    SHARM = Date.now();
    toast('اضغط مرة أخرى لإغلاق النافذة (ما كتبته محفوظ كمسودة)');
    return;
  }
  if (SHD) { history.back(); return; }
  finish(null);
};