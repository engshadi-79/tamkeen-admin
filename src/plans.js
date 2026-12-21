/* خطة المرحلة: تقويم مجموعتين يوماً بيوم، ومخطط Excel ملوّن، والخطة التدريبية Word.
   القاعدة: كل مجموعة تأخذ أيام نمطها حتى «يوم التبديل» ثم تنتقل إلى النمط الآخر؛ وتُتخطّى الجمعة والسبت والعطل المسجَّلة.
   لا أسماء أشخاص في الكود؛ المخاطَب والموقّع يبقيان في بيانات المستخدم المتزامنة. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const state = () => App.store.get();
  const list = () => (state().stagePlans = Array.isArray(state().stagePlans) ? state().stagePlans : []);
  const contents = () => (state().trackContents = state().trackContents && typeof state().trackContents === "object" ? state().trackContents : {});
  const save = () => App.store.save();
  let curId = "";
  const today = () => iso(new Date());
  /* بلا اختيار: المرحلة الجارية اليوم، وإلا أولى القائمة */
  const cur = () => list().find((p) => p.id === curId) || list().find((p) => { const s = p.file ? [p.file.from, addDays(p.file.from, p.file.n - 1)] : p.start ? span(calendar(p)) : null; return s && s[0] <= today() && today() <= s[1]; }) || list()[0] || null;

  const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const MONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
  const at = (s) => new Date(s + "T12:00:00");
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const next = (s) => { const d = at(s); d.setDate(d.getDate() + 1); return iso(d); };
  const dmy = (s) => { const d = at(s); return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear(); };
  const isOff = (s) => { const w = at(s).getDay(); return w === 5 || w === 6 || !!(App.staffAtt && App.staffAtt.holiday(s)); };
  const num = (v, d) => { const n = Number(v); return n > 0 ? n : d; };
  const lines = (v) => String(v || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const pat = (g) => (g === "mw" ? [1, 3] : [0, 2, 4]);
  const patName = (g) => (g === "mw" ? "الاثنين والأربعاء" : "الأحد والثلاثاء والخميس");
  const ord = ["الأولى", "الثانية"];

  const DEFAULT_ACTS = ["شراء وتوريد وتوزيع أدوات المهنة والحقائب التدريبية", "التوثيق الإعلامي والتقارير الدورية", "تقييم المدرب للمتدربين", "تقييم منسق مساحات التدريب للمدرب والمتدرب"];
  function blank() {
    const tracks = (App.tracks && App.tracks.ordered ? App.tracks.ordered() : []).map((t) => t.name).filter(Boolean);
    return { id: "sp" + Date.now().toString(36), stage: "المرحلة الجديدة", start: "", total: 130, daily: 5, intro: 10, practical: 40, swap: 13, first: "mw", seats: 25,
      to: "", signer: "", tracks: tracks.join("\n"), acts: DEFAULT_ACTS.map((n) => ({ name: n, from: "", to: "" })) };
  }

  /* ===== الحساب ===== */
  const daysOf = (p) => Math.ceil(num(p.total, 130) / num(p.daily, 5));
  /* قلب الدوام تاريخ واحد للمجموعتين: بعد أن تُتم أسبقهما أيام ما قبل القلب (13).
     لو قُلبت كلٌّ عند يومها الثالث عشر لاجتمعتا في أيام واحدة وبقيت أيام بلا تدريب. */
  function run(p, base, count, last) {
    const then = base === "mw" ? "stt" : "mw", out = []; let dt = p.start, guard = 0;
    while (out.length < count && guard++ < 1500) {
      if (pat(last && dt > last ? then : base).includes(at(dt).getDay()) && !isOff(dt)) out.push(dt);
      dt = next(dt);
    }
    return out;
  }
  const bases = (p) => [p.first, p.first === "mw" ? "stt" : "mw"];
  /* آخر يوم قبل القلب، كما في الخطط المعتمدة: اليوم الثالث عشر لأسبق المجموعتين، وإن كان اليوم التالي
     من أيام المجموعة الأخرى أخذته أولاً (فلا يبقى يوم بلا مجموعة ولا تأخذ مجموعة يومين متتاليين من دورها) */
  function lastBeforeFlip(p) {
    const n = num(p.swap, 13);
    const first = !p.start ? null : bases(p).map((g) => ({ g, d: run(p, g, n)[n - 1] })).filter((x) => x.d).sort((a, b) => a.d.localeCompare(b.d))[0];
    if (!first) return "";
    let day = next(first.d);
    for (let i = 0; i < 30 && isOff(day); i++) day = next(day);
    return pat(first.g === "mw" ? "stt" : "mw").includes(at(day).getDay()) ? day : first.d;
  }
  function calendar(p) {
    if (p.file) return p.file.groups.map((g) => ({ label: g.l, dates: g.d.map((i) => addDays(p.file.from, i)), nums: g.v }));
    const last = lastBeforeFlip(p);
    return bases(p).map((g) => ({ base: g, then: g === "mw" ? "stt" : "mw", dates: run(p, g, daysOf(p), last) }));
  }
  /* أول يوم تدريب بعد القلب */
  function flipDate(p, cal) {
    const last = lastBeforeFlip(p);
    return last ? cal.flatMap((g) => g.dates).filter((d) => d > last).sort()[0] || "" : "";
  }
  function typeOf(p, n) {
    const intro = Math.round(num(p.intro, 10) / num(p.daily, 5)), prac = Math.round(num(p.practical, 40) / num(p.daily, 5));
    return n <= intro ? "مهارات حياتية وريادة أعمال" : n > daysOf(p) - prac ? "تدريب عملي تطبيقي" : "تدريب تخصصي مهني/تقني";
  }
  const span = (cal) => { const all = cal.flatMap((g) => g.dates).sort(); return all.length ? [all[0], all[all.length - 1]] : null; };
  const allDays = (from, to) => { const out = []; for (let s = from, i = 0; s <= to && i < 800; s = next(s), i++) out.push(s); return out; };
  const isDigital = (t) => /رقمي|افتراضي|ترجمة|تسويق|برمج|تصميم جرافيك/.test(t);
  /* مفتاح المسار لمطابقة محتواه مهما اختلفت صياغة اسمه */
  const trackKey = (t) => { const k = (String(t).match(/تجميل|حلاق|[اأإ]كسس|خياط|مساعد|تسويق|ترجم|برمج/) || [String(t).replace(/^مسار\s*/, "").trim()])[0]; return /^[اأإ]كسس/.test(k) ? "اكسسوار" : k; };

  const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const gap = (a, b) => Math.round((at(b) - at(a)) / 86400000);
  const groupLabel = (p, g, i) => g.label || "المجموعة " + ord[i] + " (" + patName(g.base) + ") وبعد اليوم " + num(p.swap, 13) + " " + patName(g.then);

  /* صورة المخطط الموحّدة: للخطة المستوردة من ملف أو المحسوبة من القواعد */
  function model(p) {
    const cal = calendar(p);
    const groups = cal.map((g, i) => ({ label: groupLabel(p, g, i), dates: g.dates, nums: g.nums || g.dates.map((d, k) => k + 1), color: i ? "F4B183" : "A9D08E" }));
    if (p.file) {
      const f = p.file;
      const rows = f.rows.map((r) => ({ name: r.n, cat: r.c, color: r.k, on: new Set(r.r.flatMap(([a, b]) => allDays(addDays(f.from, a), addDays(f.from, b)))) }));
      /* يُقطع الجدول عند آخر يوم فيه عمل: لا أيام فارغة بعد نهاية المرحلة */
      const used = groups.flatMap((g) => g.dates).concat(rows.flatMap((r) => [...r.on])).sort(), full = addDays(f.from, f.n - 1), end = used.length ? (used[used.length - 1] < full ? used[used.length - 1] : full) : full;
      return { days: allDays(f.from, end), flip: f.flip >= 0 ? addDays(f.from, f.flip) : "", groups, rows };
    }
    const sp = span(cal); if (!sp) return null;
    const [from, to] = sp, days = allDays(from, to), training = new Set(cal.flatMap((g) => g.dates));
    const rows = lines(p.tracks).map((t) => ({ name: t + " — مجموعة (1+2)", cat: isDigital(t) ? "تقني" : "مهني", color: isDigital(t) ? "9BC2E6" : "FFD966", on: training }))
      .concat((p.acts || []).filter((a) => a.name).map((a) => ({ name: a.name, cat: "", color: "C9C9FF", on: new Set(days.filter((d) => d >= (a.from || from) && d <= (a.to || to))) })));
    return { days, flip: flipDate(p, cal), groups, rows };
  }

  function gantt(m, edit) {
    const now = today(), months = [];
    m.days.forEach((d) => { const k = MONTHS[at(d).getMonth()] + " " + at(d).getFullYear(); if (months.length && months[months.length - 1][0] === k) months[months.length - 1][1]++; else months.push([k, 1]); });
    const cls = (d) => (isOff(d) ? "off " : "") + (d === now ? "now " : "") + (d === m.flip ? "flip" : "");
    const row = (name, kind, r, cell, mark) => '<tr class="' + kind + '"><th>' + (mark || "") + esc(name) + "</th>" + m.days.map((d, i) => { const c = cell(d), press = edit || (kind === "g" && c.v); return '<td class="' + cls(d) + (press ? " press" : "") + '"' + (press ? ' data-pl="cell" data-k="' + kind + '" data-i="' + r + '" data-d="' + i + '"' : "") + (c.bg ? ' style="background:#' + c.bg + '"' : "") + ">" + (c.v || "") + "</td>"; }).join("") + "</tr>";
    return '<div class="pl-gantt"><table><thead><tr><th>الشهر</th>' + months.map((x) => '<th colspan="' + x[1] + '">' + x[0] + "</th>").join("") + "</tr><tr><th>اليوم</th>" + m.days.map((d) => '<th class="d ' + cls(d) + '">' + WD[at(d).getDay()].replace(/^ال/, "") + "</th>").join("") + "</tr><tr><th>التاريخ</th>" + m.days.map((d) => '<th class="' + cls(d) + '">' + at(d).getDate() + "</th>").join("") + "</tr></thead><tbody>"
      + m.groups.map((g, gi) => row(g.label, "g", gi, (d) => { const i = g.dates.indexOf(d); return i < 0 ? {} : { v: g.nums[i], bg: g.color }; })).join("")
      + m.rows.map((r, ri) => row(r.name, "a", ri, (d) => (r.on.has(d) ? { bg: r.color } : {}), r.mark)).join("")
      + "</tbody></table></div>";
  }

  /* أين نحن اليوم من المرحلة */
  function status(m) {
    const now = today(), from = m.days[0], to = m.days[m.days.length - 1];
    const when = now < from ? "تبدأ بعد " + gap(now, from) + " يوماً" : now > to ? "انتهت" : "جارية الآن — بقي " + gap(now, to) + " يوماً";
    const chip = (t, v) => '<span class="pl-chip"><small>' + t + "</small><b>" + v + "</b></span>";
    return '<div class="pl-chips">' + chip("البداية", dmy(from)) + (m.flip ? chip("قلب المجموعتين (الشفت)", dmy(m.flip)) : "") + chip("النهاية", dmy(to)) + chip("الحالة", when)
      + m.groups.map((g, i) => { const done = g.dates.filter((d) => d <= now).length, nx = g.dates.find((d) => d > now); return chip("المجموعة " + ord[i], "أُنجز " + done + " من " + g.dates.length + (nx ? " · القادم " + WD[at(nx).getDay()] + " " + dmy(nx) : "")); }).join("") + "</div>";
  }

  /* ===== استيراد مخطط Excel: التواريخ والأنشطة كما في الملف ===== */
  const THEME = ["FFFFFF", "000000", "E7E6E6", "44546A", "4472C4", "ED7D31", "A5A5A5", "FFC000", "5B9BD5", "70AD47"];
  const BRIDGE = ["FF0000", "D9D9D9", "BFBFBF"];   /* علامة الشفت وتظليل العطل: ليست لون نشاط */
  function colorOf(cell) {
    const f = cell.fill; if (!f || f.type !== "pattern" || f.pattern !== "solid" || !f.fgColor) return "";
    const c = f.fgColor;
    if (c.argb) return c.argb.slice(-6).toUpperCase() === "FFFFFF" ? "" : c.argb.slice(-6).toUpperCase();
    if (c.theme == null || (c.theme === 0 && !c.tint)) return "";
    const t = c.tint || 0;
    return (THEME[c.theme] || "A5A5A5").match(/../g).map((h) => { const v = parseInt(h, 16); return Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t).toString(16).padStart(2, "0"); }).join("").toUpperCase();
  }
  const val = (cell) => { let v = cell.value; if (v && typeof v === "object" && !(v instanceof Date)) v = v.result != null ? v.result : v.richText ? v.richText.map((x) => x.text).join("") : ""; return v == null ? "" : v; };
  const txt = (cell) => String(val(cell)).replace(/[\u200e\u200f]/g, "").trim();

  async function parseXlsx(buf, fileName) {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
    let ws, H = 0, M = 0;
    for (const w of [wb.getWorksheet("Sheet1")].concat(wb.worksheets).filter(Boolean)) {
      H = M = 0;
      w.eachRow((r, i) => { if (!M && txt(r.getCell(1)) === "الشهر") M = i; if (!H && txt(r.getCell(3)) === "الأنشطة") H = i; });
      if (H && M) { ws = w; break; }
    }
    if (!ws) throw new Error("لم أجد صفّي «الشهر» و«الأنشطة»");
    const num1 = (r, c) => { const v = val(ws.getCell(r, c)); return typeof v === "number" ? v : NaN; };
    const D = [M + 1, M + 2].find((r) => num1(r, 4) > 0); if (!D) throw new Error("لم أجد صف التاريخ");
    const mv = val(ws.getCell(M, 4)), ms = String(mv), mi = MONTHS.findIndex((x) => ms.includes(x));
    const year = mv instanceof Date ? mv.getUTCFullYear() : Number((ms.match(/20\d\d/) || [])[0]), month = mv instanceof Date ? mv.getUTCMonth() : mi;
    if (!year || month < 0) throw new Error("تعذّرت قراءة الشهر الأول");
    const from = iso(new Date(year, month, num1(D, 4), 12));
    let n = 0; while (num1(D, 4 + n) > 0) { if (num1(D, 4 + n) !== at(addDays(from, n)).getDate()) throw new Error("التواريخ غير متتابعة عند " + ws.getCell(D, 4 + n).address); n++; }
    const groups = [], rows = [], hours = [];
    for (let r = M + 1; r < H; r++) {
      const label = txt(ws.getCell(r, 1)); if (!/المجموعة/.test(label)) continue;
      /* الأيام بترتيبها في الملف، وأرقامها كما كتبها (قد يبدأ الترقيم من جديد لكل وحدة) */
      const d = [], v = []; for (let i = 0; i < n; i++) { const x = num1(r, 4 + i); if (x > 0) { d.push(i); v.push(x); } }
      groups.push({ l: label.replace(/\s+/g, " "), d, v });
    }
    groups.sort((a, b) => /المجموعة الثانية/.test(a.l) - /المجموعة الثانية/.test(b.l));
    for (let r = H + 1; num1(r, 1) > 0; r++) {
      const name = txt(ws.getCell(r, 3)) || txt(ws.getCell(r, 2)), cat = txt(ws.getCell(r, 2));
      const colors = Array.from({ length: n }, (_, i) => colorOf(ws.getCell(r, 4 + i))), on = colors.map((c) => !!c && !BRIDGE.includes(c));
      for (let i = 0; i < n; i++) if (BRIDGE.includes(colors[i]) && on[i - 1]) { let j = i; while (BRIDGE.includes(colors[j])) j++; if (on[j] || j === n) for (let k = i; k < j; k++) on[k] = true; }
      const ranges = []; on.forEach((v, i) => { if (!v) return; const last = ranges[ranges.length - 1]; if (last && last[1] === i - 1) last[1] = i; else ranges.push([i, i]); });
      rows.push({ n: name.replace(/\s+/g, " "), c: cat === name ? "" : cat, k: colors.find((c) => c && !BRIDGE.includes(c)) || "C9C9FF", r: ranges });
    }
    let flip = -1; for (let i = 0; i < n; i++) if (colorOf(ws.getCell(D, 4 + i)) === "FF0000") flip = i;
    ws.eachRow((r, i) => {
      if (hours.length || ![1, 2, 3, 4].some((c) => txt(r.getCell(c)) === "البند")) return;
      const at1 = [1, 2, 3, 4].find((c) => txt(r.getCell(c)) === "البند");
      for (let k = i + 1; txt(ws.getCell(k, at1)); k++) {
        const nums = []; ws.getRow(k).eachCell((c) => { if (c.master.address === c.address && typeof val(c) === "number") nums.push(val(c)); });
        hours.push([txt(ws.getCell(k, at1))].concat(nums));
      }
    });
    const stage = String(fileName || "").replace(/[\u200e\u200f]/g, "").replace(/\.xlsx$/i, "").replace(/الخطة (التنفيذية|التدريبية)( لمشروع التمكين الاقتصادي)?|\d{1,2}-\d{1,2}-\d{4}|^ *- */g, "").trim().replace(/^ل(?=لدورة|الدورة)/, "").replace(/^لدورة/, "الدورة") || "مرحلة مستوردة";
    const h = (i, d) => (hours[i] && hours[i][1]) || d;
    const tracks = rows.filter((x) => x.c).map((x) => x.n.replace(/\s*[—-]?\s*(مجموعة|دورة)\s*\([\d+ ]+\)\s*$/, "").trim());
    return Object.assign(blank(), { id: "sp" + from.replace(/-/g, "") + n, stage, start: from, intro: h(0, 10), practical: h(2, 40), tracks: tracks.join("\n"), acts: [], file: { name: String(fileName || ""), from, n, flip, groups, rows, hours } });
  }
  /* استيراد الملف نفسه مرة ثانية يحدّث خطته ولا يكررها */
  async function importXlsx(buf, fileName) {
    const p = await parseXlsx(buf, fileName), all = list(), i = all.findIndex((x) => x.id === p.id);
    if (i >= 0) { if (all[i].edited && !window.confirm("«" + all[i].stage + "» عُدّلت في الموقع. استبدالها بما في الملف؟")) { curId = all[i].id; return all[i]; } all[i] = p; } else all.push(p);
    all.sort((a, b) => String(b.start).localeCompare(String(a.start)));
    curId = p.id; save(); return p;
  }

  /* ===== التعديل في الموقع: المخطط المعدَّل يُحفظ بصيغة المستورَد نفسها ===== */
  let editing = false, undo = [], last = null, picked = null;
  const ranges = (idx) => [...idx].sort((a, b) => a - b).reduce((out, i) => { const l = out[out.length - 1]; if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); return out; }, []);
  const expand = (r) => new Set(r.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k)));
  /* خطة محسوبة من القواعد: تُثبَّت تواريخها قبل أول تعديل */
  function freeze(p) {
    if (p.file) return p.file;
    const m = model(p); if (!m) return null;
    const at0 = (d) => m.days.indexOf(d), daily = num(p.daily, 5), intro = num(p.intro, 10), prac = num(p.practical, 40), total = num(p.total, 130);
    const hours = [["المهارات الحياتية وريادة الأعمال", intro], ["التدريب التخصصي المهني/التقني", total - intro - prac], ["التدريب العملي التطبيقي", prac], ["الإجمالي", total]].map(([t, h]) => [t, h, daily, h / daily]);
    p.file = { name: "", computed: true, from: m.days[0], n: m.days.length, flip: m.flip ? at0(m.flip) : -1, groups: m.groups.map((g) => ({ l: g.label, d: g.dates.map(at0), v: g.nums })), rows: m.rows.map((r) => ({ n: r.name, c: r.cat, k: r.color, r: ranges(m.days.map((d, i) => (r.on.has(d) ? i : -1)).filter((i) => i >= 0)) })), hours };
    return p.file;
  }
  function change(p, fn) {
    const before = JSON.stringify({ file: p.file || null, edited: !!p.edited });
    const f = freeze(p); if (!f) return false;
    if (fn(f) === false) { restore(p, before); return false; }
    undo.push({ id: p.id, before }); if (undo.length > 50) undo.shift();
    if (App.planTrack) App.planTrack.describe(JSON.parse(before).file || fromModel(p, before), p.file).forEach((t) => App.planTrack.log(p, t));
    p.edited = true; save(); return true;
  }
  /* أول تعديل على خطة محسوبة: المقارنة بصورتها قبل التجميد */
  function fromModel(p, before) { const q = JSON.parse(JSON.stringify(p)); restore(q, before); return freeze(q); }
  function restore(p, before) { const s = JSON.parse(before); if (s.file) p.file = s.file; else delete p.file; p.edited = s.edited; }
  function undoLast(p) { const u = undo.pop(); if (!u || u.id !== p.id) return false; restore(p, u.before); if (App.planTrack) App.planTrack.log(p, "تراجع عن آخر تعديل"); save(); return true; }

  function paint(p, i, day, value) {
    return change(p, (f) => { const row = f.rows[i]; if (!row) return false; const on = expand(row.r); if (value) on.add(day); else on.delete(day); row.r = ranges(on); });
  }
  /* يوم تدريبي: الترقيم يتبع الموضع، فنقل يوم لا يغيّر الأرقام، وزيادة يوم تضيف الرقم التالي */
  function toggleDay(p, gi, day) {
    return change(p, (f) => {
      const g = f.groups[gi]; if (!g) return false;
      g.v = g.v || g.d.map((x, k) => k + 1);
      const k = g.d.indexOf(day);
      if (k >= 0) { g.d.splice(k, 1); g.v.pop(); }
      else { g.d.push(day); g.d.sort((a, b) => a - b); g.v.push((g.v[g.v.length - 1] || 0) + 1); }
    });
  }
  function grow(f, n) {
    if (n <= f.n) return;
    f.rows.forEach((r) => { const l = r.r[r.r.length - 1]; if (l && l[1] === f.n - 1) l[1] = n - 1; });
    f.n = n;
  }
  /* تأجيل: يُحذف اليوم ويُضاف يوم بعد آخر دوام للمجموعة على أيامها الأخيرة، فتنزاح أرقام ما بعده */
  function postpone(p, dates) {
    let moved = 0;
    const ok = change(p, (f) => {
      f.groups.forEach((g) => {
        const all = g.d.map((i) => addDays(f.from, i)), hit = all.filter((d) => dates.includes(d));
        if (!hit.length) return;
        const keep = all.filter((d) => !dates.includes(d)), week = new Set(all.slice(-4).map((d) => at(d).getDay()));
        let s = all[all.length - 1];
        for (let k = 0, guard = 0; k < hit.length && guard++ < 400;) { s = next(s); if (week.has(at(s).getDay()) && !isOff(s) && !dates.includes(s)) { keep.push(s); k++; moved++; } }
        g.d = keep.map((d) => gap(f.from, d));
        grow(f, g.d[g.d.length - 1] + 1);
      });
      return moved > 0;
    });
    return ok ? moved : 0;
  }
  /* أيام تدريب قادمة وقعت في عطلة سُجّلت بعد اعتماد الخطة */
  const conflicts = (p) => (p.file ? [...new Set(calendar(p).flatMap((g) => g.dates).filter((d) => d >= today() && isOff(d)))].sort() : []);

  /* تواريخ كشوف الحضور: أيام المجموعتين من خطة المرحلة الجارية عند «from» (أو القريبة منه) */
  function sheetDates(from) {
    const day = from || today();
    for (const p of list()) {
      if (!p.start && !p.file) continue;
      const cal = calendar(p), sp = span(cal);
      if (cal.length === 2 && sp && sp[0] <= addDays(day, 14) && sp[1] >= day) return { stage: p.stage, groups: cal.map((g) => g.dates) };
    }
    return null;
  }

  /* خطة محفوظة بتواريخها وفيها أيام تجتمع فيها المجموعتان (حُسبت بالقلب القديم) */
  const shared = (p) => { if (!p.file) return []; const [a, b] = calendar(p); return a && b ? a.dates.filter((d) => b.dates.includes(d)) : []; };
  /* أيام المجموعتين من القواعد وحدها؛ الأنشطة تبقى، وصفوف التدريب تتبع الأيام الجديدة */
  function regroup(p) {
    return change(p, (f) => {
      const rules = Object.assign({}, p, { file: null }), m = model(rules); if (!m) return false;
      const idx = (d) => gap(f.from, d), old = JSON.stringify(ranges(new Set(f.groups.flatMap((g) => g.d))));
      if (idx(m.days[0]) < 0) return false;
      f.n = Math.max(f.n, idx(m.days[m.days.length - 1]) + 1);
      f.groups = m.groups.map((g) => ({ l: g.label, d: g.dates.map(idx), v: g.nums }));
      f.flip = m.flip ? idx(m.flip) : -1;
      const now = ranges(new Set(f.groups.flatMap((g) => g.d)));
      f.rows.forEach((r) => { if (JSON.stringify(r.r) === old) r.r = now; });
    });
  }
  /* تذكير بطباعة كشف الحضور والغياب: من آخر يوم عمل قبل قلب الدوام وحتى يوم القلب */
  function flipNotice(p, day) {
    if (!p.start && !p.file) return null;
    const flip = p.file && p.file.flip >= 0 ? addDays(p.file.from, p.file.flip) : p.file ? "" : flipDate(p, calendar(p));
    if (!flip) return null;
    let remind = addDays(flip, -1);
    for (let i = 0; i < 14 && isOff(remind); i++) remind = addDays(remind, -1);
    return day >= remind && day <= flip ? { flip, days: gap(day, flip) } : null;
  }
  const flipCard = (p) => {
    const n = flipNotice(p, today());
    return n ? '<div class="pl-warn pl-flip-note"><b>⎙ ' + (n.days === 0 ? "اليوم" : n.days === 1 ? "غداً" : "يوم " + WD[at(n.flip).getDay()]) + " قلب الدوام (" + dmy(n.flip) + ")</b> — اطبع كشوف الحضور والغياب بالأيام الجديدة. "
      + '<button type="button" class="btn small" data-pl-sheets="1">افتح الكشوف</button></div>' : "";
  };

  /* ===== متابعة التنفيذ ===== */
  const content = (t, k) => lines(contents()[trackKey(t)])[k] || "";
  function dayInfo(p, date) {
    const cal = calendar(p);
    return cal.map((g, i) => { const k = g.dates.indexOf(date); return k < 0 ? null : { group: i, k, num: g.nums ? g.nums[k] : k + 1, type: typeOf(p, k + 1) }; }).filter(Boolean);
  }
  function dayPanel(p, info, date) {
    const tracks = lines(p.tracks);
    return info.map((x) => { const rows = tracks.map((t) => [t, content(t, x.k)]).filter((r) => r[1]);
      return '<div class="pl-day"><b>المجموعة ' + ord[x.group] + "</b> — " + WD[at(date).getDay()] + " " + dmy(date) + " — اليوم التدريبي " + (x.k + 1) + " (" + x.type + ")"
        + (rows.length ? "<ul>" + rows.map((r) => "<li><b>" + esc(r[0]) + ":</b> " + esc(r[1]) + "</li>").join("") + "</ul>" : '<p class="cc-note">لا محتوى محفوظ لهذا اليوم. استورده من خطة Word في «محتوى المسارات».</p>') + "</div>"; }).join("");
  }
  /* المواعيد خلال مدة قادمة: قلب الشفت، وبدء الأنشطة وانتهاؤها، ونهاية التدريب */
  function upcoming(p, days) {
    const m = model(p); if (!m) return [];
    const now = today(), until = addDays(now, days), out = [], first = m.days[0], end = m.days[m.days.length - 1];
    const add = (date, text) => { if (date >= now && date <= until) out.push({ date, text }); };
    if (m.flip) add(m.flip, "قلب المجموعتين (الشفت)");
    add(first, "بداية المرحلة"); add(end, "نهاية المرحلة");
    /* صفوف المسارات تتقطّع بأيام التدريب، فلا تُعدّ بدايةً ونهاية */
    m.rows.filter((r) => !r.cat).forEach((r) => { m.days.forEach((d, i) => { if (!r.on.has(d)) return; if (i && !r.on.has(m.days[i - 1])) add(d, "يبدأ: " + r.name); if (i < m.days.length - 1 && !r.on.has(m.days[i + 1])) add(d, "ينتهي: " + r.name); }); });
    m.groups.forEach((g, i) => { if (g.dates.length) add(g.dates[g.dates.length - 1], "آخر يوم تدريبي للمجموعة " + ord[i]); });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  const running = () => list().filter((p) => { if (!p.start && !p.file) return false; const m = model(p); return m && m.days[0] <= addDays(today(), 14) && m.days[m.days.length - 1] >= today(); });

  function dashboard() {
    const host = $("pl-dash"); if (!host) return;
    const ps = running();
    host.innerHTML = ps.map((p) => {
      const info = dayInfo(p, today()), soon = upcoming(p, 14), clash = conflicts(p);
      const nexts = calendar(p).map((g, i) => { const d = g.dates.find((x) => x > today()); return d ? "المجموعة " + ord[i] + ": " + WD[at(d).getDay()] + " " + dmy(d) : ""; }).filter(Boolean);
      return '<div class="card pl-today"><h3>' + esc(p.stage) + " — اليوم</h3>" + flipCard(p)
        + (App.planTrack ? App.planTrack.weekCard(p, model(p)) : "")
        + (info.length ? dayPanel(p, info, today()) : '<p class="cc-note">لا تدريب اليوم.' + (nexts.length ? " القادم — " + nexts.join("، ") : "") + "</p>")
        + (soon.length ? "<h4>خلال أسبوعين</h4><ul>" + soon.map((x) => "<li><b>" + WD[at(x.date).getDay()] + " " + dmy(x.date) + "</b> — " + esc(x.text) + (gap(today(), x.date) ? " (بعد " + gap(today(), x.date) + " يوماً)" : " (اليوم)") + "</li>").join("") + "</ul>" : "")
        + (clash.length ? '<p class="pl-warn">⚠ أيام تدريب تقع في عطلة مسجّلة: ' + clash.map(dmy).join("، ") + "</p>" : "")
        + '<button type="button" class="btn secondary small" data-pl-open="' + p.id + '">افتح المخطط</button></div>';
    }).join("") + (App.execPlan ? App.execPlan.card() : "");
    if (!host.dataset.ready) { host.dataset.ready = "1"; host.addEventListener("click", (e) => { if (e.target.closest("[data-pl-sheets]")) { const go = document.querySelector('.nav button[data-view="converter"]'); if (go) go.click(); return; } const b = e.target.closest("[data-pl-open]"); if (!b) return; const exec = b.dataset.plOpen === "exec"; if (!exec) curId = b.dataset.plOpen; const nav = document.querySelector('.nav button[data-view="plans"]'); if (nav) nav.click(); if (App.execPlan) { if (exec) App.execPlan.open(); else { const t = document.querySelector('#view-plans [data-pltab="stage"]'); if (t) t.click(); } } }); }
  }

  /* أول يوم ملوَّن في صف النشاط وآخر يوم */
  const spanOf = (f, r) => (r.r.length ? [addDays(f.from, Math.min(...r.r.map((x) => x[0]))), addDays(f.from, Math.max(...r.r.map((x) => x[1])))] : ["", ""]);
  /* تغيير «من» و«إلى»: ما بين التاريخين يبقى كما هو، وما زاد عن المدة السابقة يُلوَّن */
  function setSpan(f, r, key, value) {
    const cur = spanOf(f, r); let from = key === "from" ? value : cur[0], to = key === "to" ? value : cur[1];
    if (!value) return false;
    from = from || value; to = to || value;
    if (from > to) { if (key === "from") to = from; else from = to; }
    const a = gap(f.from, from), b = gap(f.from, to); if (a < 0 || b >= 800) return false;
    if (b >= f.n) f.n = b + 1;
    const on = expand(r.r), lo = on.size ? Math.min(...on) : b + 1, hi = on.size ? Math.max(...on) : b;
    [...on].forEach((i) => { if (i < a || i > b) on.delete(i); });
    for (let i = a; i <= b; i++) if (i < lo || i > hi) on.add(i);
    r.r = ranges(on);
  }

  function editor(p) {
    const f = p.file, rows = f ? f.rows : [];
    return '<div class="pl-edit"><p class="cc-note">اضغط أي خانة لتلوينها أو محوها، ومع Shift تمتدّ من آخر ضغطة. الضغط على صف المجموعة يضيف يوماً تدريبياً أو يحذفه.</p><div class="pl-actions">'
      + '<button type="button" class="btn secondary small" data-pl="undo">↶ تراجع</button><button type="button" class="btn secondary small" data-pl="week">+ أسبوع</button><button type="button" class="btn secondary small" data-pl="addrow">+ نشاط</button>'
      + '<label class="field"><span>أجّل يوم التدريب</span><input type="date" id="pl-post"></label><button type="button" class="btn secondary small" data-pl="postpone">أجّل</button>'
      + '<label class="field"><span>تاريخ قلب الشفت</span><input type="date" id="pl-flip" value="' + (f && f.flip >= 0 ? addDays(f.from, f.flip) : "") + '"></label>'
      + (f && f.computed ? '<button type="button" class="btn secondary small" data-pl="recalc">أعد الحساب من القواعد</button>' : "") + "</div>"
      + (rows.length ? '<table class="ar-grid"><thead><tr><th>النشاط</th><th>مهني/تقني</th><th>من</th><th>إلى</th><th>اللون</th><th></th></tr></thead><tbody>' + rows.map((r, i) => '<tr><td><input data-pl-r="' + i + '|n" value="' + esc(r.n) + '"></td><td><input data-pl-r="' + i + '|c" value="' + esc(r.c) + '"></td><td><input type="date" data-pl-r="' + i + '|from" value="' + spanOf(f, r)[0] + '"></td><td><input type="date" data-pl-r="' + i + '|to" value="' + spanOf(f, r)[1] + '"></td><td><input type="color" data-pl-r="' + i + '|k" value="#' + esc(r.k) + '"></td><td><button type="button" class="conv-link" data-pl="delrow" data-i="' + i + '">✕</button></td></tr>').join("") + "</tbody></table>" : "") + "</div>";
  }

  /* ===== الصفحة ===== */
  function render() {
    const host = $("pl-body"); if (!host) return;
    const all = list(), p = cur(); if (p) curId = p.id;
    const old = host.querySelector(".pl-gantt"), keep = old && { id: host.dataset.plan, x: old.scrollLeft, y: old.scrollTop };
    host.dataset.plan = p ? p.id : "";
    const bar = '<div class="pl-bar"><select id="pl-sel">' + all.map((x) => '<option value="' + x.id + '"' + (x.id === curId ? " selected" : "") + ">" + esc(x.stage) + "</option>").join("") + '</select><button type="button" class="btn" data-pl="new">خطة جديدة</button><label class="btn secondary">📥 استيراد مخطط Excel<input type="file" id="pl-xl" accept=".xlsx" multiple hidden></label>' + (p ? '<button type="button" class="btn secondary" data-pl="copy">مرحلة جديدة من هذه</button><button type="button" class="btn secondary" data-pl="del">حذف</button>' : "") + "</div>";
    if (!p) { host.innerHTML = bar + '<div class="card"><p class="cc-note">لا خطط بعد. اضغط «خطة جديدة».</p></div>'; return; }
    const F = (k, label, type) => '<label class="field"><span>' + label + '</span><input data-pl-f="' + k + '" type="' + (type || "text") + '" value="' + esc(p[k]) + '"></label>';
    const m = p.start || p.file ? model(p) : null, cal = m ? calendar(p) : [], tracks = lines(p.tracks), C = contents(), total = daysOf(p);
    if (m && App.planTrack) m.rows.forEach((r) => { r.mark = App.planTrack.markOf(p, m, r); });
    const clash = m ? conflicts(p) : [], info = picked && picked.id === p.id ? dayInfo(p, picked.date).filter((x) => x.group === picked.group) : [];
    const board = m ? '<div class="card"><h3>' + esc(p.stage) + "</h3>" + status(m)
      + (clash.length ? '<p class="pl-warn">⚠ أيام تدريب تقع في عطلة مسجّلة: ' + clash.map(dmy).join("، ") + ' <button type="button" class="btn small" data-pl="fixoff">أجّلها</button></p>' : "")
      + (p.start && shared(p).length ? '<p class="pl-warn">⚠ المجموعتان تجتمعان في ' + shared(p).length + ' يوماً، أولها ' + dmy(shared(p)[0]) + ': الأيام محفوظة بحساب قلب قديم. <button type="button" class="btn small" data-pl="regroup">صحّح أيام المجموعتين</button></p>' : "")
      + (editing ? editor(p) : "") + gantt(m, editing) + (info.length ? dayPanel(p, info, picked.date) : "") + '<div class="pl-actions"><button type="button" class="btn secondary" data-pl="edit">' + (editing ? "✓ إنهاء التعديل" : "✏ تعديل المخطط") + '</button><button type="button" class="btn" data-pl="xlsx">تصدير المخطط Excel</button>' + (cal.length ? '<button type="button" class="btn" data-pl="docx">تصدير الخطة التدريبية Word</button>' : "") + "</div>"
      + (p.file && p.file.hours.length ? '<table class="ar-grid"><thead><tr><th>البند</th><th>عدد الساعات</th><th>ساعات اليوم</th><th>أيام التدريب</th></tr></thead><tbody>' + p.file.hours.map((h) => "<tr>" + [0, 1, 2, 3].map((k) => "<td>" + esc(h[k]) + "</td>").join("") + "</tr>").join("") + "</tbody></table>" : "") + "</div>"
      : '<div class="card"><p class="cc-note">أدخل «تاريخ البداية» ليُحسب المخطط.</p></div>';
    const setup = p.file
      ? '<div class="card"><h3>بيانات المرحلة</h3><p class="cc-note">تواريخ هذه الخطة وأنشطتها ثابتة كما في المخطط. للتغيير اضغط «تعديل المخطط».</p><div class="grid-fields">' + F("stage", "اسم المرحلة") + F("seats", "متدربون لكل دورة", "number") + F("to", "الخطاب موجّه إلى") + F("signer", "معدّ الخطة") + '</div><label class="field"><span>المسارات (سطر لكل مسار)</span><textarea data-pl-f="tracks" rows="5">' + esc(p.tracks) + "</textarea></label></div>"
      : null;
    host.innerHTML = bar + board + (m && App.planTrack ? App.planTrack.panel(p, m) : "") + (setup || '<div class="card"><h3>بيانات المرحلة</h3><div class="grid-fields">' + F("stage", "اسم المرحلة") + F("start", "تاريخ البداية", "date") + F("total", "ساعات المسار", "number") + F("daily", "ساعات اليوم", "number") + F("intro", "ساعات المهارات الحياتية", "number") + '<label class="field"><span>ساعات التدريب التخصصي المهني/التقني</span><input data-pl-spec type="number" min="0" value="' + (num(p.total, 130) - num(p.intro, 10) - num(p.practical, 40)) + '"></label>' + F("practical", "ساعات التطبيق العملي", "number") + F("swap", "تبديل الدوام بعد اليوم", "number") + F("seats", "متدربون لكل دورة", "number") + F("to", "الخطاب موجّه إلى") + F("signer", "معدّ الخطة") + "</div>"
      + '<p class="cc-note">المجموعة الأولى تبدأ بـ<b>' + patName(p.first) + "</b>، والثانية بالأيام الأخرى. <button type=\"button\" class=\"conv-link\" data-pl=\"swapg\">بدّل</button></p>"
      + '<label class="field"><span>المسارات (سطر لكل مسار)</span><textarea data-pl-f="tracks" rows="5">' + esc(p.tracks) + "</textarea></label></div>"
      + '<div class="card"><h3>الأنشطة المرافقة</h3><p class="cc-note">اترك التاريخين فارغين ليمتد النشاط طول المرحلة.</p><table class="ar-grid"><thead><tr><th>النشاط</th><th>من</th><th>إلى</th><th></th></tr></thead><tbody>'
      + (p.acts || []).map((a, i) => '<tr><td><input data-pl-a="' + i + '|name" value="' + esc(a.name) + '"></td><td><input type="date" data-pl-a="' + i + '|from" value="' + esc(a.from) + '"></td><td><input type="date" data-pl-a="' + i + '|to" value="' + esc(a.to) + '"></td><td><button type="button" class="conv-link" data-pl="delact" data-i="' + i + '">✕</button></td></tr>').join("")
      + '</tbody></table><button type="button" class="btn secondary small" data-pl="addact">+ نشاط</button></div>')
      + '<div class="card"><h3>محتوى المسارات</h3><p class="cc-note">سطر لكل يوم تدريبي (' + total + " يوماً). يُحفظ مرة واحدة ويُستعمل في كل مرحلة. أو استورده من خطة Word سابقة.</p>"
      + '<label class="btn secondary small">📥 استيراد من Word<input type="file" id="pl-imp" accept=".docx" hidden></label>'
      + tracks.map((t) => { const n = lines(C[trackKey(t)]).length; return "<details><summary>" + esc(t) + " — " + (n === total ? "✔ " : "") + n + " من " + total + ' يوماً</summary><textarea class="pl-content" data-pl-c="' + esc(trackKey(t)) + '" rows="10">' + esc(C[trackKey(t)] || "") + "</textarea></details>"; }).join("")
      + "</div>"
      + (cal.length ? '<details class="card"><summary>التقويم يوماً بيوم</summary><div class="ar-grid-wrap"><table class="ar-grid pl-cal"><thead><tr><th>اليوم التدريبي</th>' + cal.map((g, x) => "<th>المجموعة " + ord[x] + "</th>").join("") + "<th>التصنيف</th></tr></thead><tbody>"
        + Array.from({ length: Math.max(...cal.map((g) => g.dates.length)) }, (_, x) => "<tr><td>" + (x + 1) + "</td>" + cal.map((g) => "<td>" + (g.dates[x] ? WD[at(g.dates[x]).getDay()] + " " + dmy(g.dates[x]) : "—") + "</td>").join("") + "<td>" + typeOf(p, x + 1) + "</td></tr>").join("") + "</tbody></table></div></details>" : "");
    /* يمرَّر المخطط وحده إلى اليوم، دون تحريك الصفحة */
    const box = host.querySelector(".pl-gantt"), now = box && box.querySelector("th.now");
    if (box && keep && keep.id === p.id) { box.scrollLeft = keep.x; box.scrollTop = keep.y; }
    else if (now) { const b = box.getBoundingClientRect(), c = now.getBoundingClientRect(); box.scrollLeft += c.left + c.width / 2 - (b.left + b.width / 2); }
  }

  function newPlan(from) {
    const p = from ? Object.assign(JSON.parse(JSON.stringify(from)), { id: "sp" + Date.now().toString(36), stage: from.stage + " (نسخة)", start: "" }) : blank();
    if (from) { const g0 = from.file && calendar(from)[0]; if (g0 && g0.dates.length) p.first = [1, 3].includes(at(g0.dates[0]).getDay()) ? "mw" : "stt"; delete p.file; if (!p.acts || !p.acts.length) p.acts = blank().acts; p.acts.forEach((a) => { a.from = ""; a.to = ""; }); }
    list().unshift(p); curId = p.id; save(); render();
    return p;
  }

  /* شعارا الترويسة نفساهما في بقية مستندات المركز؛ إن تعذّر تحميلهما صدر الملف بدونهما */
  async function logos() {
    const L = App.chairNumbers && App.chairNumbers.LOGOS; if (!L) return [];
    try {
      return await Promise.all([L.right, L.left].map(async (path) => {
        const r = await fetch(path); if (!r.ok) throw new Error(path);
        const u = new Uint8Array(await r.arrayBuffer()), dim = (i) => ((u[i] << 24 | u[i + 1] << 16 | u[i + 2] << 8 | u[i + 3]) >>> 0) || 1;
        return { bytes: u, ratio: dim(16) / dim(20) };
      }));
    } catch (e) { return []; }
  }

  /* ===== Excel ===== */
  async function xlsx(p) {
    if (!window.ExcelJS) throw new Error("تعذّر تحميل مكتبة Excel");
    const m = model(p), days = m.days, cal = calendar(p);
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("خطة " + String(p.stage).replace(/[\\/?*[\]:]/g, " ").slice(0, 25), { views: [{ rightToLeft: true, state: "frozen", xSplit: 3, ySplit: 4, zoomScale: 70 }], pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    const FIRST = 4, LAST = FIRST + days.length - 1, line = { style: "thin", color: { argb: "FF808080" } }, box = { top: line, left: line, bottom: line, right: line };
    const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
    const cell = (r, c, v, opt) => { const x = ws.getCell(r, c); if (v !== undefined) x.value = v; x.border = box; x.alignment = { horizontal: "center", vertical: "middle", wrapText: true, readingOrder: "rtl" }; if (opt && opt.fill) x.fill = fill(opt.fill); x.font = { name: "Sakkal Majalla", size: (opt && opt.size) || 14, bold: !!(opt && opt.bold), color: { argb: (opt && opt.color) || "FF000000" } }; return x; };
    ws.getColumn(1).width = 4; ws.getColumn(2).width = 11; ws.getColumn(3).width = 46;
    for (let c = FIRST; c <= LAST; c++) ws.getColumn(c).width = 3.9;
    ws.mergeCells(1, 1, 1, LAST); cell(1, 1, "الخطة التدريبية ل" + (/^المرحلة|^الدورة/.test(p.stage) ? p.stage.replace(/^ا/, "") : "ـ" + p.stage) + " لمشروع التمكين الاقتصادي للفئات الأشد ضعفاً والأشخاص ذوي الإعاقة في قطاع غزة", { bold: true, size: 20 }); ws.getRow(1).height = 62;
    ws.getCell(1, 1).border = {};
    /* الشعاران على طرفي العنوان */
    (await logos()).forEach((g, i) => { const h = 72, w = Math.round(h * g.ratio), id = wb.addImage({ buffer: g.bytes, extension: "png" }); ws.addImage(id, { tl: { col: i ? LAST - Math.ceil(w / 32) - 0.2 : 0.2, row: 0.05 }, ext: { width: w, height: h } }); });
    ["الشهر", "اليوم", "التاريخ"].forEach((t, i) => { ws.mergeCells(2 + i, 1, 2 + i, 3); cell(2 + i, 1, t, { fill: i < 2 ? "FFFFFF00" : undefined, bold: true }); });
    for (let i = 0, start = 0; i < days.length; i++) {
      const c = FIRST + i, d = at(days[i]), end = i === days.length - 1 || at(days[i + 1]).getMonth() !== d.getMonth();
      cell(3, c, WD[d.getDay()], { fill: isOff(days[i]) ? "FFBFBFBF" : "FFFFFF00", size: 12, bold: true }); ws.getCell(3, c).alignment = { textRotation: 90, horizontal: "center", vertical: "middle" };
      cell(4, c, d.getDate(), { fill: isOff(days[i]) ? "FFBFBFBF" : undefined, bold: true });
      cell(2, c, undefined, { fill: "FFFFFF00", bold: true });
      if (end) { if (i > start) ws.mergeCells(2, FIRST + start, 2, c); const first = ws.getCell(2, FIRST + start), at1 = at(days[start]); first.value = new Date(Date.UTC(at1.getFullYear(), at1.getMonth(), 1)); first.numFmt = "mm/yyyy"; start = i + 1; }
    }
    ws.getRow(2).height = 24; ws.getRow(3).height = 44; ws.getRow(4).height = 22;
    let r = 5;
    const row = (label, opt) => { if (opt && opt.cat !== undefined) { cell(r, 1, opt.n); cell(r, 2, opt.cat); cell(r, 3, label); } else { ws.mergeCells(r, 1, r, 3); cell(r, 1, label, { bold: true }); }
      days.forEach((d, i) => { const v = opt && opt.value ? opt.value(d) : undefined, on = opt && opt.on && opt.on(d); cell(r, FIRST + i, v, { fill: on ? opt.color : isOff(d) ? "FFD9D9D9" : undefined, bold: v !== undefined, color: v !== undefined ? "FFFF0000" : undefined }); }); ws.getRow(r).height = 22; r++; };
    m.groups.forEach((g) => row(g.label, { on: (d) => g.dates.includes(d), value: (d) => g.nums[g.dates.indexOf(d)], color: "FF" + g.color }));
    cell(r, 1, "م", { bold: true }); cell(r, 2, "مهني/ تقني", { bold: true }); cell(r, 3, "الأنشطة", { bold: true });
    days.forEach((d, i) => cell(r, FIRST + i, undefined, {})); ws.getRow(r).height = 22; r++;
    m.rows.forEach((x, i) => row(x.name, { n: i + 1, cat: x.cat, on: (d) => x.on.has(d), color: "FF" + x.color }));
    if (m.flip) cell(4, FIRST + days.indexOf(m.flip), at(m.flip).getDate(), { fill: "FFFF0000", bold: true });
    if (m.flip) { const c = FIRST + days.indexOf(m.flip); ws.mergeCells(r, c, r, Math.min(LAST, c + 9)); const x = ws.getCell(r, c); x.value = "تاريخ قلب المجموعتين (الشفت) " + dmy(m.flip); x.font = { name: "Sakkal Majalla", size: 14, bold: true }; x.alignment = { horizontal: "right", readingOrder: "rtl" }; r++; }
    r += 1;
    const head = ["البند", "عدد الساعات", "ساعات اليوم", "أيام التدريب"], cols = [3, 4, 8, 12], widths = [1, 4, 4, 4];
    const put = (vals, opt) => { vals.forEach((v, i) => { if (widths[i] > 1) ws.mergeCells(r, cols[i], r, cols[i] + widths[i] - 1); cell(r, cols[i], v, opt); }); r++; };
    put(head, { fill: "FFF4B183", bold: true });
    /* كتلة التواريخ والملاحظة أسفل الورقة */
    const tail = () => { r += 2; const training = cal.flatMap((g) => g.dates).sort();
      const dates = [["تاريخ بداية المرحلة التدريبية", days[0]], ["تاريخ قلب المجموعتين (الشفت)", m.flip], ["تاريخ نهاية المرحلة التدريبية", training[training.length - 1] || days[days.length - 1]]].filter((x) => x[1]);
      dates.forEach(([t, d]) => { cell(r, 3, t, { bold: true, size: 16 }); ws.mergeCells(r, 4, r, 12); cell(r, 4, dmy(d), { bold: true, size: 16 }); ws.getRow(r).height = 23; r++; });
      if (cal.length) { r++; ws.mergeCells(r, 3, r, Math.min(LAST, 20)); const x = ws.getCell(r, 3); x.value = "ملاحظة: سيتم عقد الاختبارات النظرية والعملية في آخر أسبوع تدريبي"; x.font = { name: "Sakkal Majalla", size: 14, bold: true }; x.alignment = { horizontal: "right", readingOrder: "rtl" }; }
      return wb.xlsx.writeBuffer(); };
    if (p.file) { p.file.hours.forEach((h) => put([h[0], h[1], h[2] == null ? "" : h[2], h[3] == null ? "" : h[3]])); return tail(); }
    const daily = num(p.daily, 5), parts = [["المهارات الحياتية وريادة الأعمال", num(p.intro, 10)], ["التدريب التخصصي المهني/التقني", num(p.total, 130) - num(p.intro, 10) - num(p.practical, 40)], ["التدريب العملي التطبيقي", num(p.practical, 40)]], r0 = r;
    parts.forEach(([name, h]) => put([name, h, daily, { formula: "D" + r + "/H" + r, result: h / daily }]));
    put(["الإجمالي", { formula: "SUM(D" + r0 + ":D" + (r - 1) + ")", result: num(p.total, 130) }, daily, { formula: "SUM(L" + r0 + ":L" + (r - 1) + ")", result: num(p.total, 130) / daily }], { bold: true });
    return tail();
  }

  /* ===== Word ===== */
  const xml = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const FONT = "Sakkal Majalla";
  function para(text, o) {
    o = o || {};
    const jc = o.center ? "center" : o.both ? "both" : "";
    return "<w:p><w:pPr>" + (o.page ? "<w:pageBreakBefore/>" : "") + '<w:bidi/><w:spacing w:after="' + (o.after == null ? 120 : o.after) + '"/>' + (jc ? '<w:jc w:val="' + jc + '"/>' : "") + '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="' + FONT + '" w:hAnsi="' + FONT + '" w:cs="' + FONT + '"/>' + (o.bold ? "<w:b/><w:bCs/>" : "") + (o.color ? '<w:color w:val="' + o.color + '"/>' : "") + '<w:sz w:val="' + (o.size || 28) + '"/><w:szCs w:val="' + (o.size || 28) + '"/><w:rtl/></w:rPr><w:t xml:space="preserve">' + xml(text) + "</w:t></w:r></w:p>";
  }
  function table(rows, widths, fillOf) {
    const b = (t) => "<w:" + t + ' w:val="single" w:sz="4" w:space="0" w:color="9BB8B3"/>';
    return '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="' + widths.reduce((a, x) => a + x, 0) + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(b).join("") + "</w:tblBorders></w:tblPr><w:tblGrid>" + widths.map((w) => '<w:gridCol w:w="' + w + '"/>').join("") + "</w:tblGrid>"
      + rows.map((r, i) => "<w:tr>" + (!i ? "<w:trPr><w:tblHeader/></w:trPr>" : "") + r.map((c, j) => { const f = !i ? "0F4C5C" : (fillOf ? fillOf(i, j, r) : j === 0 ? "DCE9E7" : ""); return '<w:tc><w:tcPr><w:tcW w:w="' + widths[j] + '" w:type="dxa"/>' + (f ? '<w:shd w:val="clear" w:color="auto" w:fill="' + f + '"/>' : "") + '<w:vAlign w:val="center"/></w:tcPr>' + para(c, { after: 0, size: 26, bold: !i || j === 0, center: !i || String(c).length < 22, color: !i ? "FFFFFF" : "" }) + "</w:tc>"; }).join("") + "</w:tr>").join("") + "</w:tbl>" + para("", { after: 0, size: 16 });
  }
  /* ملف Word بسيط من فقرات وجداول */
  function plainDocx(body) {
    const zip = new window.JSZip();
    zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="900" w:bottom="1000" w:left="900"/><w:bidi/></w:sectPr></w:body></w:document>');
    return zip.generateAsync({ type: "uint8array" });
  }
  const TYPE_FILL = (t) => (/حياتية/.test(t) ? "FBF3E3" : /عملي/.test(t) ? "FDECEC" : "E8F3F1");
  /* ترويسة بالشعارين واسم المركز، تتكرر في كل صفحة */
  function headerXml(marks) {
    const img = (g, i) => { const cy = 720000, cx = Math.round(cy * g.ratio); return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + (i + 1) + '" name="logo' + i + '"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + i + '" name="l' + i + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img' + i + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'; };
    const td = (w, inner) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + inner + "</w:tc>";
    const pic = (i, jc) => "<w:p><w:pPr><w:jc w:val=\"" + jc + '"/></w:pPr>' + (marks[i] ? img(marks[i], i) : "") + "</w:p>";
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="9900" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders><w:bottom w:val="single" w:sz="12" w:space="0" w:color="0F4C5C"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="2200"/><w:gridCol w:w="5500"/><w:gridCol w:w="2200"/></w:tblGrid><w:tr>'
      + td(2200, pic(0, "center")) + td(5500, para("المركز السعودي للثقافة والتراث", { center: true, bold: true, size: 30, after: 0, color: "0F4C5C" }) + para("الشريك التنفيذي لمركز الملك سلمان للإغاثة والأعمال الإنسانية", { center: true, size: 22, after: 0 }) + para("مركز مسارات التمكين للتدريب والتطوير", { center: true, size: 24, after: 0 })) + td(2200, pic(1, "center")) + "</w:tr></w:tbl>" + para("", { after: 0, size: 12 }) + "</w:hdr>";
  }
  async function docx(p) {
    if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
    const cal = calendar(p), tracks = lines(p.tracks), total = daysOf(p), daily = num(p.daily, 5), C = contents(), swap = num(p.swap, 13);
    const intro = num(p.intro, 10), prac = num(p.practical, 40), spec = num(p.total, 130) - intro - prac, first = cal.flatMap((g) => g.dates).sort()[0];
    const range = (a, b) => "اليوم " + a + " - " + b;
    const names = tracks.map((t) => t.replace(/^مسار\s*/, ""));
    const before = (g) => g.dates.filter((d) => d <= lastBeforeFlip(p)).length;
    const head = (t, o) => para(t, Object.assign({ bold: true, size: 32, color: "0F4C5C" }, o));
    const groupText = (g, i) => (p.file ? g.label + "، من " + dmy(g.dates[0]) + " إلى " + dmy(g.dates[g.dates.length - 1]) : patName(g.base) + " (تبدأ بها المجموعة ثم تنتقل إلى " + patName(g.then) + " عند قلب الدوام في " + dmy(flipDate(p, cal)) + ")");
    let body = para("بسم الله الرحمن الرحيم", { center: true, bold: true });
    if (p.to) body += para("سعادة " + p.to + " حفظه الله ورعاه،،،", { bold: true }) + para("رئيس المركز السعودي للثقافة والتراث", { bold: true });
    body += para("الموضوع: الخطة التدريبية لمشروع التمكين الاقتصادي — " + p.stage + " والتي ستبدأ في " + dmy(first), { center: true, bold: true })
      + para("نهديكم أطيب التحيات، ونتمنى أن يصلكم كتابنا وأنتم تنعمون بالصحة والعافية. وبالإشارة إلى الموضوع أعلاه نضع بين أيديكم الخطة التدريبية التفصيلية للمسارات.", { both: true })
      + head("أولاً: الخطة التدريبية التفصيلية للمسارات")
      + table([["البند", "التوضيح"], ["عدد المسارات التدريبية", tracks.length + " مسارات (" + names.join("، ") + ")"], ["عدد الساعات التدريبية لكل مسار", num(p.total, 130) + " ساعة تدريبية"], ["عدد ساعات التدريب اليومية", daily + " ساعات/اليوم"], ["عدد الأيام التدريبية لكل مسار", total + " يوم تدريبي"], ["تاريخ بداية الدورة", dmy(first)], ["أيام العطلة الأسبوعية", "الجمعة والسبت من كل أسبوع"]].concat(cal.map((g, i) => ["المجموعة التدريبية " + ord[i], groupText(g, i)])), [3400, 6400])
      + head("ثانياً: مقدمة عامة عن الخطة التدريبية")
      + para("تأتي هذه الخطة في إطار مشروع التمكين الاقتصادي للفئات الأشد ضعفاً والأشخاص ذوي الإعاقة في قطاع غزة، وتهدف إلى إكساب المستفيدين مهارات مهنية وتقنية تؤهلهم لدخول سوق العمل وإطلاق مشاريعهم الصغيرة.", { both: true })
      + para("المسارات التدريبية:") + names.map((t) => para("•  مسار " + t, { after: 40 })).join("")
      + head("ثالثاً: الإطار العام لكل مسار تدريبي")
      + table([["البند", "التفاصيل"], ["إجمالي ساعات المسار", num(p.total, 130) + " ساعة تدريبية"], ["المهارات الحياتية وريادة الأعمال", intro + " ساعات (" + range(1, intro / daily) + ")"], ["التدريب التخصصي المهني/التقني", spec + " ساعة (" + range(intro / daily + 1, total - prac / daily) + ")"], ["التدريب العملي التطبيقي", prac + " ساعة (" + range(total - prac / daily + 1, total) + ")"], ["إجمالي عدد الأيام التدريبية", total + " يوم تدريبي"], ["عدد الساعات اليومية", daily + " ساعات/اليوم"], ["عدد المتدربين/ات لكل دورة", num(p.seats, 25) + " متدرباً/ة"]], [3400, 6400])
      + head("رابعاً: آلية توزيع المجموعات ونظام التبديل (الشفت)")
      + cal.map((g, i) => para("المجموعة التدريبية " + ord[i], { bold: true }) + (p.file
        ? para("•  " + g.label + "، من " + dmy(g.dates[0]) + " إلى " + dmy(g.dates[g.dates.length - 1]) + ".")
        : para("•  الأيام 1 - " + before(g) + ": الدوام أيام " + patName(g.base) + ".") + para("•  بتاريخ " + dmy(flipDate(p, cal)) + " يتم تبديل (شفت) دوام المجموعتين معاً.") + para("•  الأيام " + (before(g) + 1) + " - " + total + ": الدوام أيام " + patName(g.then) + "."))).join("")
      + head("خامساً: التقويم التدريبي", { page: true })
      + table([["اليوم التدريبي", "تاريخ المجموعة الأولى", "يوم الأسبوع", "تاريخ المجموعة الثانية", "يوم الأسبوع", "تصنيف الساعات"]].concat(Array.from({ length: total }, (_, i) => [String(i + 1)].concat([0, 1].flatMap((k) => { const g = cal[k]; return g && g.dates[i] ? [dmy(g.dates[i]), WD[at(g.dates[i]).getDay()]] : ["—", "—"]; }), [typeOf(p, i + 1)]))), [900, 1600, 1200, 1600, 1200, 3300], (i, j, r) => TYPE_FILL(r[5]));
    tracks.forEach((t, i) => {
      const rows = lines(C[trackKey(t)]);
      if (rows.length) body += head((i + 1) + ". " + t, { page: true }) + table([["اليوم", "تصنيف الساعات", "محتوى اليوم التدريبي (" + daily + " ساعات)"]].concat(Array.from({ length: total }, (_, k) => [String(k + 1), typeOf(p, k + 1), rows[k] || ""])), [800, 2600, 6400], (n, j, r) => TYPE_FILL(r[1]));
    });
    if (p.signer) body += para("معدّ الخطة: " + p.signer, { bold: true }) + para("مدير مركز مسارات التمكين للتدريب والتطوير", { bold: true });
    const marks = await logos(), zip = new JSZip(), R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PR = "http://schemas.openxmlformats.org/package/2006/relationships";
    const rels = (list) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + PR + '">' + list.map(([id, type, target]) => '<Relationship Id="' + id + '" Type="' + R + "/" + type + '" Target="' + target + '"/>').join("") + "</Relationships>";
    zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>');
    zip.file("_rels/.rels", rels([["rId1", "officeDocument", "word/document.xml"]]));
    zip.file("word/_rels/document.xml.rels", rels([["hdr", "header", "header1.xml"]]));
    zip.file("word/header1.xml", headerXml(marks));
    marks.forEach((g, i) => zip.file("word/media/logo" + i + ".png", g.bytes));
    if (marks.length) zip.file("word/_rels/header1.xml.rels", rels(marks.map((g, i) => ["img" + i, "image", "media/logo" + i + ".png"])));
    zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="' + R + '"><w:body>' + body + '<w:sectPr><w:headerReference w:type="default" r:id="hdr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1900" w:right="1000" w:bottom="1000" w:left="1000" w:header="400" w:footer="400" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>');
    return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }

  /* ===== استيراد محتوى المسارات من خطة Word: كل جدول «اليوم | تصنيف | محتوى» يُنسب لآخر مسار ذُكر قبله ===== */
  async function importDocx(buf) {
    const NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const doc = new DOMParser().parseFromString(await (await JSZip.loadAsync(buf)).file("word/document.xml").async("string"), "application/xml");
    const text = (n) => [...n.getElementsByTagNameNS(NS, "t")].map((x) => x.textContent).join("");
    const kids = (n, tag) => [...n.childNodes].filter((c) => c.namespaceURI === NS && c.localName === tag);
    let head = ""; const found = {};
    [...doc.getElementsByTagNameNS(NS, "body")[0].childNodes].forEach((n) => {
      if (n.localName === "p") { const t = text(n); if (/مسار/.test(t) && t.length < 120) head = t; return; }
      if (n.localName !== "tbl") return;
      const rows = kids(n, "tr").map((tr) => kids(tr, "tc").map((tc) => text(tc).trim()));
      if (!head || !rows[0] || !/^اليوم/.test(rows[0][0]) || !/محتوى/.test(rows[0][2] || "")) return;
      found[trackKey(head)] = rows.slice(1).map((r) => r[2] || "").join("\n"); head = "";
    });
    const keys = Object.keys(found);
    if (keys.length) { Object.assign(contents(), found); save(); }
    return keys.length;
  }

  /* ===== الأحداث ===== */
  async function onClick(e) {
    const b = e.target.closest("[data-pl]"); if (!b) return;
    const act = b.dataset.pl, p = cur();
    if (act === "new") return void newPlan();
    if (!p) return;
    if (act === "copy") return void newPlan(p);
    if (act === "edit") { editing = !editing; last = null; return void render(); }
    if (act === "cell") {
      const kind = b.dataset.k, i = +b.dataset.i, day = +b.dataset.d;
      if (!editing) { const date = model(p).days[day]; picked = { id: p.id, group: i, date }; return void render(); }
      if (kind === "g") toggleDay(p, i, day);
      else {
        const m = model(p), value = !m.rows[i].on.has(m.days[day]);
        if (e.shiftKey && last && last.i === i && last.id === p.id) change(p, (f) => { const on = expand(f.rows[i].r); for (let d = Math.min(last.day, day); d <= Math.max(last.day, day); d++) if (last.value) on.add(d); else on.delete(d); f.rows[i].r = ranges(on); });
        else { paint(p, i, day, value); last = { id: p.id, i, day, value }; }
      }
      return void render();
    }
    if (act === "undo") { if (!undoLast(p)) App.ui.toast("لا شيء للتراجع عنه"); return void render(); }
    if (act === "regroup") { if (!regroup(p)) App.ui.toast("تعذّر التصحيح: تاريخ البداية لا يطابق المخطط"); return void render(); }
    if (act === "week") { change(p, (f) => grow(f, f.n + 7)); return void render(); }
    if (act === "addrow") { change(p, (f) => { f.rows.push({ n: "نشاط جديد", c: "", k: "C9C9FF", r: [] }); }); return void render(); }
    if (act === "delrow") { change(p, (f) => { f.rows.splice(+b.dataset.i, 1); }); return void render(); }
    if (act === "recalc") { if (!window.confirm("تُلغى تعديلاتك على المخطط ويُحسب من جديد من القواعد. متابعة؟")) return; delete p.file; p.edited = false; undo = []; }
    else if (act === "postpone" || act === "fixoff") {
      const date = $("pl-post") && $("pl-post").value, dates = act === "fixoff" ? conflicts(p) : date ? [date] : [];
      if (!dates.length) return void App.ui.toast("اختر تاريخ اليوم المراد تأجيله");
      const n = postpone(p, dates); App.ui.toast(n ? "أُجّل " + n + " يوم تدريبي" : "لا تدريب في هذا التاريخ");
      return void render();
    }
    else if (act === "del") { if (!window.confirm("حذف «" + p.stage + "»؟")) return; list().splice(list().indexOf(p), 1); curId = ""; }
    else if (act === "swapg") p.first = p.first === "mw" ? "stt" : "mw";
    else if (act === "addact") (p.acts = p.acts || []).push({ name: "", from: "", to: "" });
    else if (act === "delact") p.acts.splice(+b.dataset.i, 1);
    else {
      try {
        if (act === "xlsx") App.ui.download("الخطة التدريبية - " + p.stage + ".xlsx", new Blob([await xlsx(p)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
        else if (act === "docx") App.ui.download("الخطة التدريبية - " + p.stage + ".docx", await docx(p));
      } catch (err) { App.ui.toast("تعذّر التصدير: " + err.message); }
      return;
    }
    save(); render();
  }
  async function onChange(e) {
    const el = e.target, p = cur();
    if (el.id === "pl-sel") { curId = el.value; return void render(); }
    if (el.dataset.trk) { if (p && App.planTrack.onChange(p, el) && el.dataset.trk !== "note") render(); return; }
    if (el.id === "trk-from" || el.id === "trk-to") return;
    if (el.id === "pl-xl") {
      const done = [], bad = [];
      for (const f of el.files || []) { try { done.push((await importXlsx(await f.arrayBuffer(), f.name)).stage); } catch (err) { bad.push(f.name + ": " + err.message); } }
      App.ui.toast((done.length ? "استُوردت: " + done.join("، ") : "") + (bad.length ? " تعذّر: " + bad.join("، ") : ""));
      return void render();
    }
    if (el.id === "pl-imp") {
      const f = el.files && el.files[0]; if (!f) return;
      try { const n = await importDocx(await f.arrayBuffer()); App.ui.toast(n ? "استُورد محتوى " + n + " مسار" : "لم أجد جداول «اليوم | تصنيف الساعات | محتوى» في الملف"); }
      catch (err) { App.ui.toast("تعذّرت قراءة الملف"); }
      return void render();
    }
    if (!p) return;
    if (el.id === "pl-post") return;
    /* التخصصي هو ما بقي من ساعات المسار؛ تعديله يغيّر المجموع */
    if (el.hasAttribute("data-pl-spec")) { const total = String(num(p.intro, 10) + (Number(el.value) || 0) + num(p.practical, 40)); if (App.planTrack && String(p.total) !== total) App.planTrack.log(p, "تعديل بيانات المرحلة"); p.total = total; save(); return void render(); }
    if (el.id === "pl-flip") { change(p, (f) => { const i = el.value ? gap(f.from, el.value) : -1; if (i >= f.n) return false; f.flip = i < 0 ? -1 : i; }); return void render(); }
    if (el.dataset.plR && /\|(from|to)$/.test(el.dataset.plR)) {
      const [i, k] = el.dataset.plR.split("|");
      if (!change(p, (f) => (f.rows[i] ? setSpan(f, f.rows[i], k, el.value) : false)) && el.value) App.ui.toast("اختر تاريخاً من بداية الخطة فصاعداً");
      return void render();
    }
    if (el.dataset.plR) { const [i, k] = el.dataset.plR.split("|"); change(p, (f) => { if (!f.rows[i]) return false; f.rows[i][k] = k === "k" ? el.value.slice(1).toUpperCase() : el.value; }); return void render(); }
    if (App.planTrack && el.dataset.plF && el.dataset.plF !== "to" && String(p[el.dataset.plF]) !== el.value) App.planTrack.log(p, "تعديل بيانات المرحلة");
    if (el.dataset.plF) p[el.dataset.plF] = el.value;
    else if (el.dataset.plA) { const [i, k] = el.dataset.plA.split("|"); if (p.acts[i]) p.acts[i][k] = el.value; }
    else if (el.dataset.plC) contents()[el.dataset.plC] = el.value;
    else return;
    save();
    if (!el.dataset.plA) render();
  }
  function init() {
    const host = $("pl-body"); if (!host || host.dataset.ready) return;
    host.dataset.ready = "1"; host.addEventListener("click", onClick); host.addEventListener("change", onChange);
    host.addEventListener("click", async (e) => { const p = cur(); if (p && App.planTrack && e.target.closest("[data-trk-act]") && await App.planTrack.onClick(p, model(p), e)) render(); });
    host.addEventListener("toggle", (e) => { if (e.target.id === "pl-track") App.planTrack.toggled(e.target.open); }, true);
  }

  App.plans = { kit: { para: (t, o) => para(t, o), table: (r, w) => table(r, w), file: (body) => plainDocx(body) }, cells: { colorOf, val, txt }, sheetDates, flipNotice, render: () => { init(); render(); }, dashboard, paint, toggleDay, postpone, conflicts, upcoming, dayInfo, undoLast, create: newPlan, calendar, model, parseXlsx, importXlsx, typeOf, xlsx, docx, importDocx, trackKey, _cur: cur };
})(window.App = window.App || {});
