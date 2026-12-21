/* اللوائح والتعميمات: سجل اللوائح والسياسات والإجراءات والتعميمات بنوعها ورقمها وإصدارها وفئتها المستهدفة وحالة اعتمادها،
   ومتابعة «التوقيع بالعلم» (كم من المستلمين وقّعوا)، وموعد المراجعة الدورية. لكل تعميم نص يُكتب هنا ويُنزَّل Word للطباعة والتوقيع.
   أعداد فقط: لا أسماء موقّعين هنا، فنسخ التوقيع الورقية تبقى في ملفات المركز. تُحفظ على الخادم مع بيانات الموقع. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const num = (v) => { const n = Math.round(Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""))); return isFinite(n) && n > 0 ? n : 0; };
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const KINDS = ["لائحة", "سياسة", "إجراء", "تعميم", "نموذج"];
  const AUD = ["الجميع", "الموظفون", "المدربون", "المتدربون"];
  const STATUS = [["draft", "مسودة"], ["approved", "معتمدة"], ["issued", "مُعمَّمة"], ["void", "ملغاة"]];
  const PALETTE = [["#4338ca", "#6d28d9"], ["#be185d", "#9d174d"], ["#115e59", "#065f46"], ["#9a3412", "#7c2d12"], ["#075985", "#1e40af"]];
  const lab = (k) => (STATUS.find((x) => x[0] === k) || [k, k])[1];
  let editing = "", q = "", fKind = "";

  const list = () => { const s = App.store.get(); s.regulations = Array.isArray(s.regulations) ? s.regulations : []; return s.regulations; };
  const save = () => App.store.save();
  const uid = () => "rl" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  const live = (x) => x.status !== "void";
  const needAck = (x) => x.status === "issued" && num(x.recipients) && num(x.acked) < num(x.recipients);
  /* الرقم المقترح التالي لنوع في سنة الإصدار: «تعميم/2026/003» */
  const nextNo = (kind, d) => { const y = String(d || today()).slice(0, 4), n = list().filter((x) => x.kind === kind && String(x.date || "").slice(0, 4) === y).length + 1; return kind + "/" + y + "/" + String(n).padStart(3, "0"); };

  function stats(day) {
    const d = day || today(), l = list().filter(live), month = d.slice(0, 7), rev = l.filter((x) => x.review && gap(d, x.review) <= 30);
    const circ = l.filter((x) => x.kind === "تعميم"), recip = circ.reduce((a, x) => a + (x.status === "issued" ? num(x.recipients) : 0), 0), acked = circ.reduce((a, x) => a + (x.status === "issued" ? Math.min(num(x.acked), num(x.recipients)) : 0), 0);
    const byAud = {}; l.forEach((x) => { const a = x.audience || "الجميع"; byAud[a] = (byAud[a] || 0) + 1; });
    const issued = l.filter((x) => x.status === "issued").sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return { all: l.length, regs: l.filter((x) => x.kind === "لائحة" || x.kind === "سياسة").length, procs: l.filter((x) => x.kind === "إجراء" || x.kind === "نموذج").length, circ: circ.length, circMonth: circ.filter((x) => String(x.date || "").startsWith(month)).length,
      draft: l.filter((x) => x.status === "draft").length, approved: l.filter((x) => x.status === "approved").length, issued: issued.length, recip, acked, openAck: l.filter(needAck).length, rev: rev.length, revLate: rev.filter((x) => x.review < d).length, byAud, last: issued[0] || null, voided: list().length - l.length };
  }
  /* لـ«ما يحتاجه اليوم»: توقيع بالعلم ناقص بعد 3 أيام من التعميم، ولائحة حان أو فات موعد مراجعتها */
  function alerts(day) {
    const d = day || today(), out = [];
    list().filter(live).forEach((x) => {
      if (needAck(x) && x.date && gap(x.date, d) >= 3) out.push({ tone: "warn", title: "توقيع بالعلم ناقص — " + x.title, sub: num(x.acked) + " من " + num(x.recipients) + " وقّعوا (" + (x.audience || "الجميع") + ")" });
      if (x.review) { const g = gap(d, x.review); if (g < 0) out.push({ tone: "bad", title: "مراجعة متأخرة — " + x.title, sub: "كان موعدها " + dmy(x.review) }); else if (g <= 14) out.push({ tone: "info", title: "مراجعة قريبة — " + x.title, sub: "موعدها " + dmy(x.review) }); }
    });
    return out;
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    return T.section("rgl-stats", "حال اللوائح والتعميمات", "الوثائق السارية (دون الملغاة)", [
      T.tile({ title: "اللوائح والسياسات", a: "#4338ca", b: "#6d28d9", n: s.regs, unit: "وثيقة", pct: null, boxes: [["إجراءات ونماذج", s.procs], ["المجموع", s.all]], last: ["ملغاة", s.voided] }),
      T.tile({ title: "التعميمات", a: "#075985", b: "#1e40af", n: s.circ, unit: "تعميماً", pct: null, boxes: [["هذا الشهر", s.circMonth], ["مُعمَّمة", s.issued]], last: ["آخر تعميم", s.last ? dmy(s.last.date) : "—"] }),
      T.tile({ title: "التوقيع بالعلم", a: s.openAck ? "#9a3412" : "#166534", b: s.openAck ? "#7c2d12" : "#14532d", n: s.recip ? pct(s.acked, s.recip) + "%" : "—", unit: "وقّعوا على التعميمات", pct: pct(s.acked, s.recip), boxes: [["وقّعوا", s.acked], ["المستلمون", s.recip]], last: ["تعميمات ناقصة", s.openAck] }),
      T.tile({ title: "حالة الاعتماد", a: "#115e59", b: "#065f46", n: s.draft, unit: "مسودة غير معتمدة", pct: pct(s.approved + s.issued, s.all), boxes: [["معتمدة", s.approved], ["مُعمَّمة", s.issued]], last: ["نسبة المعتمد", s.all ? pct(s.approved + s.issued, s.all) + "%" : "—"] }),
      T.tile({ title: "المراجعة الدورية", a: s.revLate ? "#b91c1c" : "#be185d", b: s.revLate ? "#991b1b" : "#9d174d", n: s.rev, unit: "تُراجَع خلال 30 يوماً", pct: null, boxes: [["متأخرة", s.revLate], ["قريبة", s.rev - s.revLate]] }),
    ], "");
  }
  function audTiles() {
    const s = stats(), T = App.trackStats, ks = Object.keys(s.byAud); if (!T || !ks.length) return "";
    return T.section("rgl-aud", "الوثائق حسب الفئة المستهدفة", "", ks.map((a, i) => T.tile({ title: a, a: PALETTE[i % PALETTE.length][0], b: PALETTE[i % PALETTE.length][1], n: s.byAud[a], unit: "وثيقة", pct: null })), "");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (id, v, type, ph) => '<input type="' + (type || "text") + '" id="' + id + '" value="' + esc(v == null ? "" : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + (type === "number" ? ' min="0"' : "") + ">";
  const sel = (id, opts, cur) => '<select id="' + id + '">' + opts.map((o) => { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select>";

  function table() {
    const d = today(), ql = q.trim(), l = list().filter((x) => (!fKind || x.kind === fKind) && (!ql || [x.title, x.no, x.audience, x.notes].join(" ").includes(ql))).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    return '<div class="card"><h3>سجل اللوائح والتعميمات</h3><div class="sf-bar"><input type="search" id="rl-q" placeholder="ابحث بالعنوان أو الرقم" value="' + esc(q) + '"><label class="field"><span>النوع</span><select id="rl-fkind"><option value="">الكل</option>' + KINDS.map((k) => "<option" + (k === fKind ? " selected" : "") + ">" + k + "</option>").join("") + '</select></label><button type="button" class="btn secondary small" data-rl="tasks">أنشئ مهام للتوقيع الناقص</button><button type="button" class="btn secondary small" data-rl="xlsx">⤓ Excel</button></div>'
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="rl-list"><thead><tr><th>الرقم</th><th>العنوان</th><th>النوع</th><th>الفئة</th><th>الإصدار</th><th>الحالة</th><th>التوقيع بالعلم</th><th>المراجعة</th><th></th></tr></thead><tbody>'
        + l.map((x) => '<tr class="' + (x.status === "void" ? "as-past" : "") + '"><td>' + esc(x.no || "—") + "</td><td><b>" + esc(x.title) + "</b>" + (x.version ? " <small>(إصدار " + esc(x.version) + ")</small>" : "") + (x.where ? "<br><small>" + esc(x.where) + "</small>" : "") + "</td><td>" + esc(x.kind) + "</td><td>" + esc(x.audience || "الجميع") + "</td><td>" + dmy(x.date) + "</td><td>" + lab(x.status)
          + '</td><td class="' + (needAck(x) ? "sf-warn" : "") + '">' + (num(x.recipients) ? num(x.acked) + " / " + num(x.recipients) : "—") + '</td><td class="' + (x.review && x.review < d && x.status !== "void" ? "sf-warn" : "") + '">' + dmy(x.review)
          + '</td><td class="lc-act">' + (x.body ? '<button type="button" class="btn secondary small" data-rl="word" data-id="' + esc(x.id) + '">Word</button>' : "") + '<button type="button" class="btn secondary small" data-rl="edit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-rl="del" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
        + "</tbody></table></div>" : "<p>لا وثائق بعد. أضف أول لائحة أو تعميم من النموذج أدناه.</p>") + "</div>";
  }
  function form() {
    const x = list().find((y) => y.id === editing) || {}, kind = x.kind || KINDS[0];
    return '<div class="card" id="rl-form"><h3>' + (editing ? "تعديل وثيقة" : "وثيقة جديدة") + '</h3><div class="sf-form">'
      + field("العنوان", inp("rl-title", x.title, "text", "مثل: تعميم إداري بشأن المحافظة على الأجهزة"), true) + field("النوع", sel("rl-kind", KINDS, kind)) + field("الرقم", inp("rl-no", x.no, "text", "اتركه فارغاً لاقتراح الرقم التالي"))
      + field("الفئة المستهدفة", sel("rl-aud", AUD, x.audience || AUD[0])) + field("تاريخ الإصدار", inp("rl-date", x.date || today(), "date")) + field("الحالة", sel("rl-status", STATUS, x.status || "draft")) + field("الإصدار (النسخة)", inp("rl-version", x.version, "text", "مثل: 1.0"))
      + field("موعد المراجعة الدورية", inp("rl-review", x.review, "date")) + field("عدد المستلمين", inp("rl-recipients", x.recipients || "", "number")) + field("وقّعوا بالعلم", inp("rl-acked", x.acked || "", "number"))
      + field("موضع الملف", inp("rl-where", x.where, "text", "مثل: اللوائح/النظام الداخلي.docx"), true)
      + field("نص التعميم أو ملخص اللائحة (لتنزيل Word)", '<textarea id="rl-body" rows="6">' + esc(x.body) + "</textarea>", true) + field("ملاحظات", '<textarea id="rl-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-rl="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-rl="cancel">إلغاء</button>' : "") + '</div>'
      + '<p class="cc-note">الرقم المقترح الآن لـ«' + esc(kind) + '»: <b>' + esc(nextNo(kind, x.date)) + "</b>. «وقّعوا بالعلم» عدد فقط؛ أوراق التوقيع تبقى في ملفات المركز. التوقيع لا يتجاوز عدد المستلمين.</p></div>";
  }

  function render() {
    const box = $("rl-body"); if (!box) return;
    box.innerHTML = tiles() + audTiles() + table() + form();
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  function saveRow() {
    const title = val("rl-title"); if (!title) return App.ui.toast("اكتب عنوان الوثيقة");
    const kind = val("rl-kind"), date = val("rl-date"), rec = { title, kind, no: val("rl-no") || nextNo(kind, date), audience: val("rl-aud"), date, status: val("rl-status"), version: val("rl-version"), review: val("rl-review"), recipients: num(val("rl-recipients")), acked: num(val("rl-acked")), where: val("rl-where"), body: val("rl-body"), notes: val("rl-notes"), at: Date.now() };
    if (rec.acked > rec.recipients) return App.ui.toast("الموقّعون أكثر من المستلمين");
    if (rec.status === "issued" && !rec.date) return App.ui.toast("اكتب تاريخ الإصدار للمُعمَّم");
    const l = list(), i = l.findIndex((x) => x.id === editing);
    if (l.some((x) => x.id !== editing && x.no === rec.no && x.kind === rec.kind)) return App.ui.toast("الرقم «" + rec.no + "» مستعمل لوثيقة أخرى من النوع نفسه");
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid() }, rec));
    editing = ""; save(); App.ui.toast("حُفظت الوثيقة"); render();
  }
  /* مهمة في «المهام» لكل وثيقة توقيعها ناقص ولا مهمة مفتوحة لها */
  function makeTasks() {
    const s = App.store.get(); s.tasks = Array.isArray(s.tasks) ? s.tasks : []; let n = 0;
    const due = iso(new Date(Date.now() + 3 * 864e5));
    list().filter((x) => live(x) && needAck(x)).forEach((x) => {
      if (s.tasks.some((t) => t.regId === x.id && !t.done)) return;
      s.tasks.push({ id: App.store.uid(), regId: x.id, text: "استكمال التوقيع بالعلم: " + x.title + " (" + num(x.acked) + " من " + num(x.recipients) + ")", owner: "", dueDate: due, done: false, createdAt: new Date().toISOString() }); n++;
    });
    if (n) save(); App.ui.toast(n ? "أُنشئت " + n + " مهمة في «المهام»" : "لا توقيع ناقص بلا مهمة مفتوحة");
  }
  async function word(id) {
    const x = list().find((y) => y.id === id); if (!x) return;
    if (!window.JSZip || !App.plans || !App.plans.kit) return App.ui.toast("مكتبة الملفات غير محمّلة");
    const K = App.plans.kit, body = K.para("بسم الله الرحمن الرحيم", { center: true, bold: true, size: 28 }) + K.para(x.kind + (x.no ? " رقم: " + x.no : ""), { center: true, bold: true, size: 30 }) + K.para("التاريخ: " + dmy(x.date) + (x.audience ? " — إلى: " + x.audience : ""), { bold: true })
      + K.para("الموضوع: " + x.title, { bold: true }) + String(x.body || "").split(/\r?\n/).filter((l) => l.trim()).map((l) => K.para(l)).join("");
    try { App.ui.download((x.no || x.kind).replace(/[\\/:*?"<>|]/g, "-") + " - " + x.title.slice(0, 40).replace(/[\\/:*?"<>|]/g, "-") + ".docx", new Blob([await K.file(body)], { type: DOCX })); } catch (e) { App.ui.toast("تعذّر ملف Word: " + (e.message || e)); }
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("اللوائح والتعميمات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["الرقم", "العنوان", "النوع", "الفئة", "تاريخ الإصدار", "الحالة", "الإصدار", "موعد المراجعة", "المستلمون", "وقّعوا", "موضع الملف", "ملاحظات"]);
    list().slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach((x) => ws.addRow([x.no, x.title, x.kind, x.audience, dmy(x.date), lab(x.status), x.version, dmy(x.review), num(x.recipients), num(x.acked), x.where, x.notes]));
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = i === 1 || i >= 10 ? 34 : 16; });
    App.ui.download("اللوائح والتعميمات - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-rl]"); if (!b) return;
    const a = b.dataset.rl, id = b.dataset.id;
    if (a === "save") saveRow();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "edit") { editing = id; render(); const f = $("rl-form"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if (a === "del") { const x = list().find((y) => y.id === id); if (x && window.confirm("حذف «" + x.title + "»؟ إن أردت إبقاءها في السجل فاجعل حالتها «ملغاة» بدل الحذف.")) { App.store.get().regulations = list().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "word") word(id);
    else if (a === "tasks") makeTasks();
    else if (a === "xlsx") xlsx();
  });
  document.addEventListener("change", (e) => { if (e.target.id === "rl-fkind") { fKind = e.target.value; render(); } });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "rl-q") return;
    q = e.target.value; const pos = e.target.selectionStart; render(); const s = $("rl-q"); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });

  /* تعبئة من ملف: وثيقة بنفس العنوان تُكمَّل خاناتها الفارغة، وغيرها تُضاف */
  function plan(records) {
    const F = App.fill, l = list(), used = new Set(), FL = { kind: "النوع", date: "التاريخ", status: "الحالة", audience: "الفئة المخاطَبة", version: "الإصدار", where: "مكان الملف", notes: "ملاحظات" };
    return records.map((r) => {
      const title = String((r && r.title) || "").trim(); if (!title) return { title: "", changes: [] };
      const x = l.find((y) => !used.has(y.id) && F.nk(y.title) === F.nk(title)); if (x) used.add(x.id);
      const set = {}, ch = x ? [] : ["وثيقة جديدة"];
      Object.keys(FL).forEach((k) => { if (r[k] && !(x && x[k])) { set[k] = String(r[k]); ch.push(FL[k] + ": " + (k === "date" ? F.dmy(r[k]) : k === "notes" ? "…" : r[k])); } });
      return { title, changes: ch, apply() { if (x) Object.assign(x, set, { at: Date.now() }); else { const kind = set.kind || "تعميم", date = set.date || ""; l.push(Object.assign({ id: uid(), title, kind, no: r.no || nextNo(kind, date), status: "draft" }, set, { at: Date.now() })); } } };
    });
  }
  App.regulations = { render, stats, alerts, list, nextNo, plan };
})(window.App = window.App || {});
