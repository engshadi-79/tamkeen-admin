/* اختبارات واجهة «أوامر المركز» — تُنفَّذ داخل الصفحة نفسها بوكيل وهمي (بلا إضافة ولا نظام مركز).
   يقرؤها ui.js كنص ويشغّلها. كل فحص: ok(الاسم، الشرط، تفصيل). */
async function suite() {
  const R = []; window.__R = R;
  const ok = (n, c, d) => R.push((c ? "✓ " : "✗ ") + n + (d ? " — " + d : ""));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const c = App.centerCmd, b = document.getElementById("cc-body");
  localStorage.clear();

  const SH = ["الطالب", "المسار / الدورة", "المجموعة / المدرب", "الدرجات"];
  const MH = ["الطالب", "الاستبيان", "المسار", "الدورة", "المجموعة", "المحافظة", "الجوال", "حالة تعبئة الاستبيان", "حالة الطالب"];
  const S1 = "مسار الحلاقة الرجالية المرحلة الأولى", S2 = "مسار الحلاقة الرجالية المرحلة الثانية", S3 = "مسار الحلاقة الرجالية المرحلة الثالثة";
  const mk = (n, id, ph, stu, course, grp) => ({ cells: [n + " لا يوجد اسم إنجليزي STU-" + stu + " - " + id + " - " + ph, course, grp, "x"] });
  const calls = [];
  let DATA = [], MISSING = {}, PLEDGED = [], SUBS = [], PARTIAL = false;
  const agent = {
    isReady: () => true, ready: async () => true, version: () => "1.5.7", stop() { calls.push("stop"); },
    run: async (cmds, opts) => {
      const res = cmds.map((cm) => {
        calls.push((cm.source || cm.type) + (cm.params && cm.params.status ? ":" + cm.params.status : ""));
        calls.last = cm.params;
        (calls.plist = calls.plist || []).push(cm.params);
        if (cm.type === "attendance") { const mkS = (id, d, st) => ({ id, title: "جلسة " + id, track: "مسار الحلاقة الرجالية المرحلة الثانية", group: "G2", trainer: "مدرب", date: d, rows: [{ sid: "1", name: "طالب كثير الغياب", stu: "STU-1-1", status: st }, { sid: "2", name: "طالب منتظم", stu: "STU-2-2", status: id === 4 ? "excused" : "present" }] }); return { type: "attendance", label: cm.label, params: cm.params, listed: 4, truncated: false, note: "", sessions: [mkS(1, "2026-11-08", "absent"), mkS(2, "2026-11-09", "absent"), mkS(3, "2026-11-10", "absent"), mkS(4, "2026-11-11", "absent")] }; }
        if (cm.type === "page") return { type: "page", source: cm.source, label: cm.label, params: cm.params, stats: [{ label: "إرسالاً", value: "137" }], filters: [{ name: "status", label: "الحالة", type: "select", value: "", options: [{ v: "", t: "الكل" }, { v: "completed", t: "مكتمل" }] }, { name: "training_group_id", label: "المجموعة", type: "select", value: "", options: [{ v: "", t: "كل المجموعات" }, { v: "5", t: "G1 - د. أحمد" }, { v: "6", t: "G2 - د. سارة" }] }, { name: "track_id", label: "المسار", type: "select", value: "", options: [{ v: "", t: "الكل" }, { v: "1", t: "مسار الحلاقة الرجالية" }, { v: "2", t: "مسار التسويق الرقمي" }] }, { name: "training_course_id", label: "الدورة التدريبية", type: "select", value: "", options: [{ v: "", t: "كل الدورات" }, { v: "9", t: "المرحلة الثانية - مسار الحلاقة الرجالية" }, { v: "10", t: "المرحلة الأولى - مسار الحلاقة الرجالية" }, { v: "11", t: "المرحلة الثانية - مسار التطريز والخياطة" }] }],
          tables: [{ title: "حسب المسار والمرحلة", heads: ["المسار", "المرحلة", "عدد الإرسالات"], rows: [{ cells: ["الحلاقة الرجالية", "الأولى", "40"] }, { cells: ["الحلاقة الرجالية", "الثانية", "30"] }, { cells: ["التجميل النسائي - كوافير", "الثانية", "55"] }, { cells: ["التطريز والخياطة", "الثالثة", "12"] }] },
                   { title: "حسب الحالة", heads: ["الحالة", "العدد"], rows: [{ cells: ["مكتمل", "100"] }, { cells: ["جزئي", "37"] }] }], text: "" };
        if (cm.type === "lookup") {
          const rows = DATA.slice(0, 1);
          return { type: "lookup", label: "", items: [{ q: cm.items[0].q, count: rows.length, heads: SH.concat(cm.details ? ["تاريخ الميلاد"] : []), rows: rows.map((r) => ({ id: "1", cells: r.cells.concat(cm.details ? ["1998-05-20"] : []) })) }] };
        }
        if (cm.source === "missing") { const l = MISSING[cm.params.evaluation_type] || []; return { type: "list", heads: MH, rows: l.length ? l : [{ cells: ["لا يوجد طلاب مطابقون لم يعبئوا هذا النوع من الاستبيانات."] }] }; }
        if (cm.source === "pledges") return { type: "list", heads: ["الطالب", "المسار / المجموعة", "تاريخ الاعتماد", "مصدر الاعتماد"], rows: PLEDGED };
        if (cm.source === "submissions") return { type: "list", heads: ["الطالب", "النموذج", "المسار", "الدورة", "المجموعة", "الدرجة", "تاريخ الإرسال"], rows: SUBS };
        return { type: "list", heads: SH, rows: cm.params && cm.params.track_id === "1" ? DATA : cm.params && cm.params.q ? DATA : [] };
      });
      if (PARTIAL && opts && opts.onPartial) for (let i = 0; i < res.length; i++) { opts.onPartial(i, res[i]); await wait(40); }
      return { results: res };
    },
  };
  App.centerAgent = agent;
  if (App.centerCmd.shared) App.centerCmd.shared.off(true);
  const mrow = (n, id, ph, stu, g) => ({ cells: [n + " STU-" + stu + " - " + id + " - " + ph, "استبانة", "مسار الحلاقة الرجالية", "المرحلة الثانية", g, "غزة", ph, "لم يعبّئ", "نشط"] });
  const run = async (mode, btn, ms) => { c.state.mode = mode; c.render(); b.querySelector('[data-cc="' + btn + '"]').click(); await wait(ms || 700); };

  // ===== 1) الجدول الموحّد =====
  c.state.mode = "report";
  c.state.results = { results: [{ type: "list", heads: ["الاسم", "رقم الهوية"], rows: Array.from({ length: 130 }, (_, i) => ({ cells: ["طالب " + String(i + 1).padStart(3, "0") + (i % 10 === 0 ? " الشاعر" : ""), "40" + (1000000 + i)] })) }] };
  c.state.labels = ["اختبار"]; c.render();
  const body = () => b.querySelector(".cc-tbl-body");
  {   // «جهّز النماذج»: ينتقل إلى صفحة «المحوّل» ويسلّمها البيانات والقوالب المختارة
    const ouse = App.converter.useData, oh = location.hash, otp = c.state.tpls, opk = c.state.tplPick; let got = null;
    App.converter.useData = async (h, r, l, o) => { got = { h, n: r.length, o, hash: location.hash }; };
    c.state.tpls = [{ id: "t1", name: "قالب 1", format: "docx" }, { id: "t2", name: "قالب 2", format: "xlsx" }]; c.state.tplPick = ["t1", "t2"]; c.state.open.forms = true; c.render();
    const tf = b.querySelector('[data-cc="to-forms"]');
    ok("زر «جهّز النماذج (2 قوالب)» مفعّل", !!tf && !tf.disabled && /2/.test(tf.textContent), tf && tf.outerHTML.slice(0, 120));
    tf.click(); for (let i = 0; i < 20 && !got; i++) await wait(50);
    ok("«جهّز النماذج» ينقلك إلى صفحة «المحوّل» ويسلّمها 130 صفاً والقالبين", !!got && got.hash === "#converter" && got.n === 130 && got.o.templateIds.join() === "t1,t2" && got.o.autoParse === true, JSON.stringify(got && { hash: got.hash, n: got.n, o: got.o }));
    App.converter.useData = ouse; c.state.tpls = otp; c.state.tplPick = opk; location.hash = oh || "#center"; await wait(150); c.render();
  }
  ok("الجدول: 50 صفاً في الصفحة و3 صفحات", body().querySelectorAll("tbody tr").length === 50 && /3/.test((b.querySelector(".cc-pager span") || {}).textContent || ""));
  const q = b.querySelector("[data-tbl-q]"); q.value = "الشاعر"; q.dispatchEvent(new Event("input", { bubbles: true }));
  ok("الجدول: البحث يحصر النتائج (13)", body().querySelectorAll("tbody tr").length === 13);
  q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true }));
  b.querySelectorAll("th[data-tbl-sort]")[0].click(); b.querySelectorAll("th[data-tbl-sort]")[0].click();
  ok("الجدول: الفرز التنازلي", /طالب 130/.test(body().querySelector("tbody td").textContent));

  // ===== 2) إخفاء الأرقام =====
  b.querySelector('[data-cc="toggle-mask"]').click();
  ok("إخفاء الهوية في العرض", /\*/.test(b.querySelector(".cc-results tbody td:nth-child(2)").textContent));
  b.querySelector('[data-cc="toggle-mask"]').click();

  // ===== 3) فصل المجموعة/المدرب =====
  const gs = c.expand({ type: "list", heads: SH, rows: ["S3G2 -", "G1 ورود بركات علي", "المجموعة الاولى", "G1 - د. أحمد"].map((g, i) => ({ cells: [" x STU-1 - 40" + i + " - 059", S2, g, "x"] })) });
  const gi = gs.heads.indexOf("المجموعة"), ti = gs.heads.indexOf("المدرب");
  ok("المجموعة والمدرب يُفصلان", gs.rows.map((x) => x.cells[gi] + "|" + x.cells[ti]).join(";") === "S3G2|;G1|ورود بركات علي;المجموعة الاولى|;G1|د. أحمد");

  // ===== 4) فحص البيانات =====
  DATA = [mk("أحمد خالد علي أبو نصير", "401000001", "0591000001", "1", S3, "S3G1 - "), mk("جلال سعيد", "403000003", "059", "3", S3, " - "), mk("هدى فؤاد حسين قاسم", "4050000", "0595000005", "5", S1, "G1 - "), mk("دينا نصر عمر الشاعر", "401000001", "0594000004", "4", S2, "G2 - ")];
  calls.length = 0; c.state.dq = Object.assign(c.state.dq, { tracks: ["1"], stages: [], out: null });
  ok("فحص البيانات: الحالة الافتراضية نشط", c.state.dq.status === "active");
  await run("dq", "run-dq");
  ok("فحص البيانات: يرسل status=active", calls.includes("list:active"));
  const dq = c.state.dq.out;
  ok("فحص البيانات: هوية مكررة (2) وقصيرة وجوال وبلا مجموعة واسم قصير", dq.byType.dupId === 2 && dq.byType.badId === 1 && dq.byType.noPhone === 1 && dq.byType.noGroup === 1 && dq.byType.shortName === 1, JSON.stringify(dq.byType));
  c.state.dq.stages = ["المرحلة الأولى"]; await run("dq", "run-dq");
  ok("فحص البيانات: المرحلة الأولى وحدها", c.state.dq.out.total === 1 && c.state.dq.out.byType.badId === 1);
  c.state.dq.stages = [];

  // ===== 5) التقرير الشامل وملف التذكير =====
  DATA = [mk("أحمد علي سالم الشاعر", "401", "0591", "1", S2, "G1 - "), mk("بسمة خالد سعيد حسن", "402", "597222222", "2", S2, "G1 - "), mk("جلال سعيد حسن الشاعر", "403", "0593", "3", S2, "G1 - "), mk("دينا نصر عمر الشاعر", "404", "0594", "4", S2, "G1 - ")];
  MISSING = { pre: [mrow("أحمد علي سالم الشاعر", "401", "0591", "1", "G1"), mrow("بسمة خالد سعيد حسن", "402", "597222222", "2", "G1")], post: [mrow("بسمة خالد سعيد حسن", "402", "597222222", "2", "G1"), mrow("جلال سعيد حسن الشاعر", "403", "0593", "3", "G1")] };
  PLEDGED = [{ cells: ["دينا نصر عمر الشاعر 404 · 0594", "x", "x", "x"] }];
  SUBS = [{ cells: ["بسمة خالد سعيد حسن STU-2", "استبانة - قبلي", "مسار الحلاقة الرجالية", "المرحلة الثانية", "G1", "4.5", "2026-11-01"] }];
  c.state.mis = Object.assign(c.state.mis, { kind: "all", tracks: ["1"], stages: [], status: "active", verify: true, out: null, msg: "" });
  await run("missing", "run-mis", 1100);
  const all = c.state.mis.out;
  const byName = (n) => (all.rows.find((x) => x.name.startsWith(n)) || { flags: {} }).flags;
  ok("الشامل: ثلاثة طلاب، والقبلي لبسمة استُبعد بالتحقق", all.rows.length === 3 && !byName("بسمة").pre && byName("بسمة").post && byName("أحمد").pre && byName("جلال").post, all.rows.map((x) => x.name.split(" ")[0] + ":" + Object.keys(x.flags).join("+")).join(" | "));
  const rd = b.querySelector("[data-open=remind]"); if (rd) { rd.open = true; rd.dispatchEvent(new Event("toggle")); }
  let cap = null; const od = App.ui.download; App.ui.download = (n, blob) => { cap = { n, blob }; };
  b.querySelector('[data-cc="export-remind"]').click(); await wait(500); App.ui.download = od;
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await cap.blob.arrayBuffer());
  const rows = []; wb.worksheets[0].eachRow((r) => rows.push(r.values.slice(1).map(String)));
  ok("ملف التذكير: جوال بلا صفر يُصحَّح، ورسالة بالنواقص", rows.some((r) => r[2] === "0597222222" && /البعدي/.test(r[5])), rows.length - 1 + " رسالة");

  // ===== 5ب) اختيار أكثر من استبيان: القبلي والتعهد معاً ← صف لكل طالب بعمودين، وExcel بورقة للكل وورقة لكل واحد =====
  {
    c.state.mode = "missing"; c.state.mis = Object.assign(c.state.mis, { kind: "pre", picks: ["pre"], out: null }); c.render();
    const pk = (v) => b.querySelector('[data-mis="pick"][value="' + v + '"]');
    ok("الاستبيانات والتعهد مربعات اختيار (يُختار أكثر من واحد)، والشامل والأولوية خياران منفصلان", !!pk("pre") && pk("pre").type === "checkbox" && pk("pre").checked && !!pk("pledge") && !!b.querySelector('[data-mis="kind"][value="all"]'), "ui");
    pk("pledge").checked = true; pk("pledge").dispatchEvent(new Event("change", { bubbles: true })); await wait(80);
    ok("اختيار القبلي والتعهد: نوع «pick» بهما، والملاحظة تذكرهما", c.state.mis.kind === "pick" && c.state.mis.picks.slice().sort().join() === "pledge,pre" && /استبيان قبلي، التعهد/.test(b.querySelector("#cc-mis").textContent), JSON.stringify(c.state.mis.picks));
    await run("missing", "run-mis", 1100);
    const po = c.state.mis.out;
    ok("النتيجة: أعمدة القبلي والتعهد فقط (لا بعدي ولا قياس أثر)", !!po && po.kind === "pick" && po.picks.join() === "pre,pledge" && po.rows.every((x) => !x.flags.post && !x.flags.impact) && po.rows.some((x) => x.flags.pre) && /استبيان قبلي/.test(b.querySelector('[data-tblbox="mis"] thead').textContent) && !/استبيان بعدي/.test(b.querySelector('[data-tblbox="mis"] thead').textContent), JSON.stringify(po && po.rows.map((x) => x.name.split(" ")[0] + ":" + Object.keys(x.flags).join("+"))));
    let xc = null; const odl = App.ui.download; App.ui.download = (n, blob) => { xc = { n, blob }; };
    b.querySelector('[data-cc="export-mis"]').click(); for (let i = 0; i < 30 && !xc; i++) await wait(100); App.ui.download = odl;
    const xw = new ExcelJS.Workbook(); if (xc) await xw.xlsx.load(await xc.blob.arrayBuffer());
    ok("Excel: ورقة «الكل» وورقة لكل استبيان مختار", !!xc && /قبلي و/.test(xc.n) && xw.worksheets.map((w) => w.name).join("|") === "الكل|ناقصهم استبيان قبلي|ناقصهم التعهد", xc ? xc.n + " · " + xw.worksheets.map((w) => w.name).join("|") : "none");
    pk("pledge").checked = false; pk("pledge").dispatchEvent(new Event("change", { bubbles: true })); await wait(80);
    ok("إلغاء أحدهما: يعود تقريراً واحداً (القبلي)", c.state.mis.kind === "pre", c.state.mis.kind);
    c.state.mis = Object.assign(c.state.mis, { kind: "all", picks: [], out: all }); c.render();
  }

  // ===== 6) أولوية المتابعة + موجز الطباعة =====
  c.state.mis.kind = "risk"; await run("missing", "run-mis", 1100);
  const risk = c.state.mis.out;
  ok("أولوية المتابعة: صفوف مرتبة بالأولوية تنازلياً", risk.rows.length >= 3 && risk.rows[0].count >= risk.rows[risk.rows.length - 1].count);
  const wp = window.print; let printed = 0; window.print = () => { printed++; };
  b.querySelector('[data-cc="print-summary"]').click(); await wait(500); window.print = wp;
  const proot = document.getElementById("print-root");
  ok("موجز المدير يُطبع على صفحة الترويسة بجدول ومجاميع", printed === 1 && proot.querySelectorAll(".lh-page").length >= 1 && /المجموع/.test(proot.textContent) && /letterhead\/page\.jpg/.test(getComputedStyle(proot.querySelector(".lh-page")).backgroundImage));
  let wcap = null; const wod = App.ui.download; App.ui.download = (n, blob) => { wcap = { n, size: blob.size }; };
  b.querySelector('[data-cc="word-summary"]').click(); for (let i = 0; i < 30 && !wcap; i++) await wait(200); App.ui.download = wod;
  ok("موجز المدير: ملف Word على الترويسة", !!wcap && /\.docx$/.test(wcap.n) && wcap.size > 50000, wcap && Math.round(wcap.size / 1024) + "KB");

  c.state.mis = Object.assign(c.state.mis, { kind: "pre", out: null }); c.render();
  ok("زر «تقرير المدير» ظاهر في البطاقة دائماً", !!b.querySelector('[data-cc="manager-print"]') && !!b.querySelector('[data-cc="manager-word"]'));
  printed = 0; window.print = () => { printed++; };
  b.querySelector('[data-cc="manager-print"]').click(); await wait(1600); window.print = wp;
  ok("«تقرير المدير» من بطاقة بلا نتيجة: يشغّل الشامل ثم يطبع", printed === 1 && c.state.mis.kind === "all" && !!c.state.mis.out);

  // ===== 6ب) موجز المدير من نتيجة نوع واحد + واتساب =====
  c.state.mis = Object.assign(c.state.mis, { kind: "post", tracks: ["1"], stages: [], status: "active", verify: false, out: null });
  await run("missing", "run-mis", 1000);
  calls.length = 0; printed = 0; window.print = () => { printed++; };
  b.querySelector('[data-cc="manager-print"]').click(); await wait(800); window.print = wp;
  ok("تقرير المدير من نتيجة «بعدي» ظاهرة: بلا إعادة جلب", calls.length === 0 && printed === 1 && c.state.mis.kind === "post" && /لم يعبّئوا/.test(document.getElementById("print-root").textContent));
  const wd = b.querySelector("[data-open=wa]"); if (wd) { wd.open = true; wd.dispatchEvent(new Event("toggle")); c.render(); }
  const op2 = window.prompt, ans = ["مدير المركز", "المدير", "0599123456"]; let ai = 0; window.prompt = () => ans[ai++];
  const cf0 = window.confirm; window.confirm = () => false;      // «هل المستلم أنثى؟» ← لا
  b.querySelector('[data-cc="wa-addc"]').click(); window.prompt = op2; window.confirm = cf0;
  ok("واتساب: تُحفظ جهة اتصال وتُختار", c.state.contacts.length === 1 && c.state.wa.contact === c.state.contacts[0].id && JSON.parse(localStorage.getItem("tamkeen-admin:cc-contacts")).length === 1);
  const nm0 = b.querySelector("[data-wa=names]"); nm0.checked = false; nm0.dispatchEvent(new Event("change", { bubbles: true }));   // الأسماء مفعّلة افتراضياً الآن
  // الوضع الافتراضي: نسخ الرسالة كاملة وفتح المحادثة بلا نص في الرابط
  let clip = ""; const wc0 = Object.getOwnPropertyDescriptor(navigator, "clipboard"); Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { clip = x; } }, configurable: true });
  let pasteUrl = ""; const wo0 = window.open; window.open = (u) => { pasteUrl = u; return null; };
  b.querySelector('[data-cc="wa-open"]').click(); await wait(100); window.open = wo0;
  ok("واتساب (الافتراضي): الرسالة كاملة تُنسخ والرابط بلا نص", /^https:\/\/wa\.me\/970599123456$/.test(pasteUrl) && /غير المستكمل/.test(clip) && !/%/.test(pasteUrl), pasteUrl);
  localStorage.setItem("tamkeen-admin:wa-mode", JSON.stringify("link"));                       // بقية الاختبارات على وضع إدراج النص في الرابط
  let waUrl = ""; const wo = window.open; window.open = (u) => { waUrl = u; return null; };
  b.querySelector('[data-cc="wa-open"]').click(); window.open = wo;
  const waTxt = decodeURIComponent(waUrl.split("?text=")[1] || "");
  ok("واتساب: رابط wa.me برقم دولي ونص يحوي الإجمالي بلا أسماء", /^https:\/\/wa\.me\/970599123456\?text=/.test(waUrl) && /غير المستكمل/.test(waTxt) && /الأستاذ\//.test(waTxt) && !/بسمة|جلال/.test(waTxt), waTxt.split(String.fromCharCode(10))[0]);
  const waNames = b.querySelector("[data-wa=names]"); waNames.checked = true; waNames.dispatchEvent(new Event("change", { bubbles: true }));
  const cf = window.confirm; window.confirm = () => true; window.open = (u) => { waUrl = u; return null; };
  b.querySelector('[data-cc="wa-open"]').click(); window.open = wo; window.confirm = cf;
  ok("واتساب: خيار الأسماء يضيفها بعد تأكيد", /بسمة|جلال/.test(decodeURIComponent(waUrl)));
  localStorage.removeItem("tamkeen-admin:wa-mode"); if (wc0) Object.defineProperty(navigator, "clipboard", wc0);
  const ed = b.querySelector("[data-wa-text]"); ed.value = "نص معدّل بيدي"; ed.dispatchEvent(new Event("input", { bubbles: true }));
  c.render(); ok("واتساب: تعديل النص يُحفظ ولا يُستبدل عند إعادة الرسم", /نص معدّل بيدي/.test(b.querySelector("[data-wa-text]").value));

  // ===== 7) المجموعات والمدربون =====
  DATA = [mk("طالب أول رباعي كامل", "401000001", "0591000001", "1", S2, "G1 مدرب أحمد"), mk("طالب ثان رباعي كامل", "401000002", "0591000002", "2", S2, "G1 مدرب أحمد"), mk("طالب ثالث رباعي كامل", "401000003", "0591000003", "3", S2, "G1 مدرب أحمد"), mk("طالب رابع رباعي كامل", "401000004", "0591000004", "4", S2, "G2 مدربة سلمى"), mk("وليد غير موزع رباعي", "401000005", "0591000005", "5", S2, " - "), mk("هدى غير موزعة رباعي", "401000006", "0591000006", "6", S2, "-")];
  c.state.grp = Object.assign(c.state.grp, { tracks: ["1"], stages: [], status: "active", out: null });
  await run("groups", "run-grp");
  const go = c.state.grp.out;
  ok("المجموعات: مجموعتان ومدربان و2 غير موزع", go.groups.length === 2 && go.trainers.length === 2 && go.unassigned === 2);
  b.querySelector('[data-cc="grp-propose"]').click();
  ok("اقتراح التوزيع: يوازن (الصغرى أولاً)", c.state.grp.out.prop.rows.length === 2 && c.state.grp.out.prop.rows[0][4] === "G2");
  b.querySelector('[data-cc="grp-compliance"]').click();
  for (let i = 0; i < 60 && !c.state.grp.comp && !c.state.resultError; i++) await wait(200);
  const cp = c.state.grp.comp;
  ok("الالتزام: يُحسب لكل مجموعة ومدرب بلا خطأ", !!cp && !c.state.resultError && cp.total === 6 && cp.groups.some((g) => g.group === "G1") && cp.groups.every((g) => Number.isInteger(g.pct)) && cp.trainers.length >= 2, cp && { total: cp.total, err: c.state.resultError });
  ok("الالتزام: جدولان في النتيجة وزر تنزيل", !!b.querySelector('[data-tblbox="grp-cg"]') && !!b.querySelector('[data-tblbox="grp-ct"]'));
  const pp7 = window.print; let printed7 = 0; window.print = () => { printed7++; };
  b.querySelector('[data-cc="print-grp"]').click(); await wait(800); window.print = pp7;
  const pr7 = (document.getElementById("print-root") || {}).textContent || "";
  ok("المجموعات: طباعة على الترويسة الرسمية بجدول الالتزام", printed7 === 1 && /تقرير المجموعات والمدربين/.test(pr7) && /الالتزام بالمتطلبات/.test(pr7), pr7.slice(0, 80));

  // ===== ٧ب) تنبيه القراءة الواسعة + عدّاد أوامر القراءة + استعمال الذاكرة في بقية التبويبات =====
  c.state.mis = Object.assign(c.state.mis, { kind: "all", tracks: [], stages: [], status: "active", verify: true, out: null });
  c.state.mode = "missing"; c.state.wide = null; c.state.wideLimit = 8; c.render();   // حدّ أصغر لأن النظام الوهمي فيه مسارات أقل من الحقيقي
  b.querySelector('[data-cc="run-mis"]').click(); await wait(300);
  ok("قراءة واسعة: يظهر تنبيه بتقدير الأوامر ولا يبدأ التنفيذ", !!b.querySelector(".cc-wide-warn") && !c.state.busy && Number((b.querySelector(".cc-wide-warn b") || {}).textContent.replace(/\D/g, "")) >= 8, (b.querySelector(".cc-wide-warn") || {}).textContent);
  b.querySelector('[data-cc="wide-edit"]').click(); await wait(100);
  ok("«حدّد النطاق» يخفي التنبيه ولا يبدأ شيئاً", !b.querySelector(".cc-wide-warn") && !c.state.busy, JSON.stringify({ wide: !!b.querySelector(".cc-wide-warn"), busy: c.state.busy, sw: c.state.wide, mode: c.state.mode, err: c.state.resultError }));
  b.querySelector('[data-cc="run-mis"]').click(); await wait(200); b.querySelector('[data-cc="wide-go"]').click();
  for (let i = 0; i < 100 && !(c.state.mis.out || c.state.resultError); i++) await wait(200);
  await wait(300);
  const lg = c.state.runLog[0] || {};
  ok("«تابع على أي حال» ينفّذ، والسجل يحفظ عدد أوامر القراءة", !!c.state.mis.out && lg.mode === "missing" && lg.sent >= 8 && lg.cached === 0, JSON.stringify({ out: !!c.state.mis.out, lg, err: c.state.resultError, busy: c.state.busy, wide: c.state.wide }));
  c.state.mode = "report"; c.render(); b.querySelector('[data-cc="preload"]').click();
  for (let i = 0; i < 100 && !c.state.cache && !c.state.resultError; i++) await wait(200);
  c.state.wideLimit = 0;
  c.state.dq = Object.assign(c.state.dq, { tracks: ["1"], stages: [], status: "", out: null, rows: null, diff: null });
  await run("dq", "run-dq", 900); for (let i = 0; i < 50 && c.state.busy; i++) await wait(200); await wait(300);
  const lg2 = c.state.runLog[0] || {};
  ok("الذاكرة المحمّلة تخدم فحص البيانات: لا أمر قراءة جديداً", !!c.state.cache && lg2.mode === "dq" && lg2.sent === 0 && lg2.cached >= 1 && !!c.state.dq.out, JSON.stringify({ cache: !!c.state.cache, lg2, dq: !!c.state.dq.out, err: c.state.resultError, wide: c.state.wide }));
  c.state.cache = null;

  // ===== ٧ج) إحصاءات قياس الأثر: قراءة صفحة التقرير ثم تصفية محلية بالمسار والمرحلة =====
  c.state.imp = Object.assign(c.state.imp, { from: "2026-09-01", to: "2026-11-11", extra: "status=all", track: "", stage: "", out: null });
  c.state.mode = "impact"; c.state.adding = ""; c.state.proposal = null; c.render();
  ok("قياس الأثر: تبويب بحقلي التاريخ وزر الجلب", !!b.querySelector('[data-imp="from"]') && !!b.querySelector('[data-imp="to"]') && !!b.querySelector('[data-cc="run-imp"]') && /date_from=2026-09-01/.test(([...b.querySelectorAll("#cc-imp code")].pop() || {}).textContent || "") && /status=all/.test(([...b.querySelectorAll("#cc-imp code")].pop() || {}).textContent || ""), JSON.stringify({ mode: c.state.mode, hasImp: !!b.querySelector("#cc-imp"), len: b.innerHTML.length }));
  calls.length = 0; b.querySelector('[data-cc="run-imp"]').click();
  for (let i = 0; i < 60 && !c.state.imp.out && !c.state.resultError; i++) await wait(200); await wait(200);
  const io0 = c.state.imp.out;
  ok("قياس الأثر: يصل التقرير بجدوليه وأرقامه وقائمة التصفية", !!io0 && io0.tables.length === 2 && io0.stats[0].value === "137" && io0.filters[0].name === "status" && calls.some((x) => /^impact/.test(x)), JSON.stringify({ out: !!io0, err: c.state.resultError, tables: io0 && io0.tables.length, stats: io0 && io0.stats, filters: io0 && io0.filters, calls: calls.slice(0, 5) }));
  const rowsOf = (k) => b.querySelectorAll('[data-tblbox="' + k + '"] tbody tr').length;
  ok("بلا تصفية: كل الصفوف", rowsOf("imp-0") === 4 && rowsOf("imp-1") === 2, [rowsOf("imp-0"), rowsOf("imp-1")]);
  const tick = (k, text) => { const lb = [...b.querySelectorAll('[data-imp="' + k + '"]')].find((x) => x.parentNode.textContent.includes(text)); if (lb) lb.click(); return !!lb; };
  ok("أزرار اختيار المسار والمرحلة (مربعات) موجودة", b.querySelectorAll('[data-imp="stages"]').length === 3 && b.querySelectorAll('[data-imp="tracks"]').length > 3, [b.querySelectorAll('[data-imp="stages"]').length, b.querySelectorAll('[data-imp="tracks"]').length]);
  tick("tracks", "الحلاقة الرجالية");
  ok("تصفية المسار: الجدول فيه عمود مسار يُصفّى، وجدول الحالة بلا عمود مسار يبقى كاملاً مع تنبيه", rowsOf("imp-0") === 2 && rowsOf("imp-1") === 2 && /ما يدل على المسار/.test(b.textContent), [rowsOf("imp-0"), rowsOf("imp-1")]);
  tick("stages", "المرحلة الثانية");
  ok("تصفية المسار والمرحلة معاً: صف واحد", rowsOf("imp-0") === 1, rowsOf("imp-0"));
  let capImp = null; const odImp = App.ui.download; App.ui.download = (n, blob) => { capImp = { n, blob }; };
  b.querySelector('[data-cc="export-imp"]').click(); for (let i = 0; i < 40 && !capImp; i++) await wait(150); App.ui.download = odImp;
  const wbI = new ExcelJS.Workbook(); await wbI.xlsx.load(await capImp.blob.arrayBuffer());
  ok("تنزيل Excel: الجدول المصفّى وحده بصف واحد (وجدول الحالة كاملاً)", wbI.worksheets.length === 2 && wbI.worksheets[0].rowCount === 2 && wbI.worksheets[1].rowCount === 3, wbI.worksheets.map((w) => w.rowCount));
  c.state.imp.stages = []; c.state.imp.tracks = []; c.state.imp.known = []; c.render();
  const sv = b.querySelector('[data-impsrv="status"]');
  ok("قياس الأثر: قائمة الحالة من النظام تظهر للاختيار", !!sv, "no select");
  if (sv) {
    sv.value = "completed"; sv.dispatchEvent(new Event("change", { bubbles: true }));
    calls.length = 0; b.querySelector('[data-cc="imp-apply"]').click();
    for (let i = 0; i < 60 && !c.state.imp.out && !c.state.resultError; i++) await wait(200); await wait(200);
    ok("«طبّق وأعد الجلب»: يُرسَل الاختيار معاملاً ويُقرأ أمر واحد", calls.length === 1 && !!c.state.imp.out, JSON.stringify(calls));
  }
  // تابات الصفحات الأخرى (قبلي/بعدي، إحصائيات الأسئلة…)
  const pg = [...b.querySelectorAll('[data-imp="pages"]')];
  ok("خمسة تقارير يمكن اختيار أكثر من واحد منها", pg.length === 5, pg.length);
  calls.length = 0; pg.find((x) => x.value === "questions").click(); await wait(100);
  ok("اختيار تقرير ثانٍ لا يقرأ شيئاً ويُبقي الأول", calls.length === 0 && c.state.imp.pages.join() === "impact,questions", c.state.imp.pages.join());
  calls.length = 0; b.querySelector('[data-cc="run-imp"]').click();
  for (let i = 0; i < 60 && !c.state.imp.out && !c.state.resultError; i++) await wait(200); await wait(200);
  ok("تقريران: الملخص بقراءة، والأسئلة بقراءة لكل مسار (2) ويصل ناتج كل منهما", calls.length === 3 && /^impact/.test(calls[0]) && calls.filter((x) => /^questions/.test(x)).length === 2 && Object.keys(c.state.imp.outs).length === 2, JSON.stringify(calls));
  ok("تقرير الأسئلة مدموج بعمود «المسار»", (c.state.imp.outs.questions.tables[0].heads.slice(-1)[0] === "المسار") && c.state.imp.outs.questions.courses.length === 2, JSON.stringify(c.state.imp.outs.questions.courses));
  ok("تبويب العرض بين التقريرين ظاهر", b.querySelectorAll('[data-imp="view"]').length === 2, b.querySelectorAll('[data-imp="view"]').length);
  let capZ = null; const odZ = App.ui.download; App.ui.download = (n, blob) => { capZ = { n, blob }; };
  b.querySelector('[data-cc="export-imp"]').click(); for (let i = 0; i < 60 && !capZ; i++) await wait(150); App.ui.download = odZ;
  const zz = capZ && await JSZip.loadAsync(await capZ.blob.arrayBuffer());
  ok("التنزيل ملف zip فيه ملف Excel لكل تقرير", !!zz && /\.zip$/.test(capZ.n) && Object.keys(zz.files).length === 2 && Object.keys(zz.files).every((n) => /\.xlsx$/.test(n)), capZ && capZ.n + " " + (zz ? Object.keys(zz.files).join("|") : ""));
  // المرحلة تُفصل بقائمة «الدورة التدريبية» في صفحة النظام: قراءة لكل دورة مطابقة ثم دمجها
  c.state.imp.stages = ["المرحلة الثانية"]; c.state.imp.srv = {}; c.state.imp.known = [];
  c.state.imp.pages = ["impact"]; c.state.imp.outs = {}; c.render();
  calls.length = 0; calls.plist = []; b.querySelector('[data-cc="run-imp"]').click();
  for (let i = 0; i < 80 && !(c.state.imp.out && c.state.imp.out.courses); i++) await wait(200); await wait(300);
  const cids = (calls.plist || []).map((p) => p.training_course_id).filter(Boolean).sort().join();
  ok("المرحلة الثانية: قراءة استكشاف ثم قراءة لكل دورة مطابقة (9 و11) فقط", calls.length === 3 && cids === "11,9", JSON.stringify({ n: calls.length, cids }));
  const mo = c.state.imp.out;
  ok("الجداول مدموجة بعمود «الدورة التدريبية» ودورتان", !!mo && mo.courses.length === 2 && mo.tables[0].heads.includes("الدورة التدريبية") && mo.tables[0].rows.length === 8, mo && JSON.stringify({ c: mo.courses, h: mo.tables[0].heads, n: mo.tables[0].rows.length }));
  c.state.imp.tracks = [String(([...b.querySelectorAll('[data-imp="tracks"]')].find((x) => x.parentNode.textContent.includes("الحلاقة الرجالية")) || {}).value)]; 
  calls.length = 0; calls.plist = []; b.querySelector('[data-cc="run-imp"]').click();
  for (let i = 0; i < 80 && !calls.plist.length; i++) await wait(200); await wait(400);
  ok("مع مسار الحلاقة: دورة واحدة فقط (9) بلا قراءة استكشاف", calls.length === 1 && (calls.plist[0] || {}).training_course_id === "9", JSON.stringify(calls.plist));
  // الأسئلة بلا إجابات تُخفى افتراضياً ويمكن إظهارها
  c.state.imp.out = { type: "page", at: new Date(), filters: [], stats: [], tables: [{ title: "أسئلة", heads: ["السؤال", "عدد الإجابات"], rows: [{ cells: ["س1", "105"] }, { cells: ["س2", "0"] }] }] }; c.state.imp.hideZero = true; c.render();
  ok("إخفاء الأسئلة بلا إجابات (افتراضياً)", rowsOf("imp-0") === 1, rowsOf("imp-0"));
  const hz = b.querySelector('[data-imp="hideZero"]'); hz.click(); await wait(100);
  ok("وإظهارها بإلغاء الخيار", rowsOf("imp-0") === 2, rowsOf("imp-0"));
  c.state.imp.hideZero = true; c.state.imp.out = null;
  // تصفية المجموعة تسري على كل التقارير
  DATA = [mk("طالب أ", "41", "059", "1", S2, "G1 - "), mk("طالب ب", "42", "059", "2", S2, "G2 - ")]; PARTIAL = false;
  c.state.gopen = "groups"; c.state.groups = ["G1"]; c.state.results = null; c.state.mode = "report"; c.state.sel = { tracks: ["1"], stages: [], status: "", group_status: "", details: false, extra: {} }; c.render();
  ok("شريط المجموعات ظاهر في التقارير", !!b.querySelector("[data-gf]") || /تظهر المجموعات بعد/.test(b.textContent), "bar");
  b.querySelector('[data-cc="run-selection"]').click();
  for (let i = 0; i < 60 && !c.state.results; i++) await wait(200); await wait(300);
  const gr = c.state.results && c.state.results.results && c.state.results.results[0];
  ok("المجموعة G1 وحدها: طالب واحد من اثنين", !!gr && gr.rows.length === 1, gr && JSON.stringify(gr.rows.map((x) => x.cells[2])));
  c.state.groups = []; c.state.results = null;
  // قائمة المجموعات: قراءة واحدة بضغطة، وتُحفظ فتظهر مربعات
  c.state.gopen = "groups"; localStorage.removeItem("tamkeen_cc_group_list"); c.state.imp.known = []; c.state.cache = null; c.state.mode = "report"; c.render();
  ok("بلا مجموعات محفوظة: زر التحميل ظاهر", !!b.querySelector('[data-cc="load-groups"]') && b.querySelectorAll("[data-gf]").length === 0, b.querySelectorAll("[data-gf]").length);
  calls.length = 0; b.querySelector('[data-cc="load-groups"]').click();
  for (let i = 0; i < 60 && b.querySelectorAll("[data-gf]").length === 0; i++) await wait(200); await wait(200);
  ok("«حمّل قائمة المجموعات»: قراءة واحدة تُظهر G1 وG2 وتُحفظ", calls.length === 1 && b.querySelectorAll("[data-gf]").length === 2 && /G1/.test(localStorage.getItem("tamkeen_cc_group_list") || ""), JSON.stringify({ calls, n: b.querySelectorAll("[data-gf]").length }));
  c.state.imp.stages = []; c.state.imp.tracks = []; c.state.imp.known = [];
  c.state.imp.pages = ["impact"]; c.state.imp.outs = {};
  c.state.imp.page = "impact";
  c.state.imp.tracks = []; c.state.imp.stages = []; c.state.imp.out = null;

  // ===== 8) الإخوة: اختيار المراحل والمقارنة بين المراحل =====
  DATA = [mk("أحمد خالد علي أبو نصير", "401", "0591000001", "1", S3, "G1 - "), mk("علي خالد علي أبو نصير", "402", "0591000001", "2", S1, "G1 - "), mk("منى فؤاد حسين قاسم", "407", "0594000004", "3", S3, "G1 - "), mk("سلمى فؤاد حسين قاسم", "409", "0594000004", "4", S3, "G1 - ")];
  const sibRun = async (cfg) => { c.state.mode = "siblings"; c.state.sib = Object.assign({ tracks: ["1"], status: "", phone: true, name: true, loose: false, both: false, stageMode: false, stages: [], baseStage: "المرحلة الثالثة", cmpStages: [], out: null }, cfg); c.render(); b.querySelector('[data-cc="run-sib"]').click(); await wait(700); return c.state.sib.out; };
  ok("الإخوة: كل المراحل = عائلتان", (await sibRun({})).families === 2);
  ok("الإخوة: المرحلة الثالثة وحدها = عائلة واحدة", (await sibRun({ stages: ["المرحلة الثالثة"] })).families === 1);
  c.state.mode = "compare"; c.state.cmp = { tracks: ["1"], status: "", multiOnly: true, goal: "siblings", out: null };
  c.state.sib = { tracks: [], status: "", phone: true, name: true, loose: false, both: false, stageMode: false, stages: [], baseStage: "المرحلة الثالثة", cmpStages: [], out: null }; c.render();
  b.querySelector('[data-cc="run-compare"]').click(); await wait(700);
  ok("مقارنة المراحل (إخوة): الثالثة مقابل الباقي = عائلة (أحمد وعلي)", c.state.sib.out.families === 1 && c.state.sib.out.stageStats.last === 1);
  c.state.sib.cmpStages = ["__same"]; b.querySelector('[data-cc="run-compare"]').click(); await wait(700);
  ok("مقارنة المراحل (إخوة): نفس المرحلة = عائلة (منى وسلمى)", c.state.sib.out.families === 1 && c.state.sib.out.stageStats.early >= 2);

  // ===== 9) ملف الطالب =====
  DATA = [mk("أحمد خالد علي أبو نصير", "401000001", "0591000001", "1", S2, "G1 مدرب أحمد")];
  MISSING = { pre: [mrow("أحمد خالد علي أبو نصير", "401000001", "0591000001", "1", "G1")] }; PLEDGED = []; SUBS = [{ cells: ["أحمد خالد علي أبو نصير STU-1", "استبانة - بعدي", "مسار الحلاقة الرجالية", "المرحلة الثانية", "G1", "4.5", "2026-11-02"] }];
  c.state.mode = "student"; c.state.stu.q = "401000001"; c.render(); b.querySelector('[data-cc="run-stu"]').click(); await wait(1000);
  const so = c.state.stu.out;
  ok("ملف الطالب: القبلي ناقص والبعدي مكتمل والتعهد غير موقّع", so && so.surveys[0].state === "ناقص" && so.surveys[1].state === "مكتمل" && so.pledge.state === "لم يوقّع");
  ok("ملف الطالب: حقول التفاصيل تظهر", so.kv.some((x) => x[0] === "تاريخ الميلاد"));

  // ===== 10) المحفوظات والحزمة =====
  const op = window.prompt; let nm = 0; window.prompt = () => ["أ تقرير", "ب فحص"][nm++];
  c.state.mode = "report"; c.state.sel = { tracks: ["1"], stages: [], status: "active", group_status: "", details: false, extra: {} }; c.render(); b.querySelector('[data-cc="sv-save"]').click();
  c.state.mode = "dq"; c.state.dq.tracks = ["1"]; c.render(); b.querySelector('[data-cc="sv-save"]').click(); window.prompt = op;
  ok("المحفوظات: حُفظ تقريران", c.state.saved.length === 2 && JSON.parse(localStorage.getItem("tamkeen-admin:cc-saved")).length === 2);
  const dsv = document.getElementById("dash-saved");
  ok("اللوحة الرئيسية: التقارير المحفوظة بأزرار تشغيل", !!dsv && !dsv.hidden && dsv.querySelectorAll("[data-dash-saved]").length === 2, dsv && dsv.innerHTML.length);
  localStorage.removeItem("tamkeen-admin:cc-weekly"); localStorage.removeItem("tamkeen-admin:cc-weekly-snooze"); c.render();
  ok("التذكير الأسبوعي: يظهر ما دام لا تقرير شامل أسبوعي", !!b.querySelector('[data-cc="weekly-run"]'));
  b.querySelector('[data-cc="weekly-snooze"]').click();
  ok("التأجيل يومين يخفي التذكير", !b.querySelector('[data-cc="weekly-run"]') && Number(localStorage.getItem("tamkeen-admin:cc-weekly-snooze")) > Date.now());
  ok("ما الجديد: بطاقة بتقارير الناقصين المحفوظة لقطاتها", !!b.querySelector(".cc-news") && b.querySelectorAll(".cc-news-row").length >= 1, b.querySelectorAll(".cc-news-row").length);
  b.querySelector('[data-cc="news-load"]').click();
  ok("«افتح هذا التقرير» يحمّل اختياراته في تبويب الاستبيانات", c.state.mode === "missing" && !c.state.mis.out);
  c.state.sel = { tracks: ["2"], stages: [], status: "", group_status: "", details: false, extra: {} };
  c.state.mode = "dq"; c.render(); b.querySelector('[data-cc="bundle-toggle"]').click();
  b.querySelectorAll("[data-bundle]").forEach((cb) => { cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); });
  cap = null; App.ui.download = (n, blob) => { cap = { n, blob }; };
  b.querySelector('[data-cc="bundle-run"]').click(); for (let i = 0; i < 40 && !cap; i++) await wait(200); App.ui.download = od;
  const wb2 = new ExcelJS.Workbook(); await wb2.xlsx.load(await cap.blob.arrayBuffer());
  ok("الحزمة: ورقتان واختيارك الحالي لم يُمسح", wb2.worksheets.length === 2 && JSON.stringify(c.state.sel.tracks) === '["2"]', wb2.worksheets.map((w) => w.name).join(" | "));

  // ===== 11) النتائج التدريجية وزر الإيقاف =====
  DATA = [mk("طالب", "40", "059", "1", S2, "G1 - ")]; PARTIAL = true;
  c.state.mode = "report"; c.state.sel = { tracks: ["1", "2"], stages: [], status: "", group_status: "", details: false, extra: {} }; c.render();
  b.querySelector('[data-cc="run-selection"]').click(); await wait(900);
  ok("النتائج التدريجية: تنتهي بنتيجتين", c.state.results && c.state.results.results.length === 2 && c.state.results.results.every((r) => r.type === "list"));
  PARTIAL = false;
  let release, held = 0; const hold = new Promise((r) => { release = r; }); const prevRun = agent.run; agent.run = async (cmds) => { held++; await hold; return { results: cmds.map(() => ({ type: "list", heads: SH, rows: [] })) }; };
  c.state.mode = "report"; c.render(); b.querySelector('[data-cc="run-selection"]').click(); await wait(900);
  let stopBtn = null;                                           // الرسم قد يتأخر على جهاز بطيء: ننتظر الزر بدل افتراض ظهوره بعد زمن ثابت
  for (let i = 0; i < 60 && !stopBtn; i++) { stopBtn = b.querySelector('[data-cc="stop-run"]'); if (!stopBtn) { if (i % 6 === 5) c.render(); await wait(150); } }   // إعادة رسم دورية: حالة الوكيل قد تتأخر على جهاز مشغول
  ok("زر الإيقاف ومربع الإشعار يظهران أثناء التنفيذ", !!stopBtn && !!b.querySelector("[data-cc-notify]"));
  const fake = document.createElement("button"); fake.dataset.cc = "run-dq"; b.appendChild(fake);
  const heldBefore = held; fake.click(); await wait(150); fake.remove();
  ok("لا تبدأ عملية ثانية أثناء تنفيذ جارٍ", held === heldBefore && heldBefore === 1);
  calls.length = 0; stopBtn.click(); ok("زر الإيقاف يستدعي الإضافة", calls.includes("stop"));
  release(); await wait(400); agent.run = prevRun;

  // ===== 12) فهم الطلبات =====
  const li = (t) => c.localIntent(t);
  ok("الطلب: «كم طالب لم يعبئ القبلي في الحلاقة»", li("كم طالب لم يعبئ الاستبيان القبلي في الحلاقة").mode === "missing" && li("كم طالب لم يعبئ الاستبيان القبلي في الحلاقة").cfg.kind === "pre");
  ok("الطلب: الإخوة وفحص البيانات", li("اعطني الاخوة").mode === "siblings" && li("افحص جودة بيانات الطلاب").mode === "dq");
  ok("الطلب القديم لا ينكسر: غير الموزعين قائمة", li("هاتلي الطلاب غير الموزعين").type === "list");

  // ===== 13) الأمان =====
  c.state.results = { results: [{ type: "list", heads: ["ا"], rows: [{ cells: ["1"] }] }] }; c.render();
  b.querySelector("[data-open=sec]").open = true; b.querySelector("[data-open=sec]").dispatchEvent(new Event("toggle")); c.render();
  b.querySelector('[data-cc="wipe-now"]').click();
  ok("مسح البيانات يدوياً", !c.state.results && !c.state.cache);
  const st = App.store.get(); st.centerAdminOnly = true; const ou = App.cloud.user; App.cloud.user = () => ({ name: "موظف", admin: false }); c.render();
  const blocked = !b.querySelector(".cc-modes"); App.cloud.user = () => ({ name: "مدير", admin: true }); c.render();
  const allowed = !!b.querySelector(".cc-modes"); delete st.centerAdminOnly; App.cloud.user = ou;
  ok("حصر التبويب بالمدير", blocked && allowed);
  // لقطات قياس الأثر: حفظ ثم مقارنة، وملخص واتساب، وترتيب الأسئلة من الأضعف
  localStorage.removeItem("tamkeen-admin:cc-imp-snaps");
  const sumTab = (a54, avg) => ({ title: "ملخص", heads: ["النموذج", "المسار", "النوع", "الطلاب المستهدفون", "أجابوا", "نسبة الاستجابة", "متوسط الدرجة"], rows: [{ cells: ["استبانة الحلاقة - قبلي", "مسار الحلاقة الرجالية", "تقييم قبلي", "109", String(a54), "49.54%", avg] }] });
  c.state.imp.page = "impact"; c.state.imp.pages = ["impact"]; c.state.imp.view = "impact"; c.state.imp.tracks = []; c.state.imp.stages = []; c.state.imp.cmpWith = "";
  c.state.imp.outs = { impact: { type: "page", at: new Date(), filters: [], stats: [], tables: [sumTab(54, "2.71")] } }; c.state.imp.out = c.state.imp.outs.impact; c.state.mode = "impact"; c.render();
  b.querySelector('[data-cc="imp-snap-save"]').click(); await wait(150);
  ok("تنبيه نسبة الاستجابة: 49.54% دون 50%", /نسبة استجابته دون 50%/.test(b.textContent) && !!b.querySelector("td.cc-low"), b.textContent.slice(0, 80));
  c.state.imp.respThr = 40; c.render();
  ok("عتبة 40%: لا تنبيه ولا تلوين", !/نسبة استجابته دون/.test(b.textContent) && !b.querySelector("td.cc-low"), "thr40");
  c.state.imp.respThr = 50; c.render();
  ok("حفظ لقطة قياس الأثر", JSON.parse(localStorage.getItem("tamkeen-admin:cc-imp-snaps") || "[]").length === 1, localStorage.getItem("tamkeen-admin:cc-imp-snaps") && "saved");
  c.state.imp.outs = { impact: { type: "page", at: new Date(), filters: [], stats: [], tables: [sumTab(60, "2.91")] } }; c.state.imp.out = c.state.imp.outs.impact; c.render();
  const snSel = b.querySelector('[data-imp="cmpWith"]'); snSel.value = snSel.options[1].value; snSel.dispatchEvent(new Event("change", { bubbles: true })); await wait(150);
  ok("المقارنة مع اللقطة: الفرق ▲ +6 في أجابوا", /▲ \+6/.test(b.textContent) && /الآن مقابل السابق/.test(b.textContent), "diff");
  let waTxt2 = ""; const oc = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { waTxt2 = x; } }, configurable: true });
  b.querySelector('[data-cc="imp-copy-wa"]').click(); await wait(150);
  ok("ملخص واتساب: مسار ونوع ونسبة ومتوسط", /\*مسار الحلاقة الرجالية\*|\*الحلاقة الرجالية\*/.test(waTxt2) && /تقييم قبلي: استجابة 49.54%/.test(waTxt2) && /متوسط 2.91/.test(waTxt2), waTxt2.slice(0, 160));
  try { Object.defineProperty(navigator, "clipboard", { value: oc, configurable: true }); } catch (e) { /* */ }
  c.state.imp.cmpWith = ""; c.state.imp.outs = { questions: { type: "page", at: new Date(), filters: [], stats: [], tables: [{ title: "أسئلة", heads: ["السؤال", "المتوسط"], rows: [{ cells: ["قوي", "4.5"] }, { cells: ["ضعيف", "1.2"] }, { cells: ["وسط", "3.0"] }] }] } };
  c.state.imp.view = "questions"; c.state.imp.pages = ["questions"]; c.state.imp.out = c.state.imp.outs.questions; c.render();
  ok("الأسئلة مرتبة من الأضعف إلى الأقوى", [...b.querySelectorAll('[data-tblbox="imp-0"] tbody tr')].map((r) => r.cells[0].textContent.trim()).join() === "ضعيف,وسط,قوي", [...b.querySelectorAll('[data-tblbox="imp-0"] tbody tr')].map((r) => r.cells[0].textContent.trim()).join());
  c.state.imp.pages = ["impact"]; c.state.imp.view = "impact"; c.state.imp.outs = {}; c.state.imp.out = null; localStorage.removeItem("tamkeen-admin:cc-imp-snaps");
  // الحضور والغياب: تجميع لكل طالب وتنبيه عند تجاوز 3 غيابات
  c.state.mode = "attend"; c.state.att = Object.assign(c.state.att, { from: "2026-11-08", to: "2026-11-11", thr: 3, excused: false, max: 80, tracks: [], stages: [], out: null }); c.state.groups = []; c.render();
  ok("تبويب الحضور والغياب: حقول وزر الجلب", !!b.querySelector('[data-att="from"]') && !!b.querySelector('[data-att="thr"]') && !!b.querySelector('[data-cc="run-att"]'), "view");
  c.state.wideLimit = 1000; c.state.wide = null;
  calls.length = 0; b.querySelector('[data-cc="run-att"]').click();
  for (let i = 0; i < 60 && !c.state.att.out && !c.state.resultError; i++) await wait(200); await wait(300);
  const ao = c.state.att.out;
  ok("الحضور: طالبان من أربع جلسات، وأمر قراءة واحد", !!ao && ao.students.length === 2 && ao.sessions === 4 && calls.length === 1 && /^attendance/.test(calls[0]), JSON.stringify({ calls, err: c.state.resultError, n: ao && ao.students.length }));
  const attRows = [...b.querySelectorAll('[data-tblbox="att-0"] tbody tr')].map((r) => r.textContent.replace(/\s+/g, " "));
  ok("الطالب الذي غاب 4 مرات يظهر أولاً بعلامة التنبيه", attRows.length === 2 && /طالب كثير الغياب/.test(attRows[0]) && /⚠ تجاوز 3/.test(attRows[0]) && !/⚠/.test(attRows[1]), JSON.stringify(attRows));
  ok("الغياب المتتالي يظهر في جدول الطالب كثير الغياب", /أطول غياب متتالٍ/.test(b.querySelector('[data-tblbox="att-0"] thead').textContent) && /جلسات متتالية/.test(attRows[0]), attRows[0]);
  ok("شريط التنبيه: طالب واحد تجاوز 3 غيابات", /طالباً تجاوزوا 3 غيابات/.test(b.textContent) && !!b.querySelector('[data-cc="att-copy"]'), "banner");
  {   // تحديد طلاب من جدول الحضور وإلغاء طلباتهم («ملغي») ثم إخراجهم من مجموعاتهم — معاينة وموافقة قبل أي كتابة
    const studsA = c.state.att.out.students, flag = studsA.find((e) => e.absent > 3);
    ok("جدول الحضور: خانة تحديد لكل طالب وشريط الإلغاء", b.querySelectorAll('[data-tbl-sel="att-0"]').length === studsA.length && !!b.querySelector(".cc-cancelbar") && !!b.querySelector('[data-cc="att-cancel"][disabled]'), "bar");
    b.querySelector('[data-cc="att-sel-flag"]').click(); await wait(100);
    ok("«حدّد المنذَرين» يحدد كثير الغياب فقط ويفعّل الزر", c.state.tblSel["att-0"].size === 1 && c.state.tblSel["att-0"].has(flag.stu) && (b.querySelector('[data-selcount="att-0"]') || {}).textContent === "1" && !b.querySelector('[data-cc="att-cancel"]').disabled, [...(c.state.tblSel["att-0"] || [])]);
    const kvA = agent.version, krA = agent.run; let sentCancel = null;
    agent.version = () => "1.5.8"; b.querySelector('[data-cc="att-cancel"]').click(); await wait(150);
    ok("إضافة قديمة (1.5.8): لا كتابة ورسالة بالإصدار المطلوب 1.5.9", /1\.5\.9/.test(c.state.resultError || "") && !c.state.att.cancelOut, c.state.resultError);
    c.state.resultError = ""; agent.version = () => "1.5.9";
    agent.run = async (cmds, opts) => {
      sentCancel = cmds[0];
      const go = await opts.onPlan({ kind: "cancel", total: 1, cancel: 1, already: 0, invalid: 0, removeFromGroup: true, rows: [{ name: flag.name, nid: flag.stu, state: "cancel", why: "الحالة الآن «مقبول»" }] });
      return { results: [{ index: 0, type: "cancel", rows: [go ? { name: flag.name, stu: flag.stu, app: "cancelled", group: "removed", was: "مقبول", message: "" } : { name: flag.name, stu: flag.stu, app: "skipped", group: "", message: "لم يُنفَّذ" }] }] };
    };
    c.render(); b.querySelector('[data-cc="att-cancel"]').click();
    for (let i = 0; i < 40 && !b.querySelector(".cc-plan-danger"); i++) await wait(100);
    const pl = b.querySelector(".cc-plan-danger");
    ok("بطاقة معاينة حمراء قبل الكتابة: الاسم وما سيحدث وزر «نفّذ في النظام»", !!pl && /إلغاء طلبات وإخراج من المجموعات/.test(pl.textContent) && new RegExp(flag.name).test(pl.textContent) && /سيُغيَّر طلبه إلى «ملغي» ثم يُخرج من مجموعته/.test(pl.textContent) && /نفّذ في النظام \(1\)/.test(pl.textContent), pl && pl.textContent.slice(0, 200));
    ok("الأمر المرسل: الطالب المحدد برقمه، والحالة cancelled، والإخراج مفعّل", !!sentCancel && sentCancel.type === "cancel" && sentCancel.items.length === 1 && sentCancel.items[0].stu === flag.stu && sentCancel.status === "cancelled" && sentCancel.removeFromGroup === true, JSON.stringify(sentCancel));
    pl.querySelector('[data-cc="plan-ok"]').click();
    for (let i = 0; i < 40 && !c.state.att.cancelOut; i++) await wait(100); await wait(200);
    const crBox = b.querySelector('[data-tblbox="att-cancel"]');
    ok("نتيجة الإلغاء: «✓ أُلغي» و«✓ أُخرج» والحالة السابقة للتراجع، والتحديد أُفرغ", !!crBox && /✓ أُلغي/.test(crBox.textContent) && /✓ أُخرج/.test(crBox.textContent) && /كانت حالته «مقبول»/.test(crBox.textContent) && c.state.tblSel["att-0"].size === 0, crBox && crBox.textContent.slice(0, 200));
    agent.version = kvA; agent.run = krA; c.state.att.cancelOut = null; c.render();
  }
  {   // قائمة منسدلة للمسارات فوق جدول «الغياب لكل طالب»
    const ao2 = c.state.att.out, keep = ao2.students.map((e) => e.track);
    const many = ao2.students.find((e) => e.absent > 3), few = ao2.students.find((e) => e !== many);
    many.track = "مسار أ"; few.track = "مسار ب"; c.state.att.trackFilter = ""; c.state.tblSel["att-0"] = new Set(); c.render();
    const sel = b.querySelector("[data-att-track]");
    ok("قائمة المسارات: «كل المسارات» ومساران بعدد كل منهما", !!sel && sel.options.length === 3 && /كل المسارات \(2\)/.test(sel.options[0].textContent) && /مسار أ \(1\)/.test(sel.textContent), sel && sel.textContent);
    sel.value = "مسار ب"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
    const rowsB = [...b.querySelectorAll('[data-tblbox="att-0"] tbody tr')];
    ok("اختيار مسار يعرض طلابه فقط", rowsB.length === 1 && rowsB[0].textContent.includes(few.name) && b.querySelector("[data-att-track]").value === "مسار ب", rowsB.length);
    b.querySelector('[data-cc="att-sel-flag"]').click(); await wait(100);
    ok("«حدّد المنذَرين» داخل المسار المختار فقط", c.state.tblSel["att-0"].size === 0, c.state.tblSel["att-0"].size);
    c.state.att.trackFilter = "مسار غير موجود"; c.render();
    ok("مسار محفوظ غير موجود في القراءة الحالية: يُعرض الكل", b.querySelectorAll('[data-tblbox="att-0"] tbody tr').length === 2, "stale");
    c.state.att.trackFilter = ""; c.render();
    // مقارنة فترتين: قراءة سابقة محفوظة ← الحكم لكل طالب، وقائمة المسارات العامة في جدول المقارنة
    for (let i = 0; i < 30 && !(c._att.hist() || []).length; i++) await wait(100);
    ok("كل قراءة حضور تُحفظ في التاريخ على الجهاز", (c._att.hist() || []).length >= 1 && c._att.hist()[0].from === ao2.from && c._att.hist()[0].students.length === ao2.students.length, JSON.stringify((c._att.hist() || []).map((h) => h.from + ">" + h.to)));
    ok("بلا قراءة سابقة لفترة أخرى: تلميح المقارنة فقط", /اقرأ فترة أخرى/.test(b.textContent) && !b.querySelector("[data-att-cmp]"), "hint");
    c._att.hist().push({ id: "old1", at: new Date().toISOString(), from: "2026-11-01", to: "2026-11-04", sessions: 4, students: [
      { stu: many.stu, name: many.name, track: "مسار أ", group: many.group, absent: 1, excused: 0, sessions: 4 },
      { stu: few.stu, name: few.name, track: "مسار ب", group: few.group, absent: few.absent + 2, excused: 0, sessions: few.sessions || 4 },
      { stu: "STU-OLD-1", name: "طالب قديم", track: "مسار ب", group: "", absent: 0, excused: 0, sessions: 4 }] });
    c.render();
    const cs = b.querySelector("[data-att-cmp]");
    ok("قائمة «قارن بقراءة سابقة» فيها الفترة المحفوظة", !!cs && [...cs.options].some((o) => o.value === "old1"), cs && cs.textContent);
    cs.value = "old1"; cs.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
    const cmpRows = [...b.querySelectorAll('[data-tblbox="att-cmp"] tbody tr')].map((r) => r.textContent.replace(/\s+/g, " "));
    ok("المقارنة: كثير الغياب «ساء» أولاً، والآخر «تحسّن»، ومن غاب عن الأحدث يظهر", cmpRows.length === 3 && cmpRows[0].includes(many.name) && /ساء/.test(cmpRows[0]) && cmpRows.some((t) => t.includes(few.name) && /تحسّن/.test(t)) && cmpRows.some((t) => /طالب قديم/.test(t) && /غير موجود في الأحدث/.test(t)), JSON.stringify(cmpRows));
    ok("إحصاء المقارنة: 1 ساء و1 تحسّن", /1\s*ساء حضوره/.test(b.querySelector(".cc-attcmp").textContent.replace(/\s+/g, " ")) && /1\s*تحسّن/.test(b.querySelector(".cc-attcmp").textContent.replace(/\s+/g, " ")), b.querySelector(".cc-attcmp").textContent.slice(0, 200));
    const gt = b.querySelector('[data-tbl-track="att-cmp"]');
    ok("قائمة المسارات تظهر تلقائياً في جدول فيه عمود «المسار» (المقارنة)", !!gt && gt.options.length === 3 && !b.querySelector('[data-tbl-track="att-0"]'), gt && gt.textContent);
    gt.value = "مسار ب"; gt.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
    const cmpB = [...b.querySelectorAll('[data-tblbox="att-cmp"] tbody tr')];
    ok("اختيار مسار في جدول المقارنة يعرض طلابه فقط", cmpB.length === 2 && cmpB.every((r) => /مسار ب/.test(r.textContent)) && /2 من 3/.test(b.querySelector('[data-tblbox="att-cmp"] [data-tbl-n]').textContent.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))), cmpB.length);
    c._att.hist().pop(); c.state.att.cmpWith = ""; delete c.state.tblSel["att-cmp"];
    // تنبيه مبكر: من وصل إلى الحد تماماً
    const keepAbs = few.absent; few.absent = Number(c.state.att.thr); c.render();
    const nr = b.querySelector(".cc-att-near");
    ok("تنبيه مبكر: طالب على الحد (3 غيابات) يظهر في شريط مستقل وعلامة «🔔 على الحد» في الجدول", !!nr && /وصلوا إلى الحد/.test(nr.textContent) && [...b.querySelectorAll('[data-tblbox="att-0"] tbody tr')].some((r) => r.textContent.includes(few.name) && /🔔 على الحد/.test(r.textContent)), nr && nr.textContent);
    c.state.tblSel["att-0"] = new Set(); nr.querySelector('[data-cc="att-sel-near"]').click(); await wait(100);
    ok("«حدّدهم في الجدول» يحدد من على الحد فقط", c.state.tblSel["att-0"].size === 1 && c.state.tblSel["att-0"].has(few.stu), [...c.state.tblSel["att-0"]].join());
    few.absent = keepAbs; c.state.tblSel["att-0"] = new Set();
    ao2.students.forEach((e, i) => { e.track = keep[i]; }); c.state.att.trackFilter = ""; c.render();
  }
  {   // سجل الإلغاءات: يُسجَّل ما أُلغي، وتقرير للإدارة، والتراجع بمعاينة وموافقة
    for (let i = 0; i < 30 && !(c._att.log() || []).length; i++) await wait(100);
    const L0 = c._att.log() || [], le = L0[0];
    ok("الإلغاء المنفّذ سُجّل على الجهاز بالحالة السابقة ورمزها", L0.length === 1 && le.app === "cancelled" && le.grp === "removed" && le.was === "مقبول" && le.wasCode === "accepted", JSON.stringify(L0));
    c.render();
    const lc = b.querySelector(".cc-log");
    ok("بطاقة سجل الإلغاءات في الحضور: الطالب والحالة السابقة وأزرار التقرير والتراجع", !!lc && lc.textContent.includes(le.name) && /مقبول/.test(lc.textContent) && !!lc.querySelector('[data-cc="log-word"]') && !!lc.querySelector('[data-cc="log-undo"][disabled]'), lc && lc.textContent.slice(0, 200));
    const bl = c._att.blocks();
    const bt = bl && bl.filter((x) => x.kind === "table");
    ok("تقرير الإلغاءات: عنوان وجدول بحسب المسار والمجموعة وجدول الأسماء بلا أرقام هوية", !!bl && bl[0].text === "تقرير الطلبات الملغاة" && bt.length === 2 && bt[0].rows[bt[0].rows.length - 1][0] === "المجموع" && bt[1].rows.length === 1 && bt[1].rows[0][1] === le.name && !JSON.stringify(bl).includes(le.stu), JSON.stringify(bl && bt.map((t) => t.rows)));
    const kvL = agent.version, krL = agent.run; let sentU = null;
    c.state.tblSel["att-log"] = new Set([le.stu]); c.render();
    agent.version = () => "1.5.9"; b.querySelector('[data-cc="log-undo"]').click(); await wait(150);
    ok("التراجع بإضافة قديمة (1.5.9): لا كتابة ورسالة بالإصدار 1.5.10", /1\.5\.10/.test(c.state.resultError || ""), c.state.resultError);
    c.state.resultError = ""; agent.version = () => "1.5.10";
    agent.run = async (cmds, opts) => {
      sentU = cmds[0];
      const go = await opts.onPlan({ kind: "cancel", undo: true, total: 1, cancel: 1, already: 0, invalid: 0, removeFromGroup: false, rows: [{ name: le.name, nid: le.stu, state: "cancel", why: "الحالة الآن «ملغي»", to: "مقبول" }] });
      return { results: [{ index: 0, type: "cancel", rows: [go ? { name: le.name, stu: le.stu, app: "cancelled", group: "", was: "ملغي", wasCode: "cancelled", to: "مقبول", toCode: "accepted" } : { name: le.name, stu: le.stu, app: "skipped" }] }] };
    };
    c.render(); b.querySelector('[data-cc="log-undo"]').click();
    for (let i = 0; i < 40 && !b.querySelector(".cc-plan-danger"); i++) await wait(100);
    const up = b.querySelector(".cc-plan-danger");
    ok("معاينة التراجع: «التراجع عن الإلغاء» وسيُعاد إلى «مقبول»", !!up && /التراجع عن الإلغاء/.test(up.textContent) && /سيُعاد طلبه إلى «مقبول»/.test(up.textContent), up && up.textContent.slice(0, 200));
    ok("أمر التراجع: حالة الطالب السابقة لكل بند، بلا إخراج من المجموعة", !!sentU && sentU.type === "cancel" && sentU.undo === true && sentU.removeFromGroup === false && sentU.items[0].status === "accepted" && sentU.items[0].stu === le.stu, JSON.stringify(sentU));
    up.querySelector('[data-cc="plan-ok"]').click();
    for (let i = 0; i < 40 && !(c._att.log()[0] || {}).undone; i++) await wait(100); await wait(200);
    ok("بعد التراجع: السجل يُظهر «↩ أُعيد إلى «مقبول»» والتقرير لم يعد يعدّه", !!c._att.log()[0].undone && /↩ أُعيد إلى «مقبول»/.test(b.querySelector(".cc-log").textContent) && c._att.blocks() === null, JSON.stringify(c._att.log()[0]));
    agent.version = kvL; agent.run = krL; c.state.resultError = "";
  }
  {   // «تنفيذ في النظام»: حالة الطالب، النقل، قبول/رفض الطلبات، تعديل البيانات من Excel — معاينة وموافقة وسجل وتراجع
    const kvW = agent.version, krW = agent.run, sent = [];
    const modeW = c.state.mode; c.state.mode = "write"; c.state.wr.op = "stu"; c.state.wr.text = ""; c.state.wr.out = null; agent.version = () => "1.5.10"; c.render();
    const wv = b.querySelector("#cc-write");
    ok("أداة «تنفيذ في النظام»: أربعة أوامر، وتنبيه بإضافة 1.6.0 حين تكون أقدم", !!wv && wv.querySelectorAll('[data-cc="wr-op"]').length === 4 && /1\.6\.0/.test(wv.textContent) && !!b.querySelector('[data-cc="mode"][data-m="write"]'), wv && wv.textContent.slice(0, 160));
    b.querySelector('[data-cc="wr-run"]').click(); await wait(120);
    ok("بإضافة قديمة: لا أمر يُرسل ورسالة 1.6.0", /1\.6\.0/.test(c.state.resultError || ""), c.state.resultError);
    c.state.resultError = ""; agent.version = () => "1.6.0";
    agent.run = async (cmds, opts) => {
      const cmd = cmds[0]; sent.push(cmd);
      if (cmd.type === "apps") return { results: [{ index: 0, type: "apps", rows: [{ app: "11", no: "APP-1", name: "متقدم أول", track: "مسار أ", status: "مقدم", score: "70", date: "2026-11-20" }, { app: "12", no: "APP-2", name: "متقدم ثان", track: "مسار ب", status: "مقدم", score: "50", date: "2026-11-21" }] }] };
      const its = cmd.items;
      const go = await opts.onPlan({ kind: "write", op: cmd.type, title: cmd.undo ? "تراجع" : "أمر", undo: !!cmd.undo, total: its.length, todo: its.length, same: 0, invalid: 0, rows: its.map((x) => ({ name: x.name || x.stu, nid: x.stu || x.app, state: "do", from: "قبل", to: "بعد", why: "" })) });
      return { results: [{ index: 0, type: cmd.type, label: cmd.label, rows: its.map((x) => go ? { name: x.name || x.stu, stu: String(x.stu || x.app), res: "done", from: "قبل", to: "بعد", undo: Object.assign({}, x, { status: "active", group: "G1" }) } : { name: x.name, stu: String(x.stu || x.app), res: "skipped" }) }] };
    };
    const ta = b.querySelector('[data-wr="text"]'); ta.value = "STU-W-1\nSTU-W-2, ignored"; ta.dispatchEvent(new Event("input", { bubbles: true }));
    const ss = b.querySelector('[data-wr="status"]'); ss.value = "suspended"; ss.dispatchEvent(new Event("change", { bubbles: true })); await wait(50);
    b.querySelector('[data-cc="wr-run"]').click();
    for (let i = 0; i < 40 && !b.querySelector(".cc-plan-danger"); i++) await wait(100);
    const wp = b.querySelector(".cc-plan-danger");
    ok("حالة الطالب: أمر stustatus بطالبين والحالة «موقوف»، ومعاينة حمراء قبل/بعد", sent.length === 1 && sent[0].type === "stustatus" && sent[0].status === "suspended" && sent[0].items.map((x) => x.stu).join() === "STU-W-1,STU-W-2" && !!wp && /قبل/.test(wp.textContent) && /نفّذ في النظام \(2\)/.test(wp.textContent), JSON.stringify(sent[0]));
    wp.querySelector('[data-cc="plan-ok"]').click();
    for (let i = 0; i < 40 && !c.state.wr.out; i++) await wait(100); await wait(200);
    ok("النتيجة: جدول «✓ نُفّذ» والسجل يضم الأمرين مع ما يلزم للتراجع", /✓ نُفّذ/.test((b.querySelector('[data-tblbox="wr-out"]') || {}).textContent || "") && c._att.log().filter((x) => x.op === "stustatus" && x.undoItem).length === 2 && !!b.querySelector(".cc-log"), JSON.stringify(c._att.log().slice(0, 2)));
    // النقل: بلا مجموعة ← خطأ واضح؛ «المجموعة للكل» تكمل السطر
    c.state.wr.op = "move"; c.state.wr.text = "STU-M-1\nSTU-M-2, S3G1"; c.state.wr.group = ""; c.render(); sent.length = 0;
    b.querySelector('[data-cc="wr-run"]').click(); await wait(120);
    ok("النقل بلا مجموعة لسطر: رسالة ولا أمر", /حدّد المجموعة الجديدة/.test(c.state.resultError || "") && !sent.length, c.state.resultError);
    c.state.resultError = ""; c.state.wr.group = "G2"; c.render();
    b.querySelector('[data-cc="wr-run"]').click();
    for (let i = 0; i < 40 && !b.querySelector(".cc-plan-danger"); i++) await wait(100);
    ok("النقل: المجموعة من السطر أو «المجموعة للكل»", sent.length === 1 && sent[0].type === "move" && sent[0].items[0].group === "G2" && sent[0].items[1].group === "S3G1", JSON.stringify(sent[0]));
    b.querySelector(".cc-plan-danger [data-cc='plan-no']").click(); for (let i = 0; i < 40 && c.state.busy; i++) await wait(100);
    // قبول/رفض الطلبات: قراءة القائمة ثم تحديد وتنفيذ
    c.state.wr.op = "app"; c.state.wr.apps = null; c.render(); sent.length = 0;
    b.querySelector('[data-cc="wr-apps"]').click(); for (let i = 0; i < 40 && !c.state.wr.apps; i++) await wait(100); await wait(100);
    ok("قراءة الطلبات: جدول قابل للتحديد بطلبين", sent[0] && sent[0].type === "apps" && sent[0].params.status === "submitted" && b.querySelectorAll('[data-tbl-sel="wr-apps"]').length === 2, JSON.stringify(sent[0]));
    const cb = b.querySelector('[data-tbl-sel="wr-apps"][value="12"]'); cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true }));
    const as = b.querySelector('[data-wr="appStatus"]'); as.value = "rejected"; as.dispatchEvent(new Event("change", { bubbles: true })); await wait(50);
    b.querySelector('[data-cc="wr-run"]').click();
    for (let i = 0; i < 40 && !b.querySelector(".cc-plan-danger"); i++) await wait(100);
    b.querySelector(".cc-plan-danger [data-cc='plan-ok']").click(); for (let i = 0; i < 40 && c.state.busy; i++) await wait(100); await wait(150);
    ok("حالة الطلبات: أمر appstatus للطلب المحدد وحده بالحالة «مرفوض»، وتحدّثت حالته في الجدول", sent[1] && sent[1].type === "appstatus" && sent[1].status === "rejected" && sent[1].items.length === 1 && sent[1].items[0].app === "12" && c.state.wr.apps.find((a) => a.app === "12").status === "بعد", JSON.stringify(sent[1]));
    // التراجع من السجل عن أمر جديد
    sent.length = 0; c.state.tblSel["att-log"] = new Set(["STU-W-1"]); c.render();
    b.querySelector('[data-cc="log-undo"]').click();
    for (let i = 0; i < 40 && !b.querySelector(".cc-plan-danger"); i++) await wait(100);
    b.querySelector(".cc-plan-danger [data-cc='plan-ok']").click(); for (let i = 0; i < 40 && c.state.busy; i++) await wait(100); await wait(150);
    ok("التراجع عن «حالة الطالب» من السجل: أمر stustatus بالتراجع وقيمة ما قبل، ثم «↩ أُعيد»", sent[0] && sent[0].type === "stustatus" && sent[0].undo === true && sent[0].items[0].stu === "STU-W-1" && sent[0].items[0].status === "active" && !!c._att.log().find((x) => x.op === "stustatus" && x.stu === "STU-W-1").undone, JSON.stringify(sent[0]));
    // تعديل البيانات من Excel: أعمدة معروفة تُطابق حقول النظام
    const wbx = new ExcelJS.Workbook(), wsx = wbx.addWorksheet("من ينقصه (للتعبئة)");
    wsx.addRow(["الاسم", "رقم الطالب", "رقم الهوية", "الحالة الاجتماعية", "تاريخ الميلاد", "عنوان السكن الحالي بالتفصيل", "عدد الناقص"]);
    wsx.addRow(["طالب أ", "STU-E-1", "401", "أعزب", "1999-03-05", "", 2]); wsx.addRow(["طالب ب", "STU-E-2", "402", "", "", "غزة - الرمال", 1]); wsx.addRow(["طالب ج", "STU-E-3", "403", "", "", "", 3]);
    const fx = new File([await wbx.xlsx.writeBuffer()], "نواقص.xlsx");
    const items = await c._wr.readEdit(fx);
    ok("ملف النواقص المعبّأ ← بنود تعديل: الحقول المعروفة فقط، والصف الفارغ يُتجاوز", items.length === 2 && items[0].stu === "STU-E-1" && items[0].fields.marital_status === "أعزب" && items[0].fields.birth_date === "1999-03-05" && !("current_address" in items[0].fields) && items[1].fields.current_address === "غزة - الرمال" && !Object.keys(items[0].fields).some((k) => /ناقص/.test(k)), JSON.stringify(items));
    c.state.wr.op = "edit"; c.state.wr.edit = items; c.state.wr.editFile = "نواقص.xlsx"; c.state.wr.onlyEmpty = true; c.render();
    ok("تعديل البيانات: الأمر edit بالفارغ فقط افتراضياً", JSON.stringify(c._wr.cmd()) === JSON.stringify({ type: "edit", label: "تعديل بيانات الطلاب", onlyEmpty: true, items: items.map((x) => ({ stu: x.stu, name: x.name, fields: x.fields })) }) && /الحالة الاجتماعية/.test(b.querySelector("#cc-write").textContent), JSON.stringify(c._wr.cmd()));
    agent.version = kvW; agent.run = krW; c.state.mode = modeW; c.state.wr.out = null; c.state.resultError = ""; c.render();
  }
  {   // حفظ النتائج على الجهاز: تبقى بعد إعادة الفتح، والخمول يخفي ولا يحذف، والمسح الصريح يحذف
    const snapAtt = c.state.att.out;
    c.render(); c._snap.flush(); await wait(1200);
    const sd = c._snap.get();
    ok("نتيجة الحضور حُفظت على الجهاز (IndexedDB) مع وقت حفظها", !!sd && !!sd.data.att && sd.data.att.students.length === snapAtt.students.length && sd.at.att instanceof Date, JSON.stringify(sd && Object.keys(sd.data)));
    ok("شريط الحداثة يقول: محفوظة على هذا الجهاز ولا جلب جديد إلا بطلبك", /محفوظة على هذا الجهاز/.test((b.querySelector(".cc-fresh") || {}).textContent || ""), (b.querySelector(".cc-fresh") || {}).textContent);
    // «إعادة فتح الصفحة»: الذاكرة فارغة ثم استرجاع من الجهاز بلا أي قراءة من النظام
    calls.length = 0; c.state.att.out = null; await c._snap.load(); await wait(200);
    ok("عند الفتح: نتيجة الحضور تعود من الجهاز كما هي بلا قراءة من النظام", !!c.state.att.out && c.state.att.out.students.length === snapAtt.students.length && calls.length === 0 && !!b.querySelector('[data-tblbox="att-0"]'), JSON.stringify({ n: c.state.att.out && c.state.att.out.students.length, calls }));
    // الخمول: يخفي ولا يحذف
    c.state.snapPaused = true; c.state.att.out = null; c.render(); await wait(900);
    const hidBar = b.querySelector('[data-cc="snap-restore"]');
    ok("بعد الخمول: النتيجة مخفية وزر «أظهرها» من المحفوظ", !!hidBar && /محفوظة على هذا الجهاز/.test(b.querySelector(".cc-fresh").textContent) && !!c._snap.get().data.att, "hidden");
    hidBar.click(); await wait(200);
    ok("«أظهرها» يعيد النتيجة من الجهاز", !!c.state.att.out && c.state.att.out.students.length === snapAtt.students.length, "restored");
    await c._snap.clear(); const keepA = c.state.att.out; c.state.att.out = null; await c._snap.load(); await wait(100);
    ok("المسح الصريح يحذف المحفوظ من الجهاز (لا شيء يعود بعده)", !c.state.att.out && !Object.keys(c._snap.get().data).length, JSON.stringify(Object.keys(c._snap.get().data)));
    c.state.att.out = keepA; c.render();
  }
  // غائبو آخر يوم بحسب المجموعة + نص واتساب
  let waAtt = ""; const ocA = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { waAtt = x; } }, configurable: true });
  const grpBox = b.querySelector(".cc-att-groups");
  ok("غائبو آخر يوم بحسب المجموعة", !!grpBox && grpBox.querySelectorAll(".cc-att-g").length >= 1 && !!b.querySelector('[data-cc="att-wa"]') && !!b.querySelector('[data-cc="att-wa-all"]'), grpBox && grpBox.textContent.slice(0, 120));
  b.querySelector('[data-cc="att-wa"]').click(); await wait(150);
  ok("نص واتساب لمجموعة: عنوان وأسماء وعدد", /^\*غياب 20\d\d-\d\d-\d\d — /.test(waAtt) && /١\. /.test(waAtt) && /الغائبون \d+/.test(waAtt), waAtt.slice(0, 160));
  b.querySelector('[data-cc="att-wa-all"]').click(); await wait(150);
  ok("نسخ نصوص كل المجموعات", /━━━━|^\*غياب/.test(waAtt), waAtt.slice(0, 80));
  try { Object.defineProperty(navigator, "clipboard", { value: ocA, configurable: true }); } catch (e) { /* */ }
  c.state.att.thr = 5; c.render();
  ok("رفع الحد إلى 5: لا تنبيه", !/⚠ تجاوز/.test(b.textContent) && /لا طالب تجاوز 5/.test(b.textContent), "thr");
  // تقرير حضور محفوظ بخيار «اليوم دائماً»: يقرأ تاريخ اليوم لا تاريخ الحفظ
  c.state.att.from = "2026-01-01"; c.state.att.to = "2026-01-05"; c.state.att.alwaysToday = true; c.state.att.out = null; c.render();
  c.state.saved = [{ id: "sv-att", name: "حضور اليوم", mode: "attend", cfg: JSON.parse(JSON.stringify(Object.assign({}, c.state.att, { from: "2026-01-01", to: "2026-01-05", out: null }))) }];
  c.render(); calls.length = 0; b.querySelector('[data-cc="sv-run"][data-id="sv-att"]').click();
  for (let i = 0; i < 60 && !c.state.att.out && !c.state.resultError; i++) await wait(200); await wait(200);
  ok("تقرير الحضور المحفوظ (اليوم دائماً): التاريخ اليوم وقراءة", c.state.att.from === App.ui.todayISO() && c.state.att.to === App.ui.todayISO() && calls.length >= 1, JSON.stringify({ f: c.state.att.from, calls: calls.length }));
  c.state.att.alwaysToday = false; c.state.saved = [];
  // زر «تقرير اليوم» يضبط الفترة على اليوم ويقرأ
  c.state.att.from = "2026-01-01"; c.state.att.to = "2026-01-05"; c.state.att.out = null; c.render();
  calls.length = 0; b.querySelector('[data-cc="att-today"]').click();
  for (let i = 0; i < 60 && !c.state.att.out && !c.state.resultError; i++) await wait(200); await wait(200);
  ok("تقرير اليوم: الفترة اليوم وأمر قراءة", c.state.att.from === App.ui.todayISO() && c.state.att.to === App.ui.todayISO() && calls.length >= 1, JSON.stringify({ f: c.state.att.from, calls: calls.length }));
  c.state.att.thr = 3; c.state.att.out = null; c.state.mode = "report"; c.state.wideLimit = 0;
  // أقراص النطاق تُفتح وتُغلق بالنقر (النقر على النص الداخلي أيضاً)
  c.state.mode = "report"; c.state.gopen = ""; c.render();
  b.querySelector('.cc-pill[data-gk="stages"] b').click(); await wait(100);
  ok("النقر على قرص «المراحل» يفتح قائمته", c.state.gopen === "stages" && b.querySelectorAll('[data-sc="stages"]').length === 3, c.state.gopen);
  b.querySelector('.cc-pill[data-gk="tracks"]').click(); await wait(100);
  ok("النقر على قرص «المسارات» ينقل الفتح إليه", c.state.gopen === "tracks" && b.querySelectorAll('[data-sc="tracks"]').length > 3, c.state.gopen);
  b.querySelector('.cc-pill[data-gk="tracks"]').click(); await wait(100);
  ok("النقر مرة ثانية يغلقها", c.state.gopen === "", c.state.gopen);
  // النطاق الموحّد: اختيار مسار ومرحلة من الشريط يسري على كل التبويبات
  c.state.groups = []; [c.state.sel, c.state.mis, c.state.cmp, c.state.sib, c.state.dq, c.state.grp, c.state.imp].forEach((x) => { x.tracks = []; if ("stages" in x) x.stages = []; });
  c.state.mode = "report"; c.state.gopen = "tracks"; c.render();
  const sc1 = b.querySelector('[data-sc="tracks"]'); sc1.click(); await wait(100);
  c.state.gopen = "stages"; c.render(); b.querySelector('[data-sc="stages"][value="المرحلة الثانية"]').click(); await wait(100);
  ok("النطاق: المسار والمرحلة يسريان على كل التبويبات", c.state.dq.tracks.length === 1 && c.state.imp.tracks.length === 1 && c.state.sel.tracks.length === 1 && c.state.sel.stages.join() === "الثان" && c.state.dq.stages.join() === "المرحلة الثانية" && c.state.mis.stages.join() === "الثان", JSON.stringify({ dq: c.state.dq.stages, sel: c.state.sel.stages, mis: c.state.mis.stages }));
  ok("القوائم المكررة داخل التبويب مخفية والشريط ظاهر", [...b.querySelectorAll("fieldset.cc-fs")].filter((f) => !f.closest(".cc-gbar") && /^(المسارات|المراحل)/.test((f.querySelector("legend") || {}).textContent || "")).every((f) => f.hidden) && !!b.querySelector(".cc-gbar"), "dupes");
  b.querySelector('[data-cc="gclear"]').click(); await wait(100);
  ok("«مسح الكل» يفرّغ النطاق في كل التبويبات", c.state.dq.tracks.length === 0 && c.state.sel.stages.length === 0 && c.state.imp.stages.length === 0, "clear");
  c.state.gopen = "";
  // «تنزيل الكل»: ملف Excel لكل مسار داخل ملف مضغوط واحد
  c.state.mode = "report"; c.state.labels = ["مسار الحلاقة الرجالية", "مسار التسويق الرقمي"];
  c.state.results = { results: [{ type: "list", heads: ["الاسم", "المجموعة"], rows: [{ cells: ["أ", "G1"] }] }, { type: "list", heads: ["الاسم", "المجموعة"], rows: [{ cells: ["ب", "G2"] }, { cells: ["ج", "G2"] }] }] }; c.render();
  let capA = null; const odA = App.ui.download; App.ui.download = (n, blob) => { capA = { n, blob }; };
  b.querySelector('[data-cc="export-all"]').click(); for (let i = 0; i < 60 && !capA; i++) await wait(150); App.ui.download = odA;
  const za = capA && await JSZip.loadAsync(await capA.blob.arrayBuffer());
  const namesA = za ? Object.keys(za.files).sort() : [];
  ok("تنزيل الكل: zip فيه ملف Excel لكل مسار", !!capA && /\.zip$/.test(capA.n) && namesA.length === 2 && namesA.includes("الحلاقة الرجالية.xlsx") && namesA.includes("التسويق الرقمي.xlsx"), JSON.stringify(namesA));
  { // ملف رسائل SMS: ملف Excel واحد بالاسم والجوال والمسار والمجموعة لكل الجداول
    const H = ["اسم الطالب", "رقم الهوية", "الجوال 1", "المجموعة"];
    c.state.labels = ["مسار الحلاقة الرجالية", "مسار التسويق الرقمي"];
    c.state.results = { results: [{ type: "list", heads: H, rows: [{ cells: ["زيد", "1", "0591234567", "S3G2"] }, { cells: ["عمر", "2", "", "S3G2"] }] }, { type: "list", heads: H, rows: [{ cells: ["هند", "3", "٠٥٩٨٨٨٧٧٧٧ / 0567000000", "S3G1"] }, { cells: ["هند", "3", "0598887777", "S3G1"] }] }] }; c.render();
    let cap = null; App.ui.download = (n, blob) => { cap = { n, blob }; };
    b.querySelector('[data-cc="export-sms"]').click(); for (let k = 0; k < 60 && !cap; k++) await wait(150); App.ui.download = odA;
    let got = []; if (cap) { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await cap.blob.arrayBuffer()); wb.worksheets[0].eachRow((r) => got.push([1, 2, 3, 4].map((x) => r.getCell(x).value))); }
    const flat = got.map((r) => r.join("|"));
    ok("ملف SMS: ملف Excel واحد بالاسم والجوال والمسار والمجموعة، والصفر البادئ محفوظ، بلا مكرر ولا من لا جوال له", !!cap && /^رسائل SMS .* \(2\)\.xlsx$/.test(cap.n) && flat.includes("اسم الطالب|رقم الجوال|المسار|المجموعة") && flat.includes("زيد|0591234567|مسار الحلاقة الرجالية|S3G2") && flat.includes("هند|0598887777|مسار التسويق الرقمي|S3G1") && !flat.some((x) => /عمر/.test(x)), cap && cap.n + " " + flat.join(" ; "));
    c.state.results = { results: [{ type: "list", heads: ["الاسم"], rows: [{ cells: ["أ"] }] }] }; c.render(); cap = null; App.ui.download = (n) => { cap = n; };
    b.querySelector('[data-cc="export-sms"]').click(); await wait(200); App.ui.download = odA;
    ok("ملف SMS: جدول بلا عمود جوال لا يُنزّل ملفاً فارغاً", cap === null, String(cap)); }
  c.state.results = null;
  ok("جدول الاختبارات يقبل بيانات المركز", typeof (App.examSheet || {}).useData === "function");
  // أعمدة الوقت اليدوية (ساعة الحضور/الخروج) لا تُملأ بعدد ساعات المسار
  const tdf = App.converterCore.trackDataFieldFor;
  ok("«ساعة الخروج» و«ساعة الحضور» و«الانصراف» لا تُربط بساعات المسار", !tdf("ساعة الخروج") && !tdf("ساعة الحضور") && !tdf("ساعة الانصراف") && !tdf("وقت الخروج"), [tdf("ساعة الخروج"), tdf("ساعة الحضور")].join("|"));
  ok("«عدد الساعات» و«الساعات المكتملة» ما زالتا تُربطان بساعات المسار", !!tdf("عدد الساعات التدريبية") && tdf("الساعات المكتملة") === App.converterCore.TRACK_DATA_COLS.hoursCompleted, tdf("عدد الساعات التدريبية"));

  // ===== إضافات تاب النماذج (forms-extra): ملفات الزملاء والأدوات =====
  ok("إضافات تاب النماذج محمَّلة (شاهد اكتمال تهيئة التطبيق)", !!App.formsExtra);
  if (App.formsExtra) {
    const day = 86400000, t0 = Date.now();
    let ffiles = [
      { id: "f1", name: "أقدم رفعاً.pdf", cat: "تقارير", by: "د.يوسف", at: new Date(t0 - 30 * day).toISOString(), up: new Date(t0 - 30 * day).toISOString(), size: 2048 },
      { id: "f2", name: "أنشأته قبل أشهر ورفعته اليوم.docx", cat: "تقارير", by: "د.يوسف", at: new Date(t0 - 200 * day).toISOString(), up: new Date(t0).toISOString(), size: 2048 },
      { id: "f3", name: "اختبار-قديم.txt", cat: "أخرى", by: "د.يوسف", at: new Date(t0 - 2 * day).toISOString(), up: "", size: 10 },
      { id: "f4", name: "لشخص آخر.pdf", cat: "تقارير", by: "رشا", at: new Date(t0).toISOString(), up: new Date(t0).toISOString(), size: 5 },
    ];
    let fbeat = { at: new Date(t0 - 60000).toISOString(), by: "د.يوسف", host: "PC", lastName: "x.pdf", lastAt: new Date(t0).toISOString(), uploaded: 1 };
    let frules = [{ match: "فاتورة", cat: "تقارير" }], ftrash = [{ id: "t1", name: "محذوف.pdf", by: "رشا", cat: "تقارير", size: 100, at: new Date().toISOString() }], flocked = false;
    const fsent = [];
    const ofetch = window.fetch;
    window.fetch = async (u, o) => {
      if (!String(u).includes("script.google.com")) return ofetch(u, o);
      const q = JSON.parse(o.body); fsent.push(q.action + (q.id ? ":" + q.id : ""));
      let d = { ok: true };
      if (q.action === "dropList") d = { files: JSON.parse(JSON.stringify(ffiles)), cats: ["تقارير", "أخرى"], folder: "x", beat: fbeat, locked: flocked };
      else if (q.action === "dropCats") d = { cats: ["تقارير", "أخرى"], locked: flocked };
      else if (q.action === "dropRules") d = { rules: frules };
      else if (q.action === "dropRulesSave") { frules = q.rules; d = { ok: true, rules: frules }; }
      else if (q.action === "dropTrash") d = { files: ftrash };
      else if (q.action === "dropRestore") { ftrash = ftrash.filter((x) => x.id !== q.id); }
      else if (q.action === "dropDelete") { ffiles = ffiles.filter((x) => x.id !== q.id); }
      else if (q.action === "dropFile") d = { name: "x.png", mime: "image/png", data: btoa("x") };
      else if (q.action === "dropTokenSet") { flocked = !q.clear; d = { ok: true, token: q.clear ? "" : "TOKEN1234567890A" }; }
      return { json: async () => d };
    };
    localStorage.setItem("tamkeen:drop-key", "k"); localStorage.removeItem("tamkeen:drop-seen");
    location.hash = "#forms"; await wait(400);
    for (let i = 0; i < 40 && document.querySelector("#frm-drop [data-drop=\"load\"]") === null; i++) await wait(150);
    await App.formsExtra.refresh(); await wait(500);
    const loadBtn = document.querySelector('#frm-drop [data-drop="load"]'); if (loadBtn) { loadBtn.click(); await wait(900); }
    ok("شارة المراقب: يعمل بنبضة حديثة", /المراقب يعمل/.test((document.querySelector(".fx-watch") || {}).textContent || "") && !!document.querySelector(".fx-watch .fx-dot.green"), (document.querySelector(".fx-watch") || {}).textContent);
    ok("الصفحة ثلاثة أقسام: الجاهزة ونماذجي وملفات الزملاء", [...document.querySelectorAll(".frm-sec")].length === 3 && document.getElementById("view-forms").dataset.sec === "forms" && document.querySelectorAll("#frm-body .frm-card").length === App.forms.FORMS.length, document.getElementById("view-forms").dataset.sec);
    ok("قسم الجاهزة يعرض شرائح التصنيف بأعدادها", [...document.querySelectorAll("#frm-cats .frm-cat")].length === 4 && /\d/.test((document.querySelector("#frm-cats .frm-cat b") || {}).textContent || ""), [...document.querySelectorAll("#frm-cats .frm-cat")].map((x) => x.textContent).join("|"));
    document.querySelector('[data-frm-sec="people"]').click(); await wait(700);
    ok("قسم ملفات الزملاء: بطاقة لكل شخص", document.getElementById("view-forms").dataset.sec === "people" && document.querySelectorAll(".frm-pcard").length === 2, document.querySelectorAll(".frm-pcard").length);
    const personBtn = document.querySelector('[data-frm-cat="by:د.يوسف"]'); personBtn && personBtn.click(); await wait(900);
    ok("آخر ما أُضيف: ملف أُنشئ قديماً ورُفع اليوم أولاً", (document.querySelector(".fx-latest .fx-hit b") || {}).textContent === "أنشأته قبل أشهر ورفعته اليوم.docx", (document.querySelector(".fx-latest .fx-hit b") || {}).textContent);
    const gridNames = [...document.querySelectorAll("#frm-body .frm-groupgrid .frm-card h3")].map((h) => h.textContent);
    ok("ترتيب التصنيف بتاريخ الرفع: الأحدث رفعاً أولاً", gridNames.indexOf("أنشأته قبل أشهر ورفعته اليوم") >= 0 && gridNames.indexOf("أنشأته قبل أشهر ورفعته اليوم") < gridNames.indexOf("أقدم رفعاً"), JSON.stringify(gridNames));
    document.querySelector('[data-fx="pick-test"]').click(); await wait(300);
    ok("تحديد ملفات الاختبار", /\(1\)/.test(document.querySelector('[data-fx="bulkdel"]').textContent), document.querySelector('[data-fx="bulkdel"]').textContent);
    window.confirm = () => true; document.querySelector('[data-fx="bulkdel"]').click(); await wait(1500);
    ok("الحذف الجماعي أرسل dropDelete لملف الاختبار", fsent.includes("dropDelete:f3") && !ffiles.some((x) => x.id === "f3"), JSON.stringify(fsent.filter((x) => /Delete/.test(x))));
    // المعاينة
    const pv = document.querySelector('[data-fx="preview"]'); if (pv) { pv.click(); await wait(800); }
    ok("المعاينة تفتح نافذة بالصورة", !!document.querySelector(".fx-modal"), "modal"); const cl = document.querySelector('.fx-modal [data-fx="close"]'); if (cl) cl.click();
    // قواعد التصنيف
    document.querySelector('[data-fx-op="rules"]').click(); await wait(900);
    document.querySelector('[data-fx="rule-add"]').click(); await wait(200);
    const rin = [...document.querySelectorAll("[data-fx-rm]")].pop(); rin.value = "كتاب|book"; rin.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector('[data-fx="rule-save"]').click(); await wait(700);
    ok("حفظ قاعدة تصنيف جديدة", frules.length === 2 && frules[1].match === "كتاب|book", JSON.stringify(frules));
    // السلة
    document.querySelector('[data-fx-op="trash"]').click(); await wait(900);
    document.querySelector('[data-fx="restore"]').click(); await wait(1200);
    ok("استعادة ملف من سلة المحذوفات", fsent.includes("dropRestore:t1") && ftrash.length === 0, JSON.stringify(fsent.filter((x) => /Restore/.test(x))));
    // حماية الرابط
    document.querySelector('[data-fx-op="token"]').click(); await wait(400);
    document.querySelector('[data-fx="tk-new"]').click(); await wait(700);
    ok("حماية الرابط: رمز جديد يظهر في الرابط", flocked && /drop\.html\?k=TOKEN1234567890A/.test(document.querySelector(".fx-ops-panel").textContent), document.querySelector(".fx-ops-panel").textContent.slice(0, 80));
    document.querySelector('[data-fx="tk-clear"]').click(); await wait(600);
    ok("إلغاء الحماية", !flocked, "clear");
    window.fetch = ofetch; localStorage.removeItem("tamkeen:drop-key"); localStorage.removeItem("tamkeen:drop-seen");
    location.hash = "#dashboard";
  }

  // مطابقة أوراق التوقيع: قراءة بالذكاء الاصطناعي (مُحاكاة) ← مراجعة ← مقارنة بالمسجلين ← قائمة من لم يوقّع
  {
    const oldVision = App.ai.vision, oldHas = App.ai.hasKey, oldRun = agent.run;
    App.ai.hasKey = () => true;
    App.ai.vision = async () => JSON.stringify({ title: "ورقة 1", rows: [
      { name: "أحمد علي محمد", signed: true, confidence: 0.95 },
      { name: "خالد سعيد", signed: false, confidence: 0.9 },
      { name: "محمود يوسف حسن", signed: true, confidence: 0.9 },
      { name: "اسم غريب تماما", signed: true, confidence: 0.9 },
      { name: "سمي عمرو", id: "٢٠٢٠٢٠٢٠٢٠", signed: true, confidence: 0.9 },
    ] });
    agent.run = async (cmds) => ({ results: cmds.map((cm) => ({ type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية"], rows: [
      { cells: ["أحمد علي محمد", "101", "G1"] }, { cells: ["خالد سعيد", "102", "G1"] }, { cells: ["سامي عمر", "103", "G1", "2020202020"] }, { cells: ["محمود يوسف حسين", "104", "G1"] },
    ] })) });
    c.state.mode = "sign"; c.state.groups = []; c.state.sig = Object.assign(c.state.sig, { tracks: ["1"], stages: [], status: "9", files: [{ name: "ورقة1.jpg", mime: "image/jpeg", data: "AAAA", thumb: "data:image/jpeg;base64,AAAA", w: 10, h: 10 }], rows: null, reg: null, manual: {} });
    c.render();
    ok("تبويب مطابقة التوقيعات: حقل الصور وزر القراءة", !!b.querySelector("#cc-sig-files") && !!b.querySelector('[data-cc="sig-read"]') && !!b.querySelector('[data-cc="run-sig"]'), "view");
    b.querySelector('[data-cc="sig-read"]').click();
    for (let i = 0; i < 40 && !c.state.sig.rows; i++) await wait(100); await wait(150);
    ok("قراءة الصورة: خمسة أسماء في المحرّر", !!c.state.sig.rows && c.state.sig.rows.length === 5 && [...b.querySelectorAll("#cc-sig input")].some((i) => /أحمد علي محمد/.test(i.value)), JSON.stringify(c.state.sig.rows && c.state.sig.rows.length));
    b.querySelector('[data-cc="run-sig"]').click();
    for (let i = 0; i < 40 && !c.state.sig.reg; i++) await wait(100); await wait(300);
    const sg = c.state.sig;
    ok("المسجلون من نظام المركز: أربعة", !!sg.reg && sg.reg.length === 4, JSON.stringify(sg.reg && sg.reg.length) + " " + c.state.resultError);
    let sgCopy = ""; const ocS = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { sgCopy = x; } }, configurable: true });
    const unsigned = b.querySelector('[data-tblbox="sig-miss"]') ? b.querySelector('[data-tblbox="sig-miss"]').textContent : b.textContent;
    ok("من لم يوقّع: خالد فقط (ورقته فارغة)؛ سامي طابقته الهوية رغم تشوّه اسمه", /خالد سعيد/.test(unsigned) && !/سامي عمر/.test(unsigned) && !/أحمد علي محمد/.test(unsigned), unsigned.replace(/\s+/g, " ").slice(0, 200));
    ok("تقارب الأسماء (حسين/حسن) يُطابَق ولا يُعدّ غائباً", !/محمود يوسف حسين/.test(unsigned), "fuzzy");
    const cp = b.querySelector('[data-cc="sig-copy"]'); if (cp) { cp.click(); await wait(150); }
    ok("نسخ قائمة من لم يوقّعوا", /لم يوقّعوا/.test(sgCopy) && /خالد سعيد/.test(sgCopy) && sgCopy.includes("\n"), sgCopy.slice(0, 120));
    try { Object.defineProperty(navigator, "clipboard", { value: ocS, configurable: true }); } catch (e) { /* */ }
    ok("زر تنزيل Excel للمطابقة", !!b.querySelector('[data-cc="export-sig"]'), "xlsx");
    // اختيار كل المراحل (بعناوينها) يجب أن يُترجَم إلى دورات لا إلى خطأ «لا توجد دورة»
    c.state.sig.tracks = []; c.state.sig.stages = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة"]; c.state.sig.reg = null; c.state.resultError = ""; c.render();
    calls.length = 0; calls.plist = []; let sent = [];
    const runB = agent.run; agent.run = async (cmds) => { sent = cmds.map((x) => x.params); return runB(cmds); };
    c.state.wideLimit = 1000; c.state.wide = null;
    b.querySelector('[data-cc="run-sig"]').click();
    for (let i = 0; i < 40 && !c.state.sig.reg && !c.state.resultError; i++) await wait(100); await wait(200);
    ok("كل المراحل: تُجلب المسجلون بلا خطأ «لا توجد دورة»", !/لا توجد دورة/.test(c.state.resultError || "") && !!c.state.sig.reg && c.state.sig.reg.length >= 1, JSON.stringify({ err: c.state.resultError, sent, wide: !!c.state.wide, busy: c.state.busy }));
    agent.run = runB;
    App.ai.vision = oldVision; App.ai.hasKey = oldHas; agent.run = oldRun; c.state.mode = "report"; c.state.sig.rows = null; c.state.sig.reg = null; c.render();
  }

  // مقارنة ملف Excel خارجي بالمسجلين
  {
    const oldRun = agent.run;
    agent.run = async (cmds) => ({ results: cmds.map((cm) => ({ type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية", "الجوال"], rows: [
      { cells: ["أحمد علي محمد", "201", "G1", "1012345678", "0501112222"] }, { cells: ["ليلى حسن", "202", "G1", "1099999999", "0500000000"] }, { cells: ["فهد منصور", "203", "G1", "1088888888", "0505555555"] },
    ] })) });
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("كشف");
    ws.addRow(["كشف متدربين"]); ws.addRow(["م", "اسم المتدرب", "رقم الهوية", "الجوال"]);
    ws.addRow([1, "أحمد علي محمد", "1012345678", "0501112222"]); ws.addRow([2, "ليلى حسن", "1099999999", "0503334444"]); ws.addRow([3, "نورة خالد", "1066666666", "0507776666"]);
    const file = new File([await wb.xlsx.writeBuffer()], "كشف.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    c.state.mode = "xl"; c.state.groups = []; c.state.xl = Object.assign(c.state.xl, { tracks: ["1"], stages: [], status: "8", sheets: [], out: null, reg: null }); c.render();
    ok("تبويب مقارنة Excel: حقل الملف", !!b.querySelector("#cc-xl-file") && !!b.querySelector('[data-cc="run-xl"]'), "view");
    const inp = b.querySelector("#cc-xl-file"), dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
    for (let i = 0; i < 40 && !c.state.xl.sheets.length; i++) await wait(100); await wait(200);
    const xm = c.state.xl.map;
    ok("قراءة الملف وتخمين الأعمدة", c.state.xl.sheets.length === 1 && c.state.xl.sheets[0].rows.length === 3 && xm.name === 1 && xm.id === 2 && xm.phone === 3, JSON.stringify({ n: c.state.xl.sheets.length, m: xm, err: c.state.resultError }));
    c.state.wideLimit = 1000; c.state.wide = null;
    b.querySelector('[data-cc="run-xl"]').click();
    for (let i = 0; i < 40 && !c.state.xl.out && !c.state.resultError; i++) await wait(100); await wait(200);
    const xo = c.state.xl.out;
    ok("نتيجة المقارنة: ناقص في النظام (نورة) وليس في الكشف (فهد) وفرق جوال (ليلى)", !!xo && xo.missingInSystem.length === 1 && xo.missingInSystem[0].name === "نورة خالد" && xo.notInFile.length === 1 && xo.notInFile[0].name === "فهد منصور" && xo.diffs.length === 1 && xo.diffs[0].why.includes("الجوال"), JSON.stringify({ o: xo && [xo.missingInSystem.length, xo.notInFile.length, xo.diffs.length], err: c.state.resultError }));
    ok("عرض الجداول وزر التنزيل", !!b.querySelector('[data-tblbox="xl-missing"]') && !!b.querySelector('[data-cc="export-xl"]') && /نورة خالد/.test(b.querySelector('[data-tblbox="xl-missing"]').textContent), "tables");
    agent.run = oldRun; c.state.mode = "report"; c.state.xl.out = null; c.state.xl.reg = null; c.state.xl.sheets = []; c.render();
  }

  // تقرير الصباح: حضور اليوم + الناقصون، وملخص واحد
  {
    c.state.mode = "morning"; c.state.groups = []; c.state.att = Object.assign(c.state.att, { tracks: [], stages: [], out: null, alwaysToday: false, thr: 3 }); c.state.mis.out = null; c.state.morning.mis = true; c.state.wideLimit = 100000; c.state.wide = null; c.render();
    ok("تبويب تقرير الصباح: زر البدء وخيار الناقصين", !!b.querySelector('[data-cc="run-morning"]') && !!b.querySelector('[data-morning="mis"]'), "view");
    calls.length = 0; b.querySelector('[data-cc="run-morning"]').click();
    for (let i = 0; i < 80 && !(c.state.att.out && c.state.mis.out) && !c.state.resultError; i++) await wait(200); await wait(300);
    ok("تقرير الصباح: قُرئ الحضور بتاريخ اليوم والناقصون", c.state.att.from === App.ui.todayISO() && c.state.att.to === App.ui.todayISO() && !!c.state.att.out && !!c.state.mis.out, JSON.stringify({ f: c.state.att.from, a: !!c.state.att.out, m: !!c.state.mis.out, err: c.state.resultError }));
    let morTxt = ""; const ocM = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { morTxt = x; } }, configurable: true });
    const mb = b.querySelector('[data-cc="morning-copy"]'); if (mb) { mb.click(); await wait(200); }
    ok("ملخص واتساب لتقرير الصباح", /^\*تقرير الصباح — /.test(morTxt) && /الغياب بحسب المجموعة|لا غياب/.test(morTxt) && /ناقصو التقييمات|أكملوا التقييمات/.test(morTxt), morTxt.slice(0, 200));
    try { Object.defineProperty(navigator, "clipboard", { value: ocM, configurable: true }); } catch (e) { /* */ }
    c.state.mode = "report"; c.state.att.out = null; c.state.mis.out = null; c.state.wideLimit = 0; c.render();
  }

  // جاهزية التخرج: حضور الفترة (+ التقييمات) ← مستوفون وغير مستوفين بأسبابهم
  {
    c.state.mode = "grad"; c.state.groups = []; c.state.att = Object.assign(c.state.att, { tracks: [], stages: [], out: null }); c.state.mis.out = null;
    c.state.grad = Object.assign(c.state.grad, { from: "2026-11-08", to: "2026-11-11", maxAbs: 1, minRate: 0, countExcused: false, requireEval: false, out: null }); c.state.wideLimit = 100000; c.state.wide = null; c.render();
    ok("تبويب الجاهزية: الحقول وزر الفحص", !!b.querySelector('[data-grad="maxAbs"]') && !!b.querySelector('[data-cc="run-grad"]') && !b.querySelector('[data-cc="run-grad"]').disabled, "view");
    b.querySelector('[data-cc="run-grad"]').click();
    for (let i = 0; i < 80 && !c.state.grad.out && !c.state.resultError; i++) await wait(200); await wait(300);
    const go = c.state.grad.out;
    ok("الجاهزية: طالبان، أحدهما غاب أكثر من الحد (1)", !!go && go.rows.length === 2 && go.rows.filter((g) => !g.ok).length >= 1 && go.rows.some((g) => g.reasons.some((x) => /غياب/.test(x))), JSON.stringify({ n: go && go.rows.length, err: c.state.resultError }));
    ok("عرض غير المستوفين وزر التنزيل والنسخ", !!b.querySelector('[data-tblbox="grad-no"]') && !!b.querySelector('[data-cc="export-grad"]') && !!b.querySelector('[data-cc="grad-copy"]'), "view2");
    let gTxt = ""; const ocG = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { gTxt = x; } }, configurable: true });
    b.querySelector('[data-cc="grad-copy"]').click(); await wait(200);
    ok("نسخ قائمة غير المستوفين", /^\*غير مستوفين للتخرج/.test(gTxt) && /غياب/.test(gTxt), gTxt.slice(0, 120));
    try { Object.defineProperty(navigator, "clipboard", { value: ocG, configurable: true }); } catch (e) { /* */ }
    c.state.mode = "report"; c.state.att.out = null; c.state.grad.out = null; c.state.wideLimit = 0; c.render();
  }

  // تذكير دوري بالتقارير المحفوظة
  {
    const oldPrompt = window.prompt;
    c.state.mode = "report"; c.state.saved = [{ id: String(Date.now() - 5 * 86400000), name: "تقرير اختبار التذكير", mode: "report", cfg: JSON.parse(JSON.stringify(c.state.sel)) }]; c.render();
    window.prompt = () => "2";
    const rb = b.querySelector('[data-cc="sv-remind"]');
    ok("زر التذكير الدوري بجانب التقرير المحفوظ", !!rb, "btn");
    if (rb) { rb.click(); await wait(200); }
    ok("ضبط التذكير كل يومين", c.state.saved[0].every === 2, JSON.stringify(c.state.saved[0].every));
    App.centerCmd.renderDash(); await wait(100);
    const dsh = document.getElementById("dash-saved");
    ok("اللوحة الرئيسية تعرض التقرير المستحق (مضى 5 أيام > 2)", !!dsh && !dsh.hidden && /تقرير اختبار التذكير/.test(dsh.textContent) && /شغّله الآن/.test(dsh.textContent) && /تذكير كل/.test(dsh.textContent), dsh && dsh.textContent.slice(0, 160));
    c.state.saved[0].ran = new Date().toISOString(); App.centerCmd.renderDash(); await wait(100);
    ok("بعد التشغيل لا يظهر تنبيه الاستحقاق", !/شغّله الآن/.test((document.getElementById("dash-saved") || {}).textContent || ""), "after-run");
    window.prompt = oldPrompt; c.state.saved = []; App.centerCmd.renderDash(); c.render();
  }

  // صورة إلى جدول: قراءة (مُحاكاة) ← جدول ← تحويله إلى مقارنة Excel
  {
    const oldVision = App.ai.vision, oldHas = App.ai.hasKey;
    App.ai.hasKey = () => true;
    App.ai.vision = async () => JSON.stringify({ title: "كشف", heads: ["الاسم", "رقم الهوية", "الجوال"], rows: [["أحمد علي محمد", "1012345678", "0501112222"], ["ليلى حسن", "1099999999", "0503334444"], ["نورة خالد", "1066666666", "0507776666"]] });
    c.state.mode = "img"; c.state.img = Object.assign(c.state.img, { files: [{ name: "كشف.jpg", mime: "image/jpeg", data: "AAAA", thumb: "data:image/jpeg;base64,AAAA", w: 10, h: 10 }], tables: null, failed: [] }); c.render();
    ok("تبويب صورة إلى جدول: حقل الصور وزر القراءة", !!b.querySelector("#cc-img-files") && !!b.querySelector('[data-cc="img-read"]'), "view");
    b.querySelector('[data-cc="img-read"]').click();
    for (let i = 0; i < 40 && !c.state.img.tables; i++) await wait(100); await wait(200);
    ok("الجدول المقروء يظهر بصفوفه الثلاثة", !!c.state.img.tables && c.state.img.tables[0].rows.length === 3 && !!b.querySelector('[data-tblbox="img-0"]') && /نورة خالد/.test(b.querySelector('[data-tblbox="img-0"]').textContent), JSON.stringify(c.state.img.tables && c.state.img.tables.length));
    b.querySelector('[data-cc="img-xl"]').click(); await wait(200);
    ok("«قارنه بالمسجلين»: ينتقل إلى مقارنة Excel ومعه الأعمدة المخمّنة", c.state.mode === "xl" && c.state.xl.sheets.length === 1 && c.state.xl.map.name === 0 && c.state.xl.map.id === 1 && c.state.xl.map.phone === 2, JSON.stringify({ m: c.state.mode, map: c.state.xl.map }));
    App.ai.vision = oldVision; App.ai.hasKey = oldHas; c.state.mode = "report"; c.state.img.tables = null; c.state.img.files = []; c.state.xl.sheets = []; c.render();
  }

  // الترتيب الأبجدي في توليد القوالب (الأساسي) يجب أن يعطي أسماء مرتّبة
  {
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("ورقة");
    ws.addRow(["م", "الطالب"]); ws.addRow(["1", "مثال"]);
    const buf = await wb.xlsx.writeBuffer();
    const names = ["سمر فريد", "أحمد علي", "ياسمين", "إسراء حسن", "بشرى سعد", "الجوهرة محمد", "ليلى"];
    const gen = await App.converterCore.generate({ templateBuffer: buf, templateIsDocx: false, templateName: "اختبار", templateHeaders: ["م", "الطالب"], mapping: { "م": "", "الطالب": "الطالب" }, dataRows: names.map((n) => ({ "الطالب": n })), outputFormat: "xlsx", autoNumberHeader: "م", sortRowsBy: "الطالب" });
    const wb2 = new ExcelJS.Workbook(); await wb2.xlsx.load(await gen.blob.arrayBuffer());
    const got = []; wb2.worksheets[0].eachRow((r, n) => { if (n > 1) got.push(String(r.getCell(2).value)); });
    const want = ["أحمد علي", "إسراء حسن", "بشرى سعد", "الجوهرة محمد", "سمر فريد", "ليلى", "ياسمين"];
    ok("توليد القالب مع ترتيب أبجدي حسب «الطالب»", JSON.stringify(got) === JSON.stringify(want), got);
  }

  // الشريط التعاقبي: اختيار المرحلة يقصر المسارات على المرتبطة بها ويُسقط ما لم يعد مرتبطاً
  {
    c.state.mode = "report"; c.state.gopen = ""; c.state.groups = [];
    [c.state.sel, c.state.mis, c.state.cmp, c.state.sib, c.state.dq, c.state.grp, c.state.imp, c.state.att, c.state.sig, c.state.xl].forEach((x) => { x.tracks = []; if ("stages" in x) x.stages = []; });
    const trF = App.centerSchema.studentFilters.fields.find((f) => f.name === "track_id").options;
    const trAr = trF.find((o) => /الترجمة/.test(o.t)).v;      // مسار ليس له دورة في المرحلة الثالثة
    c.render();
    b.querySelector('.cc-pill[data-gk="tracks"]').click(); await wait(100);
    const allTracks = [...b.querySelectorAll('[data-sc="tracks"]')].map((x) => x.nextElementSibling.textContent);
    ok("بلا مرحلة: كل المسارات تظهر (بينها الترجمة)", allTracks.length >= 6 && allTracks.some((n) => /الترجمة/.test(n)), allTracks);
    c.state.sel.tracks = [String(trAr)]; c.state.att.tracks = [String(trAr)];
    b.querySelector('.cc-pill[data-gk="stages"]').click(); await wait(100);
    const s3 = [...b.querySelectorAll('[data-sc="stages"]')].find((x) => x.value === "المرحلة الثالثة");
    s3.click(); await wait(150);
    ok("اختيار المرحلة الثالثة يُسقط مسار الترجمة المحدَّد (لا دورة له فيها)", !c.state.sel.tracks.includes(String(trAr)) && !c.state.att.tracks.includes(String(trAr)), JSON.stringify(c.state.sel.tracks));
    b.querySelector('.cc-pill[data-gk="tracks"]').click(); await wait(100);
    const t3 = [...b.querySelectorAll('[data-sc="tracks"]')].map((x) => x.nextElementSibling.textContent);
    ok("المرحلة الثالثة: المسارات المرتبطة بها فقط (خمسة بلا الترجمة)", t3.length === 5 && !t3.some((n) => /الترجمة/.test(n)) && t3.some((n) => /الحلاقة/.test(n)), t3);
    ok("ترتيب الأقراص: المراحل ثم المسارات ثم المجموعات", (() => { const k = [...b.querySelectorAll(".cc-gbar .cc-pill")].map((x) => x.dataset.gk); return k.join() === "stages,tracks,groups"; })(), [...b.querySelectorAll(".cc-gbar .cc-pill")].map((x) => x.dataset.gk));
    c.state.gopen = ""; [c.state.sel, c.state.mis, c.state.cmp, c.state.sib, c.state.dq, c.state.grp, c.state.imp, c.state.att, c.state.sig, c.state.xl].forEach((x) => { x.tracks = []; if ("stages" in x) x.stages = []; }); c.render();
  }

  // إعدادات توليد تواريخ الحضور تُحفظ وتعود في كل مرة
  {
    const D = App.converter._dates, st = D.state(), key = "tamkeen-admin:conv-sticky";
    const old = localStorage.getItem(key);
    localStorage.removeItem(key);
    Object.assign(st, { datesEnabled: true, datesStart: "2026-12-01", datesEnd: "2026-12-15", datesWeekdays: [0, 2], groupWeekdays: { "S3G1": [0, 2, 4] } });
    D.save();
    Object.assign(st, { datesEnabled: false, datesStart: "", datesEnd: "", datesWeekdays: [], groupWeekdays: {} });
    D.restore();
    ok("التواريخ المحفوظة تعود: التفعيل والمدى وأيام الأسبوع", st.datesEnabled === true && st.datesStart === "2026-12-01" && st.datesEnd === "2026-12-15" && JSON.stringify(st.datesWeekdays) === "[0,2]", JSON.stringify([st.datesEnabled, st.datesStart, st.datesEnd, st.datesWeekdays]));
    ok("أيام كل مجموعة تعود", JSON.stringify(st.groupWeekdays) === JSON.stringify({ "S3G1": [0, 2, 4] }), JSON.stringify(st.groupWeekdays));
    // تعديل مجموعة أخرى لا يمحو المحفوظة، والتعديل يُحفظ
    st.groupWeekdays = { "S3G2": [1, 3] }; st.datesEnd = "2026-12-20"; D.save();
    st.groupWeekdays = {}; D.restore();
    ok("التعديل يُحفظ ولا يمحو مجموعات سبق ضبطها", st.datesEnd === "2026-12-20" && JSON.stringify(st.groupWeekdays["S3G1"]) === "[0,2,4]" && JSON.stringify(st.groupWeekdays["S3G2"]) === "[1,3]", JSON.stringify(st.groupWeekdays));
    // إلغاء كل أيام مجموعة يُحفظ فعلاً
    st.groupWeekdays = { "S3G1": [] }; D.save(); st.groupWeekdays = {}; D.restore();
    ok("إلغاء أيام مجموعة يتغلّب على المحفوظ", JSON.stringify(st.groupWeekdays["S3G1"]) === "[]", JSON.stringify(st.groupWeekdays));
    Object.assign(st, { datesEnabled: false, datesStart: "", datesEnd: "", datesWeekdays: [], groupWeekdays: {} });
    if (old === null) localStorage.removeItem(key); else localStorage.setItem(key, old);
  }

  // دوام المجموعتين: خياران يُطبَّقان على كل المسارات
  {
    const D = App.converter._dates, st = D.state(), key = "tamkeen-admin:conv-sticky", old = localStorage.getItem(key);
    localStorage.removeItem(key);
    const file = async (rows, name) => { const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("s"); rows.forEach((r) => ws.addRow(r)); return new File([await wb.xlsx.writeBuffer()], name); };
    const put = (id, f) => { const dt = new DataTransfer(); dt.items.add(f); document.getElementById(id).files = dt.files; document.getElementById(id).dispatchEvent(new Event("change", { bubbles: true })); };
    document.querySelector('.nav button[data-view="converter"]').click(); await wait(200);
    st.mode = "upload"; st.mergedData = null;
    put("conv-template-file", await file([["اسم الطالب", "المسار"]], "قالب.xlsx"));
    put("conv-data-file", await file([["اسم الطالب", "المسار", "المجموعة"], ["أ", "مسار الحلاقة", "S3G1"], ["ب", "مسار الحلاقة", "S3G2"], ["ج", "مسار التطريز", "S3G1"], ["د", "مسار التطريز", "S3G2"]], "بيانات.xlsx"));
    document.getElementById("conv-parse").click();
    for (let i = 0; i < 60 && !document.getElementById("conv-group1"); i++) await wait(200);
    if (!document.getElementById("conv-group1")) throw new Error("التحويل لم يكتمل: " + JSON.stringify({ err: document.getElementById("conv-error").textContent, btn: document.getElementById("conv-parse").textContent, mode: st.mode, parsed: !!st.parsed, files: [document.getElementById("conv-template-file").files.length, document.getElementById("conv-data-file").files.length], res: (document.getElementById("conv-result").textContent || "").slice(0, 120), vis: document.visibilityState }));
    const set = async (id, v) => { const el = document.getElementById(id); if (el.type === "checkbox") el.checked = v; else el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); await wait(150); };
    await set("conv-group1", "المسار"); await set("conv-group2", "المجموعة"); await set("conv-dates", true);
    const rows = () => [...document.querySelectorAll(".conv-group-days")];
    const two = rows().map((r) => r.querySelector("b").textContent).join("|"), choices = rows()[0] ? rows()[0].querySelectorAll('input[type="radio"]').length : 0;
    ok("دوام المجموعات: سطران فقط (الأولى والثانية) ولكلٍّ خياران و«أيام أخرى»", two === "المجموعة الأولى|المجموعة الثانية" && choices === 3, two + " " + choices);
    if (choices === 3) { rows()[0].querySelector('input[value="sun"]').click(); await wait(100); rows()[1].querySelector('input[value="mon"]').click(); await wait(100); }
    const g = Object.entries(st.groupWeekdays).filter(([k]) => /S3G/.test(k));
    ok("دوام المجموعات: الاختيار يُطبَّق على كل المسارات", g.length === 4 && g.every(([k, v]) => JSON.stringify(v) === (/S3G1/.test(k) ? "[0,2,4]" : "[1,3]")), JSON.stringify(g));
    { const box = () => document.getElementById("conv-map-box");
      const closed = !!box() && !box().open && !(document.getElementById("conv-missing") || {}).open;
      box().querySelector("summary").click(); await wait(120); await set("conv-dates-end", "2027-01-20");
      ok("الكشوف: ربط الأعمدة والحقول اليدوية مطويّة عند التحليل، وما فُتح يبقى مفتوحاً", closed && box().open, closed + " " + box().open);
      box().querySelector("summary").click(); await wait(80); }
    { const pl4 = { start: "2027-01-27", first: "stt", total: 130, daily: 5, swap: 13 }, c4 = App.plans.calendar(pl4), both = c4[0].dates.filter((d) => c4[1].dates.includes(d)), used = new Set(c4[0].dates.concat(c4[1].dates));
      ok("قلب الدوام تاريخ واحد: الثانية تأخذ الأحد 28/2 والأولى الاثنين 1/3، ولا تجتمعان في يوم", c4[0].dates[12] === "2027-02-25" && c4[1].dates[9] === "2027-02-28" && c4[0].dates[13] === "2027-03-01" && !both.length && used.has("2027-02-28") && !!App.plans.flipNotice(pl4, "2027-02-28"), JSON.stringify([c4[0].dates.slice(11, 15), c4[1].dates.slice(8, 12), both.length])); }
    { const PL = App.plans, keepP = App.store.get().stagePlans; App.store.get().stagePlans = [];
      document.querySelector('#primary-nav [data-view="plans"]').click(); await wait(150);
      const p = PL.create(); p.start = "2027-01-27"; p.first = "stt";
      /* كما حُفظت بالحساب القديم: كل مجموعة تقلب عند يومها الثالث عشر */
      const old = [["stt", [0, 2, 4], [1, 3]], ["mw", [1, 3], [0, 2, 4]]].map(([, a, b]) => { const out = []; for (let i = 0; out.length < 26; i++) { const d = new Date("2027-01-27T12:00:00"); d.setDate(d.getDate() + i); if ((out.length < 13 ? a : b).includes(d.getDay())) out.push(i); } return out; });
      const all = [...new Set(old.flat())].sort((a, b) => a - b), rg = (l) => l.reduce((o, i) => { const x = o[o.length - 1]; if (x && x[1] === i - 1) x[1] = i; else o.push([i, i]); return o; }, []);
      p.file = { name: "", computed: true, from: "2027-01-27", n: all[all.length - 1] + 1, flip: -1, groups: old.map((d, i) => ({ l: "م" + i, d, v: d.map((x, k) => k + 1) })), rows: [{ n: "تدريب", c: "", k: "C9C9FF", r: rg(all) }, { n: "نشاط", c: "", k: "C9C9FF", r: [[0, 1]] }], hours: [] };
      PL.render(); await wait(120);
      const btn = document.querySelector('#pl-body [data-pl="regroup"]'), had = !!btn; if (btn) btn.click(); await wait(150);
      const c = PL.calendar(p);
      ok("خطة محفوظة بالقلب القديم: تنبيه وزر يصحّح أيام المجموعتين ويُبقي الأنشطة", had && c[1].dates[9] === "2027-02-28" && c[0].dates[13] === "2027-03-01" && !c[0].dates.some((d) => c[1].dates.includes(d)) && !document.querySelector('#pl-body [data-pl="regroup"]') && JSON.stringify(p.file.rows[1].r) === "[[0,1]]" && PL.model(p).rows[0].on.has("2027-02-28") && PL.model(p).flip === "2027-02-28", JSON.stringify([had, c[1].dates.slice(8, 11), PL.model(p).flip]));
      { document.querySelector('#pl-body [data-pl="edit"]').click(); await wait(120); document.querySelector('#pl-body [data-pl="addrow"]').click(); await wait(120);
        const i = p.file.rows.length - 1, set = async (k, v) => { const x = document.querySelector('#pl-body [data-pl-r="' + i + '|' + k + '"]'); x.value = v; x.dispatchEvent(new Event("change", { bubbles: true })); await wait(100); };
        await set("from", "2027-02-01"); await set("to", "2027-02-05"); const a = JSON.stringify(p.file.rows[i].r);
        await set("from", "2027-02-03"); const b = JSON.stringify(p.file.rows[i].r), shown = document.querySelector('#pl-body [data-pl-r="' + i + '|to"]').value;
        ok("الخطة المحفوظة: النشاط الجديد يُحدَّد له «من» و«إلى»", a === "[[5,9]]" && b === "[[7,9]]" && shown === "2027-02-05", a + " " + b + " " + shown);
        document.querySelector('#pl-body [data-pl="edit"]').click(); await wait(100); }
      App.store.get().stagePlans = keepP; App.store.save(); }
    { const s = App.store.get(), l0 = s.licenses; s.licenses = [{ id: "x1", name: "رخصة المركز التعليمي", kind: "رخصة", issuer: "جهة قديمة" }];
      App.fill.preview(App.licenses.plan(App.fill.parse(JSON.stringify({ app: "tamkeen-fill", page: "licenses", records: [{ name: "رخصة المركز التعليمي", issuer: "جديدة", number: "35", expires: "2026-12-31" }, { name: "عقد إيجار المقر", kind: "عقد", issued: "2026-05-14" }] }), "licenses")), () => {}); await wait(40);
      document.querySelector('#fill-dlg [data-f="ok"]').click(); await wait(40);
      ok("تعبئة التراخيص: تُكمَّل الفارغة دون المساس بالمكتوب، وتُضاف الجديدة", s.licenses.length === 2 && s.licenses[0].issuer === "جهة قديمة" && s.licenses[0].number === "35" && s.licenses[0].expires === "2026-12-31" && s.licenses[1].name === "عقد إيجار المقر" && !document.getElementById("fill-dlg"), JSON.stringify(s.licenses));
      if (l0 === undefined) delete s.licenses; else s.licenses = l0; App.store.save(); }
    { const s = App.store.get(), o0 = s.purchaseOrders, p0 = s.suppliers; s.purchaseOrders = [{ id: "o1", date: "2026-09-27", desc: "توريد أ", track: "التجميل النسائي", items: [{ name: "س" }] }]; s.suppliers = [{ id: "s1", name: "شركة النور", phone: "" }];
      const recs = [{ type: "order", date: "2026-09-27", desc: "توريد أ", track: "التجميل النسائي", items: [{ name: "س" }] }, { type: "order", date: "2026-10-22", desc: "ضيافة", items: [{ name: "كيك", unit: "باكو", qty: 23, price: 23 }, { name: "بسكويت", qty: 2, price: null }] }, { type: "supplier", name: "شركة  النور", phone: "0590000000", track: "الحلاقة" }, { type: "supplier", name: "مورد جديد" }];
      App.fill.preview(App.purchases.plan(App.fill.parse(JSON.stringify({ app: "tamkeen-fill", page: "purchases", records: recs }), "purchases")), () => {}); await wait(40);
      const rows = document.querySelectorAll("#fill-dlg .fill-row").length; document.querySelector('#fill-dlg [data-f="ok"]').click(); await wait(40);
      ok("تعبئة المشتريات: الطلب المكرر لا يُضاف، والجديد بأصنافه، والمورّد يُكمَّل ولا يتكرر", rows === 3 && s.purchaseOrders.length === 2 && App.purchases.totalOf(s.purchaseOrders[1]) === 529 && s.suppliers.length === 2 && s.suppliers[0].phone === "0590000000" && s.suppliers[0].track === "الحلاقة", JSON.stringify([rows, s.purchaseOrders.length, s.suppliers]));
      if (o0 === undefined) delete s.purchaseOrders; else s.purchaseOrders = o0; if (p0 === undefined) delete s.suppliers; else s.suppliers = p0; App.store.save(); }
    { const s = App.store.get(), keepP = s.stagePlans, AR = App.admReports; s.stagePlans = [];
      const wk = AR._groupOn("2026-12-20"); s.stagePlans = [Object.assign(App.plans.create(), { start: "2026-11-15", first: "stt" })];
      const pl = AR._groupOn("2026-12-20"), pl2 = AR._groupOn("2026-12-13"), pl3 = AR._groupOn("2026-12-14");
      ok("مجموعة اليوم في تقرير الإنجاز: من خطة المرحلة بعد قلب الدوام (الأحد 20/12 للثانية، وقبل القلب 13/12 للأولى)، وإلا من أيام الأسبوع", wk.i === 0 && wk.by === "days" && pl.i === 1 && pl.by === "plan" && pl2.i === 0 && pl3.i === 1, JSON.stringify([wk, pl, pl2, pl3]));
      s.stagePlans = keepP; App.store.save(); }
    { const m = App.plans.model({ id: "x", file: { from: "2027-01-03", n: 60, flip: -1, groups: [{ l: "أ", d: [0, 1, 5], v: [1, 2, 3] }], rows: [{ n: "مسار", c: "", k: "FFD966", r: [[0, 5]] }] } });
      ok("جدول الخطة المحفوظة يُقطع عند آخر يوم فيه عمل لا عند نهاية الطول المخزَّن (6 أيام لا 60)", m && m.days.length === 6 && m.days[5] === "2027-01-08", m && m.days.length); }
    { const s = App.store.get(), keep = s.lifeSkills; s.lifeSkills = [{ id: "a", track: "الحلاقة الرجالية", date: "2026-12-21", time: "10:00", note: "", done: false }, { id: "b", track: "التسويق الرقمي", date: "2026-12-22", time: "", note: "", done: false }, { id: "c", track: "الخياطة", date: "2026-12-18", time: "", note: "", done: false }, { id: "d", track: "الخياطة", date: "2026-12-21", time: "", note: "", done: true }];
      const al = App.lifeSkills.alerts("2026-12-21"), bl = App.lifeSkills.bell("2026-12-21"), pl = App.lifeSkills.plan([{ track: "الحلاقة الرجالية", date: "2026-12-21" }, { track: "الحلاقة الرجالية", date: "2027-01-05" }]);
      ok("مواعيد المهارات الحياتية: تنبيه لجلسة اليوم وغداً وما مضى بلا تأشير، وما تمّ لا ينبّه، والجرس يحمل نفس البنود، والاستيراد يتجاوز المكرَّر", al.length === 3 && al.some((x) => x.tone === "bad") && bl.length === 3 && bl.some((x) => x.kind === "danger") && pl[0].changes.length === 0 && pl[1].changes.length === 1, JSON.stringify([al.length, bl.length, pl.map((p) => p.changes.length)]));
      ok("المهارات الحياتية تظهر تبويباً في لوحة المنسق وليست صفحة مستقلة", !document.querySelector('[data-view="lifeskills"]') && (App.coord.go("lifeskills"), !!document.querySelector("#co-body #ls-body")), ""); s.lifeSkills = keep; }
    { const s = App.store.get(), keep = s.lifeSkills, d = new Date(); d.setDate(d.getDate() + 1); const tm = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      s.lifeSkills = [{ id: "z1", track: "الحلاقة الرجالية", date: tm, time: "09:30", note: "", done: false }]; const o = App.todayWindow.data(), h = App.todayWindow.body();
      ok("نافذة اليوم: جلسة الغد من المهارات الحياتية تظهر في «للانتباه غداً» والنص يحوي القسمين", o.next.some((x) => x.group === "المهارات الحياتية" && x.title.includes("الحلاقة")) && h.includes("للانتباه غداً") && h.includes("اليوم"), JSON.stringify(o.next.map((x) => x.group)));
      s.lifeSkills = keep; }
    { const s = App.store.get(), kl = s.licenses, kq = s.fillQueue; s.licenses = []; s.fillQueue = [{ page: "licenses", records: [{ name: "رخصة تجريبية للطابور", kind: "رخصة", number: "9999", expires: "2030-01-01" }] }, { page: "nope", records: [] }];
      const ia = App.profile.isAdmin; App.profile.isAdmin = () => true; const n1 = App.fill.auto(), n2 = App.fill.auto(); App.profile.isAdmin = ia; const ok1 = s.licenses.length === 1 && s.licenses[0].number === "9999" && s.fillQueue[0].done && !s.fillQueue[1].done;
      ok("الطابور التلقائي: يُطبَّق بند التعبئة مرة واحدة دون رفع يدوي، ولا يتكرر، ويُترك المجهول", n1 === 1 && n2 === 0 && ok1, JSON.stringify([n1, n2, s.licenses.length]));
      s.licenses = kl; s.fillQueue = kq; }
    { const s = App.store.get(), K = ["regulations", "admissions", "interviewSessions", "curriculum", "graduates", "mediaItems"], keep = {}; K.forEach((k) => { keep[k] = s[k]; s[k] = []; });
      const P = (m, r) => App[m].plan(r), cnt = (it) => it.filter((x) => x.changes.length).length;
      const pr = P("regulations", [{ title: "تعميم تجريبي", kind: "تعميم", date: "2026-08-03", status: "issued" }]), pa = P("admissions", [{ stage: "المرحلة الأولى", track: "التجميل النسائي (كوافير)", seats: 200, appsF: 5 }]),
        pc = P("curriculum", [{ track: "الحلاقة الرجالية", kind: "مهني", w1: 50, w2: 30, w3: 20, n1: 4, bag: [["مشط", "عدد", 2, 5]] }]), pg = P("graduates", [{ stage: "المرحلة الأولى", track: "الترجمة والعمل الحر الرقمي", completed: 23 }]), pm = P("media", [{ title: "خبر تجريبي", kind: "خبر", date: "2026-06-08" }]);
      [pr, pa, pc, pg, pm].forEach((p) => p.forEach((x) => x.apply()));
      const again = [P("regulations", [{ title: "تعميم تجريبي", kind: "تعميم", date: "2026-08-03", status: "issued" }]), P("admissions", [{ stage: "المرحلة الأولى", track: "التجميل النسائي - كوافير", seats: 200, appsF: 5 }]), P("curriculum", [{ track: "مسار الحلاقة الرجالية", kind: "مهني", n1: 4, bag: [["مشط", "عدد", 2, 5]] }]), P("graduates", [{ stage: "المرحلة الأولى", track: "الترجمة والعمل الحر الرقمي", completed: 23 }]), P("media", [{ title: "خبر تجريبي", kind: "خبر" }])].map(cnt);
      ok("تعبئة الصفحات الخمس من الطابور: تُضاف السجلات، وإعادة التطبيق لا تكرّر ولا تبدّل ما فيه قيمة (مطابقة المسار مهما اختلفت صياغته)", cnt(pr) === 1 && cnt(pa) === 1 && cnt(pc) === 1 && cnt(pg) === 1 && cnt(pm) === 1 && s.regulations.length === 1 && s.admissions.length === 1 && s.curriculum.length === 1 && s.curriculum[0].bag.length === 1 && s.graduates.length === 1 && s.mediaItems.length === 1 && again.every((n) => n === 0), JSON.stringify([again, s.admissions[0] && s.admissions[0].track]));
      K.forEach((k) => { s[k] = keep[k]; }); }
    // من خطة المرحلة: تواريخها هي الأصل، وتعبر قلب الشفت
    { const keepPlans = App.store.get().stagePlans; App.store.get().stagePlans = [];
      const pl = App.plans.create(); pl.stage = "مرحلة الكشف"; pl.start = "2026-11-15"; pl.first = "stt";
      const cal = App.plans.calendar(pl), sticky = JSON.parse(localStorage.getItem(key) || "{}"); delete sticky.manualDays; localStorage.setItem(key, JSON.stringify(sticky));
      await set("conv-dates-start", "2026-12-13");
      // المرحلة الثالثة المعتمدة: القلب الثلاثاء 15/12
      const flip = "2026-12-15", back = (n) => { const d = new Date(flip + "T12:00:00"); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
      let eve = 1; while ([5, 6].includes(new Date(back(eve) + "T12:00:00").getDay())) eve++;
      ok("تذكير الكشوف: يظهر من آخر يوم عمل قبل قلب الدوام وحتى يوم القلب", !!App.plans.flipNotice(pl, back(eve)) && !!App.plans.flipNotice(pl, flip) && !App.plans.flipNotice(pl, back(eve + 1)) && !App.plans.flipNotice(pl, back(-1)), flip + " " + back(eve));
      const radio = rows()[0].querySelector('input[value="plan"]');
      const got = D.plan([{ id: "g1", label: "الأولى", keys: ["a"] }, { id: "g2", label: "الثانية", keys: ["b"] }]);
      ok("الكشف من خطة المرحلة: الخيار مُختار تلقائياً وتواريخه أيام الخطة للمجموعتين", !!radio && radio.checked && got[0].dates.join() === cal[0].dates.filter((d) => d >= "2026-12-13").slice(0, 7).join() && got[1].dates.join() === cal[1].dates.filter((d) => d >= "2026-12-13").slice(0, 7).join(), (!!radio && radio.checked) + " " + JSON.stringify(got.map((r) => r.dates)));
      const wd = [...new Set(got[0].dates.map((d) => new Date(d + "T12:00:00").getDay()))];
      const labels = App.converterCore.groupDateLabels({ startDate: "2026-12-13", endDate: "2027-01-31", onlyByGroup: { "S3G1": cal[0].dates } }, ["g"], { g: "S3G1" }, wd, 7);
      const want = got[0].dates.map((d) => d.slice(8) + "/" + d.slice(5, 7));
      ok("الكشف من خطة المرحلة: الملف يكتب تواريخ الخطة وحدها رغم تغيّر أيام الأسبوع", labels.map((x) => x.split("\n")[0]).join() === want.join(), labels.map((x) => x.split("\n")[0]).join() + " / " + want.join());
      rows()[0].querySelector('input[value="mon"]').click(); await wait(150);
      ok("الكشف: اختيار الأيام يدوياً يتغلّب على الخطة", rows()[0].querySelector('input[value="mon"]').checked && !D.plan([{ id: "g1", label: "الأولى", keys: [Object.keys(st.groupWeekdays)[0]] }])[0].plan, "");
      App.store.get().stagePlans = keepPlans; App.store.save(); await set("conv-dates-end", "2027-01-20"); rows()[0].querySelector('input[value="sun"]').click(); await wait(150); }
    // أيام أخرى: تُختار يدوياً وتُطبَّق على كل المسارات وتبقى
    { rows()[0].querySelector('input[value="other"]').click(); await wait(150);
      const box = (d) => rows()[0].querySelector('input[data-day="' + d + '"]');
      const open = rows()[0].querySelectorAll('input[type="checkbox"]').length;
      box(6).click(); await wait(150); box(4).click(); await wait(150);
      const g1 = Object.entries(st.groupWeekdays).filter(([k]) => /S3G1/.test(k)).map(([, v]) => JSON.stringify(v));
      ok("أيام أخرى: تفتح أيام الأسبوع وتُطبَّق على كل مسارات المجموعة", open === 7 && g1.length === 2 && g1.every((v) => v === "[0,2,6]") && rows()[0].querySelector('input[value="other"]').checked && box(6).checked, open + " " + g1.join());
      rows()[0].querySelector('input[value="sun"]').click(); await wait(150); }
    { document.querySelector('.nav button[data-view="plans"]').click(); await wait(200);
      const t = document.querySelector('#view-plans [data-pltab="guide"]'); t.click(); await wait(100);
      const g = document.getElementById("plg-body"), one = !g.hidden && document.getElementById("pl-body").hidden && document.getElementById("ple-body").hidden && g.querySelectorAll(".plg-step").length === 15;
      document.querySelector('#view-plans [data-pltab="stage"]').click(); await wait(100);
      ok("الخطط: تبويب «دليل إعداد الخطة» يعرض 15 خطوة ثم يعود لخطة المرحلة", one && g.hidden && !document.getElementById("pl-body").hidden, one + " " + g.hidden);; document.querySelector('.nav button[data-view="converter"]').click(); await wait(200); }
    { const E = App.staffEval, C = App.cloud, keep = [C.staffNotes, C.staffNoteSave, App.store.get().admHeader], sent = [];
      App.store.get().admHeader = Object.assign({}, keep[2], { staff: "موظف أ\nموظف ب" });
      C.staffNotes = async () => { throw new Error("إجراء غير معروف"); };
      document.querySelector('.nav button[data-view="staffeval"]').click(); await wait(150);
      const blocked = !document.getElementById("se-text");
      C.staffNotes = async () => []; C.staffNoteSave = async (n) => { sent.push(n); return { note: n }; };
      document.querySelector('.nav button[data-view="staffeval"]').click(); await wait(200);
      const box = document.getElementById("se-text"), list = document.getElementById("se-person");
      box.value = "مسودة"; box.click(); list.click(); await wait(100);
      ok("التقييم: الضغط على الحقول والقوائم لا يعيد رسم الصفحة", document.getElementById("se-text") === box && document.getElementById("se-person") === list && box.value === "مسودة", box.isConnected + " " + list.isConnected);
      document.getElementById("se-person").value = "موظف أ"; document.getElementById("se-text").value = "سلّم الكشوف قبل موعدها";
      document.querySelector('#view-staffeval [data-se="save"]').click(); await wait(200);
      const r = E.report("موظف أ"), bytes = await E.docx(["موظف أ"]), doc = await (await window.JSZip.loadAsync(bytes)).file("word/document.xml").async("string");
      ok("التقييم: خادم بلا الأوامر يمنع الإدخال، وبعدها تُحفظ الملاحظة وتظهر في التقرير وملف Word", blocked && sent.length === 1 && r.counts[0] === 1 && doc.includes("سلّم الكشوف قبل موعدها") && !/درجة/.test(doc), blocked + " " + sent.length + " " + JSON.stringify(r.counts));
      ok("التقييم: لا تُكتب الملاحظات في تخزين الجهاز، ومن لا ملاحظة له يُذكر", !Object.keys(localStorage).some((k) => localStorage.getItem(k).includes("سلّم الكشوف قبل موعدها")) && /لم تُسجَّل ملاحظة.*موظف ب/.test(document.getElementById("se-report").textContent), "");
      const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("s");
      ws.addRow(["م", "الاسم"]); ws.addRow([1, "عبد الله المثال", "موظف ب"]); ws.addRow([2, "تأخر في تقديم الخطة 14/9/2026", "اكتئاب"]); ws.addRow([3, "استخدام الجوال"]);
      const groups = await E.parseXlsx(await wb.xlsx.writeBuffer(), "2026-09-01");
      groups.forEach((g) => { g.person = g.name; });
      const made = E.notesFrom(groups);
      ok("التقييم: استيراد Excel يقرأ الأعمدة والتواريخ، ويستثني المعلومة الصحية، ولا يكرّر", groups.length === 2 && made.length === 2 && made[0].date === "2026-09-14" && made[1].date === "2026-09-01" && /غير مذكور/.test(made[1].text) && groups[1].items[0].health && E.notesFrom(groups)[0].id === made[0].id && E.matchName("عبد الله المثال", ["عبدالله عبدالفتاح محمد المثال"]) !== "" && E.matchName("محمد", ["محمد أ", "محمد ب"]) === "", JSON.stringify(made));
      E.forget(); C.staffNotes = keep[0]; C.staffNoteSave = keep[1]; App.store.get().admHeader = keep[2];
      document.querySelector('.nav button[data-view="converter"]').click(); await wait(200); }
    { const T = App.planTrack, keepPlans = App.store.get().stagePlans, keepDrafts = App.store.get().projectDrafts; App.store.get().stagePlans = []; App.store.get().projectDrafts = [];
      document.querySelector('.nav button[data-view="plans"]').click(); await wait(200);
      const pl = App.plans.create(); pl.stage = "مرحلة المتابعة"; pl.start = "2026-11-15"; App.plans.render(); await wait(100);
      const sel = document.querySelector('#pl-track select[data-trk="s"]'), name = sel.dataset.name; sel.value = "done"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(150);
      const m = App.plans.model(pl), acts = T.activities(pl, m);
      ok("المتابعة: حالة النشاط تُحفظ وتظهر في المخطط والنسبة والسجل", acts.find((a) => a.name === name).state === "done" && /✔/.test(document.querySelector("#pl-body .pl-gantt").textContent) && /تم 1 من/.test(document.querySelector("#pl-track summary").textContent) && pl.log.some((x) => x.what.includes(name)), JSON.stringify(pl.log));
      T.snapshot(pl, m); const same = T.diffBase(pl, m).length; App.plans.paint(pl, 0, App.plans.model(pl).days.length - 1, false); const after = App.plans.model(pl);
      ok("المتابعة: التعديل بعد الاعتماد يظهر فرقاً ويُكتب في السجل", same === 0 && T.diffBase(pl, after).length >= 1 && pl.log.some((x) => /مواعيد/.test(x.what)), same + " " + JSON.stringify(T.diffBase(pl, after)));
      T.setInfo(pl, name, "note", "ملاحظة المتابعة");
      const rep = await (await window.JSZip.loadAsync(await T.report(pl, after, "2026-11-01", "2027-03-01"))).file("word/document.xml").async("string");
      ok("المتابعة: تقرير المخطط مقابل الفعلي", rep.includes("المخطط مقابل الفعلي") && rep.includes("ملاحظة المتابعة") && /يبدأ هذا الأسبوع/.test(T.weekCard(pl, after, after.days[0])), "");
      document.querySelector('#view-plans [data-pltab="new"]').click(); await wait(150);
      document.querySelector('#pln-body [data-pj="new"]').click(); await wait(150);
      const put = async (s, v) => { const el = document.querySelector(s); el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); await wait(100); };
      await put('[data-pj-f="goals"]', "هدف تجريبي"); await put('[data-pj-g="phases|0|name"]', "تحضير"); await put('[data-pj-g="phases|0|from"]', "2027-01-03"); await put('[data-pj-g="phases|0|to"]', "2027-01-20");
      const d = App.store.get().projectDrafts[0], doc = await (await window.JSZip.loadAsync(await App.planWizard.docx(d))).file("word/document.xml").async("string");
      ok("مشروع جديد: يُعبّأ ويرسم مخططه ويصدّر Word وينبّه للناقص", App.planWizard.weeks(d).cols.length === 3 && !!document.querySelector("#pln-body .pl-gantt") && doc.includes("هدف تجريبي") && doc.includes("تحضير") && App.planWizard.missing(d).includes("مهام بلا مسؤول"), JSON.stringify(App.planWizard.missing(d)));
      document.querySelector('#view-plans [data-pltab="stage"]').click(); App.store.get().stagePlans = keepPlans; App.store.get().projectDrafts = keepDrafts; App.store.save();
      document.querySelector('.nav button[data-view="converter"]').click(); await wait(200); }
    { const A = App.staffAtt, H = App.admReports._core.HDR(), keep = { staff: H.staff, staffMeta: H.staffMeta, workStart: H.workStart, leaveDays: H.leaveDays, days: App.store.get().staffDays };
      H.staff = "موظف أ\nموظف ب\nموظف ج"; H.staffMeta = {}; H.leaveDays = "14"; H.workStart = "08:00"; App.store.get().staffDays = [];
      A.setMeta("موظف ج", "from", "2026-12-07"); A.setMeta("موظف ب", "to", "2026-12-08");
      ok("الدوام: من لم ينضم بعد أو غادر لا يُحتسب", A.activeOn("2026-12-06").join() === "موظف أ,موظف ب" && A.activeOn("2026-12-10").join() === "موظف أ,موظف ج" && A.namesOf("2026-12-06").length === 2, A.activeOn("2026-12-06").join());
      const state = 2, n = A.range("موظف أ", state, "2026-12-06", "2026-12-12"), per = A.perPerson("2026-12-06", "2026-12-10").find((x) => x.n === "موظف أ"), v = A.leaveOf("موظف أ", "2026");
      ok("الدوام: إجازة لعدة أيام تتخطّى العطل وتُخصم من الرصيد", n === 5 && per.o === 5 && v.used === 5 && v.left === 9, n + " " + JSON.stringify(per) + " " + JSON.stringify(v));
      const soon = A.days("2026-12-01", "2099-01-01").length; A.range("موظف أ", state, "2030-01-06", "2030-01-06");
      ok("الدوام: إجازة قادمة لا تُحتسب قبل موعدها", A.days("2026-12-01", "2099-01-01").length === soon && !!A.get("2030-01-06"), "");
      A.put("2026-12-13", { "موظف أ": { s: "تأخير", r: "", t: "08:25" } }, "");
      ok("الدوام: دقائق التأخير من ساعة الحضور", A.perPerson("2026-12-13", "2026-12-13").find((x) => x.n === "موظف أ").mins === 25, "");
      App.store.get().staffDays = [];
      const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("s");
      ws.addRow(["كشف دوام الموظفين — أيلول 2026"]); ws.addRow(["رموز"]); ws.addRow(["#", "اسم الموظف", 1, 2, 3, "الحضور"]); ws.addRow([1, "موظف أ", "✓", "غ", "ت"]); ws.addRow([2, "غريب", "✓", "", ""]);
      const parsed = await A.parseSheet(await wb.xlsx.writeBuffer()), done = A.applySheet(parsed), sep = A.perPerson("2026-09-01", "2026-09-30").find((x) => x.n === "موظف أ");
      ok("الدوام: استيراد كشف شهر سابق يظهر في الملخص", done === 3 && parsed.unknown.join() === "غريب" && sep.p === 2 && sep.a === 1 && sep.l === 1, done + " " + JSON.stringify(sep) + " " + parsed.unknown.join());
      document.querySelector('.nav button[data-view="staffatt"]').click(); await wait(200);
      ok("الدوام: البطاقات الجديدة ظاهرة", !!document.getElementById("sa-period") && !!document.getElementById("sa-r-name") && !!document.getElementById("sa-imp") && !!document.getElementById("sa-meta"), "");
      Object.assign(H, { staff: keep.staff, staffMeta: keep.staffMeta, workStart: keep.workStart, leaveDays: keep.leaveDays }); App.store.get().staffDays = keep.days; App.store.save();
      document.querySelector('.nav button[data-view="converter"]').click(); await wait(200); }
    { const C = App.coord, s = App.store.get(), keep = { tasks: s.tasks, stagePlans: s.stagePlans, coordNotes: s.coordNotes };
      s.tasks = []; s.stagePlans = [];
      C.addTask("تكليف متأخر", "موظف أ", "2026-01-01");
      ok("المنسق: المهمة المتأخرة تظهر في «يحتاجني اليوم»", C.needs().some((x) => x.title === "تكليف متأخر" && x.tone === "bad"), JSON.stringify(C.needs().slice(0, 3)));
      ok("المنسق: رسالة الواتساب بمهام المسؤول", /تكليف متأخر/.test(C.messageFor("موظف أ")) && /متأخر\)/.test(C.messageFor("موظف أ")), C.messageFor("موظف أ"));
      document.querySelector('.nav button[data-view="coord"]').click(); await wait(200);
      const tabs = () => [...document.querySelectorAll("#co-body [data-co-tab]")];
      tabs().find((b) => b.dataset.coTab === "follow").click(); await wait(100);
      document.getElementById("co-text").value = "تكليف من اللوحة"; document.querySelector('#co-body [data-co="add"]').click(); await wait(100);
      ok("المنسق: إضافة تكليف من اللوحة", s.tasks.length === 2 && /تكليف من اللوحة/.test(document.getElementById("co-list").textContent), "");
      { const i0 = s.coordIssues, I = (id, date, status, owner, action, solvedAt) => ({ id, date, text: "مشكلة " + id, status, owner, action, solvedAt: solvedAt || "" });
        s.coordIssues = [I("a", "2031-01-01", "open", "", ""), I("b", "2031-01-19", "open", "س", "اتصال"), I("c", "2031-01-10", "raised", "", "كتاب"), I("d", "2031-01-01", "solved", "س", "تم", "2031-01-05"), I("e", "2031-01-01", "solved", "س", "تم", "2031-01-03")];
        const st = C.issueStats(s.coordIssues, "2031-01-20"), v = st.map((x) => [x.n, x.fresh, x.old, x.noOwner, x.noAction, x.days].join());
        ok("مربعات المشكلات: العدد والعمر وما ينقصها ومتوسط مدة الحل", v.join(" | ") === "2,1,1,1,1,19 | 1,0,1,1,0,10 | 2,0,2,0,0,3", v.join(" | "));
        C.go("issues"); await wait(60); const R = () => document.querySelectorAll("#co-issues tbody tr").length, n0 = R(), cn = document.querySelectorAll("#issue-stats .ts-card").length;
        document.querySelector('#issue-stats [data-src="raised"]').click(); await wait(60); const n1 = R(), sel = document.querySelector('#co-issues select'); sel.value = "solved"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(80);
        ok("مربعات المشكلات: الضغط يصفّي، وتغيير حالة آخرها يعيد القائمة كاملة", cn === 3 && n0 === 5 && n1 === 1 && R() === 5 && [...document.querySelectorAll("#issue-stats .ts-n span")].map((x) => x.textContent).join() === "2,0,3", JSON.stringify([cn, n0, n1, R()]));
        s.coordIssues = i0; C.go("follow"); await wait(60); }
      { const rows = () => document.querySelectorAll("#co-list tbody tr").length, cards = () => [...document.querySelectorAll("#follow-stats .ts-card")], n0 = rows(), nums = cards().map((c) => +c.querySelector(".ts-n span").textContent);
        const mk = (src, due, owner) => ({ src, due, owner }), st = C.followStats([mk("مهمة", "2031-01-01", "س"), mk("مهمة", "2031-01-02", ""), mk("مهمة", "2031-01-05", "س"), mk("مهمة", "", "س"), mk("وارد", "2031-01-01", "")], "2031-01-02");
        ok("مربعات المتابعة: متأخرة واليوم وقادمة وبلا موعد لكل مصدر", st.length === 5 && [st[0].n, st[0].late, st[0].now, st[0].next, st[0].none, st[0].free].join() === "4,1,1,1,1,1" && st[2].n === 1 && st[2].late === 1 && st[1].n === 0, JSON.stringify(st.slice(0, 3)));
        document.querySelector('#follow-stats [data-src="مهمة"]').click(); await wait(60); const n1 = rows(), only = [...document.querySelectorAll("#co-list tbody tr")].every((r) => r.cells[0].textContent === "مهمة");
        document.querySelector('#co-body .sa-form [data-co="src"]').click(); await wait(60);
        ok("مربعات المتابعة: مجموعها عدد القائمة، والضغط يصفّيها ثم تعود كاملة", nums.length === 5 && nums.reduce((a, b) => a + b, 0) === n0 && n1 === nums[0] && only && rows() === n0, JSON.stringify([nums, n0, n1, only, rows()])); }
      document.querySelector('#co-body [data-co="done"]').click(); await wait(100);
      ok("المنسق: «تم» ينجز المهمة", s.tasks.filter((t) => t.done).length === 1, JSON.stringify(s.tasks.map((t) => t.done)));
      tabs().find((b) => b.dataset.coTab === "report").click(); await wait(100);
      const doc = await (await window.JSZip.loadAsync(await C.report("2026-01-01", "2027-01-01", "مشكلة تجريبية"))).file("word/document.xml").async("string");
      ok("المنسق: تقرير Word بأقسامه", ["تنفيذ الخطة", "دوام الموظفين", "المتدربون", "المهام والمتابعات", "مشكلة تجريبية"].every((x) => doc.includes(x)), "");
      tabs()[0].click(); await wait(100);
      s.tasks = keep.tasks; s.stagePlans = keep.stagePlans; s.coordNotes = keep.coordNotes; App.store.save();
      document.querySelector('.nav button[data-view="converter"]').click(); await wait(200); }
    { const s = App.store.get(), K = ["roster", "rosterMeta", "absentLog", "stagePlans", "stageClose", "admArchive"], keep = {}; K.forEach((k) => { keep[k] = s[k] === undefined ? undefined : JSON.parse(JSON.stringify(s[k])); });
      const cc = App.centerCmd, GL = App.gatherLog, realRisk = cc.attRisk, keepLog = localStorage.getItem("tamkeen-admin:gather-log"), keepBk = localStorage.getItem("tamkeen-admin:backup-at"), oc = window.confirm; window.confirm = () => true;
      const tabTo = async (k) => { App.coord.go(k); await wait(80); return document.getElementById("co-body"); };
      document.querySelector('.nav button[data-view="coord"]').click(); await wait(150);
      { const body = await tabTo("today"), st = App.coordDay.steps("2026-12-16"), fri = App.coordDay.steps("2026-12-18");
        ok("ابدأ يومك: الخطوات بالترتيب ولكل ناقص زر، والجمعة بلا خطوات", ["التقرير الإداري", "حضور المسارات", "الضيافة", "اعتماد التقريرين", "النسخة الاحتياطية الأسبوعية"].every((x) => st.some((y) => y.label === x)) && fri.length === 0 && !!body.querySelector(".cd-day"), st.map((x) => x.label + ":" + x.ok).join(" | ")); }
      { localStorage.removeItem("tamkeen-admin:gather-log"); const real = cc.autoGather; let mode = "fail", calls = 0;
        cc.autoGather = async () => { calls++; if (mode === "fail") throw new Error("لم تردّ الإضافة. تأكد"); return true; }; GL._wrap();
        let thrown = ""; try { await cc.autoGather("missing", {}); } catch (e) { thrown = e.message; }
        const f1 = GL.failing().length; let body = await tabTo("gather"); const shown = /فشل/.test(body.textContent) && /تأكد أن إضافة/.test(body.textContent);
        mode = "ok"; body.querySelector('[data-gl="retry"]').click(); await wait(200);
        ok("سجل الجلب: يسجّل الفشل وسببه وما العمل، والإعادة تنجح فيزول الإنذار", /لم تردّ/.test(thrown) && f1 === 1 && shown && calls === 2 && GL.failing().length === 0 && GL.read().length === 2, f1 + " " + shown + " " + calls + " " + JSON.stringify(GL.read()).slice(0, 200));
        const nm = GL._nameOf([{ type: "lookup", label: "بحث محمد 901234567", items: [{ q: "محمد" }] }]), nm2 = GL._nameOf([{ type: "list", label: "طلاب 901234567", params: {} }]);
        ok("سجل الجلب: بلا أسماء ولا هويات", nm === "بحث عن متدرب" && !/\d{7}/.test(nm2), nm + " | " + nm2); cc.autoGather = real; }
      { s.rosterMeta = { columns: [{ key: "n", label: "الاسم" }, { key: "i", label: "رقم الهوية" }, { key: "p", label: "الجوال" }, { key: "t", label: "المسار" }, { key: "g", label: "الحالة" }] };
        s.roster = [{ id: "a", values: { n: "سالم أحمد الأول", i: "900000001", p: "0590000001", t: "الحلاقة الرجالية", g: "مستمر" } }, { id: "b", values: { n: "سالم أحمد الأول", i: "900000002", p: "0590000002", t: "التسويق الرقمي", g: "مستمر" } }, { id: "c", values: { n: "منى خالد", i: "900000003", p: "0590000003", t: "التجميل النسائي", g: "مستمر" } }];
        const oA = cc.state.att.out, oM = cc.state.mis.out;
        cc.state.att.out = { at: new Date(), students: [{ name: "سالم احمد الاول", stu: "S1", track: "الحلاقة الرجالية", group: "G1", present: 5, late: 1, absent: 3, excused: 0, sessions: 9, lastAbsent: "2026-12-10", maxStreak: 2, streak: 2 }] };
        cc.state.mis.out = { at: new Date(), kind: "all", picks: [], rows: [{ name: "منى خالد", id: "900000003", track: "التجميل النسائي", flags: { pledge: true } }] };
        const T = App.traineeFile, a1 = T.search("900000001")[0], b1 = T.search("900000002")[0], m1 = T.search("مني خالد")[0];
        ok("ملف المتدرب: يجمع الكشف والحضور والنواقص، ولا يخلط بين متشابهي الاسم", T.people().length === 3 && a1.att && a1.att.absent === 3 && !b1.att && T.facts(m1).mis.join() === "التعهد" && T.facts(a1).mis.length === 0 && T.search("سالم احمد").length === 2, JSON.stringify([T.people().length, !!a1.att, !!b1.att, T.facts(m1).mis]));
        T.open(""); const body = await tabTo("trainee"), q = document.getElementById("tf-q"); q.value = "منى"; q.dispatchEvent(new Event("input", { bubbles: true })); await wait(300);
        body.querySelector('[data-tf="open"]').click(); await wait(500);
        ok("ملف المتدرب: البحث يفتح البطاقة وفيها زر Word وPDF", /ينقصه: التعهد/.test(document.getElementById("tf-card").textContent) && [...document.querySelectorAll("#tf-card button")].some((b) => /PDF/.test(b.textContent)), document.getElementById("tf-card").textContent.slice(0, 200));
        { const sum0 = s.centerSummary, c = { m: 1, f: 0, u: 0, g1: 1, g2: 0, gx: 0, g0: 0, d: 0, hu: 0 }; s.centerSummary = { sex: { at: new Date().toISOString(), stages: { "المرحلة الثالثة": { "الحلاقة الرجالية": c, "التسويق الرقمي": c } } } };
          T.open(""); const b2 = await tabTo("trainee"), n = b2.querySelectorAll("#track-stats .ts-card").length, noAuto = !b2.querySelector("[data-ts-auto]");
          b2.querySelector('.ts-open[data-name="الحلاقة الرجالية"]').click(); await wait(100);
          const rows = [...document.querySelectorAll("#tf-list tbody tr")].map((r) => r.cells[0].textContent), gone = !document.getElementById("track-stats");
          document.querySelector('#tf-out [data-tf="open"]').click(); await wait(100); const opened = !!document.getElementById("tf-card"); document.querySelector('[data-tf="back"]').click(); await wait(100);
          const back = document.querySelectorAll("#tf-list tbody tr").length; document.querySelector('[data-tf="tracks"]').click(); await wait(100);
          ok("ملف المتدرب: مربعات المسارات، والضغط يعرض متدربي المسار ثم ملفه والرجوع إليه", n === 2 && noAuto && gone && rows.join() === "سالم أحمد الأول" && opened && back === 1 && !!document.getElementById("track-stats"), JSON.stringify([n, noAuto, gone, rows, opened, back]));
          const L = [{ track: "مسار الحلاقة الرجالية", stage: "الثالثة" }, { track: "الحلاقة الرجاليه", stage: "" }, { track: "الحلاقة الرجالية", stage: "المرحلة الأولى" }];
          ok("ملف المتدرب: لا يخلط المراحل، ويُبقي من لا تُعرف مرحلته", T.ofTrack("الحلاقة الرجالية", "المرحلة الثالثة", L).length === 2 && T.ofTrack("الحلاقة الرجالية", "", L).length === 3);
          s.centerSummary = sum0; }
        { const C = App.coord, cards = (id) => [...document.querySelectorAll("#" + id + " .ts-card h4")].map((x) => x.textContent);
          const rs = C.reportStats("2031-01-01", "2031-01-07"); C.go("report"); await wait(60); const r1 = cards("report-stats");
          const f = document.getElementById("co-from"); f.value = "2031-01-03"; f.dispatchEvent(new Event("change", { bubbles: true })); await wait(60);
          ok("مربعات تقرير المنسق: خمسة أقسام، وتتبع الفترة المختارة", r1.join() === "تنفيذ الخطة,دوام الموظفين,المتدربون,المهام والمتابعات,المشكلات" && typeof rs.tasks.n === "number" && /3\/1\/2031/.test(document.querySelector("#report-stats .ts-note").textContent), r1.join() + " " + document.querySelector("#report-stats .ts-note").textContent);
          C.go("backup"); await wait(60); const bk = cards("backup-stats");
          ok("مربعات النسخ الاحتياطية: آخر نسخة وما تحفظه", bk.length === 5 && bk[0] === "آخر نسخة من هذا الجهاز", bk.join());
          const GL = App.gatherLog, k0 = localStorage.getItem("tamkeen-admin:gather-log"); localStorage.setItem("tamkeen-admin:gather-log", JSON.stringify([{ id: "a", at: Date.now(), mode: "trackcount", what: "x", ok: false, err: "سجّل دخولك", ms: 2000 }, { id: "b", at: Date.now() - 9e5, mode: "trackcount", what: "x", ok: true, ms: 3000 }]));
          C.go("gather"); await wait(60); const gc = document.querySelectorAll("#gather-stats .ts-card"), gt = gc[0] && gc[0].textContent;
          ok("مربعات سجل الجلب: مربع لكل نوع بمحاولاته، وزر إعادة لما فشل آخره", gc.length === 1 && /2\s*محاولة/.test(gt) && !!gc[0].querySelector('[data-gl="retry"]'), gt);
          if (k0 == null) localStorage.removeItem("tamkeen-admin:gather-log"); else localStorage.setItem("tamkeen-admin:gather-log", k0); }
        const rk = cc.attRisk(); ok("تنبيه مبكر: من بلغ الحد يظهر قبل تجاوزه", rk.list.length === 0 && rk.near.length === 1 && rk.near[0].count === 3, JSON.stringify(rk));
        { const T = App.trackStats, K = "tamkeen-admin:track-stats-sex", k0 = localStorage.getItem(K), sum0 = s.centerSummary, P = (name, stu, track, count) => ({ name, stu, track, count, lastAbsent: "2026-12-10", streak: 0 });
          const st = (n, sex, track) => Array.from({ length: n }, (_, i) => ({ track, stage: "المرحلة الثالثة", sex, group: "G1", health: "سليم", stu: track[0] + sex + i, name: "طالب " + track + sex + i }));
          const R = { thr: 3, ago: "قبل ساعة", list: [P("زيد علي", "M9", "مسار التسويق الرقمي المرحلة الثالثة", 5)], near: [P("هند علي", "", "التسويق الرقمي", 3), P("مجهول", "Z", "التسويق الرقمي", 3), P("ليلى", "Q", "التجميل النسائي", 3)] };
          T.keep(st(2, "أنثى", "التجميل النسائي").concat(st(2, "ذكر", "التسويق الرقمي"), [{ track: "التسويق الرقمي", stage: "المرحلة الثالثة", sex: "ذكر", group: "G1", stu: "M9", name: "زيد علي" }, { track: "التسويق الرقمي", stage: "المرحلة الثالثة", sex: "أنثى", group: "G1", stu: "F9", name: "هند علي" }]));
          const a = T.absentTracks(R), x = a[0], y = a[1], raw = localStorage.getItem(K), h = T.absentHtml(R);
          ok("مربعات المتغيّبين: الجنس برقم الطالب أو الاسم أو من المسار ذي الجنس الواحد، والمجهول لا يُخمَّن", a.length === 2 && x.n === 3 && x.m === 1 && x.f === 1 && x.u === 1 && x.over === 1 && x.near === 2 && x.days === 11 && y.f === 1 && y.u === 0, JSON.stringify(a));
          ok("مربعات المتغيّبين: لا أسماء في المحفوظ، وزر الجلب يظهر عند وجود مجهول فقط", !/زيد|هند/.test(raw) && /data-ts="sync"/.test(h) && !/data-ts="sync"/.test(T.absentHtml({ thr: 3, ago: "", list: [], near: [R.near[2]] })) && T.absentHtml({ thr: 3, ago: "", list: [], near: [] }) === "", raw);
          if (k0 == null) localStorage.removeItem(K); else localStorage.setItem(K, k0); s.centerSummary = sum0; }
        { const T = App.trackStats, se = (id, date, rows) => ({ id, title: "ج", track: "مسار الحلاقة الرجالية المرحلة الثالثة", group: "G1", date, rows: rows.map((st, i) => ({ sid: "s" + i, name: "متدرب " + i, stu: "S" + i, status: st })) });
          const run0 = App.centerAgent.run, mine = cc.state.att.out, sent = []; let give = [se(1, "2026-12-03", ["absent", "excused", "present", "late", ""]), se(2, "2026-12-03", ["present", "present", "present", "present", ""])];
          App.centerAgent.run = async (cm) => { sent.push(cm[0]); return { results: [{ type: "attendance", sessions: give, listed: 2, truncated: false }] }; };
          await cc.autoGather("attday", { from: "2026-12-03", to: "2026-12-03" }); const d = cc.attDay("2026-12-03"), x = T.dayTracks(d)[0];
          ok("متغيّبو اليوم: غياب وعذر بلا تكرار، ومن بلا تسجيل لا يُحسب، وقراءة الفترة تبقى", x.n === 2 && x.no === 1 && x.ex === 1 && x.all === 4 && d.unmarked === 1 && d.sessions === 2 && cc.state.att.out === mine && sent.length === 1 && sent[0].params.date_from === "2026-12-03" && sent[0].params.date_to === "2026-12-03", JSON.stringify([x, d.unmarked, sent.length]));
          give = []; let why = ""; try { await cc.autoGather("attday", { from: "2026-12-04", to: "2026-12-04" }); } catch (e) { why = e.message; }
          ok("متغيّبو اليوم: يوم بلا حضور يظهر سببه ولا يُحفظ صفراً", /لا حضور مسجّلاً/.test(why) && !cc.attDay("2026-12-04"), why);
          cc.state.att.out = Object.assign({}, mine, { from: "2026-12-01", to: "2026-12-10", raw: [se(3, "2026-12-09", ["absent", "present"])] });
          const p = cc.attDay("2026-12-09"); ok("متغيّبو اليوم: يوم ضمن قراءة الفترة يُعرض بلا قراءة جديدة", !!p && p.list.length === 1 && p.period[0] === "2026-12-01" && cc.attDayDates().includes("2026-12-09") && sent.length === 2, JSON.stringify(p));
          const bx = await tabTo("absent"), chip = bx.querySelector('[data-ts="pick"][data-day="2026-12-03"]'); chip.click(); await wait(80); const sec = document.getElementById("day-stats");
          ok("متغيّبو اليوم: القسم أول التبويب، والضغط على يوم يعرض مربعاته وأسماءه", bx.firstElementChild.id === "day-stats" || !!bx.querySelector("#day-stats"), ""); ok("متغيّبو اليوم: مربع وأسماء لليوم المختار", sec.querySelectorAll(".ts-card").length === 1 && sec.querySelectorAll("[data-ts-names] tbody tr").length === 2 && /50% من 4/.test(sec.textContent), sec.textContent.slice(0, 300));
          cc.state.att.out = mine; App.centerAgent.run = run0; }
        { const SH = App.centerCmd.shared, run0 = App.centerAgent.run;
          let calls = 0; const ag0 = App.centerAgent.run; App.centerAgent.run = async (cm, h) => { calls += cm.length; return ag0(cm, h); };
          SH.off(false); SH.clear(); const st0 = SH.stats();
          await run("dq", "run-dq", 900); const n1 = calls; await wait(200);
          await run("dq", "run-dq", 900); const n2 = calls;
          ok("المخزن المشترك: القراءة نفسها تُطلب من المركز مرة واحدة فقط", n1 > 0 && n2 === n1 && SH.stats().hit > st0.hit, JSON.stringify([n1, n2, SH.stats()]));
          cc.state.forceFresh = true; await run("dq", "run-dq", 900); cc.state.forceFresh = false;
          ok("المخزن المشترك: «حدّث» يتجاوزه ويقرأ من المركز", calls > n2, String(calls));
          { const L0 = cc.state.runLog, at = new Date().toISOString(), old = new Date(Date.now() - 9 * 86400000).toISOString();
            cc.state.runLog = [{ at, mode: "dq", ok: true, sent: 3, cached: 9 }, { at, mode: "dq", ok: true, sent: 1, cached: 3 }, { at: old, mode: "dq", ok: true, sent: 50, cached: 50 }]; cc.render();
            const w = App.centerCmd.saved(), txt = (document.querySelector("[data-cc-saved]") || {}).textContent || "";
            ok("مؤشر التوفير: يجمع آخر 7 أيام فقط ويعرض النسبة", w.sent === 4 && w.cached === 12 && w.pct === 75 && /75/.test(txt) && /12/.test(txt), JSON.stringify(w) + " | " + txt);
            cc.state.runLog = L0; cc.render(); }
          App.centerAgent.run = ag0;
          const k = SH.key({ type: "list", label: "أ", params: { track_id: "1" } }), k2 = SH.key({ type: "list", label: "ب", params: { track_id: "1" } });
          ok("المخزن المشترك: المفتاح لا يتأثر بالتسمية، وأوامر الكتابة والملفات لا تُحفظ", !!k && k === k2 && SH.key({ type: "cancel", items: [] }) === "" && SH.key({ type: "export", params: {} }) === "", k);
          ok("المخزن المشترك: يوم مضى يُحفظ ساعة، واليوم وما بلا تاريخ عشر دقائق", SH.ttl({ type: "attendance", params: { date_to: "2020-01-01" } }) === 3600000 && SH.ttl({ type: "list", params: { track_id: "1" } }) === 600000 && SH.ttl({ type: "attendance", params: { date_to: new Date().toISOString().slice(0, 10) } }) === 600000);
          const a = { type: "list", params: { track_id: "9991" } }, ra = { type: "list", heads: ["x"], rows: [{ a: 1 }] }; SH.put(a, ra); const g = SH.get(a); g.rows.push(2);
          ok("المخزن المشترك: يعيد نسخة، فتعديل صفحة لا يفسد غيرها، ولا تُحفظ الأخطاء", SH.get(a).rows.length === 1 && (SH.put({ type: "list", params: { track_id: "9992" } }, { type: "list", error: "x" }), SH.get({ type: "list", params: { track_id: "9992" } }) === null));
          App.centerAgent.run = run0; SH.clear(); SH.off(true); }
        { const H = App.trackHub, st = App.store.get(), k0 = { a: st.admissions, g: st.graduates, c: st.curriculum, cs: st.centerSummary }, S3 = "المرحلة الثالثة";
          st.admissions = [{ id: "h1", stage: S3, track: "الحلاقة الرجالية", seats: 200, accepted: 0 }, { id: "h2", stage: S3, track: "التسويق الرقمي", seats: 50, accepted: 40 }];
          st.graduates = [{ id: "g1", stage: S3, track: "الحلاقة الرجالية", enrolled: 0 }, { id: "g2", stage: S3, track: "التسويق الرقمي", enrolled: 37 }];
          st.curriculum = [{ id: "c1", track: "الحلاقة الرجالية", n3: 0 }, { id: "c2", track: "التسويق الرقمي", n3: 40 }];
          st.centerSummary = Object.assign({}, st.centerSummary, { sex: { at: "2026-12-20T00:00:00Z", stages: { [S3]: { "الحلاقة الرجالية": { m: 55, f: 0, u: 0 } }, "المرحلة الأولى": { "التسويق الرقمي": { m: 2, f: 0, u: 0 } } } } });
          const cs = H.cards(), bar = cs.find((c) => /حلاقة/.test(c.track)), mk = cs.find((c) => /تسويق/.test(c.track)), al = H.alerts(), pl = H.plan();
          ok("بطاقة المسار: تجمع المصادر الأربعة لكل مسار ومرحلة", !!bar && bar.v.center === 55 && bar.seats === 200 && !!mk && mk.v.accepted === 40 && mk.v.enrolled === 37 && mk.v.curN === 40, JSON.stringify(cs.map((c) => [c.track, c.v])));
          ok("بطاقة المسار: بقايا المركز في مرحلة سابقة لا تُعتمد ولا تُنتج تعارضاً", !cs.some((c) => c.stage === "المرحلة الأولى"), JSON.stringify(cs.map((c) => c.stage)));
          ok("بطاقة المسار: التعارض يظهر تنبيهاً وبرتقالياً، والمتّفق لا", mk.conflict && !bar.conflict && al.length === 1 && /التسويق/.test(al[0].title) && /37/.test(al[0].sub), JSON.stringify(al));
          ok("بطاقة المسار: خطة السدّ تملأ الفارغ فقط ولا تلمس ما فيه قيمة", pl.length === 1 && /حلاقة/.test(pl[0].title) && pl[0].changes.length === 3, JSON.stringify(pl.map((x) => [x.title, x.changes])));
          const fa = H.fillAlert(); ok("بطاقة المسار: اقتراح السدّ يظهر في «ما يحتاجني اليوم» ما دامت هناك خانات فارغة", !!fa && /1 مساراً/.test(fa.title) && App.coord.needs(App.ui.todayISO()).some((n) => /خانات فارغة/.test(n.title)), JSON.stringify(fa));
          pl.forEach((x) => x.apply());
          ok("بطاقة المسار: بعد التطبيق تمتلئ الخانات من المركز وتبقى القيم المكتوبة", st.admissions[0].accepted === 55 && st.graduates[0].enrolled === 55 && st.curriculum[0].n3 === 55 && st.admissions[1].accepted === 40 && st.graduates[1].enrolled === 37 && st.curriculum[1].n3 === 40 && H.plan().length === 0 && H.fillAlert() === null);
          ok("بطاقة المسار: القسم يظهر في «حال المشروع» وتنبيه التعارض في «ما يحتاجني اليوم»", /data-th="fill"/.test(H.html()) && App.coord.needs(App.ui.todayISO()).some((n) => /متعارضة/.test(n.title)));
          st.admissions = k0.a; st.graduates = k0.g; st.curriculum = k0.c; if (k0.cs) st.centerSummary = k0.cs; else delete st.centerSummary; }
        { const NM = App.navMerge, B = (v) => document.querySelector('#primary-nav button[data-view="' + v + '"]'), hid0 = {};
          ["staff", "staffeval", "staffatt", "registry", "letters"].forEach((v) => { hid0[v] = B(v).hidden; B(v).hidden = false; }); NM.sync();
          const lis = (v) => B(v).closest("li"), head = B("staff"), vis = () => [...document.querySelectorAll("#primary-nav li")].filter((li) => { const b = li.querySelector("button[data-view]"); return b && !b.hidden && !li.classList.contains("nav-merged"); }).length;
          ok("دمج القائمة: بند واحد باسم المجموعة وأخفيت بقية بنودها", head.querySelector(".nav-text").textContent === "الموظفون" && !lis("staff").classList.contains("nav-merged") && lis("staffatt").classList.contains("nav-merged") && lis("staffeval").classList.contains("nav-merged") && lis("letters").classList.contains("nav-merged") && !lis("registry").classList.contains("nav-merged"), [head.querySelector(".nav-text").textContent, B("registry").querySelector(".nav-text").textContent].join("|"));
          const bar = document.querySelector("#view-staffatt > .merge-tabs");
          ok("دمج القائمة: شريط تبويبات في كل صفحة من المجموعة بأسمائها الأصلية", !!bar && [...bar.querySelectorAll("button")].map((x) => x.textContent).join("،") === "الموظفون والمدربون،دوام الموظفين،تقييم الموظفين", bar && bar.textContent);
          const cv0 = App.profile.canView; App.profile.canView = () => true;      // الصلاحيات تُختبر في فحصها؛ هنا يُختبر الدمج وحده
          /* النظام يعيد ضبط إخفاء بنود القائمة حسب الصلاحيات في الخلفية فيُلغي إظهارها هنا: نثبّته قبل الضغط مباشرة */
          ["staff", "staffeval", "staffatt"].forEach((v) => { B(v).hidden = false; }); NM.sync();
          bar.querySelector('[data-merge-view="staffeval"]').click(); await wait(300); App.profile.canView = cv0;
          ok("دمج القائمة: التبويب يفتح الصفحة ويُضاء ويُضاء بند المجموعة", document.getElementById("view-staffeval").classList.contains("active") && document.querySelector('#view-staffeval > .merge-tabs [aria-selected="true"]').dataset.mergeView === "staffeval" && head.classList.contains("active"), JSON.stringify([document.getElementById("view-staffeval").className, String(head.className), location.hash]));
          document.getElementById("gs-open").click(); const g2 = document.getElementById("gs-input"); g2.value = "دوام الموظفين"; g2.dispatchEvent(new Event("input", { bubbles: true })); await wait(300);
          ok("دمج القائمة: البحث العام يجد الصفحة باسمها الأصلي", [...document.querySelectorAll("#gs-results .gs-item")].some((x) => x.textContent.includes("دوام الموظفين")), (document.getElementById("gs-results") || {}).textContent); document.querySelector("#gs-results") && document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
          B("staff").hidden = true; B("staffeval").hidden = true; NM.sync();
          ok("دمج القائمة: إن بقيت صفحة واحدة لمستخدم ما ظهرت باسمها الأصلي بلا شريط", B("staffatt").querySelector(".nav-text").textContent === "دوام الموظفين" && !lis("staffatt").classList.contains("nav-merged") && !document.querySelector("#view-staffatt > .merge-tabs"), B("staffatt").querySelector(".nav-text").textContent);
          Object.keys(hid0).forEach((v) => { B(v).hidden = hid0[v]; }); NM.sync(); location.hash = "#dashboard"; await wait(100);
          ok("دمج القائمة: أزرار الصفحات كلها باقية (44) والمعروض أقل", document.querySelectorAll("#primary-nav button[data-view]").length === 44 && vis() < 40, String(vis())); }
        { if (window.ExcelJS) { const wb = new ExcelJS.Workbook(), ws = App.hospitality._sheet(wb, 2026, 11); let row = null; ws.eachRow((r) => { if (String(r.getCell(1).value || "").startsWith("الإجمالي الكلي")) row = r; });
            const c1 = row && row.getCell(1), c2 = row && row.getCell(3), ok1 = (c) => c && c.fill.fgColor.argb === "FFFFFFFF" && c.font.color.argb === "FF1F3864" && c.border.top.style === "medium";
            ok("ملف Excel للضيافة: صف الإجمالي الكلي أبيض بنص كحلي وخط علوي سميك", !!row && ok1(c1) && ok1(c2), row && JSON.stringify([c1.fill, c1.font.color])); } }
        { const C = App.certificates, S = C._state, ag = App.centerAgent, k0 = { run: ag.run, ready: ag.ready, version: ag.version }, dl0 = App.ui.download, sent = [], got = [];
          const cert = (id, n, gr, sta) => ({ id: String(id), no: "CERT-STU-2026" + n + "-00001-01", student: "خريج " + n, track: "مسار الحلاقة الرجالية", group: gr, status: sta || "سارية", date: "2026-12-22" });
          ag.ready = async () => true; ag.version = () => "1.7.0"; App.ui.download = (name, blob) => got.push([name, blob.size]);
          ag.run = async (cmds) => { sent.push(cmds); return { results: cmds.map((c) => c.type === "certs" ? { type: "certs", rows: [cert(1, "0001", "المجموعة الأولى"), cert(2, "0002", "المجموعة الثانية"), cert(3, "0003", "المجموعة الأولى", "ملغاة"), cert(4, "0009", "المجموعة الأولى")] }
            : c.type === "list" ? { type: "list", rows: [{ cells: ["STU-20260001-00001", "طالب 1"] }, { cells: ["STU-20260002-00001", "طالب 2"] }, { cells: ["STU-20260003-00001", "طالب 3"] }] }
            : { type: "certfiles", files: c.ids.map((id) => ({ id, b64: btoa("%PDF-1.4 test " + id) })), failed: [] }) }; };
          location.hash = "#certs"; await wait(150); C.render();
          const tr = App.centerSchema.studentFilters.fields.find((f) => f.name === "track_id").options.find((o) => /حلاقة/.test(o.t));
          S.stages = ["3"]; S.track = String(tr.v); await C._fetch();
          ok("الشهادات: الجلب يطلب القائمة وطلاب دورات المرحلة والمسار المختارين", sent.length === 1 && sent[0][0].type === "certs" && sent[0][0].params.track_id === String(tr.v) && sent[0].length === 2 && sent[0][1].type === "list" && !!sent[0][1].params.training_course_id && C.stageCourses("3", S.track).length === 1, JSON.stringify([sent[0] && sent[0].map((c) => [c.type, c.params])]));
          const v = C.view();
          ok("الشهادات: المرحلة تُصفّى برقم الطالب داخل رقم الشهادة، والملغاة تُخفى افتراضياً", v.map((r) => r.id).join() === "1,2" && C.groups().length === 2 && document.querySelectorAll("#cr-list tbody tr").length === 2, v.map((r) => r.id).join() + " " + C.groups().join("|") + " " + S.err);
          S.group = "المجموعة الثانية"; C.render();
          ok("الشهادات: تصفية المجموعة", C.view().map((r) => r.id).join() === "2" && document.querySelectorAll("#cr-list tbody tr").length === 1, C.view().map((r) => r.id).join());
          S.group = ""; S.status = ""; C.render();
          ok("الشهادات: «الكل» يعيد الملغاة ضمن المرحلة، ومن ليس من طلابها لا يظهر", C.view().map((r) => r.id).join() === "1,2,3", C.view().map((r) => r.id).join());
          { const keepR = S.rows, two = (id, n, ser, sta) => Object.assign(cert(id, n, "المجموعة الأولى", sta), { no: "CERT-STU-2026" + n + "-00001-" + ser, stage: "3" });
            S.rows = [two(11, "0001", "01"), two(12, "0001", "02"), two(13, "0002", "01"), two(14, "0003", "01"), two(15, "0003", "02", "ملغاة")]; S.status = "سارية"; S.one = true; C.render();
            const v1 = C.view().map((r) => r.id).join(), note = document.getElementById("cr-body").textContent;
            document.querySelector('#view-certs [data-cr="one"]').click(); const v2 = C.view().map((r) => r.id).join();
            ok("الشهادات: شهادة واحدة لكل طالب (المنتهية بأعلى رقم)، ولا تُختار ملغاة على سارية، والخيار يعيد المكررة", v1 === "12,13,14" && /أُخفيت 1 مكررة/.test(note) && v2 === "11,12,13,14", v1 + " | " + v2);
            S.one = true; S.status = ""; S.rows = keepR; C.render(); }
          { const keepR = S.rows, s0 = App.store.get(), keepC = s0.certCache, ex0 = App.docRender.exportWord; let doc = null; App.docRender.exportWord = async (b, name) => { doc = { b, name }; };
            const many = Array.from({ length: 200 }, (_, i) => Object.assign(cert(1000 + i, "7" + String(i).padStart(3, "0"), i % 2 ? "المجموعة الأولى" : "المجموعة الثانية"), { stage: "3" }));
            const bs = C._batches(many);
            ok("الشهادات: الدفعات لا تتجاوز 60 شهادة وتحوي الكل بلا تكرار", bs.every((x) => x.rows.length <= 60) && bs.length === 4 && new Set(bs.flatMap((x) => x.rows.map((r) => r.id))).size === 200, bs.map((x) => x.label + ":" + x.rows.length).join(" | "));
            S.rows = many; S.status = ""; S.one = false; C.render();
            const card = document.querySelector("#view-certs .cr-batches");
            ok("الشهادات: المجموعة الكبيرة يظهر حجمها المتوقع وأزرار الدفعات", !!card && /200 شهادة تحتاج نحو 4 دقيقة/.test(card.textContent) && card.querySelectorAll('[data-cr="batch"]').length === 4, card && card.textContent.slice(0, 120));
            S.err = ""; C._mark(many.slice(0, 3), true); S.dlv = "yes"; C.render(); const yes = C.view().length; S.dlv = "no"; const no = C.view().length; S.dlv = "";
            ok("الشهادات: التسليم يُسجَّل بتاريخه ويُصفّى به", yes === 3 && no === 197 && Object.keys(App.store.get().certCache.delivered).length === 3, yes + " " + no);
            C._forget(); const kept = Object.keys((App.store.get().certCache || {}).delivered || {}).length;
            ok("الشهادات: «امسح المحفوظ» لا يمسح سجل التسليم", kept === 3 && !App.store.get().certCache.rows.length, String(kept));
            S.rows = many.slice(0, 4); C.render(); document.querySelector('#view-certs [data-cr="receipt"]').click(); await wait(50);
            const tb = doc && doc.b.find((x) => x.kind === "table");
            ok("الشهادات: كشف الاستلام جدول لكل مسار ومجموعة بخانة توقيع", !!tb && tb.headers.join() === "م,اسم الخريج,رقم الشهادة,تاريخ الاستلام,التوقيع" && doc.b.filter((x) => x.kind === "table").reduce((n, x) => n + x.rows.length, 0) === 4 && /كشف استلام/.test(doc.name), doc && doc.name);
            App.docRender.exportWord = ex0; S.rows = keepR; S.one = true; if (keepC) s0.certCache = keepC; else delete s0.certCache; C.render(); }
          await C._download(C.view()); const zip = got[got.length - 1];
          ok("الشهادات: تنزيل عدة شهادات ملف ZIP واحد، وأمر الملفات بمعرّفاتها", !!zip && /^الشهادات .*\.zip$/.test(zip[0]) && zip[1] > 100 && sent[sent.length - 1][0].type === "certfiles" && sent[sent.length - 1][0].ids.join() === "1,2,3", JSON.stringify([got, S.err]));
          await C._download([C.view()[0]]); ok("الشهادات: تنزيل شهادة واحدة ملف PDF باسم صاحبها", /^خريج 0001 - CERT-.*\.pdf$/.test(got[got.length - 1][0]), got[got.length - 1][0]);
          await App.docx.load();
          { /* شهادات وهمية بملفات PDF حقيقية: صفحة أو صفحتان لكل شهادة، ليُعدّ الدمج صفحاتها */
            await new Promise((ok2, no) => { if (window.PDFLib) return ok2(); const sc = document.createElement("script"); sc.src = "vendor/pdf-lib.min.js"; sc.onload = ok2; sc.onerror = no; document.head.appendChild(sc); });
            const mk = async (n) => { const d = await PDFLib.PDFDocument.create(); for (let i = 0; i < n; i++) d.addPage([300, 200]); return d.saveAsBase64(); };
            const one = await mk(1), two = await mk(2), rows = S.rows, blobs = [], cu = URL.createObjectURL;
            S.rows = [cert(1, "0001", "المجموعة الأولى"), cert(2, "0002", "المجموعة الثانية"), Object.assign(cert(3, "0003", "المجموعة الأولى"), { track: "مسار التسويق الرقمي" })]; S.status = ""; S.group = "";
            const run0 = ag.run; ag.run = async (cmds) => ({ results: cmds.map((c) => ({ type: "certfiles", files: c.ids.map((id) => ({ id, b64: id === "2" ? two : one })), failed: [] })) });
            App.ui.download = (name, blob) => { got.push([name, blob.size]); blobs.push(blob); }; URL.createObjectURL = (b) => { blobs.push(b); return cu.call(URL, b); };
            S.stages = []; await C._merged(S.rows.slice(), "one"); URL.createObjectURL = cu;
            const dlg = document.getElementById("cr-dlg"), all = await PDFLib.PDFDocument.load(await blobs[blobs.length - 1].arrayBuffer());
            ok("الشهادات: «طباعة المحدد» ملف PDF واحد بكل صفحات الشهادات مع زر طباعة وتنزيل", !!dlg && all.getPageCount() === 4 && !!dlg.querySelector('[data-cr="print"]') && /\.pdf$/.test(dlg.querySelector("a[download]").getAttribute("download")) && /3 شهادة · 4 صفحة/.test(dlg.textContent), (dlg ? dlg.textContent : "بلا نافذة") + " " + S.err);
            dlg.querySelector('[data-cr="close"]').click(); got.length = 0; blobs.length = 0;
            await C._merged(S.rows.slice(), "tracks");
            const z = await JSZip.loadAsync(await blobs[blobs.length - 1].arrayBuffer()), names = Object.keys(z.files).sort();
            const pages = []; for (const n of names) pages.push((await PDFLib.PDFDocument.load(await z.files[n].async("uint8array"))).getPageCount());
            ok("الشهادات: «PDF لكل مسار» ملف مستقل لكل مسار بصفحاته، مجموعة في ZIP", names.length === 2 && names.some((n) => /التسويق الرقمي \(1\)\.pdf/.test(n)) && names.some((n) => /الحلاقة الرجالية \(2\)\.pdf/.test(n)) && pages.sort().join() === "1,3", names.join(" | ") + " " + pages.join());
            { /* مرحلتان معاً: كل دورة تعيد طلابها، وملف واحد بشهادات المرحلتين مرتبة بالمرحلة */
              const opts = App.centerSchema.studentFilters.fields.find((f) => f.name === "training_course_id").options;
              const seen = [];
              ag.run = async (cmds) => { seen.push(cmds); return { results: cmds.map((c) => c.type === "certs" ? { type: "certs", rows: [cert(1, "0001", "المجموعة الأولى"), cert(2, "0002", "المجموعة الأولى"), cert(3, "0003", "المجموعة الأولى")] }
                : c.type === "list" ? { type: "list", rows: [{ cells: [/الثالث/.test(opts.find((o) => o.v === c.params.training_course_id).t) ? "STU-20260001-00001" : "STU-20260002-00001"] }] }
                : { type: "certfiles", files: c.ids.map((id) => ({ id, b64: one })), failed: [] }) }; };
              S.status = "سارية"; S.stages = ["3", "2"]; S.track = String(tr.v); await C._fetch();
              const rowsNow = C.view(), lists = seen[0].filter((c) => c.type === "list").length;
              ok("الشهادات: اختيار مرحلتين يجلب دورة كل مرحلة ويعرض شهاداتهما معاً بعمود المرحلة", lists === 2 && rowsNow.map((r) => r.id + ":" + r.stage).join() === "1:3,2:2" && /المرحلة الثانية/.test(document.querySelector("#cr-list").textContent) && /المرحلة الثالثة/.test(document.querySelector("#cr-list").textContent), lists + " " + rowsNow.map((r) => r.id + ":" + r.stage).join() + " " + S.err);
              blobs.length = 0; URL.createObjectURL = (b) => { blobs.push(b); return cu.call(URL, b); }; await C._merged(rowsNow, "one"); URL.createObjectURL = cu;
              const d2 = document.getElementById("cr-dlg"), pc = (await PDFLib.PDFDocument.load(await blobs[blobs.length - 1].arrayBuffer())).getPageCount(), fn = d2 && d2.querySelector("a[download]").getAttribute("download");
              ok("الشهادات: المرحلتان في ملف PDF واحد، واسمه يذكرهما، والثانية قبل الثالثة", pc === 2 && /المرحلة 2\+3/.test(fn || "") && seen[seen.length - 1][0].ids.join() === "2,1", pc + " " + fn + " " + seen[seen.length - 1][0].ids);
              d2.querySelector('[data-cr="close"]').click(); S.stages = []; S.track = ""; }
            { /* ضغط بلا فقد: دمج نسخ متطابقة من شهادة فيها صورة يبقي صورة واحدة */
              const P = PDFLib, cv = document.createElement("canvas"); cv.width = 500; cv.height = 500; const cx = cv.getContext("2d"), px = cx.createImageData(500, 500); for (let i = 0; i < px.data.length; i++) px.data[i] = (i * 7919 + (i >> 3)) % 251; cx.putImageData(px, 0, 0);
              const d1 = await P.PDFDocument.create(), img = await d1.embedPng(cv.toDataURL("image/png")); d1.addPage([300, 300]).drawImage(img, { x: 0, y: 0, width: 300, height: 300 });
              const single = await d1.save(), all = await P.PDFDocument.create();
              for (let k = 0; k < 6; k++) { const src = await P.PDFDocument.load(single); (await all.copyPages(src, [0])).forEach((pg) => all.addPage(pg)); }
              const before = (await all.save()).length, removed = await App.pdfShrink(all, P), after = (await all.save()).length, back = await P.PDFDocument.load(await all.save());
              ok("ضغط PDF: ست شهادات بالخلفية نفسها تصير بحجم واحدة تقريباً بكل صفحاتها", removed > 0 && before > single.length * 5 && after < single.length * 1.2 && back.getPageCount() === 6, [single.length, before, after, removed].join());
              got.length = 0; const big = await (async () => { const a2 = await P.PDFDocument.create(); for (let k = 0; k < 4; k++) { const src = await P.PDFDocument.load(single); (await a2.copyPages(src, [0])).forEach((pg) => a2.addPage(pg)); } return a2.save(); })();
              await C._compress(new File([big], "دفعة.pdf", { type: "application/pdf" }));
              ok("ضغط PDF من الجهاز: ينزّل نسخة «مضغوط» ويذكر الحجمين", got.length === 1 && got[0][0] === "دفعة - مضغوط.pdf" && got[0][1] < big.length / 2 && /ضُغط من/.test(S.msg), JSON.stringify([got, S.msg, S.err]));
              S.msg = ""; }
            ag.run = run0; S.rows = rows; App.ui.download = (name, blob) => got.push([name, blob.size]); }
          ag.version = () => "1.6.2"; await C._fetch(); ok("الشهادات: إضافة قديمة تُطلب تحديثها ولا يُرسل أي أمر", /1\.7\.0/.test(S.err) && sent[sent.length - 1][0].type === "certfiles", S.err);
          ag.run = k0.run; ag.ready = k0.ready; ag.version = k0.version; App.ui.download = dl0; { const ids = S.rows.map((r) => r.id).join(); S.rows = null; S.stages = []; S.track = ""; C.render(); ok("الشهادات: القائمة محفوظة في الحساب وتعود بعد فراغ الذاكرة بلا أي قراءة", !!App.store.get().certCache && App.store.get().certCache.rows.length > 0 && !!S.rows && S.rows.length === App.store.get().certCache.rows.length && /محفوظة في حسابك/.test(document.getElementById("cr-body").textContent), ids + " | " + (S.rows || []).length); C._forget(); ok("الشهادات: «امسح المحفوظ» يحذفها من الحساب", !App.store.get().certCache && !S.rows); } S.rows = null; S.stages = []; S.track = ""; S.status = "سارية"; S.err = ""; S.sel.clear(); location.hash = "#dashboard"; await wait(100); }
        { const ic = await document.fonts.load('24px "Material Symbols Outlined"', "home"), ar = await document.fonts.load('400 16px "IBM Plex Sans Arabic"', "تمكين"), kf = await document.fonts.load('700 16px "Noto Kufi Arabic"', "تمكين");
          const ext = [...document.querySelectorAll('link[href*="fonts.g"]')].length, probe = document.createElement("span"); probe.className = "material-symbols-outlined"; probe.textContent = "home"; document.body.appendChild(probe); await document.fonts.ready; const w = probe.getBoundingClientRect().width; probe.remove();
          ok("الخطوط والأيقونات محلية: تُحمَّل من الموقع نفسه بلا Google، والأيقونة تظهر رمزاً لا كلمة", ic.length > 0 && ar.length > 0 && kf.length > 0 && ext === 0 && w > 10 && w < 32, [ic.length, ar.length, kf.length, ext, Math.round(w)].join()); }
        { /* تحديث الحفل من Word: ملف صغير بجداول اللجان والبرنامج والمسارات */
          if (!window.JSZip) await App.docx.load();
          const cell = (t) => "<w:tc><w:p><w:r><w:t>" + t + "</w:t></w:r></w:p></w:tc>", tbl = (rows) => "<w:tbl>" + rows.map((r) => "<w:tr>" + r.map(cell).join("") + "</w:tr>").join("") + "</w:tbl>";
          const xml = '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
            + tbl([["م", "المسار التدريبي", "عدد الخريجين", "الترميز اللوني للمقاعد"], ["1", "مسار الحلاقة الرجالية", "103", "رمادي"], ["", "الإجمالي العام", "103", ""]])
            + tbl([["اللجنة / الوظيفة", "الأسماء والعدد المعتمد", "المهام التشغيلية"], ["1. لجنة البروتوكول والمراسم", "بتكليف من د. فلان: طلعت، أميرة، محمد.", "الترحيب بالضيوف"], ["2. منادي أسماء الخريجين", "م. شادي.", "تلاوة الأسماء"]])
            + tbl([["م", "الفقرة", "المتحدث / الجهة المنفذة", "التوقيت (من – إلى)", "الملاحظات"], ["1", "فقرة فنية", "فاصل غنائي", "10:10 – 10:13", "ملاحظة جديدة"]]) + "</w:body></w:document>";
          const z = new JSZip(); z.file("word/document.xml", xml); const file = new File([await z.generateAsync({ type: "blob" })], "حفل.docx");
          const E = App.events, s0 = App.store.get(), keep = s0.celebrations;
          s0.celebrations = [{ id: "t1", title: "حفل", date: "", tracks: [{ name: "الحلاقة الرجالية", count: "100", color: "رمادي" }], committees: [{ name: "البروتوكول والمراسم", members: "طلعت، أميرة", tasks: "مهام قديمة" }, { name: "منادي أسماء الخريجين", members: "م. شادي", tasks: "تلاوة الأسماء" }], program: [{ title: "فقرة فنية تراثية", owner: "تسجيل صوتي", when: "10:10 – 10:13", detail: "قديمة" }], before: [], after: [] }];
          location.hash = "#events"; await wait(200); E.render();
          await E.updateFromWord(file); await wait(100);
          const dl = document.getElementById("ev-diff"), ev = s0.celebrations[0];
          ok("تحديث الحفل من Word: كل تغيير في الملف يُطبَّق مباشرة بلا تحديد، وما لم يتغيّر يبقى", !!dl && !dl.querySelector("input") && ev.committees[0].members === "طلعت، أميرة، محمد" && ev.committees[0].tasks === "الترحيب بالضيوف" && ev.program[0].owner === "فاصل غنائي" && ev.program[0].detail === "ملاحظة جديدة" && ev.tracks[0].count === "103" && ev.committees[1].members === "م. شادي", JSON.stringify([ev.committees, ev.program, ev.tracks]));
          dl.querySelector("[data-d]").click(); const cf = window.confirm; window.confirm = () => true;
          const u = document.querySelector('[data-ev-act="unword"]'); if (u) u.click(); window.confirm = cf; await wait(100);
          const bk = s0.celebrations[0];
          ok("تحديث الحفل من Word: «تراجع» يعيد ما كان", !!u && bk.committees[0].members === "طلعت، أميرة" && bk.program[0].owner === "تسجيل صوتي" && bk.tracks[0].count === "100" && !bk.wordUndo, JSON.stringify([bk.committees[0], bk.program[0].owner]));
          s0.celebrations = keep; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { /* ازدحام Gemini: يُعاد الطلب تلقائياً ثم ينجح، دون أي طلب حقيقي */
          const f0 = window.fetch, k0 = localStorage.getItem("tamkeen-admin:ai-settings"), set0 = App.ai.settings ? JSON.parse(JSON.stringify(App.ai.settings())) : null;
          let posts = 0; const sse = 'data: {"candidates":[{"content":{"parts":[{"text":"تم"}]},"finishReason":"STOP"}]}\n\n';
          window.fetch = async (url, o) => { if (!/generativelanguage/.test(String(url))) return f0(url, o); if (!o || o.method !== "POST") return new Response(JSON.stringify({ models: [] }), { status: 200 }); posts++; return posts <= 2 ? new Response(JSON.stringify({ error: { message: "overloaded" } }), { status: 503 }) : new Response(sse, { status: 200 }); };
          App.ai.busyWaits = [10, 10]; App.ai.saveSettings(Object.assign({}, set0, { provider: "gemini", geminiKey: "test-key-busy-0001" }));
          let out = "", err = ""; try { await App.ai.generate({ request: "x", context: "y", provider: "gemini", onText: (t) => { out += t; } }); } catch (e) { err = e.message; }
          ok("Gemini مزدحم (503): تُعاد المحاولة تلقائياً بعد مهلة فينجح الطلب", !err && /تم/.test(String(out)) && posts === 3, [posts, out, err].join("|"));
          posts = -100; let err2 = ""; try { await App.ai.generate({ request: "x", context: "y", provider: "gemini" }); } catch (e) { err2 = e.message; }
          ok("Gemini مزدحم دائماً: ثلاث جولات ثم رسالة واضحة", /503/.test(err2) && posts === -100 + 6, [posts, err2].join("|"));
          window.fetch = f0; delete App.ai.busyWaits; if (set0) App.ai.saveSettings(set0); }
        { /* يوم الحفل: الحضور برقم الكرسي ثم التقرير الختامي */
          const s0 = App.store.get(), keep = s0.celebrations, keepM = s0.eventMarks; s0.eventMarks = [];
          s0.celebrations = [{ id: "d1", title: "حفل", date: "2026-12-30", tracks: [{ name: "الخياطة والتطريز", count: "5", color: "الأصفر" }, { name: "الحلاقة الرجالية", count: "٣", color: "الرمادي" }], program: [{ title: "الافتتاح", done: true }, { title: "الختام" }] }];
          location.hash = "#events"; await wait(200); App.events.render();
          const D = App.eventDay, ev = s0.celebrations[0];
          document.querySelector(".ed-more").open = true;
          const q = (x) => document.querySelector(x), type = async (v) => { q("#ed-n").value = v; q("#ed-form").requestSubmit(); await wait(50); return q("#ed-msg").textContent; };
          const m1 = await type("2"), m2 = await type("٢"), m3 = await type("9");
          const tap = async (n) => { const x = q('[data-ed-chair="' + n + '"]'); if (!x) return "لا مربع " + n + " :: " + ((q("#ed-body") || {}).textContent || "بلا قسم").slice(0, 80) + " :: " + JSON.stringify((App.store.get().celebrations || []).map((e) => [e.id, (e.tracks || []).length])); x.click(); await wait(30); return ""; };
          const taps = [await tap(3), await tap(4), await tap(4)].join(""); await wait(50);
          const st = D.stats(ev);
          ok("يوم الحفل: إدخال رقم الكرسي (بالأرقام العربية أيضاً) والضغط على المربع، ولا يتكرر ولا يُقبل رقم خارج المسار", /✓ سُجّل الكرسي 2/.test(m1) && /مسجَّل من قبل/.test(m2) && /لا كرسي/.test(m3) && st.present === 2 && st.total === 8 && st.left === 6 && st.rows[0].absent.join() === "1,4,5" && !taps, JSON.stringify([m1, m2, m3, st.present, st.rows[0] && st.rows[0].absent, taps]));
          ok("يوم الحفل: كل علامة قيد مستقل يُزامَن، بلا أسماء", s0.eventMarks.length === 3 && s0.eventMarks.every((m) => m.id === "d1|الخياطة والتطريز|" + m.n && !("name" in m)) && s0.eventMarks.filter((m) => m.on).length === 2, JSON.stringify(s0.eventMarks.map((m) => [m.n, m.on])));
          ev.lessons = "زيادة كراسي الضيوف"; const rep = D.report(ev), tables = rep.filter((x) => x.kind === "table"), att = tables.find((x) => x.headers[0] === "المسار" && x.headers.includes("النسبة")), miss = tables.find((x) => x.headers[1] === "أرقام الكراسي");
          ok("التقرير الختامي: الحضور والنسبة لكل مسار، وأرقام الكراسي المتبقية، وما نُفّذ، والدروس", !!att && att.rows[0].join("|") === "الخياطة والتطريز|5|2|3|40%" && att.rows[2].join("|") === "الإجمالي|8|2|6|25%" && !!miss && miss.rows.length === 1 && miss.rows[0][1] === "1، 4–5" && rep.some((x) => /نُفّذ 1 من 2/.test(x.text || "")) && rep.some((x) => x.text === "زيادة كراسي الضيوف"), JSON.stringify([att && att.rows, miss && miss.rows]));
          const dg = App.coord.digest ? App.coord.digest("2026-12-26") : null;
          if (dg != null) ok("خلاصة اليوم: تذكر الحفل القريب وعدد الأيام", /\*الحفل\*: حفل — بعد 4 يوماً/.test(dg), dg.slice(-200));
          s0.celebrations = keep; s0.eventMarks = keepM || []; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { const C2 = App.centerCmd._test ? App.centerCmd._test : null, st0 = c.state, ag = App.centerAgent, r0 = ag.run, rd = ag.ready, keep = st0.groups; st0.groups = ["S3G2"];
          const row = (n, g) => ({ cells: [n, "40000000" + n.length + g.length, g, "مدرب", "STU-" + n], course: "مسار الحلاقة - المرحلة الثالثة" });
          ag.ready = async () => true; ag.run = async (cmds) => ({ results: cmds.map((x) => ({ type: "list", label: x.label, params: x.params, heads: ["الاسم", "رقم الهوية", "المجموعة", "المدرب", "رقم الطالب"], rows: [row("أ" + x.params.track_id, "S3G1"), row("بب" + x.params.track_id, "S3G2")] })) });
          let got = null, err = ""; try { await App.centerCmd.autoGather("grpnow", {}); got = App.centerCmd.groupCounts(); } catch (e) { err = e.message; }
          const per = got && got.tr[0];
          ok("قراءة أعداد المجموعات للتقارير تشمل المجموعتين ولو كان مرشّح «المجموعات» محدداً، ويعود المرشّح بعدها", !!per && per[2] === 2 && st0.groups.join() === "S3G2", JSON.stringify([per, st0.groups, err]));
          ag.run = r0; ag.ready = rd; st0.groups = keep; st0.grp.out = null; st0.resultError = ""; App.centerCmd.shared.clear(); }
        { /* سطر تالف (null) في تقرير واحد لا يوقف أرشيف التقارير */
          const A = App.admReports._core.ARCH(), k = "AR-F01|2026-08-03"; location.hash = "#admreports"; await wait(200);
          A[k] = { id: "AR-F01", date: "2026-08-03", savedAt: 1, d: { head: { day: "2026-08-03" }, fields: {}, tables: { t1: [["", "عمل تجريبي تالف", "", "منجز", ""]], t2: [null] } } };
          App.admReports.render(); await wait(200); const tab = document.querySelector('#ar-arc-tabs [data-id="AR-F01"]'); let err = ""; try { tab.click(); } catch (e) { err = e.message; } await wait(200);
          const rows = [...document.querySelectorAll("#ar-arc-list tr")].map((r) => r.textContent);
          ok("أرشيف التقارير: سطر تالف في تقرير لا يوقف القائمة، ويُزال من التقرير", !err && rows.some((t) => /2026-08-03/.test(t)) && rows.every((t) => !/الأسبوعي|الشهري/.test(t.slice(0, 60))) && App.admReports._core.ARCH()[k].d.tables.t2.length === 0, JSON.stringify([err, rows.length, rows.slice(0, 2).map((t) => t.slice(0, 50))]));
          document.querySelector('#ar-arc-tabs [data-id=""]').click(); delete A[k]; location.hash = "#dashboard"; await wait(100); }
        { /* كشف المستلمين من كشوف التوقيع: مطابقة من وقّع مع أصحاب الشهادات، بلا قراءة حقيقية */
          const s0 = App.store.get(), keep = [s0.celebrations, s0.eventMarks, s0.certCache], R = App.eventReceipts, cs = App.centerSign, rs0 = cs.readSheets, pr0 = cs.prepare;
          const cert = (n, name, tr) => ({ id: String(n), no: "CERT-STU-2026000" + n + "-00001-01", student: name, track: tr, status: "سارية" });
          s0.eventMarks = []; s0.celebrations = [{ id: "r1", title: "حفل", tracks: [] }];
          s0.certCache = { rows: [cert(1, "أحمد علي محمد سالم", "مسار الحلاقة"), cert(2, "خالد سعيد عمر", "مسار الحلاقة"), cert(3, "هند محمود خليل", "مسار التطريز"), Object.assign(cert(3, "هند محمود خليل", "مسار التطريز"), { no: "CERT-STU-20260003-00001-02" })] };
          location.hash = "#events"; await wait(200); App.events.render();
          ok("كشف المستلمين: البطاقة تعرض أصحاب الشهادات (طالب واحد ولو له شهادتان)", /0 استلموا من 3/.test(document.querySelector("#er-body").textContent.replace(/\s+/g, " ")) && R.grads().length === 3, document.querySelector("#er-body .ed-total").textContent);
          cs.prepare = async (f) => ({ name: f.name, mime: "image/jpeg", data: "x" });
          cs.readSheets = async () => ({ failed: [], quota: false, rows: [{ name: "احمد على محمد سالم", signed: true, file: "1.jpg" }, { name: "هند محمود خليل", signed: true, file: "1.jpg" }, { name: "خالد سعيد عمر", signed: false, file: "1.jpg" }, { name: "زياد مجهول تماماً", signed: true, file: "1.jpg" }] });
          await R._read([new File(["x"], "1.jpg", { type: "image/jpeg" })]);
          const on = s0.eventMarks.filter((m) => m.on).map((m) => m.cert).sort();
          ok("كشف المستلمين: يُعلَّم من وقّع فقط، والمجهول يُذكر، والمحفوظ رقم الشهادة بلا أسماء", on.length === 2 && on[0].includes("20260001") && on[1].endsWith("-02") && R._state.unknown.length === 1 && s0.eventMarks.every((m) => !("name" in m)) && /عُلِّم 2 مستلماً/.test(R._state.msg), JSON.stringify([on, R._state.msg]));
          const box = [...document.querySelectorAll("[data-er-cert]")].find((c) => /20260002/.test(c.dataset.erCert)); box.checked = true; box.dispatchEvent(new Event("change", { bubbles: true })); await wait(50);
          const rep = R.report(s0.celebrations[0]), sum = rep.find((x) => x.kind === "table");
          ok("كشف المستلمين: التعليم اليدوي يُحتسب، والكشف فيه ملخص لكل مسار وأسماء المستلمين", sum.rows[sum.rows.length - 1].join("|") === "الإجمالي|3|3|0" && rep.some((x) => /المستلمون — مسار الحلاقة/.test(x.text || "")) && !rep.some((x) => /لم يُسجَّل استلامهم/.test(x.text || "")), JSON.stringify(sum.rows));
          { const e1 = s0.celebrations[0], dl = () => Object.keys(s0.certCache.delivered || {}).sort();
            ok("كشف المستلمين: من استلم تُسجَّل شهادته «سُلّمت»", dl().length === 3 && dl().every((k) => s0.eventMarks.some((m) => m.cert === k && m.on)), dl().join());
            const b2 = [...document.querySelectorAll("[data-er-cert]")].find((c) => /20260002/.test(c.dataset.erCert)); b2.checked = false; b2.dispatchEvent(new Event("change", { bubbles: true })); await wait(50);
            ok("كشف المستلمين: إلغاء الاستلام يلغي التسليم الذي سجّلناه", dl().length === 2 && !dl().some((k) => /20260002/.test(k)), dl().join());
            const fr = App.eventDay.report(e1), t2 = fr.find((x) => x.kind === "table" && x.headers.includes("النسبة"));
            ok("التقرير الختامي يأخذ الحضور من كشف المستلمين", !!t2 && t2.rows[t2.rows.length - 1].join("|") === "الإجمالي|3|2|1|67%" && !fr.some((x) => /لم يُسجَّل الحضور بأرقام/.test(x.text || "")), t2 && JSON.stringify(t2.rows));
            const ks = s0.roster; s0.roster = [{ id: "x", values: { "اسم_الطالب": "خالد سعيد عمر", "الجوال_1": "0591234567" } }];
            ok("من لم يستلم: اسمه وجواله من كشف الطلبة", JSON.stringify(R.followRows(e1).map((r) => r.slice(0, 2))) === JSON.stringify([["خالد سعيد عمر", "0591234567"]]), JSON.stringify(R.followRows(e1))); s0.roster = ks;
            e1.bagsBought = "٥"; e1.bagsCounted = "2"; const bg = R.bagsReport(e1).find((x) => x.kind === "table").rows.map((r) => r[1]);
            ok("محضر الحقائب: المفترض = المشتراة − المسلَّمة، والعجز يظهر", bg.join() === "5,2,3,2,عجز 1", bg.join());
            const cv = await PDFLib.PDFDocument.create(); cv.addPage([200, 200]); cv.addPage([200, 200]); const pages = await R._pdfPages(new File([await cv.save()], "كشف.pdf", { type: "application/pdf" }));
            ok("كشوف PDF: كل صفحة تُقرأ وحدها", pages.length === 2 && pages.every((p) => p.mime === "application/pdf" && p.data.length > 100) && /ص2/.test(pages[1].name), pages.length); }
          cs.readSheets = rs0; cs.prepare = pr0; [s0.celebrations, s0.eventMarks, s0.certCache] = keep; if (!s0.certCache) delete s0.certCache; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { /* حذف الموظفين: فردي وجماعي بتأكيد، مع التراجع، وبقاء أيام الدوام */
          const H = App.admReports._core.HDR(), st = App.store.get(), keep = { staff: H.staff, meta: H.staffMeta, files: st.staffFiles }, S = App.staffFiles, oc = window.confirm;
          H.staff = "سالم تجريبي\nمنى تجريبية\nهالة تجريبية"; H.staffMeta = { "منى تجريبية": { from: "2026-09-01" } }; st.staffFiles = { "منى تجريبية": { job: "مدربة", docs: {} } };
          location.hash = "#staff"; await wait(200); S.render();
          const v = document.getElementById("view-staff"), q = (x) => v.querySelector(x), listed = () => App.staffAtt.roster().join("|");
          const nums = [...v.querySelectorAll("#sf-list tbody .sf-num")].map((c) => c.textContent).join(",");
          ok("جدول الموظفين: ترقيم متسلسل", nums === "1,2,3", nums);
          let asked = ""; window.confirm = (m) => { asked = m; return false; };
          q('[data-sf="del"][data-n="منى تجريبية"]').click(); await wait(100);
          ok("حذف موظف: يسأل أولاً، والإلغاء لا يحذف", /منى تجريبية/.test(asked) && App.staffAtt.roster().length === 3, asked.slice(0, 80));
          window.confirm = () => true;
          q('[data-sf="del"][data-n="منى تجريبية"]').click(); await wait(100);
          ok("حذف موظف: يختفي من القائمة والدوام مع ملفه", listed() === "سالم تجريبي|هالة تجريبية" && !st.staffFiles["منى تجريبية"] && !H.staffMeta["منى تجريبية"] && !q('#sf-list [data-n="منى تجريبية"]'), listed());
          q('[data-sf="undo"]').click(); await wait(100);
          ok("حذف موظف: التراجع يعيده بملفه وترتيبه", listed() === "سالم تجريبي|منى تجريبية|هالة تجريبية" && st.staffFiles["منى تجريبية"].job === "مدربة" && H.staffMeta["منى تجريبية"].from === "2026-09-01", listed());
          const tick = async (n) => { const c = q('[data-sf-mark="' + n + '"]'); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); await wait(100); };
          await tick("سالم تجريبي"); await tick("هالة تجريبية");
          q('[data-sf="del-marked"]').click(); await wait(100);
          ok("حذف المحددين دفعة واحدة", listed() === "منى تجريبية" && !q('[data-sf="del-marked"]'), listed());
          window.confirm = oc; H.staff = keep.staff; H.staffMeta = keep.meta; st.staffFiles = keep.files; App.store.save(); location.hash = "#dashboard"; await wait(100); }
          { /* جودة التقارير: التعلّم والمراجعة */
            const AR = App.admReports, C = AR._core, Lr = App.admLearn, h = C.HDR(), A = C.ARCH(), NL = String.fromCharCode(10), oc = window.confirm, keepH = JSON.stringify({ l: h.lessons || null, r: h.rules || null, n: h.rulesNo || null, c: h.closedItems || null }), keepA = Object.assign({}, A), hid = Object.keys(A); hid.forEach((k) => delete A[k]);
            window.confirm = () => true; h.lessons = {}; h.rules = []; h.rulesNo = [];
            const F1 = "2:المعيقات / المستجدات", put = (dt, block, work, ap) => { C.withDoc("AR-F01", dt, (d) => { d.tables.t1 = [["", work, work, "منجز", ""]]; d.fields[F1] = block; }); if (ap) A["AR-F01|" + dt].d.approved = true; };
            const day = (dt, a, b) => { put(dt, a, "متابعة توريد حقائب مسار الخياطة"); C.withDoc("AR-F01", dt, (d) => Lr.snap(d)); const had = !!A["AR-F01|" + dt].d.gen; C.withDoc("AR-F01", dt, (d) => { d.fields[F1] = b; }); C.approveMany(["AR-F01|" + dt]); return had; };
            const had = day("2031-03-02", "- تأخر الباصات عن الوصول إلى المركز صباحاً.", "- تأخر وسائل النقل عن الوصول إلى المركز صباحاً." + NL + "- غياب 5 متدربين."), L1 = h.lessons["AR-F01"][0], one = Lr.suggestions().length;
            ok("التعلّم: ما عدّلته قبل الاعتماد يُحفظ درساً ثم تُحذف لقطة المولَّد", had && L1.date === "2031-03-02" && L1.ch.some((x) => x.includes("تأخر الباصات عن الوصول إلى المركز صباحاً ← تأخر وسائل النقل")) && L1.ch.some((x) => /أضاف «غياب 5/.test(x)) && !A["AR-F01|2031-03-02"].d.gen && A["AR-F01|2031-03-02"].d.approved === true && one === 0, JSON.stringify(L1));
            const tp = AR.TPLS.find((x) => x.id === "AR-F01"), same = { fields: { [F1]: "- حضر 20 من 25." }, tables: { t1: [["", "عمل أول هنا", "", "منجز", ""]] } }, sm2 = { fields: { [F1]: "- حضر 22 من 25." }, tables: { t1: [["", "عمل أول هنا", "", "منجز", ""]] } };
            ok("التعلّم: تغيّر الأرقام وحدها ليس درساً في الأسلوب", Lr.changes(tp, same, sm2).length === 0);
            day("2031-03-03", "- انتظار الباصات عند المدخل الرئيسي للمركز.", "- انتظار وسائل النقل عند المدخل الرئيسي للمركز.");
            const sg = Lr.suggestions(), host = document.createElement("div"); host.innerHTML = Lr.html(); document.body.prepend(host); host.querySelector('[data-learn="yes"]').click();
            const R1 = h.rules[0], g = { fixedTop: 0, fields: { [F1]: "الباصات متأخرة، وسائل النقل متوفرة، والباصات2" }, tables: { t1: [["", "حجز الباصات", "", "", ""]] } }; Lr.applyRules("AR-F01", g);
            ok("القواعد: التصحيح المتكرر يُقترح ثم يُطبَّق بعد موافقتك فقط", sg.length === 1 && /اكتب «وسائل النقل» بدل «الباصات»/.test(sg[0].text) && R1 && R1.kind === "swap" && g.fields[F1].startsWith("وسائل النقل متأخرة") && g.tables.t1[0][1] === "حجز وسائل النقل" && !Lr.suggestions().length && /قواعد ثابتة/.test(C.lessonsText(tp)) && document.getElementById("ar-learn").textContent.includes("1 قاعدة"), JSON.stringify([sg.map((x) => x.text), g]));
            ok("القواعد: الاستبدال لا يتكرر على ما صُحّح", Lr.swapIn("التقرير الإداري والتقرير", [{ from: "التقرير", to: "التقرير الإداري" }]) === "التقرير الإداري والتقرير" && Lr.swapIn("هذا التقرير", [{ from: "التقرير", to: "التقرير الإداري" }]) === "هذا التقرير الإداري");
            host.querySelector('[data-learn="del"]').click(); ok("القواعد: المحذوفة لا تُقترح ثانية", !h.rules.length && !Lr.suggestions().length); host.remove();
            put("2031-02-01", "- نقص أدوات الحلاقة.", "استلام أدوات مسار الحلاقة الرجالية وفحصها", true); put("2031-02-20", "- لا شيء.", "تجهيز معرض التراث والحرف اليدوية", true); put("2031-02-25", "- مسودة.", "استلام أدوات مسار الحلاقة الرجالية", false);
            ok("المثال: أقرب تقرير معتمد إلى موضوع اليوم لا الأخير فقط", Lr.example("AR-F01", "2031-02-28", "اليوم استلمنا أدوات الحلاقة الرجالية").date === "2031-02-01" && Lr.example("AR-F01", "2031-02-28", "").date === "2031-02-20" && Lr.example("AR-F02", "2031-02-28", "") === null);
            { const Q = App.admQuality, D = App.admDay, P = "2:أولويات اليوم التالي", B = "2:أبرز الإنجازات", dt = "2031-04-02", clearA = () => Object.keys(A).forEach((k) => delete A[k]), s0 = App.store.get(), reg0 = s0.registry, ai0 = App.ai, pr0 = window.prompt;
              clearA(); h.lessons = {}; h.rules = []; h.closedItems = [];
              ok("الحالات: صيغة واحدة، و«لم يتم» و«غير منجز» ليسا إنجازاً", ["تمت", "انجزت", "أُنجز", "مكتمل", "تم التسليم"].slice(0, 2).concat("مكتمل", "تم التسليم").every((x) => Q.status(x) === "منجز") && Q.status("قيد الانجاز") === "قيد التنفيذ" && Q.status("منجز جزئياً") === "منجز جزئياً" && !Q.isDone("لم يتم") && !Q.isDone("غير منجز") && !Q.isDone("منجز جزئياً") && Q.isDone("تمت المتابعة") && Q.status("") === "");
              C.withDoc("AR-F01", "2031-04-01", (d) => { d.tables.t1 = [["", "توريد مقصات مسار الحلاقة", "توريد مقصات مسار الحلاقة", "قيد التنفيذ", ""]]; d.fields[P] = "- استلام أقمشة مسار الخياطة." + NL + "- طباعة شهادات الدفعة الأولى."; });
              C.withDoc("AR-F01", dt, (d) => { d.tables.t1 = [["", "استلام أقمشة مسار الخياطة", "استلام أقمشة مسار الخياطة", "تمت", ""], ["", "متابعة سير العمل في المركز", "متابعة سير العمل في المركز", "منجز", ""]]; d.fields[F1] = "- تأخر المورد وغير ذلك."; Lr.snap(d); });
              C.withDoc("PR-F01", dt, (d) => { d.fields[B] = "- استلام أقمشة مسار الخياطة." + NL + "- متابعة سير العمل في المركز."; Lr.snap(d); });
              App.admTabs.go("today"); D._load(dt); const box = document.getElementById("ar-day"), M = () => D._model(), pr = Q.priorities(dt, M().works);
              ok("أولويات أمس: يظهر ما تحقق وما لم يُذكر", pr.date === "2031-04-01" && pr.items.map((x) => x.state).join() === "done,none" && /تحقق 1 من 2، ولم يُذكر 1/.test(box.textContent), JSON.stringify(pr));
              [...box.querySelectorAll('[data-q="done"]')].find((x) => /طباعة شهادات/.test(x.dataset.t)).click();
              const a1 = () => A["AR-F01|" + dt].d, p1 = () => A["PR-F01|" + dt].d;
              ok("أولويات أمس: «أُنجز» يكتبها في التقريرين ولا يُعدّها تصحيحاً للأسلوب", a1().tables.t1.some((r) => /طباعة شهادات/.test(r[1]) && r[3] === "منجز") && /طباعة شهادات الدفعة الأولى\./.test(p1().fields[B]) && !Lr.changes(tp, a1().gen, a1()).length && /تحقق 2 من 2/.test(box.textContent), JSON.stringify(a1().tables.t1));
              window.prompt = () => "بانتظار المورد"; [...box.querySelectorAll('.ar-pend [data-q="go"]')].find((x) => /مقصات/.test(x.dataset.t)).click();
              ok("المعلّق: «مستمر» يُدخله تقرير اليوم مع سببه", a1().tables.t1.some((r) => /مقصات/.test(r[1]) && r[3] === "قيد التنفيذ" && r[4] === "بانتظار المورد") && M().works.some((w) => /مقصات/.test(w.work)));
              [...box.querySelectorAll('.ar-pend [data-q="done"]')].find((x) => /مقصات/.test(x.dataset.t)).click();
              ok("المعلّق: «أُنجز» يغلقه ويضيفه إلى أبرز الإنجازات", !D.pending(dt).length && /مقصات/.test(p1().fields[B]) && a1().tables.t1.filter((r) => /مقصات/.test(r[1])).length === 1);
              const ask = [...box.querySelectorAll(".ar-ask")].find((x) => /متابعة سير العمل/.test(x.textContent)); ask.querySelector("input").value = "زيارة 6 مسارات"; ask.querySelector('[data-q="detail"]').click();
              ok("العمل العام: يُسأل عن نتيجته، وجوابك يُضاف كما كتبته", a1().tables.t1.some((r) => /متابعة سير العمل/.test(r[1]) && r[2] === "زيارة 6 مسارات") && /متابعة سير العمل في المركز، زيارة 6 مسارات\./.test(p1().fields[B]) && ![...box.querySelectorAll(".ar-ask")].some((x) => /متابعة سير العمل/.test(x.textContent)), p1().fields[B]);
              s0.registry = [{ id: "rq", type: "out", number: "77/2031", date: dt, subject: "طلب توريد" }]; D.refresh(); const SF = "2:مصدر التحقق / رقم الكشف", empty = !String(p1().fields[SF] || ""), ch = () => [...box.querySelectorAll('[data-q="src"]')].find((x) => /77\/2031/.test(x.textContent)); ch().click(); const on = p1().fields[SF]; ch().click();
              ok("مصدر التحقق: يُقترح ولا يُملأ إلا بضغطتك، والضغطة الثانية تزيله", empty && /كتاب صادر رقم 77\/2031: طلب توريد/.test(on) && !p1().fields[SF], on); s0.registry = reg0;
              Q.openReview("day", dt); const rv = () => document.getElementById("ar-review"), card = (re) => [...rv().querySelectorAll(".ar-q-n")].find((x) => re.test(x.textContent)), g1 = card(/عبارة عامة/), txt0 = a1().fields[F1]; g1.querySelector("textarea").value = "تأخر المورد يومين."; g1.querySelector('[data-q="fix"]').click();
              ok("المراجعة: تشير إلى العبارة العامة، ولا يتغيّر النص إلا بـ«طبّق»، ويتغيّر في الشاشة أيضاً", /وغير ذلك/.test(txt0) && a1().fields[F1] === "- تأخر المورد يومين." && M().block === "- تأخر المورد يومين." && !card(/عبارة عامة/), a1().fields[F1]);
              App.ai = { hasKey: () => true, generate: async (o) => o.onText(JSON.stringify([{ report: "AR-F01", key: F1, quote: "تأخر المورد يومين.", issue: "حدّد المورد", fix: "تأخر المورد 9 أيام." }, { report: "AR-F01", key: F1, quote: "نص غير موجود", issue: "x", fix: "y" }, { report: "AR-F01", key: F1, quote: "تأخر المورد", issue: "صياغة", fix: "تأخر توريد المورد" }])) };
              const an = await Q.aiReview("day", dt); ok("المراجعة بالذكاء: تُهمل المقتطف غير الموجود، ولا تقبل رقماً جديداً", an.length === 2 && an[0].fix === an[0].q && an[1].fix === "تأخر توريد المورد", JSON.stringify(an));
              rv().querySelector('[data-q="close"]').click(); const closed = rv().hidden; clearA();
              const mk = (d1, att, st, w) => { C.withDoc("AR-F01", d1, (d) => { d.tables.t1 = w.map((x) => ["", x, x, st, ""]); d.tables.t2 = [["10", "9", "1", "", ""]]; d.fields[F1] = "- تأخر وصول الباصات صباحاً."; }); C.withDoc("PR-F01", d1, (d) => { d.tables.t2 = [["أفراد", "100", String(att), ""]]; d.fields[B] = "- " + w[0] + "."; }); };
              const [wa] = D._range("week", "2031-04-16"), pl = (n) => { const x = new Date(wa + "T12:00:00"); x.setDate(x.getDate() + n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
              mk(pl(-6), 90, "منجز", ["استلام أجهزة مسار الحاسوب"]); mk(pl(1), 60, "منجز", ["تجهيز قاعة التدريب الجديدة"]); mk(pl(2), 70, "قيد التنفيذ", ["صيانة مولد الكهرباء الاحتياطي"]);
              C.periodBuild("AR-F02", wa); C.periodBuild("PR-F02", wa); const cp = Q.compare("week", wa), ra = cp.rows.find((r) => r.k === "att");
              ok("المقارنة: حضور الأسبوع من يومياته مقابل السابق مع تنبيه الفرق الكبير", ra.old === 90 && ra.cur === 65 && ra.diff === -25 && ra.big, JSON.stringify(cp));
              const e2 = A["AR-F02|" + wa], cl = Q.cross("week", wa).length; e2.d.tables.t1.find((r) => /قاعة التدريب/.test(r[1]))[4] = "قيد التنفيذ"; const c2 = Q.cross("week", wa), tr = Q.trace("week", wa), bus = tr.find((x) => /الباصات/.test(x.s));
              ok("المطابقة: تنبّه إن خالف الأسبوعي يومياته، ولا تنبّه قبل ذلك", cl === 0 && c2.length === 1 && /قاعة التدريب/.test(c2[0].issue), JSON.stringify([cl, c2]));
              ok("المصدر: كل جملة بأيامها وعدد تكرارها", bus && bus.days.join() === [pl(1), pl(2)].join(), JSON.stringify(tr.slice(0, 3)));
              Q.openReview("week", wa); const i0 = cp.rows.indexOf(ra), row = rv().querySelectorAll(".ar-grid tbody tr")[i0]; row.querySelector("input").value = "سوء الأحوال الجوية"; row.querySelector('[data-q="why"]').click();
              ok("المقارنة: السبب الذي تكتبه يدخل تقرير الإنجاز بجملة كاملة", /انخفضت نسبة حضور المتدربين من 90% إلى 65% مقارنة بالأسبوع السابق، والسبب: سوء الأحوال الجوية\./.test(A["PR-F02|" + wa].d.fields["1:الانحرافات وأسباب التأخير"]), A["PR-F02|" + wa].d.fields["1:الانحرافات وأسباب التأخير"]);
              const kk = "2:x"; const f2 = Object.keys(e2.d.fields).find((k) => /المعيقات|مستجدات/.test(k)) || Object.keys(e2.d.fields)[1]; C.withDoc("AR-F02", wa, (d) => { d.fields[f2] = "- سطر أول عن 5 أجهزة." + NL + "- سطر ثان مختلف." + NL + "- سطر ثالث أخير."; });
              const say2 = (t) => { App.ai = { hasKey: () => true, generate: async (o) => o.onText(JSON.stringify([{ report: "AR-F02", key: f2, text: t }])) }; return Q.aiSummary("week", wa); }, good = await say2("- ملخص عن 5 أجهزة."), badN = await say2("- ملخص عن 8 أجهزة.");
              ok("التلخيص: اقتراح فقط، ويُرفض إن جاء برقم ليس في الأصل", good.length === 1 && !badN.length && /سطر ثالث/.test(A["AR-F02|" + wa].d.fields[f2]) && closed, JSON.stringify([good, badN]));
              App.ai = ai0; window.prompt = pr0; rv().remove(); clearA(); D._load("2031-05-01"); }
            { const X = App.admPlus, D = App.admDay, s = App.store.get(), K = ["lifeSkills", "registry", "purchaseOrders", "meetings", "tasks", "coordIssues", "activities", "visits", "stories", "stagePlans", "stageClose"], kp = {}, sp0 = window.SpeechRecognition, clearA = () => Object.keys(A).forEach((k) => delete A[k]), log0 = h.learnLog, no0 = h.issueNo; K.forEach((k) => { kp[k] = s[k]; }); K.slice(0, 9).forEach((k) => { s[k] = []; });
              clearA(); h.lessons = {}; h.rules = []; h.learnLog = {}; h.issueNo = []; const dt = "2031-06-11", B = "2:أبرز الإنجازات", px = (root, a, i) => [...root.querySelectorAll('[data-px="' + a + '"]')][i || 0];
              s.registry = [{ id: "r1", type: "out", number: "9/2031", date: dt, party: "البلدية", subject: "صيانة القاعة" }, { id: "r2", type: "in", number: "3", date: dt, party: "الجامعة", subject: "تدريب" }, { id: "r3", type: "in", number: "4", date: dt, deletedAt: "x" }, { id: "r4", type: "in", number: "5", date: "2031-06-10" }];
              s.purchaseOrders = [{ id: "o1", date: "2031-06-01", deliveredAt: dt, desc: "أدوات الحلاقة", items: [{}, {}], status: "done" }, { id: "o2", date: dt, desc: "ملغى", items: [], status: "cancel" }]; s.tasks = [{ id: "t1", text: "تحديث كشف الطلبة", done: true, doneAt: dt + "T10:00:00" }]; s.activities = [{ id: "xa-1", type: "معرض", title: "معرض الحرف", date: dt, people: "40", photos: [] }]; s.lifeSkills = [{ id: "l1", date: dt, done: true, track: "مسار الحلاقة" }, { id: "l2", date: dt, done: false, track: "الخياطة" }, { id: "l3", date: "2031-06-09", done: true, track: "الخياطة" }]; s.meetings = [{ id: "m1", date: dt, title: "اجتماع طاقم العمل", decisions: [{ text: "أ" }, { text: "ب" }] }];
              const fs = X.fromSite(dt); ok("من سجلات الموقع: أعمال اليوم بأرقامها، بلا محذوف ولا ملغى ولا يوم آخر", fs.length === 8 && fs.some((x) => x.work === "تنفيذ جلسة المهارات الحياتية لمسار الحلاقة" && !x.ask) && fs.some((x) => x.work === "تنفيذ جلسة المهارات الحياتية لمسار الخياطة" && x.ask) && fs.some((x) => x.work === "عقد اجتماع طاقم العمل" && x.action === "خرج الاجتماع بقرارين") && fs.some((x) => x.work === "إصدار الكتاب رقم 9/2031 إلى البلدية بشأن: صيانة القاعة" && x.status === "منجز") && fs.some((x) => /الوارد رقم 3 من الجامعة/.test(x.work) && x.status === "قيد التنفيذ") && fs.some((x) => x.work === "استلام توريد: أدوات الحلاقة (صنفان)") && fs.some((x) => x.work === "معرض: معرض الحرف (40 مستفيداً)"), JSON.stringify(fs));
              App.admTabs.go("today"); D._load(dt); const box = document.getElementById("ar-day"); px(box, "site-all").click(); const nW = D._model().works.length;
              ok("من سجلات الموقع: «أضف الكل» يضيفها إلى أعمال اليوم مرة واحدة ولا يُنشئ تقريراً، ويترك ما لم تُعلَّم منفّذة", nW === 7 && document.querySelectorAll("#ar-site .ar-st").length === 1 && !px(box, "site-all") && !A["AR-F01|" + dt], String(nW));
              { let inst = null; window.SpeechRecognition = function () { inst = this; this.start = () => {}; this.stop = () => {}; }; D._model().free = "سطر أول"; D.refresh(); px(box, "mic").click(); const r = [{ transcript: "حضر خمسة متدربين" }]; r.isFinal = true; inst.onresult({ resultIndex: 0, results: [r] }); const v = box.querySelector('[data-day="free"]').value; px(box, "mic").click(); const t1 = px(box, "mic").textContent; px(box, "mic").click(); const i2 = inst; D._load("2031-06-12"); i2.onresult({ resultIndex: 0, results: [r] }); const other = D._model().free || ""; D._load(dt); D._model().free = v; D.refresh();
                ok("الإملاء: يُضاف الكلام إلى مربع اليوم دون مسح ما كُتب، ويتوقف بالضغط وبتغيير اليوم", v === "سطر أول" + NL + "حضر خمسة متدربين" && D._model().free === v && /أملِ بصوتك/.test(t1) && !other && /أملِ بصوتك/.test(px(box, "mic").textContent), v + "|" + other); window.SpeechRecognition = sp0; }
              const bl = (d1, t) => C.withDoc("AR-F01", d1, (d) => { d.tables.t1 = [["", "تجهيز قاعة التدريب", "تجهيز قاعة التدريب", "منجز", ""]]; d.fields[F1] = t; }); bl("2031-06-08", "- انقطاع الكهرباء عن قاعة الحاسوب."); bl("2031-06-10", "- انقطاع الكهرباء عن قاعة الحاسوب." + NL + "- لا يوجد."); D._load(dt);
              const c1 = X.candidates(dt); px(box, "reg").click(); const is = s.coordIssues[0];
              ok("سجل المعيقات: المتكرر في التقارير يُقترح ثم يُسجَّل بأول تاريخ له", c1.length === 1 && c1[0].days.length === 2 && is.date === "2031-06-08" && !X.candidates(dt).length, JSON.stringify([c1, is]));
              const yes = [["عدم توفير بدل مواصلات للمتدربين قد انعكس سلباً على التزامهم بالدوام", "انعكس عدم توفر بدل مواصلات للمتدربين سلباً على انتظامهم"], ["ضعف شبكة الإنترنت في الطابق الأرضي، مما أدى إلى تأخير إنجاز بعض الأعمال", "ضعف خدمة الإنترنت في الطابق الأرضي (مستمر منذ 5 أيام)، الجهة المسؤولة: الشركة."], ["استمرار تأثر المنطقة بالمنخفض الجوي، مما أدى إلى تغيب (44) متدرباً", "أدى استمرار تأثر المنطقة بالمنخفض الجوي إلى تغيّب عدد من المتدربين"]], no = [["ضعف شبكة الإنترنت في الطابق الأرضي أخّر إنجاز المهام", "الانقطاع المتكرر للتيار الكهربائي أثر سلباً على سير العمل"], ["عدم توفير بدل مواصلات للمتدربين", "تأخير الموظفين بسبب سوء المواصلات"]];
              ok("سجل المعيقات: يعرف المعيق الواحد بصياغاته المختلفة ولا يخلطه بغيره", yes.every((p) => X.sameIssue(p[0], p[1])) && !no.some((p) => X.sameIssue(p[0], p[1])), JSON.stringify([yes.map((p) => X.sameIssue(p[0], p[1])), no.map((p) => X.sameIssue(p[0], p[1]))]));
              const own = box.querySelector('[data-px-i="owner"]'); own.value = "شركة الكهرباء"; own.dispatchEvent(new Event("change", { bubbles: true })); const [wa, wb] = D._range("week", dt); C.periodBuild("AR-F02", wa); C.periodBuild("PR-F02", wa); const fld = (id, k) => A[id + "|" + wa].d.fields[k], KA = "2:المعيقات والقرارات المطلوبة", KP = "1:الانحرافات وأسباب التأخير";
              ok("سجل المعيقات: يدخل الأسبوعي بمدته وجهته بدل سطره، بلا تكرار", (fld("AR-F02", KA).match(/انقطاع الكهرباء/g) || []).length === 1 && /\(مستمر منذ 4 أيام\)، الجهة المسؤولة: شركة الكهرباء\./.test(fld("AR-F02", KA)) && /انقطاع الكهرباء/.test(fld("PR-F02", KP)), wb + fld("AR-F02", KA));
              { const o = { fields: { [KA]: "- انقطاع الكهرباء (مستمر منذ يومين)." + NL + "- سطر آخر." + NL + "- انقطاع الكهرباء عن قاعة الحاسوب، مما أوقف تدريب المسار الرقمي." + NL + "- طلب/قرار: إصلاح انقطاع الكهرباء." } }, o2 = { fields: { [KA]: "- سطر آخر." + NL + "- مطلوب: إصلاح انقطاع الكهرباء." } }; X.intoReport("AR-F02", wa, "2031-06-12", o); X.intoReport("AR-F02", wa, "2031-06-12", o2);
                ok("سجل المعيقات: يُبقي تفاصيل سطرك ويجمع تكراره، ولا يمس القرارات المطلوبة", o.fields[KA] === "- انقطاع الكهرباء عن قاعة الحاسوب، مما أوقف تدريب المسار الرقمي (مستمر منذ 4 أيام)، الجهة المسؤولة: شركة الكهرباء." + NL + "- سطر آخر." + NL + "- طلب/قرار: إصلاح انقطاع الكهرباء." && /^- سطر آخر\.\n- انقطاع الكهرباء عن قاعة الحاسوب \(مستمر.*\n- مطلوب: إصلاح/.test(o2.fields[KA]), o.fields[KA] + " || " + o2.fields[KA]); }
              is.status = "solved"; is.solvedAt = "2031-06-10"; ok("سجل المعيقات: المعالَج يظهر بمدة معالجته", /عولج بعد يومين/.test(X.issueLine(is, wb)) && X.intoReport("PR-F02", "2031-06-14", "2031-06-20", { fields: {} }) === 0, X.issueLine(is, wb)); is.status = "open"; is.solvedAt = "";
              s.stagePlans = [{ id: "spZ", stage: "المرحلة الخامسة", start: "2031-06-07", file: { from: "2031-06-07", n: 14, flip: -1, groups: [{ l: "مجموعة 1", d: [0, 1, 2], v: [1, 2, 3] }], rows: [{ n: "تجهيز قاعة التدريب", c: "", r: [[0, 2]] }, { n: "توزيع الحقائب", c: "", r: [[1, 3]] }, { n: "الاختبار النهائي", c: "", r: [[8, 10]] }] } }];
              const po = X.planOf(wa, wb), pl = X.planLines(po); App.admQuality.openReview("week", wa); const rv = document.getElementById("ar-review"), hint = /ذكره تقرير .*منجزاً/.test(rv.textContent), early = !px(rv, "plan-add"); px(rv, "plan-done").click(); px(rv, "plan-late").click(); const wy = rv.querySelector("[data-px-r]"); wy.value = "تأخر التوريد"; wy.dispatchEvent(new Event("change", { bubbles: true })); px(rv, "plan-add").click(); px(rv, "plan-add").click(); const fp = fld("PR-F02", KP), fq = fld("PR-F02", "1:النتائج والمستفيدون والمناطق");
              ok("خطة المرحلة: لا يُكتب حالها قبل تأكيدك، ثم المنفَّذ في النتائج والمتأخر بسببه في الانحرافات بلا تكرار", po.length === 2 && hint && early && pl.open === 2 && !pl.res.length && (fq.match(/نُفّذ 1 من 2 من أنشطة خطة المرحلة المستحقة في الفترة\./g) || []).length === 1 && (fp.match(/تأخر تنفيذ نشاط الخطة «توزيع الحقائب» المقرر إنجازه في 10\/06\/2031، والسبب: تأخر التوريد\./g) || []).length === 1 && X.planLines([{ name: "أ", due: true, state: "done" }]).res[0] === "نُفّذ نشاط خطة المرحلة المستحق في الفترة: «أ»." && X.planLines([1, 2, 3].map((n) => ({ name: "ن" + n, due: true, state: "done" }))).res[0] === "نُفّذت أنشطة خطة المرحلة المستحقة في الفترة كلها، وعددها 3.", JSON.stringify([po.map((x) => [x.name, x.state, x.due, x.seen]), pl, early, fp, fq])); rv.querySelector('[data-q="close"]').click();
              { const h = document.createElement("div"); h.style.width = "816px"; document.body.appendChild(h); const tail = [[{ kind: "table", headers: ["أ", "ب"], rows: [["1", "2"], ["3", "4"]] }], [{ kind: "para", text: "نص" }]]; let bad = 0, moved = 0;
                for (let n = 12; n < 40; n++) tail.forEach((t) => { App.docRender.paginate(h, Array.from({ length: n }, (_, i) => ({ kind: "para", text: "سطر " + i })).concat({ kind: "title", text: "عنوان", beforePt: 8 }, t)); const pg = [...h.querySelectorAll(".lh-body")]; if (pg.some((b) => b.lastElementChild.classList.contains("lb-title"))) bad++; if (pg.length === 2 && pg[1].firstElementChild.classList.contains("lb-title")) moved++; });
                const cv = document.createElement("canvas"); cv.width = 440; cv.height = 300; cv.getContext("2d").fillRect(0, 0, 440, 300); const pic = { kind: "image", src: cv.toDataURL("image/png"), widthPt: 440, heightPt: 300 }, tb = { kind: "table", tight: true, headers: ["أ", "ب"], rows: Array.from({ length: 24 }, (_, i) => [String(i), "نص"]) };
                App.docRender.paginate(h, [pic, tb, pic, { kind: "para", text: "نص" }]); await Promise.all([...h.querySelectorAll("img")].map((i) => i.decode())); const cut = [...h.querySelectorAll(".lh-body")].filter((b) => b.scrollHeight > b.clientHeight + 1).length, rowsN = h.querySelectorAll("tbody tr").length; h.remove();
                ok("المستندات: العنوان لا يبقى وحده آخر الصفحة، والصورة لا تقص ما بعدها", !bad && moved > 1 && !cut && rowsN === 24, [bad, moved, cut, rowsN].join("|")); }
              { const kf = "AR-F02|" + wa, mk = async (w, hh, col) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = hh; const g = cv.getContext("2d"); g.fillStyle = col; g.fillRect(0, 0, w, hh); return new File([await new Promise((r) => cv.toBlob(r, "image/png"))], col + ".png", { type: "image/png" }); }, read = async () => { const f = await C.fileOf(A[kf]), buf = await f.blob.arrayBuffer(), z = await window.JSZip.loadAsync(buf); return { z, xm: await z.file("word/document.xml").async("string"), rl: await z.file("word/_rels/document.xml.rels").async("string"), ct: await z.file("[Content_Types].xml").async("string"), back: await App.admCheck.parseDocx(buf, AR.TPLS) }; }, shot = () => { const hp = document.createElement("div"); hp.className = "pages"; hp.style.width = "760px"; document.body.appendChild(hp); C.previewInto(kf, hp); const p = hp.lastElementChild, o = { n: p.querySelectorAll(".arf-photo").length, two: p.querySelectorAll(".arf-photos").length, src: p.querySelectorAll('img[src^="data:image/jpeg"]').length, t: p.textContent.trim() }; hp.remove(); return o; };
                X._openPhotos(kf); const pn = document.getElementById("ar-photos"); await X._addFiles([await mk(2200, 1100, "red"), await mk(300, 400, "blue")]); const cp = pn.querySelector('[data-px-cap="0"]'); cp.value = "تجهيز القاعة"; cp.dispatchEvent(new Event("change", { bubbles: true }));
                const r = await read(), v = shot(), ph = A[kf].d.photos, ok2 = A[kf].d.approved;
                ok("ملحق الصور: صفحة بعد النموذج في Word والمعاينة، والملف يُقرأ كما كان، والتقرير يحفظ مراجع الصور لا الصور", !!r.z.file("word/media/arphoto1.jpeg") && !!r.z.file("word/media/arphoto2.jpeg") && (r.xm.match(/rIdArPh\d/g) || []).length === 2 && /rIdArPh2"/.test(r.rl) && /Extension="jpeg"/.test(r.ct) && !new DOMParser().parseFromString(r.xm, "application/xml").querySelector("parsererror") && r.xm.indexOf("ملحق الصور") < r.xm.lastIndexOf("<w:sectPr") && v.n === 2 && v.src === 2 && !v.two && /^ملحق الصورتجهيز القاعة/.test(v.t) && r.back.id === "AR-F02" && ph.length === 2 && ph[0].w === 1100 && ph[0].h === 550 && ph[0].f && !/data:image/.test(JSON.stringify(A[kf])) && !ok2, JSON.stringify([ph, v]));
                const cl = App.cloud, rd = cl.ready, up = cl.upload, dn = cl.download, ups = []; cl.ready = () => true; cl.upload = async (b, n, p) => { if (ups.length === 1) { ups.push(0); throw new Error("net"); } ups.push([b.type, p.join("/")]); return { id: "cl" + ups.length }; }; await X._sendAll(kf); const half = A[kf].d.photos.filter((p) => p.c).length; await X._sendAll(kf); const all = A[kf].d.photos.filter((p) => p.c).length, txt = pn.textContent;
                await X._addFiles([await mk(400, 300, "green")]); await X._sendAll(kf); px(pn, "ph-up", 1).click(); const r3 = await read(), v3 = shot(), o3 = A[kf].d.photos.map((p) => p.w + "x" + p.h).join();
                ok("ملحق الصور: يُرفع إلى الخادم ويُعاد ما تعذّر، وثلاث صور فأكثر صورتان في السطر", half === 1 && all === 2 && /محفوظة على الخادم/.test(txt) && ups.length === 4 && /ملاحق صور التقارير\/2031-06/.test(ups[0][1]) && v3.n === 3 && v3.two === 2 && /<w:gridSpan w:val="2"\/>/.test(r3.xm) && !new DOMParser().parseFromString(r3.xm, "application/xml").querySelector("parsererror") && r3.back.id === "AR-F02" && o3 === "1100x550,400x300,300x400", JSON.stringify([half, all, ups, v3, o3, txt.slice(0, 300)]));
                AR.render(); C.open(kf); const fp0 = App.pdfDirect.fromPages; let got = null; App.pdfDirect.fromPages = async (pages) => { got = [...pages].map((p) => p.querySelectorAll("img").length + "/" + [...p.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth).length); }; const busy = document.body.classList.contains("printing"); window.dispatchEvent(new Event("afterprint")); /* اختبارات الطباعة السابقة تستبدل window.print فلا يصل حدث انتهائها */ document.getElementById("ar-pdf").click(); for (let i = 0; i < 100 && !got; i++) await wait(50); App.pdfDirect.fromPages = fp0;
                cl.download = async () => { throw new Error("net"); }; const lost = [{ c: "gone", w: 10, h: 10, cap: "" }], nl = await X.photosReady(lost), gone = X.photoNodes(lost, true).length, kept = X.photoNodes(lost).length; cl.ready = rd; cl.upload = up; cl.download = dn;
                ok("ملحق الصور: ملف PDF ينتظر الصور، وما لم يُحمَّل لا يترك فراغاً في الملف", got && got[got.length - 1] === "3/3" && nl === 0 && gone === 0 && kept === 2, JSON.stringify([got, nl, gone, kept, busy]));
                px(pn, "ph-del", 2).click(); px(pn, "ph-del", 1).click(); px(pn, "ph-del", 0).click(); ok("ملحق الصور: إزالة آخر صورة تعيد التقرير كما كان", !("photos" in A[kf].d) && !X.photoNodes(AR._state().photos).length, JSON.stringify(A[kf].d.photos)); px(pn, "ph-close").click(); }
              { const at = "2031-03-01", long = (n) => Array.from({ length: n }, (_, i) => "- بند رقم " + (i + 1) + " من المراسلات والتنسيق مع الجهات المختلفة بشأن تجهيز قاعات التدريب وتوريد المستلزمات المطلوبة للمسارات المهنية الخمسة في موعدها" + "ابتثجحخدذرزسش"[i] + ".").join(NL);
                C.withDoc("PR-F03", at, (d) => { d.fields["1:جودة التنفيذ وآراء المستفيدين"] = long(5); d.fields["2:الانحرافات والمخاطر"] = "- تأخر توريد الأقمشة لمسار الخياطة." + NL + "- انقطاع مياه الشرب عن مبنى التدريب." + NL + "- غياب مدرب الحلاقة أسبوعاً كاملاً." + NL + "- تعطل جهاز العرض في القاعة الثانية."; d.fields["2:الإجراءات التصحيحية"] = long(4); d.fields["2:أولويات الشهر القادم"] = long(3); d.tables.t1 = [["", "حقائب", "", "", "95", "200", "%47.5"]]; });
                C.withDoc("PR-F02", "2031-03-09", (d) => { d.fields["1:النتائج والمستفيدون والمناطق"] = "- افتتاح القاعة بتاريخ 9/3/2031." + NL + "- توزيع 30 حقيبة."; }); X.openBrief("month", at); const one = document.getElementById("ar-doc-n").textContent, px0 = document.querySelectorAll("#ar-doc-pages .lh-page").length; const wk = X.brief("week", "2031-03-08").sec[0].v;
                ok("الملخص: يبقى صفحة واحدة مع النصوص الطويلة، ويجد أسبوعاً حُفظ بتاريخ الأحد ويبدأ بما فيه عدد", one === "صفحة واحدة" && px0 === 1 && wk === "توزيع 30 حقيبة" + NL + "افتتاح القاعة بتاريخ 9/3/2031", one + "|" + px0 + "|" + wk); px(document.getElementById("ar-doc"), "doc-close").click(); delete A["PR-F03|" + at]; delete A["PR-F02|2031-03-09"]; }
              C.withDoc("PR-F01", "2031-06-10", (d) => { d.tables.t2 = [["أفراد", "100", "80", ""]]; }); X.openBrief("week", wa); const dc = () => document.getElementById("ar-doc"), pg = dc().querySelectorAll("#ar-doc-pages .lh-page").length, tx = X.briefText(X.brief("week", wa));
              ok("الملخص: صفحة واحدة بالمؤشرات والمعيقات، ونص جاهز لواتساب", pg === 1 && /نسبة حضور المتدربين: 80%/.test(tx) && /🚧 \*المعيقات القائمة\*/.test(tx) && /شركة الكهرباء/.test(tx) && !/undefined|null|NaN/.test(tx), pg + tx); 
              const ta = dc().querySelector("textarea"), bf = A["PR-F02|" + wa].d.fields["1:النتائج والمستفيدون والمناطق"]; ta.value = "سطر معدّل للملخص"; ta.dispatchEvent(new Event("input", { bubbles: true })); await wait(600); const seen1 = /سطر معدّل للملخص/.test(dc().querySelector("#ar-doc-pages").textContent); px(dc(), "doc-close").click(); X.openBrief("week", wa); const stay = dc().querySelector("textarea").value === "سطر معدّل للملخص"; px(dc(), "doc-auto").click(); ok("الملخص: تعديله يظهر ويبقى ولا يغيّر التقرير، ويُعاد من التقارير بضغطة", seen1 && stay && dc().querySelector("textarea").value !== "سطر معدّل للملخص" && px(dc(), "doc-auto").hidden && A["PR-F02|" + wa].d.fields["1:النتائج والمستفيدون والمناطق"] === bf); px(dc(), "doc-close").click();
              C.withDoc("PR-F01", "2031-06-15", (d) => { d.tables.t2 = [["أفراد", "100", "90", ""]]; }); X.openFinal("spZ"); const t2 = dc().querySelector("textarea"); t2.value = "حققت المرحلة أهدافها"; t2.dispatchEvent(new Event("input", { bubbles: true })); await wait(600); const ft = dc().querySelector("#ar-doc-pages").textContent, fi = X.finalOf(s.stagePlans[0]), im = X.finalBlocks(fi).some((b) => b.kind === "image"), wd = await X.finalWord(s.stagePlans[0]);
              ok("التقرير الختامي: أرقام المرحلة وتطورها وخطتها ومعيقاتها، وما تكتبه يُحفظ لها", /التقرير الختامي للمرحلة الخامسة/.test(ft) && /حققت المرحلة أهدافها\./.test(ft) && /85%/.test(ft) && /يونيو 2031/.test(ft) && /توزيع الحقائب/.test(ft) && /انقطاع الكهرباء/.test(ft) && im && s.stageClose.spZ.final.sum === "حققت المرحلة أهدافها" && wd.size > 5000 && !/undefined|null|NaN/.test(ft), ft.slice(0, 600)); px(dc(), "doc-close").click();
              for (let i = 1; i <= 10; i++) Lr.note("AR-F01", "2031-05-" + String(i).padStart(2, "0"), i <= 5 ? 8 : 2); const pr = Lr.progress()[0], ph = Lr.html(); C.withDoc("AR-F01", "2031-06-12", (d) => { d.fields[F1] = "- تأخر الباصات."; Lr.snap(d); }); C.approveMany(["AR-F01|2031-06-12"]);
              ok("مؤشر التعلّم: يقارن متوسط تعديلاتك الأخيرة بما قبلها، ويعدّ التقرير الذي لم تعدّله صفراً", pr.now === 2 && pr.old === 8 && /تحسّن: كان 8/.test(ph) && h.learnLog["AR-F01"].slice(-1)[0].n === 0, JSON.stringify(pr));
              { /* ذكاء التقارير: السؤال والإنذار ومقارنة المراحل */
                const I = App.admInsight, W0 = h.warnOff, ai0 = App.ai, st0 = h.staff, ph0 = h.prPhases, ros0 = s.roster, cer0 = s.certCache, run = document.getElementById("ar-ask"); clearA(); delete h.warnOff; s.coordIssues = []; h.issueNo = []; h.staff = "سامي محمد عوض"; h.prPhases = "241\n249";
                const day = (d, got, blk, ask) => { C.withDoc("PR-F01", d, (x) => { x.tables.t2 = [["أفراد", "100", String(got), ""]]; }); C.withDoc("AR-F01", d, (x) => { x.tables.t1 = [["", "متابعة التوريد", "", "منجز", ""]]; x.fields[F1] = blk || ""; x.fields["2:طلبات الدعم والقرارات"] = ask || ""; }); };
                const NET = ["- انقطاع خدمة الإنترنت عن الطابق الأرضي، مما أخّر رفع التقارير.", "- ضعف شبكة الإنترنت في الطابق الأرضي أدى إلى تأخير المهام. أبلغ سامي محمد عوض الصيانة."], BUS = "- عدم توفير بدل مواصلات للمتدربين.", ASK = "- توفير بدل مواصلات للمتدربين لضمان انتظامهم." + NL + "- الإسراع في شراء الحزم الرقمية للمسارات.";
                day("2031-06-08", 90, NET[0] + NL + BUS, ASK); day("2031-06-10", 90, BUS, ASK); day("2031-06-15", 80, NET[1] + NL + BUS, ASK); day("2031-06-17", 80, BUS, ASK); day("2031-06-22", 60, BUS, ASK); day("2031-06-24", 60, NET[0] + NL + BUS, ASK); day("2031-06-25", 0, "", "");
                const q = I.find("كم يوماً تعطّل الإنترنت في يونيو؟", "2031-07-02"), q2 = I.find("كم يوماً تعطّل الإنترنت الأسبوع الماضي؟", "2031-06-24"), q3 = I.find("متى كان أقل حضور؟", "2031-07-02"), q4 = I.find("ما الطلبات المتكررة من الإدارة؟", "2031-07-02"), q5 = I.find("سعر الصرف", "2031-07-02");
                ok("اسأل تقاريرك: يعدّ الأيام بصياغات مختلفة ضمن الفترة المذكورة", q.p.a === "2031-06-01" && q.p.b === "2031-06-30" && q.days.join() === "2031-06-08,2031-06-15,2031-06-24" && q2.days.join() === "2031-06-15" && !q5.found.length, JSON.stringify([q.p, q.days, q2.p, q2.days]));
                ok("اسأل تقاريرك: أقل حضور بلا يوم الصفر، والطلبات المتكررة بعدد أيامها", I.facts(q3).some((x) => /أقل حضور: 60 من 100 يوم 2[24]\/06\/2031/.test(x)) && I.facts(q3).some((x) => /سُجّل حضورها صفراً/.test(x)) && I.facts(q4).some((x) => /مواصلات.*\(6 أيام\)/.test(x)), JSON.stringify([I.facts(q3), I.facts(q4)]));
                let sent = ""; App.ai = { hasKey: () => true, generate: async (o) => { sent = o.request; const ref = sent.split(NL).filter((x) => /^\[\d+\]/.test(x) && /الإنترنت/.test(x)).map((x) => +x.match(/\d+/)[0]); o.onText(JSON.stringify({ answer: "تعطّل {أيام}، وأبلغ شخص1 الصيانة، والخسارة 7777.", refs: ref })); } };
                App.admTabs.go("archive"); I.ask("كم يوماً تعطّل الإنترنت الذي أبلغ عنه سامي محمد عوض في 6/2031؟ <b>"); await wait(150); const pa = document.getElementById("ar-ask"), t = pa.textContent; App.ai = { hasKey: () => false }; I.ask("الإنترنت في يونيو 2031"); await wait(50); const t2 = pa.textContent;
                ok("اسأل تقاريرك: الأسماء لا تُرسل وتعود في الجواب، والعدد من الكود، والرقم الغريب يُنبَّه إليه", !/سامي/.test(sent) && /تعطّل 3 أيام، وأبلغ سامي محمد عوض الصيانة/.test(t) && /لم أجد في السطور هذه الأرقام: 7777/.test(t) && !pa.querySelector("#ar-ask-a b b"), t.slice(0, 700));
                ok("اسأل تقاريرك: بلا مفتاح تبقى نتيجة البحث بمصادرها", /أدخل مفتاح الذكاء/.test(t2) && /يوميات 3 أيام/.test(t2) && pa.querySelectorAll('[data-in="open"]').length === 3, t2.slice(0, 500)); App.ai = ai0;
                const dt1 = "2031-06-25", al = I.alerts(dt1), has = (k) => al.find((x) => x.key.indexOf(k) === 0);
                ok("الإنذار: انخفاض الحضور ثلاثة أسابيع، والمعيق غير المسجَّل مع طلبه، والطلب المكرر، واليوم المسجَّل صفراً", /90% ← 80% ← 60%/.test((has("att") || {}).t) && has("att").tone === "bad" && has("cand") && has("cand").ask && has("cand").ask.n === 6 && al.filter((x) => x.key.indexOf("ask") === 0).length === 1 && /الحزم الرقمية/.test(has("ask").t) && !!has("zero"), JSON.stringify(al.map((x) => x.t)));
                App.admTabs.go("today"); D._load(dt1); const wb1 = document.getElementById("ar-watch"), n0 = wb1.querySelectorAll("li").length; wb1.querySelector('[data-in="w-reg"]').click(); const is1 = s.coordIssues[0], al2 = I.alerts(dt1), hit = al2.find((x) => x.issue); document.querySelector('#ar-watch [data-in="w-off"]').click(); const n1 = document.querySelectorAll("#ar-watch li").length;
                ok("الإنذار: «سجّله» يسجّل المعيق من أول يوم له، والمسجَّل بلا إجراء يبقى إنذاراً، و«أخفه» لأسبوع فقط", wb1 && is1.date === "2031-06-08" && hit && hit.tone === "bad" && n1 === n0 - 1 && I.alerts("2031-07-02").length >= 1 && Object.values(h.warnOff).join() === "2031-07-02", JSON.stringify([is1, n0, n1, h.warnOff]));
                is1.action = "خوطبت الإدارة"; ok("الإنذار: ما له إجراء لا يُنبَّه إليه قبل شهر", !I.alerts(dt1).some((x) => x.issue) && I.alerts("2031-07-15").some((x) => x.issue && /لم يُرفع/.test(x.t)), "");
                const sp = (id, stage, from) => ({ id, stage, start: from, acts: [], tracks: "", file: { from, n: 60, flip: -1, groups: [{ l: "م", d: [0, 1, 2], v: [1, 2, 3] }], rows: [{ n: "تجهيز القاعات", c: "", k: "C9C9FF", r: [[0, 59]] }] } });
                const MO = (d, v) => C.withDoc("PR-F03", d, (x) => { x.tables.t1 = [["", "الحقائب الموزعة (حقيبة)", "", "", String(v), "200", ""], ["", "خريجو المراحل المكتملة (خريج)", "", "", "490", "1000", ""], ["", "مكتمل", "", "", "4", "4", ""]]; });
                s.stagePlans = [sp("qC", "المرحلة الثالثة", "2031-06-01"), sp("qD", "المرحلة الرابعة", "2031-08-01"), sp("qD2", "المرحلة الرابعة", "2031-08-01")]; s.roster = Array.from({ length: 256 }, (_, i) => ({ id: "q" + i, values: { [App.roster._stageCol]: "المرحلة الثالثة" } })); MO("2031-05-01", 90); MO("2031-06-01", 100);
                const fc = I.forecast("2031-06-25"); ok("الإنذار: توقّع المؤشر من تقدّمه الشهري، والخريجون بالمراحل الباقية فلا إنذار كاذب", fc.length === 1 && /الحقائب/.test(fc[0].name) && fc[0].see > 100 && fc[0].see < 200 && I.stages().length === 2, JSON.stringify(fc));
                s.stagePlans = [sp("qA", "الدورة الاولى والثانية", "2025-01-01"), sp("qB", "المرحلة الثانية", "2025-06-01")]; s.roster = []; s.certCache = { rows: [{ id: "1", no: "a", stage: "1" }, { id: "2", no: "b", stage: "2" }, { id: "3", no: "c", stage: "2" }] }; clearA(); day("2025-01-05", 80, BUS); day("2025-06-05", 90, BUS + NL + NET[0]);
                I.openV(); const V = () => document.getElementById("ar-vs"), inp = (k, p) => V().querySelector('[data-in-v="' + k + '"][data-p="' + p + '"]'), v0 = I.versus(s.stagePlans[0], s.stagePlans[1]), R = (k) => v0.rows.find((r) => r.k === k), set = (k, p, v) => { const e = inp(k, p); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); };
                ok("المقارنة: أرقام المرحلتين من مصادرها، والمعيق المشترك والخاص", R("enrol").p === 241 && R("enrol").q === 249 && R("certs").ch === "زيادة 1" && R("att").p === 80 && R("att").ch === "زيادة 10 نقاط" && v0.both.length === 1 && v0.only[1].length === 1 && !inp("att", "qA") && !!inp("po", "qA"), JSON.stringify([v0.rows, v0.both]));
                set("po", "qA", "12"); set("po", "qB", "abc"); const nt = document.getElementById("ar-vs-note"); nt.value = "نبدأ التوريد مبكراً"; nt.dispatchEvent(new Event("input", { bubbles: true })); await wait(550); const vt = document.getElementById("ar-vs-pages").textContent, np = V().querySelectorAll("#ar-vs-pages .lh-page").length;
                let pf = 0; const fp1 = App.pdfDirect.fromPages; App.pdfDirect.fromPages = async (p) => { pf = [...p].length; }; V().querySelector('[data-in="v-pdf"]').click(); for (let i = 0; i < 60 && !pf; i++) await wait(50); App.pdfDirect.fromPages = fp1;
                ok("المقارنة: ما تدخله يُحفظ ويُذكر مصدره في صفحة واحدة بصيغة PDF", s.stageClose.qA.cmp.po === 12 && !(s.stageClose.qB.cmp || {}).po && /أرقام أدخلها المنسق: طلبات الشراء/.test(vt) && /نبدأ التوريد مبكراً/.test(vt) && np === 1 && pf === 1 && !/undefined|null|NaN/.test(vt), [np, pf, JSON.stringify(s.stageClose)].join("|"));
                V().querySelector('[data-in="v-close"]').click(); ok("المقارنة: تُغلق، وبلا مرحلتين يختفي زرها", V().hidden && /قارن مرحلتين/.test(I.vsBtn()) && (s.stagePlans.pop(), I.vsBtn() === ""), "");
                V().remove(); [["warnOff", W0], ["staff", st0], ["prPhases", ph0]].forEach(([k, v]) => { if (v === undefined) delete h[k]; else h[k] = v; }); s.roster = ros0; if (cer0 === undefined) delete s.certCache; else s.certCache = cer0; clearA(); }
              { /* إجازات الفترة بأسبابها في الأسبوعي والشهري */
                const SA = App.staffAtt, at0 = s.staffAtt ? JSON.stringify(s.staffAtt) : undefined, oc1 = window.confirm; window.confirm = () => true; clearA(); s.coordIssues = []; const was = ["2032-03-08", "2032-03-09", "2032-03-10", "2032-03-31", "2032-04-01"].map((x) => [x, SA.get(x)]);
                C.withDoc("AR-F01", "2032-03-07", (x) => { x.tables.t1 = [["", "متابعة التوريد", "", "منجز", ""]]; x.tables.t2 = [["10", "9", "1", "", ""]]; x.fields[F1] = "- تأخر الأقمشة."; }); C.withDoc("PR-F01", "2032-03-07", (x) => { x.tables.t2 = [["أفراد", "100", "90", ""]]; });
                SA.put("2032-03-08", {}, "", true, false, "أحوال جوية."); SA.put("2032-03-09", {}, "", true, false, "أحوال جوية"); SA.put("2032-03-10", {}, "", true);
                C.withDoc("PR-F01", "2032-03-09", (x) => { x.tables.t2 = [["أفراد", "100", "0", ""]]; x.fields["2:المعيقات والإجراء المتخذ"] = "- مسودة يوم الإجازة."; }); const [wa] = D._range("week", "2032-03-08"), [ma] = D._range("month", "2032-03-08"), KA = "0:الموارد البشرية والدوام", KP = "1:الانحرافات وأسباب التأخير", KM = "1:شؤون الموظفين والالتزام", KR = "2:الانحرافات والمخاطر", F = (id, at, k) => String(A[id + "|" + at].d.fields[k] || ""), L1 = "إجازة يومي الاثنين 08/03/2032 والثلاثاء 09/03/2032، والسبب: أحوال جوية.", L2 = "إجازة يوم الأربعاء 10/03/2032.", n = (t) => t.split("إجازة يوم").length - 1;
                ["AR-F02", "PR-F02"].forEach((id) => C.periodBuild(id, wa)); const a1 = F("AR-F02", wa, KA), p1 = F("PR-F02", wa, KP);
                ok("الإجازة في الأسبوعي: بأيامها وسببها في الإداري والإنجاز، دون مسّ أرقام الدوام", a1.includes(L1) && a1.includes(L2) && /متوسط الحضور 9 من 10/.test(a1) && p1.includes(L1) && p1.includes(L2) && !/مسودة يوم الإجازة/.test(JSON.stringify(A["PR-F02|" + wa].d)) && App.admQuality.metrics("2032-03-06", "2032-03-11").att === 90, a1 + "|" + p1);
                SA.put("2032-03-31", {}, "", true, false, "إجازة عيد"); SA.put("2032-04-01", {}, "", true, false, "إجازة عيد"); ["AR-F03", "PR-F03"].forEach((id) => C.periodBuild(id, ma)); const a2 = F("AR-F03", ma, KM), p2 = F("PR-F03", ma, KR);
                ok("الإجازة في الشهري: إجازات الشهر وحده مرة واحدة بلا تكرار ما في الأسبوعي", [a2, p2].every((t) => t.includes(L1) && t.includes("إجازة يوم الأربعاء 31/03/2032، والسبب: إجازة عيد.") && !t.includes("01/04/2032") && n(t) === 3), a2 + "|" + p2);
                const cr = App.admQuality.cross("week", wa).filter((x) => /أرقام الدوام/.test(x.issue)).length; SA.put("2032-03-10", {}, "", true, false, "ظرف طارئ"); A["AR-F02|" + wa].d.fields[KA] += NL + "- سطر كتبته بيدي."; C.approveMany(["AR-F02|" + wa]);
                App.admQuality.openReview("week", wa); const rv = () => document.getElementById("ar-review"), bt = rv().querySelector('[data-px="off-add"]'); if (bt) bt.click(); const a3 = F("AR-F02", wa, KA), p3 = F("PR-F02", wa, KP), done = !rv().querySelector('[data-px="off-add"]') && /مذكورة في التقرير/.test(rv().textContent);
                ok("الإجازة في تقرير محفوظ: زر في المراجعة يحدّث سطرها وحده ويبقي ما كتبته", !cr && !!bt && done && [a3, p3].every((t) => t.includes("إجازة يوم الأربعاء 10/03/2032، والسبب: ظرف طارئ.") && n(t) === 2) && /سطر كتبته بيدي/.test(a3) && /متوسط الحضور/.test(a3) && !A["AR-F02|" + wa].d.approved, JSON.stringify([cr, !!bt, done, a3, p3]));
                rv().remove(); was.forEach(([x, r]) => { if (!r) SA.remove(x); }); window.confirm = oc1; clearA(); }
              { /* مكتب التقارير: الطلبات والمسارات والتغييرات وإجازة الفترة وجاهزية الشهر والعرض */
                const K2 = App.admDesk, SA = App.staffAtt, rq0 = h.reqs, wo0 = h.warnOff, rw0 = s.reportWaive, oc2 = window.confirm, $q = (x) => document.querySelector(x), ch2 = (e, v) => { e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }; window.confirm = () => true; clearA(); delete h.reqs; delete h.warnOff; delete s.reportWaive; s.coordIssues = []; h.issueNo = [];
                const KQ = "2:طلبات الدعم والقرارات", N5 = ["التجميل النسائي", "التسويق الرقمي", "الحلاقة الرجالي"], ASKA = "- توفير بدل مواصلات للمتدربين.", day = (d, mk, ask, n) => { C.withDoc("PR-F01", d, (x) => { x.fixedTop = 3; x.tables.t1 = N5.map((t, i) => [String(i + 1), "تدريب مسار " + t, "متدرب/ة", "20", String([18, mk, 16][i]), ""]); x.tables.t2 = [["أفراد", "60", String(n == null ? 34 + mk : n), ""]]; }); C.withDoc("AR-F01", d, (x) => { x.tables.t1 = [["", "متابعة التوريد", "", "منجز", ""]]; x.tables.t2 = [["10", "9", "1", "", ""]]; x.fields[KQ] = ask || ""; }); };
                day("2026-03-01", 18, ASKA); day("2026-03-03", 18); day("2026-03-08", 15, ASKA); day("2026-03-10", 15); day("2026-03-15", 11, ASKA); day("2026-03-17", 11); C.save();
                App.admTabs.go("today"); D._load("2026-03-17"); D._model().moreQ = true; D.refresh(); const cn = document.querySelectorAll('#ar-reqs [data-dk="rq-reg"]').length, b0 = App.admInsight.alerts("2026-03-17").some((x) => x.ask); $q('[data-dk="rq-reg"]').click(); ch2($q('[data-dk-q="to"]'), "إدارة المركز"); const r0 = h.reqs[0], al = App.admInsight.alerts("2026-03-17");
                ok("سجل الطلبات: المكرر يُسجَّل بضغطة من أول يوم له، ويحل إنذار الانتظار محل إنذار التكرار", cn === 1 && b0 && r0.date === "2026-03-01" && r0.to === "إدارة المركز" && !al.some((x) => x.ask) && al.some((x) => /طلب بلا رد منذ 16 يوماً/.test(x.t) && /نذكّر بطلبنا المرفوع إلى إدارة المركز/.test(x.note)) && !document.querySelectorAll('#ar-reqs [data-dk="rq-reg"]').length, JSON.stringify([cn, b0, h.reqs, al.map((x) => x.t)]));
                const f3 = { "2:القرارات المطلوبة": ASKA + NL + "- توفير بدل مواصلات للمتدربين والمتدربات." + NL + "- صيانة المصعد." }; K2.reqInto("AR-F03", "2026-03-01", "2026-03-31", f3); const q3 = f3["2:القرارات المطلوبة"]; K2.reqInto("AR-F03", "2026-03-01", "2026-03-31", f3);
                K2.reqSet(r0.id, "status", "done"); K2.reqSet(r0.id, "at", "2026-03-20"); const inM = K2.reqLine(r0, "2026-03-31"), inW = K2.reqLine(r0, "2026-03-12"), f4 = {}; K2.reqInto("AR-F03", "2026-04-01", "2026-04-30", f4);
                ok("سجل الطلبات: سطر واحد في الشهري بتاريخه وحاله يحل محل التكرار، وما انتهى قبل الفترة لا يُذكر", q3.split(NL).length === 2 && /رُفع إلى إدارة المركز في 01\/03\/2026، وبانتظار الرد منذ 30 يوماً/.test(q3) && /صيانة المصعد/.test(q3) && f3["2:القرارات المطلوبة"] === q3 && /ونُفّذ في 20\/03\/2026 بعد 19 يوماً/.test(inM) && /وبانتظار الرد منذ 11 يوماً/.test(inW) && !f4["2:القرارات المطلوبة"], q3 + "|" + inM + "|" + inW);
                K2.reqSet(r0.id, "status", "wait"); const T = K2.trackWeeks("2026-03-01", "2026-03-31"), ta2 = K2.trackAlerts("2026-03-17"), mkT = T.list[T.list.length - 1];
                ok("حضور المسارات: نسبة كل مسار أسبوعياً، وإنذار المسار الهابط وحده", T.weeks.length === 3 && mkT.name === "التسويق الرقمي" && Object.values(mkT.w).map((o) => Math.round(o.got / o.need * 100)).join() === "90,75,55" && ta2.length === 1 && /التسويق الرقمي.*90% ← 75% ← 55%/.test(ta2[0].t) && !K2.trackAlerts("2026-04-20").length, JSON.stringify(ta2));
                const wa = "2026-03-07", ma = "2026-03-01"; C.periodBuild("AR-F02", wa); C.periodBuild("PR-F02", wa); C.periodBuild("AR-F03", ma); C.periodBuild("PR-F03", ma); const all4 = [["AR-F02", wa], ["PR-F02", wa], ["AR-F03", ma], ["PR-F03", ma]], n0 = all4.map(([i, a]) => K2.diff(i, a).n).join();
                const KA = "0:الموارد البشرية والدوام"; A["AR-F02|" + wa].d.fields[KA] += NL + "- سطر كتبته بيدي."; C.approveMany(["AR-F02|" + wa]); C.withDoc("AR-F01", "2026-03-10", (x) => { x.fields[KQ] = "- شراء مولد كهرباء."; }); SA.put("2026-03-09", {}, "", true, false, "أحوال جوية");
                App.admTabs.go("archive"); ch2($q("#ar-board-month"), "2026-03"); await wait(120); const mk4 = () => [...document.querySelectorAll("#ar-board .dk-dr")], ks = mk4().map((b) => b.dataset.k); mk4().find((b) => b.dataset.k === "AR-F02|" + wa).click(); const dt4 = $q("#ar-drift").textContent; $q('[data-dk="dr-go"]').click(); await wait(120);
                const d4 = A["AR-F02|" + wa].d, v4 = Object.values(d4.fields).join(NL); ok("تغيّرت مصادره: لا علامة بعد الإنشاء مباشرة، ثم يُحدَّث المتغيّر وحده ويبقى ما كتبته ويُلغى الاعتماد", n0 === "0,0,0,0" && ks.length >= 3 && /مولد كهرباء/.test(dt4) && /أحوال جوية/.test(dt4) && /مولد كهرباء/.test(v4) && /أحوال جوية/.test(v4) && /سطر كتبته بيدي/.test(d4.fields[KA]) && !d4.approved && K2.diff("AR-F02", wa).n === 0 && mk4().length === ks.length - 1, JSON.stringify([n0, ks, v4]));
                { const e = A["PR-F03|" + ma].d, k = "2:الانحرافات والمخاطر", old = (e.base.fields[k] || ""); e.base.fields[k] = old + NL + "- عبارة قديمة من المصدر عن التوريد."; e.fields[k] = (e.fields[k] || "") + NL + "- عبارة أعدت صياغتها بنفسي عن التوريد."; const x = K2.diff("PR-F03", ma); ok("تغيّرت مصادره: السطر الذي أعدت صياغته لا يُقترح حذفه", !JSON.stringify(x.f).includes("أعدت صياغتها") && !JSON.stringify(x.f).includes("عبارة قديمة"), JSON.stringify(x.f)); }
                $q('[data-ar-act="off-range"]').click(); const G2 = () => document.getElementById("ar-offdlg"); ch2(G2().querySelector("#ar-off-from"), "2030-05-01"); ch2(G2().querySelector("#ar-off-to"), "2030-05-07"); G2().querySelector("#ar-off-why").value = "إجازة عيد"; const nt2 = G2().querySelector("#ar-off-n").textContent; G2().querySelector('button[type="submit"]').click();
                const sp5 = ["2030-05-01", "2030-05-02", "2030-05-03", "2030-05-04", "2030-05-05", "2030-05-06", "2030-05-07"], h5 = sp5.map((x) => ((SA.get(x) || {}).holiday ? 1 : 0)).join(""), bk = (SA.get("2030-05-01") || {}).booked, why5 = (SA.get("2030-05-07") || {}).why; AR.askOff("2030-05-01", true); ch2(G2().querySelector("#ar-off-to"), "2030-05-07"); G2().querySelector("[data-undo]").click();
                ok("إجازة لفترة: أيام العمل وحدها ومقدماً بسببها، وتُلغى دفعة واحدة", /أيام العمل في الفترة: 5/.test(nt2) && h5 === "1100111" && bk && why5 === "إجازة عيد" && sp5.every((x) => !SA.get(x)) && !G2(), [nt2, h5, bk, why5].join("|"));
                day("2026-03-18", 11, "", 0); A["PR-F01|2026-03-18"].d.tables.t1[1][4] = ""; C.approveMany(["AR-F01|2026-03-01"]); C.save(); K2.openMonth("2026-03"); const mc = K2.monthCheck("2026-03"), mt = $q("#ar-mon").textContent, has9 = mc.G.miss.some((x) => x.d === "2026-03-09"), g1 = mc.G.num.map((x) => x.t).join("|"); $q('#ar-mon [data-k="PR-F01|2026-03-18"]').click();
                ok("جاهزية الشهر: يجمع ما لم يُعمل والمسودات والأرقام الناقصة بلا أيام الإجازة، وكل سطر يفتح تقريره", !has9 && mc.G.miss.some((x) => x.d === "2026-03-02") && mc.G.draft.some((x) => x.id === "PR-F01" && x.d === "2026-03-01") && !mc.G.draft.some((x) => x.id === "AR-F01" && x.d === "2026-03-01") && /18\/03\/2026: ينقص حضور مسار واحد/.test(g1) && /18\/03\/2026: حضور المتدربين مسجَّل صفراً/.test(g1) && mc.G.req.length === 1 && /يحتاج \d+ إجراء/.test(mt) && $q("#ar-mon").hidden && AR._state()._arch === "PR-F01|2026-03-18", g1 + "|" + mt.slice(0, 200));
                K2.openTrk("2026-03-01", "2026-03-31"); const tp = document.querySelectorAll("#tk-pages .lh-page").length; $q('[data-dk="tk-line"]').click(); $q('[data-dk="tk-line"]').click(); const jl = A["PR-F03|" + ma].d.fields["1:جودة التنفيذ وآراء المستفيدين"]; $q('[data-dk="tk-pic"]').click(); for (let i = 0; i < 60 && !(App.admPlus.photos("PR-F03|" + ma)[0] || {}).cap; i++) await wait(50); const pc5 = App.admPlus.photos("PR-F03|" + ma);
                ok("حضور المسارات: مستند من صفحة، وخلاصته ورسمه يدخلان الشهري مرة واحدة", tp === 1 && (jl.match(/حضور المسارات في مارس 2026/g) || []).length === 1 && /التجميل النسائي 90%/.test(jl) && pc5.length === 1 && pc5[0].cap === "حضور المسارات في مارس 2026", tp + "|" + jl + "|" + JSON.stringify(pc5)); 
                const DK = App.admDeck, fd5 = h.deckFix, dk5 = h.decks; delete h.decks; delete h.deckFix; $q('[data-dq="open"][data-a="' + ma + '"]') || ok("زر عرض الإنجازات في صف الشهري", /data-dq="open"/.test(DK.openBtn(ma)), ""); await DK.open(ma, "2026-03-31"); const X5 = DK._X(), sec = (k) => DK._X().S.find((x) => x.k === k), pick = (k) => $q('#dq-list [data-k="' + k + '"]').click(), typ = (v) => { const t = $q('#dq-ed textarea'); t.value = v; t.dispatchEvent(new Event("input", { bubbles: true })); };
                const src5 = [sec("cover"), sec("tracks"), sec("done")].every((x) => x && x.on && x.v) && !sec("fxTarget").on && /التجميل النسائي \| 90/.test(sec("tracks").v); pick("done"); typ("إنجاز <أول> & ثانٍ | نصه" + NL + "إنجاز آخر"); await wait(600); const n5 = DK._list().length, dl5 = App.ui.download; let got5 = null; App.ui.download = (n, b) => { got5 = [n, b]; }; $q('[data-dq="file"]').click(); for (let i = 0; i < 100 && !got5; i++) await wait(50); App.ui.download = dl5;
                const z5 = await window.JSZip.loadAsync(got5[1]), xl = Object.keys(z5.files).filter((x) => /^ppt\/(slides|slideLayouts|slideMasters)\/\w+\.xml$/.test(x)), xs = await Promise.all(xl.map((x) => z5.file(x).async("string"))), badX = xs.filter((x) => new DOMParser().parseFromString(x, "application/xml").querySelector("parsererror")).length, sl = xl.filter((x) => /slides\//.test(x)), j5 = xs.join("");
                let pf5 = null; const fp5 = App.pdfDirect.fromPages; App.pdfDirect.fromPages = async (p, n, o) => { pf5 = [p.length, o.ptW, o.ptH]; }; $q('[data-dq="pdf"]').click(); for (let i = 0; i < 60 && !pf5; i++) await wait(50); App.pdfDirect.fromPages = fp5; await wait(20);
                ok("عرض الإنجازات: ملف PowerPoint بقالب المركز من بيانات الفترة وما عدّلته، وPDF بمقاس الشاشة", src5 && /مارس 2026.*\.pptx$/.test(got5[0]) && n5 >= 6 && sl.length === n5 && !badX && /إنجاز &lt;أول&gt; &amp; ثانٍ/.test(j5) && /المركز السعودي للثقافة والتراث/.test(j5) && /شكراً لكم/.test(j5) && Object.keys(z5.files).some((x) => /media\/image\d\.jpeg/.test(x)) && pf5 && pf5.join() === [n5, 960, 540].join() && !/undefined|NaN/.test(j5), JSON.stringify([src5, got5[0], n5, sl.length, badX, pf5, sec("tracks").v]));
                const cb5 = $q('[data-dq-on="fxTarget"]'); cb5.checked = true; cb5.dispatchEvent(new Event("change", { bubbles: true })); const ag5 = JSON.stringify(DK._list()[1].els), nf5 = DK._list().length; await DK.open("2026-03-02", "2026-03-31"); const keep5 = sec("fxTarget").on && !/إنجاز <أول>/.test(sec("done").v); await DK.open(ma, "2026-03-31");
                ok("عرض الإنجازات: الشريحة الثابتة تبقى لكل الفترات، والتعديل يبقى لفترته وحدها، والمحاور من الشرائح المختارة", nf5 === n5 + 1 && /نبذة عن المشروع/.test(ag5) && keep5 && /إنجاز <أول>/.test(sec("done").v), [n5, nf5, keep5].join("|"));
                const ai5 = [App.ai.generate, App.ai.hasKey]; App.ai.hasKey = () => true; App.ai.generate = async (o) => o.onText("x " + JSON.stringify({ titles: { tracks: "حضور المسارات بلغ 90% في أعلاها", done: "إنجازات بلغت 9876 متدرباً" }, slides: { done: ["عنوان مصوغ | نص مصوغ", "رقم مخترع | درّبنا 9876"] } }) + " y"); $q('[data-dq="ai"]').click(); for (let i = 0; i < 60 && !/صيغت/.test(($q("#dq-note") || {}).textContent || ""); i++) await wait(50); const nt5 = $q("#dq-note").textContent, tr5 = sec("tracks").t, dn5 = sec("done"); [App.ai.generate, App.ai.hasKey] = ai5;
                ok("صياغة العرض بالذكاء: يأخذ العنوان والنص، ويحذف كل سطر أو عنوان فيه رقم ليس في مصدر شريحته", /90%/.test(tr5) && dn5.v === "عنوان مصوغ | نص مصوغ" && dn5.t === dn5.t0 && /حُذف سطران/.test(nt5), [tr5, dn5.t, dn5.v, nt5].join("|")); $q('[data-dq="close"]').click(); [["decks", dk5], ["deckFix", fd5]].forEach(([k, v]) => { if (v === undefined) delete h[k]; else h[k] = v; });
                AR._startAt("PR-F01", "2031-05-01"); AR._state().tables.t1 = []; C.flush(); AR._startAt("AR-F01", "2031-05-01"); C.flush(); /* كي لا يعود التقرير المفتوح إلى الأرشيف بعد مسحه */ ["ar-trk", "ar-drift", "ar-mon", "ar-ppt", "ar-photos"].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); }); SA.remove("2026-03-09"); [["reqs", rq0], ["warnOff", wo0]].forEach(([k, v]) => { if (v === undefined) delete h[k]; else h[k] = v; }); if (rw0 === undefined) delete s.reportWaive; else s.reportWaive = rw0; window.confirm = oc2; clearA(); }
              K.forEach((k) => { if (kp[k] === undefined) delete s[k]; else s[k] = kp[k]; }); [["learnLog", log0], ["issueNo", no0]].forEach(([k, v]) => { if (v === undefined) delete h[k]; else h[k] = v; }); ["ar-doc", "ar-review", "ar-photos"].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); }); clearA(); D._load("2031-05-01"); }
            Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, keepA); const kh = JSON.parse(keepH); [["lessons", "l"], ["rules", "r"], ["rulesNo", "n"], ["closedItems", "c"]].forEach(([k, z]) => { if (kh[z]) h[k] = kh[z]; else delete h[k]; }); window.confirm = oc; }
        { /* معارض المركز: استيراد النماذج من Word، الدرجات والترتيب، المقبولات، المستندات، ودخولها الإنجازات */
          const s0 = App.store.get(), keep = s0.expos, keepA = s0.activities, E = App.expo, oc = window.confirm; s0.expos = []; s0.activities = [];
          const t = (text) => ({ kind: "title", text }), tb = (headers, rows) => ({ kind: "table", headers, rows, widths: headers.map(() => 1 / headers.length) });
          await App.docx.load();
          const file = App.docx.build([t("معرض «معرض تجريبي»"), t("الزاوية الأولى: التطريز"), tb(["م", "الاسم", "الدقة", "التشطيب"], [["", "", "3", "2"], ["1", "أمل تجريبية", "", ""], ["2", "دينا تجريبية", "", ""], ["3", "أمل تجريبية", "", ""]]),
            t("التقييم النهائي"), t("الزاوية الأولى: التطريز"), tb(["م", "الاسم", "عضو أول", "عضو ثان", "المجموع"], [["1", "أمل تجريبية", "", "", ""]]), { kind: "para", text: "اعتماد د.معتمد تجريبي" }, { kind: "para", text: "……… رئيس المركز" },
            t("كشف المقبولين"), tb(["م", "اسم الزاوية", "الاسم رباعي", "رقم الجوال", "عدد الطاولات", "عدد الستاندات"], [["1", "التطريز", "أمل تجريبية", "0590000001", "2", "1"], ["2", "", "رنا تجريبية", "0590000002", "", ""]])]);
          location.hash = "#expos"; await wait(200); window.confirm = () => true;
          await E.importFile(file); await wait(200);
          const x = s0.expos[0], c = x && x.corners[0], v = document.getElementById("view-expos"), q = (s) => v.querySelector(s);
          ok("المعارض: الاستيراد يقرأ الاسم والزاوية ومعاييرها واللجنة والاعتماد", !!c && x.name === "معرض تجريبي" && x.corners.length === 1 && c.criteria.map((k) => k.t + k.w).join() === "الدقة3,التشطيب2" && x.members.join() === "عضو أول,عضو ثان" && x.approver === "د.معتمد تجريبي" && x.approverTitle === "رئيس المركز", JSON.stringify(x).slice(0, 300));
          ok("المعارض: المتقدمات بلا تكرار، والمقبولات بجوالاتهن، وتنبيه لما ينقص", c.people.length === 3 && E.accepted(x).length === 2 && c.people[0].phone === "0590000001" && c.people[0].tables === "2" && /رنا تجريبية/.test(q(".xp-note").textContent) && /مكررة/.test(q(".xp-note").textContent), c.people.map((p) => p.name).join("|"));
          const type = async (el, val) => { el.value = val; el.dispatchEvent(new Event("change", { bubbles: true })); await wait(60); };
          const [p1, p2] = c.people;
          await type(q('[data-xp-m="0"][data-p="' + p1.id + '"]'), "3"); await type(q('[data-xp-m="1"][data-p="' + p1.id + '"]'), "4");
          await type(q('[data-xp-m="0"][data-p="' + p2.id + '"]'), "٥"); await type(q('[data-xp-m="1"][data-p="' + p2.id + '"]'), "4.5"); await type(q('[data-xp-m="0"][data-p="' + c.people[2].id + '"]'), "9");
          ok("المعارض: المجموع والترتيب، وتُرفض الدرجة فوق الحد", E.total(x, p1) === 7 && E.total(x, p2) === 9.5 && q('[data-r="' + p2.id + '"]').textContent === "1" && q('[data-t="' + p1.id + '"]').textContent === "7" && E.total(x, c.people[2]) === null, [E.total(x, p1), E.total(x, p2)].join());
          await type(q("#xp-member"), "عضو أول");
          await type(q('[data-xp-c="0"][data-p="' + p1.id + '"]'), "2"); await type(q('[data-xp-c="1"][data-p="' + p1.id + '"]'), "2");
          ok("المعارض: الإدخال التفصيلي يجمع المعايير في درجة العضو", E.memberTotal(p1, "عضو أول") === 4 && E.total(x, p1) === 8, E.total(x, p1));
          { /* القبول التلقائي حسب الترتيب */
            const who = () => c.people.filter((p) => p.accepted).map((p) => p.name).join("|"), box = (p) => q('[data-xp-ok="' + p.id + '"]');
            ok("المعارض: العدد المطلوب من الكشف، والقبول يتبع الترتيب لا الكشف", c.quota === "2" && who() === "أمل تجريبية|دينا تجريبية" && box(p2).checked && !box(c.people[2]).checked, c.quota + " " + who());
            await type(q('[data-xp-k="quota"]'), "1"); const one = who();
            box(p1).checked = true; box(p1).dispatchEvent(new Event("change", { bubbles: true })); await wait(80); const pinned = who();
            q('[data-xp="unpin"]').click(); await wait(80);
            const tie = { quota: "1", people: [{ id: "a", scores: { "عضو أول": { t: "4" } } }, { id: "b", scores: { "عضو أول": { t: "4" } } }, { id: "d", scores: {} }] }, r = E.applyQuota(x, tie);
            ok("المعارض: تعديلك اليدوي يبقى ويمكن إلغاؤه، والتعادل عند الحد يقبل الاثنتين", one === "دينا تجريبية" && pinned === "أمل تجريبية" && who() === "دينا تجريبية" && r.count === 2 && tie.people[0].accepted && tie.people[1].accepted && !tie.people[2].accepted, [one, pinned, who(), r.count].join(" / "));
            await type(q('[data-xp-k="quota"]'), "2"); }
          const res = E.blocks("result"), acc = E.blocks("accepted"), frm = E.blocks("forms"), att = E.blocks("attend");
          ok("المعارض: المستندات الأربعة", res.find((b) => b.kind === "table").headers.join() === "م,الاسم,عضو أول,عضو ثان,المجموع" && res.some((b) => b.kind === "signature") && acc.find((b) => b.kind === "table").rows.length === 2 && frm.some((b) => /عضو أول/.test(b.text || "")) && att.find((b) => b.kind === "table").rows.length === 3, "");
          { /* معايير خاصة بالمعرض: تعديلها وتطبيقها على كل الزوايا دون ضياع الدرجات */
            const before = E.total(x, p1);
            q('[data-xp="crit"]').click(); await wait(100);
            const opened = q("#xp-crit").open;
            await type(q('[data-xp-k="criteria"]'), "الابتكار | 4\nالعرض | 3\nالالتزام | 3");
            const form = E.blocks("forms").find((b) => b.kind === "table").headers.join();
            q('[data-xp="add-corner"]').click(); await wait(100);
            const copied = x.corners[1].criteria.map((k) => k.t).join();
            x.corners[1].criteria = [{ t: "قديم", w: 5 }]; q('[data-xp="corner"][data-id="' + c.id + '"]').click(); await wait(100);
            q('[data-xp="crit-all"]').click(); await wait(100);
            ok("المعارض: معايير خاصة بالمعرض تظهر في الاستمارة وتُطبَّق على كل الزوايا ولا تضيع الدرجات", opened && /الابتكار \(4\),العرض \(3\),الالتزام \(3\)/.test(form) && copied === "الابتكار,العرض,الالتزام" && x.corners[1].criteria.length === 3 && E.total(x, p1) === before && q("#xp-crit").open, [form, copied, E.total(x, p1), before].join(" / "));
            x.corners.splice(1, 1); E._state.crit = false; E.render(); }
          { /* مبيعات المشاركات */
            const who = E.sellers(x).map((y) => y.p), cell = (p, k) => q('[data-xp-s="' + k + '"][data-p="' + p.id + '"]');
            await type(cell(who[0], "amount"), "١٥٠"); await type(cell(who[0], "pieces"), "6"); await type(cell(who[1], "amount"), "50"); await type(cell(who[1], "orders"), "2");
            const t = E.salesOf(E.sellers(x).map((y) => y.p)), rep = E.blocks("sales").filter((b) => b.kind === "table");
            ok("المعارض: مبيعات كل مشاركة ومجموعها وتقريرها", t.amount === 200 && t.pieces === 6 && t.orders === 2 && t.entered === 2 && rep.length === 2 && rep[1].rows.length === 2 && /الإجمالي 200 شيكلاً/.test(q("#xp-sales-sum").textContent), JSON.stringify(t)); }
          s0.expos[0].date = "2026-10-05"; E.toActivity(x); E.toActivity(x);
          ok("المعارض: يدخل الأنشطة الخارجية مرة واحدة", s0.activities.length === 1 && s0.activities[0].type === "معرض" && s0.activities[0].people === "2" && /مبيعات 200 شيكلاً/.test(s0.activities[0].results), JSON.stringify(s0.activities));
          { const km = s0.expoMsgs; x.place = "قاعة المركز"; E.render(); const r = E.replies(x), okm = r.find((y) => y.kind === "ok"), ta = q('[data-xp-msg="no"]'); ta.value = "نعتذر {الاسم}"; ta.dispatchEvent(new Event("change", { bubbles: true })); await wait(60);
            ok("المعارض: رسائل القبول والاعتذار", r.filter((y) => y.kind === "ok").length === E.accepted(x).length && okm.text.includes(okm.p.name) && okm.text.includes("قاعة المركز") && okm.text.includes("05/10/2026") && !/[{}]/.test(okm.text) && s0.expoMsgs.no === "نعتذر {الاسم}" && !!q('[data-xp="msg-xl"]'), okm.text); s0.expoMsgs = km;
            { const mk = (n, t, a, ph) => ({ id: "z" + n, name: "متقدمة " + n, phone: ph, accepted: a, scores: { "ع": { t } } }), ev = { id: "zz", name: "ت", date: "2026-10-05", place: "ق", members: ["ع"], corners: [{ id: "k1", name: "ي أولى", criteria: [{ t: "م", w: 10 }], people: [mk(1, "2", false, "0590000001"), mk(2, "9", true, "0590000002")] }, { id: "k2", name: "أ ثانية", criteria: [{ t: "م", w: 10 }], people: [mk(3, "8", true, "0590000003"), mk(4, "8", true, "12")] }] };
              let blob = null; const od = App.ui.download; App.ui.download = (n, b) => { blob = b; }; await E.repliesExcel(ev); App.ui.download = od; const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await blob.arrayBuffer()); const rows = []; wb.worksheets[0].eachRow((r) => rows.push([1, 2, 3, 5].map((i) => r.getCell(i).value).join("/")));
              ok("المعارض: Excel الرسائل بعمود الزاوية ومرتب حسبها", rows.join("|") === "م/اسم الزاوية/الاسم/نوع الرسالة|1/ي أولى/متقدمة 2/قبول|2/ي أولى/متقدمة 1/اعتذار|3/أ ثانية/متقدمة 3/قبول" && [...document.querySelectorAll("#xp-msgs tbody tr")].every((r, i) => r.cells[0].textContent === String(i + 1)) && !!q("#xp-msgs tbody tr"), rows.join("|")); }
            { /* تأكيد الحضور والاحتياط وعلامة أُرسلت */
              const mk = (n, t, ph) => ({ id: "w" + n, name: "مرشحة " + n, phone: ph || "059000010" + n, scores: { "ع": { t } } }), cc = { id: "wk", name: "زاوية متابعة", quota: "2", criteria: [{ t: "م", w: 10 }], people: [mk(1, "9"), mk(2, "8"), mk(3, "7"), mk(4, "6"), mk(5, "5", "12")] };
              const ev = { id: "wz", name: "متابعة", date: "2026-10-05", place: "ق", members: ["ع"], corners: [cc] }, P = cc.people, open0 = E._state.open, names = () => E.accepted(ev).map((y) => y.p.id).join(); s0.expos.push(ev); E._state.open = "wz"; E._state.view = ""; E.render();
              const set = async (sel, v) => { const el = q(sel); if (el.type === "checkbox") el.checked = v; else el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); await wait(60); };
              await set('[data-xp-sent="ok"][data-p="w1"]', true); await set("#xp-view", "unsent"); const un = E.shown(ev).map((y) => y.p.id).join();
              q('[data-xp="sent-all"]').click(); await wait(60);
              ok("المعارض: علامة «أُرسلت» بتاريخها، والمعروض «لم تُرسل» وحده، ومن بلا جوال صالح لا تُعلَّم", /^\d{4}-\d\d-\d\d$/.test(P[0].sent.ok) && un === "w2,w3,w4,w5" && !!P[1].sent.ok && !!P[2].sent.no && !P[4].sent && E.shown(ev).map((y) => y.p.id).join() === "w5", un);
              await set("#xp-view", ""); await set('[data-xp-reply="w1"]', "yes"); const a0 = names(); await set('[data-xp-reply="w2"]', "no"); const a1 = names(), r0 = E.confirmRows(ev)[0], sug = [...document.querySelectorAll('#xp-conf [data-xp="sub"]')].map((y) => y.dataset.p).join();
              ok("المعارض: المعتذرة تخرج من المقبولات ويُقترح الاحتياط بالترتيب دون قبول تلقائي", a0 === "w1,w2" && a1 === "w1" && sug === "w3,w4,w5" && r0.yes === 1 && r0.no === 1 && r0.open === 1 && /أُرسل لها اعتذار/.test(q("#xp-conf .xp-res").textContent), [a0, a1, sug, JSON.stringify(r0)].join(" / "));
              q('#xp-conf [data-xp="sub"][data-p="w3"]').click(); await wait(60); const a2 = names(), rep = E.replies(ev).find((y) => y.p.id === "w3"), cb = E.blocks("confirm").filter((b) => b.kind === "table");
              ok("المعارض: البديلة تُقبل وتحتاج رسالة قبول جديدة ولا يخرج غيرها", a2 === "w1,w3" && rep.kind === "ok" && !rep.sent && !E.vacancies(cc).length && !q('#xp-conf [data-xp="sub"]') && /بديلة عن مرشحة 2/.test(cb[1].rows[2][2]) && cb[0].rows[0].join() === "زاوية متابعة,3,2,1,1,0,1,0", a2 + " " + cb[0].rows[0].join());
              let blob = null; const od = App.ui.download; App.ui.download = (n, b) => { blob = b; }; await E.repliesExcel(ev); App.ui.download = od; const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await blob.arrayBuffer()); const nm = []; wb.worksheets[0].eachRow((r) => nm.push(r.getCell(3).value));
              await set('[data-xp-ok="w3"]', false); ok("المعارض: لا رسالة قبول للمعتذرة، وإلغاء البديلة يعيد المكان شاغراً", nm.join() === "الاسم,مرشحة 1,مرشحة 3,مرشحة 4" && names() === "w1" && E.vacancies(cc).length === 1 && E.reserve(ev, cc)[0].id === "w4", nm.join());
              s0.expos.splice(s0.expos.indexOf(ev), 1); E._state.open = open0; E.render(); }
            const n0 = s0.expos.length, y = E.clone(x), had = x.corners[0].people.length; y.corners[0].criteria[0].t = "معدّل";
            ok("المعارض: النسخ يحمل الزوايا والمعايير واللجنة دون متقدمات", s0.expos.length === n0 + 1 && y.id !== x.id && !y.date && y.corners.length === x.corners.length && y.members.join() === x.members.join() && y.corners.every((c) => !c.people.length) && had > 0 && x.corners[0].criteria[0].t !== "معدّل"); }
          window.confirm = oc; E._state.open = ""; E._state.member = ""; s0.expos = keep || []; s0.activities = keepA || []; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { /* الزيارات الميدانية: من الخريجين، استيراد الكشف، التخطيط، تسجيل الزيارة، المستندات والإنجازات */
          const s0 = App.store.get(), keep = { v: s0.visits, c: s0.certCache, r: s0.roster }, V = App.visits, oc = window.confirm; window.confirm = () => true; s0.visits = [];
          s0.certCache = { at: null, delivered: {}, rows: [{ id: "a", no: "1", student: "خريج تجريبي أول", track: "التطريز", stage: "1", status: "سارية" }, { id: "b", no: "2", student: "خريج تجريبي ثان \u200f900000002", track: "الحلاقة", stage: "2", status: "سارية" }] };
          s0.roster = [{ id: "r1", values: { "اسم_الطالب": "خريج تجريبي أول", "الجوال_1": "0590000011" } }, { id: "r2", values: { "اسم_الطالب": "اسم مختلف في الكشف", "رقم_الهوية": "900000002", "الجوال_1": "0590000022" } }];
          location.hash = "#visits"; await wait(200); V._state.open = ""; V.render();
          const v = document.getElementById("view-visits"), q = (x) => v.querySelector(x);
          q('[data-vs="add-grads"]').click(); await wait(100); q('[data-vs="add-grads"]').click(); await wait(100);
          ok("الزيارات: إضافة الخريجين مرة واحدة بجوالاتهم من كشف الطلبة", s0.visits.length === 2 && s0.visits.find((p) => p.track === "التطريز").phone1 === "0590000011" && s0.visits.find((p) => p.track === "الحلاقة").phone1 === "0590000022" && s0.visits.find((p) => p.track === "الحلاقة").name === "خريج تجريبي ثان", JSON.stringify(s0.visits.map((p) => [p.name, p.phone1])));
          await App.docx.load();
          const file = App.docx.build([{ kind: "table", headers: ["م", "اسم المسار", "الاسم رباعي", "رقم الجوال 1", "رقم الجوال 2", "العنوان بالتفصيل"], widths: [0.1, 0.18, 0.18, 0.18, 0.18, 0.18], rows: [["1", "التطريز", "خريج تجريبي أول", "0599999999", "0560000001", "دير البلح - شارع تجريبي"], ["2", "", "خريج تجريبي ثالث", "0590000033", "", "خانيونس"], ["3", "", "", "", "", ""]] }]);
          await V.importFile(file); await wait(150);
          const p1 = s0.visits.find((p) => p.name === "خريج تجريبي أول");
          ok("الزيارات: استيراد الكشف يكمل الفارغ ولا يستبدل ويضيف الجديد", s0.visits.length === 3 && p1.phone1 === "0590000011" && p1.phone2 === "0560000001" && /دير البلح/.test(p1.address) && s0.visits.some((p) => p.name === "خريج تجريبي ثالث" && p.track === "التطريز"), JSON.stringify(s0.visits.map((p) => [p.name, p.track])));
          const pick = q('[data-vs-pick="' + p1.id + '"]'); pick.checked = true; pick.dispatchEvent(new Event("change", { bubbles: true })); await wait(80);
          const d = q("#vs-date"); d.value = "2020-01-05"; d.dispatchEvent(new Event("change", { bubbles: true }));
          q('[data-vs="plan"]').click(); await wait(80);
          ok("الزيارات: تحديد الموعد للمعلَّمين، والمتأخر يظهر", p1.plan === "2020-01-05" && V.statusOf(p1) === "late" && V.summary(s0.visits).late === 1 && /فات موعدها/.test(q("#vs-list").textContent), V.statusOf(p1));
          q('[data-vs="open"][data-id="' + p1.id + '"]').click(); await wait(100);
          q("#vs-v-date").value = "2026-10-06"; q("#vs-v-work").value = "مشروع خاص"; q('[data-vs-need="تمويل"]').checked = true; q('[data-vs="visit"]').click(); await wait(100);
          const s = V.summary(s0.visits);
          ok("الزيارات: تسجيل الزيارة ينهي الموعد ويحسب نسبة العمل والاحتياج", p1.log.length === 1 && !p1.plan && V.statusOf(p1) === "done" && s.done === 1 && s.rate === 100 && s.needs["تمويل"] === 1, JSON.stringify(s));
          const sh = V.sheetBlocks(s0.visits, "2026-10-06", "فريق").find((b) => b.kind === "table"), rp = JSON.stringify(V.reportBlocks(s0.visits, "", ""));
          ok("الزيارات: كشف الفريق بأعمدته، والتقرير أعداد بلا أسماء", sh.headers.length === 8 && sh.rows.length === 3 && !/خريج تجريبي/.test(rp) && /نسبة العمل/.test(rp), sh.headers.join());
          const out = {}; const n = App.activities.intoReport("PR-F02", "2026-10-01", "2026-10-10", out);
          ok("الزيارات: تدخل تقرير الإنجاز لفترتها مرة واحدة", n >= 1 && V.intoReport("PR-F02", "2026-10-01", "2026-10-10", out) === 0 && /الزيارات الميدانية للخريجين: 1 زيارة/.test(out.fields["1:النتائج والمستفيدون والمناطق"]), JSON.stringify(out));
          { /* المتابعة بعد 3 و6 أشهر */
            const ago = (m) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - m); d.setDate(1); return d.toISOString().slice(0, 10); };
            const done = (date, work) => ({ id: "x" + date, date, result: "تمت الزيارة", work, needs: [] });
            const a = { id: "m3", log: [done(ago(4), "مشروع خاص")] }, b = { id: "m6", log: [done(ago(7), "مشروع خاص"), done(ago(4), "يعمل لدى جهة")] }, c2 = { id: "new", log: [done(App.ui.todayISO(), "لا يعمل")] };
            const f = V.followStats([a, b, c2]);
            ok("الزيارات: المتابعة المستحقة بعد 3 و6 أشهر ونسبة الاستمرار", (V.dueNow(a) || {}).m === 3 && (V.dueNow(b) || {}).m === 6 && !V.dueNow(c2) && f[0].done === 1 && f[0].rate === 100 && f[0].due === 1 && f[1].due === 1, JSON.stringify(f));
            const keep2 = s0.visits; s0.visits = [Object.assign({ name: "متابعة تجريبية", track: "التطريز", phone1: "", phone2: "", address: "" }, a)];
            V.render(); const sel = q('[data-vs-f="status"]'); sel.value = "f3"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(80);
            ok("الزيارات: تصفية المتابعة المستحقة، وتنبيهها في لوحة المنسق", /متابعة تجريبية/.test(q("#vs-list").textContent) && V.alerts().length === 1 && /بعد 3 أشهر/.test(V.alerts()[0].title), JSON.stringify(V.alerts()));
            V._state.status = ""; s0.visits = keep2; V.render(); }
          { /* إكمال الجوالات من Excel برقم الهوية، وتنسيق خانات البطاقة */
            const keep3 = s0.visits, kc = s0.certCache; s0.certCache = { rows: [{ id: "a", no: "1", student: "رقم تجريبي أول 900000011", track: "الحلاقة", stage: "1" }] };
            s0.visits = [{ id: "n1", name: "رقم تجريبي أول", track: "الحلاقة", stage: "1", phone1: "", log: [] }, { id: "n2", name: "رقم تجريبي ثان", track: "الحلاقة", phone1: "599000012", log: [] }, { id: "n3", name: "رقم تجريبي ثالث", track: "الحلاقة", phone1: "0590000013", log: [] }, { id: "n4", name: "غير موجود", track: "الحلاقة", phone1: "", log: [] }];
            const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("كل المسارات"); ws.addRow(["الاسم", "رقم الهوية", "رقم الجوال", "المسار", "المرحلة"]); ws.addRow(["اسم بصيغة أخرى", "900000011", "00970590000011", "الحلاقة", "المرحلة الأولى"]); ws.addRow(["رقم تجريبي ثالث", "900000013", "0591111111", "الحلاقة", "المرحلة الأولى"]);
            await V.importPhones(new File([await wb.xlsx.writeBuffer()], "sms.xlsx")); await wait(100);
            ok("الزيارات: إكمال الجوالات من Excel بالهوية دون استبدال الصحيح", s0.visits.map((p) => p.phone1).join("|") === "0590000011|0599000012|0590000013|" && s0.visits.length === 4 && !!q("#vs-phones"), JSON.stringify(s0.visits.map((p) => p.phone1)));
            V._state.open = "n1"; V.render(); await wait(60);
            const g = [...v.querySelectorAll("#vs-profile .xa-grid .field")].map((f) => { const c = f.querySelector("input,select"), a = c.getBoundingClientRect(), b = f.getBoundingClientRect(); return [Math.round(a.width - b.width), Math.round(a.height), getComputedStyle(c).borderTopStyle]; });
            ok("الزيارات: خانات البطاقة بعرض واحد وتنسيق واحد", g.length === 13 + App.visitsMore._survey().length && g.every((x) => Math.abs(x[0]) <= 1 && x[1] >= 38 && x[2] === "solid"), JSON.stringify(g));
            V._state.open = ""; s0.visits = keep3; s0.certCache = kc; V.render(); }
          { /* العناوين والعيّنة والجولات وشاشة اليوم */
            const keep4 = s0.visits, km = s0.visitMsg, X = V._state, td = App.ui.todayISO(), fire = (el, val) => { if (el.type === "checkbox") el.checked = val; else el.value = val; el.dispatchEvent(new Event("change", { bubbles: true })); };
            const mk = (i, track, extra) => Object.assign({ id: "t" + i, name: "عينة تجريبية رقم " + "أبتثجحخدذرزسشصضطظ"[i], track, stage: "1", phone1: "05900001" + String(10 + i), phone2: "", address: "", log: [] }, extra);
            s0.visits = Array.from({ length: 12 }, (x, i) => mk(i, i < 8 ? "الحلاقة" : "التطريز")); s0.visits[1].phone1 = s0.visits[0].phone1;
            const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("أ"), w2 = wb.addWorksheet("ب"); ws.addRow(["الاسم", "رقم الهوية", "الجوال 2", "المحافظة", "التجمع السكاني", "العنوان الحالي", "عنوان أول جلسة"]);
            s0.visits.slice(0, 11).forEach((p, i) => ws.addRow([p.name, "9000001" + String(10 + i), i ? "-" : "0560000099", i % 2 ? "غزة" : "الوسطى", i % 2 ? "الرمال" : "دير البلح", i === 2 ? "" : "شارع " + i, "قاعة المركز"]));
            w2.addRow(["الاسم", "رقم الهوية", "العنوان الحالي"]); w2.addRow([s0.visits[2].name, "900000112", "شارع مكمَّل"]);
            await V.importPhones([new File([await wb.xlsx.writeBuffer()], "a.xlsx")]); await wait(80);
            const a0 = s0.visits[0], a2 = s0.visits[2];
            ok("الزيارات: إكمال العنوان والجوال الثاني من Excel", a0.phone2 === "0560000099" && s0.visits[1].phone2 === "" && V.place(a0) === "الوسطى - دير البلح - شارع 0" && a2.address === "شارع مكمَّل" && !s0.visits[11].gov, JSON.stringify([a0, a2]));
            X.sel.clear(); X.keep = false; X.q = X.track = X.stage = X.gov = ""; X.open = ""; V.render();
            const count = async (s) => { fire(q('[data-vs-f="status"]'), s); await wait(40); return v.querySelectorAll("#vs-list tbody tr").length; };
            const c = [await count("shared"), await count("noaddr"), await count("badphone")]; await count("");
            ok("الزيارات: تصفية الأرقام المشتركة وبلا عنوان", c.join() === "2,1,0", c.join());
            const sm = V.sample(s0.visits, 6, false);
            ok("الزيارات: العيّنة بنسبة المسارات دون تكرار", sm.length === 6 && new Set(sm).size === 6 && sm.filter((p) => p.track === "الحلاقة").length === 4 && V.sample(s0.visits, 99, true).length === 11, sm.length);
            fire(q('[data-vs-s="n"]'), "11"); q('[data-vs="sample"]').click(); await wait(80);
            fire(q('[data-vs-s="start"]'), "2099-01-01"); fire(q('[data-vs-s="per"]'), "4"); fire(q('[data-vs-s="off"]'), "56"); q('[data-vs="tour"]').click(); await wait(80);
            const T = V.tours();
            ok("الزيارات: الجولات متجاورة ولا تقع في العطلة ولا تزيد عن العدد", T.length === 4 && T.map((t) => t.date).join() === "2099-01-01,2099-01-04,2099-01-05,2099-01-06" && T.every((t) => t.people.length <= 4) && T.reduce((n, t) => n + t.people.length, 0) === 11 && T.every((t) => t.people.every((p) => p.gov === t.people[0].gov)), JSON.stringify(T.map((t) => [t.date, t.people.length, t.places])));
            ok("الزيارات: كشف لكل يوم في مستند واحد", V.tourBlocks(T).filter((b) => b.kind === "table").length === 4 && V.tourBlocks(T).filter((b) => b.kind === "pagebreak").length === 3);
            ok("الزيارات: رسالة الموعد بالاسم والتاريخ", V.message(a0, "2099-01-01").includes(a0.name) && V.message(a0, "2099-01-01").includes("01/01/2099") && !/[{}]/.test(V.message(a0, "2099-01-01")), V.message(a0, "2099-01-01"));
            a0.plan = td; V.render(); q('[data-vs="day"][data-d="' + td + '"]').click(); await wait(80);
            const card = q('.vs-visit[data-id="t0"]'), wa = card && card.querySelector('a[href^="https://wa.me/970"]'); card.open = true; card.querySelector('[data-vs-d="work"]').value = "مشروع خاص"; card.querySelector('.vs-needs input[value="تسويق"]').checked = true; card.querySelector('[data-vs="day-save"]').click(); await wait(80);
            ok("الزيارات: شاشة اليوم تتصل وتحفظ النتيجة", !!wa && a0.log.length === 1 && a0.log[0].date === td && a0.log[0].needs[0] === "تسويق" && !a0.plan && /بقي 0/.test(q(".vs-day").textContent), JSON.stringify(a0.log));
            { /* مولّد خطة الجولات */
              const ks = s0.staffDays, sh = (n) => { const d = new Date(td + "T12:00:00"); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
              const O = { start: "2099-01-04", per: 3, off: "56", teams: "فريق أ، فريق ب", late: true, due: true, none: true, called: false }, at = (i, gov, area, x) => mk(i, "الحلاقة", Object.assign({ gov, area }, x)), done = (n) => [{ id: "l", date: sh(-n), result: "تمت الزيارة" }];
              X.day = ""; X.sel.clear(); X.keep = false; X.status = "";
              s0.visits = [at(0, "غزة", "الرمال"), at(1, "غزة", "الرمال"), at(2, "غزة", "الشجاعية"), at(3, "غزة", "الشجاعية"), at(4, "الوسطى", "دير البلح"), at(5, "الوسطى", "دير البلح", { plan: sh(-3) }), at(6, "الوسطى", "النصيرات", { log: done(95) }), at(7, "غزة", "الرمال", { log: done(10) }), at(8, "", ""), at(9, "غزة", "الرمال", { log: [{ id: "r", date: sh(-5), result: "اعتذر" }] }), at(10, "غزة", "الرمال", { plan: "2099-01-04", team: "فريق أ" })];
              s0.staffDays = [{ id: "2099-01-05", names: [], marks: {}, holiday: true }];
              const before = JSON.stringify(s0.visits), P = V.makePlan(s0.visits, Object.assign({ days: 3 }, O)), ids = P.groups.flatMap((g) => g.ids), gov = (id) => s0.visits.find((p) => p.id === id).gov;
              ok("مولّد الجولات: يختار المستحقين فقط ولا يحفظ شيئاً قبل الاعتماد", ids.slice().sort().join() === "t0,t1,t2,t3,t4,t5,t6" && P.noAddr === 1 && P.refused === 1 && P.left === 0 && JSON.stringify(s0.visits) === before, JSON.stringify(P));
              ok("مولّد الجولات: محافظة واحدة للفريق في اليوم، والمستعجل أولاً، ويتخطى العطل والأيام المحجوزة", P.groups.every((g) => new Set(g.ids.map(gov)).size === 1 && g.ids.length <= 3) && P.groups[0].ids[0] === "t5" && P.groups[0].date === "2099-01-04" && P.groups[0].team === "فريق ب" && !P.groups.some((g) => g.date === "2099-01-05") && P.holidays.join() === "2099-01-05" && new Set(P.groups.map((g) => g.date + g.team)).size === P.groups.length, JSON.stringify(P.groups));
              const N = V.makePlan(s0.visits, Object.assign({}, O, { days: 1, per: 2 })); ok("مولّد الجولات: عند ضيق الأيام يقدّم الأولى ويذكر الباقي", N.groups.length === 1 && N.groups[0].ids.slice().sort().join() === "t5,t6" && N.left === 5 && N.more === 2, JSON.stringify(N));
              const big = Array.from({ length: 480 }, (x, i) => ({ id: "b" + i, name: "ن" + i, gov: ["غزة", "الوسطى", "خان يونس"][i % 3], area: "م" + (i % 17), log: [], plan: i % 40 ? "" : sh(-2) })), t0 = performance.now(), Q = V.makePlan(big, Object.assign({}, O, { days: 6, per: 8 })), qi = new Set(Q.groups.flatMap((g) => g.ids)), gv = (id) => big[+id.slice(1)].gov;
              ok("مولّد الجولات: قائمة كبيرة بلا خلط محافظات ولا تكرار ولا ترك مستعجل", performance.now() - t0 < 2000 && Q.groups.length === 11 && qi.size === Q.total && Q.total === 88 && Q.total + Q.left === 480 && Q.groups.every((g) => new Set(g.ids.map(gv)).size === 1) && big.filter((p) => p.plan).every((p) => qi.has(p.id)), [Q.groups.length, Q.total, Q.left, Math.round(performance.now() - t0)].join());
              V.render(); fire(q('[data-vs-s="gStart"]'), "2099-01-04"); fire(q('[data-vs-s="gDays"]'), "3"); fire(q('[data-vs-s="gPer"]'), "3"); fire(q('[data-vs-s="gTeams"]'), "فريق أ، فريق ب"); q('[data-vs="gen"]').click(); await wait(60);
              const shown = v.querySelectorAll("#vs-draft .vs-g").length, notes = q("#vs-draft ul").textContent; q('[data-vs="g-out"][data-id="t0"]').click(); await wait(40); fire(q('[data-vs-g="date"][data-i="0"]'), "2099-01-08"); await wait(40);
              const un = JSON.stringify(s0.visits) === before; q('[data-vs="g-ok"]').click(); await wait(60); const TT = V.tours(), pl = (i) => s0.visits[i].plan;
              ok("مولّد الجولات: المراجعة ثم الاعتماد من الشاشة", shown === P.groups.length && /بلا عنوان/.test(notes) && un && !pl(0) && pl(5) === "2099-01-08" && s0.visits[5].team === "فريق ب" && pl(10) === "2099-01-04" && !pl(8) && !X.draft && TT.length === shown + 1, JSON.stringify(TT.map((t) => [t.date, t.team, t.people.length])));
              const B = V.planBlocks(TT), tb = B.find((x) => x.kind === "table"); ok("مولّد الجولات: جدول الخطة أعداد ومناطق بلا أسماء", tb.rows.length === TT.length + 1 && tb.rows[tb.rows.length - 1][6] === "7" && !JSON.stringify(B).includes("عينة تجريبية"), JSON.stringify(tb.rows));
              s0.visits[1].plan = s0.visits[2].plan = "2099-02-01"; s0.visits[1].team = "فريق أ"; s0.visits[2].team = "فريق ب"; V.render(); const oc = window.confirm; window.confirm = () => true; q('[data-vs="untour"][data-d="2099-02-01"][data-t="فريق أ"]').click(); window.confirm = oc; q('[data-vs="day"][data-d="2099-02-01"][data-t="فريق ب"]').click(); await wait(40);
              ok("الجولات: لكل فريق كشفه وإلغاؤه وشاشته في اليوم نفسه", !pl(1) && pl(2) === "2099-02-01" && v.querySelectorAll(".vs-visit").length === 1 && !!q('.vs-visit[data-id="t2"]'), pl(1) + "|" + pl(2));
              s0.staffDays = ks; X.dayTeam = ""; X.gStart = X.gTeams = ""; X.gDays = 5; X.gPer = 8; X.draft = null; X.tourOpen = false; }
            X.day = ""; X.status = ""; X.sel.clear(); X.keep = false; X.start = ""; X.per = 8; X.off = "5"; X.n = 60; s0.visits = keep4; s0.visitMsg = km; V.render(); }
          { /* الأسئلة والاحتياجات والاتصال ونتائج Word وملف الخريج ولوحة الأثر */
            const M = App.visitsMore, X = V._state, td = App.ui.todayISO(), k5 = { v: s0.visits, q: s0.visitSurvey, c: s0.certCache, e: s0.expos, st: s0.stories }, W = "مشروع خاص";
            const tab = async (k) => { q('[data-vm="tab"][data-k="' + k + '"]').click(); await wait(60); };
            const mk = (i, name, log) => ({ id: "m" + i, name, track: i < 4 ? "الحلاقة" : "التطريز", stage: i < 4 ? "1" : "2", phone1: "059000020" + i, phone2: "", address: "", log: log || [] });
            s0.visitSurvey = undefined; s0.visits = [mk(1, "ملف تجريبي أول"), mk(2, "ملف تجريبي ثان"), mk(3, "ملف تجريبي ثالث"), mk(4, "ملف تجريبي رابع"), mk(5, "ملف تجريبي خامس")]; X.open = ""; V.render(); await tab("survey");
            q("#vm-survey").value = "الرضا | ممتاز، جيد\nعدد الزبائن | رقم\nاقتراح\nالرضا | مكرر"; q('[data-vm="survey"]').click(); await wait(60);
            ok("الزيارات: أسئلة يعدّلها المستخدم وتُحفظ مزامنةً", s0.visitSurvey.map((x) => x.type).join() === "choice,number,text" && s0.visitSurvey[0].o.join() === "ممتاز,جيد", JSON.stringify(s0.visitSurvey));
            await tab(""); const [a, b, c, d2, e5] = s0.visits;
            q('[data-vs="open"][data-id="m1"]').click(); await wait(60);
            const kind = q("#vs-v-kind"); kind.value = "call"; kind.dispatchEvent(new Event("change", { bubbles: true })); q("#vs-v-work").value = W; q("#vs-v-income").value = "900"; q('[data-vs-q="الرضا"]').value = "ممتاز"; q('[data-vs-q="عدد الزبائن"]').value = "١٠"; q('[data-vs-need="تمويل"]').checked = true; q('[data-vs="visit"]').click(); await wait(60);
            ok("الزيارات: الاتصال يُحسب متابعة لا زيارة ميدانية", a.log[0].kind === "call" && a.log[0].result === "تم الاتصال" && a.log[0].ans["الرضا"] === "ممتاز" && V.statusOf(a) === "called" && V.summary(s0.visits).done === 0 && V.summary(s0.visits).called === 1 && V.summary(s0.visits).working === 1 && V.followUps(a).length === 2, JSON.stringify(a.log));
            X.open = ""; X.sel = new Set(["m2"]); V.render(); q('[data-vs="calls"]').click(); await wait(60);
            const cc = q('.vs-visit[data-id="m2"]'); cc.open = true; const kinds = [...cc.querySelector('[data-vs-d="result"]').options].map((o) => o.value); cc.querySelector('[data-vs-d="result"]').value = "لم يرد"; cc.querySelector('[data-vs="day-save"]').click(); await wait(60);
            ok("الزيارات: قائمة المتابعة الهاتفية بنتائجها", kinds.includes("الرقم خاطئ") && b.log[0].kind === "call" && b.log[0].result === "لم يرد" && V.statusOf(b) === "none" && /بقي 0/.test(q(".vs-day").textContent), JSON.stringify(b.log)); q('[data-vs="day-close"]').click(); X.sel.clear();
            await tab("needs"); const sel = q('[data-vm-c="status"][data-id="m1"]'); sel.value = "done"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(60);
            const shut = M.cases()[0].status; a.cases["تمويل"].at = "2026-01-01"; const again = M.cases()[0].status; M.setCase("m1", "تمويل", { status: "referred", owner: "فريق المتابعة" });
            a.log[0].date = "2026-01-05"; ok("الزيارات: الاحتياج له حالة ومسؤول ويُفتح ثانية إن تكرر", shut === "done" && again === "open" && M.cases()[0].status === "referred" && M.cases()[0].owner === "فريق المتابعة" && M.caseTable().rows[3].join() === "تمويل,0,1,0,0,1", JSON.stringify(M.cases().map((x) => [x.need, x.status])));
            await tab(""); b.log = []; const res = [[b, "تمت الزيارة، لديها مشروع خاص، الدخل 1,200 شيكل، تحتاج تسويق"], [c, "لم يوجد"], [d2, "كلام آخر"], [{ name: "غير مسجل تجريبي", track: "الحلاقة" }, "تمت الزيارة"]];
            await App.docx.load(); const sheet = V.sheetBlocks([b, c, d2], "2026-10-04", "فريق أ", false), tbl = sheet.find((x) => x.kind === "table"); tbl.rows = res.map(([p, t], i) => [String(i + 1), p.track, p.name, "", "", "", t, ""]);
            const made = App.docx.build(sheet), blob = made instanceof Blob ? made : await made; await M.importResults([new File([blob], "r.docx")]); await wait(60);
            const bad = [...v.querySelectorAll("#vm-preview tbody tr")].map((r) => /غير موجود/.test(r.textContent)).join(), s3 = q('[data-vm-p="result"][data-i="2"]'); s3.value = "اعتذر"; s3.dispatchEvent(new Event("change", { bubbles: true })); await wait(60);
            const before = c.log.length; q('[data-vm="p-save"]').click(); await wait(60);
            ok("الزيارات: نتائج الكشف المعبّأ تُراجع ثم تُحفظ", bad === "false,false,false,true" && before === 0 && b.log[0].date === "2026-10-04" && b.log[0].by === "فريق أ" && b.log[0].work === W && b.log[0].income === "1200" && b.log[0].needs.join() === "تسويق" && c.log[0].result === "لم يوجد" && d2.log[0].result === "اعتذر", JSON.stringify([b.log, c.log, d2.log]));
            await M.importResults([new File([blob], "r.docx")]); await wait(60); ok("الزيارات: استيراد الكشف نفسه ثانية لا يكرر", /تُحفظ 0 نتيجة/.test(q("#vm-preview").textContent), q("#vm-preview").textContent.slice(0, 200)); q('[data-vm="p-cancel"]').click();
            ok("الزيارات: فهم النص المكتوب", ["لا يوجد عمل", "المشروع متوقف", "رفض الزيارة", "مؤجلة", "يحتاج تمويل"].map((t) => { const r = M.parseResult(t); return r.result + "/" + r.work; }).join("|") === "تمت الزيارة/لا يعمل|تمت الزيارة/مشروع متوقف|اعتذر/|مؤجلة/|/", ["لا يوجد عمل", "المشروع متوقف", "رفض الزيارة", "مؤجلة", "يحتاج تمويل"].map((t) => JSON.stringify(M.parseResult(t))).join());
            s0.certCache = { at: "", rows: [{ id: "c1", no: "CERT-STU-1-2-3-01", student: a.name + "900000001", track: "الحلاقة", status: "سارية" }] }; s0.expos = [{ id: "e1", name: "معرض تجريبي", date: "2026-10-05", members: [], corners: [{ name: "ز", criteria: [], people: [{ id: "p1", name: a.name, accepted: true, sales: { amount: "300" } }] }] }]; s0.stories = [{ id: "s1", name: a.name, status: "approved", consent: "full", date: "2026-10-06" }];
            M.openFile("m1"); await wait(60); const ft = q("#vm-file").textContent, fb = JSON.stringify(M.fileBlocks(M.fileOf(a)));
            ok("الزيارات: ملف الخريج يجمع الشهادة والمتابعة والمبيعات والقصة", /CERT-STU-1-2-3-01/.test(ft) && /اتصال/.test(ft) && /300/.test(ft) && /باسمه/.test(ft) && /الرضا: ممتاز/.test(ft) && /CERT/.test(fb), ft.slice(0, 400));
            await tab("impact"); const two = M.impact(s0.visits).income; V._x.record(e5, { date: "2026-10-04", result: "تمت الزيارة", work: W, income: "600", needs: [] }); const im = M.impact(s0.visits), ib = JSON.stringify(M.impactBlocks());
            ok("الزيارات: لوحة الأثر أعداد بلا أسماء، ولا متوسط لأقل من ثلاثة", two === null && im.income === 900 && im.rate === 100 && im.reached === 3 && !/ملف تجريبي/.test(ib) && /300/.test(ib) && /عدد الزبائن/.test(ib) && !/ملف تجريبي/.test(q("#vs-body").textContent), JSON.stringify([two, im]));
            { const root = document.createElement("div"); root.style.cssText = "position:absolute;left:0;top:0;width:900px"; document.body.append(root); const lost = [];
              for (let n = 1; n < 45; n++) { App.docRender.paginate(root, [{ kind: "title", text: "أ" }].concat(Array.from({ length: n }, () => ({ kind: "para", text: "سطر" })), [{ kind: "title", text: "عنوان الجدول" }, { kind: "table", headers: ["س", "ص"], widths: [0.5, 0.5], rows: [["ك", "ل"], ["م", "ن"]] }]));
                const tr = root.querySelector("tbody tr"), pg = tr.closest("table").parentElement; if (tr.getBoundingClientRect().bottom > pg.getBoundingClientRect().bottom + 1 || root.querySelectorAll("tbody tr").length !== 2 || root.querySelectorAll("thead").length > 2) lost.push(n); }
              root.remove(); ok("PDF: الصف الأول لا يُقصّ في آخر الصفحة", !lost.length, lost.join()); }
            await tab(""); s0.visits = k5.v; s0.visitSurvey = k5.q; s0.certCache = k5.c; s0.expos = k5.e; s0.stories = k5.st; X.open = ""; V.render(); }
          window.confirm = oc; V._state.open = ""; V._state.sel.clear(); V._state.date = ""; s0.visits = keep.v || []; s0.certCache = keep.c; s0.roster = keep.r; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { /* قصص النجاح: الترشيح، موافقة النشر، الاسم المستعار، المستندات، الصياغة دون اسم، ودخولها الإنجازات */
          const s0 = App.store.get(), keep = { s: s0.stories, v: s0.visits, e: s0.expos }, S = App.stories, oc = window.confirm, gen = App.ai.generate, has = App.ai.hasKey; window.confirm = () => true;
          s0.stories = []; s0.expos = [{ id: "e1", corners: [{ name: "التطريز", people: [{ id: "p", name: "هدى تجريبية", sales: { amount: "300" } }] }] }];
          s0.visits = [{ id: "v1", name: "سمر تجريبية", track: "الحلاقة", stage: "1", log: [{ id: "l", date: "2026-10-01", result: "تمت الزيارة", work: "مشروع خاص", income: "700", needs: [] }] }, { id: "v2", name: "بلا عمل", track: "الحلاقة", log: [{ id: "m", date: "2026-10-01", result: "تمت الزيارة", work: "لا يعمل", needs: [] }] }];
          location.hash = "#stories"; await wait(200); S._state.edit = null; S.render();
          const v = document.getElementById("view-stories"), q = (x) => v.querySelector(x), names = S.candidates().map((c) => c.name).join("|");
          ok("القصص: الترشيح من الزيارات والمعارض دون من لا يعمل", names === "سمر تجريبية|هدى تجريبية", names);
          q('[data-sy="pick"][data-n="سمر تجريبية"]').click(); await wait(100);
          const set = async (k, val) => { const el = q('[data-sy-f="' + k + '"]'); el.value = val; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); await wait(60); };
          const s = S._state.edit;
          await set("before", "سمر تجريبية كانت بلا دخل"); await set("now", "صالون منزلي"); await set("status", "approved"); await set("date", "2026-10-05");
          ok("القصص: لا تصدير ولا تقرير قبل موافقة النشر", s.incomeAfter === "700" && S.storyBlocks(s).length === 0, s.consent);
          await set("consent", "alias"); await set("alias", "أم تجريبي");
          s.photos = [{ src: "data:image/png;base64,iVBORw0KGgo=", w: 2, h: 2 }, { src: "data:image/png;base64,iVBORw0KGgo=", w: 2, h: 2, noFace: true }];
          const doc = JSON.stringify(S.storyBlocks(s));
          ok("القصص: الاسم المستعار يحلّ محل الاسم، ولا تُنشر إلا صور بلا وجه", !/سمر/.test(doc) && /أم تجريبي/.test(doc) && S.storyBlocks(s).filter((b) => b.kind === "image").length === 1 && !S.leaks(s) && S.leaks(Object.assign({}, s, { quote: "قالت سمر إنها بخير" })), doc.slice(0, 200));
          const addL = async (u, t) => { q("#sy-url").value = u; q("#sy-url-title").value = t; q('[data-sy="add-link"]').click(); await wait(60); };
          await addL("javascript:alert(1)", ""); await addL("https://youtu.be/abc", "لقاء"); await addL("drive.google.com/file/d/1", "منتجات"); await addL("https://youtu.be/abc", "مكرر");
          const hid = JSON.stringify(S.storyBlocks(s)), fc = q('[data-sy-lface="1"]'); fc.checked = true; fc.dispatchEvent(new Event("change", { bubbles: true }));
          ok("القصص: روابط خارجية للصور والفيديو، وما فيه وجه لا يُنشر مع الاسم المستعار", s.links.map((l) => l.kind).join() === "فيديو,صورة" && !/youtu|drive/.test(hid) && /drive\.google/.test(JSON.stringify(S.storyBlocks(s))) && !/youtu/.test(S.socialText(s)) && /drive\.google/.test(S.socialText(s)) && !q("input[type=file]"), JSON.stringify(s.links));
          { const sb = S.storyBlocks(s), cb = JSON.stringify(S.consentBlocks(s)), u = q('[data-sy-f="consentUrl"]'); u.value = "drive.google.com/file/d/9"; u.dispatchEvent(new Event("change", { bubbles: true }));
            ok("القصص: رمز QR للرابط، ونموذج الموافقة، ورابط النسخة الموقّعة", sb.filter((b) => b.kind === "image" && /^data:image\/png/.test(b.src) && b.alt === "رمز الرابط").length === 1 && /سمر/.test(cb) && /التوقيع/.test(cb) && !/سمر/.test(JSON.stringify(S.consentBlocks(null))) && s.consentUrl === "https://drive.google.com/file/d/9" && !/file\/d\/9/.test(JSON.stringify(S.storyBlocks(s))), s.consentUrl); }
          let sent = ""; App.ai.hasKey = () => true; App.ai.generate = async (o) => { sent = o.context + o.request; o.onText("[الاسم] بدأت مشروعها."); };
          await S.draft("story"); await wait(80);
          ok("القصص: الصياغة لا ترسل الاسم ثم تعيد المستعار", !/سمر/.test(sent) && /\[الاسم\]/.test(sent) && s.story === "أم تجريبي بدأت مشروعها.", s.story);
          App.ai.generate = gen; App.ai.hasKey = has;
          q('[data-sy="save"]').click(); await wait(100);
          const out = {}; App.activities.intoReport("PR-F03", "2026-10-01", "2026-10-31", out);
          ok("القصص: تُحفظ، وتدخل الكتيّب وتقرير الإنجاز", s0.stories.length === 1 && S.bookBlocks().some((b) => b.kind === "pagebreak") && /قصص النجاح الموثقة: 1 \(الحلاقة\)/.test(out.fields["1:المناطق والتغطية والفجوات"]) && !S.candidates().some((c) => c.name === "سمر تجريبية"), JSON.stringify(out));
          window.confirm = oc; S._state.edit = null; s0.stories = keep.s || []; s0.visits = keep.v || []; s0.expos = keep.e || []; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { /* أرشيف التعميمات: قراءة دردشة واتساب بصيغها، الاختيار، عدم التكرار، الصور، البحث، المستندات */
          const q = (x) => document.querySelector("#view-circulars " + x), s0 = App.store.get(), keep = s0.circulars, C = App.circulars, X = C._state, oc = window.confirm; window.confirm = () => true; s0.circulars = [];
          const long = "*تعميم إداري*\nيرجى من جميع الموظفين الالتزام بمواعيد الدوام الرسمي من الثامنة صباحاً.\nالبند الثاني: التوقيع يومياً";
          const chat = ["\u200f30/11/2026، 9:15 م - الرسائل والمكالمات مشفرة تماماً", "٣٠/١١/٢٠٢٦، ٩:١٥\u202fم - المدير التجريبي: " + long, "01/12/2026، 10:00 ص - موظف تجريبي: تمام", "01/12/2026، 10:05 ص - المدير التجريبي: IMG-1.jpg (الملف مرفق)", "صورة التعميم الجديد", "01/12/2026، 10:06 ص - المدير التجريبي: <تم استبعاد الوسائط>", "02/12/2026، 11:00 ص - المدير التجريبي: خطة.pdf (الملف مرفق)"].join("\n");
          const P = C.parseChat(chat, ["IMG-1.jpg"]);
          ok("التعميمات: قراءة تصدير واتساب بالأرقام العربية وتعدد الأسطر", P.length === 4 && P[0].date === "2026-11-30" && P[0].time === "21:15" && P[0].sender === "المدير التجريبي" && /^تعميم إداري\n/.test(P[0].text) && /البند الثاني/.test(P[0].text) && P[2].files[0] === "IMG-1.jpg" && P[2].text === "صورة التعميم الجديد" && P[3].files[0] === "خطة.pdf", JSON.stringify(P));
          const f1 = C.parseChat("[12/25/26, 9:05:10 AM] A B: hello\n[12/26/26, 12:05:10 AM] A B: x")[0], f2 = C.parseChat("[9:15 م، 5/12/2026] المدير: نص أول\n[9:16 م، 5/12/2026] المدير: نص ثان"), f3 = C.parseChat("[12/25/26, 9:05:10 AM] A B: hello\n[12/26/26, 12:05:10 AM] A B: x")[1];
          ok("التعميمات: صيغة آيفون والشهر أولاً، والرسائل المنسوخة", f1.date === "2026-12-25" && f1.time === "09:05" && f3.time === "00:05" && f2.length === 2 && f2[0].date === "2026-12-05" && f2[0].time === "21:15", JSON.stringify([f1, f2]));
          { const st0 = C._state.pre; C.fromAgent({ chat: "انقر هنا للاطلاع على معلومات المجموعة", items: [{ pre: "[9:15 ص، 10/12/2026] أ:", text: "تمام" }, { pre: "[9:16 ص، 10/12/2026] ب:", text: "شكراً" }] });
            ok("التعميمات: بلا ما يشبه التعميم تُعرض كل الرسائل", C._state.pre.only === "" && C._state.pre.chat === "" && C._state.pre.pick.size === 0 && C._state.pre.rows.length === 2); C._state.pre = st0; }
          { const n = new Date(), y = n.getFullYear(), f = C.parseChat("[9:15 AM, 1/12/" + y + "] A: x")[0]; ok("التعميمات: تاريخ يقع في المستقبل يُقرأ شهراً/يوماً", f.date === (n.getMonth() > 0 && n.getMonth() < 11 ? y + "-01-12" : y + "-12-01") || n.getMonth() === 0 || n.getMonth() === 10, f.date); }
          location.hash = "#circulars"; await wait(200);
          const cv = document.createElement("canvas"); cv.width = 60; cv.height = 40; const z = new JSZip(); z.file("دردشة واتساب.txt", chat); z.file("IMG-1.jpg", await new Promise((r) => cv.toBlob(r, "image/jpeg")));
          const zf = () => z.generateAsync({ type: "blob" }).then((b) => new File([b], "chat.zip"));
          await C.importFile(await zf()); await wait(80);
          const first = X.pre.pick.size, onlyV = q('[data-ta-p="only"]'); onlyV.value = "files"; onlyV.dispatchEvent(new Event("change", { bubbles: true })); await wait(40);
          const boxes = document.querySelectorAll("#view-circulars [data-ta-pick]"); const n0 = s0.circulars.length; q('[data-ta="p-all"]').click(); await wait(40); q('[data-ta="p-save"]').click(); await wait(400);
          const im = s0.circulars.find((c) => c.photos.length), pdfC = s0.circulars.find((c) => c.files.length), main = s0.circulars.find((c) => /الالتزام/.test(c.body));
          ok("التعميمات: لا يُحفظ إلا المعلَّم، والصورة تُحفظ معه", first === 1 && boxes.length === 2 && n0 === 0 && s0.circulars.length === 3 && !!im && im.body === "صورة التعميم الجديد" && !!pdfC && pdfC.files[0] === "خطة.pdf" && !s0.circulars.some((c) => c.body === "تمام"), JSON.stringify(s0.circulars.map((c) => [c.title, c.photos.length, c.files])));
          ok("التعميمات: العنوان والتصنيف تلقائيان", main.title === "تعميم إداري: يرجى من جميع الموظفين الالتزام بمواعيد الدوام الرسمي من الثامنة…" && main.cat === "دوام وإجازات", main.title + " / " + main.cat);
          await C.importFile(await zf()); await wait(80); const again = X.pre.pick.size; q('[data-ta="p-cancel"]').click();
          C.paste(long + " إضافي"); await wait(40); const pasted = !!X.edit && X.edit.date === App.ui.todayISO(); q('[data-ta="save"]').click(); await wait(60);
          ok("التعميمات: رفع الملف ثانية لا يكرر، واللصق يفتح تعميماً جاهزاً", again === 0 && pasted && s0.circulars.length === 4, again + "/" + s0.circulars.length);
          const sq = q("#ta-q"); sq.value = "صوره التعميم"; sq.dispatchEvent(new Event("input", { bubbles: true })); await wait(40); const hits = document.querySelectorAll("#view-circulars .ta-item").length; X.q = "";
          const D = JSON.stringify(C.book(s0.circulars)); ok("التعميمات: البحث يتجاهل الهمزات والتاء، والمستند بلا اسم المرسل", hits === 1 && /كشف التعميمات/.test(D) && /البند الثاني/.test(D) && !/المدير التجريبي/.test(D) && C.blocks(im).some((b) => b.kind === "image"), String(hits));
          C.render(); q('[data-ta="del"]').click(); await wait(40); ok("التعميمات: الحذف", s0.circulars.length === 3);
          window.confirm = oc; X.edit = null; X.pre = null; s0.circulars = keep || []; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { /* الأنشطة والفعاليات الخارجية: إضافة وصور وتقرير ودخولها تقارير الإنجاز */
          const s0 = App.store.get(), keep = s0.activities, A = App.activities; s0.activities = [];
          location.hash = "#activities"; await wait(200); A.render();
          const view = document.getElementById("view-activities"), q = (x) => view.querySelector(x), set = (k, v) => { const el = q('[data-xa-f="' + k + '"]'); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
          q('[data-xa="new"]').click(); q('[data-xa="save"]').click();
          const empty = s0.activities.length;
          set("title", "معرض منتجات المتدربين"); set("date", "2026-09-10"); set("place", "دير البلح"); set("people", "١٢٠"); set("results", "بيع 30 قطعة\nإقبال واسع");
          q('[data-xa="save"]').click(); await wait(100);
          ok("الأنشطة: لا يُحفظ بلا اسم، ويُحفظ النشاط ويظهر", empty === 0 && s0.activities.length === 1 && /معرض منتجات المتدربين/.test(view.textContent) && /120 مستفيداً/.test(view.textContent), view.textContent.slice(0, 200));
          const o2 = { fields: {}, tables: { t1: [] } }, n = A.intoReport("PR-F02", "2026-09-05", "2026-09-11", o2); A.intoReport("PR-F02", "2026-09-05", "2026-09-11", o2);
          const o0 = { fields: {}, tables: {} }, none = A.intoReport("PR-F02", "2026-09-11", "2026-09-17", o0);
          ok("الأنشطة: تدخل تقرير الإنجاز الأسبوعي لفترتها مرة واحدة (نصاً وصفاً)، لا خارجها", n === 1 && none === 0 && o2.tables.t1.length === 1 && o2.tables.t1[0][4] === "120" && o2.fields["1:النتائج والمستفيدون والمناطق"].split("\n").length === 1 && /معرض: معرض منتجات المتدربين — دير البلح \(120 مستفيداً\) بتاريخ 10\/09\/2026، بيع 30 قطعة؛ إقبال واسع/.test(o2.fields["1:النتائج والمستفيدون والمناطق"]), JSON.stringify(o2));
          const rep = A.report(s0.activities[0]), sm = A.summary("", "");
          ok("الأنشطة: تقرير النشاط وكشف الفترة", rep.some((x) => /تقرير نشاط: معرض/.test(x.text || "")) && rep.some((x) => x.kind === "signature") && sm.find((x) => x.kind === "table").rows.length === 1 && /مجموع المستفيدين: 120/.test(sm[sm.length - 1].text), JSON.stringify(sm[sm.length - 1]));
          const cv = document.createElement("canvas"); cv.width = 2000; cv.height = 1000; const png = await new Promise((r) => cv.toBlob(r, "image/png"));
          q('[data-xa="edit"]').click(); const inp = q("#xa-photos"), dt = new DataTransfer(); dt.items.add(new File([png], "a.png", { type: "image/png" })); inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
          for (let i = 0; i < 40 && !q(".xa-form img"); i++) await wait(100); q('[data-xa="save"]').click(); await wait(100);
          const ph = (s0.activities[0].photos || [])[0];
          ok("الأنشطة: الصورة تُصغَّر وتُحفظ مع النشاط وتظهر في تقريره", !!ph && ph.w === 1000 && ph.h === 500 && A.report(s0.activities[0]).some((x) => x.kind === "image"), ph && [ph.w, ph.h, ph.src.length].join());
          s0.activities = keep || []; App.store.save(); location.hash = "#dashboard"; await wait(100); }
        { const BK = "tamkeen-admin:backup-at", b0 = localStorage.getItem(BK), td = App.ui.todayISO();
          localStorage.removeItem(BK); const n1 = App.coord.needs(td).filter((n) => n.group === "النسخ الاحتياطي");
          localStorage.setItem(BK, String(Date.now())); const n2 = App.coord.needs(td).filter((n) => n.group === "النسخ الاحتياطي");
          ok("ابدأ يومك: تذكير بالنسخ الاحتياطي حين لا نسخة أو مضى أسبوع، ويزول بعد نسخة جديدة", n1.length === 1 && /لم تُنزَّل/.test(n1[0].title) && n2.length === 0, JSON.stringify([n1.length, n2.length]));
          localStorage.setItem(BK, String(Date.now() - 9 * 86400000)); const n3 = App.coord.needs(td).filter((n) => n.group === "النسخ الاحتياطي");
          ok("ابدأ يومك: نسخة عمرها تسعة أيام تُذكَّر بها", n3.length === 1 && /9 أيام/.test(n3[0].title), n3[0] && n3[0].title);
          if (b0 === null) localStorage.removeItem(BK); else localStorage.setItem(BK, b0); }
        { const body = await tabTo("today"), card = body.querySelector(".co-now");
          ok("ابدأ يومك: بطاقة «الأهم الآن» تقدّم العاجل بحدّ خمسة بنود", !card || (card.querySelectorAll("li").length <= 5 && /الأهم الآن/.test(card.textContent)), card && card.textContent.slice(0, 80)); }
        { const NM = App.navMerge, mm = NM.MERGES.find((m) => m.k === "home"), B = (v) => document.querySelector('#primary-nav button[data-view="' + v + '"]'), hid0 = {};
          ["coord", "overview", "dashboard"].forEach((v) => { hid0[v] = B(v).hidden; B(v).hidden = false; }); NM.sync();
          const names = [...document.querySelectorAll("#view-overview > .merge-tabs button")].map((x) => x.textContent).join("،");
          ok("الدمج: اللوحات الثلاث في بند واحد بتبويبات", !!mm && names === "لوحة المنسق،اللوحة الرئيسية،حال المشروع" && !document.querySelector('#primary-nav .nav-group[data-group="tools"]') && !!document.querySelector('.nav-group[data-group="system"] [data-view="converter"]'), names);
          Object.keys(hid0).forEach((v) => { B(v).hidden = hid0[v]; }); NM.sync(); }
        { const DR = App.docRender, ex0 = DR.exportWord, st = App.store.get(), keepP = st.stagePlans; let n = 0; DR.exportWord = () => { n++; };
          st.stagePlans = [Object.assign(App.plans.create(), { start: "2026-11-15", first: "stt" })];
          const box = document.createElement("div"); box.innerHTML = '<input type="checkbox" data-sc="stages" value="x"><input type="checkbox" data-sc="tracks" value="y"><button type="button" data-sc="word">w</button>'; document.body.appendChild(box);
          box.querySelectorAll("input").forEach((i) => i.click()); const afterChips = n; box.querySelector("button").click(); const afterBtn = n; box.remove(); DR.exportWord = ex0; st.stagePlans = keepP;
          ok("إقفال المرحلة: اختيار مرحلة أو مسار في شريط النطاق لا يُنزّل أي ملف", afterChips === 0 && afterBtn === 1, JSON.stringify([afterChips, afterBtn])); }
        const ab = await tabTo("absent"); ok("مربعات المتغيّبين: تظهر قبل الأسماء", !!(ab.querySelector("#absent-stats").compareDocumentPosition(ab.querySelector("#co-near")) & 4)); const msg = App.coord.absentMsg(rk.near[0], 3), tm = App.coord.trackMsg("الحلاقة الرجالية", rk.near, 3);
        ok("تنبيه مبكر: رسالة للمتدرب ورسالة لمدرب المسار", !!ab.querySelector("#co-near") && !!ab.querySelector('[data-co="trackmsg"]') && /3/.test(msg) && /10\/12\/2026/.test(msg) && /سالم احمد الاول — غياب 3/.test(tm), msg + " || " + tm);
        cc.state.att.out = oA; cc.state.mis.out = oM; }
      { s.stagePlans = [{ id: "spX", stage: "المرحلة التجريبية", start: "2031-03-01", file: { from: "2031-03-01", n: 10, flip: -1, groups: [{ l: "مجموعة 1", d: [0, 1, 2], v: [1, 2, 3] }], rows: [{ n: "تدريب", c: "", k: "C9C9FF", r: [[0, 3]] }] } }]; s.stageClose = {};
        const A = App.admReports._core.ARCH(); A["AR-F01|2031-03-02"] = { id: "AR-F01", date: "2031-03-02", savedAt: 1, d: { head: { day: "2031-03-02" }, notes: "", approved: true, fields: {}, tables: { t1: [["", "عمل", "", "منجز", ""]], t2: [["", "", "", "", ""]] } } };
        const body = await tabTo("close"), l = App.stageClose.checks(s.stagePlans[0], "2031-03-20");
        const b0 = document.querySelector("#sc-card .cd-head b").textContent; body.querySelector('[data-sc-m="cert"]').click(); await wait(100); const b1 = document.querySelector("#sc-card .cd-head b").textContent;
        ok("إقفال المرحلة: يفحص الخطة والتقارير ويحفظ ما أكّده المنسق", l.some((x) => x.label === "أنشطة الخطة" && !x.ok) && l.some((x) => x.label === "اعتماد التقارير المحفوظة" && x.ok) && parseInt(b1, 10) === parseInt(b0, 10) + 1 && !!s.stageClose.spX.manual.cert, b0 + " → " + b1 + " " + JSON.stringify(l.map((x) => [x.label, x.ok])));
        const od = App.ui.download; let got = null; App.ui.download = (n, b) => { got = { n, b }; }; await App.stageClose.bundle();
        const names = got ? Object.keys((await window.JSZip.loadAsync(got.b)).files) : [];
        ok("إقفال المرحلة: الحزمة فيها التقارير وتقرير المنسق وقائمة الإقفال", names.some((n) => /^التقارير\/يومية\/.+\.docx$/.test(n)) && names.includes("تقرير المنسق للمرحلة.docx") && names.includes("قائمة الإقفال.docx"), names.join(" | ") + " " + (document.getElementById("sc-say") || {}).textContent);
        got = null; await App.backupBox.download(); const zip = got.b; const e0 = JSON.stringify(A["AR-F01|2031-03-02"].d.tables); A["AR-F01|2031-03-02"].d.tables.t1[0][1] = "تغيّر"; const other = Object.keys(A).length;
        App.backupBox._state.list = await App.backupBox._read(new File([zip], "x.zip")); App.backupBox._state.name = "x.zip"; const bb = await tabTo("backup");
        const row = bb.querySelector('[data-key="AR-F01|2031-03-02"]'); if (row) row.click(); await wait(100);
        ok("النسخ الاحتياطية: تنزيل، واسترجاع تقرير واحد دون غيره", App.backupBox.age() === 0 && !!row && JSON.stringify(A["AR-F01|2031-03-02"].d.tables) === e0 && Object.keys(A).length === other, String(!!row)); App.ui.download = od; App.backupBox._state.list = []; App.backupBox._state.name = ""; }
      { const s = App.store.get(), rg0 = s.regulations, li0 = s.licenses;
        s.regulations = [{ id: "o1", kind: "لائحة", title: "ل", status: "approved", review: "2020-01-01" }]; s.licenses = [{ id: "o2", name: "رخصة", expires: "2020-01-01" }];
        document.querySelector('#primary-nav [data-view="overview"]').click(); await wait(100);
        const c = document.querySelectorAll("#ov-stats .ts-card").length, rows = [...document.querySelectorAll("#ov-list > tbody > tr")].map((r) => r.textContent), n = App.overview.needs();
        document.querySelector('#ov-stats [data-ov="regulations"]').click(); await wait(80);
        const went = document.getElementById("view-regulations").classList.contains("active") || !!document.querySelector('#primary-nav [data-view="regulations"].active');
        ok("حال المشروع: مربع لكل صفحة، وقائمة ما يحتاج تدخلاً، والمربع يفتح صفحته", c === 8 && n.some((x) => x.group === "اللوائح") && n.some((x) => x.group === "التراخيص") && rows.length === n.length && went, JSON.stringify([c, n.length, rows.length, went]));
        if (rg0 === undefined) delete s.regulations; else s.regulations = rg0; if (li0 === undefined) delete s.licenses; else s.licenses = li0; App.store.save(); }
      { const s = App.store.get(), keys = ["admissions", "graduates", "impactRows", "curriculum", "regulations", "tasks"], old = keys.map((x) => s[x]), ST = "المرحلة الثانية";
        s.admissions = [{ id: "l1", stage: ST, track: "م1", accepted: 48 }, { id: "l2", stage: ST, track: "م2", accepted: 30 }];
        s.graduates = [{ id: "l3", stage: ST, track: "م2", enrolled: 33 }]; s.impactRows = [{ id: "l4", stage: ST, track: "م1" }, { id: "l5", stage: ST, track: "م2", target: 7 }];
        s.curriculum = [{ id: "l6", track: "م1", docs: {}, bag: [] }, { id: "l7", track: "م2", n2: 5, docs: {}, bag: [] }];
        s.regulations = [{ id: "l8", kind: "تعميم", title: "ت", status: "issued", recipients: 10, acked: 4, date: "2026-01-01" }]; s.tasks = [];
        const click = async (view, sel) => { document.querySelector('#primary-nav [data-view="' + view + '"]').click(); await wait(80); document.querySelector(sel).click(); await wait(40); };
        App.graduates._stage(ST); await click("graduates", '[data-gr="fill"]'); App.impact._stage(ST); await click("impact", '[data-im="fill"]');
        await click("curriculum", '[data-cu="fill"]'); await click("regulations", '[data-rl="tasks"]'); await click("regulations", '[data-rl="tasks"]');
        const g1 = s.graduates.find((x) => x.track === "م1"), g2 = s.graduates.find((x) => x.track === "م2");
        ok("الربط: المسجَّلون والمستهدفون والمتدربون من القبول للخانات الفارغة فقط، ومهمة واحدة للتوقيع الناقص", !!g1 && g1.enrolled === 48 && g2.enrolled === 33 && s.impactRows[0].target === 48 && s.impactRows[1].target === 7 && s.curriculum[0].n2 === 48 && s.curriculum[1].n2 === 5 && s.tasks.length === 1 && s.tasks[0].regId === "l8" && !s.tasks[0].done,
          JSON.stringify([g1 && g1.enrolled, g2.enrolled, s.impactRows.map((x) => x.target), s.curriculum.map((x) => x.n2), s.tasks.length]));
        App.graduates._stage(""); App.impact._stage(""); keys.forEach((x, i) => { if (old[i] === undefined) delete s[x]; else s[x] = old[i]; }); App.store.save(); }
      { const FK = "tamkeen-admin:nav-fav-v1", UK = "tamkeen-admin:nav-use-v1", old = localStorage.getItem(FK), oldU = localStorage.getItem(UK), N = App.navOrder;
        localStorage.removeItem(UK); localStorage.removeItem(FK); N.renderFav(); const none = !document.getElementById("nav-fav");
        const mb = document.querySelector('#primary-nav [data-view="media"]'), rb = document.querySelector('#primary-nav [data-view="regulations"]'), h0 = [mb.hidden, rb.hidden];
        mb.hidden = true; N.toggleFav("licenses"); N.toggleFav("media"); await wait(40);
        const onlyAllowed = document.querySelectorAll('#nav-fav [data-fav-view="media"]').length === 0;
        mb.hidden = false; rb.hidden = false; await wait(60);
        const items = [...document.querySelectorAll("#nav-fav [data-fav-view]")].map((b) => b.dataset.favView);
        document.querySelector('#nav-fav [data-fav-view="media"]').click(); await wait(120);
        const opened = document.getElementById("view-media").classList.contains("active"), lit = document.querySelector('#nav-fav [data-fav-view="media"]').classList.contains("active");
        const views = document.querySelectorAll("#primary-nav button[data-view]").length;
        N.toggleFav("media"); N.toggleFav("licenses");
        document.getElementById("gs-open").click(); const gi = document.getElementById("gs-input"); gi.value = "اللوائح"; gi.dispatchEvent(new Event("input", { bubbles: true })); await wait(300);
        const hit = [...document.querySelectorAll("#gs-results .gs-item")].find((b) => b.textContent.includes("اللوائح والتعميمات"));
        if (hit) hit.click(); await wait(200);
        const went = document.getElementById("view-regulations").classList.contains("active");
        ok("القائمة: المفضلة تُثبّت الصفحة أعلى القائمة وتفتحها دون أن تكرّر أزرارها، والبحث يفتح الصفحة باسمها", none && onlyAllowed && JSON.stringify(items) === '["licenses","media"]' && opened && lit && views === 44 && !document.getElementById("nav-fav") && !!hit && went, JSON.stringify([none, onlyAllowed, items, opened, lit, views, !!hit, went]));
        if (old === null) localStorage.removeItem(FK); else localStorage.setItem(FK, old); mb.hidden = h0[0]; rb.hidden = h0[1]; N.renderFav();
        { const snap0 = JSON.stringify(N.snapshot()), now = Date.now(), vis = (v) => { const b = document.querySelector('#primary-nav button[data-view="' + v + '"]'); return b && !b.hidden; };
          const pick = ["tasks", "registry", "meetings", "letters", "forms", "report"].filter(vis);
          localStorage.setItem(UK, JSON.stringify({ [pick[0]]: { n: 9, last: now }, [pick[1]]: { n: 5, last: now }, [pick[2]]: { n: 1, last: now }, [pick[3]]: { n: 40, last: now - 120 * 86400000 } }));
          N.renderFav(); const often = [...document.querySelectorAll("#nav-fav [data-fav-view]")].map((b) => b.dataset.favView);
          ok("القائمة: «الأكثر استخداماً» ترتّب بالوزن، وتهمل الضعيف والقديم جداً", pick.length >= 4 && JSON.stringify(often) === JSON.stringify([pick[0], pick[1]]) && /الأكثر استخداماً/.test(document.getElementById("nav-fav").textContent), JSON.stringify(often));
          { const B = (v) => document.querySelector('#primary-nav button[data-view="' + v + '"]'), hid = ["graduates", "certs"].map((v) => [v, B(v).hidden]); hid.forEach(([v]) => { B(v).hidden = false; }); App.navMerge.sync();
            localStorage.setItem(UK, JSON.stringify({ certs: { n: 9, last: Date.now() }, graduates: { n: 7, last: Date.now() }, [pick[0]]: { n: 3, last: Date.now() } })); hid.forEach(([v]) => { B(v).hidden = false; }); N.renderFav();
            const top = N.topUsed(5).map((b) => b.dataset.view);
            ok("القائمة: صفحتا المجموعة الواحدة بند واحد في «الأكثر استخداماً»", top.join() === "certs," + pick[0], top.join());
            const fv = document.querySelector('#nav-fav [data-fav-view="' + pick[0] + '"]'), real = B(pick[0]), cs = (el) => { const x = getComputedStyle(el); return [x.color, x.backgroundColor, x.fontSize, x.fontWeight].join(); };
            ok("القائمة: أزرار «الأكثر استخداماً» بألوان أزرار القائمة نفسها", !!fv && !real.classList.contains("active") && cs(fv) === cs(real), fv && cs(fv) + " | " + cs(real));
            hid.forEach(([v, h]) => { B(v).hidden = h; }); App.navMerge.sync(); }
          localStorage.removeItem(UK); const real0 = document.querySelector('#primary-nav button[data-view="' + pick[2] + '"]'); real0.click(); real0.click(); await wait(60);
          const u = JSON.parse(localStorage.getItem(UK) || "{}")[pick[2]];
          ok("القائمة: كل ضغطة على صفحة تُحسب، ومن بلغ ضغطتين يدخل «الأكثر استخداماً»", !!u && u.n >= 1.9 && N.topUsed(5).some((b) => b.dataset.view === pick[2]), JSON.stringify(u));
          localStorage.setItem(UK, JSON.stringify({ [pick[1]]: { n: 9, last: Date.now() }, [pick[0]]: { n: 3, last: Date.now() } })); N.sortByUse();
          const g = [...document.querySelectorAll("#primary-nav > .nav-group")].map((x) => [...x.querySelector(":scope > ul").children].map((li) => (li.querySelector("button[data-view]") || {}).dataset && li.querySelector("button[data-view]").dataset.view).filter(Boolean)).find((l) => l.includes(pick[0]) && l.includes(pick[1]));
          ok("القائمة: «رتّب حسب الاستخدام» تقدّم الأكثر استخداماً داخل قسمه", !g || g.indexOf(pick[1]) < g.indexOf(pick[0]), JSON.stringify(g));
          localStorage.removeItem("tamkeen-admin:nav-order-v5"); N.apply(JSON.parse(snap0)); }
        if (oldU === null) localStorage.removeItem(UK); else localStorage.setItem(UK, oldU); N.renderFav(); }
      { const slow = []; const walk = (l) => { for (const r of l.cssRules) { if (r.selectorText && r.selectorText.includes(":has(") && (r.parentStyleSheet.href || "").includes("/cards.css")) slow.push(r.selectorText.slice(0, 60)); else if (r.cssRules && r.cssRules.length) walk(r); } };
        for (const sh of document.styleSheets) { try { walk(sh); } catch (e) { /* خارجي */ } }
        ok("لا :has() في مربعات الأرقام (كانت تجمّد تصدير كشوف التخرج)", slow.length === 0, JSON.stringify(slow)); }
      { const s = App.store.get(), A = App.audit, keys = ["licenses", "staffFiles", "auditLog"], old = keys.map((x) => s[x]);
        s.licenses = [{ id: "au1", name: "رخصة المركز", expires: "2027-01-01" }]; s.staffFiles = { "موظف تجريبي": { job: "أ" } }; s.auditLog = []; A.rebase();
        s.licenses[0].expires = "2027-06-01"; App.store.save(); s.licenses[0].expires = "2027-07-01"; App.store.save();
        const one = s.auditLog.length === 1 && s.auditLog[0].act === "edit" && s.auditLog[0].changes[0].from === "2027-01-01" && s.auditLog[0].changes[0].to === "2027-07-01";
        s.licenses.push({ id: "au2", name: "عدم ممانعة" }); s.staffFiles["موظف تجريبي"].job = "سري"; App.store.save();
        const acts = s.auditLog.map((e) => e.key + ":" + e.act).sort().join(), leak = JSON.stringify(s.auditLog).includes("سري");
        s.licenses = [{ id: "au1", name: "رخصة المركز", expires: "2030-01-01" }]; A.absorb("licenses", s.licenses); const n0 = s.auditLog.length; App.store.save(); const remote = s.auditLog.length === n0;
        const merged = A.merge(s.auditLog, [{ id: "other", at: "2020-01-01T00:00:00Z", by: "ب", key: "licenses", act: "del", item: "x", changes: [] }]).length === n0 + 1;
        document.querySelector('#primary-nav [data-view="audit"]').click(); await wait(100);
        const txt = document.getElementById("au-body").textContent, shown = txt.includes("رخصة المركز") && txt.includes("تاريخ الانتهاء") && document.querySelectorAll("#au-list tbody tr").length === n0;
        ok("سجل التعديلات: تعديلان متتاليان سطر واحد، وقيم الموظفين لا تُكتب، وما يصل من المزامنة لا يُسجَّل، والسجلّان يُدمجان", one && acts === "licenses:add,licenses:edit,staffFiles:edit" && !leak && remote && merged && shown, JSON.stringify([one, acts, leak, remote, merged, shown]));
        keys.forEach((x, i) => { if (old[i] === undefined) delete s[x]; else s[x] = old[i]; }); A.rebase(); App.store.save(); }
      { const s = App.store.get(), ad1 = s.admissions, gd1 = s.graduates, im1 = s.impactRows, mi1 = s.mediaItems, md1 = s.mediaDeliverables, dr0 = s.donorReports, Dn = App.donor, ST = "مرحلة تقرير";
        s.admissions = [{ id: "z1", stage: ST, track: "م1", seats: 200, appsM: 100, appsF: 50, accepted: 80 }, { id: "z2", stage: ST, track: "م2", seats: 50, appsM: 10, appsF: 90, accepted: 20 }];
        s.graduates = [{ id: "z3", stage: ST, track: "م1", completed: 40, printed: 30, signed: 20, delivered: 10 }];
        s.impactRows = [{ id: "z4", stage: ST, track: "م1", pre: 2, post: 4, sat: 4.5, nPre: 10, nPost: 10, nSat: 10 }];
        s.mediaItems = [{ id: "z5", title: "خبر", kind: "خبر", channel: "فيسبوك", date: "2026-11-10", status: "published" }, { id: "z6", title: "قصة", kind: "قصة نجاح", channel: "الموقع", date: "2026-11-20", status: "published" }, { id: "z7", title: "خارج", kind: "خبر", date: "2026-05-01", status: "published" }];
        s.mediaDeliverables = []; delete s.donorReports;
        Dn._set("month", "2026-11", ST);
        const B1 = Dn.blocks(), tb = B1.filter((b) => b.kind === "table"), txt1 = B1.map((b) => b.text || "").join("|");
        ok("تقرير الجهة: الجداول من القبول والشهادات والأثر، وإعلام الفترة وحدها، والربع من الشهر", B1[0].kind === "title" && tb.length === 3 && tb[0].rows.length === 3 && tb[0].rows[2][1] === "250" && tb[0].rows[2][4] === "100" && txt1.includes("لم يُدخل سرد بعد") && txt1.includes("المواد المنشورة في الفترة: 2") && !txt1.includes("خارج")
          && Dn.quarterOf("2026-11") === "2026-Q4" && Dn.quarterOf("2026-01") === "2026-Q1" && JSON.stringify(Dn.qMonths("2026-Q4")) === '["2026-10","2026-11","2026-12"]' && Dn.autoDone().length >= 4, JSON.stringify([tb.length, tb[0] && tb[0].rows, txt1.slice(0, 200)]));
        document.querySelector('#primary-nav [data-view="donor"]').click(); await wait(80);
        document.getElementById("dr-done").value = "أ\nب"; document.getElementById("dr-done").dispatchEvent(new Event("change", { bubbles: true })); await wait(40);
        const saved = (s.donorReports || {})["month:2026-11"], txt2 = Dn.blocks().map((b) => b.text || "").join("|");
        document.querySelector('[data-dr="sent"]').click(); await wait(40);
        const dl = (s.mediaDeliverables || [])[0]; Dn._set("quarter", "2026-11", ST);
        const txtQ = Dn.blocks().map((b) => b.text || "").join("|");
        ok("تقرير الجهة: السرد يُحفظ لكل فترة ويظهر مرقّماً، والتسليم يُسجَّل في الإعلام بموعده، وللربعي عنوانه", !!saved && saved.done === "أ\nب" && txt2.includes("1. أ") && txt2.includes("2. ب") && !!dl && dl.status === "sent" && dl.kind === "تقرير إعلامي شهري" && dl.period === "2026-11" && dl.due === "2026-12-07" && txtQ.includes("خطة الرقابة والتقييم الربعية") && txtQ.includes("الربع 4"), JSON.stringify([saved, dl, txtQ.slice(0, 120)]));
        Dn._set("month", "", ""); const R = (k0, v) => { if (v === undefined) delete s[k0]; else s[k0] = v; }; R("admissions", ad1); R("graduates", gd1); R("impactRows", im1); R("mediaItems", mi1); R("mediaDeliverables", md1); R("donorReports", dr0); App.store.save(); }
      { const s = App.store.get(), md0 = s.mediaDeliverables, mi0 = s.mediaItems, M = App.media, d = App.ui.todayISO(), plus = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), minus = (n) => plus(-n), oc8 = window.confirm;
        s.mediaDeliverables = [{ id: "d1", kind: "تقرير إعلامي شهري", period: "2025-01", due: minus(5), status: "todo" }, { id: "d2", kind: "تقرير إعلامي شهري", period: "2025-02", due: plus(2), status: "todo" }, { id: "d3", kind: "بيان صحفي", due: minus(30), status: "sent", sentAt: minus(29) }, { id: "d4", kind: "تقرير إعلامي شهري", period: "2025-03", due: plus(30), status: "todo" }];
        s.mediaItems = [{ id: "i1", title: "أ", kind: "خبر", channel: "فيسبوك", date: minus(3), status: "published", people: true, consent: true }, { id: "i2", title: "ب", kind: "قصة نجاح", channel: "الموقع", status: "approved", people: true, consent: false }, { id: "i3", title: "ج", kind: "فيديو", channel: "الموقع", status: "draft", people: true }, { id: "i4", title: "د", kind: "تصميم أو ملصق", channel: "فيسبوك", date: minus(1), status: "published" }];
        const sm = M.stats(d), al = M.alerts(d), nal = App.coord.needs(d).filter((x) => x.group === "الإعلام");
        ok("الإعلام: التسليمات والمتأخر والقريب والمحتوى والموافقات الناقصة وتنبيهاتها", sm.dels === 4 && sm.sent === 1 && sm.late === 1 && sm.openN === 3 && sm.next.id === "d1" && sm.monthly === 3 && sm.monthlyDue === 1 && sm.monthlyDueSent === 0 && sm.items === 4 && sm.pub === 2 && sm.draft === 1 && sm.approved === 1 && sm.people === 3 && sm.noConsent === 1 && sm.consent === 1
          && sm.ch["فيسبوك"].n === 2 && sm.ch["فيسبوك"].pub === 2 && sm.lastAgo === 1 && al.length === 3 && al.filter((x) => x.tone === "bad").length === 1 && nal.length === 3 && M.dueOfMonth("2026-10") === "2026-11-07" && M.dueOfMonth("2026-12") === "2027-01-07", JSON.stringify([sm, al.length, nal.length]));
        document.querySelector('#primary-nav [data-view="media"]').click(); await wait(80);
        const e1 = document.querySelectorAll("#med-stats .ts-card").length, e2 = document.querySelectorAll("#med-channels .ts-card").length, e3 = document.querySelectorAll("#md-list > tbody > tr").length, e4 = document.querySelectorAll("#mi-list > tbody > tr").length;
        document.getElementById("md-kind").value = "تقرير إعلامي شهري"; document.getElementById("md-period").value = "2025-01"; document.querySelector('[data-md="save"]').click(); await wait(40);
        const dup = s.mediaDeliverables.length;
        document.getElementById("md-gen").value = "2026-01"; document.querySelector('[data-md="gen"]').click(); await wait(40);
        const g1 = s.mediaDeliverables.length; document.getElementById("md-gen").value = "2026-01"; document.querySelector('[data-md="gen"]').click(); await wait(40);
        document.querySelector('#md-list [data-md="done"][data-id="d2"]').click(); await wait(40);
        document.getElementById("mi-title").value = "هـ"; document.getElementById("mi-status").value = "published"; document.getElementById("mi-people").value = "1"; document.getElementById("mi-consent").value = "0"; document.querySelector('[data-md="isave"]').click(); await wait(40);
        const n1 = s.mediaItems.length; document.getElementById("mi-status").value = "draft"; document.querySelector('[data-md="isave"]').click(); await wait(40);
        ok("الإعلام: المربعات والجداول، ولا يتكرر تقرير الشهر، وتوليد الأشهر الناقصة مرة واحدة، و«سُلِّم»، ولا يُنشر ما فيه أشخاص بلا موافقة", e1 === 4 && e2 === 2 && e3 === 4 && e4 === 4 && dup === 4 && g1 > 4 && s.mediaDeliverables.length === g1 && s.mediaDeliverables.find((x) => x.id === "d2").status === "sent" && n1 === 4 && s.mediaItems.length === 5, JSON.stringify([e1, e2, e3, e4, dup, g1, s.mediaDeliverables.length, n1, s.mediaItems.length]));
        const r0 = s.regulations; s.regulations = [{ id: "r1", kind: "تعميم", no: "تعميم/2026/001", title: "ت1", date: minus(5), status: "issued", recipients: 20, acked: 10 }, { id: "r2", kind: "لائحة", title: "ل1", status: "approved", review: minus(2) }, { id: "r3", kind: "سياسة", title: "س1", audience: "المتدربون", status: "draft", review: plus(10) },
          { id: "r4", kind: "تعميم", no: "تعميم/2026/002", title: "ت2", date: d, status: "issued", recipients: 10, acked: 10 }, { id: "r5", kind: "إجراء", title: "ج1", status: "void", review: minus(1) }];
        const R = App.regulations, rs = R.stats(d), ra = R.alerts(d), rn = App.coord.needs(d).filter((x) => x.group === "اللوائح");
        ok("اللوائح: العدّ دون الملغاة، والتوقيع بالعلم، والمراجعة، وتنبيهاتها", rs.all === 4 && rs.regs === 2 && rs.procs === 0 && rs.circ === 2 && rs.draft === 1 && rs.approved === 1 && rs.issued === 2 && rs.recip === 30 && rs.acked === 20 && rs.openAck === 1 && rs.rev === 2 && rs.revLate === 1 && rs.voided === 1 && ra.length === 3 && ra.filter((x) => x.tone === "bad").length === 1 && rn.length === 3 && R.nextNo("تعميم", d).startsWith("تعميم/"), JSON.stringify([rs, ra.length, rn.length]));
        document.querySelector('#primary-nav [data-view="regulations"]').click(); await wait(80);
        const f1 = document.querySelectorAll("#rgl-stats .ts-card").length, f2 = document.querySelectorAll("#rgl-aud .ts-card").length, f3 = document.querySelectorAll("#rl-list > tbody > tr").length;
        const fill = (t, k, no, rc, ak) => { document.getElementById("rl-title").value = t; document.getElementById("rl-kind").value = k; document.getElementById("rl-no").value = no; document.getElementById("rl-recipients").value = rc; document.getElementById("rl-acked").value = ak; };
        fill("جديد", "تعميم", "تعميم/2026/001", "", ""); document.querySelector('[data-rl="save"]').click(); await wait(40); const k1 = s.regulations.length;
        fill("جديد", "لائحة", "", "5", "9"); document.querySelector('[data-rl="save"]').click(); await wait(40); const k2 = s.regulations.length;
        fill("جديد", "لائحة", "", "5", "5"); document.querySelector('[data-rl="save"]').click(); await wait(40); const k3 = s.regulations.length, nw = s.regulations[s.regulations.length - 1];
        ok("اللوائح: المربعات والجدول، ويُرفض الرقم المكرر والتوقيع الأكثر من المستلمين، ويُقترح رقم تلقائي", f1 === 5 && f2 === 2 && f3 === 5 && k1 === 5 && k2 === 5 && k3 === 6 && /^لائحة\/\d{4}\/001$/.test(nw.no), JSON.stringify([f1, f2, f3, k1, k2, k3, nw && nw.no]));
        window.confirm = oc8; if (md0 === undefined) delete s.mediaDeliverables; else s.mediaDeliverables = md0; if (mi0 === undefined) delete s.mediaItems; else s.mediaItems = mi0; if (r0 === undefined) delete s.regulations; else s.regulations = r0; App.store.save(); }
      { const s = App.store.get(), gd0 = s.graduates, G = App.graduates, d = App.ui.todayISO(), minus = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), oc7 = window.confirm;
        G._stage("مرحلة شهادات");
        s.graduates = [{ id: "g1", stage: "مرحلة شهادات", track: "م1", end: minus(20), enrolled: 50, completed: 48, printed: 40, signed: 30, delivered: 10, gA: 20, gB: 10, gC: 5, gD: 1, serialFrom: "D-1", serialTo: "D-48" },
          { id: "g2", stage: "مرحلة شهادات", track: "م2", end: minus(40), enrolled: 50, completed: 45, printed: 45, signed: 45, delivered: 45, sentDate: minus(30) }, { id: "g3", stage: "أخرى", track: "م1", end: minus(90), completed: 9 }];
        const st = G.stats(), al = G.alerts(d), nal = App.coord.needs(d).filter((x) => x.group === "الشهادات");
        ok("الشهادات: قمع الخريجين والطباعة والتوقيع والتسليم لمرحلة واحدة، وتنبيه نموذج الوزارة والشهادات غير المسلَّمة", st.tracks === 2 && st.enrolled === 100 && st.completed === 93 && st.out === 7 && st.printed === 85 && st.toPrint === 8 && st.signed === 75 && st.delivered === 55 && st.toDeliver === 20 && st.graded === 36 && st.sent === 1 && st.due === 1 && st.serials === 1
          && al.length === 2 && al.every((x) => x.title.startsWith("نموذج")) && nal.length === 2 && G.alerts(minus(-20)).length === 3, JSON.stringify([st, al.length, nal.length]));
        document.querySelector('#primary-nav [data-view="graduates"]').click(); await wait(80);
        const w1 = document.querySelectorAll("#grd-stats .ts-card").length, w2 = document.querySelectorAll("#grd-tracks .ts-card").length, w3 = document.querySelectorAll("#gr-list > tbody > tr").length;
        document.getElementById("gr-track").value = "م2"; document.getElementById("gr-gA").value = "40"; document.querySelector('[data-gr="save"]').click(); await wait(40);
        const g2 = s.graduates.find((x) => x.id === "g2"), n1 = s.graduates.length;
        document.getElementById("gr-track").value = "م1"; document.getElementById("gr-delivered").value = "35"; document.querySelector('[data-gr="save"]').click(); await wait(40);
        const g1 = s.graduates.find((x) => x.id === "g1");
        window.confirm = () => true; document.querySelector('#gr-list [data-gr="del"][data-id="g2"]').click(); await wait(40);
        ok("الشهادات: المربعات والجدول، والحفظ على مسار قائم يحدّثه، ويُرفض المسلَّم أكثر من الموقَّع والتقدير أكثر من الخريجين، والحذف", w1 === 6 && w2 === 2 && w3 === 3 && g2.gA === 40 && g2.completed === 45 && g2.sentDate === minus(30) && n1 === 3 && g1.delivered === 10 && !s.graduates.some((x) => x.id === "g2") && s.graduates.length === 2, JSON.stringify([w1, w2, w3, g2.gA, n1, g1.delivered, s.graduates.length]));
        window.confirm = oc7; G._stage(""); if (gd0 === undefined) delete s.graduates; else s.graduates = gd0; App.store.save(); }
      { const s = App.store.get(), im0 = s.impactRows, I = App.impact, oc6 = window.confirm;
        I._stage("مرحلة قياس");
        s.impactRows = [{ id: "m1", stage: "مرحلة قياس", track: "م1", pre: 2.5, post: 4.5, posPre: 20, posPost: 90, sat: 4.6, target: 60, nPre: 50, nPost: 50, nSat: 40 },
          { id: "m2", stage: "مرحلة قياس", track: "م2", pre: 1.5, post: 3.5, sat: 3.8, nPre: 50, nPost: 50, nSat: 10 }, { id: "m3", stage: "أخرى", track: "م1", pre: 3, post: 3.3, nPre: 5, nPost: 5 }];
        const sm = I.summary(), al = I.alerts(), nal = App.coord.needs(App.ui.todayISO()).filter((x) => x.group === "التقييم");
        ok("القياس: التحسن والكسب ومستوى الأثر والمتوسط المرجّح، وتنبيه البعدي والرضا تحت الحد", I.improve(s.impactRows[0]) === 80 && I.gain(s.impactRows[0]) === 0.8 && I.levelOf(80)[1] === "مرتفع جداً" && I.levelOf(30)[1] === "جيد" && I.levelOf(5)[1] === "محدود" && I.levelOf(10)[1] === "مقبول"
          && sm.tracks === 2 && sm.pre === 2 && sm.post === 4 && sm.imp === 100 && sm.gain === 0.67 && sm.nPost === 100 && sm.below === 1 && sm.weakSat === 1 && al.length === 2 && nal.length === 2, JSON.stringify([sm.pre, sm.post, sm.imp, sm.gain, al.length, nal.length]));
        document.querySelector('#primary-nav [data-view="impact"]').click(); await wait(80);
        const q1 = document.querySelectorAll("#imp-stats .ts-card").length, q2 = document.querySelectorAll("#imp-tracks .ts-card").length, q3 = document.querySelectorAll("#im-list > tbody > tr").length;
        document.getElementById("im-track").value = "م2"; document.getElementById("im-post").value = "4,2"; document.querySelector('[data-im="save"]').click(); await wait(40);
        const m2 = s.impactRows.find((x) => x.id === "m2"), n0 = s.impactRows.length;
        document.getElementById("im-track").value = "م9"; document.getElementById("im-pre").value = "7"; document.querySelector('[data-im="save"]').click(); await wait(40);
        window.confirm = () => true; document.querySelector('#im-list [data-im="del"][data-id="m1"]').click(); await wait(40);
        ok("القياس: المربعات والجدول، والحفظ على مسار قائم يحدّثه ويقبل الفاصلة، ويُرفض متوسط خارج 1–5، والحذف", q1 === 6 && q2 === 2 && q3 === 3 && m2.post === 4.2 && m2.pre === 1.5 && m2.sat === 3.8 && n0 === 3 && !s.impactRows.some((x) => x.track === "م9") && !s.impactRows.some((x) => x.id === "m1") && s.impactRows.length === 2, JSON.stringify([q1, q2, q3, m2.post, n0, s.impactRows.length]));
        window.confirm = oc6; I._stage(""); if (im0 === undefined) delete s.impactRows; else s.impactRows = im0; App.store.save(); }
      { const s = App.store.get(), cu0 = s.curriculum, po1 = s.purchaseOrders, C = App.curriculum, oc5 = window.confirm;
        s.curriculum = [{ id: "c1", track: "مسار أ", kind: "مهني", n1: 49, n2: 48, n3: 0, docs: { plan: "2026-01-01", material: "2026-01-01" }, bag: C.parseItems("ماكنة | عدد | 1 | 800\nكاب | عدد | 2 | 25\nمشط\n"), w1: 50, w2: 30, w3: 20 },
          { id: "c2", track: "مسار ب", kind: "رقمي", n1: 45, docs: {}, bag: C.parseItems("كاب | عدد | 1 | 25"), w1: 50, w2: 30, w3: 10 }];
        s.purchaseOrders = [];
        const st = C.stats(), dm = C.demand();
        ok("المناهج: الأصناف تُحلَّل، والكلفة والاحتياج يُحسبان بعدد المتدربين، وأوزان الدرجات الخاطئة تُكشف", C.parseItems("س | عدد | 3 | 10")[0].qty === 3 && C.bagCost(s.curriculum[0]) === 850 && st.n === 2 && st.trainees === 142 && st.cost === 850 * 97 + 25 * 45 && st.items === 3 && st.badW === 1 && st.missing === 16 - 2
          && dm.find((x) => x.name === "كاب").qty === 2 * 97 + 45 && dm.find((x) => x.name === "كاب").tracks === 2 && st.full === 0, JSON.stringify([st, dm.length]));
        C._scope("n2"); const st2 = C.stats(); C._scope("n1");
        document.querySelector('#primary-nav [data-view="curriculum"]').click(); await wait(80);
        const t1 = document.querySelectorAll("#cur-stats .ts-card").length, t2 = document.querySelectorAll("#cur-tracks .ts-card").length, r1 = document.querySelectorAll("#cu-list > tbody > tr").length;
        C._edit("c1"); C.render(); window.confirm = () => true; document.querySelector('[data-cu="topo"][data-id="c1"]').click(); await wait(40);
        const o = (s.purchaseOrders || [])[0]; C._scope("");
        ok("المناهج: المربعات والجدول، ومسودة الشراء بكميات الحقيبة × المتدربين لمرحلة واحدة", t1 === 5 && t2 === 2 && r1 === 2 && st2.trainees === 48 && !!o && o.status === "draft" && o.items.length === 3 && o.items[0].qty === 49 && o.items[1].qty === 98 && o.track === "مسار أ", JSON.stringify([t1, t2, r1, st2.trainees, o && o.items]));
        window.confirm = oc5; if (cu0 === undefined) delete s.curriculum; else s.curriculum = cu0; if (po1 === undefined) delete s.purchaseOrders; else s.purchaseOrders = po1; App.store.save(); }
      { const s = App.store.get(), ad0 = s.admissions, is0 = s.interviewSessions, A = App.admissions, d = App.ui.todayISO(), plus = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), oc4 = window.confirm;
        A._stage("مرحلة اختبار");
        s.admissions = [{ id: "a1", stage: "مرحلة اختبار", track: "م1", seats: 200, appsM: 1000, appsF: 0, disabled: 90, candM: 300, candF: 0, interviewed: 100, accepted: 50, waitlist: 10, rejected: 40 },
          { id: "a2", stage: "مرحلة اختبار", track: "م2", seats: 50, appsM: 100, appsF: 140, disabled: 24, candM: 37, candF: 37, interviewed: 20, accepted: 10, waitlist: 5, rejected: 5 }, { id: "a3", stage: "أخرى", track: "م1", seats: 999 }];
        s.interviewSessions = [{ id: "i1", stage: "مرحلة اختبار", track: "م1", kind: "مقابلة", date: plus(0), time: "09:00", group: "المجموعة الأولى", count: 30 }, { id: "i2", stage: "مرحلة اختبار", track: "م2", kind: "اختبار نظري", date: plus(5) }, { id: "i3", stage: "مرحلة اختبار", track: "م2", kind: "اختبار عملي", date: plus(-3) }, { id: "i4", stage: "أخرى", track: "م1", kind: "مقابلة", date: plus(0) }];
        const st = A.stats(), al = A.alerts(d), nal = App.coord.needs(d).filter((x) => x.group === "القبول");
        ok("القبول: قمع المقاعد والطلبات والمرشحين والمقبولين لمرحلة واحدة، وجلسات اليوم من كل المراحل تنبّه", st.tracks === 2 && st.seats === 250 && st.apps === 1240 && st.appsM === 1100 && st.appsF === 140 && st.cand === 374 && st.accepted === 60 && st.left === 190 && st.disabled === 114 && st.interviewed === 120 && st.wait === 15 && st.rejected === 45
          && st.sessions === 3 && st.upcoming === 2 && st.today === 1 && st.week === 2 && st.next.id === "i1" && al.length === 2 && nal.length === 2 && nal.every((x) => x.title.startsWith("مقابلة")), JSON.stringify([st, al.length, nal.length]));
        document.querySelector('#primary-nav [data-view="admissions"]').click(); await wait(80);
        const c1 = document.querySelectorAll("#acc-stats .ts-card").length, c2 = document.querySelectorAll("#acc-tracks .ts-card").length, r1 = document.querySelectorAll("#ac-list > tbody > tr").length, sr = document.querySelectorAll("#as-list > tbody > tr").length;
        document.getElementById("ac-track").value = "م2"; document.getElementById("ac-seats").value = "60"; document.getElementById("ac-accepted").value = "12"; document.getElementById("ac-interviewed").value = "20"; document.querySelector('[data-ac="save"]').click(); await wait(40);
        const m2 = s.admissions.find((x) => x.id === "a2");
        document.getElementById("ac-track").value = "م3"; document.getElementById("ac-accepted").value = "9"; document.getElementById("ac-interviewed").value = "3"; document.querySelector('[data-ac="save"]').click(); await wait(40);
        document.getElementById("as-track").value = "م3"; document.getElementById("as-date").value = plus(9); document.querySelector('[data-ac="sesave"]').click(); await wait(40);
        window.confirm = () => true; document.querySelector('#as-list [data-ac="sedel"][data-id="i3"]').click(); await wait(40);
        ok("القبول: المربعات والجداول، والحفظ على مسار قائم يحدّثه، ويُرفض المقبولون الأكثر ممن قوبلوا، والجلسة تُضاف وتُحذف",
          c1 === 6 && c2 === 2 && r1 === 3 && sr === 3 && s.admissions.length === 3 && m2.seats === 60 && m2.accepted === 12 && m2.appsF === 140 && m2.candM === 37 && !s.admissions.some((x) => x.track === "م3") && s.interviewSessions.some((x) => x.track === "م3") && !s.interviewSessions.some((x) => x.id === "i3") && s.interviewSessions.length === 4, JSON.stringify([c1, c2, r1, sr, s.admissions.length, m2.seats, s.interviewSessions.length]));
        window.confirm = oc4; A._stage(""); if (ad0 === undefined) delete s.admissions; else s.admissions = ad0; if (is0 === undefined) delete s.interviewSessions; else s.interviewSessions = is0; App.store.save(); }
      { const s = App.store.get(), po0 = s.purchaseOrders, su0 = s.suppliers, P = App.purchases, d = App.ui.todayISO(), plus = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), oc3 = window.confirm, od3 = App.ui.download;
        const it = (qty, price) => [{ name: "صنف", unit: "عدد", qty, price }];
        s.suppliers = [{ id: "s1", name: "مورد أ", track: "م1", phone: "059" }, { id: "s2", name: "مورد ب" }];
        s.purchaseOrders = [{ id: "o1", date: plus(-5), desc: "طلب 1", track: "م1", supplier: "s1", status: "wait", items: [{ name: "أ", unit: "عدد", qty: 2, price: 100 }, { name: "ب", unit: "", qty: 1, price: 50 }] },
          { id: "o2", date: plus(-1), desc: "طلب 2", track: "م1", status: "ok", needBy: plus(-2), items: it(3, 10) }, { id: "o3", date: plus(-9), desc: "طلب 3", track: "م2", status: "done", items: it(1, 20) }, { id: "o4", date: plus(0), desc: "طلب 4", status: "draft", items: [] }];
        const ps = P.stats(), pi = P.parseItems("جهاز | عدد | 2 | 150\nمقص\nلاب\tعدد\t1\t5"), pa = App.coord.needs(d).filter((x) => x.group === "المشتريات");
        ok("المشتريات: الإحصاء والأصناف المنسوخة والتنبيهات", ps.wait === 1 && ps.waitSum === 250 && ps.oldWait === 5 && ps.run === 1 && ps.runSum === 30 && ps.late === 1 && ps.done === 1 && ps.doneSum === 20 && ps.draft === 1 && ps.suppliers === 2 && ps.tracks === 1 && ps.noPhone === 1
          && pi.length === 3 && pi[0].qty === 2 && pi[0].price === 150 && pi[1].qty === 1 && pi[2].price === 5 && P.totalOf(s.purchaseOrders[0]) === 250 && pa.some((x) => x.tone === "bad" && x.title.startsWith("طلب 2")) && pa.some((x) => x.tone === "warn" && x.title.startsWith("طلب 1")), JSON.stringify([ps, pi.length, pa.map((x) => x.tone + x.title)]));
        document.querySelector('#primary-nav [data-view="purchases"]').click(); await wait(80);
        const c1 = document.querySelectorAll("#pur-stats .ts-card").length, c2 = document.querySelectorAll("#pur-tracks .ts-card").length, rw = () => document.querySelectorAll("#pu-list > tbody > tr").length, r0 = rw();
        document.querySelector('#pur-stats [data-pu="filter"][data-k="wait"]').click(); await wait(40); const r1 = rw();
        document.querySelector('#pur-stats [data-pu="filter"][data-k="wait"]').click(); await wait(40);
        ok("المشتريات: مربعات الحالات والمسارات، والضغط على مربع يصفّي القائمة ثم يعيدها", c1 === 5 && c2 === 3 && r0 === 4 && r1 === 1 && rw() === 4, JSON.stringify([c1, c2, r0, r1, rw()]));
        document.getElementById("pu-desc").value = "طلب جديد"; document.getElementById("pu-items").value = "x | عدد | 2 | 10"; document.getElementById("pu-status").value = "wait"; document.querySelector('[data-pu="save"]').click(); await wait(40);
        const sel = document.querySelector('[data-pu-st="o4"]'); sel.value = "done"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(40);
        let got = null; App.ui.download = (n, b) => { got = { n, size: b.size }; }; document.querySelector('[data-pu="word"][data-id="o1"]').click(); for (let i = 0; i < 20 && !got; i++) await wait(100);
        ok("المشتريات: الحفظ بالحالة والمبلغ، و«وُرّد» يسجّل تاريخ التوريد، وملف Word للطلب", s.purchaseOrders.length === 5 && P.totalOf(s.purchaseOrders[4]) === 20 && s.purchaseOrders[4].status === "wait" && s.purchaseOrders[3].deliveredAt === d && !!got && /\.docx$/.test(got.n) && got.size > 1000, JSON.stringify([s.purchaseOrders.length, s.purchaseOrders[3].deliveredAt, got]));
        document.querySelector('[data-pu="tab"][data-k="sup"]').click(); await wait(40); document.getElementById("su-name").value = "مورد جديد"; document.getElementById("su-phone").value = "0591"; document.querySelector('[data-pu="supsave"]').click(); await wait(40);
        window.confirm = () => true; document.querySelector('#su-list [data-pu="supdel"][data-id="s1"]').click(); await wait(40);
        ok("المشتريات: إضافة مورّد، وحذفه يفكّ ارتباطه من الطلبات دون حذفها", s.suppliers.length === 2 && s.suppliers.some((x) => x.name === "مورد جديد") && s.purchaseOrders[0].supplier === "" && s.purchaseOrders.length === 5, JSON.stringify([s.suppliers.length, s.purchaseOrders[0].supplier]));
        document.querySelector('[data-pu="tab"][data-k="orders"]').click(); await wait(30);
        window.confirm = oc3; App.ui.download = od3; if (po0 === undefined) delete s.purchaseOrders; else s.purchaseOrders = po0; if (su0 === undefined) delete s.suppliers; else s.suppliers = su0; App.store.save(); }
      { const s = App.store.get(), l0 = s.licenses, L = App.licenses, d = App.ui.todayISO(), plus = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), op = window.prompt;
        s.licenses = [{ id: "a", name: "رخصة أ", expires: plus(400), file: "x" }, { id: "b", name: "رخصة ب", expires: plus(20) }, { id: "c", name: "رخصة ج", expires: plus(-5) }, { id: "e", name: "رخصة د" }];
        const st = L.stats(), al = L.alerts().map((o) => o.x.id).join();
        document.querySelector('#primary-nav [data-view="licenses"]').click(); await wait(80);
        const cards = document.querySelectorAll("#lic-stats .ts-card").length, first = (document.querySelector("#lc-list tbody tr") || {}).className;
        ok("التراخيص: الحالة من تاريخ الانتهاء، والمنتهي أولاً وفي التنبيهات", st.ok === 1 && st.soon === 1 && st.bad === 1 && st.open === 1 && al === "c,b" && cards === 4 && first === "lc-bad" && App.coord.needs(d).some((x) => x.group === "التراخيص" && x.title === "رخصة ج"), JSON.stringify([st.ok, st.soon, st.bad, st.open, al, cards, first]));
        window.prompt = () => plus(300); document.querySelector('#lc-list [data-lc="renewed"][data-id="c"]').click(); await wait(40);
        document.getElementById("lc-name").value = "رخصة هـ"; document.getElementById("lc-expires").value = plus(90); document.querySelector('[data-lc="save"]').click(); await wait(40);
        const c = s.licenses.find((x) => x.id === "c");
        ok("التراخيص: «جُدّدت» يحفظ الانتهاء الجديد والسابق، والنموذج يضيف وثيقة", c.expires === plus(300) && c.history.length === 1 && L.stateOf(c).k === "ok" && s.licenses.length === 5 && s.licenses[4].name === "رخصة هـ", JSON.stringify(c));
        window.prompt = op; if (l0 === undefined) delete s.licenses; else s.licenses = l0; App.store.save(); }
      { const H = App.admReports._core.HDR(), s = App.store.get(), st0 = H.staff, mt0 = H.staffMeta, f0 = s.staffFiles, SF = App.staffFiles, oc2 = window.confirm;
        H.staff = "أ\nب\nج"; H.staffMeta = { "ج": { to: "2020-01-01" }, "ب": { to: new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10) } }; s.staffFiles = { "أ": { kind: "مدرب", job: "مدرب", phone: "1", docs: { cv: "2026-01-01" } } };
        document.querySelector('#primary-nav [data-view="staff"]').click(); await wait(80);
        const st = SF.stats(), cards = document.querySelectorAll("#staff-stats .ts-card").length, rows = () => document.querySelectorAll("#sf-list tbody tr").length, r0 = rows();
        ok("الموظفون والمدربون: مربعات الفريق، ومن انتهى عمله خارج القائمة", cards === 5 && st.n === 2 && st.trainers === 1 && st.staff === 1 && st.left === 1 && st.docsMiss === 2 && r0 === 2, JSON.stringify([cards, st, r0]));
        document.querySelector('#sf-list [data-n="ب"]').click(); await wait(60); const job = document.querySelector('#sf-profile [data-sf-f="job"]'); job.value = "محاسب"; job.dispatchEvent(new Event("change", { bubbles: true })); await wait(40);
        const doc = document.querySelector('#sf-profile [data-sf-doc="conduct"]'); doc.click(); await wait(40);
        document.getElementById("sf-new").value = "د"; document.querySelector('[data-sf="add"]').click(); await wait(40);
        ok("الموظفون والمدربون: الملف يحفظ الوظيفة والوثائق، والإضافة تدخل أسماء الدوام", s.staffFiles["ب"].job === "محاسب" && !!s.staffFiles["ب"].docs.conduct && /\nد$/.test(H.staff) && App.staffAtt.roster().includes("د") && !!document.getElementById("sf-profile"), H.staff);
        { H.staff = "سعيد محمد أبو عبد الله"; H.staffMeta = {}; s.staffFiles = { "سعيد محمد أبو عبد الله": { job: "قديمة" } };
          App.fill.preview(SF.plan(App.fill.parse(JSON.stringify({ app: "tamkeen-fill", page: "staff", records: [{ name: "سعيد أبو عبدالله", job: "جديدة", phone: "0590000000", from: "2026-05-01", docs: { cv: "2026-08-01" } }, { name: "منى سالم", kind: "مدرب", job: "مدربة" }] }), "staff")), () => {}); await wait(40);
          const dlg = document.getElementById("fill-dlg"), shownF = !!dlg && dlg.querySelectorAll(".fill-row").length === 2; dlg.querySelector('[data-f="ok"]').click(); await wait(40);
          const x = s.staffFiles["سعيد محمد أبو عبد الله"]; let wrong = false; try { App.fill.parse('{"app":"tamkeen-fill","page":"media","records":[]}', "staff"); } catch (e) { wrong = true; }
          ok("تعبئة من ملف: معاينة ثم ملء الفارغ فقط، ويطابق الاسم المسجَّل، وملف صفحة أخرى يُرفض", shownF && x.job === "قديمة" && x.phone === "0590000000" && x.docs.cv === "2026-08-01" && H.staffMeta["سعيد محمد أبو عبد الله"].from === "2026-05-01" && s.staffFiles["منى سالم"].kind === "مدرب" && App.staffAtt.roster().length === 2 && wrong && !document.getElementById("fill-dlg"), JSON.stringify([shownF, x, App.staffAtt.roster(), wrong])); }
        H.staff = st0; H.staffMeta = mt0; if (f0 === undefined) delete s.staffFiles; else s.staffFiles = f0; App.store.save(); window.confirm = oc2; }
      { const gs = [...document.querySelectorAll("#primary-nav > .nav-group")].map((g) => g.dataset.group), top = [...document.querySelectorAll('.nav-group[data-group="main"] button[data-view]')].map((b) => b.dataset.view), n = document.querySelectorAll("#primary-nav button[data-view]").length;
        ok("القائمة: أقسام حسب مسار المشروع، واليومي أولها", gs.join() === "main,setup,team,training,reports,comms,system" && top.includes("coord") && top.includes("admreports") && n === 44 && !!document.querySelector('.nav-group[data-group="team"] [data-view="staffatt"]'), gs.join() + " " + n); }
      K.forEach((k) => { if (keep[k] === undefined) delete s[k]; else s[k] = keep[k]; }); App.store.save(); window.confirm = oc;
      [["tamkeen-admin:gather-log", keepLog], ["tamkeen-admin:backup-at", keepBk]].forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
      await tabTo("today"); }
    { const s = App.store.get(), keepS = s.centerSummary, cc = App.centerCmd, real = cc.autoGather, pk = localStorage.getItem("tamkeen-admin:track-stats-stage"); localStorage.removeItem("tamkeen-admin:track-stats-stage"); s.centerSummary = { att: { at: "2026-12-13T09:00:00Z", tracks: {}, total: {} } };
      const R = (track, stage, sex, n) => Array.from({ length: n }, () => ({ track, stage, sex }));
      document.querySelector('.nav button[data-view="coord"]').click(); App.coord.go("today"); await wait(80);
      const box = () => document.getElementById("track-stats"), cards = () => [...box().querySelectorAll(".ts-card")].map((c) => c.querySelector("h4").textContent + ":" + c.querySelector(".ts-n span").textContent + ":" + [...c.querySelectorAll("dl:not(.ts-g) dd")].map((x) => x.textContent).join("/"));
      let mode = ""; cc.autoGather = async (m) => { mode = m; App.trackStats.keep(R("مسار الحلاقة", "المرحلة الثالثة", "ذكر", 3).concat(R("التجميل المرحلة الثالثة", "المرحلة الثالثة", "أنثى", 5), R("التسويق", "المرحلة الثالثة", "ذكر", 1), R("التسويق", "المرحلة الثالثة", "أنثى", 1), R("التسويق", "المرحلة الثالثة", "", 1), R("الحلاقة", "المرحلة الثانية", "ذكر", 4))); };
      box().querySelector('[data-ts="sync"]').click(); await wait(80);
      const c3 = cards().join(" "), cols = [...box().querySelectorAll(".ts-card")].map((c) => c.getAttribute("style"));
      ok("مربعات المسارات: العدد والذكور والإناث لأحدث مرحلة، ولكل مسار لون", mode === "trackcount" && c3 === "التجميل:5:0/5 التسويق:3:1/1/1 الحلاقة:3:3/0" && new Set(cols).size === 3 && !!s.centerSummary.att, mode + " " + c3);
      box().querySelector('[data-stage="كل المراحل"]').click(); await wait(50);
      ok("مربعات المسارات: «كل المراحل» تجمع، والمجموع صحيح", cards().includes("الحلاقة:7:7/0") && /المجموع 15 · ذكور 8 · إناث 6 · غير محدد 1/.test(box().querySelector(".ts-total").textContent), cards().join(" ") + box().querySelector(".ts-total").textContent);
      cc.autoGather = async () => { throw new Error("لم تردّ الإضافة"); }; box().querySelector('[data-ts="sync"]').click(); await wait(80);
      ok("مربعات المسارات: عند الفشل يظهر السبب وتبقى الأعداد", /لم تردّ الإضافة/.test(box().textContent) && cards().length === 3 && !box().querySelector('[data-ts="sync"]').disabled);
      { const ag = App.centerAgent, kA = { run: ag.run, isReady: ag.isReady, version: ag.version }, en0 = cc.state.enrich; let sent = null;
        const z = new window.JSZip(), H = ["رقم الطالب", "اسم الطالب", "رقم الهوية", "الجنس", "الدورة الحالية", "المسار الحالي", "المجموعة الحالية", "الحالة الاجتماعية للمتقدم", "الحالة الصحية", "الوضع الصحي للمتقدم"];
        const rows = [["بيانات الطلاب"], H, ["S1", "متدرب أول", "900000001", "ذكر", "الحلاقة المرحلة الثالثة", "مسار الحلاقة", "S3G1", "أعزب", "سليم / سليمة", ""], ["S2", "متدربة ثانية", "900000002", "أنثى", "", "التجميل", "S3G2", "أعزب", "-", "ذوي إعاقة"], ["S3", "متدرب ثالث", "900000003", "ذكر", "الحلاقة المرحلة الثانية", "مسار الحلاقة", "", "أعزب", "-", ""]];
        z.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
        const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", pkg = "http://schemas.openxmlformats.org/package/2006/relationships", hd = '<?xml version="1.0" encoding="UTF-8"?>';
        z.file("_rels/.rels", hd + '<Relationships xmlns="' + pkg + '"><Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>');
        z.file("xl/workbook.xml", hd + '<workbook xmlns="' + main + '" xmlns:r="' + rel + '"><sheets><sheet name="الطلاب" sheetId="1" r:id="rId1"/></sheets></workbook>');
        z.file("xl/_rels/workbook.xml.rels", hd + '<Relationships xmlns="' + pkg + '"><Relationship Id="rId1" Type="' + rel + '/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
        z.file("xl/worksheets/sheet1.xml", hd + '<worksheet xmlns="' + main + '"><sheetData>' + rows.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((v, j) => '<c r="' + String.fromCharCode(65 + j) + (i + 1) + '" t="inlineStr"><is><t>' + v + "</t></is></c>").join("") + "</row>").join("") + "</sheetData></worksheet>");
        const b64 = await z.generateAsync({ type: "base64" });
        ag.isReady = () => true; ag.version = () => "1.6.2"; ag.run = async (c) => { sent = c; const r = [{ type: "export", b64, name: "x.xlsx" }]; return { results: r }; };
        let err = ""; try { await real("trackcount", {}); } catch (e) { err = e.message; }
        Object.assign(ag, kA); const sx = JSON.stringify((s.centerSummary.sex || {}).stages);
        ok("مربعات المسارات: الجلب أمر تصدير واحد للحاليين، ويُحفظ أعداداً بلا أسماء ولا هويات", !err && sent && sent.length === 1 && sent[0].type === "export" && sent[0].params.status === "active" && sx === JSON.stringify({ "المرحلة الثالثة": { "الحلاقة": { m: 1, f: 0, u: 0, g1: 1, g2: 0, gx: 0, g0: 0, d: 0, hu: 0 }, "التجميل": { m: 0, f: 1, u: 0, g1: 0, g2: 1, gx: 0, g0: 0, d: 1, hu: 0 } }, "المرحلة الثانية": { "الحلاقة": { m: 1, f: 0, u: 0, g1: 0, g2: 0, gx: 0, g0: 1, d: 0, hu: 1 } } }) && !/متدرب|9000000/.test(JSON.stringify(s.centerSummary)) && cc.state.enrich === en0, err + " " + sx + " " + JSON.stringify(sent)); }
      { const k = App.trackStats._groupKey, got = ["S3G1", "S3G2 - د. أحمد", "G1", "S3G1 اسراء خليل", "المجموعة الأولى", "المجموعة الاولى ورود بركات", "المجموعة الثانية", "الثانية", "S3G10", "S3G3", "", "-"].map(k).join();
        ok("مربعات المسارات: تُعرف المجموعة من رمزها أو اسمها", got === "g1,g2,g1,g1,g1,g1,g2,g2,gx,gx,g0,g0", got);
        App.coord.go("today"); const g = () => [...box().querySelectorAll(".ts-card")].map((c) => [...c.querySelectorAll(".ts-g dd")].map((x) => x.textContent).join("/") + ((c.querySelector(".ts-rest") || {}).textContent || "")).join(" | ");
        const dis = () => [...box().querySelectorAll(".ts-d b")].map((x) => x.textContent).join("/"), d1 = dis(), rest1 = box().querySelector(".ts-rest") ? box().querySelector(".ts-rest").textContent : "";
        s.centerSummary.sex.stages["المرحلة الثالثة"]["التجميل"] = { m: 0, f: 4, u: 0, g1: 2, g2: 2, gx: 0, g0: 0, d: 0, hu: 4 }; App.coord.go("today"); const d2 = dis(); s.centerSummary.sex.stages["المرحلة الثالثة"]["التجميل"] = { m: 0, f: 1, u: 0, g1: 0, g2: 1, gx: 0, g0: 0, d: 1, hu: 0 }; App.coord.go("today");
        ok("مربعات المسارات: عدد ذوي الإعاقة، و«—» إن لم يُعرف الوضع الصحي لأحد", d1 === "0/1" && /1 وضعهم الصحي غير مسجّل/.test(rest1) && d2 === "—/0", d1 + " " + rest1 + " " + d2);
        const all = g().replace(/ · 1 وضعهم الصحي غير مسجّل/, ""); s.centerSummary.sex.stages = { "المرحلة الثالثة": { "الحلاقة": { m: 3, f: 0, u: 0 } } }; App.coord.go("today"); const oldG = g();
        ok("مربعات المسارات: مربعا المجموعة الأولى والثانية، والأعداد القديمة تطلب التحديث", all === "1/01 بلا مجموعة | 0/1" && oldG === "—/—" && /ليظهر عدد المجموعتين وذوي الإعاقة/.test(box().textContent), all + " || " + oldG); }
      { const T = App.trackStats, ag = App.centerAgent, kr = ag.isReady, ks = ag.scheduled, A = "tamkeen-admin:track-stats-auto", Y = "tamkeen-admin:track-stats-try", a0 = localStorage.getItem(A), y0 = localStorage.getItem(Y), at = (h, m) => new Date(2031, 2, 4, h, m || 0); let n = 0, fail = true;
        localStorage.removeItem(A); localStorage.removeItem(Y); ag.isReady = () => true; cc.autoGather = async (m) => { n++; if (m !== "trackcount" || fail) throw new Error("سجّل دخولك"); s.centerSummary.sex = { at: at(9, 40).toISOString(), stages: { "المرحلة الثالثة": { "الحلاقة": { m: 1, f: 0, u: 0, g1: 1, g2: 0, gx: 0, g0: 0, d: 0, hu: 0 } } } }; };
        s.centerSummary.sex.at = new Date(2031, 2, 3, 9, 5).toISOString(); App.coord.go("today");
        ag.scheduled = (fn, k) => (k === "trackcount" && T.autoOn() ? cc.autoGather("trackcount", {}) : Promise.reject(new Error("غير مفعّل")));   // الوكيل هنا وهمي؛ الحارس الحقيقي في full.js
        let refused = ""; try { await ag.scheduled(null, "trackcount"); } catch (e) { refused = e.message; }
        const off = await T._tick(at(9, 5)), def = !box().querySelector("[data-ts-auto]").checked;
        box().querySelector("[data-ts-auto]").click(); await wait(50);
        const early = await T._tick(at(8, 59)), first = await T._tick(at(9, 1)), shown = /لم يكتمل التحديث اليومي/.test(box().textContent), soon = await T._tick(at(9, 10)); fail = false;
        const second = await T._tick(at(9, 40)), again = await T._tick(at(11)), tomorrow = T._due(new Date(2031, 2, 5, 9, 0));
        ok("مربعات المسارات: التحديث اليومي 9 صباحاً — معطّل حتى يُفعَّل، مرة في اليوم، ويعيد بعد نصف ساعة إن فشل", /غير مفعّل/.test(refused) && !off && def && !early && first && shown && !soon && second && !again && tomorrow && n === 2, [refused, off, def, early, first, shown, soon, second, again, tomorrow, n].join(" "));
        box().querySelector("[data-ts-auto]").click(); const stopped = !T.autoOn() && !T._due(new Date(2031, 2, 5, 9, 0)); ok("مربعات المسارات: إزالة العلامة توقف التحديث اليومي", stopped);
        ag.isReady = kr; ag.scheduled = ks; [[A, a0], [Y, y0]].forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }); }
      cc.autoGather = real; if (keepS) s.centerSummary = keepS; else delete s.centerSummary; App.store.save(); if (pk) localStorage.setItem("tamkeen-admin:track-stats-stage", pk); else localStorage.removeItem("tamkeen-admin:track-stats-stage"); App.coord.go("today"); }
    { const C = App.coord, s = App.store.get(), K = ["tasks", "stagePlans", "coordRoutines", "coordIssues", "coordTrend", "coordSnooze", "absentLog"], keep = {}, realRisk = App.centerCmd.attRisk;
      K.forEach((k) => { keep[k] = s[k]; delete s[k]; }); s.tasks = []; s.stagePlans = [];
      C.addRoutine("قراءة المركز", "", "weekly", 4, "2026-12-01");
      const thu = C.followUps("2026-12-14").filter((x) => x.kind === "routine");
      ok("المنسق: المهمة الأسبوعية تظهر بموعد آخر خميس", thu.length === 1 && thu[0].due === "2026-12-10", JSON.stringify(thu));
      C.finish("routine", thu[0].id);
      ok("المنسق: «تم» يخفي المتكررة إلى موعدها التالي", !C.followUps().some((x) => x.kind === "routine") && C.occurrence(s.coordRoutines[0], "2030-01-05") === "2030-01-03", "");
      C.addIssue("مشكلة المكيّف", "", "أُبلغت الصيانة");
      ok("المنسق: المشكلة المفتوحة تظهر وتختفي بحلّها", C.needs().some((x) => x.group === "المشكلات") && (C.setIssue(s.coordIssues[0].id, "status", "solved"), !C.needs().some((x) => x.group === "المشكلات")) && !!s.coordIssues[0].solvedAt, "");
      C.addTask("يؤجَّل", "", "2026-01-01");
      const key = C.needs().find((x) => x.title === "يؤجَّل").key; C.snooze(key);
      ok("المنسق: «أجّل للغد» يخفي السطر اليوم ويعيده غداً", !C.needs().some((x) => x.key === key) && C.needs("2099-01-01").some((x) => x.key === key), key);
      const who = { stu: "900", name: "متدرب تجريبي", track: "النجارة", count: 5, lastAbsent: "2026-12-10" };
      App.centerCmd.attRisk = () => ({ thr: 3, ago: "قبل ساعة", at: "2026-12-13", list: [who] });
      document.querySelector('.nav button[data-view="coord"]').click(); await wait(200);
      document.querySelector('#co-body [data-co-tab="absent"]').click(); await wait(100);
      const row = document.querySelector("#co-absent tbody tr"), before = C.needsCall(who);
      row.querySelector("input").value = "لا يجيب"; row.querySelector('[data-co="absent"]').click(); await wait(100);
      ok("المنسق: متابعة المتغيّب تُسجَّل، وتعود إن غاب بعدها", before && !C.needsCall(who) && C.needsCall(Object.assign({}, who, { lastAbsent: "2099-01-01" })) && /لا يجيب/.test(document.getElementById("co-absent").textContent), "");
      s.coordTrend = { "2026-12-05": { flagged: 3 } }; C.record("2026-12-14");
      const cmp = C.compare("2026-12-14").find((x) => x.label === "تجاوزوا حد الغياب");
      ok("المنسق: المقارنة الأسبوعية", cmp && cmp.v === 1 && cmp.p === 3 && cmp.better === "up", JSON.stringify(cmp));
      C.addTask("عاجل للإدارة", "", "2026-01-01");
      ok("المنسق: خلاصة اليوم", /خلاصة يوم/.test(C.digest()) && /عاجل للإدارة/.test(C.digest()), C.digest());
      const doc = await (await window.JSZip.loadAsync(await C.report("2026-01-01", App.ui.todayISO(), ""))).file("word/document.xml").async("string");
      ok("المنسق: التقرير يضم المتغيّبين والمشكلات", doc.includes("متدرب تجريبي") && doc.includes("مشكلة المكيّف") && doc.includes("المقارنة الأسبوعية"), "");
      for (const t of ["issues", "follow", "today"]) { document.querySelector('#co-body [data-co-tab="' + t + '"]').click(); await wait(80); }
      ok("المنسق: التبويبات ترسم", !!document.querySelector("#co-body .co-kpis") && !!document.querySelector('#co-body [data-co="digest"]'), "");
      App.centerCmd.attRisk = realRisk; K.forEach((k) => { if (keep[k] === undefined) delete s[k]; else s[k] = keep[k]; }); App.store.save();
      document.querySelector('.nav button[data-view="converter"]').click(); await wait(200); }
    { const s = App.store.get(), keep = s.centerSummary; delete s.centerSummary;
      const t = App.centerCmd.trainees({ at: "2026-12-13T09:00:00Z", students: [{ track: "مسار النجارة", present: 3, late: 0, absent: 1, excused: 0 }] },
        { at: "2026-12-13T10:00:00Z", kind: "pick", picks: ["pre", "pledge"], rows: [{ track: "النجارة", flags: { pledge: true } }, { track: "النجارة", flags: { pre: true, pledge: true } }], extra: { targetsBy: { "النجارة|الأولى": 4 } } });
      ok("أرقام المركز: حضور وتعهد واستبيان لكل مسار من القراءتين", t.att.tracks["النجارة"] === 75 && t.pledge.tracks["النجارة"] === 2 && t.survey.tracks["النجارة"] === 1 && t.pledge.total["النجارة"] === 4, JSON.stringify(t));
      const real = App.centerCmd.trainees; App.centerCmd.trainees = () => t;
      const c = App.dashboard.centre(); App.centerCmd.trainees = () => ({});
      const kept = App.dashboard.centre();
      ok("أرقام المركز: تُحفظ أعداداً وتبقى بعد قراءة أخرى", c.stats.noPledge === 2 && c.tracks[0].pledgePct === 50 && c.tracks[0].attendance === 75 && kept.stats.noPledge === 2 && !/name/.test(JSON.stringify(s.centerSummary)), JSON.stringify(c));
      App.centerCmd.trainees = real; if (keep) s.centerSummary = keep; else delete s.centerSummary; App.store.save(); }
    // الفترة تلقائياً: سبع خانات، ثم الطبعة التالية بعد آخر يوم لكل مجموعة
    { await set("conv-dates-start", "2026-12-13");
      const rows = D.plan([{ id: "g1", label: "الأولى", keys: [] }, { id: "g2", label: "الثانية", keys: [] }].map((b, i) => Object.assign(b, { keys: [Object.keys(st.groupWeekdays).find((k) => (i ? /S3G2/ : /S3G1/).test(k))] })));
      ok("الفترة تلقائياً: «إلى تاريخ» يكتمل به عدد خانات التاريخ لكل مجموعة", rows[0].dates.length === 7 && rows[1].dates.length === 7 && st.datesEnd === rows[1].dates[6] && rows[0].dates[6] === "2026-12-27" && rows[1].dates[6] === "2027-01-04", JSON.stringify(rows.map((r) => r.dates)) + " " + st.datesEnd);
      D.remember(); const after = D.plan(rows.map((r) => ({ id: r.id, label: r.label, keys: r.keys })));
      ok("الفترة تلقائياً: الطبعة التالية تبدأ بعد آخر تاريخ طُبع لكل مجموعة", after[0].start === "2026-12-28" && after[1].start === "2027-01-05" && st.datesStart === "2026-12-28" && after[0].dates[0] === "2026-12-29", JSON.stringify(after.map((r) => [r.start, r.dates[0]]))); }
    Object.assign(st, { datesEnabled: false, datesStart: "", datesEnd: "", datesWeekdays: [], groupWeekdays: {}, datesManualStart: false, datesManualEnd: false });
    if (old === null) localStorage.removeItem(key); else localStorage.setItem(key, old);
    document.querySelector('.nav button[data-view="dashboard"]').click(); await wait(100);
  }

  // كشف تعهد استلام الحقيبة: الطلاب من النظام ← أوراق مرقّمة (5-1) (5-2) ← Word وطباعة
  {
    const oldRun = agent.run; let plSentStatus = "";
    const names = ["ياسمين خالد", "أحمد علي", "الجوهرة محمد", "إسراء حسن", "بشرى سعد", "سمر فريد", "ليلى حسن", "نورة خالد", "هدى سالم", "منى يوسف", "رنا عادل", "دانة ماجد", "ريم فهد", "جود سامر", "لجين ناصر", "تالا بسام", "غدير نايف", "سارة مازن", "عبير وليد", "فرح زياد"];
    agent.run = async (cmds) => { plSentStatus = (cmds[0].params || {}).status; return { results: cmds.map((cm) => ({ type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية"], rows: names.map((n, k) => ({ cells: [n, String(300 + k), "G1", "10" + String(10000000 + k)] })) })) }; };
    c.state.mode = "pledge"; c.state.groups = []; c.state.pledge = Object.assign(c.state.pledge, { tracks: ["1"], stages: [], status: "graduated", students: null, opts: null }); c.state.wideLimit = 100000; c.state.wide = null; c.render();
    ok("تبويب كشف التعهد: الحقول والأزرار", !!b.querySelector('[data-pl="preamble"]') && !!b.querySelector('[data-cc="run-pledge"]') && b.querySelector('[data-cc="pledge-print"]').disabled, "view");
    b.querySelector('[data-cc="run-pledge"]').click();
    for (let i = 0; i < 40 && !c.state.pledge.students && !c.state.resultError; i++) await wait(100); await wait(200);
    ok("الطلبة المتخرجون فقط: يُرسَل status=graduated", plSentStatus === "graduated" && !!b.querySelector('[data-pledge="status"]') && b.querySelector('[data-pledge="status"]').value === "graduated", plSentStatus);
    ok("جُلب 20 طالباً من النظام", !!c.state.pledge.students && c.state.pledge.students.length === 20, JSON.stringify({ n: c.state.pledge.students && c.state.pledge.students.length, err: c.state.resultError }));
    // الافتراضي: ترقيم حسب عدد الأوراق. 20 طالباً بـ15 صفاً في الورقة ← ورقتان (2-1) و(2-2)
    c.state.pledge.opts = Object.assign({}, App.pledgeSheet.DEFAULTS, { perPage: 15, autoFit: false }); c.render();
    ok("المعاينة النصية: 20 طالباً ← ورقتان", /20 طالباً/.test(b.querySelector("#cc-pledge").textContent) && /2 ورقة/.test(b.querySelector("#cc-pledge").textContent), b.querySelector("#cc-pledge .cc-alert") && b.querySelector("#cc-pledge .cc-alert").textContent);
    const built = App.pledgeSheet.build(c.state.pledge.students, c.state.pledge.opts);
    const mt = built.blocks.filter((x) => x.kind === "pagenum").map((x) => x.text).join();
    ok("ترقيم الورقتين (2-1) و(2-2) حسب عدد الأوراق", mt === "(2-1),(2-2)", mt);
    { const dd = [{ name: "أحمد", track: "م", health: "سليم" }, { name: "باسل", track: "م", health: "ذوي إعاقة" }, { name: "جمال", track: "م", health: "" }, { name: "ألاء", track: "م", health: "إعاقة حركية" }], ar = App.pledgeSheet.arrange(dd, {})[0].rows.map((x) => x.name).join(), off = App.pledgeSheet.arrange(dd, { disabledLast: false })[0].rows.map((x) => x.name).join();
      { const hb = App.pledgeSheet.build(dd, { perPage: 15 }, "health").blocks.filter((x) => x.kind === "table")[0]; ok("كشف الوضع الصحي: عمود الوضع الصحي بالترتيب نفسه", hb.headers[4] === "الوضع الصحي" && hb.rows.map((r) => r[1] + ":" + r[4]).join() === "أحمد:سليم,جمال:غير معروف,ألاء:ذو إعاقة,باسل:ذو إعاقة", JSON.stringify(hb.rows)); }
      { document.querySelector('.nav button[data-view="dashboard"]').click(); await wait(200); const bf = document.getElementById("dash-brief");
      ok("لوحة التحكم: موجز الصباح يظهر بصفوفه وأزراره", !!bf && ([5, 6].includes(new Date().getDay()) ? true : !bf.hidden) && ([5, 6].includes(new Date().getDay()) || (/موجز اليوم/.test(bf.textContent) && !!bf.querySelector("[data-brief]"))), bf && bf.textContent.slice(0, 200)); }
    { const st = App.store.get(), keep = st.celebrations; st.celebrations = []; document.querySelector('.nav button[data-view="events"]').click(); await wait(150);
      document.querySelector('[data-ev-act="new"]').click(); await wait(150);
      const ev = App.events._cur(), b = document.getElementById("ev-body"), d = b.querySelector('[data-ev-f="date"]'); d.value = "2031-05-10"; d.dispatchEvent(new Event("change", { bubbles: true })); await wait(80);
      const c = b.querySelector('[data-ev-done="before:0"]'); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); await wait(80);
      const p = App.events.progress(ev), tb = App.events.blocks(ev).filter((x) => x.kind === "table");
      ok("الاحتفالات: حفل من النموذج بأقسامه، وتواريخ D- من تاريخ الحفل، وتعليم الخطوات، وكتل الطباعة", st.celebrations.length === 1 && ev.before.length === 7 && ev.committees.length === 12 && ev.program.length === 12 && App.events.dueOf(ev, "D-5") === "2031-05-05" && p.done === 1 && /1 \/ /.test(document.getElementById("ev-kpis").textContent) && tb.length >= 6, JSON.stringify([ev.before.length, ev.committees.length, p, tb.length]));
      { const cv = document.createElement("canvas"); cv.width = 1600; cv.height = 900; cv.getContext("2d").fillRect(0, 0, 800, 450); const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
        await App.events.addImages([new File([blob], "plan.png", { type: "image/png" })]); const im = (App.events._cur().images || [])[0], blk = App.events.blocks(App.events._cur()).find((x) => x.kind === "image");
        const zip = new (window.JSZip || (await new Promise((res) => { const s = document.createElement("script"); s.src = "vendor/jszip.min.js"; s.onload = () => res(window.JSZip); document.head.append(s); })))();
        zip.file("word/_rels/document.xml.rels", '<Relationships><Relationship Target="media/image1.png"/></Relationships>'); const big = document.createElement("canvas"); big.width = 900; big.height = 600; const g = big.getContext("2d"), px = g.createImageData(900, 600); for (let i = 0; i < px.data.length; i++) px.data[i] = i % 4 === 3 ? 255 : Math.floor(Math.random() * 256); g.putImageData(px, 0, 0);
        zip.file("word/media/image1.png", await new Promise((r) => big.toBlob(r, "image/png"))); await App.events.addImages([new File([await zip.generateAsync({ type: "blob" })], "x.docx")]); await wait(100);
        ok("الاحتفالات: صورة المخطط تُضاف (مصغّرة) أو تُستخرج من ملف Word وتدخل الطباعة", !!im && im.w === 1400 && /^data:image\/jpeg/.test(im.src) && !!blk && blk.widthPt === 468 && App.events._cur().images.length === 2 && document.querySelectorAll("#ev-body .ev-imgs img").length === 2, JSON.stringify([im && im.w, blk && blk.widthPt, (App.events._cur().images || []).length])); }
      st.celebrations = keep; App.store.save(); }
    { const d3 = [{ name: "أحمد", track: "م", health: "سليم" }, { name: "باسل", track: "م", health: "إعاقة سمعية" }, { name: "بلال", track: "م", health: "إعاقة حركية" }], T = (m) => App.pledgeSheet.build(d3, { perPage: 10 }, m).blocks.filter((x) => x.kind === "table")[0], f = (t) => t.fills.map((x) => (x ? 1 : 0)).join("");
      ok("اسم السمعي معلَّم بتعبئة خفيفة في كشف التوقيع ونسخة المذيع وكشف الوضع الصحي", f(T()) === "001" && f(T("announcer")) === "001" && f(T("health")) === "001" && T().fills[2][1] === "FFF2CC", f(T())); }
    { const d2 = [{ name: "أحمد", track: "م", health: "سليم" }, { name: "باسل", track: "م", health: "إعاقة سمعية" }, { name: "بلال", track: "م", health: "إعاقة حركية" }, { name: "جمال", track: "م", health: "ذوي إعاقة", hearing: true }, { name: "دانة", track: "م", health: "ذوي إعاقة", hearing: false }], r2 = App.pledgeSheet.arrange(d2, {})[0].rows.map((x) => x.name).join(); ok("الإعاقة السمعية في آخر أسماء المسار (بتحديدك أو من نص الحالة)", r2 === "أحمد,بلال,دانة,باسل,جمال", r2); }
      ok("كشف التعهد: ذوو الإعاقة في آخر كشف المسار (وبالترتيب الأبجدي بينهم)", ar === "أحمد,جمال,ألاء,باسل" && off === "أحمد,ألاء,باسل,جمال", ar + " | " + off); }
    const tb = built.blocks.filter((x) => x.kind === "table");
    ok("الترتيب الأبجدي والمرحلة من الدورة/المجموعة", tb[0].rows[0][1] === "أحمد علي" && tb[0].rows.length === 15 && tb[1].rows.length === 5, tb[0].rows[0]);
    // الطباعة على الترويسة: لا تفيض الورقة (ورقتان مطبوعتان بالضبط)
    const host = document.createElement("div"); host.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(host);
    const pc = App.docRender.paginate(host, built.blocks); host.remove();
    // معايرة: أكبر عدد صفوف يتّسع في الورقة الواحدة مع الديباجة المكررة (يُعرض للمراجعة)
    const fit = {};
    for (const k of [8, 9, 10, 11, 12, 13, 14, 15]) {
      const h = document.createElement("div"); h.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(h);
      fit[k] = App.docRender.paginate(h, App.pledgeSheet.build(c.state.pledge.students.slice(0, k), { perPage: k, split: "none" }).blocks); h.remove();
    }
    ok("معايرة الصفوف في الورقة المطبوعة (صفحات لكل عدد)", true, JSON.stringify(fit));
    {   // عمود «الكرسي» لا يكسر «المرحلة الثالثة» ولا الاسم الطويل إلى سطرين، فلا يقلّ عدد الصفوف في الورقة
      const one = [{ name: "عبد الرحمن محمد عبد الله أبو العلا", id: "400123401", stage: "المرحلة الثالثة", group: "G", track: "م" }];
      const hc = document.createElement("div"); hc.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(hc);
      App.docRender.paginate(hc, App.pledgeSheet.build(one, { perPage: 3, split: "none", chairCol: true }).blocks);
      const lines = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size; };
      const cellsL = [...hc.querySelectorAll("tr")[1].children].map(lines), headL = [...hc.querySelectorAll("tr")[0].children].map(lines); hc.remove();
      ok("مع عمود «الكرسي»: كل خلية (والعناوين) في سطر واحد", cellsL.every((n) => n <= 1) && headL.every((n) => n <= 1), JSON.stringify({ cellsL, headL }));
    }
    const dk = App.pledgeSheet.DEFAULTS.perPage, h2 = document.createElement("div"); h2.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(h2);
    const pcd = App.docRender.paginate(h2, App.pledgeSheet.build(c.state.pledge.students.concat(c.state.pledge.students), { perPage: dk, split: "group" }).blocks); h2.remove();
    ok("الصفوف الافتراضية في الورقة تتّسع بلا فيض (كل ورقة تطبع صفحة واحدة)", pcd === App.pledgeSheet.build(c.state.pledge.students.concat(c.state.pledge.students), { perPage: dk, split: "group" }).pages, { pcd, dk });
    // عدد الصفوف يلائم الصفحة تلقائياً: كل ورقة تُطبع صفحة واحدة بلا فيض، ويتغيّر مع طول الديباجة
    c.state.pledge.opts = Object.assign({}, App.pledgeSheet.DEFAULTS, { autoFit: true }); c.render();
    const fit1 = c.state.pledge.fit;
    const hostA = document.createElement("div"); hostA.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(hostA);
    const bl = App.pledgeSheet.build(c.state.pledge.students.concat(c.state.pledge.students, c.state.pledge.students), Object.assign({}, c.state.pledge.opts, { perPage: fit1, split: "none" }));
    const pcA = App.docRender.paginate(hostA, bl.blocks); hostA.remove();
    ok("الملاءمة التلقائية: صفوف الورقة تتّسع بلا فيض (كل ورقة صفحة)", fit1 >= 8 && pcA === bl.pages, { fit1, pcA, pages: bl.pages });
    ok("الخانة تعرض العدد المحسوب وتُعطَّل", b.querySelector('[data-pl="perPage"]').disabled && Number(b.querySelector('[data-pl="perPage"]').value) === fit1, b.querySelector('[data-pl="perPage"]').value);
    c.state.pledge.opts.preamble = App.pledgeSheet.DEFAULTS.preamble + " " + App.pledgeSheet.DEFAULTS.preamble + " " + App.pledgeSheet.DEFAULTS.preamble; c.render();
    ok("ديباجة أطول ← صفوف أقل في الورقة", c.state.pledge.fit < fit1, { before: fit1, after: c.state.pledge.fit });
    c.state.pledge.opts = Object.assign({}, App.pledgeSheet.DEFAULTS, { perPage: 15, autoFit: false }); c.render();
    // رقم الورقة: أسفل الصفحة في الوسط (طباعة) وإطار مثبّت في Word
    const hostN = document.createElement("div"); hostN.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(hostN);
    App.docRender.paginate(hostN, built.blocks);
    const pnEl = hostN.querySelector(".lh-pagenum"), pgEl = hostN.querySelector(".lh-page");
    const rN = pnEl && pnEl.getBoundingClientRect(), rP = pgEl && pgEl.getBoundingClientRect();
    ok("رقم الورقة (2-1) يظهر أسفل الصفحة في الوسط", !!pnEl && /\(2-1\)/.test(pnEl.textContent) && Math.abs((rN.left + rN.width / 2) - (rP.left + rP.width / 2)) < 3 && rN.top > rP.top + rP.height * 0.82, pnEl && { n: pnEl.textContent, top: rN.top - rP.top, h: rP.height });
    const pnTop = hostN.querySelector(".lh-body") && hostN.querySelector(".lh-body").getBoundingClientRect();
    ok("الرقم لا يتداخل مع نص الصفحة (تحت حافة النص السفلية)", !!pnTop && rN.top >= pnTop.bottom - 1, pnTop && { numTop: rN.top, bodyBottom: pnTop.bottom });
    hostN.remove();
    // النسختان: الصفوف والأسماء والترقيم نفسها في كل صفحة
    c.state.pledge.students = [...c.state.pledge.students, ...Array.from({ length: 30 }, (_, k) => ({ name: "إضافي " + String(k + 1).padStart(2, "0"), id: "2000" + k, group: "G1", course: "مسار الحلاقة", track: "مسار الحلاقة", stage: "المرحلة الثانية" }))];
    c.state.pledge.opts = Object.assign({}, App.pledgeSheet.DEFAULTS, { autoFit: true }); c.render();
    const sg = App.centerCmd.pledgeBlocks(), an = App.centerCmd.pledgeBlocks("announcer");
    const rowsOf = (r) => r.blocks.filter((x) => x.kind === "table").map((tb) => tb.rows.map((rw) => rw[0] + ":" + rw[1] + ":" + (rw.length >= 5 ? rw[3] : rw[2])));
    ok("النسختان: عدد الصفحات نفسه (توقيع = مذيع)", sg.pages === an.pages && sg.pages >= 3, { sign: sg.pages, ann: an.pages });
    ok("النسختان: الأسماء والمراحل ورقم م نفسها في كل صفحة", JSON.stringify(rowsOf(sg)) === JSON.stringify(rowsOf(an)), { s: rowsOf(sg).map((x) => x.length), a: rowsOf(an).map((x) => x.length) });
    ok("النسختان: ترقيم الصفحات نفسه", sg.blocks.filter((x) => x.kind === "pagenum").map((x) => x.text).join() === an.blocks.filter((x) => x.kind === "pagenum").map((x) => x.text).join(), "pagenum");
    const hostM = document.createElement("div"); hostM.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(hostM);
    const pcM = App.docRender.paginate(hostM, an.blocks); hostM.remove();
    ok("نسخة المذيع تُطبع صفحة واحدة لكل ورقة بلا فيض", pcM === an.pages, { pcM, pages: an.pages });
    // نسخة المذيع: لا فيض في الطباعة، وWord بجدول (م، الاسم، المرحلة) بلا توقيع
    c.state.pledge.opts = Object.assign({}, App.pledgeSheet.DEFAULTS, { autoFit: true }); c.render();
    const annB = App.pledgeSheet.build(c.state.pledge.students.concat(c.state.pledge.students), Object.assign({}, c.state.pledge.opts, { perPage: 9, split: "none" }), "announcer");
    const hostB = document.createElement("div"); hostB.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(hostB);
    const pcB = App.docRender.paginate(hostB, annB.blocks); hostB.remove();
    ok("نسخة المذيع: 9 صفوف بخط 14 تتّسع في كل ورقة بلا فيض", pcB === annB.pages, { pcB, pages: annB.pages });
    ok("أزرار نسخة المذيع ظاهرة وفعّالة", !!b.querySelector('[data-cc="pledge-ann-print"]') && !b.querySelector('[data-cc="pledge-ann-word"]').disabled, "btns");
    await App.docx.load();
    const annBytes = new Uint8Array(await App.docx.build(annB.blocks).arrayBuffer()); const annTxt = new TextDecoder("utf-8", { fatal: false }).decode(annBytes);
    { const T0 = (o) => App.pledgeSheet.build(c.state.pledge.students, Object.assign({}, c.state.pledge.opts, { perPage: 9, split: "none" }, o), "announcer").blocks.find((x) => x.kind === "table"), SG = App.pledgeSheet.build(c.state.pledge.students, Object.assign({}, c.state.pledge.opts, { perPage: 9, split: "none", chairCol: true }), undefined).blocks.find((x) => x.kind === "table");
      const on = T0({ chairCol: true }), off = T0({ chairCol: false }), ci = SG.headers.indexOf("الكرسي");
      ok("نسخة المذيع: عمود «الكرسي» برقم كرسي كل خريج نفسه في كشف التوقيع", on.headers.join() === "م,الاسم,المرحلة,الكرسي" && on.rows.length === SG.rows.length && on.rows.every((r, i) => r.length === 4 && /^\d+$/.test(r[3]) && r[3] === SG.rows[i][ci] && r[1] === SG.rows[i][1]), JSON.stringify([on.headers, on.rows.slice(0, 3), SG.rows.slice(0, 3)]));
      ok("نسخة المذيع: بإلغاء خيار «عمود الكرسي» تعود إلى ثلاثة أعمدة", off.headers.join() === "م,الاسم,المرحلة" && off.rows.every((r) => r.length === 3), off.headers.join()); }
    ok("Word المذيع: رؤوس م/الاسم/المرحلة وبلا «التوقيع» وخط 28 نصف نقطة", />المرحلة</.test(annTxt) && !/>التوقيع</.test(annTxt) && /w:sz w:val="28"/.test(annTxt), { len: annBytes.length });
    // Word على الترويسة: الملف يحوي الرقمين والأسماء
    await App.docx.load();
    const blob = App.docx.build(built.blocks); const bytes = new Uint8Array(await blob.arrayBuffer());
    const txt = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    ok("ملف Word: فيه (2-1) و(2-2) وفاصل الصفحة واسم طالب", /\(2-1\)/.test(txt) && /\(2-2\)/.test(txt) && /w:br w:type="page"/.test(txt) && /أحمد علي/.test(txt), { len: bytes.length });
    ok("ملف Word: رقم الورقة إطار مثبّت أسفل الصفحة في الوسط", /w:framePr[^>]*w:xAlign="center"[^>]*w:y="14000"/.test(txt) && /\(2-1\)/.test(txt), "framePr");
    ok("ملف Word: ارتفاع صف التوقيع مضبوط", /w:trHeight/.test(txt), "trHeight");
    // حفظ الخيارات
    const ta = b.querySelector('[data-pl="preamble"]'); ta.value = "ديباجة اختبار"; ta.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
    ok("الديباجة المعدّلة تُحفظ للمرة القادمة", /ديباجة اختبار/.test(localStorage.getItem("tamkeen:pledge-opts") || ""), localStorage.getItem("tamkeen:pledge-opts"));
    localStorage.removeItem("tamkeen:pledge-opts");
    {   // كشف للذكور وكشف للإناث في كل مسار: الجنس من ملف «تصدير Excel» (إضافة 1.5.8)
      const keepV = agent.version, keepRun2 = agent.run, seenP = [];
      const wbP = new ExcelJS.Workbook(), wsP = wbP.addWorksheet("الطلاب");
      wsP.addRow(["بيانات الطلاب الكاملة مع بيانات طلب التقديم"]); wsP.addRow(["رقم الطالب", "اسم الطالب", "رقم الهوية", "الجنس", "الحالة الاجتماعية للمتقدم"]);
      wsP.addRow(["S1", "أحمد", "500000001", "ذكر", "أعزب"]); wsP.addRow(["S2", "سارة", "500000002", "أنثى", "أعزب"]); wsP.addRow(["S3", "خالد", "500000003", "ذكر", "-"]);
      const u8P = new Uint8Array(await wbP.xlsx.writeBuffer()); let binP = ""; u8P.forEach((x) => { binP += String.fromCharCode(x); });
      agent.version = () => "1.5.8";
      agent.run = async (cmds) => ({ results: cmds.map((cm) => { seenP.push(cm.type); return cm.type === "export" ? { type: "export", label: cm.label, name: "x.xlsx", bytes: u8P.length, b64: btoa(binP) }
        : { type: "list", label: "مسار الحلاقة - المرحلة الأولى", params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية"], rows: [{ cells: ["أحمد", "S1", "S1G1", "500000001"] }, { cells: ["سارة", "S2", "S1G1", "500000002"] }, { cells: ["خالد", "S3", "S1G1", "500000003"] }, { cells: ["مجهول", "S4", "S1G1", "500000004"] }] }; }) });
      c.state.enrich = null; c.state.mode = "pledge"; c.state.pledge.students = null; c.state.pledge.opts = null; c.render();
      const gs = b.querySelector('[data-pl="genderSplit"]');
      ok("خيار «كشف للإناث وكشف للذكور في كل مسار» موجود", !!gs, "opt");
      gs.checked = true; gs.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
      b.querySelector('[data-cc="run-pledge"]').click(); for (let i = 0; i < 80 && (!c.state.pledge.students || c.state.busy); i++) await wait(100); await wait(300);
      const stP = c.state.pledge.students || [];
      ok("الجلب: قائمة الطلاب ثم طلب تصدير واحد للجنس، والجنس عُرف بالهوية", seenP.includes("export") && stP.find((s) => s.name === "سارة").gender === "أنثى" && stP.find((s) => s.name === "أحمد").gender === "ذكر", JSON.stringify({ seenP, g: stP.map((s) => s.name + ":" + (s.gender || "")) }));
      const alP = (b.querySelector("#cc-pledge .cc-alert.ok") || {}).textContent || "";
      ok("العدّاد: ذكور 2 · إناث 1 · غير محدد 1", /ذكور 2/.test(alP) && /إناث 1/.test(alP) && /غير محدد 1/.test(alP), alP);
      ok("تنبيه «لا أعرف جنس 1 طالباً» مع زر الجلب", /لا أعرف جنس/.test(b.textContent) && !!b.querySelector('[data-cc="pledge-gender"]'), "warn");
      const pt = c.state.pledge.opts; const built = App.pledgeSheet.build(stP, Object.assign({}, pt, { perPage: 12 }));
      const subs = built.blocks.filter((x) => x.kind === "title" && x.sizePt === 12).map((x) => x.text);
      ok("المستند: ورقة «كشف الإناث» ثم «كشف الذكور» ثم «جنس غير محدد» للمسار", subs.join() === "كشف الإناث,كشف الذكور,جنس غير محدد" && built.pages === 3, JSON.stringify({ subs, pages: built.pages }));
      // أرقام الكراسي: الزر يرسل الأرقام بترتيب الكشوف
      ok("قسم «أرقام الكراسي» وزر الطباعة مع العدد (4 أرقام على ورقة A4 واحدة)", !!b.querySelector('[data-cc="pledge-chairs"]:not([disabled])') && /4 رقماً \(من 1 إلى 4\) على 1 ورقة A4/.test((b.querySelector(".cc-chairs") || {}).textContent || ""), (b.querySelector(".cc-chairs") || {}).textContent);
      {   // عرض الأعمدة حسب النص (بقياس الخط الفعلي)، والتوقيع يأخذ الباقي، والكرسي غامق 16، ولا خلية تنكسر
        const keepSt = c.state.pledge.students;
        c.state.pledge.students = ["اخلاص حسين احمد نعنع", "اريج محمود عبد النبي فياض", "اسلام اسماعيل عودة بدوان", "اسماء محمد ابراهيم الرباطي"].map((n, i) => ({ name: n, id: "80354002" + i, stage: i % 2 ? "المرحلة الثانية" : "المرحلة الأولى", group: "G1", track: "مسار التجميل", gender: "أنثى" }));
        const blk = App.centerCmd.pledgeBlocks(), tbk = blk.blocks.find((x) => x.kind === "table");
        const hw = document.createElement("div"); hw.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(hw);
        App.docRender.paginate(hw, blk.blocks);
        const lines = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size; };
        const wrapped = [...hw.querySelectorAll("tbody td, thead th")].filter((x) => lines(x) > 1).map((x) => x.textContent);
        const chairTd = hw.querySelector("tbody tr td:nth-child(5)"), cst = chairTd ? { fontWeight: getComputedStyle(chairTd).fontWeight, fontSize: getComputedStyle(chairTd).fontSize } : null;
        const tEl = hw.querySelector("table.lb-table"), bEl = hw.querySelector(".lh-body"), pEl = hw.querySelector(".lh-page");
        const tR = tEl.getBoundingClientRect(), bR = bEl.getBoundingClientRect(), pR = pEl.getBoundingClientRect(), k = 612 / pR.width;
        ok("الطباعة: الجدول (504 نقطة) في وسط الورقة، يمتد 18 نقطة في كل هامش دون قصّ", Math.abs((tR.right - bR.right) * k - 18) < 2 && Math.abs((bR.left - tR.left) * k - 18) < 2 && Math.abs((tR.left - pR.left) - (pR.right - tR.right)) < 2 && getComputedStyle(bEl).overflowX === "visible", JSON.stringify({ right: Math.round((tR.right - bR.right) * k), left: Math.round((bR.left - tR.left) * k), mL: Math.round((tR.left - pR.left) * k), mR: Math.round((pR.right - tR.right) * k) }));
        hw.remove();
        const wsg = tbk.widths;
        ok("الكشف: عرض الأعمدة حسب النص والتوقيع الأعرض (يأخذ الباقي)، ولا خلية تنكسر إلى سطرين", wrapped.length === 0 && Math.abs(wsg.reduce((a, x) => a + x, 0) - 1) < 1e-9 && wsg[5] === Math.max(...wsg) && wsg[5] >= 0.15, JSON.stringify({ wrapped, w: wsg.map((x) => Math.round(x * 100)) }));
        ok("رقم الكرسي في الطباعة غامق بحجم 16 (16 نقطة بمقياس صفحة 8.5 إنش = 21.3 بكسل)", !!cst && Number(cst.fontWeight) >= 700 && Math.abs(parseFloat(cst.fontSize) - 16 * 816 / 612) < 0.6, cst && cst.fontWeight + " " + cst.fontSize);
        await App.docx.load(); const zz = await JSZip.loadAsync(await App.docx.build(blk.blocks).arrayBuffer()), dd = await zz.file("word/document.xml").async("string");
        const grid = [...dd.matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].slice(0, 6).map((m) => +m[1]);
        ok("Word: الأعمدة تملأ عرض الجدول الممتد (504 نقطة = 10080)، والكرسي غامق 16", Math.abs(grid.reduce((a, x) => a + x, 0) - 10080) <= 6 && /<w:tblW w:w="10080" w:type="dxa"\/><w:jc w:val="center"\/>/.test(dd) && grid[5] === Math.max(...grid) && /<w:b\/><w:bCs\/><w:sz w:val="32"\/><w:szCs w:val="32"\/><w:rtl\/><\/w:rPr><w:t xml:space="preserve">1</.test(dd), JSON.stringify(grid));
        c.state.pledge.students = keepSt;
      }
      ok("خيار «عمود رقم الكرسي قبل التوقيع» مفعّل افتراضياً والكشف بستة أعمدة", !!b.querySelector('[data-pl="chairCol"]:checked') && App.pledgeSheet.build(stP, c.state.pledge.opts).blocks.find((x) => x.kind === "table").headers.join() === "م,الاسم,رقم الهوية,المرحلة,الكرسي,التوقيع", "col");
      const keepPr = App.chairNumbers.print; let gotCh = null; App.chairNumbers.print = (items, o) => { gotCh = { items, o }; return true; };
      b.querySelector('[data-cc="pledge-chairs"]').click(); await wait(100); App.chairNumbers.print = keepPr;
      ok("الأرقام 1..4 بترتيب الكشوف (الإناث ثم الذكور ثم غير المحدد)", !!gotCh && gotCh.items.map((x) => x.n + ":" + x.name).join() === "1:سارة,2:أحمد,3:خالد,4:مجهول", gotCh && gotCh.items.map((x) => x.n + ":" + x.name).join());
      {   const A = App.pledgeSheet.arrange, st = (n, g, t, h) => ({ name: n, gender: g, track: t, health: h || "" });
        const l = [st("أحمد", "ذكر", "الحلاقة"), st("مروان", "ذكر", "التسويق"), st("هند", "أنثى", "التسويق"), st("سعاد", "أنثى", "التطريز"), st("بسمة", "أنثى", "التجميل"), st("زيد", "ذكر", "الاكسسوارات")];
        const off = A(l, { split: "track", genderSplit: false }).map((g) => g.base + ":" + g.rows.map((r) => r.name).join("+")), on = A(l, { split: "track", genderSplit: true }).map((g) => g.sex + "/" + g.base);
        ok("الكشوف: مسارات الإناث أولاً ثم المختلطة ثم الذكور، وداخل الورقة الإناث قبل الذكور", off.join(" | ") === "التجميل:بسمة | التطريز:سعاد | التسويق:هند+مروان | الاكسسوارات:زيد | الحلاقة:أحمد", off.join(" | "));
        ok("الكشوف المنفصلة: كل أوراق الإناث قبل كل أوراق الذكور", on.join(" | ") === "إناث/التجميل | إناث/التسويق | إناث/التطريز | ذكور/الاكسسوارات | ذكور/التسويق | ذكور/الحلاقة", on.join(" | ")); }
      { const keepS = c.state.pledge.students, mk = (n, t) => ({ name: n, id: "90000" + n.length + t.length, track: t, gender: "ذكر", stage: "المرحلة الأولى", group: "G1" });
        c.state.pledge.students = [mk("سالم أحمد", "مسار الحلاقة"), mk("هند علي", "مسار التطريز"), mk("منى سعيد", "مسار التطريز")]; c.state.pledge.only = []; c.render();
        const box = () => b.querySelector('[data-pltrack="مسار التطريز"]');
        const all = App.centerCmd.pledgeBlocks().students;
        box().checked = true; box().dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
        const some = App.centerCmd.pledgeBlocks(), names = some.blocks.filter((x) => x.kind === "table").flatMap((x) => x.rows.map((r) => r[1])), txt = b.querySelector(".cc-pl-tracks").textContent;
        ok("الكشوف: اختيار مسارات محددة للطباعة يسري على الكشف وأرقام الكراسي دون جلب جديد", all === 3 && some.students === 2 && names.length === 2 && !names.includes("سالم أحمد") && /تُطبع 2 من 3/.test(txt), [all, some.students, names.join("+"), txt].join(" | "));
        box().checked = false; box().dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
        ok("الكشوف: إلغاء التحديد يعيد كل المسارات", App.centerCmd.pledgeBlocks().students === 3, String(App.centerCmd.pledgeBlocks().students));
        { const s0 = App.store.get(), keepC = s0.celebrations, od = App.ui.download; s0.celebrations = [{ id: "c1", title: "حفل", tracks: [{ name: "الخياطة والتطريز", color: "الأصفر الذهبي" }, { name: "الحلاقة الرجالية", color: "الرمادي" }] }];
          c.state.pledge.students = [Object.assign(mk("هند علي", "مسار التطريز والخياطة"), { phone: "0591111111" }), Object.assign(mk("سالم أحمد", "مسار الحلاقة الرجالية"), { phone: "0592222222" })]; c.render();
          let zip = null; App.ui.download = (n, blob) => { zip = blob; };
          b.querySelector('[data-cc="pledge-sms-xlsx"]').click(); for (let i = 0; i < 80 && !zip; i++) await wait(150); App.ui.download = od;
          let flat = []; if (zip) { const z = await JSZip.loadAsync(await zip.arrayBuffer()), n = Object.keys(z.files).find((x) => /كل المسارات/.test(x)); if (n) { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await z.files[n].async("arraybuffer")); wb.worksheets[0].eachRow((r) => flat.push([1, 3, 6, 7].map((i) => r.getCell(i).value).join("|"))); } }
          ok("كشف رسائل SMS: رقم كرسي كل خريج ولون قطاع مساره من صفحة الاحتفالات", flat.includes("الاسم|رقم الجوال|رقم الكرسي|لون القطاع") && flat.includes("هند علي|0591111111|1|الأصفر الذهبي") && flat.includes("سالم أحمد|0592222222|1|الرمادي"), flat.join(" ; "));
          s0.celebrations = keepC; }
        c.state.pledge.students = keepS; c.state.pledge.only = []; c.render(); }
      {   // تنزيل Word وExcel لأرقام الكراسي
        const keepDl = App.ui.download, got = {}; App.ui.download = (name, blob) => { got[/\.docx$/.test(name) ? "w" : "x"] = { name, blob }; };
        b.querySelector('[data-cc="pledge-chairs-word"]').click(); for (let i = 0; i < 60 && !got.w; i++) await wait(100);
        b.querySelector('[data-cc="pledge-chairs-xlsx"]').click(); for (let i = 0; i < 60 && !got.x; i++) await wait(100);
        App.ui.download = keepDl;
        const zw = got.w ? await JSZip.loadAsync(await got.w.blob.arrayBuffer()) : null, dx = zw ? await zw.file("word/document.xml").async("string") : "";
        const perr = dx ? new DOMParser().parseFromString(dx, "application/xml").getElementsByTagName("parsererror").length : 1;
        ok("«تنزيل Word»: ملف docx سليم البنية فيه الأرقام 1..4 والشعاران", !!got.w && perr === 0 && [...dx.matchAll(/<w:t>(\d+)<\/w:t>/g)].map((m) => m[1]).join() === "1,2,3,4" && !!zw.file("word/media/logo-right.png"), JSON.stringify({ name: got.w && got.w.name, perr }));
        const wbx = new ExcelJS.Workbook(); if (got.x) await wbx.xlsx.load(await got.x.blob.arrayBuffer());
        const wsx = wbx.worksheets[0], hx2 = wsx ? wsx.getRow(1).values.slice(1).map(String) : [], r2 = wsx ? wsx.getRow(2).values.slice(1).map(String) : [];
        ok("«تنزيل Excel»: قائمة الكراسي بأعمدتها وبترتيب الكشوف", hx2.join() === "رقم الكرسي,الاسم,رقم الهوية,المسار,الجنس,المجموعة,المرحلة" && wsx.rowCount === 5 && r2[0] === "1" && r2[1] === "سارة" && r2[2] === "500000002" && r2[4] === "إناث", JSON.stringify({ hx2, r2, rows: wsx && wsx.rowCount }));
      }
      { const mk = (name, track) => ({ name, track, id: name, stage: "", group: "", gender: "" });
        const two = [mk("سمر", "مسار ب"), mk("أمل", "مسار أ"), mk("بتول", "مسار أ"), mk("دعاء", "مسار ب"), mk("تالا", "مسار ب")], o2 = { split: "track", chairCol: true };
        const got = App.pledgeSheet.chairs(two, o2, 1).map((x) => x.track.slice(-1) + x.n).join(), from5 = App.pledgeSheet.chairs(two, o2, 5).map((x) => x.n).join();
        const col = App.pledgeSheet.build(two, o2).blocks.filter((x) => x.kind === "table").map((t) => t.rows.map((r) => r[4]).join()).join("|"), none = App.pledgeSheet.chairs(two, { split: "none" }, 1).map((x) => x.name + x.n).join();
        ok("أرقام الكراسي تبدأ من جديد في كل مسار: البطاقات وعمود الكشف متطابقان، حتى في كشف واحد لكل المسارات", got === "أ1,أ2,ب1,ب2,ب3" && from5 === "5,6,5,6,7" && col === "1,2|1,2,3" && none === "أمل1,بتول2,تالا1,دعاء2,سمر3", JSON.stringify([got, from5, col, none])); }
      const cs = b.querySelector('[data-pl="chairStart"]'); cs.value = "101"; cs.dispatchEvent(new Event("change", { bubbles: true })); await wait(150);
      ok("«ابدأ الترقيم من 101» يحدّث المدى (101 إلى 104)", /من 101 إلى 104/.test((b.querySelector(".cc-chairs") || {}).textContent || ""), (b.querySelector(".cc-chairs") || {}).textContent);
      // قياس فعلي: الرقم والاسم يتّسعان داخل الربع على A4 (3 و4 خانات)
      for (const start of [998, 9998]) {
        const fr = document.createElement("iframe"); fr.style.cssText = "position:absolute;left:-3000px;top:0;width:210mm;height:297mm;border:0"; document.body.appendChild(fr);
        const its = [0, 1, 2, 3].map((i) => ({ n: start + i, name: "عبد الرحمن محمد عبد الله أبو العلا", track: "الحلاقة الرجالية", sex: "ذكور" }));
        fr.contentDocument.open(); fr.contentDocument.write(App.chairNumbers.html(its, { names: true, tags: true })); fr.contentDocument.close();
        for (let i = 0; i < 40 && [...fr.contentDocument.images].some((im) => !im.complete); i++) await wait(100); await wait(150);
        const q0 = fr.contentDocument.querySelector(".q"), qr = q0.getBoundingClientRect(), lr = q0.querySelector(".lg.r").getBoundingClientRect(), ll = q0.querySelector(".lg.l").getBoundingClientRect(), nr = q0.querySelector(".n").getBoundingClientRect();
        ok("الشعاران محمّلان: المركز السعودي في الزاوية العليا اليمنى وتمكين في اليسرى، والرقم تحتهما بلا تداخل (" + String(start).length + " خانات)", [...fr.contentDocument.images].every((im) => im.naturalWidth > 0) && lr.right > qr.right - 30 && ll.left < qr.left + 30 && lr.top - qr.top < 40 && ll.top - qr.top < 40 && nr.top >= Math.max(lr.bottom, ll.bottom) - 1, JSON.stringify({ loaded: [...fr.contentDocument.images].map((im) => im.naturalWidth), lr: [Math.round(lr.left - qr.left), Math.round(lr.top - qr.top)], ll: [Math.round(ll.left - qr.left), Math.round(ll.top - qr.top)], nTop: Math.round(nr.top - qr.top), logoBottom: Math.round(Math.max(lr.bottom, ll.bottom) - qr.top) }));
        const qs = [...fr.contentDocument.querySelectorAll(".q")], fits = qs.every((q) => { const r = q.getBoundingClientRect(); return [...q.children].every((ch) => { const c2 = ch.getBoundingClientRect(); return c2.left >= r.left - 1 && c2.right <= r.right + 1 && c2.top >= r.top - 1 && c2.bottom <= r.bottom + 1; }); });
        const pg = fr.contentDocument.querySelector(".pg").getBoundingClientRect();
        ok("A4 بأربعة أرباع والرقم (" + String(start).length + " خانات) والاسم داخل كل ربع", qs.length === 4 && fits && Math.abs(pg.height / pg.width - 297 / 210) < 0.02, JSON.stringify({ n: qs.length, fits, ratio: (pg.height / pg.width).toFixed(3) }));
        fr.remove();
      }
      {   // الملاءمة على الجهاز: حتى لو فُرض حجم ضخم، تُصغَّر الأرقام كلها بالنسبة نفسها حتى تتّسع
        const its = [0, 1, 2, 3].map((i) => ({ n: 1996 + i, name: "عبد الرحمن محمد عبد الله أبو العلا", track: "الحلاقة", sex: "ذكور" }));
        const huge = App.chairNumbers.html(its, { names: true, tags: true }).replace(/\.n \{ font-size: \d+pt;/, ".n { font-size: 400pt;");
        const fr = document.createElement("iframe"); fr.style.cssText = "position:absolute;left:-3000px;top:0;width:210mm;height:297mm;border:0"; document.body.appendChild(fr);
        fr.contentDocument.open(); fr.contentDocument.write(huge); fr.contentDocument.close();
        for (let i = 0; i < 40 && [...fr.contentDocument.images].some((im) => !im.complete); i++) await wait(100); await wait(300);
        const ns = [...fr.contentDocument.querySelectorAll(".n")], sizes = [...new Set(ns.map((n) => getComputedStyle(n).fontSize))];
        const fitsAll = ns.every((n) => { const q = n.parentElement, r = q.getBoundingClientRect(), nr = n.getBoundingClientRect(); return n.scrollWidth <= q.clientWidth && nr.left >= r.left - 1 && nr.right <= r.right + 1 && q.scrollHeight <= q.clientHeight + 1; });
        fr.remove();
        ok("حجم مفروض 400pt: صُغّرت الأرقام الأربعة بالحجم نفسه وتتّسع كلها", sizes.length === 1 && parseFloat(sizes[0]) < 400 * 1.333 && fitsAll, JSON.stringify({ sizes, fitsAll }));
      }
      agent.version = keepV; agent.run = keepRun2; c.state.enrich = null; localStorage.removeItem("tamkeen:pledge-opts");
    }
    agent.run = oldRun; c.state.mode = "report"; c.state.pledge.students = null; c.state.pledge.opts = null; c.state.wideLimit = 0; c.render();
  }

  // مطابقة التوقيعات: ما لم يُطابَق يُبحث عنه في النظام بالجوال أو الهوية (الاسم المقروء قد يكون خاطئاً)
  {
    const oldRun = agent.run; const lookups = [];
    agent.run = async (cmds) => ({ results: cmds.map((cm) => {
      if (cm.type === "lookup") return { type: "lookup", label: cm.label, items: (cm.items || []).map((it) => { lookups.push(it.q);
        const d = String(it.q).replace(/\D/g, "");
        const row = d === "0597636723" ? ["نداء أبو الكاس", "7001", "المرحلة الثانية", "الاولى", "مسار الحلاقة", "0597636723", "1000000001"] : d === "0500000001" ? ["ريم سالم", "7002", "المرحلة الثالثة", "S3G1", "مسار الحلاقة", "0500000001", "9000000001"] : null;
        return row ? { q: it.q, count: 1, heads: ["الاسم", "رقم الطالب", "المرحلة", "المجموعة", "المسار", "الجوال", "رقم الهوية"], rows: [{ cells: row }] } : { q: it.q, count: 0, heads: [], rows: [] }; }) };
      return { type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية", "الجوال"], rows: [{ cells: ["ريم سالم", "7002", "S3G1", "9000000001", ""] }, { cells: ["سلمى ياسر", "7003", "S3G1", "9000000003", "0507777777"] }] };
    }) });
    c.state.mode = "sign"; c.state.groups = [];
    c.state.sig = Object.assign(c.state.sig, { tracks: ["1"], stages: [], status: "5", files: [], manual: {}, lookups: {}, reg: null,
      rows: [
        { id: "a:0", file: "a", name: "نداء أبو بكر", nid: "", phone: "0597636723", signed: true, conf: 0.9, keep: true },        // الاسم مقروء خطأ، والجوال لمسجّل خارج المرحلة
        { id: "a:1", file: "a", name: "اسم مشوّه جداً", nid: "", phone: "0500000001", signed: true, conf: 0.4, keep: true },      // الجوال لمسجّل في المرحلة لا يحمل جوالاً في القائمة
        { id: "a:2", file: "a", name: "سلمى ياسر", nid: "", phone: "", signed: true, conf: 0.95, keep: true },
      ] });
    c.state.wideLimit = 100000; c.state.wide = null; c.render();
    b.querySelector('[data-cc="run-sig"]').click();
    for (let i = 0; i < 60 && !c.state.sig.reg && !c.state.resultError; i++) await wait(100); await wait(500);
    ok("البحث في النظام بالجوال لما لم يُطابَق", lookups.some((q) => /0597636723/.test(q)) && lookups.some((q) => /0500000001/.test(q)), JSON.stringify({ lookups, err: c.state.resultError }));
    ok("الاسم غير الواضح يُعرَف بجواله: يظهر الاسم الحقيقي والمرحلة", /نداء أبو الكاس/.test(b.textContent) && /المرحلة الثانية/.test(b.textContent), b.querySelector("#cc-sig") ? "" : "no view");
    const sgItems = c.state.sig.reg ? [...b.querySelectorAll(".cc-results")].map((x) => x.textContent).join(" ") : "";
    const fnd = b.querySelector('[data-tblbox="sig-found"]');
    ok("المعرَّف بالجوال من خارج القائمة: جدول «عُرفوا» باسمه في النظام ومرحلته، لا اسم الورقة الخاطئ أولاً", !!fnd && /نداء أبو الكاس/.test(fnd.textContent) && /المرحلة الثانية/.test(fnd.textContent) && fnd.querySelector("tbody tr td").textContent.trim() === "نداء أبو الكاس", fnd && fnd.textContent.slice(0, 160));
    ok("لا يبقى المعرَّف في «أسماء لا تطابق مسجّلاً»", ![...b.querySelectorAll(".cc-sig-r")].some((x) => /نداء أبو بكر/.test(x.textContent)), [...b.querySelectorAll(".cc-sig-r")].map((x) => x.textContent.slice(0, 40)));
    ok("الاسم المشوّه يُربط بمسجّل عبر جواله في النظام (ريم سالم وقّعت)", !/ريم سالم/.test((b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent || "") , (b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent);
    ok("لا بحث لمن طُوبق سليماً (سلمى بلا رقم)", !lookups.some((q) => /سلمى/.test(q)), lookups);
    agent.run = oldRun; c.state.mode = "report"; c.state.sig.reg = null; c.state.sig.rows = null; c.state.sig.lookups = {}; c.state.wideLimit = 0; c.render();
  }

  // بيانات ناقصة في النظام: تنبيه في «تقرير جاهز» + أداة «بيانات ناقصة»
  {
    const H = ["الاسم", "رقم الطالب", "رقم الهوية", "الجوال", "المجموعة", "الجنس", "الحالة الاجتماعية", "تاريخ الميلاد", "المحافظة الحالية"];
    const ROWS = [
      { cells: ["أحمد علي", "S1", "400000001", "0591111111", "S3G1", "ذكر", "أعزب", "2000-01-01", "غزة"] },
      { cells: ["خالد سعيد", "S2", "400000002", "0592222222", "S3G1", "ذكر", "", "", "غزة"] },
      { cells: ["سامي عمر", "S3", "400000003", "0593333333", "S3G2", "ذكر", "", "1999-05-05", ""] },
      { cells: ["ريم ناصر", "S4", "400000004", "0594444444", "S3G2", "", "", "", ""] },   // لم تُقرأ بياناته (بلا جنس) فلا يُعدّ ناقصاً
    ];
    const oldRun = agent.run; let gcalls = 0; agent.run = async (cmds) => (gcalls++, { results: cmds.map((cm) => ({ type: "list", label: cm.label, params: cm.params, heads: H, rows: ROWS, details: { read: 3, of: 4 } })) });
    c.state.groups = []; c.state.wideLimit = 100000; c.state.wide = null; c.state.mode = "report";
    // الخيار 2: تنبيه في نتيجة «تقرير جاهز»
    c.state.results = { at: new Date(), results: [{ type: "list", label: "كل الطلاب", heads: H, rows: ROWS }] }; c.render();
    const gn = b.querySelector(".cc-gapnote");
    ok("«تقرير جاهز»: تنبيه أن الحقول الفارغة في النظام نفسه مع الأعداد (حالة اجتماعية 2 من 3)", !!gn && /«الحالة الاجتماعية» عند 2 من 3/.test(gn.textContent) && /نظام المركز نفسه/.test(gn.textContent) && /لم تُقرأ بيانات 1 طالباً/.test(gn.textContent), gn && gn.textContent.slice(0, 260));
    ok("التنبيه فيه زر يفتح أداة «بيانات ناقصة»", !!b.querySelector('.cc-gapnote [data-cc="go-gaps"]'), "btn");
    b.querySelector('.cc-gapnote [data-cc="go-gaps"]').click(); await wait(200);
    ok("الزر يفتح الأداة", c.state.mode === "gaps" && !!b.querySelector("#cc-gaps"), c.state.mode);
    // الخيار 3: الأداة
    ok("«بيانات ناقصة» ضمن مجموعة «فحص وجودة» بشرحها", !!b.querySelector('.cc-mgroup button[data-m="gaps"]') && /صفحة تعديل كل طالب/.test(b.querySelector('.cc-mgroup button[data-m="gaps"]').dataset.tip), "tab");
    ok("قائمة الحقول ومنها الحالة الاجتماعية محدَّدة افتراضياً", !!b.querySelector('[data-gaps="f:marital_status"]:checked') && !!b.querySelector('[data-gaps="f:birth_date"]:checked') && !b.querySelector('[data-gaps="f:specialization"]:checked'), "fields");
    c.state.gaps.out = null; gcalls = 0; b.querySelector('[data-cc="run-gaps"]').click();
    for (let i = 0; i < 80 && !c.state.gaps.out && !c.state.resultError; i++) await wait(100); await wait(300);
    ok("القراءة تطلب «كل بيانات الطالب» (details)", c.state.gaps.out && c.state.gaps.out.lists.length >= 1 && !c.state.resultError, c.state.resultError);
    const sumT = (b.querySelector('[data-tblbox="gap-sum"]') || {}).textContent || "";
    ok("جدول الحقول: الحالة الاجتماعية فارغة عند 2 وتاريخ الميلاد عند 1 (من 3 مقروءين)", /الحالة الاجتماعية\s*1\s*2\s*67%/.test(sumT.replace(/\s+/g, " ").replace(/(\D)\s+(\d)/g, "$1 $2")) || (/الحالة الاجتماعية/.test(sumT) && /67%/.test(sumT) && /33%/.test(sumT)), sumT.replace(/\s+/g, " ").slice(0, 200));
    const listT = (b.querySelector('[data-tblbox="gap-list"]') || {}).textContent || "";
    ok("من ينقصه: خالد وسامي فقط، لا أحمد (مكتمل) ولا ريم (لم تُقرأ بياناتها)", /خالد سعيد/.test(listT) && /سامي عمر/.test(listT) && !/أحمد علي/.test(listT) && !/ريم ناصر/.test(listT), listT.replace(/\s+/g, " ").slice(0, 220));
    ok("خالد ينقصه حقلان (الحالة الاجتماعية وتاريخ الميلاد)", /خالد سعيد[\s\S]*الحالة الاجتماعية، تاريخ الميلاد/.test(listT), listT.replace(/\s+/g, " ").slice(0, 200));
    ok("تنبيه أن من لم تُقرأ بياناتهم لا يُعدّون ناقصين", /لا يُعدّ ناقصاً/.test(b.textContent), "unread");
    const BL = App.centerCmd._gaps.blank;
    ok("«-» وكل أشكال الشَّرطة و N/A تُعدّ فارغة تحتاج تعبئة، والقيم الحقيقية لا", ["", "-", "--", "–", "—", "ـ", " - ", ".", "N/A", "null"].every(BL) && !["أعزب", "0", "2005-06-21", "دير البلح - شارع"].some(BL), "blank");
    {
      const fM = App.centerCmd._gaps.fields().filter((f) => f.name === "marital_status");
      const stD = App.centerCmd._gaps.stats([{ heads: ["الاسم", "رقم الطالب", "الجنس", "الحالة الاجتماعية"], rows: [{ cells: ["أ", "D1", "ذكر", "-"] }, { cells: ["ب", "D2", "ذكر", "–"] }, { cells: ["ج", "D3", "ذكر", "--"] }, { cells: ["د", "D4", "ذكر", "أعزب"] }], label: "" }], fM);
      ok("الحالة الاجتماعية «-» أو «–» أو «--» تُحسب ناقصة (3 من 4)", stD.per[0].blank === 3 && stD.per[0].filled === 1 && stD.withGaps.length === 3, JSON.stringify(stD.per[0]));
    }
    ok("أزرار Excel ونسخ الملخص", !!b.querySelector('[data-cc="gaps-xlsx"]') && !!b.querySelector('[data-cc="gaps-copy"]'), "btns");
    // تغيير الحقول يُعيد الحساب بلا قراءة جديدة
    const n0 = gcalls; const gi = b.querySelector('[data-gaps="f:birth_date"]'); gi.checked = false; gi.dispatchEvent(new Event("change", { bubbles: true })); await wait(200);
    const listT2 = (b.querySelector('[data-tblbox="gap-list"]') || {}).textContent || "";
    ok("إلغاء حقل يُحدّث النتيجة فوراً بلا قراءة جديدة (لم يعد «تاريخ الميلاد» ينقص أحداً في القائمة)", !/تاريخ الميلاد/.test(listT2) && /خالد سعيد/.test(listT2) && /سامي عمر/.test(listT2) && gcalls === n0 && n0 >= 1, [n0, gcalls]);
    agent.run = oldRun; c.state.results = null; c.state.gaps.out = null; c.state.gaps.fields = null; c.state.wideLimit = 0; c.state.mode = "report"; c.render();
  }

  // إكمال الفراغ من ملف «تصدير Excel» (الحالة الاجتماعية محفوظة عند المتقدم لا الطالب)
  {
    const mkFile = async () => {
      const wbE = new ExcelJS.Workbook(), wsE = wbE.addWorksheet("الطلاب");
      wsE.addRow(["بيانات الطلاب الكاملة مع بيانات طلب التقديم"]);
      wsE.addRow(["رقم الطالب", "اسم الطالب", "رقم الهوية", "الجوال 1", "الجنس", "الحالة الاجتماعية", "المحافظة", "المجموعة الحالية", "الدورة الحالية", "هوية المتقدم", "الحالة الاجتماعية للمتقدم", "محافظة المتقدم"]);
      wsE.addRow(["STU-1", "أحمد علي", "400000001", "0591111111", "ذكر", "-", "الوسطى", "S3G1", "المرحلة الثالثة", "400000001", "أعزب", "الوسطى"]);
      wsE.addRow(["STU-2", "خالد سعيد", "400000002", "0592222222", "ذكر", "-", "", "S3G1", "المرحلة الثالثة", "400000002", "متزوج", "خانيونس"]);
      wsE.addRow(["STU-3", "سامي عمر", "400000003", "0593333333", "ذكر", "أرمل", "الوسطى", "S3G2", "المرحلة الثالثة", "400000003", "", "الوسطى"]);
      wsE.addRow(["STU-4", "ريم ناصر", "400000004", "0594444444", "أنثى", "-", "الوسطى", "S3G2", "المرحلة الثالثة", "400000004", "-", "الوسطى"]);
      return new File([await wbE.xlsx.writeBuffer()], "students-basic-data.xlsx");
    };
    c.state.mode = "report"; c.state.enrich = null; c.state.enrichErr = ""; c.state.gaps.out = null; c.state.gaps.fields = null;
    const HR = ["الاسم", "رقم الطالب", "رقم الهوية", "الحالة الاجتماعية", "الجنس"];
    c.state.results = { at: new Date(), results: [{ type: "list", label: "كل", heads: HR, rows: [{ cells: ["أحمد علي", "STU-1", "400000001", "", "ذكر"] }, { cells: ["خالد سعيد", "STU-2", "400000002", "-", "ذكر"] }, { cells: ["سامي عمر", "STU-3", "400000003", "أرمل", "ذكر"] }, { cells: ["ريم ناصر", "STU-4", "400000004", "", "أنثى"] }] }] };
    c.render();
    ok("«تقرير جاهز»: بطاقة «إكمال الفراغ من ملف تصدير Excel» وفيها حقل الملف", !!b.querySelector("#cc-enrich-file") && /المتقدم/.test(b.querySelector(".cc-enrich").textContent), "card");
    const inpEn = b.querySelector("#cc-enrich-file"), dtEn = new DataTransfer(); dtEn.items.add(await mkFile()); inpEn.files = dtEn.files; inpEn.dispatchEvent(new Event("change", { bubbles: true }));
    for (let i = 0; i < 50 && !c.state.enrich && !c.state.enrichErr; i++) await wait(100); await wait(300);
    ok("الملف يُقرأ (صف العنوان الأول يُتجاوز) ويُستخرج 4 طلاب وحقول المتقدم", !!c.state.enrich && c.state.enrich.n === 4 && c.state.enrich.fields.includes("marital_status") && c.state.enrich.fields.includes("governorate_id"), JSON.stringify({ err: c.state.enrichErr, n: c.state.enrich && c.state.enrich.n, f: c.state.enrich && c.state.enrich.fields }));
    const cellsE = c.state.results.results[0].rows.map((x) => x.cells[3]);
    ok("الخلايا الفارغة تُكمَّل من المتقدم بالهوية، وما فيه قيمة لا يُمسّ", cellsE[0] === "أعزب" && cellsE[1] === "متزوج" && cellsE[2] === "أرمل" && cellsE[3] === "", JSON.stringify(cellsE));
    ok("شريط يذكر عدد الخلايا المكمَّلة (2) من الملف", /أُكملت 2 خلية فارغة من بيانات المتقدم/.test(b.textContent), (b.querySelector(".cc-alert.ok") || {}).textContent);
    // أداة «بيانات ناقصة» من الملف مباشرة
    c.state.mode = "gaps"; c.state.gaps.fields = ["marital_status", "governorate_id"]; c.render();
    ok("في «بيانات ناقصة» زر تحليل الملف مباشرة بلا قراءة", !!b.querySelector('[data-cc="gaps-file"]'), "btn");
    b.querySelector('[data-cc="gaps-file"]').click(); await wait(300);
    const sumE = (b.querySelector('[data-tblbox="gap-sum"]') || {}).textContent.replace(/\s+/g, " ") || "";
    const listE = (b.querySelector('[data-tblbox="gap-list"]') || {}).textContent || "";
    ok("الحالة الاجتماعية: مُدخَل 3 (منها 2 من المتقدم) وفارغ 1 فقط (ريم)", /الحالة الاجتماعية 3 2 1/.test(sumE) || (/الحالة الاجتماعية/.test(sumE) && /25%/.test(sumE)), sumE.slice(0, 200));
    ok("من ينقصه: ريم فقط (الحالة الاجتماعية)؛ خالد محافظته من المتقدم فلا ينقصه شيء", /ريم ناصر/.test(listE) && !/خالد سعيد/.test(listE) && !/أحمد علي/.test(listE) && !/سامي عمر/.test(listE), listE.replace(/\s+/g, " ").slice(0, 200));
    ok("عدّاد «خلية أُكملت من بيانات المتقدم» يظهر", /خلية أُكملت من بيانات المتقدم/.test(b.textContent), "stat");
    // ملف غير مناسب يُشرح
    c.state.enrich = null; c.state.mode = "report"; c.render();
    const wbBad = new ExcelJS.Workbook(); wbBad.addWorksheet("x").addRow(["الاسم", "الجوال"]);
    const inpB = b.querySelector("#cc-enrich-file"), dtB = new DataTransfer(); dtB.items.add(new File([await wbBad.xlsx.writeBuffer()], "x.xlsx")); inpB.files = dtB.files; inpB.dispatchEvent(new Event("change", { bubbles: true })); await wait(500);
    ok("ملف بلا «رقم الهوية» يُشرح خطؤه تحت الخانة", !c.state.enrich && /رقم الهوية/.test((b.querySelector(".cc-enrich .cc-alert") || {}).textContent || ""), c.state.enrichErr);
    c.state.enrich = null; c.state.enrichErr = ""; c.state.results = null; c.state.gaps.out = null; c.state.gaps.fields = null; c.state.mode = "report"; c.render();
  }

  // الجلب التلقائي لملف «تصدير Excel» من النظام (إضافة 1.5.8): بعد التقرير، وفي «بيانات ناقصة» بطلب واحد
  {
    const keepV = agent.version, keepRun = agent.run, seen = [];
    const wbA = new ExcelJS.Workbook(), wsA = wbA.addWorksheet("الطلاب");
    wsA.addRow(["بيانات الطلاب الكاملة مع بيانات طلب التقديم"]);
    wsA.addRow(["رقم الطالب", "اسم الطالب", "رقم الهوية", "الجوال 1", "الجنس", "الحالة الاجتماعية", "الحالة الاجتماعية للمتقدم"]);
    wsA.addRow(["STU-1", "أحمد علي", "400000001", "0591111111", "ذكر", "-", "أعزب"]); wsA.addRow(["STU-2", "خالد سعيد", "400000002", "0592222222", "ذكر", "-", "متزوج"]); wsA.addRow(["STU-3", "ريم ناصر", "400000003", "0593333333", "أنثى", "-", "-"]);
    const u8 = new Uint8Array(await wbA.xlsx.writeBuffer()); let bin = ""; u8.forEach((x) => { bin += String.fromCharCode(x); }); const B64 = btoa(bin);
    const HL = ["الاسم", "رقم الطالب", "رقم الهوية", "الجنس", "الحالة الاجتماعية"];
    const LROWS = [{ cells: ["أحمد علي", "STU-1", "400000001", "ذكر", ""] }, { cells: ["خالد سعيد", "STU-2", "400000002", "ذكر", "-"] }, { cells: ["ريم ناصر", "STU-3", "400000003", "أنثى", ""] }];
    const mockRun = async (cmds) => ({ results: cmds.map((cm) => { seen.push(cm.type + (cm.params && Object.keys(cm.params).length ? ":" + JSON.stringify(cm.params) : "")); return cm.type === "export" ? { type: "export", label: cm.label, name: "students-basic-data.xlsx", bytes: u8.length, b64: B64 } : { type: "list", label: cm.label, params: cm.params, heads: HL, rows: LROWS }; }) });
    c.state.groups = []; c.state.wideLimit = 100000; c.state.wide = null; c.state.enrichAuto = true; c.state.enrich = null; c.state.enrichErr = ""; c.state.results = null;
    // إضافة قديمة (1.5.7): لا أمر تصدير ولا خطأ
    agent.version = () => "1.5.7"; agent.run = mockRun; c.state.mode = "report"; c.state.sel.details = true; c.render();
    ok("إضافة 1.5.7: تنبيه أنها قديمة وزر «اجلب الآن» معطّل", /قديمة/.test((b.querySelector(".cc-enrich") || {}).textContent || "") && !!b.querySelector('[data-cc="enrich-now"][disabled]'), (b.querySelector(".cc-enrich") || {}).textContent);
    b.querySelector('[data-cc="run-selection"]').click(); for (let i = 0; i < 60 && (!c.state.results || c.state.busy); i++) await wait(100); await wait(300);
    ok("إضافة 1.5.7: التقرير يعمل بلا أمر تصدير ولا خطأ", seen.length === 1 && seen[0].startsWith("list") && !c.state.resultError && !c.state.enrich, JSON.stringify(seen));
    // إضافة 1.5.8: يلي التقرير جلب تلقائي لملف التصدير بالمرشحات نفسها
    agent.version = () => "1.5.8"; seen.length = 0; c.state.results = null; c.state.enrich = null; c.render();
    ok("إضافة 1.5.8: البطاقة تعلن دعم الجلب التلقائي وخيار «أكمل تلقائياً» مفعّل", /تدعم الجلب التلقائي/.test((b.querySelector(".cc-enrich") || {}).textContent || "") && !!b.querySelector('[data-enr="auto"]:checked'), "card");
    b.querySelector('[data-cc="run-selection"]').click(); for (let i = 0; i < 80 && (!c.state.results || c.state.busy); i++) await wait(100); await wait(400);
    ok("بعد التقرير: أمر list واحد ثم أمر export واحد (طلب واحد لكل أمر)", seen.length === 2 && seen[0].startsWith("list") && seen[1].startsWith("export"), JSON.stringify(seen));
    const cellsA = (c.state.results && c.state.results.results[0].rows.map((x) => x.cells[4])) || [];
    ok("الحالة الاجتماعية تُكمَّل تلقائياً من المتقدم (أعزب / متزوج) وتبقى فارغة لمن لا قيمة له", cellsA[0] === "أعزب" && cellsA[1] === "متزوج" && cellsA[2] === "", JSON.stringify(cellsA));
    ok("شريط «أُكملت 2 خلية» يظهر", /أُكملت 2 خلية فارغة/.test(b.textContent), (b.querySelector(".cc-alert.ok") || {}).textContent);
    seen.length = 0; b.querySelector('[data-cc="run-selection"]').click(); for (let i = 0; i < 80 && c.state.busy; i++) await wait(100); await wait(300);
    ok("إعادة التنفيذ: الذاكرة تكفي فلا أمر تصدير ثانٍ", !seen.some((x) => x.startsWith("export")), JSON.stringify(seen));
    // إيقاف الخيار
    c.state.enrich = null; c.state.enrichAuto = false; c.state.results = null; seen.length = 0; c.render();
    b.querySelector('[data-cc="run-selection"]').click(); for (let i = 0; i < 60 && (!c.state.results || c.state.busy); i++) await wait(100); await wait(300);
    ok("إلغاء «أكمل تلقائياً»: لا أمر تصدير", seen.length === 1 && seen[0].startsWith("list"), JSON.stringify(seen));
    // «اجلب الآن»
    c.state.enrichAuto = true; c.state.enrich = null; seen.length = 0; c.render();
    b.querySelector('[data-cc="enrich-now"]').click(); for (let i = 0; i < 60 && (!c.state.enrich || c.state.busy); i++) await wait(100); await wait(300);
    ok("«اجلب الآن من النظام»: أمر تصدير واحد ويُملأ ما في الذاكرة (3 طلاب)", seen.length === 1 && seen[0].startsWith("export") && c.state.enrich && c.state.enrich.n === 3, JSON.stringify({ seen, n: c.state.enrich && c.state.enrich.n }));
    // أداة «بيانات ناقصة»: طلبات تصدير فقط، بلا قراءة صفحة لكل طالب
    c.state.enrich = null; c.state.mode = "gaps"; c.state.gaps.fields = ["marital_status"]; c.state.gaps.out = null; c.state.gaps.tracks = []; c.state.gaps.stages = []; seen.length = 0; c.render();
    ok("«بيانات ناقصة»: التقدير «طلب تصدير واحد»", /طلب تصدير واحد/.test((b.querySelector("#cc-gaps .cc-sum") || {}).textContent || ""), (b.querySelector("#cc-gaps .cc-sum") || {}).textContent);
    b.querySelector('[data-cc="run-gaps"]').click(); for (let i = 0; i < 80 && !c.state.gaps.out && !c.state.resultError; i++) await wait(100); await wait(300);
    ok("«بيانات ناقصة»: أمر export واحد فقط (لا list ولا details)", seen.length === 1 && seen[0].startsWith("export") && c.state.gaps.out && c.state.gaps.out.src === "system", JSON.stringify({ seen, err: c.state.resultError }));
    const gl = (b.querySelector('[data-tblbox="gap-list"]') || {}).textContent || "";
    ok("الناقص الحقيقي بعد الإكمال: ريم فقط", /ريم ناصر/.test(gl) && !/أحمد علي/.test(gl) && !/خالد سعيد/.test(gl), gl.replace(/\s+/g, " ").slice(0, 160));
    {   // ملف Excel للتعبئة: عمود لكل حقل، والناقص فارغ مظلّل
      const keepDl = App.ui.download; let got = null; App.ui.download = (name, blob) => { got = { name, blob }; };
      c.state.gaps.fields = ["marital_status", "birth_date"]; c.render();
      b.querySelector('[data-cc="gaps-xlsx"]').click(); for (let i = 0; i < 40 && !got; i++) await wait(100);
      App.ui.download = keepDl;
      const wbX = new ExcelJS.Workbook(); if (got) await wbX.xlsx.load(await got.blob.arrayBuffer());
      const wsX = wbX.getWorksheet("من ينقصه (للتعبئة)"), hx = wsX ? wsX.getRow(1).values.slice(1).map(String) : [];
      ok("ورقة «من ينقصه (للتعبئة)»: الاسم والمسار والمجموعة ثم عمود لكل حقل", !!wsX && ["الاسم", "رقم الطالب", "رقم الهوية", "الجوال", "المسار", "الدورة", "المجموعة"].every((h, i) => hx[i] === h) && hx.includes("الحالة الاجتماعية") && hx[hx.length - 1] === "عدد الناقص", JSON.stringify(hx));
      const mi = hx.indexOf("الحالة الاجتماعية") + 1, r2 = wsX && wsX.getRow(2), cM = r2 && r2.getCell(mi);
      ok("صف ريم: خلية الحالة الاجتماعية فارغة ومظلّلة للتعبئة", !!r2 && String(r2.getCell(1).value) === "ريم ناصر" && !cM.value && cM.fill && cM.fill.fgColor && cM.fill.fgColor.argb === "FFFFF2CC", JSON.stringify(r2 && r2.values));
    }
    agent.version = keepV; agent.run = keepRun; c.state.enrich = null; c.state.results = null; c.state.gaps.out = null; c.state.gaps.fields = null; c.state.sel.details = false; c.state.wideLimit = 0; c.state.mode = "report"; c.render();
  }

  // مطابقة التوقيعات بكل الأدلة: أرقام بخطأ خانة، وتبادل الخانات، والمسار، وأجزاء الأرقام في بحث النظام
  {
    const S = c.state.sig, keep = { reg: S.reg, rows: S.rows, manual: S.manual, lookups: S.lookups, nameHits: S.nameHits };
    S.reg = [
      { key: "R1", name: "أحمد علي محمد سالم", stu: "R1", id: "403734726", phone: "0592075178", group: "S3G1", course: "مسار الحلاقة الرجالية - المرحلة الثالثة" },
      { key: "R2", name: "خالد سعيد عمر", stu: "R2", id: "404137440", phone: "0592130478", group: "S3G1", course: "مسار الحلاقة الرجالية - المرحلة الثالثة" },
      { key: "R3", name: "سارة محمود خليل", stu: "R3", id: "406037630", phone: "0594541899", group: "S3G2", course: "مسار التجميل النسائي - المرحلة الثالثة" },
      { key: "R4", name: "سارة محمود خليل", stu: "R4", id: "410000001", phone: "0590000001", group: "S3G3", course: "مسار الخياطة والتطريز - المرحلة الثالثة" },
    ];
    const row = (id, name, nid, phone, extra) => Object.assign({ id, file: "a.jpg", name, nid, phone, signed: true, conf: 0.9, keep: true, form: "" }, extra || {});
    S.rows = [
      row("a:0", "احمد علي محمد سالم", "403734728", ""),                        // هوية بخانة خاطئة
      row("a:1", "خالد سعيد عمر", "0592130478", ""),                            // الجوال في خانة الهوية
      row("a:2", "سارة محمود خليل", "", "", { trackAuto: "الخياطة والتطريز" }), // المسار يختار سارة الخياطة
    ];
    S.manual = {}; S.lookups = {}; S.nameHits = {};
    const o = App.centerCmd._sig.compute();
    const st = (k) => (o.items.find((x) => x.reg.key === k) || {});
    ok("هوية مقروءة بخانة خاطئة: تُطابَق مع الاسم وتُشرح «خطأ قراءة»", st("R1").st === "signed" && /فرق خانة/.test(st("R1").how), JSON.stringify(st("R1").how));
    ok("الجوال مكتوب في خانة الهوية: يُطابَق ويُشرح", st("R2").st === "signed" && /خانة الهوية/.test(st("R2").how), JSON.stringify(st("R2").how));
    ok("اسمان متطابقان في مسارين: مسار الورقة (الخياطة) يختار الطالبة الصحيحة", st("R4").st === "signed" && st("R3").st === "absent", JSON.stringify({ r3: st("R3").st, r4: st("R4").st }));
    ok("المسار من عنوان الورقة حين لا يقرؤه الذكاء", /التجميل/.test(App.centerCmd._sig.trackOf({ titleAuto: "كشف توقيع مسار التجميل النسائي - المرحلة الثالثة" }) || "") || App.centerCmd._sig.trackOf({ titleAuto: "x" }) === "", App.centerCmd._sig.trackOf({ titleAuto: "كشف توقيع مسار التجميل النسائي" }));
    // تقييم مرشحي النظام
    const cs = App.centerCmd._sig.candScore;
    ok("مرشح النظام: رقم هوية بفرق خانة + اسم قريب ← تقييم عالٍ (≥0.9)", cs({ name: "احمد علي", nid: "403734728", phone: "" }, { name: "أحمد علي محمد سالم", id: "403734726", phone: "", track: "الحلاقة الرجالية" }) >= 0.9);
    ok("مرشح النظام: صف بلا اسم وهويته بفرق خانة ← مقبول", cs({ name: "(بلا اسم — هوية 403734728)", nid: "403734728", phone: "" }, { name: "أحمد علي", id: "403734726", phone: "" }) >= 0.9);
    ok("مرشح النظام: الاسم نفسه من مسار مختلف ← تقييم أقل من مساره", cs({ name: "سارة محمود خليل", nid: "", phone: "", trackAuto: "التجميل" }, { name: "سارة محمود خليل", id: "1", phone: "", track: "الخياطة" }) < cs({ name: "سارة محمود خليل", nid: "", phone: "", trackAuto: "التجميل" }, { name: "سارة محمود خليل", id: "1", phone: "", track: "التجميل النسائي" }));
    ok("أجزاء الأرقام للبحث: أول 6 وآخر 6 من الهوية وآخر 7 من الجوال", App.centerCmd._sig.digitQueries({ nid: "403734728", phone: "0592130478" }).join() === "403734,734728,2130478");
    {   // رقمان قريبان معاً (هوية بتبادل خانتين + جوال بفرق خانة) يكفيان ولو أخطأت قراءة الاسم؛ والقراءة المكررة لا تُعدّ «غير معروفة»
      const mn = App.ccUtil.matchNames([{ name: "أحمد علي محمد سالم", id: "403734726", phone: "0592075178" }, { name: "خالد سعيد عمر", id: "404137440", phone: "0592130478" }], [{ name: "مراد خافض ابو ديده", id: "403734762", phone: "0592075179" }]);
      ok("الهوية بتبادل خانتين والجوال بفرق خانة: مطابقة مؤكَّدة رغم اختلاف الاسم", mn.pairs.length === 1 && mn.pairs[0].reg === 0 && mn.pairs[0].sure && mn.pairs[0].by === "id~phone~", JSON.stringify(mn.pairs));
      const mn2 = App.ccUtil.matchNames([{ name: "أحمد علي محمد سالم", id: "403734726", phone: "0592075178" }], [{ name: "مراد خافض ابو ديده", id: "403734762", phone: "0599999999" }]);
      ok("رقم واحد قريب واسم مختلف تماماً: لا تخمين", mn2.pairs.length === 0, JSON.stringify(mn2.pairs));
      const keepRows = S.rows;
      S.rows = [row("d:0", "احمد علي محمد سالم", "403734726", ""), Object.assign(row("d:1", "احمد على محمد سالم", "403734726", ""), { file: "a - Copy.jpg" }), Object.assign(row("d:2", "مراد خافض", "404137404", "0592130487"), { file: "a - Copy.jpg" })];
      S.manual = {}; S.lookups = {}; S.nameHits = {};
      const od = App.centerCmd._sig.compute();
      ok("الورقة نفسها مرفوعة مرتين: القراءة الثانية «مكررة» لا «غير معروفة»، والرقمان القريبان يُطابقان خالد", od.orphans.length === 0 && od.dups.length === 1 && od.dups[0].reg.key === "R1" && od.items.find((x) => x.reg.key === "R2").found && od.items.find((x) => x.reg.key === "R2").found.id === "d:2", JSON.stringify({ orphans: od.orphans.map((f) => f.id), dups: od.dups.map((d) => d.f.id + ">" + d.reg.key) }));
      S.rows = keepRows;
    }
    {   // اقتراحات بالأرقام: ٥ أرقام صحيحة فأكثر في الهوية أو الجوال، والقرار للمستخدم
      const keepRows = S.rows, keepMode = c.state.mode;
      S.rows = [row("g:0", "اسم مختلف كلياً", "403734799", ""), row("g:1", "اسم آخر بعيد", "", "0590000478")];
      S.manual = {}; S.lookups = {}; S.nameHits = {};
      const SG = App.centerCmd._sig;
      const da = SG.digitAgree("403734799", "403734726"), ds = SG.digitAgree("403700026", "403734726");
      ok("توافق الأرقام: 7 أرقام متتالية (4037347) بالخط العريض", da.n === 7 && da.mark === "<b>4</b><b>0</b><b>3</b><b>7</b><b>3</b><b>4</b><b>7</b>26", JSON.stringify(da));
      ok("أرقام متفرقة في مواضعها لا تُحسب: 403700026 مقابل 403734726 أطول جزء متتالٍ 4 فقط", ds.n === 4, JSON.stringify(ds));
      const cg = SG.digitCands(S.rows[0]);
      ok("اسم لم يُعرف وهويته توافق مسجّلاً في 7 أرقام متتالية: يُقترح (أحمد) وحده", cg.length === 1 && cg[0].r.key === "R1" && cg[0].ia.n === 7, JSON.stringify(cg.map((x) => x.r.key + ":" + x.ia.n + "/" + x.pa.n)));
      ok("الجوال يُقارن بآخر 7 أرقام فقط (البادئة لا تصنع توافقاً)", SG.digitCands(S.rows[1]).every((x) => x.pa.n >= 5) && SG.digitCands({ name: "س", nid: "", phone: "0599999999" }).length === 0, JSON.stringify(SG.digitCands(S.rows[1]).map((x) => x.r.key + ":" + x.pa.n)));
      c.state.mode = "sign"; c.render();
      const box = b.querySelector(".cc-sigdig");
      ok("بطاقة «اقتراحات بالأرقام» تحت غير المعروفين بزرَّي «هو نفسه» و«ليس هو»", !!box && !!box.querySelector('[data-cc="sig-dig-ok"][data-k="R1"]') && !!box.querySelector('[data-cc="sig-dig-no"]') && /<b>4<\/b>/.test(box.innerHTML), box && box.textContent.slice(0, 120));
      box.querySelector('[data-cc="sig-dig-ok"][data-k="R1"]').click(); await wait(120);
      const og = SG.compute();
      ok("«هو نفسه»: رُبط بالمسجّل وخرج من غير المعروفين", (og.items.find((x) => x.reg.key === "R1").found || {}).id === "g:0" && !og.orphans.some((f) => f.id === "g:0"), JSON.stringify({ r1: (og.items.find((x) => x.reg.key === "R1").found || {}).id, orphans: og.orphans.map((f) => f.id) }));
      const keyNo = (SG.digitCands(S.rows[1])[0] || {}).r;
      if (keyNo) { c.render(); b.querySelector('.cc-sigdig [data-cc="sig-dig-no"][data-f="g:1"]').click(); await wait(120); }
      ok("«ليس هو»: يختفي الاقتراح ولا يعود", !keyNo || !SG.digitCands(S.rows[1]).some((x) => x.r.key === keyNo.key), keyNo ? keyNo.key : "none");
      App.centerCmd._sig.learn && App.centerCmd._sig.learn.clear && App.centerCmd._sig.learn.clear();
      try { localStorage.removeItem("tamkeen:sig-block"); localStorage.removeItem("tamkeen:sig-learn"); } catch (e) { /* */ }
      S.rows = keepRows; S.manual = {}; c.state.mode = keepMode; c.render();
    }
    {   // «هو نفسه» لمسجّل مطابَق من ورقة أخرى: تُسجَّل قراءة مكررة ولا تُنزع مطابقته الأولى
      const keepRows = S.rows, keepMode = c.state.mode, SG = App.centerCmd._sig;
      S.rows = [row("h:0", "احمد علي محمد سالم", "403734726", ""), Object.assign(row("h:1", "اسم مقروء خطأ", "403734799", ""), { file: "b.jpg" })];
      S.manual = {}; S.lookups = {}; S.nameHits = {}; S.dupOf = {};
      c.state.mode = "sign"; c.render();
      const tk = b.querySelector('.cc-sigdig [data-cc="sig-dig-ok"][data-f="h:1"][data-k="R1"]');
      ok("الاقتراح يُنبّه أن المسجّل مطابَق من ورقة أخرى", !!tk && /مطابَق من ورقة أخرى/.test(tk.closest(".cc-dig-c").textContent), tk && tk.closest(".cc-dig-c").textContent);
      tk.click(); await wait(120);
      const oh = SG.compute();
      ok("بعد «هو نفسه»: أحمد باقٍ مطابَقاً بورقته الأولى، والقراءة الثانية «مكررة» لا «غير معروفة»", (oh.items.find((x) => x.reg.key === "R1").found || {}).id === "h:0" && oh.dups.some((d) => d.f.id === "h:1" && d.reg.key === "R1") && !oh.orphans.some((f) => f.id === "h:1"), JSON.stringify({ r1: (oh.items.find((x) => x.reg.key === "R1").found || {}).id, dups: oh.dups.map((d) => d.f.id), orphans: oh.orphans.map((f) => f.id) }));
      try { localStorage.removeItem("tamkeen:sig-block"); localStorage.removeItem("tamkeen:sig-learn"); } catch (e) { /* */ }
      // السرعة: 260 مسجّلاً و230 اسماً مقروءاً في 4 نماذج — رسم النتيجة لا يتجاوز ثانيتين
      const keepReg = S.reg;
      const fakeReg = Array.from({ length: 260 }, (_, i) => ({ key: "P" + i, name: ["محمد", "أحمد", "سارة", "ليلى", "خالد"][i % 5] + " " + ["علي", "حسن", "يوسف", "عمر"][i % 4] + " " + ["الشامي", "النجار", "العطار", "الحلبي", "المصري", "القدسي"][i % 6] + " " + i, stu: "P" + i, id: String(400000000 + i * 7919), phone: "059" + String(1000000 + i * 3571).slice(-7), group: "S3G" + (1 + (i % 2)), course: "مسار الحلاقة الرجالية - المرحلة الثالثة" }));
      S.reg = fakeReg; S.manual = {}; S.dupOf = {};
      S.rows = Array.from({ length: 230 }, (_, i) => Object.assign(row("pf:" + i, fakeReg[i].name.replace(/ \d+$/, ""), i % 3 ? fakeReg[i].id : "", ""), { form: ["إخلاء", "تصوير", "حقيبة", "تعهد"][i % 4], file: "s" + (i % 20) + ".jpg" }));
      const t0 = performance.now(); c.render(); const t1 = performance.now(); c.render(); const t2 = performance.now();
      ok("السرعة: رسم نتيجة 260 مسجّلاً و230 اسماً في 4 نماذج أقل من ثانيتين (والرسم الثاني أسرع بالذاكرة)", t1 - t0 < 2000 && t2 - t1 < 2000, Math.round(t1 - t0) + "ms ثم " + Math.round(t2 - t1) + "ms");
      S.reg = keepReg; S.rows = keepRows; S.manual = {}; S.dupOf = {}; c.state.mode = keepMode; c.render();
    }
    {   // العرض المبسّط: ثلاثة جداول فقط ظاهرة، والباقي مطويّ
      S.rows.push(row("a:3", "اسم غير معروف تماماً", "", ""));
      const keepMode = c.state.mode; c.state.mode = "sign"; c.render();
      const boxes = [...b.querySelectorAll(".cc-sig-simple .cc-sig3")], titles = boxes.map((x) => x.querySelector("h4").textContent.trim());
      ok("نتيجة المطابقة: ثلاثة جداول فقط (من وُجدوا، المتبقون، أسماء لم تُعرف)", boxes.length === 3 && /وُجدوا/.test(titles[0]) && /لم يوقّعوا/.test(titles[1]) && /لم تُعرف/.test(titles[2]), JSON.stringify(titles));
      const n = (i) => boxes[i] ? (boxes[i].querySelector(".cc-badge") || {}).textContent : "";
      ok("الأعداد: وُجد 3 (أحمد وخالد وسارة الخياطة)، والمتبقي 1 (سارة التجميل)، وغير المعروف 1", n(0) === "3" && n(1) === "1" && n(2) === "1", JSON.stringify([n(0), n(1), n(2)]));
      ok("الجدول الأول يشرح كيف عُرف كل اسم", /فرق خانة/.test(boxes[0].textContent) && /خانة الهوية/.test(boxes[0].textContent), "how");
      const folds = [...b.querySelectorAll(".cc-sigall, .cc-sig-rows-fold")];
      ok("كل التفاصيل والأدوات وجدول الأسماء المقروءة مطويّة افتراضياً", folds.length >= 2 && folds.every((d) => !d.open), JSON.stringify(folds.map((d) => d.className + ":" + d.open)));
      c.state.mode = keepMode;
    }
    {   // نموذجان: جدول واحد بعمود لكل نموذج، وجدول واحد لغير المعروفين من كل النماذج (بلا تكرار)
      const F1 = "إخلاء مسؤولية", F2 = "موافقة تصوير", fr = (id, name, nid, form) => row(id, name, nid, "", { form });
      S.rows = [fr("m:0", "احمد علي محمد سالم", "403734726", F1), fr("m:1", "خالد سعيد عمر", "404137440", F1), fr("m:2", "احمد علي محمد سالم", "403734726", F2),
        fr("m:3", "مجهول الاسم تماماً", "", F1), fr("m:4", "مجهول الاسم تماماً", "", F2)];
      const km = c.state.mode; c.state.mode = "sign"; c.render();
      const boxes = [...b.querySelectorAll(".cc-sig-simple .cc-sig3")].filter((x) => !x.closest("details")), t1 = boxes[0] && boxes[0].querySelector("table"), hs = t1 ? [...t1.querySelectorAll("thead th")].map((x) => x.textContent.trim()) : [];
      ok("نموذجان: جدولان فقط (كل الطلاب، وغير المعروفين)", boxes.length === 2 && /كل الطلاب/.test(boxes[0].textContent) && /لم تُعرف/.test(boxes[1].querySelector("h4").textContent), boxes.map((x) => x.querySelector("h4").textContent).join(" | "));
      ok("الجدول الأول فيه عمود لكل نموذج وعمود الحالة", hs.includes(F1) && hs.includes(F2) && hs[hs.length - 1] === "الحالة", JSON.stringify(hs));
      const trs = t1 ? [...t1.querySelectorAll("tbody tr")].map((tr) => tr.textContent) : [];
      ok("أحمد «وقّع النموذجين»، وخالد «ينقصه: موافقة تصوير»", trs.some((x) => /سالم/.test(x) && /وقّع النموذجين/.test(x)) && trs.some((x) => /خالد/.test(x) && /ينقصه: موافقة تصوير/.test(x)), JSON.stringify(trs.slice(0, 4)));
      const u = boxes[1] && boxes[1].querySelectorAll("tbody tr");
      ok("الاسم غير المعروف في النموذجين صفّ واحد بعمود النماذج", !!u && u.length === 1 && new RegExp(F1).test(u[0].textContent) && new RegExp(F2).test(u[0].textContent), u && [...u].map((x) => x.textContent).join(" | "));
      const uh = boxes[1] ? [...boxes[1].querySelectorAll("thead th")].map((x) => x.textContent.trim()) : [];
      ok("غير المعروف: عمودا المسار والمجموعة — من زملائه المعروفين في نفس الورقة (S3G1 الحلاقة)", uh.includes("المسار") && uh.includes("المجموعة") && !!u && /S3G1/.test(u[0].textContent) && /الحلاقة الرجالية/.test(u[0].textContent) && /زملاؤه في الورقة \(3 من 3\)/.test(u[0].textContent), u && u[0].textContent);
      const w1 = App.centerCmd._sig.where({ id: "zz", file: "a.jpg", name: "س", groupAuto: "المجموعة G2", trackAuto: "التجميل النسائي" });
      ok("مجموعة مكتوبة في الورقة تتقدّم على استنتاج الزملاء", w1.group === "G2" && w1.gHow === "من الورقة" && /التجميل/.test(w1.track), JSON.stringify(w1));
      {   // البحث في النظام: بالهوية والجوال معاً، وما بُحث بالهوية وحدها سابقاً ولم يُوجد يُعاد بالجوال
        const SG = App.centerCmd._sig, orphan = { id: "m:3", file: "a.jpg", name: "مجهول الاسم تماماً", nid: "904594889", phone: "0599365506" };
        S.rows.find((x) => x.id === "m:3").nid = orphan.nid; S.rows.find((x) => x.id === "m:3").phone = orphan.phone;
        S.lookups = { "m:3": { q: "904594889", list: [], none: true } }; S.nameHits = { "m:3": { list: [], at: 1 } };
        const pl = SG.pendingLookups().find((t) => t.f.id === "m:3");
        ok("اسم بُحث بهويته وحدها ولم يُوجد: يُعاد البحث بالهوية والجوال", !!pl && pl.qs.join() === "904594889,0599365506", JSON.stringify(pl && pl.qs));
        const krF = agent.run, kvF = agent.version; let sentL = null;
        agent.version = () => "1.6.0"; agent.run = async (cmds) => { if (!sentL) sentL = cmds[0]; return { results: [{ index: 0, type: "lookup", items: cmds[0].items.map(() => ({ count: 0, rows: [] })) }] }; };
        c.render(); const fb = b.querySelector('[data-cc="sig-findall"]');
        ok("زر «ابحث عنهم في النظام بالهوية والجوال والاسم» فوق جدول غير المعروفين", !!fb, "btn");
        fb.click(); for (let i = 0; i < 40 && (!sentL || c.state.busy); i++) await wait(100); await wait(150);
        ok("أمر البحث يرسل الهوية والجوال كليهما", !!sentL && sentL.type === "lookup" && sentL.items.map((x) => x.q).join() === "904594889,0599365506", JSON.stringify(sentL));
        ok("نتيجة البحث تذكر ما بُحث به: «بحثتُ بالهوية … وبالجوال … فلم أجد طالباً»", /بحثتُ بالهوية 904594889 وبالجوال 0599365506 فلم أجد طالباً/.test(SG.lookupText(Object.assign({}, orphan))), SG.lookupText(Object.assign({}, orphan)));
        agent.run = krF; agent.version = kvF; S.lookups = {}; S.nameHits = {};
      }
      {   // البحث في الصفحات الثلاث: صف من «المتقدمين» بهوية بفرق خانة وجوالها نفسه يُقبل ويُعرض مصدره
        const SG = App.centerCmd._sig, orphan = { id: "m:3", file: "a.jpg", name: "مجهول الاسم تماماً", nid: "904594889", phone: "0599365506" };
        S.lookups = {}; S.nameHits = { "m:3": { list: [], at: 1 }, "m:4": { list: [], at: 1 } };
        const krG = agent.run, kvG = agent.version; let sentG = null;
        const AH = ["#", "الاسم", "رقم الهوية", "الجوال", "الجنس", "المحافظة", "الحالة الصحية", "الحالة"];
        agent.version = () => "1.6.1";
        agent.run = async (cmds) => { if (!sentG) sentG = cmds[0]; return { results: [{ index: 0, type: "lookup", items: cmds[0].items.map((it) => (it.q === "0599365506" ? { q: it.q, count: 1, heads: [], rows: [], parts: [{ source: "applicants", heads: AH, rows: [{ cells: ["3272", "مجهول الاسم تماماً", "404594889", "0599365506 0599316145", "أنثى", "الوسطى", "سليم", "نشط"] }] }] } : { q: it.q, count: 0, heads: [], rows: [], parts: [] })) }] }; };
        c.render(); b.querySelector('[data-cc="sig-findall"]').click();
        for (let i = 0; i < 40 && (!sentG || c.state.busy); i++) await wait(100); await wait(150);
        ok("أمر البحث بالأرقام يشمل الطلاب والمتقدمين والطلبات", !!sentG && (sentG.sources || []).join() === "students,applicants,applications", JSON.stringify(sentG && sentG.sources));
        const lkG = S.lookups["m:3"];
        ok("صف المتقدمة يُقبل (الجوال نفسه) ومصدره «متقدم» وهويته الصحيحة 404594889", !!lkG && lkG.list.length === 1 && lkG.list[0].source === "applicants" && lkG.list[0].id === "404594889" && lkG.list[0].phones.join() === "0599365506,0599316145", JSON.stringify(lkG));
        ok("نتيجة البحث: «في النظام (متقدم): … هويته 404594889»", /في النظام \(متقدم\)/.test(SG.lookupText(orphan)) && /هويته 404594889/.test(SG.lookupText(orphan)), SG.lookupText(orphan));
        agent.run = krG; agent.version = kvG; S.lookups = {}; S.nameHits = {};
      }
      ok("تفاصيل كل نموذج والأدوات مطويّة", [...b.querySelectorAll(".cc-sig-perform, .cc-sig-tools")].every((d) => !d.open) && !!b.querySelector(".cc-sig-perform"), "fold");
      c.state.mode = km;
    }
    {   // غير المعروفين: فصلهم حسب المسار ومقارنتهم بكل طلاب مسارهم في النظام
      const trF = ((App.centerSchema.studentFilters.fields || []).find((f) => f.name === "track_id") || { options: [] }).options.filter((o) => o.v !== "");
      const T = trF[0], tName = T ? T.t : "";
      S.rows = [row("u:0", "احمد علي محمد سالم", "403734726", ""), row("u:1", "منى خالد يوسف", "", "", { trackAuto: tName }), row("u:2", "ليث حسن العمري", "", "")];
      S.lookups = {}; S.nameHits = {}; S.manual = {};
      const plan = App.centerCmd._sig.retrackPlan();
      ok("خطة المقارنة: أمر لمسار منى، وأمر واحد لكل الطلاب لمن لا مسار له", plan.size === 2 && plan.has(String(T.v)) && plan.has("*"), JSON.stringify([...plan.keys()]));
      const kr = agent.run, kv = agent.version, seenL = [];
      agent.run = async (cmds) => ({ results: cmds.map((cm) => { seenL.push(JSON.stringify(cm.params || {})); const H = ["الاسم", "رقم الطالب", "رقم الهوية", "الجوال", "المسار", "المرحلة", "المجموعة"];
        return cm.params && cm.params.track_id ? { type: "list", label: cm.label, heads: H, rows: [{ cells: ["منى خالد يوسف", "S90", "490000001", "0599000001", tName, "المرحلة الثانية", "S2G1"] }, { cells: ["هدى سمير", "S91", "490000002", "0599000002", tName, "المرحلة الأولى", "S1G1"] }] }
          : { type: "list", label: cm.label, heads: H, rows: [{ cells: ["ليث حسن العمري", "S95", "490000009", "0599000009", "مسار آخر", "المرحلة الأولى", "S1G9"] }] }; }) });
      const km2 = c.state.mode; c.state.mode = "sign"; c.render();
      const btnR = b.querySelector('[data-cc="sig-retrack"]');
      ok("زر «افصلهم حسب المسار وقارن مرة أخرى» مع العدد حسب المسار", !!btnR && /2 أوامر قراءة/.test(btnR.textContent) && /حسب المسار:/.test(b.querySelector(".cc-sig-retrack").textContent), btnR && btnR.textContent);
      btnR.click(); for (let i = 0; i < 60 && c.state.busy; i++) await wait(100); await wait(300);
      ok("قراءة طلاب مسار منى (track_id) وكل الطلاب لمن لا مسار له", seenL.some((x) => x.includes('"track_id"')) && seenL.some((x) => x === "{}"), JSON.stringify(seenL));
      const lk = S.lookups || {};
      ok("منى وليث عُرفا من النظام بالمقارنة حسب المسار (بمرحلتهما ومجموعتهما)", lk["u:1"] && lk["u:1"].by === "retrack" && lk["u:1"].list[0].stage === "المرحلة الثانية" && lk["u:2"] && lk["u:2"].list[0].group === "S1G9", JSON.stringify(Object.keys(lk)));
      const unkBox = [...b.querySelectorAll(".cc-sig-simple .cc-sig3")].filter((x) => !x.closest("details"))[2];
      ok("بعد المقارنة: لم يبقَ اسم غير معروف", !!unkBox && (unkBox.querySelector(".cc-badge") || {}).textContent === "0", unkBox && unkBox.textContent.slice(0, 120));
      agent.run = kr; agent.version = kv; c.state.mode = km2;
    }
    Object.assign(S, keep); c.render();
  }

  // مصدر ثانٍ لمطابقة التوقيعات: ملف Excel بأسماء (بجانب الصور)
  {
    c.state.mode = "sign"; c.state.groups = [];
    c.state.sig = Object.assign(c.state.sig, { tracks: ["1"], stages: [], status: "5", files: [], manual: {}, lookups: {}, nameHits: {}, reg: null, rows: null, fileKeys: [], done: [], xl: null });
    c.render();
    ok("خيار «أو ملف Excel بأسماء» يظهر بجانب رفع الصور", !!b.querySelector("#cc-sig-xl") && !!b.querySelector("#cc-sig-files") && /أو ملف Excel بأسماء/.test(b.querySelector(".cc-sigxl").textContent), "view");
    {   // رفع ملف حقيقي عبر حدث الاختيار (لا ضبط الحالة مباشرة)
      const wbT = new ExcelJS.Workbook(), wsT = wbT.addWorksheet("كشف");
      wsT.addRow(["م", "الاسم", "رقم الهوية", "الجوال"]); wsT.addRow([1, "سعيد علي أحمد", "1000000001", "0501112222"]); wsT.addRow([2, "ريم سالم محمد", "1000000002", "0503334444"]); wsT.addRow([3, "خالد عمر", "1000000003", ""]);
      const bufT = await wbT.xlsx.writeBuffer(), fT = new File([bufT], "كشف حقيقي.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const inpT = b.querySelector("#cc-sig-xl"), dtT = new DataTransfer(); dtT.items.add(fT); inpT.files = dtT.files; inpT.dispatchEvent(new Event("change", { bubbles: true }));
      for (let i = 0; i < 40 && !c.state.sig.xl && !c.state.resultError; i++) await wait(100); await wait(200);
      ok("رفع الملف عبر الاختيار يعرض لوحة الأعمدة (الاسم والهوية والجوال مخمَّنة)", !!c.state.sig.xl && !!b.querySelector('[data-sigxl="name"]') && c.state.sig.xl.map.name === 1 && c.state.sig.xl.map.id === 2 && c.state.sig.xl.map.phone === 3, JSON.stringify({ err: c.state.resultError, map: c.state.sig.xl && c.state.sig.xl.map }));
      {   // ملف يتعثّر به ExcelJS (مسار workbook غير قياسي ونصوص inline): القارئ المباشر يقرؤه
        const zip = new JSZip();
        zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>');
        zip.file("_rels/.rels", '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="/xl/book.xml"/></Relationships>');
        zip.file("xl/book.xml", '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="النماذج" sheetId="1" r:id="rId9"/></sheets></workbook>');
        zip.file("xl/_rels/book.xml.rels", '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/sheets/s1.xml"/></Relationships>');
        zip.file("xl/sharedStrings.xml", '<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>الاسم</t></si><si><t>الهوية</t></si><si><r><t>سعيد </t></r><r><t>علي</t></r></si></sst>');
        zip.file("xl/sheets/s1.xml", '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2"><v>1000000001</v></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>ريم سالم</t></is></c><c r="C3"><v>1000000002</v></c></row></sheetData></worksheet>');
        const blobR = await zip.generateAsync({ type: "arraybuffer" }), fR = new File([blobR], "غير قياسي.xlsx");
        let rr = null, rerr = ""; try { rr = await App.centerXl.readWorkbook(fR); } catch (e) { rerr = e.message; }
        ok("ملف غير قياسي لا تقرؤه ExcelJS يُقرأ بالقارئ المباشر: الأوراق والنصوص المشتركة والأعمدة المتباعدة", !!rr && rr.sheets.length === 1 && rr.sheets[0].name === "النماذج" && rr.sheets[0].heads.join("|") === "الاسم|عمود 2|الهوية" && rr.sheets[0].rows.length === 2 && rr.sheets[0].rows[0][0] === "سعيد علي" && rr.sheets[0].rows[1][2] === "1000000002", JSON.stringify({ rerr, rr }));
      }
      {   // ملفات تُسمّى .xlsx وهي ليست xlsx: جدول HTML (تصدير نظام) / Excel XML 2003 / قديم OLE / نص
        const rd = async (parts, name) => { try { return { r: await App.centerXl.readWorkbook(new File(parts, name)) }; } catch (e) { return { e: e.message }; } };
        const h = await rd(['﻿<html><body><table><tr><th>الاسم</th><th>الهوية</th></tr><tr><td>سعيد علي</td><td>١٠٠٠٠٠٠٠٠١</td></tr><tr><td>ريم سالم</td><td>1000000002</td></tr></table></body></html>'], "تصدير.xlsx");
        ok("جدول HTML بامتداد xlsx يُقرأ (تصدير الأنظمة)", !!h.r && h.r.sheets.length === 1 && h.r.sheets[0].heads.join("|") === "الاسم|الهوية" && h.r.sheets[0].rows.length === 2 && h.r.sheets[0].rows[0][0] === "سعيد علي", JSON.stringify(h));
        const x2 = await rd(['<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="كشف"><Table><Row><Cell><Data ss:Type="String">الاسم</Data></Cell><Cell><Data ss:Type="String">الجوال</Data></Cell></Row><Row><Cell><Data ss:Type="String">خالد عمر</Data></Cell><Cell><Data ss:Type="String">0501234567</Data></Cell></Row></Table></Worksheet></Workbook>'], "قديم.xlsx");
        ok("Excel XML 2003 بامتداد xlsx يُقرأ", !!x2.r && x2.r.sheets[0].name === "كشف" && x2.r.sheets[0].rows[0][1] === "0501234567", JSON.stringify(x2));
        const ole = await rd([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0])], "محمي.xlsx");
        ok("ملف OLE (xls قديم أو محمي بكلمة سر) يُشرح سببه", /\.xls/.test(ole.e || "") && /كلمة سر/.test(ole.e || ""), JSON.stringify(ole));
        const tx = await rd(["name,id; أ,1"], "csv.xlsx");
        ok("نص CSV بامتداد xlsx يُشرح أنه ليس xlsx", /ليس ملف xlsx/.test(tx.e || ""), JSON.stringify(tx));
      }
      const inpE = b.querySelector("#cc-sig-xl"), dtE = new DataTransfer(); dtE.items.add(new File(["x"], "قديم.xls")); inpE.files = dtE.files; inpE.dispatchEvent(new Event("change", { bubbles: true })); await wait(300);
      ok("ملف بصيغة .xls يُشرح سبب رفضه تحت خانة الملف نفسها", !c.state.sig.xl && /\.xlsx/.test((b.querySelector(".cc-sigxl .cc-alert") || {}).textContent || ""), (b.querySelector(".cc-sigxl") || {}).textContent);
      const inpB = b.querySelector("#cc-sig-xl"), dtB = new DataTransfer(); dtB.items.add(new File(["ليس xlsx حقيقياً"], "تالف.xlsx")); inpB.files = dtB.files; inpB.dispatchEvent(new Event("change", { bubbles: true })); await wait(500);
      ok("ملف .xlsx تالف يظهر خطأ قراءته تحت الخانة بدل الصمت", !c.state.sig.xl && /تعذّرت قراءة الملف/.test((b.querySelector(".cc-sigxl .cc-alert") || {}).textContent || ""), (b.querySelector(".cc-sigxl") || {}).textContent);
      c.state.sig.xlErr = "";
      c.state.sig.xl = null; c.state.resultError = ""; c.render();
    }
    c.state.sig.xl = { name: "كشف.xlsx", size: 10, sheets: [{ name: "ورقة1", heads: ["الاسم", "الهوية", "التوقيع"], rows: [["سعيد علي", "١٠٠٠٠٠٠٠٠١", "وقّع"], ["ريم سالم", "1000000002", "لا"], ["خالد", "", "✓"], ["", "", ""]] }], sheet: 0, map: { name: 0, id: 1, phone: -1, sign: 2 } };
    c.render();
    ok("بعد الاختيار: أعمدة الاسم والهوية والجوال والتوقيع وزر الإضافة", ["name", "id", "phone", "sign"].every((k) => !!b.querySelector('[data-sigxl="' + k + '"]')) && !!b.querySelector('[data-cc="sig-xl-add"]:not([disabled])') && /3 اسماً/.test(b.querySelector(".cc-sigxl").textContent), b.querySelector(".cc-sigxl").textContent.slice(0, 160));
    b.querySelector('[data-cc="sig-xl-add"]').click(); await wait(300);
    const xr = c.state.sig.rows || [];
    ok("أسماء الملف تُضاف كصفوف مقروءة: الهوية العربية تُوحَّد وعمود التوقيع يُفهم", xr.length === 3 && xr[0].nid === "1000000001" && xr[0].signed === true && xr[1].signed === false && xr[2].signed === true, JSON.stringify(xr.map((x) => [x.name, x.nid, x.signed])));
    ok("لا يُضاف الملف نفسه مرتين", (() => { c.state.sig.xl = { name: "كشف.xlsx", size: 10, sheets: [{ name: "ورقة1", heads: ["الاسم", "الهوية", "التوقيع"], rows: [["سعيد علي", "1", "وقّع"]] }], sheet: 0, map: { name: 0, id: 1, phone: -1, sign: 2 } }; return true; })() && (c.render(), b.querySelector('[data-cc="sig-xl-add"]').click(), await wait(200), (c.state.sig.rows || []).length === 3), (c.state.sig.rows || []).length);
    {   // عمود النموذج + صف بلا اسم له هوية/جوال (كشف تفريغ نماذج)
      c.state.sig.rows = null; c.state.sig.fileKeys = []; c.state.sig.done = [];
      c.state.sig.xl = { name: "نماذج.xlsx", size: 7, sheets: [{ name: "بيانات", heads: ["مرجع", "نوع النموذج", "الاسم", "رقم الهوية", "الجوال"], rows: [["1", "إخلاء مسؤولية", "تسنيم أحمد", "406037630", "0594541899"], ["2", "إخلاء مسؤولية", "", "404137440", "0592130478"], ["3", "موافقة تصوير", "تسنيم أحمد", "406037630", ""], ["4", "موافقة تصوير", "", "", ""]] }], sheet: 0, map: { name: 2, id: 3, phone: 4, sign: -1, form: 1 } };
      c.render();
      ok("لوحة الأعمدة فيها «عمود النموذج» ويُعدّ الصف بلا اسم (له هوية) دون الفارغ كلياً", !!b.querySelector('[data-sigxl="form"]') && /3 اسماً/.test(b.querySelector(".cc-sigxl").textContent), b.querySelector(".cc-sigxl").textContent.slice(0, 200));
      b.querySelector('[data-cc="sig-xl-add"]').click(); await wait(300);
      const fr = c.state.sig.rows || [];
      ok("كل صف يذهب إلى نموذجه، والصف بلا اسم يُضاف باسم بديل وهويته", fr.length === 3 && fr.filter((x) => x.form === "إخلاء مسؤولية").length === 2 && fr.filter((x) => x.form === "موافقة تصوير").length === 1 && /^\(بلا اسم/.test(fr[1].name) && fr[1].nid === "404137440" && fr[1].phone === "0592130478", JSON.stringify(fr.map((x) => [x.name, x.nid, x.form])));
      c.state.sig.rows = null; c.state.sig.fileKeys = []; c.state.sig.done = [];
    }
    c.state.sig.xl = null; c.state.sig.rows = null; c.state.sig.fileKeys = []; c.state.sig.done = []; c.state.mode = "report"; c.render();
  }

  // أسماء بلا هوية ولا جوال لم تطابق: البحث بالاسم في كل النظام (خارج المرحلة) بصيغ متعددة
  {
    const oldRun = agent.run; const qs = [];
    agent.run = async (cmds) => ({ results: cmds.map((cm) => {
      if (cm.type === "lookup") return { type: "lookup", label: cm.label, items: (cm.items || []).map((it) => { qs.push(it.q);
        /* بحث حرفي كالنظام الحقيقي: «احمد» بلا همزة لا تجدها «أحمد»، و«العمري» وحدها تجد «ليث حسن العمري» */
        const H = ["الاسم", "رقم الطالب", "المرحلة", "المجموعة", "المسار"];
        if (it.q === "احمد نادر") return { q: it.q, count: 2, heads: H, rows: [{ cells: ["احمد نادر صابر الطويل", "8001", "المرحلة الثالثة", "S3G2", "مسار الحلاقة"] }, { cells: ["سامر نادر العلي", "8002", "المرحلة الأولى", "S1G1", "مسار الحلاقة"] }] };
        if (it.q === "العمري") return { q: it.q, count: 1, heads: H, rows: [{ cells: ["ليث حسن العمري", "8003", "المرحلة الثالثة", "S3G1", "مسار الحلاقة"] }] };
        return { q: it.q, count: 0, heads: [], rows: [] }; }) };
      return { type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية", "الجوال"], rows: [{ cells: ["ريم سالم", "7002", "S3G1", "9000000001", ""] }] };
    }) });
    c.state.mode = "sign"; c.state.groups = [];
    c.state.sig = Object.assign(c.state.sig, { tracks: ["1"], stages: [], status: "5", files: [], manual: {}, lookups: {}, nameHits: {}, reg: null,
      rows: [{ id: "n:0", file: "n", name: "أحمد نادر الطويل", nid: "", phone: "", signed: true, conf: 0.9, keep: true }, { id: "n:1", file: "n", name: "زيد القاسم الغريب", nid: "", phone: "", signed: true, conf: 0.9, keep: true }, { id: "n:2", file: "n", name: "ليث العمري", nid: "", phone: "", signed: true, conf: 0.9, keep: true }] });
    c.state.wideLimit = 100000; c.state.wide = null; c.render();
    b.querySelector('[data-cc="run-sig"]').click();
    for (let i = 0; i < 60 && !c.state.sig.reg && !c.state.resultError; i++) await wait(100); await wait(500);
    const nb = b.querySelector('[data-cc="sig-namesearch"]');
    ok("زر «ابحث بالاسم في كل النظام» يظهر لأسماء بلا رقم", !!nb && /\(3\)/.test(nb.textContent), nb && nb.textContent);
    qs.length = 0; nb.click();
    for (let i = 0; i < 60 && !Object.keys(c.state.sig.nameHits || {}).length && !c.state.resultError; i++) await wait(100); await wait(400);
    ok("يُبحث بصيغ الاسم: كاملاً وأول اسمين وآخر اسمين", qs.includes("أحمد نادر الطويل") && qs.includes("أحمد نادر") && qs.includes("نادر الطويل"), qs);
    const hits = c.state.sig.nameHits || {}, h0 = hits["n:0"], h1 = hits["n:1"];
    ok("المرشح الصحيح يظهر أولاً بتشابه مرتفع، والبعيد لا يُقترح", !!h0 && h0.list.length >= 1 && h0.list[0].s.name === "احمد نادر صابر الطويل" && h0.list[0].score >= 0.8 && !h0.list.some((x) => /سامر/.test(x.s.name)), JSON.stringify(h0 && h0.list.map((x) => [x.s.name, x.score])));
    ok("من لا شبيه له يُكتب أنه بُحث عنه ولم يوجد", !!h1 && h1.list.length === 0 && /فلم أجد شبيهاً/.test(b.textContent), h1);
    const fn2 = b.querySelector('[data-tblbox="sig-found"]');
    ok("المرشح الواحد القوي يُعتمد بالاسم: يظهر في «عُرفوا» باسمه في النظام ومرحلته وطريقة التعرّف", !!fn2 && /احمد نادر صابر الطويل/.test(fn2.textContent) && /المرحلة الثالثة/.test(fn2.textContent) && /بالاسم/.test(fn2.textContent), fn2 && fn2.textContent.slice(0, 200));
    const h2 = hits["n:2"];
    ok("اسم لا يوجد إلا بكلمة منفردة (المرحلة الثانية من البحث) يُقترح ولا يُعتمد تلقائياً (80%)", !!h2 && h2.list.length === 1 && h2.list[0].s.name === "ليث حسن العمري" && !(c.state.sig.lookups || {})["n:2"], JSON.stringify(h2 && h2.list.map((x) => [x.s.name, x.score])));
    const pk = b.querySelector('[data-cc="sig-pick"]');
    ok("زر «هو: …» يظهر للمرشح غير المحسوم", !!pk && /ليث حسن العمري/.test(pk.textContent), pk && pk.textContent);
    if (pk) { pk.click(); await wait(300); }
    ok("اعتماد المرشح بالزر ينقله إلى «عُرفوا»", /ليث حسن العمري/.test((b.querySelector('[data-tblbox="sig-found"]') || {}).textContent || "") && !b.querySelector('[data-cc="sig-pick"]'), (b.querySelector('[data-tblbox="sig-found"]') || {}).textContent);
    ok("ولا يبقى بين «أسماء لا تطابق أحداً»", ![...b.querySelectorAll(".cc-sig-r")].some((x) => /أحمد نادر الطويل/.test(x.textContent)), "orph");
    const tabs = [...b.querySelectorAll('[data-cc="sig-view"]')];
    ok("خلاصة بأربع قوائم بأعدادها (لا يظهر اسمهم/بلا توقيع/وقّعوا/غير معروفة)", tabs.length === 4 && /لا يظهر اسمهم/.test(tabs[0].textContent) && /بلا توقيع/.test(tabs[1].textContent) && /وقّعوا/.test(tabs[2].textContent) && /غير معروفة/.test(tabs[3].textContent), tabs.map((x) => x.textContent));
    const tOrph = tabs.find((x) => x.dataset.v === "orph"); if (tOrph) { tOrph.click(); await wait(200); }
    ok("قائمة «غير معروفة» تعرض الاسم المقروء ونتيجة البحث", !!b.querySelector('[data-tblbox="sv-orph"]') && /زيد القاسم الغريب/.test(b.querySelector('[data-tblbox="sv-orph"]').textContent), "orph");
    const tAbs = [...b.querySelectorAll('[data-cc="sig-view"]')].find((x) => x.dataset.v === "absent"); if (tAbs) { tAbs.click(); await wait(200); }
    ok("التبديل بين القوائم يعرض جدول المسجلين الغائبين", !!b.querySelector('[data-tblbox="sv-absent"]') || /لا أحد في هذه القائمة/.test(b.textContent), "abs");
    ok("سطر التدقيق يحصي الأسماء المقروءة ويذكر غير المعروف", /تدقيق: قُرئ 3 اسماً/.test(b.querySelector(".cc-sigaudit").textContent) && /بقي أسماء غير معروفة|لم تُعرف/.test(b.querySelector(".cc-sigaudit").textContent), b.querySelector(".cc-sigaudit").textContent);
    {   // نتيجة ضخمة (مئات الأسماء ومرشحون بأسماء طويلة) لا توسّع الصفحة أفقياً
      const Sg = c.state.sig; Sg.nameHits = Sg.nameHits || {};
      for (let i = 0; i < 60; i++) { Sg.rows.push({ id: "w|" + i, file: "WhatsApp Image 2026-11-24 at 10.18.54 AM (" + i + ").jpeg", name: "اسم مجهول طويل جداً جداً لا يطابق أحداً أبداً " + i, nid: "", phone: "", signed: true, conf: 0.9, keep: true, form: "" }); Sg.nameHits["w|" + i] = { list: [{ s: { name: "منصور جمال منصور غبن الطويل جداً جداً جداً", stage: "المرحلة الثالثة", group: "S3G2", track: "الحلاقة الرجالية" }, score: 0.7 }], at: 1 }; }
      c.render(); await wait(300);
      const outside = [...b.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 4 || r.left < -4) && !e.closest(".cc-scroll"); });
      ok("نتيجة كبيرة لا يخرج منها عنصر مرئي عن عرض الشاشة (خارج صناديق التمرير)", outside.length === 0, JSON.stringify({ n: outside.length, iw: innerWidth, s: outside.slice(0, 5).map((e) => e.tagName + "." + String(e.className).slice(0, 30) + " L" + Math.round(e.getBoundingClientRect().left) + " R" + Math.round(e.getBoundingClientRect().right)) }));
      ok("حاوية النتيجة لا تتجاوز عرض الصفحة", [...b.querySelectorAll(".cc-results")].every((x) => x.getBoundingClientRect().width <= b.getBoundingClientRect().width + 2), "res");
    }
    {   // التصفية المتقدمة: قيمة موجودة في بيانات الطلاب وناقصة من لقطة نموذج النظام (الحالة الاجتماعية)
      const keepCache = c.state.cache, keepSel = c.state.sel.extra, keepMode = c.state.mode;
      c.state.cache = { at: new Date(), details: true, items: [{ trackId: "1", heads: ["الاسم", "الحالة الاجتماعية"], rows: [{ cells: ["أ", "أعزب"] }, { cells: ["ب", "منفصلة"] }, { cells: ["ج", "منفصلة"] }, { cells: ["د", "الزوج"] }] }] };
      c.state.mode = "report"; c.state.sel.extra = {}; c.render();
      const optsM = [...b.querySelectorAll('select[data-sel="x:marital_status"] option')].map((o) => o.textContent.trim());
      ok("«الحالة الاجتماعية»: القيمة الفعلية الناقصة من النموذج تظهر في التصفية «(من البيانات)»", optsM.some((t) => /منفصلة \(من البيانات\)/.test(t)) && optsM.includes("أعزب") && !optsM.some((t) => /أعزب \(من/.test(t)), JSON.stringify(optsM));
      const rr = c.state.cache.items[0], applied = App.centerCmd._extras.apply({ type: "list", heads: rr.heads, rows: rr.rows }) ;
      c.state.sel.extra = { marital_status: "~منفصلة" };
      const filt = App.centerCmd._extras.apply({ type: "list", heads: rr.heads, rows: rr.rows });
      ok("التصفية بالقيمة الفعلية تُبقي أصحابها فقط", filt.rows.length === 2 && filt.rows.every((x) => x.cells[1] === "منفصلة"), JSON.stringify(filt.rows.map((x) => x.cells)));
      c.state.sel.extra = { marital_status: "single" };
      const filt2 = App.centerCmd._extras.apply({ type: "list", heads: rr.heads, rows: rr.rows });
      ok("وقيم النموذج المعتادة تعمل كما كانت", filt2.rows.length === 1 && filt2.rows[0].cells[1] === "أعزب", JSON.stringify(filt2.rows.map((x) => x.cells)));
      c.state.cache = keepCache; c.state.sel.extra = keepSel || {}; c.state.mode = keepMode; c.render();
    }
    ok("لا زر بعد البحث (لا تكرار للقراءة)", !b.querySelector('[data-cc="sig-namesearch"]'), "btn");
    agent.run = oldRun; c.state.mode = "report"; c.state.sig.reg = null; c.state.sig.rows = null; c.state.sig.lookups = {}; c.state.sig.nameHits = {}; c.state.wideLimit = 0; c.render();
  }

  // إعدادات الذكاء الاصطناعي: عدة مفاتيح Gemini في حقل متعدد الأسطر
  {
    const gk = document.getElementById("ai-gemini-key");
    ok("حقل مفاتيح Gemini متعدد الأسطر", !!gk && gk.tagName === "TEXTAREA", gk && gk.tagName);
    ok("قائمة المفاتيح تُستخرج من الأسطر", App.ai.keyList("AIza111\nAIza222").length === 2 && typeof App.ai.generate === "function", "keyList");
  }

  // جلسة التوقيعات المحفوظة: تُضاف الصور تباعاً بلا إعادة جلب المسجلين، وتُستعاد بعد إعادة الفتح
  {
    const oldRun = agent.run, oldVision = App.ai.vision, oldHas = App.ai.hasKey, oldConfirm = window.confirm;
    let listCalls = 0, visionCalls = 0;
    App.ai.hasKey = () => true;
    App.ai.vision = async () => { visionCalls++; return JSON.stringify({ title: "ورقة " + visionCalls, rows: visionCalls === 1 ? [{ name: "أحمد علي محمد", signed: true, confidence: 0.95 }] : [{ name: "خالد سعيد", signed: true, confidence: 0.95 }] }); };
    agent.run = async (cmds) => ({ results: cmds.map((cm) => { if (cm.type === "list") listCalls++; return { type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية", "الجوال"], rows: [
      { cells: ["أحمد علي محمد", "101", "G1", "1012345678", "0501112222"] }, { cells: ["خالد سعيد", "102", "G1", "1055555555", "0503334444"] }, { cells: ["سامي عمر", "103", "G1", "1066666666", "0509998888"] } ] }; }) });
    window.confirm = () => true;
    App.centerCmd._sig.clear();
    const fileOf = (nm, data) => ({ name: nm, mime: "image/jpeg", data, thumb: "data:image/jpeg;base64,AAAA", w: 10, h: 10 });
    c.state.mode = "sign"; c.state.groups = []; c.state.wideLimit = 100000; c.state.wide = null;
    c.state.sig = Object.assign(c.state.sig, { tracks: ["1"], stages: [], status: "6", files: [fileOf("ورقة-1.jpg", "AAAA1111")], failed: [] }); c.render();
    b.querySelector('[data-cc="sig-read"]').click();
    for (let i = 0; i < 40 && !(c.state.sig.rows && c.state.sig.rows.length); i++) await wait(100); await wait(200);
    b.querySelector('[data-cc="run-sig"]').click();
    for (let i = 0; i < 60 && !c.state.sig.reg && !c.state.resultError; i++) await wait(100); await wait(400);
    ok("الجلسة: بعد الدفعة الأولى وُجد المسجلون (3) وقراءة اسم واحد وخالد غير موقّع", !!c.state.sig.reg && c.state.sig.reg.length === 3 && c.state.sig.rows.length === 1 && /خالد سعيد/.test((b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent || ""), JSON.stringify({ reg: c.state.sig.reg && c.state.sig.reg.length, rows: c.state.sig.rows && c.state.sig.rows.length, err: c.state.resultError }));
    ok("جدول المتابعة الكامل يعرض كل المسجلين بحالتهم", !!b.querySelector('[data-tblbox="sig-all"]') && b.querySelectorAll('[data-tblbox="sig-all"] tbody tr').length === 3, b.querySelector('[data-tblbox="sig-all"]') && b.querySelector('[data-tblbox="sig-all"]').textContent.slice(0, 100));
    const listsAfterFirst = listCalls;
    // محاكاة إغلاق الأداة وفتحها: الحفظ ثم المسح من الذاكرة ثم الاستعادة
    App.centerCmd._sig.save();
    const keep = { rows: c.state.sig.rows.length, reg: c.state.sig.reg.length };
    Object.assign(c.state.sig, { rows: null, reg: null, regScope: null, fileKeys: [], done: [], manual: {}, lookups: {} });
    App.centerCmd._sig.load(); c.render();
    ok("الاستعادة بعد إعادة الفتح: الأسماء والمسجلون والصور المقروءة", c.state.sig.rows && c.state.sig.rows.length === keep.rows && c.state.sig.reg && c.state.sig.reg.length === keep.reg && c.state.sig.done.length === 1 && /جلسة محفوظة/.test(b.textContent), JSON.stringify({ rows: c.state.sig.rows && c.state.sig.rows.length, done: c.state.sig.done.length }));
    // دفعة ثانية: تُضاف، ولا يُعاد جلب المسجلين
    c.state.sig.files = [fileOf("ورقة-2.jpg", "BBBB2222")]; c.render();
    b.querySelector('[data-cc="sig-read"]').click();
    for (let i = 0; i < 40 && c.state.sig.rows.length < 2; i++) await wait(100); await wait(300);
    ok("الدفعة الثانية تُضاف إلى السابقة (اسمان)", c.state.sig.rows.length === 2 && c.state.sig.done.length === 2, c.state.sig.rows.length);
    ok("لم يُعد جلب المسجلين من النظام عند إضافة الصور", listCalls === listsAfterFirst, { before: listsAfterFirst, after: listCalls });
    ok("النتيجة تتحدّث فوراً: خالد صار موقّعاً ولا قسم «لم يوقّعوا» له", !/خالد سعيد/.test((b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent || "") && /سامي عمر/.test((b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent || ""), (b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent);
    // إعادة إضافة صورة قُرئت من قبل: تُتجاوز
    c.state.sig.files = [fileOf("نسخة-من-ورقة-1.jpg", "AAAA1111")]; c.render();
    const vBefore = visionCalls;
    b.querySelector('[data-cc="sig-read"]').click(); await wait(500);
    ok("الصورة المكرّرة لا تُقرأ ثانية ولا تضيف أسماء", visionCalls === vBefore && c.state.sig.rows.length === 2 && /سبق قراءتها/.test(c.state.resultError || ""), { visionCalls, vBefore, err: c.state.resultError });
    // مسح الجلسة
    b.querySelector('[data-cc="sig-clear"]').click(); await wait(200);
    ok("مسح الجلسة يفرّغ الذاكرة ومخزن الجهاز", !c.state.sig.rows && !c.state.sig.reg && !localStorage.getItem("tamkeen:sig-session"), JSON.stringify([!!c.state.sig.rows, !!c.state.sig.reg, !!localStorage.getItem("tamkeen:sig-session")]));
    agent.run = oldRun; App.ai.vision = oldVision; App.ai.hasKey = oldHas; window.confirm = oldConfirm; c.state.mode = "report"; c.state.wideLimit = 0; c.render();
  }

  // نموذجان في الصور: لكل نموذج مقارنته وتقريره
  {
    const oldRun = agent.run, oldConfirm = window.confirm;
    agent.run = async (cmds) => ({ results: cmds.map((cm) => ({ type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية", "الجوال"], rows: [
      { cells: ["أحمد علي محمد", "101", "G1", "1012345678", "0501112222"] }, { cells: ["خالد سعيد", "102", "G1", "1055555555", "0503334444"] }, { cells: ["سامي عمر", "103", "G1", "1066666666", "0509998888"] } ] })) });
    window.confirm = () => true; App.centerCmd._sig.clear();
    const mk = (id, name, form) => ({ id, file: "f", name, nid: "", phone: "", signed: true, conf: 0.95, keep: true, form });
    c.state.mode = "sign"; c.state.groups = []; c.state.wideLimit = 100000; c.state.wide = null;
    c.state.sig = Object.assign(c.state.sig, { tracks: ["1"], stages: [], status: "4", files: [], failed: [], manual: {}, lookups: {}, reg: null, rows: [
      mk("p1", "أحمد علي محمد", "تعهد الحقيبة"), mk("p2", "خالد سعيد", "تعهد الحقيبة"),
      mk("h1", "أحمد علي محمد", "كشف حضور"),
    ] }); c.render();
    b.querySelector('[data-cc="run-sig"]').click();
    for (let i = 0; i < 60 && !c.state.sig.reg && !c.state.resultError; i++) await wait(100); await wait(400);
    ok("نموذجان في الصور: النماذج المعروفة", JSON.stringify(App.centerCmd._sig.forms()) === JSON.stringify(["تعهد الحقيبة", "كشف حضور"]), App.centerCmd._sig.forms());
    const t0 = b.querySelector('[data-tblbox="sig-miss-0"]'), t1 = b.querySelector('[data-tblbox="sig-miss-1"]');
    ok("نموذج التعهد: لم يوقّع سامي فقط", !!t0 && /سامي عمر/.test(t0.textContent) && !/خالد سعيد/.test(t0.textContent) && !/أحمد علي/.test(t0.textContent), t0 && t0.textContent.slice(0, 120));
    ok("نموذج الحضور: لم يوقّع خالد وسامي", !!t1 && /خالد سعيد/.test(t1.textContent) && /سامي عمر/.test(t1.textContent) && !/أحمد علي/.test(t1.textContent), t1 && t1.textContent.slice(0, 120));
    ok("عنوان لكل نموذج وجدول متابعة لكل منهما", /النموذج: تعهد الحقيبة/.test(b.textContent) && /النموذج: كشف حضور/.test(b.textContent) && !!b.querySelector('[data-tblbox="sig-all-0"]') && !!b.querySelector('[data-tblbox="sig-all-1"]'), "titles");
    const mx = b.querySelector('[data-tblbox="sig-matrix"]');
    const mrow = (nm) => [...(mx ? mx.querySelectorAll("tbody tr") : [])].find((r) => r.textContent.includes(nm));
    ok("ما ينقص كل طالب: جدول بكل المسجلين (3) مرتباً بالأكثر نقصاً", !!mx && mx.querySelectorAll("tbody tr").length === 3 && /سامي عمر/.test(mx.querySelector("tbody tr").textContent), mx && mx.textContent.slice(0, 200));
    ok("سامي ينقصه النموذجان، وخالد ينقصه «كشف حضور» فقط، وأحمد مكتمل", !!mrow("سامي عمر") && /تعهد الحقيبة، كشف حضور|كشف حضور، تعهد الحقيبة/.test(mrow("سامي عمر").textContent) && /ينقصه|كشف حضور/.test(mrow("خالد سعيد").textContent) && !/تعهد الحقيبة\s*$/.test("") && /مكتمل ✓/.test(mrow("أحمد علي محمد").textContent), [mrow("سامي عمر"), mrow("خالد سعيد"), mrow("أحمد علي محمد")].map((r) => r && r.textContent.replace(/\s+/g, " ").slice(0, 160)));
    const mh = App.centerCmd._sig.sheets()[0];
    const iT = mh.heads.indexOf("المسار"), iS = mh.heads.indexOf("المرحلة"), iG = mh.heads.indexOf("المجموعة"), iN = mh.heads.indexOf("عدد الناقص"), iM = mh.heads.indexOf("ينقصه");
    ok("Excel «ما ينقص كل طالب»: أعمدة المسار والمرحلة والمجموعة موجودة", iT >= 0 && iS >= 0 && iG >= 0 && iT < iG, mh.heads);
    ok("Excel: عمود مستقل لكل نموذج، قبل «عدد الناقص» و«ينقصه»", mh.heads.indexOf("تعهد الحقيبة") > iG && mh.heads.indexOf("كشف حضور") > iG && mh.heads.indexOf("كشف حضور") < iN && iN < iM, mh.heads);
    const sam = App.centerCmd._sig.sheets()[0].rows.find((r) => r[0] === "سامي عمر");
    ok("صف سامي: مسار ومجموعة، ونموذجان ناقصان في عمودين مستقلين، وعددهما 2", !!sam && sam[iG] === "G1" && String(sam[iT]).length > 0 && /ناقص/.test(sam[mh.heads.indexOf("تعهد الحقيبة")]) && /ناقص/.test(sam[mh.heads.indexOf("كشف حضور")]) && sam[iN] === 2, sam);
    // رسالة واتساب واحدة لكل مسار فيها طلابه الناقصون مرقّمين
    const cards = [...b.querySelectorAll(".cc-sigwa-card")], pre = cards[0] && cards[0].querySelector(".cc-sigwa-pre");
    ok("رسالة واحدة للمسار (كل المسجلين في مسار واحد)", cards.length === 1 && !b.querySelector(".cc-sigwa-r"), cards.length);
    ok("صيغة الرسالة: ترقيم، ثم المسار · المرحلة · المجموعة، ثم «ينقصه»", !!pre && /^\*نواقص التوقيع — الحلاقة الرجالية \(2\)\*/.test(pre.textContent) && /1- خالد سعيد\n {3}الحلاقة الرجالية · المرحلة الثانية · G1\n {3}ينقصه: كشف حضور/.test(pre.textContent) && /ينقصه: كشف حضور\n──────────────\n2- سامي عمر\n {3}الحلاقة الرجالية · المرحلة الثانية · G1\n {3}ينقصه:\n {3}• تعهد الحقيبة\n {3}• كشف حضور$/.test(pre.textContent) && !/أحمد علي/.test(pre.textContent), pre && pre.textContent);
    const wl = [...b.querySelectorAll(".cc-sigwa-card a")];
    ok("زر واتساب يفتح الرسالة جاهزة في تبويب جديد بلا إرسال تلقائي", wl.length === 1 && /^https:\/\/wa\.me\/\?text=/.test(wl[0].href) && wl[0].target === "_blank" && /خالد سعيد/.test(decodeURIComponent(wl[0].href)), wl.map((x) => x.href.slice(0, 50)));
    // نسخ رسالة المسار
    let cpw = ""; const ocW = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { cpw = x; } }, configurable: true });
    const bw = b.querySelector('[data-cc="sigwa-copy"]'); if (bw) { bw.click(); await wait(200); }
    ok("نسخ رسالة المسار يعطي النص نفسه", cpw === (pre && pre.textContent), cpw.slice(0, 60));
    try { Object.defineProperty(navigator, "clipboard", { value: ocW, configurable: true }); } catch (e) { /* */ }
    // تعديل العنوان وإخفاء التفاصيل
    const hd = b.querySelector('[data-sigwa="head"]'); hd.value = "تذكير: {المسار}"; hd.dispatchEvent(new Event("change", { bubbles: true })); await wait(200);
    ok("العنوان المعدّل يظهر ويُحفظ", /^تذكير: الحلاقة الرجالية\n/.test(b.querySelector(".cc-sigwa-pre").textContent) && localStorage.getItem("tamkeen:sig-wa-head") === "تذكير: {المسار}", localStorage.getItem("tamkeen:sig-wa-head"));
    const dt = b.querySelector('[data-sigwa="detail"]'); dt.checked = false; dt.dispatchEvent(new Event("change", { bubbles: true })); await wait(200);
    ok("إخفاء المسار والمرحلة والمجموعة تحت الأسماء", !/المرحلة الثانية/.test(b.querySelector(".cc-sigwa-pre").textContent) && /1- خالد سعيد\n {3}ينقصه: كشف حضور/.test(b.querySelector(".cc-sigwa-pre").textContent), b.querySelector(".cc-sigwa-pre").textContent);
    localStorage.removeItem("tamkeen:sig-wa-head"); localStorage.removeItem("tamkeen:sig-wa-detail"); c.render(); await wait(100);
    let cpm = ""; const ocP = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { cpm = x; } }, configurable: true });
    const cb = b.querySelector('[data-cc="sig-copy-miss"]'); if (cb) { cb.click(); await wait(200); }
    ok("نسخ قائمة الناقصين: لكل طالب ما ينقصه", /^\*ناقصو التوقيع \(2 من 3\)/.test(cpm) && /سامي عمر — ينقصه: .*كشف حضور/.test(cpm) && /خالد سعيد — ينقصه: كشف حضور/.test(cpm) && !/أحمد علي محمد —/.test(cpm), cpm);
    try { Object.defineProperty(navigator, "clipboard", { value: ocP, configurable: true }); } catch (e) { /* */ }
    const sh = App.centerCmd._sig.sheets();
    ok("Excel: ورقة «ما ينقص كل طالب» ثم «النماذج» وورقات لكل نموذج ببادئة ن1/ن2", sh[0].name === "ما ينقص كل طالب" && sh[1].name === "النماذج" && sh.some((x) => /^ن1 - /.test(x.name)) && sh.some((x) => /^ن2 - /.test(x.name)) && sh.every((x) => x.name.length <= 31), sh.map((x) => x.name));
    // إعادة تسمية نموذج بنفس اسم آخر تدمجهما
    const fn = b.querySelector('[data-sig-fname="كشف حضور"]');
    fn.value = "تعهد الحقيبة"; fn.dispatchEvent(new Event("change", { bubbles: true })); await wait(200);
    ok("توحيد اسمي النموذجين يدمجهما في نموذج واحد", App.centerCmd._sig.forms().length === 1 && !!b.querySelector('[data-tblbox="sig-miss"]'), App.centerCmd._sig.forms());
    App.centerCmd._sig.clear(); agent.run = oldRun; window.confirm = oldConfirm; c.state.mode = "report"; c.state.wideLimit = 0; c.render();
  }

  // فقاعات الشرح عند مرور المؤشر على تبويبات «تحويل ملف حسب قالب»
  {
    const tabs = [...document.querySelectorAll(".cv-tab")];
    ok("للتبويبات الأربعة شرح (عنوان ونص مفصّل)", tabs.length === 4 && tabs.every((t) => (t.dataset.tip || "").length > 60 && !!t.dataset.tipT), tabs.map((t) => (t.dataset.tip || "").length));
    const hover = async (el) => { el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); await wait(350); };
    const tip = () => document.getElementById("tk-tip");
    location.hash = "#converter"; await wait(300);
    const t1 = document.querySelector('.cv-tab[data-cv-tab="tpl"]');
    await hover(t1);
    ok("المرور على «تحويل حسب قالب» يُظهر فقاعة بعنوانها وشرحها", !!tip() && !tip().hidden && /تحويل حسب قالب/.test(tip().textContent) && /اربط أعمدة القالب/.test(tip().textContent), tip() && tip().textContent.slice(0, 80));
    const rt = tip().getBoundingClientRect();
    ok("الفقاعة داخل حدود الشاشة", rt.left >= 0 && rt.right <= window.innerWidth && rt.top >= 0 && rt.bottom <= window.innerHeight, JSON.stringify([rt.left, rt.right, rt.top, rt.bottom, window.innerWidth, window.innerHeight]));
    t1.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body })); await wait(50);
    ok("تختفي الفقاعة بخروج المؤشر", tip().hidden, "hidden");
    for (const k of ["fill", "exam", "quick"]) {
      const t = document.querySelector('.cv-tab[data-cv-tab="' + k + '"]'); await hover(t);
      ok("فقاعة تبويب «" + t.dataset.tipT + "»", !tip().hidden && tip().textContent.includes(t.dataset.tipT) && tip().textContent.length > 80, tip().textContent.slice(0, 60));
      t.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body })); await wait(30);
    }
    // تبويبات «أوامر المركز» الداخلية
    c.state.mode = "report"; c.render();
    const modes = [...b.querySelectorAll('.cc-modes button[data-m]')];
    ok("كل تبويب داخل «أوامر المركز» له شرح مفصّل بلا title مكرر", modes.length >= 15 && modes.every((x) => (x.dataset.tip || "").length > 40 && !x.hasAttribute("title")), modes.filter((x) => (x.dataset.tip || "").length <= 40).map((x) => x.dataset.m));
    const sg = b.querySelector('.cc-modes button[data-m="sign"]'); await hover(sg);
    ok("فقاعة «مطابقة التوقيعات» تشرح مهامها", !tip().hidden && /مطابقة التوقيعات/.test(tip().textContent) && /ما ينقص كل طالب/.test(tip().textContent), tip().textContent.slice(0, 80));
    sg.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body })); await wait(30);
    // التركيز بلوحة المفاتيح يُظهر الفقاعة أيضاً، وEsc يخفيها
    t1.dispatchEvent(new FocusEvent("focusin", { bubbles: true })); await wait(50);
    ok("التركيز بلوحة المفاتيح يُظهر الفقاعة", !tip().hidden, "focus");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await wait(30);
    ok("Esc يُخفي الفقاعة", tip().hidden, "esc");
    location.hash = "#dashboard";
  }

  // أوامر المركز صفحة مستقلة، وأدواتها مجمّعة في أربع مجموعات بعناوين
  {
    const nb = document.querySelector('.sidebar [data-view="center"]');
    ok("زر «أوامر نظام المركز» في القائمة الجانبية", !!nb && /أوامر نظام المركز/.test(nb.textContent), nb && nb.textContent);
    ok("لا تبويب «أوامر المركز» في صفحة التحويل", !document.querySelector('#view-converter [data-cv-tab="center"]') && !document.querySelector('#view-converter #cc-body'), "no-tab");
    ok("المحتوى في صفحة مستقلة view-center", !!document.querySelector("#view-center #cc-body") && !!document.querySelector("#view-center .cv-intro h2"), "view");
    location.hash = "#center"; await wait(400);
    ok("المسار #center يعرض الصفحة المستقلة", document.getElementById("view-center").classList.contains("active") && !document.getElementById("view-converter").classList.contains("active"), [...document.querySelectorAll(".view.active")].map((x) => x.id));
    {   // «المزيد»: الأزرار الثانوية في قائمة منسدلة، والأساسية ظاهرة، والزر يعمل من داخل القائمة
      const mm = (v) => document.querySelector("#view-" + v + " .page-head .more-menu");
      for (let i = 0; i < 400 && !mm("registry"); i++) await wait(100);   // التهيئة تنتظر الشبكة أحياناً فتتأخر عشرات الثواني   // تُبنى القوائم عند تهيئة الصفحة
      ok("قائمة «المزيد» في الصفحات المزدحمة الخمس", ["registry", "roster", "admin", "hospitality", "letters"].every((v) => !!mm(v)), ["registry", "roster", "admin", "hospitality", "letters"].filter((v) => !mm(v)).join());
      ok("الوارد: «قيد جديد» و«رفع ملفات» ظاهران، و«المحذوفات» و«سجل النشاط» داخل «المزيد»", !mm("registry").contains(document.getElementById("reg-add")) && !mm("registry").contains(document.getElementById("reg-bulk")) && mm("registry").contains(document.getElementById("reg-trash")) && mm("registry").contains(document.getElementById("reg-activity")), "registry");
      ok("المستفيدون: «حذف القائمة» داخل «المزيد» لا في الواجهة", mm("roster").contains(document.getElementById("ros-clear")) && !mm("roster").contains(document.getElementById("ros-add")), "roster");
    }
    {   // مراحل التقارير: الفترة الحالية وموعد التسليم لكل تقرير، والمرحلة الجارية، وصفحة للجميع
      const RG = App.reportGuide, d = (y, m, dd) => new Date(y, m - 1, dd, 12), key = (k, dt) => RG._period(k, dt).key, due = (k, dt) => { const p = RG._period(k, dt); return p.due ? p.due.getFullYear() + "-" + (p.due.getMonth() + 1) + "-" + p.due.getDate() : ""; };
      const g0 = JSON.stringify(App.store.get().reportGuide || null); App.store.get().reportGuide = { due: { weekDay: 4, monthPlus: 3, quarterPlus: 7, finalDate: "" } };
      ok("الأسبوعي: الأحد 29 نوفمبر ← يُسلَّم الخميس 3 ديسمبر، والخميس نفسه يومه", key("weekly", d(2026, 11, 29)) === "2026-12-03" && key("weekly", d(2026, 12, 3)) === "2026-12-03" && key("weekly", d(2026, 12, 4)) === "2026-12-10", [key("weekly", d(2026, 11, 29)), key("weekly", d(2026, 12, 4))].join());
      ok("الشهري: تقرير نوفمبر يبقى حتى 3 ديسمبر ثم يصير ديسمبر", key("monthly", d(2026, 11, 29)) === "2026-11" && due("monthly", d(2026, 11, 29)) === "2026-12-3" && key("monthly", d(2026, 12, 2)) === "2026-11" && key("monthly", d(2026, 12, 4)) === "2026-12", [key("monthly", d(2026, 12, 2)), key("monthly", d(2026, 12, 4))].join());
      ok("الربعي: الربع الرابع يُسلَّم 7 يناير، وبعده الربع الأول", key("quarterly", d(2026, 11, 29)) === "2026-Q4" && due("quarterly", d(2026, 11, 29)) === "2027-1-7" && key("quarterly", d(2027, 1, 5)) === "2026-Q4" && key("quarterly", d(2027, 1, 8)) === "2027-Q1", [due("quarterly", d(2026, 11, 29)), key("quarterly", d(2027, 1, 8))].join());
      const sw = RG._state("weekly", d(2026, 11, 29));
      ok("الأسبوعي قبل التسليم بـ4 أيام: «جمع البيانات» الآن والباقيتان لاحقاً، و10 بنود (أقسامه الثمانية)", sw.left === 4 && sw.stages.map((s) => s.st).join() === "now,soon,soon" && sw.total === 10, JSON.stringify({ left: sw.left, st: sw.stages.map((s) => s.st) }));
      const RGD = App.store.get().reportGuide.due;
      ok("تقرير الإنجاز لكل مرحلة افتراضياً: بلا تاريخ «حدّد المرحلة»، وبتاريخ نهايتها يُسلَّم بعدها بـ7 أيام", RG._period("achieve").due === null && (RGD.achFrom = "2026-06-15", RGD.achDate = "2026-08-27", due("achieve", d(2026, 8, 20))) === "2026-9-3" && key("achieve", d(2026, 8, 20)) === "phase-2026-08-27" && RG._state("achieve", d(2026, 8, 20)).total === 14, due("achieve", d(2026, 8, 20)));
      ok("ويصير شهرياً حين تختار (بمواعيد الشهري)", (RGD.achType = "monthly", key("achieve", d(2026, 11, 29))) === "2026-11" && due("achieve", d(2026, 11, 29)) === "2026-12-3", key("achieve", d(2026, 11, 29)));
      ok("التقرير اليومي: فترته اليوم ويُسلَّم اليوم", key("daily", d(2026, 11, 29)) === "2026-11-29" && due("daily", d(2026, 11, 29)) === "2026-11-29", key("daily", d(2026, 11, 29)));
      RGD.achType = "phase"; RGD.achFrom = ""; RGD.achDate = "";
      ok("الشامل بلا موعد: «حدّد الموعد» ولا مراحل جارية", RG._period("final").due === null && RG._state("final").stages.every((s) => s.st === "idle"), "final");
      ok("صفحة «مراحل التقارير» في القائمة ومتاحة لكل مستخدم", !!document.querySelector('#primary-nav [data-view="reportsguide"]') && App.profile.canView("reportsguide"), "nav");
      {   // يجمعه النظام: زر «اجمع» يشغّل البنود الآلية بفترة التقرير ويؤشّر ما نجح؛ والموعد لا يعمل إلا مفعّلاً، مرة لكل فترة
        const ka = App.centerAgent.isReady, kg = App.centerCmd.autoGather, calls = [];
        App.store.get().reportGuide = { due: { weekDay: new Date().getDay(), monthPlus: 3, quarterPlus: 7, finalDate: "" } };
        App.centerAgent.isReady = () => true; const ksch = App.centerAgent.scheduled;
        App.centerAgent.scheduled = (fn) => { const gg = App.store.get().reportGuide; return gg && gg.autoSchedule && gg.autoSchedule.on ? fn() : Promise.reject(new Error("الجمع التلقائي في موعد غير مفعّل")); };   // الوكيل هنا وهمي؛ الحارس الحقيقي في full.js
        App.centerCmd.autoGather = async (m, p) => { calls.push(m + ":" + (p.from ? "dated" : "")); if (m === "missing") throw new Error("تجربة"); return true; };
        location.hash = "#reportsguide"; await wait(300);
        const wk = document.querySelector('.rg-card[data-rg-k="weekly"]');
        ok("بنود جمع البيانات «🤖 يجمعه النظام» افتراضياً، وأداة قراءة في بند كتابة «✋ يدوي»، وزر «اجمع» بأداتين", !!wk && /يجمعه النظام/.test((wk.querySelector('[data-rg-auto="w1"]') || {}).textContent) && /يدوي/.test((document.querySelector('[data-rg-auto="m10"]') || {}).textContent) && /\(2 أدوات\)/.test((wk.querySelector("[data-rg-gather]") || {}).textContent), wk && (wk.querySelector("[data-rg-gather]") || {}).textContent);
        wk.querySelector("[data-rg-gather]").click(); for (let i = 0; i < 30 && calls.length < 2; i++) await wait(100); await wait(200);
        const G = App.store.get().reportGuide, pk = App.reportGuide._period("weekly").key;
        ok("«اجمع»: الحضور والاستبيانات بفترة الأسبوع؛ الناجح مؤشَّر والمتعذّر مسجَّل بسببه", calls.join() === "attend:dated,missing:dated" && !!G.checks["weekly|" + pk + "|w1"] && !G.checks["weekly|" + pk + "|w2"] && G.autoLog["weekly|" + pk + "|w2"].err === "تجربة", JSON.stringify({ calls, log: G.autoLog }));
        document.querySelector('[data-rg-auto="m10"]').click(); await wait(100);
        ok("تبديل بند إلى «يجمعه النظام» يحفظ اختيارك", G.auto.m10 === true && /يجمعه النظام/.test(document.querySelector('[data-rg-auto="m10"]').textContent), JSON.stringify(G.auto));
        let refused = ""; try { await App.centerAgent.scheduled(() => 1); } catch (e) { refused = e.message; }
        calls.length = 0; G.autoRuns = {}; G.autoSchedule = { on: false, hour: 0 }; App.reportGuide._tick(); await wait(200);
        ok("الجمع في موعد معطَّل افتراضياً: الحارس يرفض ولا يُقرأ شيء", /غير مفعّل/.test(refused) && calls.length === 0, refused + " " + calls.length);
        G.autoSchedule = { on: true, hour: 0 }; G.auto = {};
        App.reportGuide._tick(); for (let i = 0; i < 20 && calls.length < 2; i++) await wait(100); await wait(200);
        const first = calls.slice(); App.reportGuide._tick(); await wait(400); App.reportGuide._tick(); await wait(400);
        const wkRuns = Object.keys(G.autoRuns).filter((k) => /^weekly\|/.test(k)).length;
        ok("مفعَّلاً: يجمع تقريراً بعد بدء «جمع البيانات» لفترته، مرة واحدة لكل فترة", first.length >= 1 && wkRuns === 1 && Object.values(G.autoRuns).every((v) => v.by === "schedule"), JSON.stringify({ first, runs: G.autoRuns }));
        App.centerAgent.isReady = ka; App.centerCmd.autoGather = kg; App.centerAgent.scheduled = ksch; location.hash = "#center"; await wait(200);
      }
      App.store.get().reportGuide = JSON.parse(g0) || undefined;
    }
    {   // التقارير الإدارية: نماذج KSACH العشرة، والمعاينة على الترويسة، ونسبة الإنجاز التلقائية، والكتابة بالذكاء الاصطناعي
      const AR = App.admReports;
      App.admTabs.go("edit");   // الاختبارات التالية تقيس المعاينة، فتحتاج تبويب التحرير
      ok("التقارير الإدارية: عشرة نماذج (4 إدارية و6 إنجاز) ولكلٍّ كتل مستند بالعنوان والاعتماد", AR.TPLS.length === 10 && AR.TPLS.filter((t) => /^AR/.test(t.id)).length === 4 && AR.TPLS.every((t) => { AR._load(t.id); const bl = AR.blocks(); return bl[0].text === t.t && bl.some((x) => x.kind === "table" && x.headers[0] === "معدّ التقرير"); }), "tpls");
      const wk = AR.TPLS.find((x) => x.id === "PR-F02").sec[0];
      ok("نسبة الإنجاز تُحسب حين تُترك فارغة (15 من 20 = 75%)، و«لا ينطبق» إن كان المستهدف صفراً، وما كتبتَه يبقى", AR._pct(wk, ["", "حصص", "حصة", "20", "15", "", ""])[5] === "75%" && AR._pct(wk, ["", "x", "", "0", "5", "", ""])[5] === "لا ينطبق" && AR._pct(wk, ["", "x", "", "20", "15", "80%", ""])[5] === "80%", JSON.stringify(AR._pct(wk, ["", "حصص", "حصة", "20", "15", "", ""])));
      location.hash = "#admreports"; await wait(400);
      const sel = document.getElementById("ar-tpl"); sel.value = "AR-F01"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(200);
      const kh = App.ai.hasKey, kg = App.ai.generate; let req = "";
      App.ai.hasKey = () => true;
      App.ai.generate = async (o) => { req = o.request; const s = JSON.stringify({ fields: { "2:المعيقات / المستجدات": "تأخر توريد الأقمشة." }, tables: { t1: [["تسجيلها في الوارد", "منجز", "لا يوجد"], ["إعداد محضر الاجتماع", "قيد التنفيذ", "اعتماد المحضر"]], t2: [["14", "12", "2", "0", ""]] } }); for (let i = 0; i < s.length; i += 30) o.onText(s.slice(i, i + 30)); return "end"; };
      window.confirm = () => true;
      document.getElementById("ar-notes").value = "1. استلام 3 مراسلات\nاجتماع مع المدربين حول الجدول";
      document.querySelector('[data-ar-act="ai-all"]').click(); for (let i = 0; i < 30 && !/تم:/.test((document.getElementById("ar-ai-status") || {}).textContent); i++) await wait(100);
      const st = AR._state(), pv = document.getElementById("ar-preview").textContent;
      ok("«توليد التقرير»: الطلب يذكر الحقول والجداول ويمنع اختراع الأرقام، فتُملأ ويظهر النص في المعاينة", /"t1"/.test(req) && /لا تعرف قيمتها/.test(req) && /تأخر توريد الأقمشة\.$/.test(st.fields["2:المعيقات / المستجدات"]) && st.tables.t1.length === 2 && st.tables.t1[0][1] === "استلام 3 مراسلات" && st.tables.t1[0][2] === "تسجيلها في الوارد" && st.tables.t1[1][1] === "اجتماع مع المدربين حول الجدول" && st.tables.t1[1][3] === "قيد التنفيذ" && /معاملة واحدة/.test(req) && st.tables.t2[0].join() === "14,12,2,0," && /استلام 3 مراسلات/.test(pv), (document.getElementById("ar-ai-status") || {}).textContent);
      { const bt = document.querySelector('[data-ar-act="ai-one"][data-k^="2:"]'), tx = document.querySelector('[data-ar-f^="2:"]'); tx.value = "انقطاع الكهرباء"; tx.dispatchEvent(new Event("input", { bubbles: true }));
        const toasts = []; const ot = App.ui.toast; App.ui.toast = (m) => { toasts.push(m); };
        let sent = ""; App.ai.generate = async (o) => { sent = o.request; o.onText("انقطع التيار الكهربائي صباحاً."); return "end"; }; bt.click(); await wait(300);
        const onlyField = /انقطاع الكهرباء/.test(sent) && !/استلام 3 مراسلات/.test(sent);
        const okTxt = tx.value;
        App.ai.generate = async () => { throw new Error("فشل الاتصال"); }; tx.value = "انقطاع الكهرباء"; bt.click(); await wait(300);
        const errShown = toasts.some((m) => /فشل الاتصال/.test(m)), kept = tx.value === "انقطاع الكهرباء";
        App.ai.generate = async () => "end"; bt.click(); await wait(300);
        const emptyShown = toasts.some((m) => /لم يُرجع النموذج نصاً/.test(m)), keptEmpty = tx.value === "انقطاع الكهرباء";
        App.ui.toast = ot;
        ok("زر «صِغ» للحقل: يكتب النص، وعند الفشل أو الرد الفارغ يظهر إشعار واضح ويبقى نص الحقل", okTxt === "انقطع التيار الكهربائي صباحاً." && onlyField && errShown && kept && emptyShown && keptEmpty, JSON.stringify(toasts)); }
      App.ai.hasKey = kh; App.ai.generate = kg;
      { const fr = document.getElementById("ar-form").getBoundingClientRect(), gw = [...document.querySelectorAll("#ar-form .ar-grid-wrap")].map((w) => w.getBoundingClientRect());
        ok("جداول النموذج لا تخرج عن بطاقته (وإلا غطّتها المعاينة فلا تُكتب خلاياها)", gw.length >= 2 && gw.every((r) => r.left >= fr.left - 1 && r.right <= fr.right + 1), JSON.stringify([fr.left, fr.right, gw.map((r) => [r.left, r.right])])); }
      { const bl = AR.blocks(), sg = bl.find((x) => x.kind === "table" && x.headers[0] === "معدّ التقرير"), pv2 = document.getElementById("ar-preview").textContent;
        ok("بيانات الاعتماد ثابتة: معدّ التقرير د.يوسف علي أبو جربوع، والمسؤول وجهة الاعتماد د.عصام أبو خليل، والتاريخ تاريخ الإعداد", !!sg && sg.rows[0].join("|") === "الاسم والتوقيع: د.يوسف علي أبو جربوع|الاسم والتوقيع: د.عصام أبو خليل|الاسم والتوقيع: د.عصام أبو خليل" && /^التاريخ:\d{4}\/\d{2}\/\d{2}$/.test(sg.rows[1][0]) && sg.rows[1].every((x) => x === sg.rows[1][0]) && /د\.يوسف علي أبو جربوع/.test(pv2), JSON.stringify(sg && sg.rows)); }
      { const rowsOf = (tb) => tb.querySelectorAll("tbody tr").length, pv = [...document.querySelectorAll("#ar-preview table.arf-data")].find((x) => /العمل \/ المعاملة/.test(x.textContent));
        const blob2 = await AR.fillDocx(), z2 = await JSZip.loadAsync(await blob2.arrayBuffer()), x2 = new DOMParser().parseFromString(await z2.file("word/document.xml").async("string"), "application/xml");
        const W2 = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", tb2 = [...x2.getElementsByTagNameNS(W2, "tbl")].find((t0) => /العمل \/ المعاملة/.test(t0.textContent)), nTr = [...tb2.childNodes].filter((n) => n.localName === "tr").length;
        ok("جدول المعاملات بعدد المُدخَل فقط: المعاينة وWord بلا صفوف فارغة زائدة (لا صف 9)", !!pv && rowsOf(pv) === 2 && nTr === 3, "preview=" + (pv && rowsOf(pv)) + " docx=" + nTr);
        const stCells = [...x2.getElementsByTagNameNS(W2, "tc")].filter((tc) => /^\s*منجز\s*$/.test(tc.textContent)), centered = stCells.length > 0 && stCells.every((tc) => [...tc.getElementsByTagNameNS(W2, "jc")].some((j) => j.getAttributeNS(W2, "val") === "center"));
        const pvSt = [...pv.querySelectorAll("th, td")].filter((c) => c.classList.contains("arf-c"));
        ok("عمود «الحالة» موسَّط أفقياً في المعاينة وفي Word", centered && pvSt.length >= 3 && getComputedStyle(pvSt[pvSt.length - 1]).textAlign === "center", stCells.length + " | " + pvSt.length);
        const hasJc = (tc) => [...tc.getElementsByTagNameNS(W2, "jc")].some((j) => j.getAttributeNS(W2, "val") === "center"), allTc = [...x2.getElementsByTagNameNS(W2, "tc")];
        const byTc = allTc.find((tc) => /د\.يوسف علي أبو جربوع/.test(tc.textContent) && !/الاسم والتوقيع/.test(tc.textContent)), prTc = allTc.find((tc) => /^\s*مشروع التمكين الاقتصادي للفئات/.test(tc.textContent));
        ok("بيانات الترويسة كلها في وسط الخلية (Word)", !!byTc && hasJc(byTc) && !!prTc && hasJc(prTc), (byTc ? hasJc(byTc) : "no-by") + " | " + (prTc ? hasJc(prTc) : "no-proj")); }
      ok("المعاينة بتصميم النموذج الأصلي: عنوان ورمز وجدول بترويسة خضراء على ورق المركز", !!document.querySelector("#ar-preview .arf-title") && !!document.querySelector("#ar-preview .arf-code") && !!document.querySelector("#ar-preview table thead") && !!document.querySelector("#ar-preview .lh-page"), "arf");
      try {
        const blob = await AR.fillDocx(), zz = await JSZip.loadAsync(await blob.arrayBuffer()), xx = await zz.file("word/document.xml").async("string");
        ok("تصدير Word يملأ ملف النموذج الأصلي (docx): رقم التقرير والنصوص المولَّدة داخل جداوله", /<w:t[^>]*>0\d<\/w:t>/.test(xx) && xx.includes("تأخر توريد الأقمشة") && xx.includes("استلام 3 مراسلات") && !!zz.file("word/media/image1.jpeg") || Object.keys(zz.files).some((n) => /word\/media\//.test(n)), "docx");
      } catch (e) { ok("تصدير Word على النموذج الأصلي", false, String(e)); }
      { const oc = App.ui.copyText; let copied = ""; App.ui.copyText = (x) => { copied = x; return Promise.resolve(); };
        document.querySelector('[data-ar-act="cl-copy"]').click(); await wait(200); App.ui.copyText = oc;
        const pa = document.getElementById("ar-paste"); pa.value = "هذا ردّي:\n```json\n" + JSON.stringify({ fields: {}, tables: { t1: [["تسجيلها في الوارد", "منجز", "لا يوجد"], ["إعداد المحضر", "قيد التنفيذ", "اعتماده"]] } }) + "\n```\nانتهى";
        document.querySelector('[data-ar-act="cl-apply"]').click(); await wait(200);
        const t1 = AR._state().tables.t1;
        ok("بلا مفتاح: «انسخ الطلب إلى Claude» ينسخ التعليمات والمعاملات، و«طبّق الردّ» يملأ الجدول من ردّ ملصوق فيه كتلة JSON", /أنت كاتب تقارير/.test(copied) && /استلام 3 مراسلات/.test(copied) && /JSON فقط/.test(copied) && t1.length === 2 && t1[0][1] === "استلام 3 مراسلات" && t1[0][2] === "تسجيلها في الوارد" && t1[1][3] === "قيد التنفيذ", JSON.stringify(t1)); }
      { const of = window.fetch; let askBody = null, bridgeUp = false;
        window.fetch = async (u, o) => { if (/127\.0\.0\.1:47831\/ping/.test(u)) { if (!bridgeUp) throw new TypeError("Failed to fetch"); return new Response(JSON.stringify({ ok: true })); }
          if (/127\.0\.0\.1:47831\/ask/.test(u)) { askBody = JSON.parse(o.body); return new Response(JSON.stringify({ ok: true, text: "```json\n" + JSON.stringify({ fields: {}, tables: { t1: [["إجراء من Claude", "منجز", "متابعة"], ["إجراء ثانٍ", "", ""]] } }) + "\n```" })); }
          return of(u, o); };
        document.querySelector('[data-ar-act="ai-bridge"]').click(); await wait(300);
        const downMsg = document.getElementById("ar-ai-status").textContent, downState = document.getElementById("ar-bridge-state").textContent;
        bridgeUp = true; document.querySelector('[data-ar-act="ai-bridge"]').click(); for (let i = 0; i < 20 && !/كتب Claude/.test(document.getElementById("ar-ai-status").textContent); i++) await wait(100);
        const tb = AR._state().tables.t1; window.fetch = of;
        ok("«توليد بـ Claude»: يخبر إن كان الجسر غير مشغّل، وإن عمل أرسل الطلب كاملاً وطبّق الردّ على الجدول بالمعاملات", /تعذّر الوصول إلى الجسر/.test(downMsg) && /غير متصل/.test(downState) && !!askBody && /أنت كاتب تقارير/.test(askBody.prompt) && /استلام 3 مراسلات/.test(askBody.prompt) && tb.length === 2 && tb[0][1] === "استلام 3 مراسلات" && tb[0][2] === "إجراء من Claude" && tb[1][2] === "إجراء ثانٍ", downMsg + " | " + JSON.stringify(tb)); }
      { const of = window.fetch, og = App.ai.generate, oh = App.ai.hasKey; let asked = 0;
        App.ai.hasKey = () => true; App.ai.generate = async () => { throw new Error("خدمة Gemini مشغولة حالياً على كل النماذج المتاحة (503)."); };
        window.fetch = async (u, o) => { if (/127\.0\.0\.1:47831\/ping/.test(u)) return new Response(JSON.stringify({ ok: true }));
          if (/127\.0\.0\.1:47831\/ask/.test(u)) { asked++; return new Response(JSON.stringify({ ok: true, text: JSON.stringify({ fields: {}, tables: { t1: [["بديل Claude", "منجز", "م"]] } }) })); } return of(u, o); };
        window.confirm = () => true;
        document.querySelector('[data-ar-act="ai-all"]').click(); for (let i = 0; i < 40 && !/كتب Claude/.test(document.getElementById("ar-ai-status").textContent); i++) await wait(100);
        ok("عند ازدحام Gemini (503) يتحوّل «توليد التقرير» تلقائياً إلى Claude عبر الجسر إن كان شغّالاً", asked === 1 && AR._state().tables.t1[0][2] === "بديل Claude", asked + " | " + document.getElementById("ar-ai-status").textContent);
        window.fetch = of; App.ai.generate = og; App.ai.hasKey = oh; }
      { AR._archiveNow(); const A = AR._archive(), k1 = Object.keys(A).find((k) => /^AR-F01\|\d{4}-\d{2}-\d{2}$/.test(k)), listed = !!document.querySelector('#ar-arc-list [data-ar-act="arc-open"]');
        ok("الأرشيف: التقرير اليومي يُحفظ تلقائياً بتاريخه ويظهر في قائمة الأرشيف", !!k1 && A[k1].d.tables.t1[0][1] === "استلام 3 مراسلات" && listed && Array.isArray(App.store.get().admArchive ? [1] : []), k1);
        const sl = document.getElementById("ar-tpl"); sl.value = "PR-F02"; sl.dispatchEvent(new Event("change", { bubbles: true })); await wait(200);
        const dgf = document.getElementById("ar-dg-from"), dgt = document.getElementById("ar-dg-to"); dgf.value = "2000-01-01"; dgf.dispatchEvent(new Event("input", { bubbles: true })); dgt.value = "2100-01-01"; dgt.dispatchEvent(new Event("input", { bubbles: true }));
        document.querySelector('[data-ar-act="arc-digest"]').click(); await wait(200);
        const nv = document.getElementById("ar-notes").value;
        ok("الاستعانة بالأرشيف: ملخص التقارير المؤرشفة (اليومي) يُضاف إلى ملاحظات تقرير آخر بتاريخه واسم نموذجه ومعاملاته", /التقرير الإداري اليومي/.test(nv) && /استلام 3 مراسلات/.test(nv) && /انقطاع الكهرباء/.test(nv), nv.slice(0, 200));
        document.querySelector('#ar-arc-list [data-ar-act="arc-open"][data-k="' + k1 + '"]').click(); await wait(300);
        ok("فتح تقرير من الأرشيف يعيد النموذج وبياناته إلى المحرر", document.getElementById("ar-tpl").value === "AR-F01" && AR._state().tables.t1[0][1] === "استلام 3 مراسلات" && AR._state()._arch === k1, document.getElementById("ar-tpl").value);
        { const oa0 = App.centerCmd.attForDay, og0 = App.centerCmd.autoGather, om0 = App.centerCmd.missingBrief; App.centerCmd.attForDay = async () => null; App.centerCmd.autoGather = async () => { throw new Error("غير متصل"); }; App.centerCmd.missingBrief = () => null;
          const dtSrc = k1.split("|")[1], sp = document.getElementById("ar-tpl"); sp.value = "PR-F01"; sp.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const A0 = AR._archive(); A0[k1].d.tables.t1.push(["", "متابعة تعبئة استبيانات التقييم القبلي + التعهد بالالتزام بالتدريب", "", "منجز", ""], ["", "اجتماع مع المدربين حول الجدول", "", "منجز", ""]);   // مكرر للصف الثابت ومكرر لصف سابق
          const sdI = document.getElementById("ar-src-date"); sdI.value = "1999-01-01"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(300);
          const missMsg = document.getElementById("ar-ai-status").textContent;
          sdI.value = dtSrc; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(300);
          const st1 = AR._state(), t1p = st1.tables.t1, fx = st1.fixedTop;
          ok("تقرير الإنجاز اليومي: «خذ البيانات» من التقرير الإداري يضع 6 صفوف ثابتة أولاً (5 مسارات + سير التدريبات 5، بلا صفّي الاستبيانات والتوقيع) بلا نقل أعمال التقرير الإداري إلى جدول الأرقام، ويبلّغ إن لم يوجد شيء",
            /لا يوجد/.test(missMsg) && fx === 6 && t1p[0][1] === "تدريب مسار التجميل النسائي" && t1p[4][1] === "تدريب مسار صناعة الاكسسوارات" && t1p[5][1] === "متابعة سير التدريبات في المسارات التدريبية" && t1p[5][3] === "5" && t1p.length === 6 && !t1p.some((r) => /متابعة (تعبئة|التوقيع)/.test(r[1])) && /^- انقطاع الكهرباء\.$/m.test(st1.fields["2:المعيقات والإجراء المتخذ"] || "") && /استلام 3 مراسلات — بديل Claude\./.test(st1.fields["2:أبرز الإنجازات"] || ""), missMsg + " | " + JSON.stringify(t1p.map((r) => r[1])));
          { const tp = document.getElementById("ar-tpl"); tp.value = "AR-F01"; tp.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
            const L = AR._itemLines(["المشروع: مشروع التمكين", "1.	إعداد التقرير الشهري.", "7-	تجهيز الحقائب، وشمل ذلك تجهيز:", "1.	حقائب الخياطة.", "2.	حقائب الحلاقة.", "8. جولة ميدانية"].join(String.fromCharCode(10)));
            ok("ملاحظات اليومي: سطر المشروع ليس عملاً، والبنود الفرعية تُضم إلى صف عملها", L.length === 3 && L[1] === "تجهيز الحقائب، وشمل ذلك تجهيز: حقائب الخياطة، حقائب الحلاقة." && L[2] === "جولة ميدانية", JSON.stringify(L));
            tp.value = "PR-F01"; tp.dispatchEvent(new Event("change", { bubbles: true })); await wait(250); }
          App.centerCmd.attForDay = oa0; App.centerCmd.autoGather = og0; App.centerCmd.missingBrief = om0; }
        { const A2 = AR._archive(); const mk = (id, date, fields, tables) => { A2[id + "|" + date] = { id, date, savedAt: Date.now(), d: { head: {}, notes: "", fields, tables } }; };
          mk("AR-F01", "2026-11-23", { "2:المعيقات / المستجدات": "تأخر الأقمشة", "2:أولويات اليوم التالي": "متابعة التوريد" }, { t1: [["", "اجتماع مع المدربين", "عقد الاجتماع", "منجز", ""], ["", "استلام مواد النظافة", "تسجيل الاستلام", "قيد التنفيذ", "الجرد"]], t2: [["20", "18", "2", "1", "تأخر موظف"]] });
          mk("AR-F01", "2026-11-24", { "2:المعيقات / المستجدات": "انقطاع الكهرباء" }, { t1: [["", "استلام مواد النظافة", "تسجيل الاستلام", "منجز", ""]], t2: [["20", "16", "4", "0", ""]] });
          mk("PR-F01", "2026-11-23", { "2:أبرز الإنجازات": "- تدريب مسار الخياطة", "2:مستهدفات اليوم التالي": "- تدريب مسار التجميل\n- زيارة ميدانية" }, { t1: [["", "تدريب", "ساعة", "10", "8", "نقص حضور"], ["", "تدريب مسار الحلاقة", "متدرب", "25", "6", "الغياب: 19 بسبب المنخفض الجوي"]], t2: [["أفراد", "30", "25", ""], ["أسر", "", "", ""]] });
          mk("PR-F01", "2026-11-24", { "2:أبرز الإنجازات": "- تدريب مسار التجميل" }, { t1: [["", "تدريب", "ساعة", "10", "7", ""], ["", "تدريب مسار الحلاقة", "متدرب", "25", "20", "الغياب: 5 بسبب المنخفض"]], t2: [["أفراد", "30", "27", ""], ["أسر", "", "", ""]] });
          const sw = document.getElementById("ar-tpl"); sw.value = "AR-F02"; sw.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const rf = document.getElementById("ar-rg-from"), rt = document.getElementById("ar-rg-to"); rf.value = "2026-11-22"; rt.value = "2026-11-28"; document.querySelector('[data-ar-act="arc-range"]').click(); await wait(250);
          const w1 = AR._state(), wt = w1.tables.t1;
          ok("التقرير الإداري الأسبوعي: «خذ البيانات» من اليوميات المؤرشفة في الأسبوع — بنود بلا تكرار بحالتها الأحدث، والمعيقات ملخّصة بلا تواريخ، وملخص دوام محسوب",
            wt.length === 2 && wt.some((r) => r[1] === "استلام مواد النظافة" && r[4] === "منجز") && w1.fields["2:المعيقات والقرارات المطلوبة"] === "- تأخر الأقمشة" + String.fromCharCode(10) + "- انقطاع الكهرباء" && /اجتماع مع المدربين/.test(w1.fields["0:المراسلات والاجتماعات"]) && /متوسط الحضور 17 من 20/.test(w1.fields["0:الموارد البشرية والدوام"]) && w1.fields["2:أولويات الأسبوع القادم"] === "- متابعة التوريد", JSON.stringify(wt) + " | " + w1.fields["0:الموارد البشرية والدوام"]);
          const ogc2 = App.centerCmd.groupCounts; App.centerCmd.groupCounts = () => null;
          const sw2 = document.getElementById("ar-tpl"); sw2.value = "PR-F02"; sw2.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          document.getElementById("ar-rg-from").value = "2026-11-22"; document.getElementById("ar-rg-to").value = "2026-11-28"; document.querySelector('[data-ar-act="arc-range"]').click(); await wait(250);
          const w2 = AR._state(), pt = w2.tables.t1, p2 = w2.tables.t2;
          ok("تقرير الإنجاز الأسبوعي: «خذ البيانات» يجمع المستهدف والمنجز من يوميات الإنجاز (20 و15 فتظهر النسبة 75%) والمستفيدين، ويأخذ مستهدفات الغد صفوفاً",
            pt.length === 2 && pt[0][1] === "تدريب" && pt[0][3] === "20" && pt[0][4] === "15" && pt[1][3] === "50" && pt[1][4] === "26" && pt[1][5] === "52%" && !/المستفيدون خلال/.test(w2.fields["1:النتائج والمستفيدون والمناطق"]) && !/2026|الغياب: 19/.test(w2.fields["1:الانحرافات وأسباب التأخير"]) && p2.length === 2 && p2[0][1] === "تدريب مسار التجميل", JSON.stringify(pt) + " | " + JSON.stringify(p2) + " | " + w2.fields["1:الانحرافات وأسباب التأخير"]);
          App.centerCmd.groupCounts = ogc2;
          const cellsTxt = AR.blocks().filter((b) => b.kind === "table").map((b) => JSON.stringify(b.rows)).join("");
          ok("نسبة الإنجاز الأسبوعية تُحسب تلقائياً من المجاميع المنقولة (15 ÷ 20 = 75%)", /75%/.test(cellsTxt), cellsTxt.slice(0, 120)); }
        { const before = Object.keys(AR._archive()).filter((k) => k.indexOf("PR-F02|") === 0);
          const nd = document.getElementById("ar-new-date"); nd.value = "2025-12-06"; /* تاريخ ثابت في الماضي: لا يصادف أسبوع اليوم */ document.querySelector('[data-ar-act="new-at"]').click(); await wait(250);
          const nw = AR._state(), still = Object.keys(AR._archive()).filter((k) => k.indexOf("PR-F02|") === 0);
          ok("«ابدأ تقريراً جديداً» بتاريخ آخر: يُحفظ الحالي في الأرشيف ويبدأ تقرير فارغ بأسبوع التاريخ المختار", still.length >= 1 && nw.head.week.indexOf("2025-12-06") === 0 && nw.tables.t1.every((r) => r.every((c) => !c)) && Object.values(nw.fields).every((x) => !x) && !nw._arch, nw.head.week + " | " + still.join());
          document.getElementById("ar-new-date").value = "2025-12-06"; document.querySelector('[data-ar-act="new-at"]').click(); await wait(100);
          ok("إعادة الضغط بالتاريخ نفسه تبقى على تقرير جديد فارغ بالأسبوع نفسه", AR._state().head.week.indexOf("2025-12-06") === 0, "dup"); }
        { const A3 = AR._archive(); Object.keys(A3).filter((k) => /^(AR-F02|PR-F02)\|/.test(k)).forEach((k) => { delete A3[k]; }); const mk3 = (id, date, fields, tables) => { A3[id + "|" + date] = { id, date, savedAt: Date.now(), d: { head: {}, notes: "", fields, tables } }; };
          mk3("AR-F02", "2026-11-07", { "0:المراسلات والاجتماعات": "- اجتماع مع المدربين", "2:المعيقات والقرارات المطلوبة": "- [2026-11-03] تأخر الأقمشة\n- [2026-11-04] طلب/قرار: اعتماد الشراء", "2:أولويات الأسبوع القادم": "متابعة التوريد" }, { t1: [["", "اجتماع مع المدربين", "", "", "منجز", ""], ["", "شراء أقمشة", "", "", "قيد التنفيذ", "المتابعة"]] });
          mk3("AR-F02", "2026-11-14", { "2:أولويات الأسبوع القادم": "إغلاق المشتريات" }, { t1: [["", "شراء أقمشة", "", "", "منجز", ""], ["", "زيارة ميدانية", "", "", "منجز", ""]] });
          mk3("PR-F02", "2026-11-07", { "1:النتائج والمستفيدون والمناطق": "- [2026-11-03] تدريب الخياطة\nالمستفيدون خلال الفترة (مجموع اليوميات) — أفراد: الفعلي 52 من 60، أسر: الفعلي 5", "1:الانحرافات وأسباب التأخير": "- تدريب [2026-11-03] نقص حضور" }, { t1: [["", "تدريب", "ساعة", "20", "15", "75%", "15"]], t2: [["", "تدريب مسار التجميل", "", "", ""]] });
          mk3("PR-F02", "2026-11-14", { "1:النتائج والمستفيدون والمناطق": "المستفيدون خلال الفترة (مجموع اليوميات) — أفراد: الفعلي 48 من 60" }, { t1: [["", "تدريب", "ساعة", "20", "18", "90%", "33"]], t2: [["", "زيارة المتابعة", "", "", ""]] });
          const s3 = document.getElementById("ar-tpl"); s3.value = "AR-F03"; s3.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          document.getElementById("ar-rg-from").value = "2026-11-01"; document.getElementById("ar-rg-to").value = "2026-11-30"; document.querySelector('[data-ar-act="arc-range"]').click(); await wait(250);
          const m1 = AR._state(), mt = m1.tables.t1;
          ok("التقرير الإداري الشهري: «خذ البيانات» من الأسبوعيات المؤرشفة — مؤشرات محسوبة من بنودها (3 تكليفات منفذة من 3، اجتماعان/زيارتان، شراء واحد)، والقرارات تُفصل عن المخاطر، وأولويات آخر أسبوع",
            mt.length === 6 && mt[1][0] === "التكليفات المنفذة" && mt[0][1] === "250" && mt[1][1] === "1" && mt[4][1] === "0" && mt[5][0] === "التأخير" && mt[1][2] === "3" && mt[2][2] === "2" && mt[3][2] === "1" && /اجتماع مع المدربين/.test(m1.fields["1:المراسلات والتنسيق"]) && /اعتماد الشراء/.test(m1.fields["2:القرارات المطلوبة"]) && !/اعتماد الشراء/.test(m1.fields["1:المخاطر والملاحظات الرقابية"]) && /تأخر الأقمشة/.test(m1.fields["1:المخاطر والملاحظات الرقابية"]) && m1.fields["2:الأولويات والإجراءات التصحيحية"] === "إغلاق المشتريات", JSON.stringify(mt));
          const s4 = document.getElementById("ar-tpl"); s4.value = "PR-F03"; s4.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          document.getElementById("ar-rg-from").value = "2026-11-01"; document.getElementById("ar-rg-to").value = "2026-11-30"; document.querySelector('[data-ar-act="arc-range"]').click(); await wait(250);
          const m2 = AR._state(), pt3 = m2.tables.t1;
          ok("تقرير الإنجاز الشهري: «خذ البيانات» من الأسبوعيات المؤرشفة — مستهدف الشهر 40 وفعلي الشهر 33 والتراكمي الأحدث 33، والمستفيدون 100 فرد، وأولويات آخر أسبوع",
            pt3.length === 1 && pt3[0][1] === "تدريب / ساعة" && pt3[0][2] === "40" && pt3[0][3] === "33" && pt3[0][4] === "33" && /أفراد: 100/.test(m2.fields["1:المستفيدون الفريدون / الأسر"]) && /أسر: 5/.test(m2.fields["1:المستفيدون الفريدون / الأسر"]) && /نقص حضور/.test(m2.fields["2:الانحرافات والمخاطر"]) && /زيارة المتابعة/.test(m2.fields["2:أولويات الشهر القادم"]), JSON.stringify(pt3) + " | " + m2.fields["1:المستفيدون الفريدون / الأسر"]); }
        { const A5 = AR._archive(); Object.keys(A5).filter((k) => /^AR-F01\|/.test(k)).forEach((k) => { delete A5[k]; });
          const mk5 = (date, no) => { A5["AR-F01|" + date] = { id: "AR-F01", date, savedAt: Date.now(), d: { head: { no }, notes: "", fields: {}, tables: {} } }; };
          mk5("2026-10-01", "01"); mk5("2026-10-02", "02");
          const sq = document.getElementById("ar-tpl"); sq.value = "AR-F01"; sq.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const nd5 = document.getElementById("ar-new-date"); nd5.value = "2026-10-03"; document.querySelector('[data-ar-act="new-at"]').click(); await wait(250);
          const no3 = AR._state().head.no, auto3 = AR._state().head.noAuto, shown3 = document.querySelector('[data-ar-h="no"]').value;
          document.getElementById("ar-new-date").value = "2026-09-20"; document.querySelector('[data-ar-act="new-at"]').click(); await wait(250);
          const no1 = AR._state().head.no;
          const ni5 = document.querySelector('[data-ar-h="no"]'); ni5.value = "77"; ni5.dispatchEvent(new Event("input", { bubbles: true })); await wait(50);
          const dI = document.querySelector('[data-ar-h="day"]'); dI.value = "2026-12-04"; dI.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
          ok("رقم التقرير متسلسل تلقائياً: يلي أكبر رقم سابق (03 بعد 01 و02)، و01 لأقدم تقرير، ويظهر في الحقل، ولا يُمسّ رقم كتبتَه بيدك",
            no3 === "03" && auto3 === true && shown3 === "03" && no1 === "01" && AR._state().head.no === "77" && AR._state().head.noAuto === false, no3 + " | " + no1 + " | " + AR._state().head.no); }
        { const sh = document.getElementById("ar-tpl"); sh.value = "AR-F01"; sh.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const hv = () => ({ p: document.querySelector('[data-ar-h="project"]'), b: document.querySelector('[data-ar-h="by"]'), dp: document.querySelector('[data-ar-h="dept"]') });
          const h0 = hv(), s0 = AR._state().head;
          const fixed0 = s0.project === "مشروع التمكين الاقتصادي للفئات الأشد ضعفاً والأشخاص ذوي الإعاقة في قطاع غزة" && s0.by === "د.يوسف علي أبو جربوع" && s0.dept === "المقر الرئيسي" && !h0.p.readOnly && h0.b.dataset.arFx === "by" && h0.dp.dataset.arFx === "dept";
          const fb = hv().dp; fb.value = "فرع غزة"; fb.dispatchEvent(new Event("input", { bubbles: true })); await wait(100);   // التعديل من الحقل نفسه داخل التقرير
          const boxIn = document.querySelector('details.ar-fixedbox [data-ar-fx="dept"]');
          const changed = AR._state().head.dept === "فرع غزة" && boxIn.value === "فرع غزة" && hv().dp.value === "فرع غزة" && App.store.get().admHeader.dept === "فرع غزة";
          const sv = document.getElementById("ar-tpl"); sv.value = "AR-F04"; sv.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const f4 = document.querySelector('[data-ar-h="dept"]'), freeDept = !f4.readOnly;
          const sb = document.getElementById("ar-tpl"); sb.value = "AR-F02"; sb.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const f2 = AR._state().head.dept === "فرع غزة";
          const fb2 = hv().dp; fb2.value = "المقر الرئيسي"; fb2.dispatchEvent(new Event("input", { bubbles: true })); await wait(50);
          ok("بيانات الترويسة الثابتة (المشروع والمعدّ والقسم): تظهر ثابتة للقراءة فقط، ويغيّرها المستخدم من «البيانات الثابتة» فتتغير في كل التقارير، ولا تُفرض على «الجهة/الموقع» في تقرير الزيارة",
            fixed0 && changed && freeDept && f2, JSON.stringify([fixed0, changed, freeDept, f2])); }
        { const A6 = AR._archive(); A6["AR-F01|2026-12-09"] = { id: "AR-F01", date: "2026-12-09", savedAt: Date.now(), d: { head: {}, notes: "", fields: { "2:المعيقات / المستجدات": "عطل المولد" }, tables: { t1: [["", "اجتماع مع المدربين", "عقد الاجتماع", "منجز", ""], ["", "متابعة تعبئة استبيانات التقييم القبلي + التعهد بالالتزام بالتدريب", "تحصيل", "منجز", ""], ["", "اجتماع مع المدربين ", "", "منجز", ""]], t2: [] } } };
          const oa = App.centerCmd.attForDay, og = App.centerCmd.autoGather, om = App.centerCmd.missingBrief, oi = App.centerCmd.impactDay; let gathered = [], ready = false, failGather = false; const gs0 = App.centerCmd.groupSizes; App.centerCmd.groupSizes = () => (ready ? ({ stage: "المرحلة الثالثة", groups: [{ track: "التجميل النسائي - كوافير", group: "S3G1", n: 12 }, { track: "التجميل النسائي - كوافير", group: "S3G2", n: 14 }, { track: "التطريز والخياطة", group: "S3G1", n: 10 }, { track: "التطريز والخياطة", group: "S3G2", n: 13 }, { track: "الخياطة", group: "S3G1", n: 15 }, { track: "الخياطة", group: "S3G2", n: 13 }], at: Date.now() }) : null);
          const sample = (dd) => ({ date: dd, tracks: [{ track: "الخياطة", expected: 14, present: 12, absent: 2, excused: 0 }, { track: "التجميل", expected: 10, present: 9, absent: 0, excused: 1 }, { track: "غير معروف", expected: 3, present: 3, absent: 0, excused: 0 }], expected: 27, present: 24, absent: 2, excused: 1, unmarked: 0, at: Date.now() });
          App.centerCmd.attForDay = async (dd) => (ready && dd.indexOf("2026-12-") === 0 ? sample(dd) : null);
          App.centerCmd.missingBrief = () => (ready ? { total: 125, missing: 22, done: 103, at: Date.now() } : null);
          App.centerCmd.impactDay = (dd) => (ready && dd.indexOf("2026-12-") === 0 ? { date: dd, tracks: [{ track: "التجميل النسائي - كوافير", n: 9 }, { track: "التطريز والخياطة", n: 11 }], total: 20, at: Date.now() } : null);   // إحصائية المركز: الخياطة 11 (كشوف الحضور 12)
          App.centerCmd.autoGather = async (mode, p) => { gathered.push(mode); if (failGather) throw new Error("الإضافة غير متصلة"); ready = true; return true; };
          const sp2 = document.getElementById("ar-tpl"); sp2.value = "PR-F01"; sp2.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          { const b = document.querySelector("[data-ar-sv]"); if (!b.checked) b.click(); await wait(250); }   // المستخدم طلب الصفين في هذا التقرير
          document.getElementById("ar-src-date").value = "2026-12-09"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(600);
          const pa = AR._state(), ta = pa.tables.t1, t2a = pa.tables.t2;
          const both = gathered.join() === "impactday,grpnow,prepledge" && ta.length === 8 && ta[0][1] === "تدريب مسار التجميل النسائي - كوافير" && ta[0][2] === "متدرب/ة" && ta[0][3] === "14" && ta[0][4] === "9" && ta[0][5] === "الغياب: 5" && ta[1][1] === "تدريب مسار التسويق الرقمي" && ta[1][3] === "" && ta[2][1] === "تدريب مسار التطريز والخياطة" && ta[2][3] === "13" && ta[2][4] === "11" && ta[2][5] === "الغياب: 2" && ta[5][4] === "103" && ta[5][5] === "المتبقي: 22 من 125 مسجَّلاً" && ta[5][3] === "250" && ta[7][3] === "5" && ta[7][4] === "2" && t2a[0][1] === "125" && t2a[0][2] === "20" && /^- حضور المتدربين في المسارات: 20 من 125 \(غياب 7\)\.$/m.test(pa.fields["2:أبرز الإنجازات"]) && document.querySelector('[data-ar-c="t2|0|1"]').dataset.arFx === "targetPeople";
          document.getElementById("ar-src-date").value = "2026-12-10"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(600);
          const pb = AR._state().tables.t1;
          ready = false; failGather = true; gathered = [];
          document.getElementById("ar-src-date").value = "2026-12-09"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(600);
          const failMsg = document.getElementById("ar-ai-status").textContent, adminKept = /اجتماع مع المدربين/.test(JSON.stringify(AR._state().fields));
          failGather = true; ready = false; gathered = [];
          document.getElementById("ar-src-date").value = "1999-01-01"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(500);
          const miss = document.getElementById("ar-ai-status").textContent;
          App.centerCmd.attForDay = oa; App.centerCmd.autoGather = og; App.centerCmd.missingBrief = om; App.centerCmd.impactDay = oi; App.centerCmd.groupSizes = gs0;
          ok("تقرير الإنجاز اليومي: «خذ البيانات» يجلب الحضور من إحصائيات المسارات وعدد الموزَّعين في مجموعة اليوم (المستهدف 14 و13 والغياب = المستهدف − الحاضرين) ثم الاستبيانات والتعهد (103 من 125، المتبقي 22) ويرتّب المسارات الثابتة أولاً بلا أعمال إدارية في الجدول، ويكمل بالإداري إن تعذّر الجلب مع تنبيه",
            both && failMsg.indexOf("تعذّر جلب إحصائية الحضور") >= 0 && adminKept, JSON.stringify(ta.map((r) => r.slice(1))) + " | " + failMsg);
          ok("تقرير الإنجاز اليومي: لا إداري ولا حضور ولا استبيانات لذلك اليوم → رسالة واضحة", /لا يوجد/.test(miss) && /تعذّر|لا جلسات|لا حضور/.test(miss) && pb[0][1] === "تدريب مسار التجميل النسائي - كوافير", miss); }
        { const S = (track, o) => Object.assign({ track, sessions: 1, present: 0, late: 0, absent: 0, excused: 0 }, o);
          const r = App.centerCmd._attDay({ at: Date.now(), students: [S("الرقمي", { present: 1 }), S("الرقمي", { late: 1 }), S("الرقمي", { absent: 1 }), S("الرقمي", {}), S("الرقمي", {}), S("الخياطة", { excused: 1 }), S("الخياطة", { present: 1 })] }, "2026-11-30");
          const leg = App.centerCmd._attDay({ students: [{ track: "ق", sessions: 1, absent: 1, excused: 0 }, { track: "ق", sessions: 1, absent: 0, excused: 0 }] }, "2026-11-30");
          const dg = r.tracks.find((x) => x.track === "الرقمي");
          const nl = App.centerCmd._attDay({ at: Date.now(), students: [S("الرقمي", { present: 1 }), S("الرقمي", { late: 1 })], raw: [{ track: "مسار الرقمي", rows: [{ sid: "1" }, { sid: "1" }, { sid: "2" }] }] }, "2026-11-30", { lateAsPresent: false }).tracks[0];
          const lateOpt = nl.present === 1 && nl.late === 1 && nl.expected === 2 && nl.dup === 1 && dg.late === 1;
          ok("ملخص حضور اليوم لكل مسار: من بلا حالة حضور مسجّلة لا يدخل في المتوقع ولا الحاضرين (3 من 5 في الرقمي)، والمتأخر يُعدّ حاضراً، والسجل القديم بلا عدّاد الحاضر يُستنتج",
            lateOpt && dg.expected === 3 && dg.present === 2 && dg.absent === 1 && r.unmarked === 2 && r.expected === 5 && r.excused === 1 && leg.expected === 2 && leg.present === 1 && leg.absent === 1, JSON.stringify(r)); }
        { const oa7 = App.centerCmd.attForDay, og7 = App.centerCmd.autoGather, op7 = App.centerCmd.progress, om7 = App.centerCmd.missingBrief; let gone = false, pctNow = 0; const gs7 = App.centerCmd.groupSizes; App.centerCmd.groupSizes = () => (gone ? ({ stage: "المرحلة الثالثة", groups: [{ track: "التجميل النسائي - كوافير", group: "S3G1", n: 12 }, { track: "التجميل النسائي - كوافير", group: "S3G2", n: 14 }, { track: "التطريز والخياطة", group: "S3G1", n: 10 }, { track: "التطريز والخياطة", group: "S3G2", n: 13 }, { track: "الخياطة", group: "S3G1", n: 15 }, { track: "الخياطة", group: "S3G2", n: 13 }], at: Date.now() }) : null);
          App.centerCmd.attForDay = async (dd) => (gone ? { date: dd, tracks: [{ track: "الخياطة", expected: 14, present: 12, absent: 2, excused: 0 }], expected: 14, present: 12, absent: 2, excused: 0, unmarked: 0, at: Date.now() } : null);
          App.centerCmd.missingBrief = () => ({ total: 125, missing: 22, done: 103, at: Date.now() });
          App.centerCmd.progress = () => ({ busy: true, text: "قراءة الجلسة 3 من 6", pct: pctNow, i: 1, n: 1 });
          const oi7 = App.centerCmd.impactDay; App.centerCmd.impactDay = (dd) => (gone ? { date: dd, tracks: [{ track: "الخياطة", n: 12 }], total: 12, at: Date.now() } : null);
          App.centerCmd.autoGather = async (mode) => { pctNow = 50; await new Promise((r) => setTimeout(r, mode === "impactday" ? 1300 : 200)); gone = true; return true; };
          const sg = document.getElementById("ar-tpl"); sg.value = "PR-F01"; sg.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          document.getElementById("ar-src-date").value = "2026-12-11"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(900);
          const pg = document.getElementById("ar-prog"), mid = !!pg && !pg.hidden && /جلب الحضور من إحصائيات المسارات/.test(pg.textContent) && /قراءة الجلسة 3 من 6/.test(pg.textContent) && /\d+%/.test(pg.textContent) && parseFloat(pg.querySelector(".ar-bar > i").style.width) > 10 && !!pg.querySelector(".ar-prog-steps .act");
          for (let i = 0; i < 50 && !/انتهى الجلب/.test((document.getElementById("ar-prog") || {}).textContent || ""); i++) await wait(100);
          const pe = document.getElementById("ar-prog"), fin = /انتهى الجلب/.test(pe.textContent) && pe.querySelector(".ar-bar > i").style.width === "100%" && pe.querySelectorAll(".ar-prog-steps .done").length === 4;
          App.centerCmd.impactDay = oi7; App.centerCmd.groupSizes = gs7; App.centerCmd.attForDay = oa7; App.centerCmd.autoGather = og7; App.centerCmd.progress = op7; App.centerCmd.missingBrief = om7;
          ok("شريط التقدّم عند «خذ البيانات»: يظهر أثناء الجلب بالمرحلة ونسبة الوكيل ونصه، ثم «انتهى الجلب» 100% بالمراحل الأربع مكتملة وتبقى بعد إعادة الرسم", mid && fin, (pg && pg.textContent.slice(0, 160)) + " | " + (pe && pe.textContent.slice(0, 120))); }
        { const oi8 = App.centerCmd.impactDay, og8 = App.centerCmd.autoGather, om8 = App.centerCmd.missingBrief; let calls = 0;
          App.centerCmd.impactDay = (dd) => ({ date: dd, tracks: [{ track: "قديم", n: 9 }], total: 9, at: Date.now() - 3600 * 1000 });   // قراءة قديمة في الذاكرة
          App.centerCmd.missingBrief = () => null;
          App.centerCmd.autoGather = async (mode) => { if (mode === "impactday") calls++; return true; };
          document.getElementById("ar-src-date").value = "2026-12-12"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(800);
          const stale = document.getElementById("ar-ai-status").textContent, noOld = !AR._state().tables.t1.some((r) => /قديم/.test(r[1]));
          App.centerCmd.impactDay = oi8; App.centerCmd.autoGather = og8; App.centerCmd.missingBrief = om8;
          ok("«خذ البيانات» يجلب من النظام في كل ضغطة ولا يعتمد على قراءة قديمة في الذاكرة: يُستدعى الجلب، وتُهمَل القراءة الأقدم مع تنبيه", calls === 1 && noOld && /لم تصل إحصائية الحضور/.test(stale), calls + " | " + stale); 
          { const pg = document.getElementById("ar-prog").textContent;
            ok("«خذ البيانات»: إن لم تصل أرقام المركز يظهر السبب في مربع التقدّم لا «انتهى الجلب»", !/انتهى الجلب/.test(pg) && /لم تصل أرقام من نظام المركز|اكتمل الجلب جزئياً|لم يكتمل الجلب/.test(pg) && /لم تصل إحصائية الحضور/.test(pg), pg.slice(0, 200)); } }
        { const oc = window.confirm; window.confirm = () => true; const sx = document.getElementById("ar-tpl"); sx.value = "PR-F01"; sx.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const titles = () => AR._state().tables.t1.map((r) => r[1]), has = () => titles().filter((x) => /متابعة (تعبئة|التوقيع)/.test(x)).length;
          const tick = async (v) => { const b = document.querySelector("[data-ar-sv]"); if (b.checked !== v) b.click(); await wait(250); };
          await tick(false); const n0 = has() + (AR._showSv({ head: {}, tables: { t1: AR._fixedSkeleton(true) } }) ? 1 : 0); await tick(true); const n1 = has(), f1 = AR._state().fixedTop, tc = AR._trackCount(AR._state()); await tick(false); const n2 = has(), f2 = AR._state().fixedTop; window.confirm = oc;
          ok("صفّا الاستبيانات والتوقيع: غائبان افتراضياً، يظهران بخانة الطلب ويُحذفان بإلغائها، والتقارير القديمة المعتمدة تبقى كما هي", n0 === 0 && n1 === 2 && f1 === 8 && tc === 5 && n2 === 0 && f2 === 6 && AR._showSv({ approved: true, tables: { t1: [AR._fixedSkeleton(true)[5].slice(0, 4).concat(["240", ""])] } }) && !AR._showSv({ head: { day: "2026-12-16" }, tables: { t1: [AR._fixedSkeleton(true)[5]] } }), JSON.stringify([n0, n1, f1, tc, n2, f2])); }
        { const og9 = App.ai.generate, oh9 = App.ai.hasKey; let req9 = ""; App.ai.hasKey = () => true; window.confirm = () => true;
          const A9 = AR._archive(); Object.keys(A9).filter((k) => /^AR-F02\|/.test(k)).forEach((k) => { delete A9[k]; });
          const mk9 = (date, fields, tables) => { A9["AR-F02|" + date] = { id: "AR-F02", date, savedAt: Date.now(), d: { head: {}, notes: "", fields, tables } }; };
          mk9("2026-11-07", { "0:المراسلات والاجتماعات": "- اجتماع مع المدربين", "2:المعيقات والقرارات المطلوبة": "- [2026-11-03] تأخر الأقمشة", "2:أولويات الأسبوع القادم": "متابعة التوريد" }, { t1: [["", "اجتماع مع المدربين", "", "", "منجز", ""], ["", "شراء أقمشة", "", "", "قيد التنفيذ", "المتابعة"]] });
          mk9("2026-11-14", { "2:أولويات الأسبوع القادم": "إغلاق المشتريات" }, { t1: [["", "شراء أقمشة", "", "", "منجز", ""], ["", "زيارة ميدانية", "", "", "منجز", ""]] });
          App.ai.generate = async (o) => { req9 = o.request; const s9 = JSON.stringify({ fields: { "1:المراسلات والتنسيق": "اجتماع تقييم الدورة واجتماع المدربين", "2:القرارات المطلوبة": "" }, tables: { t1: [["المعاملات المنجزة", "", "", ""], ["التكليفات المنفذة", "", "", "ملاحظة المعدّ"], ["الاجتماعات / الزيارات", "", "", ""], ["طلبات الشراء المعالجة", "", "", ""], ["حالات الغياب / التأخير", "", "", ""]] } }); o.onText(s9); return "end"; };
          const sm = document.getElementById("ar-tpl"); sm.value = "AR-F03"; sm.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          document.getElementById("ar-rg-from").value = "2026-11-01"; document.getElementById("ar-rg-to").value = "2026-11-30";
          document.getElementById("ar-notes").value = "عقد اجتماع تقييم الدورة"; document.getElementById("ar-notes").dispatchEvent(new Event("input", { bubbles: true }));
          document.querySelector('[data-ar-act="ai-all"]').click(); for (let i = 0; i < 40 && !/دُمجت/.test(document.getElementById("ar-ai-status").textContent); i++) await wait(100);
          const mg = AR._state(), row = mg.tables.t1[1];
          const merged = /المصدر الأول/.test(req9) && /التكليفات المنفذة/.test(req9) && /عقد اجتماع تقييم الدورة/.test(req9) && row[0] === "التكليفات المنفذة" && row[1] === "1" && row[2] === "3" && /أسلوب التقرير المطلوب/.test(req9) && /قاعدة الربط/.test(req9) && row[3] === "ملاحظة المعدّ" && mg.fields["1:المراسلات والتنسيق"] === "اجتماع تقييم الدورة واجتماع المدربين" && mg.fields["2:الأولويات والإجراءات التصحيحية"] === "إغلاق المشتريات";
          const cb = document.querySelector("input[data-ar-mb]"); cb.checked = false; cb.dispatchEvent(new Event("input", { bubbles: true })); await wait(100);
          document.querySelector('[data-ar-act="ai-all"]').click(); await wait(500);
          const alone = /المصدر الوحيد للمعلومات/.test(req9) && !/المصدر الأول/.test(req9);
          App.ai.generate = og9; App.ai.hasKey = oh9;
          ok("التقرير الإداري الشهري: «توليد التقرير» يدمج بيانات الأسبوعيات المؤرشفة مع ملاحظاتك في تقرير واحد (الأرقام من الأسبوعيات تبقى، وما كتبه الذكاء والملاحظات يُضاف)، ويمكن إيقاف الدمج",
            merged && alone, req9.slice(0, 80) + " | " + JSON.stringify(mg.tables.t1[1])); }
        { const sy3 = document.getElementById("ar-tpl"); sy3.value = "AR-F03"; sy3.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const st3 = AR._state().stat; st3.from = "2026-11-16"; st3.to = "2026-11-30"; st3.plan = "250";
          [[0, 50], [20, 30], [5, 48], [53, 0], [0, 49]].forEach((r, i) => { st3.tr[i][1] = String(r[0]); st3.tr[i][2] = String(r[1]); });
          st3.health[0][1] = "219"; st3.health[1][1] = "36"; st3.region = [["الوسطى", "218"], ["خانيونس", "37"]];
          const SC = App.admStat.calc(st3), TX = App.admStat.text(st3, SC, "المشروع");
          const blob3 = await AR.fillDocx(), z3 = await JSZip.loadAsync(await blob3.arrayBuffer()), x3 = await z3.file("word/document.xml").async("string"), im3 = await z3.file("word/media/image1.png").async("uint8array");
          ok("التقرير الإحصائي الملحق بالشهري: الإجماليات والنسب والفقرات تُحسب من الأرقام (255 حاضراً، 177 إناث 69.4%، تجاوز المخطط بـ 5)، وتُكتب في Word مع صور الرسوم الجديدة",
            SC.T === 255 && SC.F === 177 && SC.M === 78 && /69\.4%/.test(TX.note2) && /بـ5/.test(TX.intro2) && /16-11-2026/.test(x3) && /255 مستفيداً/.test(x3) && /85\.9%/.test(x3) && /خانيونس/.test(x3) && im3.length > 3000 && !/16-11-2026 إلى 30-11-2026 \(15 يوماً\)، وهي الفترة الممتدة/.test(x3), [SC.T, [/69\.4%/.test(TX.note2), /بـ5/.test(TX.intro2), /16-11-2026/.test(x3), /255 مستفيداً/.test(x3), /85\.9%/.test(x3), /خانيونس/.test(x3)].join(), im3.length].join(" | "));
          { const pl3 = document.querySelector('[data-ar-st="plan"]'); pl3.dispatchEvent(new Event("input", { bubbles: true })); await wait(1200); }
          const pvt = document.getElementById("ar-preview").textContent; ok("المعاينة تعرض التقرير الإحصائي بجداوله ونسبه وأشكاله", /التقرير الإحصائي/.test(pvt) && /85\.9%/.test(pvt) && document.querySelectorAll("#ar-preview .arf-fig img").length === 7, document.querySelectorAll("#ar-preview .arf-fig img").length); }
        { const CC = App.centerCmd, heads = ["م", "المسار", "عدد الحضور", "المجموع", "الوضع الصحي", "الحالة الاجتماعية", "مستوى الدخل", "العنوان", "ذكر", "أنثى", "سليم", "ذوي إعاقة", "أعزب", "متزوج", "مطلق", "أرمل", "أقل من 500 شيكل", "أكثر من 1000 شيكل", "معدوم الدخل", "من 500 شيكل حتى 1000 شيكل", "الوسطى", "خانيونس"];
          const R = (c) => ({ cells: c });
          const TA = { day: "2026-11-16|2026-11-30", at: new Date(), stats: [], tables: [{ heads, rows: [R(["1", "مسار التجميل النسائي - كوافير", "0", "48", "48", "45", "3", "24", "11", "9", "4", "4", "0", "41", "3", "44", "4"]), R(["2", "مسار التسويق الرقمي", "18", "30", "48", "47", "1", "32", "13", "2", "1", "5", "3", "34", "6", "41", "7"]), R(["3", "مسار التطريز والخياطة", "4", "46", "50", "36", "14", "25", "10", "7", "8", "3", "2", "43", "2", "42", "8"]), R(["4", "مسار الحلاقة الرجالية", "53", "0", "53", "43", "10", "42", "11", "0", "0", "4", "1", "44", "4", "35", "18"]), R(["5", "مسار صناعة الاكسسوارات والأشغال اليدوية", "0", "49", "49", "42", "7", "22", "18", "5", "4", "1", "2", "42", "4", "49", "0"]), R(["", "المجموع", "75", "173", "248", "213", "35", "145", "63", "23", "17", "17", "8", "204", "19", "211", "37"])] }] }; CC._setTrackAtt(TA);
          const ts = CC.trackStatRange("2026-11-16", "2026-11-30"), jn = (a) => a.map((x) => x.join(":")).join();
          ok("قراءة صفحة إحصائيات المسارات لفترة: ذكور/إناث لكل مسار، والوضع الصحي والاجتماعي والدخل (بترتيب موحّد) والمنطقة، بلا اعتماد صف المجموع", !!ts && ts.tr.length === 5 && ts.tr[1].join() === "مسار التسويق الرقمي,18,30" && jn(ts.health) === "سليم:213,ذوي إعاقة:35" && jn(ts.marital) === "أعزب:145,متزوج:63,مطلق:23,أرمل:17" && jn(ts.income) === "معدوم الدخل:204,أقل من 500 شيكل:17,من 500 حتى 1000 شيكل:19,أكثر من 1000 شيكل:8" && jn(ts.region) === "الوسطى:211,خانيونس:37", ts ? JSON.stringify(ts.income) : "null");
          { const wide = (at, label, v) => { const h = heads.slice(); h.splice(at, 0, label); const rows = TA.tables[0].rows.map((r, n) => { const c = r.cells.slice(); c.splice(at - 8 + 2 + (at - 8 > 1 ? 1 : 0), 0, v[n]); return R(c); }); CC._setTrackAtt(Object.assign({}, TA, { tables: [{ heads: h, rows }] })); return CC.trackStatRange("2026-11-16", "2026-11-30"); };
            const r1 = wide(heads.length, "رفح", ["0", "0", "0", "0", "0", "0"]), m1 = wide(16, "منفصل", ["0", "0", "0", "0", "0", "0"]), h1 = wide(12, "مرض مزمن", ["0", "0", "0", "0", "0", "0"]);
            ok("إحصائيات المسارات: عمود فرعي زائد (منطقة أو فئة جديدة) يُقرأ بعنوانه دون خلط الأرقام", [r1, m1, h1].every((x) => x && jn(x.region) === "الوسطى:211,خانيونس:37" && jn(x.marital) === "أعزب:145,متزوج:63,مطلق:23,أرمل:17" && jn(x.health) === "سليم:213,ذوي إعاقة:35"), JSON.stringify([r1, m1, h1].map((x) => x && [x.health, x.marital, x.region])));
            CC._setTrackAtt(TA); }
          const sf = document.getElementById("ar-tpl"); sf.value = "AR-F03"; sf.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const ag0 = CC.autoGather, got = []; CC.autoGather = async (m, p) => { got.push(m + ":" + p.from + ":" + p.to); CC._setTrackAtt(Object.assign({}, TA, { day: p.from + "|" + p.to })); return true; };
          const ds = AR._state(); ds.head.month = "11 / 2026"; ds.stat.from = ""; ds.stat.to = "";
          document.querySelector('[data-ar-act="st-fetch"]').click(); await wait(600); CC.autoGather = ag0;
          const s5 = AR._state().stat, c5 = App.admStat.calc(s5);
          ok("«اجلب الأرقام من المركز» يقرأ فترة شهر التقرير كاملة (1 إلى 30 نوفمبر) ويملأ التقرير الإحصائي: 248 حاضراً و75 ذكراً و173 أنثى", got.join() === "trackstat:2026-11-01:2026-11-30" && c5.T === 248 && c5.M === 75 && c5.F === 173 && s5.health[0][1] === "213" && s5.region.length === 2, got.join() + " | " + c5.T);
          document.getElementById("ar-paste").value = JSON.stringify({ fields: {}, tables: {}, stat: { intro1: "مقدمة من Claude", note2: "تعليق الجنس من Claude" } }); window.confirm = () => true; document.querySelector('[data-ar-act="cl-apply"]').click(); await wait(300);
          const tx5 = App.admStat.text(AR._state().stat, App.admStat.calc(AR._state().stat), "P"); ok("نصوص التقرير الإحصائي من Claude تحلّ محل الفقرات التلقائية، وما لم يكتبه يبقى تلقائياً", tx5.intro1 === "مقدمة من Claude" && tx5.note2 === "تعليق الجنس من Claude" && /248/.test(tx5.intro2), tx5.intro2.slice(0, 60)); }
        { const A0 = App.store.get(), keepArc = A0.admArchive, keepDraft = localStorage.getItem("tamkeen:admrep:AR-F01"); A0.admArchive = {}; localStorage.removeItem("tamkeen:admrep:AR-F01"); const todayI = (() => { const n = new Date(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); })();
          const sf1 = document.getElementById("ar-tpl"); sf1.value = "AR-F01"; sf1.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const first = Object.keys(AR._state().fields)[0] || "1:" + AR.TPLS.find((x) => x.id === "AR-F01").sec[0].f[0], draft = JSON.parse(JSON.stringify(AR._state()));
          draft.head.day = "2026-10-05"; draft.head.prep = "2026-10-05"; draft.openDay = "2026-10-05"; draft.fields[first] = "عمل أمس"; delete draft._arch;
          localStorage.setItem("tamkeen:admrep:AR-F01", JSON.stringify(draft)); AR._load("AR-F01");
          const nd = AR._state(), arch1 = A0.admArchive["AR-F01|2026-10-05"];
          ok("بداية يوم جديد: مسودة أمس تُحفظ في الأرشيف بتاريخها، ويفتح النموذج فارغاً بتاريخ اليوم", nd.head.day === todayI && !JSON.stringify(nd.fields).includes("عمل أمس") && !!arch1 && String(arch1.d.fields[first]).includes("عمل أمس"), [nd.head.day, !!arch1].join());
          document.querySelector('[data-ar-act="new"]'); AR._state().fields[first] = "عمل اليوم"; AR._state().openDay = todayI;
          const di = document.querySelector('[data-ar-h="day"]'); di.value = "2026-09-20"; di.dispatchEvent(new Event("input", { bubbles: true })); di.dispatchEvent(new Event("change", { bubbles: true })); await wait(400);
          const nd2 = AR._state(), arch2 = A0.admArchive["AR-F01|" + todayI];
          ok("تغيير تاريخ التقرير إلى تاريخ قديم غير معبّأ: يفتح فارغاً، والتقرير المعبّأ يبقى في الأرشيف بتاريخه", nd2.head.day === "2026-09-20" && !JSON.stringify(nd2.fields).includes("عمل اليوم") && !!arch2 && String(arch2.d.fields[first]).includes("عمل اليوم"), [nd2.head.day, !!arch2].join());
          A0.admArchive = keepArc; if (keepDraft) localStorage.setItem("tamkeen:admrep:AR-F01", keepDraft); else localStorage.removeItem("tamkeen:admrep:AR-F01"); AR._load("AR-F01"); }
        { const A1 = App.store.get(), keepArc1 = A1.admArchive, keepD1 = localStorage.getItem("tamkeen:admrep:PR-F03"); localStorage.removeItem("tamkeen:admrep:PR-F03");
          const st9 = App.admStat.defaults(["أ", "ب"], "250"); st9.tr = [["مسار أ", "10", "20"], ["مسار ب", "5", "0"]]; st9.region = [["الوسطى", "35"]];
          A1.admArchive = { "AR-F03|2026-11-01": { id: "AR-F03", date: "2026-11-01", savedAt: 1, d: { head: { month: "11 / 2026" }, stat: st9, tables: { t1: [["التكليفات المنفذة", "1", "1", ""], ["طلبات الشراء المعالجة", "7", "4", "لم يتم تنفيذ طلب القرطاسية"], ["حالات الغياب", "0", "8", ""]] }, fields: { "1:المخاطر والملاحظات الرقابية": "عدم توفير بدل مواصلات", "2:القرارات المطلوبة": "توفير بدل مواصلات", "2:الأولويات والإجراءات التصحيحية": "استكمال الكشوف" } } } };
          const s9 = document.getElementById("ar-tpl"); s9.value = "PR-F03"; s9.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          AR._state().head.month = "11 / 2026"; document.getElementById("ar-rg-from").value = "2026-11-01"; document.getElementById("ar-rg-to").value = "2026-11-30"; window.confirm = () => true; document.querySelector('[data-ar-act="arc-range"]').click(); await wait(300);
          const p9 = AR._state(), t9 = p9.tables.t1, f9 = p9.fields;
          ok("تقرير الإنجاز الشهري من التقرير الإداري لنفس الشهر على نمط تقرير نوفمبر: أربعة مؤشرات، والتراكمي 241+249+الحالي، وخريجو المراحل 490", t9.length === 4 && t9[0][2] === "250" && t9[0][3] === "35" && t9[0][4] === "525" && t9[0][5] === "1000" && t9[0][6] === "52.5%" && t9[1][4] === "490" && t9[1][6] === "49.0%" && t9[2][6] === "100%" && t9[3][6] === "0%", JSON.stringify(t9));
          ok("ونصوصه: المستفيدون والتراكمي من الإحصاء، والمخاطر والإجراءات والأولويات من التقرير الإداري", /\(20 إناث بنسبة 57\.1%، و15 ذكور/.test(f9["1:المستفيدون الفريدون / الأسر"]) && /525 مستفيداً \(241 المرحلة الأولى، 249 المرحلة الثانية، 35/.test(f9["1:المستفيدون الفريدون / الأسر"]) && /القرطاسية/.test(f9["2:الانحرافات والمخاطر"]) && /بدل مواصلات/.test(f9["2:الإجراءات التصحيحية"]) && f9["2:أولويات الشهر القادم"] === "- استكمال الكشوف", JSON.stringify(f9).slice(0, 300));
          ok("اسم ملف التقرير الشهري مطابق لملفك مع الشهر", AR._fileName() === "تقرير الإنجاز الشهري - مشروع التمكين الاقتصادي- نوفمبر 2026", AR._fileName());
          A1.admArchive = keepArc1; if (keepD1) localStorage.setItem("tamkeen:admrep:PR-F03", keepD1); else localStorage.removeItem("tamkeen:admrep:PR-F03"); }
        { const og10 = App.ai.generate, oh10 = App.ai.hasKey; App.ai.hasKey = () => true; window.confirm = () => true;
          const sy = document.getElementById("ar-tpl"); sy.value = "PR-F01"; sy.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          App.ai.generate = async (o) => { o.onText(JSON.stringify({ fields: {}, tables: {} })); return "end"; };   // ردّ بلا جدول
          document.getElementById("ar-notes").value = "فحص واستلام شنط الحقائب التدريبية من شركة اشتيوي (شنط مسار الخياطة 98 شنطة) وتم ارجاع 19 شنطة"; document.getElementById("ar-notes").dispatchEvent(new Event("input", { bubbles: true }));
          document.querySelector('[data-ar-act="ai-all"]').click(); await wait(600);
          const tz = AR._state().tables.t1;
          App.ai.generate = og10; App.ai.hasKey = oh10;
          ok("تُضاف سطور ملاحظاتك إلى جدول الإنجاز اليومي صفوفاً حتى لو لم يرجع الذكاء جدولاً (والصفوف الثابتة تبقى)", tz.length === 7 && /فحص واستلام شنط/.test(tz[6][1]) && tz[0][1] === "تدريب مسار التجميل النسائي", JSON.stringify(tz.map((r) => r[1]).slice(7))); }
        { const pvF = [...document.querySelectorAll("#ar-preview table.arf-data")].find((x) => /النشاط \/ المؤشر/.test(x.textContent)), ths = [...pvF.querySelectorAll("th")], cel = (h) => ths.find((th) => th.textContent.trim() === h);
          const row0 = pvF.querySelector("tbody tr");
          ok("أعمدة «الوحدة» و«المستهدف» و«المنجز» موسَّطة في معاينة الإنجاز اليومي (رأساً وخلايا)", ["الوحدة", "المستهدف", "المنجز"].every((h) => cel(h) && cel(h).classList.contains("arf-c")) && [2, 3, 4].every((i) => row0.children[i].classList.contains("arf-c")) && !row0.children[1].classList.contains("arf-c"), ths.map((x) => x.className).join()); }
        { [2, 3, 4].forEach((i) => { const c = document.querySelector('[data-ar-c="t1|' + i + '|4"]'); c.value = ""; c.dispatchEvent(new Event("input", { bubbles: true })); });   // لا أرقام متبقية من اختبارات سابقة
          const c0 = document.querySelector('[data-ar-c="t1|0|4"]'), c1 = document.querySelector('[data-ar-c="t1|1|4"]');
          c0.value = "22"; c0.dispatchEvent(new Event("input", { bubbles: true })); c1.value = "20"; c1.dispatchEvent(new Event("input", { bubbles: true })); await wait(100);
          const b2 = document.querySelector('[data-ar-c="t2|0|2"]');
          ok("«العدد الفعلي» للأفراد = مجموع الحاضرين في صفوف المسارات ويتحدّث فوراً (22 + 20 = 42)", AR._state().tables.t2[0][2] === "42" && b2.value === "42", AR._state().tables.t2[0][2]); }
        { const sz = document.getElementById("ar-tpl"); sz.value = "AR-F01"; sz.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const FX = "عدم توفير بدل مواصلات للمتدربين قد انعكس سلباً على التزامهم الكامل بالدوام";
          const fld = document.querySelector('[data-ar-f="2:المعيقات / المستجدات"]');
          fld.value = "• عدم توفير بدل مواصلات للمتدربين قد انعكس سلباً على التزامهم الكامل بالدوام\nتعطل المولد صباحاً"; fld.dispatchEvent(new Event("input", { bubbles: true })); await wait(100);
          const row = AR.blocks().flatMap((b) => (b.rows || [])).find((r) => r[0] === "المعيقات / المستجدات"), lines = String(row ? row[1] : "").split("\n");
          const prevTxt = document.getElementById("ar-preview").textContent;
          ok("«المعيقات / المستجدات» في الإداري اليومي: الجملة الثابتة أول سطر دائماً وبلا تكرار، وما كتبتَه بعدها (المعاينة والتصدير)", lines[0].indexOf(FX) >= 0 && lines.filter((l) => l.indexOf(FX) >= 0).length === 1 && lines[1] === "تعطل المولد صباحاً" && prevTxt.indexOf(FX) >= 0, JSON.stringify(lines));
          fld.value = ""; fld.dispatchEvent(new Event("input", { bubbles: true })); await wait(100);
          const row2 = AR.blocks().flatMap((b) => (b.rows || [])).find((r) => r[0] === "المعيقات / المستجدات");
          ok("الجملة الثابتة تظهر حتى لو كان الحقل فارغاً", !!row2 && row2[1].indexOf(FX) >= 0 && row2[1].split("\n").length === 1, row2 && row2[1]);
          const sw = document.getElementById("ar-tpl"); sw.value = "PR-F01"; sw.dispatchEvent(new Event("change", { bubbles: true })); await wait(250); }
        { const hd = document.querySelector("#ar-preview table.arf-head"), tds = [...hd.querySelectorAll("td")];
          ok("بيانات الترويسة كلها في وسط الخلية (المعاينة)", tds.length === 6 && tds.every((x) => getComputedStyle(x).textAlign === "center"), tds.map((x) => x.className).join()); }
        { const oc = window.confirm, og = App.centerCmd.autoGather, oa = App.centerCmd.attForDay, om = App.centerCmd.missingBrief, oi = App.centerCmd.impactDay; const ev = [];
          AR._archive()["AR-F01|2026-12-14"] = { id: "AR-F01", date: "2026-12-14", savedAt: Date.now(), d: { head: {}, notes: "", fields: {}, tables: { t1: [["", "نشاط اختباري للتحقق", "", "منجز", ""]], t2: [] } } };
          window.confirm = () => { ev.push("confirm"); return true; };
          App.centerCmd.attForDay = async () => null; App.centerCmd.missingBrief = () => null; App.centerCmd.impactDay = () => null;
          App.centerCmd.autoGather = async (mode) => { ev.push("gather:" + mode); return true; };
          document.getElementById("ar-src-date").value = "2026-12-14"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(700);
          const order = ev.join(), onlyFirst = ev[0] === "confirm" && ev.filter((x) => x === "confirm").length === 1;
          const tl = AR._state().fixedTop === 6;
          ev.length = 0;
          App.centerCmd.autoGather = async (mode) => { ev.push("gather:" + mode); const sx = document.getElementById("ar-tpl"); sx.value = "AR-F02"; sx.dispatchEvent(new Event("change", { bubbles: true })); await wait(50); return true; };   // يفتح المستخدم نموذجاً آخر أثناء الجلب
          document.getElementById("ar-src-date").value = "2026-12-14"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(700);
          const swMsg = (document.getElementById("ar-ai-status") || {}).textContent || "", swSt = AR._state().tables.t1;
          const sb2 = document.getElementById("ar-tpl"); sb2.value = "PR-F01"; sb2.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          window.confirm = oc; App.centerCmd.autoGather = og; App.centerCmd.attForDay = oa; App.centerCmd.missingBrief = om; App.centerCmd.impactDay = oi;
          ok("«خذ البيانات»: التأكيد مرة واحدة قبل الجلب (لا بعده فلا يُلغى إن فتحتَ صفحة أخرى)، وإن تغيّر النموذج أثناء الجلب لا تُكتب البيانات في تقرير آخر", onlyFirst && tl && ev.filter((x) => x === "confirm").length <= 1 && /النموذج تغيّر/.test(swMsg) && swSt.every((r) => r[1] !== "نشاط اختباري للتحقق"), order + " | " + swMsg.slice(0, 80)); }
        { const og = App.centerCmd.autoGather, oa = App.centerCmd.attForDay, om = App.centerCmd.missingBrief, oi = App.centerCmd.impactDay, oc = window.confirm; window.confirm = () => true; let sheets = 0;
          App.centerCmd.attForDay = async () => { sheets++; return null; };
          App.centerCmd.missingBrief = () => null; App.centerCmd.impactDay = () => null;
          const asked = []; App.centerCmd.autoGather = async (mode) => { asked.push(mode); if (mode === "impactday") throw new Error("حدّث إضافة وكيل تمكين إلى الإصدار 1.6.2"); return true; };
          const sq = document.getElementById("ar-tpl"); sq.value = "PR-F01"; sq.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const before = JSON.stringify([AR._state().tables.t1, AR._state().tables.t2]);
          document.getElementById("ar-src-date").value = "2026-12-15"; document.querySelector('[data-ar-act="arc-from"]').click(); await wait(700);
          const after = JSON.stringify([AR._state().tables.t1, AR._state().tables.t2]), stx = document.getElementById("ar-ai-status").textContent;
          App.centerCmd.autoGather = og; App.centerCmd.attForDay = oa; App.centerCmd.missingBrief = om; App.centerCmd.impactDay = oi; window.confirm = oc;
          ok("مصدر الحضور واحد: إن تعذّرت إحصائيات المسارات لا تُقرأ كشوف الحضور ولا تتغير الأرقام، ويظهر السبب", sheets === 0 && !asked.includes("attend") && before === after && /1\.6\.2/.test(stx), asked.join() + " | " + stx.slice(0, 120)); }
        { const nm = AR._fileName(); ok("اسم أي ملف يُستخرج: اسم التقرير وتاريخه ثم «- التمكين الاقتصادي» في النهاية", /^تقرير الإنجاز اليومي للمشروع .+ - التمكين الاقتصادي$/.test(nm), nm); }
        { const o = { day: "2026-12-01|2026-12-01", at: Date.now(), tables: [{ heads: ["م", "المسار", "عدد الحضور", "المجموع", "الوضع الصحي", "ذكر", "أنثى", "سليم"], rows: [{ cells: ["1", "مسار التجميل النسائي - كوافير", "0", "25", "25", "22"] }, { cells: ["2", "مسار الحلاقة الرجالية", "24", "0", "24", "24"] }, { cells: ["", "المجموع", "24", "25", "49", "46"] }] }] };
          const r = App.centerCmd._impDay(o, "2026-12-01"), r2 = App.centerCmd._impDay(o, "2026-12-02");
          ok("إحصائية الحضور من المركز: عدد الحاضرين لكل مسار من عمود «المجموع» بلا صف المجموع، وتُهمَل لغير اليوم المطلوب", !!r && r.tracks.length === 2 && r.tracks[0].track === "التجميل النسائي - كوافير" && r.tracks[0].n === 25 && r.tracks[1].n === 24 && r.total === 49 && r2 === null, JSON.stringify(r)); }
        { const A8 = AR._archive(); Object.keys(A8).filter((k) => /^PR-F01\|/.test(k)).forEach((k) => { delete A8[k]; });
          const n1 = AR._rankNo("PR-F01", "2026-12-01");
          A8["PR-F01|2026-12-01"] = { id: "PR-F01", date: "2026-12-01", savedAt: Date.now(), d: { head: { no: "03" }, notes: "", fields: {}, tables: {} } };
          A8["PR-F01|2026-11-30"] = { id: "PR-F01", date: "2026-11-30", savedAt: Date.now(), d: { head: { no: "02" }, notes: "", fields: {}, tables: {} } };
          const n2 = AR._rankNo("PR-F01", "2026-12-02"), n3 = AR._rankNo("PR-F01", "2026-12-03");
          delete A8["PR-F01|2026-12-01"]; delete A8["PR-F01|2026-11-30"];
          ok("ترقيم التقرير اليومي: يبدأ من 03 في 2026-12-01 ثم يستمر (04 في الغد)، ولا يتأثر بتقارير ما قبل تاريخ البدء", n1 === "03" && n2 === "04" && n3 === "04", n1 + "," + n2 + "," + n3); }
        { const w1 = AR._workLine("فحص واستلام عدد 97 مقص", "فحص المقصات واستلام 97 مقص"), w2 = AR._workLine("استلام 3 مراسلات", "بديل Claude"); ok("إزالة التكرار في السطر: لا يُكرَّر الموضوع بعد الشرطة، وتبقى الإضافة المفيدة", w1 === "فحص واستلام عدد 97 مقص" && w2 === "استلام 3 مراسلات — بديل Claude", w1 + " | " + w2); }
        { const f = AR._fmt("-إرجاع 19 شنطة.\n- إرجاع 19 شنطة\nاستكمال تعبئة الاستبيانات والتعهدات،\n\n- استكمال تعبئة الاستبيانات والتعهدات.-");
          ok("تنسيق السطور: شرطة في أول كل سطر ونقطة في آخره، وإسقاط السطر المكرر", f === "- إرجاع 19 شنطة.\n- استكمال تعبئة الاستبيانات والتعهدات.", JSON.stringify(f)); }
        { const sk = AR._fixedSkeleton(true), sk0 = AR._fixedSkeleton(false), skn = sk.map((r) => r[1]);
          ok("الصفوف الثابتة في تقرير الإنجاز اليومي: 6 صفوف، و8 حين يُطلب صفّا الاستبيانات والتوقيع", sk0.length === 6 && sk0[5][2] === "مسار" && sk.length === 8 && skn[0] === "تدريب مسار التجميل النسائي" && skn[1] === "تدريب مسار التسويق الرقمي" && skn[2] === "تدريب مسار التطريز والخياطة" && skn[3] === "تدريب مسار الحلاقة الرجالية" && skn[4] === "تدريب مسار صناعة الاكسسوارات" && sk[0][2] === "متدرب/ة" && sk[5][3] === "250" && sk[6][3] === "250" && sk[7][2] === "مسار" && sk[7][3] === "5", JSON.stringify(skn)); }
        { const og9 = App.ai.generate, oh9 = App.ai.hasKey; let req = ""; App.ai.hasKey = () => true; window.confirm = () => true;
          const sx = document.getElementById("ar-tpl"); sx.value = "PR-F01"; sx.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
          const fixedBefore = JSON.stringify(AR._state().tables.t1.slice(0, 6).map((r) => r.slice(1, 4)));
          App.ai.generate = async (o) => { req = o.request; o.onText(JSON.stringify({ fields: { "2:أبرز الإنجازات": "إعداد إعلان المعرض\nإعداد إعلان المعرض", "2:المعيقات والإجراء المتخذ": "", "2:مستهدفات اليوم التالي": "نشر الإعلان" }, tables: { t1: [["إعلان", "1", "1", "0"], ["محضر", "1", "1", "0"]] } })); return "end"; };
          document.getElementById("ar-notes").value = "إعداد إعلان المعرض\nكتابة محضر اجتماع الطاقم\nمتابعة سير التدريبات في المسارات التدريبية"; document.getElementById("ar-notes").dispatchEvent(new Event("input", { bubbles: true }));
          document.querySelector('[data-ar-act="ai-all"]').click(); for (let i = 0; i < 40 && !/تم/.test(document.getElementById("ar-ai-status").textContent); i++) await wait(100);
          const st = AR._state(), t1 = st.tables.t1;
          const keep = JSON.stringify(t1.slice(0, 6).map((r) => r.slice(1, 4))) === fixedBefore && t1.length === 8 && t1[6][1] === "إعداد إعلان المعرض" && t1[6][2] === "إعلان" && t1[6][3] === "1" && t1[7][2] === "محضر" && !t1.slice(6).some((r) => /متابعة سير التدريبات/.test(r[1]));
          const fmt = st.fields["2:أبرز الإنجازات"] === "- إعداد إعلان المعرض." && st.fields["2:مستهدفات اليوم التالي"] === "- نشر الإعلان.";
          App.ai.generate = og9; App.ai.hasKey = oh9;
          ok("توليد الذكاء في الإنجاز اليومي: تبقى الصفوف الثابتة الستة أولاً وتليها أنشطة ملاحظاتك (بلا ما يكرّر الثابت) بوحدتها وأرقامها، والفقرات بشرطة ونقطة وبلا تكرار، والطلب يشرح الوحدة والمستهدف والمنجز", keep && fmt && /الوحدة \| المستهدف \| المنجز \| الفرق/.test(req) && !/متابعة سير التدريبات/.test(req.split("المعاملات بالترتيب")[1] || ""), JSON.stringify(t1.map((r) => r.slice(1, 4))) + " | " + JSON.stringify(st.fields["2:أبرز الإنجازات"])); }
        ok("أرشيف التقارير: عمود اليوم يسبق التاريخ", [...document.querySelectorAll(".ar-arc thead th")].map((x) => x.textContent).slice(0, 2).join("|") === "اليوم|التاريخ" && /^(الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)$/.test((document.querySelector("#ar-arc-list tr td") || {}).textContent || ""), "day");
        { const tabs = () => [...document.querySelectorAll("#ar-arc-tabs .ar-tab")], total = document.querySelectorAll('#ar-arc-list [data-ar-act="arc-open"]').length;
          const pick = tabs().find((x) => x.dataset.id && +x.querySelector("b").textContent > 0), id = pick.dataset.id, n = +pick.querySelector("b").textContent; pick.click();
          const only = [...document.querySelectorAll('#ar-arc-list [data-ar-act="arc-open"]')].map((x) => x.dataset.k), sel = tabs().find((x) => x.getAttribute("aria-selected") === "true").dataset.id;
          tabs()[0].click();
          ok("أرشيف التقارير: تبويب لكل نوع بعدده، والضغط يعرض نوعه وحده، و«الكل» يعيد الجميع", tabs().length === AR.TPLS.length + 1 && sel === id && only.length === n && only.every((k) => k.startsWith(id + "|")) && document.querySelectorAll('#ar-arc-list [data-ar-act="arc-open"]').length === total, JSON.stringify([id, n, only.length, total])); }
        { const A = AR._archive(), k = "AR-F03|2030-11-01"; A[k] = { id: "AR-F03", date: "2030-11-01", savedAt: Date.now(), d: { head: { prep: "2030-12-02", month: "11 / 2030" }, fields: {}, tables: {} } };
          document.querySelector('#ar-arc-tabs [data-id="AR-F03"]').click();
          const tr = document.querySelector('#ar-arc-list [data-ar-act="arc-open"][data-k="' + k + '"]').closest("tr"), cells = [...tr.cells].map((x) => x.textContent);
          delete A[k]; document.querySelector('#ar-arc-tabs [data-id=""]').click();
          ok("أرشيف التقارير: الشهري يظهر بتاريخ إعداده ويومه مع ذكر شهره", cells[0] === "الاثنين" && cells[1] === "2030-12-02شهر 11/2030", cells.slice(0, 2).join("|")); }
        const qi = document.getElementById("ar-arc-q"); qi.value = "كلمة غير موجودة"; qi.dispatchEvent(new Event("input", { bubbles: true }));
        const none = !document.querySelector('#ar-arc-list [data-ar-act="arc-open"]'); qi.value = "انقطاع الكهرباء"; qi.dispatchEvent(new Event("input", { bubbles: true }));
        const some = !!document.querySelector('#ar-arc-list [data-ar-act="arc-open"]'); qi.value = ""; qi.dispatchEvent(new Event("input", { bubbles: true }));
        ok("تصفية الأرشيف بنص التقرير", none && some, "q");
        window.confirm = () => true; document.querySelector('#ar-arc-list [data-ar-act="arc-del"][data-k="' + k1 + '"]').click(); await wait(100);
        ok("حذف تقرير من الأرشيف", !AR._archive()[k1], "del");
          { const SA = App.staffAtt, H = AR._core.HDR(), A = AR._archive(), keepA = JSON.stringify(A), keepStaff = H.staff, keepDays = JSON.stringify(App.store.get().staffDays || []), oc = window.confirm; window.confirm = () => true;
            H.staff = "أحمد\nسعاد\nليلى";
            A["AR-F01|2031-03-02"] = { id: "AR-F01", date: "2031-03-02", savedAt: Date.now(), d: { head: {}, notes: "", fields: {}, tables: { t1: [["", "عمل", "إجراء", "منجز", ""]], t2: [["", "", "", "", ""]] } } };
            document.querySelector('.nav button[data-view="staffatt"]').click(); SA._date("2031-03-02"); await wait(100);
            const unrec = !!document.querySelector('.sa-day.sel[data-sa-day="2031-03-02"]') && document.querySelectorAll('.sa-day').length === 31 && SA.row("2031-03-02") === null;
            document.querySelector('[data-sa-n="1"][data-sa-s="غياب"]').click(); document.querySelector('[data-sa-n="2"][data-sa-s="إجازة"]').click();
            const rin = document.querySelector('[data-sa-r="2"]'); rin.value = "مرض"; rin.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
            const rw = SA.row("2031-03-02"), inArc = AR._archive()["AR-F01|2031-03-02"].d.tables.t2[0];
            ok("دوام الموظفين: التعليم يسجّل اليوم (3 عاملين، حاضر 1، غياب 1، إجازة 1، الأسماء والسبب) ويحدّث التقرير الإداري المحفوظ لليوم", unrec && rw.join("|") === ["3", "1", "1", "1", "سعاد (غياب بعذر)\nليلى (إجازة: مرض)"].join("|") && inArc.join("|") === rw.join("|") && /الغياب 1/.test(document.querySelector(".sa-sum").textContent.replace(/\s+/g, " ")) && /سعاد/.test(document.getElementById("sa-sum").textContent), JSON.stringify([unrec, rw, inArc]));
            AR._archive()["AR-F01|2031-03-03"] = { id: "AR-F01", date: "2031-03-03", savedAt: Date.now(), d: { head: {}, notes: "", fields: {}, approved: true, tables: { t1: [["", "عمل", "", "منجز", ""]], t2: [["9", "9", "", "", ""]] } } };
            SA._date("2031-03-03"); const rs = document.querySelector('[data-sa-n="0"][data-sa-s=""]'); rs.click(); await wait(100);
            const wk = AR._core.rangeOf("AR-F02", ["2031-03-01", "2031-03-06"]).out.fields["0:الموارد البشرية والدوام"];
            ok("دوام الموظفين: التقرير المعتمد لا يتغيّر، والأسبوعي يأخذ أيام الصفحة وأسماءها (متوسط 2 من 3، غياب 1، إجازة 1)", AR._archive()["AR-F01|2031-03-03"].d.tables.t2[0][0] === "9" && /خلال 2 يوم عمل: متوسط الحضور 2 من 3، مجموع الغياب 1، مجموع الإجازات 1/.test(wk) && !/سعاد|2031-03-02/.test(wk), wk);
            App.admDay.toggle(); App.admDay._load("2031-03-02"); const mm0 = App.admDay._model(); App.admDay.toggle();
            ok("دوام الموظفين: «تقرير اليوم» يقرأ الغائب والمجاز من الصفحة", mm0.leave["سعاد"] === "غياب" && mm0.leave["ليلى"] === "إجازة" && mm0.total === "3" && mm0.why["ليلى"] === "مرض" && mm0.reason === "", JSON.stringify(mm0.leave));
            { const cell = document.querySelector('.nav button[data-view="staffatt"]'); cell.click(); App.store.get().staffDays = [];
              const auto = SA.row("2026-12-02"), fri = SA.row("2026-12-04"), before = SA.row("2026-11-25"), fut = SA.row("2031-03-09");
              ok("الجمعة والسبت إجازة دائمة: لا يُحتسبان ولا يدخلان التقرير", SA.holiday("2026-12-04") && SA.holiday("2026-12-05") && SA.row("2026-12-05") === null && SA.days("2026-12-04", "2026-12-05").length === 0 && !SA.autoDays("2026-12-04", "2026-12-05").length, JSON.stringify([SA.row("2026-12-05")]));
              SA._date("2026-12-02"); const dflt = document.querySelectorAll('[data-sa-s=""][aria-pressed="true"]').length;
              document.querySelector('[data-sa-n="0"][data-sa-s="غياب"]').click(); const why = document.querySelector('[data-sa-r="0"]'); why.value = "سفر"; why.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
              const chip = document.querySelector('[data-sa-day="2026-12-02"] .sa-chip.abs');
              ok("التقويم: الحضور هو الافتراضي (الجمعة وما قبل كانون الأول والمستقبل بلا حساب)، والغياب يُختار بسببه ويظهر في خانة يومه", auto && auto.join("|") === "3|3|||" && fri === null && before === null && fut === null && dflt === 3 && !!chip && /أحمد/.test(chip.textContent) && /سفر/.test(chip.textContent) && SA.row("2026-12-02")[2] === "1", JSON.stringify([auto, fri, before, fut, dflt, chip && chip.textContent]));
              { const keep = JSON.parse(JSON.stringify((SA.get("2026-12-02") || {}).marks || {})); const pk = (i, k) => document.querySelector('[data-sa-n="' + i + '"][data-sa-p="' + k + '"]'); pk(0, 1).click(); pk(1, 2).click(); pk(2, 3).click(); await wait(100);
                const mk = ((SA.get("2026-12-02") || {}).marks) || {}, nm = SA.namesOf("2026-12-02"), pr = (i, k) => pk(i, k).getAttribute("aria-pressed") === "true";
                ok("حالات الدوام الجاهزة بضغطة: غياب بعذر / بدون عذر / إجازة مهارات حياتية / إجازة مرضية تظهر في التقرير", mk[nm[0]].s === "غياب" && mk[nm[0]].r === "غياب بدون عذر" && mk[nm[1]].s === "إجازة" && mk[nm[1]].r === "إجازة مهارات حياتية" && mk[nm[2]].r === "إجازة مرضية" && pr(0, 1) && pr(1, 2) && pr(2, 3) && /غياب بدون عذر/.test(SA.row("2026-12-02")[4]) && /إجازة مهارات حياتية/.test(SA.row("2026-12-02")[4]) && /إجازة مرضية/.test(SA.row("2026-12-02")[4]), JSON.stringify(mk)); SA.put("2026-12-02", keep, ""); SA._date("2026-12-02"); await wait(50); }
              { const H = AR._core.HDR(), keep = JSON.parse(JSON.stringify((SA.get("2026-12-02") || {}).marks || {}));
                document.querySelector("#sa-states > summary").click(); document.getElementById("sa-st-new").value = "مهمة رسمية"; document.querySelector("[data-st-add]").click(); await wait(100);
                const added = document.querySelector('[data-sa-n="1"][data-sa-p="5"]'); added.click(); await wait(100); const nm = SA.namesOf("2026-12-02")[1], got = SA.get("2026-12-02").marks[nm];
                const label = added.textContent; document.querySelector('[data-st-del="5"]').click(); await wait(100);
                ok("أزرار الحالات يحددها المستخدم: إضافة زر يظهر أمام كل موظف ويُسجَّل باسمه، وحذفه يزيله ويبقي المسجَّل", label === "مهمة رسمية" && got.s === "إجازة" && got.r === "مهمة رسمية" && !document.querySelector('[data-sa-p="5"]') && H.attStates.length === 5 && SA.get("2026-12-02").marks[nm].r === "مهمة رسمية", JSON.stringify([label, got, H.attStates.length]));
                delete H.attStates; SA.put("2026-12-02", keep, ""); SA._date("2026-12-02"); await wait(50); }
              document.querySelector('[data-sa-n="1"][data-sa-s="تأخير"]').click(); await wait(100);
              const lr = SA.row("2026-12-02"), lc = document.querySelector('[data-sa-day="2026-12-02"] .sa-chip.late'), mf = AR._core.rangeOf("AR-F02", ["2026-12-02", "2026-12-02"]);
              ok("التأخير: المتأخر يُحسب من الحاضرين ويُذكر باسمه، ويظهر في التقويم وملخص الشهر ومجموع الفترة", lr.slice(0, 4).join("|") === "3|2|1|" && /سعاد \(تأخير\)/.test(lr[4]) && /أحمد \(غياب: سفر\)/.test(lr[4]) && !!lc && SA.lateCount("2026-12-02", "2026-12-02") === 1 && /التأخير/.test(document.getElementById("sa-sum").textContent) && (!mf.out || /مجموع التأخير 1/.test(mf.out.fields["0:الموارد البشرية والدوام"] || "مجموع التأخير 1")), JSON.stringify([lr, SA.lateCount("2026-12-02", "2026-12-02")]));
              { SA.put("2026-12-02", { "أحمد": { s: "غياب", r: "غياب باذن" }, "سعاد": { s: "غياب", r: "بدون اذن" } }, "");
                const nt = SA.row("2026-12-02")[4].split(String.fromCharCode(10));
                document.querySelector('.nav button[data-view="admreports"]').click(); await wait(300); const sel = document.getElementById("ar-tpl"); sel.value = "AR-F01"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(900);
                const tb = [...document.querySelectorAll("#ar-preview table.arf-data")].find((x) => /إجمالي العاملين/.test(x.textContent)), cells = tb ? [...tb.querySelectorAll("tbody tr:first-child td")].slice(0, 4) : [];
                ok("ملاحظات الدوام: كل اسم وبجانبه سببه بين قوسين، وأرقام الدوام موسَّطة", nt.join("|") === "أحمد (غياب باذن)|سعاد (بدون اذن)" && cells.length === 4 && cells.every((c) => c.classList.contains("arf-c")), JSON.stringify([nt, cells.map((c) => c.className)]));
                document.querySelector('.nav button[data-view="staffatt"]').click(); SA._date("2026-12-02"); await wait(100); }
              { const tx = document.getElementById("sa-sum").textContent;
                ok("ملخص الشهر يكتب التاريخ صريحاً («يوم 2/12») فلا يُقرأ رقم اليوم عدداً للغيابات", /يوم 2\/12: غياب باذن/.test(tx) && /يوم 2\/12: غياب — بدون اذن/.test(tx), tx.slice(0, 200)); }
              const hb = document.getElementById("sa-holiday"); hb.checked = true; hb.dispatchEvent(new Event("change", { bubbles: true })); await wait(100);
              ok("التقويم: يوم العطلة لا يُحتسب", SA.row("2026-12-02") === null && !!document.querySelector('[data-sa-day="2026-12-02"] .sa-chip.hol') && !SA.autoDays("2026-12-01", "2026-12-03").includes("2026-12-02"), String(SA.row("2026-12-02"))); }
            H.staff = keepStaff; App.store.get().staffDays = JSON.parse(keepDays); window.confirm = oc;
            const A2 = AR._archive(); Object.keys(A2).forEach((k) => delete A2[k]); Object.assign(A2, JSON.parse(keepA));
            document.querySelector('.nav button[data-view="admreports"]').click(); await wait(250); }
          { const SA = App.staffAtt, H = AR._core.HDR(), st = App.store.get(), keep = { a: JSON.stringify(AR._archive()), staff: H.staff, days: JSON.stringify(st.staffDays || []), roster: st.roster, meta: st.rosterMeta, closed: H.closedItems, stage: H.rosterStage };
            const mk = (track, group, n) => Array.from({ length: n }, (x, i) => ({ id: track + group + i, values: { m: track, g: group, s: "الثالثة" } }));
            st.rosterMeta = { columns: [{ key: "m", label: "المسار_الحالي" }, { key: "g", label: "المجموعة_الحالية" }, { key: "s", label: "المرحلة" }] };
            st.roster = mk("التسويق الرقمي", "G1", 24).concat(mk("التسويق الرقمي", "G2", 26)); H.rosterStage = "";
            const g1 = AR._core.rosterTargets("2026-12-08"), g2 = AR._core.rosterTargets("2026-12-07");
            ok("مستهدف المسار من كشف الطلبة بحسب مجموعة اليوم (الثلاثاء المجموعة الأولى 24، والاثنين الثانية 26)", g1[0].n === 24 && g2[0].n === 26, JSON.stringify([g1, g2]));
            H.staff = "أحمد\nسعاد\nليلى"; H.closedItems = [];
            { const tp = AR.TPLS.find((x) => x.id === "PR-F01"), d = { rosterTargets: true, fields: { x: "حضور المتدربين في المسارات: 115 من 125 (غياب 6، بعذر 4)" }, tables: { t1: [["", "مسار", "متدرب/ة", "128", "115", ""]], t2: [["أفراد", "125", "115", ""]] } };
              const w = App.admCheck.check(tp, d).filter((x) => /أبرز|المستفيدون/.test(x));
              ok("مستهدف المسارات من الكشف (128) لا يُعدّ تناقضاً مع سطر «من 125» المعتمد", !w.length, w.join(" | ")); }
            const A = AR._archive(); Object.keys(A).forEach((k) => delete A[k]);
            const rep = (date, status) => { A["AR-F01|" + date] = { id: "AR-F01", date, savedAt: Date.now(), d: { head: {}, notes: "", fields: {}, tables: { t1: [["", "شراء البشاكير لمسار الحلاقة", "متابعة", status, ""]], t2: [["", "", "", "", ""]] } } }; };
            rep("2031-03-02", "قيد التنفيذ"); rep("2031-03-05", "قيد التنفيذ");
            const pd = App.admDay.pending("2031-03-05"), rd = App.admDay.ready("2031-03-05"), bad = rd.filter((x) => !x.ok).map((x) => x.label);
            ok("البنود المعلّقة: يُعرف عمر البند من أول ظهوره", pd.length === 1 && pd[0].age === 3, JSON.stringify(pd));
            { const g0 = AR._core.gatherEnd, why = (e) => { AR._core.gatherEnd = () => e; const x = App.admDay.ready("2031-03-05").find((y) => y.label === "حضور المسارات").why; AR._core.gatherEnd = g0; return x; };
              ok("سبب فشل جلب الحضور يبقى ظاهراً في الجاهزية لليوم نفسه فقط", /آخر محاولة: الإضافة غير متصلة/.test(why({ ok: false, dt: "2031-03-05", label: "ل", detail: "الإضافة غير متصلة" })) && !/آخر محاولة/.test(why({ ok: false, dt: "2031-03-04", label: "ل", detail: "س" }))); }
            ok("جاهزية التقرير: تذكر ما ينقصه (أرقام المسارات والطلبات) ولا تطالب بالاستبيانات ما لم تُطلب", ["حضور المسارات", "طلبات الدعم والقرارات"].every((x) => bad.includes(x)) && !bad.includes("الاستبيانات والتعهدات") && !bad.includes("التقرير الإداري"), bad.join("|"));
            document.querySelector('.nav button[data-view="admreports"]').click(); await wait(250); App.admDay.toggle(); App.admDay._load("2031-03-05"); await wait(100);
            const shown = !!document.getElementById("ar-ready") && /منذ 3 يوم/.test((document.querySelector(".ar-pend") || {}).textContent || "");
            const cb = document.querySelector('[data-day-act="close"]'); if (cb) cb.click(); await wait(100);
            ok("لوحة «تقرير اليوم» تعرض الجاهزية والمعلّقات، و«أُغلق» يزيل البند", shown && !App.admDay.pending("2031-03-05").length, String(shown));
            App.admDay.toggle();
            st.staffDays = []; H.absLimit = "2"; H.lateLimit = "";
            SA.put("2026-12-01", { "أحمد": { s: "غياب" } }, ""); SA.put("2026-12-02", { "أحمد": { s: "غياب" }, "سعاد": { s: "تأخير" } }, "");
            document.querySelector('.nav button[data-view="staffatt"]').click(); SA._date("2026-12-02"); await wait(100);
            const al = (document.getElementById("sa-alerts") || {}).textContent || "";
            ok("تنبيه الغياب المتكرر عند الحدّ المختار", /أحمد: 2 غياب/.test(al) && !/سعاد/.test(al) && document.querySelectorAll(".sa-warn").length === 1, al);
            const sh = SA.sheetRows("2026-12"), ah = sh.rows.find((x) => x.n === "أحمد"), sd = sh.rows.find((x) => x.n === "سعاد");
            let got = null; const od = App.ui.download; App.ui.download = (n, b) => { got = { n, size: b.size }; }; await SA.excel(); App.ui.download = od;
            ok("كشف دوام الشهر: رمز لكل يوم ومجاميع، ويُنزَّل Excel", sh.dates.length === 31 && ah.cells[0] === "غ" && ah.cells[3] === "ج" && ah.a === 2 && sd.l === 1 && got && /xlsx$/.test(got.n) && got.size > 3000, JSON.stringify([ah, got]));
            H.staff = keep.staff; H.closedItems = keep.closed; H.rosterStage = keep.stage; H.absLimit = ""; st.staffDays = JSON.parse(keep.days); st.roster = keep.roster; st.rosterMeta = keep.meta;
            Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, JSON.parse(keep.a));
            document.querySelector('.nav button[data-view="admreports"]').click(); await wait(250); }
        { const st = App.store.get(), keep = JSON.stringify([st.invLocs || [], st.invItems || [], st.invCounts || [], st.invMoves || []]);
          st.invLocs = [{ id: "lt", name: "الخياطة", type: "track" }];
          st.invItems = [{ id: "i1", loc: "lt", name: "مقص", cat: "tool", qty: 10, active: true }, { id: "i2", loc: "lt", name: "مكنة", cat: "machine", qty: 4, active: true }, { id: "i3", loc: "lt", name: "خيوط", cat: "material", qty: 20, inUse: 5, unit: "بكرة", active: true }];
          st.invCounts = []; st.invMoves = [];
          document.querySelector('.nav button[data-view="mycount"]').click(); await wait(150);
          const q = (s) => document.querySelector("#mc-body " + s), cards = document.querySelectorAll("#mc-body .mc-card").length;
          q('[data-id="i1"] [data-mc="same"]').click(); await wait(50);
          q('[data-id="i2"] [data-mc="diff"]').click(); const inp = q('[data-id="i2"] [data-mcval]'); inp.value = "3"; inp.dispatchEvent(new Event("change", { bubbles: true })); await wait(50);
          const use = q('[data-id="i3"] [data-mcval]'); use.value = "2"; use.dispatchEvent(new Event("change", { bubbles: true })); await wait(50);
          const bad = (q('[data-id="i2"] .pill.short') || {}).textContent || "";
          q('[data-mc="send"]').click(); await wait(100); document.querySelector('#inv-modal [data-act="ask-yes"]').click(); await wait(150);
          const c = st.invCounts[0] || {}, ses = c.done && Object.keys(c.done)[0];
          ok("جردي اليوم: المدرّب يعلّم «كامل» ويكتب الناقص والاستهلاك ثم يرسل، والنقص يبقى للمشرف", cards === 3 && ses && c[ses].i1 === 10 && c[ses].i2 === 3 && c.use.i3 === 2 && st.invItems[1].qty === 4 && st.invItems[2].inUse === 3 && /ناقص 1/.test(bad) && !!q(".mc-sent") && !q('[data-mc="send"]'), JSON.stringify([cards, c, bad]));
          const [l, i, cc, m] = JSON.parse(keep); st.invLocs = l; st.invItems = i; st.invCounts = cc; st.invMoves = m;
          document.querySelector('.nav button[data-view="admreports"]').click(); await wait(250); }
          { const SA = App.staffAtt, st = App.store.get(), A = AR._archive(), H = AR._core.HDR(), keep = JSON.stringify([A, st.invLocs || [], st.invItems || [], st.invCounts || []]);
            const tp = (id) => AR.TPLS.find((x) => x.id === id), per = (d) => App.admCheck.check(tp("AR-F03"), d).filter((x) => /^الفترة/.test(x));
            const bad = per({ head: { month: "12 / 2026", prep: "2026-12-02" }, tables: {}, fields: {} }), st2 = per({ head: { month: "11 / 2026", prep: "2026-12-02" }, tables: {}, fields: {}, stat: { from: "2026-12-01", to: "2026-12-31", txt: { intro1: "من 01-12-2026" }, tr: [], health: [], marital: [], income: [], region: [] } }), good = per({ head: { month: "11 / 2026", prep: "2026-12-02" }, tables: {}, fields: {} });
            ok("فحص الفترة: شهر لم ينتهِ، وتحليل إحصائي من شهر آخر، يُنبَّه عليهما", bad.length === 1 && st2.length === 2 && !good.length, JSON.stringify([bad, st2, good]));
            const low = (n) => App.admCheck.check(tp("PR-F01"), { tables: { t1: [], t2: [["أفراد", "125", n, ""]] }, fields: {} }).filter((x) => /أقل من 70%/.test(x)).length;
            ok("تنبيه الحضور المنخفض (30 من 125) ولا تنبيه لـ115", low("30") === 1 && low("115") === 0, "");
            const doc = { fields: { a: "- حضور المتدربين في المسارات: 116 من 125 (غياب 9).\nسطر" } }; AR._core.setExcused(doc, "3"); const e1 = doc.fields.a; AR._core.setExcused(doc, "0");
            ok("الغياب بعذر: «(غياب 6، بعذر 3)» ويعود «(غياب 9)» عند تصفيره", e1.includes("(غياب 6، بعذر 3)") && doc.fields.a.includes("(غياب 9)"), e1);
            st.invLocs = [{ id: "a", name: "الخياطة", type: "track" }, { id: "b", name: "الحلاقة", type: "track" }];
            st.invItems = [{ id: "x", loc: "a", name: "مقص", cat: "tool", qty: 10, active: true }, { id: "y", loc: "b", name: "ماكينة", cat: "machine", qty: 2, active: true }];
            st.invCounts = [{ id: "2031-04-02|a", date: "2031-04-02", loc: "a", m: { x: 8 }, e: {}, x: { m: { x: 10 }, e: {} }, n: {}, done: { m: 1 }, use: {} }];
            const sm = App.inventory.daySummary("2031-04-02"), rd = App.admDay.ready("2031-04-02").find((x) => x.label === "جرد المسارات");
            document.querySelector('.nav button[data-view="admreports"]').click(); await wait(250); App.admDay.toggle(); App.admDay._load("2031-04-02"); const mm = App.admDay._model(); mm.works = [{ work: "متابعة التدريب", action: "", status: "منجز", follow: "" }]; mm.gather = false; mm.dl = false; mm.excused = "";
            document.querySelector('#ar-day [data-day-act="build"]').click(); await wait(500);
            const rep = A["AR-F01|2031-04-02"], bl = rep ? JSON.stringify(rep.d.fields) : "";
            ok("الجرد في تقرير اليوم: النقص في المعيقات والطلبات، والمسار الذي لم يرسل يظهر في الجاهزية", sm.missing.join() === "الحلاقة" && rd && !rd.ok && /نقص في جرد الخياطة: مقص \(2\)/.test(bl) && /تعويض النقص في جرد الخياطة/.test(bl), JSON.stringify([sm, bl.slice(0, 200)]));
            App.admDay.toggle();
            Object.keys(A).forEach((k) => delete A[k]);
            A["AR-F01|2031-04-01"] = { id: "AR-F01", date: "2031-04-01", savedAt: 1, d: { approved: true, head: {}, fields: {}, tables: {} } };
            const lt = AR._core.lateList("2031-04-03"), has = (id, dt) => lt.some((x) => x.id === id && x.date === dt);
            ok("التقارير المتأخرة: يوم بلا تقرير يظهر، والمعتمد لا يظهر", has("PR-F01", "2031-04-01") && !has("AR-F01", "2031-04-01") && has("AR-F01", "2031-04-02") && !has("AR-F01", "2031-04-03"), JSON.stringify(lt.slice(0, 6)));
            document.querySelector('.nav button[data-view="dashboard"]').click(); await wait(250);
            { const y = new Date(); do y.setDate(y.getDate() - 1); while (y.getDay() === 5 || y.getDay() === 6); const yd = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
              Object.keys(A).forEach((k) => delete A[k]); A["AR-F01|" + yd] = { id: "AR-F01", date: yd, savedAt: 1, d: { approved: false, head: { day: yd }, fields: {}, tables: {} } };
              App.admReports.lateCard(); const b = document.querySelector('#dash-late [data-late="AR-F01|' + yd + '"]'); if (b) b.click(); await wait(400);
              { const SA = App.staffAtt, r0 = JSON.stringify(SA.get(yd) || null), n0 = AR._core.lateList().filter((x) => x.from === yd).length; AR.lateCard("view-admreports"); const o = document.querySelector('#ar-late [data-off="' + yd + '"]'), wk = [...document.querySelectorAll("#ar-late li")].some((li) => /أسبوع|شهر/.test(li.textContent) && li.querySelector("[data-off]")); if (o) o.click(); const G = () => document.getElementById("ar-offdlg"), d0 = !!G() && G().open; G().querySelector("[data-x]").click(); await wait(50); const no = !SA.holiday(yd) && !G(); o.click(); G().querySelector('[data-why="أحوال جوية"]').click(); G().querySelector('[value="ok"]').click(); await wait(100);
                const w1 = (SA.get(yd) || {}).why; SA.put(yd, {}, "", true); const w2 = (SA.get(yd) || {}).why; AR.askOff(yd); const pre = G().querySelector("#ar-off-why").value; G().querySelector("#ar-off-why").value = "عطلة <b>رسمية</b>"; G().querySelector('[value="ok"]').click(); await wait(100); const w3 = (SA.get(yd) || {}).why;
                ok("يوم إجازة: يُسأل عن السبب، و«رجوع» لا يسجّل، والسبب يُحفظ ويُعدَّل", d0 && no && w1 === "أحوال جوية" && w2 === w1 && pre === w1 && w3 === "عطلة <b>رسمية</b>", JSON.stringify([d0, no, w1, w2, pre, w3]));
                const gone = !AR._core.lateList().some((x) => x.from === yd), kept = !!A["AR-F01|" + yd], hol = SA.holiday(yd); App.admDay._load(yd); const dayT = (document.getElementById("ar-ready") || {}).textContent || "", un = document.querySelector('#ar-board [data-ar-act="day-off"][data-d="' + yd + '"]:not([data-on])');
                const inMonth = yd.slice(0, 7) === App.ui.todayISO().slice(0, 7), mi = document.getElementById("ar-board-month"); mi.value = yd.slice(0, 7); mi.dispatchEvent(new Event("change", { bubbles: true })); const tr = document.querySelector('#ar-board [data-ar-act="day-off"][data-d="' + yd + '"]').closest("tr"); ok("يوم إجازة: لا تظهر مسودته في حالة التقارير", !tr.querySelector(".ar-st") && tr.textContent.split("إجازة: عطلة").length === 3, tr.textContent); mi.value = App.ui.todayISO().slice(0, 7); document.getElementById("ar-board-month").value = App.ui.todayISO().slice(0, 7); document.getElementById("ar-board-month").dispatchEvent(new Event("change", { bubbles: true })); if (inMonth) { document.querySelector('#ar-board [data-ar-act="day-off"][data-d="' + yd + '"]').click(); } else document.querySelector('#ar-ready [data-day-act="off"][data-i="0"]').click(); await wait(100); const back = AR._core.lateList().filter((x) => x.from === yd).length, r1 = JSON.stringify(SA.get(yd) || null);
                ok("يوم إجازة: يخرج من المتأخرات دون حذف المسودة، ويُلغى فيعود كما كان، ولا يُعرض للأسبوعي والشهري", n0 === 2 && !!o && gone && kept && hol && /يوم إجازة ولا يحتاج تقريراً — السبب: عطلة <b>رسمية/.test(dayT) && (!inMonth || !!un) && back === 2 && !SA.holiday(yd) && (r0 !== "null" || r1 === "null") && !wk, JSON.stringify([yd, n0, !!o, gone, kept, hol, dayT.slice(0, 80), !!un, back, r0, r1, wk])); }
              ok("بطاقة «تقارير متأخرة» في اللوحة، و«افتح» ينقل إلى التقرير نفسه", !!b && document.getElementById("view-admreports").classList.contains("active") && AR._state().head.day === yd, yd + " " + !!b); }
            const [a0, l, i, cc] = JSON.parse(keep); st.invLocs = l; st.invItems = i; st.invCounts = cc; Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, a0);
            document.querySelector('.nav button[data-view="admreports"]').click(); await wait(250); }
          { const A = AR._archive(), st = App.store.get(), keep = JSON.stringify([A, st.invLocs || [], st.invItems || [], st.invCounts || []]), oh = App.cloud.history, oc = window.confirm, od = App.ui.download; window.confirm = () => true;
            const rep = (txt, at) => ({ id: "AR-F01", date: "2031-05-04", savedAt: at, d: { head: { day: "2031-05-04" }, fields: { "2:المعيقات / المستجدات": txt }, tables: { t1: [["", txt, "", "منجز", ""]] } } });
            Object.keys(A).forEach((k) => delete A[k]); A["AR-F01|2031-05-04"] = rep("النص الخاطئ", Date.now());
            const gone = { id: "PR-F01", date: "2031-05-03", savedAt: 5, d: { head: { day: "2031-05-03" }, fields: {}, tables: {} } };
            App.cloud.history = async () => [{ id: 9, col: "settings", rec_id: "admArchive", who: "أنا", before: { value: { "AR-F01|2031-05-04": rep("النص الصحيح", 1000), "PR-F01|2031-05-03": gone } } }];
            document.querySelector('.nav button[data-view="admreports"]').click(); await wait(300);
            document.querySelector('#ar-arc-list [data-ar-hist="AR-F01|2031-05-04"]').click(); await wait(150);
            const shown = (document.getElementById("ar-hist") || {}).textContent || ""; document.querySelector('#ar-hist [data-h="restore"]').click(); await wait(200);
            ok("استرجاع نسخة سابقة: تظهر من سجل التعديلات وتعود إلى الأرشيف", /النص الصحيح/.test(shown) && A["AR-F01|2031-05-04"].d.fields["2:المعيقات / المستجدات"] === "النص الصحيح", shown.slice(0, 80));
            await App.admHistory.open(""); await wait(100); const del = document.getElementById("ar-hist").textContent; document.querySelector('#ar-hist [data-h="restore"]').click(); await wait(200);
            ok("استرجاع تقرير محذوف", /2031-05-03/.test(del) && !!A["PR-F01|2031-05-03"], del.slice(0, 80));
            st.invLocs = [{ id: "a", name: "الخياطة", type: "track" }]; st.invItems = [{ id: "x", loc: "a", name: "مقص", cat: "tool", qty: 1, active: true }]; st.invCounts = [];
            const msg = App.inventory.reminderText("2031-05-04");
            ok("تذكير المدرّبين: الرسالة تسمّي المسار الذي لم يرسل ومعها رابط «جردي اليوم»", msg.includes("• الخياطة") && msg.includes("#mycount"), msg);
            A["AR-F03|2031-04-01"] = { id: "AR-F03", date: "2031-04-01", savedAt: 1, d: { approved: true, head: { month: "4 / 2031" }, fields: {}, tables: {} } };
            let got = null; App.ui.download = (n, b) => { got = { n, size: b.size }; }; App.admDay.toggle(); App.admDay._load("2031-05-04"); await wait(100);
            document.querySelector('#ar-day [data-day-act="zip-close"]').click(); for (let i = 0; i < 60 && !got; i++) await wait(200);
            ok("إقفال الشهر: أول الشهر يقصد السابق، والحزمة تُنزَّل", App.admDay.closingMonth("2031-05-04") === "2031-04" && App.admDay.closingMonth("2031-05-28") === "2031-05" && got && /2031-04/.test(got.n) && got.size > 1000, JSON.stringify(got));
            App.admDay.toggle(); App.cloud.history = oh; window.confirm = oc; App.ui.download = od;
            const [a0, l, i, cc] = JSON.parse(keep); st.invLocs = l; st.invItems = i; st.invCounts = cc; Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, a0); document.getElementById("ar-hist").hidden = true; }
          { const A = AR._archive(), keep = JSON.stringify(A), oc = window.confirm; window.confirm = () => true;
            document.querySelector('.nav button[data-view="admreports"]').click(); await wait(300);
            const v = document.getElementById("view-admreports"), vis = (s) => { const e = v.querySelector(s); return !!e && getComputedStyle(e).display !== "none"; };
            App.admTabs.go("today"); await wait(100); const t1 = vis("#ar-day") && !vis(".letters-layout") && !vis("#ar-archive");
            App.admTabs.go("archive"); await wait(100); const t3 = !vis("#ar-day") && !vis(".letters-layout") && vis("#ar-archive");
            App.admTabs.go("edit"); await wait(150); const t2 = vis(".letters-layout") && !vis("#ar-day") && !vis("#ar-archive") && document.querySelectorAll("#ar-preview .lh-page").length > 0;
            ok("تبويبات الصفحة: اليوم، التحرير، الأرشيف؛ كلٌّ يعرض ما يخصه", t1 && t2 && t3 && document.querySelectorAll("#ar-tabs-nav button").length === 3, JSON.stringify([t1, t2, t3]));
            const mk = (id, date, fields) => { A[id + "|" + date] = { id, date, savedAt: 1, d: { head: { day: date }, fields, tables: { t1: [["", "عمل", "", "منجز", ""]], t2: [] } } }; };
            mk("AR-F01", "2031-06-02", {}); mk("PR-F01", "2031-06-02", {});
            App.admTabs.go("today"); App.admDay._load("2031-06-02"); await wait(100);
            const fx = document.querySelector('#ar-day [data-fix="طلبات الدعم والقرارات"]'); if (fx) fx.click(); await wait(300);
            ok("إصلاح بضغطة: «اكتبها» تفتح تقرير اليوم في التحرير على حقل الطلبات", !!fx && App.admTabs.current() === "edit" && AR._state().head.day === "2031-06-02" && /طلبات/.test((document.activeElement.closest("label") || document.activeElement).textContent + (document.activeElement.dataset.arF || "")), document.activeElement.tagName + " " + (document.activeElement.dataset.arF || ""));
            App.admTabs.go("today"); App.admDay._load("2031-06-02"); await wait(100); document.querySelector("#ar-day [data-both-open]").click(); await wait(300);
            const both = document.querySelectorAll("#ar-both [data-pv] .lh-page").length; document.querySelector('#ar-both [data-both="approve"]').click(); await wait(200);
            ok("معاينة التقريرين معاً واعتمادهما بضغطة", both >= 2 && A["AR-F01|2031-06-02"].d.approved && A["PR-F01|2031-06-02"].d.approved && document.getElementById("ar-both").hidden, String(both));
            window.confirm = oc; Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, JSON.parse(keep)); App.admTabs.go("edit"); await wait(200); }
          { const A = AR._archive(), H = AR._core.HDR(), st = App.store.get(), keep = JSON.stringify([A, st.invLocs || [], st.invItems || [], st.invCounts || [], st.staffDays || []]), ks = H.staff, kt = H.trackOrder, today = App.ui.todayISO();
            H.staff = "أحمد علي\nسعاد حسن"; H.trackOrder = "مسار الخياطة\nمسار الحلاقة"; st.invLocs = [{ id: "a", name: "الخياطة", type: "track" }]; st.invItems = [{ id: "x", loc: "a", name: "مقص", cat: "tool", qty: 1, active: true }]; st.invCounts = []; st.staffDays = [];
            const friday = [5, 6].includes(new Date(today + "T12:00:00").getDay());   /* الجمعة والسبت عطلة دائمة */ App.staffAtt.put(today, { "سعاد حسن": { s: "غياب", r: "مرض" } }, "");
            A["PR-F01|2026-12-01"] = { id: "PR-F01", date: "2026-12-01", savedAt: Date.now(), d: { head: {}, fields: {}, tables: { t1: [["", "تدريب مسار الخياطة", "متدرب/ة", "26", "10", ""]] } } };
            App.office.setView("hq");
            document.querySelector('.nav button[data-view="office"]').click(); await wait(250);
            const its = App.office._items(), svg = document.querySelector("#of-body svg"), tx = svg.textContent;
            ok("مكتب المركز: مكتب لكل مسار وعامل ولك، بحالتهم من البيانات", its.length === 5 && its[0].status === "لم يرسل الجرد" && its[0].low && /حضور 10\/26/.test(its[0].sub) && its[1].status === "بلا أصناف جرد" && (friday || its[3].status === "غائب") && its[4].kind === "boss" && new Set([...svg.querySelectorAll(".of-desk")].map((e) => e.dataset.of)).size === 5 && /مكتبك/.test(tx), JSON.stringify(its.map((x) => [x.title, x.status, x.sub])));
            svg.querySelector('.of-desk[data-of="2"]').dispatchEvent(new MouseEvent("click", { bubbles: true })); await wait(250);
            const toStaff = document.getElementById("view-staffatt").classList.contains("active");
            document.querySelector('.nav button[data-view="office"]').click(); await wait(200); document.querySelector('#of-body .of-desk[data-of="4"]').dispatchEvent(new MouseEvent("click", { bubbles: true })); await wait(300);
            ok("مكتب المركز: الضغط على عامل يفتح الدوام، وعلى مكتبك يفتح «اليوم»", toStaff && document.getElementById("view-admreports").classList.contains("active") && App.admTabs.current() === "today", String(toStaff));
            { const kt0 = st.tracks, kp = H.officePeople; delete H.officePeople; st.tracks = [{ id: "q", name: "مسار الخياطة", trainer1: "أحمد علي محمود", trainer2: "" }];
              document.querySelector('.nav button[data-view="office"]').click(); await wait(200);
              const p1 = App.office._items(), seat = !!document.querySelector('#of-body [data-seat="2"]');
              ok("مكتب المركز: مدرّب المسار يقف أمام سبورته، والإداري على مكتب", p1[2].place === "الخياطة" && !seat && p1[3].place === "" && (friday || !!document.querySelector("#of-body .of-point")), JSON.stringify([p1[2].place, seat, p1[3].place]));
              document.querySelector('#of-body [data-of-look="0"]').click(); await wait(100);
              const sel = document.querySelector('#of-body [data-of-place="0"]'); sel.value = "admin"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(150);
              ok("مكتب المركز: تغيير شكل الشخص ومكانه يُحفظ", H.officePeople["أحمد علي"].look === "m" && H.officePeople["أحمد علي"].place === "admin" && App.office._items()[2].place === "" && (friday || !!document.querySelector('#of-body [data-seat="2"]')), JSON.stringify(H.officePeople));
              const sk = document.querySelector('#of-body [data-of-place="0"]'); sk.value = "@kitchen"; sk.dispatchEvent(new Event("change", { bubbles: true })); await wait(150);
              ok("مكتب المركز: عاملو الضيافة يقفون في المطبخ لا على مكتب", App.office._items()[2].place === "@kitchen" && !document.querySelector('#of-body [data-seat="2"]') && /في المطبخ/.test(document.querySelector('#of-body [data-oz="kitchen"]').textContent), JSON.stringify(App.office._items()[2].place));
              H.officePeople["أحمد علي"].place = "@boss"; H.officePeople["سعاد حسن"] = { place: "@studio" }; document.querySelector('.nav button[data-view="office"]').click(); await wait(200);
              ok("مكتب المركز: المدير في مكتبه والمصوّر في الاستوديو", App.office._items().length === 4 && App.office._items()[3].kind === "boss" && App.office._items()[3].title === "أحمد علي" && !!document.querySelector('#of-body [data-oz="studio"]') && /المصوّر/.test(document.querySelector('#of-body [data-oz="studio"]').textContent), JSON.stringify(App.office._items().map((x) => x.title)));
              st.tracks = kt0; H.officePeople = kp; }
            const ou = App.cloud.user, or = App.cloud.ready; App.cloud.ready = () => true; App.cloud.user = () => ({ name: "مدرّب", admin: false, views: [] }); const no = App.profile.canView("office"); App.cloud.user = ou; App.cloud.ready = or;
            ok("مكتب المركز للمدير وحده", no === false, String(no));
            { App.office.setView("3d"); document.querySelector('.nav button[data-view="office"]').click(); await wait(1500); for (let i = 0; i < 60 && !(App.office3d._world() && document.querySelectorAll("#of-body .of3-tags .of3-name").length === App.office._items().length); i++) await wait(250);
              const W3 = App.office3d._world(), n3 = document.querySelectorAll("#of-body .of3-tags .of3-name").length, who = App.office._items().findIndex((x) => x.kind === "boss");
              const tg = document.querySelector('#of-body [data-of3-person="' + who + '"]'); if (tg) tg.click(); await wait(300); const cd = document.querySelector("#of-body .of3-card");
              ok("مكتب المركز ثلاثي الأبعاد: مشهد بأسماء العاملين والمسارات، وأزرار الغرف، وبطاقة عند الضغط", !!W3 && !!document.querySelector("#of-body .of3 canvas") && n3 === App.office._items().length && document.querySelectorAll("#of-body [data-of3-go]").length >= 8 && cd && !cd.hidden && /افتح تقرير اليوم/.test(cd.textContent), JSON.stringify([!!W3, n3, App.office._items().length, App.office._view()]));
              { const H3 = AR._core.HDR(), kp3 = H3.officePeople; H3.officePeople = JSON.parse(JSON.stringify(kp3 || {}));
                const cv = document.createElement("canvas"); cv.width = 600; cv.height = 800; cv.getContext("2d").fillRect(100, 100, 300, 300); const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg"));
                await App.office.addPhotos([new File([blob], "IMG_1.jpg", { type: "image/jpeg" })]); await wait(100);
                const sel = document.querySelector('#of-body [data-of-photo="0"]'), nm = sel && sel.options[1].value, auto = sel && sel.value;
                if (sel) { sel.value = nm; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(100); document.querySelector('#of-body [data-of-act="photos-save"]').click(); await wait(600); }
                const saved = ((H3.officePeople[nm] || {}).photo || "");
                await App.office.addPhotos([new File([blob], "سعاد_حسن (1).jpg", { type: "image/jpeg" })]); await wait(200);
                ok("صور العاملين: ما كان اسم ملفه اسم عامل يُحفظ له مباشرة", /^data:image/.test((H3.officePeople["سعاد حسن"] || {}).photo || ""), JSON.stringify(Object.keys(H3.officePeople)));
                ok("صور العاملين: ترفعها وتختار الاسم (لا تخمين من الوجه) فتُقص وتصير وجه الشخصية", auto === "" && /^data:image\/jpeg/.test(saved) && saved.length < 20000 && App.office._items().some((x) => x.photo === saved) && !!document.querySelector("#of-body .of-face"), JSON.stringify([auto, nm, saved.length]));
                H3.officePeople = kp3; }
              App.office.setView("hq"); }
            H.staff = ks; H.trackOrder = kt; const [a0, l, i, cc, sd] = JSON.parse(keep); st.invLocs = l; st.invItems = i; st.invCounts = cc; st.staffDays = sd; Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, a0); App.admTabs.go("edit"); await wait(150); }
          { const H = AR._core.HDR(), kf = H.blockerFixed, og = App.ai.generate, oh = App.ai.hasKey; App.ai.hasKey = () => true;
            H.blockerFixed = "• عدم توفير بدل مواصلات للمتدربين قد انعكس سلباً على التزامهم الكامل بالدوام، إذ تحدّ تكلفة التنقل من قدرة بعضهم على الحضور بانتظام.";
            App.ai.generate = async (o) => { o.onText(JSON.stringify({ works: [], block: ["تأثر انتظام العملية التدريبية نتيجة منخفض جوي عميق، مما أدى إلى تغيب عدد من المتدربين.", "عدم توفر بدل مواصلات للمتدربين والمتدربات أسهم في تراجع مستوى الالتزام والانتظام لدى بعضهم وتحدّ من قدرتهم على الحضور بانتظام."] })); };
            let j = null, err = ""; try { j = await AR._core.splitNotes("مطر ولا مواصلات", { names: [], carried: [], date: "2031-07-01" }); } catch (e) { err = e.message; }
            ok("لا تتكرر الجملة الثابتة بصياغة أخرى مما يولّده الذكاء، ويبقى غيرها", !!j && /منخفض جوي/.test(j.block) && !/عدم توفر بدل مواصلات/.test(j.block), err || (j && j.block));
            H.blockerFixed = kf; App.ai.generate = og; App.ai.hasKey = oh; }
          { const C = App.admCheck, tp = AR.TPLS.find((x) => x.id === "PR-F01"), row = (n, a, b, note) => ["", n, "متدرب/ة", a, b, note];
            const bad = C.check(tp, { tables: { t1: [row("تدريب مسار أ", "26", "19", "الغياب: 7"), row("تدريب مسار ب", "25", "23", "الغياب: 1"), row("استبيانات", "250", "242", "المتبقي: 16"), row("حقائب", "100", "98", "نقص عدد 2 حقيبة")], t2: [["أفراد", "50", "42", ""]] }, fields: { x: "- حضور المتدربين: 42 من 50 (غياب 5، بعذر 4)." } });
            ok("فحص الأرقام: المتبقي والغياب ومجموع المستهدف المتناقضة تُذكر، والصحيحة لا", bad.length === 4 && bad.some((x) => /المتبقي المكتوب 16/.test(x)) && bad.some((x) => /العدد المستهدف 50.*51/.test(x)) && !bad.some((x) => /حقائب/.test(x)), JSON.stringify(bad));
            const reg = C.check(tp, { tables: { t1: [row("استبيانات", "250", "241", "المتبقي: 15 من 256 مسجَّلاً"), row("استبيانات", "250", "241", "المتبقي: 9 من 256 مسجَّلاً")], t2: [] }, fields: {} });
            ok("فحص الأرقام: «المتبقي من المسجّلين» يُحسب من عددهم لا من المستهدف، والخطأ فيه يُذكر", reg.length === 1 && /المتبقي المكتوب 9، والمسجَّلون − المنجز = 256 − 241 = 15/.test(reg[0]), JSON.stringify(reg));
            const A = AR._archive(), keep = JSON.stringify(A), oc = window.confirm; let asked = ""; window.confirm = (m) => { asked = m; return true; };
            AR._startAt("AR-F01", "2026-11-17"); await wait(250);
            const st = AR._state(); st.tables.t1[0] = ["", "عمل للرفع", "إجراء", "منجز", ""]; st.tables.t2[0] = ["20", "18", "", "2", "سبب"]; st.fields["2:المعيقات / المستجدات"] = "- معيق للرفع.";
            const blob = await AR.fillDocx(), p = await C.parseDocx(await blob.arrayBuffer(), AR.TPLS);
            ok("قراءة ملف Word المصدَّر تعيد النموذج وتاريخه وصفوفه وحقوله", p.id === "AR-F01" && p.head.day === "2026-11-17" && p.tables.t1.length === 1 && p.tables.t1[0][1] === "عمل للرفع" && p.tables.t2[0][1] === "18" && /معيق للرفع/.test(p.fields["2:المعيقات / المستجدات"]), JSON.stringify(p).slice(0, 400));
            st.tables.t1[0][3] = "قيد التنفيذ"; document.querySelector('[data-ar-c="t1|0|1"]').dispatchEvent(new Event("input", { bubbles: true })); await wait(1800);
            const done = await AR._upload(new File([blob], "x.docx")); await wait(300);
            const e = A["AR-F01|2026-11-17"];
            ok("رفع التقرير الصحيح: يعرض الفروق ثم يحفظه كما في الملف معتمداً", done && /الحالة: قيد التنفيذ ← منجز/.test(asked) && e && e.d.approved === true && e.d.tables.t1[0][3] === "منجز" && AR._state().tables.t1[0][3] === "منجز", asked.slice(0, 200) + JSON.stringify(e && e.d.tables.t1));
            { const tp0 = AR.TPLS.find((x) => x.id === "AR-F01"), L = (AR._core.HDR().lessons || {})["AR-F01"] || [], tx = AR._core.lessonsText(tp0);
              ok("رفع التقرير المصحَّح يحفظ الفروق درساً ويُرسَل إلى الذكاء في التوليد التالي", L.length === 1 && L[0].date === "2026-11-17" && L[0].ch.some((x) => /قيد التنفيذ ← منجز/.test(x)) && /لا تكرر هذه الأخطاء/.test(tx) && /قيد التنفيذ ← منجز/.test(tx), JSON.stringify(L).slice(0, 160)); delete AR._core.HDR().lessons; }
            { const pr = A["PR-F01|2026-11-17"], made = !!pr && /عمل للرفع/.test(pr.d.fields["2:أبرز الإنجازات"]) && /معيق للرفع/.test(pr.d.fields["2:المعيقات والإجراء المتخذ"]);
              ok("رفع الإداري المصحَّح يُنشئ/يعدّل تقرير الإنجاز لليوم نفسه من إنجازاته ومعيقاته", made && /يُعدَّل تقرير الإنجاز/.test(asked), JSON.stringify(pr && pr.d.fields));
              const att = "- حضور المتدربين في المسارات: 20 من 125 (غياب 30).";
              pr.d.fields["2:أبرز الإنجازات"] = att + String.fromCharCode(10) + "- نص قديم."; pr.d.tables.t1[0][4] = "19"; pr.d.approved = true; pr.d.fields["2:المعيقات والإجراء المتخذ"] = "قديم";
              const keepC = window.confirm; window.confirm = (m) => !/معتمد. أعدّله/.test(m);
              await AR._upload(new File([blob], "x.docx")); await wait(300);
              const untouched = A["PR-F01|2026-11-17"].d.approved === true && /قديم/.test(A["PR-F01|2026-11-17"].d.fields["2:المعيقات والإجراء المتخذ"]);
              window.confirm = () => true; await AR._upload(new File([blob], "x.docx")); await wait(300);
              const p2 = A["PR-F01|2026-11-17"].d, hl = p2.fields["2:أبرز الإنجازات"].split(String.fromCharCode(10));
              window.confirm = keepC;
              ok("الإنجاز المعتمد لا يتغيّر إلا بموافقتك، وعند تعديله يبقى سطر الحضور أولاً وأرقام الجدول كما هي", untouched && hl[0] === att && /عمل للرفع/.test(hl.join()) && !/نص قديم/.test(hl.join()) && p2.tables.t1[0][4] === "19" && /معيق للرفع/.test(p2.fields["2:المعيقات والإجراء المتخذ"]) && A["AR-F01|2026-11-17"].d.approved === true, JSON.stringify([untouched, hl, p2.tables.t1[0]]));
              delete AR._core.HDR().lessons; }
            const board = document.getElementById("ar-board"), bm = document.getElementById("ar-board-month"); bm.value = "2026-11"; bm.dispatchEvent(new Event("change", { bubbles: true }));
            const okCell = board.querySelector('.ar-st.ok[data-k="AR-F01|2026-11-17"]');
            document.getElementById("ar-approve").click(); await wait(200);
            ok("لوحة الحالة تميّز المعتمد، وإلغاء الاعتماد يعيده مسودة", !!okCell && !!board.querySelector('.ar-st.draft[data-k="AR-F01|2026-11-17"]') && !!board.querySelector('.ar-st.none'), board.textContent.slice(0, 200));
            window.confirm = oc; Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, JSON.parse(keep));
            const tp2 = document.getElementById("ar-tpl"); tp2.value = "PR-F01"; tp2.dispatchEvent(new Event("change", { bubbles: true })); await wait(250); }
          { const sd = App.store.get(), kr = JSON.stringify(sd.roster || []), km = JSON.stringify(sd.rosterMeta || null), ka = JSON.stringify(AR._core.ARCH());
            const yn = (key, label) => ({ key, label, type: "select", options: ["تم", "لم يتم"], doneValue: "تم" });
            sd.rosterMeta = { columns: [{ key: "اسم", label: "اسم الطالب", type: "text" }, { key: "المرحلة", label: "المرحلة", type: "stage" }, yn("ph", "تعهد التصوير"), yn("li", "تعهد اخلاء المسؤولية")], keyColumn: "اسم", name: "", importedAt: "", lastImport: null };
            const R = (n, st, a, b) => ({ id: "t" + n, values: { "اسم": "ط" + n, "المرحلة": st, ph: a ? "تم" : "لم يتم", li: b ? "تم" : "لم يتم" } });
            sd.roster = [R(1, "المرحلة الثانية", 1, 1), R(2, "المرحلة الثالثة", 1, 1), R(3, "المرحلة الثالثة", 1, 0), R(4, "المرحلة الثالثة", 0, 0)];
            const st = App.roster.signStats(""), st2 = App.roster.signStats("المرحلة الثانية");
            ok("إحصاء التعهدين من كشف الطلبة حسب المرحلة (الأحدث افتراضياً)", st && st.stage === "المرحلة الثالثة" && st.n === 3 && st.photo === 2 && st.liab === 1 && st.both === 1 && st2.n === 1 && st2.both === 1, JSON.stringify([st, st2]));
            sd.roster = JSON.parse(kr); sd.rosterMeta = JSON.parse(km); }
          { const A = AR._core.ARCH(), keep = JSON.stringify(A); Object.keys(A).forEach((k) => delete A[k]);
            const R = (n, u, t, a, note) => ["", n, u, t, a, note || ""], SV = "متابعة تعبئة باقي استبيانات القبلي + التعهد بالالتزام بالتدريب", SG1 = "متابعة التوقيع على كشوفات الموافقة على التصوير + اخلاء المسئولية المتعلقات الشخصية", SG2 = "متابعة التوقيع على كشوفات الموافقة على التصوير + إخلاء المسؤولية عن المتعلقات الشخصية", RUN = "متابعة سير التدريبات في المسارات التدريبية";
            const day = (dt, rows) => { A["PR-F01|" + dt] = { id: "PR-F01", date: dt, savedAt: 1, d: { head: { day: dt }, fields: {}, tables: { t1: rows, t2: [] } } }; };
            day("2026-11-30", [R("تدريب مسار التجميل النسائي - كوافير", "متدرب/ة", "25", "22", "الغياب: 3"), R("تدريب مسار التسويق الرقمي", "متدرب/ة", "27", "22", "الغياب: 5"), R(SV, "متدرب/ة", "125", "103"), R(SG1, "متدرب/ة", "125", "100"), R(RUN, "مسار", "5", "5")]);
            day("2026-12-01", [R("تدريب مسار التجميل النسائي - كوافير", "متدرب/ة", "26", "25", "الغياب: 1"), R("تدريب مسار التسويق الرقمي", "متدرب/ة", "24", "16", "الغياب: 4، بعذر: 4"), R(SV, "متدرب/ة", "250", "241", "المتبقي: 17"), R(SG2, "متدرب/ة", "250", "240", "المتبقي: 10"), R(RUN, "مسار", "5", "5")]);
            day("2026-12-03", [R("تدريب مسار التجميل النسائي - كوافير", "متدرب/ة", "26", "19", "الغياب: 7"), R("تدريب مسار التسويق الرقمي", "متدرب/ة", "23", "12", "الغياب: 7، بعذر: 4"), R(SV, "متدرب/ة", "250", "242", "المتبقي: 16"), R(SG2, "متدرب/ة", "250", "241", "المتبقي: 9"), R(RUN, "مسار", "5", "5")]);
            const o = AR._core.rangeOf("PR-F02", ["2026-11-28", "2026-12-03"]), t1 = o && o.out ? o.out.tables.t1 : [], g = (re) => t1.find((r) => re.test(r[1])) || [];
            const show = t1.map((r) => r[1].slice(0, 28) + " | " + r[3] + " | " + r[4]).join(" ؛ ");
            ok("الأسبوعي: المسار مستهدفه 50 وفعليه المجموعتان، وصف سير التدريب من آخر يوم، وصفا الاستبيانات والتوقيع محذوفان", t1.length === 3 && g(/كوافير/)[3] === "50" && g(/كوافير/)[4] === "47" && g(/التسويق/)[3] === "50" && g(/التسويق/)[4] === "38" && !t1.some((r) => /استبيانات|التوقيع/.test(r[1])) && g(/سير/)[3] === "5" && g(/سير/)[4] === "5", show);
            { /* المجموعتان تتناوبان على الأيام، والمسار المكتوب مختصراً في يوم لا يصير صفاً ثانياً */
              const keys = Object.keys(A).filter((k) => /^PR-F01\|2026-09-/.test(k)); const d2 = (dt, rows) => { A["PR-F01|" + dt] = { id: "PR-F01", date: dt, savedAt: 1, d: { head: { day: dt }, fields: {}, tables: { t1: rows, t2: [] } } }; };
              d2("2026-09-05", [R("تدريب مسار التجميل النسائي - كوافير", "متدرب/ة", "25", "23")]); d2("2026-09-06", [R("تدريب مسار التجميل النسائي", "متدرب/ة", "25", "20")]); d2("2026-09-07", [R("تدريب مسار التجميل النسائي - كوافير", "متدرب/ة", "25", "21")]);
              const o2 = AR._core.rangeOf("PR-F02", ["2026-09-05", "2026-09-10"]), rows = ((o2 && o2.out && o2.out.tables.t1) || []).filter((r) => /التجميل/.test(r[1]));
              ok("الأسبوعي من اليوميات: المسار صف واحد ولو اختُصر اسمه، وفعليه حضور المجموعتين معاً", rows.length === 1 && /كوافير/.test(rows[0][1]) && rows[0][4] === "43" && rows[0][5] === "86%", JSON.stringify(rows));
              ["2026-09-05", "2026-09-06", "2026-09-07"].forEach((d) => { delete A["PR-F01|" + d]; }); }
            { const cc = App.centerCmd, og = cc.autoGather, ot = cc.groupCounts, oc = window.confirm; let ranFrom = "";
              cc.autoGather = async (mode) => { ranFrom = mode; return true; };
              cc.groupCounts = () => ({ stage: "المرحلة الثالثة", tr: [["التجميل النسائي - كوفير", 48, 50], ["التسويق الرقمي", 39, 40]] }); window.confirm = () => true;
              const tpx = document.getElementById("ar-tpl"); tpx.value = "PR-F02"; tpx.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
              const fi = document.getElementById("ar-rg-from"), ti = document.getElementById("ar-rg-to"); fi.value = "2026-11-28"; ti.value = "2026-12-03";
              document.querySelector('[data-ar-act="arc-range"]').click(); await wait(900);
              const st2 = AR._state(), rw = st2.tables.t1.find((r) => /كوافير/.test(r[1])) || [], rw2 = st2.tables.t1.find((r) => /التسويق/.test(r[1])) || [], dv = st2.fields["1:الانحرافات وأسباب التأخير"] || "";
              ok("الأسبوعي: الفعلي من «طلاب موزعون» في صفحة المجموعات (كوفير وكوافير سواء) والنسبة تُحسب", ranFrom === "grpnow" && rw[3] === "50" && rw[4] === "48" && rw[5] === "96%" && rw2[3] === "50" && rw2[4] === "39" && rw2[5] === "78%", ranFrom + " | " + rw.join(",") + " | " + dv.slice(0, 160));
              cc.autoGather = og; cc.groupCounts = ot; window.confirm = oc; }
            Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, JSON.parse(keep)); }
          { const A = AR._core.ARCH(), keep = JSON.stringify(A), row = (w, s) => ["", w, w, s, ""];
            Object.keys(A).forEach((k) => delete A[k]);
            const day = (dt, rows) => { A["AR-F01|" + dt] = { id: "AR-F01", date: dt, savedAt: 1, d: { head: { day: dt }, fields: {}, tables: { t1: rows } } }; };
            day("2026-11-17", [row("كتابة التقرير اليومي الإداري وتقرير الإنجاز ليوم 17/11/2026م.", "منجز"), row("فحص واستلام عدد 97 مقص 8 انش", "منجز")]);
            day("2026-11-18", [row("كتابة التقرير اليومي الإداري وتقرير الإنجاز ليوم 18/11/2026م.", "منجز"), row("فحص واستلام عدد 6 مقصات 6 انش", "منجز")]);
            const r = AR._core.periodBuild("AR-F02", "2026-11-18"), w = A[Object.keys(A).find((k) => /^AR-F02\|/.test(k))], rows = w ? w.d.tables.t1.map((x) => x[1]) : [];
            { Object.keys(A).forEach((k) => delete A[k]);
              const d2 = (dt, rows) => { A["AR-F01|" + dt] = { id: "AR-F01", date: dt, savedAt: 1, d: { head: { day: dt }, fields: {}, tables: { t1: rows } } }; };
              d2("2026-12-07", [row("الإشراف الميداني ومتابعة سير العملية التدريبية: الاطلاع على مجريات التدريب.", "منجز"), row("متابعة توفير مستلزمات مساري الحلاقة والتجميل: التنسيق مع الزميل محمد أبو مطلق لتوفير (20) قطعة بشكير.", "قيد التنفيذ"), row("إعداد التقرير الإداري الخاص بيوم الأحد 6/12/2026م", "منجز")]);
              d2("2026-12-09", [row("الإشراف والمتابعة الدورية لسير العملية التدريبية: متابعة انتظام التدريب.", "منجز"), row("تأمين المستلزمات: التنسيق لتوفير عدد (20) بشكيراً لمساري الحلاقة والتجميل.", "قيد التنفيذ")]);
              const r3 = AR._core.periodBuild("AR-F02", "2026-12-09"), w3 = A[Object.keys(A).find((k) => /^AR-F02\|/.test(k))], t3 = w3 ? w3.d.tables.t1 : [];
              ok("الأسبوعي: الموضوع الواحد بند واحد (الإشراف، البشاكير)، والمسؤول من الاسم المذكور، والموعد والإجراء التالي لا يبقيان فارغين", r3.ok && t3.length === 3 && t3.some((r) => r[2] === "محمد أبو مطلق" && r[5]) && t3.some((r) => r[3] === "طوال الأسبوع") && !t3.some((r) => /يوم الأحد|6\/12/.test(r[1])), JSON.stringify(t3).slice(0, 300)); }
            { Object.keys(A).forEach((k) => delete A[k]);
              const wk2 = (dt, f) => { A["AR-F02|" + dt] = { id: "AR-F02", date: dt, savedAt: 1, d: { head: {}, fields: f, tables: { t1: [["", "عمل", "", "", "منجز", ""]] } } }; };
              wk2("2026-11-07", { "2:المعيقات والقرارات المطلوبة": "- عدم توفير بدل مواصلات للمتدربين.\n- طلب/قرار: توفير بدل مواصلات للمتدربين." });
              wk2("2026-11-14", { "2:المعيقات والقرارات المطلوبة": "- عدم توفير بدل مواصلات للمتدربين قد انعكس سلباً على التزامهم.\n- طلب/قرار: توفير بدل مواصلات للمتدربين والمتدربات." });
              const mo = AR._core.rangeOf("AR-F03", ["2026-11-01", "2026-11-30"]), mf = mo && mo.out ? mo.out.fields : {};
              ok("الشهري: المعيق المتكرر عبر الأسابيع بند واحد بلا تواريخ، والطلب/القرار يُلخَّص على حدة", mo && mo.out && (mf["1:المخاطر والملاحظات الرقابية"] || "").split("\n").length === 1 && (mf["2:القرارات المطلوبة"] || "").split("\n").length === 1 && !/\[2026/.test(JSON.stringify(mf["1:المخاطر والملاحظات الرقابية"]) + JSON.stringify(mf["2:القرارات المطلوبة"])), JSON.stringify([mf["1:المخاطر والملاحظات الرقابية"], mf["2:القرارات المطلوبة"]])); }
            { Object.keys(A).forEach((k) => delete A[k]);
              const work = "إعداد تصور معرض التراث والحرف: مناقشة توزيع الزوايا والمساحات مع مهندس المركز.";
              A["AR-F02|2026-11-07"] = { id: "AR-F02", date: "2026-11-07", savedAt: 1, d: { approved: true, head: {}, fields: { "2:أولويات الأسبوع القادم": "- توريد الحقائب التدريبية للمسارات" }, tables: { t1: [["", work, "م. سعيد الخبير", "خلال الأسبوعين", "منجز", ""]] } } };
              A["AR-F01|2026-11-16"] = { id: "AR-F01", date: "2026-11-16", savedAt: 1, d: { head: {}, fields: {}, tables: { t1: [row(work, "منجز"), row("توريد الحقائب التدريبية للمسارات: متابعة المورد.", "قيد التنفيذ")] } } };
              const r4 = AR._core.rangeOf("AR-F02", ["2026-11-14", "2026-11-19"]).out, f4 = r4.fields, chk = App.admCheck.check(AR.TPLS.find((x) => x.id === "AR-F02"), { head: { week: "2026-11-14 / 2026-11-19" }, fields: { "0:المراسلات والاجتماعات": "- تقرير يوم الأحد" }, tables: { t1: [["", "عمل أول للتجربة هنا", "", "", "منجز", "متابعة الإنجاز"]] } }).join(" | ");
              ok("الأسبوعي: المسؤول والموعد من المعتمد السابق، والأولوية غير المنجزة تُرحَّل، والمراسلات عناوين فقط", r4.tables.t1[0][2] === "م. سعيد الخبير" && r4.tables.t1[0][3] === "خلال الأسبوعين" && /توريد الحقائب/.test(f4["2:أولويات الأسبوع القادم"]) && /- إعداد تصور معرض التراث والحرف/.test(f4["0:المراسلات والاجتماعات"]) && !/مهندس المركز/.test(f4["0:المراسلات والاجتماعات"]), JSON.stringify([r4.tables.t1, f4]).slice(0, 400));
              ok("فحص المحتوى: خانة فارغة، ومنجز إجراؤه متابعة الإنجاز، وعبارة يوم واحد، وأولوية سابقة لم ترد", /بلا مسؤول/.test(chk) && /منجز وإجراؤه/.test(chk) && /يوم الأحد/.test(chk) && /لم يرد في المتابعة/.test(chk), chk); }
            { const PL = App.plans, p = PL.create(); p.start = "2026-09-01"; p.tracks = "مسار التجميل النسائي\nمسار المساعد الافتراضي"; p.stage = "مرحلة التجربة";
              const c = PL.calendar(p), g1 = c[0].dates, g2 = c[1].dates;
              const c3 = PL.calendar({ start: "2026-11-15", first: "stt", total: 130, daily: 5, swap: 13 });
              ok("خطة المرحلة: التقويم يطابق الخطتين المعتمدتين (الثانية والثالثة): قلب بتاريخ واحد", g1.length === 26 && g2.length === 26 && g1[0] === "2026-09-02" && g1[8] === "2026-09-30" && g1[9] === "2026-10-01" && g1[12] === "2026-10-08" && g2[0] === "2026-09-01" && g2[12] === "2026-09-29" && g2[13] === "2026-10-05" && !g1.some((d) => g2.includes(d)) && c3[0].dates[12] === "2026-12-13" && c3[0].dates[13] === "2026-12-16" && c3[1].dates[8] === "2026-12-14" && c3[1].dates[9] === "2026-12-15", JSON.stringify([g1.slice(7, 14), g2.slice(11, 15), c3[0].dates.slice(12, 14), c3[1].dates.slice(8, 10)]));
              const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await PL.xlsx(p)); const ws = wb.worksheets[0], texts = []; ws.eachRow((r) => r.eachCell((x) => texts.push(typeof x.value === "object" && x.value ? JSON.stringify(x.value) : String(x.value))));
              ok("خطة المرحلة: Excel من اليمين لليسار فيه المجموعتان والمسارات وجدول الساعات بمعادلاته", ws.views[0].rightToLeft && texts.some((t) => /المجموعة الأولى/.test(t)) && texts.some((t) => /مسار التجميل النسائي — مجموعة/.test(t)) && texts.includes("تقني") && texts.some((t) => /SUM\(/.test(t)), texts.slice(0, 20).join("|"));
              { const bytes = await PL.xlsx(p), q = await PL.parseXlsx(bytes, "الخطة التنفيذية لمشروع التمكين الاقتصادي المرحلة التاسعة 1-9-2026.xlsx"), qc = PL.calendar(q), a = PL.model(p), b = PL.model(q);
                ok("خطة المرحلة: استيراد مخطط Excel يعيد التواريخ والأنشطة كما هي", q.stage === "المرحلة التاسعة" && JSON.stringify(qc.map((g) => g.dates)) === JSON.stringify([g1, g2]) && b.days.length === a.days.length && b.rows.length === a.rows.length && q.tracks === p.tracks && a.rows.every((r, i) => [...r.on].every((d) => b.rows[i].on.has(d))) && b.groups[1].nums[25] === 26, q.stage + " " + b.rows.length + "/" + a.rows.length + " " + JSON.stringify(q.file.rows.map((r) => r.r)).slice(0, 200));
                await PL.importXlsx(bytes, "المرحلة التاسعة.xlsx"); await PL.importXlsx(bytes, "المرحلة التاسعة.xlsx"); PL.render();
                ok("خطة المرحلة: المخطط يظهر في الصفحة، وإعادة الاستيراد لا تكرر الخطة", App.store.get().stagePlans.length === 2 && document.querySelectorAll("#pl-body .pl-gantt tbody tr").length === 2 + a.rows.length && /المجموعة الأولى/.test(document.querySelector("#pl-body .pl-chips").textContent), App.store.get().stagePlans.length + " " + document.querySelectorAll("#pl-body .pl-gantt tbody tr").length);
                const iq = App.store.get().stagePlans.find((x) => x.file), dx = await (await JSZip.loadAsync(await PL.docx(iq))).file("word/document.xml").async("string"), nw = PL.create(iq);
                ok("خطة المرحلة: Word للخطة المستوردة يذكر مجموعتيها كما في الملف، والمرحلة الجديدة منها ترث ترتيب الأيام", dx.includes("وبعد اليوم 13 ") && !nw.file && nw.first === p.first && nw.acts.length === 4, nw.first + " " + p.first);
                App.store.get().stagePlans = [p]; App.store.save(); }
              { const now = new Date(), iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"), back = (n) => { const d = new Date(now); d.setDate(d.getDate() - n); return iso(d); };
                const q = PL.create(); q.stage = "مرحلة المتابعة"; q.start = back(14); q.tracks = "مسار التجميل النسائي"; q.acts = [{ name: "تأمين الحقائب", from: back(-3), to: back(-6) }];
                const d0 = PL.calendar(q)[0].dates, days = PL.model(q).days, idx = days.indexOf(d0[20]);
                PL.paint(q, 1, 0, true); PL.paint(q, 1, 0, false);
                ok("خطة المرحلة: التعديل يثبّت المخطط ويتراجع عنه", !!q.file && q.edited && PL.calendar(q)[0].dates.length === d0.length && PL.undoLast(q) && PL.model(q).rows[1].on.has(days[0]), JSON.stringify((q.file || {}).rows && q.file.rows[1].r));
                const moved = PL.postpone(q, [d0[20]]), after = PL.calendar(q)[0].dates;
                ok("خطة المرحلة: تأجيل يوم تدريبي يزيح ما بعده ويضيف يوماً في آخر المرحلة بلا جمعة وسبت", moved >= 1 && after.length === d0.length && !after.includes(d0[20]) && after[25] > d0[25] && ![5, 6].includes(new Date(after[25] + "T12:00:00").getDay()) && idx >= 0, moved + " " + after[25] + " " + d0[25]);
                const soon = PL.upcoming(q, 14).map((x) => x.text).join("|");
                App.plans.dashboard(); const dash = document.getElementById("pl-dash").textContent;
                ok("خطة المرحلة: بطاقة اليوم في اللوحة والمواعيد القريبة", /يبدأ: تأمين الحقائب/.test(soon) && !/يبدأ: مسار/.test(soon) && /مرحلة المتابعة — اليوم/.test(dash) && /خلال أسبوعين/.test(dash), soon + " / " + dash.slice(0, 120));
                PL.render(); document.querySelector('#pl-body [data-pl="edit"]').click(); await wait(100);
                const cell = document.querySelector('#pl-body .pl-gantt td[data-k="a"][data-i="0"]'), was = cell.getAttribute("style"); cell.click(); await wait(100);
                ok("خطة المرحلة: وضع التعديل يلوّن ويمحو بالضغط", document.querySelector('#pl-body .pl-gantt td[data-k="a"][data-i="0"]').getAttribute("style") !== was && !!document.querySelector("#pl-body .pl-edit"), String(was));
                document.querySelector('#pl-body [data-pl="edit"]').click(); await wait(80);
                App.store.get().stagePlans = [p]; App.store.save(); App.plans.dashboard(); }
              { const X = App.execPlan, wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("ورقة1"), d = (m) => new Date(Date.UTC(2026, m, 1)), solid = (c) => ({ type: "pattern", pattern: "solid", fgColor: { argb: c } });
                ws.getCell("A1").value = "الخطة التنفيذية المحدثة للمشروع"; ws.getCell("A3").value = "الرقم"; ws.getCell("C3").value = "الأنشطة";
                for (let i = 0; i < 8; i++) { ws.getCell(3, 4 + i).value = d(i < 4 ? 10 : 11); ws.getCell(4, 4 + i).value = (i % 4) + 1; }
                ws.getCell("A5").value = 1; ws.getCell("C5").value = "مرحلة التحضير"; [4, 5, 6].forEach((c) => { ws.getCell(5, c).fill = solid("FFC65911"); });
                ws.getCell("A6").value = 2; ws.getCell("B6").value = "مهني"; ws.getCell("C6").value = "مسار تجريبي"; [8, 9, 10, 11].forEach((c) => { ws.getCell(6, c).fill = solid("FFFF0000"); });
                await X.importXlsx(await wb.xlsx.writeBuffer()); const q = X.get(), mid = new Date(2026, 10, 16);
                ok("الخطة التنفيذية: استيراد الأشهر والأسابيع والأنشطة، وما يجري هذا الأسبوع", q.months.length === 2 && q.rows.length === 2 && JSON.stringify(q.rows[0].r) === "[[0,2]]" && q.rows[1].k === "FF0000" && X.weekIndex(q, mid) === 2 && X.now(q, mid).running[0] === "مرحلة التحضير" && X.now(q, mid).starting[0][0] === "مسار تجريبي", JSON.stringify(q) + " " + X.weekIndex(q, mid));
                X.paint(0, 7, true); const painted = JSON.stringify(X.get().rows[0].r); X.undoLast(); X.addMonth();
                const back = await X.parseXlsx(await X.xlsx(q));
                ok("الخطة التنفيذية: التعديل والتراجع وإضافة شهر، والتصدير يعود كما هو", painted === "[[0,2],[7,7]]" && JSON.stringify(X.get().rows[0].r) === "[[0,2]]" && X.get().months.length === 3 && JSON.stringify(back.rows) === JSON.stringify(q.rows) && back.months.length >= 2, painted + " " + JSON.stringify(back).slice(0, 300));
                document.querySelector('.nav button[data-view="plans"]').click(); await wait(100); X.open(); await wait(100);
                ok("الخطة التنفيذية: تظهر في تبويبها ولها بطاقة في اللوحة", !document.getElementById("ple-body").hidden && document.getElementById("pl-body").hidden && document.querySelectorAll("#ple-body tbody tr").length === 2 && /الخطة التنفيذية للمشروع/.test(X.card()), document.getElementById("ple-body").textContent.slice(0, 80));
                document.querySelector('#view-plans [data-pltab="stage"]').click(); delete App.store.get().projectPlan; App.store.save(); }
              { const bytes = await PL.xlsx(p), w2 = new ExcelJS.Workbook(); await w2.xlsx.load(bytes); const sh = w2.worksheets[0], vals = []; sh.eachRow((r) => r.eachCell((c) => vals.push(String(c.value))));
                const z = await JSZip.loadAsync(await PL.docx(p)), dx = await z.file("word/document.xml").async("string"), hx = await z.file("word/header1.xml").async("string"), okXml = (t) => !new DOMParser().parseFromString(t, "application/xml").getElementsByTagName("parsererror").length;
                ok("خطة المرحلة: التصدير على نمط ملفاتك — خط Sakkal Majalla وشعاران وكتلة التواريخ، وترويسة Word", sh.getCell("A1").font.name === "Sakkal Majalla" && sh.getImages().length === 2 && vals.includes("تاريخ نهاية المرحلة التدريبية") && okXml(dx) && okXml(hx) && /0F4C5C/.test(dx) && Object.keys(z.files).filter((f) => /media\//.test(f) && !f.endsWith("/")).length === 2 && /المركز السعودي/.test(hx), sh.getImages().length + " " + Object.keys(z.files).join()); }
              const sample = new JSZip(), W = (t) => "<w:p><w:r><w:t>" + t + "</w:t></w:r></w:p>", TR = (a) => "<w:tr>" + a.map((x) => "<w:tc>" + W(x) + "</w:tc>").join("") + "</w:tr>";
              sample.file("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + W("1. مسار التجميل النسائي") + "<w:tbl>" + TR(["اليوم", "تصنيف الساعات", "محتوى اليوم التدريبي"]) + TR(["1", "مهارات", "مقدمة تجريبية"]) + "</w:tbl></w:body></w:document>");
              ok("خطة المرحلة: اسم مسار الإكسسوارات يُطابَق بصيغتيه", PL.trackKey("مسار الأكسسورات والأشغال اليدوية") === PL.trackKey("مسار صناعة الاكسسوارات والأشغال اليدوية"), PL.trackKey("مسار الأكسسورات"));
              const n = await PL.importDocx(await sample.generateAsync({ type: "arraybuffer" })), z = await JSZip.loadAsync(await PL.docx(p)), x = await z.file("word/document.xml").async("string");
              ok("خطة المرحلة: استيراد محتوى المسار من Word ثم تصديره في الخطة التدريبية مع التقويم", n === 1 && /مقدمة تجريبية/.test(x) && /التقويم التدريبي/.test(x) && /2\/9\/2026/.test(x) && !new DOMParser().parseFromString(x, "application/xml").getElementsByTagName("parsererror").length, n + " " + x.length);
              document.querySelector('.nav button[data-view="plans"]').click(); await wait(250);
              ok("خطة المرحلة: الصفحة تظهر بالتقويم وأزرار التصدير", !!document.querySelector('#pl-body [data-pl="xlsx"]') && document.querySelectorAll("#pl-body .pl-cal tbody tr").length === 26, document.getElementById("pl-body").textContent.slice(0, 120));
              const st = App.store.get(); st.stagePlans = []; st.trackContents = {}; App.store.save();
              document.querySelector('.nav button[data-view="dashboard"]').click(); await wait(150); }
            ok("الأسبوعي ملخّص بلا تكرار: التكليف المتشابه في أيام الأسبوع يظهر مرة واحدة، والمختلف بأرقامه يبقى", r.ok && rows.length === 3 && rows.filter((x) => /كتابة التقرير اليومي/.test(x)).length === 1 && !rows.some((x) => /17\/11|18\/11/.test(x)), JSON.stringify(rows).slice(0, 200));
            Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, JSON.parse(keep)); }
          { const A = AR._core.ARCH(), keep = JSON.stringify(A), H = AR._core.HDR(), keepH = JSON.stringify(H), oc = window.confirm, od = App.ui.download; window.confirm = () => true;
            Object.keys(A).forEach((k) => delete A[k]);
            const row = (w, s) => ["", w, w, s, "متابعة"];
            A["AR-F01|2026-11-15"] = { id: "AR-F01", date: "2026-11-15", savedAt: 1, d: { head: { day: "2026-11-15" }, fields: {}, tables: { t1: [row("عمل منتهٍ", "منجز"), row("توريد مفتوح", "قيد التنفيذ")] } } };
            H.staff = ["موظفة أ", "موظف ب"].join(String.fromCharCode(10)); H.phrases = "عدم توفير بدل مواصلات"; H.supplies = [{ name: "تعبئة حقائب تجريبية", need: "100", done: "98", why: "بسبب الإرجاع", on: true }];
            document.getElementById("ar-day-open").click(); App.admDay._load("2026-11-16"); await wait(100);
            const q = (s) => document.querySelector("#ar-day " + s), set = (s, v) => { const el = q(s); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
            ok("إدخال اليوم: يظهر ما بقي مفتوحاً من اليوم السابق دون المنجز", App.admDay._model().works.length === 1 && App.admDay._model().works[0].work === "توريد مفتوح", JSON.stringify(App.admDay._model().works));
            set('[data-w="0|status"]', "منجز"); set('[data-day="total"]', "20"); set('[data-staff="موظفة أ"]', "إجازة"); set('[data-day="reason"]', "تدريب"); q('[data-day-act="phrase"]').click(); set('[data-day="next"]', "أولوية الغد");
            q('[data-day-act="build"]').click(); await wait(500);
            const a = A["AR-F01|2026-11-16"], p = A["PR-F01|2026-11-16"], pr = p && p.d.tables.t1[p.d.tables.t1.length - 1];
            ok("إدخال واحد: يُنشأ الإداري والإنجاز معاً بالدوام المحسوب وصف الحقائب ونقصه والمعيقات والأولويات", !!a && !!p && a.d.tables.t2[0].slice(0, 4).join() === "20,19,,1" && /موظفة أ/.test(a.d.tables.t2[0][4]) && pr && pr.slice(1, 6).join() === "تعبئة حقائب تجريبية,عدد,100,98,نقص 2 بسبب الإرجاع" && /بدل مواصلات/.test(p.d.fields["2:المعيقات والإجراء المتخذ"]) && /أولوية الغد/.test(p.d.fields["2:مستهدفات اليوم التالي"]) && /توريد مفتوح/.test(p.d.fields["2:أبرز الإنجازات"]), JSON.stringify([a && a.d.tables.t2, pr, p && p.d.fields]));
            { const og = App.ai.generate, oh = App.ai.hasKey, od2 = App.ui.download; let seen = "";
              App.ai.hasKey = () => true; App.ui.download = () => {};
              App.ai.generate = async ({ request, onText }) => { seen = request; onText(JSON.stringify({ works: [{ work: "استلام 20 كرتونة", action: "فحصها", status: "منجز", follow: "" }, { work: "متابعة التوريد", action: "", status: "قيد التنفيذ", follow: "التواصل مع المورد" }], block: "انقطاع الكهرباء", ask: "", next: "نشر الإعلان", leave: ["موظف ب"], absent: [], reason: "إجازة مرضية" })); };
              App.admDay._load("2026-12-30"); await wait(100); set('[data-day="free"]', "استلمنا 20 كرتونة وفحصناها، والتوريد لسا، موظف ب في إجازة مرضية، انقطعت الكهرباء، غداً ننشر الإعلان"); q('[data-day-act="split"]').click(); await wait(900);
              const a3 = A["AR-F01|2026-12-30"];
              ok("طلبات الدعم: يُطلب من الذكاء استنباطها من المعيقات والمتابعات مع أمثلة من التقارير السابقة", /تُستنبط من المعيقات ومن الأعمال التي تحتاج متابعة/.test(seen) && /المستنبطة من المعيقات/.test(seen), seen.slice(0, 120));
              ok("اكتب مرة واحدة: يوزّع الذكاء الكلام على الأعمال والمعيقات والأولويات والإجازات ويُنشئ التقريرين", !!a3 && a3.d.tables.t1.length === 2 && a3.d.tables.t1[0][1] === "استلام 20 كرتونة" && a3.d.tables.t1[1][3] === "قيد التنفيذ" && /انقطاع الكهرباء/.test(a3.d.fields["2:المعيقات / المستجدات"]) && a3.d.fields["2:أولويات اليوم التالي"] === "نشر الإعلان" && /موظف ب/.test(a3.d.tables.t2[0][4]) && !!A["PR-F01|2026-12-30"] && /موظف ب، موظفة أ|موظفة أ، موظف ب/.test(seen) && /إدارية رسمية موجزة/.test(seen) && /مثال من تقرير إداري يومي سابق/.test(seen) && /مثال من تقرير إنجاز يومي سابق/.test(seen), JSON.stringify(a3 && a3.d.tables.t2));
              App.ai.generate = og; App.ai.hasKey = oh; App.ui.download = od2; App.admDay._load("2026-11-16"); }
            { const og = AR._core.gather, od3 = App.ui.download; let atDownload = null;
              AR._core.gather = async () => { AR._state().tables.t1[0][4] = "99"; return "جُلب"; };
              App.ui.download = () => { const e = A["PR-F01|2026-12-29"]; atDownload = e ? e.d.tables.t1[0][4] : null; };
              App.admDay._load("2026-12-29"); await wait(100); set('[data-w="0|work"]', "عمل التنزيل"); q('[data-day-act="build"]').click(); for (let i = 0; i < 60 && atDownload === null; i++) await wait(100);
              ok("تقرير اليوم: الملف المنزَّل يحوي ما جُلب من المركز (يُحفظ قبل التنزيل)", atDownload === "99", String(atDownload));
              AR._core.gather = og; App.ui.download = od3; App.admDay._load("2026-11-16"); }
            await wait(1800);
            ok("إدخال واحد: المسودة المفتوحة لا تكتب فوق ما أُنشئ", A["AR-F01|2026-11-16"].d.tables.t2[0][0] === "20" && A["PR-F01|2026-11-16"].d.tables.t1.some((r) => r[4] === "98"), "stale");
            { /* الأسبوعي والشهري كاليومي: ضغطة تُنشئ الاثنين وتنزّلهما في ملف مضغوط */
              const og = AR._core.periodGather, odl = App.ui.download, zips = [], calls = []; App.ui.download = (n, b) => { zips.push({ n, b }); };
              AR._core.periodGather = async (k, at) => { calls.push(k + at + !!A["PR-F03|2026-11-01"]); return { ok: true, text: "وصلت أرقام المركز." }; };
              const inside = async (i) => { for (let t = 0; t < 80 && zips.length <= i; t++) await wait(100); return zips[i] ? Object.keys((await window.JSZip.loadAsync(await zips[i].b.arrayBuffer())).files) : []; };
              const mo = q('[data-period="month"]'); const shownM = mo.value, shownW = q('[data-period="week"]').value;
              q('[data-day-act="week"]').click(); const w1 = await inside(0); await wait(200); const said = document.getElementById("ar-day-status").textContent;
              ok("الأسبوعي كاليومي: ضغطة تُنشئ الإداري والإنجاز وتنزّلهما في ملف مضغوط واحد", w1.length === 2 && w1.every((n) => /\.docx$/.test(n)) && /الأسبوعيان 2026-11-14.*\.zip$/.test(zips[0].n) && calls[0] === "week2026-11-14false" && /نُزّل الملفان/.test(said) && /وصلت أرقام المركز/.test(said) && shownW === "2026-11-16", JSON.stringify([w1, zips[0] && zips[0].n, calls, said]));
              q('[data-day-act="month"]').click(); const w2 = await inside(1); await wait(200);
              ok("الشهري كاليومي: الملفان معاً، والإنجاز يُبنى بعد وصول أرقام الإحصاء", shownM === "2026-11" && w2.length === 2 && /الشهريان 2026-11 /.test(zips[1].n) && calls[1] === "month2026-11-01false" && !!A["AR-F03|2026-11-01"] && !!A["PR-F03|2026-11-01"], JSON.stringify([shownM, w2, zips[1] && zips[1].n, calls]));
              q('[data-day-act="see-month"]').click(); await wait(200); const both = document.getElementById("ar-both"), cols = both.querySelectorAll("[data-pv]").length; both.querySelector('[data-both="zip"]').click(); const w3 = await inside(2); both.hidden = true;
              ok("الشهري: معاينة التقريرين معاً ومنها تنزيلهما", cols === 2 && w3.length === 2 && /شهر 2026-11/.test(both.textContent), cols + " " + w3.length);
              AR._core.open("AR-F02|2026-11-14"); delete A["PR-F02|2026-11-14"]; const pz = document.getElementById("ar-pair-zip"), vis = !pz.hidden; pz.click(); const w4 = await inside(3);
              ok("تبويب التحرير: زر الإداري والإنجاز معاً يُنشئ الغائب وينزّل الاثنين", vis && w4.length === 2 && !!A["PR-F02|2026-11-14"], vis + " " + w4.length);
              AR._core.periodGather = async () => { throw new Error("انقطاع"); }; q('[data-day="dlP"]').click(); q('[data-day-act="week"]').click(); await wait(400); const err = document.getElementById("ar-day-status").textContent;
              AR._core.periodGather = og; const oa = App.centerCmd.autoGather; App.centerCmd.autoGather = async () => { throw new Error("لا إضافة"); }; q('[data-day-act="week"]').click(); await wait(600); const said2 = document.getElementById("ar-day-status").textContent; App.centerCmd.autoGather = oa;
              ok("الأسبوعي: تعذّر المركز لا يمنع الإنشاء ويُذكر سببه، ولا تنزيل إن أُلغي خياره", /انقطاع/.test(err) && /أُنشئ:/.test(said2) && /لا إضافة/.test(said2) && zips.length === 4 && document.getElementById("ar-prog") !== undefined, [err, said2, zips.length].join(" / "));
              ["AR-F02|2026-11-14", "PR-F02|2026-11-14", "AR-F03|2026-11-01", "PR-F03|2026-11-01"].forEach((k) => delete A[k]); App.ui.download = () => {}; App.admDay._load("2026-11-16"); App.admDay._model().gatherP = false; App.admDay._model().dlP = false; App.ui.download = odl; }
            q('[data-day-act="week"]').click(); await wait(500);
            ok("إدخال واحد: «أنشئ الأسبوعيين» يبني الإداري والإنجاز الأسبوعيين من المحفوظ", !!A["AR-F02|2026-11-14"] && !!A["PR-F02|2026-11-14"], Object.keys(A).join());
            let got = null; App.ui.download = (n, b) => { got = { n, b }; }; q('[data-day-act="zip-week"]').click(); for (let i = 0; i < 80 && !got; i++) await wait(250);
            const names = got ? Object.keys((await window.JSZip.loadAsync(await got.b.arrayBuffer())).files) : [];
            ok("حزمة الأسبوع: ملف مضغوط واحد فيه ملف Word لكل تقرير محفوظ", !!got && /\.zip$/.test(got.n) && names.length === Object.keys(A).filter((k) => k.split("|")[1] >= "2026-11-14" && k.split("|")[1] <= "2026-11-20").length && names.length === 5 && names.every((n) => /\.docx$/.test(n)), JSON.stringify(names));
            App.ui.download = od; window.confirm = oc; document.getElementById("ar-day-open").click();
            Object.keys(A).forEach((k) => delete A[k]); Object.assign(A, JSON.parse(keep)); Object.keys(H).forEach((k) => delete H[k]); Object.assign(H, JSON.parse(keepH));
            const tp3 = document.getElementById("ar-tpl"); tp3.value = "PR-F01"; tp3.dispatchEvent(new Event("change", { bubbles: true })); await wait(250); }
        try { delete App.store.get().admArchive; } catch (e) { /* */ } }
      { const sd = App.store.get(), oldRows = sd.roster, oldMeta = sd.rosterMeta, oldCloud = App.cloud, oc2 = window.confirm; window.confirm = () => true;
        const R = (n, t, g, st) => ({ id: "t" + n, values: { "اسم_الطالب": "طالب " + n, "المسار_الحالي": t, "المجموعة_الحالية": g, "المرحلة": st }, notes: [] });
        sd.rosterMeta = { columns: [{ key: "اسم_الطالب", label: "اسم الطالب", type: "text" }, { key: "المسار_الحالي", label: "المسار الحالي", type: "text" }, { key: "المجموعة_الحالية", label: "المجموعة الحالية", type: "text" }], keyColumn: "اسم_الطالب", name: "", importedAt: "", lastImport: null };
        sd.roster = [R(1, "مسار أ", "G1", "المرحلة الأولى"), R(2, "مسار ب", "G1", "المرحلة الأولى"), R(3, "مسار أ", "G2", "المرحلة الثانية"), R(4, "مسار أ", "G2", "")];
        const body = () => document.querySelectorAll("#ros-body tr[data-id]").length, pick = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); };
        App.roster.render();
        const hasCols = !!document.getElementById("ros-stage") && !!document.getElementById("ros-track") && sd.rosterMeta.columns.some((c) => c.key === "المرحلة" && c.type === "stage");
        pick("ros-stage", "المرحلة الأولى"); const s1 = body();
        pick("ros-track", "مسار أ"); const s2 = body();
        pick("ros-stage", ""); const s3 = body();
        pick("ros-stage", "__none"); pick("ros-track", ""); const s4 = body();
        pick("ros-bulk-stage", "المرحلة الثالثة"); const done = sd.roster.find((r) => r.id === "t4").values["المرحلة"] === "المرحلة الثالثة";
        ok("المستفيدون: مرشّحان للمرحلة والمسار يعرضان طلبة المرحلة المختارة فقط، وعمود «المرحلة» يُضاف، وتعيين مرحلة للمعروض", hasCols && s1 === 2 && s2 === 1 && s3 === 3 && s4 === 1 && done, [hasCols, s1, s2, s3, s4, done].join());
        { const opts = (sel) => [...document.querySelectorAll(sel + " option")].map((o) => o.value || o.textContent).filter((x) => !/: الكل/.test(x));
          pick("ros-track", ""); pick("ros-stage", "المرحلة الثانية"); const tr2 = opts("#ros-track"), gr2 = opts("[data-facet=\"المجموعة_الحالية\"]");
          pick("ros-stage", "المرحلة الأولى"); const tr1 = opts("#ros-track");
          ok("المستفيدون: عند اختيار المرحلة لا تظهر إلا المسارات والمجموعات التابعة لها", tr2.join() === "مسار أ" && gr2.join() === "G2" && tr1.join() === "مسار أ,مسار ب", JSON.stringify([tr2, gr2, tr1])); }
        pick("ros-stage", ""); pick("ros-track", "");
        { const op = App.docRender.print; let got = null; App.docRender.print = (b) => { got = b; };
          sd.rosterMeta.columns.push({ key: "تعهد", label: "التعهد", type: "select", options: ["تم", "لم يتم"], doneValue: "تم" }, { key: "تصوير", label: "التصوير", type: "select", options: ["تم", "لم يتم"], doneValue: "تم" });
          sd.roster.forEach((r) => { r.values["تعهد"] = r.id === "t2" ? "لم يتم" : "تم"; r.values["تصوير"] = r.id === "t1" ? "تم" : ""; });
          App.roster.render(); document.getElementById("ros-missing").click(); App.docRender.print = op;
          const rows = (got || []).filter((b) => b.kind === "table" && b.headers.includes("النواقص")).flatMap((b) => b.rows);
          const t2 = rows.find((x) => x[1] === "طالب 2");
          ok("المستفيدون: تقرير النواقص يذكر لكل طالب ما لم يُعلَّم له فقط، ويستثني المكتمل", rows.length === 3 && !!t2 && t2[2] === "التعهد، التصوير" && t2[3] === "2" && !rows.some((x) => x[1] === "طالب 1"), JSON.stringify(rows));
          sd.rosterMeta.columns.splice(-2, 2); sd.roster.forEach((r) => { delete r.values["تعهد"]; delete r.values["تصوير"]; }); App.roster.render(); }
        App.cloud = { ready: () => true, user: () => ({ username: "yazen", name: "يزن", admin: false }), onAuth() {}, people: async () => [] };
        App.roster.render();
        const roOk = !App.roster._canEdit() && document.getElementById("ros-add").hidden && [...document.querySelectorAll("#ros-body input, #ros-body select")].every((x) => x.disabled);
        App.cloud = { ready: () => true, user: () => ({ username: "rasha", name: "رشا بركة", admin: false }), onAuth() {}, people: async () => [] }; App.roster.render();
        const rashaOk = App.roster._canEdit() && !document.getElementById("ros-add").hidden && [...document.querySelectorAll("#ros-body input, #ros-body select")].every((x) => !x.disabled);
        App.cloud = { ready: () => true, user: () => ({ username: "yousef", name: "الدكتور يوسف", admin: true }), onAuth() {}, people: async () => [] }; App.roster.render();
        const admOk = App.roster._canEdit();
        { const sd2 = App.store.get(); sd2.rosterMeta.columns.push({ key: "رقم_الهوية", label: "رقم الهوية", type: "text" }, { key: "الجوال_1", label: "الجوال 1", type: "text" });
          sd2.roster.forEach((r) => { r.values["رقم_الهوية"] = { t1: "100", t2: "200", t3: "100", t4: "300" }[r.id] || ""; r.values["المرحلة"] = r.id === "t3" ? "المرحلة الثالثة" : (r.id === "t1" ? "المرحلة الأولى" : ""); });
          const mg = App.roster._merge([{ id: "100", name: "طالب 1", phone: "0599", track: "مسار أ", group: "G1" }, { id: "300", name: "طالب 4", phone: "0598", track: "مسار أ", group: "G2" }, { id: "999", name: "جديد", phone: "0597", track: "مسار ب", group: "G1" }], "المرحلة الثالثة");
          const t1r = sd2.roster.find((r) => r.id === "t1"), t3r = sd2.roster.find((r) => r.id === "t3"), t4r = sd2.roster.find((r) => r.id === "t4"), newR = sd2.roster.find((r) => r.values["رقم_الهوية"] === "999");
          ok("جلب طلبة المرحلة من المركز: يُطابَق بالهوية داخل المرحلة (تُحدَّث بياناته)، ومن بلا مرحلة تُعيَّن له، والجديد يُضاف بمرحلته، ولا يُمسّ سجل المرحلة الأولى لنفس الطالب", mg.updated === 2 && mg.assigned === 1 && mg.added === 1 && t3r.values["الجوال_1"] === "0599" && t4r.values["المرحلة"] === "المرحلة الثالثة" && t1r.values["المرحلة"] === "المرحلة الأولى" && !!newR && newR.values["المرحلة"] === "المرحلة الثالثة", JSON.stringify(mg)); }
        App.cloud = oldCloud; sd.roster = oldRows; sd.rosterMeta = oldMeta; window.confirm = oc2; App.roster.render();
        ok("المستفيدون: غير رشا والمديرين عرض فقط (لا إضافة ولا تعديل)، ورشا والمدير يعدّلان", roOk && rashaOk && admOk, [roOk, rashaOk, admOk].join()); }
      ok("«التقارير الإدارية» في القائمة وبصلاحية المراسلات", !!document.querySelector('#primary-nav [data-view="admreports"]'), "nav");
      try { Object.keys(localStorage).filter((k) => k.startsWith("tamkeen:admrep:")).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* */ }
      location.hash = "#center"; await wait(200);
    }
    c.state.mode = "report"; c.render();
    let groupsEl = [...b.querySelectorAll(".cc-modes .cc-mgroup")];
    ok("خمس مجموعات بعناوينها", groupsEl.length === 5 && groupsEl.map((g) => g.querySelector(".cc-mg-t").textContent).join("|") === "التقارير|الحضور والمتابعة|التوقيعات والكشوف|فحص البيانات|الطالب والتنفيذ", groupsEl.map((g) => g.querySelector(".cc-mg-t").textContent));
    ok("كل الأدوات الـ19 موزّعة بلا تكرار ولا نقص", groupsEl.reduce((n, g) => n + g.querySelectorAll("button[data-m]").length, 0) === 19 && new Set([...b.querySelectorAll(".cc-modes button[data-m]")].map((x) => x.dataset.m)).size === 19, groupsEl.map((g) => g.querySelectorAll("button").length));
    {   // البطاقات: كل أداة باسمها وسطر شرحها، وتُطوى بعد اختيار أداة ويعيدها «كل الأدوات»
      c.state.navOpen = true; c.render();
      ok("بطاقات الأدوات: لكل أداة سطر شرح، والبطاقات ظاهرة عند فتح الصفحة", b.querySelectorAll(".cc-modes .cc-tool small").length === 19 && !b.querySelector(".cc-modes.collapsed") && /إخفاء قائمة الأدوات/.test(b.querySelector('[data-cc="nav-toggle"]').textContent), "cards");
      b.querySelector('.cc-modes button[data-m="attend"]').click(); await wait(150);
      ok("اختيار أداة يُبقي قائمة الأدوات مفتوحة ويُظهر شريطها باسمها ومجموعتها", c.state.mode === "attend" && !b.querySelector(".cc-modes.collapsed") && /الحضور والغياب/.test(b.querySelector(".cc-curbar").textContent) && /الحضور والمتابعة/.test(b.querySelector(".cc-curbar").textContent) && /إخفاء قائمة الأدوات/.test(b.querySelector('[data-cc="nav-toggle"]').textContent), b.querySelector(".cc-curbar") && b.querySelector(".cc-curbar").textContent);
      b.querySelector('[data-cc="nav-toggle"]').click(); await wait(150);
      b.querySelector('[data-cc="nav-toggle"]').click(); await wait(150);   // إخفاء ثم إظهار
      ok("«كل الأدوات» يعيد البطاقات والأداة المفتوحة مميّزة في بطاقتها", !b.querySelector(".cc-modes.collapsed") && !!b.querySelector('.cc-mgroup.has-on button.on[data-m="attend"]'), "reopen");
      c.state.mode = "report"; c.state.navOpen = true; c.render(); groupsEl = [...b.querySelectorAll(".cc-modes .cc-mgroup")];
    }
    ok("المطابقة والتعهد والصورة والمقارنة في مجموعة «التوقيعات والكشوف»", [...groupsEl[2].querySelectorAll("button[data-m]")].map((x) => x.dataset.m).join() === "sign,pledge,img,xl", [...groupsEl[2].querySelectorAll("button")].map((x) => x.dataset.m));
    groupsEl[2].querySelector('button[data-m="pledge"]').click(); await wait(200);
    ok("النقر على أداة داخل مجموعتها يفتحها", c.state.mode === "pledge" && !!b.querySelector("#cc-pledge"), c.state.mode);
    c.state.mode = "report"; c.render();
    const ou2 = App.cloud.user, oReady = App.cloud.ready; App.cloud.ready = () => true; App.cloud.user = () => ({ name: "موظف", views: ["converter"] });
    ok("صلاحية «تحويل ملف» تشمل «أوامر المركز» (حسابات قائمة لا تفقدها)", App.profile.canView("center") === true && App.profile.canView("converter") === true && App.profile.canView("forms") === false, "perm");
    App.cloud.user = () => ({ name: "موظف", views: ["letters"] });
    ok("من لا يملكها لا يرى الصفحة", App.profile.canView("center") === false, "perm2");
    App.cloud.user = ou2; App.cloud.ready = oReady;
    location.hash = "#dashboard";
  }

  // شريط النطاق الثابت + حفظ النطاق + الأكثر استعمالاً (المفضلة وآخر الأدوات)
  {
    location.hash = "#center"; await wait(400);
    ["tamkeen:cc-scope", "tamkeen:cc-recent", "tamkeen:cc-fav"].forEach((k) => localStorage.removeItem(k));
    c.state._noted = ""; c.state.mode = "report"; c.state.gopen = ""; c.state.groups = [];
    [c.state.sel, c.state.mis, c.state.cmp, c.state.sib, c.state.dq, c.state.grp, c.state.imp, c.state.att, c.state.sig, c.state.xl, c.state.pledge].forEach((x) => { x.tracks = []; if ("stages" in x) x.stages = []; });
    c.render();
    // ثبات الشريط عند التمرير
    const gb = b.querySelector(".cc-gbar");
    ok("شريط النطاق ثابت (position: sticky) تحت الشريط العلوي", !!gb && getComputedStyle(gb).position === "sticky", gb && getComputedStyle(gb).position);
    const sp = document.createElement("div"); sp.id = "tk-spacer"; sp.style.height = "3000px"; (b.querySelector(".cc-app") || b).appendChild(sp);   // داخل حاوية الشريط ليثبت عند التمرير
    window.scrollTo(0, 2200); await wait(250);   // أبعد من موضع الشريط الأصلي ليبلغ حدّ الثبات
    const gr = b.querySelector(".cc-gbar").getBoundingClientRect(), tb = document.querySelector(".topbar"), tbh = tb ? tb.getBoundingClientRect().height : 0;
    ok("بعد التمرير يبقى الشريط ظاهراً أعلى الصفحة", gr.top >= 0 && gr.top <= tbh + 40 && window.scrollY > 300, JSON.stringify({ top: gr.top, tbh, y: window.scrollY }));
    sp.remove(); window.scrollTo(0, 0);
    // حفظ النطاق واستعادته
    b.querySelector('.cc-pill[data-gk="stages"]').click(); await wait(100);
    [...b.querySelectorAll('[data-sc="stages"]')].find((x) => x.value === "المرحلة الثالثة").click(); await wait(150);
    const saved = JSON.parse(localStorage.getItem("tamkeen:cc-scope") || "null");
    ok("اختيار المرحلة يُحفظ على الجهاز", !!saved && saved.s.includes("المرحلة الثالثة"), JSON.stringify(saved));
    [c.state.sel, c.state.mis, c.state.cmp, c.state.sib, c.state.dq, c.state.grp, c.state.imp, c.state.att, c.state.sig, c.state.xl, c.state.pledge].forEach((x) => { x.tracks = []; if ("stages" in x) x.stages = []; }); c.state.groups = [];
    App.centerCmd._scope.load(); c.render();
    ok("يعود النطاق المحفوظ عند فتح الصفحة (المرحلة الثالثة في الشريط وفي إعدادات الأدوات)", /الثالثة/.test(b.querySelector('.cc-pill[data-gk="stages"]').textContent) && c.state.att.stages.includes("المرحلة الثالثة") && c.state.sel.stages.includes("الثالث"), JSON.stringify([c.state.att.stages, c.state.sel.stages]));
    b.querySelector('[data-cc="gclear"]').click(); await wait(150);
    ok("«مسح الكل» يمسح النطاق المحفوظ أيضاً", (JSON.parse(localStorage.getItem("tamkeen:cc-scope") || "{}").s || []).length === 0, localStorage.getItem("tamkeen:cc-scope"));
    // الأكثر استعمالاً
    const go = async (m) => { b.querySelector('.cc-modes button[data-m="' + m + '"]').click(); await wait(150); };
    await go("dq"); await go("sign"); await go("morning");
    let chips = [...b.querySelectorAll(".cc-quick .cc-chip")].map((x) => x.dataset.m);
    ok("آخر الأدوات (الأحدث أولاً، بلا الحالية): sign ثم dq ثم report", chips.join() === "sign,dq,report", chips);
    b.querySelector('[data-cc="fav-toggle"]').click(); await wait(150);
    ok("تثبيت الأداة الحالية في المفضلة يحفظها", JSON.parse(localStorage.getItem("tamkeen:cc-fav") || "[]").join() === "morning" && /في المفضلة/.test(b.querySelector(".cc-fav").textContent), localStorage.getItem("tamkeen:cc-fav"));
    await go("attend");
    chips = [...b.querySelectorAll(".cc-quick .cc-chip")].map((x) => (x.classList.contains("fav") ? "★" : "") + x.dataset.m);
    ok("المفضلة تظهر أولاً بنجمة ثم آخر الأدوات (ثلاث)", chips.join() === "★morning,morning,sign,dq" || chips.join() === "★morning,sign,dq,morning" || (chips[0] === "★morning" && chips.length === 4), chips);
    ok("المفضلة لا تتكرر بين الأخيرة", chips.filter((x) => /morning/.test(x)).length === 1, chips);
    b.querySelector('.cc-quick .cc-chip.fav').click(); await wait(150);
    ok("النقر على مفضّلة يفتحها", c.state.mode === "morning", c.state.mode);
    b.querySelector('[data-cc="fav-toggle"]').click(); await wait(150);
    ok("إزالة النجمة تحذفها من المفضلة", JSON.parse(localStorage.getItem("tamkeen:cc-fav") || "[]").length === 0, localStorage.getItem("tamkeen:cc-fav"));
    ["tamkeen:cc-scope", "tamkeen:cc-recent", "tamkeen:cc-fav"].forEach((k) => localStorage.removeItem(k));
    c.state.mode = "report"; c.render(); location.hash = "#dashboard";
  }

  // متى جُلبت البيانات + «حدّث هذه الأداة فقط» بقراءة جديدة لا من الذاكرة
  {
    location.hash = "#center"; await wait(300);
    c.state.wideLimit = 100000; c.state.wide = null; c.state.groups = [];
    c.state.mode = "dq"; c.state.dq = Object.assign(c.state.dq, { tracks: ["1"], stages: [], status: "", out: null, rows: null, diff: null }); c.render();
    c.state.mode = "report"; c.render(); b.querySelector('[data-cc="preload"]').click();
    for (let i = 0; i < 100 && !c.state.cache && !c.state.resultError; i++) await wait(200);
    c.state.mode = "dq"; c.render();
    b.querySelector('[data-cc="run-dq"]').click();
    for (let i = 0; i < 50 && !c.state.dq.out; i++) await wait(200); await wait(300);
    const fb = b.querySelector(".cc-fresh");
    ok("شريط «جُلبت البيانات قبل…» يظهر بعد التنفيذ", !!fb && /جُلبت البيانات/.test(fb.textContent) && /الآن|قبل/.test(fb.textContent) && !fb.classList.contains("stale"), fb && fb.textContent);
    const lgA = c.state.runLog[0] || {};
    ok("التنفيذ الأول خدمته الذاكرة المحمّلة (لا قراءة جديدة)", lgA.mode === "dq" && lgA.sent === 0, JSON.stringify(lgA));
    c.state.dq.out.at = new Date(Date.now() - 3 * 3600e3); c.render();
    ok("بيانات عمرها 3 ساعات: «قبل 3 ساعة» وتنبيه قد تكون قديمة", /قبل 3 ساعة/.test(b.querySelector(".cc-fresh").textContent) && b.querySelector(".cc-fresh").classList.contains("stale") && /قد تكون قديمة/.test(b.querySelector(".cc-fresh").textContent), b.querySelector(".cc-fresh").textContent);
    const before = c.state.dq.out;
    b.querySelector('[data-cc="refresh-mode"]').click();
    for (let i = 0; i < 50 && (c.state.dq.out === before || c.state.busy); i++) await wait(200); await wait(400);
    const lgB = c.state.runLog[0] || {};
    ok("«حدّث هذه الأداة فقط» يقرأ من النظام (sent ≥ 1) لا من الذاكرة", lgB.mode === "dq" && lgB.sent >= 1 && c.state.dq.out !== before, JSON.stringify(lgB));
    ok("بعد التحديث يعود الشريط «الآن» وتُصفَّر علامة القراءة الجديدة", /الآن/.test(b.querySelector(".cc-fresh").textContent) && c.state.forceFresh === false, [b.querySelector(".cc-fresh").textContent, c.state.forceFresh]);
    c.state.cache = null; c.state.wideLimit = 0; c.state.mode = "report"; c.render(); location.hash = "#dashboard";
  }

  // البحث الشامل (Ctrl+K) يشمل أدوات المركز وطلاب الذاكرة المحمّلة
  {
    const gsInput = document.getElementById("gs-input"), typeQ = async (q) => { gsInput.value = q; gsInput.dispatchEvent(new Event("input", { bubbles: true })); await wait(150); };
    App.search.open(); await wait(100);
    await typeQ("تقرير الصباح");
    const tool = [...document.querySelectorAll("#gs-results .gs-item")].find((x) => /تقرير الصباح/.test(x.textContent));
    ok("Ctrl+K يجد أداة «تقرير الصباح» ضمن «أدوات المركز»", !!tool && /أدوات المركز/.test(document.getElementById("gs-results").textContent), document.getElementById("gs-results").textContent.slice(0, 120));
    if (!tool) ok("تشخيص: نتائج البحث الفعلية", false, { html: document.getElementById("gs-results").textContent.slice(0, 300), idx: App.search.index().filter((x) => /أدوات/.test(x.group)).length, mode: c.state.mode, allowed: App.centerCmd.allowed() });
    else tool.click(); await wait(400);
    ok("اختيار الأداة يفتح صفحة المركز على أداتها", location.hash === "#center" && c.state.mode === "morning", JSON.stringify([location.hash, c.state.mode]));
    await typeQ("") ; document.getElementById("gs-modal").classList.remove("open");
    // بحث بمعنى الأداة لا باسمها فقط
    App.search.open(); await wait(100); await typeQ("مطابقة التوقيعات");
    ok("البحث بوصف الأداة (نماذج الناقصين) يجد مطابقة التوقيعات", [...document.querySelectorAll("#gs-results .gs-item")].some((x) => /مطابقة التوقيعات/.test(x.textContent)), "tip-search");
    document.getElementById("gs-modal").classList.remove("open");
    // طلاب الذاكرة المحمّلة
    c.state.wideLimit = 100000; c.state.wide = null; c.state.mode = "report"; c.render();
    b.querySelector('[data-cc="preload"]').click();
    for (let i = 0; i < 100 && !c.state.cache && !c.state.resultError; i++) await wait(200);
    const first = c.state.cache && c.state.cache.items[0] && c.state.cache.items[0].rows[0];
    const idx = c.state.cache ? App.centerCmd.searchIndex().filter((x) => /طلاب/.test(x.group)) : [];
    ok("طلاب الذاكرة المحمّلة يظهرون في فهرس البحث بلا قراءة جديدة", idx.length > 0, idx.length);
    if (idx.length) {
      App.search.open(); await wait(100); await typeQ(idx[0].title.split(" ")[0] + " " + (idx[0].title.split(" ")[1] || ""));
      const st = [...document.querySelectorAll("#gs-results .gs-item")].find((x) => /طلاب \(الذاكرة/.test(x.closest(".gs-group").textContent));
      ok("بحث باسم طالب في الذاكرة يجده", !!st, document.getElementById("gs-results").textContent.slice(0, 120));
      if (st) { st.click(); await wait(400); ok("اختيار الطالب يفتح «ملف الطالب» مع اسمه في خانة البحث (بلا قراءة تلقائية)", c.state.mode === "student" && !!c.state.stu.q && c.state.stu.q.includes(idx[0].title.split(" ")[0]) && !c.state.stu.out, JSON.stringify([c.state.mode, c.state.stu.q, !!c.state.stu.out])); }
      document.getElementById("gs-modal").classList.remove("open");
    }
    c.state.cache = null; c.state.wideLimit = 0; c.state.mode = "report"; c.render(); location.hash = "#dashboard";
  }

  // ذاكرة تصحيحات المطابقة: ما ربطتَه يدوياً يُعرَف تلقائياً في الأوراق التالية، و«ليس هو» يُحظر
  {
    const oldRun = agent.run, oldConfirm = window.confirm; window.confirm = () => true;
    agent.run = async (cmds) => ({ results: cmds.map((cm) => ({ type: "list", label: cm.label, params: cm.params, heads: ["الاسم", "رقم الطالب", "المجموعة", "رقم الهوية", "الجوال"], rows: [
      { cells: ["ريم سالم", "7002", "G1", "9000000001", ""] }, { cells: ["سلمى ياسر", "7003", "G1", "9000000003", ""] } ] })) });
    App.centerCmd._sig.clear(); App.centerCmd._sig.learn.clear();
    const mk = (id, name) => ({ id, file: "f", name, nid: "", phone: "", signed: true, conf: 0.9, keep: true });
    c.state.mode = "sign"; c.state.groups = []; c.state.wideLimit = 100000; c.state.wide = null;
    c.state.sig = Object.assign(c.state.sig, { tracks: ["1"], stages: [], status: "3", files: [], failed: [], manual: {}, lookups: {}, reg: null, rows: [mk("a1", "نجود ابو العلا")] }); c.render();
    b.querySelector('[data-cc="run-sig"]').click();
    for (let i = 0; i < 60 && !c.state.sig.reg && !c.state.resultError; i++) await wait(100); await wait(400);
    const sel = b.querySelector('[data-sig-assign="a1"]');
    ok("الاسم المقروء الخاطئ يظهر غير مطابق (يمكن ربطه يدوياً)", !!sel && /ريم سالم/.test(b.querySelector('[data-tblbox="sig-miss"]').textContent), "orphan");
    sel.value = c.state.sig.reg.find((r) => r.name === "ريم سالم").key; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(250);
    const lr = App.centerCmd._sig.learn.get();
    ok("الربط اليدوي يُحفظ في ذاكرة التصحيحات", Object.values(lr).some((x) => x.n === "ريم سالم"), JSON.stringify(lr));
    // ورقة جديدة بالاسم المقروء نفسه: تُربط تلقائياً بلا تدخل
    c.state.sig.manual = {}; c.state.sig.rows = [mk("b1", "نجود ابو العلا")]; c.render(); await wait(150);
    const missTxt = (b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent || "";
    ok("الاسم نفسه في ورقة لاحقة يُعرَف تلقائياً (ريم وقّعت، وسلمى فقط لم توقّع)", !/ريم سالم/.test(missTxt) && /سلمى ياسر/.test(missTxt) && /من تصحيح سابق لك/.test(b.querySelector('[data-tblbox="sig-all"]').textContent), missTxt.slice(0, 100));
    // حظر «ليس هو»
    const reg1 = c.state.sig.reg.find((r) => r.name === "ريم سالم");
    App.centerCmd._sig.learn.block("نجود ابو العلا", reg1); c.render(); await wait(150);
    ok("بعد «ليس هو» لا يُربط الاسم بها ثانية", /ريم سالم/.test((b.querySelector('[data-tblbox="sig-miss"]') || {}).textContent || ""), "blocked");
    ok("الحظر يلغي التعلّم السابق لذلك الربط", !Object.values(App.centerCmd._sig.learn.get()).some((x) => x.r === reg1.key), JSON.stringify(App.centerCmd._sig.learn.get()));
    // مسح الذاكرة
    b.querySelector('[data-cc="sig-learn-clear"]').click(); await wait(200);
    ok("زر «امسح الذاكرة» يفرّغها", Object.keys(App.centerCmd._sig.learn.get()).length === 0, "cleared");
    App.centerCmd._sig.clear(); agent.run = oldRun; window.confirm = oldConfirm; c.state.mode = "report"; c.state.wideLimit = 0; c.render();
  }

  // تقرير الشهر الموحّد: حضور + استبيانات (+ توقيعات) لكل مسار في مستند واحد
  {
    location.hash = "#center"; await wait(300);
    c.state.groups = []; c.state.wideLimit = 100000; c.state.wide = null; c.state.mode = "monthly";
    c.state.monthly = Object.assign(c.state.monthly, { tracks: [], stages: [], month: "2026-11", mis: true, sig: false, out: null });
    c.state.att = Object.assign(c.state.att, { tracks: [], stages: [], out: null, thr: 3 }); c.state.mis.out = null; c.state.sig.reg = null; c.state.sig.rows = null; c.render();
    const mbtn = b.querySelector('.cc-mgroup button[data-m="monthly"]');
    ok("تبويب «تقرير الشهر» في مجموعة «الطلاب والتقارير» مع الشرح", !!mbtn && /مستند شهري/.test(mbtn.dataset.tip || "") && !!b.querySelector('[data-mon="month"]') && !!b.querySelector('[data-cc="run-monthly"]'), JSON.stringify({ btn: !!mbtn, tip: mbtn && (mbtn.dataset.tip || "").slice(0, 40), month: !!b.querySelector('[data-mon="month"]'), run: !!b.querySelector('[data-cc="run-monthly"]'), mode: c.state.mode }));
    const rg = App.centerCmd._monthly.range("2026-11");
    ok("فترة الشهر: من أوله إلى آخره (أو اليوم إن لم ينتهِ)", rg.from === "2026-11-01" && (rg.to === "2026-11-30" || rg.to <= App.ui.todayISO()), JSON.stringify(rg));
    calls.length = 0; b.querySelector('[data-cc="run-monthly"]').click();
    for (let i = 0; i < 120 && !c.state.monthly.out && !c.state.resultError; i++) await wait(200); await wait(400);
    const mo = c.state.monthly.out;
    ok("التقرير يُعدّ من الحضور والاستبيانات بلا خطأ", !!mo && mo.doc.tracks >= 1 && mo.d.sources.att && mo.d.sources.mis && !mo.d.sources.sig, JSON.stringify({ err: c.state.resultError, tracks: mo && mo.doc.tracks }));
    ok("جدول الملخص والأزرار تظهر", !!b.querySelector('[data-tblbox="mon-sum"]') && ["mon-print", "mon-word", "mon-xlsx", "mon-copy"].every((a) => !!b.querySelector('[data-cc="' + a + '"]')), "result");
    const sumRows = b.querySelectorAll('[data-tblbox="mon-sum"] tbody tr').length;
    ok("صف لكل مسار وصف الإجمالي", sumRows === mo.doc.tracks + 1, [sumRows, mo.doc.tracks]);
    ok("المستند: عنوان بالشهر العربي وفاصل صفحة لكل مسار", mo.doc.blocks[0].text === "التقرير الشهري — نوفمبر 2026" && mo.doc.blocks.filter((x) => x.kind === "pagebreak").length === mo.doc.tracks, mo.doc.blocks[0].text);
    // Word على الترويسة + الطباعة بلا خلل
    await App.docx.load();
    const bytes = new Uint8Array(await App.docx.build(mo.doc.blocks).arrayBuffer()), txt = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    ok("ملف Word يحوي العنوان والملخص", /التقرير الشهري/.test(txt) && /نوفمبر 2026/.test(txt) && /الإجمالي/.test(txt), { len: bytes.length });
    const hostM = document.createElement("div"); hostM.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size"; document.body.appendChild(hostM);
    const pcM = App.docRender.paginate(hostM, mo.doc.blocks); hostM.remove();
    ok("التقسيم إلى صفحات: لا أقل من صفحة لكل مسار وملخص", pcM >= mo.doc.tracks + 1, pcM);
    // نسخ الملخص
    let cpS = ""; const ocS = navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: { writeText: async (x) => { cpS = x; } }, configurable: true });
    b.querySelector('[data-cc="mon-copy"]').click(); await wait(200);
    ok("نسخ الملخص: عنوان وسطر لكل مسار", /^\*التقرير الشهري نوفمبر 2026\*/.test(cpS) && /• /.test(cpS), cpS.slice(0, 120));
    try { Object.defineProperty(navigator, "clipboard", { value: ocS, configurable: true }); } catch (e) { /* */ }
    // تغيير الشهر يمسح النتيجة
    const mi = b.querySelector('[data-mon="month"]'); mi.value = "2026-10"; mi.dispatchEvent(new Event("change", { bubbles: true })); await wait(200);
    ok("تغيير الشهر يمسح التقرير السابق", !c.state.monthly.out && !b.querySelector('[data-tblbox="mon-sum"]'), c.state.monthly.month);
    c.state.wideLimit = 0; c.state.mode = "report"; c.render(); location.hash = "#dashboard";
  }

  return R;
}
