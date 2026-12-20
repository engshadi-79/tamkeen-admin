/* «سجل التعديلات»: من غيّر ماذا ومتى في صفحات المشروع.
   يقارن بيانات هذه الصفحات قبل كل حفظ وبعده في مكان واحد، فلا تحتاج الصفحات إلى تسجيل ما تفعله.
   ما يصل من المزامنة أو من تبويب آخر يُعتمد أساساً جديداً ولا يُنسب إلى هذا المستخدم. يُزامَن السجل ويُدمج بين الأجهزة. */
(function (App) {
  const MAX = 300, MERGE_MS = 5 * 60000;
  const PAGES = {
    staffFiles: ["staff", "الموظفون والمدربون", () => "", true],   // بلا قيم: بيانات شخصية
    licenses: ["licenses", "التراخيص", (x) => x.name],
    purchaseOrders: ["purchases", "المشتريات", (x) => [x.desc, x.track].filter(Boolean).join(" — ") || x.date],
    suppliers: ["purchases", "الموردون", (x) => x.name],
    admissions: ["admissions", "القبول", (x) => [x.track, x.stage].filter(Boolean).join(" — ")],
    interviewSessions: ["admissions", "جلسات المقابلات", (x) => [x.kind, x.track, x.date].filter(Boolean).join(" — ")],
    curriculum: ["curriculum", "المناهج والحقائب", (x) => x.track],
    impactRows: ["impact", "قياس الأثر", (x) => [x.track, x.stage].filter(Boolean).join(" — ")],
    graduates: ["graduates", "الشهادات والخريجون", (x) => [x.track, x.stage].filter(Boolean).join(" — ")],
    mediaDeliverables: ["media", "تسليمات الإعلام", (x) => [x.kind, x.period].filter(Boolean).join(" — ")],
    mediaItems: ["media", "المواد الإعلامية", (x) => x.title],
    regulations: ["regulations", "اللوائح والتعميمات", (x) => x.title],
    donorReports: ["donor", "تقرير الجهة الداعمة", () => ""],
  };
  const LABELS = {
    name: "الاسم", title: "العنوان", kind: "النوع", issuer: "الجهة المانحة", number: "الرقم", issued: "تاريخ الإصدار", expires: "تاريخ الانتهاء", file: "مكان الملف",
    date: "التاريخ", track: "المسار", stage: "المرحلة", desc: "الوصف", to: "موجَّه إلى", from: "مقدّم الطلب", budget: "بند الموازنة", needBy: "تاريخ التوريد", items: "الأصناف", status: "الحالة",
    phone: "الجوال", addr: "العنوان", seats: "المقاعد", appsM: "طلبات الذكور", appsF: "طلبات الإناث", apps: "الطلبات", nominated: "المرشحون", accepted: "المقبولون", time: "الساعة", group: "المجموعة", count: "العدد", place: "المكان", notes: "ملاحظات",
    hours: "الساعات", trainer: "المدرب", n1: "متدربو الأولى", n2: "متدربو الثانية", n3: "متدربو الثالثة", w1: "وزن العملي", w2: "وزن النظري", w3: "وزن الأنشطة", docs: "الوثائق", bag: "الحقيبة", where: "موضع الملف",
    pre: "المتوسط القبلي", post: "المتوسط البعدي", posPre: "إيجابي قبلي", posPost: "إيجابي بعدي", sat: "الرضا", target: "المستهدفون", nPre: "مجيبون قبلي", nPost: "مجيبون بعدي", nSat: "مجيبون على الرضا", weak: "أضعف بند", weakSat: "أضعف بند رضا",
    start: "بداية الدورة", end: "نهاية الدورة", enrolled: "المسجَّلون", completed: "أتمّوا", printed: "طُبعت", signed: "وُقّعت", delivered: "سُلّمت", replaced: "بدل فاقد", gA: "ممتاز", gB: "جيد جداً", gC: "جيد", gD: "مقبول",
    serialFrom: "أول رقم شهادة", serialTo: "آخر رقم شهادة", sentDate: "تاريخ الإرسال للوزارة", sentNote: "ملاحظة الوزارة", period: "الفترة", due: "الموعد", sentAt: "تاريخ التسليم", channel: "القناة", url: "الرابط",
    no: "الرقم", audience: "الفئة المستهدفة", version: "الإصدار", review: "موعد المراجعة", recipients: "المستلمون", acked: "وقّعوا بالعلم",
    job: "الوظيفة", done: "المنجز", issues: "التحديات", next: "الخطة القادمة",
  };
  const SKIP = { id: 1, at: 1, updatedAt: 1, createdAt: 1 };
  const base = {};
  let busy = false, started = false;

  const state = () => App.store.get();
  /* قيمة الإعداد → { معرّف: سجل } (مصفوفة سجلات، أو كائن بمفاتيح) */
  const toMap = (v) => {
    const m = {};
    if (Array.isArray(v)) v.forEach((x, i) => { if (x && typeof x === "object") m[x.id || "#" + i] = x; });
    else if (v && typeof v === "object") Object.keys(v).forEach((k) => { m[k] = v[k]; });
    return m;
  };
  const snap = (k) => JSON.stringify(state()[k] === undefined ? null : state()[k]);
  const short = (v) => (v === undefined || v === null || v === "" ? "—" : typeof v === "boolean" ? (v ? "نعم" : "لا") : String(v).length > 40 ? String(v).slice(0, 40) + "…" : String(v));
  const same = (a, b) => JSON.stringify(a === undefined || a === "" ? null : a) === JSON.stringify(b === undefined || b === "" ? null : b);

  function diffKey(k, before, after) {
    const [, , nameOf, hidden] = PAGES[k], a = toMap(before), b = toMap(after), out = [];
    const label = (id, x) => String((x && nameOf(x)) || (Array.isArray(after) || Array.isArray(before) ? "" : id) || "سجل");
    Object.keys(b).forEach((id) => {
      if (!a[id]) { out.push({ rec: id, act: "add", item: label(id, b[id]), changes: [] }); return; }
      const changes = [];
      Object.keys(Object.assign({}, a[id], b[id])).forEach((f) => {
        if (SKIP[f] || same(a[id][f], b[id][f])) return;
        const plain = !hidden && [a[id][f], b[id][f]].every((v) => v === undefined || v === null || typeof v !== "object");
        changes.push(plain ? { f, from: short(a[id][f]), to: short(b[id][f]) } : { f });
      });
      if (changes.length) out.push({ rec: id, act: "edit", item: label(id, b[id]), changes });
    });
    Object.keys(a).forEach((id) => { if (!b[id]) out.push({ rec: id, act: "del", item: label(id, a[id]), changes: [] }); });
    // دفعة كبيرة (إضافة المسارات دفعة واحدة، استعادة نسخة) تُكتب سطراً واحداً
    ["add", "del", "edit"].forEach((act) => {
      const many = out.filter((x) => x.act === act);
      if (many.length > 5) { for (const x of many) out.splice(out.indexOf(x), 1); out.push({ rec: "", act, item: many.length + " سجلات", changes: [] }); }
    });
    return out;
  }

  /* التعديل المتتالي على السجل نفسه خلال خمس دقائق سطر واحد: أول قيمة قديمة وآخر قيمة جديدة */
  function push(log, e) {
    const last = log.find((x) => x.key === e.key && x.rec === e.rec && e.rec);
    if (last && e.act === "edit" && last.by === e.by && last.act !== "del" && Date.parse(e.at) - Date.parse(last.at) < MERGE_MS) {
      last.at = e.at; last.item = e.item;
      if (last.act === "edit") e.changes.forEach((c) => { const o = last.changes.find((y) => y.f === c.f); if (!o) last.changes.push(c); else if ("to" in c) o.to = c.to; });
      log.splice(log.indexOf(last), 1); log.unshift(last);
      return;
    }
    log.unshift(e);
  }

  function record() {
    if (busy || !started) return;
    const found = [];
    Object.keys(PAGES).forEach((k) => {
      const now = snap(k);
      if (now === base[k]) return;
      diffKey(k, JSON.parse(base[k]), state()[k]).forEach((d) => found.push(Object.assign({ key: k }, d)));
      base[k] = now;
    });
    if (!found.length) return;
    const s = state(), log = Array.isArray(s.auditLog) ? s.auditLog : [], at = new Date().toISOString();
    const by = (App.profile && App.profile.name && App.profile.name()) || "هذا الجهاز";
    found.forEach((d) => push(log, Object.assign({ id: App.store.uid(), at, by }, d)));
    s.auditLog = log.slice(0, MAX);
    busy = true; try { App.store.save(); } finally { busy = false; }
  }

  /* قيمة وصلت من الخادم: أساس جديد، لا تعديل من هذا المستخدم */
  const absorb = (k, value) => { if (PAGES[k]) base[k] = JSON.stringify(value === undefined ? null : value); };
  const rebase = () => Object.keys(PAGES).forEach((k) => { base[k] = snap(k); });
  /* دمج سجلّين (جهازان): بالمعرّف، والأحدث وقتاً يبقى */
  function merge(a, b) {
    const m = new Map();
    [].concat(a || [], b || []).forEach((e) => { if (e && e.id && (!m.has(e.id) || m.get(e.id).at < e.at)) m.set(e.id, e); });
    return [...m.values()].sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, MAX);
  }

  function init() {
    if (started) return;
    rebase(); started = true;
    App.store.onChange(record);
    if (App.store.onExternal) App.store.onExternal(rebase);
  }

  /* ===== الصفحة ===== */
  const ACTS = { add: "إضافة", edit: "تعديل", del: "حذف" };
  let page = "", find = "";
  const two = (n) => String(n).padStart(2, "0");
  const when = (iso) => { const d = new Date(iso); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + " " + two(d.getHours()) + ":" + two(d.getMinutes()); };
  const pageName = (k) => (PAGES[k] ? PAGES[k][1] : k);
  const detail = (e) => (e.changes || []).map((c) => (LABELS[c.f] || c.f) + ("to" in c ? ": " + c.from + " ← " + c.to : "")).join("، ");
  function rows() {
    const q = find.trim();
    return (state().auditLog || []).filter((e) => (!page || e.key === page) && (!q || [e.by, pageName(e.key), e.item, detail(e)].join(" ").includes(q)));
  }
  const table = (list) => list.map((e) => [when(e.at), e.by, pageName(e.key), ACTS[e.act] || e.act, e.item, detail(e)]);
  const HEADS = ["الوقت", "من", "الصفحة", "الإجراء", "السجل", "ما تغيّر"];

  function listHtml() {
    const esc = App.ui.esc, list = rows();
    if (!list.length) return '<p class="muted">لا تعديلات مسجَّلة' + (page || find ? " بهذا التصفية" : " بعد. يبدأ السجل من أول تعديل بعد هذا التحديث") + ".</p>";
    return '<div class="table-wrap"><table class="table"><thead><tr>' + HEADS.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>"
      + table(list).map((r, i) => "<tr>" + r.map((c, j) => "<td>" + (j === 4 && PAGES[list[i].key] ? '<button type="button" class="btn secondary small" data-au="' + PAGES[list[i].key][0] + '">' + esc(c) + "</button>" : esc(c)) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
  }

  async function word() {
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ }
    await App.docRender.exportWord([{ kind: "title", text: "سجل التعديلات" },
      { kind: "table", headers: HEADS, widths: [0.17, 0.11, 0.14, 0.09, 0.19, 0.3], align: [null, null, null, "center", null, null], rows: table(rows()) }],
      "سجل التعديلات " + App.ui.todayISO());
  }

  function render() {
    const body = document.getElementById("au-body");
    if (!body) return;
    const esc = App.ui.esc;
    body.innerHTML = '<div class="card"><div class="sf-bar"><select id="au-page" aria-label="الصفحة"><option value="">كل الصفحات</option>'
      + Object.keys(PAGES).map((k) => '<option value="' + k + '"' + (k === page ? " selected" : "") + ">" + esc(PAGES[k][1]) + "</option>").join("")
      + '</select><input type="search" id="au-find" placeholder="ابحث باسم السجل أو من عدّله…" value="' + esc(find) + '">'
      + '<button type="button" class="btn secondary small" data-au-word>⤓ Word</button></div>'
      + '<p class="muted">آخر ' + MAX + ' تعديل في صفحات المشروع. ملفات الموظفين يُسجَّل فيها اسم الحقل دون قيمته.</p><div id="au-list">' + listHtml() + "</div></div>";
    body.querySelector("#au-page").addEventListener("change", (e) => { page = e.target.value; render(); });
    body.querySelector("#au-find").addEventListener("input", (e) => { find = e.target.value; body.querySelector("#au-list").innerHTML = listHtml(); });
    body.onclick = (e) => {
      if (e.target.closest("[data-au-word]")) { word(); return; }
      const b = e.target.closest("[data-au]"); if (!b) return;
      const nav = document.querySelector('#primary-nav [data-view="' + b.dataset.au + '"]'); if (nav) nav.click();
    };
  }

  App.audit = { init, render, record, absorb, merge, rebase };
})(window.App = window.App || {});
