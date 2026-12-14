/* دوام الموظفين: حضور وغياب وإجازة وتأخير لكل يوم (المتأخر محسوب من الحاضرين). هذه الصفحة هي مصدر أسماء العاملين وأرقام دوامهم في التقارير الإدارية.
   الحضور هو الأصل: كل يوم عمل (عدا الجمعة) منذ SINCE حتى اليوم يُعدّ الكل فيه حاضراً، ولا يُسجَّل إلا الغياب أو الإجازة أو العطلة.
   سجل لكل يوم يتزامن وحده فلا يمسح جهازٌ أيام غيره. */
(function () {
  const App = window.App = window.App || {};
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const NL = String.fromCharCode(10);
  const lines = (v) => String(v || "").split(NL).map((x) => x.trim()).filter(Boolean);
  const uniq = (a) => a.filter((x, i) => x && a.indexOf(x) === i);
  const iso = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  const core = () => App.admReports._core;
  const recs = () => { const s = App.store.get(); return (s.staffDays = s.staffDays || []); };
  const get = (dt) => recs().find((r) => r.id === dt) || null;
  const roster = () => uniq(lines(core().HDR().staff));
  /* أسماء ذلك اليوم: المسجَّلة وقتها (فلا يغيّر حذفُ موظف لاحقاً تاريخَه) */
  const namesOf = (dt) => { const r = get(dt); return r ? r.names.slice() : roster(); };

  const SINCE = "2026-12-01";   // قبله تبقى أرقام التقارير كما كُتبت، فلا يُفترض فيه حضور
  const isFriday = (dt) => new Date(dt + "T12:00:00").getDay() === 5;
  const isSaturday = (dt) => new Date(dt + "T12:00:00").getDay() === 6;
  const isWeekend = (dt) => isFriday(dt) || isSaturday(dt);   // الجمعة والسبت إجازة دائمة
  const isAuto = (dt) => !get(dt) && dt >= SINCE && dt <= iso(new Date()) && !isWeekend(dt) && roster().length > 0;
  /* ما يُحتسب لليوم: المسجَّل، وإلا الكل حاضر */
  const recOf = (dt) => isWeekend(dt) ? null : get(dt) || (isAuto(dt) ? { id: dt, names: roster(), marks: {}, note: "", stamp: "auto-" + roster().join("|") } : null);
  function put(dt, marks, note, holiday) {
    const old = get(dt), names = uniq((old ? old.names : []).concat(roster())).filter((n) => roster().includes(n) || (marks || {})[n]);
    const rec = { id: dt, names, marks: marks || {}, note: String(note || ""), holiday: !!holiday, stamp: Date.now(), createdAt: (old && old.createdAt) || new Date().toISOString() };
    const list = recs(), i = list.findIndex((r) => r.id === dt);
    if (i < 0) list.push(rec); else list[i] = rec;
    App.store.save();
    return rec;
  }
  function remove(dt) { const list = recs(), i = list.findIndex((r) => r.id === dt); if (i >= 0) { list.splice(i, 1); App.store.save(); } }
  const reasons = (dt) => { const r = get(dt); return r ? uniq(r.names.map((n) => ((r.marks[n] || {}).r || "").trim()).concat(lines(r.note))) : []; };
  const count = (r, s) => r.names.filter((n) => (r.marks[n] || {}).s === s).length;
  /* «الاسم (السبب)»: يُذكر نوع الحالة حين لا يكفي السبب وحده للتمييز (أنواع مختلفة في اليوم، أو تأخير) */
  function who(name, s, reason, mixed) {
    const r = String(reason || "").trim(), says = /غياب|غائب|إجاز|اجاز|تأخ|تاخ|متأخ|متاخ/.test(r);
    const need = mixed || s === "تأخير";
    const inside = r ? (need && !says ? s + ": " + r : r) : (need ? s : "");
    return inside ? name + " (" + inside + ")" : name;
  }
  /* صف «شؤون الموظفين والدوام»: [إجمالي العاملين، الحضور، الغياب، الإجازات، ملاحظات الدوام] */
  function row(dt) {
    const r = recOf(dt); if (!r || r.holiday || !r.names.length) return null;
    const abs = count(r, "غياب"), off = count(r, "إجازة"), marked = r.names.filter((n) => (r.marks[n] || {}).s);
    const mixed = uniq(marked.map((n) => r.marks[n].s)).length > 1;
    const note = marked.map((n) => who(n, r.marks[n].s, r.marks[n].r, mixed)).concat(lines(r.note)).join(NL);
    return [String(r.names.length), String(r.names.length - abs - off), abs ? String(abs) : "", off ? String(off) : "", note];
  }
  /* رقم صيغة الصف: يتغيّر مع تغيّر طريقة كتابته فتُحدَّث التقارير غير المعتمدة */
  const keyOf = (r) => String(r.stamp) + "~2";
  /* يضع دوام اليوم في التقرير مرة لكل تعديل على السجل (فيبقى ما تعدّله بيدك بعدها).
     الحضور الافتراضي لا يكتب فوق دوام مكتوب في التقرير */
  function apply(doc, dt) {
    const r = recOf(dt), rw = row(dt);
    if (!r || !rw || !doc || !doc.tables || doc.staffAt === keyOf(r)) return false;
    if (!get(dt) && !String(doc.staffAt || "").startsWith("auto-") && ((doc.tables.t2 || [])[0] || []).some((c) => String(c || "").trim())) return false;
    doc.tables.t2 = [rw]; doc.staffAt = keyOf(r);
    return true;
  }
  const days = (from, to) => recs().filter((r) => r.id >= from && r.id <= to && !isWeekend(r.id) && !r.holiday && r.names.length).map((r) => r.id).sort();
  const allDates = (from, to) => { const out = []; for (let x = new Date(from + "T12:00:00"); out.length < 400 && iso(x) <= to; x.setDate(x.getDate() + 1)) out.push(iso(x)); return out; };
  const autoDays = (from, to) => allDates(from < SINCE ? SINCE : from, to).filter(isAuto);
  const holiday = (dt) => isWeekend(dt) || !!(get(dt) || {}).holiday;
  /* مرات التأخير في الفترة؛ null إن لم تُحتسب فيها أيام */
  const lateCount = (from, to) => { const d = uniq(days(from, to).concat(autoDays(from, to))); return d.length ? d.reduce((p, x) => p + count(recOf(x), "تأخير"), 0) : null; };

  /* غياب موظف وإجازاته وتأخّره في فترة (لتقرير التقييم) */
  function personStats(name, from, to) {
    const d = uniq(days(from, to).concat(autoDays(from, to))).sort(), out = { days: 0, "غياب": [], "إجازة": [], "تأخير": [] };
    d.forEach((x) => {
      const r = recOf(x);
      if (!r || !r.names.includes(name)) return;
      out.days++;
      const mk = r.marks[name] || {};
      if (out[mk.s] && Array.isArray(out[mk.s])) out[mk.s].push({ date: x, r: mk.r || "" });
    });
    return out;
  }

  /* ===== الصفحة ===== */
  let date = "", month = "";
  /* حالات جاهزة بضغطة بدل كتابة الملاحظة: تُسجَّل النوع (غياب/إجازة) وسببه الجاهز، فتظهر في التقرير نصاً */
  const DEF_STATES = [["غياب", "غياب بعذر"], ["غياب", "غياب بدون عذر"], ["إجازة", "إجازة مهارات حياتية", "إجازة (مهارات حياتية)"], ["إجازة", "إجازة مرضية"], ["إجازة", "إجازة بعذر"]];
  /* أزرار الحالات يحدّدها المستخدم (تُحفظ مع الإعدادات): s النوع المحتسب، r النص الذي يظهر في التقرير */
  const presets = () => { const l = core().HDR().attStates; return Array.isArray(l) ? l : DEF_STATES.map(([s, r, t]) => (t ? { s, r, t } : { s, r })); };
  const setPresets = (l) => { core().HDR().attStates = l; App.store.save(); };
  const presetOf = (mk) => { const r = String((mk && mk.r) || ""); let best = -1, len = 0; presets().forEach((p, k) => { if (mk && mk.s === p.s && p.r && r.indexOf(p.r) === 0 && p.r.length > len) { best = k; len = p.r.length; } }); return best; };
  let statesOpen = false;
  const TYPES = [["غياب", "يُحتسب غياباً"], ["إجازة", "يُحتسب إجازة"], ["تأخير", "تأخير (حاضر)"]];
  const statesBox = () => '<div class="card"><details class="ar-fixedbox" id="sa-states"' + (statesOpen ? " open" : "") + '><summary>أزرار الحالات (' + presets().length + ')</summary><p class="cc-note">حدّد الأزرار التي تظهر أمام كل موظف. اسم الزر هو ما يُكتب في التقرير، والنوع يحدّد كيف يُحتسب. «حاضر» و«متأخر» ثابتان.</p>'
    + presets().map((p, k) => '<div class="sa-st-row"><input data-st-name="' + k + '" aria-label="اسم الزر" value="' + esc(p.t || p.r) + '"><select data-st-type="' + k + '" aria-label="نوع الحالة">' + TYPES.map(([v, l]) => '<option value="' + v + '"' + (p.s === v ? " selected" : "") + ">" + l + "</option>").join("") + '</select><button type="button" class="btn secondary small" data-st-del="' + k + '">حذف</button></div>').join("")
    + '<div class="sa-st-row"><input id="sa-st-new" placeholder="حالة جديدة، مثل: إجازة طارئة" aria-label="اسم الحالة الجديدة"><select id="sa-st-newtype" aria-label="نوع الحالة الجديدة">' + TYPES.map(([v, l]) => '<option value="' + v + '"' + (v === "إجازة" ? " selected" : "") + ">" + l + "</option>").join("") + '</select><button type="button" class="btn navy small" data-st-add="1">إضافة زر</button></div></details></div>';
  function stateBtns(n, i, mk) {
    const s = mk.s || "", pi = presetOf(mk), btn = (v, l, on, extra) => '<button type="button" data-sa-n="' + i + '" data-sa-s="' + v + '"' + (extra || "") + ' aria-pressed="' + on + '">' + l + "</button>";
    return btn("", "حاضر", s === "") + btn("تأخير", "متأخر", s === "تأخير")
      + presets().map((p, k) => btn(esc(p.s), esc(p.t || p.r), pi === k, ' data-sa-p="' + k + '"')).join("")
      + ((s === "غياب" || s === "إجازة") && pi < 0 ? btn(s, s === "غياب" ? "غائب" : "إجازة", true) : "");
  }
  const CHIP = { "غياب": "abs", "إجازة": "off", "تأخير": "late" };
  /* تقرير اليوم الإداري المحفوظ وغير المعتمد يتبع السجل فوراً */
  function syncReport(dt) {
    const e = core().ARCH()["AR-F01|" + dt];
    if (!e || core().isApproved(e.d)) return;
    core().withDoc("AR-F01", dt, (d) => { apply(d, dt); });
    core().save();
  }
  const WEEK = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  const MONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
  const monthEnd = (mo) => mo + "-" + String(new Date(+mo.slice(0, 4), +mo.slice(5), 0).getDate()).padStart(2, "0");
  function calendar() {
    const all = allDates(month + "-01", monthEnd(month)), lead = (new Date(all[0] + "T12:00:00").getDay() + 1) % 7, today = iso(new Date());
    const cells = Array(lead).fill("<td></td>").concat(all.map((dt) => {
      const r = isWeekend(dt) ? null : get(dt), marked = r && !r.holiday ? r.names.filter((n) => (r.marks[n] || {}).s) : [];
      const body = r && r.holiday ? '<span class="sa-chip hol">عطلة</span>'
        : marked.length ? marked.map((n) => '<span class="sa-chip ' + CHIP[r.marks[n].s] + '" title="' + esc(n + " — " + r.marks[n].s + (r.marks[n].r ? ": " + r.marks[n].r : "")) + '">' + esc(n) + (r.marks[n].s === "تأخير" ? " (تأخير)" : "") + (r.marks[n].r ? "<small>" + esc(r.marks[n].r) + "</small>" : "") + "</span>").join("")
        : (r || isAuto(dt)) ? '<span class="sa-ok">✓ الكل حاضر</span>' : isWeekend(dt) ? '<span class="sa-fri">' + (isFriday(dt) ? "الجمعة" : "السبت") + " · إجازة</span>" : "";
      return '<td><button type="button" class="sa-day' + (dt === date ? " sel" : "") + (dt === today ? " today" : "") + (isWeekend(dt) ? " fri" : "") + '" data-sa-day="' + dt + '"><b>' + +dt.slice(8) + "</b>" + body + "</button></td>";
    }));
    while (cells.length % 7) cells.push("<td></td>");
    const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push("<tr>" + cells.slice(i, i + 7).join("") + "</tr>");
    return '<div class="card"><div class="ar-arc-head"><h3>' + MONTHS[+month.slice(5) - 1] + " " + month.slice(0, 4) + '</h3><div class="sa-nav"><button type="button" class="btn secondary small" data-sa-act="prev">السابق</button><input type="month" id="sa-month" aria-label="الشهر" value="' + esc(month) + '"><button type="button" class="btn secondary small" data-sa-act="next">التالي</button></div></div>'
      + '<p class="cc-note">الحضور هو الأصل: اضغط أي يوم لتسجيل تأخير أو غياب أو إجازة وسببها.</p>'
      + '<div class="ar-grid-wrap"><table class="sa-cal"><thead><tr>' + WEEK.map((d) => "<th>" + d + "</th>").join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div></div>";
  }
  function dayCard() {
    const r = get(date), names = namesOf(date).concat(r ? roster().filter((n) => !r.names.includes(n)) : []), mk = (r && r.marks) || {};
    const abs = names.filter((n) => (mk[n] || {}).s === "غياب").length, off = names.filter((n) => (mk[n] || {}).s === "إجازة").length, late = names.filter((n) => (mk[n] || {}).s === "تأخير").length;
    const e = core().ARCH()["AR-F01|" + date], hol = holiday(date), wd = WEEK[(new Date(date + "T12:00:00").getDay() + 1) % 7];
    $("sa-body").dataset.names = JSON.stringify(names);
    return '<div class="card" id="sa-daycard"><div class="ar-arc-head"><h3>دوام ' + wd + " " + esc(date) + '</h3><label class="sa-hol"><input type="checkbox" id="sa-holiday"' + (hol ? " checked" : "") + (isWeekend(date) ? " disabled" : "") + "> يوم عطلة</label></div>"
      + (e && core().isApproved(e.d) ? '<p class="sa-state no">⚠️ تقرير هذا اليوم معتمد فلا يتغيّر تلقائياً.</p>' : "")
      + (hol ? '<p class="cc-note">يوم عطلة: لا يُحتسب في أيام العمل.</p>' : '<div class="ar-grid-wrap"><table class="ar-grid sa-grid"><thead><tr><th>#</th><th>الموظف</th><th>الحالة</th><th>السبب</th></tr></thead><tbody>'
        + names.map((n, i) => { const s = (mk[n] || {}).s || ""; return "<tr><td>" + (i + 1) + "</td><td>" + esc(n) + '</td><td><span class="sa-seg" role="group" aria-label="حالة ' + esc(n) + '">' + stateBtns(n, i, mk[n] || {}) + "</span></td><td>" + (s ? '<input data-sa-r="' + i + '" placeholder="تفصيل أو سبب (اختياري)" value="' + esc((mk[n] || {}).r || "") + '">' : "") + "</td></tr>"; }).join("")
        + "</tbody></table></div>"
        + '<p class="sa-sum">الإجمالي <b>' + names.length + "</b> · الحضور <b>" + (names.length - abs - off) + "</b> · الغياب <b>" + abs + "</b> · الإجازات <b>" + off + "</b> · التأخير <b>" + late + "</b> (محسوب من الحضور)</p>"
        + '<label class="field"><span>ملاحظة على دوام اليوم (اختياري)</span><textarea rows="2" id="sa-note">' + esc((r && r.note) || "") + "</textarea></label>") + "</div>";
  }
  /* «غياب — السبب»، ولا يُكرَّر النوع إن ذكره السبب */
  const what = (mk) => { const r = String(mk.r || "").trim(); return !r ? mk.s : r.indexOf(mk.s) === 0 ? r : mk.s + " — " + r; };
  function monthCard() {
    const md = uniq(days(month + "-01", monthEnd(month)).concat(autoDays(month + "-01", monthEnd(month)))).sort();
    const per = uniq(roster().concat(...md.map((d) => recOf(d).names))).map((n) => {
      const on = md.map(recOf).filter((x) => x.names.includes(n)), a = on.filter((x) => (x.marks[n] || {}).s === "غياب"), o = on.filter((x) => (x.marks[n] || {}).s === "إجازة"), l = on.filter((x) => (x.marks[n] || {}).s === "تأخير");
      return { n, p: on.length - a.length - o.length, a: a.length, o: o.length, l: l.length, when: a.concat(o, l).sort((x, y) => x.id.localeCompare(y.id)).map((x) => "يوم " + +x.id.slice(8) + "/" + +x.id.slice(5, 7) + ": " + what(x.marks[n])).join("، ") };
    });
    const H = core().HDR(), la = +H.absLimit || 3, ll = +H.lateLimit || 3;
    const alerts = per.filter((x) => x.a >= la || x.l >= ll).map((x) => x.n + ": " + [x.a >= la ? x.a + " غياب" : "", x.l >= ll ? x.l + " تأخير" : ""].filter(Boolean).join(" و"));
    return '<div class="card"><div class="ar-arc-head"><h3>ملخص الشهر</h3><button type="button" class="btn secondary small" data-sa-act="xlsx">⬇️ كشف الشهر (Excel)</button></div><p class="cc-note">أيام العمل المحتسبة: ' + md.length + "</p>"
      + (alerts.length ? '<div class="sa-state no" id="sa-alerts">⚠️ تكرّر هذا الشهر: ' + esc(alerts.join("، ")) + "</div>" : "")
      + '<div class="sa-limits"><label>نبّهني عند <input type="number" min="1" id="sa-abs-limit" value="' + la + '"> غياب</label><label>أو <input type="number" min="1" id="sa-late-limit" value="' + ll + '"> تأخير</label></div>'
      + (md.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="sa-sum"><thead><tr><th>الموظف</th><th>أيام الحضور</th><th>الغياب</th><th>الإجازات</th><th>التأخير</th><th>التاريخ والسبب</th></tr></thead><tbody>' + per.map((x) => "<tr" + (x.a >= la || x.l >= ll ? ' class="sa-warn"' : "") + "><td>" + esc(x.n) + "</td><td>" + x.p + "</td><td>" + x.a + "</td><td>" + x.o + "</td><td>" + x.l + "</td><td>" + esc(x.when) + "</td></tr>").join("") + "</tbody></table></div>" : "") + "</div>";
  }
  /* كشف دوام الشهر للطباعة: الموظفون × الأيام، ثم المجاميع وخانة التوقيع */
  const SYM = { "": "✓", "غياب": "غ", "إجازة": "إ", "تأخير": "ت" };
  function sheetRows(mo) {
    const all = allDates(mo + "-01", monthEnd(mo)), names = uniq(roster().concat(...all.map((d) => (get(d) || {}).names || [])));
    return { dates: all, rows: names.map((n) => {
      const cells = all.map((dt) => { const r = recOf(dt); if (r && r.holiday) return "ع"; if (isFriday(dt)) return "ج"; if (isSaturday(dt)) return "س"; return r && r.names.includes(n) ? SYM[(r.marks[n] || {}).s || ""] : ""; });
      const c = (s) => cells.filter((x) => x === s).length;
      return { n, cells, p: c("✓") + c("ت"), a: c("غ"), o: c("إ"), l: c("ت") };
    }) };
  }
  async function excel(mo, asBlob) {
    const mm = mo || month || iso(new Date()).slice(0, 7);
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const { dates, rows } = sheetRows(mm), wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("دوام " + mm, { views: [{ rightToLeft: true, state: "frozen", xSplit: 2, ySplit: 3 }], pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    const head = ["#", "اسم الموظف"].concat(dates.map((d) => +d.slice(8)), ["الحضور", "الغياب", "الإجازات", "التأخير", "التوقيع"]);
    ws.mergeCells(1, 1, 1, head.length); ws.getCell(1, 1).value = "كشف دوام الموظفين — " + MONTHS[+mm.slice(5) - 1] + " " + mm.slice(0, 4);
    ws.mergeCells(2, 1, 2, head.length); ws.getCell(2, 1).value = "✓ حاضر · ت متأخر · غ غائب · إ إجازة · ج جمعة · س سبت · ع عطلة";
    ws.addRow(head);
    rows.forEach((x, i) => ws.addRow([i + 1, x.n].concat(x.cells, [x.p, x.a, x.o, x.l, ""])));
    const thin = { style: "thin" };
    ws.eachRow((r, i) => r.eachCell({ includeEmpty: true }, (c) => { c.alignment = { horizontal: "center", vertical: "middle", readingOrder: "rtl" }; if (i >= 3) c.border = { top: thin, left: thin, bottom: thin, right: thin }; }));
    ws.getCell(1, 1).font = { bold: true, size: 14 }; ws.getRow(3).font = { bold: true };
    ws.getColumn(1).width = 4; ws.getColumn(2).width = 30; ws.getColumn(2).alignment = { horizontal: "right" };
    dates.forEach((d, i) => { ws.getColumn(3 + i).width = 3.6; });
    for (let i = 0; i < 4; i++) ws.getColumn(3 + dates.length + i).width = 8;
    ws.getColumn(head.length).width = 16;
    const name = "كشف دوام الموظفين " + mm + ".xlsx", blob = new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    if (asBlob) return { name, blob };
    App.ui.download(name, blob);
  }
  function render() {
    const host = $("sa-body"); if (!host || !App.admReports) return;
    date = date || iso(new Date()); month = month || date.slice(0, 7);
    const has = namesOf(date).length > 0 || roster().length > 0;
    host.innerHTML = (has ? calendar() + dayCard() + monthCard() : "") + statesBox()
      + '<div class="card"><details class="ar-fixedbox"' + (roster().length ? "" : " open") + '><summary>أسماء الموظفين (' + roster().length + ')</summary><label class="field"><span>اسم في كل سطر</span><textarea rows="8" id="sa-names">' + esc(core().HDR().staff || "") + "</textarea></label></details></div>";
  }
  function save(n, s, reason) {
    const r = get(date), marks = Object.assign({}, r && r.marks);
    if (n) { if (s) { const prev = marks[n]; marks[n] = { s, r: reason != null ? reason : (prev && prev.s === s ? prev.r || "" : "") }; } else delete marks[n]; }
    put(date, marks, $("sa-note") ? $("sa-note").value : r && r.note, $("sa-holiday") && $("sa-holiday").checked);
    syncReport(date);
  }
  const shiftMonth = (k) => { const x = new Date(+month.slice(0, 4), +month.slice(5) - 1 + k, 1, 12); month = iso(x).slice(0, 7); };
  function onClick(e) {
    const b = e.target.closest("button[data-sa-s], button[data-sa-act], button[data-sa-day], button[data-st-del], button[data-st-add], #sa-states > summary"); if (!b) return;
    if (b.tagName === "SUMMARY") { statesOpen = !b.parentNode.open; return; }
    if (b.dataset.stDel != null) { const l = presets().slice(); l.splice(+b.dataset.stDel, 1); statesOpen = true; setPresets(l); return render(); }
    if (b.dataset.stAdd) { const r = $("sa-st-new").value.trim(); if (!r) return $("sa-st-new").focus(); statesOpen = true; setPresets(presets().concat({ s: $("sa-st-newtype").value, r })); return render(); }
    const names = JSON.parse($("sa-body").dataset.names || "[]");
    if (b.dataset.saDay) { date = b.dataset.saDay; render(); const c = $("sa-daycard"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest" }); return; }
    if (b.dataset.saAct === "xlsx") return excel();
    if (b.dataset.saAct) shiftMonth(b.dataset.saAct === "prev" ? -1 : 1);
    else { const pr = b.dataset.saP != null ? presets()[+b.dataset.saP] : null; save(names[+b.dataset.saN], b.dataset.saS, pr ? pr.r : null); }
    render();
  }
  function onChange(e) {
    const x = e.target, names = JSON.parse($("sa-body").dataset.names || "[]");
    if (x.id === "sa-st-new" || x.id === "sa-st-newtype") return;
    if (x.dataset.stName != null || x.dataset.stType != null) {
      const k = +(x.dataset.stName != null ? x.dataset.stName : x.dataset.stType), l = presets().map((p) => Object.assign({}, p)); if (!l[k]) return;
      if (x.dataset.stType != null) l[k].s = x.value; else { const r = x.value.trim(); if (!r) return render(); l[k] = { s: l[k].s, r }; }
      statesOpen = true; setPresets(l);
    } else if (x.id === "sa-month") { if (x.value) month = x.value; }
    else if (x.id === "sa-abs-limit" || x.id === "sa-late-limit") { core().HDR()[x.id === "sa-abs-limit" ? "absLimit" : "lateLimit"] = String(Math.max(1, +x.value || 3)); App.store.save(); }
    else if (x.id === "sa-names") { core().HDR().staff = x.value; App.store.save(); }
    else if (x.id === "sa-note" || x.id === "sa-holiday") save();
    else if (x.dataset.saR != null) { const n = names[+x.dataset.saR]; save(n, ((get(date) || {}).marks || {})[n].s, x.value.trim()); }
    else return;
    render();
  }
  function init() {
    const host = $("sa-body"); if (!host) return;
    host.addEventListener("click", onClick); host.addEventListener("change", onChange);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  App.staffAtt = { render, sheetRows, excel, get, put, remove, row, apply, who, keyOf, days, autoDays, lateCount, holiday, reasons, namesOf, roster, personStats, _date: (d) => { date = d; month = d.slice(0, 7); render(); } };
})();
