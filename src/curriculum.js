/* المناهج والحقائب: ملف لكل مسار تدريبي، وثائقه (الخطة والمادة والاختبارات والاستبانات واعتماد الوزارة)،
   وحقيبته (الأصناف والكميات والأسعار) وأعداد متدربيه، وتوزيع درجاته. من الحقيبة تُحسب كلفتها واحتياج الأصناف،
   ويُنشأ منها طلب شراء مسوّدة. أيام المحتوى التدريبي تبقى في «الخطط». تُحفظ على الخادم مع بيانات الموقع. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const num = (v) => { const n = Math.round(Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""))); return isFinite(n) && n > 0 ? n : 0; };
  const money = (n) => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString("en-US");
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const KINDS = ["مهني", "رقمي", "مشترك"];
  const STAGES = [["n1", "المرحلة الأولى"], ["n2", "المرحلة الثانية"], ["n3", "المرحلة الثالثة"]];
  const DOCS = [["plan", "الخطة التدريبية"], ["material", "المادة التدريبية"], ["exams", "الاختبارات"], ["prepost", "الاستبانة القبلية والبعدية"], ["satisfaction", "استبانة رضا المتدربين"],
    ["ministry", "اعتماد وزارة العمل للخطة"], ["baglist", "قائمة محتويات الحقيبة"], ["tender", "عطاء توريد الحقيبة"]];
  const W0 = { w1: 50, w2: 30, w3: 20 };   // العملي والنظري والأنشطة، كما في كتاب توزيع الدرجات
  const PALETTE = [["#4338ca", "#6d28d9"], ["#be185d", "#9d174d"], ["#115e59", "#065f46"], ["#9a3412", "#7c2d12"], ["#075985", "#1e40af"], ["#0f766e", "#115e59"], ["#a16207", "#854d0e"], ["#7e22ce", "#6b21a8"], ["#475569", "#334155"]];
  let scope = "", editing = "", open = "", q = "";

  const list = () => { const s = App.store.get(); s.curriculum = Array.isArray(s.curriculum) ? s.curriculum : []; return s.curriculum; };
  const save = () => App.store.save();
  const uid = () => "cu" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const commonNames = () => (App.admissions && App.admissions.COMMON ? App.admissions.COMMON.map((x) => x[0]) : []).concat("المهارات الحياتية");
  const kindOf = (name, i) => (name === "المهارات الحياتية" ? "مشترك" : i < 4 ? "مهني" : "رقمي");

  /* «الصنف | الوحدة | الكمية | سعر الوحدة» في كل سطر، ويصحّ لصقه من Excel */
  function parseItems(text) {
    return String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const p = l.split(/\s*[|\t]\s*/), n = (v) => { const x = Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, "")); return isFinite(x) ? x : 0; };
      return { name: p[0] || "", unit: p[1] || "", qty: n(p[2]) || (p[2] === undefined ? 1 : 0), price: n(p[3]) };
    }).filter((x) => x.name);
  }
  const itemsText = (items) => (items || []).map((x) => [x.name, x.unit, x.qty, x.price].join(" | ")).join("\n");
  const bagCost = (c) => (c.bag || []).reduce((a, x) => a + (Number(x.qty) || 0) * (Number(x.price) || 0), 0);
  const traineesOf = (c, sc) => (sc ? num(c[sc]) : num(c.n1) + num(c.n2) + num(c.n3));
  const docsDone = (c) => DOCS.filter(([k]) => c.docs && c.docs[k]).length;
  const weights = (c) => ({ w1: c.w1 == null ? W0.w1 : num(c.w1), w2: c.w2 == null ? W0.w2 : num(c.w2), w3: c.w3 == null ? W0.w3 : num(c.w3) });
  const weightsOk = (c) => { const w = weights(c); return w.w1 + w.w2 + w.w3 === 100; };

  function stats() {
    const l = list(), t = (c) => traineesOf(c, scope), bags = l.reduce((a, c) => a + (c.bag && c.bag.length ? t(c) : 0), 0), cost = l.reduce((a, c) => a + bagCost(c) * t(c), 0);
    const items = new Set(); l.forEach((c) => (c.bag || []).forEach((x) => items.add(String(x.name).trim())));
    const full = l.filter((c) => docsDone(c) === DOCS.length).length, tot = l.length * DOCS.length, got = l.reduce((a, c) => a + docsDone(c), 0);
    const avg = (k) => (l.length ? Math.round(l.reduce((a, c) => a + weights(c)[k], 0) / l.length) : 0);
    return { n: l.length, prof: l.filter((c) => c.kind === "مهني").length, dig: l.filter((c) => c.kind === "رقمي").length, trainees: l.reduce((a, c) => a + t(c), 0), full, partial: l.length - full, missing: tot - got, pct: tot ? Math.round((got / tot) * 100) : 0,
      bags, cost, withBag: l.filter((c) => c.bag && c.bag.length).length, noBag: l.filter((c) => !(c.bag && c.bag.length)).length, items: items.size, w1: avg("w1"), w2: avg("w2"), w3: avg("w3"), badW: l.filter((c) => !weightsOk(c)).length };
  }
  /* احتياج كل صنف عبر المسارات: الكمية في الحقيبة × عدد المتدربين */
  function demand() {
    const m = {};
    list().forEach((c) => { const n = traineesOf(c, scope); (c.bag || []).forEach((x) => { const k = String(x.name).trim(), r = (m[k] = m[k] || { name: k, unit: x.unit || "", qty: 0, cost: 0, tracks: 0 }); r.qty += (Number(x.qty) || 0) * n; r.cost += (Number(x.qty) || 0) * (Number(x.price) || 0) * n; r.tracks++; }); });
    return Object.values(m).sort((a, b) => b.cost - a.cost);
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    const sl = scope ? STAGES.find((x) => x[0] === scope)[1] : "كل المراحل";
    return T.section("cur-stats", "حال المناهج والحقائب", "الحقائب والتكلفة لـ«" + sl + "» · غيّر المرحلة من القائمة تحت المربعات", [
      T.tile({ title: "المسارات", a: "#4338ca", b: "#6d28d9", n: s.n, unit: "مسار", pct: null, boxes: [["مهنية", s.prof], ["رقمية", s.dig]], last: ["المتدربون", s.trainees] }),
      T.tile({ title: "اكتمال الوثائق", a: s.missing ? "#9a3412" : "#166534", b: s.missing ? "#7c2d12" : "#14532d", n: s.pct + "%", unit: "من الوثائق المطلوبة", pct: s.pct, boxes: [["مسارات مكتملة", s.full], ["مسارات ناقصة", s.partial]], last: ["وثائق ناقصة", s.missing] }),
      T.tile({ title: "الحقائب", a: "#115e59", b: "#065f46", n: s.bags, unit: "حقيبة", pct: s.n ? (s.withBag / s.n) * 100 : null, boxes: [["مسارات بحقيبة", s.withBag], ["بلا حقيبة", s.noBag]], last: ["التكلفة (شيكل)", money(s.cost)] }),
      T.tile({ title: "أصناف الحقائب", a: "#075985", b: "#1e40af", n: s.items, unit: "صنف مختلف", pct: null, last: ["للمجموع والاحتياج", "الجدول أسفل الصفحة"] }),
      T.tile({ title: "توزيع الدرجات", a: s.badW ? "#b91c1c" : "#be185d", b: s.badW ? "#991b1b" : "#9d174d", n: s.w1 + "/" + s.w2 + "/" + s.w3, unit: "عملي / نظري / أنشطة", pct: null, last: ["أوزانها لا تساوي 100", s.badW] }),
    ], "");
  }
  function trackTiles() {
    const T = App.trackStats, l = list(); if (!T || !l.length) return "";
    return T.section("cur-tracks", "المسارات", "الشريط: نسبة الوثائق المكتملة", l.map((c, i) => T.tile({ title: c.track, a: PALETTE[i % PALETTE.length][0], b: PALETTE[i % PALETTE.length][1], n: traineesOf(c, scope), unit: "متدرباً", pct: (docsDone(c) / DOCS.length) * 100,
      boxes: [["الوثائق", docsDone(c) + "/" + DOCS.length], ["أصناف الحقيبة", (c.bag || []).length], ["كلفة الحقيبة", money(bagCost(c))], ["الإجمالي", money(bagCost(c) * traineesOf(c, scope))]],
      last: ["الدرجات", (() => { const w = weights(c); return w.w1 + " / " + w.w2 + " / " + w.w3 + (weightsOk(c) ? "" : " ⚠"); })()], btn: '<button type="button" class="ts-open" data-cu="open" data-id="' + esc(c.id) + '">افتح ملف المسار</button>' })), "");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (id, v, type, ph, lst) => '<input type="' + (type || "text") + '" id="' + id + '" value="' + esc(v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + (lst ? ' list="' + lst + '"' : "") + (type === "number" ? ' min="0"' : "") + ">";

  function form() {
    const x = list().find((y) => y.id === editing) || {}, w = weights(x);
    return '<div class="card" id="cu-form"><h3>' + (editing ? "ملف المسار: " + esc(x.track) : "مسار جديد") + '</h3><div class="sf-form">'
      + field("اسم المسار", inp("cu-track", x.track, "text", "", "cu-names") + '<datalist id="cu-names">' + commonNames().map((t) => '<option value="' + esc(t) + '">').join("") + "</datalist>")
      + field("النوع", '<select id="cu-kind">' + KINDS.map((k) => "<option" + (k === (x.kind || KINDS[0]) ? " selected" : "") + ">" + k + "</option>").join("") + "</select>")
      + field("ساعات المسار", inp("cu-hours", x.hours || "", "number")) + field("المدرب", inp("cu-trainer", x.trainer))
      + STAGES.map(([k, t]) => field("متدربو " + t, inp("cu-" + k, x[k] || "", "number"))).join("")
      + field("وزن العملي %", inp("cu-w1", w.w1, "number")) + field("وزن النظري %", inp("cu-w2", w.w2, "number")) + field("وزن الأنشطة %", inp("cu-w3", w.w3, "number"))
      + field("مكان ملفات المسار", inp("cu-where", x.where, "text", "مثل: المسارات التدريبية/مسار الحلاقة"), true) + "</div>"
      + "<h4>الوثائق</h4><ul class=\"sf-docs\">" + DOCS.map(([k, t]) => { const d = (x.docs || {})[k]; return '<li class="' + (d ? "ok" : "no") + '"><label><input type="checkbox" data-cu-doc="' + k + '"' + (d ? " checked" : "") + "> " + t + "</label>" + (d ? "<small>سُجّلت " + dmy(d) + "</small>" : "") + "</li>"; }).join("") + "</ul>"
      + '<div class="sf-form">' + field("محتويات الحقيبة — في كل سطر: الصنف | الوحدة | الكمية | سعر الوحدة بالشيكل", '<textarea id="cu-bag" rows="7" placeholder="ماكنة قص | عدد | 1 | 800">' + esc(itemsText(x.bag)) + "</textarea>", true)
      + field("ملاحظات", '<textarea id="cu-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-cu="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-cu="cancel">إغلاق</button>' : "")
      + (editing && (x.bag || []).length ? '<button type="button" class="btn secondary" data-cu="word" data-id="' + esc(x.id) + '">قائمة الحقيبة Word</button><button type="button" class="btn secondary" data-cu="topo" data-id="' + esc(x.id) + '">أنشئ مسودة طلب شراء</button>' : "")
      + (list().length ? "" : '<button type="button" class="btn secondary" data-cu="common">أضف مسارات المشروع</button>') + "</div>"
      + (editing && (x.bag || []).length ? '<p class="cc-note">كلفة الحقيبة <b>' + money(bagCost(x)) + "</b> شيكل" + (traineesOf(x, scope) ? " × " + traineesOf(x, scope) + " متدرباً = <b>" + money(bagCost(x) * traineesOf(x, scope)) + "</b> شيكل" : "") + ". مسودة الطلب تحسب الكميات لعدد متدربي المرحلة المعروضة.</p>" : "") + "</div>";
  }
  function scopeBar() {
    return '<div class="sf-bar"><label class="field"><span>المرحلة المعروضة للحقائب</span><select id="cu-scope"><option value="">كل المراحل</option>' + STAGES.map(([k, t]) => '<option value="' + k + '"' + (k === scope ? " selected" : "") + ">" + t + "</option>").join("") + '</select></label>'
      + '<input type="search" id="cu-q" placeholder="ابحث باسم المسار أو المدرب" value="' + esc(q) + '"><button type="button" class="btn secondary small" data-cu="fill">عبّئ المتدربين من القبول</button><button type="button" class="btn secondary small" data-cu="xlsx">⤓ Excel</button></div>';
  }
  function table() {
    const ql = q.trim(), l = list().filter((c) => !ql || [c.track, c.trainer, c.kind].join(" ").includes(ql));
    return '<div class="card"><h3>المسارات</h3>' + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="cu-list"><thead><tr><th>المسار</th><th>النوع</th><th>المدرب</th><th>الساعات</th><th>المتدربون</th><th>الوثائق</th><th>أصناف الحقيبة</th><th>كلفة الحقيبة</th><th>الإجمالي</th><th></th></tr></thead><tbody>'
      + l.map((c) => "<tr><td><b>" + esc(c.track) + "</b></td><td>" + esc(c.kind || "—") + "</td><td>" + esc(c.trainer || "—") + "</td><td>" + (num(c.hours) || "—") + "</td><td>" + traineesOf(c, scope) + '</td><td class="' + (docsDone(c) < DOCS.length ? "sf-warn" : "") + '">' + docsDone(c) + " / " + DOCS.length + "</td><td>" + (c.bag || []).length + "</td><td>" + money(bagCost(c)) + "</td><td><b>" + money(bagCost(c) * traineesOf(c, scope)) + '</b></td><td class="lc-act"><button type="button" class="btn secondary small" data-cu="open" data-id="' + esc(c.id) + '">الملف</button><button type="button" class="btn secondary small" data-cu="del" data-id="' + esc(c.id) + '">حذف</button></td></tr>').join("")
      + "</tbody></table></div>" : "<p>لا مسارات بعد. أضف أول مسار من الأسفل، أو «أضف مسارات المشروع».</p>") + "</div>";
  }
  function demandCard() {
    const d = demand(); if (!d.length) return "";
    const tot = d.reduce((a, x) => a + x.cost, 0);
    return '<div class="card"><details id="cu-demand"' + (open === "demand" ? " open" : "") + '><summary><b>احتياج الأصناف من كل الحقائب</b> (' + d.length + " صنفاً — " + money(tot) + " شيكل)</summary>"
      + '<div class="ar-grid-wrap"><table class="ar-grid sa-grid"><thead><tr><th>الصنف</th><th>الوحدة</th><th>الكمية المطلوبة</th><th>التكلفة (شيكل)</th><th>عدد المسارات</th></tr></thead><tbody>'
      + d.map((x) => "<tr><td>" + esc(x.name) + "</td><td>" + esc(x.unit) + "</td><td><b>" + money(x.qty) + "</b></td><td>" + money(x.cost) + "</td><td>" + x.tracks + "</td></tr>").join("") + "</tbody></table></div></details></div>";
  }

  function render() {
    const box = $("cu-body"); if (!box) return;
    box.innerHTML = tiles() + scopeBar() + trackTiles() + table() + form() + demandCard();
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  function saveForm() {
    const track = val("cu-track"); if (!track) return App.ui.toast("اكتب اسم المسار");
    const l = list(), i = l.findIndex((x) => x.id === editing);
    if (i < 0 && l.some((x) => x.track === track)) return App.ui.toast("المسار موجود؛ افتح ملفه واضغط «الملف» للتعديل");
    const w = { w1: num(val("cu-w1")), w2: num(val("cu-w2")), w3: num(val("cu-w3")) };
    const docs = {}, old = i >= 0 ? l[i].docs || {} : {};
    document.querySelectorAll("#cu-form [data-cu-doc]").forEach((c) => { if (c.checked) docs[c.dataset.cuDoc] = old[c.dataset.cuDoc] || today(); });
    const rec = { track, kind: val("cu-kind"), hours: num(val("cu-hours")), trainer: val("cu-trainer"), n1: num(val("cu-n1")), n2: num(val("cu-n2")), n3: num(val("cu-n3")), w1: w.w1, w2: w.w2, w3: w.w3, where: val("cu-where"), docs, bag: parseItems(val("cu-bag")), notes: val("cu-notes"), at: Date.now() };
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else { const c = Object.assign({ id: uid() }, rec); l.push(c); editing = c.id; }
    save(); App.ui.toast(w.w1 + w.w2 + w.w3 === 100 ? "حُفظ ملف المسار" : "حُفظ، لكن أوزان الدرجات لا تساوي 100"); render();
  }
  /* مسودة طلب شراء في صفحة المشتريات: كل صنف في الحقيبة × عدد متدربي المرحلة المعروضة */
  function toOrder(id) {
    const c = list().find((x) => x.id === id); if (!c || !(c.bag || []).length) return;
    const n = traineesOf(c, scope); if (!n) return App.ui.toast("اكتب عدد متدربي المسار (أو اختر مرحلة له متدربون)");
    if (!App.purchases || !App.purchases.orders) return App.ui.toast("صفحة المشتريات غير محمّلة");
    const sl = scope ? STAGES.find((x) => x[0] === scope)[1] : "كل المراحل";
    if (!window.confirm("إنشاء مسودة طلب شراء لحقائب «" + c.track + "»: " + n + " حقيبة (" + sl + ") بمبلغ " + money(bagCost(c) * n) + " شيكل؟")) return;
    App.purchases.orders().push({ id: "po" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), date: today(), track: c.track, desc: "توريد حقائب مسار " + c.track + " (" + n + " حقيبة)", status: "draft",
      items: c.bag.map((x) => ({ name: x.name, unit: x.unit, qty: (Number(x.qty) || 0) * n, price: Number(x.price) || 0 })), notes: "من ملف المنهج — " + sl, at: Date.now() });
    save(); App.ui.toast("أُنشئت مسودة في «المشتريات والموردون»");
  }
  /* المقبولون في كل مرحلة ← متدربو المسار بالاسم نفسه؛ للخانات الفارغة فقط */
  function fillTrainees() {
    const adm = App.admissions ? App.admissions.rows() : []; let n = 0;
    list().forEach((c) => STAGES.forEach(([k, t]) => { if (num(c[k])) return; const a = adm.find((x) => x.stage === t && x.track === c.track && num(x.accepted)); if (a) { c[k] = num(a.accepted); n++; } }));
    if (n) save(); App.ui.toast(n ? "عُبّئت " + n + " خانة من القبول" : "لا شيء لتعبئته (المسارات بأسمائها نفسها، ولها مقبولون في القبول)"); render();
  }
  async function word(id) {
    const c = list().find((x) => x.id === id); if (!c) return;
    if (!window.JSZip || !App.plans || !App.plans.kit) return App.ui.toast("مكتبة الملفات غير محمّلة");
    const K = App.plans.kit, rows = [["م", "الصنف", "الوحدة", "الكمية", "سعر الوحدة (شيكل)", "الإجمالي (شيكل)"]].concat((c.bag || []).map((x, i) => [String(i + 1), x.name, x.unit || "", money(x.qty), money(x.price), money((x.qty || 0) * (x.price || 0))]));
    rows.push(["", "إجمالي الحقيبة الواحدة", "", "", "", money(bagCost(c))]);
    const body = K.para("محتويات الحقيبة التدريبية — " + c.track, { center: true, bold: true, size: 32 }) + (traineesOf(c, "") ? K.para("عدد المتدربين: " + traineesOf(c, "") + " — إجمالي كلفة الحقائب: " + money(bagCost(c) * traineesOf(c, "")) + " شيكل", { bold: true }) : "") + K.table(rows, [600, 4200, 1000, 900, 1500, 1500]);
    try { App.ui.download("محتويات الحقيبة - " + c.track + ".docx", new Blob([await K.file(body)], { type: DOCX })); } catch (e) { App.ui.toast("تعذّر ملف Word: " + (e.message || e)); }
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("المسارات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["المسار", "النوع", "المدرب", "الساعات", "متدربو الأولى", "متدربو الثانية", "متدربو الثالثة", "الوثائق", "أصناف الحقيبة", "كلفة الحقيبة", "عملي %", "نظري %", "أنشطة %", "مكان الملفات"].concat(DOCS.map((d) => d[1])));
    list().forEach((c) => { const w = weights(c); ws.addRow([c.track, c.kind, c.trainer, num(c.hours), num(c.n1), num(c.n2), num(c.n3), docsDone(c) + "/" + DOCS.length, (c.bag || []).length, bagCost(c), w.w1, w.w2, w.w3, c.where].concat(DOCS.map(([k]) => ((c.docs || {})[k] ? "✓" : "")))); });
    const w2 = wb.addWorksheet("الحقائب", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] }); w2.addRow(["المسار", "الصنف", "الوحدة", "الكمية", "سعر الوحدة", "الإجمالي"]);
    list().forEach((c) => (c.bag || []).forEach((x) => w2.addRow([c.track, x.name, x.unit, x.qty, x.price, (x.qty || 0) * (x.price || 0)])));
    const w3 = wb.addWorksheet("الاحتياج", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] }); w3.addRow(["الصنف", "الوحدة", "الكمية المطلوبة", "التكلفة", "عدد المسارات"]); demand().forEach((x) => w3.addRow([x.name, x.unit, x.qty, x.cost, x.tracks]));
    [ws, w2, w3].forEach((w) => { w.getRow(1).font = { bold: true }; w.columns.forEach((cc, i) => { cc.width = i === 0 || i === 1 ? 30 : 15; }); });
    App.ui.download("المناهج والحقائب - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cu]"); if (!b) return;
    const a = b.dataset.cu, id = b.dataset.id;
    if (a === "save") saveForm();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "open") { editing = id; render(); const f = $("cu-form"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if (a === "del") { const c = list().find((x) => x.id === id); if (c && window.confirm("حذف ملف مسار «" + c.track + "»؟ لا يُحذف أي طلب شراء أُنشئ منه.")) { App.store.get().curriculum = list().filter((x) => x.id !== id); if (editing === id) editing = ""; save(); render(); } }
    else if (a === "common") { const l = list(); commonNames().forEach((t, i) => { if (!l.some((x) => x.track === t)) l.push({ id: uid(), track: t, kind: kindOf(t, i), docs: {}, bag: [], at: Date.now() }); }); save(); App.ui.toast("أُضيفت المسارات؛ افتح كل ملف وأكمله"); render(); }
    else if (a === "word") word(id);
    else if (a === "topo") toOrder(id);
    else if (a === "fill") fillTrainees();
    else if (a === "xlsx") xlsx();
  });
  document.addEventListener("change", (e) => { if (e.target.id === "cu-scope") { scope = e.target.value; render(); } });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "cu-q") return;
    q = e.target.value; const pos = e.target.selectionStart; render(); const s = $("cu-q"); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });

  /* تعبئة من ملف: ملف المسار يُكمَّل ما فارغ منه (النوع، الأوزان، أعداد المراحل، محتوى الحقيبة)، وغيره يُضاف */
  function plan(records) {
    const F = App.fill, l = list();
    return records.map((r) => {
      const tr = String((r && r.track) || "").trim(); if (!tr) return { title: "", changes: [] };
      const x = l.find((y) => F.tk(y.track) === F.tk(tr)), set = {}, ch = x ? [] : ["مسار جديد"];
      if (r.kind && !(x && x.kind)) { set.kind = r.kind; ch.push("النوع: " + r.kind); }
      ["w1", "w2", "w3"].forEach((k) => { if (r[k] != null && !(x && x[k] != null)) { set[k] = num(r[k]); } });
      if (set.w1 != null) ch.push("أوزان الدرجات " + [r.w1, r.w2, r.w3].join("/"));
      ["n1", "n2", "n3"].forEach((k) => { if (num(r[k]) && !(x && num(x[k]))) { set[k] = num(r[k]); ch.push("متدربو " + (STAGES.find((s) => s[0] === k) || [0, k])[1] + ": " + num(r[k])); } });
      if (Array.isArray(r.bag) && r.bag.length && !(x && x.bag && x.bag.length)) { set.bag = r.bag.map((b) => ({ name: String(b[0]), unit: String(b[1] || ""), qty: Number(b[2]) || 0, price: Number(b[3]) || 0 })); ch.push("محتوى الحقيبة: " + set.bag.length + " صنفاً"); }
      if (r.notes && !(x && x.notes)) { set.notes = String(r.notes); ch.push("ملاحظات: …"); }
      return { title: tr, changes: ch, apply() { if (x) Object.assign(x, set, { at: Date.now() }); else l.push(Object.assign({ id: uid(), track: tr, docs: {}, bag: [] }, set, { at: Date.now() })); } };
    });
  }
  App.curriculum = { plan, render, stats, demand, parseItems, bagCost, list, _scope: (s) => { scope = s; }, _edit: (id) => { editing = id; } };
})(window.App = window.App || {});
