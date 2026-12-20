/* تقرير الجهة الداعمة: تقرير شهري (الأسبوع الأول من كل شهر) أو ربعي (خطة الرقابة والتقييم) يُجمع من صفحات الموقع:
   القبول، الخريجون والشهادات، الأثر والرضا، المناهج والحقائب، المشتريات، التراخيص، الإعلام. السرد (ما نُفّذ، التحديات، خطة القادم)
   يكتبه المنسق ويُحفظ لكل فترة. يخرج Word وPDF على الترويسة الرسمية، وبعد التسليم يُسجَّل في «الإعلام والتوثيق». أعداد فقط بلا أسماء أفراد. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthName = (ym) => { const [y, m] = String(ym).split("-"); return MONTHS[+m - 1] ? MONTHS[+m - 1] + " " + y : ym; };
  const num = (v) => { const n = Math.round(Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""))); return isFinite(n) && n > 0 ? n : 0; };
  const f2 = (n) => (Math.round(n * 100) / 100).toFixed(2);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "—");
  const fmt = (n) => (App.ui.fmt ? App.ui.fmt(n) : String(n));
  const PROJECT = "مشروع التمكين الاقتصادي للفئات الأشد ضعفاً والأشخاص ذوي الإعاقة في قطاع غزة";
  let type = "month", period = "", stage = "";

  const lastMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return iso(d).slice(0, 7); };
  /* الربع الذي يحوي الشهر: 2026-Q4 */
  const quarterOf = (ym) => { const [y, m] = ym.split("-").map(Number); return y + "-Q" + (Math.floor((m - 1) / 3) + 1); };
  const qMonths = (q) => { const [y, n] = q.split("-Q").map(Number); return [0, 1, 2].map((i) => y + "-" + String(n * 3 - 2 + i).padStart(2, "0")); };
  const key = () => type + ":" + curPeriod();
  const curPeriod = () => { const p = period || lastMonth(); return type === "quarter" ? quarterOf(p) : p; };
  const periodLabel = () => (type === "quarter" ? "الربع " + curPeriod().split("-Q")[1] + " من " + curPeriod().split("-Q")[0] + " (" + qMonths(curPeriod()).map((m) => MONTHS[+m.split("-")[1] - 1]).join("، ") + ")" : monthName(curPeriod()));
  const kindName = () => (type === "quarter" ? "خطة الرقابة والتقييم" : "تقرير إعلامي شهري");

  const drafts = () => { const s = App.store.get(); s.donorReports = s.donorReports && typeof s.donorReports === "object" && !Array.isArray(s.donorReports) ? s.donorReports : {}; return s.donorReports; };
  const draft = () => drafts()[key()] || {};
  const save = () => App.store.save();
  const stagesAll = () => [...new Set([].concat(
    App.admissions ? App.admissions.rows().map((x) => x.stage) : [], App.graduates ? App.graduates.rows().map((x) => x.stage) : [], App.impact ? App.impact.rows().map((x) => x.stage) : []).filter(Boolean))];
  const curStage = () => stage || (App.trackStats && App.trackStats.stage ? App.trackStats.stage() : "") || stagesAll().slice(-1)[0] || "";
  const lines = (t) => String(t || "").split(/\r?\n/).map((x) => x.replace(/^[\s\-•*]+/, "").trim()).filter(Boolean);

  /* مقتطفات الأرقام لكل قسم؛ تُرجع null إن لم تُسجَّل بيانات */
  function data() {
    const st = curStage(), m = qMonths && type === "quarter" ? qMonths(curPeriod()) : [curPeriod()], inPeriod = (d) => d && m.includes(String(d).slice(0, 7));
    const adm = App.admissions ? App.admissions.rows().filter((x) => x.stage === st) : [], grd = App.graduates ? App.graduates.rows().filter((x) => x.stage === st) : [], imp = App.impact ? App.impact.rows().filter((x) => x.stage === st) : [];
    const media = App.media ? App.media.items().filter((x) => x.status === "published" && inPeriod(x.date)) : [];
    const sess = App.admissions ? App.admissions.sessions().filter((x) => x.stage === st && inPeriod(x.date)) : [];
    return { st, m, adm, grd, imp, media, sess, cur: App.curriculum ? App.curriculum.list() : [], pur: App.purchases ? App.purchases.stats() : null, lic: App.licenses ? App.licenses.stats() : null, impS: App.impact && imp.length ? App.impact.summary(st) : null };
  }
  /* مسودة تلقائية لـ«ما نُفّذ» من الصفحات، يعدّلها المنسق */
  function autoDone() {
    const d = data(), out = [], sum = (l, k) => l.reduce((a, x) => a + num(x[k]), 0);
    if (d.adm.length) out.push("استقبال الطلبات وفرزها في " + d.adm.length + " مسارات: " + fmt(sum(d.adm, "appsM") + sum(d.adm, "appsF")) + " طلباً لـ" + fmt(sum(d.adm, "seats")) + " مقعداً، وقُبل " + fmt(sum(d.adm, "accepted")) + " متدرباً.");
    if (d.sess.length) out.push("عُقدت " + d.sess.length + " جلسة مقابلة واختبار خلال الفترة.");
    if (d.grd.length && sum(d.grd, "completed")) out.push("أتمّ " + fmt(sum(d.grd, "completed")) + " متدرباً متطلبات التخرج، وطُبعت " + fmt(sum(d.grd, "printed")) + " شهادة وسُلّمت " + fmt(sum(d.grd, "delivered")) + ".");
    if (d.impS && d.impS.imp != null) out.push("قياس الأثر: ارتفع المتوسط من " + f2(d.impS.pre) + " إلى " + f2(d.impS.post) + " (" + (d.impS.imp >= 0 ? "+" : "") + d.impS.imp + "%)، ورضا المتدربين " + (d.impS.sat ? f2(d.impS.sat) + " من 5" : "غير مسجَّل") + ".");
    if (d.media.length) out.push("نُشرت " + d.media.length + " مادة إعلامية عبر قنوات المشروع.");
    if (d.pur && d.pur.n) out.push("المشتريات: " + d.pur.done + " طلب مكتمل التوريد و" + (d.pur.wait + d.pur.run) + " قيد الإجراء.");
    return out;
  }

  function blocks() {
    const d = data(), dr = draft(), B = [], P = () => B.push({ kind: "para", text: "" }), H = (t) => B.push({ kind: "bold", text: t }), L = (t) => B.push({ kind: "para", text: t });
    const sum = (l, k) => l.reduce((a, x) => a + num(x[k]), 0), s = App.store.get();
    B.push({ kind: "title", text: (type === "quarter" ? "خطة الرقابة والتقييم الربعية" : "التقرير الإعلامي والإداري الشهري") });
    B.push({ kind: "meta", text: "الفترة: " + periodLabel() + " — " + (d.st || "") + " — التاريخ: " + (App.ui.formatDate ? App.ui.formatDate(today()) || today() : today()), sizePt: 12 }); P();
    B.push({ kind: "bold", text: PROJECT }); P();
    H("أولاً: ما تم تنفيذه خلال الفترة");
    (lines(dr.done).length ? lines(dr.done) : ["لم يُدخل سرد بعد."]).forEach((x, i) => L((i + 1) + ". " + x)); P();
    H("ثانياً: القبول والمقاعد");
    if (d.adm.length) {
      B.push({ kind: "table", headers: ["المسار", "المقاعد", "الطلبات", "المرشحون", "المقبولون", "نسبة الامتلاء"], widths: [0.34, 0.11, 0.13, 0.14, 0.14, 0.14], align: [null, "center", "center", "center", "center", "center"],
        rows: d.adm.map((x) => [x.track, fmt(num(x.seats)), fmt(num(x.appsM) + num(x.appsF)), fmt(num(x.candM) + num(x.candF)), fmt(num(x.accepted)), pct(num(x.accepted), num(x.seats))]).concat([["المجموع", fmt(sum(d.adm, "seats")), fmt(sum(d.adm, "appsM") + sum(d.adm, "appsF")), fmt(sum(d.adm, "candM") + sum(d.adm, "candF")), fmt(sum(d.adm, "accepted")), pct(sum(d.adm, "accepted"), sum(d.adm, "seats"))]]) });
      if (d.sess.length) L("جلسات المقابلات والاختبارات خلال الفترة: " + d.sess.length + ".");
    } else L("لا بيانات قبول مسجَّلة لهذه المرحلة."); P();
    H("ثالثاً: الخريجون والشهادات");
    if (d.grd.length) B.push({ kind: "table", headers: ["المسار", "أتمّوا", "طُبعت", "وُقّعت", "سُلّمت", "نموذج الوزارة"], widths: [0.34, 0.11, 0.12, 0.12, 0.12, 0.19], align: [null, "center", "center", "center", "center", "center"],
      rows: d.grd.map((x) => [x.track, fmt(num(x.completed)), fmt(num(x.printed)), fmt(num(x.signed)), fmt(num(x.delivered)), x.sentDate ? "أُرسل" : "لم يُرسل"]) });
    else L("لا بيانات شهادات مسجَّلة لهذه المرحلة."); P();
    H("رابعاً: أثر التدريب ورضا المتدربين");
    if (d.imp.length) {
      B.push({ kind: "table", headers: ["المسار", "قبلي", "بعدي", "التحسن", "الكسب", "الرضا"], widths: [0.34, 0.11, 0.11, 0.14, 0.12, 0.18], align: [null, "center", "center", "center", "center", "center"],
        rows: d.imp.map((x) => { const p = App.impact.improve(x), g = App.impact.gain(x); return [x.track, x.pre ? f2(x.pre) : "—", x.post ? f2(x.post) : "—", p == null ? "—" : (p >= 0 ? "+" : "") + p + "%", g == null ? "—" : f2(g), x.sat ? f2(x.sat) : "—"]; }) });
      if (d.impS && d.impS.imp != null) L("متوسط المشروع المرجّح: من " + f2(d.impS.pre) + " إلى " + f2(d.impS.post) + " بنسبة تحسن " + d.impS.imp + "% ومعامل كسب " + (d.impS.gain == null ? "—" : f2(d.impS.gain)) + (d.impS.level ? " (أثر " + d.impS.level[1] + ")" : "") + ".");
      if (type === "quarter") d.imp.filter((x) => x.weak || x.weakSat).forEach((x) => L("• " + x.track + (x.weak ? " — أضعف بند بعدي: " + x.weak : "") + (x.weakSat ? " — أضعف بند رضا: " + x.weakSat : "")));
    } else L("لا بيانات قياس أثر مسجَّلة لهذه المرحلة."); P();
    H("خامساً: المناهج والحقائب والمشتريات");
    if (d.cur.length) L("مسارات المنهج المسجَّلة: " + d.cur.length + "، منها " + d.cur.filter((c) => c.bag && c.bag.length).length + " بحقيبة مسجَّلة.");
    if (d.pur && d.pur.n) L("طلبات الشراء: " + d.pur.n + " (مكتمل " + d.pur.done + "، قيد الإجراء " + (d.pur.wait + d.pur.run) + "، متأخر التوريد " + d.pur.late + ").");
    if (!d.cur.length && !(d.pur && d.pur.n)) L("لا بيانات مسجَّلة."); P();
    H("سادساً: التراخيص والوثائق الرسمية");
    if (d.lic && d.lic.n) L("وثائق المركز: " + d.lic.n + " (سارية " + d.lic.ok + "، تنتهي قريباً " + d.lic.soon + "، منتهية " + d.lic.bad + "، قيد التجديد " + d.lic.renew + ").");
    else L("لا وثائق مسجَّلة."); P();
    H("سابعاً: الإعلام والتوثيق");
    if (d.media.length) { const ch = {}; d.media.forEach((x) => { ch[x.channel || "أخرى"] = (ch[x.channel || "أخرى"] || 0) + 1; }); L("المواد المنشورة في الفترة: " + d.media.length + " (" + Object.keys(ch).map((c) => c + " " + ch[c]).join("، ") + ")."); d.media.slice(0, 12).forEach((x) => L("• " + (x.title || x.kind) + " — " + x.kind + (x.channel ? " على " + x.channel : ""))); }
    else L("لم تُسجَّل مواد منشورة في هذه الفترة."); P();
    H("ثامناً: التحديات والمعوقات");
    (lines(dr.issues).length ? lines(dr.issues) : ["لا تحديات مسجَّلة."]).forEach((x, i) => L((i + 1) + ". " + x)); P();
    H("تاسعاً: خطة الفترة القادمة");
    (lines(dr.next).length ? lines(dr.next) : ["لم تُدخل خطة بعد."]).forEach((x, i) => L((i + 1) + ". " + x)); P();
    const sl = [s.signerTitle, s.signer].filter(Boolean); if (sl.length) B.push({ kind: "signature", lines: sl });
    return B;
  }

  function preview() {
    const d = data(), dr = draft(), ok = (a) => (a ? "✓" : "✗");
    return '<div class="card"><h3>ما سيدخل التقرير</h3><ul class="cc-note"><li>' + ok(d.adm.length) + " القبول: " + d.adm.length + " مسار</li><li>" + ok(d.grd.length) + " الشهادات: " + d.grd.length + " مسار</li><li>" + ok(d.imp.length) + " الأثر والرضا: " + d.imp.length + " مسار</li><li>" + ok(d.cur.length) + " المناهج: " + d.cur.length + " مسار</li><li>"
      + ok(d.pur && d.pur.n) + " المشتريات: " + (d.pur ? d.pur.n : 0) + " طلب</li><li>" + ok(d.lic && d.lic.n) + " التراخيص: " + (d.lic ? d.lic.n : 0) + " وثيقة</li><li>" + ok(d.media.length) + " الإعلام المنشور في الفترة: " + d.media.length + " مادة</li><li>" + ok(lines(dr.done).length) + " السرد (ما نُفّذ): " + lines(dr.done).length + " بند</li></ul><p class=\"cc-note\">✗ = قسم سيظهر فيه «لا بيانات». املأه من صفحته قبل التصدير.</p></div>";
  }
  function render() {
    const box = $("dr-body"); if (!box) return;
    const dr = draft(), st = curStage(), sts = [...new Set(stagesAll().concat(st).filter(Boolean))];
    const sent = App.media && App.media.dels().find((x) => x.kind === kindName() && x.period === curPeriod() && x.status === "sent");
    box.innerHTML = '<div class="card"><h3>تقرير الجهة الداعمة</h3><div class="sf-form">'
      + '<label class="field"><span>النوع</span><select id="dr-type"><option value="month"' + (type === "month" ? " selected" : "") + '>تقرير إعلامي شهري</option><option value="quarter"' + (type === "quarter" ? " selected" : "") + ">خطة الرقابة والتقييم (ربعي)</option></select></label>"
      + '<label class="field"><span>الشهر' + (type === "quarter" ? " (يُؤخذ ربعه)" : "") + '</span><input type="month" id="dr-period" value="' + esc(period || lastMonth()) + '"></label>'
      + '<label class="field"><span>المرحلة التي تؤخذ أرقامها</span><select id="dr-stage">' + sts.map((s) => "<option" + (s === st ? " selected" : "") + ">" + esc(s) + "</option>").join("") + "</select></label></div>"
      + '<p class="cc-note">الفترة: <b>' + esc(periodLabel()) + "</b>" + (sent ? " — سُلِّم بتاريخ " + esc(sent.sentAt || "") : "") + "</p></div>"
      + '<div class="card"><h3>السرد (يُحفظ لكل فترة)</h3><div class="sf-form">'
      + '<label class="field sf-wide"><span>ما تم تنفيذه (بند في كل سطر)</span><textarea id="dr-done" rows="6">' + esc(dr.done || "") + "</textarea></label>"
      + '<label class="field sf-wide"><span>التحديات والمعوقات</span><textarea id="dr-issues" rows="3">' + esc(dr.issues || "") + "</textarea></label>"
      + '<label class="field sf-wide"><span>خطة الفترة القادمة</span><textarea id="dr-next" rows="4">' + esc(dr.next || "") + "</textarea></label></div>"
      + '<div class="btn-row"><button type="button" class="btn secondary" data-dr="auto">اقترح «ما تم تنفيذه» من الصفحات</button><button type="button" class="btn" data-dr="word">⤓ Word</button><button type="button" class="btn secondary" data-dr="sent">سجّله «سُلِّم» في الإعلام والتوثيق</button></div></div>'
      + preview();
  }

  const val = (id) => (($(id) || {}).value || "");
  function keep() { if (!$("dr-done")) return; drafts()[key()] = { done: val("dr-done"), issues: val("dr-issues"), next: val("dr-next") }; save(); }
  async function word() {
    keep();
    if (!(App.docRender && App.docRender.exportWord)) return App.ui.toast("محرك المستندات غير متاح");
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ }
    App.docRender.exportWord(blocks(), (type === "quarter" ? "خطة الرقابة والتقييم " : "التقرير الإعلامي الشهري ") + curPeriod());
  }
  /* بعد التسليم: يُسجَّل في «الإعلام والتوثيق» (يُحدَّث التسليم المطابق أو يُنشأ) */
  function markSent() {
    if (!App.media) return App.ui.toast("صفحة الإعلام غير محمّلة");
    keep(); const l = App.media.dels(), p = curPeriod(); let x = l.find((y) => y.kind === kindName() && y.period === p);
    if (!x) { x = { id: "md" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kind: kindName(), period: p, due: type === "quarter" ? today() : App.media.dueOfMonth(p), at: Date.now() }; l.push(x); }
    x.status = "sent"; x.sentAt = today(); if (!x.where) x.where = "من تقرير الجهة الداعمة"; save(); App.ui.toast("سُجِّل التسليم في الإعلام والتوثيق"); render();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-dr]"); if (!b) return;
    const a = b.dataset.dr;
    if (a === "word") word();
    else if (a === "sent") markSent();
    else if (a === "auto") { const l = autoDone(); if (!l.length) return App.ui.toast("لا بيانات في الصفحات لهذه المرحلة"); const cur = $("dr-done"); if (cur.value.trim() && !window.confirm("يوجد سرد مكتوب. أستبدله بالمقترح؟")) return; cur.value = l.join("\n"); keep(); render(); }
  });
  document.addEventListener("change", (e) => {
    const id = e.target.id;
    if (id === "dr-type") { keep(); type = e.target.value; render(); }
    else if (id === "dr-period") { keep(); period = e.target.value; render(); }
    else if (id === "dr-stage") { keep(); stage = e.target.value; render(); }
    else if (id === "dr-done" || id === "dr-issues" || id === "dr-next") keep();
  });

  App.donor = { render, blocks, autoDone, quarterOf, qMonths, _set: (t, p, s) => { type = t; period = p; stage = s || ""; } };
})(window.App = window.App || {});
