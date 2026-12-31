/* الزيارات الميدانية للخريجين ومتابعتها: قائمة المتابعة، تخطيط الزيارة، سجل الزيارات ونتيجتها، كشف الفريق على الترويسة،
   وملخص بالأعداد يدخل تقارير الإنجاز. كل خريج قيد مستقل في قسم visits. الأسماء من الشهادات المحفوظة أو من ملف المستخدم. الصفحة للمدير. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const list = () => { const s = App.store.get(); return (s.visits = Array.isArray(s.visits) ? s.visits : []); };
  const uid = () => "v-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const norm = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, "");
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  /* اسم الطالب في الشهادات يأتي ملصوقاً برقم هويته: يُفصل الرقم، ولا يُحفظ في المتابعة ولا يُطبع */
  const person = (s) => { const x = String(s || "").replace(/[\u200E\u200F]/g, ""); return { name: clean(x.replace(/\d{6,}/g, "")), id: (x.match(/\d{9}/) || [""])[0] }; };
  /* الجوال بصيغة 05xxxxxxxx: يُحذف مفتاح الدولة ويُعاد الصفر الناقص؛ وما لا يصلح يبقى كما كُتب */
  const phone = (v) => { const d = String(v == null ? "" : v).replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/\D/g, "").replace(/^0+/, "").replace(/^97[02]0?/, ""); return /^5\d{8}$/.test(d) ? "0" + d : clean(v); };
  const goodPhone = (v) => /^05\d{8}$/.test(String(v || ""));
  const dmy = (d) => String(d || "").split("-").reverse().join("/");
  const STAGE = { 1: "الأولى", 2: "الثانية", 3: "الثالثة" };
  const RESULTS = ["تمت الزيارة", "لم يوجد", "تعذّر الوصول", "اعتذر", "مؤجلة"];
  const WORK = ["مشروع خاص", "يعمل لدى جهة", "لا يعمل", "مشروع متوقف"];
  const WORKING = [WORK[0], WORK[1]];
  const NEEDS = ["أدوات ومعدات", "مواد خام", "تسويق", "تمويل", "تدريب إضافي"];
  const STATUS = { none: "لم تُخطَّط", planned: "مخطط لها", late: "فات موعدها", done: "تمت", called: "اتصال فقط" };
  /* المتابعة نوعان: زيارة (الأصل) واتصال هاتفي kind="call" */
  const CALLS = ["تم الاتصال", "لم يرد", "الرقم خاطئ", "اعتذر"];
  const isCall = (v) => v.kind === "call";
  const isDone = (v) => v.result === (isCall(v) ? CALLS[0] : RESULTS[0]);
  const st = { q: "", track: "", stage: "", status: "", open: "", sel: new Set(), shown: 100, date: "", team: "", from: "", to: "", gov: "", keep: false, n: 60, onlyAddr: true, start: "", per: 8, off: "5", tourTeam: "", tourOpen: false, gStart: "", gDays: 5, gPer: 8, gOff: "56", gTeams: "", gGov: "", gTrack: "", gLate: true, gDue: true, gNone: true, gCalled: false, gSel: false, draft: null, day: "", dayTeam: "", tab: "", calls: null };
  const today = () => App.ui.todayISO();

  const log = (p) => (p.log || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const lastDone = (p) => log(p).filter(isDone).pop() || null;
  const visited = (p) => (p.log || []).some((v) => isDone(v) && !isCall(v));
  const statusOf = (p) => (p.plan ? (p.plan < today() ? "late" : "planned") : visited(p) ? "done" : lastDone(p) ? "called" : "none");
  const workOf = (p) => { const v = log(p).filter((x) => isDone(x) && x.work).pop(); return v ? v.work : ""; };

  /* المتابعة بعد 3 و6 أشهر من أول زيارة أو اتصال تم. تُعدّ الزيارة متابعةً إن وقعت قبل موعدها بأسبوعين على الأكثر */
  const MARKS = [3, 6], EARLY = 14;
  const shift = (d, months, days) => { const x = new Date(d + "T12:00:00"), day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + months); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()) - (days || 0)); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  function followUps(p) {
    const done = log(p).filter(isDone); if (!done.length) return [];
    const first = done[0];
    return MARKS.map((m, i) => {
      const due = shift(first.date, m), from = shift(first.date, m, EARLY), until = MARKS[i + 1] ? shift(first.date, MARKS[i + 1], EARLY) : "9999-12-31";
      return { m, due, from, until, visit: done.find((v) => v !== first && v.date >= from && v.date < until) || null };
    });
  }
  /* المتابعة المستحقة الآن (إن وُجدت) */
  const dueNow = (p) => followUps(p).find((f) => !f.visit && today() >= f.from && today() < f.until) || null;
  const followStats = (rows) => MARKS.map((m, i) => {
    const got = rows.map((p) => followUps(p)[i]).filter((f) => f && f.visit), known = got.filter((f) => f.visit.work), working = known.filter((f) => WORKING.includes(f.visit.work));
    return { m, done: got.length, due: rows.filter((p) => (dueNow(p) || {}).m === m).length, known: known.length, working: working.length, rate: known.length ? Math.round((working.length / known.length) * 100) : null };
  });
  function alerts() {
    return followStats(list()).filter((f) => f.due).map((f) => ({ tone: "warn", title: f.due + " خريجاً حان موعد متابعتهم بعد " + f.m + " أشهر", sub: "صفحة الزيارات الميدانية ← التصفية «متابعة " + f.m + " أشهر»، بزيارة أو اتصال" })).concat(App.visitsMore ? App.visitsMore.alerts() : []);
  }

  function summary(rows) {
    const done = rows.filter(lastDone), known = done.filter(workOf), working = known.filter((p) => WORKING.includes(workOf(p)));
    const needs = {}; NEEDS.forEach((n) => { needs[n] = done.filter((p) => (lastDone(p).needs || []).includes(n)).length; });
    const seen = rows.filter(visited).length;
    return { total: rows.length, done: seen, reached: done.length, called: done.length - seen, planned: rows.filter((p) => p.plan).length, late: rows.filter((p) => statusOf(p) === "late").length,
      known: known.length, working: working.length, rate: known.length ? Math.round((working.length / known.length) * 100) : null, needs };
  }

  /* ===== إضافة الأسماء ===== */
  /* الخريجون من الشهادات المحفوظة (شهادة سارية لكل طالب)، وجوالهم من كشف الطلبة */
  function graduates() {
    const c = App.store.get().certCache, rows = ((c && c.rows) || []).filter((r) => !r.status || /سار/.test(r.status));
    return App.certificates && App.certificates._one ? App.certificates._one(rows) : rows;
  }
  function phones() {
    const ids = new Map(), names = new Map();
    (App.store.get().roster || []).forEach((r) => { const v = r.values || r, p = clean(v["الجوال_1"]), k = norm(v["اسم_الطالب"]), id = String(v["رقم_الهوية"] || "").replace(/\D/g, ""); if (!p) return; if (id) ids.set(id, p); if (k) names.set(k, p); });
    return (g) => ids.get(g.id) || names.get(norm(g.name)) || "";
  }
  /* يضيف الجديد فقط (بالاسم والمسار)، ويملأ الخانات الفارغة للموجود دون استبدال */
  function merge(records) {
    const have = new Map(list().map((p) => [norm(p.name) + "|" + norm(p.track), p]));
    let added = 0, filled = 0;
    records.forEach((r) => {
      const name = person(r.name).name; if (!name) return;
      const key = norm(name) + "|" + norm(r.track);
      let p = have.get(key);
      if (!p) { p = { id: uid(), name, track: clean(r.track), stage: String(r.stage || ""), phone1: "", phone2: "", address: "", plan: "", team: "", log: [], createdAt: new Date().toISOString() }; list().push(p); have.set(key, p); added++; }
      else if (["phone1", "phone2", "address"].some((k) => r[k] && !p[k])) filled++;
      ["phone1", "phone2", "address"].forEach((k) => { if (r[k] && !p[k]) p[k] = k === "address" ? clean(r[k]) : phone(r[k]); });
    });
    return { added, filled };
  }
  /* إكمال الجوالات من ملف Excel (مثل كشف رسائل SMS): المطابقة برقم الهوية من الشهادات، ثم بالاسم إن لم يتكرر.
     يملأ الفارغ ويصحّح غير الصالح فقط، ولا يضيف أسماء ولا يستبدل جوالاً صحيحاً */
  function fillPhones(sheets) {
    const ids = new Map(), names = new Map(), certIds = new Map(); let read = 0;
    const cell = (v) => { const x = clean(v); return /^[-—_.0]*$|^(لا يوجد|غير محدد)$/.test(x) ? "" : x; };
    const add = (map, k, e) => { const o = map.get(k); if (!o) map.set(k, Object.assign({}, e)); else Object.keys(e).forEach((f) => { if (e[f] && !o[f]) o[f] = e[f]; }); };
    sheets.forEach((sh) => {
      const H = sh.heads.map(clean), col = (re) => H.findIndex((x) => re.test(x));
      const iId = col(/^رقم الهوية/), iName = col(/^(الاسم|اسم الطالب|اسم الخريج)/), i1 = col(/^(رقم )?الجوال( ?1)?$/), i2 = col(/^(رقم )?الجوال ?2$/);
      const iGov = col(/^المحافظة$/), iArea = col(/^(التجمع السكاني|المنطقة)$/), iAddr = [/^العنوان( الحالي| بالتفصيل)?$/, /^عنوان المتقدم$/].map(col).find((i) => i >= 0);
      if ((i1 < 0 && i2 < 0 && iGov < 0 && iArea < 0 && iAddr === undefined) || (iId < 0 && iName < 0)) return;
      sh.rows.forEach((r) => {
        const e = { p1: i1 >= 0 ? phone(cell(r[i1])) : "", p2: i2 >= 0 ? phone(cell(r[i2])) : "", gov: iGov >= 0 ? cell(r[iGov]) : "", area: iArea >= 0 ? cell(r[iArea]) : "", address: iAddr === undefined ? "" : cell(r[iAddr]) }, id = iId >= 0 ? String(r[iId] || "").replace(/\D/g, "") : "", k = iName >= 0 ? norm(person(r[iName]).name) : "";
        if (!Object.values(e).some(Boolean)) return;
        read++; if (id) add(ids, id, e);
        if (k) { const o = names.get(k); if (o && (o.id !== id || (!id && o.p1 !== e.p1))) names.set(k, { id: "؟" }); else add(names, k, Object.assign({ id }, e)); }   // اسم لأكثر من شخص: لا يُعتمد
      });
    });
    const cache = App.store.get().certCache;
    ((cache && cache.rows) || []).forEach((g) => { const w = person(g.student); if (w.id) certIds.set(norm(w.name) + "|" + norm(g.track), w.id); });
    let filled = 0, fixed = 0, places = 0;
    list().forEach((p) => {
      const e = ids.get(certIds.get(norm(p.name) + "|" + norm(p.track))) || names.get(norm(p.name)) || {}, was = p.phone1 || "", hasAddr0 = hasAddr(p);
      p.phone1 = phone(was);
      if (!goodPhone(p.phone1) && e.p1 && (!p.phone1 || goodPhone(e.p1))) p.phone1 = e.p1;
      if (!p.phone2 && goodPhone(e.p2) && e.p2 !== p.phone1) p.phone2 = e.p2;
      if (!p.gov && !p.area) { p.gov = e.gov || ""; p.area = e.area || ""; } else if (!p.area && e.gov === p.gov) p.area = e.area || "";
      if (!p.address && e.address) p.address = e.address;
      if (!hasAddr0 && hasAddr(p)) places++;
      if (!was && p.phone1) filled++; else if (was !== p.phone1) fixed++;
    });
    return { read, filled, fixed, places, noPlace: list().filter((p) => !hasAddr(p)).length, left: list().filter((p) => !p.phone1).length };
  }
  async function importPhones(files) {
    try {
      let sheets = []; for (const f of [].concat(files)) sheets = sheets.concat((await App.centerXl.readWorkbook(f)).sheets);
      const r = fillPhones(sheets);
      if (!r.read) throw new Error("لا بيانات في الملف (المطلوب «رقم الهوية» أو «الاسم» مع أحد الأعمدة: رقم الجوال، المحافظة، التجمع السكاني، العنوان)");
      App.store.save(); render();
      App.ui.toast("اكتمل " + r.filled + " جوالاً · صُحّح " + r.fixed + " · عناوين جديدة " + r.places + " · بقي بلا جوال " + r.left + " وبلا عنوان " + r.noPlace);
    } catch (e) { console.error(e); App.ui.toast("تعذّر الاستيراد: " + e.message); }
  }
  function addGraduates(track, stage) {
    const ph = phones();
    const recs = graduates().filter((g) => (!track || g.track === track) && (!stage || String(g.stage) === stage)).map((g) => { const who = person(g.student); return { name: who.name, track: g.track, stage: g.stage, phone1: ph(who) }; });
    const r = merge(recs);
    if (r.added || r.filled) App.store.save();
    return Object.assign({ found: recs.length }, r);
  }
  /* ملف Word بجدول الكشف نفسه: م، اسم المسار، الاسم رباعي، رقم الجوال 1، رقم الجوال 2، العنوان */
  function readTables(xml) {
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const doc = new DOMParser().parseFromString(xml, "application/xml"), out = [];
    [...doc.getElementsByTagNameNS(W, "tbl")].forEach((tbl) => {
      const rows = [...tbl.getElementsByTagNameNS(W, "tr")].map((tr) => [...tr.getElementsByTagNameNS(W, "tc")].map((tc) => clean([...tc.getElementsByTagNameNS(W, "t")].map((t) => t.textContent).join(""))));
      const h = rows[0] || [], col = (re) => h.findIndex((x) => re.test(x));
      const iName = col(/الاسم|اسم الطالب|اسم الخريج/) , iTrack = col(/المسار/), i1 = col(/الجوال\s*1|^رقم الجوال$|الجوال$/), i2 = col(/الجوال\s*2/), iAddr = col(/العنوان/), iStage = col(/المرحلة/);
      if (iName < 0 || iAddr < 0) return;
      let track = "";
      rows.slice(1).forEach((r) => {
        if (iTrack >= 0 && r[iTrack]) track = r[iTrack];
        if (r[iName]) out.push({ name: r[iName], track, stage: iStage >= 0 ? r[iStage] : "", phone1: i1 >= 0 ? r[i1] : "", phone2: i2 >= 0 ? r[i2] : "", address: r[iAddr] });
      });
    });
    return out;
  }
  async function importFile(file) {
    try {
      if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
      const z = await window.JSZip.loadAsync(await file.arrayBuffer()), f = z.file("word/document.xml");
      if (!f) throw new Error("ليس ملف Word ‏(docx)");
      const recs = readTables(await f.async("string"));
      if (!recs.length) throw new Error("لا أسماء في الملف (المطلوب جدول فيه «الاسم» و«العنوان»، وصفوفه معبّأة)");
      const r = merge(recs); App.store.save(); render();
      App.ui.toast("أُضيف " + r.added + " · اكتملت بيانات " + r.filled);
    } catch (e) { console.error(e); App.ui.toast("تعذّر الاستيراد: " + e.message); }
  }

  /* ===== العيّنة والجولات ===== */
  const hasAddr = (p) => !!(p.address || p.area);
  const place = (p) => [p.gov, p.area, p.address].filter((x, i, all) => x && !all.some((y, j) => j > i && y && norm(y).includes(norm(x)))).join(" - ");
  const byPlace = (rows) => rows.slice().sort((a, b) => ["gov", "area", "address", "name"].reduce((r, k) => r || (!a[k] - !b[k]) || String(a[k] || "").localeCompare(String(b[k] || ""), "ar"), 0));
  /* عيّنة عشوائية بنسبة كل مسار ومرحلة ممن لم يُزاروا ولم يُحدَّد لهم موعد (الباقي الأكبر عند الكسور) */
  function sample(rows, n, onlyAddr) {
    const pool = rows.filter((p) => /none|called/.test(statusOf(p)) && (!onlyAddr || hasAddr(p))), groups = new Map();
    pool.forEach((p) => { const k = p.track + "|" + p.stage; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
    n = Math.min(Math.max(0, Math.floor(n) || 0), pool.length);
    const parts = [...groups.values()].map((g) => { const x = (g.length * n) / pool.length; return { g, take: Math.floor(x), rest: x - Math.floor(x) }; });
    let left = n - parts.reduce((a, x) => a + x.take, 0);
    parts.slice().sort((a, b) => b.rest - a.rest).forEach((x) => { if (left > 0) { x.take++; left--; } });
    return parts.reduce((out, x) => {
      const g = x.g.slice(); for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; }
      return out.concat(g.slice(0, x.take));
    }, []);
  }
  const dayName = (d) => new Date(d + "T12:00:00").toLocaleDateString("ar", { weekday: "long" });
  /* المتجاورون في اليوم نفسه: يمتلئ اليوم بالعدد، أو يبدأ يوم جديد عند تغيّر المحافظة إن كان نصفه قد امتلأ */
  function planTours(rows, o) {
    const per = Math.max(1, Math.floor(o.per) || 8), off = String(o.off || "").split("").map(Number), days = [];
    let d = o.start, cur = null, gov = null;
    const next = () => { while (off.includes(new Date(d + "T12:00:00").getDay()) || holidayOf(d)) d = shift(d, 0, -1); cur = { date: d, people: [] }; days.push(cur); d = shift(d, 0, -1); };
    byPlace(rows).forEach((p) => {
      if (!cur || cur.people.length >= per || (gov !== (p.gov || "") && cur.people.length * 2 >= per)) next();
      gov = p.gov || ""; cur.people.push(p); p.plan = cur.date; if (o.team) p.team = o.team;
    });
    return days;
  }
  function tours() {
    const m = new Map(); list().forEach((p) => { if (p.plan) { const k = p.plan + "|" + (p.team || ""); if (!m.has(k)) m.set(k, []); m.get(k).push(p); } });
    return [...m].sort((a, b) => a[0].localeCompare(b[0], "ar")).map(([k, people]) => tourOf(k.slice(0, 10), k.slice(11), people));
  }
  const uniq = (a) => [...new Set(a)];
  const tourOf = (date, team, people) => ({ date, team, people: byPlace(people), places: uniq(people.map((p) => p.area || p.gov || "بلا عنوان")), govs: uniq(people.map((p) => p.gov || "بلا محافظة")) });

  /* ===== مولّد خطة الجولات =====
     يختار المستحقين بالأولوية (فات موعدها، ثم المتابعة المستحقة، ثم من لم يُزَر، ثم من اتُّصل به فقط)، ويوزّع المتجاورين على الفرق والأيام.
     النتيجة مسودة يراجعها المستخدم؛ لا يُحفظ موعد قبل الاعتماد، ولا يُمسّ موعد قادم محفوظ. */
  const holidayOf = (d) => !!((App.staffAtt && App.staffAtt.get(d)) || {}).holiday;
  const refused = (p) => (log(p).pop() || {}).result === "اعتذر";
  const teamsOf = (t) => { const a = uniq(String(t || "").split(/[،,\n]/).map(clean).filter(Boolean)); return a.length ? a : ["الفريق الأول"]; };
  const rankOf = (p, o) => { const s = statusOf(p); return s === "late" ? (o.late ? 0 : -1) : s === "planned" ? -1 : dueNow(p) ? (o.due ? 1 : -1) : s === "none" ? (o.none ? 2 : -1) : s === "called" ? (o.called ? 3 : -1) : -1; };
  function makePlan(rows, o) {
    const per = Math.max(1, Math.floor(o.per) || 8), nDays = Math.min(120, Math.max(1, Math.floor(o.days) || 5)), teams = teamsOf(o.teams), off = String(o.off || "").split("").filter(Boolean).map(Number);
    const wanted = rows.filter((p) => rankOf(p, o) >= 0), out = { groups: [], refused: wanted.filter(refused).length, noAddr: wanted.filter((p) => !refused(p) && !hasAddr(p)).length, holidays: [], per, teams: teams.length };
    const pool = wanted.filter((p) => !refused(p) && hasAddr(p)), busy = new Set(tours().map((t) => t.date + "|" + t.team)), slots = [];
    for (let d = o.start, n = 0, guard = 0; n < nDays && guard < 400; d = shift(d, 0, -1), guard++) {
      if (off.includes(new Date(d + "T12:00:00").getDay())) continue;
      if (holidayOf(d)) { out.holidays.push(d); continue; }
      n++; teams.forEach((team) => { if (!busy.has(d + "|" + team)) slots.push({ date: d, team }); });
    }
    /* كل جولة محافظة واحدة: تبدأ بالمستعجلين فيها، ثم جيرانهم في المناطق نفسها، ثم المنطقة الأكثر عدداً */
    const key = (p) => (p.gov || "") + "|" + (p.area || p.address), size = new Map(), govs = new Map(), parts = [];
    pool.map((p) => ({ p, k: key(p), r: rankOf(p, o) })).forEach((x) => { size.set(x.k, (size.get(x.k) || 0) + 1); const g = x.p.gov || ""; if (!govs.has(g)) govs.set(g, []); govs.get(g).push(x); });
    govs.forEach((rest) => {
      rest.sort((x, y) => Math.min(x.r, 2) - Math.min(y.r, 2) || size.get(y.k) - size.get(x.k) || x.k.localeCompare(y.k, "ar") || x.r - y.r || x.p.name.localeCompare(y.p.name, "ar"));
      while (rest.length) {
        const g = [], near = new Set();
        while (g.length < per && rest.length) { let i = 0; if (rest[0].r > 1) i = Math.max(0, rest.findIndex((x) => near.has(x.k))); const x = rest.splice(i, 1)[0]; near.add(x.k); g.push(x); }
        parts.push(g);
      }
    });
    /* عند ضيق الأيام تُقدَّم الجولات الأكثر استعجالاً ثم الأكثر عدداً */
    const urgent = (g) => g.filter((x) => x.r < 2).length;
    parts.sort((x, y) => urgent(y) - urgent(x) || y.length - x.length);
    parts.slice(0, slots.length).forEach((g, i) => out.groups.push({ date: slots[i].date, team: slots[i].team, ids: g.map((x) => x.p.id) }));
    out.total = out.groups.reduce((n, g) => n + g.ids.length, 0); out.left = pool.length - out.total; out.more = Math.ceil(Math.max(0, parts.length - slots.length) / teams.length);
    return out;
  }
  const draftTours = () => { const by = new Map(list().map((p) => [p.id, p])); return ((st.draft || {}).groups || []).map((g) => tourOf(g.date, g.team, g.ids.map((id) => by.get(id)).filter(Boolean))); };
  /* يحفظ المسودة: من صار له موعد قادم منذ التوليد لا يتغيّر موعده */
  function approvePlan() {
    let n = 0, skip = 0; const td = today();
    draftTours().forEach((t) => t.people.forEach((p) => { if (p.plan && p.plan >= td) { skip++; return; } p.plan = t.date; p.team = t.team; n++; }));
    st.draft = null; App.store.save(); return { n, skip };
  }
  /* جدول الخطة للإدارة: أعداد ومناطق بلا أسماء */
  function planBlocks(days) {
    const teams = uniq(days.map((t) => t.team).filter(Boolean)), dates = uniq(days.map((t) => t.date)), n = days.reduce((a, t) => a + t.people.length, 0);
    return [{ kind: "title", text: "خطة الجولات الميدانية لزيارة الخريجين" }, { kind: "bold", text: "الفترة: من " + dmy(dates[0]) + " إلى " + dmy(dates[dates.length - 1]) + "     أيام العمل: " + dates.length + "     الفرق: " + (teams.length || 1) + "     الزيارات: " + n },
      { kind: "table", headers: ["م", "اليوم", "التاريخ", "الفريق", "المحافظة", "المناطق", "الزيارات"], widths: [0.05, 0.11, 0.13, 0.17, 0.15, 0.29, 0.1], align: ["center", "center", "center", "left", "left", "left", "center"],
        rows: days.map((t, i) => [String(i + 1), dayName(t.date), dmy(t.date), t.team || "—", t.govs.join("، "), t.places.join("، "), String(t.people.length)]).concat([["", "الإجمالي", "", "", "", "", String(n)]]) },
      { kind: "signature", lines: ["منسق المشروع", ""] }];
  }
  const tourBlocks = (days) => days.reduce((out, t, i) => out.concat(i ? [{ kind: "pagebreak" }] : [], sheetBlocks(t.people, t.date, t.team, true)), []);

  /* رسالة الموعد: يعدّلها المستخدم ويرسلها بنفسه */
  const MSG = "السلام عليكم {الاسم}،\nمعكم مركز مسارات التمكين. نود زيارتكم يوم {اليوم} {التاريخ} لمتابعتكم بعد التدريب.\nإن لم يناسبكم الموعد فنرجو إبلاغنا.";
  const message = (p, date) => String(App.store.get().visitMsg || MSG).split("{الاسم}").join(p.name).split("{اليوم}").join(date ? dayName(date) : "").split("{التاريخ}").join(dmy(date));
  async function smsExcel(t) {
    const ok = t.people.filter((p) => goodPhone(p.phone1)), wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("الرسائل", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["الاسم", "رقم الجوال", "نص الرسالة"]); ok.forEach((p) => ws.addRow([p.name, p.phone1, message(p, t.date)]));
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = [32, 14, 90][i]; });
    App.ui.download(App.docRender.cleanFileName("رسائل الزيارات " + t.date + (t.team ? " " + t.team : "")) + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    if (ok.length < t.people.length) App.ui.toast("بلا رسالة لعدم صلاحية الجوال: " + (t.people.length - ok.length));
  }
  function record(p, v) {
    p.log = (p.log || []).concat(Object.assign({ id: uid() }, v));
    if (p.plan && !isCall(v) && v.date >= p.plan && v.result !== "مؤجلة") p.plan = "";   // نُفّذ الموعد
  }
  function saveVisit(p, v) { record(p, v); App.store.save(); }

  /* ===== المستندات ===== */
  const byTrack = (rows) => { const m = new Map(); rows.forEach((p) => { const k = p.track || "بلا مسار"; if (!m.has(k)) m.set(k, []); m.get(k).push(p); }); return [...m].sort((a, b) => a[0].localeCompare(b[0], "ar")); };
  const sortRows = (rows) => rows.slice().sort((a, b) => (a.track || "").localeCompare(b.track || "", "ar") || (a.address || "").localeCompare(b.address || "", "ar") || a.name.localeCompare(b.name, "ar"));
  /* كشف الفريق: أعمدة كشف المستخدم، ثم نتيجة الزيارة والتوقيع. مرتّب بالمسار ثم العنوان */
  function sheetBlocks(rows, date, team, near) {
    const out = [{ kind: "title", text: "كشف خريجي المرحلة الأولى + المرحلة الثانية للزيارات الميدانية" }];
    const meta = [date ? "تاريخ الزيارة: " + dmy(date) : "", team ? "فريق الزيارة: " + team : ""].filter(Boolean).join("     ");
    if (meta) out.push({ kind: "bold", text: meta });
    out.push({ kind: "table", headers: ["م", "اسم المسار", "الاسم رباعي", "رقم الجوال 1", "رقم الجوال 2", "العنوان بالتفصيل", "نتيجة الزيارة", "التوقيع"],
      widths: [0.04, 0.11, 0.2, 0.11, 0.11, 0.19, 0.13, 0.11], widthPt: 560, sizePt: 9, rowHeightTw: 560, align: ["center", "left", "left", "center", "center", "left", "left", "center"],
      rows: (near ? byPlace(rows) : sortRows(rows)).map((p, i) => [String(i + 1), p.track, p.name, p.phone1, p.phone2, place(p), "", ""]) });
    return out;
  }
  /* التقرير: أعداد فقط بلا أسماء */
  function reportBlocks(rows, from, to) {
    const s = summary(rows), visits = inRange(from, to), period = from || to ? " (" + (from ? "من " + dmy(from) : "") + (to ? " إلى " + dmy(to) : "") + ")" : "";
    const line = (name, l) => { const x = summary(l); return [name, String(x.total), String(x.done), String(x.called), String(x.working), x.rate === null ? "—" : x.rate + "%"]; };
    return [{ kind: "title", text: "تقرير متابعة الخريجين والزيارات الميدانية" + period },
      { kind: "table", headers: ["المسار", "في المتابعة", "تمت زيارتهم", "اتصال فقط", "يعملون", "نسبة العمل"], widths: [0.32, 0.14, 0.15, 0.13, 0.12, 0.14], align: ["left", "center", "center", "center", "center", "center"],
        rows: byTrack(rows).map(([k, l]) => line(k, l)).concat([line("الإجمالي", rows)]) },
      { kind: "title", text: "استمرارية العمل (بعد أول زيارة أو اتصال)", sizePt: 13 },
      { kind: "table", headers: ["المتابعة", "تمت", "مستحقة الآن", "ما زالوا يعملون", "نسبة الاستمرار"], widths: [0.28, 0.14, 0.18, 0.22, 0.18], align: ["left", "center", "center", "center", "center"],
        rows: followStats(rows).map((f) => ["بعد " + f.m + " أشهر", String(f.done), String(f.due), String(f.working), f.rate === null ? "—" : f.rate + "%"]) },
      { kind: "title", text: "حالة العمل لمن تابعناهم", sizePt: 13 },
      { kind: "table", headers: ["الحالة", "العدد"], widths: [0.6, 0.4], align: ["left", "center"], rows: WORK.map((w) => [w, String(rows.filter((p) => workOf(p) === w).length)]) },
      { kind: "title", text: "الاحتياجات المرصودة", sizePt: 13 },
      App.visitsMore.caseTable(rows),
    ].concat(App.visitsMore.surveyBlocks(rows, from, to), [
      { kind: "para", text: (from || to ? "الزيارات المنفذة خلال الفترة: " : "مجموع الزيارات المنفذة: ") + visits.filter((v) => !isCall(v)).length + "، والاتصالات: " + visits.filter(isCall).length + ". نسبة العمل محسوبة ممن سُجّلت حالة عملهم." },
      { kind: "signature", lines: ["منسق المشروع", ""] }]);
  }
  async function output(blocks, name, how) {
    name = App.docRender.cleanFileName(name);
    if (how === "pdf") return App.docRender.exportPdf(blocks, name);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (x) { /* يُحمَّل عند الحاجة */ }
    return App.docRender.exportWord(blocks, name);
  }
  async function excel(rows) {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("المتابعة", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["م", "اسم المسار", "الاسم رباعي", "المرحلة", "رقم الجوال 1", "رقم الجوال 2", "المحافظة", "التجمع السكاني", "العنوان بالتفصيل", "حالة الزيارة", "موعد الزيارة", "آخر زيارة", "حالة العمل", "الدخل الشهري", "الاحتياجات", "ملاحظات"]);
    sortRows(rows).forEach((p, i) => { const v = lastDone(p) || {}; ws.addRow([i + 1, p.track, p.name, STAGE[p.stage] || p.stage, p.phone1, p.phone2, p.gov || "", p.area || "", p.address, STATUS[statusOf(p)], dmy(p.plan), dmy(v.date), workOf(p), v.income || "", (v.needs || []).join("، "), v.note || ""]); });
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = [5, 18, 30, 9, 14, 14, 14, 20, 34, 12, 13, 13, 15, 12, 24, 34][i]; });
    App.ui.download("متابعة الخريجين - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  /* ===== في تقارير الإنجاز ===== */
  const inRange = (from, to) => list().reduce((a, p) => a.concat((p.log || []).filter((v) => isDone(v) && (!from || v.date >= from) && (!to || v.date <= to)).map((v) => Object.assign({ p }, v))), []);
  function intoReport(tplId, from, to, out) {
    const all = inRange(from, to), visits = all.filter((v) => !isCall(v)), calls = all.filter(isCall); if (!all.length || !out) return 0;
    const key = tplId === "PR-F01" ? "2:أبرز الإنجازات" : tplId === "PR-F02" ? "1:النتائج والمستفيدون والمناطق" : tplId === "PR-F03" ? "1:المناطق والتغطية والفجوات" : "";
    if (!key) return 0;
    const fields = (out.fields = out.fields || {}), have = String(fields[key] || "");
    if (/الزيارات الميدانية للخريجين:|المتابعة الهاتفية للخريجين:/.test(have)) return 0;
    const people = new Set(visits.map((v) => v.p.id)).size, working = new Set(visits.filter((v) => WORKING.includes(v.work)).map((v) => v.p.id)).size;
    fields[key] = [have, visits.length ? "- الزيارات الميدانية للخريجين: " + visits.length + " زيارة شملت " + people + " من الخريجين" + (working ? "، منهم " + working + " يعملون" : "") : "", calls.length ? "- المتابعة الهاتفية للخريجين: " + calls.length + " اتصالاً شملت " + new Set(calls.map((v) => v.p.id)).size + " من الخريجين" : ""].filter(Boolean).join("\n");
    return all.length;
  }

  /* ===== الواجهة ===== */
  const CHECKS = { sel: "المعلَّمون", shared: "أرقام مشتركة", badphone: "بلا جوال صالح", noaddr: "بلا عنوان" };
  function filtered() {
    const q = norm(st.q), s = st.status, uses = new Map();
    if (s === "shared") list().forEach((p) => { if (p.phone1) uses.set(p.phone1, (uses.get(p.phone1) || 0) + 1); });
    const match = (p) => (s === "sel" ? st.sel.has(p.id) : s === "shared" ? uses.get(p.phone1) > 1 : s === "badphone" ? !goodPhone(p.phone1) : s === "noaddr" ? !hasAddr(p) : /^f\d/.test(s) ? "f" + ((dueNow(p) || {}).m || "") === s : statusOf(p) === s);
    return list().filter((p) => (!q || norm([p.name, p.gov, p.area, p.address, p.phone1, p.phone2].join(" ")).includes(q)) && (!st.track || p.track === st.track) && (!st.stage || p.stage === st.stage) && (!st.gov || p.gov === st.gov) && (!s || match(p)));
  }
  const btn = (a, t, cls, extra) => '<button type="button" class="btn ' + (cls || "secondary small") + '" data-vs="' + a + '"' + (extra || "") + ">" + t + "</button>";
  const opts = (items, sel, all) => (all ? '<option value="">' + all + "</option>" : "") + items.map(([v, t]) => '<option value="' + esc(v) + '"' + (String(sel) === String(v) ? " selected" : "") + ">" + esc(t) + "</option>").join("");
  const lbl = (t, html) => '<label class="field"><span>' + t + "</span>" + html + "</label>";

  function tiles() {
    const s = summary(list());
    return '<div class="vs-tiles">' + [["في المتابعة", s.total], ["تمت زيارتهم", s.done + (s.total ? " (" + Math.round((s.done / s.total) * 100) + "%)" : "")], ["اتصال فقط", s.called], ["مخطط لها", s.planned], ["فات موعدها", s.late], ["نسبة العاملين", s.rate === null ? "—" : s.rate + "%"]].concat(followStats(list()).map((f) => ["متابعة " + f.m + " أشهر مستحقة", f.due]))
      .map(([t, v]) => '<div class="vs-tile"><b>' + v + "</b><span>" + t + "</span></div>").join("") + "</div>";
  }

  function addCard() {
    const g = graduates(), tracks = [...new Set(g.map((x) => x.track).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
    return "<details class=\"card\"" + (list().length ? "" : " open") + '><summary><b>➕ إضافة خريجين إلى المتابعة</b></summary>'
      + (g.length ? '<div class="vs-bar">' + lbl("المسار", '<select id="vs-add-track">' + opts(tracks.map((t) => [t, t]), "", "كل المسارات") + "</select>") + lbl("المرحلة", '<select id="vs-add-stage">' + opts([["1", "الأولى"], ["2", "الثانية"]], "", "الأولى والثانية") + "</select>") + btn("add-grads", "أضف من الخريجين", "small") + "</div>"
        : '<p class="cc-note">لإضافة الخريجين تلقائياً اجلب قائمة الشهادات أولاً من صفحة «شهادات المركز».</p>')
      + '<div class="vs-bar"><label class="btn secondary small">📥 استيراد كشف Word معبّأ<input type="file" id="vs-file" accept=".docx" hidden></label>' + btn("blank", "كشف فارغ Word") + "</div>"
      + '<div class="vs-bar">' + lbl("أو اسم واحد", '<input type="text" id="vs-one-name">') + lbl("المسار", '<input type="text" id="vs-one-track">') + btn("add-one", "أضف") + "</div></details>";
  }

  function profile(p) {
    const inp = (k, t, type) => lbl(t, '<input type="' + (type === "tel" ? 'text" inputmode="tel" dir="ltr' : type || "text") + '" data-vs-p="' + k + '" value="' + esc(p[k]) + '">');
    return '<div class="card" id="vs-profile"><div class="xa-head"><h3>' + esc(p.name) + "</h3>" + '<button type="button" class="btn secondary small" data-vm="file" data-id="' + p.id + '">📁 الملف الكامل</button>' + btn("close", "إغلاق") + '</div><p class="cc-note">' + esc([p.track, p.stage ? "المرحلة " + (STAGE[p.stage] || p.stage) : ""].filter(Boolean).join(" · ")) + "</p>"
      + '<div class="xa-grid">' + inp("phone1", "رقم الجوال 1", "tel") + inp("phone2", "رقم الجوال 2", "tel") + inp("gov", "المحافظة") + inp("area", "التجمع السكاني") + inp("address", "العنوان بالتفصيل") + inp("plan", "موعد الزيارة القادمة", "date") + inp("team", "فريق الزيارة") + "</div>"
      + (followUps(p).length ? '<p class="cc-note">' + followUps(p).map((f) => "متابعة " + f.m + " أشهر: " + (f.visit ? "تمت " + dmy(f.visit.date) : today() >= f.until ? "فاتت" : "موعدها " + dmy(f.due))).join(" · ") + "</p>" : "")
      + "<h4>تسجيل زيارة أو اتصال</h4><div class=\"xa-grid\">" + lbl("النوع", '<select id="vs-v-kind">' + opts([["", "زيارة"], ["call", "اتصال هاتفي"]], "") + "</select>") + lbl("التاريخ", '<input type="date" id="vs-v-date" value="' + today() + '">') + lbl("النتيجة", '<select id="vs-v-result">' + opts(RESULTS.map((r) => [r, r]), RESULTS[0]) + "</select>")
      + lbl("حالة العمل", '<select id="vs-v-work">' + opts(WORK.map((r) => [r, r]), "", "لم تُحدَّد") + "</select>") + lbl("الدخل الشهري التقريبي", '<input type="text" id="vs-v-income" inputmode="numeric">') + lbl("الزائر", '<input type="text" id="vs-v-by" value="' + esc(p.team) + '">') + "</div>" + App.visitsMore.surveyFields()
      + '<div class="vs-needs"><span>الاحتياجات:</span>' + NEEDS.map((n) => '<label class="cc-chk"><input type="checkbox" data-vs-need="' + n + '"> ' + n + "</label>").join("") + "</div>"
      + lbl("ملاحظات الزيارة", '<textarea rows="2" id="vs-v-note"></textarea>') + btn("visit", "حفظ", "small")
      + (log(p).length ? '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>التاريخ</th><th>النوع</th><th>النتيجة</th><th>العمل</th><th>الدخل</th><th>الاحتياجات</th><th>ملاحظات</th><th></th></tr></thead><tbody>'
        + log(p).reverse().map((v) => "<tr><td>" + dmy(v.date) + "</td><td>" + (isCall(v) ? "اتصال" : "زيارة") + "</td><td>" + esc(v.result) + "</td><td>" + esc(v.work) + "</td><td>" + esc(v.income) + "</td><td>" + esc((v.needs || []).join("، ")) + "</td><td>" + esc(v.note) + '</td><td><button type="button" class="conv-link" data-vs="rm-visit" data-v="' + v.id + '" aria-label="حذف الزيارة">✕</button></td></tr>').join("") + "</tbody></table></div>" : "")
      + '<div class="btn-row">' + btn("remove", "إزالة من المتابعة", "danger small") + "</div></div>";
  }

  function genCard() {
    const inp = (k, t, type, extra) => lbl(t, '<input type="' + type + '" data-vs-s="' + k + '" value="' + esc(st[k]) + '"' + (extra || "") + ">"), chk = (k, t) => '<label class="cc-chk"><input type="checkbox" data-vs-s="' + k + '"' + (st[k] ? " checked" : "") + "> " + t + "</label>";
    const vals = (k) => uniq(list().map((p) => p[k]).filter(Boolean)).sort((a, b) => a.localeCompare(b, "ar")).map((x) => [x, x]), D = st.draft, T = draftTours();
    const total = T.reduce((a, t) => a + t.people.length, 0), notes = D ? [D.left ? "بقي " + D.left + " خارج الخطة لضيق الأيام: يلزمهم نحو " + D.more + " يوم عمل إضافي" : "", D.noAddr ? "بلا عنوان فلم يدخلوا: " + D.noAddr : "", D.refused ? "اعتذروا سابقاً فلم يدخلوا: " + D.refused : "", D.holidays.length ? "عطل مسجَّلة تُخطّيت: " + D.holidays.map(dmy).join("، ") : ""].filter(Boolean) : [];
    return '<div id="vs-gen"><h4>⚡ مولّد الخطة</h4><div class="vs-bar">' + inp("gStart", "أول يوم", "date", ' min="' + today() + '"') + inp("gDays", "عدد أيام العمل", "number", ' min="1" max="120"') + inp("gPer", "زيارات الفريق في اليوم", "number", ' min="1"') + lbl("العطلة", '<select data-vs-s="gOff">' + opts([["56", "الجمعة والسبت"], ["5", "الجمعة"], ["", "بلا عطلة"]], st.gOff) + "</select>") + "</div>"
      + '<div class="vs-bar">' + inp("gTeams", "أسماء الفرق (بينها فاصلة)", "text", ' placeholder="فريق أ، فريق ب"') + lbl("المحافظة", '<select data-vs-s="gGov">' + opts(vals("gov"), st.gGov, "كل المحافظات") + "</select>") + lbl("المسار", '<select data-vs-s="gTrack">' + opts(vals("track"), st.gTrack, "كل المسارات") + "</select>") + "</div>"
      + '<div class="vs-needs"><span>من يدخل الخطة:</span>' + chk("gLate", "فات موعد زيارتهم") + chk("gDue", "متابعة مستحقة (3 أو 6 أشهر)") + chk("gNone", "لم يُزاروا") + chk("gCalled", "اتصال فقط") + (st.sel.size ? chk("gSel", "من المعلَّمين فقط (" + st.sel.size + ")") : "") + "</div>"
      + '<div class="btn-row">' + btn("gen", D ? "🔄 أعد التوليد" : "⚡ ولّد خطة مقترحة", "small") + "</div>"
      + (D ? '<div class="vs-draft" id="vs-draft"><h4>الخطة المقترحة: ' + total + " زيارة</h4><p class=\"cc-note\">لم تُحفظ بعد. عدّل التاريخ أو الفريق أو أزل من تريد، ثم اعتمد.</p>" + (notes.length ? "<ul>" + notes.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "")
        + T.map((t, i) => { const c = [["late", "فات موعدهم"], ["due", "متابعة مستحقة"]].map(([k, w]) => [t.people.filter((p) => (k === "late" ? statusOf(p) === "late" : statusOf(p) !== "late" && dueNow(p))).length, w]).filter((x) => x[0]);
          return '<div class="vs-g"><div class="vs-bar">' + lbl(dayName(t.date), '<input type="date" data-vs-g="date" data-i="' + i + '" min="' + today() + '" value="' + t.date + '">') + lbl("الفريق", '<input type="text" data-vs-g="team" data-i="' + i + '" value="' + esc(t.team) + '">') + "<span><b>" + t.people.length + "</b> زيارة · " + esc(t.govs.join("، ")) + "</span>" + btn("g-rm", "أزل الجولة", "", ' data-i="' + i + '"') + "</div>"
            + "<details><summary>" + esc(t.places.slice(0, 5).join("، ") + (t.places.length > 5 ? " +" + (t.places.length - 5) : "")) + (c.length ? " · " + c.map((x) => x[1] + ": " + x[0]).join(" · ") : "") + "</summary>" + t.people.map((p) => '<div class="vs-gp"><span>' + esc(p.name) + "<small>" + esc(place(p)) + "</small></span>" + btn("g-out", "✕", "", ' data-i="' + i + '" data-id="' + p.id + '" aria-label="إزالة ' + esc(p.name) + ' من الخطة"') + "</div>").join("") + "</details></div>"; }).join("")
        + '<div class="btn-row">' + btn("g-ok", "✅ اعتمد الخطة واحفظ المواعيد", "", total ? "" : " disabled") + btn("g-no", "تجاهلها") + "</div></div>" : "") + "</div>";
  }
  function tourCard() {
    const days = tours(), inp = (k, t, type, extra) => lbl(t, '<input type="' + type + '" data-vs-s="' + k + '" value="' + esc(st[k]) + '"' + (extra || "") + ">");
    return '<details class="card" id="vs-tours"' + (st.tourOpen || st.draft ? " open" : "") + "><summary><b>🗺️ العيّنة وخطة الجولات" + (days.length ? " (" + days.length + ")" : "") + "</b></summary>" + genCard()
      + '<details class="vs-manual"><summary>أو تقسيم يدوي: عيّنة عشوائية أو أسماء تعلّمها أنت</summary><h4>1. اختيار العيّنة</h4><div class="vs-bar">' + inp("n", "عدد الخريجين", "number", ' min="1"') + '<label class="cc-chk"><input type="checkbox" data-vs-s="onlyAddr"' + (st.onlyAddr ? " checked" : "") + "> من لهم عنوان فقط</label>" + btn("sample", "اختر عيّنة", "small") + "</div>"
      + '<p class="cc-note">عشوائية بنسبة كل مسار ومرحلة، من المعروضين في الجدول الذين لم يُزاروا ولا موعد لهم. تظهر معلَّمة في الجدول لتعدّلها.</p>'
      + '<h4>2. تقسيم المعلَّمين على الأيام</h4><div class="vs-bar">' + inp("start", "أول يوم", "date") + inp("per", "زيارات اليوم", "number", ' min="1"') + lbl("العطلة", '<select data-vs-s="off">' + opts([["5", "الجمعة"], ["56", "الجمعة والسبت"], ["", "بلا عطلة"]], st.off) + "</select>") + inp("tourTeam", "الفريق", "text") + btn("tour", "وزّع المعلَّمين (" + st.sel.size + ")", "small", st.sel.size ? "" : " disabled") + "</div></details>"
      + (days.length ? '<h4>الجولات المحفوظة</h4><div class="vs-bar"><span>جدول الخطة للإدارة:</span>' + btn("plan-doc", "Word", "", ' data-h="word"') + btn("plan-doc", "PDF", "", ' data-h="pdf"') + '<span>كشوف كل الجولات:</span>' + btn("tours-doc", "Word", "", ' data-h="word"') + btn("tours-doc", "PDF", "", ' data-h="pdf"') + '</div><div class="ar-grid-wrap"><table class="ar-grid" id="vs-days"><thead><tr><th>اليوم</th><th>العدد</th><th>المناطق</th><th>الفريق</th><th></th></tr></thead><tbody>'
        + days.map((t) => { const x = ' data-d="' + t.date + '" data-t="' + esc(t.team) + '"'; return "<tr><td>" + dayName(t.date) + " " + dmy(t.date) + (t.date < today() ? ' <span class="vs-st late">فات</span>' : "") + "</td><td>" + t.people.length + "</td><td>" + esc(t.places.slice(0, 4).join("، ") + (t.places.length > 4 ? " +" + (t.places.length - 4) : "")) + "</td><td>" + esc(t.team) + '</td><td><div class="vs-bar">' + btn("tours-doc", "Word", "", ' data-h="word"' + x) + btn("tours-doc", "PDF", "", ' data-h="pdf"' + x) + btn("sms", "رسائل Excel", "", x) + btn("day", "📱 شاشة الزيارة", "", x) + btn("untour", "إلغاء", "", x) + "</div></td></tr>"; }).join("") + "</tbody></table></div>" : "")
      + '<h4>نص رسالة الموعد</h4><label class="field"><textarea rows="4" id="vs-msg" aria-label="نص رسالة الموعد">' + esc(App.store.get().visitMsg || MSG) + '</textarea></label><p class="cc-note">يُستبدل {الاسم} و{اليوم} و{التاريخ} تلقائياً. الموقع لا يرسل شيئاً: تنسخ أو تفتح واتساب وترسل بنفسك.</p></details>';
  }
  /* شاشة اليوم: مختصرة للجوال، زيارة واحدة مفتوحة في كل مرة */
  function dayView() {
    const call = !!st.calls, day = call ? today() : st.day, kinds = call ? CALLS : RESULTS;
    const seen = (p) => log(p).filter((v) => v.date === day && isCall(v) === call).pop(), rows = call ? sortRows(list().filter((p) => st.calls.includes(p.id))) : byPlace(list().filter((p) => (p.plan === day || seen(p)) && (!st.dayTeam || p.team === st.dayTeam))), left = rows.filter((p) => !seen(p)).length;
    const teams = call ? [] : uniq(list().filter((p) => p.plan === day || seen(p)).map((p) => p.team).filter(Boolean)).sort();
    const links = (p) => [p.phone1, p.phone2].filter(goodPhone).map((n) => '<a class="btn secondary small" href="tel:' + n + '" dir="ltr">📞 ' + n + "</a>").join("")
      + (call ? "" : (goodPhone(p.phone1) ? '<a class="btn secondary small" target="_blank" rel="noopener" href="https://wa.me/' + App.ccUtil.waIntl(p.phone1, "970") + "?text=" + encodeURIComponent(message(p, st.day)) + '">واتساب</a>' : "") + btn("msg", "نسخ الرسالة", "", ' data-id="' + p.id + '"'));
    return '<div class="card vs-day"><div class="vs-bar">' + btn("day-close", "→ رجوع") + (call ? "" : lbl("اليوم", '<input type="date" data-vs-s="day" value="' + esc(st.day) + '">') + (teams.length > 1 || st.dayTeam ? lbl("الفريق", '<select data-vs-s="dayTeam">' + opts(teams.map((x) => [x, x]), st.dayTeam, "كل الفرق") + "</select>") : "")) + "</div><h3>" + (call ? "المتابعة الهاتفية " : "زيارات ") + dayName(day) + " " + dmy(day) + '</h3><p class="cc-note">' + rows.length + (call ? " اتصالاً" : " زيارة") + " · بقي " + left + "</p>"
      + (rows.length ? rows.map((p) => { const v = seen(p); return '<details class="vs-visit" name="vs-visit" data-id="' + p.id + '"><summary><b>' + esc(p.name) + "</b> " + (v ? '<span class="vs-st done">' + esc(v.result) + "</span>" : "") + "<small>" + esc([p.track, place(p)].filter(Boolean).join(" · ")) + '</small></summary><div class="vs-bar">' + links(p) + "</div>"
        + (v ? '<p class="cc-note">سُجّلت' + (v.work ? " · " + esc(v.work) : "") + ". للتعديل افتح بطاقة الخريج.</p>" : '<div class="xa-grid">' + lbl("النتيجة", '<select data-vs-d="result">' + opts(kinds.map((r) => [r, r]), kinds[0]) + "</select>") + lbl("حالة العمل", '<select data-vs-d="work">' + opts(WORK.map((r) => [r, r]), "", "لم تُحدَّد") + "</select>") + lbl("الدخل الشهري التقريبي", '<input type="text" inputmode="numeric" data-vs-d="income">') + "</div>" + App.visitsMore.surveyFields()
          + '<div class="vs-needs"><span>الاحتياجات:</span>' + NEEDS.map((n) => '<label class="cc-chk"><input type="checkbox" value="' + n + '"> ' + n + "</label>").join("") + "</div>" + lbl("ملاحظات", '<textarea rows="2" data-vs-d="note"></textarea>') + btn("day-save", "حفظ", "", ' data-id="' + p.id + '"')) + "</details>"; }).join("") : '<p class="cc-note">لا أحد في هذه القائمة.</p>') + "</div>";
  }

  function table() {
    const found = filtered(), rows = st.status === "shared" ? found.sort((a, b) => a.phone1.localeCompare(b.phone1)) : sortRows(found), govs = [...new Set(list().map((p) => p.gov).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar")), shown = rows.slice(0, st.shown), tracks = [...new Set(list().map((p) => p.track).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
    return '<div class="card"><div class="vs-bar"><input type="search" id="vs-q" placeholder="ابحث بالاسم أو العنوان أو الجوال" value="' + esc(st.q) + '">'
      + '<select data-vs-f="track" aria-label="المسار">' + opts(tracks.map((t) => [t, t]), st.track, "كل المسارات") + '</select><select data-vs-f="stage" aria-label="المرحلة">' + opts([["1", "المرحلة الأولى"], ["2", "المرحلة الثانية"]], st.stage, "كل المراحل") + '</select><select data-vs-f="status" aria-label="حالة الزيارة">' + opts(Object.entries(STATUS).concat(MARKS.map((m) => ["f" + m, "متابعة " + m + " أشهر مستحقة"]), Object.entries(CHECKS)), st.status, "كل الحالات") + "</select>" + (govs.length ? '<select data-vs-f="gov" aria-label="المحافظة">' + opts(govs.map((g) => [g, g]), st.gov, "كل المحافظات") + "</select>" : "") + "</div>"
      + '<div class="vs-bar">' + lbl("موعد الزيارة", '<input type="date" id="vs-date" value="' + esc(st.date) + '">') + lbl("فريق الزيارة", '<input type="text" id="vs-team" value="' + esc(st.team) + '">') + btn("plan", "حدّد الموعد للمعلَّمين (" + st.sel.size + ")", "small", st.sel.size ? "" : " disabled") + (st.sel.size ? btn("unsel", "ألغِ التحديد") : "") + "</div>"
      + '<div class="vs-bar"><span>كشف الفريق:</span>' + btn("sheet", "Word", "", ' data-h="word"') + btn("sheet", "PDF", "", ' data-h="pdf"') + btn("excel", "Excel") + "<span>التقرير:</span>" + btn("report", "Word", "", ' data-h="word"') + btn("report", "PDF", "", ' data-h="pdf"') + btn("calls", "📞 متابعة هاتفية (" + Math.min(100, st.sel.size || rows.length) + ")", "", rows.length || st.sel.size ? "" : " disabled") + "</div>"
      + (list().length ? '<div class="vs-bar"><label class="btn secondary small">📥 أكمل الجوالات والعناوين من Excel<input type="file" id="vs-phones" accept=".xlsx" multiple hidden></label><label class="btn secondary small">📥 نتائج الجولات من Word<input type="file" id="vm-results" accept=".docx" multiple hidden></label><span class="cc-note">بلا جوال: ' + list().filter((p) => !p.phone1).length + " · جوال غير صالح: " + list().filter((p) => p.phone1 && !goodPhone(p.phone1)).length + " · بلا عنوان: " + list().filter((p) => !hasAddr(p)).length + "</span></div>" : "")
      + '<p class="cc-note">كشف الفريق يشمل المعلَّمين، وإن لم تعلّم أحداً فكل المعروضين (' + rows.length + "). التقرير أعداد بلا أسماء.</p>"
      + (rows.length ? '<div class="ar-grid-wrap"><table class="ar-grid vs-grid" id="vs-list"><thead><tr><th><input type="checkbox" data-vs-all aria-label="تحديد كل المعروضين"' + (rows.every((p) => st.sel.has(p.id)) ? " checked" : "") + "></th><th>م</th><th>الاسم</th><th>المسار</th><th>الجوال</th><th>العنوان</th><th>الزيارة</th><th>العمل</th><th></th></tr></thead><tbody>"
        + shown.map((p, i) => { const s = statusOf(p); return '<tr><td><input type="checkbox" data-vs-pick="' + p.id + '" aria-label="تحديد ' + esc(p.name) + '"' + (st.sel.has(p.id) ? " checked" : "") + "></td><td>" + (i + 1) + "</td><td>" + esc(p.name) + "</td><td>" + esc(p.track) + '</td><td dir="ltr">' + esc(p.phone1) + "</td><td>" + esc(place(p)) + '</td><td><span class="vs-st ' + s + '">' + STATUS[s] + (p.plan ? " " + dmy(p.plan) : "") + "</span>" + (dueNow(p) ? ' <span class="vs-st late">متابعة ' + dueNow(p).m + " أشهر</span>" : "") + "</td><td>" + esc(workOf(p)) + "</td><td>" + btn("open", "فتح", "", ' data-id="' + p.id + '"') + "</td></tr>"; }).join("")
        + "</tbody></table></div>" + (rows.length > shown.length ? btn("more", "اعرض المزيد (" + (rows.length - shown.length) + ")") : "") : '<p class="cc-note">' + (list().length ? "لا أحد يطابق التصفية." : "لا أحد في المتابعة بعد.") + "</p>")
      + "</div>";
  }

  function render() {
    const box = $("vs-body"); if (!box) return;
    const ids = new Set(list().map((p) => p.id)); [...st.sel].forEach((id) => { if (!ids.has(id)) st.sel.delete(id); });
    const p = list().find((x) => x.id === st.open);
    if (st.day || st.calls) { box.innerHTML = dayView(); return; }
    const M = App.visitsMore;
    if (st.tab) { box.innerHTML = M.tabs(st.tab) + M.body(st.tab); return; }
    const now = list().filter((x) => x.plan === today()).length;
    box.innerHTML = M.tabs("") + tiles() + M.previewCard() + (now ? '<div class="btn-row">' + btn("day", "📱 زيارات اليوم (" + now + ")", "navy", ' data-d="' + today() + '"') + "</div>" : "") + (p ? profile(p) : "") + addCard() + (list().length ? tourCard() : "") + table();
    const tc = $("vs-tours"); if (tc) tc.addEventListener("toggle", () => { st.tourOpen = tc.open; });
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#view-visits [data-vs]"); if (!b) return;
    const a = b.dataset.vs, p = list().find((x) => x.id === st.open), same = (t) => t.date === b.dataset.d && t.team === (b.dataset.t || "");
    if (a === "add-grads") { const r = addGraduates(val("vs-add-track"), val("vs-add-stage")); render(); return App.ui.toast(r.found ? "أُضيف " + r.added + " من " + r.found : "لا خريجين بهذا الاختيار"); }
    if (a === "add-one") { if (!val("vs-one-name")) return; const r = merge([{ name: val("vs-one-name"), track: val("vs-one-track") }]); App.store.save(); render(); return App.ui.toast(r.added ? "أُضيف" : "الاسم موجود في المسار نفسه"); }
    if (a === "blank") { const blocks = sheetBlocks([], "", ""); blocks[blocks.length - 1].rows = Array.from({ length: 30 }, (x, i) => [String(i + 1), "", "", "", "", "", "", ""]); return output(blocks, "كشف الزيارات الميدانية - فارغ", "word"); }
    if (a === "open") { st.open = b.dataset.id; render(); const el = $("vs-profile"); if (el) el.scrollIntoView({ block: "start" }); return; }
    if (a === "close") { st.open = ""; return render(); }
    if (a === "more") { st.shown += 200; return render(); }
    if (a === "unsel") { st.sel.clear(); st.keep = false; if (st.status === "sel") st.status = ""; return render(); }
    if (a === "sample") {
      const got = sample(filtered(), st.n, st.onlyAddr); if (!got.length) return App.ui.toast("لا أحد متاح للعيّنة ضمن المعروضين");
      st.sel = new Set(got.map((x) => x.id)); st.keep = true; st.status = "sel"; render(); return App.ui.toast("اختير " + got.length + " خريجاً" + (got.length < +st.n ? " (كل المتاح)" : ""));
    }
    if (a === "tour") {
      const people = list().filter((x) => st.sel.has(x.id)), had = people.filter((x) => x.plan).length;
      if (!st.start || st.start < today()) return App.ui.toast("اختر أول يوم للجولات، اليوم أو بعده");
      if (had && !window.confirm(had + " من المعلَّمين لهم موعد سابق وسيتغيّر. متابعة؟")) return;
      const days = planTours(people, { start: st.start, per: st.per, off: st.off, team: st.tourTeam.trim() });
      App.store.save(); st.sel.clear(); st.keep = false; if (st.status === "sel") st.status = ""; render(); return App.ui.toast("وُزّع " + people.length + " خريجاً على " + days.length + " أيام");
    }
    if (a === "tours-doc") { const d = tours().filter((t) => !b.dataset.d || same(t)); return d.length ? output(tourBlocks(d), "كشف الجولات " + (b.dataset.d ? [b.dataset.d, b.dataset.t].filter(Boolean).join(" ") : d[0].date), b.dataset.h) : undefined; }
    if (a === "plan-doc") { const all = tours(), d = all.filter((t) => t.date >= today()); return d.length ? output(planBlocks(d), "خطة الجولات الميدانية " + d[0].date, b.dataset.h) : App.ui.toast("لا جولات قادمة"); }
    if (a === "gen") {
      if (!st.gStart || st.gStart < today()) return App.ui.toast("اختر أول يوم للجولات، اليوم أو بعده");
      const rows = list().filter((x) => (!st.gGov || x.gov === st.gGov) && (!st.gTrack || x.track === st.gTrack) && (!st.gSel || !st.sel.size || st.sel.has(x.id)));
      st.draft = makePlan(rows, { start: st.gStart, days: st.gDays, per: st.gPer, off: st.gOff, teams: st.gTeams, late: st.gLate, due: st.gDue, none: st.gNone, called: st.gCalled });
      const D = st.draft; if (!D.total) { st.draft = null; render(); return App.ui.toast(D.left ? "كل الأيام المختارة محجوزة لهذه الفرق: غيّر أول يوم أو زد الأيام" : "لا أحد يستحق الزيارة بهذا الاختيار" + (D.noAddr ? " (بلا عنوان: " + D.noAddr + ")" : "")); }
      render(); const el = $("vs-draft"); if (el) el.scrollIntoView({ block: "start" }); return;
    }
    if (a === "g-rm") { st.draft.groups.splice(+b.dataset.i, 1); return render(); }
    if (a === "g-out") { const g = st.draft.groups[+b.dataset.i]; g.ids = g.ids.filter((x) => x !== b.dataset.id); if (!g.ids.length) st.draft.groups.splice(+b.dataset.i, 1); render(); const d = document.querySelectorAll("#vs-draft .vs-g details")[+b.dataset.i]; if (d && g.ids.length) d.open = true; return; }
    if (a === "g-no") { st.draft = null; return render(); }
    if (a === "g-ok") {
      const T = draftTours(); if (T.some((t) => !t.date || t.date < today())) return App.ui.toast("في الخطة جولة تاريخها فارغ أو فات");
      const r = approvePlan(); st.tourOpen = true; render(); return App.ui.toast("حُفظ موعد " + r.n + " زيارة" + (r.skip ? " · تُرك " + r.skip + " لهم موعد قادم" : ""));
    }
    if (a === "sms") { const t = tours().find(same); return t && smsExcel(t); }
    if (a === "untour") { const t = tours().find(same); if (t && window.confirm("إلغاء موعد " + t.people.length + " زيارة يوم " + dmy(t.date) + (t.team ? " (" + t.team + ")" : "") + "؟ تبقى الأسماء في المتابعة.")) { t.people.forEach((x) => { x.plan = ""; }); App.store.save(); render(); } return; }
    if (a === "day") { st.day = b.dataset.d; st.dayTeam = b.dataset.t || ""; render(); const el = $("vs-body"); if (el) el.scrollIntoView({ block: "start" }); return; }
    if (a === "day-close") { st.day = ""; st.calls = null; return render(); }
    if (a === "calls") { const l = st.sel.size ? list().filter((x) => st.sel.has(x.id)) : sortRows(filtered()); st.calls = l.slice(0, 100).map((x) => x.id); render(); const el = $("vs-body"); if (el) el.scrollIntoView({ block: "start" }); return l.length > 100 ? App.ui.toast("عُرض أول 100: ضيّق التصفية أو علّم من تريد") : undefined; }
    if (a === "msg") { const x = list().find((y) => y.id === b.dataset.id); return x && navigator.clipboard.writeText(message(x, st.day)).then(() => App.ui.toast("نُسخت الرسالة"), () => App.ui.toast("تعذّر النسخ")); }
    if (a === "day-save") {
      const call = !!st.calls;
      if (!call && st.day > today()) return App.ui.toast("موعد هذه الزيارة لم يحن بعد");
      const x = list().find((y) => y.id === b.dataset.id), box = b.closest(".vs-visit"), get = (k) => box.querySelector('[data-vs-d="' + k + '"]').value.trim(); if (!x) return;
      saveVisit(x, { kind: call ? "call" : undefined, ans: App.visitsMore.answers(box), date: call ? today() : st.day, result: get("result"), work: get("work"), income: get("income"), by: x.team || "", note: get("note"), needs: [...box.querySelectorAll(".vs-needs input:checked")].map((y) => y.value) });
      render(); return App.ui.toast("حُفظت المتابعة");
    }
    const rows = filtered(), chosen = st.sel.size ? list().filter((x) => st.sel.has(x.id)) : rows;
    if (a === "plan") {
      if (!st.date) return App.ui.toast("اختر موعد الزيارة أولاً");
      list().forEach((x) => { if (st.sel.has(x.id)) { x.plan = st.date; if (st.team) x.team = st.team; } });
      App.store.save(); render(); return App.ui.toast("حُدّد الموعد");
    }
    if (a === "sheet") { if (!chosen.length) return App.ui.toast("لا أسماء في الكشف"); return output(sheetBlocks(chosen, st.date, st.team), "كشف الزيارات الميدانية " + (st.date || today()), b.dataset.h); }
    if (a === "report") return output(reportBlocks(rows, st.from, st.to), "تقرير متابعة الخريجين " + today(), b.dataset.h);
    if (a === "excel") return excel(chosen);
    if (!p) return;
    if (a === "visit") {
      const v = { kind: val("vs-v-kind") || undefined, ans: App.visitsMore.answers($("vs-profile")), date: val("vs-v-date") || today(), result: val("vs-v-result"), work: val("vs-v-work"), income: val("vs-v-income"), by: val("vs-v-by"), note: val("vs-v-note"), needs: [...document.querySelectorAll("#view-visits [data-vs-need]:checked")].map((x) => x.dataset.vsNeed) };
      saveVisit(p, v); render(); return App.ui.toast("حُفظت الزيارة");
    }
    if (a === "rm-visit") { if (window.confirm("حذف هذه الزيارة من السجل؟")) { p.log = p.log.filter((v) => v.id !== b.dataset.v); App.store.save(); render(); } return; }
    if (a === "remove" && window.confirm("إزالة «" + p.name + "» من المتابعة مع سجل زياراته؟")) { list().splice(list().indexOf(p), 1); st.open = ""; App.store.save(); render(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest("#view-visits")) return;
    const d = t.dataset;
    if (t.id === "vs-file") { const f = t.files[0]; t.value = ""; if (f) importFile(f); return; }
    if (t.id === "vs-phones") { const f = [...t.files]; t.value = ""; if (f.length) importPhones(f); return; }
    if (t.id === "vs-v-kind") { $("vs-v-result").innerHTML = opts((t.value ? CALLS : RESULTS).map((r) => [r, r]), ""); return; }
    if (t.id === "vs-msg") { App.store.get().visitMsg = t.value.trim() || MSG; App.store.save(); return; }
    if (d.vsS) { if (d.vsS === "day" && !t.value) return render(); st[d.vsS] = t.type === "checkbox" ? t.checked : t.value; if (d.vsS === "day") st.dayTeam = ""; if (/^day/.test(d.vsS)) render(); return; }
    if (d.vsG) { const g = st.draft && st.draft.groups[+d.i]; if (g && t.value.trim()) g[d.vsG] = clean(t.value); return render(); }
    if (d.vsF) { st[d.vsF] = t.value; if (t.value === "sel") st.keep = true; if (!st.keep) st.sel.clear(); st.shown = 100; return render(); }
    if (d.vsPick) { if (t.checked) st.sel.add(d.vsPick); else st.sel.delete(d.vsPick); return render(); }
    if (t.hasAttribute("data-vs-all")) { filtered().forEach((p) => { if (t.checked) st.sel.add(p.id); else st.sel.delete(p.id); }); return render(); }
    if (t.id === "vs-date") { st.date = t.value; return; }
    if (t.id === "vs-team") { st.team = t.value.trim(); return; }
    if (d.vsP) { const p = list().find((x) => x.id === st.open); if (p) { p[d.vsP] = /^phone/.test(d.vsP) ? phone(t.value) : t.value.trim(); t.value = p[d.vsP]; App.store.save(); if (d.vsP === "plan") render(); } }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "vs-q") return;
    st.q = e.target.value; if (!st.keep) st.sel.clear(); const pos = e.target.selectionStart; render(); const s = $("vs-q"); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });

  App.visits = { render, followUps, followStats, dueNow, alerts, merge, addGraduates, fillPhones, importPhones, readTables, importFile, sample, planTours, makePlan, planBlocks, approvePlan, tours, tourBlocks, message, place, phone, goodPhone, _x: { list, log, isDone, isCall, norm, person, dmy, opts, place, byTrack, workOf, output, record, render, NEEDS, RESULTS, WORK, WORKING, STAGE }, summary, statusOf, intoReport, sheetBlocks, reportBlocks, inRange, _state: st };
})(window.App = window.App || {});
