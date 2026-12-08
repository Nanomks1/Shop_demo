/* repairform.js — الصيانة (2/3): الأمانات، نموذج الاستلام، الكاميرا، الحفظ والتسليم. يُحمَّل بعد repair.js وقبل repairguide.js */
function rpAddonOpts(dev) {
  const out = [{ k: '', l: '— بدون إرفاق سلعة —' }], nd = nz(dev || '');
  if (nd.length >= 2) {
    S.gg.filter(g => g.models.some(m => gDevHit(dev, m) && glBrDev(g, m, dev))).forEach(g => {
      const mList = g.models.filter(m => gDevHit(dev, m) && glBrDev(g, m, dev));
      const mName = mList.find(m => nz(m) == nd) || mList.sort((a, b) => nz(b).length - nz(a).length)[0] || g.models[0];
      S.tags.glass.forEach((ty, j) => {
        if (!gHas(g, mName, ty)) return;
        const it = gitem(g.id, ty), tot = it ? gTot(it, g) : 0, pr = typeof gPr == 'function' ? gPr(it, ty) : (it && it.price);
        if (tot > 0) out.push({ k: `gl:${g.id}:${j}:${mName}`, l: `أنتي كاس ${ty} (${mName})${pr ? ' — ' + dh(pr) : ''}` });
      });
    });
    S.items.filter(i => i.sec == 'case' && (gDevHit(dev, i.name) || (Array.isArray(i.cp) && i.cp.some(c => gDevHit(dev, c))))).forEach(i => {
      (i.v || []).filter(v => v.n > 0).forEach(v => {
        const vl = [v.g, v.c].filter(Boolean).join('·') || 'عام';
        out.push({ k: `cs:${i.id}:${v.id}`, l: `بوشيط ${i.name} (${vl}) — متوفر ${v.n}` });
      });
    });
  }
  return out;
}
function applyRpAddon(opt) {
  if (!opt || !opt.k) return '';
  const p = opt.k.split(':');
  if (p[0] == 'gl') {
    const g = S.gg.find(x => x.id == p[1]), ty = S.tags.glass[+p[2]], m = p.slice(3).join(':');
    if (g && ty) {
      const i = glGet(g.id, ty), tM = mval(i, m) > 0 ? m : (g.models.find(x => mval(i, x) > 0) || m);
      if (i.stock && i.stock[tM] > 0) i.stock[tM]--;
      else if (i.lv && i.lv[tM] && i.lv[tM] != 'r') i.lv[tM] = ({ a: 'b', b: 'c', c: 'y', y: 'r' })[i.lv[tM]] || 'r';
      touch(i);
      return 'أنتي كاس ' + ty + ' (' + m + ')';
    }
  } else if (p[0] == 'cs') {
    const i = find(p[1]), v = i && (i.v || []).find(x => x.id == p[2]);
    if (v && v.n > 0) { const w = v.n; v.n--; if (typeof csOut == 'function') csOut(i, v, w); touch(i); return 'بوشيط ' + i.name + ' (' + ([v.g, v.c].filter(Boolean).join('·') || 'عام') + ')'; }
  } else if (p[0] == 'ac') {
    const i = find(p[1]);
    if (i && i.cnt > 0) { i.cnt--; touch(i); return acName(i); }
  }
  return '';
}
window.rDV = function (id, pre) {
  const r = rf(id); if (!r) return;
  const pr = pre || {}, cap = rpNum(r.cap), dep = rpNum(r.dep) || 0;
  const notFixed = r.res == 'fail' || r.res == 'ref';
  const defNum = Math.round(Math.max(0, (cap || 0) - dep) * 100) / 100;
  const def = (!notFixed && cap !== null) ? String(defNum) : '0';
  const addons = rpAddonOpts(r.dev), hints = rpx('hints');
  const oDebts = hints ? rpDebts(r.tel, r.name) : [], oSum = oDebts.length ? rpDebtSum(oDebts) : 0;
  const others = hints ? rpOtherOpen(r.tel, r.name, r.id) : [];
  const needTst = !notFixed && !!rpx('tst');
  const tOpts = needTst ? DVO : ['— اختياري (تخطي) —', DVO[1], DVO[2]];
  const lbl = notFixed
    ? (r.dep ? `المبلغ المقبوض (الهاتف ${RES[r.res]} — تذكّر إرجاع العربون ${dh(r.dep)} للزبون)` : 'المبلغ المقبوض (0 إن لم يُقبض شيء)')
    : (cap !== null ? (dep ? `المتبقي ${def} درهم (السعر ${cap} − العربون ${dep}) — عدّله إن دفع أقل أو أكثر` : `المبلغ المقبوض (السعر المتفق ${cap} درهم)`) : 'المبلغ المقبوض الآن (درهم)');
  const F = [{ k: 'p', l: lbl, t: 'tel', v: pr.p ?? def }];
  if (!notFixed) {
    const cur = warToLbl(pr.war ?? (r.war != null ? r.war : lim('rpWar'))), wo = WAR_SEL.includes(cur) ? WAR_SEL : [cur, ...WAR_SEL];
    F.unshift(
      { k: 'tested', l: (pr.err ? 'مطلوب، اختر أحد الخيارين: ' : '') + (needTst ? 'تجربة الإصلاح مع الزبون قبل التسليم (إجباري)' : 'تجربة الإصلاح مع الزبون (اختياري)'), t: 'sel', o: tOpts, v: pr.tested || tOpts[0] },
      { k: 'war', l: 'مدة ضمان الإصلاح (يبدأ اليوم)', t: 'sel', o: wo, v: cur }
    );
  }
  if (addons.length > 1) F.push({ k: 'addon', l: 'إرفاق سلعة من المخزون مع التسليم (تُخصم تلقائياً)', t: 'sel', o: addons.map(x => x.l), v: pr.addon || addons[0].l });
  F.push({ k: 'dnote', l: 'ملاحظة عند التسليم (اختياري)', v: pr.dnote ?? (r.dnote || '') });
  const p = ask('تسليم الهاتف: ' + (r.tk ? '#' + r.tk + ' ' : '') + r.name, F, 'تأكيد التسليم');
  if ($('sh')) {
    const h3 = $('sh').querySelector('h3');
    const sumH = `<div class="card rp-sum-box">`
      + `<div><b><bdi>${esc(r.dev || 'هاتف')}</bdi> — ${esc(r.fault)}</b>${r.cap ? ` · السعر: <b>${esc(dh(r.cap))}</b>` : ''}${r.dep ? ` · العربون: <b>${esc(dh(r.dep))}</b>` : ''}</div>`
      + ((r.chk || []).length ? `<div class="rs">${I('alert')} تذكير بحالة الاستلام / الأمانات: ${esc(r.chk.join('، '))}</div>` : '')
      + (notFixed && r.dep ? `<div class="rs">${I('alert')} تنبيه مهم: الزبون دفع عربون (${esc(dh(r.dep))}) والهاتف «${esc(RES[r.res])}» — تأكد من إرجاع العربون له!</div>` : '')
      + (others.length ? `<div class="rs">${I('bell')} لهذا الزبون جهاز آخر في الصيانة: ${others.map(x => '#' + esc(x.tk || '') + ' ' + esc(x.dev) + ' (' + esc(TB[tabOf(x)]) + ')').join(' ، ')}</div>` : '')
      + (oSum > 0 ? `<div class="rs">${I('wallet')} على هذا الزبون دين سابق مفتوح: ${oSum} درهم</div>` : '')
      + `</div>`;
    if (h3) h3.insertAdjacentHTML('afterend', sumH);
  }
  return p.then(v => {
    if (!v) return;
    const again = e => rDV(id, { p: v.p, dnote: v.dnote, tested: v.tested, war: lblToWar(v.war), addon: v.addon, err: e });
    if (needTst && v.tested == tOpts[0]) return again(1);
    if (v.p.trim() !== '' && !sn1(v.p)) { toast('اكتب المبلغ رقماً فقط (مثال 100)'); return again(0); }
    const paidStr = v.p.trim() === '' ? '0' : rpNumStr(v.p), paidNum = parseFloat(paidStr) || 0, picked = addons.find(x => x.l == v.addon);
    const live = rf(id); if (!live) return;
    commit('تم التسليم', () => {
      const addTxt = applyRpAddon(picked), firstDn = live.st != 'dn';
      live.st = 'dn'; live.t2 = Date.now(); live.dby = S.me; live.paid = paidStr; live.part = '';
      live.tst = !notFixed && v.tested == DVO[1] ? Date.now() : 0;
      if (!notFixed) live.war = lblToWar(v.war);
      const dn = (v.dnote || '').trim();
      live.dnote = [dn, addTxt ? 'مرفق: ' + addTxt : ''].filter(Boolean).join(' · ');
      if (firstDn) rpLog(notFixed ? 'تسليم بلا إصلاح' : 'تسليم', live, notFixed ? RES[live.res] : '');
    });
    const remDebt = !notFixed && cap !== null ? Math.round(Math.max(0, cap - dep - paidNum) * 100) / 100 : 0;
    const hasLiveDebt = !!(live.debt && (S.debt || []).some(x => x.id == live.debt));
    if (rpx('autoDebt') && remDebt > 0 && !hasLiveDebt && canDebtAdd()) {
      setTimeout(() => {
        sure(`الباقي غير المقبوض هو ${remDebt} درهم (السعر ${cap}${dep ? ' − العربون ' + dep : ''} − المقبوض ${paidNum}). هل تريد تسجيل ${remDebt} درهم كدين على «${live.name}»؟`, 'نعم، سجّله كدين', false).then(ok => {
          if (!ok) return;
          const curR = rf(id); if (!curR) return;
          commit(`سُجّل الباقي (${remDebt} درهم) كدين`, () => {
            const o = { id: uid(), name: curR.name, tel: curR.tel || '', amt: String(remDebt), why: 'باقي إصلاح ' + (curR.dev || '') + (curR.tk ? ' #' + curR.tk : ''), pays: [], by: S.me, at: Date.now(), rp: curR.id };
            S.debt.push(o); curR.debt = o.id;
          });
        });
      }, 320);
    }
  });
};
window.rWA = function (id) {
  const r = rf(id); if (!r) return;
  const send = (rec, tel) => {
    const ph = rnum(tel); if (ph.length < 8) return toast('رقم الهاتف غير صالح');
    const cap = rpNum(rec.cap), dep = rpNum(rec.dep) || 0;
    let c = '';
    if (rec.res == 'ok') {
      if (cap === 0 && rec.ret) c = ' (مشمول في الضمان — بدون تكلفة إضافية).';
      else if (cap !== null && cap > 0 && dep > 0) c = ` تكلفة الإصلاح: ${cap} درهم (العربون: ${dep} درهم — الباقي للأداء: ${Math.round(Math.max(0, cap - dep) * 100) / 100} درهم).`;
      else if (cap !== null && cap > 0) c = ` تكلفة الإصلاح: ${cap} درهم.`;
      else if (rec.cap && cap !== 0) c = ` تكلفة الإصلاح: ${dh(rec.cap)}.`;
    } else if (rec.dep) c = ` (مع استرجاع العربون: ${dh(rec.dep)}).`;
    const dev = (rec.dev || 'هاتفك') + (rec.tk ? ` (تذكرة #${rec.tk})` : '') + (rec.imei ? ` [IMEI: ${rec.imei}]` : '') + ((+rec.war > 0 && rec.res == 'ok') ? ` (الضمان: ${rec.war} يوم)` : '');
    const wk = rec.res == 'ok' ? 'rp_ok' : rec.res == 'fail' ? 'rp_fail' : 'rp_ref';
    const msg = typeof waMsg == 'function'
      ? waMsg(wk, { الزبون: rec.name, الجهاز: dev, التكلفة: c })
      : `مرحباً ${rec.name}، ${rec.res == 'ok' ? `هاتفك ${dev} جاهز في المحل.${c}` : rec.res == 'fail' ? `للأسف تعذّر إصلاح هاتفك ${dev}. يمكنك استلامه من المحل.${c}` : `هاتفك ${dev} جاهز للاستلام بدون إصلاح.${c}`}\n— ${shopName()}`;
    (rec.calls = rec.calls || []).push('واتساب ' + fd(Date.now()) + ' ' + S.me);
    save(); render();
    if (typeof stFlush == 'function') stFlush();
    location.href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(msg);
  };
  if (rnum(r.tel).length >= 8) return send(r, r.tel);
  ask('رقم هاتف ' + r.name, [{ k: 't', l: 'أدخل رقم الهاتف لإرسال رسالة الجاهزية وحفظه في التذكرة', t: 'tel', v: r.tel || '' }], 'إرسال واتساب').then(v => {
    if (!v || !v.t.trim()) return;
    const t = v.t.trim();
    if (rnum(t).length < 8) return toast('رقم الهاتف غير صالح');
    const live = rf(id); if (!live) return;
    live.tel = t;
    send(live, t);
  });
};
function rpSugData() {
  const devs = new Set();
  [...(S.rp || []), ...(S.used || [])].forEach(x => { if (x.dev) devs.add(x.dev.trim()); });
  (S.items || []).forEach(i => { if (i.sec == 'phones') devs.add((i.brand + ' ' + i.name).trim()); });
  (S.guide || []).forEach(g => { if (g.m) devs.add(g.m.trim()); });
  return { devs: [...devs] };
}
delete SUG.rn;
SUG.rd = () => rpSugData().devs.slice(0, 50);
function rpDatalists() { return ''; }
window.rEd = function (id) {
  const rec = id ? rf(id) : {};
  if (id && rec && rec.st == 'dn' && !can('rpDone')) return toast('تعديل الصيانة المسلّمة للمدير فقط');
  $('sh').innerHTML = ''; sheetOpen(v => rDone(v, rec)); rForm(rec);
};
function rForm(rec) {
  ZR = rec; ZP = [...(rec.pat || [])]; ZK = [...(rec.chk || [])]; ZI = rec.img || ''; ZW = rec.id ? +(rec.war ?? 0) : +(rec.war ?? lim('rpWar')); ZL = rec.loc || '';
  fsInit([], {}, 'rp', rec);
  const shownImg = ZI.startsWith('data:') ? ZI : (rec.id && IMG[rec.id]) || '';
  const tkShow = rec.tk || '';
  const hasFxVal = !!(rec.x && Object.values(rec.x).some(v => [].concat(v).filter(Boolean).length));
  const moreOpen = (rec.imei || +rec.war || (rec.pat && rec.pat.length > 1) || hasFxVal) ? ' open' : '';
  const hasExtra = !(hd('rp', 'pat') && hd('rp', 'war') && hd('rp', 'imei') && !fxList('rp', '').length);
  const lockCap = !!(rec.id && rpx('edCapA') && !isAdmin() && rec.cap && sn1(rec.cap));
  const qc = !!rpx('qChips');
  $('sh').innerHTML = `<div class="bar"></div><div class="row2"><h3 class="rp-fh">${rec.id ? 'تعديل صيانة' : 'استلام هاتف'}</h3>${tkShow ? `<span class="tk-b" title="اكتب هذا الرقم على ملصق الهاتف">#${esc(tkShow)}</span>` : '<span class="m">رقم التذكرة يظهر بعد الحفظ</span>'}</div>`
    + `<div class="row2"><label class="f1">اسم الزبون<input id="r_n" autocomplete="off" value="${esc(rec.name || '')}" oninput="rH(1)"></label><label class="f1">رقم الهاتف${rpx('telReq') == 2 && !rec.id ? ' *' : ' (اختياري)'}<input id="r_t" type="tel" value="${esc(rec.tel || '')}" placeholder="${rpx('telReq') == 2 && !rec.id ? 'مطلوب' : 'بدون رقم إن تعذّر'}" oninput="rH()"></label></div><div id="rh" class="m"></div>`
    + `<label>نوع الهاتف${qc ? ' (اكتب أو اختر الماركة تحته)' : ''}<input id="r_v" data-sug="rd" value="${esc(rec.dev || '')}" placeholder="مثال: Samsung A15" oninput="syncRpTags();checkDeviceHistory();suggestGuidePrice()"></label>`
    + (qc ? `<div id="rp_br_tags" class="rp-chip-box">${S.tags.brand.map((b, j) => `<button type="button" class="tag rp-br-tg" onclick="pickRpBrand(${j})">${esc(b)}</button>`).join('')}</div>` : '') + `<div id="rp_dev_hist" class="rs"></div>`
    + `<label>العطل / المشكل${qc ? ' (اكتب أو اختر من الأعطال تحته)' : ''}<input id="r_f" value="${esc(rec.fault || '')}" placeholder="مثال: تغيير شاشة" oninput="syncRpTags();suggestGuidePrice()"></label>`
    + (qc ? `<div id="rp_fl_tags" class="rp-chip-box">${S.tags.fault.map((x, j) => `<button type="button" class="tag rp-fl-tg" onclick="pickRpFault(${j})">${esc(x)}</button>`).join('')}</div>` : '')
    + `<div id="rp_price_hint"></div>`
    + `<div class="row2"><label class="f13"${hh('rp', 'cap')}><span class="row2"><span>السعر المتفق</span>${lockCap ? '' : '<button type="button" class="rp-qbtn" onclick="rpToggleCallPrice()">اتصل بعد الفحص</button>'}</span><input id="r_c" value="${esc(rec.cap || '')}" placeholder="مثال: 150 أو اتصل" ${lockCap ? 'disabled' : ''}></label><label class="f1"${hh('rp', 'dep')}>العربون (اختياري)<input id="r_d" type="tel" value="${esc(rec.dep || '')}" placeholder="0"></label>${rec.st == 'dn' ? `<label class="f1">المقبوض عند التسليم<input id="r_paid" type="tel" value="${esc(rec.paid ?? '')}"></label>` : ''}</div>`
    + `<div class="row2"><div class="f1"${hh('rp', 'loc')}><label>مكان الهاتف</label><div class="row2">${Object.keys(LOC).map(k => `<button type="button" class="tag rp-loc-tg f1 ${ZL == k ? 'on' : ''}" onclick="pickRpLoc('${k}')">${LOC[k]}</button>`).join('')}</div></div><label class="f1"${hh('rp', 'lock')}>رمز القفل (PIN)<input id="r_l" value="${esc(rec.lock || '')}" placeholder="إن وجد"></label></div>`
    + `<div${hh('rp', 'chk')}><label>حالة الجهاز والأمانات عند الاستلام</label><div id="rk" class="rp-chip-box"></div></div>`
    + `<div${hh('rp', 'img')}><div class="row2"><label class="f1">صورة الهاتف (اختياري)</label><button type="button" class="btn s sm" onclick="rCam()">التقاط صورة</button><button type="button" class="btn s sm" onclick="$('r_i').click()">من المعرض</button><button type="button" id="r_imx" class="btn s sm del" onclick="rImDel()" ${shownImg ? '' : 'hidden'}>حذف</button></div><img id="r_im" class="rp-sheet-im" ${shownImg ? `src="${shownImg}"` : 'hidden'}><input id="r_i" type="file" accept="image/*" hidden onchange="rIM(this.files[0])"></div>`
    + `<label${hh('rp', 'note')}>ملاحظة (اختياري) — تظهر بارزة على البطاقة<textarea id="r_o" rows="2">${esc(rec.note || '')}</textarea></label>`
    + (hasExtra ? `<details class="card rp-det"${moreOpen}><summary><b>تفاصيل إضافية</b> <span class="m">(نمط القفل، الضمان، IMEI)</span></summary>`
      + `<div${hh('rp', 'pat')}><label>نمط القفل (ارسمه بإصبعك)</label><div class="row2"><svg id="zsv" viewBox="0 0 120 120" width="135" class="rp-pat-pad" onpointerdown="ZD=1;rP(event,1)" onpointermove="if(ZD)rP(event)" onpointerup="ZD=0" onpointercancel="ZD=0">${PI(ZP)}</svg><button type="button" class="btn s sm" onclick="ZP=[];$('zsv').innerHTML=PI(ZP)">مسح النمط</button></div></div>`
      + `<label${hh('rp', 'war')}>ضمان الإصلاح (يبدأ من تاريخ التسليم)<div class="rp-chip-box">${WAR_OPTS.map(([d, l]) => `<button type="button" class="tag war-tg ${ZW === d ? 'on' : ''}" onclick="setRpWar(${d})">${l}</button>`).join('')}</div><input id="r_war" type="tel" value="${ZW || ''}" placeholder="أو اكتب عدد أيام الضمان (0 = بدون ضمان)" oninput="setRpWar(+dg(this.value)||0,1)"></label>`
      + `<label${hh('rp', 'imei')}>IMEI / الرقم التسلسلي (اختياري)<div class="row2"><input id="r_imei" class="f1" value="${esc(rec.imei || '')}" placeholder="امسح باركود العلبة أو *#06#"><button type="button" class="btn s sm" onclick="scanIntoInput('r_imei')">${I('scan')} مسح</button></div></label>`
      + `<div id="fx"></div></details>` : '<div id="fx" hidden></div>')
    + `<div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button><button class="btn" onclick="rSave(0)">حفظ</button></div>`
    + (rec.id ? '' : `<button type="button" class="btn s" onclick="rSave(1)">حفظ + استلام هاتف آخر لنفس الزبون</button>`);
  rKc(); rH(); fxR(); syncRpTags(); checkDeviceHistory(); suggestGuidePrice();
  if (!rec.id && typeof draftReopen == 'function') draftReopen();
}
window.rpToggleCallPrice = () => { const el = $('r_c'); if (!el || el.disabled) return; el.value = el.value.trim() === 'اتصل' ? '' : 'اتصل'; el.dispatchEvent(new Event('input', { bubbles: true })); };
window.pickRpLoc = k => {
  ZL = ZL == k ? '' : k;
  document.querySelectorAll('.rp-loc-tg').forEach((b, idx) => b.classList.toggle('on', Object.keys(LOC)[idx] === ZL));
};
const rpBrandPrefix = (cur, b) => {
  const c = cur.toLowerCase(), x = String(b || '').toLowerCase();
  return !!x && c.startsWith(x) && (c.length === x.length || /\s/.test(c[x.length]));
};
function syncRpTags() {
  const dev = (($('r_v') || {}).value || '').trim();
  document.querySelectorAll('.rp-br-tg').forEach((btn, j) => {
    btn.classList.toggle('on', rpBrandPrefix(dev, S.tags.brand[j]));
  });
  const pts = (($('r_f') || {}).value || '').split(/[,،]/).map(s => s.trim()).filter(Boolean);
  document.querySelectorAll('.rp-fl-tg').forEach((btn, j) => btn.classList.toggle('on', pts.includes(S.tags.fault[j])));
}
function setRpWar(d, typing) {
  ZW = +d || 0; if (!typing && $('r_war')) $('r_war').value = ZW || '';
  document.querySelectorAll('.war-tg').forEach((b, k) => b.classList.toggle('on', WAR_OPTS[k] && WAR_OPTS[k][0] === ZW));
}
function rP(e, d) {
  const svg = $('zsv'); if (!svg) return;
  if (d && e.pointerId != null) { try { svg.setPointerCapture(e.pointerId); } catch (_) { } }
  const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 120, y = (e.clientY - b.top) / b.height * 120;
  if (d) ZP = [];
  for (let i = 0; i < 9; i++) if (!ZP.includes(i) && Math.hypot(20 + 40 * (i % 3) - x, 20 + 40 * Math.floor(i / 3) - y) < 14) ZP.push(i);
  svg.innerHTML = PI(ZP);
}
function rShowIm() { const m = $('r_im'); if (!m) return; m.src = ZI; m.hidden = false; if ($('r_imx')) $('r_imx').hidden = false; }
function rImDel() { ZI = ''; const m = $('r_im'); if (m) { m.hidden = true; m.removeAttribute('src'); } if ($('r_imx')) $('r_imx').hidden = true; }
function rIM(f) {
  if (!f) return;
  const im = new Image(), ou = URL.createObjectURL(f);
  im.onerror = () => { URL.revokeObjectURL(ou); toast('تعذر قراءة الصورة'); };
  im.onload = () => {
    URL.revokeObjectURL(ou);
    const px = rpx('imgPx'), k = Math.min(1, px / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    ZI = c.toDataURL('image/jpeg', .58); rShowIm();
  };
  im.src = ou;
  try { $('r_i').value = ''; } catch (e) { }
}
let CAMS = null;
function camStop() { ZD = 0; if (CAMS) { CAMS.getTracks().forEach(t => t.stop()); CAMS = null; } const b = $('cam_box'); if (b) b.remove(); }
function rCam() {
  if ($('cam_box')) return camStop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return $('r_i').click();
  $('r_im').insertAdjacentHTML('beforebegin', '<div id="cam_box" class="card rp-cam-box"><video id="cam_v" autoplay playsinline muted class="rp-cam-v"></video><div class="row2"><button type="button" class="btn sm f1" onclick="camSnap()">التقاط</button><button type="button" class="btn s sm" onclick="camStop()">إلغاء</button></div></div>');
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => {
    const v = $('cam_v'); if (!v) { s.getTracks().forEach(t => t.stop()); return; } CAMS = s; v.srcObject = s; v.play().catch(() => { });
  }).catch(e => { camStop(); toast(camErr(e), 0, 15000); $('r_i').click(); });
}
function camSnap() {
  const v = $('cam_v'); if (!v || !v.videoWidth) return toast('انتظر ظهور الصورة ثم اضغط التقاط');
  const px = rpx('imgPx'), k = Math.min(1, px / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); ZI = c.toDataURL('image/jpeg', .58); camStop(); rShowIm();
}
HK.hide.push(camStop);
function rKc() {
  const L = rpChkTags();
  $('rk').innerHTML = L.map((k, j) => `<button type="button" class="tag ${ZK.includes(k) ? 'on' : ''}" onclick="rKt(${j})">${esc(k)}</button>`).join('');
}
function rKt(j) { const k = rpChkTags()[j]; if (!k) return; ZK = ZK.includes(k) ? ZK.filter(x => x != k) : [...ZK, k]; rKc(); }
function rH(fromName) {
  const box = $('rh'); if (!box) return;
  const telEl = $('r_t'), nameEl = $('r_n');
  let telVal = (telEl || {}).value || '', nameVal = (nameEl || {}).value || '';
  const t = rph8(telVal), m = t.length >= 8 ? S.rp.filter(r => r != ZR && rph8(r.tel) === t) : [];
  if (!fromName && t.length >= 8 && !nameVal && nameEl) {
    const cust = m[m.length - 1] || [...(S.debt || []), ...(S.used || [])].filter(x => x.tel && x.name && rph8(x.tel) === t).pop();
    if (cust && cust.name) nameEl.value = nameVal = cust.name;
  }
  if (!rpx('hints')) { box.innerHTML = ''; return; }
  const parts = [];
  if (m.length) parts.push(`<div>زبون سابق: ${m.length} مرة، آخرها ${esc(m[m.length - 1].dev)}</div>`);
  const openNow = rpOtherOpen(telVal, nameVal, ZR && ZR.id);
  if (openNow.length) parts.push(`<div class="rs">${I('bell')} تنبيه: لهذا الزبون جهاز آخر حالياً في الصيانة (${openNow.map(x => '#' + esc(x.tk || '') + ' ' + esc(x.dev)).join(' ، ')})</div>`);
  const aw = m.map(r => ({ r, w: warInfo(r) })).filter(x => x.r.st == 'dn' && x.w && x.w.active).sort((a, b) => (a.r.t2 || 0) - (b.r.t2 || 0));
  if (aw.length) { const l = aw[aw.length - 1]; parts.push(`<div class="rp-ok-txt">${I('shield')} تنبيه: جهاز (${esc(l.r.dev)}) لهذا الزبون ما زال ${esc(l.w.label)}!</div>`); }
  const dbs = rpDebts(telVal, nameVal);
  if (dbs.length) {
    const sum = rpDebtSum(dbs), why = dbs.map(d => d.why).filter(Boolean).join('، ');
    parts.push(`<div class="rs">${I('alert')} تنبيه: على هذا الزبون دين مفتوح بمجموع ${sum} درهم${why ? ' (' + esc(why) + ')' : ''}!</div>`);
  }
  box.innerHTML = parts.join('');
}
function pickRpBrand(j) {
  const b = S.tags.brand[j], el = $('r_v'); if (!el) return; let cur = el.value.trim();
  const o = S.tags.brand.find(x => rpBrandPrefix(cur, x));
  if (o && o.toLowerCase() === b.toLowerCase()) el.value = cur.slice(o.length).trim();
  else { if (o) cur = cur.slice(o.length).trim(); el.value = b + (cur ? ' ' + cur : ' '); }
  syncRpTags(); el.focus(); checkDeviceHistory(); suggestGuidePrice();
}
function pickRpFault(j) {
  const f = S.tags.fault[j], el = $('r_f'); if (!el) return;
  let p = el.value.split(/[,،]/).map(s => s.trim()).filter(Boolean); p = p.includes(f) ? p.filter(x => x !== f) : [...p, f];
  el.value = p.join('، '); syncRpTags(); suggestGuidePrice();
}
function rpStripBrand(s) {
  let cur = String(s || '').trim();
  const o = S.tags.brand.find(x => rpBrandPrefix(cur, x));
  if (o) cur = cur.slice(o.length).trim();
  return nz(cur);
}
window.rpUseGuidePr = j => {
  const g = GPM[j], el = $('r_c');
  if (!g || !el || el.disabled) return;
  el.value = j >= 100 ? GPM[j - 100].p2 : g.p;
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
function suggestGuidePrice() {
  const rawDev = (($('r_v') || {}).value || '').trim(), flt = nz(($('r_f') || {}).value || ''), box = $('rp_price_hint'); if (!box) return;
  const capEl = $('r_c'); if (capEl && capEl.disabled) { GPM = []; box.innerHTML = ''; return; }
  const mdl = rpStripBrand(rawDev), fullDev = nz(rawDev);
  if (mdl.length < 2) { GPM = []; box.innerHTML = ''; return; }
  GPM = S.guide.filter(g => {
    const gm = rpStripBrand(g.m) || nz(g.m), gFull = nz(g.m), gf = nz(g.f);
    const mm = (gm && gm === mdl) || gFull === fullDev;
    const fm = !flt || flt.includes(gf) || gf.includes(flt);
    return mm && fm;
  }).slice(0, 4);
  box.innerHTML = GPM.flatMap((g, j) => {
    const btns = [`<button type="button" class="tag on rp-ghint" onclick="rpUseGuidePr(${j})">${I('bulb')} ${esc(g.m)} (${esc(g.f)}): ${esc(dh(g.p))} — اضغط لوضعه</button>`];
    if (g.p2) btns.push(`<button type="button" class="tag on rp-ghint alt" onclick="rpUseGuidePr(${100 + j})">${I('bulb')} ${esc(g.m)} (أصلي / 2): ${esc(dh(g.p2))}</button>`);
    return btns;
  }).join('');
}
function checkDeviceHistory() {
  const rawDev = (($('r_v') || {}).value || '').trim(), box = $('rp_dev_hist'); if (!box) return;
  if (!rpx('hints')) { box.textContent = ''; return; }
  const mdl = rpStripBrand(rawDev);
  if (mdl.length < 2) { box.textContent = ''; return; }
  const rec = S.rp.filter(r => r != ZR && r.st == 'dn' && rpStripBrand(r.dev) === mdl && (Date.now() - (r.t2 || 0)) < 14 * 864e5);
  if (!rec.length) { box.textContent = ''; return; }
  const l = rec[rec.length - 1], days = Math.floor((Date.now() - l.t2) / 864e5);
  box.textContent = `تنبيه: جهاز مشابه (${l.dev} — ${l.name}) سُلّم منذ ${days || 'أقل من'} يوم (${l.tst ? 'جُرِّب مع الزبون' : 'بدون توثيق تجربة'})`;
}
function rSave(moreSame) {
  const n = $('r_n').value.trim(), f = $('r_f').value.trim(), v = $('r_v').value.trim(), rawTel = $('r_t').value.trim(), t = dg(rawTel).replace(/\D/g, ''), isNew = !(ZR && ZR.id);
  if (!n || !f) return toast('الاسم والعطل مطلوبان');
  if (!v && (isNew || ZR.dev)) return toast('اكتب نوع الهاتف');
  if (isNew && rpx('telReq') == 2 && !rawTel) return toast('رقم هاتف الزبون مطلوب');
  if (rawTel && t.length < 8) return toast('رقم الهاتف قصير: اكتب 8 أرقام على الأقل أو اتركه فارغاً');
  const capRaw = $('r_c').value.trim(), depRaw = $('r_d').value.trim();
  const capNorm = rpNumStr(capRaw), depNorm = rpNumStr(depRaw);
  const out = fxAtt({
    name: n, tel: rawTel, dev: v, fault: f,
    cap: capNorm !== '' ? capNorm : capRaw,
    dep: depNorm !== '' ? depNorm : depRaw,
    loc: ZL,
    lock: $('r_l').value.trim(), pat: ZP.length > 1 ? ZP : [], chk: ZK, img: ZI,
    note: $('r_o').value.trim(), imei: ($('r_imei') ? $('r_imei').value : (ZR.imei || '')).trim(),
    war: $('r_war') ? Math.max(0, Math.floor(+dg($('r_war').value) || 0)) : (+(ZR.war ?? lim('rpWar')) || 0),
    _moreSame: moreSame ? 1 : 0
  });
  if ($('r_paid')) {
    const pRaw = $('r_paid').value.trim(), pNorm = rpNumStr(pRaw);
    out.paid = pNorm !== '' ? pNorm : (dg(pRaw) || '0');
  }
  finish(out);
}
function rpImeiOpenMatch(imei, selfId) {
  const toks = String(imei || '').split(/[\s·,،]+/).map(nz).filter(t => t.length >= 6);
  if (!toks.length) return null;
  return S.rp.find(x => x.id != selfId && x.st != 'dn' && x.imei && toks.some(t => nz(x.imei).includes(t))) || null;
}
function rDone(v, r) {
  if (!v) return;
  const live = r && r.id ? rf(r.id) : null;
  if (live && live.st == 'dn' && !can('rpDone')) return toast('تعديل الصيانة المسلّمة للمدير فقط');
  if (live && rpx('edCapA') && !isAdmin() && live.cap && sn1(live.cap)) v.cap = live.cap;
  if (!v._ok) {
    const warns = [];
    if (!live && rpx('telReq') == 1 && !v.tel) warns.push('لم تدخل رقم هاتف الزبون.');
    if (rpx('imeiDup') && v.imei && (!live || v.imei != live.imei)) {
      const m = rpImeiOpenMatch(v.imei, live && live.id);
      if (m) warns.push('رقم IMEI هذا مسجّل حالياً في تذكرة مفتوحة (' + (m.tk ? '#' + m.tk + ' ' : '') + m.name + ').');
    }
    if (warns.length) {
      setTimeout(() => sure(warns.join(' ') + ' هل تتابع الحفظ؟', 'متابعة الحفظ', false).then(y => {
        if (y) rDone({ ...v, _ok: 1 }, r);
        else setTimeout(() => { $('sh').innerHTML = ''; sheetOpen(x => rDone(x, r)); rForm({ ...(live || r || {}), ...v }); }, 260);
      }), 260);
      return;
    }
  }
  delete v._ok;
  const moreSame = v._moreSame; delete v._moreSame;
  if (live) {
    return commit('تم التعديل', () => {
      if (!v.img && IMG[live.id]) delImg(live.id);
      if (v.img && v.img.startsWith('data:image')) { putImg(live.id, v.img); v.img = 'idb:' + live.id; }
      if (!live.tk) live.tk = nextTk();
      Object.assign(live, v, { lb: S.me });
    });
  }
  const tk = tkCode(tkMax() + 1);
  commit('تم الاستلام — تذكرة #' + tk, () => {
    const actualTk = nextTk(), id = uid();
    if (v.img && v.img.startsWith('data:image')) { putImg(id, v.img); v.img = 'idb:' + id; }
    S.rp.push({ id, tk: actualTk, st: 'in', t0: Date.now(), by: S.me, calls: [], ...v });
  });
  if (moreSame) setTimeout(() => { const rec2 = { name: v.name, tel: v.tel }; $('sh').innerHTML = ''; sheetOpen(x => rDone(x, rec2)); rForm(rec2); }, 380);
}
window.rpZoom = function (id) {
  const r = rf(id), src = r && rImg(r); if (!src) return;
  $('sh').innerHTML = `<div class="bar"></div><h3>${esc((r.tk ? '#' + r.tk + ' — ' : '') + r.name + ' — ' + r.dev)}</h3><img src="${src}" class="rp-zoom-im"><div class="acts"><button class="btn s" onclick="finish(null)">إغلاق</button></div>`;
  sheetOpen(() => { });
};