/* ============================================================
   extra.js — الديون · الإحصائيات (+ أدوات مشتركة: xn / xTel / xCustLookup)
   يُحمَّل بعد used.js وقبل home.js. يسجّل نفسه في VW/HOME/MORE/SRCH.
   البيانات: S.debt (الديون) — تُزامَن وتُشفَّر مع بيانات الزبائن. شراء المستعمل انتقل إلى used.js.
   ============================================================ */
Object.assign(IC, {
  wallet: '<path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 9v9M17 5v13"/>',
  idcard: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4M14 14h4M5 16c.6-1.2 1.7-2 3-2s2.4.8 3 2"/>'
});
/* قراءة المبالغ: الفاصلة عشرية («12,5» = 12.5) إلا فاصل الآلاف («1,500» = 1500)، مع تقريب لخانتين */
const xn = s => {
  let t = dg(s || '').replace(/[٬\s]/g, '').replace(/٫/g, '.');
  t = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  return Math.round((parseFloat(t.replace(/[^\d.]/g, '')) || 0) * 100) / 100;
};
const dbtNumStr = s => {
  let t = dg(s ?? '').replace(/\s*(?:درهم|د\.م|dh)\s*/gi, '').replace(/[٬\s]/g, '').replace(/٫/g, '.').trim();
  if (!t) return '';
  t = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  return /^\d+(?:\.\d+)?$/.test(t) ? String(Math.round(parseFloat(t) * 100) / 100) : '';
};
const xTel = t => {
  if (!t) return '';
  const d = dg(t).replace(/[^\d+]/g, '');
  return `<a href="tel:${esc(d || t)}" class="rp-tel" onclick="event.stopPropagation()"><bdi>${esc(t)}</bdi>${I('phone')}</a>`;
};
/* إكمال اسم الزبون من رقم هاتفه فقط (في المستعمل والديون) */
function xCustLookup(nameId, telId, fromName) {
  const nEl = $(nameId), tEl = $(telId); if (!nEl || !tEl) return;
  const nv = nEl.value.trim(), tv = tEl.value.trim(), ph8 = waNum(tv).slice(-8);
  const all = [...(S.rp || []), ...(S.debt || []), ...(S.used || [])];
  if (!fromName && ph8.length >= 8 && !nv) {
    const f = all.filter(x => x.tel && x.name && waNum(x.tel).slice(-8) === ph8).pop();
    if (f) nEl.value = f.name;
  }
}
/* ---------- الديون (دفعات مرئية، عمر وتأخر، تذكير مسجَّل، نافذة تفاصيل) ---------- */
const dRem = d => Math.max(0, Math.round((xn(d.amt) - (d.pays || []).reduce((a, p) => a + xn(p[1]), 0)) * 100) / 100);
/* تسجيل دين جديد: من له صلاحية «إدارة الديون» أو صلاحية «تسجيل دين جديد فقط» */
const canDebtAdd = () => can('debtAdd') || can('debt');
const dbtCanWa = () => !S.cfg.dbwa || can('debt');
const dbtDay = t => { const d = new Date(t || Date.now()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dbtAge = d => Math.max(0, Math.floor((Date.now() - (d.at || Date.now())) / 864e5));
const dbtAgeTxt = n => n < 1 ? 'اليوم' : n == 1 ? 'منذ يوم' : n == 2 ? 'منذ يومين' : n <= 10 ? 'منذ ' + n + ' أيام' : 'منذ ' + n + ' يوماً';
const dbtPd = () => S.cfg.dbp !== 0;   // إظهار تاريخ الوعد بالسداد (إعداد للمدير)
const dbtPromLate = d => !!(dbtPd() && d.pd && d.pd < dbtDay());
const dbtLate = d => !d.paid && (dbtAge(d) >= lim('dbo') || dbtPromLate(d));
const dbtWaTxt = d => { const w = (d.wa || []).slice(-1)[0]; return w ? 'ذُكِّر ' + dbtAgeTxt(Math.floor((Date.now() - w[0]) / 864e5)) : ''; };
window.dbtCustOpen = function (tel, name) {
  const ph = waNum(tel), nm = nz(name || ''), multi = /\S+\s+\S+/.test(String(name || '').trim());
  return (S.debt || []).filter(d => {
    if (d.paid || dRem(d) <= 0) return false;
    const dph = waNum(d.tel);
    if (ph.length >= 8 && dph.length >= 8) return ph.slice(-8) === dph.slice(-8);
    return multi && nz(d.name) === nm;   // بالاسم وحده: الاسم الكامل (كلمتان فأكثر) فقط
  });
};
function dbtSameCust(d) { return dbtCustOpen(d.tel, d.name); }
function dbtForm(rec, title) {
  const F = [
    { k: 'name', l: 'اسم الزبون', v: rec.name || '' },
    { k: 'tel', l: 'الهاتف (مهم للتذكير بالواتساب)', t: 'tel', v: rec.tel || '' },
    { k: 'amt', l: 'المبلغ', t: 'tel', v: rec.amt || '' },
    { k: 'why', l: 'السبب', t: 'area', v: rec.why || '' }
  ];
  if (dbtPd()) F.splice(3, 0, { k: 'pd', l: 'تاريخ وعد بالسداد (اختياري)', t: 'date', v: rec.pd || '' });
  const p = ask(title || 'دين جديد', F);
  if (typeof rpDatalists == 'function' && $('sh')) {
    $('sh').insertAdjacentHTML('beforeend', rpDatalists());
    const nEl = $('f_name'), tEl = $('f_tel'), aEl = $('f_amt');
    if (nEl) nEl.setAttribute('autocomplete', 'off');
    if (tEl) { tEl.oninput = () => xCustLookup('f_name', 'f_tel', 0); }
    if (aEl) aEl.setAttribute('inputmode', 'decimal');
  }
  return p;
}
const dbtClean = v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x || '').trim()]));
const dbtBad = v => {
  if (!v.name) return 'اكتب اسم الزبون';
  const num = dbtNumStr(v.amt);
  if (!num || !(parseFloat(num) > 0)) return 'اكتب المبلغ رقماً صحيحاً أكبر من صفر';
  if (v.tel && waNum(v.tel).length < 8) return 'رقم الهاتف غير صالح (8 أرقام على الأقل)';
  return '';
};
async function dbtSave(rec, v) {
  if (!v) return;
  v = dbtClean(v);
  const bad = dbtBad(v);
  if (bad) { toast(bad); await new Promise(r => setTimeout(r, 240)); return dbtSave(rec, await dbtForm({ ...rec, ...v })); }
  const amt = dbtNumStr(v.amt);
  if (rec.rp) {
    const r = S.rp.find(x => x.id == rec.rp);
    if (r && r.debt && S.debt.some(x => x.id == r.debt)) return toast('تم تسجيل دين لهذه التذكرة مسبقاً من جهاز آخر');
  }
  const o = { id: uid(), ...v, amt, pays: [], by: S.me, at: Date.now(), ...(rec.rp ? { rp: rec.rp } : {}) };
  if (!o.pd) delete o.pd;
  S.debt.push(o);
  if (rec.rp) { const r = S.rp.find(x => x.id == rec.rp); if (r) r.debt = o.id; }
  save(); render();
  toast('تم تسجيل الدين', () => {
    S.debt = S.debt.filter(x => x.id != o.id);
    if (rec.rp) { const r = S.rp.find(x => x.id == rec.rp); if (r && r.debt == o.id) delete r.debt; }
  });
}
const dbtAdd = () => !canDebtAdd() ? toast('تسجيل الديون للمدير فقط') : dbtForm({}).then(v => dbtSave({}, v));
function dbtMore(id) {
  if (!canDebtAdd()) return toast('تسجيل الديون للمدير فقط');
  const d = S.debt.find(x => x.id == id); if (!d) return;
  const rec = { name: d.name, tel: d.tel || '' }; dbtForm(rec).then(v => dbtSave(rec, v));
}
async function dbtEd(id) {
  if (!can('debt')) return toast('تعديل الدين للمدير فقط');
  const d0 = S.debt.find(x => x.id == id); if (!d0) return;
  let v = await dbtForm({ name: d0.name, tel: d0.tel || '', amt: d0.amt, why: d0.why || '', pd: d0.pd || '' }, 'تعديل الدين');
  while (v) {
    v = dbtClean(v);
    const bad = dbtBad(v); if (!bad) break;
    toast(bad); await new Promise(r => setTimeout(r, 240)); v = await dbtForm(v, 'تعديل الدين');
  }
  if (!v) return;
  const d = S.debt.find(x => x.id == id);
  if (!d) return toast('حُذف هذا الدين من جهاز آخر');
  const b = JSON.stringify(d);
  d.name = v.name; d.tel = v.tel; d.amt = dbtNumStr(v.amt); d.why = v.why;
  if (dbtPd()) { if (v.pd) d.pd = v.pd; else delete d.pd; }
  if (dRem(d) <= 0) { if (!d.paid) d.paid = Date.now(); } else delete d.paid;
  save(); render();
  toast('تم تعديل الدين', () => { const cur = S.debt.find(x => x.id == id); if (cur) { Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, JSON.parse(b)); } });
}
function dbtFromRp(id) {
  if (!canDebtAdd()) return toast('تسجيل الديون للمدير فقط');
  const r = S.rp.find(x => x.id == id); if (!r) return;
  if (r.debt && (S.debt || []).some(x => x.id == r.debt)) return toast('تم تسجيل دين لهذه التذكرة مسبقاً');
  const rest = Math.max(0, Math.round((xn(r.cap) - xn(r.dep) - xn(r.paid)) * 100) / 100);
  const rec = { name: r.name, tel: r.tel, amt: rest ? String(rest) : '', why: 'باقي إصلاح ' + (r.dev || '') + (r.tk ? ' #' + r.tk : ''), rp: r.id };
  dbtForm(rec).then(v => dbtSave(rec, v));
}
const dbtRp = r => {
  if (r.st != 'dn') return '';
  const ld = (S.debt || []).find(x => (r.debt && x.id == r.debt) || x.rp == r.id);
  if (ld) {
    const rem = dRem(ld), done = ld.paid || rem <= 0;
    return `<div class="${done ? 'rp-ok-txt' : 'rs'} dbt-line rp-click" onclick="event.stopPropagation();dbtOpen('${ld.id}')">${I('wallet')} ${done ? 'سُدِّد باقي الإصلاح' : 'سُجّل الباقي كدين (' + rem + ' درهم)'}</div>`;
  }
  return canDebtAdd() && r.res == 'ok' && xn(r.cap) > (xn(r.dep) + xn(r.paid)) ? `<div class="sub"><button class="btn s sm" onclick="dbtFromRp('${r.id}')">${I('wallet')} تسجيل الباقي كدين</button></div>` : '';
};
function dbtPay(id) {
  if (!can('debt')) return toast('إدارة الديون للمدير فقط');
  const d0 = S.debt.find(x => x.id == id); if (!d0) return;
  const rem0 = dRem(d0);
  const p = ask('دفعة من ' + d0.name, [{ k: 'a', l: 'المبلغ المدفوع (الباقي ' + rem0 + ')', t: 'tel', v: String(rem0) }], 'تسجيل');
  if ($('f_a')) $('f_a').setAttribute('inputmode', 'decimal');
  p.then(v => {
    if (!v) return;
    const ns = dbtNumStr(v.a), a = ns ? parseFloat(ns) : 0;
    if (!(a > 0)) return toast('اكتب مبلغاً صحيحاً أكبر من صفر');
    const apply = () => {
      const d = S.debt.find(x => x.id == id); if (!d) return toast('حُذف هذا الدين من جهاز آخر');
      const rem = dRem(d);
      if (rem <= 0) return toast('تم تسديد هذا الدين بالفعل');
      const pay = Math.min(a, rem), b = JSON.stringify(d);
      d.pays = [...(d.pays || []), [Date.now(), pay, S.me]];
      if (dRem(d) <= 0) d.paid = Date.now();
      save(); render();
      toast(dRem(d) <= 0 ? 'سُدِّد الدين كاملاً' : 'بقي ' + dRem(d), () => { const cur = S.debt.find(x => x.id == id); if (cur) { Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, JSON.parse(b)); } });
    };
    const dCheck = S.debt.find(x => x.id == id);
    const remCheck = dCheck ? dRem(dCheck) : rem0;
    if (dCheck && remCheck > 0 && a > remCheck) {
      setTimeout(() => sure('المبلغ ' + a + ' أكبر من الباقي ' + remCheck + '. سيُسجَّل ' + remCheck + ' درهم فقط ويُغلق الدين. هل تريد المتابعة؟', 'نعم، سجّل الباقي', false).then(y => { if (y) apply(); }), 260);
      return;
    }
    apply();
  });
}
function dbtPayAll(id) {
  if (!can('debt')) return toast('إدارة الديون للمدير فقط');
  const d0 = S.debt.find(x => x.id == id); if (!d0) return;
  const list0 = dbtSameCust(d0).sort((a, b) => a.at - b.at);
  const tot0 = Math.round(list0.reduce((s, x) => s + dRem(x), 0) * 100) / 100;
  const p = ask('تسديد من إجمالي ديون ' + d0.name, [{ k: 'a', l: 'المبلغ المدفوع (الإجمالي ' + tot0 + ' درهم)', t: 'tel', v: String(tot0) }], 'تسجيل');
  if ($('f_a')) $('f_a').setAttribute('inputmode', 'decimal');
  p.then(v => {
    if (!v) return;
    const ns = dbtNumStr(v.a), a = ns ? parseFloat(ns) : 0;
    if (!(a > 0)) return toast('اكتب مبلغاً صحيحاً أكبر من صفر');
    const apply = () => {
      const dLive = S.debt.find(x => x.id == id); if (!dLive) return toast('حُذف هذا الدين من جهاز آخر');
      const list = dbtSameCust(dLive).sort((x, y) => x.at - y.at);
      const tot = Math.round(list.reduce((s, x) => s + dRem(x), 0) * 100) / 100;
      if (!list.length || tot <= 0) return toast('تم تسديد الديون بالفعل');
      let left = Math.min(a, tot);
      const snaps = list.map(x => [x.id, JSON.stringify(x)]);
      list.forEach(d => {
        if (left <= 0) return;
        const r = dRem(d), pay = Math.min(r, left);
        if (pay > 0) {
          d.pays = [...(d.pays || []), [Date.now(), pay, S.me]];
          if (dRem(d) <= 0) d.paid = Date.now();
          left = Math.round((left - pay) * 100) / 100;
        }
      });
      save(); render();
      toast('تم خصم الدفعة من ديون الزبون', () => {
        snaps.forEach(([xid, js]) => {
          const cur = S.debt.find(x => x.id == xid);
          if (cur) { Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, JSON.parse(js)); }
        });
      });
    };
    if (a > tot0) {
      setTimeout(() => sure('المبلغ ' + a + ' أكبر من إجمالي الديون ' + tot0 + '. سيُسجَّل ' + tot0 + ' درهم فقط وتُغلق الديون. هل تريد المتابعة؟', 'نعم، سجّل الإجمالي', false).then(y => { if (y) apply(); }), 260);
      return;
    }
    apply();
  });
}
function dbtPayDel(id, k) {
  if (!isAdmin()) return toast('حذف الدفعة للمدير فقط');
  const d0 = S.debt.find(x => x.id == id), p0 = d0 && (d0.pays || [])[k]; if (!p0) return;
  sure('حذف دفعة ' + xn(p0[1]) + ' درهم (' + fd(p0[0]) + ') من دين ' + d0.name + '؟', 'حذف الدفعة', true).then(y => {
    if (!y) return;
    const d = S.debt.find(x => x.id == id), p = d && (d.pays || [])[k];
    if (!d || !p) return toast('تغيّر السجل أو حُذف من جهاز آخر');
    const b = JSON.stringify(d);
    d.pays = d.pays.filter((_, i) => i != k);
    if (dRem(d) > 0) delete d.paid;
    if (typeof logAct == 'function') logAct('حذف دفعة دين', logLbl('debt', '') + ': ' + xn(p[1]) + ' درهم');
    save(); render();
    toast('حُذفت الدفعة', () => { const cur = S.debt.find(x => x.id == id); if (cur) { Object.keys(cur).forEach(x => delete cur[x]); Object.assign(cur, JSON.parse(b)); } });
    setTimeout(() => dbtOpen(id), 260);
  });
}
function dbtWA(id) {
  if (!dbtCanWa()) return toast('تذكير الديون بالواتساب للمصرّح لهم فقط');
  const d0 = S.debt.find(x => x.id == id); if (!d0) return;
  const sendNow = tel => {
    const d = S.debt.find(x => x.id == id); if (!d) return;
    const ph = waNum(tel); if (ph.length < 8) return toast('رقم الهاتف غير صالح');
    const all = dbtSameCust(d), tot = Math.round(all.reduce((s, x) => s + dRem(x), 0) * 100) / 100, rem = dRem(d);
    const details = all.length > 1
      ? `إجمالي المبلغ المتبقي هو ${tot} درهم (${all.map(x => dRem(x) + ' درهم: ' + (x.why || 'دين')).join(' + ')})`
      : `المبلغ المتبقي هو ${rem} درهم${d.why ? ' (' + d.why + ')' : ''}`;
    const msg = typeof waMsg == 'function'
      ? waMsg('debt', { الزبون: d.name, التفاصيل: details })
      : `السلام عليكم ${d.name}، نتمنى أن تكونوا بخير.\nتذكير ودي بخصوص الحساب: ${details}.\n— ${shopName()}`;
    d.wa = [...(d.wa || []), [Date.now(), S.me]].slice(-10);   // سجل التذكيرات (الوقت والموظف)
    save(); render();
    if (typeof stFlush == 'function') stFlush();
    location.href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(msg);
  };
  const proceedTel = () => {
    const d = S.debt.find(x => x.id == id); if (!d) return;
    if (waNum(d.tel).length >= 8) return sendNow(d.tel);
    const keep = can('debt');
    ask('رقم هاتف ' + d.name, [{ k: 't', l: keep ? 'أدخل رقم الهاتف لإرسال التذكير وحفظه' : 'أدخل رقم الهاتف لإرسال التذكير (لن يُحفظ)', t: 'tel', v: d.tel || '' }], 'إرسال واتساب').then(v => {
      const t = v && v.t.trim(); if (!t) return;
      if (waNum(t).length < 8) return toast('رقم الهاتف غير صالح');
      const d2 = S.debt.find(x => x.id == id); if (!d2) return;
      if (keep) d2.tel = t;
      sendNow(t);
    });
  };
  const lastWa = S.cfg.dbwt !== 0 ? (d0.wa || []).slice(-1)[0] : null;
  if (lastWa && Date.now() - lastWa[0] < 864e5) {
    const hrs = Math.floor((Date.now() - lastWa[0]) / 36e5);
    const ago = hrs < 1 ? 'أقل من ساعة' : arCnt(hrs, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    sure('سبق إرسال تذكير واتساب لهذا الدين منذ ' + ago + (lastWa[1] ? ' (' + lastWa[1] + ')' : '') + '. هل تريد إرسال تذكير آخر؟', 'إرسال على أي حال', false).then(y => {
      if (!y) return;
      if (waNum(d0.tel).length >= 8) proceedTel();
      else setTimeout(proceedTel, 260);
    });
    return;
  }
  proceedTel();
}
function dbtDel(id) { const d = S.debt.find(x => x.id == id); if (d) del('debt', id, 'دين ' + d.name); }
/* ---------- نافذة تفاصيل الدين ---------- */
let DBS = null;
function dbtOpenHtml(id) {
  const d = S.debt.find(x => x.id == id); if (!d) return '';
  const open = !d.paid, rem = dRem(d), same = open ? dbtSameCust(d) : [], P = d.pays || [], adm = isAdmin();
  const rp = d.rp && (S.rp || []).find(r => r.id == d.rp);
  const line = (l, v) => v ? `<div class="rp-meta-line"><span>${l}</span><b>${v}</b></div>` : '';
  const pays = P.length
    ? P.map((p, k) => `<div class="card row2"><div class="f1"><b><bdi class="ltr">${esc(String(xn(p[1])))} DH</bdi></b><div class="m"><bdi class="ltr">${fd(p[0])}</bdi>${p[2] ? ' · <bdi>' + esc(p[2]) + '</bdi>' : ''}</div></div>${adm ? `<button class="btn s sm del rp-icb" onclick="dbtGo('dbtPayDel','${d.id}',${k})">حذف</button>` : ''}</div>`).join('')
    : '<p class="m">لا توجد دفعات بعد</p>';
  const was = (d.wa || []).slice().reverse().slice(0, 5).map(w => `<div class="m"><bdi class="ltr">${fd(w[0])}</bdi>${w[1] ? ' · <bdi>' + esc(w[1]) + '</bdi>' : ''}</div>`).join('') || '<p class="m">لم يُرسل تذكير بعد</p>';
  const pri = (open && (can('debt') || dbtCanWa()))
    ? `<div class="pair-grid">${can('debt') ? `<button class="btn" onclick="dbtGo('dbtPay','${d.id}')">تسجيل دفعة</button>` : ''}${dbtCanWa() ? `<button class="btn s rp-wa-btn" onclick="dbtGo('dbtWA','${d.id}')">${I('chat')} واتساب</button>` : ''}</div>`
    : '';
  const acts = (can('debt') ? `<button class="btn s" onclick="dbtGo('dbtEd','${d.id}')">تعديل</button>` : '')
    + (open && can('debt') && same.length > 1 ? `<button class="btn s" onclick="dbtGo('dbtPayAll','${d.id}')">دفعة للإجمالي</button>` : '')
    + (canDebtAdd() ? `<button class="btn s" onclick="dbtGo('dbtMore','${d.id}')">+ دين له</button>` : '')
    + (can('del') ? `<button class="btn s del" onclick="dbtGo('dbtDel','${d.id}')">حذف</button>` : '');
  return `<div class="bar"></div><div data-dbs="${d.id}"><div class="row2"><h3 class="f1">${esc(d.name)}</h3>${d.tel ? xTel(d.tel) : ''}</div>`
    + `<div class="rp-meta">`
    + line('المبلغ الأصلي', `<bdi class="ltr">${esc(d.amt)} DH</bdi>`)
    + line(open ? 'المتبقي' : 'الحالة', open ? `<bdi class="ltr">${rem} DH</bdi>` : 'مسدَّد ' + fd(d.paid))
    + line('السبب', d.why ? esc(d.why) : '')
    + line('التسجيل', `<bdi class="ltr">${fd(d.at)}</bdi>${d.by ? ' · <bdi>' + esc(d.by) + '</bdi>' : ''}`)
    + line('وعد بالسداد', dbtPd() && d.pd ? `<bdi class="ltr">${esc(d.pd)}</bdi>` : '')
    + line('تذكرة الصيانة', rp ? esc((rp.dev || '') + (rp.tk ? ' #' + rp.tk : '')) : '')
    + `</div><h3 class="dbt-h">الدفعات</h3>${pays}<h3 class="dbt-h">التذكيرات</h3>${was}`
    + pri + (acts ? `<div class="sub">${acts}</div>` : '')
    + `<div class="acts"><button class="btn s" onclick="finish(null)">إغلاق</button></div></div>`;
}
function dbtOpen(id) {
  const h = dbtOpenHtml(id); if (!h) return;
  DBS = id; $('sh').innerHTML = h; sheetOpen(() => { DBS = null; });
}
/* إجراء من داخل النافذة: تُغلق أولاً ثم يُنفَّذ (حتى لا تتداخل نافذتان) */
function dbtGo(fn, id, x) { const run = () => window[fn](id, x); if (SH) { finish(null); setTimeout(run, 380); } else run(); }
HK.hide.push(() => { DBS = null; });
HK.render.push(() => {
  if (SH && DBS && $('sh') && $('sh').querySelector('[data-dbs]')) {
    const h = dbtOpenHtml(DBS);
    if (h) $('sh').innerHTML = h; else finish(null);
  }
});
const dbtCard = d => {
  const rem = dRem(d), open = !d.paid, same = open ? dbtSameCust(d) : [], pLen = (d.pays || []).length;
  const totSame = same.length > 1 ? Math.round(same.reduce((s, x) => s + dRem(x), 0) * 100) / 100 : 0;
  const origSub = open && (rem < xn(d.amt) || pLen)
    ? `<span class="dbt-orig">من أصل <bdi class="ltr">${esc(d.amt)} DH</bdi>${pLen ? ' · ' + arCnt(pLen, 'دفعة', 'دفعتان', 'دفعات', 'دفعة') : ''}</span>`
    : (d.paid ? `<span class="dbt-orig">سُدِّد <bdi class="ltr">${typeof fdS == 'function' ? fdS(d.paid) : fd(d.paid)}</bdi> · من أصل <bdi class="ltr">${esc(d.amt)} DH</bdi></span>` : '');
  const dba = S.cfg.dba !== 0;   // عرض العمر وآخر تذكير (إعداد للمدير)
  const bg = open
    ? (dba ? `<span class="dbt-age ${dbtAge(d) >= lim('dbo') ? 'late' : ''}">${dbtAgeTxt(dbtAge(d))}</span>` : '')
      + (dbtPd() && d.pd ? `<span class="dbt-age ${dbtPromLate(d) ? 'late' : ''}">وعد: <bdi class="ltr">${esc(d.pd)}</bdi></span>` : '')
      + (dba && dbtWaTxt(d) ? `<span class="dbt-age">${dbtWaTxt(d)}</span>` : '')
    : '';
  const acts = (open ? `${can('debt') ? `<button class="btn sm" onclick="dbtPay('${d.id}')">تسجيل دفعة</button>` : ''}${dbtCanWa() ? `<button class="btn s sm rp-wa-btn" onclick="dbtWA('${d.id}')">${I('chat')} واتساب</button>` : ''}` : '')
    + `<button class="btn s sm" onclick="dbtOpen('${d.id}')">تفاصيل</button>`;
  return `<div class="card ${open ? '' : 'rp-ok'}">`
    + `<div class="dbt-top"><div class="dbt-who"><b>${esc(d.name)}</b>${d.tel ? xTel(d.tel) : ''}</div><div class="dbt-amt">${open ? prBadge(rem) : '<span class="pr-b">✓ مسدَّد</span>'}${origSub}</div></div>`
    + (bg ? `<div class="dbt-badges">${bg}</div>` : '')
    + (totSame ? `<div class="rs dbt-line">إجمالي ديون هذا الزبون: ${totSame} درهم (${arCnt(same.length, 'دين', 'دينان', 'ديون', 'ديناً')})</div>` : '')
    + (d.why ? `<div class="dbt-why">${esc(d.why)}</div>` : '')
    + `<div class="rp-meta"><div class="rp-meta-line"><span>التسجيل: <bdi class="ltr">${fd(d.at)}</bdi></span>${d.by ? `<b><bdi>${esc(d.by)}</bdi></b>` : ''}</div></div>`
    + `<div class="sub">${acts}</div></div>`;
};
const DBT_SO = { n: 'ترتيب: الأحدث', o: 'ترتيب: الأقدم', a: 'ترتيب: الأعلى مبلغاً' };
const dbtSo = () => V.dso || S.cfg.dbs || 'n';   // الافتراضي من إعدادات المدير
function dbtListHtml() {
  const lateN = S.debt.filter(dbtLate).length;
  if (V.tab == 'l' && !lateN) V.tab = 'o';
  const tab = V.tab || 'o', q = nz(V.q || ''), so = dbtSo();
  const hit = d => nzHit(nz([d.name, d.tel, d.why].join(' ')), V.q, q);
  let L = S.debt.filter(d => tab == 'o' ? !d.paid : tab == 'l' ? dbtLate(d) : !!d.paid);
  if (q) L = L.filter(hit);
  let hint = '';
  if (q && !L.length) {
    const alt = [
      tab != 'o' ? ['o', 'المفتوحة', S.debt.filter(d => !d.paid && hit(d)).length] : null,
      tab != 'p' ? ['p', 'المسدَّدة', S.debt.filter(d => !!d.paid && hit(d)).length] : null
    ].find(x => x && x[2] > 0);
    if (alt) hint = `<div class="card row2"><span class="f1 m">${arCnt(alt[2], 'نتيجة مطابقة', 'نتيجتان مطابقتان', 'نتائج مطابقة', 'نتيجة مطابقة')} في ${alt[1]}</span><button class="btn s sm" onclick="V.tab='${alt[0]}';V.lim=40;render()">اعرضها</button></div>`;
  }
  L = tab == 'p'
    ? L.sort((a, b) => b.paid - a.paid)
    : L.sort(so == 'o' ? (a, b) => a.at - b.at : so == 'a' ? (a, b) => dRem(b) - dRem(a) : (a, b) => b.at - a.at);
  if (!L.length) return emptyBox(q ? 'لا توجد ديون مطابقة' : 'لا توجد ديون مسجلة هنا') + hint;
  const limN = V.lim || 40, rem = L.length - limN;
  return L.slice(0, limN).map(dbtCard).join('') + (rem > 0 ? `<button class="btn s" onclick="V.lim=(V.lim||40)+40;dbtF()">عرض المزيد (+${Math.min(40, rem)} من ${rem} متبقية)</button>` : '') + hint;
}
VW.dbt = () => {
  const O0 = S.debt.filter(d => !d.paid), P0 = S.debt.filter(d => d.paid);
  const totOpen = Math.round(O0.reduce((s, d) => s + dRem(d), 0) * 100) / 100, lateN = O0.filter(dbtLate).length;
  if (V.tab == 'l' && !lateN) V.tab = 'o';
  const tab = V.tab || 'o', adm = isAdmin(), canA = canDebtAdd();
  const topAct = adm && canA
    ? `<div class="pair-grid"><button class="btn" onclick="dbtAdd()">+ دين جديد</button><button class="btn s" onclick="go('st_dbt')">${I('sl')} إعدادات الديون</button></div>`
    : canA ? `<button class="btn" onclick="dbtAdd()">+ دين جديد</button>`
    : adm ? `<button class="btn s" onclick="go('st_dbt')">${I('sl')} إعدادات الديون</button>` : '';
  return {
    t: 'الديون',
    h: `<div class="qbar rsum ${lateN ? 'dbt-sum3' : 'dbt-sum'}"><div class="qpill wn"><div class="qn">${O0.length}</div><div class="ql">ديون مفتوحة</div></div><div class="qpill al"><div class="qn">${totOpen}</div><div class="ql">مجموع المتبقي (DH)</div></div>${lateN ? `<button type="button" class="qpill al" onclick="V.tab='l';V.lim=40;render()"><div class="qn">${lateN}</div><div class="ql">متأخرة</div></button>` : ''}</div>`
      + topAct
      + `<div class="q-wrap"><input id="dbt_q" placeholder="ابحث باسم الزبون أو الهاتف أو السبب" value="${esc(V.q || '')}" oninput="V.q=this.value;V.lim=40;dbtF()"><button id="dbt_q_clr" type="button" class="q-clr" ${V.q ? '' : 'hidden'} onclick="dbtClrQ()" aria-label="مسح البحث">✕</button></div>`
      + `<div class="sec-panel dbt-tabs"><div class="sec-tags"><button class="tag ${tab == 'o' ? 'on' : ''}" onclick="V.tab='o';V.lim=40;render()">مفتوحة (${O0.length})</button>${lateN ? `<button class="tag ${tab == 'l' ? 'on' : ''}" onclick="V.tab='l';V.lim=40;render()">متأخرة (${lateN})</button>` : ''}<button class="tag ${tab == 'p' ? 'on' : ''}" onclick="V.tab='p';V.lim=40;render()">المسدَّدة (${P0.length})</button></div></div>`
      + (tab != 'p' && (tab == 'o' ? O0.length : lateN) > 1 ? `<div class="jl-bar"><span class="m"></span><div class="row2 jl-bar-act"><button type="button" class="tag" onclick="V.dso={n:'o',o:'a',a:'n'}[dbtSo()];render()">${DBT_SO[dbtSo()]}</button></div></div>` : '')
      + `<div id="dbtl">${dbtListHtml()}</div>`
  };
};
function dbtF() { if ($('dbtl')) $('dbtl').innerHTML = dbtListHtml(); const c = $('dbt_q_clr'); if (c) c.hidden = !V.q; }
function dbtClrQ() { V.q = ''; V.lim = 40; const i = $('dbt_q'); if (i) { i.value = ''; i.focus(); } dbtF(); }
/* ---------- الإحصائيات (مع تقسيم الأعطال المركبة وتجميع المتطابقات كتابياً) ---------- */
const stCnt = (arr, f) => { const m = {}; arr.forEach(x => { const k = f(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
const stCntN = (arr, f) => {
  const m = {};
  arr.forEach(x => {
    const v = String(f(x) || '').trim(), k = nz(v);
    if (!k) return;
    if (!m[k]) m[k] = [v, 0];
    m[k][1]++;
  });
  return Object.values(m).sort((a, b) => b[1] - a[1]);
};
const stBars = (L, none) => { const mx = Math.max(1, ...L.map(x => x[1])); return L.length ? L.map(([l, n]) => `<div class="brow"><span class="bl">${esc(l)}</span><div class="bt"><i style="width:${Math.round(n / mx * 100)}%"></i></div><b>${n}</b></div>`).join('') : `<p class="m">${none}</p>`; };
VW.stat = () => {
  if (!can('stat')) return { t: 'إحصائيات', h: '<p class="m">عرض الإحصائيات للمدير فقط (يمكن فتحها للجميع من الصلاحيات).</p>' };
  const p = V.p ?? 30, since = p ? Date.now() - p * 864e5 : 0, rp = S.rp.filter(r => (r.t0 || 0) >= since);
  const faults = rp.flatMap(r => String(r.fault || '').split(/[,،]/).map(s => s.trim()).filter(Boolean));
  const F = stCntN(faults, x => x).slice(0, 8);
  const D = stCntN(rp, r => r.dev).slice(0, 8);
  const reqM = new Map();
  (S.req || []).forEach(q => {
    if (Math.max(q.la || 0, q.at || 0) < since) return;
    const it = typeof rqGet == 'function' ? rqGet(q).item : (q.t || '');
    const k = nz(it) || q.id; if (!k) return;
    let g = reqM.get(k); if (!g) { g = [it, 0]; reqM.set(k, g); }
    g[1] += typeof rqCnt == 'function' ? rqCnt(q) : Math.max(1, +q.cnt || 1);
  });
  const R = [...reqM.values()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return d; });
  const dk = t => new Date(t).toDateString(), nm = d => d.toLocaleDateString('ar-MA', { weekday: 'short' });
  const In = days.map(d => [nm(d), S.rp.filter(r => r.t0 && dk(r.t0) == d.toDateString()).length]), Out = days.map(d => [nm(d), S.rp.filter(r => r.t2 && dk(r.t2) == d.toDateString()).length]);
  return {
    t: 'إحصائيات',
    h: `<div class="sec-panel dbt-tabs"><div class="sec-tags">${[[7, 'أسبوع'], [30, 'شهر'], [90, '3 أشهر'], [0, 'الكل']].map(([v, l]) => `<button class="tag ${p == v ? 'on' : ''}" onclick="V.p=${v};render()">${l}</button>`).join('')}</div></div>`
      + `<h3>أكثر الأعطال تكراراً</h3><div class="card">${stBars(F, 'لا توجد صيانات في هذه المدة')}</div>`
      + `<h3>أكثر الهواتف دخولاً للصيانة</h3><div class="card">${stBars(D, 'لا توجد صيانات في هذه المدة')}</div>`
      + `<h3>أكثر ما يطلبه الزبائن ولا نملكه</h3><div class="card">${stBars(R, 'لا توجد طلبات في هذه المدة')}</div>`
      + `<h3>الصيانات المستلمة آخر 7 أيام</h3><div class="card">${stBars(In, '')}</div>`
      + `<h3>الصيانات المسلَّمة آخر 7 أيام</h3><div class="card">${stBars(Out, '')}</div>`
  };
};
/* ---------- التسجيل في البحث ---------- */
SRCH.push(
  { k: 'debt', l: 'ديون', run: (n, Q) => S.debt.filter(d => nzHit(nz([d.name, d.tel, d.why].join(' ')), Q, n)).sort((a, b) => (!!a.paid - !!b.paid) || (b.at - a.at)).slice(0, 20).map(dbtCard) }
);