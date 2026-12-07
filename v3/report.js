/* ============================================================
   report.js — التقرير اليومي: شاشة التقرير، نص الواتساب، سجل ما وصل اليوم، إعدادات التقرير وصلاحيات الموظفين.
   يعتمد على invLines() من invreport.js و stkGroups() من invphones.js، و dh/rqTel/rqWA من repair.js.
   ============================================================ */
(() => {
  const RTABS = [['all', 'الشامل'], ['topup', 'التعبئة'], ['phones', 'الهواتف'], ['glass', 'الأنتي كاس'], ['pochette', 'البوشيط'], ['acc', 'الإكسسوارات']];
  const RSEC = { topup: ['التعبئة', '📶 التعبئة'], phones: ['الهواتف الناقصة', '📱 الهواتف'], glass: ['الأنتي كاس', '🛡️ الأنتي كاس'], pochette: ['البوشيط', '🅿️ البوشيط'], acc: ['الإكسسوارات', '🔌 الإكسسوارات'] };
  const HS_MAP = { topup: 'tp', phones: 'phones', glass: 'glass', pochette: 'case', acc: 'acc' };
  const RIN_SEC = { phones: 'phones', glass: 'glass', case: 'pochette', acc: 'acc', ag: 'acc', tp: 'topup' };
  const OPT_HS = { rq: 'req', st: 'phones', pr: 'phones', tpSum: 'tp', scTpAl: 'tp', txTpAl: 'tp', rr: 'rp', rd: 'dbt', ru: 'usd' };
  const SCOL = { topup: '#0891b2', phones: '#2563eb', glass: '#0d9488', pochette: '#db2777', acc: '#7c3aed', req: '#64748b' };
  const RD = {
    lv: 'a', dt: 1, st: 1, pr: 0, rq: 1, pn: 1, em: 0, ft: '', hs: [],
    rr: 0, rd: 0, ru: 1, nd: [], rh: 16, wa: '', stRnd: 1, tpSum: 1,
    scSum: 1, scSent: 1, scBar: 1, scRnd: 1, scTpAl: 1, txTpAl: 1, scRin: 1, scPv: 1, txSum: 1,
    ck: 'e', open: 'e', send: 'e', copy: 'e'
  };
  const MODE3 = { e: 'الجميع', a: 'المدير فقط', o: 'مخفي' };
  const rcf = () => ({ ...RD, tt: 'تقرير ' + shopName(), ...(S.cfg.rc || {}) });
  const okEdit = () => isAdmin() || !S.users.length;
  const curU = () => typeof meU == 'function' ? meU() : null;
  const curUHs = () => { const u = curU(); return (u && Array.isArray(u.hs)) ? u.hs : []; };
  const curURc = () => { const u = curU(); return (!isAdmin() && u && !u.admin && u.rc && typeof u.rc == 'object') ? u.rc : null; };
  const isLiteU = () => typeof homeLite == 'function' && homeLite();
  const secVis = k => {
    const c = rcf();
    if (c.hs.includes(k)) return false;
    if (curUHs().includes(HS_MAP[k] || k)) return false;
    const ur = curURc();
    if (ur && Array.isArray(ur.hs) && ur.hs.includes(k)) return false;
    return true;
  };
  const rcOpt = k => {
    const dep = OPT_HS[k];
    if (dep) {
      if (dep == 'phones' || dep == 'tp') { if (!secVis(dep == 'tp' ? 'topup' : dep)) return false; }
      else if (curUHs().includes(dep)) return false;
    }
    const ur = curURc();
    if (ur && ur[k] !== undefined) return !!ur[k];
    return !!rcf()[k];
  };
  const rcCan = k => {
    const c = rcf(), m = c[k] || 'e', ur = curURc();
    if (ur && ur[k] !== undefined) return !!ur[k];
    if (okEdit()) return m != 'o';
    return m == 'e';
  };
  const tpCapHid = () => !okEdit() && !!(S.cfg && S.cfg.tp && S.cfg.tp.x && S.cfg.tp.x.capH);
  const rSecs = m => m == 'all' ? ['topup', 'phones', 'glass', 'pochette', 'acc'] : [m];
  const secs = m => rSecs(m).filter(secVis);
  const curTab = () => { const f = V.rf || 'all'; return f == 'all' || !secVis(f) ? 'all' : f; };
  const curLv = () => V.rlv || rcf().lv;
  const isFiltered = () => curTab() != 'all' || curLv() != rcf().lv;
  const filterDesc = () => {
    const p = [], f = curTab(), lv = curLv();
    if (f != 'all') p.push((RTABS.find(x => x[0] == f) || [, f])[1]);
    if (lv != rcf().lv) p.push(lv == 'r' ? 'نافد فقط' : 'نافد وقارب');
    return p.join(' · ') || 'الشامل';
  };
  window.RC_U_META = {
    secs: RTABS.filter(([k]) => k != 'all'),
    hsMap: HS_MAP,
    opts: [
      ['rq', 'طلبات الزبائن', 'req'],
      ['st', 'الهواتف المتوفرة', 'phones'],
      ['pr', 'أسعار الهواتف المتوفرة', 'phones'],
      ['tpSum', 'حساب التعبئة والمجموع الكامل', 'tp'],
      ['rr', 'ملخص وبطاقة الصيانة', 'rp'],
      ['rd', 'ملخص وبطاقة الديون', 'dbt'],
      ['ru', 'تنبيه شراء المستعمل', 'usd'],
      ['scRnd', 'تنبيه الجولة اليومية على الشاشة', ''],
      ['stRnd', 'تنبيه الجولة اليومية في النص', ''],
      ['scRin', 'صندوق «ما وصل اليوم» وشارته', ''],
      ['scPv', 'بطاقة معاينة النص', ''],
      ['scSum', 'شريط ملخص الأرقام العلوي', ''],
      ['scSent', 'سطر حالة آخر إرسال', '']
    ],
    acts: [
      ['ck', 'زر ✓ (تسجيل وصول البضاعة)'],
      ['open', 'فتح بطاقة الصنف عند الضغط'],
      ['send', 'زر إرسال التقرير بالواتساب'],
      ['copy', 'زر نسخ التقرير']
    ],
    gDef: key => rcf()[key]
  };
  window.rcSet = o => { if (!okEdit()) return toast('للمدير فقط'); upd(() => { S.cfg.rc = { ...(S.cfg.rc || {}), ...o }; }); };
  window.rcReset = () => {
    if (!okEdit()) return toast('للمدير فقط');
    sure('إرجاع إعدادات التقرير اليومي إلى الوضع الافتراضي؟', 'إرجاع').then(y => { if (y) upd(() => { delete S.cfg.rc; }); });
  };
  window.rcHide = k => { const h = rcf().hs.slice(), i = h.indexOf(k); i < 0 ? h.push(k) : h.splice(i, 1); rcSet({ hs: h }); };
  window.rcPermCyc = (k, allowOff) => {
    if (!okEdit()) return toast('للمدير فقط');
    const ord = allowOff ? ['e', 'a', 'o'] : ['e', 'a'];
    const cur = rcf()[k] || 'e';
    rcSet({ [k]: ord[(ord.indexOf(cur) + 1) % ord.length] });
  };
  window.rcTt = () => { if (!okEdit()) return toast('للمدير فقط'); ask('عنوان التقرير', [{ k: 't', l: 'العنوان (فارغ = بدون عنوان)', v: rcf().tt }]).then(v => { if (v) rcSet({ tt: v.t.trim() }); }); };
  window.rcFt = () => { if (!okEdit()) return toast('للمدير فقط'); ask('عبارة آخر التقرير', [{ k: 't', l: 'مثال: شكراً — فارغ = بدون عبارة', v: rcf().ft }]).then(v => { if (v) rcSet({ ft: v.t.trim() }); }); };
  window.rcWaEd = () => {
    if (!okEdit()) return toast('للمدير فقط');
    ask('رقم واتساب المعلم (اختياري)', [{ k: 'w', l: 'يُفتح مباشرة عند إرسال التقرير الشامل (اتركه فارغاً لاختيار المحادثة يدوياً)', t: 'tel', v: rcf().wa || '' }]).then(v => {
      if (!v) return;
      const t = v.w.trim();
      if (t && waNum(t).length < 8) return toast('رقم الهاتف قصير أو غير صالح');
      rcSet({ wa: t });
    });
  };
  /* سجل ما تم تقييد وصوله اليوم (يُحفظ داخل S.cfg.rin ويتزامن تلقائياً ويُستعاد مع «تراجع») */
  window.rcLogIn = (k, ref, open, lbl, det) => {
    const now = Date.now(), cut = now - 2 * 864e5;
    S.cfg.rin = (S.cfg.rin || []).filter(x => x && x.t > cut).slice(-59);
    S.cfg.rin.push({ id: uid(), t: now, by: S.me || '', k, ref: String(ref || ''), open: String(open || ''), lbl: String(lbl || ''), det: String(det || '') });
  };
  const safeDec = s => { try { return decodeURIComponent(String(s || '')); } catch (e) { return String(s || ''); } };
  const todayRin = (tab = 'all') => {
    const d = new Date().toDateString();
    return (S.cfg.rin || []).filter(x => {
      if (!x || !x.t || new Date(x.t).toDateString() != d) return false;
      const sk = RIN_SEC[x.k];
      if (sk && !secVis(sk)) return false;
      if (tab != 'all' && sk != tab) return false;
      return true;
    }).slice().reverse();
  };
  const rinKeySet = () => {
    const s = new Set();
    todayRin('all').forEach(x => { if (x.ref) s.add(x.k + ':' + (x.k == 'ag' ? safeDec(x.ref) : x.ref)); });
    return s;
  };
  const rinKeyOf = (fn, arg, ix) => {
    if (fn == 'buyP') { const it = find(arg); return it ? 'phones:' + phGroup(it).key : ''; }
    if (fn == 'buyC') return 'case:' + arg;
    if (fn == 'buyG') {
      const i0 = find(arg), g = i0 ? S.gg.find(x => x.id == i0.gid) : S.gg.find(x => x.id == arg);
      return g ? 'glass:' + g.id + '|' + (i0 ? i0.ty : ((ix != null && ix !== '' && S.tags.glass[+ix]) || gFirstTy(g) || 'عادي')) : '';
    }
    if (fn == 'buyA') return 'acc:' + arg;
    if (fn == 'agBuy') return 'ag:' + safeDec(arg);
    if (fn == 'tpFix') return 'tp:' + arg;
    return '';
  };
  window.rcOpenRin = id => {
    if (!rcCan('open')) return;
    const x = (S.cfg.rin || []).find(r => r && r.id == id); if (!x) return toast('لم يعد هذا السجل موجوداً');
    const sk = RIN_SEC[x.k];
    if (sk && !secVis(sk)) return;
    if (x.k == 'case' && typeof csOpen == 'function') return find(x.open) ? csOpen(x.open) : toast('لم يعد هذا الصنف موجوداً');
    if (x.k == 'phones' && typeof phGO == 'function') {
      const it = find(x.open) || ph().find(i => phKey(i) == x.ref);
      return it ? phGO(it.id) : toast('لم يعد هذا الهاتف موجوداً');
    }
    if (x.k == 'glass' && typeof glOpen == 'function') {
      const p = String(x.open || '').split('|'), gid = p[0], ty = p.slice(1).join('|');
      return S.gg.some(g => g.id == gid) ? glOpen(gid, Math.max(0, S.tags.glass.indexOf(ty))) : toast('لم تعد هذه المجموعة موجودة');
    }
    if (x.k == 'acc' && typeof acOpen == 'function') return find(x.open) ? acOpen(x.open) : toast('لم يعد هذا الصنف موجوداً');
    if (x.k == 'ag' && typeof agOpen == 'function') return (typeof agD == 'function' && agD(x.open)) ? agOpen(x.open) : toast('لم تعد هذه المجموعة موجودة');
    if (x.k == 'tp' && !isLiteU()) return go('tp');
  };
  /* الضغط على سطر الصنف في شاشة التقرير يفتح بطاقته/نافذته للتفاصيل والتعديل */
  window.rcOpenItem = (fn, arg, ix) => {
    if (!rcCan('open')) return;
    if (fn == 'buyP' && typeof phGO == 'function') return secVis('phones') && find(arg) ? phGO(arg) : null;
    if (fn == 'buyC' && typeof csOpen == 'function') return secVis('pochette') && find(arg) ? csOpen(arg) : null;
    if (fn == 'buyG' && typeof glOpen == 'function') {
      if (!secVis('glass')) return;
      const i0 = find(arg), g = i0 ? S.gg.find(x => x.id == i0.gid) : S.gg.find(x => x.id == arg);
      if (!g) return;
      const ty = i0 ? i0.ty : ((ix != null && ix !== '' && S.tags.glass[+ix]) || gFirstTy(g) || 'عادي');
      return glOpen(g.id, Math.max(0, S.tags.glass.indexOf(ty)));
    }
    if (fn == 'buyA' && typeof acOpen == 'function') return secVis('acc') && find(arg) ? acOpen(arg) : null;
    if (fn == 'agBuy' && typeof agOpen == 'function') return secVis('acc') && (typeof agD == 'function' && agD(arg)) ? agOpen(arg) : null;
    if (fn == 'tpFix' && secVis('topup') && !isLiteU()) return go('tp');
  };
  const lines = lvOv => {
    const c = rcf(), lv = lvOv || curLv();
    let L = invLines(!!c.pn).concat(typeof tpLines == 'function' ? tpLines() : []);
    if (lv == 'r') L = L.filter(x => x[2] == 'r');
    return L;
  };
  window.repNeedCount = () => {
    const c = rcf();
    let L = invLines(false).concat(typeof tpLines == 'function' ? tpLines() : []).filter(x => secs('all').some(k => RSEC[k][0] == x[0]));
    if (c.lv == 'r') L = L.filter(x => x[2] == 'r');
    return L.length;
  };
  /* عدد النواقص لكل قسم (نفس حساب repNeedCount) لعرضه على أقسام الرئيسية */
  window.repNeedBy = () => {
    const c = rcf();
    let L = invLines(false).concat(typeof tpLines == 'function' ? tpLines() : []).filter(x => secs('all').some(k => RSEC[k][0] == x[0]));
    if (c.lv == 'r') L = L.filter(x => x[2] == 'r');
    const o = {}; Object.keys(RSEC).forEach(k => { o[k] = L.filter(x => x[0] == RSEC[k][0]).length; });
    return o;
  };
  const dstr = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear(); };
  const rpLine = () => {
    const i = S.rp.filter(x => x.st == 'in').length, d = S.rp.filter(x => x.st == 'rd');
    const ok = d.filter(x => x.res != 'fail' && x.res != 'ref').length, nf = d.length - ok;
    const late = d.filter(x => Date.now() - (x.t1 || x.t0) > lim('rpLate') * 864e5).length;
    return i || d.length ? 'الصيانة: ' + i + ' في المحل · ' + ok + ' جاهز للتسليم' + (nf ? ' · ' + nf + ' لم يصلح' : '') + (late ? ' (منسي ' + late + ')' : '') : '';
  };
  const dbLine = () => {
    const O = (S.debt || []).filter(x => !x.paid); if (!O.length) return '';
    const tot = Math.round(O.reduce((s, d) => s + dRem(d), 0) * 100) / 100, late = O.filter(dbtLate).length;
    return 'ديون مفتوحة: ' + O.length + ' بمجموع ' + tot + ' درهم' + (late ? ' (' + late + ' متأخر)' : '');
  };
  const sentToday = () => { const x = S.cfg.rs; return !!(x && x.t && new Date(x.t).toDateString() == new Date().toDateString()); };
  const cleanReq = s => String(s || '').replace(/(?:00)?(?:\+?(?:212|٢١٢)[\s\-.]*[0٠]?|[0٠])[\s\-.]*[567٥٦٧](?:[\s\-.]*[0-9٠-٩]){8}/g, '').replace(/\s*[-–—:]\s*$/, '').replace(/\s{2,}/g, ' ').trim();
  const tpAdjTxt = ts => {
    if (!ts || !(ts.adjList && ts.adjList.length)) return '';
    const p = [];
    if (ts.extTot > 0) p.push('تزويد خارجي +' + ts.extTot + ' درهم');
    if (ts.inTot > 0) p.push('إضافة للصندوق +' + ts.inTot + ' درهم');
    if (ts.outTot > 0) p.push('سحب المعلم −' + ts.outTot + ' درهم');
    return p.join(' · ');
  };
  const tpSumTxt = ts => {
    if (!ts || (ts.grand <= 0 && !ts.cap && ts.incomplete && !(ts.adjList && ts.adjList.length))) return '';
    const base = `حساب التعبئة: بطاقات ${ts.cardsTot} + هواتف ${ts.phonesTot} + الصندوق ${ts.cashTot} = ${ts.grand}`;
    if (tpCapHid()) return base + ' درهم' + (ts.incomplete ? ' (الجرد غير مكتمل اليوم)' : '');
    const refN = ts.expected || ts.cap;
    const adjS = ts.netAdj ? ` (المرجع ${ts.cap}${ts.netAdj > 0 ? '+' : '−'}${Math.abs(ts.netAdj)})` : '';
    if (ts.incomplete) return base + ' درهم (الجرد غير مكتمل اليوم)';
    if (ts.cap > 0) {
      if (ts.diff === 0) return base + ` من ${refN} درهم${adjS} (متوازن ✓)`;
      if (ts.diff < 0) return `⚠ ${base} من ${refN} درهم${adjS} (ناقص ${Math.abs(ts.diff)} درهم)`;
      return `${base} من ${refN} درهم${adjS} (زائد ${ts.diff} درهم)`;
    }
    return base + ' درهم';
  };
  /* حساب عدد النواقص والطلبات التي ظهرت بعد آخر إرسال اليوم */
  function newAfterSend() {
    const x = S.cfg.rs; if (!x || !x.t || !sentToday()) return 0;
    const t = x.t, c = rcf(), onlyR = c.lv == 'r', okSt = s => s != 'g' && (!onlyR || s == 'r');
    let n = 0;
    if (secVis('phones')) n += phGroupsOf(ph()).filter(g => g.cond != 'مستعمل' && !g.stp && okSt(phGSt(g)) && (g.at || 0) > t).length;
    if (secVis('glass')) S.gg.forEach(g => S.tags.glass.filter(ty => gShow(g, ty)).forEach(ty => { const i = gitem(g.id, ty); if (i && !gStop(i, g) && okSt(gSt(i, g, ty)) && (i.at || 0) > t) n++; }));
    if (secVis('pochette')) n += S.items.filter(i => i.sec == 'case' && okSt(csSt(i)) && (i.at || 0) > t).length;
    if (secVis('acc')) {
      n += S.items.filter(i => i.sec == 'acc' && !gkc(i.kind).g && okSt(acSt(i)) && (i.at || 0) > t).length;
      n += agList().filter(d => okSt(d.st) && (d.at || 0) > t).length;
    }
    if (secVis('topup') && typeof tpLines == 'function') {
      const tpIds = new Set(tpLines().filter(l => !onlyR || l[2] == 'r').map(l => (String(l[3] || '').match(/'([^']+)'/) || [])[1]).filter(Boolean));
      n += (S.tp || []).filter(r => r && tpIds.has(r.id) && (r.at || 0) > t).length;
    }
    if (rcOpt('rq')) n += (S.req || []).filter(q => (typeof rqForReport != 'function' || rqForReport(q)) && Math.max(q.la || 0, q.at || 0) > t).length;
    return n;
  }
  window.rcMark = () => { S.cfg.rs = { t: Date.now(), by: S.me }; save(); };
  function rcManualCopy(txt, waTo) {
    $('sh').innerHTML = `<div class="bar"></div><h3>نسخ التقرير يدوياً</h3>`
      + `<p class="m">تعذّر النسخ التلقائي في هذا المتصفح. اضغط «تحديد ونسخ» ثم افتح واتساب:</p>`
      + `<textarea id="rc_mc" rows="7" readonly>${esc(txt)}</textarea>`
      + `<div class="acts"><button class="btn s" onclick="finish(null)">إغلاق</button><button type="button" class="btn s" id="rc_cpb">تحديد ونسخ</button>`
      + (waTo !== null ? `<button class="btn" onclick="finish('wa')">${I('send')} فتح واتساب</button>` : '')
      + `</div>`;
    sheetOpen(w => { if (w == 'wa' && waTo !== null) location.href = 'https://wa.me/' + waTo; });
    const cp = $('rc_cpb'), ta = $('rc_mc');
    if (cp && ta) cp.onclick = () => {
      ta.focus(); ta.select();
      let ok = false; try { ok = !!(document.execCommand && document.execCommand('copy')); } catch (e) { }
      toast(ok ? 'تم النسخ — يمكنك الآن فتح واتساب' : 'اضغط مطوّلاً على النص واختر نسخ');
    };
    setTimeout(() => { if (ta) { ta.focus(); ta.select(); } }, 120);
  }
  function rcCopyFallback(txt, waTo) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        toast('التقرير طويل — تم نسخه تلقائياً، الصقه في واتساب', null, 8000);
        setTimeout(() => { location.href = 'https://wa.me/' + waTo; }, 450);
      }).catch(() => rcManualCopy(txt, waTo));
    } else {
      rcManualCopy(txt, waTo);
    }
  }
  function rcExec(kind, mode, lv) {
    const c = rcf(), txt = generateReportText(mode, lv);
    const isFull = mode == 'all' && lv == c.lv;
    if (kind == 'copy') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt)
          .then(() => toast(isFull ? 'تم نسخ التقرير الشامل' : 'تم نسخ القسم المعروض'))
          .catch(() => rcManualCopy(txt, null));
      } else {
        rcManualCopy(txt, null);
      }
      return;
    }
    if (isFull) { rcMark(); render(); }
    if (typeof stFlush == 'function') stFlush();
    const waTo = isFull && c.wa ? waNum(c.wa) : '';
    const enc = encodeURIComponent(txt);
    if (enc.length <= 3500) {
      location.href = 'https://wa.me/' + waTo + '?text=' + enc;
      return;
    }
    if (navigator.share) {
      navigator.share({ text: txt }).catch(err => {
        if (err && err.name == 'AbortError') return;
        rcCopyFallback(txt, waTo);
      });
    } else {
      rcCopyFallback(txt, waTo);
    }
  }
  function rcPickSend(kind) {
    const c = rcf();
    if (!isFiltered()) return rcExec(kind, 'all', c.lv);
    const desc = filterDesc(), isWa = kind == 'wa';
    $('sh').innerHTML = `<div class="bar"></div><h3>${isWa ? 'ماذا تريد أن ترسل بالواتساب؟' : 'ماذا تريد أن تنسخ؟'}</h3>`
      + `<p class="m">الشاشة مفلترة حالياً على «<b>${esc(desc)}</b>». اختر ما تريد:</p>`
      + `<button class="btn" onclick="finish('all')">${isWa ? I('send') + ' إرسال التقرير الشامل (كل الأقسام)' : 'نسخ التقرير الشامل (كل الأقسام)'}</button>`
      + `<button class="btn s" onclick="finish('cur')">${isWa ? 'إرسال المعروض حالياً فقط (' + esc(desc) + ')' : 'نسخ المعروض حالياً فقط (' + esc(desc) + ')'}</button>`
      + (isWa ? `<p class="m" style="text-align:center;margin-top:4px">إرسال قسم واحد لا يُسجَّل كإرسال يومي ولا يُفتح تلقائياً لرقم المعلم.</p>` : '')
      + `<div class="acts"><button class="btn s" onclick="finish(null)">إلغاء</button></div>`;
    sheetOpen(ch => {
      if (ch == 'all') rcExec(kind, 'all', c.lv);
      else if (ch == 'cur') rcExec(kind, curTab(), curLv());
    });
  }
  window.rcSend = () => { if (!rcCan('send')) return toast('إرسال التقرير غير متاح لك'); rcPickSend('wa'); };
  window.rcCopy = () => { if (!rcCan('copy')) return toast('نسخ التقرير غير متاح لك'); rcPickSend('copy'); };
  const sentLine = () => {
    const x = S.cfg.rs;
    if (!x || !x.t) return ['لم يُرسل التقرير بعد', 1];
    const t = sentToday(), d = new Date(x.t), p = n => String(n).padStart(2, '0');
    const base = 'آخر إرسال: ' + (t ? 'اليوم ' + p(d.getHours()) + ':' + p(d.getMinutes()) : fd(x.t)) + (x.by ? ' — ' + x.by : '');
    const nw = t ? newAfterSend() : 0;
    if (nw > 0) return [base + ' · وظهرت ' + arCnt(nw, 'ناقص جديد', 'ناقصان جديدان', 'نواقص جديدة', 'ناقصاً جديداً') + ' بعدها', 1];
    return [base, !t];
  };
  const cnt = (a, n) => n == '0' ? ' — نفد' : ' — العدد ' + a + n;
  const fmtT = x => {
    let s = x[1].replace(/\s—\s(?:العدد |المجموع |المتوفر )(≈?)(\d+)/, (m, a, n) => cnt(a, n)).replace(/\s—\s(\d+)$/, (m, n) => cnt('', n));
    if (x[2] == 'r' && !/نفد/.test(s)) s += ' — نفد';
    return s;
  };
  const blocks = (mode, lvOv) => {
    const L = lines(lvOv), out = [];
    secs(mode).forEach(k => {
      const ls = L.filter(x => x[0] == RSEC[k][0]).sort((a, b) => (a[2] == 'r' ? 0 : 1) - (b[2] == 'r' ? 0 : 1));
      out.push({ k, t: RSEC[k][1], ls: ls.map(x => ({ r: x[2] == 'r', s: k == 'topup' ? x[1] : fmtT(x), x })) });
    });
    if (rcOpt('rq') && mode == 'all') out.push({ k: 'req', t: 'طلبات الزبائن', ls: rqGroups(false).map(g => ({ r: 0, s: g.item + (g.n > 1 ? ' ×' + g.n : ''), id: g.ids.length == 1 ? g.ids[0] : '', item: g.item })) });
    return out;
  };
  const bd = s => {
    if (!/[A-Za-z]/.test(s)) return s;
    const w = s.replace(/[A-Za-z0-9][A-Za-z0-9+\-\/.#&' ]*/g, m => { if (!/[A-Za-z]/.test(m)) return m; const q = m.replace(/\s+$/, ''); return '\u200E' + q + '\u200E' + m.slice(q.length); });
    return s.charAt(0) == '*' ? w : '\u200F' + w + '\u200F';
  };
  window.generateReportText = function (mode = 'all', lvOv = null) {
    const c = rcf(), B = blocks(mode, lvOv), o = [], N = B.filter(b => b.k != 'req');
    const need = N.reduce((a, b) => a + b.ls.length, 0), red = N.reduce((a, b) => a + b.ls.filter(x => x.r).length, 0);
    const head = [c.tt ? '*' + c.tt + '*' : '', c.dt ? dstr() : ''].filter(Boolean).join(' — '); if (head) o.push(head);
    if (rcOpt('txSum')) {
      o.push(need ? 'المطلوب: ' + need + (red ? ' (نافد ' + red + ')' : '') : 'لا يوجد نقص حالياً');
      const W = N.filter(b => b.ls.length); if (W.length > 1) o.push(W.map(b => b.t.split(' ')[0] + b.ls.length).join('  ·  '));
    }
    if (mode == 'all') {
      if (rcOpt('rr')) { const x = rpLine(); if (x) o.push(x); }
      if (rcOpt('rd')) { const x = dbLine(); if (x) o.push(x); }
      if (rcOpt('ru') && typeof usRpLine == 'function') { const x = usRpLine(); if (x) o.push(x); }
      if (rcOpt('stRnd')) { const stl = rnd().length; if (stl) o.push('تنبيه: ' + stl + ' صنف لم يُؤكَّد منذ أكثر من ' + lim('stale') + ' أيام'); }
    }
    if ((mode == 'all' || mode == 'topup') && secVis('topup') && typeof tpSummary == 'function') {
      const ts = tpSummary();
      if (rcOpt('txTpAl')) {
        if (ts.u > 0) o.push('تنبيه تعبئة: لم تُسجَّل بعد ' + arCnt(ts.u, 'خانة', 'خانتان', 'خانات', 'خانة'));
        if (ts.stalePh) o.push('أرصدة التعبئة اليوم: مسجّل ' + ts.done + ' من ' + ts.tot + ' فقط');
      }
      if (rcOpt('tpSum')) {
        const stx = tpSumTxt(ts), atx = tpAdjTxt(ts);
        if (stx) o.push(stx);
        if (atx) o.push('حركات التعبئة اليوم: ' + atx);
        if (ts.note) o.push('ملاحظة التعبئة: ' + ts.note);
      }
    }
    B.forEach(b => {
      if (!b.ls.length && !c.em) return;
      o.push(''); o.push('*' + b.t + '*');
      if (b.ls.length) b.ls.forEach(x => {
        const txt = b.k == 'req' ? (cleanReq(x.s) || x.s) : x.s;
        o.push((b.k == 'req' ? '- ' : x.r ? '🔴 ' : '🟠 ') + txt);
      });
      else o.push('- لا نقص');
    });
    if ((mode == 'all' || mode == 'phones') && rcOpt('st') && secVis('phones')) {
      const gs = typeof stkGroups == 'function' ? stkGroups() : [];
      if (gs.length) {
        const showPr = rcOpt('pr');
        o.push(''); o.push('*الهواتف المتوفرة*');
        gs.forEach(g => {
          const cols = g.items.map(x => (x.color || 'عام') + ' ' + av(x)).join('، ');
          o.push('- ' + [g.brand, g.name, g.ram, g.cap, g.cond == 'مستعمل' && '(مستعمل)'].filter(Boolean).join(' ')
            + ' — ' + g.tot + (cols ? ' (' + cols + ')' : '')
            + (g.rs ? ' · محجوز ' + g.rs : '')
            + (showPr && g.price ? ' — ' + dh(g.price) : ''));
        });
      }
    }
    if (c.ft) { o.push(''); o.push(c.ft); }
    return o.map(bd).join('\n');
  };
  /* ---------- شاشة التقرير: عرض هيكلي نظيف بلا انقلاب BiDi + بحث فوري + سجل ما وصل اليوم ---------- */
  const SECI = { topup: 'ctopup', phones: 'cphone', glass: 'cglass', pochette: 'ccase', acc: 'cacc' };
  const secT = b => (SECI[b.k] ? I(SECI[b.k]) + ' ' : '') + esc(String(b.t).replace(/^[^\u0600-\u06FFA-Za-z0-9]+/, ''));
  function rrowBody(bk, l, fn, arg, rset, ix, showRin) {
    const isRed = l.x[2] == 'r', canO = !!(fn && rcCan('open') && !(fn == 'tpFix' && isLiteU()));
    const tap = canO ? ` class="rt-main rt-tap" onclick="rcOpenItem('${fn}','${arg}'${ix !== '' && ix != null ? ',' + ix : ''})"` : ' class="rt-main"';
    const rk = showRin ? rinKeyOf(fn, arg, ix) : '', rinTag = rk && rset && rset.has(rk) ? `<span class="rin-b">وصل اليوم</span>` : '';
    if (bk == 'phones' && fn == 'buyP') {
      const it = find(arg);
      if (it) {
        const g = phGroup(it), mem = memBadge(g.ram, g.cap);
        const cls = g.items.map(x => `${x.color || 'عام'} (${av(x)})`).join('، ');
        const stH = g.tot <= 0 ? 'نفد' : 'العدد ' + g.tot;
        return `<div${tap}><div class="rt-line1"><bdi>${esc(g.brand + ' ' + g.name)}</bdi>${mem}${rinTag}</div><div class="rt-sub">الألوان: ${esc(cls)}${g.rs ? ' · محجوز ' + g.rs : ''}</div></div><span class="rt-st ${isRed ? 'r' : ''}">${stH}</span>`;
      }
    }
    if (bk == 'glass') {
      const segs = String(l.s || '').split(' — '), head = segs[0] || '', stRaw = segs.slice(1).join(' — ');
      const cIdx = head.indexOf(': ');
      const ty = cIdx > 0 ? head.slice(0, cIdx) : '', ms = cIdx > 0 ? head.slice(cIdx + 2) : head;
      const modsH = ms.split(' / ').map(m => `<bdi>${esc(m)}</bdi>`).join(' / ');
      const dm = stRaw.match(/^(.*?)\s*\((.+)\)\s*$/), stMain = dm ? dm[1] : stRaw;
      const detH = dm ? dm[2].split(' · ').map(q => { const k = q.indexOf(': '); return k > 0 ? esc(q.slice(0, k + 1)) + ' <bdi>' + esc(q.slice(k + 2)) + '</bdi>' : esc(q); }).join(' · ') : '';
      const stH = esc(stMain || (isRed ? 'نفد' : 'قارب')).replace(/(≈?[0-9٠-٩]+)/, '<bdi class="ltr">$1</bdi>');
      return `<div${tap}><div class="rt-line1">${ty ? `<span class="tag">${esc(ty)}</span>` : ''}${modsH}${rinTag}</div>${detH ? `<div class="rt-sub">${detH}</div>` : ''}</div><span class="rt-st ${isRed ? 'r' : ''}">${stH}</span>`;
    }
    if (bk == 'topup') {
      const segs = String(l.s || '').split(' — '), op = segs[0] || '', rest = segs.slice(1);
      if (rest.length >= 2) {
        const stTxt = rest.pop();
        return `<div${tap}><div class="rt-line1"><bdi>${esc(op)}</bdi><span>— ${esc(rest.join(' — '))}</span>${rinTag}</div></div><span class="rt-st ${isRed ? 'r' : ''}">${esc(stTxt)}</span>`;
      }
      const pTxt = rest[0] || '';
      const pm = pTxt.match(/^(.+?)\s+(\d+(?:\.\d+)?\s*درهم)(?:\s*\(([^)]+)\))?$/);
      if (pm) return `<div${tap}><div class="rt-line1"><bdi>${esc(op)}</bdi><span>— ${esc(pm[1])}</span>${rinTag}</div>${pm[3] ? `<div class="rt-sub">آخر تسجيل: ${esc(pm[3])}</div>` : ''}</div><span class="rt-st ${isRed ? 'r' : ''}">${esc(pm[2])}</span>`;
    }
    if (bk == 'pochette') {
      const segs = String(l.s || '').split(' — '), nm = segs[0] || '', det = segs.slice(1).join(' · ');
      return `<div${tap}><div class="rt-line1"><bdi>${esc(nm)}</bdi>${rinTag}</div>${det ? `<div class="rt-sub">${esc(det)}</div>` : ''}</div><span class="rt-st ${isRed ? 'r' : ''}">${isRed ? 'نفد' : 'قارب'}</span>`;
    }
    const segs = String(l.s || '').split(' — '), nm = segs[0] || '';
    let stTxt = isRed ? 'نفد' : 'قارب', subs = [];
    segs.slice(1).forEach(s => {
      if (/^(?:العدد\s*≈?[0-9٠-٩]+|المجموع\s*≈?[0-9٠-٩]+|نفد|قارب النفاد)$/.test(s.trim())) stTxt = s.trim();
      else subs.push(s);
    });
    const stH = esc(stTxt).replace(/(≈?[0-9٠-٩]+)/, '<bdi class="ltr">$1</bdi>');
    return `<div${tap}><div class="rt-line1"><bdi>${esc(nm)}</bdi>${rinTag}</div>${subs.length ? `<div class="rt-sub">${esc(subs.join(' · '))}</div>` : ''}</div><span class="rt-st ${isRed ? 'r' : ''}">${stH}</span>`;
  }
  const rrow = (bk, l, rset, showRin, canCk) => {
    const act = l.x[3] || '';
    const m = act.match(/^([a-zA-Z]+)\('([^']*)'(?:\s*,\s*(\d+))?\)$/);
    const fn = m ? m[1] : '', arg = m ? m[2] : '', ix = m && m[3] !== undefined ? m[3] : '';
    return `<div class="rrow ${l.x[2] == 'r' ? 'r' : ''}"><span class="dotl" style="background:${DT[l.x[2]]}"></span>${rrowBody(bk, l, fn, arg, rset, ix, showRin)}${canCk ? `<button class="rck" aria-label="تسجيل وصول البضاعة" onclick="${act}">${I('check')}</button>` : ''}</div>`;
  };
  const stkGroupRow = (g, showPr) => {
    const f0 = g.items[0], canO = rcCan('open'), act = canO ? ` onclick="${g.cond == 'مستعمل' ? `phOpen('${f0.id}')` : `phGO('${f0.id}')`}"` : '';
    const dots = g.items.map(x => `<span class="csw"><span class="csd sm" style="background:${csBg(x.color)};color:${csInk(x.color)}">${av(x)}</span><small class="m">${esc(x.color || 'عام')}</small></span>`).join('');
    return `<div class="rrow" style="flex-wrap:wrap"><div class="rt-main${canO ? ' rt-tap' : ''}"${act}><div class="rt-line1"><bdi>${esc(g.brand + ' ' + g.name)}</bdi>${memBadge(g.ram, g.cap)}${g.cond == 'مستعمل' ? '<span class="phk c">مستعمل</span>' : ''}</div>${g.rs ? `<div class="rt-sub">المتاح ${g.tot} · محجوز ${g.rs}</div>` : ''}</div><div class="cs-sws"${act}>${dots}</div>${showPr && g.price ? prBadge(g.price) : ''}</div>`;
  };
  function rinBoxHtml(list) {
    if (!list.length) return '';
    const canO = rcCan('open');
    return `<details class="card rin-box"><summary><b>${I('check')} ما تم تقييد وصوله اليوم (${list.length})</b><span class="m">للمراجعة</span></summary><div class="rlist" style="padding:4px 0 0">`
      + list.map(x => {
        const click = canO && !(x.k == 'tp' && isLiteU()) ? ` onclick="rcOpenRin('${x.id}')"` : '';
        return `<div class="rin-row"${click}><div class="f1"><b><bdi>${esc(x.lbl)}</bdi></b><div class="m">${esc(x.det)}</div></div><div class="rin-meta"><bdi class="ltr">${fdTime(x.t)}</bdi>${x.by ? `<small>${esc(x.by)}</small>` : ''}</div></div>`;
      }).join('')
      + `</div></details>`;
  }
  function tpReportBox(ts) {
    if (!ts || (ts.grand <= 0 && !ts.cap && ts.incomplete && !(ts.adjList && ts.adjList.length))) return '';
    const hidC = tpCapHid();
    let badge = '';
    const refN = ts.expected || ts.cap;
    if (ts.incomplete) badge = '<span class="rp-badge warn">جرد غير مكتمل</span>';
    else if (!hidC && ts.cap > 0) {
      if (ts.diff === 0) badge = '<span class="rp-badge ok">متوازن ✓</span>';
      else if (ts.diff < 0) badge = `<span class="rp-badge bad">ناقص <bdi>${Math.abs(ts.diff)} درهم</bdi></span>`;
      else badge = `<span class="rp-badge ok">زائد <bdi>${ts.diff} درهم</bdi></span>`;
    }
    const atx = tpAdjTxt(ts), goTp = !isLiteU() && rcCan('open');
    return `<div class="card${goTp ? ' rp-click' : ''}"${goTp ? ' onclick="go(\'tp\')"' : ''}>`
      + `<div class="row2"><b>${I('ctopup')} حساب التعبئة</b>${badge}</div>`
      + `<div class="m" style="margin-top:4px">بطاقات <bdi>${ts.cardsTot}</bdi> + هواتف <bdi>${ts.phonesTot}</bdi> + الصندوق <bdi>${ts.cashTot}</bdi> = <b><bdi>${ts.grand} درهم</bdi></b>${!hidC && ts.cap > 0 ? ` (من أصل <bdi>${refN} درهم</bdi>)` : ''}</div>`
      + (atx ? `<div class="m" style="margin-top:4px">${esc(atx)}</div>` : '')
      + (ts.note ? `<div class="rs" style="margin-top:4px">${I('chat')} ${esc(ts.note)}</div>` : '')
      + `</div>`;
  }
  function repBodyHtml(F, lv, rq) {
    const c = rcf(), nq = nz(rq || ''), B = blocks(F, lv), showRin = rcOpt('scRin'), rset = showRin ? rinKeySet() : null, tin = showRin ? todayRin(F) : [], canCk = rcCan('ck');
    let h = '';
    if (!nq && F == 'all' && rcOpt('scRnd')) {
      const stl = rnd().length;
      if (stl) h += `<div class="card ntc"><span class="f1">${I('alert')} ${stl} صنف لم يُؤكَّد منذ أكثر من ${lim('stale')} أيام</span>${!isLiteU() ? '<button class="btn sm" onclick="go(\'jl\')">افتح الجولة</button>' : ''}</div>`;
    }
    if (!nq && (F == 'all' || F == 'topup') && secVis('topup') && typeof tpSummary == 'function') {
      const ts = tpSummary();
      if (rcOpt('scTpAl') && (ts.u > 0 || ts.stalePh || ts.cashMiss || ts.cashOld)) {
        const msgs = [];
        if (ts.u > 0) msgs.push('لم تُسجَّل ' + arCnt(ts.u, 'خانة', 'خانتان', 'خانات', 'خانة'));
        if (ts.stalePh) msgs.push('أرصدة اليوم: ' + ts.done + ' من ' + ts.tot);
        if (ts.cashMiss) msgs.push('صندوق التعبئة غير مسجّل');
        else if (ts.cashOld) msgs.push('صندوق التعبئة لم يُؤكَّد اليوم');
        h += `<div class="card ntc"><span class="f1">${I('alert')} <b>التعبئة:</b> ${esc(msgs.join(' · '))}</span>${!isLiteU() && rcCan('open') ? '<button class="btn s sm" onclick="go(\'tp\')">افتح التعبئة</button>' : ''}</div>`;
      }
      if (rcOpt('tpSum')) h += tpReportBox(ts);
    }
    if (!nq && F == 'all' && rcOpt('ru')) {
      if (!isLiteU() && rcCan('open') && typeof usRpHtml == 'function') h += usRpHtml();
      else if (typeof usRpLine == 'function') { const ul = usRpLine(); if (ul) h += `<div class="card ntc"><span class="f1">${I('alert')} ${esc(ul)}</span></div>`; }
    }
    if (!nq && tin.length) h += rinBoxHtml(tin);
    let anyRow = false;
    const delOk = typeof rqCanDel != 'function' || rqCanDel(), lite = isLiteU();
    B.forEach(b => {
      const src = nq ? b.ls.filter(l => nzHit(nz(l.s), rq, nq)) : b.ls;
      const ex = !!nq || EXP['r_' + b.k], L = !ex && src.length > 6 ? src.slice(0, 5) : src;
      let x = '';
      if (b.k == 'req') {
        x = L.map(l => {
          const q0 = l.id && (S.req || []).find(r => r.id == l.id), ph = q0 ? rqGet(q0).tel : '';
          const actBtns = l.id
            ? (q0 && !q0.nt ? `<button class="btn s sm" onclick="rqMark('${l.id}')">✓ أُبلغ</button>` : (q0 && q0.nt ? `<span class="jl-ok">أُبلغ ✓</span>` : ''))
              + (delOk ? `<button class="btn s sm del" onclick="rqD('${l.id}')">مسح</button>` : '')
            : (!lite ? `<button class="btn s sm" onclick="rqOpenQ('${agEnc(l.item || '')}')">فتح</button>` : '');
          return `<div class="rrow col"><div class="row2"><span class="rt">${esc(l.s)}</span>${actBtns ? `<div class="row2">${actBtns}</div>` : ''}</div>${ph ? `<div class="sub"><a href="tel:${esc(ph)}" class="btn s sm rp-icb" onclick="rqCalled('${l.id}')">${I('phone')} اتصال</a><button class="btn sm" onclick="rqWA('${l.id}')">${I('send')} إبلاغ واتساب</button></div>` : ''}</div>`;
        }).join('') + (!nq && src.length > 6 ? `<button class="tag" style="width:100%;justify-content:center;margin:6px 0 0" onclick="toggleExp('r_${b.k}')">${ex ? 'طيّ ▴' : 'عرض الباقي (+' + (src.length - 5) + ') ▾'}</button>` : '');
      } else {
        x = L.map(l => rrow(b.k, l, rset, showRin, canCk)).join('') + (!nq && src.length > 6 ? `<button class="tag" style="width:100%;justify-content:center;margin:6px 0 0" onclick="toggleExp('r_${b.k}')">${ex ? 'طيّ ▴' : 'عرض الباقي (+' + (src.length - 5) + ') ▾'}</button>` : '');
      }
      if (x) {
        anyRow = true;
        h += `<h3 class="sch" style="--sc:${SCOL[b.k] || '#64748b'}">${secT(b)} <span class="m">(${src.length})</span></h3><div class="card rlist sx" style="--sc:${SCOL[b.k] || '#64748b'}">${x}</div>`;
      } else if (c.em && !nq) {
        anyRow = true;
        h += `<h3>${secT(b)}</h3><p class="m">لا نقص</p>`;
      }
    });
    if ((F == 'all' || F == 'phones') && rcOpt('st') && secVis('phones')) {
      const gs0 = typeof stkGroups == 'function' ? stkGroups() : [];
      const gs = nq ? gs0.filter(g => nzHit(nz([g.brand, g.name, g.ram, g.cap, g.items.map(x => x.color).join(' ')].join(' ')), rq, nq)) : gs0;
      if (gs.length) {
        anyRow = true;
        const showPr = rcOpt('pr');
        h += '<h3>الهواتف المتوفرة <span class="m">(' + gs.length + ')</span></h3><div class="card rlist">' + gs.map(g => stkGroupRow(g, showPr)).join('') + '</div>';
      }
    }
    if (!anyRow) h += emptyBox(nq ? 'لا توجد نتائج مطابقة داخل التقرير' : 'لا يوجد نقص في المخزون حالياً ✓', nq ? 'جرّب كلمة أخرى أو امسح البحث' : 'جميع الأصناف المتاحة لك متوفرة فوق الحد المطلوب');
    if (!nq && rcOpt('scPv')) {
      const pvWarn = isFiltered() ? `<div class="rs" style="margin-top:6px">المعاينة تعرض الفلتر الحالي (${esc(filterDesc())}) — عند الضغط على إرسال أو نسخ يمكنك اختيار الشامل أو هذا القسم.</div>` : '';
      h += `<details class="card" style="margin-top:14px"><summary><b>معاينة النص</b>${isFiltered() ? `<span class="m">${esc(filterDesc())}</span>` : ''}</summary>${pvWarn}<div class="rp-pre">${esc(generateReportText(F, lv))}</div></details>`;
    }
    return h;
  }
  window.rcSearch = q => {
    V.rq = q;
    const cBtn = $('rep_q_clr'); if (cBtn) cBtn.hidden = !String(q || '').trim();
    const b = $('rep_body'); if (b) b.innerHTML = repBodyHtml(curTab(), curLv(), q);
  };
  window.rcSearchClr = () => {
    const inp = $('rep_q'); if (inp) { inp.value = ''; inp.focus(); }
    rcSearch('');
  };
  VW.rep = () => {
    const c = rcf(), F = curTab(), lv = curLv(), rq = V.rq || '';
    const tabs = RTABS.filter(([k]) => k == 'all' || secVis(k));
    const AL = invLines(!!c.pn).concat(typeof tpLines == 'function' ? tpLines() : []).filter(x => secs('all').some(k => RSEC[k][0] == x[0]));
    const red = AL.filter(x => x[2] == 'r').length, yel = AL.length - red, sl = sentLine();
    const showReq = rcOpt('rq'), reqN = showReq ? (typeof rqForReport == 'function' ? (S.req || []).filter(rqForReport).length : (S.req || []).length) : 0;
    let h = '';
    if (rcOpt('scSum')) h += `<div class="qbar rsum${showReq ? '' : ' dbt-sum'}"><div class="qpill al"><div class="qn">${red}</div><div class="ql">نافد</div></div><div class="qpill wn"><div class="qn">${yel}</div><div class="ql">قارب النفاد</div></div>${showReq ? `<div class="qpill ${reqN ? 'rp' : 'ok'}"><div class="qn">${reqN}</div><div class="ql">طلبات الزبائن</div></div>` : ''}</div>`;
    if (rcOpt('scSent')) h += `<div class="rsent ${sl[1] ? 'w' : ''}">${esc(sl[0])}</div>`;
    if (rcOpt('rr')) { const x = rpLine(); if (x) h += `<div class="card row2">${I('tool')}<span class="f1">${esc(x)}</span>${!isLiteU() && rcCan('open') ? '<button class="btn s sm" onclick="go(\'rp\')">افتح</button>' : ''}</div>`; }
    if (rcOpt('rd')) { const x = dbLine(); if (x) h += `<div class="card row2">${I('wallet')}<span class="f1">${esc(x)}</span>${!isLiteU() && rcCan('open') ? '<button class="btn s sm" onclick="go(\'dbt\')">افتح</button>' : ''}</div>`; }
    if (rcOpt('scBar')) {
      h += `<div class="sec-panel">`
        + (tabs.length > 2 ? `<div class="sec-tags">${tabs.map(([k, l]) => `<button class="tag ${F === k ? 'on' : ''}" onclick="V.rf='${k}';render()">${l}</button>`).join('')}</div>` : '')
        + `<div class="sec-toolbar"><div class="seg-group"><button type="button" class="seg-btn ${lv == 'a' ? 'on' : ''}" onclick="V.rlv='a';render()">نافد وقارب</button><button type="button" class="seg-btn ${lv == 'r' ? 'on' : ''}" onclick="V.rlv='r';render()">نافد فقط</button></div>${okEdit() ? `<button type="button" class="tool-pill" onclick="go('st_rep')">${I('sl')} تخصيص</button>` : ''}</div>`
        + `<div class="q-wrap" style="margin-top:7px"><input id="rep_q" placeholder="ابحث داخل التقرير: موديل، لون، كابل..." value="${esc(rq)}" oninput="rcSearch(this.value)"><button id="rep_q_clr" type="button" class="q-clr" ${rq ? '' : 'hidden'} onclick="rcSearchClr()" aria-label="مسح البحث">✕</button></div>`
        + `</div>`;
    }
    h += `<div id="rep_body">${repBodyHtml(F, lv, rq)}</div>`;
    const canS = rcCan('send'), canC = rcCan('copy');
    if (canS || canC) h += `<div class="rbar">${canS ? `<button class="btn" onclick="rcSend()">${I('send')} إرسال بالواتساب</button>` : ''}${canC ? `<button class="btn ${canS ? 's' : ''}" onclick="rcCopy()">نسخ</button>` : ''}</div>`;
    return { t: 'التقرير اليومي', h };
  };
  /* ---------- إعدادات التقرير ---------- */
  const tog = (l, k, sub) => swRow(l, 'rcSet({' + k + ':' + (rcf()[k] ? 0 : 1) + '})', !!rcf()[k], sub);
  window.rcRh = () => { if (!okEdit()) return toast('للمدير فقط'); ask('ساعة بدء التذكير', [{ k: 'h', l: 'من 0 إلى 23 (مثال: 16)', v: String(rcf().rh) }]).then(v => { const h = v && parseInt(dg(v.h), 10); if (h >= 0 && h <= 23) rcSet({ rh: h }); }); };
  VW.st_rep = () => {
    const c = rcf(), od = offDays();
    return {
      t: 'التقرير اليومي', h: '<p class="m">هذه الإعدادات تحدد ما يظهر في التقرير ونصّ الواتساب، وتنطبق على كل الأجهزة. ويمكن تخصيص استثناءات لكل موظف من «المستخدمون ← صلاحيات».</p>'
        + '<h3>العنوان والتوقيع</h3>' + row('عنوان التقرير', 'rcTt()', c.tt || 'بدون') + tog('إظهار التاريخ بجانب العنوان', 'dt') + row('عبارة في آخر التقرير', 'rcFt()', c.ft || 'بدون')
        + '<h3>ما الذي يُدرج</h3>' + tog('قائمة الهواتف المتوفرة', 'st') + (c.st ? tog('أسعار الهواتف المتوفرة', 'pr') : '') + tog('طلبات الزبائن', 'rq') + tog('ملاحظات البوشيط (باقي / خاصنا)', 'pn') + tog('إظهار الأقسام التي لا نقص فيها', 'em')
        + '<h3>عناصر المتابعة الإضافية</h3>'
        + tog('ملخص حساب التعبئة والمجموع الكامل', 'tpSum')
        + tog('سطر وبطاقة الصيانة (في المحل / جاهز / لم يصلح / منسي)', 'rr')
        + tog('سطر وبطاقة الديون المفتوحة', 'rd')
        + tog('تنبيه شراء المستعمل غير المدخل للمخزون', 'ru')
        + tog('تنبيه الجولة اليومية (أصناف غير مؤكدة) في النص', 'stRnd')
        + '<h3>الإرسال والتذكير</h3>' + row('رقم واتساب المعلم (اختياري)', 'rcWaEd()', c.wa || 'اختيار يدوي') + tog('تذكير في الرئيسية إن لم يُرسل التقرير اليوم', 'rm') + row('ساعة بدء التذكير', 'rcRh()', c.rh + ':00')
        + row('أيام عطلة المحل (بلا تذكير)', "go('st_shop')", od.length ? arCnt(od.length, 'يوم', 'يومان', 'أيام') : 'لا عطلة')
        + '<h3>المستوى الافتراضي</h3><div style="display:flex;gap:6px;margin-bottom:10px"><button class="tag ' + (c.lv == 'a' ? 'on' : '') + '" onclick="rcSet({lv:\'a\'})">النافد وقارب النفاد</button><button class="tag ' + (c.lv == 'r' ? 'on' : '') + '" onclick="rcSet({lv:\'r\'})">النافد فقط</button></div>'
        + '<h3>الأقسام الظاهرة في التقرير</h3>' + RTABS.filter(([k]) => k != 'all').map(([k, l]) => swRow(l, "rcHide('" + k + "')", !c.hs.includes(k))).join('')
        + '<details class="card" style="margin-top:12px"><summary><b>تخصيص متقدم للشاشة والنص والصلاحيات</b></summary><div style="margin-top:8px">'
        + '<h3>عناصر شاشة التقرير</h3>'
        + tog('شريط ملخص الأرقام العلوي (نافد / قارب / طلبات)', 'scSum')
        + tog('سطر حالة آخر إرسال والتنبيه بعده', 'scSent')
        + tog('شريط التبويبات والفلترة والبحث داخل الشاشة', 'scBar')
        + tog('تنبيه الجولة اليومية على الشاشة', 'scRnd')
        + tog('تنبيه حالة التعبئة غير المكتملة على الشاشة', 'scTpAl')
        + tog('صندوق «ما تم تقييد وصوله اليوم» وشارة «وصل اليوم»', 'scRin')
        + tog('بطاقة «معاينة النص» أسفل التقرير', 'scPv')
        + '<h3>عناصر نص الواتساب</h3>'
        + tog('سطر «المطلوب: X» وملخص أعداد الأقسام', 'txSum')
        + tog('سطر تنبيه التعبئة غير المكتملة في النص', 'txTpAl')
        + '<h3>الصلاحيات العامة في التقرير</h3>'
        + row('زر ✓ (تسجيل وصول البضاعة)', "rcPermCyc('ck',1)", MODE3[c.ck || 'e'])
        + row('فتح بطاقة الصنف عند الضغط على سطره', "rcPermCyc('open',1)", MODE3[c.open || 'e'])
        + row('زر «إرسال بالواتساب»', "rcPermCyc('send',0)", MODE3[c.send || 'e'])
        + row('زر «نسخ التقرير»', "rcPermCyc('copy',0)", MODE3[c.copy || 'e'])
        + '</div></details>'
        + `<div style="margin-top:14px"><button class="btn s" onclick="rcReset()">إرجاع الإعدادات الافتراضية</button></div>`
    };
  };
  window.rcSkip = () => sure('لن يُرسل تقرير اليوم؟ سيختفي التذكير حتى الغد.', 'نعم، لا تقرير اليوم', false).then(ok => {
    if (!ok) return;
    S.cfg.rx = new Date().toDateString(); save(); render();
    toast('أُلغي تذكير اليوم', () => { delete S.cfg.rx; });
  });
  HOME.top.push(() => {
    const c = rcf(), d = new Date();
    if (!c.rm || (typeof noRem == 'function' && noRem()) || isLiteU() || curUHs().includes('rep') || !rcCan('send') || sentToday() || isOffDay(d) || d.getHours() < c.rh || S.cfg.rx == d.toDateString()) return '';
    return `<div class="card row2">${I('alert')}<span class="f1">لم يُرسل تقرير اليوم بعد</span><button class="btn sm" onclick="go('rep')">افتح التقرير</button><button class="btn s sm" aria-label="لا تقرير اليوم" onclick="rcSkip()">✕</button></div>`;
  });
  MORE.push({ g: 'work', o: 20, ao: 1, l: 'التقرير اليومي', d: 'ما يظهر في التقرير ونص الواتساب، رقم المعلم، وتذكير الإرسال', fn: "go('st_rep')" });
})();