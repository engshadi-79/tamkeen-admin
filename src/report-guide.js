/* مراحل التقارير: الأسبوعي والشهري والربعي والشامل — ما المطلوب في كل تقرير، ومتى، وما أنجزتَه منه.
   لكل تقرير فترة حالية وموعد تسليم، ومراحل (جمع البيانات ← التحقق ← التحليل ← الكتابة ← التسليم) تبدأ كلٌّ منها قبل الموعد بعدد أيام.
   القوائم الافتراضية مسودة مقترحة تُعدَّل من الصفحة (إضافة بند، إخفاء بند، مواعيد التسليم)، وما تُنجزه يُحفظ لكل فترة على حدة،
   ويُزامَن مع الخادم ضمن الإعدادات (reportGuide) فيراه الفريق على كل جهاز. */
(function (App) {
  const { store, ui } = App;
  const esc = (s) => ui.esc(String(s == null ? "" : s));
  const DAY = 86400000;

  /* البنود مبنية على تقارير المركز الفعلية (D:\SharedWork\مرحلة التحضير\التقارير، 2026-11-29): أقسام كل تقرير بأسمائها
     وترتيبها كما في تقاريرك، ومتطلبات «كلاود» للتقرير الربعي. tool: «center:أداة» تفتح أداة في أوامر نظام المركز، وغيرها صفحة في الموقع */
  const DEF = [
    { k: "daily", t: "التقرير اليومي", ico: "today", sub: "المهام والأنشطة الرئيسية لليوم، والمعيقات، والتوصيات — كما في «التقارير اليومية»", stages: [
      { t: "خلال اليوم", at: 0, items: [
        { id: "d1", t: "«المهام والأنشطة الرئيسية»: اكتبها أولاً بأول (مراسلات، متابعات، اجتماعات، تدريب)" },
        { id: "d2", t: "«المعيقات»: ما عطّل العمل اليوم" },
        { id: "d3", t: "«التوصيات»: ما يلزم لحلّ المعيقات" },
        { id: "d4", t: "أرسل التقرير للمنسق آخر الدوام", tool: "registry" }] }] },
    { k: "weekly", t: "التقرير الأسبوعي", ico: "date_range", sub: "التقرير الأسبوعي الإداري بأقسامه الثمانية: الملخص، والمقدمة، والإنجازات، والإدارة المالية، والتحديات، والخطة، والتوصيات، والملاحق", stages: [
      { t: "جمع البيانات", at: 4, items: [
        { id: "w1", t: "اقرأ حضور الأسبوع وغيابه", tool: "center:attend" },
        { id: "w2", t: "استخرج من لم يُكمل الاستبيانات والتعهد", tool: "center:missing" },
        { id: "w3", t: "اجمع تقاريرك اليومية للأسبوع (مصدر «الإنجازات والأنشطة»)" }] },
      { t: "الكتابة", at: 1, items: [
        { id: "w4", t: "«1. الملخص التنفيذي» و«2. المقدمة والخلفية» (الفترة المشمولة بالتواريخ)" },
        { id: "w5", t: "«3. الإنجازات والأنشطة»: إدارية وتنظيمية، فنية وتقنية، تصميم وتنظيم، اجتماعات وتنسيق" },
        { id: "w6", t: "«4. الإدارة المالية» (أو ذكر أنه لا أنشطة مالية في الفترة)" },
        { id: "w7", t: "«5. التحديات والدروس المستفادة»" },
        { id: "w8", t: "«6. خطة العمل القادمة» و«7. الاستنتاجات والتوصيات»" },
        { id: "w9", t: "«8. الملاحق»: النماذج والمواد المنجزة في الأسبوع", tool: "converter" }] },
      { t: "التسليم", at: 0, items: [
        { id: "w10", t: "جدول المحتويات، ثم المراجعة والإرسال للمنسق والحفظ في الصادر", tool: "registry" }] }] },
    { k: "monthly", t: "التقرير الشهري", ico: "calendar_month", sub: "تقرير الشهر بأقسامه التسعة: الأداء التشغيلي ومصفوفة المهام، والدورات والمكونات، ومؤشرات الأداء مقابل المقترح، والتقرير الإحصائي، والتحديات والتوصيات والخطة", stages: [
      { t: "جمع البيانات", at: 6, items: [
        { id: "m1", t: "اقرأ حضور الشهر كاملاً", tool: "center:attend" },
        { id: "m2", t: "اجلب بيانات الطلاب الكاملة (الجنس، الوضع الصحي، الحالة الاجتماعية، الدخل، المنطقة) وما ينقصها", tool: "center:gaps" },
        { id: "m3", t: "أكمل الناقص في النظام من ملف Excel المعبّأ", tool: "center:write" },
        { id: "m4", t: "أنشئ «تقرير الشهر» الموحّد لكل مسار", tool: "center:monthly" },
        { id: "m5", t: "اجمع التقارير الأسبوعية للشهر", tool: "registry" }] },
      { t: "الجداول والمؤشرات", at: 3, items: [
        { id: "m6", t: "«ثانياً: مصفوفة تحليل وتفسير المهام والأنشطة المنفذة» (النشاط | التفسير والتحليل الإداري)" },
        { id: "m7", t: "«ثالثاً: جدولة الدورات التدريبية لكل مسار» (عدد الدورات، البداية، النهاية المخطط لها)" },
        { id: "m8", t: "«رابعاً: المكونات التدريبية والخطط الزمنية» (المكون | الساعات | طبيعة الأنشطة)" },
        { id: "m9", t: "«خامساً: مؤشرات الأداء ومستوى الإنجاز مقارنة بمقترح المشروع» (المستهدف | المتحقق | النسبة) مع قراءة وتفسير" }] },
      { t: "التقرير الإحصائي", at: 2, items: [
        { id: "m10", t: "«6-1» الحضور حسب المسار (ذكور | إناث | الإجمالي) مع الشكل", tool: "center:attend" },
        { id: "m11", t: "«6-2 إلى 6-6» التوزيع حسب الجنس، والوضع الصحي، والحالة الاجتماعية، ومستوى الدخل، والمنطقة — جدول وشكل لكلٍّ" },
        { id: "m12", t: "«6-7» خلاصة التقرير الإحصائي وتوصياته (تأكد أن مجاميع الفئات تساوي إجمالي الحضور)" }] },
      { t: "الكتابة والتسليم", at: 0, items: [
        { id: "m13", t: "«الملخص التنفيذي» و«أولاً: ملخص الأداء التشغيلي»" },
        { id: "m14", t: "«سابعاً: تحليل التحديات والمعيقات التشغيلية» مصنّفة (لوجستية، تشغيلية، تعاقدية)" },
        { id: "m15", t: "«ثامناً: التوصيات الاستراتيجية والمتطلبات العاجلة» و«تاسعاً: خطة الاستجابة والعمل للشهر القادم»" },
        { id: "m16", t: "الغلاف (مقدم التقرير: منسق المشروع) وقائمة المحتويات، ثم الاعتماد والإرسال والحفظ في الصادر", tool: "registry" }] }] },
    { k: "quarterly", t: "التقرير الربعي", ico: "event_repeat", sub: "بنية الشهري موسّعةً بالإطار المنطقي ونظرية التغيير وتحليل الأثر والرضا وقصص النجاح، ومتطلبات «كلاود» العشرة", stages: [
      { t: "التجميع", at: 10, items: [
        { id: "q1", t: "اجمع التقارير الشهرية الثلاثة للربع", tool: "registry" },
        { id: "q2", t: "اقرأ نتائج التقييم القبلي والبعدي ورضا المتدربين للربع", tool: "center:impact" },
        { id: "q3", t: "استخرج جاهزية التخرج ونِسب الإنجاز", tool: "center:grad" },
        { id: "q4", t: "اقرأ حضور الربع للتقرير الإحصائي", tool: "center:attend" },
        { id: "q5", t: "اجمع قصص النجاح للمرحلة واقترح عناوينها" }] },
      { t: "الإطار والمؤشرات", at: 6, items: [
        { id: "q6", t: "«المقدمة ونبذة عن المشروع»" },
        { id: "q7", t: "«الإطار المنطقي ونظرية التغيير» (متطلب كلاود)" },
        { id: "q8", t: "جداول النتائج المستهدفة ومؤشرات الأداء ومستوى الإنجاز مربوطة بمقترح المشروع، مع التفسير والتعليق والمقارنات (متطلب كلاود)" },
        { id: "q9", t: "«جدولة الدورات التدريبية لكل مسار» و«المكونات التدريبية والخطط الزمنية»" }] },
      { t: "التحليل", at: 3, items: [
        { id: "q10", t: "التقرير الإحصائي: الحضور حسب المسار، والتوزيع حسب الجنس والوضع الصحي والحالة الاجتماعية والدخل والمنطقة" },
        { id: "q11", t: "تحليل التقييم القبلي والبعدي: الإجمالي، ولكل مسار، ومقارنة بالمرحلة السابقة — وتحته جدول نسبة التحسن لكل مسار والإجمالي (متطلب كلاود)" },
        { id: "q12", t: "تحليل رضا المتدربين وترتيب المسارات — وتحته جدول نسبة الرضا لكل مسار والإجمالي (متطلب كلاود)" },
        { id: "q13", t: "«قصص النجاح» بعناوينها" }] },
      { t: "الإخراج والتسليم", at: 0, items: [
        { id: "q14", t: "«الملخص التنفيذي» من صفحة إلى صفحتين (متطلب كلاود)" },
        { id: "q15", t: "التحديات والمعيقات التشغيلية، والتوصيات الاستراتيجية، وخطة الاستجابة للربع القادم" },
        { id: "q16", t: "ترقيم الصفحات، وجدول الفهرس، وفهرسة البنود باحترافية (متطلبات كلاود)" },
        { id: "q17", t: "المراجعة والاعتماد، ثم الإرسال والحفظ في الصادر", tool: "registry" }] }] },
    { k: "achieve", t: "تقرير الإنجاز", ico: "military_tech", sub: "تقرير الإنجاز لكل مرحلة تدريبية: الملخص التنفيذي بأجزائه الخمسة، والأداء والمؤشرات، والتحليل الإحصائي وتحليل كل مسار، وأثر التدريب والرضا، وقصص النجاح", stages: [
      { t: "بيانات المرحلة", at: 10, items: [
        { id: "a1", t: "اقرأ حضور المرحلة كاملاً", tool: "center:attend" },
        { id: "a2", t: "اقرأ التقييم القبلي والبعدي ورضا المتدربين للمرحلة", tool: "center:impact" },
        { id: "a3", t: "استخرج جاهزية التخرج", tool: "center:grad" },
        { id: "a4", t: "اجلب البيانات الديموغرافية وما ينقصها", tool: "center:gaps" }] },
      { t: "الأداء والمؤشرات", at: 6, items: [
        { id: "a5", t: "«ملخص الأداء التشغيلي» و«مصفوفة تحليل وتفسير المهام والأنشطة المنفذة»" },
        { id: "a6", t: "«جدولة الدورات التدريبية لكل مسار» و«المكونات التدريبية والخطط الزمنية»" },
        { id: "a7", t: "«مؤشرات الأداء ومستوى الإنجاز مقارنة بمقترح المشروع»" }] },
      { t: "التحليل", at: 3, items: [
        { id: "a8", t: "التحليل الإحصائي للمستفيدين (الحضور حسب المسار والتوزيعات الست)" },
        { id: "a9", t: "تحليل كل مسار على حدة، ثم المقارنة الإجمالية بين المسارات" },
        { id: "a10", t: "أثر التدريب: نتائج القبلي والبعدي ونسبة التحسن، ورضا المتدربين وترتيب المسارات، والقراءة الاستراتيجية وربطها بالمستهدفات" },
        { id: "a11", t: "«قصص النجاح»" }] },
      { t: "الختام والتسليم", at: 0, items: [
        { id: "a12", t: "«الملخص التنفيذي»: الغرض والنطاق، أبرز النتائج والمؤشرات، أبرز التحديات، أبرز التوصيات، الخلاصة" },
        { id: "a13", t: "«التحديات والمعيقات التشغيلية»، و«التوصيات الاستراتيجية»، و«خطة الاستجابة» للمرحلة القادمة" },
        { id: "a14", t: "الفهرس والترقيم، ثم الاعتماد والإرسال والحفظ في الصادر", tool: "registry" }] }] },
    { k: "final", t: "التقرير الشامل (الختامي)", ico: "summarize", sub: "حصيلة المشروع بأقسامه العشرين: الإطار والمؤشرات، والتحليل الإحصائي والأثر وبطاقات المسارات، والمخاطر والجودة والبيئة، والدروس والاستدامة والتوصيات", stages: [
      { t: "اكتمال البيانات", at: 21, items: [
        { id: "f1", t: "أكمل البيانات الناقصة لكل الطلاب في كل المراحل", tool: "center:gaps" },
        { id: "f2", t: "تأكد من إكمال الاستبيانات الثلاثة والتعهد", tool: "center:missing" },
        { id: "f3", t: "طابِق كل أوراق التوقيع والتعهدات", tool: "center:sign" },
        { id: "f4", t: "اقرأ التقييم القبلي والبعدي ورضا المتدربين لكل المراحل", tool: "center:impact" },
        { id: "f5", t: "استخرج المتخرجين وجاهزيتهم", tool: "center:grad" }] },
      { t: "الإطار والمؤشرات", at: 14, items: [
        { id: "f6", t: "«1. الملخص التنفيذي» و«2. مقدمة ونبذة عن المشروع»" },
        { id: "f7", t: "«3. النتائج المستهدفة ومؤشرات الأداء» و«4. الإطار المنطقي ونظرية التغيير»" },
        { id: "f8", t: "«5. منهجيات التنفيذ والرصد»" },
        { id: "f9", t: "«6. مؤشرات الأداء ومستوى الإنجاز مقارنة بمقترح المشروع» و«11. ربط مؤشرات الإنجاز بالمقترح»" }] },
      { t: "التحليل", at: 7, items: [
        { id: "f10", t: "«7. التحليل الإحصائي للمستفيدين»" },
        { id: "f11", t: "«9. أثر التدريب: التقييم القبلي والبعدي» و«10. التحليل المقارن وبطاقات أداء المسارات»" },
        { id: "f12", t: "«12. قصص النجاح»" }] },
      { t: "الحوكمة والختام", at: 0, items: [
        { id: "f13", t: "«13. مصفوفة المخاطر والتخفيف» و«14. الجودة والامتثال» و«15. الاعتبارات البيئية»" },
        { id: "f14", t: "«16. الدروس المستفادة» و«17. الاستدامة» و«18. تحليل التحديات والمعيقات التشغيلية»" },
        { id: "f15", t: "«19. التوصيات» و«20. خطة الاستجابة والعمل للمرحلة القادمة»" },
        { id: "f16", t: "الفهرس والترقيم والملاحق، ثم الاعتماد والإرسال والحفظ في الصادر", tool: "registry" }] }] },
  ];

  /* ما يستطيع النظام جمعه بنفسه: أدوات قراءة من نظام المركز تُشغَّل بفترة التقرير. «تنفيذ في النظام» كتابة فلا تُجمع أبداً */
  const AUTO_TOOLS = { "center:attend": "attend", "center:missing": "missing", "center:gaps": "gaps", "center:impact": "impact", "center:grad": "grad", "center:groups": "groups", "center:monthly": "monthly" };
  const DEFAULT_AUTO = new Set(["w1", "w2", "m1", "m2", "m4", "q2", "q3", "q4", "a1", "a2", "a3", "a4", "f1", "f2", "f4", "f5"]);   // بنود جمع البيانات؛ والمراجعة والتواصل يدوية
  const guide = () => {
    const s = store.get();
    s.reportGuide = s.reportGuide || {};
    const g = s.reportGuide;
    g.checks = g.checks || {}; g.extra = g.extra || {}; g.hidden = g.hidden || [];
    g.auto = g.auto || {}; g.autoLog = g.autoLog || {}; g.autoRuns = g.autoRuns || {};
    /* v2 (2026-11-29): البنود أُعيد بناؤها من تقارير المركز السابقة بمعرّفات المعنى الجديد؛ العلامات والإخفاء واختيارات «يجمعه النظام»
       القديمة كانت لبنود أخرى بالمعرّف نفسه فتُمسح مرة واحدة. المواعيد والجدولة وسجل الجمع تبقى */
    if (g.v !== 2) { g.checks = {}; g.autoLog = {}; g.hidden = []; g.auto = {}; g.extra = {}; g.v = 2; }
    // القيم الافتراضية تُكمَّل في الكائن نفسه (لا يُستبدل الكائن عند كل قراءة فتبقى المراجع إليه صحيحة)
    const fill = (o, d) => { Object.keys(d).forEach((k) => { if (o[k] === undefined) o[k] = d[k]; }); return o; };
    g.autoSchedule = fill(g.autoSchedule || {}, { on: false, hour: 8 });
    g.due = fill(g.due || {}, { weekDay: 4, monthPlus: 3, quarterPlus: 7, finalDate: "", achType: "phase", achDate: "", achFrom: "", achPlus: 7 });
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
    if (k === "daily") return { key: iso(t), due: t, start: t, end: t, label: "يوم " + fmtD(t) };
    if (k === "achieve") {
      // تقرير الإنجاز: لكل مرحلة تدريبية افتراضياً (من بدايتها إلى نهايتها، ويُسلَّم بعد نهايتها بأيام)، أو بدورية الشهري/الربعي
      if (g.due.achType === "monthly" || g.due.achType === "quarterly") { const base = period(g.due.achType, today); return Object.assign({}, base, { label: "إنجاز " + base.label }); }
      const end = fromIso(g.due.achDate), from = fromIso(g.due.achFrom);
      if (!end) return { key: "phase", due: null, start: null, label: "حدّد نهاية المرحلة التدريبية الحالية" };
      return { key: "phase-" + iso(end), due: addDays(end, Number(g.due.achPlus) || 0), start: from, end, label: "المرحلة " + (from ? fmtD(from) + " – " : "حتى ") + fmtD(end) + " " + end.getFullYear() };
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
        ${!s.p.due ? `<p class="cc-alert warn">${r.k === "achieve" ? "حدّد بداية المرحلة التدريبية الحالية ونهايتها" : "حدّد موعد تسليم التقرير الشامل"} من «مواعيد التسليم وتعديل القوائم» أعلاه لتظهر مواعيد مراحله.</p>` : ""}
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
          <label class="cc-field"><span>تقرير الإنجاز يُعدّ</span><select data-rg-due="achType">${[["phase", "لكل مرحلة تدريبية"], ["monthly", "كل شهر (مع الشهري)"], ["quarterly", "كل ربع (مع الربعي)"]].map(([v, n]) => `<option value="${v}" ${g.due.achType === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          ${g.due.achType === "monthly" || g.due.achType === "quarterly" ? "" : `<label class="cc-field"><span>بداية المرحلة الحالية</span><input type="date" data-rg-due="achFrom" value="${esc(g.due.achFrom)}"></label><label class="cc-field"><span>نهاية المرحلة الحالية</span><input type="date" data-rg-due="achDate" value="${esc(g.due.achDate)}"></label><label class="cc-field"><span>يُسلَّم بعد نهاية المرحلة بـ (أيام)</span><input type="number" min="0" max="60" data-rg-due="achPlus" value="${esc(g.due.achPlus)}"></label>`}
          <label class="cc-field"><span>موعد تسليم التقرير الشامل</span><input type="date" data-rg-due="finalDate" value="${esc(g.due.finalDate)}"></label>
        </div>
        <fieldset class="cc-fs rg-sched"><legend>🤖 الجمع التلقائي في موعد</legend>
          <label class="cc-chk"><input type="checkbox" data-rg-sched="1" ${g.autoSchedule.on ? "checked" : ""}> <span><b>اجمع بيانات كل تقرير بنفسك عند بدء مرحلة «جمع البيانات»</b> — دون ضغطة مني، مرة لكل فترة</span></label>
          <label class="cc-field" style="max-width:260px"><span>ابتداءً من الساعة</span><select data-rg-hour="1">${[6, 7, 8, 9, 10, 11, 12, 13, 14].map((h) => `<option value="${h}" ${Number(g.autoSchedule.hour) === h ? "selected" : ""}>${h}:00</option>`).join("")}</select></label>
          <p class="cc-note">يعمل حين تكون صفحة تمكين مفتوحة (ولو في تبويب خلفي) وإضافة «وكيل تمكين» متصلة ونظام المركز مسجَّل الدخول. يقرأ فقط، ولا يكتب شيئاً. ${g.autoSchedule.on ? "<b>مفعَّل:</b> القراءات الآلية تظهر في سجلات نظام المركز باسم حسابك." : "معطَّل: لا يُقرأ شيء إلا بضغطتك."}</p>
          ${Object.keys(g.autoRuns).length ? `<details class="cc-adv"><summary><span>سجل الجمع (${ui.fmt(Object.keys(g.autoRuns).length)})</span></summary><ul class="rg-runs">${Object.entries(g.autoRuns).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).slice(0, 20).map(([k2, v]) => `<li>${esc(whenText(v.at))} — ${esc((DEF.find((x) => x.k === k2.split("|")[0]) || {}).t || k2)} (${esc(k2.split("|")[1])}) — ${v.by === "schedule" ? "تلقائي" : "بضغطتك"}${v.of ? " · " + ui.fmt(v.ok) + " من " + ui.fmt(v.of) : v.started ? " · بدأ" : ""}</li>`).join("")}</ul></details>` : ""}
        </fieldset>
        <div class="cc-row"><button type="button" class="btn ${editing ? "navy" : "secondary"} small" data-rg-edit="1">${editing ? "✓ انتهيت من التعديل" : "✎ عدّل بنود التقارير"}</button>${(g.hidden.length || Object.keys(g.extra).length) ? `<button type="button" class="cc-link" data-rg-defaults="1">أعد القوائم المقترحة كما كانت</button>` : ""}</div>
        <p class="cc-note">البنود مأخوذة من تقارير المركز السابقة (أقسامها بأسمائها وترتيبها) ومن متطلبات «كلاود» للتقرير الربعي؛ عدّلها متى تغيّرت المتطلبات. ما تعدّله وما تُنجزه يُحفظ على الخادم فيراه الفريق.</p>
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
