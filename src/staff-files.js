/* الموظفون والمدربون: ملف لكل شخص في الفريق (الوظيفة والمسار والتواصل والوثائق)، مع دوامه ورصيد إجازته.
   الأسماء نفسها أسماء «دوام الموظفين»، وتاريخا البدء والانتهاء ورصيد الإجازة مشتركة معه.
   البيانات تُحفظ مع بيانات الموقع على الخادم، ولا شيء منها في ملفات الموقع العامة. الصفحة للمدير. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const KINDS = ["موظف", "مدرب"];
  const DOCS = [["cv", "السيرة الذاتية"], ["conduct", "شهادة حسن السير والسلوك"], ["photo", "صورة شخصية"], ["card", "بطاقة الموظف (الكرنيه)"], ["contract", "العقد"], ["idcopy", "صورة الهوية"]];
  let pick = "", filter = "", q = "", undo = null;
  const marked = new Set();

  const SA = () => App.staffAtt;
  const names = () => (SA() ? SA().roster() : []);
  const files = () => { const s = App.store.get(); s.staffFiles = s.staffFiles && typeof s.staffFiles === "object" ? s.staffFiles : {}; return s.staffFiles; };
  const fileOf = (n) => Object.assign({ kind: "موظف", docs: {} }, files()[n]);
  const meta = (n) => (App.admReports._core.HDR().staffMeta || {})[n] || {};
  const put = (n, k, v) => { const all = files(); all[n] = Object.assign({ docs: {} }, all[n], { [k]: v }); App.store.save(); };
  const docsDone = (f) => DOCS.filter(([k]) => f.docs && f.docs[k]).length;
  const active = (n, day) => { const m = meta(n); return (!m.from || m.from <= day) && (!m.to || m.to >= day); };

  /* لكل شخص: ملفه ودوامه هذا الشهر ورصيد إجازته */
  function people(day) {
    const d = day || today(), from = d.slice(0, 8) + "01";
    return names().map((n) => {
      const f = fileOf(n), m = meta(n), st = SA().personStats ? SA().personStats(n, from, d) : null, lv = SA().leaveOf ? SA().leaveOf(n, d.slice(0, 4)) : null;
      return { n, f, kind: f.kind || "موظف", job: f.job || "", track: f.track || "", phone: f.phone || "", from: m.from || "", to: m.to || "", active: active(n, d),
        docs: docsDone(f), abs: st ? st["غياب"].length : 0, leave: st ? st["إجازة"].length : 0, late: st ? st["تأخير"].length : 0, days: st ? st.days : 0, left: lv ? lv.left : null,
        ends: m.to && m.to >= d && m.to <= addDays(d, 30) };
    });
  }
  function stats(day) {
    const l = people(day).filter((x) => x.active), k = (t) => l.filter((x) => x.kind === t);
    return { n: l.length, staff: k("موظف").length, trainers: k("مدرب").length, docsFull: l.filter((x) => x.docs === DOCS.length).length, docsMiss: l.filter((x) => x.docs < DOCS.length).length,
      noPhone: l.filter((x) => !x.phone).length, noJob: l.filter((x) => !x.job).length, abs: l.reduce((a, x) => a + x.abs, 0), leave: l.reduce((a, x) => a + x.leave, 0), late: l.reduce((a, x) => a + x.late, 0),
      ends: l.filter((x) => x.ends).length, left: people(day).length - l.length };
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    const btn = (k, on) => '<button type="button" class="ts-open" data-sf="filter" data-k="' + k + '" aria-pressed="' + on + '">' + (on ? "✓ معروضون في القائمة" : "اعرضهم في القائمة") + "</button>";
    return T.section("staff-stats", "الفريق", "من على رأس عمله اليوم · الدوام من أول الشهر", [
      T.tile({ title: "الموظفون", a: "#4338ca", b: "#6d28d9", n: s.staff, unit: "موظفاً", pct: s.n ? (s.staff / s.n) * 100 : null, boxes: [["بلا وظيفة مسجّلة", s.noJob], ["بلا رقم تواصل", s.noPhone]], btn: s.staff ? btn("موظف", filter === "موظف") : "" }),
      T.tile({ title: "المدربون", a: "#115e59", b: "#065f46", n: s.trainers, unit: "مدرباً", pct: s.n ? (s.trainers / s.n) * 100 : null, last: ["انتهى عملهم", s.left], btn: s.trainers ? btn("مدرب", filter === "مدرب") : "" }),
      T.tile({ title: "الوثائق", a: s.docsMiss ? "#b91c1c" : "#166534", b: s.docsMiss ? "#991b1b" : "#14532d", n: s.docsMiss, unit: "ملفاً ناقصاً", pct: s.n ? (s.docsFull / s.n) * 100 : null, boxes: [["مكتملة", s.docsFull], ["ناقصة", s.docsMiss]], btn: s.docsMiss ? btn("docs", filter === "docs") : "" }),
      T.tile({ title: "الدوام هذا الشهر", a: "#075985", b: "#1e40af", n: s.abs, unit: "يوم غياب", pct: null, boxes: [["إجازات", s.leave], ["تأخير", s.late]] }),
      T.tile({ title: "عقود تنتهي قريباً", a: s.ends ? "#9a3412" : "#475569", b: s.ends ? "#7c2d12" : "#334155", n: s.ends, unit: "خلال 30 يوماً", pct: null, last: ["تُضبط من", "تاريخ الانتهاء"], btn: s.ends ? btn("ends", filter === "ends") : "" }),
    ], "على رأس العمل <b>" + s.n + "</b>");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (k, v, type) => '<input type="' + (type || "text") + '" data-sf-f="' + k + '" value="' + esc(v) + '">';

  function profile(n) {
    const f = fileOf(n), m = meta(n), x = people().find((y) => y.n === n) || {};
    return '<div class="card" id="sf-profile"><div class="cd-head"><h3>' + esc(n) + '</h3><button type="button" class="btn secondary small" data-sf="close">إغلاق الملف</button><button type="button" class="btn danger small" data-sf="del" data-n="' + esc(n) + '">حذف من القائمة</button></div>'
      + '<div class="sf-form">'
      + field("الصفة", '<select data-sf-f="kind">' + KINDS.map((k) => "<option" + (k === (f.kind || "موظف") ? " selected" : "") + ">" + k + "</option>").join("") + "</select>")
      + field("الوظيفة", inp("job", f.job)) + field("المسار", inp("track", f.track)) + field("الجوال", inp("phone", f.phone, "tel"))
      + field("بداية العمل", '<input type="date" data-sf-m="from" value="' + esc(m.from || "") + '">') + field("نهاية العمل أو العقد", '<input type="date" data-sf-m="to" value="' + esc(m.to || "") + '">')
      + field("رصيد الإجازة السنوي", '<input type="number" min="0" data-sf-m="leave" value="' + esc(m.leave || "") + '" placeholder="الرصيد العام">')
      + field("ملاحظات", '<textarea rows="2" data-sf-f="notes">' + esc(f.notes) + "</textarea>", true) + "</div>"
      + "<h4>الوثائق (" + docsDone(f) + " من " + DOCS.length + ')</h4><ul class="sf-docs">'
      + DOCS.map(([k, t]) => { const d = (f.docs || {})[k]; return '<li class="' + (d ? "ok" : "no") + '"><label><input type="checkbox" data-sf-doc="' + k + '"' + (d ? " checked" : "") + "> " + t + "</label>" + (d ? "<small>سُلّمت " + dmy(d) + "</small>" : "") + "</li>"; }).join("") + "</ul>"
      + "<h4>الدوام من أول الشهر</h4><p>أيام محتسبة <b>" + (x.days || 0) + "</b> · غياب <b>" + (x.abs || 0) + "</b> · إجازة <b>" + (x.leave || 0) + "</b> · تأخير <b>" + (x.late || 0) + "</b>" + (x.left != null ? " · المتبقي من رصيد الإجازة <b>" + x.left + "</b>" : "") + "</p>"
      + '<div class="btn-row"><a class="btn secondary small" href="#staffatt">دوام الموظفين</a><a class="btn secondary small" href="#staffeval">تقييم الموظفين</a></div></div>';
  }

  function list() {
    const day = today(), ql = q.trim();
    const l = people(day).filter((x) => (!ql || (x.n + " " + x.job + " " + x.track).includes(ql))
      && (filter === "" ? x.active : filter === "docs" ? x.active && x.docs < DOCS.length : filter === "ends" ? x.ends : filter === "left" ? !x.active : x.active && x.kind === filter));
    const FL = { "": "", "موظف": "الموظفون", "مدرب": "المدربون", docs: "وثائقهم ناقصة", ends: "عقودهم تنتهي قريباً", left: "انتهى عملهم" };
    return '<div class="card"><div class="sf-bar"><input type="search" id="sf-q" placeholder="ابحث بالاسم أو الوظيفة أو المسار" value="' + esc(q) + '">'
      + '<select id="sf-filter">' + Object.keys(FL).map((k) => '<option value="' + k + '"' + (k === filter ? " selected" : "") + ">" + (FL[k] || "كل من على رأس عمله") + "</option>").join("") + "</select>"
      + '<button type="button" class="btn secondary small" data-sf="xlsx">⤓ الكشف Excel</button><button type="button" class="btn secondary small" data-sf="fill">📥 تعبئة من ملف</button></div>'
      + (undo ? '<div class="sf-bar sf-undo" role="status"><span>حُذف: <b>' + esc(undo.names.join("، ")) + '</b></span><button type="button" class="btn secondary small" data-sf="undo">تراجع عن الحذف</button></div>' : "")
      + (marked.size ? '<div class="sf-bar"><button type="button" class="btn danger small" data-sf="del-marked">حذف المحددين (' + marked.size + ')</button><button type="button" class="btn secondary small" data-sf="unmark">إلغاء التحديد</button></div>' : "")
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="sf-list"><thead><tr><th><input type="checkbox" data-sf-all aria-label="تحديد كل المعروضين"' + (l.every((x) => marked.has(x.n)) ? " checked" : "") + '></th><th>م</th><th>الاسم</th><th>الصفة</th><th>الوظيفة</th><th>المسار</th><th>الجوال</th><th>الوثائق</th><th>غياب الشهر</th><th>رصيد الإجازة</th><th></th></tr></thead><tbody>'
        + l.map((x, i) => "<tr" + (x.n === pick ? ' class="sf-sel"' : "") + '><td><input type="checkbox" data-sf-mark="' + esc(x.n) + '" aria-label="تحديد ' + esc(x.n) + '"' + (marked.has(x.n) ? " checked" : "") + '></td><td class="sf-num">' + (i + 1) + "</td><td>" + esc(x.n) + "</td><td>" + esc(x.kind) + "</td><td>" + esc(x.job || "—") + "</td><td>" + esc(x.track || "—") + '</td><td dir="ltr">' + esc(x.phone || "—") + "</td><td" + (x.docs < DOCS.length ? ' class="sf-warn"' : "") + ">" + x.docs + " / " + DOCS.length + "</td><td>" + x.abs + "</td><td>" + (x.left == null ? "—" : x.left) + '</td><td><button type="button" class="btn secondary small" data-sf="open" data-n="' + esc(x.n) + '">الملف</button> <button type="button" class="conv-link sf-x" data-sf="del" data-n="' + esc(x.n) + '" title="حذف من القائمة" aria-label="حذف ' + esc(x.n) + '">✕</button></td></tr>').join("")
        + "</tbody></table></div>" : "<p>" + (names().length ? "لا أحد يطابق البحث." : "لا أسماء بعد. أضف أول اسم من الأسفل.") + "</p>")
      + '<div class="sf-bar"><input type="text" id="sf-new" placeholder="اسم موظف أو مدرب جديد"><button type="button" class="btn small" data-sf="add">أضف</button></div>'
      + '<p class="cc-note">الأسماء هي نفسها أسماء «دوام الموظفين»؛ ومن انتهى عمله يبقى في سجله ويظهر في «انتهى عملهم».</p></div>';
  }

  function render() {
    const box = $("sf-body"); if (!box) return;
    if (!SA() || !App.admReports) { box.innerHTML = '<div class="card"><p>يُحمَّل…</p></div>'; return; }
    if (pick && !names().includes(pick)) pick = "";
    const all = names(); [...marked].forEach((n) => { if (!all.includes(n)) marked.delete(n); });
    box.innerHTML = tiles() + (pick ? profile(pick) : "") + list();
  }

  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("الفريق", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["#", "الاسم", "الصفة", "الوظيفة", "المسار", "الجوال", "بداية العمل", "نهاية العمل", "الوثائق المسلّمة"].concat(DOCS.map(([, t]) => t)));
    people().forEach((x, i) => ws.addRow([i + 1, x.n, x.kind, x.job, x.track, x.phone, dmy(x.from), dmy(x.to), x.docs + " / " + DOCS.length].concat(DOCS.map(([k]) => ((x.f.docs || {})[k] ? "✓" : "")))));
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = i === 1 ? 28 : 16; });
    App.ui.download("كشف الموظفين والمدربين - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  /* تعبئة من ملف: الخانات الفارغة فقط، ومطابقة الاسم المسجَّل ولو اختلف عدد مقاطعه */
  const toks = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/عبد\s+/g, "عبد")
    .split(/\s+/).filter((t) => t && t !== "ابو" && t !== "او").map((t) => (t.length > 4 && t.startsWith("ال") ? t.slice(2) : t));
  function match(name, list) {
    const a = toks(name), key = a.join(" ");
    const exact = list.filter((n) => toks(n).join(" ") === key);
    if (exact.length) return exact;
    return list.filter((n) => { const b = toks(n); return a.length > 1 && b.length > 1 && a[0] === b[0] && a[a.length - 1] === b[b.length - 1]; });
  }
  const FL = { job: "الوظيفة", track: "المسار", phone: "الجوال", notes: "ملاحظات" };
  function plan(records) {
    const list = names(), taken = new Set();
    return records.map((r) => {
      const name = String((r && r.name) || "").replace(/\s+/g, " ").trim(); if (!name) return { title: "", changes: [] };
      const hit = match(name, list).filter((n) => !taken.has(n));
      if (hit.length > 1) return { title: name, changes: [] };
      const n = hit[0] || name; taken.add(n);
      const cur = files()[n] || {}, m = meta(n), set = {}, docs = {};
      const changes = hit.length ? [] : ["اسم جديد"];
      if (!cur.kind && KINDS.includes(r.kind)) { set.kind = r.kind; changes.push("الصفة: " + r.kind); }
      Object.keys(FL).forEach((k) => { if (r[k] && !cur[k]) { set[k] = String(r[k]); changes.push(FL[k] + ": " + r[k]); } });
      const from = /^\d{4}-\d\d-\d\d$/.test(r.from || "") && !m.from ? r.from : "";
      if (from) changes.push("بداية العمل: " + dmy(from));
      DOCS.forEach(([k, t]) => { const d = r.docs && r.docs[k]; if (d && !(cur.docs || {})[k]) { docs[k] = d; changes.push("✓ " + t); } });
      return { title: n, note: hit.length && n !== name ? "في الملف: " + name : "", changes, apply() {
        if (!names().includes(n)) { const H = App.admReports._core.HDR(); H.staff = (String(H.staff || "").trim() ? String(H.staff).replace(/\s+$/, "") + "\n" : "") + n; }
        const all = files(); all[n] = Object.assign({}, all[n], set, { docs: Object.assign({}, (all[n] || {}).docs, docs) });
        if (from) SA().setMeta(n, "from", from);
      } };
    });
  }

  function add(name) {
    const n = String(name || "").replace(/\s+/g, " ").trim(); if (!n) return;
    if (names().includes(n)) { pick = n; return render(); }
    const H = App.admReports._core.HDR(); H.staff = (String(H.staff || "").trim() ? String(H.staff).replace(/\s+$/, "") + "\n" : "") + n;
    pick = n; App.store.save(); render();
  }

  /* الحذف: الاسم من قائمة الفريق وملفه وبياناته. أيام الدوام المسجّلة تبقى في السجل، فإعادة الاسم تعيدها */
  function remove(list, silent) {
    const all = names(), gone = list.filter((n) => all.includes(n));
    if (!gone.length) return false;
    const who = gone.length === 1 ? "«" + gone[0] + "»" : gone.length + " أسماء:\n• " + gone.join("\n• ");
    if (!silent && !window.confirm("حذف " + who + " من قائمة الموظفين والمدربين؟\n\nيُحذف من «دوام الموظفين» و«تقييم الموظفين» أيضاً مع ملفه ووثائقه.\nإن كان قد ترك العمل وتريد بقاء سجله، ألغِ وضع له «نهاية العمل» في ملفه.")) return false;
    const H = App.admReports._core.HDR(), F = files(), M = Object.assign({}, H.staffMeta);
    undo = { names: gone, staff: H.staff, files: {}, meta: {} };
    gone.forEach((n) => { if (F[n]) undo.files[n] = F[n]; if (M[n]) undo.meta[n] = M[n]; delete F[n]; delete M[n]; marked.delete(n); });
    H.staff = String(H.staff || "").split("\n").filter((x) => !gone.includes(x.trim())).join("\n");
    H.staffMeta = M; if (gone.includes(pick)) pick = ""; App.store.save(); render();
    return true;
  }
  function restore() {
    if (!undo) return;
    const H = App.admReports._core.HDR(), now = names();
    // ما أُضيف بعد الحذف يبقى: نعيد الترتيب القديم ثم نلحق الجديد
    const old = String(undo.staff || "").split("\n").map((x) => x.trim()).filter(Boolean);
    const back = old.filter((n) => now.includes(n) || undo.names.includes(n));
    H.staff = back.concat(now.filter((n) => !back.includes(n))).join("\n");
    Object.assign(files(), undo.files); H.staffMeta = Object.assign({}, H.staffMeta, undo.meta);
    undo = null; App.store.save(); render();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-sf]"); if (!b) return;
    const a = b.dataset.sf;
    if (a === "open") { pick = b.dataset.n; render(); const p = $("sf-profile"); if (p) p.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if (a === "close") { pick = ""; render(); }
    else if (a === "filter") { filter = filter === b.dataset.k ? "" : b.dataset.k; render(); }
    else if (a === "add") add(($("sf-new") || {}).value);
    else if (a === "xlsx") xlsx();
    else if (a === "fill") App.fill.open("staff", plan, render);
    else if (a === "del") remove([b.dataset.n]);
    else if (a === "del-marked") remove([...marked]);
    else if (a === "unmark") { marked.clear(); render(); }
    else if (a === "undo") restore();
  });
  document.addEventListener("change", (e) => {
    const x = e.target; if (!x.closest || !x.closest("#sf-body")) return;
    if (x.id === "sf-filter") { filter = x.value; marked.clear(); return render(); }
    if (x.dataset.sfMark) { if (x.checked) marked.add(x.dataset.sfMark); else marked.delete(x.dataset.sfMark); return render(); }
    if (x.hasAttribute("data-sf-all")) { x.closest("table").querySelectorAll("[data-sf-mark]").forEach((c) => { if (x.checked) marked.add(c.dataset.sfMark); else marked.delete(c.dataset.sfMark); }); return render(); }
    if (!pick) return;
    if (x.dataset.sfF) { put(pick, x.dataset.sfF, x.value.trim()); return render(); }
    if (x.dataset.sfM) { SA().setMeta(pick, x.dataset.sfM, x.value); return render(); }
    if (x.dataset.sfDoc) { const f = fileOf(pick), d = Object.assign({}, f.docs); if (x.checked) d[x.dataset.sfDoc] = today(); else delete d[x.dataset.sfDoc]; put(pick, "docs", d); render(); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "sf-q") return;
    q = e.target.value; marked.clear(); const pos = e.target.selectionStart; render(); const s = $("sf-q"); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "sf-new") add(e.target.value); });

  App.staffFiles = { render, people, stats, add, plan, remove, restore, DOCS };
})(window.App = window.App || {});
