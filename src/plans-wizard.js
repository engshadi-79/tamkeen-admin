/* «مشروع جديد»: خطوات دليل إعداد الخطة تُعبَّأ هنا، فتخرج وثيقة خطة ومخطط جانت أسبوعي. تُحفظ مع الإعدادات المتزامنة. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const list = () => { const s = App.store.get(); return (s.projectDrafts = Array.isArray(s.projectDrafts) ? s.projectDrafts : []); };
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = s.split("-"); return +d + "/" + +m + "/" + y; };
  const money = (n) => n.toLocaleString("en-US");

  /* النصوص: [المفتاح، العنوان، التلميح] */
  const TEXTS = [
    ["need", "الفكرة والاحتياج", "ما المشكلة؟ من الفئة المستهدفة؟ ولماذا الآن؟"],
    ["stake", "أصحاب المصلحة", "سطر لكل طرف: من هو وماذا ينتظر"],
    ["goals", "الأهداف", "سطر لكل هدف، بمقياس وموعد"],
    ["scope", "ما يشمله المشروع", "سطر لكل بند"],
    ["out", "ما لا يشمله", "سطر لكل بند"],
  ];
  const RESOURCES = ["resources", "الفريق والموارد", "أشخاص، قاعات، أجهزة، مواد"];
  /* الجداول: [المفتاح، العنوان، الأعمدة [مفتاح، عنوان، نوع]] */
  const PHASES = ["phases", "المراحل والمهام والجدول", [["name", "المرحلة أو المهمة"], ["from", "من", "date"], ["to", "إلى", "date"], ["owner", "المسؤول"]]];
  const GRIDS = [
    ["budget", "الميزانية", [["item", "البند"], ["amount", "المبلغ", "number"]]],
    ["risks", "المخاطر", [["risk", "الخطر"], ["response", "الإجراء"], ["owner", "المسؤول"]]],
    ["comms", "خطة التواصل", [["what", "ماذا"], ["who", "لمن"], ["when", "متى"]]],
    ["kpis", "مؤشرات الأداء", [["name", "المؤشر"], ["target", "المستهدف"]]],
  ];

  let curId = "";
  const cur = () => list().find((x) => x.id === curId) || list()[0];
  function create() {
    const p = { id: "pj" + Date.now().toString(36), name: "مشروع جديد" };
    [PHASES].concat(GRIDS).forEach(([k]) => { p[k] = [{}]; });
    list().unshift(p); curId = p.id; App.store.save();
    return p;
  }
  const rows = (p, grid) => (p[grid[0]] || []).filter((r) => grid[2].some(([c]) => r[c]));
  const total = (p) => (p.budget || []).reduce((a, r) => a + (Number(r.amount) || 0), 0);

  /* ما ينقص قبل الرفع للاعتماد (قائمة التحقق في الدليل) */
  function missing(p) {
    const out = [], ph = rows(p, PHASES);
    if (!String(p.goals || "").trim()) out.push("لا أهداف");
    if (!String(p.out || "").trim()) out.push("ما خارج النطاق غير مكتوب");
    if (!ph.length) out.push("لا مراحل");
    if (ph.some((r) => !r.owner)) out.push("مهام بلا مسؤول");
    if (ph.some((r) => !r.from || !r.to)) out.push("مهام بلا تاريخين");
    if (ph.some((r) => r.from && r.to && r.to < r.from)) out.push("مهمة تنتهي قبل أن تبدأ");
    if (!rows(p, GRIDS[1]).length) out.push("لا مخاطر");
    return out;
  }
  function weeks(p) {
    const ph = rows(p, PHASES).filter((r) => r.from && r.to && r.to >= r.from);
    if (!ph.length) return null;
    const from = ph.map((r) => r.from).sort()[0], to = ph.map((r) => r.to).sort().pop(), cols = [];
    for (let s = from; s <= to && cols.length < 104; s = addDays(s, 7)) cols.push(s);
    return { cols, rows: ph.map((r) => ({ name: r.name || "—", on: cols.map((c) => r.from <= addDays(c, 6) && r.to >= c) })) };
  }
  function ganttHtml(p) {
    const w = weeks(p);
    if (!w) return '<p class="cc-note">أدخل مهمة بتاريخين ليظهر المخطط.</p>';
    return '<div class="pl-gantt"><table><thead><tr><th>الأسبوع</th>' + w.cols.map((c) => "<th>" + dmy(c).replace(/\/\d{4}$/, "") + "</th>").join("") + "</tr></thead><tbody>"
      + w.rows.map((r) => "<tr><th>" + esc(r.name) + "</th>" + r.on.map((v) => "<td" + (v ? ' style="background:#8EA9DB"' : "") + "></td>").join("") + "</tr>").join("") + "</tbody></table></div>";
  }

  const area = (p, [k, label, hint]) => '<label class="field"><span><b>' + label + "</b></span>"
    + '<textarea data-pj-f="' + k + '" rows="3" placeholder="' + hint + '">' + esc(p[k]) + "</textarea></label>";
  function gridHtml(p, [key, label, cols]) {
    const head = cols.map((c) => "<th>" + c[1] + "</th>").join("");
    const body = (p[key] || []).map((r, i) => "<tr>"
      + cols.map(([c, , type]) => '<td><input type="' + (type || "text") + '" data-pj-g="' + key + "|" + i + "|" + c + '" value="' + esc(r[c]) + '"></td>').join("")
      + '<td><button type="button" class="btn secondary small" data-pj="delrow" data-k="' + key + '" data-i="' + i + '">×</button></td></tr>').join("");
    return '<div class="card"><h3>' + label + (key === "budget" ? " — المجموع " + money(total(p)) : "") + "</h3>"
      + '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr>' + head + "<th></th></tr></thead><tbody>" + body + "</tbody></table></div>"
      + '<button type="button" class="btn secondary small" data-pj="addrow" data-k="' + key + '">+ سطر</button>' + (key === "phases" ? ganttHtml(p) : "") + "</div>";
  }
  function render() {
    const host = $("pln-body");
    if (!host) return;
    const p = cur();
    if (p) curId = p.id;
    const bar = '<div class="pl-bar">'
      + (p ? '<select id="pj-sel">' + list().map((x) => '<option value="' + x.id + '"' + (x.id === curId ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + "</select>" : "")
      + '<button type="button" class="btn" data-pj="new">＋ مشروع جديد</button>'
      + (p ? '<button type="button" class="btn secondary" data-pj="word">⤓ وثيقة الخطة (Word)</button><button type="button" class="btn secondary" data-pj="del">حذف</button>' : "")
      + "</div>";
    if (!p) { host.innerHTML = bar + '<div class="card"><p class="cc-note">عبّئ خطة أي مشروع خطوة خطوة، ثم نزّلها وثيقة Word.</p></div>'; return; }
    const miss = missing(p);
    host.innerHTML = bar
      + '<div class="card"><label class="field"><span>اسم المشروع</span><input type="text" data-pj-f="name" value="' + esc(p.name) + '"></label>' + TEXTS.map((t) => area(p, t)).join("") + "</div>"
      + gridHtml(p, PHASES) + '<div class="card">' + area(p, RESOURCES) + "</div>" + GRIDS.map((g) => gridHtml(p, g)).join("")
      + '<div class="card">' + (miss.length ? '<p class="pl-warn">قبل الاعتماد: ' + miss.join("، ") + ".</p>" : "<p>✔ اكتملت البنود الأساسية.</p>") + "</div>";
  }

  async function docx(p) {
    const K = App.plans.kit, head = (t) => K.para(t, { bold: true, size: 30, color: "0F4C5C" });
    const text = (t) => (String(t || "").trim() ? String(t).split(/\n+/).map((x) => K.para(x)).join("") : K.para("—"));
    const section = (grid) => {
      const [key, label, cols] = grid, data = rows(p, grid);
      const cell = (r, [c, , type]) => (type === "date" ? dmy(r[c]) : r[c] || "—");
      return head(label)
        + (data.length ? K.table([cols.map((c) => c[1])].concat(data.map((r) => cols.map((c) => cell(r, c)))), cols.map(() => Math.floor(9600 / cols.length))) : K.para("—"))
        + (key === "budget" && data.length ? K.para("المجموع: " + money(total(p)), { bold: true }) : "");
    };
    let body = K.para("خطة مشروع: " + p.name, { center: true, bold: true, size: 36 });
    TEXTS.forEach(([k, label]) => { body += head(label) + text(p[k]); });
    body += section(PHASES) + head(RESOURCES[1]) + text(p[RESOURCES[0]]) + GRIDS.map(section).join("");
    body += K.para(" ") + K.para("الاعتماد: ........................          التاريخ: ........................");
    return K.file(body);
  }

  async function onClick(e) {
    const b = e.target.closest("[data-pj]");
    if (!b) return;
    const act = b.dataset.pj, p = cur();
    if (act === "new") create();
    else if (!p) return;
    else if (act === "addrow") p[b.dataset.k] = (p[b.dataset.k] || []).concat({});
    else if (act === "delrow") p[b.dataset.k].splice(+b.dataset.i, 1);
    else if (act === "del") { if (!window.confirm("حذف «" + p.name + "»؟")) return; list().splice(list().indexOf(p), 1); curId = ""; }
    else if (act === "word") {
      try { App.ui.download("خطة مشروع - " + p.name + ".docx", new Blob([await docx(p)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })); }
      catch (err) { App.ui.toast("تعذّر التصدير: " + err.message); }
      return;
    }
    App.store.save(); render();
  }
  /* لا يُعاد رسم الصفحة مع كل حقل نصي، فلا يضيع المؤشر */
  function onChange(e) {
    const el = e.target, p = cur();
    if (el.id === "pj-sel") { curId = el.value; return void render(); }
    if (!p) return;
    if (el.dataset.pjF) p[el.dataset.pjF] = el.value;
    else if (el.dataset.pjG) { const [k, i, c] = el.dataset.pjG.split("|"); if (p[k][i]) p[k][i][c] = el.value; }
    else return;
    App.store.save();
    if (el.type === "date" || el.type === "number") render();
  }
  function open() {
    const host = $("pln-body");
    if (!host) return;
    if (!host.dataset.bound) { host.dataset.bound = "1"; host.addEventListener("click", onClick); host.addEventListener("change", onChange); }
    render();
  }
  App.planWizard = { open, create, missing, weeks, docx };
})(window.App = window.App || {});
