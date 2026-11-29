/* مراحل التقارير: الأسبوعي والشهري والربعي والشامل — ما المطلوب في كل تقرير، ومتى، وما أنجزتَه منه.
   لكل تقرير فترة حالية وموعد تسليم، ومراحل (جمع البيانات ← التحقق ← التحليل ← الكتابة ← التسليم) تبدأ كلٌّ منها قبل الموعد بعدد أيام.
   القوائم الافتراضية مسودة مقترحة تُعدَّل من الصفحة (إضافة بند، إخفاء بند، مواعيد التسليم)، وما تُنجزه يُحفظ لكل فترة على حدة،
   ويُزامَن مع الخادم ضمن الإعدادات (reportGuide) فيراه الفريق على كل جهاز. */
(function (App) {
  const { store, ui } = App;
  const esc = (s) => ui.esc(String(s == null ? "" : s));
  const DAY = 86400000;

  /* tool: «center:أداة» تفتح أداة في أوامر نظام المركز، وغيرها صفحة في الموقع */
  const DEF = [
    { k: "weekly", t: "التقرير الأسبوعي", ico: "date_range", sub: "متابعة سير التدريب خلال الأسبوع: الحضور والغياب والاستبيانات وما يحتاج تدخّلاً", stages: [
      { t: "جمع البيانات", at: 4, items: [
        { id: "w1", t: "اقرأ الحضور والغياب لأيام الأسبوع", tool: "center:attend" },
        { id: "w2", t: "استخرج من لم يُكمل الاستبيانات والتعهد (اختر ما يلزم معاً)", tool: "center:missing" },
        { id: "w3", t: "سجّل الوارد والصادر الجديد للأسبوع", tool: "registry" }] },
      { t: "المتابعة والتحقق", at: 2, items: [
        { id: "w4", t: "راجع المنذَرين ومن وصل إلى حد الغياب وتواصل معهم", tool: "center:attend" },
        { id: "w5", t: "أرسل تذكير الاستبيانات للناقصين (ملف التذكير أو واتساب)", tool: "center:missing" },
        { id: "w6", t: "طابِق أوراق التوقيع الجديدة وعالج الأسماء غير المعروفة", tool: "center:sign" }] },
      { t: "الإعداد والتسليم", at: 0, items: [
        { id: "w7", t: "اكتب ملخص الأسبوع: الحضور، والغياب، والإنجاز، والمشكلات وحلولها", tool: "letters" },
        { id: "w8", t: "أرسله للمدير واحفظ نسخته في الصادر", tool: "registry" }] }] },
    { k: "monthly", t: "التقرير الشهري (الإحصائي)", ico: "calendar_month", sub: "تحليل حضور المستفيدين: حسب المسار والجنس والوضع الصحي والحالة الاجتماعية والدخل والمنطقة، مع الخلاصة والتوصيات", stages: [
      { t: "جمع البيانات", at: 6, items: [
        { id: "m1", t: "اقرأ حضور الشهر كاملاً", tool: "center:attend" },
        { id: "m2", t: "أكمل البيانات الناقصة للطلاب (الحالة الاجتماعية، الدخل، المحافظة…)", tool: "center:gaps" },
        { id: "m3", t: "اكتب الناقص في النظام من ملف Excel المعبّأ", tool: "center:write" },
        { id: "m4", t: "طابِق توقيعات نماذج الشهر", tool: "center:sign" }] },
      { t: "التحليل", at: 3, items: [
        { id: "m5", t: "أعداد الحضور حسب المسار (ذكور / إناث / إجمالي)" },
        { id: "m6", t: "التوزيع حسب الجنس، والوضع الصحي، والحالة الاجتماعية، ومستوى الدخل، والمنطقة" },
        { id: "m7", t: "قارن بالشهر السابق (من تحسّن ومن ساء)", tool: "center:attend" }] },
      { t: "الكتابة", at: 1, items: [
        { id: "m8", t: "أنشئ «تقرير الشهر» الموحّد لكل مسار", tool: "center:monthly" },
        { id: "m9", t: "اكتب المقدمة والخلاصة والتوصيات على الترويسة", tool: "letters" }] },
      { t: "المراجعة والتسليم", at: 0, items: [
        { id: "m10", t: "راجع المجاميع: فئات الحالة الاجتماعية والدخل تساوي إجمالي الحضور" },
        { id: "m11", t: "اعتماد المدير وتوقيعه" },
        { id: "m12", t: "أرسله للجهة المانحة وسجّله في الصادر", tool: "registry" }] }] },
    { k: "quarterly", t: "التقرير الربعي", ico: "event_repeat", sub: "تقدّم المشروع خلال ثلاثة أشهر مقابل الخطة: المؤشرات وقياس الأثر والإنجاز والمشكلات", stages: [
      { t: "التجميع", at: 10, items: [
        { id: "q1", t: "اجمع التقارير الشهرية الثلاثة للربع", tool: "registry" },
        { id: "q2", t: "اقرأ إحصاءات قياس الأثر (قبلي / بعدي) للربع", tool: "center:impact" },
        { id: "q3", t: "استخرج جاهزية التخرج ونِسب الإنجاز", tool: "center:grad" }] },
      { t: "المؤشرات", at: 6, items: [
        { id: "q4", t: "المؤشرات مقابل الخطة: المستفيدون، ساعات التدريب، نسب الحضور" },
        { id: "q5", t: "نِسب الفئات المستهدفة: النساء، ذوو الإعاقة، معدومو الدخل" },
        { id: "q6", t: "المجموعات والمدربون: التوزيع والحمل والالتزام", tool: "center:groups" }] },
      { t: "التحليل والكتابة", at: 3, items: [
        { id: "q7", t: "المشكلات والتحديات وحلولها، والدروس المستفادة" },
        { id: "q8", t: "الجرد والمستلزمات وكشوف الضيافة للربع", tool: "inventory" },
        { id: "q9", t: "اكتب التقرير على الترويسة", tool: "letters" }] },
      { t: "المراجعة والتسليم", at: 0, items: [
        { id: "q10", t: "مراجعة الأرقام مع التقارير الشهرية واعتماد المدير" },
        { id: "q11", t: "أرسله للجهة المانحة وسجّله في الصادر", tool: "registry" }] }] },
    { k: "achieve", t: "تقرير الإنجازات", ico: "military_tech", sub: "ما أُنجز في الفترة مقابل الخطة: الأنشطة والتدريب، والمستفيدون، والنتائج، وقصص النجاح، والتحديات والخطوات القادمة", stages: [
      { t: "رصد الإنجازات", at: 7, items: [
        { id: "a1", t: "الأنشطة التدريبية المنفّذة: عدد الجلسات والحضور في الفترة", tool: "center:attend" },
        { id: "a2", t: "المستفيدون الذين أتمّوا متطلباتهم (جاهزية التخرج)", tool: "center:grad" },
        { id: "a3", t: "نتائج قياس الأثر للفترة (قبلي / بعدي)", tool: "center:impact" },
        { id: "a4", t: "المجموعات والمدربون العاملون في الفترة", tool: "center:groups" }] },
      { t: "التوثيق", at: 4, items: [
        { id: "a5", t: "اجمع صور الأنشطة وقصص النجاح (بموافقات التصوير)" },
        { id: "a6", t: "الفعاليات والزيارات والاجتماعات المهمة في الفترة" },
        { id: "a7", t: "المراسلات والقرارات المهمة (الوارد والصادر)", tool: "registry" }] },
      { t: "الصياغة", at: 2, items: [
        { id: "a8", t: "الإنجازات مقابل الخطة: المخطط، والمنفّذ، ونسبة الإنجاز" },
        { id: "a9", t: "التحديات وكيف عولجت، والخطوات القادمة" },
        { id: "a10", t: "اكتب التقرير على الترويسة مع الصور", tool: "letters" }] },
      { t: "الاعتماد والتسليم", at: 0, items: [
        { id: "a11", t: "مراجعة الأرقام مع التقارير الأخرى للفترة واعتماد المدير" },
        { id: "a12", t: "أرسله للجهة المعنية وسجّله في الصادر", tool: "registry" }] }] },
    { k: "final", t: "التقرير الشامل (الختامي)", ico: "summarize", sub: "حصيلة المشروع كاملاً بعد نهاية التدريب: الأرقام التراكمية والأثر والتخرج وقصص النجاح والدروس", stages: [
      { t: "اكتمال البيانات", at: 21, items: [
        { id: "f1", t: "أكمل البيانات الناقصة لكل الطلاب في كل المراحل", tool: "center:gaps" },
        { id: "f2", t: "تأكد من إكمال الاستبيانات الثلاثة والتعهد (التقرير الشامل)", tool: "center:missing" },
        { id: "f3", t: "طابِق كل أوراق التوقيع والتعهدات", tool: "center:sign" }] },
      { t: "الأثر والتخرج", at: 14, items: [
        { id: "f4", t: "قياس الأثر النهائي (قبلي مقابل بعدي) لكل مسار", tool: "center:impact" },
        { id: "f5", t: "قائمة المتخرجين وجاهزيتهم وشهاداتهم", tool: "center:grad" },
        { id: "f6", t: "اجمع قصص النجاح والصور (بموافقات التصوير)" }] },
      { t: "الحصيلة", at: 7, items: [
        { id: "f7", t: "المؤشرات التراكمية مقابل أهداف المشروع" },
        { id: "f8", t: "ملخص التقارير الشهرية والربعية", tool: "registry" },
        { id: "f9", t: "الدروس المستفادة والتوصيات للمراحل القادمة" }] },
      { t: "الإخراج والتسليم", at: 0, items: [
        { id: "f10", t: "الملاحق: كشوف الحضور، والتوقيعات، والتعهدات، والجرد", tool: "converter" },
        { id: "f11", t: "اكتب التقرير على الترويسة واعتمده", tool: "letters" },
        { id: "f12", t: "أرسله للجهة المانحة وسجّله في الصادر", tool: "registry" }] }] },
  ];

  /* ما يستطيع النظام جمعه بنفسه: أدوات قراءة من نظام المركز تُشغَّل بفترة التقرير. «تنفيذ في النظام» كتابة فلا تُجمع أبداً */
  const AUTO_TOOLS = { "center:attend": "attend", "center:missing": "missing", "center:gaps": "gaps", "center:impact": "impact", "center:grad": "grad", "center:groups": "groups", "center:monthly": "monthly" };
  const DEFAULT_AUTO = new Set(["w1", "w2", "m1", "m2", "m8", "q2", "q3", "q6", "a1", "a2", "a3", "f1", "f2", "f4", "f5"]);   // بنود جمع البيانات؛ والمراجعة والتواصل يدوية
  const guide = () => {
    const s = store.get();
    s.reportGuide = s.reportGuide || {};
    const g = s.reportGuide;
    g.checks = g.checks || {}; g.extra = g.extra || {}; g.hidden = g.hidden || [];
    g.auto = g.auto || {}; g.autoLog = g.autoLog || {}; g.autoRuns = g.autoRuns || {};
    g.autoSchedule = Object.assign({ on: false, hour: 8 }, g.autoSchedule || {});
    g.due = Object.assign({ weekDay: 4, monthPlus: 3, quarterPlus: 7, finalDate: "", achType: "monthly" }, g.due || {});
    return g;
  };
  const save = () => { if (store.save) store.save(); };
  let editing = false, openK = "";

  /* ===== التواريخ: كلها عند الظهيرة بالتوقيت المحلي حتى لا يزحزحها فرق التوقيت ===== */
  const atNoon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const addDays = (d, n) => atNoon(new Date(d.getTime() + n * DAY));
  const fromIso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null; };
  const daysBetween = (a, b) => Math.round((atNoon(b) - atNoon(a)) / DAY);
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const fmtD = (d) => d.getDate() + " " + MONTHS[d.getMonth()];

  /* الفترة الحالية لكل تقرير وموعد تسليمه: التقرير «الحالي» هو أقرب تقرير لم يمضِ موعده */
  function period(k, today) {
    const g = guide(), t = atNoon(today || new Date());
    if (k === "achieve") {   // تقرير الإنجازات: بدورية تختارها (أسبوعي/شهري/ربعي) وبمواعيد ذلك التقرير
      const base = period(["weekly", "monthly", "quarterly"].includes(g.due.achType) ? g.due.achType : "monthly", today);
      return Object.assign({}, base, { label: "إنجازات " + base.label.replace(/^شهر /, "شهر ") });
    }
    if (k === "weekly") {
      const wd = Number(g.due.weekDay), due = addDays(t, (wd - t.getDay() + 7) % 7);
      return { key: iso(due), due, start: addDays(due, -5), end: due, label: "الأسبوع " + fmtD(addDays(due, -5)) + " – " + fmtD(due) };
    }
    if (k === "monthly") {
      const plus = Number(g.due.monthPlus);
      const endOf = (y, m) => new Date(y, m + 1, 0, 12);
      let y = t.getFullYear(), m = t.getMonth() - 1; if (m < 0) { m = 11; y--; }
      if (t > addDays(endOf(y, m), plus)) { y = t.getFullYear(); m = t.getMonth(); }
      return { key: y + "-" + String(m + 1).padStart(2, "0"), due: addDays(endOf(y, m), plus), start: new Date(y, m, 1, 12), end: endOf(y, m), label: "شهر " + MONTHS[m] + " " + y };
    }
    if (k === "quarterly") {
      const plus = Number(g.due.quarterPlus);
      const qEnd = (y, q) => new Date(y, q * 3 + 3, 0, 12);
      let y = t.getFullYear(), q = Math.floor(t.getMonth() / 3) - 1; if (q < 0) { q = 3; y--; }
      if (t > addDays(qEnd(y, q), plus)) { y = t.getFullYear(); q = Math.floor(t.getMonth() / 3); }
      return { key: y + "-Q" + (q + 1), due: addDays(qEnd(y, q), plus), start: new Date(y, q * 3, 1, 12), end: qEnd(y, q), label: "الربع " + ["الأول", "الثاني", "الثالث", "الرابع"][q] + " " + y + " (" + MONTHS[q * 3] + " – " + MONTHS[q * 3 + 2] + ")" };
    }
    const due = fromIso(g.due.finalDate);
    return { key: "final", due, start: null, label: due ? "نهاية المشروع — التسليم " + fmtD(due) + " " + due.getFullYear() : "حدّد موعد تسليم التقرير الشامل" };
  }

  /* القوائم بعد التعديل: البنود المخفية تُستبعد، وما أضفتَه يُلحق بمرحلته */
  function stagesOf(r) {
    const g = guide();
    return r.stages.map((s, i) => ({ t: s.t, at: s.at, items: s.items.filter((x) => !g.hidden.includes(x.id)).concat(((g.extra[r.k] || {})[i] || [])) }));
  }
  const ck = (r, p, id) => r.k + "|" + p.key + "|" + id;

  /* ===== يجمعه النظام أم يدوي؟ لكل بند قادر (أداة قراءة) اختيارك، وافتراضياً بنود جمع البيانات ===== */
  const canAuto = (x) => !!AUTO_TOOLS[x.tool];
  const isAuto = (x) => canAuto(x) && (guide().auto[x.id] !== undefined ? !!guide().auto[x.id] : DEFAULT_AUTO.has(x.id));
  const autoItems = (r) => stagesOf(r).flatMap((s) => s.items).filter(isAuto);
  let running = "", runMsg = "";
  /* بارامترات الفترة للأدوات: من بداية الفترة إلى نهايتها (أو اليوم إن لم تنتهِ)، والشهر للتقرير الشهري */
  function paramsOf(r, p) {
    if (!p.start) return {};
    const t = atNoon(new Date()), to = p.end && p.end < t ? p.end : t;
    return { from: iso(p.start), to: iso(to), month: r.k === "monthly" ? p.key : iso(to).slice(0, 7) };
  }
  /* يشغّل أدوات البنود «يجمعه النظام» واحدة بعد أخرى (الأداة المكررة مرة واحدة)، ويؤشّر ما نجح ويسجّل ما تعذّر */
  async function gather(k, viaSchedule) {
    const r = DEF.find((x) => x.k === k), cc = App.centerCmd;
    if (!r || running) return;
    if (!cc || !cc.autoGather) return ui.toast("أوامر نظام المركز غير محمّلة");
    if (!(App.centerAgent && App.centerAgent.isReady())) { if (!viaSchedule) ui.toast("إضافة «وكيل تمكين» غير متصلة: افتح نظام المركز وسجّل دخولك ثم أعد المحاولة"); return; }
    const g = guide(), p = period(k), items = autoItems(r), modes = [...new Set(items.map((x) => AUTO_TOOLS[x.tool]))];
    if (!modes.length) return ui.toast("لا بنود «يجمعه النظام» في هذا التقرير");
    running = k; let ok = 0;
    const TL = { attend: "الحضور والغياب", missing: "الاستبيانات والتعهد", gaps: "البيانات الناقصة", impact: "قياس الأثر", grad: "جاهزية التخرج", groups: "المجموعات والمدربون", monthly: "تقرير الشهر" };
    try {
      for (let i = 0; i < modes.length; i++) {
        const m = modes[i]; runMsg = "جارٍ جمع " + TL[m] + " (" + (i + 1) + " من " + modes.length + ")…"; render();
        let err = "";
        try {
          const step = () => cc.autoGather(m, paramsOf(r, p));
          await (viaSchedule ? App.centerAgent.scheduled(step) : step());
          ok++;
        } catch (e) { err = (e && e.message) || String(e); }
        const at = new Date().toISOString();
        items.filter((x) => AUTO_TOOLS[x.tool] === m).forEach((x) => { const key = ck(r, p, x.id); g.autoLog[key] = { at, ok: !err, err: err.slice(0, 160), by: viaSchedule ? "schedule" : "click" }; if (!err) g.checks[key] = g.checks[key] || at; });
        save();
        if (/الإضافة|الجلسة|وكيل|سجّل دخولك/.test(err)) break;   // لا جدوى من بقية الخطوات بلا اتصال
      }
    } finally { running = ""; runMsg = ""; }
    g.autoRuns[k + "|" + p.key] = { at: new Date().toISOString(), by: viaSchedule ? "schedule" : "click", ok, of: modes.length };
    save(); render();
    ui.toast((viaSchedule ? "جمع تلقائي — " : "") + r.t + ": جُمع " + ok + " من " + modes.length + (ok < modes.length ? " (راجع ما تعذّر)" : " ✓"));
  }
  /* الجمع في موعد: كل 5 دقائق يفحص — مفعَّل؟ بعد الساعة المحددة؟ الإضافة متصلة ولا أداة تعمل؟ — ثم أول تقرير بدأت مرحلة
     «جمع البيانات» لفترته ولم يُجمع لها بعد، تقرير واحد في كل فحص. تُسجَّل الفترة قبل البدء حتى لا يكررها جهاز آخر. */
  function tick() {
    const g = guide(), now = new Date();
    if (!g.autoSchedule.on || running || now.getHours() < Number(g.autoSchedule.hour)) return;
    if (!(App.centerAgent && App.centerAgent.isReady()) || !App.centerCmd || (App.centerCmd.busy && App.centerCmd.busy())) return;
    for (const r of DEF) {
      const s = state(r), first = s.stages[0];
      if (!s.p.due || !first || !first.startAt || now < first.startAt || atNoon(now) > s.p.due) continue;
      if (g.autoRuns[r.k + "|" + s.p.key] || !autoItems(r).length) continue;
      g.autoRuns[r.k + "|" + s.p.key] = { at: now.toISOString(), by: "schedule", ok: 0, of: 0, started: true }; save();
      gather(r.k, true);
      return;
    }
  }
  let booted = false;
  function boot() { if (booted) return; booted = true; setTimeout(tick, 30000); setInterval(tick, 5 * 60000); }
  function state(r, today) {
    const p = period(r.k, today), g = guide(), t = atNoon(today || new Date());
    const stages = stagesOf(r).map((s) => {
      const startAt = p.due ? addDays(p.due, -s.at) : null;
      const done = s.items.filter((x) => g.checks[ck(r, p, x.id)]).length;
      const st = done === s.items.length && s.items.length ? "done" : !p.due ? "idle" : t > p.due ? "late" : t >= startAt ? "now" : "soon";
      return Object.assign({}, s, { startAt, done, st });
    });
    const total = stages.reduce((a, s) => a + s.items.length, 0), done = stages.reduce((a, s) => a + s.done, 0);
    return { p, stages, total, done, left: p.due ? daysBetween(t, p.due) : null };
  }

  const TOOL_L = { "center:attend": "الحضور والغياب", "center:missing": "استبيانات وتعهدات", "center:sign": "مطابقة التوقيعات", "center:gaps": "بيانات ناقصة", "center:write": "تنفيذ في النظام", "center:monthly": "تقرير الشهر", "center:impact": "قياس الأثر", "center:grad": "جاهزية التخرج", "center:groups": "المجموعات والمدربون", registry: "الوارد والصادر", letters: "المراسلات", inventory: "جرد المسارات", converter: "المحوّل" };
  const leftText = (n) => (n == null ? "بلا موعد" : n < 0 ? "متأخر " + ui.fmt(-n) + " يوماً" : n === 0 ? "يُسلَّم اليوم" : n === 1 ? "يُسلَّم غداً" : "باقٍ " + ui.fmt(n) + " أيام");
  const whenText = (at) => { const d = new Date(at); return isNaN(d) ? "" : d.toLocaleString("ar", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
  const tone = (n, pct) => (pct === 100 ? "ok" : n == null ? "idle" : n < 0 ? "bad" : n <= 2 ? "warn" : "info");
  const ST_L = { done: "✓ أُنجزت", now: "الآن", late: "متأخرة", soon: "لاحقاً", idle: "—" };

  function render() {
    const el = document.getElementById("rg-body"); if (!el) return;
    const g = guide(), all = DEF.map((r) => ({ r, s: state(r) }));
    // ما المطلوب الآن: المرحلة الجارية (أو المتأخرة) في كل تقرير وبنودها الباقية
    const nowCards = all.map(({ r, s }) => {
      const cur = s.stages.find((x) => x.st === "late" || x.st === "now"), pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
      const rest = cur ? cur.items.filter((x) => !g.checks[ck(r, s.p, x.id)]) : [];
      return `<button type="button" class="rg-now rg-${tone(s.left, pct)}" data-rg-open="${r.k}"><span class="material-symbols-outlined" aria-hidden="true">${r.ico}</span>
        <span class="rg-now-t"><b>${esc(r.t)}</b><small>${esc(s.p.label)}</small></span>
        <span class="rg-now-d"><b>${esc(pct === 100 ? "مكتمل ✓" : leftText(s.left))}</b><small>${cur ? "المرحلة: " + esc(cur.t) + " — باقٍ " + ui.fmt(rest.length) + " بنود" : pct === 100 ? "" : s.p.due ? "لم تبدأ مراحله بعد" : ""}</small></span>
        <span class="rg-bar"><i style="width:${pct}%"></i></span></button>`;
    }).join("");
    const card = ({ r, s }) => {
      const pct = s.total ? Math.round((s.done / s.total) * 100) : 0, open = openK === r.k || (!openK && r.k === "weekly");
      return `<details class="card rg-card" data-rg-k="${r.k}" ${open ? "open" : ""}><summary><span class="ph-ico material-symbols-outlined" aria-hidden="true">${r.ico}</span>
          <span class="rg-h"><b>${esc(r.t)}</b><small>${esc(r.sub)}</small></span>
          <span class="rg-meta"><span class="rg-pill rg-${tone(s.left, pct)}">${esc(pct === 100 ? "مكتمل ✓" : leftText(s.left))}</span><small>${esc(s.p.label)}${s.p.due ? " · التسليم " + esc(fmtD(s.p.due)) : ""}</small><span class="rg-bar"><i style="width:${pct}%"></i></span><small>${ui.fmt(s.done)} من ${ui.fmt(s.total)}</small></span></summary>
        ${r.k === "final" && !s.p.due ? `<p class="cc-alert warn">حدّد موعد تسليم التقرير الشامل من «مواعيد التسليم» أعلاه لتظهر مواعيد مراحله.</p>` : ""}
        ${((n, last) => (n ? `<div class="rg-gather"><button type="button" class="btn navy small" data-rg-gather="${r.k}" ${running ? "disabled" : ""}><span class="material-symbols-outlined btn-ico" aria-hidden="true">bolt</span>اجمع بيانات هذا التقرير الآن (${ui.fmt(n)} ${n === 1 ? "أداة" : "أدوات"})</button>
          <span class="cc-note">${running === r.k ? "⏳ " + esc(runMsg) : last ? "آخر جمع لهذه الفترة: " + esc(whenText(last.at)) + (last.by === "schedule" ? " (تلقائي)" : "") + (last.of ? " — " + ui.fmt(last.ok) + " من " + ui.fmt(last.of) : "") : "يشغّل بنود «🤖 يجمعه النظام» بفترة هذا التقرير، ويؤشّر ما نجح. قراءة فقط من نظام المركز."}</span></div>` : ""))(new Set(autoItems(r).map((x) => AUTO_TOOLS[x.tool])).size, g.autoRuns[r.k + "|" + s.p.key])}
        <ol class="rg-stages">${s.stages.map((st, i) => `<li class="rg-stage rg-st-${st.st}"><div class="rg-stage-h"><b>${ui.fmt(i + 1)}. ${esc(st.t)}</b><span class="rg-st">${ST_L[st.st]}</span><small>${st.startAt ? (st.at ? "تبدأ " + esc(fmtD(st.startAt)) + " (قبل التسليم بـ" + ui.fmt(st.at) + " أيام)" : "يوم التسليم " + esc(fmtD(st.startAt))) : ""}</small><small>${ui.fmt(st.done)}/${ui.fmt(st.items.length)}</small></div>
          <ul>${st.items.map((x) => { const on = !!g.checks[ck(r, s.p, x.id)]; return `<li class="${on ? "on" : ""}"><label><input type="checkbox" data-rg-check="${esc(ck(r, s.p, x.id))}" ${on ? "checked" : ""}> <span>${esc(x.t)}</span></label>
            ${canAuto(x) ? `<button type="button" class="rg-auto${isAuto(x) ? " on" : ""}" data-rg-auto="${esc(x.id)}" title="${isAuto(x) ? "يجمعه النظام بزر «اجمع» أو في الموعد — اضغط ليصير يدوياً" : "تجمعه أنت — اضغط ليجمعه النظام"}">${isAuto(x) ? "🤖 يجمعه النظام" : "✋ يدوي"}</button>` : ""}
            ${x.tool ? `<button type="button" class="cc-link rg-tool" data-rg-tool="${esc(x.tool)}">${esc(TOOL_L[x.tool] || "افتح")} ←</button>` : ""}
            ${((lg) => (lg ? `<small class="rg-log ${lg.ok ? "ok" : "bad"}">${lg.ok ? "✓ جُمع " + esc(whenText(lg.at)) + (lg.by === "schedule" ? " تلقائياً" : "") : "✗ تعذّر الجمع: " + esc(lg.err)}</small>` : ""))(g.autoLog[ck(r, s.p, x.id)])}
            ${editing ? `<button type="button" class="cc-link rg-del" data-rg-del="${esc(r.k)}|${i}|${esc(x.id)}" title="أزل هذا البند">✕</button>` : ""}</li>`; }).join("")}</ul>
          ${editing ? `<div class="rg-add"><input type="text" data-rg-new="${r.k}|${i}" placeholder="بند جديد في «${esc(st.t)}»…"><button type="button" class="btn secondary small" data-rg-add="${r.k}|${i}">+ أضف</button></div>` : ""}</li>`).join("")}</ol>
        <div class="rg-foot"><button type="button" class="cc-link" data-rg-reset="${r.k}">إلغاء علامات هذه الفترة</button></div></details>`;
    };
    const WD = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    el.innerHTML = `<div class="card rg-nowbox"><div class="dash-section-head"><div><span class="dash-section-kicker">اليوم ${esc(fmtD(new Date()))}</span><h3>ما المطلوب الآن</h3><p>المرحلة الجارية في كل تقرير وما بقي منها. اضغط تقريراً لتفتح مراحله.</p></div></div><div class="rg-nowgrid">${nowCards}</div></div>
      <details class="card rg-settings"><summary><b>مواعيد التسليم وتعديل القوائم</b><small>اليوم الأسبوعي، وأيام بعد نهاية الشهر والربع، وموعد التقرير الشامل</small></summary>
        <div class="cc-grid">
          <label class="cc-field"><span>التقرير الأسبوعي يُسلَّم يوم</span><select data-rg-due="weekDay">${WD.map((n, i) => `<option value="${i}" ${Number(g.due.weekDay) === i ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="cc-field"><span>الشهري: بعد نهاية الشهر بـ (أيام)</span><input type="number" min="0" max="30" data-rg-due="monthPlus" value="${esc(g.due.monthPlus)}"></label>
          <label class="cc-field"><span>الربعي: بعد نهاية الربع بـ (أيام)</span><input type="number" min="0" max="60" data-rg-due="quarterPlus" value="${esc(g.due.quarterPlus)}"></label>
          <label class="cc-field"><span>تقرير الإنجازات يُعدّ كل</span><select data-rg-due="achType">${[["weekly", "أسبوع (مع الأسبوعي)"], ["monthly", "شهر (مع الشهري)"], ["quarterly", "ربع سنة (مع الربعي)"]].map(([v, n]) => `<option value="${v}" ${g.due.achType === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="cc-field"><span>موعد تسليم التقرير الشامل</span><input type="date" data-rg-due="finalDate" value="${esc(g.due.finalDate)}"></label>
        </div>
        <fieldset class="cc-fs rg-sched"><legend>🤖 الجمع التلقائي في موعد</legend>
          <label class="cc-chk"><input type="checkbox" data-rg-sched="1" ${g.autoSchedule.on ? "checked" : ""}> <span><b>اجمع بيانات كل تقرير بنفسك عند بدء مرحلة «جمع البيانات»</b> — دون ضغطة مني، مرة لكل فترة</span></label>
          <label class="cc-field" style="max-width:260px"><span>ابتداءً من الساعة</span><select data-rg-hour="1">${[6, 7, 8, 9, 10, 11, 12, 13, 14].map((h) => `<option value="${h}" ${Number(g.autoSchedule.hour) === h ? "selected" : ""}>${h}:00</option>`).join("")}</select></label>
          <p class="cc-note">يعمل حين تكون صفحة تمكين مفتوحة (ولو في تبويب خلفي) وإضافة «وكيل تمكين» متصلة ونظام المركز مسجَّل الدخول. يقرأ فقط، ولا يكتب شيئاً. ${g.autoSchedule.on ? "<b>مفعَّل:</b> القراءات الآلية تظهر في سجلات نظام المركز باسم حسابك." : "معطَّل: لا يُقرأ شيء إلا بضغطتك."}</p>
          ${Object.keys(g.autoRuns).length ? `<details class="cc-adv"><summary><span>سجل الجمع (${ui.fmt(Object.keys(g.autoRuns).length)})</span></summary><ul class="rg-runs">${Object.entries(g.autoRuns).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).slice(0, 20).map(([k2, v]) => `<li>${esc(whenText(v.at))} — ${esc((DEF.find((x) => x.k === k2.split("|")[0]) || {}).t || k2)} (${esc(k2.split("|")[1])}) — ${v.by === "schedule" ? "تلقائي" : "بضغطتك"}${v.of ? " · " + ui.fmt(v.ok) + " من " + ui.fmt(v.of) : v.started ? " · بدأ" : ""}</li>`).join("")}</ul></details>` : ""}
        </fieldset>
        <div class="cc-row"><button type="button" class="btn ${editing ? "navy" : "secondary"} small" data-rg-edit="1">${editing ? "✓ انتهيت من التعديل" : "✎ عدّل بنود التقارير"}</button>${(g.hidden.length || Object.keys(g.extra).length) ? `<button type="button" class="cc-link" data-rg-defaults="1">أعد القوائم المقترحة كما كانت</button>` : ""}</div>
        <p class="cc-note">القوائم مسودة مقترحة مبنية على نموذج تقريرك الإحصائي الشهري وأدوات الموقع؛ عدّلها لتطابق متطلبات الجهة المانحة. ما تعدّله وما تُنجزه يُحفظ على الخادم فيراه الفريق.</p>
      </details>
      ${all.map(card).join("")}`;
  }

  function openTool(t) {
    if (/^center:/.test(t)) { location.hash = "#center"; setTimeout(() => App.centerCmd && App.centerCmd.openMode && App.centerCmd.openMode(t.slice(7)), 40); }
    else location.hash = "#" + t;
  }

  /* أقرب تسليم للوحة الرئيسية: أقل الأيام الباقية لتقرير غير مكتمل */
  function nextDue() {
    const list = DEF.map((r) => ({ r, s: state(r) })).filter(({ s }) => s.p.due && s.done < s.total).sort((a, b) => a.s.left - b.s.left);
    if (!list.length) return null;
    const { r, s } = list[0];
    return { title: r.t, left: s.left, text: leftText(s.left), done: s.done, total: s.total };
  }

  function init() {
    const el = document.getElementById("rg-body"); if (!el || el.dataset.ready) return;
    el.dataset.ready = "1";
    el.addEventListener("change", (e) => {
      const t = e.target, g = guide();
      if (t.dataset.rgCheck) { if (t.checked) g.checks[t.dataset.rgCheck] = new Date().toISOString(); else delete g.checks[t.dataset.rgCheck]; save(); return render(); }
      if (t.dataset.rgDue) { g.due[t.dataset.rgDue] = t.type === "number" ? Math.max(0, Number(t.value) || 0) : t.value; save(); return render(); }
      if (t.dataset.rgSched) {
        if (t.checked && !window.confirm("تفعيل الجمع التلقائي في موعد:\n\nسيقرأ النظام بيانات التقارير من نظام المركز بنفسه (دون ضغطة منك) عند بدء مرحلة «جمع البيانات» لكل تقرير، مرة لكل فترة، حين تكون صفحة تمكين مفتوحة والإضافة متصلة.\n\nهذه القراءات الآلية تظهر في سجلات نظام المركز باسم حسابك. لا يُكتب شيء.\n\nهل تريد التفعيل؟")) { t.checked = false; return; }
        g.autoSchedule.on = !!t.checked; save(); if (g.autoSchedule.on) { boot(); setTimeout(tick, 1500); } return render();
      }
      if (t.dataset.rgHour) { g.autoSchedule.hour = Number(t.value) || 8; save(); return render(); }
    });
    el.addEventListener("toggle", (e) => { const d = e.target; if (d.classList && d.classList.contains("rg-card") && d.open) openK = d.dataset.rgK; }, true);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const g = guide();
      if (b.dataset.rgTool) return openTool(b.dataset.rgTool);
      if (b.dataset.rgGather) return gather(b.dataset.rgGather, false);
      if (b.dataset.rgAuto) {
        const x = DEF.flatMap((r) => r.stages.flatMap((s) => s.items)).find((y) => y.id === b.dataset.rgAuto);
        if (x) { g.auto[x.id] = !isAuto(x); openK = (DEF.find((r) => r.stages.some((s) => s.items.includes(x))) || {}).k || openK; save(); render(); }
        return;
      }
      if (b.dataset.rgOpen) { openK = b.dataset.rgOpen; render(); const c = el.querySelector(`[data-rg-k="${openK}"]`); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      if (b.dataset.rgEdit) { editing = !editing; return render(); }
      if (b.dataset.rgAdd) {
        const [k, i] = b.dataset.rgAdd.split("|"), inp = el.querySelector(`[data-rg-new="${k}|${i}"]`), v = inp && inp.value.trim();
        if (!v) return ui.toast("اكتب نص البند أولاً");
        g.extra[k] = g.extra[k] || {}; (g.extra[k][i] = g.extra[k][i] || []).push({ id: "c" + Date.now().toString(36), t: v });
        openK = k; save(); return render();
      }
      if (b.dataset.rgDel) {
        const [k, i, id] = b.dataset.rgDel.split("|");
        if (/^c/.test(id)) { const arr = (g.extra[k] || {})[i] || []; const at = arr.findIndex((x) => x.id === id); if (at >= 0) arr.splice(at, 1); }
        else if (!g.hidden.includes(id)) g.hidden.push(id);
        openK = k; save(); return render();
      }
      if (b.dataset.rgDefaults) { if (!window.confirm("تعود قوائم البنود المقترحة كما كانت (تُحذف البنود التي أضفتها). متابعة؟")) return; g.hidden = []; g.extra = {}; save(); return render(); }
      if (b.dataset.rgReset) {
        const r = DEF.find((x) => x.k === b.dataset.rgReset), p = period(r.k);
        Object.keys(g.checks).filter((key) => key.startsWith(r.k + "|" + p.key + "|")).forEach((key) => delete g.checks[key]);
        openK = r.k; save(); return render();
      }
    });
  }

  App.reportGuide = { init, boot, gather, _tick: tick, render: () => { init(); render(); }, nextDue, _period: period, _state: (k, d) => state(DEF.find((r) => r.k === k), d), DEF };
})(window.App = window.App || {});
