/* التراخيص والوثائق الرسمية: كل رخصة أو عدم ممانعة أو عقد أو اعتماد، بجهته ورقمه وتاريخ انتهائه.
   ما يقترب انتهاؤه يظهر في «ما يحتاجه اليوم» بلوحة المنسق قبل موعده، فلا يفوت تجديد. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const KINDS = ["رخصة", "عدم ممانعة", "عقد", "اعتماد", "كتاب رسمي", "أخرى"];
  /* البنود المعتادة لمركز تدريب: أسماء فقط، يكمل المنسق الجهة والتواريخ */
  const COMMON = [["رخصة مركز التدريب", "رخصة", "وزارة العمل"], ["رخصة المركز التعليمي", "رخصة", "وزارة التربية والتعليم"], ["رخصة البلدية", "رخصة", "البلدية"],
    ["عدم ممانعة وزارة الداخلية", "عدم ممانعة", "وزارة الداخلية"], ["عدم ممانعة الدفاع المدني", "عدم ممانعة", "الدفاع المدني"], ["عدم ممانعة البلدية", "عدم ممانعة", "البلدية"],
    ["عقد إيجار المقر", "عقد", "المالك"], ["اعتماد شهادة الدبلومة", "اعتماد", "وزارة العمل"], ["ترخيص الجهة المنفذة", "رخصة", ""], ["اعتماد مجلس الإدارة", "اعتماد", ""]];
  const SOON = 60;   // يوماً قبل الانتهاء يبدأ التنبيه
  let filter = "", editing = "", q = "";

  const list = () => { const s = App.store.get(); s.licenses = Array.isArray(s.licenses) ? s.licenses : []; return s.licenses; };
  const save = () => App.store.save();
  const uid = () => "lc" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* الحالة: منتهية، تنتهي قريباً، سارية، بلا تاريخ انتهاء، أو قيد التجديد */
  function stateOf(x, day) {
    const d = day || today();
    if (x.renewing) return { k: "renew", t: "قيد التجديد", left: x.expires ? gap(d, x.expires) : null };
    if (!x.expires) return { k: "open", t: "بلا تاريخ انتهاء", left: null };
    const left = gap(d, x.expires);
    return left < 0 ? { k: "bad", t: "منتهية منذ " + -left + " يوماً", left } : left <= SOON ? { k: "soon", t: "تنتهي بعد " + left + " يوماً", left } : { k: "ok", t: "سارية", left };
  }
  function stats(day) {
    const l = list().map((x) => stateOf(x, day)), n = (k) => l.filter((s) => s.k === k).length;
    const next = list().filter((x) => x.expires && !x.renewing && gap(day || today(), x.expires) >= 0).sort((a, b) => a.expires.localeCompare(b.expires))[0];
    return { n: l.length, ok: n("ok"), soon: n("soon"), bad: n("bad"), renew: n("renew"), open: n("open"), noFile: list().filter((x) => !x.file).length, next };
  }
  /* لـ«ما يحتاجه اليوم»: المنتهي، وما ينتهي خلال المدة */
  function alerts(day) {
    return list().map((x) => ({ x, s: stateOf(x, day) })).filter((o) => o.s.k === "bad" || o.s.k === "soon" || (o.s.k === "renew" && o.s.left != null && o.s.left < 0))
      .sort((a, b) => (a.s.left == null ? 0 : a.s.left) - (b.s.left == null ? 0 : b.s.left));
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    const btn = (k) => '<button type="button" class="ts-open" data-lc="filter" data-k="' + k + '" aria-pressed="' + (filter === k) + '">' + (filter === k ? "✓ معروضة في القائمة" : "اعرضها في القائمة") + "</button>";
    return T.section("lic-stats", "حال الوثائق", "التنبيه يبدأ قبل الانتهاء بـ" + SOON + " يوماً، ويظهر في لوحة المنسق", [
      T.tile({ title: "سارية", a: "#166534", b: "#14532d", n: s.ok, unit: "وثيقة", pct: s.n ? (s.ok / s.n) * 100 : null, last: ["أقرب انتهاء", s.next ? dmy(s.next.expires) : "—"], btn: s.ok ? btn("ok") : "" }),
      T.tile({ title: "تنتهي قريباً", a: s.soon ? "#9a3412" : "#475569", b: s.soon ? "#7c2d12" : "#334155", n: s.soon, unit: "خلال " + SOON + " يوماً", pct: s.n ? (s.soon / s.n) * 100 : null, btn: s.soon ? btn("soon") : "" }),
      T.tile({ title: "منتهية", a: s.bad ? "#b91c1c" : "#475569", b: s.bad ? "#991b1b" : "#334155", n: s.bad, unit: "وثيقة", pct: s.n ? (s.bad / s.n) * 100 : null, boxes: [["قيد التجديد", s.renew]], btn: s.bad ? btn("bad") : "" }),
      T.tile({ title: "ناقصة البيانات", a: "#4338ca", b: "#6d28d9", n: s.open + s.noFile, unit: "ملاحظة", pct: null, boxes: [["بلا تاريخ انتهاء", s.open], ["بلا مكان للملف", s.noFile]], btn: s.open ? btn("open") : "" }),
    ], "المجموع <b>" + s.n + "</b>");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (k, v, type, ph) => '<input type="' + (type || "text") + '" id="lc-' + k + '" value="' + esc(v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ">";

  function form() {
    const x = list().find((y) => y.id === editing) || {};
    return '<div class="card" id="lc-form"><h3>' + (editing ? "تعديل وثيقة" : "وثيقة جديدة") + '</h3><div class="sf-form">'
      + field("اسم الوثيقة", inp("name", x.name, "text", "مثل: رخصة مركز التدريب"))
      + field("النوع", '<select id="lc-kind">' + KINDS.map((k) => "<option" + (k === (x.kind || KINDS[0]) ? " selected" : "") + ">" + k + "</option>").join("") + "</select>")
      + field("الجهة المانحة", inp("issuer", x.issuer)) + field("الرقم", inp("number", x.number))
      + field("تاريخ الإصدار", inp("issued", x.issued, "date")) + field("تاريخ الانتهاء", inp("expires", x.expires, "date"))
      + field("مكان الملف", inp("file", x.file, "text", "مثل: مرحلة التحضير/وزارة العمل"), true)
      + field("خطوات التجديد والمتطلبات", '<textarea id="lc-notes" rows="2">' + esc(x.notes) + "</textarea>", true)
      + '<label class="cd-chk"><input type="checkbox" id="lc-renewing"' + (x.renewing ? " checked" : "") + "> قُدّم طلب التجديد وننتظر الرد</label></div>"
      + '<div class="btn-row"><button type="button" class="btn" data-lc="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-lc="cancel">إلغاء</button>' : "")
      + (list().length ? "" : '<button type="button" class="btn secondary" data-lc="common">أضف البنود المعتادة (' + COMMON.length + ")</button>") + "</div></div>";
  }

  function table() {
    const day = today(), ql = q.trim();
    const l = list().map((x) => ({ x, s: stateOf(x, day) })).filter((o) => (!filter || o.s.k === filter) && (!ql || [o.x.name, o.x.issuer, o.x.number, o.x.kind].join(" ").includes(ql)))
      .sort((a, b) => (a.s.left == null ? 1e6 : a.s.left) - (b.s.left == null ? 1e6 : b.s.left));
    const FL = { "": "الكل", bad: "المنتهية", soon: "تنتهي قريباً", renew: "قيد التجديد", ok: "السارية", open: "بلا تاريخ انتهاء" };
    return '<div class="card"><div class="sf-bar"><input type="search" id="lc-q" placeholder="ابحث بالاسم أو الجهة أو الرقم" value="' + esc(q) + '"><select id="lc-filter">'
      + Object.keys(FL).map((k) => '<option value="' + k + '"' + (k === filter ? " selected" : "") + ">" + FL[k] + "</option>").join("") + '</select><button type="button" class="btn secondary small" data-lc="xlsx">⤓ الكشف Excel</button><button type="button" class="btn secondary small" data-lc="fill">📥 تعبئة من ملف</button></div>'
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="lc-list"><thead><tr><th>الوثيقة</th><th>النوع</th><th>الجهة</th><th>الرقم</th><th>الإصدار</th><th>الانتهاء</th><th>الحالة</th><th>مكان الملف</th><th></th></tr></thead><tbody>'
        + l.map(({ x, s }) => '<tr class="lc-' + s.k + '"><td><b>' + esc(x.name) + "</b>" + (x.notes ? "<br><small>" + esc(x.notes) + "</small>" : "") + "</td><td>" + esc(x.kind || "—") + "</td><td>" + esc(x.issuer || "—") + '</td><td dir="ltr">' + esc(x.number || "—") + "</td><td>" + dmy(x.issued) + "</td><td>" + dmy(x.expires) + '</td><td><span class="lc-badge">' + esc(s.t) + "</span></td><td><small>" + esc(x.file || "—") + "</small></td>"
          + '<td class="lc-act"><button type="button" class="btn secondary small" data-lc="edit" data-id="' + esc(x.id) + '">تعديل</button>' + (s.k === "bad" || s.k === "soon" || s.k === "renew" ? '<button type="button" class="btn secondary small" data-lc="renewed" data-id="' + esc(x.id) + '">جُدّدت</button>' : "") + '<button type="button" class="btn secondary small" data-lc="del" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
        + "</tbody></table></div>" : "<p>" + (list().length ? "لا وثيقة تطابق." : "لا وثائق بعد. أضف أول وثيقة من الأعلى، أو البنود المعتادة دفعة واحدة.") + "</p>") + "</div>";
  }

  function render() {
    const box = $("lc-body"); if (!box) return;
    box.innerHTML = tiles() + form() + table();
  }

  const val = (k) => (($("lc-" + k) || {}).value || "").trim();
  function saveForm() {
    const name = val("name"); if (!name) return App.ui.toast("اكتب اسم الوثيقة");
    const exp = val("expires"), iss = val("issued");
    if (exp && iss && exp < iss) return App.ui.toast("تاريخ الانتهاء قبل تاريخ الإصدار");
    const rec = { name, kind: val("kind"), issuer: val("issuer"), number: val("number"), issued: iss, expires: exp, file: val("file"), notes: val("notes"), renewing: !!($("lc-renewing") || {}).checked, at: Date.now() };
    const l = list(), i = l.findIndex((x) => x.id === editing);
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid() }, rec));
    editing = ""; save(); App.ui.toast("حُفظت الوثيقة"); render();
  }
  /* تعبئة من ملف: وثيقة بنفس الرقم أو الاسم تُكمَّل خاناتها الفارغة، وغيرها تُضاف */
  const key = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  const FL2 = { kind: "النوع", issuer: "الجهة", number: "الرقم", issued: "الإصدار", expires: "الانتهاء", notes: "ملاحظات" };
  function plan(records) {
    const l = list(), used = new Set();
    return records.map((r) => {
      const name = String((r && r.name) || "").trim(); if (!name) return { title: "", changes: [] };
      const x = l.find((y) => !used.has(y.id) && ((r.number && y.number && String(y.number) === String(r.number)) || key(y.name) === key(name)));
      if (x) used.add(x.id);
      const set = {}, ch = x ? [] : ["وثيقة جديدة"];
      Object.keys(FL2).forEach((k) => { if (r[k] && !(x && x[k])) { set[k] = String(r[k]); ch.push(FL2[k] + ": " + (/^\d{4}-\d\d-\d\d$/.test(r[k]) ? dmy(r[k]) : k === "notes" ? "…" : r[k])); } });
      return { title: name, changes: ch, apply() { if (x) Object.assign(x, set, { at: Date.now() }); else l.push(Object.assign({ id: uid(), name }, set, { at: Date.now() })); } };
    });
  }
  /* جُدّدت: يُسأل عن تاريخ الانتهاء الجديد، ويبقى القديم في الملاحظات */
  function renewed(id) {
    const x = list().find((y) => y.id === id); if (!x) return;
    const next = window.prompt("تاريخ الانتهاء الجديد لـ«" + x.name + "» (سنة-شهر-يوم):", x.expires ? addDays(x.expires, 365) : addDays(today(), 365));
    if (!next) return; if (!/^\d{4}-\d\d-\d\d$/.test(next.trim())) return App.ui.toast("اكتب التاريخ بصيغة 2027-01-31");
    x.history = (x.history || []).concat([{ from: x.issued || "", to: x.expires || "", at: today() }]);
    x.issued = today(); x.expires = next.trim(); x.renewing = false; x.at = Date.now(); save(); App.ui.toast("سُجّل التجديد"); render();
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("التراخيص", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["#", "الوثيقة", "النوع", "الجهة", "الرقم", "تاريخ الإصدار", "تاريخ الانتهاء", "الحالة", "مكان الملف", "خطوات التجديد"]);
    list().forEach((x, i) => ws.addRow([i + 1, x.name, x.kind, x.issuer, x.number, dmy(x.issued), dmy(x.expires), stateOf(x).t, x.file, x.notes]));
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = i === 1 || i === 9 ? 32 : 16; });
    App.ui.download("التراخيص والوثائق الرسمية - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-lc]"); if (!b) return;
    const a = b.dataset.lc, id = b.dataset.id;
    if (a === "save") saveForm();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "edit") { editing = id; render(); const f = $("lc-form"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if (a === "del") { const x = list().find((y) => y.id === id); if (x && window.confirm("حذف «" + x.name + "» من القائمة؟")) { App.store.get().licenses = list().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "renewed") renewed(id);
    else if (a === "filter") { filter = filter === b.dataset.k ? "" : b.dataset.k; render(); }
    else if (a === "common") { const l = list(); COMMON.forEach(([name, kind, issuer]) => { if (!l.some((x) => x.name === name)) l.push({ id: uid(), name, kind, issuer, at: Date.now() }); }); save(); App.ui.toast("أُضيفت البنود؛ أكمل تواريخها"); render(); }
    else if (a === "xlsx") xlsx();
    else if (a === "fill") App.fill.open("licenses", plan, render);
  });
  document.addEventListener("change", (e) => { if (e.target.id === "lc-filter") { filter = e.target.value; render(); } });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "lc-q") return;
    q = e.target.value; const pos = e.target.selectionStart; render(); const s = $("lc-q"); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });

  App.licenses = { plan, render, stats, alerts, stateOf, COMMON, SOON };
})(window.App = window.App || {});
