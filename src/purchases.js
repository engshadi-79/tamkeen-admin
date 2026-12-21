/* المشتريات والموردون: طلبات الشراء من الإعداد إلى التوريد (الأصناف بالكمية والسعر والإجمالي بالشيكل)،
   وسجل الموردين بمساراتهم وأرقامهم. كل طلب يُنزَّل بصيغة Word كما اعتاد المركز، وما تأخر يظهر في لوحة المنسق.
   الأسماء والأرقام يكتبها المنسق وتُحفظ على الخادم مع بيانات الموقع، ولا شيء منها في ملفات الموقع العامة. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const money = (n) => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString("en-US");
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const STATUS = [["draft", "مسودة"], ["wait", "بانتظار الموافقة"], ["ok", "معتمد"], ["supply", "قيد التوريد"], ["done", "وُرّد"], ["cancel", "مُلغى"]];
  const SN = Object.fromEntries(STATUS);
  const PALETTE = [["#4338ca", "#6d28d9"], ["#115e59", "#065f46"], ["#075985", "#1e40af"], ["#9a3412", "#7c2d12"], ["#be185d", "#9d174d"], ["#0f766e", "#115e59"]];
  const LATE_WAIT = 3;   // أيام انتظار الموافقة قبل التنبيه
  let tab = "orders", filter = "", editing = "", editingSup = "", q = "", sq = "";

  const orders = () => { const s = App.store.get(); s.purchaseOrders = Array.isArray(s.purchaseOrders) ? s.purchaseOrders : []; return s.purchaseOrders; };
  const suppliers = () => { const s = App.store.get(); s.suppliers = Array.isArray(s.suppliers) ? s.suppliers : []; return s.suppliers; };
  const save = () => App.store.save();
  /* تعبئة من ملف: طلب بنفس التاريخ والوصف والمسار لا يُكرَّر، ومورّد بنفس الاسم تُكمَّل خاناته الفارغة */
  const nk = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  function plan(records) {
    const ol = orders(), sl = suppliers(), seen = new Set();
    return records.map((r) => {
      if (r && r.type === "supplier") {
        const name = String(r.name || "").trim(), x = name && sl.find((y) => nk(y.name) === nk(name)); if (!name) return { title: "", changes: [] };
        const set = {}, ch = x ? [] : ["مورّد جديد"];
        ["track", "phone", "addr"].forEach((k) => { if (r[k] && !(x && x[k])) { set[k] = String(r[k]); ch.push({ track: "المسار", phone: "الجوال", addr: "العنوان" }[k] + ": " + r[k]); } });
        return { title: "مورّد: " + name, changes: ch, apply() { if (x) Object.assign(x, set, { at: Date.now() }); else sl.push(Object.assign({ id: uid("s"), name }, set, { at: Date.now() })); } };
      }
      const desc = String((r && r.desc) || "").trim(), k = [r && r.date, nk(desc), nk(r && r.track), (r.items || []).length].join("|");
      if (!desc) return { title: "", changes: [] };
      const dup = seen.has(k) || ol.some((o) => [o.date, nk(o.desc), nk(o.track), (o.items || []).length].join("|") === k); seen.add(k);
      const items = (r.items || []).map((i) => ({ name: String(i.name || ""), unit: String(i.unit || ""), qty: i.qty == null ? "" : i.qty, price: i.price == null ? "" : i.price }));
      const tot = items.reduce((a, i) => a + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
      return { title: dmy(r.date) + " — " + desc, note: r.track || "", changes: dup ? [] : [items.length + " صنفاً" + (tot ? "، " + money(tot) + " شيكل" : "")],
        apply() { ol.push({ id: uid("o"), date: r.date || today(), track: r.track || "", desc, needBy: r.needBy || "", items, notes: r.notes || "", at: Date.now() }); } };
    });
  }
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const supOf = (id) => suppliers().find((x) => x.id === id) || null;

  /* «الصنف | الوحدة | الكمية | سعر الوحدة» في كل سطر (والفاصل | أو Tab فيصحّ اللصق من Excel) */
  function parseItems(text) {
    return String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const p = l.split(/\s*[|\t]\s*/), num = (v) => { const n = Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, "")); return isFinite(n) ? n : 0; };
      return { name: p[0] || "", unit: p[1] || "", qty: num(p[2]) || (p[2] === undefined ? 1 : 0), price: num(p[3]) };
    }).filter((x) => x.name);
  }
  const itemsText = (items) => (items || []).map((x) => [x.name, x.unit, x.qty, x.price].join(" | ")).join("\n");
  const totalOf = (o) => (o.items || []).reduce((a, x) => a + (Number(x.qty) || 0) * (Number(x.price) || 0), 0);

  /* الحالات المشتقة: تأخر الموافقة، وتأخر التوريد */
  const lateSupply = (o, day) => (o.status === "ok" || o.status === "supply") && o.needBy && o.needBy < (day || today());
  const waitDays = (o, day) => (o.status === "wait" && o.date ? Math.max(0, gap(o.date, day || today())) : 0);
  const open = (o) => o.status !== "done" && o.status !== "cancel";

  function stats(day) {
    const d = day || today(), l = orders(), by = (f) => l.filter(f), sum = (a) => a.reduce((x, o) => x + totalOf(o), 0);
    const wait = by((o) => o.status === "wait"), run = by((o) => o.status === "ok" || o.status === "supply"), done = by((o) => o.status === "done"), draft = by((o) => o.status === "draft" || !o.status);
    const old = wait.filter((o) => o.date).sort((a, b) => a.date.localeCompare(b.date))[0];
    const sp = suppliers();
    return { n: l.length, wait: wait.length, waitSum: sum(wait), oldWait: old ? gap(old.date, d) : null, run: run.length, runSum: sum(run), late: by((o) => lateSupply(o, d)).length,
      done: done.length, doneSum: sum(done), draft: draft.length, suppliers: sp.length, tracks: new Set(sp.map((x) => x.track).filter(Boolean)).size, noPhone: sp.filter((x) => !x.phone).length };
  }
  /* لـ«ما يحتاجه اليوم» */
  function alerts(day) {
    const d = day || today(), out = [];
    orders().forEach((o) => {
      const t = (o.desc || o.track || "طلب شراء") + (o.date ? " — " + dmy(o.date) : "");
      if (lateSupply(o, d)) out.push({ tone: "bad", title: t, sub: "تأخر التوريد، موعده " + dmy(o.needBy) + (totalOf(o) ? " — " + money(totalOf(o)) + " شيكل" : "") });
      else if (waitDays(o, d) >= LATE_WAIT) out.push({ tone: "warn", title: t, sub: "ينتظر الموافقة منذ " + waitDays(o, d) + " أيام" });
    });
    return out;
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    const btn = (k, c) => (c ? '<button type="button" class="ts-open" data-pu="filter" data-k="' + k + '" aria-pressed="' + (filter === k) + '">' + (filter === k ? "✓ معروضة في القائمة" : "اعرضها في القائمة") + "</button>" : "");
    return T.section("pur-stats", "حال المشتريات", "المبالغ بالشيكل · التنبيه بعد " + LATE_WAIT + " أيام انتظار موافقة", [
      T.tile({ title: "بانتظار الموافقة", a: s.wait ? "#9a3412" : "#475569", b: s.wait ? "#7c2d12" : "#334155", n: s.wait, unit: "طلباً", pct: s.n ? (s.wait / s.n) * 100 : null, boxes: [["مبلغها", money(s.waitSum)]], last: ["أقدمها منذ", s.oldWait == null ? "—" : s.oldWait + " يوماً"], btn: btn("wait", s.wait) }),
      T.tile({ title: "معتمدة وقيد التوريد", a: "#4338ca", b: "#6d28d9", n: s.run, unit: "طلباً", pct: s.n ? (s.run / s.n) * 100 : null, boxes: [["مبلغها", money(s.runSum)], ["متأخرة التوريد", s.late]], btn: btn("run", s.run) }),
      T.tile({ title: "وُرّدت", a: "#166534", b: "#14532d", n: s.done, unit: "طلباً", pct: s.n ? (s.done / s.n) * 100 : null, boxes: [["مبلغها", money(s.doneSum)]], btn: btn("done", s.done) }),
      T.tile({ title: "مسودات", a: "#475569", b: "#334155", n: s.draft, unit: "طلباً", pct: s.n ? (s.draft / s.n) * 100 : null, btn: btn("draft", s.draft) }),
      T.tile({ title: "الموردون", a: "#075985", b: "#1e40af", n: s.suppliers, unit: "مورداً", pct: null, boxes: [["مسارات مغطّاة", s.tracks], ["بلا جوال", s.noPhone]], btn: '<button type="button" class="ts-open" data-pu="tab" data-k="sup">افتح سجل الموردين</button>' }),
    ], "المجموع <b>" + s.n + "</b> طلباً");
  }
  /* مربع لكل مسار: عدد طلباته ومبالغها */
  function trackTiles() {
    const T = App.trackStats, by = {}; if (!T) return "";
    orders().filter((o) => o.status !== "cancel").forEach((o) => { const k = o.track || "بلا مسار"; (by[k] = by[k] || []).push(o); });
    const keys = Object.keys(by).sort(); if (!keys.length) return "";
    const grand = keys.reduce((a, k) => a + by[k].reduce((x, o) => x + totalOf(o), 0), 0);
    return T.section("pur-tracks", "المشتريات حسب المسار", "بلا الطلبات المُلغاة", keys.map((k, i) => {
      const l = by[k], sum = l.reduce((x, o) => x + totalOf(o), 0), got = l.filter((o) => o.status === "done").reduce((x, o) => x + totalOf(o), 0);
      return T.tile({ title: k, a: PALETTE[i % PALETTE.length][0], b: PALETTE[i % PALETTE.length][1], n: l.length, unit: "طلباً", pct: sum ? (got / sum) * 100 : null, boxes: [["المبلغ", money(sum)], ["وُرّد منه", money(got)]], last: ["حصته من الإجمالي", grand ? Math.round((sum / grand) * 100) + "%" : "—"] });
    }), "إجمالي المبالغ <b>" + money(grand) + "</b> شيكل");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (id, v, type, ph, list) => '<input type="' + (type || "text") + '" id="' + id + '" value="' + esc(v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + (list ? ' list="' + list + '"' : "") + ">";
  const trackNames = () => [...new Set(suppliers().map((x) => x.track).concat(orders().map((x) => x.track)).filter(Boolean))];

  function orderForm() {
    const x = orders().find((y) => y.id === editing) || {}, last = orders().slice(-1)[0] || {};
    return '<div class="card" id="pu-form"><h3>' + (editing ? "تعديل طلب شراء" : "طلب شراء جديد") + '</h3><div class="sf-form">'
      + field("تاريخ الطلب", inp("pu-date", x.date || today(), "date")) + field("المسار أو الجهة المستفيدة", inp("pu-track", x.track, "text", "", "pu-tracks") + '<datalist id="pu-tracks">' + trackNames().map((t) => '<option value="' + esc(t) + '">').join("") + "</datalist>")
      + field("وصف الأعمال", inp("pu-desc", x.desc, "text", "مثل: توريد احتياجات مسار الحلاقة"), true)
      + field("موجَّه إلى", inp("pu-to", x.to != null ? x.to : last.to)) + field("مقدّم الطلب", inp("pu-from", x.from != null ? x.from : last.from))
      + field("بند الموازنة", inp("pu-budget", x.budget)) + field("تاريخ التوريد المطلوب", inp("pu-needby", x.needBy, "date"))
      + field("المورّد", '<select id="pu-sup"><option value="">— لم يُحدَّد —</option>' + suppliers().map((s) => '<option value="' + esc(s.id) + '"' + (s.id === x.supplier ? " selected" : "") + ">" + esc(s.name + (s.track ? " (" + s.track + ")" : "")) + "</option>").join("") + "</select>")
      + field("الحالة", '<select id="pu-status">' + STATUS.map(([k, t]) => '<option value="' + k + '"' + (k === (x.status || "draft") ? " selected" : "") + ">" + t + "</option>").join("") + "</select>")
      + field("الأصناف — في كل سطر: الصنف | الوحدة | الكمية | سعر الوحدة بالشيكل", '<textarea id="pu-items" rows="6" placeholder="جهاز قص شعر | عدد | 2 | 150">' + esc(itemsText(x.items)) + "</textarea>", true)
      + field("ملاحظات", '<textarea id="pu-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-pu="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-pu="cancel">إلغاء</button>' : "") + "</div></div>";
  }

  function itemsTable(o) {
    const l = o.items || []; if (!l.length) return "";
    return '<details class="pu-items"><summary>الأصناف (' + l.length + ")</summary><table class=\"ar-grid\"><thead><tr><th>#</th><th>الصنف</th><th>الوحدة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>"
      + l.map((x, i) => "<tr><td>" + (i + 1) + "</td><td>" + esc(x.name) + "</td><td>" + esc(x.unit) + "</td><td>" + money(x.qty) + "</td><td>" + money(x.price) + "</td><td>" + money((x.qty || 0) * (x.price || 0)) + "</td></tr>").join("") + "</tbody></table></details>";
  }
  function ordersTable() {
    const d = today(), ql = q.trim();
    const match = (o) => !filter || (filter === "wait" ? o.status === "wait" : filter === "run" ? o.status === "ok" || o.status === "supply" : filter === "done" ? o.status === "done" : filter === "draft" ? o.status === "draft" || !o.status : filter === "late" ? lateSupply(o, d) : true);
    const l = orders().filter((o) => match(o) && (!ql || [o.desc, o.track, o.notes, (supOf(o.supplier) || {}).name, (o.items || []).map((x) => x.name).join(" ")].join(" ").includes(ql)))
      .sort((a, b) => (open(b) - open(a)) || String(b.date || "").localeCompare(String(a.date || "")));
    const FL = { "": "كل الطلبات", wait: "بانتظار الموافقة", run: "معتمدة وقيد التوريد", late: "متأخرة التوريد", done: "وُرّدت", draft: "مسودات" };
    return '<div class="card"><div class="sf-bar"><input type="search" id="pu-q" placeholder="ابحث بالوصف أو المسار أو المورّد أو الصنف" value="' + esc(q) + '"><select id="pu-filter">'
      + Object.keys(FL).map((k) => '<option value="' + k + '"' + (k === filter ? " selected" : "") + ">" + FL[k] + "</option>").join("") + '</select><button type="button" class="btn secondary small" data-pu="xlsx">⤓ الكشف Excel</button><button type="button" class="btn secondary small" data-pu="fill">📥 تعبئة من ملف</button></div>'
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="pu-list"><thead><tr><th>التاريخ</th><th>الطلب</th><th>المسار</th><th>المورّد</th><th>المبلغ (شيكل)</th><th>التوريد المطلوب</th><th>الحالة</th><th></th></tr></thead><tbody>'
        + l.map((o) => { const late = lateSupply(o, d), wd = waitDays(o, d), cls = late ? "pu-late" : wd >= LATE_WAIT ? "pu-wait" : "";
          return '<tr class="' + cls + '"><td>' + dmy(o.date) + "</td><td><b>" + esc(o.desc || "طلب شراء") + "</b>" + (o.notes ? "<br><small>" + esc(o.notes) + "</small>" : "") + itemsTable(o) + "</td><td>" + esc(o.track || "—") + "</td><td>" + esc((supOf(o.supplier) || {}).name || "—") + "</td><td><b>" + money(totalOf(o)) + "</b></td><td>" + dmy(o.needBy) + (late ? " ⚠" : "") + "</td>"
            + '<td><select data-pu-st="' + esc(o.id) + '">' + STATUS.map(([k, t]) => '<option value="' + k + '"' + (k === (o.status || "draft") ? " selected" : "") + ">" + t + "</option>").join("") + "</select>" + (wd >= LATE_WAIT ? "<small>ينتظر منذ " + wd + " أيام</small>" : "") + "</td>"
            + '<td class="lc-act"><button type="button" class="btn secondary small" data-pu="word" data-id="' + esc(o.id) + '">Word</button><button type="button" class="btn secondary small" data-pu="edit" data-id="' + esc(o.id) + '">تعديل</button><button type="button" class="btn secondary small" data-pu="del" data-id="' + esc(o.id) + '">حذف</button></td></tr>'; }).join("")
        + "</tbody></table></div>" : "<p>" + (orders().length ? "لا طلب يطابق." : "لا طلبات بعد. أضف أول طلب شراء من الأعلى.") + "</p>") + "</div>";
  }

  /* الموردون */
  function supForm() {
    const x = suppliers().find((y) => y.id === editingSup) || {};
    return '<div class="card" id="su-form"><h3>' + (editingSup ? "تعديل مورّد" : "مورّد جديد") + '</h3><div class="sf-form">'
      + field("اسم الشركة أو المورّد", inp("su-name", x.name)) + field("المسار", inp("su-track", x.track, "text", "", "pu-tracks") + '<datalist id="pu-tracks">' + trackNames().map((t) => '<option value="' + esc(t) + '">').join("") + "</datalist>")
      + field("رقم الجوال", inp("su-phone", x.phone, "tel")) + field("العنوان", inp("su-addr", x.addr))
      + field("ملاحظات", '<textarea id="su-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-pu="supsave">حفظ</button>' + (editingSup ? '<button type="button" class="btn secondary" data-pu="supcancel">إلغاء</button>' : "") + "</div></div>";
  }
  function supTable() {
    const ql = sq.trim(), l = suppliers().filter((x) => !ql || [x.name, x.track, x.phone, x.addr].join(" ").includes(ql)).sort((a, b) => String(a.track || "~").localeCompare(String(b.track || "~"), "ar") || String(a.name).localeCompare(String(b.name), "ar"));
    const cnt = (id) => orders().filter((o) => o.supplier === id).length;
    return '<div class="card"><div class="sf-bar"><input type="search" id="su-q" placeholder="ابحث بالاسم أو المسار أو الجوال" value="' + esc(sq) + '"></div>'
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="su-list"><thead><tr><th>المسار</th><th>المورّد</th><th>الجوال</th><th>العنوان</th><th>طلباته</th><th></th></tr></thead><tbody>'
        + l.map((x) => "<tr><td>" + esc(x.track || "—") + "</td><td><b>" + esc(x.name) + "</b>" + (x.notes ? "<br><small>" + esc(x.notes) + "</small>" : "") + '</td><td dir="ltr">' + (x.phone ? '<a href="tel:' + esc(String(x.phone).replace(/[^\d+]/g, "")) + '">' + esc(x.phone) + "</a>" : "—") + "</td><td>" + esc(x.addr || "—") + "</td><td>" + cnt(x.id) + '</td><td class="lc-act"><button type="button" class="btn secondary small" data-pu="supedit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-pu="supdel" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
        + "</tbody></table></div>" : "<p>" + (suppliers().length ? "لا مورّد يطابق." : "لا موردين بعد. أضف أول مورّد من الأعلى.") + "</p>") + "</div>";
  }

  function render() {
    const box = $("pu-body"); if (!box) return;
    const bar = '<div class="pl-bar"><button type="button" class="btn' + (tab === "orders" ? "" : " secondary") + '" data-pu="tab" data-k="orders">طلبات الشراء</button><button type="button" class="btn' + (tab === "sup" ? "" : " secondary") + '" data-pu="tab" data-k="sup">الموردون</button></div>';
    box.innerHTML = tiles() + bar + (tab === "sup" ? supForm() + supTable() : trackTiles() + orderForm() + ordersTable());
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  function saveOrder() {
    const items = parseItems(val("pu-items")), desc = val("pu-desc");
    if (!desc && !items.length) return App.ui.toast("اكتب وصف الأعمال أو أضف أصنافاً");
    const l = orders(), i = l.findIndex((x) => x.id === editing), old = i >= 0 ? l[i] : {}, status = val("pu-status") || "draft";
    const rec = { date: val("pu-date") || today(), track: val("pu-track"), desc, to: val("pu-to"), from: val("pu-from"), budget: val("pu-budget"), needBy: val("pu-needby"), supplier: val("pu-sup"), status, items, notes: val("pu-notes"), at: Date.now() };
    if (status === "done" && !old.deliveredAt) rec.deliveredAt = today();
    if (i >= 0) l[i] = Object.assign({}, old, rec); else l.push(Object.assign({ id: uid("po") }, rec));
    editing = ""; save(); App.ui.toast("حُفظ الطلب"); render();
  }
  function saveSup() {
    const name = val("su-name"); if (!name) return App.ui.toast("اكتب اسم المورّد");
    const rec = { name, track: val("su-track"), phone: val("su-phone"), addr: val("su-addr"), notes: val("su-notes"), at: Date.now() }, l = suppliers(), i = l.findIndex((x) => x.id === editingSup);
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid("su") }, rec));
    editingSup = ""; save(); App.ui.toast("حُفظ المورّد"); render();
  }
  function setStatus(id, st) {
    const o = orders().find((x) => x.id === id); if (!o) return;
    o.status = st; o.at = Date.now();
    if (st === "done" && !o.deliveredAt) o.deliveredAt = today();
    if (st !== "done") delete o.deliveredAt;
    save(); render();
  }

  /* طلب الشراء بصيغة Word: البيان، ثم جدول الأصناف والإجمالي، ثم مواضع الاعتماد */
  async function word(id) {
    const o = orders().find((x) => x.id === id); if (!o) return;
    if (!window.JSZip || !App.plans || !App.plans.kit) return App.ui.toast("مكتبة الملفات غير محمّلة");
    const K = App.plans.kit, sup = supOf(o.supplier);
    let body = K.para("طلب شراء", { center: true, bold: true, size: 36 }) + K.para("التاريخ: " + dmy(o.date), { bold: true });
    if (o.to) body += K.para("إلى السيد: " + o.to);
    if (o.from) body += K.para("من: " + o.from);
    body += K.table([["البيان", "التفصيل"], ["وصف الأعمال", o.desc || "—"], ["المسار", o.track || "—"], ["بند الموازنة", o.budget || "—"], ["تاريخ التوريد المطلوب", o.needBy ? dmy(o.needBy) : "—"], ["المورّد المقترح", sup ? sup.name + (sup.phone ? " — " + sup.phone : "") : "—"]], [2600, 7000]);
    body += K.para("نرجو الموافقة على توريد الأصناف التالية:", { bold: true });
    const rows = [["#", "الصنف", "الوحدة", "الكمية", "سعر الوحدة (شيكل)", "الإجمالي (شيكل)"]].concat((o.items || []).map((x, i) => [String(i + 1), x.name, x.unit || "", money(x.qty), money(x.price), money((x.qty || 0) * (x.price || 0))]));
    rows.push(["", "الإجمالي بالشيكل", "", "", "", money(totalOf(o))]);
    body += K.table(rows, [600, 4200, 1000, 900, 1500, 1500]);
    if (o.notes) body += K.para("ملاحظات: " + o.notes);
    body += K.para("مقدّم الطلب: ____________        المنسق: ____________        الاعتماد: ____________", { after: 240 });
    try { App.ui.download("طلب شراء " + (o.track ? o.track + " " : "") + dmy(o.date).replace(/\//g, "-") + ".docx", new Blob([await K.file(body)], { type: DOCX })); }
    catch (e) { App.ui.toast("تعذّر ملف Word: " + (e.message || e)); }
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("الطلبات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["#", "التاريخ", "الوصف", "المسار", "المورّد", "عدد الأصناف", "المبلغ (شيكل)", "التوريد المطلوب", "الحالة", "تاريخ التوريد الفعلي"]);
    orders().forEach((o, i) => ws.addRow([i + 1, dmy(o.date), o.desc, o.track, (supOf(o.supplier) || {}).name || "", (o.items || []).length, totalOf(o), dmy(o.needBy), SN[o.status || "draft"], dmy(o.deliveredAt)]));
    const w2 = wb.addWorksheet("الأصناف", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    w2.addRow(["الطلب", "المسار", "الصنف", "الوحدة", "الكمية", "سعر الوحدة", "الإجمالي"]);
    orders().forEach((o) => (o.items || []).forEach((x) => w2.addRow([o.desc, o.track, x.name, x.unit, x.qty, x.price, (x.qty || 0) * (x.price || 0)])));
    const w3 = wb.addWorksheet("الموردون", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    w3.addRow(["المسار", "المورّد", "الجوال", "العنوان", "ملاحظات"]); suppliers().forEach((x) => w3.addRow([x.track, x.name, x.phone, x.addr, x.notes]));
    [ws, w2, w3].forEach((w) => { w.getRow(1).font = { bold: true }; w.columns.forEach((c, i) => { c.width = i === 2 || i === 1 ? 30 : 16; }); });
    App.ui.download("المشتريات والموردون - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-pu]"); if (!b) return;
    const a = b.dataset.pu, id = b.dataset.id, scroll = (el) => { const f = $(el); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); };
    if (a === "tab") { tab = b.dataset.k; render(); }
    else if (a === "filter") { filter = filter === b.dataset.k ? "" : b.dataset.k; tab = "orders"; render(); }
    else if (a === "save") saveOrder();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "edit") { editing = id; render(); scroll("pu-form"); }
    else if (a === "del") { const o = orders().find((x) => x.id === id); if (o && window.confirm("حذف طلب «" + (o.desc || "طلب شراء") + "»؟")) { App.store.get().purchaseOrders = orders().filter((x) => x.id !== id); save(); render(); } }
    else if (a === "word") word(id);
    else if (a === "xlsx") xlsx();
    else if (a === "fill") App.fill.open("purchases", plan, render);
    else if (a === "supsave") saveSup();
    else if (a === "supcancel") { editingSup = ""; render(); }
    else if (a === "supedit") { editingSup = id; render(); scroll("su-form"); }
    else if (a === "supdel") {
      const x = suppliers().find((y) => y.id === id), used = orders().filter((o) => o.supplier === id).length;
      if (x && window.confirm("حذف المورّد «" + x.name + "»؟" + (used ? " مرتبط بـ" + used + " طلباً، وستبقى الطلبات بلا مورّد." : ""))) { App.store.get().suppliers = suppliers().filter((y) => y.id !== id); orders().forEach((o) => { if (o.supplier === id) o.supplier = ""; }); save(); render(); }
    }
  });
  document.addEventListener("change", (e) => {
    const x = e.target; if (!x.closest || !x.closest("#pu-body")) return;
    if (x.id === "pu-filter") { filter = x.value; render(); } else if (x.dataset.puSt) setStatus(x.dataset.puSt, x.value);
  });
  document.addEventListener("input", (e) => {
    const id = e.target.id; if (id !== "pu-q" && id !== "su-q") return;
    if (id === "pu-q") q = e.target.value; else sq = e.target.value;
    const pos = e.target.selectionStart; render(); const s = $(id); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });

  App.purchases = { plan, render, stats, alerts, parseItems, totalOf, orders, suppliers, STATUS };
})(window.App = window.App || {});
