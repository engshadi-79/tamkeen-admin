/* «إدخال واحد» للتقارير: اليوم يُكتب مرة فيخرج الإداري والإنجاز معاً؛ والأسبوع والشهر يُبنيان زوجاً من الأرشيف.
   معه: متابعة البنود المفتوحة، وعدّاد الحقائب والتوريدات، وقائمة العاملين والعبارات الجاهزة، وحزمة تنزيل واحدة.
   يكتب في الأرشيف عبر App.admReports._core، ولا يقرأ شيئاً من نظام المركز. */
(function () {
  const App = window.App = window.App || {};
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const core = () => App.admReports._core;
  const iso = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  const NL = String.fromCharCode(10);
  const lines = (v) => String(v || "").split(NL).map((x) => x.trim()).filter(Boolean);
  const num = (v) => Number(String(v || "").replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/[^\d.]/g, "")) || 0;
  const DONE = { test: (v) => App.admQuality.isDone(v) };
  const F = { block: "2:المعيقات / المستجدات", ask: "2:طلبات الدعم والقرارات", next: "2:أولويات اليوم التالي" };
  const STATUSES = ["منجز", "قيد التنفيذ", "مؤجل"];
  let m = null;   // نموذج الشاشة

  const PAIRS = { day: ["AR-F01", "PR-F01"], week: ["AR-F02", "PR-F02"], month: ["AR-F03", "PR-F03"] }, PNAME = { day: "اليوميان", week: "الأسبوعيان", month: "الشهريان" };

  const settings = () => core().HDR();
  const save = () => core().save();
  const entry = (id, dt) => core().ARCH()[id + "|" + dt];

  /* ===== تعبئة الشاشة من المحفوظ، أو من بنود آخر يوم المفتوحة ===== */
  function loadDay(dt) {
    const e = entry("AR-F01", dt), H = settings();
    m = { date: dt, works: [], leave: {}, why: {}, total: String(H.staffTotal || ""), absent: "", off: "", reason: "", block: "", ask: "", next: "", carried: "", excused: String(((entry("PR-F01", dt) || {}).d || {}).excused || "") };
    if (e) {
      const d = e.d, t2 = (d.tables.t2 || [])[0] || [];
      m.works = (d.tables.t1 || []).filter((r) => String(r[1] || "").trim()).map((r) => ({ work: r[1], action: r[2] || "", status: r[3] || "", follow: r[4] || "" }));
      m.total = t2[0] || m.total; m.absent = t2[2] || ""; m.off = t2[3] || "";
      const note = lines(t2[4]), names = lines(H.staff);
      names.forEach((n) => { if (note.includes(n)) m.leave[n] = "إجازة"; });
      m.reason = note.filter((x) => !names.includes(x)).join(NL);
      m.block = d.fields[F.block] || ""; m.ask = d.fields[F.ask] || ""; m.next = d.fields[F.next] || "";
    } else {
      const prev = Object.values(core().ARCH()).filter((x) => x.id === "AR-F01" && x.date < dt).sort((a, b) => b.date.localeCompare(a.date))[0];
      if (prev) {
        m.works = (prev.d.tables.t1 || []).filter((r) => String(r[1] || "").trim() && !DONE.test(String(r[3] || ""))).map((r) => ({ work: r[1], action: r[2] || "", status: r[3] || "قيد التنفيذ", follow: r[4] || "", carried: true }));
        if (m.works.length) m.carried = prev.date;
      }
    }
    if (!m.works.length) m.works.push({ work: "", action: "", status: "منجز", follow: "" });
    fromStaff(dt);
  }
  /* دوام اليوم المسجَّل في صفحة «دوام الموظفين» هو المرجع */
  function fromStaff(dt) {
    const SA = App.staffAtt, r = SA && SA.get(dt);
    if (!r) { if (SA && !entry("AR-F01", dt) && SA.roster().length) m.total = String(SA.roster().length); return; }
    if (r.holiday) return;
    m.leave = {}; m.why = {}; Object.keys(r.marks).forEach((n) => { m.leave[n] = r.marks[n].s; m.why[n] = r.marks[n].r || ""; });
    m.total = String(r.names.length); m.absent = ""; m.off = ""; m.reason = r.note || "";
  }
  /* ويُكتب فيها ما علّمتَه هنا أو فهمه Claude من كلامك */
  function toStaff(dt) {
    const SA = App.staffAtt, names = lines(settings().staff);
    /* إجمالي كتبتَه بيدك يخالف عدد الأسماء: القائمة ناقصة، فيبقى رقمك ولا يُسجَّل في الصفحة */
    if (!SA || !names.length || num(m.absent) || num(m.off) || (m.totalTyped && num(m.total) !== names.length) || !(SA.get(dt) || num(m.total) || names.some((n) => m.leave[n]))) return null;
    const old = (SA.get(dt) || {}).marks || {}, marks = {};
    names.forEach((n) => { if (m.leave[n]) marks[n] = { s: m.leave[n], r: String(m.why[n] || (old[n] || {}).r || "").trim() }; });
    const used = names.map((n) => (marks[n] || {}).r);
    return SA.put(dt, marks, lines(m.reason).filter((x) => !used.includes(x) && !names.includes(x)).join(NL));
  }

  /* ===== البنود المعلّقة عبر الأيام: ما لم يُنجز ومنذ متى ===== */
  const DAY = 86400000, daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / DAY);
  function pending(dt) {
    const es = Object.values(core().ARCH()).filter((x) => x.id === "AR-F01" && x.date <= dt && daysBetween(x.date, dt) <= 30).sort((a, b) => a.date.localeCompare(b.date)), items = [];
    es.forEach((e) => ((e.d.tables || {}).t1 || []).forEach((r) => {
      const work = String(r[1] || "").trim(); if (!work) return;
      let it = items.find((x) => core().similar(x.work, work));
      if (!it) { it = { first: e.date }; items.push(it); }
      Object.assign(it, { work, status: String(r[3] || "").trim(), follow: String(r[4] || "").trim(), last: e.date });
    }));
    const closed = settings().closedItems || [];
    return items.filter((i) => i.status && !DONE.test(i.status) && !/تمت/.test(i.status) && daysBetween(i.last, dt) <= 7 && !closed.some((c) => core().similar(c, i.work)))
      .map((i) => Object.assign(i, { age: daysBetween(i.first, dt) })).sort((a, b) => b.age - a.age);
  }
  /* ===== الأعمال المتكررة: تُستخرج من تقاريرك المؤرشفة (آخر 90 يوماً)، فتختار بدل أن تكتب من جديد ===== */
  let repCache = null;
  function recurring() {
    const dt = m.date, es = Object.values(core().ARCH()).filter((x) => x.id === "AR-F01" && x.date <= dt && daysBetween(x.date, dt) <= 90).sort((a, b) => a.date.localeCompare(b.date)), items = [];
    es.forEach((e) => ((e.d.tables || {}).t1 || []).forEach((r) => {
      const work = String(r[1] || "").trim(); if (!work || work.length < 6) return;
      let it = items.find((x) => core().similar(x.work, work));
      if (!it) { it = { n: 0, days: new Set() }; items.push(it); }
      if (!it.days.has(e.date)) { it.days.add(e.date); it.n++; }
      const act = String(r[2] || "").trim();
      Object.assign(it, { work, action: act && act !== work ? act : "", last: e.date });
    }));
    return items.filter((i) => i.n >= 2).sort((a, b) => b.n - a.n || b.last.localeCompare(a.last)).slice(0, 14);
  }
  function repHtml() {
    const all = (repCache = recurring()), have = m.works.map((w) => w.work);
    const list = all.filter((i) => !have.some((h) => h && core().similar(h, i.work)));
    if (!all.length) return '<p class="cc-note">🔁 الأعمال المتكررة تظهر هنا لتختار منها بدل أن تكتبها، بعد أن يتكرر العمل في يومين من تقاريرك المؤرشفة.</p>';
    return '<div class="ar-rep"><div class="ar-rep-h"><b>🔁 أعمالك المتكررة — اضغط لتضيف</b><label class="ar-dl"><input type="checkbox" data-day="rephrase"' + (m.rephrase === false ? "" : " checked") + '> أعد صياغتها عند الإضافة</label></div>'
      + (list.length ? '<div class="ar-chips">' + list.map((i) => '<button type="button" class="ar-st" data-day-act="rep" data-i="' + all.indexOf(i) + '" title="' + esc(i.work + (i.action ? " — " + i.action : "") + " (تكرر " + i.n + " أيام)") + '">+ ' + esc(i.work.length > 70 ? i.work.slice(0, 70) + "…" : i.work) + " <small>×" + i.n + "</small></button>").join("") + "</div>" : '<p class="cc-note">أضفتَ كل أعمالك المتكررة اليوم.</p>')
      + "</div>";
  }
  /* يضيف عملاً متكرراً؛ وإن طُلبت الصياغة أُعيدت بكلمات مختلفة بالمعنى نفسه، وإلا بقي نصه كما هو */
  async function addRecurring(i) {
    const it = (repCache || [])[i]; if (!it) return;
    const row = { work: it.work, action: it.action, status: "منجز", follow: "" };
    if (m.works.length === 1 && !String(m.works[0].work).trim()) m.works.splice(0, 1);
    m.works.push(row); m.moreZ = true; render();
    if (m.rephrase === false || !App.ai || !App.ai.hasKey || !App.ai.hasKey()) return;
    say("جارٍ إعادة صياغة العمل…");
    let out = "";
    try {
      await App.ai.generate({ systemPrompt: "أنت محرر إداري عربي. أعد صياغة النص بكلمات مختلفة وبلغة إدارية رسمية موجزة مع الحفاظ على المعنى والأسماء والأرقام، بلا إضافة معلومة جديدة ولا مقدمات.",
        request: "أعد صياغة العمل التالي وإجرائه. أجب بسطرين فقط: السطر الأول العمل، والسطر الثاني الإجراء المتخذ (إن لم يوجد إجراء فكرر صياغة العمل)." + "\nالعمل: " + it.work + "\nالإجراء: " + (it.action || it.work), onText: (c) => { out += c; } });
      const ls = out.split(/\n+/).map((x) => x.replace(/^(العمل|الإجراء)\s*[:：]\s*/, "").trim()).filter(Boolean);
      if (ls[0]) { row.work = ls[0]; row.action = ls[1] || (it.action ? "" : ""); if (!it.action && ls[1] === ls[0]) row.action = ""; render(); say("أُضيف العمل بصياغة جديدة — راجعه."); } else say("أُضيف العمل بنصه السابق.");
    } catch (e) { say("أُضيف العمل بنصه السابق (تعذّرت الصياغة)."); }
  }
  const NEEDS = /شراء|توريد|توفير|نشر|اعتماد|تصميم|استلام|رابط/;
  const askOf = (i) => "الإسراع في " + i.work.split(":")[0].replace(/^(متابعة|التنسيق ل|التنسيق مع)\s+/, "").replace(/[.\s]+$/, "") + ".";
  const asksFrom = (dt) => pending(dt).filter((i) => i.age >= 1 && NEEDS.test(i.work)).map(askOf);

  /* ===== جاهزية تقرير اليوم: ما ينقصه قبل تنزيله ===== */
  function ready(dt) {
    const out = [], add = (ok, label, why) => out.push({ ok: !!ok, label, why: ok ? "" : why });
    const SA = App.staffAtt, a = entry("AR-F01", dt), p = entry("PR-F01", dt);
    if (SA) add(SA.row(dt) || SA.holiday(dt) || (a && String((((a.d.tables || {}).t2 || [])[0] || [])[0] || "")), "دوام الموظفين", SA.roster().length ? "لم يُحتسب لهذا اليوم (جمعة أو يوم لم يأتِ)" : "أدخل أسماء الموظفين في صفحة «دوام الموظفين»");
    add(a, "التقرير الإداري", "لم يُنشأ بعد");
    const t1 = p ? (p.d.tables || {}).t1 || [] : [], nTr = p ? App.admReports._trackCount(p.d) : 0, got = t1.slice(0, nTr).filter((r) => String(r[4] || "").trim()).length;
    const ge = core().gatherEnd && core().gatherEnd(), fail = ge && !ge.ok && ge.dt === dt ? ge.detail || ge.label : "";   // سبب آخر محاولة يبقى ظاهراً
    add(p && nTr && got === nTr, "حضور المسارات", (nTr ? got + " من " + nTr + " مسارات" : "لا أرقام") + " — " + (fail ? "آخر محاولة: " + fail : "اضغط «اجلب الآن» ونظام المركز مفتوح ومسجّل دخولك فيه"));
    if (p && App.admReports._showSv(p.d)) add(String(((t1[nTr] || [])[4]) || "").trim(), "الاستبيانات والتعهدات", "لم تُجلب");
    const warns = [a, p].filter(Boolean).reduce((s, e) => s.concat(core().warnings(e)), []);
    add((a || p) && !warns.length, "تطابق الأرقام", warns.length ? warns[0] + (warns.length > 1 ? " (و" + (warns.length - 1) + " غيرها)" : "") : "لا تقرير لفحصه");
    add(a && String((a.d.fields || {})[F.ask] || "").trim(), "طلبات الدعم والقرارات", "الحقل فارغ");
    const inv = App.inventory && App.inventory.daySummary && App.inventory.daySummary(dt);
    if (inv) add(!inv.missing.length, "جرد المسارات", "لم يُرسل: " + inv.missing.join("، "));
    return out;
  }
  /* نقص الجرد يدخل في المعيقات وطلبات الدعم دون تكرار */
  function addInventory(dt) {
    const inv = App.inventory && App.inventory.daySummary && App.inventory.daySummary(dt); if (!inv) return;
    inv.short.forEach((s) => {
      if (!String(m.block || "").includes("نقص في جرد " + s.loc)) m.block = lines(m.block).concat("نقص في جرد " + s.loc + ": " + s.items.join("، ") + ".").join(NL);
      const ask = "تعويض النقص في جرد " + s.loc + ".";
      if (!String(m.ask || "").includes(ask)) m.ask = lines(m.ask).concat(ask).join(NL);
    });
  }
  const FIX = { "دوام الموظفين": "افتح الدوام", "التقرير الإداري": "اكتب يومك", "حضور المسارات": "اجلب الآن", "الاستبيانات والتعهدات": "اجلب الآن", "تطابق الأرقام": "صحّح", "طلبات الدعم والقرارات": "اكتبها", "جرد المسارات": "ذكّرهم" };
  const readyHtml = (dt) => {
    const off = App.staffAtt && App.admReports.markedOff(dt); if (off) return '<div class="ar-ready ok" id="ar-ready"><b>🏖️ ' + esc(dt) + ' يوم إجازة ولا يحتاج تقريراً</b>' + (App.admReports.offWhy(dt) ? " — السبب: " + esc(App.admReports.offWhy(dt)) : "") + ' <button type="button" class="btn secondary small" data-day-act="off" data-i="1">' + (App.admReports.offWhy(dt) ? "عدّل السبب" : "أضف السبب") + '</button> <button type="button" class="btn secondary small" data-day-act="off" data-i="0">ألغِ الإجازة</button></div>';
    const l = ready(dt), bad = l.filter((x) => !x.ok).length; return '<div class="ar-ready ' + (bad ? "no" : "ok") + '" id="ar-ready"><b>' + (bad ? "جاهزية تقرير " + esc(dt) + ": ينقصه " + bad : "✓ تقرير " + esc(dt) + " جاهز للتنزيل") + "</b><ul>" + l.map((x) => '<li class="' + (x.ok ? "ok" : "no") + '">' + (x.ok ? "✓ " : "✗ ") + esc(x.label) + (x.why ? " — " + esc(x.why) : "") + (!x.ok && FIX[x.label] ? ' <button type="button" class="ar-fix" data-fix="' + esc(x.label) + '">' + FIX[x.label] + "</button>" : "") + "</li>").join("") + '</ul><button type="button" class="btn secondary small" data-both-open>👁 معاينة التقريرين واعتمادهما</button> ' + revBtn("day", dt) + (bad && App.staffAtt && !App.staffAtt.holiday(dt) ? ' <button type="button" class="btn secondary small" data-day-act="off" data-i="1">🏖️ هذا اليوم إجازة</button>' : "") + "</div>"; };
  const revBtn = (kind, at, off) => '<button type="button" class="btn secondary small" data-q="review" data-kind="' + kind + '" data-at="' + esc(at) + '"' + (off ? " disabled" : "") + ">🔍 مراجعة أخيرة</button>";
  function pendingHtml(dt) {
    const l = pending(dt).filter((i) => !m.works.some((w) => !w.carried && DONE.test(w.status) && String(w.work).trim() && core().similar(w.work, i.work))); if (!l.length) return "";
    return '<details class="ar-fixedbox" data-more="p"' + (m.moreP ? " open" : "") + "><summary>📌 بنود معلّقة (" + l.length + ')</summary><p class="cc-note">«أُنجز» و«مستمر» يكتبان البند في تقرير هذا اليوم، و«أُغلق» يزيله من القائمة فقط. ما يحتاج جهة أخرى يدخل «طلبات الدعم» حتى تغلقه.</p><ul class="ar-pend">' + l.map((i) => "<li><span>" + esc(i.work.split(":")[0]) + " <small>— " + (i.age ? "منذ " + i.age + " يوم" : "من اليوم") + " · " + esc(i.status) + '</small></span><span>' + App.admQuality.actions(i.work, dt) + '<button type="button" class="conv-link" data-day-act="close" data-w0="' + esc(i.work) + '">أُغلق ✕</button></span></li>').join("") + "</ul></details>";
  }

  /* ===== الشاشة ===== */
  const area = (k, label, rows) => '<label class="field"><span>' + label + '</span><textarea rows="' + (rows || 3) + '" data-day="' + k + '">' + esc(m[k]) + "</textarea></label>";
  function render() {
    const host = $("ar-day"); if (!host || host.hidden) return;
    const H = settings(), names = lines(H.staff), phrases = lines(H.phrases), sup = H.supplies || [];
    const cell = (i, k, v, ph) => '<input data-w="' + i + "|" + k + '" value="' + esc(v) + '" placeholder="' + (ph || "") + '">';
    host.innerHTML = '<div class="ar-arc-head"><h3>📝 إدخال واحد للتقارير</h3><label class="field"><span>التاريخ</span><input type="date" id="ar-day-date" value="' + esc(m.date) + '"></label></div>'
      + readyHtml(m.date) + (App.admInsight ? App.admInsight.watchHtml(m) : "") + pendingHtml(m.date) + App.admQuality.dayHtml(m) + App.admPlus.issuesHtml(m) + App.admDesk.reqHtml(m)
      + '<label class="field ar-excused"><span>غياب المتدربين بعذر (عدد) — يظهر «(غياب …، بعذر …)»</span><input type="number" min="0" data-day="excused" value="' + esc(m.excused) + '"></label>'
      + '<fieldset class="ar-sec"><legend>✍️ اكتب يومك مرة واحدة</legend><textarea rows="9" data-day="free" placeholder="اكتب كل ما حدث اليوم بلا ترتيب: الأعمال والمعاملات، من غاب أو أجاز وسببه، المعيقات والطقس، وما تنوي فعله غداً…">' + esc(m.free || "") + '</textarea><div class="btn-row" id="ar-mic">' + App.admPlus.micHtml() + "</div>"
      + '<div class="btn-row"><button type="button" class="btn big" data-day-act="split">✨ وزّع الكلام وأنشئ التقريرين</button><label class="ar-dl"><input type="checkbox" data-day="gather"' + (m.gather === false ? "" : " checked") + '> اجلب الحضور والاستبيانات من نظام المركز</label><label class="ar-dl"><input type="checkbox" data-day="dl"' + (m.dl === false ? "" : " checked") + '> حمّل ملفي Word بعد الإنشاء</label></div></fieldset>'
      + App.admPlus.siteHtml(m) + repHtml()
      + '<details class="ar-fixedbox" data-more="z"' + (m.moreZ ? " open" : "") + '><summary>مراجعة التوزيع أو الإدخال اليدوي (أعمال اليوم والدوام والمعيقات)</summary>'
      + (m.carried ? '<p class="ar-checks">🔁 ظهرت البنود التي بقيت مفتوحة في تقرير ' + esc(m.carried) + ": غيّر حالتها إلى «منجز»، أو اتركها مستمرة، أو احذفها بـ ✕.</p>" : "")
      + '<fieldset class="ar-sec"><legend>أعمال اليوم (تظهر في الإداري، والمنجز منها في أبرز إنجازات تقرير الإنجاز)</legend><div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>العمل / المعاملة</th><th>الإجراء المتخذ</th><th>الحالة</th><th>المتابعة المطلوبة</th><th></th></tr></thead><tbody>'
      + m.works.map((w, i) => "<tr" + (w.carried ? ' class="ar-carried"' : "") + "><td><textarea rows=\"2\" data-w=\"" + i + '|work">' + esc(w.work) + "</textarea></td><td>" + cell(i, "action", w.action, "يُترك فارغاً = نص العمل") + '</td><td><select data-w="' + i + '|status">' + [""].concat(STATUSES, STATUSES.includes(w.status) || !w.status ? [] : [w.status]).map((s) => '<option' + (s === w.status ? " selected" : "") + ">" + esc(s) + "</option>").join("") + "</select></td><td>" + cell(i, "follow", w.follow) + '</td><td><button type="button" class="conv-link" data-day-act="del" data-i="' + i + '">✕</button></td></tr>').join("")
      + '</tbody></table></div><button type="button" class="btn secondary small" data-day-act="add">+ عمل</button></fieldset>'
      + '<fieldset class="ar-sec"><legend>المستجدات (تُكتب مرة وتظهر في التقريرين)</legend>'
      + (phrases.length ? '<div class="ar-chips">' + phrases.map((p, i) => '<button type="button" class="ar-st" data-day-act="phrase" data-i="' + i + '">+ ' + esc(p.length > 60 ? p.slice(0, 60) + "…" : p) + "</button>").join("") + "</div>" : "")
      + area("block", "المعيقات / المستجدات (ومنها الطقس)", 4) + area("ask", "طلبات الدعم والقرارات") + area("next", "أولويات اليوم التالي") + "</fieldset>"
      + '<details class="ar-fixedbox" data-more="x"' + (m.moreX ? " open" : "") + '><summary>الدوام والحقائب والقوائم (اختياري)</summary>'
      + '<fieldset class="ar-sec"><legend>الدوام</legend><div class="grid-fields"><label class="field"><span>إجمالي العاملين</span><input data-day="total" inputmode="numeric" value="' + esc(m.total) + '"></label><label class="field"><span>غياب' + (names.length ? " (من غير المحددين بالاسم)" : "") + '</span><input data-day="absent" inputmode="numeric" value="' + esc(names.some((n) => m.leave[n]) ? "" : m.absent) + '"></label><label class="field"><span>إجازات' + (names.length ? " (من غير المحددين بالاسم)" : "") + '</span><input data-day="off" inputmode="numeric" value="' + esc(names.some((n) => m.leave[n]) ? "" : m.off) + '"></label></div>'
      + (names.length ? '<div class="ar-staff">' + names.map((n) => "<label>" + esc(n) + ' <select data-staff="' + esc(n) + '">' + ["", "تأخير", "إجازة", "غياب"].map((s) => '<option value="' + s + '"' + ((m.leave[n] || "") === s ? " selected" : "") + ">" + (s || "حاضر") + "</option>").join("") + "</select>" + (m.leave[n] ? ' <input data-why="' + esc(n) + '" placeholder="السبب" value="' + esc(m.why[n] || "") + '">' : "") + "</label>").join("") + "</div>" : '<p class="cc-note">أضف أسماء العاملين في صفحة «دوام الموظفين» أو في «القوائم» أدناه فتختار المجازين بضغطة.</p>')
      + area("reason", "ملاحظة عامة على الدوام (سبب كل شخص بجانب اسمه)", 2) + "</fieldset>"
      + '<fieldset class="ar-sec"><legend>📦 الحقائب والتوريدات (حدّث المنجز فقط؛ كل بند يصير صفاً في تقرير الإنجاز)</legend><div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>البند</th><th>المطلوب</th><th>المنجز</th><th>سبب النقص</th><th>أدرجه</th><th></th></tr></thead><tbody>'
      + sup.map((s, i) => "<tr>" + ["name", "need", "done", "why"].map((k) => '<td><input data-sup="' + i + "|" + k + '" value="' + esc(s[k]) + '"></td>').join("") + '<td><input type="checkbox" data-sup="' + i + '|on"' + (s.on !== false ? " checked" : "") + '></td><td><button type="button" class="conv-link" data-day-act="sup-del" data-i="' + i + '">✕</button></td></tr>').join("")
      + '</tbody></table></div><button type="button" class="btn secondary small" data-day-act="sup-add">+ بند</button></fieldset>'
      + '<details class="ar-fixedbox"><summary>القوائم: العاملون والعبارات الجاهزة (تُحفظ مرة واحدة)</summary><label class="field"><span>أسماء العاملين (اسم في كل سطر)</span><textarea rows="5" data-set="staff">' + esc(H.staff || "") + '</textarea></label><label class="field"><span>عبارات المعيقات المتكررة (عبارة في كل سطر)</span><textarea rows="4" data-set="phrases">' + esc(H.phrases || "") + "</textarea></label></details></details>"
      + '<div class="btn-row"><button type="button" class="btn big" data-day-act="build">✅ أنشئ التقريرين وحمّلهما</button></div></details>'
      + periodHtml()
      + '<details class="ar-fixedbox" data-more="y"' + (m.moreY ? " open" : "") + '><summary>حزم التنزيل (كل التقارير المحفوظة في فترة)</summary>'
      + '<fieldset class="ar-sec"><legend>⬇️ حزمة تنزيل واحدة (ملفات Word في ملف مضغوط)</legend><div class="btn-row"><button type="button" class="btn secondary small" data-day-act="zip-close">📦 إقفال شهر ' + esc(closingMonth(m.date)) + '</button><button type="button" class="btn secondary small" data-day-act="zip-day">تقارير اليوم</button><button type="button" class="btn secondary small" data-day-act="zip-week">تقارير الأسبوع</button><button type="button" class="btn secondary small" data-day-act="zip-month">تقارير الشهر</button></div></fieldset></details>'
      + App.admLearn.html()
      + '<p class="ai-status" id="ar-day-status" role="status"></p>';
  }
  const say = (t) => { const el = $("ar-day-status"); if (el) el.textContent = t; if (App.ui.toast) App.ui.toast(t); };

  /* ===== البناء ===== */
  function dutyRow() {
    const names = lines(settings().staff), marked = names.filter((n) => m.leave[n]);
    const off = marked.filter((n) => m.leave[n] === "إجازة").length + num(m.off), abs = marked.filter((n) => m.leave[n] === "غياب").length + num(m.absent), total = num(m.total);
    const mixed = new Set(marked.map((n) => m.leave[n])).size > 1;
    const note = marked.map((n) => (App.staffAtt ? App.staffAtt.who(n, m.leave[n], m.why[n], mixed) : n)).concat(lines(m.reason)).join(NL);
    if (!total && !note) return ["", "", "", "", ""];
    return [total ? String(total) : "", total ? String(total - off - abs) : "", abs ? String(abs) : "", off ? String(off) : "", note];
  }
  const supplyRows = () => (settings().supplies || []).filter((s) => s.on !== false && String(s.name || "").trim() && String(s.done || "").trim()).map((s) => {
    const gap = num(s.need) - num(s.done);
    return ["", s.name.trim(), "عدد", String(s.need || ""), String(s.done), gap > 0 ? "نقص " + gap + (s.why ? " " + s.why : "") : "0"];
  });
  /* بعد الإنشاء: يجلب الحضور والاستبيانات من نظام المركز (بضغطتك هذه) ثم ينزّل الملفين */
  function applyExcused(dt) {
    if (String(m.excused) === "" || !entry("PR-F01", dt)) return;
    core().withDoc("PR-F01", dt, (d) => core().setExcused(d, m.excused));
    save(); core().open("PR-F01|" + dt);
  }
  let claimed = null;
  async function finish(dt) {
    let msg = "أُنشئ التقريران بتاريخ " + dt + ".";
    if (m.gather !== false) {
      say(msg + " يجري جلب الحضور والاستبيانات من نظام المركز…");
      try {
        if (claimed) claimed();   // ضغطتك على زر الإنشاء تشمل هذا الجلب وإن طال التوزيع قبله
        claimed = null;
        const r = await core().gather(), end = core().gatherEnd && core().gatherEnd(), why = end && !end.ok ? " السبب: " + end.label + (end.detail ? " — " + end.detail : "") : "";
        msg += r ? " " + r + why : " لم يكتمل جلب الحضور؛ اضغط «خذ البيانات» في تقرير الإنجاز." + (why || " لم يبدأ الجلب: تأكد أن إضافة «وكيل تمكين» متصلة وأن صفحة نظام المركز مفتوحة ومسجّل دخولك فيها.");
      } catch (e) { msg += " تعذّر جلب الحضور: " + (e.message || e); }
      core().flush();   // الحفظ في الأرشيف مؤجَّل ثانية؛ نُتمّه قبل التنزيل وإلا خرج الملف بلا ما جُلب
      core().save();
    } else msg += " للحضور والاستبيانات اضغط «خذ البيانات» في تقرير الإنجاز.";
    applyExcused(dt);
    const miss = ready(dt).filter((x) => !x.ok).map((x) => x.label);
    if (miss.length) msg += " ⚠️ ينقصه: " + miss.join("، ") + ".";
    render(); say(msg);
    if (m.dl !== false) { await zip("day", true); if (miss.length) say(msg); }
  }
  /* التوزيع الذكي: الكلام الحر ← حقول الشاشة ثم الإنشاء */
  async function splitDay() {
    const text = String(m.free || "").trim();
    /* ما اخترتَه من «الأعمال المتكررة» أو كتبتَه في الجدول يبقى، ويُدمج معه ما يستخرجه الذكاء من كلامك */
    const keep = m.works.filter((w) => String(w.work).trim() && !w.carried);
    if (!text) { if (keep.length) return buildDay(); return say("اكتب يومك في المربع أولاً، أو اختر أعمالاً من القائمة المتكررة"); }
    const names = lines(settings().staff), carried = m.works.filter((w) => w.carried && String(w.work).trim());
    claimed = m.gather !== false && App.centerAgent && App.centerAgent.claim ? App.centerAgent.claim() : null;
    say("يوزّع الذكاء الاصطناعي كلامك على التقريرين…");
    let j;
    try { j = await core().splitNotes(text, { names, carried, date: m.date, pending: pending(m.date).filter((i) => i.age >= 1).map((i) => i.work.split(":")[0] + " (منذ " + i.age + " يوم)") }); } catch (e) { return say(e.message === "NO_KEY" ? "أدخل مفتاح الذكاء الاصطناعي أولاً من «الإعدادات»." : "تعذّر التوزيع: " + (e.message || e)); }
    const str = (v) => (Array.isArray(v) ? v.join(NL) : String(v == null ? "" : v)).trim();
    const works = (Array.isArray(j.works) ? j.works : []).map((w) => ({ work: str(w.work), action: str(w.action), status: STATUSES.includes(str(w.status)) ? str(w.status) : (DONE.test(str(w.status)) ? "منجز" : "قيد التنفيذ"), follow: str(w.follow) })).filter((w) => w.work);
    if (!works.length && !keep.length) return say("لم أجد في كلامك أعمالاً أوزّعها. أضف أعمال اليوم ثم أعد المحاولة.");
    /* الدمج: المختار أولاً بنصه، ثم ما استُخرج من الكلام إن لم يكن مكرراً لواحد منها */
    const merged = keep.slice();
    works.forEach((w) => { const same = merged.find((k) => core().similar(k.work, w.work)); if (!same) merged.push(w); else { if (!String(same.action || "").trim() && w.action) same.action = w.action; if (!String(same.follow || "").trim() && w.follow) same.follow = w.follow; } });
    m.works = merged; m.block = str(j.block); m.ask = str(j.ask); m.next = str(j.next); m.reason = str(j.reason); m.carried = "";
    m.leave = {}; m.why = {}; m.absent = ""; m.off = "";
    Object.keys(j.why || {}).forEach((n) => { if (names.includes(n)) m.why[n] = str(j.why[n]); });
    (Array.isArray(j.leave) ? j.leave : []).forEach((n) => { const k = names.find((x) => x === str(n)); if (k) m.leave[k] = "إجازة"; });
    (Array.isArray(j.absent) ? j.absent : []).forEach((n) => { const k = names.find((x) => x === str(n)); if (k) m.leave[k] = "غياب"; });
    (Array.isArray(j.late) ? j.late : []).forEach((n) => { const k = names.find((x) => x === str(n)); if (k && !m.leave[k]) m.leave[k] = "تأخير"; });
    const r = App.staffAtt && App.staffAtt.get(m.date);   // المسجَّل في صفحة الدوام يغلب، وكلامك يضيف إليه
    if (r) { Object.keys(r.marks).forEach((n) => { m.leave[n] = r.marks[n].s; if (r.marks[n].r) m.why[n] = r.marks[n].r; }); m.reason = [...new Set(lines(r.note).concat(lines(m.reason)))].join(NL); }
    render();
    return buildDay(true);
  }
  /* fresh: ما في الشاشة ولّده الذكاء الآن، فهو أصل المقارنة؛ وإلا فتعديلاتك فيها تصحيح لما وُلّد قبلها */
  const learnFrom = (id, d, fresh) => { if (fresh) App.admLearn.applyRules(id, d); if (fresh || !d.gen) App.admLearn.snap(d); };
  function buildDay(fresh) {
    const dt = m.date; if (!dt) return say("اختر التاريخ أولاً");
    const works = m.works.filter((w) => String(w.work).trim());
    if (!works.length) return say("اكتب عملاً واحداً على الأقل");
    if (!String(m.ask || "").trim()) m.ask = asksFrom(dt).join(NL);
    addInventory(dt);
    const olds = ["AR-F01", "PR-F01"].map((id) => entry(id, dt)).filter(Boolean);
    if (olds.some((e) => core().isApproved(e.d)) && !window.confirm("تقرير " + dt + " معتمد. إعادة إنشائه تُحدّثه بما في هذه الشاشة وتلغي اعتماده. متابعة؟")) return;
    const staff = toStaff(dt);
    settings().staffTotal = staff ? String(staff.names.length) : m.total;
    const sd = core().withDoc("AR-F01", dt, (d) => {
      d.tables.t1 = works.map((w) => ["", w.work.trim(), String(w.action || "").trim() || w.work.trim(), App.admQuality.status(w.status), w.follow]);
      if (staff) { const sr = App.staffAtt.row(dt); d.tables.t2 = [sr || ["", "", "", "", ""]]; d.staffAt = App.staffAtt.keyOf(staff); } else d.tables.t2 = [dutyRow()];   // يوم العطلة: لا صف دوام، فيبقى سطر فارغ لا «null»
      d.fields[F.block] = m.block; d.fields[F.ask] = m.ask; d.fields[F.next] = m.next;
      learnFrom("AR-F01", d, fresh);
    });
    const names = new Set((settings().supplies || []).map((s) => String(s.name || "").trim()));
    core().withDoc("PR-F01", dt, (d) => {
      const before = String(d.fields["2:أبرز الإنجازات"] || ""), att = lines(before).find((x) => /حضور المتدربين/.test(x));
      const out = core().dailyFill(d, sd, dt);
      d.tables.t1 = out.t1.filter((r, i) => i < out.fixedTop || !names.has(String(r[1]).trim())).concat(supplyRows());
      d.fixedTop = out.fixedTop;
      Object.assign(d.fields, out.fields);
      if (att) d.fields["2:أبرز الإنجازات"] = [att].concat(lines(d.fields["2:أبرز الإنجازات"]).filter((x) => x !== att)).join(NL);
      learnFrom("PR-F01", d, fresh);
    });
    save();
    core().open("PR-F01|" + dt);
    return finish(dt);
  }
  const weekStart = (dt) => { const x = new Date(dt + "T12:00:00"); x.setDate(x.getDate() - ((x.getDay() + 1) % 7)); return x; };
  function range(kind, dt) {
    if (kind === "day") return [dt, dt];
    if (kind === "week") { const a = weekStart(dt), b = new Date(a); b.setDate(b.getDate() + 6); return [iso(a), iso(b)]; }
    const [y, mo] = dt.split("-").map(Number);
    return [iso(new Date(y, mo - 1, 1, 12)), iso(new Date(y, mo, 0, 12))];
  }
  /* فترة الزوج: أسبوع التاريخ (أو السابق إن لم يُكتب في الحالي شيء)، والشهر السابق في أول عشرة أيام */
  function periodDate(kind) {
    if (kind === "month") return (m.monthOf || closingMonth(m.date)) + "-01";
    if (m.weekOf) return m.weekOf;
    const has = (dt) => { const [a, b] = range("week", dt); return Object.values(core().ARCH()).some((e) => /-F01$/.test(e.id) && e.date >= a && e.date <= b); };
    const p = new Date(m.date + "T12:00:00"); p.setDate(p.getDate() - 7);
    return !has(m.date) && has(iso(p)) ? iso(p) : m.date;
  }
  const dmy = (x) => String(x).split("-").reverse().join("/");
  function periodHtml() {
    if (!m.date) return "";
    const row = (kind) => { const at = periodDate(kind), [a, b] = range(kind, at), have = PAIRS[kind].filter((id) => entry(id, a)).length, w = kind === "week";
      return '<div class="ar-period"><label class="field"><span>' + (w ? "الأسبوع الذي فيه يوم" : "الشهر") + '</span><input type="' + (w ? "date" : "month") + '" data-period="' + kind + '" value="' + esc(w ? at : at.slice(0, 7)) + '"></label><span class="cc-note">من <bdi>' + dmy(a) + "</bdi> إلى <bdi>" + dmy(b) + "</bdi>" + (have ? " · محفوظ منهما: " + have : "") + '</span><div class="btn-row"><button type="button" class="btn big" data-day-act="' + kind + '">✨ أنشئ ' + (w ? "الأسبوعيين" : "الشهريين") + ' وحمّلهما</button><button type="button" class="btn secondary small" data-day-act="see-' + kind + '"' + (have ? "" : " disabled") + '>👁 معاينة واعتماد</button>' + revBtn(kind, a, !have) + App.admPlus.buttons(kind, a, !have) + '<button type="button" class="btn secondary small" data-day-act="pair-' + kind + '"' + (have ? "" : " disabled") + ">⬇️ حمّل المحفوظين كما هما</button></div></div>"; };
    return '<fieldset class="ar-sec" id="ar-periods"><legend>📆 الأسبوعي والشهري: الإداري والإنجاز معاً في ملف مضغوط</legend><p class="cc-note">يُبنيان من تقاريرك المحفوظة في الأرشيف.</p>' + row("week") + row("month") + App.admPlus.stageRow()
      + '<label class="ar-dl"><input type="checkbox" data-day="gatherP"' + (m.gatherP === false ? "" : " checked") + '> اجلب أرقام المركز (طلاب المجموعات للأسبوعي، والتقرير الإحصائي للشهري)</label> <label class="ar-dl"><input type="checkbox" data-day="dlP"' + (m.dlP === false ? "" : " checked") + "> حمّل الملفين بعد الإنشاء</label></fieldset>";
  }
  /* ملفا Word للزوج في ملف مضغوط واحد */
  async function zipPair(kind, at, quiet) {
    if (!window.JSZip) return say("مكتبة الضغط غير محمّلة");
    const list = PAIRS[kind].map((id) => entry(id, at)).filter(Boolean); if (!list.length) return say("لا تقرير محفوظاً لهذه الفترة: أنشئه أولاً");
    const bad = list.reduce((s, e) => s.concat(core().warnings(e)), []);
    if (!quiet && bad.length && !window.confirm("في التقريرين ما يحتاج انتباهك:" + NL + NL + "• " + bad.slice(0, 6).join(NL + "• ") + NL + NL + "تنزيلهما كما هما؟")) return;
    try {
      const z = new window.JSZip(), used = {};
      for (const e of list) { const f = await core().fileOf(e); used[f.name] = (used[f.name] || 0) + 1; z.file(f.name + (used[f.name] > 1 ? " (2)" : "") + ".docx", await f.blob.arrayBuffer()); }
      App.ui.download("التقريران " + PNAME[kind] + " " + (kind === "month" ? at.slice(0, 7) : at) + " - التمكين الاقتصادي.zip", await z.generateAsync({ type: "blob" }));
      if (!quiet) say(list.length === 2 ? "نُزّل التقريران في ملف مضغوط." : "نُزّل تقرير واحد: الآخر لم يُنشأ بعد.");
      return list.length;
    } catch (e) { console.error(e); say("تعذّر تجهيز الملف المضغوط: " + (e.message || e)); return 0; }
  }
  /* زر «الإداري والإنجاز معاً» في تبويب التحرير: يحفظ المفتوح ويُنشئ الآخر من الأرشيف إن غاب */
  async function zipOpen() {
    core().flush(); const [id, at] = String((App.admReports._state() || {})._arch || "").split("|"), kind = Object.keys(PAIRS).find((k) => PAIRS[k].includes(id));
    if (!kind || !at) return App.ui.toast("اكتب في التقرير أولاً ليُحفظ ثم يُنزَّل");
    if (kind !== "day") PAIRS[kind].filter((x) => !entry(x, at)).forEach((x) => core().periodBuild(x, at));
    save(); return zipPair(kind, at);
  }
  let periodBusy = false;
  async function buildPeriod(kind) {
    if (!m.date) return say("اختر التاريخ أولاً");
    if (periodBusy) return say("إنشاء التقريرين جارٍ، انتظر انتهاءه");
    const ids = PAIRS[kind], at = range(kind, periodDate(kind))[0], dl = m.dlP !== false, wantCenter = m.gatherP !== false;
    const olds = ids.map((id) => entry(id, at)).filter(Boolean);
    if (olds.length && !window.confirm("يوجد تقرير محفوظ لهذه الفترة. تُحدَّث جداوله وحقوله من التقارير المحفوظة ويُلغى اعتماده. متابعة؟")) return;
    const done = [], missing = [], make = (id) => { const r = core().periodBuild(id, at); (r.ok ? done : missing).push(r); };
    periodBusy = true;
    try {
      make(ids[0]); if (kind === "week") make(ids[1]);
      save();
      let center = { ok: true, text: "" };
      if (wantCenter && entry(kind === "week" ? ids[1] : ids[0], at) && done.length) { say("أُنشئ من الأرشيف، ويجري جلب أرقام المركز…"); center = await core().periodGather(kind, at); }
      if (kind === "month") make(ids[1]);   // الإنجاز الشهري يُبنى من الإداري الشهري بعد وصول أرقامه الإحصائية
      save();
      if (done.length) core().open(done[0].key);
      const unap = done.reduce((p, r) => p + r.unapproved, 0), warns = done.reduce((s, r) => s.concat(core().warnings(core().ARCH()[r.key])), []);
      const n = done.length && dl ? await zipPair(kind, at, true) : 0;
      if ($("ar-day")) render();
      say((done.length ? "أُنشئ: " + done.map((r) => r.title).join("، ") + "." : "لم يُنشأ شيء: لا تقارير محفوظة لهذه الفترة.") + (n ? " ونُزّل" + (n === 2 ? " الملفان في ملف مضغوط." : " ملف واحد.") : "")
        + (done.length && missing.length ? " لا مصدر محفوظاً لـ: " + missing.map((r) => r.title).join("، ") + "." : "") + (center.text ? " " + (center.ok ? "" : "⚠️ ") + center.text : "") + (unap ? " ⚠️ من المصادر " + unap + " غير معتمد." : "") + (warns.length ? " ⚠️ راجع: " + warns[0] + (warns.length > 1 ? " (و" + (warns.length - 1) + " غيرها)" : "") : ""));
    } catch (e) { console.error(e); say("تعذّر إنشاء التقريرين: " + (e.message || e)); } finally { periodBusy = false; }
  }
  async function zip(kind, quiet) {
    if (!window.JSZip) return say("مكتبة الضغط غير محمّلة");
    const [a, b] = range(kind, m.date);
    const list = Object.keys(core().ARCH()).map((k) => Object.assign({ key: k }, core().ARCH()[k])).filter((e) => e.date >= a && e.date <= b && (kind !== "day" || /F0[14]$/.test(e.id))).sort((x, y) => x.date.localeCompare(y.date) || x.id.localeCompare(y.id));
    if (!list.length) return say("لا تقارير محفوظة بين " + a + " و" + b);
    const bad = list.filter((e) => core().warnings(e).length), draft = list.filter((e) => !core().isApproved(e.d));
    if (!quiet && (bad.length || draft.length) && !window.confirm("في الحزمة " + list.length + " تقرير" + (draft.length ? "، منها " + draft.length + " غير معتمد" : "") + (bad.length ? "، و" + bad.length + " فيها أرقام متناقضة" : "") + ". هل تنزّلها كما هي؟")) return;
    say("يجري تجهيز " + list.length + " تقريراً…");
    try {
      const z = new window.JSZip(), used = {};
      for (const e of list) {
        const f = await core().fileOf(e);
        used[f.name] = (used[f.name] || 0) + 1;
        z.file(f.name + (used[f.name] > 1 ? " (" + used[f.name] + ")" : "") + ".docx", await f.blob.arrayBuffer());
      }
      const label = kind === "day" ? a : kind === "week" ? "أسبوع " + a : "شهر " + a.slice(0, 7);
      App.ui.download("تقارير " + label + " - التمكين الاقتصادي.zip", await z.generateAsync({ type: "blob" }));
      say("نُزّلت الحزمة: " + list.length + " تقرير");
    } catch (e) { console.error(e); say("تعذّر تجهيز الحزمة: " + (e.message || e)); }
  }

  /* إقفال الشهر: التقرير الإداري الشهري، وتقرير الإنجاز، وكشف الدوام. في أول عشرة أيام يُقصد الشهر السابق */
  function closingMonth(dt) {
    const x = new Date((dt || iso(new Date())) + "T12:00:00");
    if (x.getDate() <= 10) x.setDate(0);
    return iso(x).slice(0, 7);
  }
  async function zipClose() {
    if (!window.JSZip) return say("مكتبة الضغط غير محمّلة");
    const mo = closingMonth(m.date), list = ["AR-F03", "PR-F03"].map((id) => entry(id, mo + "-01")).filter(Boolean);
    const miss = ["AR-F03", "PR-F03"].filter((id) => !entry(id, mo + "-01")).map((id) => (id === "AR-F03" ? "التقرير الإداري الشهري" : "تقرير الإنجاز الشهري"));
    const draft = list.filter((e) => !core().isApproved(e.d)).length, warns = list.reduce((s, e) => s.concat(core().warnings(e)), []);
    const notes = (miss.length ? ["ينقص: " + miss.join("، ")] : []).concat(draft ? [draft + " غير معتمد"] : [], warns.slice(0, 5));
    if (notes.length && !window.confirm("ملف إقفال شهر " + mo + ":" + NL + NL + "• " + notes.join(NL + "• ") + NL + NL + "تنزيله كما هو؟")) return;
    say("يجري تجهيز ملف إقفال شهر " + mo + "…");
    try {
      const z = new window.JSZip(); let n = 0;
      for (const e of list) { const f = await core().fileOf(e); z.file(f.name + ".docx", await f.blob.arrayBuffer()); n++; }
      if (App.staffAtt && App.staffAtt.roster().length && window.ExcelJS) { const x = await App.staffAtt.excel(mo, true); z.file(x.name, await x.blob.arrayBuffer()); n++; }
      if (!n) return say("لا شيء يُحزم لشهر " + mo + " بعد");
      App.ui.download("إقفال شهر " + mo + " - التمكين الاقتصادي.zip", await z.generateAsync({ type: "blob" }));
      say("نُزّل ملف الإقفال: " + n + " ملفات" + (miss.length ? " (ينقص " + miss.join("، ") + ")" : ""));
    } catch (e) { console.error(e); say("تعذّر تجهيز ملف الإقفال: " + (e.message || e)); }
  }

  /* ===== الأحداث ===== */
  function onInput(e) {
    const x = e.target;
    if (x.id === "ar-day-date" || x.dataset.period) return;
    if (x.dataset.day) { m[x.dataset.day] = x.type === "checkbox" ? x.checked : x.value; if (x.dataset.day === "total") m.totalTyped = true; }
    else if (x.dataset.w) { const [i, k] = x.dataset.w.split("|"); m.works[+i][k] = x.value; }
    else if (x.dataset.why) m.why[x.dataset.why] = x.value;
    else if (x.dataset.staff) { m.leave[x.dataset.staff] = x.value; m.absent = num(m.absent) ? m.absent : ""; }
    else if (x.dataset.sup) { const [i, k] = x.dataset.sup.split("|"); settings().supplies[+i][k] = k === "on" ? x.checked : x.value; save(); }
    else if (x.dataset.set) { settings()[x.dataset.set] = x.value; save(); }
  }
  function onChange(e) {
    const x = e.target;
    if (x.id === "ar-day-date") { loadDay(x.value); return render(); }
    if (x.dataset.period) { m[x.dataset.period === "week" ? "weekOf" : "monthOf"] = x.value; return render(); }
    onInput(e);
    if (x.dataset.day === "excused") { const p = entry("PR-F01", m.date); if (p && !core().isApproved(p.d)) { applyExcused(m.date); render(); } else if (p) say("تقرير الإنجاز معتمد: يُطبَّق العدد عند إعادة إنشائه."); return; }
    if (x.dataset.set || x.dataset.staff) {
      if (x.dataset.staff) { const names = lines(settings().staff); if (names.some((n) => m.leave[n])) { m.absent = ""; m.off = ""; } }
      const open = !!x.dataset.set; if (open) m.moreX = true; render();
    }
  }
  function onClick(e) {
    const b = e.target.closest("button[data-day-act]"); if (!b) return;
    const a = b.dataset.dayAct, i = +b.dataset.i, H = settings();
    if (a === "off") return i ? App.admReports.askOff(m.date) : App.admReports.setOff(m.date, false);
    if (a === "add") m.works.push({ work: "", action: "", status: "منجز", follow: "" });
    else if (a === "del") m.works.splice(i, 1);
    else if (a === "rep") return addRecurring(i);
    else if (a === "phrase") { const p = lines(H.phrases)[i]; if (!lines(m.block).includes(p)) m.block = lines(m.block).concat(p).join(NL); }
    else if (a === "sup-add") { (H.supplies = H.supplies || []).push({ name: "", need: "", done: "", why: "", on: true }); save(); }
    else if (a === "sup-del") { if (!window.confirm("يُحذف البند من العدّاد (تبقى صفوفه في التقارير السابقة). متابعة؟")) return; H.supplies.splice(i, 1); save(); }
    else if (a === "close") { (H.closedItems = H.closedItems || []).push(b.dataset.w0); if (H.closedItems.length > 100) H.closedItems.shift(); save(); m.moreP = true; }
    else if (a === "build") return buildDay();
    else if (a === "split") return splitDay();
    else if (a === "week" || a === "month") return buildPeriod(a);
    else if (a.indexOf("see-") === 0) { const k = a.slice(4); return App.admTabs.compare(range(k, periodDate(k))[0], k); }
    else if (a.indexOf("pair-") === 0) { const k = a.slice(5); return zipPair(k, range(k, periodDate(k))[0]); }
    else if (a === "zip-close") return zipClose();
    else if (a.indexOf("zip-") === 0) return zip(a.slice(4));
    render();
  }
  function toggle() {
    let host = $("ar-day");
    if (!host) {
      const grid = $("ar-form").parentNode;
      host = document.createElement("div"); host.id = "ar-day"; host.className = "card ar-arc-card no-print"; host.hidden = true;
      grid.parentNode.insertBefore(host, grid);
      host.addEventListener("toggle", (ev) => { const k = ev.target && ev.target.dataset && ev.target.dataset.more; if (k && m) m["more" + k.toUpperCase()] = ev.target.open; }, true); host.addEventListener("input", onInput); host.addEventListener("change", onChange); host.addEventListener("click", onClick);
    }
    host.hidden = App.admTabs ? false : !host.hidden;   // مع التبويبات: ظهور اللوحة بالتبويب لا بالزر
    if (!host.hidden) { loadDay((m && m.date) || iso(new Date())); render(); host.scrollIntoView({ block: "start" }); }
  }
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#ar-day-open")) toggle(); if (e.target.closest && e.target.closest("#ar-pair-zip")) zipOpen(); });

  App.admDay = { PAIRS, zipPair, refresh: () => render(), toggle, ready, pending, closingMonth, _model: () => m, _range: range, _load: (dt) => { loadDay(dt); render(); } };
})();
