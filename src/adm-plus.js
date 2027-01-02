/* إضافات التقارير: أعمال اليوم من سجلات الموقع، والإملاء بالصوت، وسجل المعيقات ومددها، وربط التقارير بخطة المرحلة،
   وملحق الصور، وملخص الصفحة الواحدة للإدارة، والتقرير الختامي للمرحلة. لا يكتب في تقرير إلا بضغطة المستخدم. */
(function () {
  const App = window.App = window.App || {};
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const core = () => App.admReports._core;
  const Q = () => App.admQuality;
  const ARCH = () => core().ARCH();
  const store = () => App.store.get();
  const live = () => App.admReports._state() || {};
  const model = () => App.admDay._model();
  const NL = String.fromCharCode(10);
  const flat = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  const bare = (v) => flat(v).replace(/^[-–•*]+\s*/, "");
  const noDot = (v) => bare(v).replace(/[.\s]+$/, "");
  const lines = (v) => String(v || "").split(/\n+/).map(bare).filter(Boolean);
  const dmy = (d) => String(d || "").slice(0, 10).split("-").reverse().join("/");
  const iso = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  const shift = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return iso(x); };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
  const near = (a, b) => App.admLearn.near(a, b);
  const nWords = (v) => App.admLearn.words(v).size;
  const same = (a, b) => core().similar(a, b) || near(a, b) >= 0.75;
  const uniq = (l, eq) => l.reduce((o, x) => (o.some((y) => (eq || same)(y, x)) ? o : o.concat(x)), []);
  const safe = (fn, or) => { try { return fn(); } catch (e) { console.warn("adm-plus", e); return or; } };
  const btn = (a, t, x, cls) => '<button type="button" class="btn ' + (cls || "secondary small") + '" data-px="' + a + '"' + (x || "") + ">" + t + "</button>";
  const cnt = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? n + " " + few : n + " " + many);
  const days = (n) => cnt(n, "يوم واحد", "يومين", "أيام", "يوماً");
  const okEdit = (key) => !ARCH()[key] || !core().isApproved(ARCH()[key].d) || window.confirm("التقرير معتمد. التعديل يلغي اعتماده حتى تعتمده ثانية. متابعة؟");
  /* تقرير الفترة بأي يوم حُفظ فيها: أسبوع قديم حُفظ بتاريخ الأحد لا السبت */
  const keyIn = (id, a, b) => (ARCH()[id + "|" + a] ? id + "|" + a : Object.keys(ARCH()).find((k) => k.indexOf(id + "|") === 0 && k.slice(-10) >= a && k.slice(-10) <= b) || "");
  const counted = (v) => /\d/.test(String(v).replace(/\d+\/\d+(\/\d+)?/g, ""));   // فيه عدد غير التاريخ
  /* فترة التقرير كما تُكتب في ترويسته: الأسبوع من السبت إلى الخميس */
  const spanR = (kind, at) => { const r = App.admDay._range(kind, at); return kind === "week" ? [r[0], shift(r[0], 5)] : r; };

  /* ===== 1) أعمال اليوم من سجلات الموقع ===== */
  const PU = { ok: "منجز", done: "منجز" };
  function fromSite(dt) {
    const s = store(), out = [], on = (v) => String(v || "").slice(0, 10) === dt;
    const add = (src, work, o) => { const w = noDot(work); if (w && !out.some((x) => x.work === w)) out.push(Object.assign({ src, work: w, status: "منجز", action: "", follow: "" }, o)); };
    safe(() => { const o = { fields: {}, tables: { t1: [] } }; App.activities.intoReport("PR-F01", dt, dt, o); lines(o.fields["2:أبرز الإنجازات"]).forEach((l) => add("الأنشطة والزيارات", l.replace(" بتاريخ " + dmy(dt), ""))); });
    /* جلسة لم تُعلَّم منفّذة تظهر للتذكير، ولا يشملها «أضف الكل» */
    (Array.isArray(s.lifeSkills) ? s.lifeSkills : []).filter((x) => x && on(x.date) && flat(x.track)).forEach((x) => add("المهارات الحياتية" + (x.done ? "" : "، لم تُعلَّم منفّذة"), "تنفيذ جلسة المهارات الحياتية ل" + flat(x.track).replace(/^(?!مسار)/, "مسار "), x.done ? {} : { ask: true }));
    (s.registry || []).filter((r) => r && r.number && !r.deletedAt && on(r.date)).forEach((r) => {
      const who = (w) => (flat(r.party) ? " " + w + " " + flat(r.party) : "") + (flat(r.subject) ? " بشأن: " + flat(r.subject) : "");
      if (r.type === "out") add("الصادر", "إصدار الكتاب رقم " + r.number + who("إلى")); else add("الوارد", "استلام الكتاب الوارد رقم " + r.number + who("من"), r.done ? {} : { status: "قيد التنفيذ", follow: "الرد أو الإجراء المطلوب" });
    });
    (s.purchaseOrders || []).forEach((o) => {
      if (!o || o.status === "cancel") return; const n = (o.items || []).length, t = flat(o.desc || o.track || "طلب شراء") + (n ? " (" + cnt(n, "صنف واحد", "صنفان", "أصناف", "صنفاً") + ")" : "");
      if (on(o.deliveredAt)) add("المشتريات", "استلام توريد: " + t); else if (on(o.date)) add("المشتريات", "إعداد طلب شراء: " + t, { status: PU[o.status] || "قيد التنفيذ" });
    });
    (s.meetings || []).filter((x) => x && on(x.date) && flat(x.title)).forEach((x) => { const n = (x.decisions || []).filter((z) => flat(z && z.text)).length, t = flat(x.title); add("الاجتماعات", "عقد " + (/^(?:ال)?اجتماع/.test(t) ? "" : "اجتماع: ") + t, n ? { action: "خرج الاجتماع " + (n === 1 ? "بقرار واحد" : n === 2 ? "بقرارين" : "بـ " + cnt(n, "", "", "قرارات", "قراراً")) } : {}); });
    (s.tasks || []).filter((t) => t && t.done && on(t.doneAt)).forEach((t) => add("المهام", t.text));
    issues().filter((x) => x && x.status === "solved" && on(x.solvedAt)).forEach((x) => add("المعيقات", "معالجة المعيق: " + noDot(x.text), { action: flat(x.action) }));
    return out;
  }
  const nums = (v) => (flat(v).match(/\d+/g) || []).join();
  /* كتابان برقمين مختلفين، أو جلستان لمسارين، عملان لا عمل واحد */
  const sameWork = (a, b) => a === b || (Math.min(nWords(a), nWords(b)) > 2 && near(a, b) >= 0.85 && (!nums(a) || !nums(b) || nums(a) === nums(b)));
  const fresh = (m) => fromSite(m.date).filter((x) => !m.works.some((w) => flat(w.work) && sameWork(flat(w.work), x.work)));
  let siteCache = [];
  function siteHtml(m) {
    if (!m.date) return ""; const l = (siteCache = fresh(m)); if (!l.length) return "";
    return '<div class="ar-rep" id="ar-site"><div class="ar-rep-h"><b>📥 من سجلات الموقع لهذا اليوم (' + l.length + ")</b>" + (l.filter((x) => !x.ask).length > 1 ? btn("site-all", "أضف الكل") : "") + '</div><div class="ar-chips">' + l.map((x, i) => '<button type="button" class="ar-st" data-px="site" data-i="' + i + '" title="' + esc(x.work) + '">+ ' + esc(x.work.length > 90 ? x.work.slice(0, 90) + "…" : x.work) + " <small>" + esc(x.src) + "</small></button>").join("") + "</div></div>";
  }
  function addSite(list) {
    const m = model(); if (!m || !list.length) return;
    m.works = m.works.filter((w) => flat(w.work)).concat(list.map((x) => ({ work: x.work, action: x.action, status: x.status, follow: x.follow }))); m.moreZ = true; App.admDay.refresh();
    App.ui.toast("أُضيف " + cnt(list.length, "عمل", "عملان", "أعمال", "عملاً") + " إلى أعمال اليوم، ويظهر في التقرير عند إنشائه");
  }

  /* ===== 2) الإملاء بالصوت ===== */
  let rec = null, dry = 0;
  const Speech = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  const freeBox = () => document.querySelector('#ar-day [data-day="free"]');
  const micHtml = () => {
    if (rec && rec.day !== (model() || {}).date) { const r = rec; rec = null; try { r.abort(); } catch (e) { /* */ } }   // تغيّر اليوم: يتوقف الإملاء
    return Speech() ? btn("mic", rec ? "⏹ أوقف الإملاء" : "🎤 أملِ بصوتك", ' aria-pressed="' + !!rec + '"') + '<small class="cc-note" id="ar-mic-note">' + (rec ? "يستمع الآن…" : "يحوّل المتصفح صوتك إلى نص عبر خدمته، فلا تملِ ما هو سري.") + "</small>" : "";
  };
  const paintMic = () => { const el = $("ar-mic"); if (el) el.innerHTML = micHtml(); };
  const stopMic = () => { if (!rec) return; const r = rec; rec = null; try { r.stop(); } catch (e) { /* */ } paintMic(); };
  function heard(r, e) {
    let done = "", now = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) done += " " + t; else now += " " + t; }
    const box = freeBox(); dry = 0;
    if (!box || box.closest("[hidden]") || r.day !== (model() || {}).date) { if (rec === r) stopMic(); return; }   // غادر الصفحة أو غيّر اليوم: لا يُكتب الكلام في غير مكانه
    if (flat(done)) { box.value = String(box.value || "").replace(/\s+$/, "") + (flat(box.value) ? NL : "") + flat(done); box.dispatchEvent(new Event("input", { bubbles: true })); box.scrollTop = box.scrollHeight; }
    const n = $("ar-mic-note"); if (n && rec === r) n.textContent = flat(now) ? "… " + flat(now) : "يستمع الآن…";
  }
  function mic() {
    if (rec) return stopMic(); const S = Speech(); if (!S) return;
    const r = new S(); r.lang = "ar-PS"; r.continuous = true; r.interimResults = true; r.day = (model() || {}).date; dry = 0;
    r.onresult = (e) => heard(r, e);
    r.onerror = (e) => { if (e.error === "no-speech" || e.error === "aborted") return; if (rec === r) rec = null; App.ui.toast(/not-allowed|service/.test(e.error) ? "لم يُسمح باستعمال الميكروفون: اسمح به من شريط العنوان" : e.error === "network" ? "خدمة تحويل الصوت غير متاحة الآن" : e.error === "audio-capture" ? "لا ميكروفون متصل بالجهاز" : "توقف الإملاء: " + e.error); paintMic(); };
    r.onend = () => { if (rec !== r) return; if (++dry > 3) { rec = null; return paintMic(); } try { r.start(); } catch (e) { rec = null; paintMic(); } };   // يتوقف وحده بعد صمت متكرر
    try { r.start(); rec = r; } catch (e) { App.ui.toast("تعذّر بدء الإملاء"); }
    paintMic();
  }
  window.addEventListener("hashchange", () => stopMic());
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopMic(); });

  /* ===== 3) سجل المعيقات: سجل «المشكلات» في لوحة المنسق، بمدده في الأسبوعي والشهري ===== */
  const BLOCK = "2:المعيقات / المستجدات";
  const issues = () => (Array.isArray(store().coordIssues) ? store().coordIssues : []);
  const NONE = /^(لا (يوجد|توجد|شيء|معيقات)|لم (يرد|تسجل|تُسجل))/;
  const ASK = /^[-–•*\s]*(?:طلب\s*\/\s*قرار|مطلوب|المطلوب)\s*[:：]\s*/;
  const TAIL = /\s*\((?:مستمر منذ|عولج |سُجّل )[^)]*\)[\s\S]*$/;
  const said = (v) => noDot(flat(v).replace(TAIL, ""));   // نص المعيق بلا مدته وجهته وإجرائه
  /* المعيق الواحد يُكتب بصياغات كثيرة: يُقارن النص كله، ثم رأس الجملة قبل أثرها أو سببها */
  const LEAD = /^(?:(?:لقد|قد|أثّ?ر|انعكس|أدّ?ى|أدت|يؤخّ?ر|يؤثّ?ر|استمرار|استمر)\s+(?:في\s+)?)+/;
  const CUT = /[\s،,؛:]+(?:مما|ممّا|ما أدى|ما يؤثر|إذ|نتيجة|بسبب|قد انعكس|انعكس|وانعكس|أدى|أدت|أخّ?ر|حالت? دون|أثّ?ر|سلباً|وذلك|إلى ت[\p{L}\p{M}]+)(?=\s|$)[\s\S]*$/u;
  const headOf = (v) => { const b = v.replace(LEAD, ""), h = b.replace(CUT, ""); return nWords(h) >= 3 ? h : b; };
  function sameIssue(a, b) {
    const x = said(a), y = said(b); if (!x || !y) return false; if (x === y || near(x, y) >= 0.6) return true;
    const p = headOf(x), q = headOf(y); return nWords(p) >= 3 && nWords(q) >= 3 && near(p, q) >= 0.6;
  }
  /* ما ذُكر في يوميات آخر أسبوع ولم يُسجَّل. بدايته الحقيقية تُتتبَّع للخلف ما دام ذكره لم ينقطع أكثر من عشرة أيام */
  function candidates(dt) {
    const from = shift(dt, -120), no = core().HDR().issueNo || [], out = [], day = (x) => x.days[x.days.length - 1];
    Object.values(ARCH()).filter((e) => e.id === "AR-F01" && e.date >= from && e.date <= dt).sort((a, b) => b.date.localeCompare(a.date)).forEach((e) => lines(((e.d || {}).fields || {})[BLOCK]).filter((t) => !ASK.test(t)).map(said).forEach((t) => {
      if (t.length < 8 || NONE.test(t)) return;
      let it = out.find((x) => x.all.some((y) => sameIssue(y, t))); if (!it) { if (gap(e.date, dt) > 7) return; it = { t, all: [], days: [e.date] }; out.push(it); }
      if (gap(e.date, day(it)) > 10) return; if (!it.all.includes(t)) it.all.push(t); if (day(it) !== e.date) it.days.push(e.date);
    }));
    out.forEach((x) => x.days.reverse());
    return out.filter((x) => !x.all.some((t) => no.some((n) => sameIssue(n, t)) || issues().some((i) => i && sameIssue(i.text, t) && (i.status !== "solved" || i.solvedAt >= day(x))))).sort((a, b) => b.days.length - a.days.length).slice(0, 8);
  }
  function lasted(x, to) {
    const end = x.status === "solved" && x.solvedAt && x.solvedAt <= to ? x.solvedAt : to, n = Math.max(0, gap(String(x.date).slice(0, 10), end));
    return end === x.solvedAt && x.status === "solved" ? (n ? "عولج بعد " + days(n) : "عولج في يومه") : n ? "مستمر منذ " + days(n) : "سُجّل اليوم";
  }
  const tail = (x, to) => " (" + lasted(x, to) + (x.status === "raised" ? "، ورُفع للإدارة" : "") + ")" + (flat(x.owner) ? "، الجهة المسؤولة: " + noDot(x.owner) : "") + (flat(x.action) ? "، الإجراء: " + noDot(x.action) : "") + ".";
  /* إن كان سطر التقرير أوفى من النص المسجَّل بقي سطر التقرير وأُضيفت مدته */
  const issueLine = (x, to, line) => { const own = said(x.text), t = said(line); return (t.length > own.length ? t : own) + tail(x, to); };
  const inSpan = (from, to) => issues().filter((x) => x && flat(x.text) && String(x.date).slice(0, 10) <= to && (x.status !== "solved" || !x.solvedAt || x.solvedAt >= from));
  const ISSUE_F = { "AR-F02": "2:المعيقات والقرارات المطلوبة", "PR-F02": "1:الانحرافات وأسباب التأخير", "PR-F03": "2:الانحرافات والمخاطر" };
  /* المعيق المسجَّل يأخذ مكان أسطره في التقرير سطراً واحداً بمدته، أو يُضاف قبل القرارات المطلوبة إن لم يُذكر */
  /* ===== إجازات الفترة وأسبابها (من «دوام الموظفين») =====
     في الإداري مع الدوام، وفي الإنجاز مع أسباب الانحراف */
  const OFF_F = { "AR-F02": "0:الموارد البشرية والدوام", "AR-F03": "1:شؤون الموظفين والالتزام", "PR-F02": ISSUE_F["PR-F02"], "PR-F03": ISSUE_F["PR-F03"] };
  const WDAY = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], OFF_LINE = new RegExp("^[-–•*\\s]*(?:\\[[^\\]]*\\]\\s*)?إجازة (?:يوم|يومي|أيام) (?:" + WDAY.join("|") + ") \\d{1,2}/\\d{1,2}/\\d{4}");
  const isOffLine = (l) => OFF_LINE.test(String(l || ""));
  function offLines(from, to) {
    const SA = App.staffAtt, by = new Map(); if (!SA || !from || !to) return [];
    for (let x = from, i = 0; x <= to && i < 400; x = shift(x, 1), i++) { const r = SA.get(x), w = new Date(x + "T12:00:00").getDay(); if (!r || !r.holiday || w === 5 || w === 6) continue; const k = noDot(flat(r.why)); if (!by.has(k)) by.set(k, []); by.get(k).push(WDAY[w] + " " + dmy(x)); }
    return [...by].map(([why, l]) => "إجازة " + (l.length === 1 ? "يوم " : l.length === 2 ? "يومي " : "أيام ") + l.join(" و") + (why ? "، والسبب: " + why : "") + ".");
  }
  /* تحلّ أسطر الإجازات محل ما سبق كتابته منها، وقبل القرارات المطلوبة */
  function putOff(id, from, to, f, force) {
    const k = OFF_F[id], add = k ? offLines(from, to).map((l) => "- " + l) : []; if (!k || (!add.length && !force && !/F03$/.test(id))) return 0;
    const had = String(f[k] || ""), have = had.split(NL).filter((l) => flat(l) && !isOffLine(l)), q = have.findIndex((h) => ASK.test(h)); have.splice(q < 0 ? have.length : q, 0, ...add);
    if (had || have.length) f[k] = have.join(NL); return add.length;
  }
  const offIn = (e, id) => String((((e || {}).d || {}).fields || {})[OFF_F[id]] || "").split(NL).filter(isOffLine).map((l) => flat(l.replace(/^[-–•*\s]*(?:\[[^\]]*\]\s*)?/, "")));
  const offStale = (kind, at) => { const want = offLines(...spanR(kind, at)).join("|"); return App.admDay.PAIRS[kind].filter((id) => ARCH()[id + "|" + at] && offIn(ARCH()[id + "|" + at], id).join("|") !== want); };
  function offHtml(kind, at) {
    if (kind === "day") return ""; const l = offLines(...spanR(kind, at)), old = offStale(kind, at); if (!l.length && !old.length) return "";
    return "<h4>🏖️ إجازات الفترة</h4>" + (l.length ? '<ul class="ar-pend">' + l.map((x) => "<li><span>" + esc(x) + "</span></li>").join("") + "</ul>" : '<p class="cc-note">لا إجازة مسجَّلة الآن، وفي التقرير سطر إجازة سابق.</p>') + (old.length ? btn("off-add", l.length ? "أضف الإجازات إلى " + (old.length > 1 ? "التقريرين" : "التقرير") : "احذف السطر السابق") : '<p class="cc-note">' + (App.admDay.PAIRS[kind].some((id) => ARCH()[id + "|" + at]) ? "✓ مذكورة في التقرير" : "تدخل التقرير عند إنشائه.") + "</p>");
  }
  function offAdd() {
    const r = Q().current(); if (!r) return; const [a, b] = spanR(r.kind, r.at), ids = offStale(r.kind, r.at).filter((id) => okEdit(id + "|" + r.at)); if (!ids.length) return;
    ids.forEach((id) => core().withDoc(id, r.at, (d) => { putOff(id, a, b, d.fields, true); if (d.gen && d.gen.fields) putOff(id, a, b, d.gen.fields, true); }));
    core().save(); core().repaint(); App.ui.toast("حُدّثت إجازات الفترة في التقرير"); Q().redraw();
  }
  function intoReport(id, from, to, out) { const n = issuesInto(id, from, to, out); if (out) App.admDesk.reqInto(id, from, to, (out.fields = out.fields || {})); return n + (out ? putOff(id, from, to, (out.fields = out.fields || {})) : 0); }
  function issuesInto(id, from, to, out) {
    const k = ISSUE_F[id], today = App.ui.todayISO(), end = to < today || from > today ? to : today, l = k ? inSpan(from, end) : []; if (!l.length || !out) return 0;
    const f = (out.fields = out.fields || {}); let have = String(f[k] || "").split(NL).filter((x) => flat(x));
    l.forEach((x) => {
      const hit = have.filter((h) => !ASK.test(h) && sameIssue(x.text, h)), s = "- " + issueLine(x, end, hit.slice().sort((p, q) => said(q).length - said(p).length)[0]);
      if (hit.length) { const at = have.indexOf(hit[0]); have[at] = s; have = have.filter((h, j) => j === at || !hit.includes(h)); } else { const q = have.findIndex((h) => ASK.test(h)); have.splice(q < 0 ? have.length : q, 0, s); }
    });
    f[k] = have.join(NL); return l.length;
  }
  let candCache = [];
  function issuesHtml(m) {
    const dt = m.date; if (!dt) return ""; const open = issues().filter((x) => x && x.status !== "solved" && String(x.date).slice(0, 10) <= dt), c = (candCache = candidates(dt)), inp = (x, k, t) => '<input type="text" data-px-i="' + k + '" data-id="' + esc(x.id) + '" value="' + esc(x[k]) + '" placeholder="' + t + '" aria-label="' + t + '">';
    if (!open.length && !c.length) return "";
    return '<details class="ar-fixedbox" data-more="i"' + (m.moreI ? " open" : "") + "><summary>🚧 سجل المعيقات (مفتوح: " + open.length + (c.length ? " · لم يُسجَّل: " + c.length : "") + ')</summary><p class="cc-note">المسجَّل هنا يدخل الأسبوعي والشهري بمدته وجهته وإجرائه. وهو نفسه «المشكلات» في لوحة المنسق.</p>'
      + (open.length ? '<ul class="ar-pend">' + open.map((x) => '<li class="ar-iss"><span><b>' + esc(x.text) + "</b> <small>— " + lasted(x, dt) + (x.status === "raised" ? "، ورُفع للإدارة" : "") + '</small></span><span class="ar-iss-f"><label>بدأ في <input type="date" data-px-i="date" data-id="' + esc(x.id) + '" value="' + esc(String(x.date).slice(0, 10)) + '"></label>' + inp(x, "owner", "الجهة المسؤولة") + inp(x, "action", "الإجراء المتخذ") + btn("solve", "✓ عولج", ' data-id="' + esc(x.id) + '"') + (x.status === "raised" ? "" : btn("raise", "رُفع للإدارة", ' data-id="' + esc(x.id) + '"')) + (lines(m.block).some((l) => sameIssue(l, x.text)) ? "" : btn("iss-day", "اذكره اليوم", ' data-id="' + esc(x.id) + '"')) + "</span></li>").join("") + "</ul>" : "")
      + (c.length ? "<h4>ذُكرت في تقاريرك ولم تُسجَّل</h4><ul class=\"ar-pend\">" + c.map((x, i) => "<li><span>" + esc(x.t) + " <small>— " + (x.days.length > 1 ? "ذُكر في " + days(x.days.length) + "، أولها " : "") + dmy(x.days[0]) + '</small></span><span class="ar-two">' + btn("reg", "+ سجّله", ' data-i="' + i + '"') + btn("reg-no", "ليس معيقاً", ' data-i="' + i + '"') + "</span></li>").join("") + "</ul>" : "") + "</details>";
  }

  /* ===== 4) خطة المرحلة في الفترة ===== */
  const plans = () => (store().stagePlans || []).filter((p) => p && (p.start || p.file));
  const spanOf = (p) => safe(() => App.stageClose.span(p), { from: "", to: "" });
  function planOf(from, to) {
    const today = App.ui.todayISO(), day = to < today || from > today ? to : today, out = [];
    plans().forEach((p) => {
      const sp = spanOf(p); if (!sp.from || sp.from > to || sp.to < from) return;
      safe(() => App.planTrack.activities(p, App.plans.model(p), day).filter((a) => a.from && flat(a.name) && a.from <= to && (a.to >= from || a.state !== "done")).forEach((a) => out.push(Object.assign({ plan: p, stage: p.stage || "المرحلة", due: a.to <= day && /done|late|check/.test(a.state) }, a))));
    });
    if (out.length) {
      const done = Object.values(ARCH()).filter((e) => e.id === "AR-F01" && e.date >= from && e.date <= to).flatMap((e) => (((e.d || {}).tables || {}).t1 || []).filter((r) => Q().isDone(r[3])).map((r) => ({ date: e.date, w: flat(r[1]) })));
      out.forEach((a) => { a.seen = a.state === "done" || nWords(a.name) < 2 ? [] : [...new Set(done.filter((x) => near(a.name, x.w) >= 0.8).map((x) => x.date))]; });
    }
    return out;
  }
  /* ما يُكتب في تقرير الإنجاز: المنفَّذ في النتائج، والمتأخر في الانحرافات. ما انتهى موعده ولم تؤكّده لا يُحكم عليه */
  function planLines(l) {
    const due = l.filter((a) => a.due), done = due.filter((a) => a.state === "done"), n = due.length, q = (a) => "«" + flat(a.name) + "»";
    const res = !done.length ? [] : [done.length < n ? "نُفّذ " + done.length + " من " + n + " من أنشطة خطة المرحلة المستحقة في الفترة." : n === 1 ? "نُفّذ نشاط خطة المرحلة المستحق في الفترة: " + q(done[0]) + "." : n === 2 ? "نُفّذ نشاطا خطة المرحلة المستحقان في الفترة: " + q(done[0]) + " و" + q(done[1]) + "." : "نُفّذت أنشطة خطة المرحلة المستحقة في الفترة كلها، وعددها " + n + "."];
    return { res, dev: l.filter((a) => a.state === "late").map((a) => "تأخر تنفيذ نشاط الخطة " + q(a) + " المقرر إنجازه في " + dmy(a.to) + (flat(a.note) ? "، والسبب: " + noDot(a.note) : "") + "."), open: due.filter((a) => a.state === "check").length };
  }
  const PLAN_LINE = /^[-–•*\s]*(?:نُفّذ \d+ من \d+ من أنشطة خطة المرحلة|نُفّذ نشاطا? خطة المرحلة|نُفّذت أنشطة خطة المرحلة|تأخر تنفيذ نشاط الخطة «)/;
  const PLAN_F = { week: ["PR-F02", "1:النتائج والمستفيدون والمناطق"], month: ["PR-F03", "1:جودة التنفيذ وآراء المستفيدين"] };
  const PST = { done: "تم", late: "متأخر", run: "جارٍ", wait: "لم يبدأ", check: "انتهى موعده ولم يُؤكَّد" };
  let planCache = [];
  function planHtml(kind, at) {
    const [a, b] = spanR(kind, at), l = (planCache = planOf(a, b)); if (!l.length) return '<h4>خطة المرحلة</h4><p class="cc-note">لا أنشطة في خطة المرحلة لهذه الفترة.</p>';
    const due = l.filter((x) => x.due), L = planLines(l), busy = l.some((x) => x.state === "check" || x.state === "late");
    return "<h4>خطة المرحلة: " + (due.length ? "تم " + due.filter((x) => x.state === "done").length + " من " + due.length + " حلّ موعدها" : "لا نشاط حلّ موعده في الفترة") + "</h4><details" + (busy ? " open" : "") + "><summary>أنشطة الخطة في الفترة (" + l.length + ')</summary><ul class="ar-pend">'
      + l.map((x, i) => "<li><span>" + esc(x.name) + " <small>— " + dmy(x.from) + " إلى " + dmy(x.to) + " · " + PST[x.state] + (x.seen.length ? " · ذكره تقرير " + x.seen.map(dmy).join("، ") + " منجزاً" : "") + '</small></span><span class="ar-two">' + (x.state === "late" ? '<input type="text" data-px-r="' + i + '" value="' + esc(x.note) + '" placeholder="سبب التأخر" aria-label="سبب التأخر">' : "") + (x.state === "done" ? '<span class="pill ok">✓ تم</span>' : btn("plan-done", "✓ تم", ' data-i="' + i + '"') + (x.state === "check" ? btn("plan-late", "متأخر", ' data-i="' + i + '"') : "")) + "</span></li>").join("") + "</ul>"
      + (L.open ? '<p class="cc-note">أكّد ما انتهى موعده بـ«تم» أو «متأخر»، ثم أضف حال الخطة إلى التقرير.</p>' : L.res.length + L.dev.length ? btn("plan-add", "أضف حال الخطة إلى تقرير الإنجاز") : "") + "</details>";
  }
  function planAdd() {
    const r = Q().current(); if (!r || !PLAN_F[r.kind]) return; const [fid, kr] = PLAN_F[r.kind], key = fid + "|" + r.at, L = planLines(planCache); if (!ARCH()[key]) return App.ui.toast("أنشئ تقرير الإنجاز أولاً"); if (!okEdit(key)) return;
    const put = (x) => [[kr, L.res], [ISSUE_F[fid], L.dev]].forEach(([k, add]) => { x.fields[k] = String(x.fields[k] || "").split(NL).filter((l) => flat(l) && !PLAN_LINE.test(l)).concat(add.map((y) => "- " + y)).join(NL); });
    core().withDoc(fid, r.at, (d) => { put(d); if (d.gen) put(d.gen); }); core().save(); core().repaint(); App.ui.toast("أُضيف حال الخطة إلى تقرير الإنجاز"); Q().redraw();
  }

  /* ===== 5) ملحق الصور =====
     بيانات الموقع كلها في خانة تخزين واحدة محدودة الحجم، فيحفظ التقرير مراجع الصور وتعليقاتها فقط.
     الصورة نفسها ملف: نسخة على هذا الجهاز (f) ونسخة على خادمك (c) لتظهر على كل أجهزتك. */
  const MAXP = 6, URLS = new Map(), WAIT = new Map(), SENDING = new Set();
  const PK = (p) => p.c || "f:" + p.f;
  const keep = (k, u) => { URLS.set(k, u); if (URLS.size > 60) URLS.delete(URLS.keys().next().value); return u; };
  const asUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(/^image\//.test(b.type) ? b : new Blob([b], { type: "image/jpeg" })); });
  const asBlob = (u) => new Blob([Uint8Array.from(atob(u.split(",")[1]), (c) => c.charCodeAt(0))], { type: (/^data:([^;,]+)/.exec(u) || [])[1] || "image/jpeg" });
  const localBlob = async (p) => { try { return (p.f && ((await App.filesStore.get(p.f)) || {}).blob) || null; } catch (e) { return null; } };
  function loadPhoto(p) {
    const k = PK(p); if (URLS.has(k)) return Promise.resolve(URLS.get(k)); if (WAIT.has(k)) return WAIT.get(k);
    const job = (async () => { const b = (await localBlob(p)) || (p.c ? (await App.cloud.download(p.c)).blob : null); if (!b) throw new Error("الصورة ليست على هذا الجهاز"); return keep(k, await asUrl(b)); })().finally(() => WAIT.delete(k));
    WAIT.set(k, job); return job;
  }
  const clean = (l) => (Array.isArray(l) ? l : []).filter((p) => p && (p.c || p.f) && p.w && p.h).slice(0, MAXP);
  const photos = (key) => clean((live()._arch === key ? live() : (ARCH()[key] || {}).d || {}).photos);
  function setPhotos(key, list) {
    const put = (x) => { if (list.length) x.photos = list; else delete x.photos; }, e = ARCH()[key];
    if (live()._arch === key) { put(live()); core().flush(); }
    const a = ARCH()[key] || e; if (a && JSON.stringify(a.d.photos || []) !== JSON.stringify(list)) { put(a.d); a.savedAt = Date.now(); core().save(); }
  }
  /* صورة أو صورتان بحجم كبير، وأكثر من ذلك صورتان في السطر */
  const boxOf = (n) => (n > 2 ? [222, 160] : [330, 225]);
  const size = (p, [W, H]) => { const k = Math.min(W / p.w, H / p.h); return [Math.round(p.w * k), Math.round(p.h * k)]; };
  const pairs = (l) => l.reduce((o, x, i) => { if (i % 2) o[o.length - 1].push(x); else o.push([x]); return o; }, []);
  /* final: للتنزيل والطباعة، فلا يبقى مكان لصورة لم تُحمَّل */
  function photoNodes(list, final) {
    const l = clean(list).filter((p) => !final || URLS.has(PK(p))); if (!l.length) return [];
    const el = (tag, cls) => { const x = document.createElement(tag); x.className = cls; return x; }, cq = (v) => (v / 6.12).toFixed(3) + "cqw", head = el("div", "arf-sec arf-newpage"); head.textContent = "ملحق الصور";
    const figs = l.map((p) => {
      const f = el("figure", "arf-photo"), im = document.createElement("img"), [w, h] = size(p, boxOf(l.length)); im.alt = flat(p.cap) || "صورة من العمل"; im.style.width = cq(w); im.style.height = cq(h); f.appendChild(im);
      if (flat(p.cap)) { const c = document.createElement("figcaption"); c.textContent = p.cap; f.appendChild(c); }
      if (URLS.has(PK(p))) im.src = URLS.get(PK(p)); else loadPhoto(p).then((u) => { im.src = u; }, () => f.classList.add("miss"));
      return f;
    });
    return [head].concat(l.length > 2 ? pairs(figs).map((r) => { const x = el("div", "arf-photos"); x.append(...r); return x; }) : figs);
  }
  async function photosReady(list) {
    const l = clean(list), bad = (await Promise.all(l.map((p) => loadPhoto(p).then(() => 0, () => 1)))).filter(Boolean).length;
    if (bad) App.ui.toast("لم تُحمَّل " + cnt(bad, "صورة واحدة", "صورتان", "صور", "صورة") + " من الملحق، فصدر الملف بدونها. تحقق من الاتصال ثم أعد.");
    return l.length - bad;
  }
  /* الملحق في ملف Word: صفحة جديدة بعد النموذج الرسمي، والنموذج نفسه لا يتغيّر */
  async function photoWord(zip, xml, list) {
    if (!clean(list).length) return; await photosReady(list);
    const l = clean(list).filter((p) => URLS.has(PK(p))); if (!l.length) return;
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", E = 12700, x = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const P = (pre, run) => "<w:p><w:pPr>" + pre + '<w:bidi/><w:spacing w:before="80" w:after="40"/><w:jc w:val="center"/></w:pPr>' + run + "</w:p>", T = (t, b) => "<w:r><w:rPr>" + (b ? "<w:b/><w:bCs/>" : "") + '<w:rtl/></w:rPr><w:t xml:space="preserve">' + x(t) + "</w:t></w:r>";
    let rels = "";
    const figs = l.map((p, i) => {
      const [w, h] = size(p, boxOf(l.length)), src = URLS.get(PK(p)), id = "rIdArPh" + (i + 1), n = 91000 + i, name = "arphoto" + (i + 1) + (/^data:image\/png/.test(src) ? ".png" : ".jpeg"), ext = 'cx="' + w * E + '" cy="' + h * E + '"';
      zip.file("word/media/" + name, Uint8Array.from(atob(src.split(",")[1]), (c) => c.charCodeAt(0)));
      rels += '<Relationship Id="' + id + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + name + '"/>';
      return P(flat(p.cap) ? "<w:keepNext/>" : "", '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent ' + ext + '/><wp:docPr id="' + n + '" name="Photo ' + (i + 1) + '" descr="' + x(p.cap || "") + '"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + n + '" name="' + name + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ' + ext + '/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>') + (flat(p.cap) ? P("", T(p.cap)) : "");
    });
    const TC = (w, span, in1) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (span ? '<w:gridSpan w:val="2"/>' : "") + "</w:tcPr>" + in1 + "</w:tc>";
    const body = P("<w:keepNext/><w:pageBreakBefore/>", T("ملحق الصور", true)) + (l.length > 2 ? '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="9360" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="4680"/><w:gridCol w:w="4680"/></w:tblGrid>' + pairs(figs).map((r) => "<w:tr><w:trPr><w:cantSplit/></w:trPr>" + (r.length > 1 ? TC(4680, false, r[0]) + TC(4680, false, r[1]) : TC(9360, true, r[0])) + "</w:tr>").join("") + "</w:tbl>" + P("", "") : figs.join(""));
    const frag = new DOMParser().parseFromString('<w:body xmlns:w="' + W + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' + body + "</w:body>", "application/xml").documentElement;
    const B = xml.getElementsByTagNameNS(W, "body")[0], end = [...B.childNodes].filter((c) => c.localName === "sectPr").pop() || null;
    [...frag.childNodes].forEach((n) => B.insertBefore(xml.importNode(n, true), end));
    const R = "word/_rels/document.xml.rels", CT = "[Content_Types].xml";
    zip.file(R, (await zip.file(R).async("string")).replace("</Relationships>", rels + "</Relationships>"));
    let ct = await zip.file(CT).async("string"); ["png", "jpeg"].forEach((e) => { if (!new RegExp('Extension="' + e + '"', "i").test(ct)) ct = ct.replace(/(<Types[^>]*>)/, '$1<Default Extension="' + e + '" ContentType="image/' + e + '"/>'); }); zip.file(CT, ct);
  }
  const shrink = (url) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1100 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); ok({ src: c.toDataURL("image/jpeg", 0.8), w: c.width, h: c.height }); }; im.onerror = () => no(new Error("تعذّرت قراءة الصورة")); im.src = url; });
  let PH = null;
  const photoName = (key) => "صورة تقرير " + key.replace("|", " ") + ".jpg", photoDir = (key) => ["ملاحق صور التقارير", key.split("|")[1].slice(0, 7)], sig = (src) => src.length + src.slice(-16);
  const spanKey = (key) => { const [id, dt] = key.split("|"); return App.admDay._range(/-F02$/.test(id) ? "week" : /-F03$/.test(id) ? "month" : "day", dt); };
  function pool(key) { const [a, b] = spanKey(key), have = photos(key); return (store().activities || []).filter((x) => x && x.date >= a && x.date <= b).flatMap((x) => (x.photos || []).filter((p) => p && p.src && p.w && p.h && !have.some((h) => h.o === sig(p.src))).map((p) => ({ src: p.src, w: p.w, h: p.h, o: sig(p.src), cap: flat(x.title) + (flat(x.place) ? " — " + flat(x.place) : "") }))).slice(0, 24); }
  const layer = (id) => { let el = $(id); if (!el) { el = document.createElement("div"); el.id = id; el.className = "ar-both no-print"; document.body.appendChild(el); } return el; };
  const sentText = (p) => (p.c ? "☁️ محفوظة على الخادم" : SENDING.has(p.f) ? "⏳ يجري رفعها…" : App.cloud.ready() ? "لم تُرفع بعد: يُعاد رفعها عند فتح هذه النافذة" : "على هذا الجهاز فقط حتى تسجّل الدخول");
  const paintSent = (key) => { if (PH && PH.key === key) photos(key).forEach((p, i) => { const s = document.querySelector('#ar-photos [data-ph-s="' + i + '"]'); if (s) s.textContent = sentText(p); }); };
  function drawPhotos() {
    const el = layer("ar-photos"); if (!PH) { el.hidden = true; el.innerHTML = ""; return; }
    const l = photos(PH.key), t = App.admReports.TPLS.find((x) => x.id === PH.key.split("|")[0]); el.hidden = false;
    el.innerHTML = '<div class="ar-both-box ar-q"><div class="ar-both-bar"><b>📷 ملحق صور ' + esc(t ? t.t : "") + " " + dmy(PH.key.split("|")[1]) + "</b><span>" + btn("ph-close", "إغلاق", "", "navy small") + '</span></div><div class="ar-q-body"><p class="cc-note">تظهر في صفحة بعد النموذج الرسمي، في Word وPDF والطباعة. الحد ' + MAXP + " صور. استعمل صوراً مصرحاً بنشرها فقط.</p>"
      + '<div class="ar-ph">' + l.map((p, i) => '<figure><img data-ph-i="' + i + '"' + (URLS.has(PK(p)) ? ' src="' + URLS.get(PK(p)) + '"' : "") + ' alt="صورة ' + (i + 1) + '"><input type="text" data-px-cap="' + i + '" value="' + esc(p.cap) + '" placeholder="تعليق قصير" aria-label="تعليق الصورة ' + (i + 1) + '"><small class="cc-note" data-ph-s="' + i + '">' + sentText(p) + "</small><span>" + (i ? btn("ph-up", "↑ قدّمها", ' data-i="' + i + '"') : "") + btn("ph-del", "إزالة", ' data-i="' + i + '"') + "</span></figure>").join("") + "</div>"
      + (l.length < MAXP ? '<label class="btn">➕ أضف صوراً من جهازك<input type="file" id="ar-ph-file" accept="image/*" multiple hidden></label>' : "")
      + (PH.pool.length && l.length < MAXP ? "<h4>صور الأنشطة في فترة التقرير: اضغط لتضيف</h4>" + '<div class="ar-ph">' + PH.pool.map((p, i) => '<button type="button" class="ar-ph-b" data-px="ph-add" data-i="' + i + '"><img src="' + esc(p.src) + '" alt=""><small>' + esc(p.cap) + "</small></button>").join("") + "</div>" : "") + "</div></div>";
    l.forEach((p, i) => { if (URLS.has(PK(p))) return; const im = el.querySelector('[data-ph-i="' + i + '"]'), s = el.querySelector('[data-ph-s="' + i + '"]'); loadPhoto(p).then((u) => { im.src = u; }, () => { s.textContent = "تعذّر تحميلها الآن"; }); });
  }
  function openPhotos(k) {
    core().flush(); const key = k || live()._arch; if (!key || !ARCH()[key]) return App.ui.toast(k ? "أنشئ تقرير الإنجاز أولاً ثم أضف صوره" : "اكتب في التقرير أولاً ليُحفظ ثم أضف صوره");
    PH = { key, pool: pool(key) }; drawPhotos(); sendAll(key);
  }
  const photosChanged = (key) => { if (PH && PH.key === key) PH.pool = pool(key); core().repaint(); drawPhotos(); sendAll(key); };
  async function addPhoto(key, x, cap, o) {
    const b = asBlob(x.src), p = { w: x.w, h: x.h, cap: cap || "" }; if (o) p.o = o;
    try { p.f = await App.filesStore.put(b, photoName(key)); } catch (e) { if (!App.cloud.ready()) throw new Error("لا مساحة لحفظ الصورة على هذا الجهاز"); p.c = (await App.cloud.upload(b, photoName(key), photoDir(key))).id; }
    keep(PK(p), x.src); setPhotos(key, photos(key).concat(p));
  }
  async function addFiles(files) {
    const key = PH && PH.key; if (!key) return; let n = 0;
    for (const f of files) {
      if (photos(key).length >= MAXP) { App.ui.toast("الحد " + MAXP + " صور للتقرير"); break; } const u = URL.createObjectURL(f);
      try { await addPhoto(key, await shrink(u)); n++; } catch (e) { App.ui.toast(/hei[cf]/i.test(f.type + f.name) ? "صيغة HEIC لا يقرؤها المتصفح: احفظ الصورة بصيغة JPG ثم أضفها" : e.message || "تعذّرت إضافة الصورة"); } finally { URL.revokeObjectURL(u); }
    }
    if (n) photosChanged(key); else drawPhotos();
  }
  /* الرفع إلى خادمك، ويُعاد لما تعذّر رفعه عند عودة الاتصال أو فتح النافذة */
  async function sendAll(key) {
    for (const p of App.cloud.ready() ? photos(key) : []) {
      if (!p.f || p.c || SENDING.has(p.f)) continue; SENDING.add(p.f); paintSent(key);
      try {
        const b = await localBlob(p), r = b && (await App.cloud.upload(b, photoName(key), photoDir(key))); if (!r || !r.id) continue;
        if (URLS.has("f:" + p.f)) keep(r.id, URLS.get("f:" + p.f)); const l = photos(key);
        if (l.some((x) => x.f === p.f && !x.c)) setPhotos(key, l.map((x) => (x.f === p.f ? Object.assign({}, x, { c: r.id }) : x)));
      } catch (e) { console.warn("adm-plus: رفع صورة", e); break; } finally { SENDING.delete(p.f); }
    }
    paintSent(key);
  }
  const sweep = () => safe(() => { if (App.cloud.ready()) Object.keys(ARCH()).filter((k) => clean((ARCH()[k].d || {}).photos).some((p) => p.f && !p.c)).forEach(sendAll); });
  window.addEventListener("online", sweep); setTimeout(sweep, 30000);
  function photoMove(a, i) {
    const key = PH.key, l = photos(key).slice(), p = l[i]; if (!p) return;
    if (a === "ph-up") l.splice(i - 1, 0, l.splice(i, 1)[0]); else l.splice(i, 1); setPhotos(key, l);
    if (a === "ph-del" && p.f && !Object.values(ARCH()).some((e) => clean((e.d || {}).photos).some((x) => x.f === p.f))) App.filesStore.remove(p.f).catch(() => { /* نسخة الجهاز فقط */ });
    photosChanged(key);
  }

  /* ===== 6) ملخص الصفحة الواحدة ===== */
  const KN = { week: "الأسبوعي", month: "الشهري" };
  const clip = (s, n) => { s = noDot(s); if (s.length <= n) return s; const c = s.slice(0, n), i = Math.max(c.lastIndexOf("؛"), c.lastIndexOf("،")); return noDot(i > n * 0.5 ? c.slice(0, i) : c.slice(0, c.lastIndexOf(" ")) + "…"); };
  /* المنجز في الفترة من اليوميات: ما فيه رقم أولاً، ثم المتكرر */
  function achieved(a, b) { const es = Object.values(ARCH()).filter((e) => e.id === "AR-F01" && e.date >= a && e.date <= b); return es.length ? core().items(es).filter((i) => Q().isDone(i.status)).sort((x, y) => counted(y.work + y.action) - counted(x.work + x.action) || y.days - x.days).map((i) => i.work) : []; }
  const edited = {};   // ما عدّلته في الملخص يبقى ما دامت الصفحة مفتوحة
  function brief(kind, at) {
    const w = kind === "week", [a, b] = spanR(kind, at), F = (id, k) => lines((((ARCH()[keyIn(id, a, b)] || {}).d || {}).fields || {})[k]), c = Q().compare(kind, a), cur = Q().metrics(a, b);
    const L = [["att", "نسبة حضور المتدربين", "%"], ["works", "عدد الأعمال", ""], ["done", "نسبة الأعمال المنجزة", "%"], ["absent", "متوسط غياب الموظفين يومياً", ""]];
    const rows = L.filter(([k]) => cur[k] != null).map(([k, t, u]) => { const r = c && c.rows.find((x) => x.k === k), n = r ? Math.abs(r.diff) : 0; return [t, cur[k] + u, r ? r.old + u : "—", !r ? "—" : !n ? "بلا تغيّر" : (r.diff > 0 ? "ارتفاع " : "انخفاض ") + (u ? cnt(n, "نقطة", "نقطتين", "نقاط", "نقطة") : n)]; });
    const pl = planOf(a, b).filter((x) => x.due), unsure = pl.filter((x) => x.state === "check").length; if (pl.length && !unsure) rows.push(["أنشطة الخطة المنفذة", pl.filter((x) => x.state === "done").length + " من " + pl.length, "—", "—"]);
    const today = App.ui.todayISO(), end = b < today || a > today ? b : today, open = inSpan(a, end).filter((x) => x.status !== "solved"), top = (l, n, eq) => uniq(l.map((x) => clip(x, 150)).filter(Boolean), eq).slice(0, n).join(NL);
    const res = (w ? F("PR-F02", PLAN_F.week[1]) : F("PR-F03", "1:المستفيدون الفريدون / الأسر").slice(0, 1).concat(F("PR-F03", PLAN_F.month[1]))).filter((x) => !PLAN_LINE.test(x)).sort((x, y) => counted(y) - counted(x));   // حال الخطة في جدول المؤشرات، وما فيه عدد أولاً
    const blk = (w ? F("AR-F02", ISSUE_F["AR-F02"]).concat(F("PR-F02", ISSUE_F["PR-F02"])) : F("PR-F03", ISSUE_F["PR-F03"]).concat(F("AR-F03", "1:المخاطر والملاحظات الرقابية"))).filter((x) => !ASK.test(x) && !NONE.test(x) && !open.some((i) => sameIssue(i.text, x)));
    const ask = (w ? F("AR-F02", ISSUE_F["AR-F02"]).filter((x) => ASK.test(x)).concat(F("PR-F02", "1:التصحيح والدعم المطلوب")) : F("AR-F03", "2:القرارات المطلوبة").concat(F("PR-F03", "2:الإجراءات التصحيحية"))).map((x) => x.replace(ASK, ""));
    const next = w ? F("AR-F02", "2:أولويات الأسبوع القادم") : F("PR-F03", "2:أولويات الشهر القادم").concat(F("AR-F03", "2:الأولويات والإجراءات التصحيحية"));
    const sec = [["done", "أبرز الإنجازات", top(res.length ? res : achieved(a, b), 5)], ["block", "المعيقات القائمة", open.map((x) => clip(said(x.text), 95) + tail(x, end)).concat(lines(top(blk, 4, sameIssue))).slice(0, 4).join(NL)], ["ask", "المطلوب من الإدارة", top(ask, 4)], ["next", "أولويات الفترة القادمة", top(next, 3)]];
    return { kind, at: a, a, b, unsure, title: "الملخص التنفيذي " + KN[kind], rows, sec: sec.map(([k, t, v]) => ({ k, t, v, auto: v })) };
  }
  const bullets = (t) => lines(t).map((x) => "• " + noDot(x) + (/…$/.test(noDot(x)) ? "" : "."));
  const briefBlocks = (x) => [{ kind: "title", text: x.title }, { kind: "para", text: "مشروع التمكين الاقتصادي — من " + dmy(x.a) + " إلى " + dmy(x.b) }]
    .concat(x.rows.length ? [{ kind: "table", headers: ["المؤشر", "هذه الفترة", "السابقة", "التغيّر"], widths: [0.43, 0.19, 0.17, 0.21], align: ["left", "center", "center", "center"], rows: x.rows, sizePt: x.pt || 12, tight: true }] : [])
    .concat(x.sec.filter((s) => flat(s.v)).flatMap((s) => [{ kind: "title", text: s.t, sizePt: (x.pt || 12) + 1, beforePt: 6 }].concat(bullets(s.v).map((y) => ({ kind: "para", text: y, sizePt: x.pt || 12 })))));
  const briefText = (x) => ["*" + x.title + "*", "مشروع التمكين الاقتصادي", "من " + dmy(x.a) + " إلى " + dmy(x.b), ""].concat(x.rows.length ? ["📊 *المؤشرات*"].concat(x.rows.map((r) => "• " + r[0] + ": " + r[1] + (r[2] !== "—" ? " (السابق " + r[2] + ")" : "")), "") : [], x.sec.filter((s) => flat(s.v)).flatMap((s) => [{ done: "✅", block: "🚧", ask: "📌", next: "🎯" }[s.k] + " *" + s.t + "*"].concat(bullets(s.v), ""))).join(NL).trim();

  /* ===== 7) التقرير الختامي للمرحلة ===== */
  const MON = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthsOf = (a, b) => { const o = []; let y = +a.slice(0, 4), m = +a.slice(5, 7); while (o.length < 36) { const k = y + "-" + String(m).padStart(2, "0"); if (k > b.slice(0, 7)) break; o.push(k); if (++m > 12) { m = 1; y++; } } return o; };
  const txtOf = (p) => (((store().stageClose || {})[p.id] || {}).final) || {};
  function setTxt(p, k, v) { const s = store(); s.stageClose = s.stageClose && typeof s.stageClose === "object" ? s.stageClose : {}; const r = (s.stageClose[p.id] = s.stageClose[p.id] || { manual: {} }), f = (r.final = r.final || {}); if (v === undefined) delete f[k]; else f[k] = v; }
  function trend(a, b) { const out = []; let x = App.admDay._range("week", a)[0]; while (x <= b && out.length < 60) { const e = shift(x, 6), m = Q().metrics(x < a ? a : x, e > b ? b : e); if (m.days) out.push({ x, att: m.att, done: m.done }); x = shift(x, 7); } return out; }
  function chart(pts) {
    const use = pts.filter((p) => p.att != null || p.done != null); if (use.length < 2) return null;
    const W = 1000, Hh = 380, c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d"), L = 30, Rr = 950, T = 62, Bm = 318, X = (i) => Rr - 30 - (i * (Rr - L - 60)) / (use.length - 1), Y = (v) => Bm - (v / 100) * (Bm - T);
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, Hh); g.direction = "rtl"; g.textAlign = "center"; g.lineWidth = 1;
    [0, 25, 50, 75, 100].forEach((v) => { g.strokeStyle = "#dbe2ea"; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(Rr, Y(v)); g.stroke(); g.fillStyle = "#475569"; g.font = "20px Tajawal, Arial"; g.fillText(v + "%", 975, Y(v) + 7); });
    const step = Math.ceil(use.length / 10); use.forEach((p, i) => { if (i % step === 0) { g.fillStyle = "#475569"; g.font = "19px Tajawal, Arial"; g.fillText(p.x.slice(8) + "/" + p.x.slice(5, 7), X(i), Bm + 32); } });
    [["att", "#0f766e", "حضور المتدربين", 940], ["done", "#b45309", "الأعمال المنجزة", 700]].forEach(([k, col, name, at]) => {
      g.strokeStyle = g.fillStyle = col; g.lineWidth = 4; g.setLineDash(k === "done" ? [12, 7] : []); g.beginPath(); let on = false; use.forEach((p, i) => { if (p[k] == null) { on = false; return; } if (on) g.lineTo(X(i), Y(p[k])); else g.moveTo(X(i), Y(p[k])); on = true; }); g.stroke(); g.setLineDash([]);
      use.forEach((p, i) => { if (p[k] != null) { g.beginPath(); g.arc(X(i), Y(p[k]), 5, 0, 7); g.fill(); } });
      g.fillRect(at - 26, 20, 26, 12); g.font = "bold 22px Tajawal, Arial"; g.textAlign = "right"; g.fillText(name, at - 36, 34); g.textAlign = "center";
    });
    return { kind: "image", src: c.toDataURL("image/png"), widthPt: 440, heightPt: 167, alt: "تطور نسبة الحضور ونسبة الأعمال المنجزة أسبوعياً" };
  }
  const pct = (v, x, y) => { const s = flat(v), n = (t) => (/^\d+([.,]\d+)?$/.test(flat(t)) ? +flat(t).replace(",", ".") : null); return s ? s.replace(/^%?\s*(\d+(?:[.,]\d+)?)\s*%?$/, "$1%") : n(x) != null && n(y) ? Math.round((n(x) / n(y)) * 100) + "%" : "—"; };
  function finalOf(p) {
    const sp = spanOf(p), today = App.ui.todayISO(), a = sp.from, b = sp.to > today && a <= today ? today : sp.to, v = (x, u) => (x == null ? "—" : x + (u || "")), all = Q().metrics(a, b), saved = txtOf(p);
    const inStage = (e) => e.date <= b && (/-F03$/.test(e.id) ? e.date.slice(0, 7) >= a.slice(0, 7) : /-F02$/.test(e.id) ? shift(e.date, 5) >= a : e.date >= a);
    const es = Object.values(ARCH()).filter((e) => e && e.d && inStage(e)), mo = es.filter((e) => e.id === "PR-F03").sort((x, y) => x.date.localeCompare(y.date)), last = mo[mo.length - 1], F = (e, k) => lines((((e || {}).d || {}).fields || {})[k]);
    const ind = last ? (((last.d.tables || {}).t1) || []).filter((r) => flat(r[1]) && (flat(r[4]) || flat(r[3]))).map((r) => { const ac = flat(r[4]) || flat(r[3]); return [flat(r[1]), flat(r[5]) || "—", ac, pct(r[6], ac, r[5])]; }) : [];
    const ms = monthsOf(a, b).map((k) => { const r = App.admDay._range("month", k + "-01"), m = Q().metrics(r[0] < a ? a : r[0], r[1] > b ? b : r[1]); return m.days ? [MON[+k.slice(5) - 1] + " " + k.slice(0, 4), String(m.days), v(m.att, "%"), v(m.works), v(m.done, "%"), v(m.absent)] : null; }).filter(Boolean);
    const o = { fields: {}, tables: { t1: [] } }; safe(() => App.activities.intoReport("PR-F03", a, b, o));
    const acts = lines(o.fields["1:المناطق والتغطية والفجوات"]), who = F(last, "1:المستفيدون الفريدون / الأسر").concat(F(last, "1:المناطق والتغطية والفجوات")).filter((x) => !acts.some((y) => same(x, y)));
    const fromM = uniq(mo.flatMap((e) => F(e, PLAN_F.month[1])).filter((x) => !PLAN_LINE.test(x) && !/^(?:جارٍ|جاري|يجري)\s/.test(x)).reverse()).reverse(),   // ما تكرر بين الشهور تُؤخذ صياغته الأخيرة
       done = (fromM.length > 2 ? fromM : uniq(fromM.concat(achieved(a, b)))).map((x) => clip(x, 200)).slice(0, 15);
    const reg = inSpan(a, b), rest = uniq(mo.slice().reverse().flatMap((e) => F(e, ISSUE_F["PR-F03"])).filter((x) => !NONE.test(x) && !PLAN_LINE.test(x) && !reg.some((i) => sameIssue(i.text, x))), sameIssue);
    const sec = [["sum", "الخلاصة"], ["done", "أبرز الإنجازات", done.join(NL)], ["block", "المعيقات ومعالجتها", reg.map((x) => issueLine(x, b)).concat(rest).join(NL)], ["learn", "الدروس المستفادة والتوصيات"]].map(([k, t, auto]) => ({ k, t, auto, v: saved[k] != null ? saved[k] : auto || "" }));
    return { p, a, b, all, ind, ms, who, acts, sec, pts: trend(a, b), plan: safe(() => App.planTrack.activities(p, App.plans.model(p), b).filter((x) => flat(x.name) && x.from), []) || [], open: sp.to > b, title: "التقرير الختامي " + (/^ال/.test(p.stage || "المرحلة") ? "لل" + String(p.stage || "المرحلة").slice(2) : "لـ" + p.stage), draft: es.filter((e) => !core().isApproved(e.d)).length, n: es.length };
  }
  function finalBlocks(x) {
    const S = (k) => x.sec.find((s) => s.k === k).v, H = (t) => ({ kind: "title", text: t, sizePt: 14, beforePt: 8 }), P = (t) => ({ kind: "para", text: t }), out = [{ kind: "title", text: x.title }, P("مشروع التمكين الاقتصادي — من " + dmy(x.a) + " إلى " + dmy(x.b))], v = (y, u) => (y == null ? "—" : y + u), C = (n) => Array(n).fill("center");
    const sec = (t, l) => { if (l.length) out.push(H(t), ...l); };
    sec("الخلاصة", lines(S("sum")).map((t) => P(noDot(t) + ".")));
    sec("الأرقام الرئيسية", x.all.days ? [{ kind: "table", headers: ["أيام التقارير", "حضور المتدربين", "عدد الأعمال", "المنجز منها", "متوسط غياب الموظفين"], align: C(5), rows: [[String(x.all.days), v(x.all.att, "%"), v(x.all.works, ""), v(x.all.done, "%"), v(x.all.absent, "")]], sizePt: 12, tight: true }] : []);
    sec("المستفيدون والتغطية", bullets(x.who.join(NL)).map(P));
    sec("المؤشرات التراكمية (من آخر تقرير إنجاز شهري)", x.ind.length ? [{ kind: "table", headers: ["المؤشر", "المستهدف الكلي", "المتحقق", "النسبة"], widths: [0.49, 0.18, 0.17, 0.16], align: ["left"].concat(C(3)), rows: x.ind, sizePt: 12, tight: true }] : []);
    sec("التطور الشهري", x.ms.length ? [{ kind: "table", headers: ["الشهر", "أيام التقارير", "الحضور", "الأعمال", "المنجز", "غياب الموظفين"], align: C(6), rows: x.ms, sizePt: 12, tight: true }] : []);
    const ch = chart(x.pts); if (ch) sec("تطور الحضور والإنجاز أسبوعياً", [ch]);
    sec("أبرز الإنجازات", bullets(S("done")).map(P));
    sec("الأنشطة الخارجية والزيارات", bullets(x.acts.join(NL)).map(P));
    sec("تنفيذ خطة المرحلة", x.plan.length ? [P("تم " + x.plan.filter((a) => a.state === "done").length + " من " + x.plan.length + " من أنشطة الخطة."), { kind: "table", headers: ["النشاط", "من", "إلى", "الحالة"], widths: [0.46, 0.17, 0.17, 0.2], align: ["left"].concat(C(3)), rows: x.plan.map((a) => [a.name, dmy(a.from), dmy(a.to), PST[a.state]]), sizePt: 12, tight: true }] : []);
    sec("المعيقات ومعالجتها", bullets(S("block")).map(P));
    sec("الدروس المستفادة والتوصيات", bullets(S("learn")).map(P));
    return out.concat({ kind: "signature", lines: ["منسق المشروع", ""] });
  }

  /* ===== نافذة الملخص والختامي ===== */
  let D = null;
  const blocksOf = () => (D.type === "brief" ? briefBlocks(D.x) : finalBlocks(D.x));
  const nameOf = () => App.docRender.cleanFileName(D.x.title + " " + (D.type === "brief" ? (D.x.kind === "month" ? D.x.a.slice(0, 7) : D.x.a) : "") + " - التمكين الاقتصادي");
  function paintDoc() {
    const h = $("ar-doc-pages"); if (!D || !h) return; let n = 0;
    /* الملخص صفحة واحدة: يصغر الخط قليلاً إن لزم، وإن لم يكفِ عاد إلى حجمه */
    for (const pt of D.type === "brief" ? [12, 11.5, 11, 10.5, 12] : [12]) { D.x.pt = pt; n = App.docRender.paginate(h, blocksOf()); if (n < 2) break; }
    $("ar-doc-n").textContent = App.docRender.pageCountLabel(n) + (D.type === "brief" && n > 1 ? " — اختصر سطراً أو أكثر ليصير في صفحة واحدة" : "");
  }
  const changed = (s) => s.auto !== undefined && flat(s.v) !== flat(s.auto);
  const planNote = (n, so) => (n ? '<p class="cc-note">⚠️ أنشطة في الخطة انتهى موعدها ولم تُؤكَّد: ' + n + (so || "") + ". أكّدها من «مراجعة أخيرة» أو من صفحة «الخطط» ثم افتح التقرير ثانية.</p>" : "");
  function drawDoc() {
    const el = layer("ar-doc"); if (!D) { el.hidden = true; el.innerHTML = ""; return; } el.hidden = false; const x = D.x, fin = D.type === "final";
    el.innerHTML = '<div class="ar-both-box"><div class="ar-both-bar"><b>' + (fin ? "📘 " : "📄 ") + esc(x.title) + "</b><span>" + btn("doc-pdf", "⬇️ PDF", ' data-perm="export"', "navy small") + btn("doc-word", "⬇️ Word", ' data-perm="export"') + (fin ? "" : btn("doc-copy", "نسخ لواتساب")) + btn("doc-close", "إغلاق") + '</span></div><div class="ar-both-cols ar-doc-cols"><div>'
      + (fin ? (plans().length > 1 ? '<label class="field"><span>المرحلة</span><select id="ar-doc-plan">' + plans().map((p) => '<option value="' + esc(p.id) + '"' + (p === x.p ? " selected" : "") + ">" + esc(p.stage || p.start) + "</option>").join("") + "</select></label>" : "") + '<p class="cc-note">من التقارير المحفوظة في فترة المرحلة (' + x.n + (x.draft ? "، منها " + x.draft + " غير معتمد" : "") + "). الأرقام تُحسب منها، وما تكتبه هنا يُحفظ للمرحلة." + (x.open ? " <b>المرحلة لم تنتهِ بعد: الأرقام حتى " + dmy(x.b) + ".</b>" : "") + "</p>" + planNote(x.plan.filter((a) => a.state === "check").length) : '<p class="cc-note">مأخوذ من تقريري الفترة وأرقام يومياتها. عدّل ما شئت قبل التنزيل؛ التعديل هنا لا يغيّر التقريرين.</p>' + planNote(x.unsure, "، ولذلك لا يذكرها الملخص"))
      + x.sec.map((s, i) => '<div class="field"><span>' + s.t + " " + (s.auto !== undefined ? '<button type="button" class="conv-link" data-px="doc-auto" data-i="' + i + '"' + (changed(s) ? "" : " hidden") + ">↺ أعده من التقارير</button>" : "") + '</span><textarea data-px-s="' + i + '" aria-label="' + s.t + '" rows="' + Math.min(14, Math.max(3, lines(s.v).length + 2)) + '" placeholder="' + (s.auto === undefined ? "تكتبه أنت: لا يُملأ تلقائياً" : "سطر لكل نقطة") + '">' + esc(s.v) + "</textarea></div>").join("") + '</div><div><p class="cc-note" id="ar-doc-n"></p><div class="pages" id="ar-doc-pages"></div></div></div></div>';
    paintDoc();
  }
  function openBrief(kind, at) {
    core().flush(); const x = brief(kind, at); if (!x.rows.length && !x.sec.some((s) => flat(s.v))) return App.ui.toast("لا تقارير محفوظة لهذه الفترة");
    const mine = edited[kind + x.a] || {}; x.sec.forEach((s) => { if (mine[s.k] !== undefined) s.v = mine[s.k]; }); D = { type: "brief", x }; drawDoc();
  }
  function openFinal(id) {
    const l = plans(), today = App.ui.todayISO(), begun = l.map((p) => ({ p, from: spanOf(p).from })).filter((x) => x.from && x.from <= today).sort((x, y) => y.from.localeCompare(x.from))[0];   // المرحلة الجارية أو آخر ما انتهى، لا القادمة
    const p = l.find((x) => x.id === id) || (begun && begun.p) || l[0]; if (!p) return App.ui.toast("لا خطة مرحلة محفوظة: أنشئها أولاً من صفحة «الخطط»");
    if (!spanOf(p).from) return App.ui.toast("خطة المرحلة بلا تواريخ"); core().flush(); D = { type: "final", x: finalOf(p) }; drawDoc();
  }
  const finalWord = async (p) => { if (App.docx && App.docx.load) await App.docx.load(); return App.docx.build(finalBlocks(finalOf(p))); };
  async function saveDoc(how) {
    const b = blocksOf(), n = nameOf(); if (how === "pdf") return App.docRender.exportPdf(b, n);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ } return App.docRender.exportWord(b, n);
  }
  function setSec(i, v) { const s = D.x.sec[i]; s.v = v === undefined ? s.auto : v; if (D.type === "final") setTxt(D.x.p, s.k, v); else { const e = (edited[D.x.kind + D.x.a] = edited[D.x.kind + D.x.a] || {}); if (v === undefined) delete e[s.k]; else e[s.k] = v; } return s; }
  const buttons = (kind, at, off) => btn("brief", "📄 ملخص صفحة واحدة", ' data-kind="' + kind + '" data-at="' + esc(at) + '"' + (off ? " disabled" : "")) + btn("photos", "📷 صور الإنجاز", ' data-k="' + PLAN_F[kind][0] + "|" + esc(at) + '" title="صور مختارة في صفحة بعد تقرير الإنجاز"' + (off ? " disabled" : "")) + (kind === "month" ? App.admDesk.monthBtns(at, off) : "");
  const stageRow = () => '<div class="ar-period"><span class="cc-note">عرض PowerPoint للإدارة بإنجازات أي فترة تحددها، بتصميم المركز.</span><div class="btn-row">' + App.admDeck.openBtn() + "</div></div>" + (plans().length ? '<div class="ar-period"><span class="cc-note">تقرير ختامي يجمع المرحلة كلها: الأرقام والتطور الشهري والإنجازات والخطة والمعيقات.</span><div class="btn-row">' + btn("final", "📘 التقرير الختامي للمرحلة") + (App.admInsight ? App.admInsight.vsBtn() : "") + "</div></div>" : "");

  /* ===== الأحداث ===== */
  let timer = null;
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-px]"); if (!b) return;
    const a = b.dataset.px, i = +b.dataset.i, id = b.dataset.id, m = model(), again = (k) => { const x = model(); if (x) { if (k) x[k] = true; App.admDay.refresh(); } };
    if (a === "site") return addSite([siteCache[i]].filter(Boolean));
    if (a === "site-all") return addSite(siteCache.filter((x) => !x.ask));
    if (a === "mic") return mic();
    if (a === "solve") { App.coord.setIssue(id, "status", "solved"); const x = issues().find((y) => y.id === id), day = m && m.date; if (x && day && day < x.solvedAt && day >= x.date) { x.solvedAt = day; App.store.save(); } return again("moreI"); }
    if (a === "raise") { App.coord.setIssue(id, "status", "raised"); return again("moreI"); }
    if (a === "iss-day") { const x = issues().find((y) => y.id === id); if (x && m) { m.block = lines(m.block).filter((l) => !NONE.test(l)).map((l) => "- " + l).concat("- " + noDot(x.text) + ".").join(NL); App.ui.toast("أُضيف إلى معيقات اليوم، ويظهر في التقرير عند إنشائه"); } return again("moreI"); }
    if (a === "reg") { const x = candCache[i]; if (x) App.coord.addIssue(x.t, "", "", x.days[0]); return again("moreI"); }
    if (a === "reg-no") { const h = core().HDR(), x = candCache[i]; if (x) { (h.issueNo = h.issueNo || []).push(x.t); if (h.issueNo.length > 60) h.issueNo.shift(); core().save(); } return again("moreI"); }
    if (a === "plan-done" || a === "plan-late") { const x = planCache[i]; if (x) { App.planTrack.setInfo(x.plan, x.name, "s", a === "plan-done" ? "done" : "late"); App.store.save(); } return Q().redraw(); }
    if (a === "plan-add") return planAdd();
    if (a === "off-add") return offAdd();
    if (a === "photos") return openPhotos(b.dataset.k);
    if (a === "ph-close") { PH = null; return drawPhotos(); }
    if (a === "ph-add" && PH) { const p = PH.pool[i], key = PH.key, l = photos(key); if (!p || l.length >= MAXP || l.some((x) => x.o === p.o)) return; b.disabled = true; return shrink(p.src).then((x) => addPhoto(key, x, p.cap, p.o)).then(() => photosChanged(key), (x) => App.ui.toast(x.message)); }
    if ((a === "ph-del" || a === "ph-up") && PH) return photoMove(a, i);
    if (a === "brief") return openBrief(b.dataset.kind, b.dataset.at);
    if (a === "final") return openFinal(id);
    if (!D) return;
    if (a === "doc-close") { D = null; return drawDoc(); }
    if (a === "doc-auto") { setSec(i); if (D.type === "final") App.store.save(); return drawDoc(); }
    if (a === "doc-copy") return App.ui.copyText(briefText(D.x)).then(() => App.ui.toast("نُسخ الملخص: الصقه في واتساب"));
    if (a === "doc-pdf" || a === "doc-word") { b.disabled = true; Promise.resolve(saveDoc(a.slice(4))).finally(() => { b.disabled = false; }); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset || {};
    if (t.id === "ar-ph-file") { const f = [...t.files]; t.value = ""; return addFiles(f); }
    if (t.id === "ar-doc-plan") return openFinal(t.value);
    if (d.pxCap !== undefined && PH) { const l = photos(PH.key); if (l[+d.pxCap]) { setPhotos(PH.key, l.map((p, i) => (i === +d.pxCap ? Object.assign({}, p, { cap: flat(t.value) }) : p))); core().repaint(); } return; }
    if (d.pxI === "date") { const x = issues().find((y) => y.id === d.id), m = model(); if (x && t.value && t.value <= App.ui.todayISO()) App.coord.setIssue(d.id, "date", t.value); else App.ui.toast("اختر تاريخ بداية المعيق، ولا يكون بعد اليوم"); if (m) { m.moreI = true; App.admDay.refresh(); } return; }
    if (d.pxI) return App.coord.setIssue(d.id, d.pxI, flat(t.value));
    if (d.pxR !== undefined) { const x = planCache[+d.pxR]; if (x) { x.note = flat(t.value); App.planTrack.setInfo(x.plan, x.name, "note", x.note); App.store.save(); } return; }
    if (d.pxS !== undefined && D && D.type === "final") App.store.save();
  });
  document.addEventListener("input", (e) => {
    const d = e.target.dataset || {}; if (d.pxS === undefined || !D) return; const s = setSec(+d.pxS, e.target.value), r = document.querySelector('#ar-doc [data-px="doc-auto"][data-i="' + d.pxS + '"]'); if (r) r.hidden = !changed(s);
    clearTimeout(timer); timer = setTimeout(paintDoc, 400);
  });

  App.admPlus = { fromSite, siteHtml, micHtml, candidates, sameIssue, lasted, issueLine, intoReport, offLines, isOffLine, offHtml, issuesHtml, planOf, planLines, planHtml, photos, setPhotos, loadPhoto, photoNodes, photosReady, photoWord, brief, briefBlocks, briefText, openBrief, finalOf, finalBlocks, finalWord, openFinal, buttons, stageRow, u: { cnt, days, spanOf }, trend, chart, _addFiles: addFiles, _openPhotos: openPhotos, _sendAll: sendAll };
})();
