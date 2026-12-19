/* مربعات المسارات في لوحة المنسق: عدد الطلبة والذكور والإناث والمجموعتين وذوي الإعاقة في كل مسار.
   الأعداد من ملف تصدير الطلاب في نظام المركز، يُجلب بضغطة المستخدم، أو يومياً 9 صباحاً إن فعّل ذلك على جهازه، وتُحفظ أعداداً بلا أسماء. */
(function (App) {
  "use strict";
  const ALL = "كل المراحل", NONE = "بلا مرحلة", ORDER = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة"];
  /* ألوان داكنة تكفي لنص أبيض فوقها */
  const PALETTE = [["#4338ca", "#6d28d9"], ["#115e59", "#065f46"], ["#be185d", "#9d174d"], ["#9a3412", "#7c2d12"], ["#075985", "#1e40af"], ["#166534", "#14532d"], ["#b91c1c", "#991b1b"], ["#7e22ce", "#86198f"], ["#155e75", "#164e63"], ["#475569", "#334155"]];
  const PICK = "tamkeen-admin:track-stats-stage";
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const nf = (n) => new Intl.NumberFormat("en-US").format(n);
  const saved = () => (App.store.get().centerSummary || {}).sex || null;
  let busy = false, error = "";

  const trackName = (t) => String(t || "").replace(/\s*المرحلة.*$/, "").replace(/^مسار\s*/, "").replace(/\s+/g, " ").trim() || "بلا مسار";
  /* خلية المجموعة («S3G2 - المدرب»، «G1»، «المجموعة الأولى») ← g1 أو g2، وgx لغيرهما، وg0 لمن بلا مجموعة */
  function groupKey(cell) {
    const g = String(App.ccUtil.splitGroupCell(cell || "")[0] || "").replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[أإآ]/g, "ا").trim();
    if (!g || /^[-–—]+$/.test(g)) return "g0";
    const m = g.match(/G\s*0*(\d+)/i) || g.match(/(?:^|\s)0*(\d+)$/), n = m ? +m[1] : /الاول[ىي]/.test(g) ? 1 : /الثاني[ةه]/.test(g) ? 2 : 0;
    return n === 1 ? "g1" : n === 2 ? "g2" : "gx";
  }
  /* d: ذوو الإعاقة، hu: من لم يُسجَّل وضعه الصحي */
  const GK = ["g1", "g2", "gx", "g0", "d", "hu"];
  /* صفوف {track, stage, sex, group, health} ← أعداد لكل مرحلة ومسار */
  function count(rows) {
    const stages = {};
    rows.forEach((r) => {
      const s = stages[r.stage || NONE] = stages[r.stage || NONE] || {}, t = trackName(r.track), x = App.pledgeSheet.sexOf(r.sex);
      const c = s[t] = s[t] || { m: 0, f: 0, u: 0, g1: 0, g2: 0, gx: 0, g0: 0, d: 0, hu: 0 };
      c[x === "ذكور" ? "m" : x === "إناث" ? "f" : "u"]++; c[groupKey(r.group)]++;
      if (App.pledgeSheet.isDis(r)) c.d++; else if (!/[^\s\-–—]/.test(String(r.health || ""))) c.hu++;
    });
    return stages;
  }
  /* جنس كل طالب لمربعات المتغيّبين: قراءة الحضور بلا جنس. على هذا الجهاز فقط، برقم الطالب أو بصمة اسمه، بلا أسماء ولا هويات */
  const SEX = "tamkeen-admin:track-stats-sex";
  const fold = (v) => String(v || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  const mark = (name) => { let a = 5381, b = 52711; for (const c of fold(name)) { a = (a * 33 ^ c.charCodeAt(0)) >>> 0; b = (b * 31 + c.charCodeAt(0)) >>> 0; } return "#" + a.toString(36) + b.toString(36); };
  function keepSex(rows) {
    const map = {}, put = (k, v) => { map[k] = map[k] && map[k] !== v ? "x" : v; };   // x: اسم واحد لذكر وأنثى، فلا يُعتمد
    rows.forEach((r) => {
      const x = App.pledgeSheet.sexOf(r.sex), v = x === "ذكور" ? "m" : x === "إناث" ? "f" : ""; if (!v) return;
      if (r.stu) put(String(r.stu).trim(), v);
      if (r.name) put(mark(r.name), v);
    });
    try { if (Object.keys(map).length) localStorage.setItem(SEX, JSON.stringify(map)); } catch (e) { /* التخزين محجوب: يبقى «غير محدد» */ }
  }
  function keep(rows) {
    if (!rows.length) throw new Error("لم يرجع النظام أي طالب؛ بقيت الأعداد السابقة كما هي.");
    keepSex(rows);
    const s = App.store.get();
    s.centerSummary = Object.assign({}, s.centerSummary, { sex: { at: new Date().toISOString(), stages: count(rows) } });
    App.store.save();
  }
  const stagesOf = (d) => ORDER.filter((s) => d.stages[s]).concat(d.stages[NONE] ? [NONE] : []);
  /* المرحلة المعروضة: ما اختاره المستخدم، وإلا الأحدث */
  function current(d) {
    const l = stagesOf(d); let p = "";
    try { p = localStorage.getItem(PICK) || ""; } catch (e) { /* التخزين محجوب */ }
    return p === ALL || l.includes(p) ? p : l.filter((s) => s !== NONE).pop() || ALL;
  }
  function tracksOf(d, stage) {
    const by = {};
    (stage === ALL ? Object.keys(d.stages) : [stage]).forEach((s) => Object.entries(d.stages[s] || {}).forEach(([t, c]) => {
      const x = by[t] = by[t] || { track: t, m: 0, f: 0, u: 0 }; x.m += c.m; x.f += c.f; x.u += c.u;
      /* أعداد جُلبت قبل إضافة المجموعتين أو الإعاقات: تبقى مجهولة حتى التحديث */
      GK.forEach((k) => { x[k] = c[k] == null || x[k] === null ? null : (x[k] || 0) + c[k]; });
    }));
    return Object.values(by).map((x) => Object.assign(x, { n: x.m + x.f + x.u })).sort((a, b) => b.n - a.n || a.track.localeCompare(b.track, "ar"));
  }
  /* لون المسار ثابت بترتيب اسمه، فلا يتبدّل حين تتغيّر الأعداد أو المرحلة */
  function colors(names) {
    const out = {};
    [...new Set(names)].sort((a, b) => a.localeCompare(b, "ar")).forEach((n, i) => { out[n] = PALETTE[i % PALETTE.length]; });
    return out;
  }

  function card(x, col, pick) {
    const known = x.m != null, grp = x.g1 != null, rest = [x.gx ? nf(x.gx) + " في مجموعات أخرى" : "", x.g0 ? nf(x.g0) + " بلا مجموعة" : "", x.hu && x.hu < x.n ? nf(x.hu) + " وضعهم الصحي غير مسجّل" : ""].filter(Boolean).join(" · ");
    return '<li class="ts-card" style="--a:' + col[0] + ";--b:" + col[1] + '"><h4>' + esc(x.track) + '</h4><p class="ts-n"><span>' + nf(x.n) + "</span> من الطلبة</p>"
      + (known && x.m + x.f ? '<div class="ts-bar" aria-hidden="true"><i style="width:' + (x.m / (x.m + x.f)) * 100 + '%"></i></div>' : '<div class="ts-bar none" aria-hidden="true"></div>')
      + '<dl><div><dt>ذكور</dt><dd>' + (known ? nf(x.m) : "—") + "</dd></div><div><dt>إناث</dt><dd>" + (known ? nf(x.f) : "—") + "</dd></div>"
      + (x.u ? "<div><dt>غير محدد</dt><dd>" + nf(x.u) + "</dd></div>" : "") + "</dl>"
      + '<dl class="ts-g"><div><dt>المجموعة الأولى</dt><dd>' + (grp ? nf(x.g1) : "—") + "</dd></div><div><dt>المجموعة الثانية</dt><dd>" + (grp ? nf(x.g2) : "—") + "</dd></div></dl>"
      /* لا يُعرض صفر إن لم يصل الوضع الصحي لأحد */
      + '<p class="ts-d"><span>ذوو الإعاقة</span><b>' + (x.d == null || (x.n && x.hu === x.n) ? "—" : nf(x.d)) + "</b></p>"
      + (rest ? '<p class="ts-rest">' + rest + "</p>" : "") + (pick ? '<button type="button" class="ts-open" data-tf="track" data-name="' + esc(x.track) + '">اعرض المتدربين</button>' : "") + "</li>";
  }
  /* pick: في تبويب «ملف المتدرب» يفتح المربع متدربي مساره، ولا يُكرَّر خيار التحديث اليومي */
  function html(pick) {
    const d = saved(), btn = '<button type="button" class="btn secondary small" data-ts="sync"' + (busy ? " disabled" : "") + ">" + (busy ? "يجلب الأعداد…" : d ? "↻ حدّث الأعداد" : "اجلب الأعداد من المركز") + "</button>";
    let list = [], note = "", chips = "", stage = "", names = [];
    if (d) {
      stage = current(d); list = tracksOf(d, stage); names = tracksOf(d, ALL).map((x) => x.track);
      const l = stagesOf(d), old = list.some((x) => x.g1 === null || x.d === null);
      if (l.length > 1) chips = '<div class="ts-chips" role="group" aria-label="المرحلة">' + l.concat(ALL).map((s) => '<button type="button" data-ts="stage" data-stage="' + s + '" aria-pressed="' + (s === stage) + '">' + s + "</button>").join("") + "</div>";
      note = "الطلبة الحاليون" + (l.length > 1 ? "" : stage !== ALL && stage !== NONE ? " — " + stage : "") + " · من نظام المركز " + new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d.at)) + (old ? ". اضغط «حدّث الأعداد» ليظهر عدد المجموعتين وذوي الإعاقة." : "");
    } else {
      let tr = []; try { tr = App.dashboard.centre().tracks || []; } catch (e) { /* لا قراءة محفوظة */ }
      list = tr.filter((t) => t.n).map((t) => ({ track: t.track, n: t.n, m: null })); names = list.map((x) => x.track);
      note = list.length ? "العدد من آخر قراءة محفوظة. اجلب الأعداد ليظهر الذكور والإناث والمجموعتان وذوو الإعاقة." : "لا أعداد بعد. افتح نظام المركز وسجّل دخولك، ثم اضغط «اجلب الأعداد من المركز».";
    }
    const col = colors(names), sum = (k) => list.reduce((a, x) => a + (x[k] || 0), 0);
    return '<section class="card ts" id="track-stats"' + (pick ? " data-pick" : "") + '><div class="cd-head"><div><h3>الطلبة في المسارات</h3><small class="ts-note">' + note + "</small></div>" + btn + "</div>" + chips
      + (error ? '<p class="cc-alert err" role="alert">⚠ ' + esc(error) + "</p>" : "")
      + (list.length ? '<ul class="ts-grid">' + list.map((x) => card(x, col[x.track], pick)).join("") + "</ul>" : "")
      + (list.length && d ? '<p class="ts-total">المجموع <b>' + nf(sum("n")) + "</b> · ذكور <b>" + nf(sum("m")) + "</b> · إناث <b>" + nf(sum("f")) + "</b>" + (sum("u") ? " · غير محدد <b>" + nf(sum("u")) + "</b>" : "") + (list.every((x) => x.d != null && x.hu < x.n) ? " · ذوو الإعاقة <b>" + nf(sum("d")) + "</b>" : "") + "</p>" : "") + (pick ? "" : autoHtml()) + "</section>";
  }
  /* ===== مربعات تبويب «المتغيّبون»: لكل مسار عدد من تجاوزوا الحد أو اقتربوا منه، والذكور والإناث =====
     الجنس من آخر تحديث للأعداد على هذا الجهاز، وإلا فمن المسار نفسه إن كان كل طلبته من جنس واحد، وإلا «غير محدد». */
  function sexer() {
    const d = saved(), all = d ? tracksOf(d, ALL) : []; let map = {};
    try { map = JSON.parse(localStorage.getItem(SEX) || "{}") || {}; } catch (e) { /* تالف */ }
    const trackOf = (t) => all.find((x) => fold(x.track) === fold(trackName(t)));
    return { name: (t) => (trackOf(t) || { track: trackName(t) }).track, of: (e) => {
      const s = map[String(e.stu || "").trim()] || map[mark(e.name)], tr = trackOf(e.track);
      return s === "m" || s === "f" ? s : tr && !tr.u && tr.n ? (tr.m === tr.n ? "m" : tr.f === tr.n ? "f" : "u") : "u";
    } };
  }
  function absentTracks(rk) {
    const sx = sexer(), by = {};
    const add = (e, over) => {
      const t = sx.name(e.track), x = by[t] = by[t] || { track: t, m: 0, f: 0, u: 0, over: 0, near: 0, days: 0 };
      x[sx.of(e)]++; x[over ? "over" : "near"]++; x.days += e.count || 0;
    };
    rk.list.forEach((e) => add(e, true)); (rk.near || []).forEach((e) => add(e, false));
    return Object.values(by).map((x) => Object.assign(x, { n: x.m + x.f + x.u })).sort((a, b) => b.n - a.n || a.track.localeCompare(b.track, "ar"));
  }
  const colorsFor = (list) => { const d = saved(); return colors((d ? tracksOf(d, ALL).map((x) => x.track) : []).concat(list.map((x) => x.track))); };
  /* مربع متغيّبين: الذكور والإناث، ثم خانتان، ثم سطر أخير */
  const absCard = (x, col, two, last) => {
    const box = (t, v) => "<div><dt>" + t + "</dt><dd>" + nf(v) + "</dd></div>";
    return '<li class="ts-card" style="--a:' + col[0] + ";--b:" + col[1] + '"><h4>' + esc(x.track) + '</h4><p class="ts-n"><span>' + nf(x.n) + "</span> من المتغيّبين</p>"
      + (x.m + x.f ? '<div class="ts-bar" aria-hidden="true"><i style="width:' + (x.m / (x.m + x.f)) * 100 + '%"></i></div>' : '<div class="ts-bar none" aria-hidden="true"></div>')
      + "<dl>" + box("ذكور", x.m) + box("إناث", x.f) + (x.u ? box("غير محدد", x.u) : "") + '</dl><dl class="ts-g">' + box(two[0], two[1]) + box(two[2], two[3]) + '</dl><p class="ts-d"><span>' + last[0] + "</span><b>" + last[1] + "</b></p></li>";
  };
  const sexNote = (u) => (u ? '<p class="cc-note">' + nf(u) + ' لم يُعرف جنسهم، لأن قراءة الحضور لا تحمله. افتح نظام المركز ثم اضغط: <button type="button" class="btn secondary small" data-ts="sync"' + (busy ? " disabled" : "") + ">" + (busy ? "يجلب…" : "اجلب الذكور والإناث") + "</button></p>" : "");

  /* ===== متغيّبو اليوم: قراءة يوم واحد بضغطة المستخدم ===== */
  const day = { date: "", busy: false, error: "", open: false };
  function dayTracks(d) {
    const sx = sexer(), by = {}, T = (t) => { const k = sx.name(t); return by[k] = by[k] || { track: k, m: 0, f: 0, u: 0, ex: 0, no: 0, all: 0 }; };
    Object.entries(d.tracks).forEach(([t, n]) => { T(t).all += n; });
    d.list.forEach((e) => { const x = T(e.track); x[sx.of(e)]++; x[e.st === "excused" ? "ex" : "no"]++; });
    return Object.values(by).map((x) => Object.assign(x, { n: x.ex + x.no })).sort((a, b) => b.n - a.n || a.track.localeCompare(b.track, "ar"));
  }
  const dm = (s) => { const [, m, d] = s.split("-"); return +d + "/" + +m; };
  function dayHtml() {
    const cc = App.centerCmd, today = App.ui.todayISO(), date = day.date || today, d = cc.attDay(date), read = cc.attDayDates().slice(0, 6), title = date === today ? "متغيّبو اليوم" : "متغيّبو يوم " + dm(date);
    const list = d ? dayTracks(d) : [], col = colorsFor(list), sum = (k) => list.reduce((a, x) => a + x[k], 0), u = sum("u"), pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "—");
    const note = !d ? "لم يُقرأ حضور هذا اليوم بعد. افتح نظام المركز وسجّل دخولك، ثم اضغط «اقرأ حضور اليوم»." : "قُرئ " + new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d.at)) + (d.period ? " ضمن قراءة الفترة " + dm(d.period[0]) + " – " + dm(d.period[1]) : "") + " · " + nf(d.sessions) + " جلسة" + (d.unmarked ? " · " + nf(d.unmarked) + " لم يُسجَّل حضورهم" : "") + (d.truncated ? " · ⚠ القراءة غير كاملة: عدد الجلسات أكبر من الحد" : "");
    const rows = d ? d.list.slice().sort((a, b) => a.track.localeCompare(b.track, "ar") || a.name.localeCompare(b.name, "ar")) : [];
    return '<section class="card ts" id="day-stats"><div class="cd-head"><div><h3>' + title + '</h3><small class="ts-note">' + esc(note) + '</small></div><div class="btn-row ts-day"><input type="date" data-ts-day aria-label="اليوم" max="' + today + '" value="' + date + '"><button type="button" class="btn small" data-ts="day"' + (day.busy ? " disabled" : "") + ">" + (day.busy ? "يقرأ الحضور…" : (d ? "↻ أعد قراءة " : "اقرأ حضور ") + (date === today ? "اليوم" : dm(date))) + "</button></div></div>"
      + (read.length ? '<div class="ts-chips" role="group" aria-label="أيام مقروءة">' + read.map((x) => '<button type="button" data-ts="pick" data-day="' + x + '" aria-pressed="' + (x === date) + '">' + (x === today ? "اليوم" : dm(x)) + "</button>").join("") + "</div>" : "")
      + (day.error ? '<p class="cc-alert err" role="alert">⚠ ' + esc(day.error) + "</p>" : "") + sexNote(u)
      + (list.length ? '<ul class="ts-grid">' + list.map((x) => absCard(x, col[x.track], ["بلا عذر", x.no, "بعذر", x.ex], ["نسبة الغياب", pct(x.n, x.all) + " من " + nf(x.all)])).join("") + '</ul><p class="ts-total">المجموع <b>' + nf(sum("n")) + "</b> من " + nf(sum("all")) + " (" + pct(sum("n"), sum("all")) + ") · ذكور <b>" + nf(sum("m")) + "</b> · إناث <b>" + nf(sum("f")) + "</b>" + (u ? " · غير محدد <b>" + nf(u) + "</b>" : "") + " · بعذر <b>" + nf(sum("ex")) + "</b></p>" : "")
      + (rows.length ? '<details data-ts-names' + (day.open ? " open" : "") + "><summary>أسماء المتغيّبين (" + nf(rows.length) + ')</summary><div class="ar-grid-wrap"><table class="ar-grid sa-grid"><thead><tr><th>المتدرب</th><th>المسار</th><th>المجموعة</th><th>الغياب</th></tr></thead><tbody>' + rows.map((e) => "<tr><td>" + esc(e.name) + "</td><td>" + esc(e.track) + "</td><td>" + esc(e.group || "—") + "</td><td>" + (e.st === "excused" ? "بعذر" : "بلا عذر") + "</td></tr>").join("") + "</tbody></table></div></details>" : "") + "</section>";
  }
  const dayDraw = () => { const el = document.getElementById("day-stats"); if (el) el.outerHTML = dayHtml(); };
  async function dayRead() {
    if (day.busy) return;
    const date = day.date || App.ui.todayISO(); day.busy = true; day.error = ""; dayDraw();
    try { await App.centerCmd.autoGather("attday", { from: date, to: date }); App.ui.toast("قُرئ حضور " + dm(date)); }
    catch (e) { day.error = (e && e.message) || String(e); }
    finally { day.busy = false; dayDraw(); }
  }
  document.addEventListener("tamkeen:att-days", dayDraw);
  document.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches("[data-ts-names]")) day.open = e.target.open; }, true);

  function absentHtml(rk) {
    const list = absentTracks(rk); if (!list.length) return "";
    const col = colorsFor(list), sum = (k) => list.reduce((a, x) => a + x[k], 0), u = sum("u");
    return '<section class="card ts" id="absent-stats"><div class="cd-head"><div><h3>تراكم الغياب في المسارات</h3><small class="ts-note">من تجاوزوا حد الغياب (' + nf(rk.thr) + ") أو اقتربوا منه · من قراءة " + esc(rk.ago) + "</small></div></div>"
      + (error ? '<p class="cc-alert err" role="alert">⚠ ' + esc(error) + "</p>" : "")
      + sexNote(u)
      + '<ul class="ts-grid">' + list.map((x) => absCard(x, col[x.track], ["تجاوزوا الحد", x.over, "اقتربوا منه", x.near], ["مجموع الغيابات", nf(x.days)])).join("") + "</ul>"
      + '<p class="ts-total">المجموع <b>' + nf(sum("n")) + "</b> · ذكور <b>" + nf(sum("m")) + "</b> · إناث <b>" + nf(sum("f")) + "</b>" + (u ? " · غير محدد <b>" + nf(u) + "</b>" : "") + " · تجاوزوا الحد <b>" + nf(sum("over")) + "</b> · اقتربوا منه <b>" + nf(sum("near")) + "</b></p></section>";
  }
  /* ===== مربع عام بالتصميم نفسه لبقية تبويبات المنسق =====
     o: { title, a, b, n, unit, pct (null: شريط فارغ), boxes: [[عنوان، قيمة]…] (حتى أربع)، list: [نص…] بدل الخانات، last: [عنوان، قيمة]، btn: html } */
  function tile(o) {
    const bx = (l) => l.map(([t, v]) => "<div><dt>" + esc(t) + "</dt><dd>" + esc(v) + "</dd></div>").join(""), b = o.boxes || [];
    return '<li class="ts-card" style="--a:' + o.a + ";--b:" + o.b + '"><h4>' + esc(o.title) + '</h4><p class="ts-n"><span>' + esc(o.n) + "</span> " + esc(o.unit || "") + "</p>"
      + (o.pct == null ? '<div class="ts-bar none" aria-hidden="true"></div>' : '<div class="ts-bar" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, o.pct)) + '%"></i></div>')
      + (o.list ? (o.list.length ? '<ul class="ts-list">' + o.list.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "") : (b.length ? "<dl>" + bx(b.slice(0, 2)) + "</dl>" : "") + (b.length > 2 ? '<dl class="ts-g">' + bx(b.slice(2, 4)) + "</dl>" : ""))
      + (o.last ? '<p class="ts-d"><span>' + esc(o.last[0]) + "</span><b>" + esc(o.last[1]) + "</b></p>" : "") + (o.btn || "") + "</li>";
  }
  const section = (id, title, note, tiles, total) => '<section class="card ts" id="' + id + '"><h3>' + esc(title) + "</h3>" + (note ? '<small class="ts-note">' + esc(note) + "</small>" : "") + '<ul class="ts-grid">' + tiles.join("") + "</ul>" + (total ? '<p class="ts-total">' + total + "</p>" : "") + "</section>";
  /* ===== التحديث اليومي 9 صباحاً: خيار لهذا الجهاز فقط، لأن القراءة تتم بحساب من يفتح نظام المركز فيه =====
     إن كانت الصفحة مغلقة عند التاسعة حُدّثت عند فتحها بعدها. ثلاث محاولات في اليوم على الأكثر، بينها نصف ساعة. */
  const AUTO = "tamkeen-admin:track-stats-auto", TRY = "tamkeen-admin:track-stats-try", HOUR = 9;
  const autoOn = () => { try { return localStorage.getItem(AUTO) === "1"; } catch (e) { return false; } };
  const dayKey = (d) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  const tries = (now) => { let t = null; try { t = JSON.parse(localStorage.getItem(TRY) || "null"); } catch (e) { /* تالف */ } return t && t.day === dayKey(now) ? t : { day: dayKey(now), n: 0, at: 0 }; };
  function due(now) {
    const from = new Date(now); from.setHours(HOUR, 0, 0, 0);
    if (!autoOn() || now < from) return false;
    const d = saved(); if (d && new Date(d.at) >= from) return false;      // حُدّثت اليوم بعد التاسعة، من أي جهاز
    const t = tries(now); return t.n < 3 && now - t.at >= 30 * 60000;
  }
  async function tick(at) {
    const now = at || new Date(), cc = App.centerCmd, ag = App.centerAgent;
    if (busy || !due(now) || document.body.classList.contains("locked")) return false;
    if (!ag || !ag.isReady() || !cc || (cc.busy && cc.busy())) return false;
    const t = tries(now); localStorage.setItem(TRY, JSON.stringify({ day: t.day, n: t.n + 1, at: now.getTime() }));   // قبل البدء، حتى لا يكررها تبويب آخر
    await sync(true);
    return true;
  }
  function autoHtml() {
    return '<label class="cc-chk ts-auto"><input type="checkbox" data-ts-auto' + (autoOn() ? " checked" : "") + "> <span>حدّث الأعداد تلقائياً كل يوم الساعة 9 صباحاً <small>(على هذا الجهاز، والصفحة ونظام المركز مفتوحان)</small></span></label>";
  }
  const redraw = () => { const el = document.getElementById("track-stats"); if (el) el.outerHTML = html(el.hasAttribute("data-pick"));
    const ab = document.getElementById("absent-stats"), rk = ab && App.centerCmd.attRisk(); if (rk) ab.outerHTML = absentHtml(rk);
    dayDraw();
  };
  async function sync(auto) {
    if (busy) return;
    busy = true; error = ""; redraw();
    try { await (auto ? App.centerAgent.scheduled(null, "trackcount") : App.centerCmd.autoGather("trackcount", {})); App.ui.toast(auto ? "حُدّثت أعداد المسارات تلقائياً" : "حُدّثت أعداد المسارات"); }
    catch (e) { error = (auto ? "لم يكتمل التحديث اليومي: " : "") + ((e && e.message) || String(e)); }
    finally { busy = false; redraw(); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-ts]"); if (!b) return;
    if (b.dataset.ts === "sync") return void sync();
    if (b.dataset.ts === "day") return void dayRead();
    if (b.dataset.ts === "pick") { day.date = b.dataset.day; day.error = ""; return dayDraw(); }
    try { localStorage.setItem(PICK, b.dataset.stage); } catch (err) { /* التخزين محجوب */ }
    redraw();
    const f = document.querySelector('#track-stats [aria-pressed="true"]'); if (f) f.focus();
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches && e.target.matches("[data-ts-day]")) { if (!e.target.value) return; day.date = e.target.value; day.error = ""; return dayDraw(); }
    if (!e.target.matches || !e.target.matches("[data-ts-auto]")) return;
    try { if (e.target.checked) { localStorage.setItem(AUTO, "1"); localStorage.removeItem(TRY); } else localStorage.removeItem(AUTO); } catch (err) { App.ui.toast("المتصفح يمنع الحفظ على هذا الجهاز"); }
    App.ui.toast(autoOn() ? "ستُحدَّث الأعداد كل يوم الساعة 9 صباحاً" : "أُوقف التحديث اليومي");
  });
  setInterval(() => { tick().catch((e) => console.warn("track-stats", e)); }, 60000);
  App.trackStats = { stage: () => { const d = saved(), s = d ? current(d) : ALL; return s === ALL || s === NONE ? "" : s; }, autoOn, _due: due, _tick: tick, _groupKey: groupKey, tile, section, html, dayHtml, dayTracks, absentHtml, absentTracks, keep, count, tracksOf, colors, sync };
})(window.App = window.App || {});
