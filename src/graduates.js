/* الشهادات والخريجون: لكل مسار في كل مرحلة مراحل الشهادة (أتمّوا ← طُبعت ← وُقّعت وخُتمت ← سُلّمت) والتقديرات ومدى أرقامها التسلسلية
   وإرسال نموذج الخريجين لوزارة العمل. الصفحة أعداد وتواريخ فقط: لا أسماء خريجين ولا أرقام هوية هنا، فكشوفهم في ملفات المركز ونموذج الوزارة.
   تُحفظ على الخادم مع بيانات الموقع. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const num = (v) => { const n = Math.round(Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""))); return isFinite(n) && n > 0 ? n : 0; };
  const STAGES = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة"];
  const HOURS = 130;   // ساعات المسار المعتمدة في طلب اعتماد مسمى «شهادة دبلومة»
  const GRADES = [["gA", "ممتاز"], ["gB", "جيد جداً"], ["gC", "جيد"], ["gD", "مقبول"]];
  const PALETTE = [["#4338ca", "#6d28d9"], ["#be185d", "#9d174d"], ["#115e59", "#065f46"], ["#9a3412", "#7c2d12"], ["#075985", "#1e40af"], ["#0f766e", "#115e59"], ["#a16207", "#854d0e"], ["#7e22ce", "#6b21a8"]];
  let stage = "", editing = "";

  const rows = () => { const s = App.store.get(); s.graduates = Array.isArray(s.graduates) ? s.graduates : []; return s.graduates; };
  const save = () => App.store.save();
  const uid = () => "gr" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const trackNames = () => [...new Set((App.admissions && App.admissions.COMMON ? App.admissions.COMMON.map((x) => x[0]) : []).concat(rows().map((x) => x.track)).filter(Boolean))];
  const stages = () => [...new Set(STAGES.concat(rows().map((x) => x.stage)).filter(Boolean))];
  const curStage = () => stage || (App.trackStats && App.trackStats.stage ? App.trackStats.stage() : "") || (rows().slice(-1)[0] || {}).stage || STAGES[STAGES.length - 1];
  const mine = () => rows().filter((x) => x.stage === curStage());
  const sum = (l, k) => l.reduce((a, x) => a + num(x[k]), 0);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  const graded = (x) => GRADES.reduce((a, g) => a + num(x[g[0]]), 0);

  function stats() {
    const l = mine(), done = sum(l, "completed"), sent = l.filter((x) => x.sentDate).length, due = l.filter((x) => num(x.completed) && !x.sentDate).length;
    const ser = l.filter((x) => x.serialFrom || x.serialTo);
    return { tracks: l.length, enrolled: sum(l, "enrolled"), completed: done, out: Math.max(0, sum(l, "enrolled") - done), printed: sum(l, "printed"), toPrint: Math.max(0, done - sum(l, "printed")), signed: sum(l, "signed"), delivered: sum(l, "delivered"), toDeliver: Math.max(0, sum(l, "signed") - sum(l, "delivered")),
      gA: sum(l, "gA"), gB: sum(l, "gB"), gC: sum(l, "gC"), gD: sum(l, "gD"), graded: l.reduce((a, x) => a + graded(x), 0), sent, due, serials: ser.length, replaced: sum(l, "replaced") };
  }
  /* لـ«ما يحتاجه اليوم»: نموذج الخريجين لم يُرسل لوزارة العمل بعد أسبوعين من انتهاء الدورة، وشهادات موقّعة لم تُسلَّم بعد شهر */
  function alerts(day) {
    const d = day || today(), out = [];
    rows().forEach((x) => {
      if (!x.end) return; const g = gap(x.end, d);
      if (num(x.completed) && !x.sentDate && g >= 14) out.push({ tone: "warn", title: "نموذج الخريجين لم يُرسل لوزارة العمل — " + x.track, sub: x.stage + " · انتهت الدورة منذ " + g + " يوماً" });
      if (num(x.signed) > num(x.delivered) && g >= 30) out.push({ tone: "info", title: "شهادات لم تُسلَّم — " + x.track, sub: x.stage + " · " + (num(x.signed) - num(x.delivered)) + " شهادة موقّعة بانتظار التسليم" });
    });
    return out;
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    return T.section("grd-stats", "الشهادات والخريجون — " + curStage(), "أعداد فقط بلا أسماء · غيّر المرحلة من القائمة تحت المربعات", [
      T.tile({ title: "الخريجون", a: "#4338ca", b: "#6d28d9", n: s.completed, unit: "أتمّوا المتطلبات", pct: pct(s.completed, s.enrolled), boxes: [["المسجَّلون", s.enrolled], ["لم يُتمّوا", s.out]], last: ["نسبة الإتمام", s.enrolled ? pct(s.completed, s.enrolled) + "%" : "—"] }),
      T.tile({ title: "الشهادات المطبوعة", a: "#115e59", b: "#065f46", n: s.printed, unit: "شهادة", pct: pct(s.printed, s.completed), boxes: [["بانتظار الطباعة", s.toPrint], ["موقّعة ومختومة", s.signed]], last: ["نسبة الطباعة", s.completed ? pct(s.printed, s.completed) + "%" : "—"] }),
      T.tile({ title: "التسليم", a: "#166534", b: "#14532d", n: s.delivered, unit: "شهادة سُلّمت", pct: pct(s.delivered, s.signed), boxes: [["بانتظار التسليم", s.toDeliver], ["بدل فاقد", s.replaced]], last: ["نسبة التسليم", s.signed ? pct(s.delivered, s.signed) + "%" : "—"] }),
      T.tile({ title: "التقديرات", a: "#075985", b: "#1e40af", n: s.graded, unit: "خريجاً مقدَّراً", pct: pct(s.graded, s.completed), boxes: [["ممتاز", s.gA], ["جيد جداً", s.gB], ["جيد", s.gC], ["مقبول", s.gD]] }),
      T.tile({ title: "نموذج وزارة العمل", a: s.due ? "#b91c1c" : "#9a3412", b: s.due ? "#991b1b" : "#7c2d12", n: s.sent, unit: "مسار أُرسل نموذجه", pct: pct(s.sent, s.tracks), boxes: [["لم يُرسل", s.tracks - s.sent], ["فيه خريجون", s.due]], last: ["المسارات", s.tracks] }),
      T.tile({ title: "أرقام الشهادات", a: "#be185d", b: "#9d174d", n: s.serials, unit: "مسار له مدى أرقام", pct: pct(s.serials, s.tracks), last: ["مثال الصيغة", "Diploma-" + new Date().getFullYear() + "-001"] }),
    ], "المسارات المسجَّلة <b>" + s.tracks + "</b>");
  }
  function trackTiles() {
    const T = App.trackStats, l = mine(); if (!T || !l.length) return "";
    return T.section("grd-tracks", "المسارات — " + curStage(), "الشريط: نسبة الشهادات المسلَّمة من الخريجين", l.map((x, i) => T.tile({
      title: x.track, a: PALETTE[i % PALETTE.length][0], b: PALETTE[i % PALETTE.length][1], n: num(x.completed), unit: "خريجاً", pct: pct(num(x.delivered), num(x.completed)),
      boxes: [["طُبعت", num(x.printed)], ["وُقّعت", num(x.signed)], ["سُلّمت", num(x.delivered)], ["نموذج الوزارة", x.sentDate ? dmy(x.sentDate) : "لم يُرسل"]],
      last: ["أرقام الشهادات", x.serialFrom || x.serialTo ? (x.serialFrom || "؟") + " ← " + (x.serialTo || "؟") : "—"], btn: '<button type="button" class="ts-open" data-gr="edit" data-id="' + esc(x.id) + '">عدّل أرقام المسار</button>' })), "");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (id, v, type, ph, list) => '<input type="' + (type || "text") + '" id="' + id + '" value="' + esc(v == null ? "" : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + (list ? ' list="' + list + '"' : "") + (type === "number" ? ' min="0"' : "") + ">";
  const n = (id, label, v) => field(label, inp(id, v || "", "number"));

  function stageBar() {
    return '<div class="sf-bar"><label class="field"><span>المرحلة المعروضة</span><select id="gr-stage">' + stages().map((s) => "<option" + (s === curStage() ? " selected" : "") + ">" + esc(s) + "</option>").join("") + "</select></label>"
      + '<input type="text" id="gr-newstage" placeholder="مرحلة أخرى (اكتب اسمها)"><button type="button" class="btn secondary small" data-gr="newstage">اعرضها</button>'
      + '<button type="button" class="btn secondary small" data-gr="fill">عبّئ المسجَّلين من القبول</button><button type="button" class="btn secondary small" data-gr="xlsx">⤓ Excel</button></div>';
  }
  function form() {
    const x = rows().find((y) => y.id === editing) || {};
    return '<div class="card" id="gr-form"><h3>' + (editing ? "تعديل أرقام مسار" : "أرقام مسار") + " — " + esc(curStage()) + '</h3><div class="sf-form">'
      + field("المسار", inp("gr-track", x.track, "text", "", "gr-names") + '<datalist id="gr-names">' + trackNames().map((t) => '<option value="' + esc(t) + '">').join("") + "</datalist>", true)
      + field("بداية الدورة", inp("gr-start", x.start, "date")) + field("نهاية الدورة", inp("gr-end", x.end, "date")) + n("gr-hours", "الساعات (الافتراضي " + HOURS + ")", x.hours)
      + n("gr-enrolled", "المسجَّلون", x.enrolled) + n("gr-completed", "أتمّوا المتطلبات", x.completed) + n("gr-printed", "شهادات طُبعت", x.printed) + n("gr-signed", "وُقّعت وخُتمت", x.signed) + n("gr-delivered", "سُلّمت", x.delivered) + n("gr-replaced", "بدل فاقد", x.replaced)
      + GRADES.map(([k, t]) => n("gr-" + k, "تقدير " + t, x[k])).join("")
      + field("أول رقم شهادة", inp("gr-serialFrom", x.serialFrom, "text", "Diploma-2026-001")) + field("آخر رقم شهادة", inp("gr-serialTo", x.serialTo, "text", "Diploma-2026-049"))
      + field("إرسال نموذج الخريجين لوزارة العمل", inp("gr-sentDate", x.sentDate, "date")) + field("ملاحظة الوزارة", inp("gr-sentNote", x.sentNote))
      + field("ملاحظات", '<textarea id="gr-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-gr="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-gr="cancel">إلغاء</button>' : "")
      + (mine().length ? "" : '<button type="button" class="btn secondary" data-gr="common">أضف مسارات المشروع</button>') + '</div><p class="cc-note">اكتب مسارًا موجودًا في هذه المرحلة وعبّئ ما تغيّر فقط. الترتيب: أتمّوا ← طُبعت ← وُقّعت ← سُلّمت، ولا يزيد كل عدد على الذي قبله. الأسماء والهويات تبقى في نموذج الوزارة، لا هنا.</p></div>';
  }
  function table() {
    const l = mine(), t = stats();
    return '<div class="card"><h3>أرقام المسارات</h3>' + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="gr-list"><thead><tr><th>المسار</th><th>الدورة</th><th>مسجَّلون</th><th>أتمّوا</th><th>طُبعت</th><th>وُقّعت</th><th>سُلّمت</th><th>التقديرات</th><th>أرقام الشهادات</th><th>نموذج الوزارة</th><th></th></tr></thead><tbody>'
      + l.map((x) => "<tr><td><b>" + esc(x.track) + "</b>" + (x.notes ? "<br><small>" + esc(x.notes) + "</small>" : "") + "</td><td>" + (x.start || x.end ? dmy(x.start) + " ← " + dmy(x.end) + "<br><small>" + (num(x.hours) || HOURS) + " ساعة</small>" : "—") + "</td><td>" + num(x.enrolled) + "</td><td><b>" + num(x.completed) + "</b></td><td>" + num(x.printed) + "</td><td>" + num(x.signed) + '</td><td class="' + (num(x.signed) > num(x.delivered) ? "sf-warn" : "") + '">' + num(x.delivered) + "</td><td>" + GRADES.map((g) => num(x[g[0]])).join(" / ") + "</td><td>" + esc(x.serialFrom || "—") + (x.serialTo ? "<br>" + esc(x.serialTo) : "") + '</td><td class="' + (num(x.completed) && !x.sentDate ? "sf-warn" : "") + '">' + (x.sentDate ? dmy(x.sentDate) + (x.sentNote ? "<br><small>" + esc(x.sentNote) + "</small>" : "") : "لم يُرسل")
        + '</td><td class="lc-act"><button type="button" class="btn secondary small" data-gr="edit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-gr="del" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
      + '<tr class="ac-total"><td><b>المجموع</b></td><td></td><td>' + t.enrolled + "</td><td>" + t.completed + "</td><td>" + t.printed + "</td><td>" + t.signed + "</td><td>" + t.delivered + "</td><td>" + [t.gA, t.gB, t.gC, t.gD].join(" / ") + "</td><td></td><td>" + t.sent + " / " + t.tracks + "</td><td></td></tr>"
      + "</tbody></table></div>" : "<p>لا أرقام لهذه المرحلة بعد.</p>") + "</div>";
  }

  function render() {
    const box = $("gr-body"); if (!box) return;
    box.innerHTML = tiles() + stageBar() + trackTiles() + table() + form();
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  function saveRow() {
    const track = val("gr-track"); if (!track) return App.ui.toast("اكتب اسم المسار");
    const old0 = rows().find((x) => (editing ? x.id === editing : x.stage === curStage() && x.track === track)) || null, keep = !!old0 && !editing;
    const f = (id, k) => (keep && val(id) === "" ? num(old0[k]) : num(val(id))), t = (id, k) => (keep && val(id) === "" ? old0[k] || "" : val(id));
    const rec = { stage: curStage(), track, start: t("gr-start", "start"), end: t("gr-end", "end"), hours: f("gr-hours", "hours"), enrolled: f("gr-enrolled", "enrolled"), completed: f("gr-completed", "completed"), printed: f("gr-printed", "printed"), signed: f("gr-signed", "signed"), delivered: f("gr-delivered", "delivered"), replaced: f("gr-replaced", "replaced"),
      serialFrom: t("gr-serialFrom", "serialFrom"), serialTo: t("gr-serialTo", "serialTo"), sentDate: t("gr-sentDate", "sentDate"), sentNote: t("gr-sentNote", "sentNote"), notes: t("gr-notes", "notes"), at: Date.now() };
    GRADES.forEach(([k]) => { rec[k] = f("gr-" + k, k); });
    if (rec.start && rec.end && rec.end < rec.start) return App.ui.toast("نهاية الدورة قبل بدايتها");
    if (rec.enrolled && rec.completed > rec.enrolled) return App.ui.toast("الذين أتمّوا أكثر من المسجَّلين");
    if (rec.printed > rec.completed) return App.ui.toast("الشهادات المطبوعة أكثر من الخريجين");
    if (rec.signed > rec.printed) return App.ui.toast("الموقّعة أكثر من المطبوعة");
    if (rec.delivered > rec.signed) return App.ui.toast("المسلَّمة أكثر من الموقّعة");
    if (graded(rec) > rec.completed) return App.ui.toast("مجموع التقديرات أكثر من الخريجين");
    const l = rows(), i = l.findIndex((x) => x.id === editing || (!editing && x.stage === rec.stage && x.track === rec.track));
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid() }, rec));
    editing = ""; save(); App.ui.toast("حُفظت أرقام المسار"); render();
  }
  /* المقبولون في «القبول» ← المسجَّلون هنا، للمرحلة المعروضة؛ لا يغيّر خانة مملوءة */
  function fillFromAdmissions() {
    const src = App.admissions ? App.admissions.rows().filter((x) => x.stage === curStage() && num(x.accepted)) : [], l = rows(); let n = 0;
    src.forEach((a) => { const x = l.find((y) => y.stage === a.stage && y.track === a.track);
      if (!x) { l.push({ id: uid(), stage: a.stage, track: a.track, hours: HOURS, enrolled: num(a.accepted), at: Date.now() }); n++; }
      else if (!num(x.enrolled) && num(x.completed) <= num(a.accepted)) { x.enrolled = num(a.accepted); n++; } });
    if (n) save(); App.ui.toast(n ? "عُبّئ المسجَّلون في " + n + " مسار من القبول" : "لا شيء لتعبئته (لا مقبولين في القبول لهذه المرحلة، أو الخانات مملوءة)"); render();
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("الشهادات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["المرحلة", "المسار", "بداية الدورة", "نهاية الدورة", "الساعات", "مسجَّلون", "أتمّوا", "طُبعت", "وُقّعت", "سُلّمت", "بدل فاقد", "ممتاز", "جيد جداً", "جيد", "مقبول", "أول رقم", "آخر رقم", "إرسال نموذج الوزارة", "ملاحظة الوزارة", "ملاحظات"]);
    rows().forEach((x) => ws.addRow([x.stage, x.track, dmy(x.start), dmy(x.end), num(x.hours) || HOURS, num(x.enrolled), num(x.completed), num(x.printed), num(x.signed), num(x.delivered), num(x.replaced), num(x.gA), num(x.gB), num(x.gC), num(x.gD), x.serialFrom, x.serialTo, x.sentDate ? dmy(x.sentDate) : "لم يُرسل", x.sentNote, x.notes]));
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = i === 1 || i >= 15 ? 28 : 14; });
    App.ui.download("الشهادات والخريجون - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-gr]"); if (!b) return;
    const a = b.dataset.gr, id = b.dataset.id;
    if (a === "save") saveRow();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "edit") { editing = id; render(); const f = $("gr-form"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if (a === "del") { const x = rows().find((y) => y.id === id); if (x && window.confirm("حذف أرقام «" + x.track + "» من " + x.stage + "؟")) { App.store.get().graduates = rows().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "common") { const l = rows(); trackNames().forEach((t) => { if (!l.some((x) => x.stage === curStage() && x.track === t)) l.push({ id: uid(), stage: curStage(), track: t, hours: HOURS, at: Date.now() }); }); save(); App.ui.toast("أُضيفت المسارات؛ أكمل أرقامها"); render(); }
    else if (a === "newstage") { const v = val("gr-newstage"); if (v) { stage = v; render(); } }
    else if (a === "fill") fillFromAdmissions();
    else if (a === "xlsx") xlsx();
  });
  document.addEventListener("change", (e) => { if (e.target.id === "gr-stage") { stage = e.target.value; editing = ""; render(); } });

  /* تعبئة من ملف: صف المرحلة والمسار يُكمَّل ما فيه صفر (المسجَّلون، المكتملون...)، وغيره يُضاف */
  function plan(records) {
    const F = App.fill, l = rows(), FL = { enrolled: "المسجَّلون", completed: "أكملوا", printed: "طُبعت", signed: "وُقّعت", delivered: "سُلّمت" };
    return records.map((r) => {
      const st = String((r && r.stage) || "").trim(), tr = String((r && r.track) || "").trim(); if (!st || !tr) return { title: "", changes: [] };
      const x = l.find((y) => y.stage === st && F.tk(y.track) === F.tk(tr)), set = {}, ch = x ? [] : ["صف جديد"];
      Object.keys(FL).forEach((k) => { const v = num(r[k]); if (v && !(x && num(x[k]))) { set[k] = v; ch.push(FL[k] + ": " + v); } });
      return { title: st + " — " + tr, changes: ch, apply() { if (x) Object.assign(x, set, { at: Date.now() }); else l.push(Object.assign({ id: uid(), stage: st, track: tr }, set, { at: Date.now() })); } };
    });
  }
  App.graduates = { plan, render, stats, alerts, rows, _stage: (s) => { stage = s; } };
})(window.App = window.App || {});
