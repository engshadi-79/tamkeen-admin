/* القبول والمقابلات: قمع القبول لكل مسار في كل مرحلة (المقاعد ← الطلبات ← المرشحون للمقابلة ← المقبولون)،
   وجدول المقابلات والاختبارات النظرية والعملية. الصفحة أعداد وجلسات فقط: لا أسماء متقدمين ولا أرقام هوية هنا،
   فأسماؤهم في «المستفيدون والتعهدات» ونظام المركز. تُحفظ على الخادم مع بيانات الموقع. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const num = (v) => { const n = Math.round(Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""))); return isFinite(n) && n > 0 ? n : 0; };
  const KINDS = ["مقابلة", "اختبار نظري", "اختبار عملي"];
  const STAGES = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة"];
  /* مسارات المشروع الثمانية ومقاعدها كما في إعلان معايير الاختيار */
  const COMMON = [["الحلاقة الرجالية", 200], ["التجميل النسائي (كوافير)", 200], ["التطريز والخياطة", 200], ["صناعة الاكسسوارات والأشغال اليدوية", 200],
    ["التصميم الجرافيكي", 50], ["التسويق الرقمي", 50], ["المساعد الافتراضي وإدارة الأعمال عن بعد", 50], ["الترجمة والعمل الحر الرقمي", 50]];
  const PALETTE = [["#4338ca", "#6d28d9"], ["#be185d", "#9d174d"], ["#115e59", "#065f46"], ["#9a3412", "#7c2d12"], ["#075985", "#1e40af"], ["#0f766e", "#115e59"], ["#a16207", "#854d0e"], ["#7e22ce", "#6b21a8"]];
  let stage = "", editing = "", editingSes = "", sq = "";

  const rows = () => { const s = App.store.get(); s.admissions = Array.isArray(s.admissions) ? s.admissions : []; return s.admissions; };
  const sessions = () => { const s = App.store.get(); s.interviewSessions = Array.isArray(s.interviewSessions) ? s.interviewSessions : []; return s.interviewSessions; };
  const save = () => App.store.save();
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const stages = () => [...new Set(STAGES.concat(rows().map((x) => x.stage), sessions().map((x) => x.stage)).filter(Boolean))];
  const curStage = () => {
    if (stage) return stage;
    const t = App.trackStats && App.trackStats.stage ? App.trackStats.stage() : "";
    return t || (rows().slice(-1)[0] || {}).stage || STAGES[STAGES.length - 1];
  };
  const mine = () => rows().filter((x) => x.stage === curStage());
  const mineSes = () => sessions().filter((x) => x.stage === curStage());
  const apps = (x) => num(x.appsM) + num(x.appsF), cand = (x) => num(x.candM) + num(x.candF);
  const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
  const ratio = (a, b) => (b ? Math.round((a / b) * 10) / 10 : null);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);

  function stats(day) {
    const d = day || today(), l = mine(), ss = mineSes(), up = ss.filter((x) => x.date && x.date >= d).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
    const seats = sum(l, (x) => num(x.seats)), accepted = sum(l, (x) => num(x.accepted));
    return { tracks: l.length, seats, accepted, left: Math.max(0, seats - accepted), apps: sum(l, apps), appsM: sum(l, (x) => num(x.appsM)), appsF: sum(l, (x) => num(x.appsF)), disabled: sum(l, (x) => num(x.disabled)),
      cand: sum(l, cand), candM: sum(l, (x) => num(x.candM)), candF: sum(l, (x) => num(x.candF)), interviewed: sum(l, (x) => num(x.interviewed)), wait: sum(l, (x) => num(x.waitlist)), rejected: sum(l, (x) => num(x.rejected)),
      sessions: ss.length, upcoming: up.length, today: up.filter((x) => x.date === d).length, week: up.filter((x) => gap(d, x.date) <= 7).length, next: up[0] || null };
  }
  /* لـ«ما يحتاجه اليوم»: جلسة اليوم وغداً */
  function alerts(day) {
    const d = day || today();
    return sessions().filter((x) => x.date && gap(d, x.date) >= 0 && gap(d, x.date) <= 1).map((x) => ({ tone: "info", title: (x.kind || "جلسة") + " — " + (x.track || ""), sub: (x.date === d ? "اليوم" : "غداً") + (x.time ? " الساعة " + x.time : "") + (x.group ? " — " + x.group : "") + (x.count ? " — " + x.count + " مدعواً" : "") + (x.place ? " — " + x.place : "") }));
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    const st = curStage(), sd = s.next ? WD[new Date(s.next.date + "T12:00:00").getDay()] + " " + dmy(s.next.date) : "—";
    return T.section("acc-stats", "القبول — " + st, "أعداد فقط بلا أسماء · غيّر المرحلة من القائمة تحت المربعات", [
      T.tile({ title: "المقاعد", a: "#4338ca", b: "#6d28d9", n: s.seats, unit: "مقعداً", pct: pct(s.accepted, s.seats), boxes: [["المقبولون", s.accepted], ["الباقي", s.left]], last: ["نسبة الامتلاء", s.seats ? pct(s.accepted, s.seats) + "%" : "—"] }),
      T.tile({ title: "الطلبات", a: "#075985", b: "#1e40af", n: s.apps, unit: "طلباً", pct: null, boxes: [["ذكور", s.appsM], ["إناث", s.appsF]], last: ["الطلبات لكل مقعد", ratio(s.apps, s.seats) == null ? "—" : ratio(s.apps, s.seats)] }),
      T.tile({ title: "المرشحون للمقابلة", a: "#115e59", b: "#065f46", n: s.cand, unit: "مرشحاً", pct: pct(s.interviewed, s.cand), boxes: [["ذكور", s.candM], ["إناث", s.candF]], last: ["تمت مقابلتهم", s.interviewed] }),
      T.tile({ title: "نتيجة المقابلات", a: "#166534", b: "#14532d", n: s.accepted, unit: "مقبولاً", pct: pct(s.accepted, s.interviewed), boxes: [["احتياط", s.wait], ["مرفوض", s.rejected]], last: ["نسبة القبول", s.interviewed ? pct(s.accepted, s.interviewed) + "%" : "—"] }),
      T.tile({ title: "ذوو الإعاقة", a: "#9a3412", b: "#7c2d12", n: s.disabled, unit: "طلباً", pct: pct(s.disabled, s.apps), last: ["نسبتهم من الطلبات", s.apps ? pct(s.disabled, s.apps) + "%" : "—"] }),
      T.tile({ title: "المقابلات والاختبارات", a: s.today ? "#b91c1c" : "#be185d", b: s.today ? "#991b1b" : "#9d174d", n: s.upcoming, unit: "جلسة قادمة", pct: null, boxes: [["اليوم", s.today], ["خلال أسبوع", s.week]], last: ["أقربها", sd] }),
    ], "المسارات المسجَّلة <b>" + s.tracks + "</b>");
  }
  /* مربع لكل مسار: امتلاء المقاعد */
  function trackTiles() {
    const T = App.trackStats, l = mine(); if (!T || !l.length) return "";
    return T.section("acc-tracks", "المسارات — " + curStage(), "الشريط: نسبة المقاعد التي امتلأت بالمقبولين", l.map((x, i) => T.tile({
      title: x.track, a: PALETTE[i % PALETTE.length][0], b: PALETTE[i % PALETTE.length][1], n: apps(x), unit: "طلباً", pct: num(x.seats) ? (num(x.accepted) / num(x.seats)) * 100 : null,
      boxes: [["المقاعد", num(x.seats)], ["المقبولون", num(x.accepted)], ["المرشحون", cand(x)], ["ذوو الإعاقة", num(x.disabled)]], last: ["الطلبات لكل مقعد", ratio(apps(x), num(x.seats)) == null ? "—" : ratio(apps(x), num(x.seats))],
      btn: '<button type="button" class="ts-open" data-ac="edit" data-id="' + esc(x.id) + '">عدّل أرقام المسار</button>' })), "");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (id, v, type, ph, list) => '<input type="' + (type || "text") + '" id="' + id + '" value="' + esc(v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + (list ? ' list="' + list + '"' : "") + (type === "number" ? ' min="0"' : "") + ">";
  const trackNames = () => [...new Set(COMMON.map((x) => x[0]).concat(rows().map((x) => x.track), sessions().map((x) => x.track)).filter(Boolean))];
  const dl = () => '<datalist id="ac-tracks-dl">' + trackNames().map((t) => '<option value="' + esc(t) + '">').join("") + "</datalist>";
  const n = (id, label, v) => field(label, inp(id, v || "", "number"));

  function stageBar() {
    return '<div class="sf-bar"><label class="field"><span>المرحلة المعروضة</span><select id="ac-stage">' + stages().map((s) => "<option" + (s === curStage() ? " selected" : "") + ">" + esc(s) + "</option>").join("") + "</select></label>"
      + '<input type="text" id="ac-newstage" placeholder="مرحلة أخرى (اكتب اسمها)"><button type="button" class="btn secondary small" data-ac="newstage">اعرضها</button>'
      + '<button type="button" class="btn secondary small" data-ac="xlsx">⤓ Excel</button></div>';
  }
  function form() {
    const x = rows().find((y) => y.id === editing) || {};
    return '<div class="card" id="ac-form"><h3>' + (editing ? "تعديل أرقام مسار" : "أرقام مسار") + " — " + esc(curStage()) + '</h3><div class="sf-form">'
      + field("المسار", inp("ac-track", x.track, "text", "", "ac-tracks-dl") + dl(), true) + n("ac-seats", "المقاعد", x.seats)
      + n("ac-appsM", "طلبات الذكور", x.appsM) + n("ac-appsF", "طلبات الإناث", x.appsF) + n("ac-disabled", "منها ذوو إعاقة", x.disabled)
      + n("ac-candM", "مرشحون للمقابلة (ذكور)", x.candM) + n("ac-candF", "مرشحات للمقابلة (إناث)", x.candF) + n("ac-interviewed", "تمت مقابلتهم", x.interviewed)
      + n("ac-accepted", "المقبولون", x.accepted) + n("ac-waitlist", "احتياط", x.waitlist) + n("ac-rejected", "مرفوضون", x.rejected)
      + field("ملاحظات", '<textarea id="ac-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-ac="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-ac="cancel">إلغاء</button>' : "")
      + (mine().length ? "" : '<button type="button" class="btn secondary" data-ac="common">أضف المسارات الثمانية بمقاعدها (1000 مقعد)</button>') + '</div><p class="cc-note">اكتب اسم مسار موجود في هذه المرحلة وعبّئ ما تغيّر فقط، فتبقى بقية أرقامه كما هي.</p></div>';
  }
  function table() {
    const l = mine(), tot = stats();
    return '<div class="card"><h3>أرقام المسارات</h3>' + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="ac-list"><thead><tr><th>المسار</th><th>المقاعد</th><th>الطلبات</th><th>ذكور</th><th>إناث</th><th>إعاقة</th><th>مرشحون</th><th>قوبلوا</th><th>مقبولون</th><th>احتياط</th><th>مرفوضون</th><th></th></tr></thead><tbody>'
      + l.map((x) => "<tr><td><b>" + esc(x.track) + "</b>" + (x.notes ? "<br><small>" + esc(x.notes) + "</small>" : "") + "</td><td>" + num(x.seats) + "</td><td>" + apps(x) + "</td><td>" + num(x.appsM) + "</td><td>" + num(x.appsF) + "</td><td>" + num(x.disabled) + "</td><td>" + cand(x) + "</td><td>" + num(x.interviewed) + "</td><td><b>" + num(x.accepted) + "</b></td><td>" + num(x.waitlist) + "</td><td>" + num(x.rejected)
        + '</td><td class="lc-act"><button type="button" class="btn secondary small" data-ac="edit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-ac="del" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
      + '<tr class="ac-total"><td><b>المجموع</b></td><td>' + tot.seats + "</td><td>" + tot.apps + "</td><td>" + tot.appsM + "</td><td>" + tot.appsF + "</td><td>" + tot.disabled + "</td><td>" + tot.cand + "</td><td>" + tot.interviewed + "</td><td>" + tot.accepted + "</td><td>" + tot.wait + "</td><td>" + tot.rejected + "</td><td></td></tr>"
      + "</tbody></table></div>" : "<p>لا أرقام لهذه المرحلة بعد.</p>") + "</div>";
  }

  /* جلسات المقابلات والاختبارات */
  function sesForm() {
    const x = sessions().find((y) => y.id === editingSes) || {};
    return '<div class="card" id="as-form"><h3>' + (editingSes ? "تعديل جلسة" : "جلسة مقابلة أو اختبار") + " — " + esc(curStage()) + '</h3><div class="sf-form">'
      + field("المسار", inp("as-track", x.track, "text", "", "ac-tracks-dl")) + field("النوع", '<select id="as-kind">' + KINDS.map((k) => "<option" + (k === (x.kind || KINDS[0]) ? " selected" : "") + ">" + k + "</option>").join("") + "</select>")
      + field("التاريخ", inp("as-date", x.date, "date")) + field("الساعة", inp("as-time", x.time, "time")) + field("المجموعة", inp("as-group", x.group, "text", "مثل: المجموعة الأولى")) + n("as-count", "عدد المدعوّين", x.count)
      + field("المكان", inp("as-place", x.place), true) + field("ملاحظات", '<textarea id="as-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-ac="sesave">حفظ</button>' + (editingSes ? '<button type="button" class="btn secondary" data-ac="secancel">إلغاء</button>' : "") + "</div></div>";
  }
  function sesTable() {
    const d = today(), ql = sq.trim(), l = mineSes().filter((x) => !ql || [x.track, x.kind, x.group, x.place, x.notes].join(" ").includes(ql)).sort((a, b) => (a.date || "9").localeCompare(b.date || "9") || (a.time || "").localeCompare(b.time || ""));
    return '<div class="card"><h3>جدول المقابلات والاختبارات</h3><div class="sf-bar"><input type="search" id="as-q" placeholder="ابحث بالمسار أو المجموعة أو المكان" value="' + esc(sq) + '"></div>'
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="as-list"><thead><tr><th>اليوم</th><th>التاريخ</th><th>الساعة</th><th>المسار</th><th>النوع</th><th>المجموعة</th><th>المدعوّون</th><th>المكان</th><th></th></tr></thead><tbody>'
        + l.map((x) => '<tr class="' + (x.date && x.date < d ? "as-past" : x.date === d ? "as-today" : "") + '"><td>' + (x.date ? WD[new Date(x.date + "T12:00:00").getDay()] : "—") + "</td><td>" + dmy(x.date) + "</td><td>" + esc(x.time || "—") + "</td><td>" + esc(x.track || "—") + "</td><td>" + esc(x.kind) + "</td><td>" + esc(x.group || "—") + "</td><td>" + (num(x.count) || "—") + "</td><td>" + esc(x.place || "—") + (x.notes ? "<br><small>" + esc(x.notes) + "</small>" : "")
          + '</td><td class="lc-act"><button type="button" class="btn secondary small" data-ac="seedit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-ac="sedel" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
        + "</tbody></table></div>" : "<p>لا جلسات لهذه المرحلة بعد.</p>") + "</div>";
  }

  function render() {
    const box = $("ac-body"); if (!box) return;
    box.innerHTML = tiles() + stageBar() + trackTiles() + table() + form() + sesTable() + sesForm();
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  function saveRow() {
    const track = val("ac-track"); if (!track) return App.ui.toast("اكتب اسم المسار");
    /* مسار موجود في المرحلة نفسها: الحقل الفارغ يُبقي قيمته القديمة (التعديل من زر «تعديل» يعبّئ النموذج، فالفارغ فيه صفر مقصود) */
    const old0 = rows().find((x) => (editing ? x.id === editing : x.stage === curStage() && x.track === track)) || null, keep = !!old0 && !editing;
    const f = (id, k) => (keep && val(id) === "" ? num(old0[k]) : num(val(id)));
    const rec = { stage: curStage(), track, seats: f("ac-seats", "seats"), appsM: f("ac-appsM", "appsM"), appsF: f("ac-appsF", "appsF"), disabled: f("ac-disabled", "disabled"), candM: f("ac-candM", "candM"), candF: f("ac-candF", "candF"),
      interviewed: f("ac-interviewed", "interviewed"), accepted: f("ac-accepted", "accepted"), waitlist: f("ac-waitlist", "waitlist"), rejected: f("ac-rejected", "rejected"), notes: keep && !val("ac-notes") ? old0.notes || "" : val("ac-notes"), at: Date.now() };
    if (rec.disabled > apps(rec) && apps(rec)) return App.ui.toast("ذوو الإعاقة أكثر من إجمالي الطلبات");
    if (rec.accepted && rec.interviewed && rec.accepted > rec.interviewed) return App.ui.toast("المقبولون أكثر ممن قوبلوا");
    const l = rows(), i = l.findIndex((x) => x.id === editing || (!editing && x.stage === rec.stage && x.track === rec.track));
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid("ad") }, rec));
    editing = ""; save(); App.ui.toast("حُفظت أرقام المسار"); render();
  }
  function saveSes() {
    const track = val("as-track"), date = val("as-date"); if (!track || !date) return App.ui.toast("اكتب المسار والتاريخ");
    const rec = { stage: curStage(), track, kind: val("as-kind"), date, time: val("as-time"), group: val("as-group"), count: num(val("as-count")), place: val("as-place"), notes: val("as-notes"), at: Date.now() }, l = sessions(), i = l.findIndex((x) => x.id === editingSes);
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid("is") }, rec));
    editingSes = ""; save(); App.ui.toast("حُفظت الجلسة"); render();
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("القبول", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["المرحلة", "المسار", "المقاعد", "طلبات ذكور", "طلبات إناث", "إجمالي الطلبات", "ذوو الإعاقة", "مرشحون ذكور", "مرشحات إناث", "قوبلوا", "المقبولون", "احتياط", "مرفوضون", "الطلبات لكل مقعد"]);
    rows().forEach((x) => ws.addRow([x.stage, x.track, num(x.seats), num(x.appsM), num(x.appsF), apps(x), num(x.disabled), num(x.candM), num(x.candF), num(x.interviewed), num(x.accepted), num(x.waitlist), num(x.rejected), ratio(apps(x), num(x.seats)) || ""]));
    const w2 = wb.addWorksheet("الجلسات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    w2.addRow(["المرحلة", "المسار", "النوع", "التاريخ", "الساعة", "المجموعة", "المدعوّون", "المكان", "ملاحظات"]);
    sessions().slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach((x) => w2.addRow([x.stage, x.track, x.kind, dmy(x.date), x.time, x.group, num(x.count), x.place, x.notes]));
    [ws, w2].forEach((w) => { w.getRow(1).font = { bold: true }; w.columns.forEach((c, i) => { c.width = i === 1 ? 30 : 15; }); });
    App.ui.download("القبول والمقابلات - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-ac]"); if (!b) return;
    const a = b.dataset.ac, id = b.dataset.id, scroll = (el) => { const f = $(el); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); };
    if (a === "save") saveRow();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "edit") { editing = id; render(); scroll("ac-form"); }
    else if (a === "del") { const x = rows().find((y) => y.id === id); if (x && window.confirm("حذف أرقام «" + x.track + "» من " + x.stage + "؟")) { App.store.get().admissions = rows().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "common") { const l = rows(); COMMON.forEach(([track, seats]) => { if (!l.some((x) => x.stage === curStage() && x.track === track)) l.push({ id: uid("ad"), stage: curStage(), track, seats, at: Date.now() }); }); save(); App.ui.toast("أُضيفت المسارات؛ أكمل أرقامها"); render(); }
    else if (a === "newstage") { const v = val("ac-newstage"); if (v) { stage = v; render(); } }
    else if (a === "sesave") saveSes();
    else if (a === "secancel") { editingSes = ""; render(); }
    else if (a === "seedit") { editingSes = id; render(); scroll("as-form"); }
    else if (a === "sedel") { const x = sessions().find((y) => y.id === id); if (x && window.confirm("حذف جلسة «" + (x.kind || "") + " — " + (x.track || "") + "»؟")) { App.store.get().interviewSessions = sessions().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "xlsx") xlsx();
  });
  document.addEventListener("change", (e) => { if (e.target.id === "ac-stage") { stage = e.target.value; editing = ""; editingSes = ""; render(); } });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "as-q") return;
    sq = e.target.value; const pos = e.target.selectionStart; render(); const s = $("as-q"); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });

  /* تعبئة من ملف: صف المرحلة والمسار يُكمَّل ما فيه صفر، وغيره يُضاف باسم المسار المعتمد في القائمة */
  function plan(records) {
    const F = App.fill, l = rows(), FL = { seats: "المقاعد", appsM: "طلبات الذكور", appsF: "طلبات الإناث", disabled: "ذوو الإعاقة", candM: "مرشحو المقابلة (ذكور)", candF: "مرشحو المقابلة (إناث)", interviewed: "قوبلوا", accepted: "المقبولون" };
    return records.map((r) => {
      const st = String((r && r.stage) || "").trim(), tr = String((r && r.track) || "").trim(); if (!st || !tr) return { title: "", changes: [] };
      const std = (COMMON.find((c) => F.tk(c[0]) === F.tk(tr)) || [tr])[0];
      const x = l.find((y) => y.stage === st && F.tk(y.track) === F.tk(tr)), set = {}, ch = x ? [] : ["صف جديد"];
      Object.keys(FL).forEach((k) => { const v = num(r[k]); if (v && !(x && num(x[k]))) { set[k] = v; ch.push(FL[k] + ": " + v); } });
      if (r.notes && !(x && x.notes)) { set.notes = String(r.notes); ch.push("ملاحظات: …"); }
      return { title: st + " — " + std, changes: ch, apply() { if (x) Object.assign(x, set, { at: Date.now() }); else l.push(Object.assign({ id: uid("ad"), stage: st, track: std }, set, { at: Date.now() })); } };
    });
  }
  App.admissions = { plan, render, stats, alerts, COMMON, rows, sessions, _stage: (s) => { stage = s; } };
})(window.App = window.App || {});
