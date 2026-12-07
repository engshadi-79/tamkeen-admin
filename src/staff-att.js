/* دوام الموظفين: حضور وغياب وإجازة لكل يوم. هذه الصفحة هي مصدر أسماء العاملين وأرقام دوامهم في التقارير الإدارية.
   اليوم لا يُعدّ مسجَّلاً إلا إذا سجّلتَه (لا يُفترض حضور أحد). سجل لكل يوم يتزامن وحده فلا يمسح جهازٌ أيام غيره. */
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

  function put(dt, marks, note) {
    const old = get(dt), names = uniq((old ? old.names : []).concat(roster())).filter((n) => roster().includes(n) || (marks || {})[n]);
    const rec = { id: dt, names, marks: marks || {}, note: String(note || ""), stamp: Date.now(), createdAt: (old && old.createdAt) || new Date().toISOString() };
    const list = recs(), i = list.findIndex((r) => r.id === dt);
    if (i < 0) list.push(rec); else list[i] = rec;
    App.store.save();
    return rec;
  }
  function remove(dt) { const list = recs(), i = list.findIndex((r) => r.id === dt); if (i >= 0) { list.splice(i, 1); App.store.save(); } }
  const reasons = (dt) => { const r = get(dt); return r ? uniq(r.names.map((n) => ((r.marks[n] || {}).r || "").trim()).concat(lines(r.note))) : []; };
  const count = (r, s) => r.names.filter((n) => (r.marks[n] || {}).s === s).length;
  /* صف «شؤون الموظفين والدوام»: [إجمالي العاملين، الحضور، الغياب، الإجازات، ملاحظات الدوام] */
  function row(dt) {
    const r = get(dt); if (!r || !r.names.length) return null;
    const abs = count(r, "غياب"), off = count(r, "إجازة"), marked = r.names.filter((n) => (r.marks[n] || {}).s);
    const note = marked.map((n) => n + (abs && off && r.marks[n].s === "غياب" ? " (غياب)" : "")).concat(reasons(dt)).join(NL);
    return [String(r.names.length), String(r.names.length - abs - off), abs ? String(abs) : "", off ? String(off) : "", note];
  }
  /* يضع دوام اليوم المسجَّل في التقرير مرة لكل تعديل على السجل (فيبقى ما تعدّله بيدك بعدها) */
  function apply(doc, dt) {
    const r = get(dt), rw = row(dt);
    if (!r || !rw || !doc || !doc.tables || doc.staffAt === r.stamp) return false;
    doc.tables.t2 = [rw]; doc.staffAt = r.stamp;
    return true;
  }
  const days = (from, to) => recs().filter((r) => r.id >= from && r.id <= to && r.names.length).map((r) => r.id).sort();

  /* ===== الصفحة ===== */
  let date = "", month = "";
  const STATES = [["", "حاضر"], ["غياب", "غائب"], ["إجازة", "إجازة"]];
  /* تقرير اليوم الإداري المحفوظ وغير المعتمد يتبع السجل فوراً */
  function syncReport(dt) {
    const e = core().ARCH()["AR-F01|" + dt];
    if (!e || core().isApproved(e.d)) return;
    core().withDoc("AR-F01", dt, (d) => { apply(d, dt); });
    core().save();
  }
  function render() {
    const host = $("sa-body"); if (!host || !App.admReports) return;
    date = date || iso(new Date()); month = month || date.slice(0, 7);
    const r = get(date), names = namesOf(date).concat(r ? roster().filter((n) => !r.names.includes(n)) : []), mk = (r && r.marks) || {};
    const abs = names.filter((n) => (mk[n] || {}).s === "غياب").length, off = names.filter((n) => (mk[n] || {}).s === "إجازة").length;
    const e = core().ARCH()["AR-F01|" + date];
    const md = days(month + "-01", month + "-31");
    const per = uniq(roster().concat(...md.map((d) => get(d).names))).map((n) => {
      const on = md.map(get).filter((x) => x.names.includes(n)), a = on.filter((x) => (x.marks[n] || {}).s === "غياب"), o = on.filter((x) => (x.marks[n] || {}).s === "إجازة");
      return { n, p: on.length - a.length - o.length, a: a.length, o: o.length, when: a.concat(o).map((x) => x.id.slice(8) + (x.marks[n].s === "غياب" ? " غياب" : " إجازة")).sort().join("، ") };
    });
    host.innerHTML = (names.length ? '<div class="card"><div class="ar-arc-head"><h3>دوام يوم</h3><label class="field"><span>التاريخ</span><input type="date" id="sa-date" value="' + esc(date) + '"></label></div>'
      + '<p class="sa-state ' + (r ? "ok" : "no") + '" id="sa-state">' + (r ? "✓ هذا اليوم مسجَّل. التقارير الإدارية تأخذ منه." : "لم يُسجَّل هذا اليوم بعد. علّم من غاب أو أجاز، أو اضغط «الكل حاضر».") + (e && core().isApproved(e.d) ? " ⚠️ تقرير هذا اليوم معتمد فلا يتغيّر تلقائياً." : "") + "</p>"
      + '<div class="ar-grid-wrap"><table class="ar-grid sa-grid"><thead><tr><th>#</th><th>الموظف</th><th>الحالة</th><th>السبب (للغائب والمجاز)</th></tr></thead><tbody>'
      + names.map((n, i) => { const s = (mk[n] || {}).s || ""; return "<tr><td>" + (i + 1) + "</td><td>" + esc(n) + '</td><td><span class="sa-seg" role="group" aria-label="حالة ' + esc(n) + '">' + STATES.map(([v, l]) => '<button type="button" data-sa-n="' + i + '" data-sa-s="' + v + '" aria-pressed="' + (!!r && s === v) + '">' + l + "</button>").join("") + "</span></td><td>" + (s ? '<input data-sa-r="' + i + '" value="' + esc((mk[n] || {}).r || "") + '">' : "") + "</td></tr>"; }).join("")
      + "</tbody></table></div>"
      + (r ? '<p class="sa-sum">الإجمالي <b>' + names.length + "</b> · الحضور <b>" + (names.length - abs - off) + "</b> · الغياب <b>" + abs + "</b> · الإجازات <b>" + off + "</b></p>" : "")
      + '<label class="field"><span>ملاحظة على دوام اليوم (اختياري)</span><textarea rows="2" id="sa-note">' + esc((r && r.note) || "") + "</textarea></label>"
      + '<div class="btn-row">' + (r ? '<button type="button" class="btn secondary small" data-sa-act="del">إلغاء تسجيل اليوم</button>' : '<button type="button" class="btn navy" data-sa-act="all">✓ الكل حاضر — سجّل اليوم</button>') + "</div></div>"
      + '<div class="card"><div class="ar-arc-head"><h3>ملخص الشهر</h3><label class="field"><span>الشهر</span><input type="month" id="sa-month" value="' + esc(month) + '"></label></div><p class="cc-note">الأيام المسجَّلة: ' + md.length + "</p>"
      + (md.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="sa-sum"><thead><tr><th>الموظف</th><th>أيام الحضور</th><th>الغياب</th><th>الإجازات</th><th>أيام الغياب والإجازة</th></tr></thead><tbody>' + per.map((x) => "<tr><td>" + esc(x.n) + "</td><td>" + x.p + "</td><td>" + x.a + "</td><td>" + x.o + "</td><td>" + esc(x.when) + "</td></tr>").join("") + "</tbody></table></div>" : "") + "</div>" : "")
      + '<div class="card"><details class="ar-fixedbox"' + (roster().length ? "" : " open") + '><summary>أسماء الموظفين (' + roster().length + ')</summary><label class="field"><span>اسم في كل سطر</span><textarea rows="8" id="sa-names">' + esc(core().HDR().staff || "") + "</textarea></label></details></div>";
    host.dataset.names = JSON.stringify(names);
  }
  function save(n, s, reason) {
    const r = get(date), marks = Object.assign({}, r && r.marks);
    if (n) { if (s) marks[n] = { s, r: reason != null ? reason : (marks[n] || {}).r || "" }; else delete marks[n]; }
    put(date, marks, ($("sa-note") || {}).value);
    syncReport(date);
  }
  function onClick(e) {
    const b = e.target.closest("button[data-sa-s], button[data-sa-act]"); if (!b) return;
    const names = JSON.parse($("sa-body").dataset.names || "[]");
    if (b.dataset.saAct === "del") { if (!window.confirm("يُلغى تسجيل دوام " + date + " (تبقى التقارير المحفوظة كما هي). متابعة؟")) return; remove(date); }
    else if (b.dataset.saAct === "all") save();
    else save(names[+b.dataset.saN], b.dataset.saS);
    render();
  }
  function onChange(e) {
    const x = e.target, names = JSON.parse($("sa-body").dataset.names || "[]");
    if (x.id === "sa-date") { if (x.value) date = x.value; month = date.slice(0, 7); }
    else if (x.id === "sa-month") { if (x.value) month = x.value; }
    else if (x.id === "sa-names") { core().HDR().staff = x.value; App.store.save(); }
    else if (x.id === "sa-note") { if (get(date)) save(); }
    else if (x.dataset.saR != null) { const n = names[+x.dataset.saR]; save(n, ((get(date) || {}).marks || {})[n].s, x.value.trim()); }
    else return;
    render();
  }
  function init() {
    const host = $("sa-body"); if (!host) return;
    host.addEventListener("click", onClick); host.addEventListener("change", onChange);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  App.staffAtt = { render, get, put, remove, row, apply, days, reasons, namesOf, roster, _date: (d) => { date = d; month = d.slice(0, 7); render(); } };
})();
