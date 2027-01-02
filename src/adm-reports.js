/* التقارير الإدارية: نماذج KSACH الرسمية (الإدارية AR والإنجاز PR) تُملأ هنا وتُعاين على الترويسة وتُصدَّر Word/PDF،
   بنفس طريقة صفحة المراسلات. الذكاء الاصطناعي يكتب نصوصها بطريقتين: «اكتب التقرير كاملاً» من ملاحظاتك المختصرة
   (يملأ الحقول والجداول دفعة واحدة)، و«✨ صِغ» لحقل واحد. لا يخترع أرقاماً: ما لم تذكره يتركه فارغاً.
   النماذج منقولة بحقولها وجداولها وترتيبها من ملفات «تقارير ادارية» (المرحلة الثالثة، 2026-11-30). */
(function (App) {
  const { store, ui } = App;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => ui.esc(String(s == null ? "" : s));

  const STD_HEAD = (third, fourth) => [["المشروع / الإدارة", "project"], ["اسم معدّ التقرير", "by"], [third[0], third[1]], [fourth[0], fourth[1]], ["رقم التقرير", "no"], ["تاريخ الإعداد", "prep"]];
  /* sec: f = حقول نصية (عنوان | محتوى)، tbl = جدول (num: عمود «م» تلقائي، fixed: الصف الأول نصّه ثابت) */
  const TPLS = [
    { id: "AR-F01", code: "KSACH-AR-F01", grp: "التقارير الإدارية", t: "التقرير الإداري اليومي", per: "يومياً", purpose: "يوثق الأعمال الإدارية والمستجدات والتكليفات التي تتطلب المتابعة.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["تاريخ العمل", "day"]), sec: [
        { t: "1. الأعمال الإدارية والمعاملات", tbl: { id: "t1", heads: ["م", "العمل / المعاملة", "الإجراء المتخذ", "الحالة", "المتابعة المطلوبة"], rows: 5, num: true, items: true } },
        { t: "2. شؤون الموظفين والدوام", tbl: { id: "t2", heads: ["إجمالي العاملين", "الحضور", "الغياب", "الإجازات", "ملاحظات الدوام"], rows: 1 } },
        { t: "3. المستجدات والاحتياجات", f: ["المعيقات / المستجدات", "طلبات الدعم والقرارات", "أولويات اليوم التالي"] }] },
    { id: "AR-F02", code: "KSACH-AR-F02", grp: "التقارير الإدارية", t: "التقرير الإداري الأسبوعي", per: "نهاية كل أسبوع", purpose: "يلخص سير العمل الإداري والتنسيق والالتزام بالتكليفات.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["الأسبوع من / إلى", "week"]), sec: [
        { t: "1. ملخص الوضع الإداري", f: ["الموارد البشرية والدوام", "المراسلات والاجتماعات", "المشتريات واللوجستيات", "السلامة والمرافق"] },
        { t: "2. متابعة الأعمال والتكليفات", tbl: { id: "t1", heads: ["م", "التكليف / الإجراء", "المسؤول", "الموعد", "الحالة", "الإجراء التالي"], rows: 5, num: true } },
        { t: "3. القضايا المرفوعة وأولويات الأسبوع القادم", f: ["المعيقات والقرارات المطلوبة", "أولويات الأسبوع القادم"] }] },
    { id: "AR-F03", code: "KSACH-AR-F03", grp: "التقارير الإدارية", t: "التقرير الإداري الشهري", per: "نهاية كل شهر", purpose: "يستخدم لتقييم الانضباط الإداري وكفاءة الموارد والالتزام بالإجراءات.",
      style: "أسلوب التقرير المطلوب (مثال على مستوى الصياغة والتفصيل، لا تنسخ أرقامه ولا وقائعه):\n- ملاحظات المؤشرات: جملة واحدة تفسّر الفرق بين المخطط والفعلي بسببه الواقعي، مثل «تأجلت 4 معاملات بانتظار توقيع الجهة المانحة» و«تأخر توريد مواد مسار الإكسسوارات بسبب صعوبة إدخال البضائع» و«أغلبها بسبب انقطاع المواصلات».\n- المراجعة الإدارية: كل حقل من جملة إلى ثلاث جمل بوقائع محددة، مثل «الالتزام العام جيد. تجاوز التأخير الحدّ المسموح بسبب ظروف التنقل، وجرى توثيق الحالات.» و«أُرسلت 3 مراسلات للجهة المانحة بخصوص التوريد، وتم التنسيق مع المدربين لتعديل جدول الحصص.»\n- المخاطر والملاحظات الرقابية: الأثر المحتمل للنقص، مثل «قد يؤخر نقص المواد إنجاز ساعات التدريب المقررة، ورُصدت حاجة لتوثيق أدق لاستلام العُهد.»\n- القرارات المطلوبة: قرارات محددة قابلة للاعتماد، مثل «اعتماد مورّد بديل للمواد الخام، والموافقة على شراء بطاريات أو مولّد احتياطي».\n- قاعدة الربط: كل مؤشر أقل من المخطط (أو أسوأ منه كالغياب) يقابله إجراء تصحيحي واضح في «الأولويات والإجراءات التصحيحية»؛ اذكر الإجراء مقابل سببه، فهذا أول ما يبحث عنه المراجع. ولا تخترع أرقاماً أو وقائع غير واردة في المصدرين.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["الشهر / السنة", "month"]), stat: true, sec: [
        { t: "1. مؤشرات الأداء الإداري", tbl: { id: "t1", heads: ["المؤشر", "المخطط / المطلوب", "الفعلي", "ملاحظات / تفسير"], fixed: ["المعاملات المنجزة \"تدريب\"", "التكليفات المنفذة", "الاجتماعات / الزيارات", "طلبات الشراء المعالجة", "حالات الغياب", "التأخير"] } },
        { t: "2. المراجعة الإدارية", f: ["شؤون الموظفين والالتزام", "الموارد والمرافق والإمدادات", "المراسلات والتنسيق", "المخاطر والملاحظات الرقابية"] },
        { t: "3. القرارات والأولويات للشهر القادم", f: ["القرارات المطلوبة", "الأولويات والإجراءات التصحيحية"] }] },
    { id: "AR-F04", code: "KSACH-AR-F04", grp: "التقارير الإدارية", t: "تقرير الزيارة والاجتماع الإداري", per: "بعد كل زيارة ميدانية أو اجتماع إداري", purpose: "يوثق النتائج والتوصيات دون استبدال محضر الاجتماع.",
      head: STD_HEAD(["الجهة / الموقع", "dept"], ["تاريخ الزيارة / اللقاء", "day"]), sec: [
        { t: "1. تفاصيل الزيارة / الاجتماع", f: ["موضوع الزيارة أو الاجتماع", "الهدف", "المشاركون والجهات المعنية"] },
        { t: "2. أبرز الملاحظات والنتائج", f: ["ملخص ما تمت مناقشته", "الملاحظات الإدارية", "النتائج والتوصيات"] },
        { t: "3. إجراءات المتابعة", tbl: { id: "t1", heads: ["م", "الإجراء المطلوب", "المسؤول", "الموعد", "حالة المتابعة"], rows: 4, num: true } }],
      note: "المرفقات (إن وجدت): محضر الاجتماع / صور مسموح بها / وثائق ذات صلة." },
    { id: "PR-F01", code: "KSACH-PR-F01", grp: "تقارير الإنجاز", t: "تقرير الإنجاز اليومي للمشروع", per: "يومياً", purpose: "يسجل نتائج التنفيذ الفعلية، وأعداد المستفيدين، ومصادر التحقق.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["تاريخ التنفيذ", "day"]), sec: [
        { t: "1. الإنجاز اليومي", tbl: { id: "t1", heads: ["م", "النشاط / المؤشر", "الوحدة", "المستهدف", "المنجز", "الفرق / السبب"], rows: 5, num: true, items: true, hint: "كل سطر من ملاحظات المعدّ نشاط أو مهمة واحدة. أعد صفاً واحداً لكل نشاط بنفس الترتيب والعدد بالأعمدة التالية فقط ولا تُعد نص النشاط نفسه: الوحدة | المستهدف | المنجز | الفرق / السبب. «الوحدة»: كلمة واحدة تناسب النشاط (مثل: إعلان، تقرير، محضر، اجتماع، شنطة، زيارة، متدرب/ة). «المستهدف» و«المنجز»: أرقام فقط؛ خذها من أرقام السطر إن وُجدت، وإن كان إنجازاً مفرداً تم (إعلان/تقرير/محضر/اجتماع) فاكتب 1 و1، وإلا اتركهما نصاً فارغاً. «الفرق / السبب»: السبب أو النقص إن ذُكر في السطر وإلا 0. مثال: «فحص واستلام شنط الحقائب من شركة (شنط الخياطة 98 وشنط الكوافير 83 وشنط الحلاقة 98) وتم إرجاع 19 شنطة غير مطابقة» ← الوحدة: شنطة، المستهدف: 298 (المستلم والمرتجع معاً)، المنجز: 279 (المستلم السليم)، الفرق / السبب: 19 شنطة رُفضت لعدم مطابقة المواصفات. لا تخترع أرقاماً غير مذكورة، ولا تكرر نشاطاً." } },
        { t: "2. المستفيدون خلال اليوم", tbl: { id: "t2", heads: ["الوحدة", "العدد المستهدف", "العدد الفعلي", "الموقع / ملاحظات"], fixed: ["أفراد", "أسر"] } },
        { t: "3. ملخص التنفيذ", f: ["أبرز الإنجازات", "المعيقات والإجراء المتخذ", "مستهدفات اليوم التالي", "مصدر التحقق / رقم الكشف"] }],
      note: "تسجل الأعداد وفق تعريف المؤشر؛ لا تجمع الأسر والأفراد أو الزيارات المتكررة بوصفها مستفيدين فريدين." },
    { id: "PR-F02", code: "KSACH-PR-F02", grp: "تقارير الإنجاز", t: "تقرير الإنجاز الأسبوعي للمشروع", per: "أسبوعياً", purpose: "يقارن المستهدفات الأسبوعية بالمنجز الفعلي والتقدم التراكمي.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["الأسبوع من / إلى", "week"]), sec: [
        { t: "1. مؤشرات الإنجاز خلال الأسبوع", tbl: { id: "t1", heads: ["م", "المؤشر / النشاط", "الوحدة", "المستهدف", "الفعلي", "الإنجاز %", "التراكمي"], rows: 5, num: true, pct: [5, 4, 3] }, note: "نسبة الإنجاز = الفعلي ÷ المستهدف للفترة × 100؛ إذا كان المستهدف صفراً يكتب «لا ينطبق»." },
        { t: "2. نتائج التنفيذ والوصول للمستفيدين", f: ["النتائج والمستفيدون والمناطق", "الانحرافات وأسباب التأخير", "التصحيح والدعم المطلوب"] },
        { t: "3. مستهدفات الأسبوع القادم", tbl: { id: "t2", heads: ["م", "النشاط", "المستهدف / الوحدة", "المسؤول", "الموعد"], rows: 4, num: true } }] },
    { id: "PR-F03", code: "KSACH-PR-F03", grp: "تقارير الإنجاز", t: "تقرير الإنجاز الشهري للمشروع", per: "شهرياً", purpose: "يستعرض التقدم مقابل الخطة المعتمدة والتراكم منذ بداية المشروع.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["الشهر / السنة", "month"]), sec: [
        { t: "1. مؤشرات المخرجات والنتائج", tbl: { id: "t1", heads: ["م", "المؤشر / الوحدة", "مستهدف الشهر", "فعلي الشهر", "فعلي تراكمي", "مستهدف كلي", "تراكمي %"], rows: 5, num: true, pct: [6, 4, 5] }, note: "التراكمي % = المنجز التراكمي ÷ المستهدف الكلي × 100؛ تُستخدم وحدات قياس متسقة." },
        { t: "2. ملخص المستفيدين والجودة", f: ["المستفيدون الفريدون / الأسر", "المناطق والتغطية والفجوات", "جودة التنفيذ وآراء المستفيدين", "مصادر التحقق والمرفقات"] },
        { t: "3. الانحرافات وخطة المعالجة", f: ["الانحرافات والمخاطر", "الإجراءات التصحيحية", "أولويات الشهر القادم"] }] },
    { id: "PR-F04", code: "KSACH-PR-F04", grp: "تقارير الإنجاز", t: "تقرير إنجاز نشاط أو تدخل ميداني", per: "بعد كل نشاط أو تدخل", purpose: "يوثق التنفيذ والنتائج المباشرة والأدلة المساندة.",
      head: STD_HEAD(["الموقع / المنطقة", "dept"], ["تاريخ النشاط", "day"]), sec: [
        { t: "1. وصف النشاط", f: ["اسم النشاط / التدخل", "الهدف والفئة المستهدفة", "الجهات المشاركة", "آلية التنفيذ"] },
        { t: "2. نتائج النشاط", tbl: { id: "t1", heads: ["م", "المخرج / المؤشر", "الوحدة", "المستهدف", "الفعلي", "ملاحظات"], rows: 4, num: true } },
        { t: "3. التقييم والتوثيق", f: ["أبرز النتائج والأثر الملحوظ", "التحديات والدروس المستفادة", "التوصيات / المتابعة", "أدلة التحقق والمرفقات"] }],
      note: "تُرفق كشوف أو صور مصرح بها وفق قواعد الخصوصية والحماية، دون نشر بيانات حساسة." },
    { id: "PR-F05a", code: "KSACH-PR-F05", grp: "تقارير الإنجاز", t: "التقرير الختامي لإنجاز المشروع", per: "عند انتهاء المشروع — الجزء 1 من 2", purpose: "بيانات المشروع ونتائجه النهائية.",
      head: STD_HEAD(["المانح / الشريك", "donor"], ["فترة التنفيذ", "span"]), sec: [
        { t: "1. البيانات الأساسية والملخص التنفيذي", f: ["الهدف العام", "التمويل المعتمد / العملة", "المصروف الفعلي / العملة", "ملخص الإنجاز النهائي"] },
        { t: "2. الإنجاز النهائي مقارنة بالمستهدف", tbl: { id: "t1", heads: ["م", "المؤشر / المخرج", "الوحدة", "المستهدف الكلي", "الفعلي الكلي", "الإنجاز %"], rows: 6, num: true, pct: [5, 4, 3] } },
        { t: "3. الوصول للمستفيدين", tbl: { id: "t2", heads: ["الفئة / الوحدة", "المستهدف", "الفعلي الفريد", "ملاحظات التغطية"], fixed: ["أفراد", "أسر"] } }],
      note: "تستكمل النتائج النوعية والدروس المستفادة والإقفال والتوقيعات في الجزء الثاني. لا تجمع أعداداً مكررة عبر الأنشطة." },
    { id: "PR-F05b", code: "KSACH-PR-F05", grp: "تقارير الإنجاز", t: "التقرير الختامي لإنجاز المشروع – تتمة", per: "عند انتهاء المشروع — الجزء 2 من 2", purpose: "التقييم النهائي، الاستدامة، الإقفال الإداري والتوصيات.",
      head: STD_HEAD(["المانح / الشريك", "donor"], ["فترة التنفيذ", "span"]), sec: [
        { t: "4. تقييم النتائج والأثر", f: ["التغيرات والنتائج المحققة", "رضا المستفيدين وجودة الخدمات", "أسباب عدم تحقيق المستهدفات", "الدروس المستفادة"] },
        { t: "5. استكمال الالتزامات والإقفال", f: ["وضع المخزون والأصول وتسليمها", "الوضع المالي والتسويات", "الالتزامات والتقارير المتبقية", "خطة الاستدامة / الإحالة"] },
        { t: "6. التوصيات والمرفقات", f: ["التوصيات والمقترحات", "قائمة الأدلة والمرفقات"] }] },
  ];

  /* ===== المسودة: لكل نموذج مسودة واحدة محفوظة على هذا الجهاز ===== */
  const KEY = "tamkeen:admrep:";
  let curId = "", d = null, statTimer = 0, timer = 0, aiCtl = null, archTimer = 0, fxTimer = 0, dgFrom = null, dgTo = null, prog = null, progTimer = 0;
  const tpl = () => TPLS.find((x) => x.id === curId) || TPLS[0];
  const fkey = (si, label) => si + ":" + label;
  const iso = (dt) => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  /* بيانات الاعتماد ثابتة في كل النماذج؛ والتاريخ هو تاريخ الإعداد */
  const SIGN_FIXED = { by: "د.يوسف علي أبو جربوع", boss: "د.عصام أبو خليل", approve: "د.عصام أبو خليل" };
  /* بيانات الترويسة الثابتة (المشروع والمعدّ والقسم): تُؤخذ من الإعدادات فتظهر في كل التقارير كما هي، وتغيّرها أنت من مكان واحد */
  const isCenterCol = (h) => /^(إجمالي|الحضور|الغياب|الإجازات|المخطط|المنفذ|العدد|الحالة|الوحدة|المستهدف|الفعلي|المنجز|الإنجاز %|التراكمي|العدد المستهدف|العدد الفعلي|مستهدف الشهر|فعلي الشهر|فعلي تراكمي|مستهدف كلي|تراكمي %)/.test(String(h || ""));   // أعمدة الوحدة والأرقام والحالة موسَّطة
  const HDR_DEF = { project: "مشروع التمكين الاقتصادي للفئات الأشد ضعفاً والأشخاص ذوي الإعاقة في قطاع غزة", by: "د.يوسف علي أبو جربوع", dept: "المقر الرئيسي", targetPeople: "125", targetSurveys: "250", plansAR03: "250\n1\n2\n7\n0\n0", prPhases: "241\n249", prGrads: "490", prTotal: "1000", blockerFixed: "• عدم توفير بدل مواصلات للمتدربين قد انعكس سلباً على التزامهم الكامل بالدوام، إذ تحدّ تكلفة التنقل من قدرة بعضهم على الحضور بانتظام.", seqFrom: "2026-12-01", seqStart: "03", trackOrder: "التجميل النسائي\nالتسويق الرقمي\nالتطريز والخياطة\nالحلاقة الرجالية\nصناعة الاكسسوارات" };   // targetPeople: المستهدف اليومي للأفراد في تقرير الإنجاز اليومي (ثابت)
  const HDR = () => { const st = store.get(), h = (st.admHeader = st.admHeader || {}); if (h.by === "د.يوسف جربوع") h.by = "د.يوسف علي أبو جربوع";  if (h.project === "التمكين الاقتصادي للفئات الأشد ضعفا والأشخاص ذوي الإعاقة في قطاع غزة" || /PP-003/.test(h.project || "")) h.project = HDR_DEF.project;   /* ترحيل الاسم القديم المحفوظ */ if (h.plansAR03 === "40\n25\n6\n8\n≤ 5") h.plansAR03 = HDR_DEF.plansAR03; Object.keys(HDR_DEF).forEach((k) => { if (h[k] === undefined) h[k] = HDR_DEF[k]; }); return h; };
  const fixedKeys = (t) => ["project", "by"].concat(t.head.some((x) => x[1] === "dept" && /^القسم/.test(x[0])) ? ["dept"] : []);   // «الجهة/الموقع» و«الموقع/المنطقة» يبقيان حرّين: هما جهة الزيارة أو موقع النشاط
  function refreshFixed() {
    if (!d || !d.head) return; const H = HDR(); fixedKeys(tpl()).forEach((k) => { d.head[k] = H[k]; });
    if (tpl().id === "PR-F01" && d.tables && d.tables.t2 && d.tables.t2[0]) d.tables.t2[0][1] = String(H.targetPeople);   // «العدد المستهدف» للأفراد ثابت
    if (tpl().id === "PR-F01" && d.tables && d.tables.t2) d.tables.t2.forEach((r) => { if (r.length > 3) r[3] = H.dept || "المقر الرئيسي"; });   // «الموقع / ملاحظات» ثابت: المقر الرئيسي
    ensureFixedRows();
    if (tpl().id === "AR-F03") { migrateAR03(); ensureStat(); }
    if (tpl().id === "AR-F01" && d.fields) d.fields[BLOCK_KEY] = withFixedLine(d.fields[BLOCK_KEY]);
    if (tpl().id === "AR-F03" && d.tables && d.tables.t1) { const pl = String(H.plansAR03 || "").split(/\n+/).map((x) => x.trim()); d.tables.t1.forEach((r, i) => { if (pl[i]) r[1] = pl[i]; }); }
  }
  /* مؤشرات AR-F03 ستة صفوف كتقريرك الفعلي (الغياب والتأخير منفصلان)؛ تُرحَّل المسودات والأرشيف القديمة بحسب اسم المؤشر */
  function migrateAR03() {
    if (!d.tables || !d.tables.t1) return;
    const fx = tpl().sec[0].tbl.fixed, old = d.tables.t1, ok = old.length === fx.length && fx.every((l, i) => old[i][0] === l);
    if (ok) return;
    d.tables.t1 = fx.map((l) => { const o = old.find((r) => r[0] === l) || old.find((r) => r[0] === l.replace(/\s*"تدريب"/, "")) || (l === "حالات الغياب" ? old.find((r) => /الغياب/.test(r[0])) : null); return o ? [l].concat(o.slice(1, 4)).concat(["", "", ""]).slice(0, 4) : [l, "", "", ""]; });
  }
  function ensureStat() { if (tpl().id !== "AR-F03" || !d) return; d.stat = App.admStat.ensure(d.stat || {}, trackNames(), HDR().targetSurveys); }
  const signRows = () => { const dt = "التاريخ:" + String((d.head && d.head.prep) || "").replace(/-/g, "/"); return [["by", "boss", "approve"].map((k) => "الاسم والتوقيع: " + SIGN_FIXED[k]), [dt, dt, dt]]; };
  function defaults(t, at) {
    const now = new Date(), base = at ? new Date(at + "T12:00:00") : now, sat = new Date(base); sat.setDate(base.getDate() - ((base.getDay() + 1) % 7));
    const thu = new Date(sat); thu.setDate(sat.getDate() + 5);
    const proj = (store.PROJECT && store.PROJECT.name) || "مشروع التمكين الاقتصادي للفئات الأشد ضعفاً والأشخاص ذوي الإعاقة في قطاع غزة";
    const head = { project: proj, by: (App.profile && App.profile.name && App.profile.name()) || store.get().signer || "", dept: "مركز مسارات التمكين للتدريب والتطوير", day: iso(base), prep: iso(now),
      week: iso(sat) + " / " + iso(thu), month: String(base.getMonth() + 1).padStart(2, "0") + " / " + base.getFullYear(), donor: (store.get().reportSettings || {}).recipient || "", span: "", no: "" };
    head.noAuto = true; head.no = rankNo(t, dateOf(t, head));   // رقم التقرير متسلسل تلقائياً
    { const H0 = HDR(); fixedKeys(t).forEach((k) => { head[k] = H0[k]; }); }
    const tables = {};
    t.sec.forEach((s) => { if (s.tbl) tables[s.tbl.id] = (s.tbl.fixed || Array.from({ length: s.tbl.rows || 3 })).map((fx) => s.tbl.heads.map((h, ci) => (s.tbl.fixed && ci === 0 ? fx : ""))); });
    if (t.id === "PR-F01") tables.t1 = fixedSkeleton(false);   // صفوف ثابتة في أول الجدول كل يوم
    return { head, fields: {}, tables, sign: Object.assign({}, SIGN_FIXED), fixedTop: t.id === "PR-F01" ? tables.t1.length : 0, openDay: iso(new Date()) };
  }
  function load(id) {
    curId = id; dgFrom = dgTo = null; if (prog && prog.done) prog = null;
    let v = null; try { v = JSON.parse(localStorage.getItem(KEY + id) || "null"); } catch (e) { v = null; }
    /* بداية كل يوم: مسودة أمس تُحفظ في الأرشيف بتاريخها، ويفتح النموذج فارغاً بتاريخ اليوم (والقديم يُفتح من الأرشيف) */
    if (v && v.head && (v.openDay || iso10(v.head.prep)) !== iso(new Date())) { d = v; try { archiveNow(); } catch (e) { /* */ } v = null; }
    d = v && v.head ? cleanTables(v) : defaults(tpl());
    refreshNo(); refreshFixed();
  }
  const saveSoon = () => { clearTimeout(timer); if (d) d.openDay = iso(new Date()); timer = setTimeout(() => { try { localStorage.setItem(KEY + curId, JSON.stringify(d)); } catch (e) { /* ممتلئ */ } renderPreview(); archSoon(); }, 300); };

  /* نسبة الإنجاز تُحسب تلقائياً حين يُترك عمودها فارغاً: pct = [عمود النتيجة، البسط، المقام] */
  function pctOf(s, row) {
    if (!s.tbl.pct) return row;
    const [pi, ai, bi] = s.tbl.pct, n = (v) => Number(String(v || "").replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/[^\d.]/g, ""));
    if (String(row[pi] || "").trim() || !String(row[ai] || "").trim() || !String(row[bi] || "").trim()) return row;
    const b = n(row[bi]), r = row.slice(); r[pi] = b ? Math.round((n(row[ai]) / b) * 100) + "%" : "لا ينطبق"; return r;
  }

  /* ===== كتل المستند على الترويسة (نفس محرك المراسلات: معاينة وWord وطباعة) ===== */
  function blocks() {
    const t = tpl(), h = d.head, out = [{ kind: "title", text: t.t }, { kind: "meta", text: t.code + " · الدورية: " + t.per + " — " + t.purpose, sizePt: 14 }];
    const hv = t.head.map(([label, k]) => [label, h[k] || ""]);
    out.push({ kind: "table", headers: [hv[0][0], hv[1][0]], widths: [0.5, 0.5], rows: [[hv[0][1], hv[1][1]]], sizePt: 14 });
    out.push({ kind: "table", headers: hv.slice(2).map((x) => x[0]), widths: [0.25, 0.25, 0.25, 0.25], rows: [hv.slice(2).map((x) => x[1])], sizePt: 14 });
    t.sec.forEach((s, si) => {
      out.push({ kind: "bold", text: s.t });
      if (s.f) out.push({ kind: "table", headers: ["البند", "المحتوى"], widths: [0.28, 0.72], rows: s.f.map((lb) => [lb, fieldOut(t, fkey(si, lb), d.fields[fkey(si, lb)] || "").trim() || "—"]), sizePt: 14 });
      if (s.tbl) {
        let rows = (d.tables[s.tbl.id] || []).map((r) => pctOf(s, r)).filter((r) => r.some((c, ci) => String(c || "").trim() && !(s.tbl.fixed && ci === 0) && !(s.tbl.num && ci === 0)) || s.tbl.fixed);
        if (s.tbl.num) rows = rows.map((r, i) => [String(i + 1)].concat(r.slice(1)));
        if (!rows.length) rows = [s.tbl.heads.map((x, ci) => (ci === 0 && s.tbl.num ? "1" : "—"))];
        out.push({ kind: "table", headers: s.tbl.heads, rows, sizePt: 14, align: s.tbl.heads.map((x, ci) => (ci === 0 && s.tbl.num) || /^(الوحدة|المستهدف|الفعلي|المنجز|الإنجاز %|التراكمي|تراكمي %|مستهدف|فعلي|العدد|إجمالي|الحضور|الغياب|الإجازات)/.test(x) ? "center" : null) });
      }
      if (s.note) out.push({ kind: "para", text: s.note, sizePt: 14 });
    });
    if (t.note) out.push({ kind: "para", text: t.note, sizePt: 14 });
    out.push({ kind: "bold", text: "الإعداد والمراجعة والاعتماد" });
    out.push({ kind: "table", headers: ["معدّ التقرير", "المسؤول المباشر", "جهة الاعتماد"], widths: [0.34, 0.33, 0.33], align: ["center", "center", "center"],
      rows: signRows(), sizePt: 14 });
    return out;
  }
  /* ===== التقرير الإحصائي الملحق بالتقرير الشهري: جداول ونسب وفقرات ورسوم تُحسب من الأرقام المُدخَلة ===== */
  const figCache = new Map();
  const figUrl = (key, f) => { if (!figCache.has(key)) { if (figCache.size > 40) figCache.clear(); try { figCache.set(key, f.cv().toDataURL("image/png")); } catch (e) { figCache.set(key, ""); } } return figCache.get(key); };
  function statCalc() { ensureStat(); const S = App.admStat, c = S.calc(d.stat); return { S, st: d.stat, c, tx: S.text(d.stat, c, HDR().project) }; }
  function statTables(c) {
    const trRows = c.tr.map((r) => [r.name, r.m, r.f, r.t]).concat([["الإجمالي", c.M, c.F, c.T]]);
    const dist = (x) => x.rows.map((r) => [r.name, r.n, r.pct]).concat([["الإجمالي", x.total, x.total ? "100%" : "0.0%"]]);
    return [
      { h: "أولاً: نظرة عامة على أعداد الحضور حسب المسار", heads: ["المسار التدريبي", "ذكور", "إناث", "الإجمالي"], rows: trRows, fig: 0, note: "note1" },
      { h: "ثانياً: التوزيع حسب الجنس", fig: [1, 2], note: "note2" },
      { h: "ثالثاً: التوزيع حسب الوضع الصحي", heads: ["الوضع الصحي", "العدد", "النسبة"], rows: dist(c.health), fig: 3 },
      { h: "رابعاً: التوزيع حسب الحالة الاجتماعية", heads: ["الحالة الاجتماعية", "العدد", "النسبة"], rows: dist(c.marital), fig: 4 },
      { h: "خامساً: التوزيع حسب مستوى الدخل", heads: ["مستوى الدخل", "العدد", "النسبة"], rows: dist(c.income), fig: 5 },
      { h: "سادساً: التوزيع الجغرافي للمستفيدين", heads: ["المنطقة", "العدد", "النسبة"], rows: dist(c.region), fig: 6 }
    ];
  }
  function statNodes(N, el) {
    const { S, st, c, tx } = statCalc(), figs = S.figures(st, c), key = JSON.stringify([st.tr, st.health, st.marital, st.income, c.region.rows]);
    N.push(el(`<div class="arf-sec">التقرير الإحصائي</div>`), el(`<div class="arf-stt">تحليل حضور المستفيدين في المسارات التدريبية</div>`), el(`<div class="arf-stp">${esc(HDR().project)}</div>`));
    N.push(el(`<div class="arf-stp"><b>الفترة المشمولة بالتقرير:</b> ${esc(S.periodLine(st, c))}</div>`), el(`<div class="arf-stp"><b>إجمالي عدد الحاضرين:</b> ${esc(S.totalLine(c))}</div>`));
    N.push(el(`<div class="arf-sec">مقدمة</div>`), el(`<div class="arf-stp arf-just">${esc(tx.intro1)}</div>`), el(`<div class="arf-stp arf-just">${esc(tx.intro2)}</div>`));
    statTables(c).forEach((b) => {
      N.push(el(`<div class="arf-sec">${esc(b.h)}</div>`));
      if (b.heads) N.push(el(`<table class="arf-t arf-data"><thead><tr>${b.heads.map((x, i) => `<th${i ? ' class="arf-c"' : ""}>${esc(x)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((x, i) => (i ? `<td class="arf-c">${esc(x)}</td>` : `<th>${esc(x)}</th>`)).join("")}</tr>`).join("")}</tbody></table>`));
      [].concat(b.fig).forEach((fi) => { const u = figUrl(key + fi, figs[fi]); if (u) N.push(el(`<div class="arf-fig"><img src="${u}" alt=""><div>${esc(figs[fi].cap)}</div></div>`)); });
      if (b.note && tx[b.note]) N.push(el(`<div class="arf-stp arf-just">${esc(tx[b.note])}</div>`));
    });
  }
  function statForm() {
    const { st, c, tx } = statCalc(), S = App.admStat, num = (k, i, j, v) => `<input data-ar-st="${k}|${i}|${j}" inputmode="numeric" value="${esc(v)}">`;
    const dist = (k, title) => `<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>${title}</th><th>العدد</th><th>النسبة</th></tr></thead><tbody>${st[k].map((r, i) => `<tr><td class="ar-n">${esc(r[0])}</td><td>${num(k, i, 1, r[1])}</td><td class="ar-n">${S.pc(S.nz(r[1]), c[k].total)}</td></tr>`).join("")}</tbody></table></div>`;
    const txa = (k, lb) => `<label class="field ar-f"><span>${lb} <small class="cc-note">(اتركه فارغاً لتُكتب الفقرة تلقائياً من الأرقام)</small></span><textarea rows="3" data-ar-st="txt|${k}" placeholder="${esc(tx[k])}">${esc((st.txt || {})[k] || "")}</textarea></label>`;
    return `<fieldset class="ar-sec ar-stat"><legend>التقرير الإحصائي (يُلحق بالتقرير الشهري)</legend>
      <p class="cc-note">الأرقام تُجلب من صفحة «إحصائيات المسارات» في المركز لشهر التقرير (أو الفترة أدناه) عند الضغط على «توليد بـ Claude» أو «اجلب الأرقام»، ويمكنك تعديلها بيدك. تُحسب الإجماليات والنسب والرسوم البيانية والفقرات تلقائياً وتظهر في المعاينة وملف Word. المرحلة والمخطط والمسارات الخمسة من الإعدادات الثابتة.</p>
      <div class="grid-fields"><label class="field"><span>من تاريخ</span><input type="date" data-ar-st="from"  value="${esc(st.from)}"></label><label class="field"><span>إلى تاريخ</span><input type="date" data-ar-st="to" value="${esc(st.to)}"></label><label class="field"><span>العدد المخطط للمرحلة</span><input data-ar-st="plan" inputmode="numeric" value="${esc(st.plan)}"></label><label class="field"><span>المرحلة</span><input data-ar-st="phase" value="${esc(st.phase)}"></label></div>
      <div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>المسار التدريبي</th><th>ذكور</th><th>إناث</th><th>الإجمالي</th></tr></thead><tbody>${st.tr.map((r, i) => `<tr><td><input data-ar-st="trn|${i}|0" value="${esc(r[0])}"></td><td>${num("tr", i, 1, r[1])}</td><td>${num("tr", i, 2, r[2])}</td><td class="ar-n">${c.tr[i].t}</td></tr>`).join("")}<tr><td class="ar-n">الإجمالي</td><td class="ar-n">${c.M}</td><td class="ar-n">${c.F}</td><td class="ar-n">${c.T}</td></tr></tbody></table></div>
      ${dist("health", "الوضع الصحي")}${dist("marital", "الحالة الاجتماعية")}${dist("income", "مستوى الدخل")}
      <div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>المنطقة</th><th>العدد</th><th>النسبة</th><th></th></tr></thead><tbody>${st.region.map((r, i) => `<tr><td><input data-ar-st="reg|${i}|0" value="${esc(r[0])}"></td><td>${num("region", i, 1, r[1])}</td><td class="ar-n">${S.pc(S.nz(r[1]), c.region.total)}</td><td><button type="button" class="conv-link" data-ar-act="st-del" data-r="${i}" title="احذف الصف">✕</button></td></tr>`).join("")}</tbody></table></div>
      <button type="button" class="btn secondary small" data-ar-act="st-add">+ منطقة</button> <button type="button" class="btn secondary small" data-ar-act="st-fetch" title="يقرأ من صفحة إحصائيات المسارات في المركز لفترة «من/إلى» (أو لشهر التقرير) ويملأ الأرقام">📥 اجلب الأرقام من المركز</button>
      ${txa("intro1", "المقدمة")}${txa("intro2", "الفقرة الثانية من المقدمة")}${txa("note1", "تعليق «أولاً»")}${txa("note2", "تعليق «ثانياً»")}</fieldset>`;
  }
  /* ===== المعاينة بتصميم النموذج نفسه (ألوانه وجداوله وترتيبه) على صفحات الترويسة ===== */
  // التاريخ يُقرأ من اليمين كما يعرضه Word: 2026-12-15 ← 15-12-2026
  const cell = (v) => esc(String(v == null ? "" : v)).replace(/\b(\d{4})([-/])(\d{1,2})\2(\d{1,2})\b/g, "$4$2$3$2$1").replace(/\n/g, "<br>");
  /* التنسيق المعتمد من ملفي المستخدم (اليومي الإداري AR واليومي للإنجاز PR، 2026-12-15)، لكل النماذج، بوحدة twips.
     الترويسة والجداول المرقّمة أعرض من هامش النص، وعمود العناوين 2350، والاعتماد 4400/2950/2950. */
  const isPR = (t) => /^PR/.test(t.id);
  const TPL_W = {   // عرض أعمدة القالب الأصلي: تُحفظ نسبها وتُمدّ إلى العرض المعتمد
    "AR-F01|t1": [454, 2438, 2523, 1304, 2829], "AR-F01|t2": [1899, 1474, 1474, 1474, 3226], "AR-F02|t1": [454, 2551, 1474, 1247, 1361, 2460],
    "AR-F04|t1": [454, 3402, 1984, 1531, 2177], "PR-F01|t1": [454, 2835, 1191, 1474, 1474, 2120], "PR-F01|t2": [1757, 2041, 2041, 3708],
    "PR-F02|t1": [454, 2551, 1134, 1276, 1276, 1332, 1525], "PR-F02|t2": [454, 2835, 2268, 2268, 1723], "PR-F03|t1": [454, 2268, 1389, 1361, 1361, 1389, 1327],
    "PR-F04|t1": [454, 2835, 1134, 1474, 1474, 2177], "PR-F05a|t1": [454, 2835, 1134, 1757, 1701, 1667], "PR-F05a|t2": [2551, 1871, 1984, 3141],
    "AR-F03|t1": [3127, 1984, 1418, 4260] };
  const headW = (t) => (isPR(t) ? [1692, 4252, 1750, 3350] : [1841, 3961, 1750, 3350]);
  const SIGN_W = [4400, 2950, 2950];
  const sumW = (W) => W.reduce((a, b) => a + b, 0);
  function bodyW(t, old) {
    if (old.length === 2) return [2350, isPR(t) ? 7950 : 8377];
    if (old[0] >= 600) { const s = sumW(old), W = old.map((w) => Math.round(w * 10300 / s)); W[W.length - 1] += 10300 - sumW(W); return W; }
    if (t.id === "AR-F01") return [566, 3874, 3100, 1000, 2646];
    if (t.id === "PR-F01") return [426, 4296, 1285, 1590, 1590, 2287];
    const n = isPR(t) ? 426 : 566, total = (isPR(t) ? 11474 : 11186) - n, s = sumW(old) - old[0];
    const W = [n].concat(old.slice(1).map((w) => Math.round(w * total / s))); W[W.length - 1] += total + n - sumW(W); return W;
  }
  /* «عنوان العمل: شرحه» في التقرير الإداري اليومي: العنوان غامق */
  const workTitle = (v) => { const m = /^([^:\n]{3,90}:)([ \t]*\S[\s\S]*)$/.exec(String(v == null ? "" : v)); return m ? [m[1], m[2]] : null; };
  const wOpen = (W, cls) => { const s = sumW(W), over = Math.max(0, (s - 9360) / 2);
    return `<table class="arf-t ${cls}" style="width:${(s / 122.4).toFixed(2)}cqw;margin-inline:${(-over / 122.4).toFixed(2)}cqw"><colgroup>${W.map((w) => `<col style="width:${(w * 100 / s).toFixed(2)}%">`).join("")}</colgroup>`; };

  /* final: للطباعة والتنزيل بعد تحميل صور الملحق */
  function formNodes(final) {
    const t = tpl(), h = d.head, N = [], el = (html) => { const w = document.createElement("div"); w.innerHTML = html.trim(); return w.firstElementChild; };
    N.push(el(`<div class="arf-title">${esc(t.t)}</div>`), el(`<div class="arf-code">${esc(t.code)}</div>`), el(`<div class="arf-per">الدورية: ${esc(t.per.split(" — ")[0])} | ${esc(t.purpose)}</div>`));
    const hv = t.head.map(([lb, k]) => [lb, h[k] || ""]);
    N.push(el(`${wOpen(headW(t), "arf-head")}<tbody>${[0, 2, 4].map((i) => `<tr><th>${esc(hv[i][0])}</th><td${i === 0 ? "" : ' class="arf-c"'}>${cell(hv[i][1])}</td><th>${esc(hv[i + 1][0])}</th><td class="arf-c">${cell(hv[i + 1][1])}</td></tr>`).join("")}</tbody></table>`));
    t.sec.forEach((s, si) => {
      N.push(el(`<div class="arf-sec">${esc(s.t)}</div>`));
      if (s.f) N.push(el(`${wOpen(bodyW(t, [1, 1]), "arf-fields" + (isPR(t) ? "" : " arf-ctr"))}<tbody>${s.f.map((lb) => `<tr><th>${esc(lb)}</th><td>${cell(fieldOut(t, fkey(si, lb), d.fields[fkey(si, lb)] || ""))}</td></tr>`).join("")}</tbody></table>`));
      if (s.tbl) {
        const rows = (d.tables[s.tbl.id] || []).map((r) => pctOf(s, r));
        const used = s.tbl.fixed ? rows : rows.filter((r) => cellsFilled(s, r));   // الصفوف المُدخَلة فقط: لا صفوف فارغة زائدة
        const all = s.tbl.fixed || used.length ? used : [s.tbl.heads.map(() => "")];
        const jst = s.tbl.num && !isPR(t), work = t.id === "AR-F01" && s.tbl.num;
        const tcell = (v, ci) => { const w = work && ci === 1 ? workTitle(v) : null; return w ? "<b>" + cell(w[0]) + "</b>" + cell(w[1]) : cell(v); };
        N.push(el(`${wOpen(bodyW(t, TPL_W[t.id + "|" + s.tbl.id] || s.tbl.heads.map(() => 2000)), "arf-data" + (jst ? " arf-jst" : "") + (work ? " arf-work" : ""))}<thead><tr>${s.tbl.heads.map((x, ci) => `<th${s.tbl.num && ci === 0 ? ' class="arf-n"' : isCenterCol(x) ? ' class="arf-c"' : ""}>${esc(x)}</th>`).join("")}</tr></thead><tbody>${all.map((r, ri) => `<tr>${s.tbl.heads.map((x, ci) => (s.tbl.num && ci === 0) ? `<td class="arf-n">${ri + 1}</td>` : (s.tbl.fixed && ci === 0) ? `<th>${esc(r[0])}</th>` : `<td${isCenterCol(x) ? ' class="arf-c"' : ""}>${tcell(r[ci], ci)}</td>`).join("")}</tr>`).join("")}</tbody></table>`));
      }
      if (s.note) N.push(el(`<div class="arf-note">${esc(s.note)}</div>`));
    });
    if (t.stat) statNodes(N, el);
    if (t.note) N.push(el(`<div class="arf-note">${esc(t.note)}</div>`));
    N.push(el(`<div class="arf-sec">الإعداد والمراجعة والاعتماد</div>`));
    const sr = signRows();
    N.push(el(`${wOpen(SIGN_W, "arf-data arf-ctr arf-sign")}<thead><tr><th>معدّ التقرير</th><th>المسؤول المباشر</th><th>جهة الاعتماد</th></tr></thead><tbody>${sr.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`));
    return N.concat(App.admPlus.photoNodes(d.photos, final));
  }
  /* توزيع العناصر على صفحات الترويسة؛ الجدول الطويل يُقسَم بين الصفحات مع تكرار رأسه */
  function paginateForm(container, nodes) {
    container.innerHTML = "";
    const newPage = () => { const p = document.createElement("div"); p.className = "lh-page arf-page"; const b = document.createElement("div"); b.className = "lh-body arf-body"; p.appendChild(b); container.appendChild(p); return b; };
    const over = (b) => b.scrollHeight > b.clientHeight + 1;
    let body = newPage(), pages = 1;
    nodes.forEach((n) => {
      if (n.classList.contains("arf-newpage") && body.children.length) { body = newPage(); pages++; }   // ملحق الصور يبدأ في صفحة بعد النموذج
      body.appendChild(n);
      if (!over(body)) return;
      if (n.classList.contains("arf-sign") && body.children.length > 2) {   // جدول الاعتماد لا ينقسم: ينتقل كله مع عنوانه
        const sec = n.previousElementSibling; body = newPage(); pages++; if (sec && sec.classList.contains("arf-sec")) body.appendChild(sec); body.appendChild(n); return;
      }
      if (n.tagName === "TABLE" && n.tBodies[0] && n.tBodies[0].rows.length > 1) {
        const rows = [...n.tBodies[0].rows]; n.tBodies[0].innerHTML = "";
        let cur = n;
        rows.forEach((r) => {
          cur.tBodies[0].appendChild(r);
          // الصف الأول لا يتّسع: ينتقل الجدول كله (ومعه عنوان قسمه) إلى صفحة جديدة بدل أن يُقصّ
          if (over(body) && cur === n && cur.tBodies[0].rows.length === 1 && body.children.length > 1) {
            const prev = n.previousElementSibling, sec = prev && prev.classList.contains("arf-sec") ? prev : null;
            if (!sec || body.children.length > 2) { body = newPage(); pages++; if (sec) body.appendChild(sec); body.appendChild(n); }
          }
          if (over(body) && cur.tBodies[0].rows.length > 1) { r.remove(); body = newPage(); pages++; cur = n.cloneNode(false); if (n.tHead) cur.appendChild(n.tHead.cloneNode(true)); n.querySelectorAll("colgroup").forEach((cg) => cur.insertBefore(cg.cloneNode(true), cur.firstChild)); cur.appendChild(document.createElement("tbody")); body.appendChild(cur); cur.tBodies[0].appendChild(r); }
        });
        return;
      }
      if (body.children.length > 1) { n.remove(); body = newPage(); pages++; body.appendChild(n); }
    });
    return pages;
  }
  function renderPreview() {
    paintChecks();
    const host = $("ar-preview"); if (!host) return;
    const n = paginateForm(host, formNodes());
    const pc = $("ar-pages"); if (pc) pc.textContent = App.docRender ? App.docRender.pageCountLabel(n) : n + " صفحات";
  }
  /* صور الملحق تُحمَّل قبل بناء الصفحات؛ وإن فُتح تقرير آخر أثناء ذلك توقف التصدير */
  async function photosIn() {
    const key = d._arch; if (!(d.photos || []).length) return true;
    await App.admPlus.photosReady(d.photos); if (d._arch === key) return true;
    ui.toast("فُتح تقرير آخر أثناء التجهيز: أعد التصدير"); return false;
  }
  const decoded = (root) => Promise.all([...root.querySelectorAll(".arf-photo img")].map((i) => i.decode().catch(() => { /* تظهر بلا انتظار */ })));
  async function printForm(asPdf) {
    const root = $("print-root"); if (!root) return;
    const ph = (d.photos || []).length; if (ph && !(await photosIn())) return;
    document.body.classList.add("printing");
    paginateForm(root, formNodes(true)); if (ph) await decoded(root);
    const title = document.title; document.title = fileName();
    const cleanup = () => { document.body.classList.remove("printing"); root.innerHTML = ""; document.title = title; window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    setTimeout(() => window.print(), 80);
    ui.toast(asPdf ? "اختر «حفظ بتنسيق PDF» ومقاس الورق Letter بدون هوامش" : "اختر الطابعة، ومقاس الورق Letter بدون هوامش");
  }

  /* PDF مباشر بضغطة واحدة بلا نافذة طباعة (صور الصفحات في ملف PDF) */
  async function downloadPdf() {
    const root = $("print-root"); if (!root || !App.pdfDirect) return printForm(true);
    if (document.body.classList.contains("printing")) return;
    document.body.classList.add("printing"); const name = fileName(), ph = (d.photos || []).length;
    try {
      if (ph && !(await photosIn())) return;
      paginateForm(root, formNodes(true)); if (ph) await decoded(root);
      ui.toast("يجري إعداد ملف PDF…");
      await App.pdfDirect.fromPages(root.querySelectorAll(".lh-page"), name);
      ui.toast("نُزّل ملف PDF");
    } catch (x) { ui.toast("تعذّر إنشاء PDF مباشرة: " + ((x && x.message) || x) + " — جرّب الطباعة"); }
    finally { document.body.classList.remove("printing"); root.innerHTML = ""; }
  }

  /* ===== Word: يُملأ ملف النموذج الأصلي نفسه (assets/admforms) فيبقى تنسيقه وترويسته كما هما تماماً ===== */
  const WNS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const norm = (s) => String(s || "").replace(/\s+/g, " ").replace(/[إأآ]/g, "ا").trim();
  /* التقرير الإحصائي في ملف Word: فقرات وجداول وصور الرسوم في قالب تقريرك الفعلي (assets/admforms/AR-F03.docx) تُستبدل بأرقام هذا الشهر */
  function makeStatWord(xml, zip, kids, q, txt, setCell) {
    const { S, st, c, tx } = statCalc(), body = q(xml, "body")[0], ps = () => kids(body, "p");
    const mkRun = (rp0, text, bold) => { const r = xml.createElementNS(WNS, "w:r"); if (rp0) { const rp = rp0.cloneNode(true); if (!bold) kids(rp, "b").concat(kids(rp, "bCs")).forEach((x) => rp.removeChild(x)); r.appendChild(rp); } const t1 = xml.createElementNS(WNS, "w:t"); t1.setAttribute("xml:space", "preserve"); t1.textContent = text; r.appendChild(t1); return r; };
    const runsOf = (p) => kids(p, "r").filter((r) => q(r, "t").length);
    function setPara(p, text) { const rs = runsOf(p); if (!rs.length) return; const rp = kids(rs[0], "rPr")[0]; rs.forEach((r) => p.removeChild(r)); p.appendChild(mkRun(rp, text, true)); }
    function setLabelValue(p, label, val) { const rs = runsOf(p); if (!rs.length) return; const rp = kids(rs[0], "rPr")[0]; rs.forEach((r) => p.removeChild(r)); p.appendChild(mkRun(rp, label + " ", true)); p.appendChild(mkRun(rp, val, false)); }
    const find = (re) => ps().find((p) => re.test(txt(p).trim()));
    function paragraphs() {
      let p;
      if ((p = find(/^الفترة المشمولة بالتقرير/))) setLabelValue(p, "الفترة المشمولة بالتقرير:", S.periodLine(st, c));
      if ((p = find(/^إجمالي عدد الحاضرين:/))) setLabelValue(p, "إجمالي عدد الحاضرين:", S.totalLine(c));
      if ((p = find(/^يقدّم هذا التقرير/))) setPara(p, tx.intro1);
      if ((p = find(/^بلغ إجمالي عدد الحاضرين/))) setPara(p, tx.intro2);
      if ((p = find(/^يُلاحظ من الجدول/))) setPara(p, tx.note1);
      if ((p = find(/^من إجمالي .* حاضراً/))) setPara(p, tx.note2);
      if ((p = find(/^مشروع التمكين الاقتصادي/))) setPara(p, HDR().project);
    }
    const cnt = (tc, v, center) => setCell(tc, String(v), false, center);
    function fillDist(tbl, trs, cellsOf, rows, total) {
      let body0 = trs.slice(1, -1); const totalTr = trs[trs.length - 1];
      while (body0.length < rows.length) { const cl = body0[body0.length - 1].cloneNode(true); tbl.insertBefore(cl, totalTr); body0.push(cl); }
      body0.slice(Math.max(rows.length, 1)).forEach((tr) => tbl.removeChild(tr)); body0 = body0.slice(0, Math.max(rows.length, 1));
      rows.forEach((r, i) => { const cs = cellsOf(body0[i]); setCell(cs[0], r.name); cnt(cs[1], r.n, true); cnt(cs[2], r.pct, true); });
      const tc = cellsOf(totalTr); setCell(tc[0], "الإجمالي"); cnt(tc[1], total, true); cnt(tc[2], total ? "100%" : "0.0%", true);
    }
    function table(tbl, trs, head, cellsOf) {
      const h = head.join("|"), nm = (x) => norm(x);
      if (h === ["المسار التدريبي", "ذكور", "إناث", "الإجمالي"].map(nm).join("|")) {
        c.tr.forEach((r, i) => { const tr = trs[i + 1]; if (!tr) return; const cs = cellsOf(tr); setCell(cs[0], r.name); cnt(cs[1], r.m, true); cnt(cs[2], r.f, true); cnt(cs[3], r.t, true); });
        const last = trs[trs.length - 1], cs = cellsOf(last); setCell(cs[0], "الإجمالي"); cnt(cs[1], c.M, true); cnt(cs[2], c.F, true); cnt(cs[3], c.T, true); return true;
      }
      if (h === ["الوضع الصحي", "العدد", "النسبة"].map(nm).join("|")) { fillDist(tbl, trs, cellsOf, c.health.rows, c.health.total); return true; }
      if (h === ["الحالة الاجتماعية", "العدد", "النسبة"].map(nm).join("|")) { fillDist(tbl, trs, cellsOf, c.marital.rows, c.marital.total); return true; }
      if (h === ["مستوى الدخل", "العدد", "النسبة"].map(nm).join("|")) { fillDist(tbl, trs, cellsOf, c.income.rows, c.income.total); return true; }
      if (h === ["المنطقة", "العدد", "النسبة"].map(nm).join("|")) { fillDist(tbl, trs, cellsOf, c.region.rows, c.region.total); return true; }
      return false;
    }
    async function images() { const figs = S.figures(st, c); for (let i = 0; i < figs.length; i++) { const bytes = await S.pngBytes(figs[i].cv()); zip.file("word/media/image" + (i + 1) + ".png", bytes); } }
    return { paragraphs, table, images };
  }
  /* الخط المعتمد من ملفات المستخدم: Sakkal Majalla بحجم 14 لكل نص في كل تقرير (العناوين والجداول والملاحظات) */
  function unifyFont(xml) {
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const make = (name, attrs) => { const e = xml.createElementNS(W, "w:" + name); Object.keys(attrs).forEach((k) => e.setAttributeNS(W, "w:" + k, attrs[k])); return e; };
    [...xml.getElementsByTagNameNS(W, "r")].forEach((r) => {
      let rp = [...r.childNodes].find((x) => x.namespaceURI === W && x.localName === "rPr");
      if (!rp) { rp = xml.createElementNS(W, "w:rPr"); r.insertBefore(rp, r.firstChild); }
      const F = "Sakkal Majalla";
      [["rFonts", { ascii: F, hAnsi: F, cs: F, eastAsia: F }], ["sz", { val: "28" }], ["szCs", { val: "28" }]].forEach(([name, attrs]) => {
        const old = [...rp.childNodes].find((x) => x.namespaceURI === W && x.localName === name);
        if (old) { Object.keys(attrs).forEach((k) => old.setAttributeNS(W, "w:" + k, attrs[k])); return; }
        // ترتيب عناصر rPr ملزم في Word
        const after = { rFonts: [], sz: ["rStyle", "rFonts", "b", "bCs", "i", "iCs", "caps", "strike", "noProof", "color", "spacing", "w", "kern", "position"], szCs: ["rStyle", "rFonts", "b", "bCs", "i", "iCs", "caps", "strike", "noProof", "color", "spacing", "w", "kern", "position", "sz"] }[name];
        const next = name === "rFonts" ? [...rp.childNodes].find((x) => x.localName !== "rStyle") : [...rp.childNodes].find((x) => x.nodeType === 1 && !after.includes(x.localName));
        rp.insertBefore(make(name, attrs), next || null);
      });
    });
  }

  async function fillDocx() {
    if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
    const ph = (d.photos || []).slice();   // قبل أول انتظار: قد يُفتح تقرير آخر أثناء التجهيز
    const t = tpl(), res = await fetch("assets/admforms/" + t.id + ".docx?v=" + (t.stat ? 2 : 1));
    if (!res.ok) throw new Error("تعذّر تحميل ملف النموذج");
    const zip = await window.JSZip.loadAsync(await res.arrayBuffer());
    const xml = new DOMParser().parseFromString(await zip.file("word/document.xml").async("string"), "application/xml");
    const q = (n, tag) => [...n.getElementsByTagNameNS(WNS, tag)];
    const kids = (n, tag) => [...n.childNodes].filter((c) => c.namespaceURI === WNS && c.localName === tag);
    const txt = (n) => q(n, "t").map((x) => x.textContent).join("");
    /* جدول الترويسة أعرض قليلاً من النص (يمتدّ نحو الهامشين) وعمودا القيم أوسع: اسم المشروع الطويل يتّسع */
    { const tb0 = q(xml, "tbl")[0], grid = tb0 && kids(tb0, "tblGrid")[0], cols = grid ? kids(grid, "gridCol") : [];
      if (cols.length === 4) {
        const W = headW(t), setW = (e, v) => e.setAttributeNS(WNS, "w:w", String(v));
        const hw = kids(kids(tb0, "tblPr")[0] || tb0, "tblW")[0]; if (hw) { setW(hw, sumW(W)); hw.setAttributeNS(WNS, "w:type", "dxa"); }
        cols.forEach((c, i) => setW(c, W[i]));
        kids(tb0, "tr").forEach((tr) => { const cs = kids(tr, "tc"); if (cs.length !== 4) return; cs.forEach((tc, i) => { const pr = kids(tc, "tcPr")[0], w = pr && kids(pr, "tcW")[0]; if (w) setW(w, W[i]); }); });
      } }
    /* جدول الإعداد والاعتماد (آخر جدول): بعرض الترويسة نفسه، وعمود المعدّ أوسع كي لا ينكسر «الاسم والتوقيع» */
    { const all = q(xml, "tbl"), tb1 = all[all.length - 1], grid = tb1 && kids(tb1, "tblGrid")[0], cols = grid ? kids(grid, "gridCol") : [];
      if (all.length > 1 && cols.length === 3) {
        const W = [4400, 2950, 2950], setW = (e, v) => e.setAttributeNS(WNS, "w:w", String(v));
        cols.forEach((c, i) => setW(c, W[i]));
        const tw = kids(kids(tb1, "tblPr")[0] || tb1, "tblW")[0]; if (tw) { setW(tw, 10300); tw.setAttributeNS(WNS, "w:type", "dxa"); }
        kids(tb1, "tr").forEach((tr) => { const cs = kids(tr, "tc"); if (cs.length !== 3) return; cs.forEach((tc, i) => { const pr = kids(tc, "tcPr")[0], w = pr && kids(pr, "tcW")[0]; if (w) setW(w, W[i]); }); });
      } }
    /* نص في خلية: أول فقرة فيها تحتفظ بخصائصها، وكل سطر فقرة، والخط كخط النموذج */
    function setCell(tc, text, append, center) {
      const ps = kids(tc, "p"), p0 = ps[0]; if (!p0) return;
      const base = append ? txt(tc).trim() + " " : "";
      const lines = String(base + (text == null ? "" : text)).split("\n");
      ps.slice(1).forEach((p) => tc.removeChild(p));
      [...p0.childNodes].filter((c) => !(c.namespaceURI === WNS && c.localName === "pPr")).forEach((c) => p0.removeChild(c));
      lines.forEach((ln, i) => {
        const p = i === 0 ? p0 : p0.cloneNode(true); if (i) [...p.childNodes].filter((c) => !(c.namespaceURI === WNS && c.localName === "pPr")).forEach((c) => p.removeChild(c));
        const r = xml.createElementNS(WNS, "w:r"), rp = xml.createElementNS(WNS, "w:rPr");
        const rf = xml.createElementNS(WNS, "w:rFonts"); ["ascii", "hAnsi", "cs", "eastAsia"].forEach((a) => rf.setAttributeNS(WNS, "w:" + a, "Sakkal Majalla")); rp.appendChild(rf);
        [["w:color", "222222"], ["w:sz", "28"], ["w:szCs", "28"]].forEach(([tg, v]) => { const e = xml.createElementNS(WNS, tg); e.setAttributeNS(WNS, "w:val", v); rp.appendChild(e); });
        rp.appendChild(xml.createElementNS(WNS, "w:rtl")); r.appendChild(rp);
        const tt = xml.createElementNS(WNS, "w:t"); tt.setAttribute("xml:space", "preserve"); tt.textContent = ln; r.appendChild(tt); p.appendChild(r);
        if (i) tc.appendChild(p);
      });
      if (center) kids(tc, "p").forEach((p) => {   // توسيط النص أفقياً في الخلية (عمود «الحالة»)
        let pp = kids(p, "pPr")[0]; if (!pp) { pp = xml.createElementNS(WNS, "w:pPr"); p.insertBefore(pp, p.firstChild); }
        kids(pp, "jc").forEach((x) => pp.removeChild(x));
        const jc = xml.createElementNS(WNS, "w:jc"); jc.setAttributeNS(WNS, "w:val", "center");
        const rpr = kids(pp, "rPr")[0]; if (rpr) pp.insertBefore(jc, rpr); else pp.appendChild(jc);
      });
    }
    const statWord = t.stat ? makeStatWord(xml, zip, kids, q, txt, setCell) : null;
    if (statWord) statWord.paragraphs();
    const hv = new Map(t.head.map(([lb, k]) => [norm(lb), d.head[k] || ""]));
    const fv = new Map(); t.sec.forEach((s, si) => (s.f || []).forEach((lb) => fv.set(norm(lb), fieldOut(t, fkey(si, lb), d.fields[fkey(si, lb)] || ""))));
    q(xml, "tbl").forEach((tbl) => {
      const trs = kids(tbl, "tr"); if (!trs.length) return;
      const cellsOf = (tr) => kids(tr, "tc"), head = cellsOf(trs[0]).map((c) => norm(txt(c)));
      if (t.stat && statWord && statWord.table(tbl, trs, head, cellsOf)) return;
      // جدول بيانات: صفه الأول عناوين أحد جداول النموذج
      const s = t.sec.find((x) => x.tbl && x.tbl.heads.length === head.length && x.tbl.heads.every((h2, i) => norm(h2) === head[i]));
      if (s) {
        const rows = (d.tables[s.tbl.id] || []).map((r) => pctOf(s, r));
        if (s.tbl.fixed) { trs.slice(1).forEach((tr) => { const cs = cellsOf(tr), r = rows.find((x) => norm(x[0]) === norm(txt(cs[0]))); if (r) cs.forEach((c, ci) => { if (ci) setCell(c, r[ci] || "", false, isCenterCol(s.tbl.heads[ci])); }); }); return; }
        const data = rows.filter((r) => r.some((c, ci) => String(c || "").trim() && !(s.tbl.num && ci === 0)));
        let body = trs.slice(1);
        while (body.length < data.length) { const cl = body[body.length - 1].cloneNode(true); tbl.appendChild(cl); body.push(cl); }
        body.slice(Math.max(data.length, 1)).forEach((tr) => tbl.removeChild(tr));   // صفوف النموذج الأصلي الفارغة الزائدة (حتى 9 في اليومي) تُحذف
        body = body.slice(0, Math.max(data.length, 1));
        data.forEach((r, ri) => cellsOf(body[ri]).forEach((c, ci) => { if (s.tbl.num && ci === 0) setCell(c, String(ri + 1)); else setCell(c, r[ci] || "", false, isCenterCol(s.tbl.heads[ci])); }));
        return;
      }
      // جدول الاعتماد
      if (head.join("|") === ["معدّ التقرير", "المسؤول المباشر", "جهة الاعتماد"].map(norm).join("|")) {
        signRows().forEach((r, ri) => { if (trs[ri + 1]) cellsOf(trs[ri + 1]).forEach((c, ci) => { if (r[ci] != null) setCell(c, r[ci], false, true); }); });
        return;
      }
      // جداول (عنوان | قيمة): الترويسة والحقول النصية
      trs.forEach((tr) => { const cs = cellsOf(tr); cs.forEach((c, ci) => { const k = norm(txt(c)), nx = cs[ci + 1]; if (!nx || norm(txt(nx))) return; if (hv.has(k)) setCell(nx, hv.get(k), false, true); else if (fv.has(k)) setCell(nx, fv.get(k)); }); });
    });
    if (statWord) await statWord.images();
    /* بقية الجداول بالعرض والمحاذاة المعتمدين (bodyW): الشرح مضبوط من الطرفين، وعمود العناوين ثابت */
    const setJc = (p, v) => { let pp = kids(p, "pPr")[0]; if (!pp) { pp = xml.createElementNS(WNS, "w:pPr"); p.insertBefore(pp, p.firstChild); }
      kids(pp, "jc").forEach((x) => pp.removeChild(x)); const jc = xml.createElementNS(WNS, "w:jc"); jc.setAttributeNS(WNS, "w:val", v);
      const rpr = kids(pp, "rPr")[0]; if (rpr) pp.insertBefore(jc, rpr); else pp.appendChild(jc);
      // القالب يعطّل اتجاه الفقرة (bidi=0)، فالسطر القصير المضبوط يبدأ من اليسار: نعيده لليمين كما في الملف المعتمد
      if (v === "both") kids(pp, "bidi").forEach((b) => b.setAttributeNS(WNS, "w:val", "1")); };
    q(xml, "tbl").slice(0, 1).forEach((tb) => kids(tb, "tr").forEach((tr) => kids(tr, "tc").forEach((tc) => kids(tc, "p").forEach((p) => setJc(p, "center")))));
    const boldTitle = (tc) => { const p = kids(tc, "p")[0], r = p && kids(p, "r")[0], tx = r && kids(r, "t")[0], w = tx && workTitle(tx.textContent); if (!w) return;
      const r2 = r.cloneNode(true); kids(r2, "t")[0].textContent = w[1]; tx.textContent = w[0]; tx.setAttribute("xml:space", "preserve");
      const rp = kids(r, "rPr")[0], at = rp && [...rp.childNodes].find((x) => !["rStyle", "rFonts"].includes(x.localName));
      if (rp) ["b", "bCs"].forEach((n) => rp.insertBefore(xml.createElementNS(WNS, "w:" + n), at || null));
      p.insertBefore(r2, r.nextSibling); };
    { const all = q(xml, "tbl"), setW = (e, v) => e.setAttributeNS(WNS, "w:w", String(v));
      all.slice(1).filter((tb) => !/معدّ التقرير/.test(txt(kids(tb, "tr")[0] || tb))).forEach((tb) => {
        const grid = kids(tb, "tblGrid")[0], cols = grid ? kids(grid, "gridCol") : [], old = cols.map((c) => Number(c.getAttributeNS(WNS, "w") || c.getAttribute("w:w")) || 0), sum = old.reduce((a, b) => a + b, 0);
        if (!cols.length || sum < 6000 || (sum > 9800 && cols.length !== 2)) return;
        const isWork = cols.length === 5 && old[0] < 600;
        const W = bodyW(t, old), num = old[0] < 600;
        cols.forEach((c, i) => setW(c, W[i]));
        const tw = kids(kids(tb, "tblPr")[0] || tb, "tblW")[0]; if (tw) { setW(tw, sumW(W)); tw.setAttributeNS(WNS, "w:type", "dxa"); }
        kids(tb, "tr").forEach((tr, ri) => { const cs = kids(tr, "tc"); if (cs.length !== cols.length) return; cs.forEach((tc, i) => {
          const pr = kids(tc, "tcPr")[0], w = pr && kids(pr, "tcW")[0]; if (w) setW(w, W[i]);
          const wide = cols.length === 2 ? i === 1 : W[i] >= 1800;   // أعمدة النص لا الرقم ولا الحالة ولا عناوين البنود
          if (cols.length === 2 && i === 0) { kids(tc, "p").forEach((p) => setJc(p, isPR(t) ? "right" : "center")); return; }
          if (ri === 0 && cols.length > 2 || !wide) return;
          if (isWork && i === 1) boldTitle(tc);
          kids(tc, "p").forEach((p) => { let pp = kids(p, "pPr")[0]; const cur = pp && kids(pp, "jc")[0]; if (cur && cur.getAttributeNS(WNS, "val") === "center" && !(isWork && i === 4)) return;   // ما هو موسَّط في القالب (الأرقام) يبقى موسَّطاً
            setJc(p, isWork && i === 4 ? "center" : cols.length === 2 || (num && !isPR(t)) ? "both" : "right"); });
        }); });
      }); }
    await App.admPlus.photoWord(zip, xml, ph);
    unifyFont(xml);
    zip.file("word/document.xml", new XMLSerializer().serializeToString(xml));
    return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }

  /* ===== النموذج ===== */
  const HEAD_TYPES = { day: "date", prep: "date" };
  function renderForm() {
    const host = $("ar-form"); if (!host) return;
    const t = tpl();
    /* دوام اليوم من صفحة «دوام الموظفين» (ما لم يكن التقرير معتمداً) */
    if (t.id === "AR-F01" && App.staffAtt && d && !isApproved(d)) App.staffAtt.apply(d, dateOf(t, d.head));
    const pz = $("ar-pair-zip"); if (pz) pz.hidden = !/^(AR|PR)-F0[123]$/.test(t.id);
    const groups = [...new Set(TPLS.map((x) => x.grp))];
    host.innerHTML = `<label class="field"><span>النموذج</span><select id="ar-tpl">${groups.map((g) => `<optgroup label="${esc(g)}">${TPLS.filter((x) => x.grp === g).map((x) => `<option value="${x.id}" ${x.id === t.id ? "selected" : ""}>${esc(x.t)} — ${esc(x.code)}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <div class="ar-newrow"><label class="field"><span>تقرير جديد بتاريخ آخر</span><input type="date" id="ar-new-date" value="${esc(nextDateOf(t))}"></label><button type="button" class="btn" data-ar-act="new-at">➕ ابدأ تقريراً جديداً</button></div><p class="cc-note ar-newnote">يبقى التقرير الحالي محفوظاً في الأرشيف ويبدأ تقرير فارغ بالتاريخ المختار.</p>
      <p class="ar-purpose">${esc(t.purpose)} <small>(الدورية: ${esc(t.per)})</small></p>
      <div class="ar-checks" id="ar-checks" role="status" hidden></div>
      <details class="ar-fixedbox"><summary>⚙️ البيانات الثابتة للترويسة (تُطبَّق على كل التقارير)</summary><div class="grid-fields"><label class="field"><span>المشروع / الإدارة</span><input data-ar-fx="project" value="${esc(HDR().project)}"></label><label class="field"><span>اسم معدّ التقرير</span><input data-ar-fx="by" value="${esc(HDR().by)}"></label><label class="field"><span>القسم / الموقع</span><input data-ar-fx="dept" value="${esc(HDR().dept)}"></label>${t.id === "PR-F01" ? `<label class="field"><span>المستهدف اليومي للأفراد</span><input data-ar-fx="targetPeople" inputmode="numeric" value="${esc(HDR().targetPeople)}"></label><label class="field"><span>مستهدف صفّي الاستبيانات والتوقيع على الكشوف</span><input data-ar-fx="targetSurveys" inputmode="numeric" value="${esc(HDR().targetSurveys)}"></label><label class="field"><span>أيام المجموعة الأولى (لمستهدف كل مسار من كشف الطلبة)</span><select data-ar-fx="g1Days"><option value="0,2,4" ${String(HDR().g1Days || "0,2,4") === "0,2,4" ? "selected" : ""}>الأحد والثلاثاء والخميس</option><option value="6,1,3" ${HDR().g1Days === "6,1,3" ? "selected" : ""}>السبت والاثنين والأربعاء</option></select></label><label class="field"><span>نبّهني إذا قلّ الحضور عن (%)</span><input type="number" min="0" max="100" data-ar-fx="attMin" value="${esc(HDR().attMin || "70")}"></label><label class="field ar-wide"><span>المسارات الثابتة في أول جدول الإنجاز اليومي (سطر لكل مسار بالترتيب)</span><textarea rows="5" data-ar-fx="trackOrder">${esc(HDR().trackOrder)}</textarea></label>` : ""}${t.id === "AR-F01" || t.id === "PR-F01" ? `<label class="field"><span>يبدأ ترقيم التقرير اليومي من رقم</span><input data-ar-fx="seqStart" inputmode="numeric" value="${esc(HDR().seqStart)}"></label><label class="field"><span>…ابتداءً من تاريخ</span><input type="date" data-ar-fx="seqFrom" value="${esc(HDR().seqFrom)}"></label>` : ""}${t.id === "AR-F03" ? `<label class="field ar-wide"><span>المخطط الشهري لمؤشرات الأداء (سطر لكل مؤشر بالترتيب: المعاملات، التكليفات، الاجتماعات، الشراء، الغياب، التأخير)</span><textarea rows="6" data-ar-fx="plansAR03">${esc(HDR().plansAR03)}</textarea></label>` : ""}${t.id === "PR-F03" ? `<label class="field ar-wide"><span>أعداد ملتحقي المراحل السابقة (سطر لكل مرحلة بالترتيب)</span><textarea rows="3" data-ar-fx="prPhases">${esc(HDR().prPhases)}</textarea></label><label class="field"><span>خريجو المراحل المكتملة</span><input data-ar-fx="prGrads" inputmode="numeric" value="${esc(HDR().prGrads)}"></label><label class="field"><span>المستهدف الكلي للمشروع</span><input data-ar-fx="prTotal" inputmode="numeric" value="${esc(HDR().prTotal)}"></label>` : ""}${t.id === "AR-F01" ? `<label class="field ar-wide"><span>الجملة الثابتة في «المعيقات / المستجدات» (تبقى أول سطر دائماً)</span><textarea rows="3" data-ar-fx="blockerFixed">${esc(HDR().blockerFixed)}</textarea></label>` : ""}</div><p class="cc-note">تظهر هذه القيم ثابتة في ترويسة كل تقرير. غيّرها هنا أو في الحقل نفسه داخل أي تقرير، فتتغير في كل التقارير القديمة والجديدة (يبقى «الجهة / الموقع» في تقرير الزيارة و«الموقع / المنطقة» في تقرير النشاط حرّين).</p></details>
      <div class="grid-fields">${t.head.map(([label, k]) => `<label class="field"><span>${esc(label)}</span><input type="${HEAD_TYPES[k] || "text"}" data-ar-h="${k}" value="${esc(d.head[k] || "")}"${fixedKeys(t).includes(k) ? ' data-ar-fx="' + k + '" class="ar-fixed" title="قيمة ثابتة لكل التقارير: عدّلها هنا فتتغير في كلها"' : ""}></label>`).join("")}</div>
      ${FROM_ARC[t.id] ? `<div class="ar-from"><b>📥 خذ البيانات من ${esc(FROM_ARC[t.id].label)}</b><p class="cc-note">يجلب من نظام المركز لهذا اليوم: عدد الحاضرين لكل مسار من صفحة «إحصائيات المسارات» (مستهدف المسار = طلبة مجموعة اليوم في كشف الطلبة، والغياب = المستهدف − الحاضرين). الصفوف الثابتة (المسارات، ومتابعة سير التدريبات) تبقى في أول الجدول كل يوم وتتغير قيمها فقط، ثم تليها أنشطة التقرير الإداري المؤرشف بلا تكرار. غذِّني بملاحظاتك واضغط «توليد التقرير» لأعيد صياغة بقية الأنشطة والفقرات.</p><div class="ar-dg-row"><label class="field"><span>تاريخ التقرير المصدر</span><input type="date" id="ar-src-date" value="${esc(dateOf(t, d.head))}"></label><button type="button" class="btn secondary small" data-ar-act="arc-from">📥 خذ البيانات</button></div>${t.id === "PR-F01" ? `<label class="cc-chk ar-mb"><input type="checkbox" data-ar-sv ${showSv(d) ? "checked" : ""}> <span>أضف صفّي «الاستبيانات والتعهد» و«التوقيع على الكشوفات» إلى هذا التقرير</span></label>` : ""}${progHtml()}</div>` : ""}
      ${FROM_RANGE[t.id] ? `<div class="ar-from"><b>📥 خذ البيانات من ${esc(FROM_RANGE[t.id].title)}</b><p class="cc-note">يجمع من ${esc(FROM_RANGE[t.id].title)} في فترة التقرير (${esc(FROM_RANGE[t.id].label)}): ${esc(FROM_RANGE[t.id].hint)}. ما ليس فيها تكمله بنفسك.</p><div class="ar-dg-row"><label class="field"><span>من</span><input type="date" id="ar-rg-from" value="${esc(dgRange(t)[0])}"></label><label class="field"><span>إلى</span><input type="date" id="ar-rg-to" value="${esc(dgRange(t)[1])}"></label><button type="button" class="btn secondary small" data-ar-act="arc-range">📥 خذ البيانات</button></div></div>` : ""}
      <div class="ai-box ar-ai">
        <div class="ai-head"><span>✨ اكتب التقرير كاملاً بالذكاء الاصطناعي</span><button class="btn secondary small" type="button" data-ar-act="ai-settings">الإعدادات</button></div>
        ${itemsTbl(t) ? "" : `<div class="ar-dg"><span class="cc-note">استعن بتقاريرك المؤرشفة (اليومية وغيرها) في هذا التقرير:</span><div class="ar-dg-row"><label class="field"><span>من</span><input type="date" id="ar-dg-from" value="${esc(dgRange(t)[0])}"></label><label class="field"><span>إلى</span><input type="date" id="ar-dg-to" value="${esc(dgRange(t)[1])}"></label><button type="button" class="btn secondary small" data-ar-act="arc-digest">📚 أضف ملخصها إلى الملاحظات</button></div></div>`}
        ${itemsTbl(t) ? `<p class="cc-note">اكتب كل معاملة في سطر مستقل؛ يضع كل سطر في صف «${esc(itemsTbl(t).heads[1])}» ويولّد له بقية الأعمدة (${esc(itemsTbl(t).heads.slice(2).join("، "))}).</p>` : ""}
        ${FROM_RANGE[t.id] ? `<label class="cc-chk ar-mb"><input type="checkbox" data-ar-mb ${d.mergeBase !== false ? "checked" : ""}> <span>ادمج ملاحظاتك مع بيانات ${esc(FROM_RANGE[t.id].title)} للفترة (من/إلى في بطاقة «خذ البيانات») في تقرير واحد</span></label>` : ""}
        <textarea id="ar-notes" rows="${itemsTbl(t) ? 7 : 4}" placeholder="${itemsTbl(t) ? "اكتب كل معاملة في سطر مستقل، مثال:&#10;استلام 3 مراسلات من الجمعية&#10;اجتماع مع المدربين حول الجدول&#10;تأخر توريد الأقمشة" : "اكتب ملاحظاتك المختصرة عمّا حدث، مثال: استلمنا 3 مراسلات من الجمعية، اجتماع مع المدربين حول الجدول، تأخر توريد الأقمشة، 12 حاضراً من 14 موظفاً…"}">${esc(d.notes || "")}</textarea>
        <div class="btn-row"><button class="btn" type="button" data-ar-act="ai-all">توليد التقرير</button><button class="btn" type="button" data-ar-act="ai-bridge" title="يرسل الطلب إلى Claude Code على جهازك عبر الجسر المحلي ويطبّق الردّ تلقائياً">✨ توليد بـ Claude</button><button class="btn danger" type="button" data-ar-act="ai-stop" hidden>إيقاف</button></div>
        <details class="ar-claude"><summary>بلا مفتاح: استعن بـ Claude المجاني (نسخ ولصق)</summary>
          <div class="btn-row"><button class="btn secondary small" type="button" data-ar-act="cl-copy">📋 انسخ الطلب إلى Claude</button></div>
          <textarea id="ar-paste" rows="4" placeholder="الصق هنا ردّ Claude (كتلة JSON)"></textarea>
          <div class="btn-row"><button class="btn secondary small" type="button" data-ar-act="cl-apply">⬇️ طبّق الردّ على التقرير</button></div></details>
        <p class="ar-bridge"><span id="ar-bridge-state"></span> <button type="button" class="conv-link" data-ar-act="bridge-help">كيف أشغّل الجسر؟</button></p>
        <p class="ai-status" id="ar-ai-status" role="status"></p>
        <p class="cc-note">يملأ الحقول والجداول بلغة إدارية رسمية من ملاحظاتك فقط، ولا يخترع أرقاماً: ما لم تذكره يتركه فارغاً لتكمله. راجع النص قبل التصدير.</p>
      </div>
      ${t.sec.map((s, si) => `<fieldset class="ar-sec"><legend>${esc(s.t)}</legend>
        ${s.f ? s.f.map((lb) => `<label class="field ar-f"><span>${esc(lb)} <button type="button" class="conv-link" data-ar-act="ai-one" data-k="${esc(fkey(si, lb))}" title="صِغ هذا الحقل بالذكاء الاصطناعي من ملاحظاتك فيه">✨ صِغ</button></span><textarea rows="3" data-ar-f="${esc(fkey(si, lb))}">${esc(d.fields[fkey(si, lb)] || "")}</textarea></label>`).join("") : ""}
        ${s.tbl ? `<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr>${s.tbl.heads.map((h) => `<th>${esc(h)}</th>`).join("")}${s.tbl.fixed ? "" : "<th></th>"}</tr></thead><tbody>${(d.tables[s.tbl.id] || []).map((r, ri) => `<tr>${s.tbl.heads.map((h, ci) => (s.tbl.num && ci === 0) ? `<td class="ar-n">${ri + 1}</td>` : (s.tbl.fixed && ci === 0) ? `<td class="ar-n">${esc(r[0])}</td>` : `<td><input data-ar-c="${s.tbl.id}|${ri}|${ci}" value="${esc(r[ci] || "")}" ${fixAttr(t, s, ri, ci)}${s.tbl.pct && s.tbl.pct[0] === ci ? 'placeholder="تلقائي"' : ""}></td>`).join("")}${s.tbl.fixed ? "" : (t.id === "PR-F01" && s.tbl.id === "t1" && ri < (d.fixedTop || 0) ? "<td></td>" : `<td><button type="button" class="conv-link" data-ar-act="row-del" data-t="${s.tbl.id}" data-r="${ri}" title="احذف الصف">✕</button></td>`)}</tr>`).join("")}</tbody></table></div>
          ${s.tbl.fixed ? "" : `<button type="button" class="btn secondary small" data-ar-act="row-add" data-t="${s.tbl.id}">+ صف</button>`}` : ""}
        ${s.note ? `<p class="cc-note">${esc(s.note)}</p>` : ""}</fieldset>`).join("")}
      ${t.note ? `<p class="cc-note">${esc(t.note)}</p>` : ""}
      ${t.stat ? statForm() : ""}
      <fieldset class="ar-sec"><legend>الإعداد والمراجعة والاعتماد</legend><p class="cc-note">ثابتة في كل النماذج: معدّ التقرير ${esc(SIGN_FIXED.by)}، والمسؤول المباشر وجهة الاعتماد ${esc(SIGN_FIXED.boss)}؛ والتاريخ هو «تاريخ الإعداد».</p></fieldset>
      <div class="btn-row"><button type="button" class="btn secondary small" data-ar-act="new">مسودة جديدة لهذا النموذج</button></div>`;
  }
  /* الحالة تظهر في مربع الذكاء أعلى النموذج، فنُظهر الأخطاء أيضاً كإشعار حتى لا تضيع عمّن يضغط «صِغ» في أسفل الصفحة */
  const aiStatus = (txt, bad) => { const el = $("ar-ai-status"); if (el) { el.textContent = txt; el.classList.toggle("bad", !!bad); } if (bad && ui.toast) ui.toast(txt); };

  /* ===== الذكاء الاصطناعي ===== */
  const SYS = "أنت كاتب تقارير إدارية في مركز تدريب ضمن مشروع تنموي في قطاع غزة. اكتب بالعربية الفصحى بلغة إدارية رسمية موجزة ودقيقة، بجمل خبرية قصيرة أو نقاط. لا تخترع أرقاماً أو أسماء أو تواريخ لم تُذكر في الملاحظات؛ ما لا تعرفه اتركه فارغاً. لا تستعمل التنسيق (لا نجوم ولا عناوين ماركداون).";
  /* جدول «المعاملات»: كل سطر من الملاحظات صف، يوضع نصه كما كُتب في عمود العمل/المعاملة ويُولَّد الباقي */
  const itemsTbl = (t) => { const s = t.sec.find((x) => x.tbl && x.tbl.items); return s ? s.tbl : null; };
  const itemLines = (notes) => {
    /* كما في التقارير المعتمدة: سطر «المشروع: …» ليس عملاً، والبنود الفرعية المرقّمة تحت بند ينتهي بنقطتين تُضم إليه في صف واحد */
    const RE = /^\s*(?:[-–•*]+|(\d+)\s*[.)\-])\s*/, raw = String(notes || "").split(/\n+/).filter((x) => x.trim() && !/^\s*المشروع\s*[:：]/.test(x)), L = [];
    for (let i = 0; i < raw.length; i++) {
      let line = raw[i].replace(RE, "").trim(); if (!line) continue;
      if (RE.test(raw[i]) && /[:：]$/.test(line)) {
        const subs = [];
        while (i + 1 < raw.length) { const m = raw[i + 1].match(RE); if (!m || (m[1] && Number(m[1]) !== subs.length + 1)) break; subs.push(raw[++i].replace(RE, "").trim().replace(/[.،]+$/, "")); }
        if (subs.length) line += " " + subs.join("، ") + ".";
      }
      L.push(line);
    }
    if (tpl().id !== "PR-F01") return L;
    const fixed = fixedSkeleton().map((r) => r[1]), out = [];   // في الإنجاز اليومي: لا تُكرَّر الصفوف الثابتة ولا السطور المتشابهة
    L.forEach((l) => { if (fixed.some((f) => isDup(l, f, 0.6)) || out.some((o) => isDup(o, l))) return; out.push(l); });
    return out;
  };
  function schemaText(t, lines) {
    const L = [];
    t.sec.forEach((s, si) => {
      if (s.f) s.f.forEach((lb) => L.push(`- حقل "${fkey(si, lb)}": ${lb} (ضمن ${s.t})`));
      if (s.tbl && s.tbl.items && s.tbl.hint) { L.push(`- جدول "${s.tbl.id}" (${s.t}): ${s.tbl.hint} عدد الأنشطة: ${lines.length}، وهي مرتّبة أدناه.`); return; }
      if (s.tbl && s.tbl.items) { L.push(`- جدول "${s.tbl.id}" (${s.t}): كل سطر من ملاحظات المعدّ معاملة واحدة، وعددها ${lines.length}. أعد صفاً واحداً لكل معاملة بنفس الترتيب والعدد بالأعمدة التالية فقط، ولا تُعد نص المعاملة نفسه: ${s.tbl.heads.slice(2).join(" | ")}. اقترح «${s.tbl.heads[2]}» بصياغة إدارية مناسبة لنوع المعاملة، و«${s.tbl.heads[3]}» من: منجز / قيد التنفيذ / معلّق إن دلّ عليها النص وإلا اتركها "" ، و«${s.tbl.heads[4]}» بخطوة متابعة معقولة أو "". لا تخترع أسماء أو أرقاماً أو تواريخ.`); return; }
      if (s.tbl) L.push(`- جدول "${s.tbl.id}" (${s.t}) أعمدته: ${s.tbl.heads.filter((h, ci) => !(s.tbl.num && ci === 0)).join(" | ")}${s.tbl.fixed ? " — صفوفه ثابتة بالترتيب: " + s.tbl.fixed.join("، ") + " (أعد قيم الأعمدة بعد الأول لكل صف)" : ""}`);
    });
    return L.join("\n");
  }
  const jsonOf = (txt) => { const a = txt.indexOf("{"), b = txt.lastIndexOf("}"); if (a < 0 || b < a) throw new Error("لم يرجع النموذج بيانات مفهومة. أعد المحاولة."); return JSON.parse(txt.slice(a, b + 1)); };
  function aiReady() {
    if (!App.ai || !App.ai.hasKey()) { aiStatus("أدخل مفتاح الذكاء الاصطناعي أولاً من «الإعدادات».", true); if (App.letters && App.letters.openAiSettings) App.letters.openAiSettings(); return false; }
    return true;
  }
  /* التعلّم من التقارير المعتمدة: قواعد اليومي الإداري، وآخر تقرير محفوظ من النموذج نفسه مثالاً على الأسلوب */
  const DAILY_RULES = "- صف واحد لكل عمل بنصّه، ولا تجعل اسم المشروع صفاً، والبنود الفرعية تبقى ضمن صف عملها.\n- ما تدل الملاحظات على أنه تم فحالته «منجز» وتُترك متابعته فارغة إن لم يبقَ ما يُتابع.\n- ملاحظات الدوام: كل اسم وبجانبه سببه بين قوسين. وكل معيق ورد (ومنه الطقس وعدد المتغيبين) يُذكر.\n- «طلبات الدعم والقرارات» تُستنبط من المعيقات ومن الأعمال التي تحتاج متابعة، ولا تُترك فارغة إن وُجد ما يُطلب: ما يحتاج توفيراً أو قراراً من المعيقات (مثل: عدم توفير بدل المواصلات ← «توفير بدل مواصلات للمتدربين والمتدربات.»)، وما لم يُنجز وينتظر جهة أخرى من شراء أو توريد أو نشر أو اعتماد أو تصميم («الإسراع في …» أو «الإيعاز لذوي الاختصاص …»). سطر لكل طلب، بلا اختراع، ولا طلب على الطقس.\n";
  /* دروس التصحيح والقواعد والمثال الأقرب في adm-learn.js */
  const lessonsText = (t, ctx) => App.admLearn.text(t, ctx);
  /* كيف استُخرجت الطلبات من المعيقات والمتابعات في التقارير السابقة (المعتمدة أولاً) */
  function askExamples(before) {
    const all = Object.values(ARCH()).filter((e) => e.id === "AR-F01" && e.date < before && String(((e.d || {}).fields || {})["2:طلبات الدعم والقرارات"] || "").trim()).sort((a, b) => (isApproved(b.d) - isApproved(a.d)) || (a.date < b.date ? 1 : -1)).slice(0, 3);
    if (!all.length) return "";
    return "أمثلة من تقاريرك السابقة على استخراج «طلبات الدعم والقرارات» (تعلّم الصياغة وطريقة الاستنباط، ولا تنقل منها طلباً لا يخص اليوم):\n" + all.map((e) => "• " + e.date + " — المعيقات: " + flat(fldOf(e, "2:المعيقات / المستجدات")).slice(0, 400) + " | المتابعات: " + tblOf(e, "t1").map((r) => clean1(r[4])).filter(Boolean).join("؛ ").slice(0, 400) + " ← الطلبات: " + flat(fldOf(e, "2:طلبات الدعم والقرارات")).slice(0, 400)).join("\n") + "\n";
  }
  function approvedStyle(t, ctx) {
    const day = dateOf(t, d.head), last = App.admLearn.example(t.id, day, ctx), daily = /-F01$/.test(t.id);
    /* الأسبوعي والشهري: النصوص وحدها مثالاً، فأرقام جداولهما تخص فترتها */
    const ex = last ? "مثال من أقرب تقرير معتمد إلى موضوع هذا التقرير (تعلّم منه الأسلوب" + (daily ? " وترتيب الأعمدة" : "") + " ومستوى التفصيل، ولا تنقل منه أي واقعة أو رقم):\n" + JSON.stringify(daily ? { fields: last.d.fields, tables: last.d.tables } : { fields: last.d.fields }).slice(0, 3500) + "\n" : "";
    return (t.id === "AR-F01" ? DAILY_RULES + askExamples(day) : "") + lessonsText(t, ctx) + ex;
  }
  function buildRequest(t, notes, lines, base) {
    const baseTxt = base
      ? "المصدر الأول — بيانات مجمّعة تلقائياً من " + base.out.days + " تقرير مؤرشف (" + SRC_NAME[base.srcId] + "، من " + base.from + " إلى " + base.to + ") بصيغة JSON؛ هي الأساس فأبقِ أرقامها وبنودها كما هي:\n" + JSON.stringify({ fields: base.out.fields, tables: base.out.tables }).slice(0, 9000) + "\n\nالمصدر الثاني — ملاحظات المعدّ التي كتبها بيده (أضف ما فيها إلى المصدر الأول وادمجهما في تقرير واحد متسق بلا تكرار، وأعد صياغة الحقول النصية بلغة إدارية موحّدة):"
      : "ملاحظات المعدّ (المصدر الوحيد للمعلومات):";
    return `املأ «${t.t}» (${t.code}) — الدورية: ${t.per}. الغرض: ${t.purpose}
بيانات الترويسة: ${t.head.map(([lb, k]) => lb + ": " + (d.head[k] || "—")).join("؛ ")}
${baseTxt}
${notes || "(لا ملاحظات إضافية: اعتمد على المصدر الأول وحده)"}

أعد JSON فقط بهذا الشكل: {"fields": {"<معرّف الحقل>": "النص"}, "tables": {"<معرّف الجدول>": [["قيمة العمود الأول", "..."], ...]}}
الحقول والجداول المطلوبة:
${schemaText(t, lines)}${base && base.out && base.out.extra ? "\n" + base.out.extra : ""}
${approvedStyle(t, notes + "\n" + lines.join("\n") + (base ? "\n" + Object.values(base.out.fields).join("\n") : ""))}${lines.length ? "المعاملات بالترتيب:\n" + lines.map((l, i) => (i + 1) + ". " + l).join("\n") + "\n" : ""}- اكتب في كل حقل جملة إلى أربع جمل أو نقاطاً مفصولة بأسطر، مما ورد في الملاحظات.
- الجداول: صف لكل عنصر مذكور في الملاحظات، بلا عمود «م». الخلية التي لا تعرف قيمتها اتركها "".
- الحقل الذي لا تتناوله الملاحظات اتركه "".
- لا تذكر في أي نص أن البيانات مأخوذة من تقارير مؤرشفة أو يومية أو أسبوعية أو من الموقع أو من نظام «منجز» أو من مصدر آلي؛ اكتب الملاحظات والفقرات كأن المعدّ كتبها بنفسه عن الواقع مباشرة.${base ? "\n- ما في المصدر الأول له الأولوية: لا تحذف منه بنداً ولا رقماً، وأضف من ملاحظات المعدّ ما يكمله، وأعد جداول المصدر الأول كاملة بقيمها مع إضافة ما ورد في الملاحظات." : ""}${t.style ? "\n" + t.style : ""}`;
  }
  /* لا تبقى في التقرير عبارات تكشف مصدره (تقارير مؤرشفة، الأرشيف، الموقع…): تُحذف الجمل التي تحويها من الحقول وخلايا الجداول */
  const META_RE = /مؤرشف|الأرشيف|بيانات مجمّعة|المصدر الأول|المصدر الثاني|من الموقع|نظام «?منجز|تقرير(?:اً|ا)?\s*(?:يومي|أسبوعي)/;
  const scrub1 = (v) => String(v == null ? "" : v).split("\n").map((ln) => (META_RE.test(ln) ? ln.split(/(?<=[.؛])\s+/).filter((x) => !META_RE.test(x)).join(" ") : ln)).filter((ln, i, a) => ln.trim() || a.length === 1).join("\n");
  function scrubMeta() {
    Object.keys(d.fields || {}).forEach((k) => { d.fields[k] = scrub1(d.fields[k]); });
    Object.keys(d.tables || {}).forEach((id) => (d.tables[id] || []).forEach((r) => r.forEach((c, i) => { if (typeof c === "string" && META_RE.test(c)) r[i] = scrub1(c); })));
  }
  function applyJson(j, t, lines, base) {
    if (t.id === "PR-F03" && base && base.srcId === "AR-F03") j = Object.assign({}, j, { tables: {} });   // أرقام الجدول محسوبة ولا يغيّرها الذكاء
    let nf = 0, nt = 0;
    if (base && base.out) {   // الأساس أولاً (قيم الأسبوعيات)، ثم يُكمَّل بما كتبه الذكاء الاصطناعي دون مسح ما في الأساس بفراغ
      Object.keys(base.out.tables).forEach((id) => { if ((base.out.tables[id] || []).length) d.tables[id] = JSON.parse(JSON.stringify(base.out.tables[id])); });
      Object.keys(base.out.fields).forEach((k) => { if (base.out.fields[k]) d.fields[k] = base.out.fields[k]; });
    }
      Object.keys(j.fields || {}).forEach((k) => { if (t.sec.some((s, si) => s.f && s.f.some((lb) => fkey(si, lb) === k))) { const v = String(j.fields[k] || "").trim(); if (v || !base) d.fields[k] = v; if (v) nf++; } });
      if (t.id === "AR-F01") d.fields[BLOCK_KEY] = withFixedLine(dropEcho(d.fields[BLOCK_KEY]));
      if (LINE_KEYS[t.id]) LINE_KEYS[t.id].forEach((k) => { if (d.fields[k]) d.fields[k] = fmtLines(d.fields[k]); });   // شرطة أول كل سطر ونقطة آخره وبلا تكرار
      t.sec.forEach((s) => {
        if (!s.tbl) return;
        const given = Array.isArray((j.tables || {})[s.tbl.id]);
        if (!given && !(s.tbl.items && lines.length)) return;   // جدول الأنشطة: تُضاف سطور ملاحظاتك صفوفاً حتى لو لم يرجع الذكاء جدولاً
        const src = given ? j.tables[s.tbl.id] : [];
        if (base && !s.tbl.items) {   // دمج الجدول: الخلية الفارغة من الذكاء تُبقي قيمة الأساس، والصفوف الناقصة من ردّه تُستكمل من الأساس
          const w = s.tbl.heads.length, prev = d.tables[s.tbl.id] || [];
          if (s.tbl.fixed) d.tables[s.tbl.id] = s.tbl.fixed.map((fx, ri) => { const row = [fx].concat((src[ri] || []).slice(-(w - 1)).map(String)).concat(Array(w).fill("")).slice(0, w); return row.map((cell, ci) => (ci && !String(cell || "").trim() && prev[ri] ? prev[ri][ci] || "" : cell)); });
          else { const ni = s.tbl.num ? 1 : 0, rows = src.map((r) => (s.tbl.num ? [""] : []).concat((r || []).map(String)).concat(Array(w).fill("")).slice(0, w)), have = new Set(rows.map((r) => clean1(r[ni])));
            d.tables[s.tbl.id] = rows.concat(prev.filter((r) => clean1(r[ni]) && !have.has(clean1(r[ni])))); }
          nt++; return;
        }
        if (s.tbl.items && lines.length) { const w = s.tbl.heads.length, n = w - 2, top = t.id === "PR-F01" && s.tbl.id === "t1" ? (d.tables[s.tbl.id] || []).slice(0, d.fixedTop || 0) : []; d.tables[s.tbl.id] = top.concat(lines.map((ln, i) => [""].concat([ln]).concat((src[i] || []).map(String).slice(-n)).concat(Array(w).fill("")).slice(0, w))); }
        else if (s.tbl.fixed) d.tables[s.tbl.id] = s.tbl.fixed.map((fx, ri) => [fx].concat((src[ri] || []).slice(-(s.tbl.heads.length - 1)).map(String)).concat(Array(s.tbl.heads.length).fill("")).slice(0, s.tbl.heads.length));
        else d.tables[s.tbl.id] = src.map((r) => (s.tbl.num ? [""] : []).concat((r || []).map(String)).concat(Array(s.tbl.heads.length).fill("")).slice(0, s.tbl.heads.length));
        nt++;
      });
    if (t.stat && j.stat && typeof j.stat === "object") { ensureStat(); ["intro1", "intro2", "note1", "note2"].forEach((k) => { const v = String(j.stat[k] || "").trim(); if (v) { d.stat.txt[k] = v; nf++; } }); }
    scrubMeta();
    syncBeneficiaries();
    App.admLearn.applyRules(t.id, d); App.admLearn.snap(d);
    return { nf, nt };
  }
  /* بلا مفتاح: يُنسخ الطلب كاملاً إلى محادثة Claude المجانية ويُلصق ردّه فيُطبَّق كما يطبّق «توليد التقرير» ردّ الذكاء الاصطناعي */
  function copyForClaude() {
    const notes = ($("ar-notes") || {}).value.trim(); d.notes = notes;
    const t = tpl(), base = baseOf(t);
    if (!notes && !base) { aiStatus("اكتب ملاحظاتك المختصرة أولاً.", true); return; }
    const lines = itemsTbl(t) ? itemLines(notes) : [];
    const txt = SYS + "\n\n" + buildRequest(t, notes, lines, base) + "\n\nأعد JSON فقط داخل كتلة كود واحدة بلا أي شرح قبلها أو بعدها.";
    return ui.copyText(txt).then(() => { aiStatus("نُسخ الطلب. الصقه في محادثة Claude، ثم انسخ ردّه والصقه في خانة «ردّ Claude» أدناه واضغط «طبّق الردّ»."); ui.toast("نُسخ الطلب لـ Claude"); });
  }
  function applyPasted() {
    const ta = $("ar-paste"), raw = ta ? ta.value.trim() : "";
    if (!raw) { aiStatus("الصق ردّ Claude في الخانة أولاً.", true); return; }
    const t = tpl(), lines = itemsTbl(t) ? itemLines(($("ar-notes") || {}).value) : [];
    if (anyField(d.fields) && !window.confirm("ستُستبدل نصوص الحقول والجداول الحالية بردّ Claude. متابعة؟")) return;
    try {
      const base = baseOf(t), { nf, nt } = applyJson(jsonOf(raw), t, lines, base);
      saveNow(); renderForm(); renderPreview();
      aiStatus("طُبّق ردّ Claude" + mergeNote(base) + ": كُتب " + nf + " حقلاً و" + nt + " جدولاً. راجع النصوص وأكمل الفارغ قبل التصدير.");
    } catch (e) { aiStatus("تعذّر فهم الردّ: " + (e.message || e) + " — اطلب من Claude إعادة الردّ بصيغة JSON فقط.", true); }
  }
  /* جسر Claude المحلي (tools/claude-bridge.js): برنامج صغير على جهازك يمرّر الطلب إلى Claude Code باشتراكك ويعيد الردّ بلا نسخ ولصق */
  const BRIDGE = "http://127.0.0.1:47831";
  let bridgeOk = false, bridgeWhy = "";
  function paintBridge() { const el = $("ar-bridge-state"); if (el) { el.textContent = bridgeOk ? "● جسر Claude متصل" : "○ جسر Claude غير متصل"; el.classList.toggle("on", bridgeOk); } }
  /* لماذا لا يتصل الموقع بالجسر؟ — رسالة بحسب نوع الإخفاق */
  function bridgeHelp() {
    if (bridgeWhy === "refused") return "الجسر يعمل لكنه رفض هذا الموقع (" + location.origin + "). أغلقه وشغّله بالأمر:  set BRIDGE_ORIGINS=" + location.origin + "  ثم  node tools\\claude-bridge.js";
    if (bridgeWhy === "timeout") return "الجسر لا يردّ. أغلق نافذته وشغّله من جديد.";
    return "تعذّر الوصول إلى الجسر من هذه الصفحة. (1) تأكد أن نافذته مفتوحة وتعرض «جسر Claude يعمل». (2) افتح في المتصفح العنوان http://127.0.0.1:47831/ping — إن ظهر {\"ok\":true} فالجسر سليم والمتصفح يمنع الموقع: اضغط القفل بجوار عنوان الموقع ← إعدادات الموقع ← «الوصول إلى الشبكة المحلية / Local network access» ← السماح، ثم حدّث الصفحة. (3) إن لم يظهر شيء فالجسر لا يعمل.";
  }
  async function bridgePing() {
    try {
      // targetAddressSpace: تطلبه نسخ Chrome الحديثة لطلبات الموقع إلى الجهاز نفسه (تُتجاهَل في غيرها)
      const r = await fetch(BRIDGE + "/ping", { cache: "no-store", targetAddressSpace: "loopback", signal: AbortSignal.timeout ? AbortSignal.timeout(2500) : undefined });
      if (r.status === 403) { bridgeOk = false; bridgeWhy = "refused"; }
      else { const j = await r.json(); bridgeOk = !!(j && j.ok); bridgeWhy = bridgeOk ? "" : "bad"; }
    } catch (e) { bridgeOk = false; bridgeWhy = e && e.name === "TimeoutError" ? "timeout" : "blocked"; }
    paintBridge(); return bridgeOk;
  }
  /* ===== التقرير الإحصائي الشهري: أرقامه تُجلب من صفحة إحصائيات المسارات في المركز (بضغطتك على «توليد بـ Claude» أو «اجلب الأرقام») ===== */
  function statRange() {
    const m = /(\d{1,2})\s*\/\s*(\d{4})/.exec(String((d.head || {}).month || "")), st = d.stat || {};
    if (!m) return [st.from || "", st.to || ""];
    const y = +m[2], mo = +m[1], pad = (n) => String(n).padStart(2, "0"), mk = y + "-" + pad(mo), last = new Date(y, mo, 0).getDate();
    return st.from && st.to && st.from.slice(0, 7) === mk && st.to.slice(0, 7) === mk ? [st.from, st.to] : [mk + "-01", mk + "-" + pad(last)];
  }
  async function fetchStat(quiet) {
    const cc = App.centerCmd; if (!cc || !cc.autoGather || !cc.trackStatRange) throw new Error("جلب المركز غير متاح في هذه النسخة.");
    ensureStat(); const [f, t2] = statRange();
    aiStatus("يُقرأ من نظام المركز: إحصائيات المسارات من " + f + " إلى " + t2 + "…");
    await cc.autoGather("trackstat", { from: f, to: t2 });
    const r = cc.trackStatRange(f, t2); if (!r) throw new Error("لم تصل أرقام إحصائيات المسارات للفترة " + f + " إلى " + t2 + ".");
    const st = d.stat; st.from = f; st.to = t2; st.tr = r.tr; st.health = r.health; st.marital = r.marital; st.income = r.income; st.region = r.region; st.txt = {}; st.fetchedAt = Date.now();
    saveNow(); const fs0 = document.querySelector(".ar-stat"); if (fs0) fs0.outerHTML = statForm(); renderPreview();
    if (!quiet) aiStatus("جُلبت أرقام التقرير الإحصائي من المركز للفترة " + f + " إلى " + t2 + " (" + App.admStat.calc(st).T + " حاضراً).");
    return r;
  }
  const statPrompt = () => {
    ensureStat(); const S = App.admStat, st = d.stat, c = S.calc(st), auto = S.text(Object.assign({}, st, { txt: {} }), c, HDR().project);
    const nums = { الفترة: S.periodLine(st, c), المخطط: st.plan, المرحلة: st.phase, المسارات: c.tr.map((r) => ({ المسار: r.name, ذكور: r.m, إناث: r.f, الإجمالي: r.t })), الإجمالي: { ذكور: c.M, إناث: c.F, الكل: c.T }, الصحي: c.health.rows.map((r) => [r.name, r.n, r.pct]), الاجتماعي: c.marital.rows.map((r) => [r.name, r.n, r.pct]), الدخل: c.income.rows.map((r) => [r.name, r.n, r.pct]), المناطق: c.region.rows.map((r) => [r.name, r.n, r.pct]) };
    return "\n\nالتقرير الإحصائي الملحق بالتقرير الشهري: أرقامه التالية جُلبت من نظام المركز (إحصائيات المسارات) ولا تُغيَّر: " + JSON.stringify(nums) + "\nأضف إلى JSON مفتاح \"stat\" بأربعة نصوص بالفصحى الإدارية الرسمية، من الأرقام أعلاه فقط دون اختلاق أرقام أو مقارنات بمراحل أخرى: {\"intro1\": \"مقدمة تعرّف بالتقرير وفترته وأهدافه\", \"intro2\": \"إجمالي الحاضرين مقارنة بالمخطط وتوزيعهم على المسارات\", \"note1\": \"تعليق على أعداد الحضور حسب المسار (الأعلى والأدنى والفارق)\", \"note2\": \"تعليق على التوزيع حسب الجنس بالأرقام والنسب\"}. مسودة مبنية على الأرقام يمكنك تحسين صياغتها وإثراؤها بتحليل موجز دون أرقام جديدة: " + JSON.stringify(auto);
  };
  async function aiViaBridge(skipConfirm) {
    const notes = ($("ar-notes") || {}).value.trim(); d.notes = notes;
    const t = tpl(), base = baseOf(t);
    if (t.id === "PR-F03" && !notes && !(base && base.srcId === "AR-F03")) { aiStatus("لا يوجد «التقرير الإداري الشهري» محفوظاً لشهر " + (d.head.month || "") + ". أعدّه أولاً (يُحفظ تلقائياً) ثم أعد المحاولة.", true); return; }
    if (!notes && !base && !t.stat) { aiStatus("اكتب ملاحظاتك المختصرة أولاً.", true); return; }
    const lines = itemsTbl(t) ? itemLines(notes) : [];
    if (!skipConfirm && anyField(d.fields) && !window.confirm("ستُستبدل نصوص الحقول والجداول الحالية بما يكتبه Claude. متابعة؟")) return;
    if (!(await bridgePing())) { aiStatus(bridgeHelp(), true); return; }
    aiCtl = new AbortController(); setBusy(true);
    if (t.stat) { try { await fetchStat(true); } catch (e) { aiStatus("تعذّر جلب أرقام التقرير الإحصائي من المركز: " + (e.message || e), true); aiCtl = null; setBusy(false); return; } }
    const t0 = Date.now(), tick = setInterval(() => aiStatus("Claude يكتب… " + Math.round((Date.now() - t0) / 1000) + " ث"), 1000); aiStatus("أُرسل الطلب إلى Claude…");
    try {
      const prompt = SYS + "\n\n" + buildRequest(t, notes, lines, base) + (t.stat ? statPrompt() : "") + "\n\nأعد JSON فقط داخل كتلة كود واحدة بلا أي شرح قبلها أو بعدها.";
      const r = await fetch(BRIDGE + "/ask", { method: "POST", headers: { "Content-Type": "application/json" }, targetAddressSpace: "loopback", body: JSON.stringify({ prompt }), signal: aiCtl.signal });
      const j = await r.json(); if (!j.ok) throw new Error(j.error || "تعذّر الطلب");
      const { nf, nt } = applyJson(jsonOf(j.text), t, lines, base);
      saveNow(); renderForm(); renderPreview(); paintBridge();
      aiStatus("كتب Claude" + mergeNote(base) + ": " + nf + " حقلاً و" + nt + " جدولاً. راجع النصوص وأكمل الفارغ قبل التصدير.");
    } catch (e) {
      aiStatus(e.name === "AbortError" ? "أُوقف التوليد." : (e.message === "Failed to fetch" ? "انقطع الاتصال بجسر Claude." : (e.message || String(e))), e.name !== "AbortError");
    } finally { clearInterval(tick); aiCtl = null; setBusy(false); }
  }
  /* «اكتب يومك مرة واحدة»: يوزّع الذكاء كلام المعدّ على أعمال الإداري والمعيقات والطلبات وأولويات الغد وأسماء الغياب والإجازات (لا يخترع شيئاً) */
  /* مثال الأسلوب من تقارير سابقة: آخر معتمد قبل التاريخ، وإلا آخر محفوظ */
  function exampleOf(id, before, ctx) {
    const e = App.admLearn.example(id, before, ctx);
    return e ? { date: e.date, approved: isApproved(e.d), txt: JSON.stringify({ fields: e.d.fields, tables: e.d.tables }).slice(0, 3000) } : null;
  }
  async function splitNotes(text, ctx) {
    if (!aiReady()) throw new Error("NO_KEY");
    const t = TPLS.find((x) => x.id === "AR-F01"), names = (ctx.names || []).join("، ") || "—";
    const day = ctx.date || iso(new Date()), exA = exampleOf("AR-F01", day, text), exP = exampleOf("PR-F01", day, text);
    const exs = (exA ? "مثال من تقرير إداري يومي سابق " + (exA.approved ? "معتمد" : "محفوظ") + " (" + exA.date + ") لتتعلّم منه طريقة الكتابة ومستوى التفصيل وتقسيم الأعمال وصياغة المعيقات، دون نقل أي واقعة أو رقم منه:\n" + exA.txt + "\n" : "")
      + (exP ? "مثال من تقرير إنجاز يومي سابق (" + exP.date + ") لتتعلّم منه كيف تُكتب «أبرز الإنجازات» و«المعيقات» و«مستهدفات اليوم التالي» (يُبنى تقرير الإنجاز من نفس الحقول):\n" + exP.txt + "\n" : "");
    const waiting = (ctx.pending || []).length ? "\nبنود معلّقة منذ أيام (أدرج في ask طلب الإسراع فيما ينتظر جهة أخرى منها ما لم يذكر كلامه أنه تم):\n" + ctx.pending.map((x) => "• " + x).join("\n") : "";
    const carried = (ctx.carried || []).map((w) => "• " + w.work + " (" + (w.status || "قيد التنفيذ") + ")").join("\n") || "لا شيء";
    const request = `وزّع كلام المعدّ التالي (كتبه بلا ترتيب عن يوم عمله) على حقول التقرير الإداري اليومي وتقرير الإنجاز اليومي. أعد صياغة كل بند بلغة إدارية رسمية موجزة وسليمة (فصحى مبسّطة، جملة واضحة لكل عمل أو معيق أو أولوية) بدل نقل كلامه الدارج كما هو. استعمل ما ورد فيه فقط ولا تخترع واقعة ولا رقماً ولا اسماً، وأبقِ الأرقام والأسماء كما كُتبت.
أعد JSON وحده بلا شرح بهذه الصيغة:
{"works":[{"work":"نص العمل أو المعاملة","action":"الإجراء المتخذ (أو فارغ)","status":"منجز | قيد التنفيذ | مؤجل","follow":"المتابعة المطلوبة (أو فارغ)"}],"block":"المعيقات والمستجدات (ومنها الطقس وعدد المتغيبين)، سطر لكل بند","ask":"طلبات الدعم والقرارات المستنبطة من المعيقات والأعمال المحتاجة متابعة، سطر لكل طلب","next":"أولويات اليوم التالي، سطر لكل بند","leave":["اسم من قائمة العاملين خرج في إجازة"],"absent":["اسم من قائمة العاملين تغيّب"],"late":["اسم من قائمة العاملين حضر متأخراً"],"why":{"اسم من القائمة":"سبب غيابه أو إجازته أو تأخره كما ذُكر"},"reason":"ملاحظة عامة على الدوام، أو سبب لاسم ليس في القائمة (أو فارغ)"}
قواعد: صف واحد لكل عمل بنصّه، والبنود الفرعية المرقّمة تُضم إلى صف عملها، ولا تجعل اسم المشروع صفاً. ما دلّ كلامه على أنه تم فحالته «منجز». لا تنقل أرقام الحضور ولا الاستبيانات (تُجلب من النظام).
${DAILY_RULES}${askExamples(day)}${lessonsText(t, text)}${lessonsText(TPLS.find((x) => x.id === "PR-F01"), text)}${exs}
قائمة العاملين: ${names}
بنود بقيت مفتوحة من آخر تقرير (أبقِها في works بحالتها إن لم يرد في كلامه ما يغيّرها، وغيّر حالتها إلى «منجز» إن ذكر أنها تمت):
${carried}${waiting}
كلام المعدّ:
${text}`;
    let out = "";
    await App.ai.generate({ request, systemPrompt: SYS, onText: (c) => { out += c; } });
    const j = jsonOf(out);
    if (j && j.block) j.block = dropEcho(Array.isArray(j.block) ? j.block.join("\n") : j.block);
    return j;
  }
  async function aiAll() {
    const notes = ($("ar-notes") || {}).value.trim(); d.notes = notes;
    const t0 = tpl(), base = baseOf(t0);
    if (!notes && !base) { aiStatus("اكتب ملاحظاتك المختصرة أولاً.", true); return; }
    if (!aiReady()) return;
    const t = t0, lines = itemsTbl(t) ? itemLines(notes) : [], filled = anyField(d.fields);
    if (filled && !window.confirm("ستُستبدل نصوص الحقول والجداول الحالية بما يولّده الذكاء الاصطناعي. متابعة؟")) return;
    aiCtl = new AbortController(); setBusy(true); aiStatus("جارٍ الكتابة…"); let text = "";
    const request = buildRequest(t, notes, lines, base);
    try {
      await App.ai.generate({ request, systemPrompt: SYS, signal: aiCtl.signal, onText: (c) => { text += c; aiStatus("جارٍ الكتابة… " + text.length + " حرفاً"); } });
      const { nf, nt } = applyJson(jsonOf(text), t, lines, base);
      saveNow(); renderForm(); renderPreview();
      aiStatus("تم" + mergeNote(base) + ": كُتب " + nf + " حقلاً و" + nt + " جدولاً. راجع النصوص وأكمل الفارغ قبل التصدير.");
    } catch (e) {
      const msg = e.name === "AbortError" ? "أُوقف التوليد." : e.message === "NO_KEY" ? "أدخل مفتاح الذكاء الاصطناعي أولاً." : (e.message || String(e));
      const busyErr = e.name !== "AbortError" && /503|مشغولة|high demand|overloaded|429|UNAVAILABLE/i.test(String(e.message || e));
      if (busyErr) {   // ازدحام عند مزوّد الخدمة: ننتقل إلى Claude عبر الجسر إن كان شغّالاً (بعد أن تُحرَّر حالة الواجهة)
        setTimeout(async () => { if (await bridgePing()) { aiStatus("خدمة الذكاء الاصطناعي مشغولة — أُحوّل الطلب إلى Claude عبر الجسر…"); aiViaBridge(true); } else aiStatus(msg + "\nالحل: شغّل جسر Claude ثم اضغط «✨ توليد بـ Claude»، أو أعد المحاولة بعد قليل.", true); }, 0);
      } else aiStatus(msg, e.name !== "AbortError");
    } finally { aiCtl = null; setBusy(false); }
  }
  async function aiOne(k) {
    if (!aiReady()) return;
    const t = tpl(), ta = document.querySelector(`[data-ar-f="${CSS.escape(k)}"]`), cur = (ta && ta.value.trim()) || "", lb = k.split(":").slice(1).join(":");
    const notes = ($("ar-notes") || {}).value.trim();
    if (!cur && !notes) { aiStatus("اكتب في الحقل ملاحظات مختصرة (أو في مربع الملاحظات أعلاه) ثم اضغط «صِغ».", true); return; }
    aiCtl = new AbortController(); setBusy(true); aiStatus("جارٍ صياغة «" + lb + "»…"); if (ui.toast) ui.toast("جارٍ صياغة «" + lb + "»…"); let text = "";
    try {
      const why = await App.ai.generate({ systemPrompt: SYS, signal: aiCtl.signal,
        request: cur
          ? `أعد صياغة النص التالي لحقل «${lb}» في «${t.t}» بلغة إدارية رسمية موجزة. صِغ ما كتبه المعدّ فقط دون إضافة أي معلومة أو حدث أو إجراء لم يرد فيه، ولا تستعن بأي مصدر آخر. أعد النص وحده بلا مقدمة.
نص المعدّ:
${cur}`
          : `اكتب محتوى حقل «${lb}» في «${t.t}» بلغة إدارية رسمية موجزة (جملة إلى أربع جمل أو نقاط مفصولة بأسطر)، مستعملاً من الملاحظات التالية ما يخص هذا الحقل فقط؛ فإن لم يرد فيها ما يخصه فأعد نصاً فارغاً. أعد النص وحده بلا مقدمة.
الملاحظات:
${notes}`,
        onText: (c) => { text += c; if (ta) ta.value = text.replace(/^\s+/, ""); } });
      text = text.trim();
      if (!text) { if (ta) ta.value = cur; d.fields[k] = cur; aiStatus(why === "refusal" ? "اعتذر النموذج عن الصياغة. غيّر الملاحظات وأعد المحاولة." : "لم يُرجع النموذج نصاً لحقل «" + lb + "». أضف ملاحظات أوضح في الحقل أو في مربع الملاحظات وأعد المحاولة.", true); return; }
      d.fields[k] = text; if (ta) ta.value = text; saveNow(); renderPreview(); aiStatus("تمت صياغة «" + lb + "». راجعها."); if (ui.toast) ui.toast("تمت صياغة «" + lb + "»");
    } catch (e) {
      if (ta) ta.value = cur; d.fields[k] = cur;
      aiStatus(e.name === "AbortError" ? "أُوقف التوليد." : (e.message || String(e)), e.name !== "AbortError");
    } finally { aiCtl = null; setBusy(false); }
  }
  function setBusy(on) { document.querySelectorAll('[data-ar-act="ai-all"],[data-ar-act="ai-one"],[data-ar-act="ai-bridge"]').forEach((b) => { b.disabled = on; }); const s = document.querySelector('[data-ar-act="ai-stop"]'); if (s) s.hidden = !on; }
  const saveNow = () => { try { localStorage.setItem(KEY + curId, JSON.stringify(d)); } catch (e) { /* ممتلئ */ } archSoon(); };

  /* ===== الأرشيف: كل تقرير يُحفظ تلقائياً بنموذجه وتاريخه، ويُزامَن مع الإعدادات، فيُفتح في أي وقت ويُستعان به في تقارير أخرى ===== */
  const tombstone = (key) => { const st = store.get(); st.admArchiveDeleted = st.admArchiveDeleted || {}; st.admArchiveDeleted[key] = Date.now(); };   // الحذف المتعمّد وحده يزيل تقريراً عند المزامنة
  /* سطر تالف في جدول (ليس مصفوفة) كان يوقف رسم الأرشيف كله: يُزال من التقرير */
  const cleanTables = (dd) => { const t = dd && dd.tables; if (t) Object.keys(t).forEach((k) => { if (Array.isArray(t[k]) && !t[k].every(Array.isArray)) t[k] = t[k].filter(Array.isArray); }); return dd; };
  const ARCH = () => { const st = store.get(); st.admArchive = st.admArchive || {}; Object.values(st.admArchive).forEach((e) => cleanTables(e && e.d)); return st.admArchive; };
  const iso10 = (x) => (/^\d{4}-\d{2}-\d{2}/.test(String(x || "")) ? String(x).slice(0, 10) : "");
  function dateOf(t, h) {
    const ks = t.head.map((x) => x[1]);
    if (ks.includes("day")) return iso10(h.day);
    if (ks.includes("week")) return iso10(String(h.week || "").split("/")[0].trim());
    if (ks.includes("month")) { const m = String(h.month || "").match(/(\d{1,2})\s*\/\s*(\d{4})/); if (m) return m[2] + "-" + m[1].padStart(2, "0") + "-01"; }
    return iso10(h.prep);
  }
  const cellsFilled = (s, r) => r.some((c, ci) => String(c || "").trim() && !(s.tbl.num && ci === 0) && !(s.tbl.fixed && ci === 0));
  const hasContent = (t, x) => {
    if (String(x.notes || "").trim() || Object.entries(x.fields || {}).some(([k, v]) => String(t.id === "AR-F01" && k === BLOCK_KEY ? stripFixedLine(v) : v || "").trim())) return true;
    if (t.id === "PR-F01") {   // الصفوف الثابتة لا تُعدّ محتوى: المحتوى قيمها المتغيرة وما بعدها
      const r1 = (x.tables || {}).t1 || [], fx = x.fixedTop || 0, nTr = trackCount(x);
      if (r1.some((r, i) => (i >= fx ? r.some((c, ci) => ci && String(c || "").trim()) : (String(r[4] || "").trim() || String(r[5] || "").trim() || (i < nTr && String(r[3] || "").trim()))))) return true;
      return ((x.tables || {}).t2 || []).some((r) => String(r[2] || "").trim() || String(r[3] || "").trim());
    }
    /* دوامٌ وُضع من صفحة «دوام الموظفين» وحده لا يجعل المسودة تقريراً يُؤرشف */
    return t.sec.some((s) => s.tbl && !(t.id === "AR-F01" && x.staffAt && s.tbl.id === "t2") && ((x.tables || {})[s.tbl.id] || []).some((r) => cellsFilled(s, r)));
  };
  /* رقم التقرير المتسلسل: يلي أكبر رقم بين التقارير المؤرشفة لنفس النموذج بتاريخ أسبق (وإلا عددها + 1)، ولا يمسّ رقماً كتبتَه بيدك */
  const pad2 = (n) => String(n).padStart(2, "0");
  function rankNo(t, dt, selfKey) {
    const H = HDR(), anchored = (t.id === "AR-F01" || t.id === "PR-F01") && /^\d{4}-\d{2}-\d{2}$/.test(H.seqFrom || "") && dt >= H.seqFrom;   // اليوميان: بدءٌ من رقم محدّد في تاريخ محدّد ثم استمرار
    const prev = Object.keys(ARCH()).filter((k) => k !== selfKey).map((k) => ARCH()[k]).filter((e) => e.id === t.id && e.date < dt && (!anchored || e.date >= H.seqFrom));
    const nums = prev.map((e) => parseInt(String(((e.d || {}).head || {}).no || ""), 10)).filter((n) => isFinite(n));
    if (anchored) return pad2(nums.length ? Math.max.apply(null, nums) + 1 : (parseInt(H.seqStart, 10) || 1));
    return pad2(nums.length ? Math.max.apply(null, nums) + 1 : prev.length + 1);
  }
  function refreshNo() {
    if (!d || !d.head) return;
    const t = tpl();
    if (d.head.noAuto === undefined && (/^[A-Z]{2}-F\d+/.test(String(d.head.no || "")) || ((t.id === "AR-F01" || t.id === "PR-F01") && /^\d+$/.test(String(d.head.no || "")) && dateOf(t, d.head) >= (HDR().seqFrom || "9")))) d.head.noAuto = true;   // الرقم القديم (رمز+تاريخ) يتحوّل إلى متسلسل
    if (d.head.noAuto) { const dt = dateOf(t, d.head); if (dt) d.head.no = rankNo(t, dt, d._arch); }
  }
  function archSoon() { clearTimeout(archTimer); archTimer = setTimeout(archiveNow, 1200); }
  function archiveNow() {
    clearTimeout(archTimer);
    try {
      const t = tpl(); if (!d || !hasContent(t, d)) return;
      const dt = dateOf(t, d.head); if (!dt) return;
      refreshNo(); refreshFixed();
      const A = ARCH(), key = t.id + "|" + dt;
      if (A[key] && A[key].d && A[key].d.applied && A[key].d.applied !== d.applied) return;
      if (A[key] && key !== d._arch) { if (ui.toast) ui.toast("يوجد في الأرشيف تقرير «" + t.t + "» بتاريخ " + dt + ". غيّر تاريخ هذا التقرير أو افتح المحفوظ من الأرشيف."); return; }
      if (d._arch && d._arch !== key && A[d._arch]) { delete A[d._arch]; tombstone(d._arch); }
      const slim = JSON.parse(JSON.stringify(d)); delete slim._arch;
      const body = (x) => JSON.stringify(Object.assign({}, x, { openDay: 0 }));
      if (A[key] && body(A[key].d) === body(slim)) { d._arch = key; return; }   // لا تغيير: لا يُجدَّد وقت الحفظ فيظهر القديم أحدث
      A[key] = { id: t.id, date: dt, savedAt: Date.now(), d: slim }; d._arch = key;
      try { localStorage.setItem(KEY + curId, JSON.stringify(d)); } catch (e) { /* ممتلئ */ }
      if (store.save) store.save();
      renderArchive();
    } catch (e) { console.error(e); }
  }
  function openArchived(key) {
    const e = ARCH()[key]; if (!e) return false;
    archiveNow();
    curId = e.id; dgFrom = dgTo = null;
    const base = defaults(tpl()); d = JSON.parse(JSON.stringify(e.d));
    d.head = Object.assign({}, base.head, d.head); d.fields = d.fields || {}; d.tables = Object.assign({}, base.tables, d.tables); d.sign = Object.assign({}, SIGN_FIXED); d._arch = key; d.openDay = iso(new Date()); refreshNo(); refreshFixed();
    try { localStorage.setItem(KEY + curId, JSON.stringify(d)); localStorage.setItem(KEY + "last", curId); } catch (x) { /* */ }
    renderForm(); renderPreview(); renderArchive();
    return true;
  }
  /* تقرير جديد بتاريخ آخر: يبقى التقرير الحالي محفوظاً في الأرشيف ويبدأ تقرير فارغ بالتاريخ المختار (يومه أو أسبوعه أو شهره بحسب النموذج) */
  const DATE_KEYS = ["day", "week", "month"];
  function nextDateOf(t) {
    const ks = t.head.map((x) => x[1]), cur = dateOf(t, d.head), base = cur ? new Date(cur + "T12:00:00") : new Date();
    if (ks.includes("week")) base.setDate(base.getDate() + 7); else if (ks.includes("month")) { base.setDate(1); base.setMonth(base.getMonth() + 1); } else if (ks.includes("day")) base.setDate(base.getDate() + 1); else return iso(new Date());
    return iso(base);
  }
  function newReportAt() {
    const t = tpl(), dt = ($("ar-new-date") || {}).value;
    if (!dt) { ui.toast("اختر تاريخ التقرير الجديد أولاً"); return; }
    archiveNow();
    const probe = defaults(t, dt); if (!t.head.some((x) => DATE_KEYS.includes(x[1]))) probe.head.prep = dt;
    const key = t.id + "|" + dateOf(t, probe.head);
    if (key === d._arch) { ui.toast("هذا هو التقرير المفتوح الآن بهذا التاريخ."); return; }
    if (ARCH()[key]) { if (window.confirm("يوجد في الأرشيف تقرير «" + t.t + "» بهذا التاريخ (" + key.split("|")[1] + "). هل تفتحه بدل إنشاء جديد؟")) openArchived(key); return; }
    d = probe; dgFrom = dgTo = null;
    saveNow(); renderForm(); renderPreview(); renderArchive();
    ui.toast("بدأ تقرير جديد بتاريخ " + key.split("|")[1] + " (التقرير السابق محفوظ في الأرشيف)");
  }
  /* تغيير تاريخ التقرير إلى تاريخ له تقرير محفوظ: نسأل قبل أن نخلط أو نستبدل */
  /* تغيير تاريخ التقرير إلى تاريخ لا تقرير محفوظاً له: التقرير الحالي (إن كان معبّأً) يبقى محفوظاً بتاريخه القديم ويُفتح تقرير فارغ بالتاريخ الجديد */
  let oldDates = null;
  function switchToBlank(t, dt, key) {
    const od = oldDates; oldDates = null;
    if (!od || key === d._arch || !hasContent(t, d)) return false;
    const fresh = defaults(t, dt); if (!t.head.some((x) => DATE_KEYS.includes(x[1]))) fresh.head.prep = dt;
    Object.keys(od).forEach((k) => { d.head[k] = od[k]; });
    archiveNow(); d = fresh; dgFrom = dgTo = null; refreshNo(); refreshFixed();
    saveNow(); renderForm(); renderPreview(); renderArchive();
    if (ui.toast) ui.toast("حُفظ التقرير السابق في الأرشيف بتاريخه، وفُتح تقرير فارغ بتاريخ " + dt);
    return true;
  }
  function checkDateConflict() {
    const t = tpl(), dt = dateOf(t, d.head), A = ARCH(); if (!dt) return;
    const key = t.id + "|" + dt; if (!A[key] && switchToBlank(t, dt, key)) return; if (!A[key] || key === d._arch) { oldDates = null; return; }
    oldDates = null;
    clearTimeout(timer); clearTimeout(archTimer);
    if (window.confirm("يوجد في الأرشيف تقرير «" + t.t + "» بتاريخ " + dt + ". هل تفتحه بدل التقرير الحالي؟\n(إلغاء: يبقى تقريرك الحالي ولا يُحفظ في الأرشيف قبل تغيير تاريخه)")) { d._arch = null; openArchived(key); }
    else if (d._arch && A[d._arch]) { const old = A[d._arch].d.head || {}; ["day", "week", "month", "prep"].forEach((k) => { if (old[k] !== undefined) d.head[k] = old[k]; }); renderForm(); renderPreview(); }
  }
  /* فترة الاستعانة بالأرشيف: أسبوع التقرير أو شهره، وإلا آخر 7 أيام */
  function dgRange(t) {
    if (dgFrom && dgTo) return [dgFrom, dgTo];
    const h = d.head || {}, ks = t.head.map((x) => x[1]), today = iso(new Date());
    if (ks.includes("week")) { const p = String(h.week || "").split("/").map((x) => iso10(x.trim())); if (p[0] && p[1]) return p; }
    if (ks.includes("month")) { const m = String(h.month || "").match(/(\d{1,2})\s*\/\s*(\d{4})/); if (m) { const last = new Date(+m[2], +m[1], 0); return [m[2] + "-" + m[1].padStart(2, "0") + "-01", iso(last)]; } }
    const from = new Date(); from.setDate(from.getDate() - 6); return [iso(from), today];
  }
  function entryDigest(e) {
    const tt = TPLS.find((x) => x.id === e.id); if (!tt) return "";
    const L = ["[" + e.date + " — " + tt.t + "]"];
    tt.sec.forEach((sc, si) => {
      (sc.f || []).forEach((lb) => { const v = String(((e.d || {}).fields || {})[fkey(si, lb)] || "").trim(); if (v) L.push("- " + lb + ": " + v.replace(/\s*\n\s*/g, "؛ ")); });
      if (sc.tbl) {
        const rows = (((e.d || {}).tables || {})[sc.tbl.id] || []).filter((r) => cellsFilled(sc, r));
        if (rows.length) L.push("- " + sc.t.replace(/^\d+\.\s*/, "") + ": " + rows.map((r) => r.filter((c, ci) => !(sc.tbl.num && ci === 0) && String(c || "").trim()).join(" / ")).join(" | "));
      }
    });
    return L.join("\n");
  }
  function addDigest() {
    const t = tpl(), from = ($("ar-dg-from") || {}).value || dgRange(t)[0], to = ($("ar-dg-to") || {}).value || dgRange(t)[1];
    const list = Object.values(ARCH()).filter((e) => e.id !== t.id && e.date >= from && e.date <= to).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    if (!list.length) { ui.toast("لا توجد تقارير مؤرشفة بين " + from + " و" + to + " (من نماذج أخرى)."); return; }
    let txt = "ملخص من التقارير المؤرشفة (" + from + " إلى " + to + "):\n" + list.map(entryDigest).filter(Boolean).join("\n\n");
    if (txt.length > 9000) txt = txt.slice(0, 9000) + "\n… (اقتُطع الباقي)";
    const ta = $("ar-notes"); if (!ta) return;
    ta.value = (ta.value.trim() ? ta.value.trim() + "\n\n" : "") + txt; d.notes = ta.value; saveSoon();
    ui.toast("أُضيف ملخص " + list.length + " تقريراً مؤرشفاً إلى الملاحظات");
  }
  /* ===== تقرير الإنجاز اليومي: صفوف ثابتة في أول الجدول كل يوم (تتغير قيمها فقط) ثم صفوف متغيرة من التقرير الإداري وملاحظاتك ===== */
  const nrm = (x) => String(x == null ? "" : x).replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^ء-ي0-9a-zA-Z\s]/g, " ").replace(/\s+/g, " ").trim();
  const toks = (x) => new Set(nrm(x).split(" ").map((w) => w.replace(/^ال/, "")).filter((w) => w.length > 1));
  const simil = (a, b) => { const A = toks(a), B = toks(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); return n / Math.min(A.size, B.size); };
  const isDup = (a, b, th) => Math.min(toks(a).size, toks(b).size) >= 2 && simil(a, b) >= (th || 0.85);
  /* كل سطر: يبدأ بشرطة وينتهي بنقطة، بلا تكرار (يُسقَط السطر المشابه لسطر سبقه) */
  function fmtLines(txt) {
    const out = [];
    String(txt || "").split(/\n+/).forEach((l) => {
      if (/^\s*[^\s\-–—•*·].{1,40}:\s*$/.test(l)) { out.push("\u0001" + l.trim()); return; }   // سطر عنوان داخل الحقل («طلبات الدعم والقرارات:»): يبقى كما هو
      const x = l.replace(/^[\s\-–—•*·]+/, "").replace(/[\s.،؛;:\-–—]+$/, "").trim();
      if (!x || out.some((o) => isDup(o, x))) return;
      out.push(x);
    });
    return out.map((x) => (x[0] === "\u0001" ? x.slice(1) : "- " + x + ".")).join("\n");
  }
  const LINE_KEYS = { "PR-F01": ["2:أبرز الإنجازات", "2:المعيقات والإجراء المتخذ", "2:مستهدفات اليوم التالي"] };
  /* «المعيقات / المستجدات» في الإداري اليومي: جملة ثابتة في أول الحقل دائماً، وما بعدها ما تكتبه أو يولّده الذكاء بلا تكرار لها */
  const BLOCK_KEY = "2:المعيقات / المستجدات";
  const bulletless = (x) => String(x || "").replace(/^[\s•\-–—*·]+/, "").trim();
  function withFixedLine(v) {
    const fx = String(HDR().blockerFixed || "").trim(); if (!fx) return String(v == null ? "" : v);
    const rest = String(v == null ? "" : v).split(/\n+/).map((x) => x.trim()).filter((l) => l && bulletless(l) !== bulletless(fx) && !isDup(l, fx, 0.8));
    return [fx].concat(rest).join("\n");
  }
  function stripFixedLine(v) { const fx = String(HDR().blockerFixed || "").trim(); return String(v == null ? "" : v).split(/\n+/).map((x) => x.trim()).filter((l) => l && bulletless(l) !== bulletless(fx) && !isDup(l, fx, 0.8)).join("\n"); }
  /* ما يولّده الذكاء قد يعيد الجملة الثابتة بصياغة أخرى: يُسقَط من النص المولَّد وحده، ولا يُمسّ ما تكتبه بيدك */
  function dropEcho(v) {
    const fx = String(HDR().blockerFixed || "").trim(); if (!fx) return String(v == null ? "" : v);
    return String(v == null ? "" : v).split(/\n+/).map((x) => x.trim()).filter((l) => l && (bulletless(l) === bulletless(fx) || !isDup(l, fx, 0.4))).join("\n");
  }
  const hasFixed = (v) => { const fx = bulletless(HDR().blockerFixed); return !!fx && String(v || "").split(fx).length > 1; };
  const anyField = (f) => Object.entries(f || {}).some(([k, v]) => String(tpl().id === "AR-F01" && k === BLOCK_KEY ? stripFixedLine(v) : v || "").trim());
  const fieldOut = (t, k, v) => (t.id === "AR-F01" && k === BLOCK_KEY ? withFixedLine(v) : LINE_KEYS[t.id] && LINE_KEYS[t.id].includes(k) ? fmtLines(v) : String(v == null ? "" : v));
  const trackNames = () => String(HDR().trackOrder || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const FIX_TITLES = { pre: "متابعة تعبئة باقي استبيانات القبلي + التعهد بالالتزام بالتدريب", sign: "متابعة التوقيع على كشوفات الموافقة على التصوير + إخلاء المسؤولية عن المتعلقات الشخصية", run: "متابعة سير التدريبات في المسارات التدريبية" };
  /* صفّا «الاستبيانات والتعهد» و«التوقيع على الكشوفات» لا يظهران إلا بطلب المستخدم (خانة في بطاقة «خذ البيانات»: d.surveyRows).
     التقارير السابقة لهذا التغيير (قبل 2026-12-16 أو المعتمدة) التي فيها أرقامهما تبقى كما حُفظت. */
  const isSv = (r) => [FIX_TITLES.pre, FIX_TITLES.sign].some((f) => nrm(String((r || [])[1] || "")) === nrm(f));
  const showSv = (x) => !!x && (x.surveyRows !== undefined ? !!x.surveyRows
    : (!!x.approved || String((x.head || {}).day || "9999") < "2026-12-16") && ((x.tables || {}).t1 || []).some((r) => isSv(r) && String(r[4] || "").trim()));
  /* عدد صفوف المسارات في أول الجدول: ما قبل صفوف المتابعة الثابتة */
  const trackCount = (x) => (((x || {}).tables || {}).t1 || []).slice(0, (x || {}).fixedTop || 0).filter((r) => !/^متابعة (تعبئة|التوقيع|سير التدريب)/.test(String(r[1] || ""))).length;
  function fixedSkeleton(sv) {
    if (sv === undefined) sv = showSv(d);
    const tn = trackNames(), tp = String(HDR().targetSurveys);   // مستهدف صفّي الاستبيانات والتوقيع: 250 ثابت (غير مستهدف المستفيدين 125)
    return tn.map((n) => ["", "تدريب مسار " + n, "متدرب/ة", "", "", ""]).concat(sv ? [["", FIX_TITLES.pre, "متدرب/ة", tp, "", ""], ["", FIX_TITLES.sign, "متدرب/ة", tp, "", ""]] : [], [["", FIX_TITLES.run, "مسار", String(tn.length), "", ""]]);
  }
  /* يضمن أن أول صفوف جدول الإنجاز اليومي هي الصفوف الثابتة بترتيبها، ويحفظ قيمها المكتوبة سابقاً، وما عداها يلي بلا تكرار */
  function ensureFixedRows() {
    if (!d || !d.tables || tpl().id !== "PR-F01") return;
    const sv = showSv(d), fxOld = d.fixedTop || 0, sk = fixedSkeleton(sv), tn = trackNames(), nTr = tn.length, old = (d.tables.t1 || []).filter((r, i) => sv || i >= fxOld || !isSv(r)), used = new Set();
    const find = (i, row) => { let k = -1; old.forEach((o, oi) => { if (k >= 0 || used.has(oi)) return; const txt = String(o[1] || ""); if (i < nTr ? (/مسار|تدريب/.test(txt) && nrm(txt).includes(nrm(tn[i]))) : isDup(txt, row[1], 0.6)) k = oi; }); return k; };
    const top = sk.map((row, i) => {
      const k = find(i, row); if (k < 0) return row.slice(); used.add(k); const o = old[k];
      return i < nTr ? ["", String(o[1] || "").trim() || row[1], row[2], String(o[3] || ""), String(o[4] || ""), String(o[5] || "")] : ["", row[1], row[2], row[3], String(o[4] || ""), String(o[5] || "")];
    });
    const rest = old.filter((o, oi) => !used.has(oi) && String(o[1] || "").trim() && !top.some((r) => isDup(r[1], o[1], 0.8)));
    d.tables.t1 = top.concat(rest); d.fixedTop = sk.length;
    syncBeneficiaries();
  }
  /* «العدد الفعلي» للأفراد = مجموع الحاضرين (المنجز) في صفوف المسارات، فيتبع ما يجلبه النظام من الحضور اليومي أو ما تكتبه */
  function syncBeneficiaries() {
    if (!d || !d.tables || tpl().id !== "PR-F01" || !d.tables.t2 || !d.tables.t2[0]) return;
    const fx = d.fixedTop || 0, nTr = trackCount(d);
    const nums = (d.tables.t1 || []).filter((r, i) => i < nTr || (i >= fx && /^تدريب مسار/.test(String(r[1] || "")))).map((r) => numOf(r[4])).filter((x) => x != null);
    if (!nums.length) return;
    d.tables.t2[0][2] = String(nums.reduce((p, c) => p + c, 0));
    if (!String(d.tables.t2[0][3] || "").trim() && d.head && d.head.day) d.tables.t2[0][3] = "حضور المسارات بتاريخ " + d.head.day;
  }
  function fixAttr(t, s, ri, ci) {
    if (t.id === "AR-F03") return s.tbl.id === "t1" && ci === 1 ? ' readonly class="ar-fixed" title="المخطط الشهري ثابت: يُعدَّل من «البيانات الثابتة»"' : "";
    if (t.id !== "PR-F01") return "";
    const TP = ' data-ar-fx="targetPeople" class="ar-fixed" title="قيمة ثابتة لكل التقارير: عدّلها هنا فتتغير في كلها"';
    const TS = ' data-ar-fx="targetSurveys" class="ar-fixed" title="قيمة ثابتة لكل التقارير: عدّلها هنا فتتغير في كلها"';
    if (s.tbl.id === "t2") return ri === 0 && ci === 1 ? TP : "";
    if (s.tbl.id === "t1") { const fx = d.fixedTop || 0, nTr = trackCount(d), sv = fx - nTr === 3; if (ri < fx) { if (ci === 1 || ci === 2) return ' readonly class="ar-fixed" title="صف ثابت كل يوم: تتغير قيمه فقط"'; if (ci === 3 && sv && (ri === nTr || ri === nTr + 1)) return TS; if (ci === 3 && ri === fx - 1) return ' readonly class="ar-fixed"'; } }
    return "";
  }
  const workLine = (w, a) => { const x = String(w || "").trim(), y = String(a || "").trim(); return y && !(simil(x, y) >= 0.4) ? x + " — " + y : x; };   // لا يُكرَّر الموضوع بعد الشرطة
  /* مستهدف المسار في اليوم = عدد طلبة مجموعة ذلك اليوم في كشف الطلبة (لكل مسار مجموعتان تتناوبان). أيام المجموعة الأولى من «البيانات الثابتة» */
  /* أي مجموعة تحضر في هذا التاريخ (0 الأولى، 1 الثانية): من خطة المرحلة التي تعبر قلب الدوام، وإلا من أيام الأسبوع الثابتة */
  function groupOn(dt) {
    try {
      for (const p of (store.get().stagePlans || [])) { const i = App.plans.calendar(p).findIndex((g) => g.dates.includes(dt)); if (i >= 0) return { i, by: "plan" }; }
    } catch (e) { /* تُستعمل القاعدة الثابتة */ }
    return { i: String(HDR().g1Days || "0,2,4").split(",").map(Number).includes(new Date(dt + "T12:00:00").getDay()) ? 0 : 1, by: "days" };
  }
  function rosterTargets(dt) {
    const s = store.get(), cols = ((s.rosterMeta || {}).columns || []), col = (re) => (cols.find((c) => re.test(String(c.label || c.key))) || {}).key;
    const ck = col(/المسار/), ck2 = col(/المجموعة/), cs = col(/المرحلة/); if (!ck || !ck2) return null;
    const val = (r, k) => String(((r.values || r) || {})[k] || "").trim();
    let rows = s.roster || [];
    if (cs) {
      const ORD = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة"], rank = (x) => ORD.findIndex((o) => x.includes(o));
      const want = String(HDR().rosterStage || "").trim() || [...new Set(rows.map((r) => val(r, cs)).filter(Boolean))].sort((a, b) => rank(b) - rank(a))[0];
      if (want) rows = rows.filter((r) => val(r, cs) === want);
    }
    const first = groupOn(dt).i;
    const by = new Map();
    rows.forEach((r) => { const t = val(r, ck), g = val(r, ck2); if (!t || !g) return; const m = by.get(t) || new Map(); m.set(g, (m.get(g) || 0) + 1); by.set(t, m); });
    const out = [];
    by.forEach((m, t) => { const gs = [...m.keys()].sort(); out.push({ track: t, n: m.get(gs[Math.min(first, gs.length - 1)]), group: gs[Math.min(first, gs.length - 1)] }); });
    return out.length ? out : null;
  }
  const FROM_ARC = {
    "PR-F01": {
      src: "AR-F01", label: "التقرير الإداري اليومي", att: true, pledge: true,
      fill(sd, att, dt, brief) {
        const g = (k) => String(((sd || {}).fields || {})[k] || "").trim();
        const adm = (((sd || {}).tables || {}).t1 || []).filter((r) => String(r[1] || "").trim());
        const done = (r) => /منجز|مكتمل|تم/.test(String(r[3] || ""));
        const tn = trackNames(), tp = String(HDR().targetPeople), ts = String(HDR().targetSurveys), sk = fixedSkeleton(), fixedTitles = sk.map((r) => r[1]);
        const old = d.tables.t1 || [], oldOf = (title, th) => old.find((r) => isDup(String(r[1] || ""), title, th || 0.6)) || [];
        const trNote = (tr) => (tr.absent ? "الغياب: " + tr.absent : "0");
        // الحاضرون لكل مسار من إحصائيات المسارات وحدها (att مبني منها)؛ لا مصدر ثانٍ يُقارن به
        const totalPresent = att ? att.tracks.reduce((p, tr) => p + tr.present, 0) : null;
        const usedTr = new Set(), matchTr = (name) => (att ? att.tracks.find((x) => !usedTr.has(x.track) && (nrm(x.track).includes(nrm(name)) || nrm(name).includes(nrm(x.track)))) : null);
        const trackRows = tn.map((name) => {
          const tr = matchTr(name); if (tr) usedTr.add(tr.track);
          if (tr) return ["", "تدريب مسار " + tr.track, "متدرب/ة", String(tr.expected), String(tr.present), trNote(tr)];
          const o = oldOf("تدريب مسار " + name, 0.8); return ["", "تدريب مسار " + name, "متدرب/ة", String(o[3] || ""), String(o[4] || ""), String(o[5] || "")];   // لا بيانات لهذا المسار اليوم: نُبقي ما كان
        });
        const have = trackRows.filter((r, i) => att && att.tracks.some((x) => r[1] === "تدريب مسار " + x.track)).length;
        const o6 = oldOf(FIX_TITLES.pre), o7 = oldOf(FIX_TITLES.sign), o8 = oldOf(FIX_TITLES.run);
        const row6 = ["", FIX_TITLES.pre, "متدرب/ة", ts, brief ? String(brief.done) : String(o6[4] || ""), brief ? (brief.missing ? "المتبقي: " + brief.missing + (brief.total && brief.total !== num0(ts) ? " من " + brief.total + " مسجَّلاً" : "") : "0") : String(o6[5] || "")];
        const sg = App.roster && App.roster.signStats ? App.roster.signStats(String(HDR().rosterStage || "").trim()) : null;   // من صفحة كشف الطلبة، حسب المرحلة
        const row7 = ["", FIX_TITLES.sign, "متدرب/ة", ts, sg ? String(sg.both) : String(o7[4] || ""), sg ? "المتبقي: " + Math.max(0, num0(ts) - sg.both) : String(o7[5] || "")];
        const row8 = ["", FIX_TITLES.run, "مسار", String(tn.length), att ? String(have) : String(o8[4] || ""), att ? (have === tn.length ? "0" : (tn.length - have) + " بلا حضور مسجَّل") : String(o8[5] || "")];
        const extraTracks = att ? att.tracks.filter((x) => !usedTr.has(x.track)).map((tr) => ["", "تدريب مسار " + tr.track, "متدرب/ة", String(tr.expected), String(tr.present), trNote(tr)]) : [];
        /* أعمال التقرير الإداري لا تُنقل إلى جدول الإنجاز (جدول مؤشرات بأرقام): تبقى الصفوف التي أضفتَها بنفسك بوحدة أو أرقام */
        const fx0 = d.fixedTop || 0;
        const varRows = old.filter((r, i) => i >= fx0 && String(r[1] || "").trim() && [2, 3, 4].some((c) => String(r[c] || "").trim()) && !fixedTitles.some((f) => isDup(String(r[1]), f, 0.6)) && !/^تدريب مسار/.test(String(r[1]))).map((r) => r.slice());
        const t1 = trackRows.concat(showSv(d) ? [row6, row7] : [], [row8], extraTracks, varRows);
        const doneLines = adm.filter(done).filter((r) => !fixedTitles.some((f) => isDup(String(r[1]), f, 0.6))).map((r) => workLine(r[1], r[2]));
        const attTxt = att ? "حضور المتدربين في المسارات: " + totalPresent + " من " + tp + " (غياب " + (att.fromRoster ? Math.max(0, num0(tp) - totalPresent) : att.absent) + ")" : "";
        const bl = g("2:المعيقات / المستجدات"), block = [hasFixed(bl) ? dropEcho(bl) : bl, g("2:طلبات الدعم والقرارات") ? "طلبات الدعم والقرارات: " + g("2:طلبات الدعم والقرارات") : ""].filter(Boolean).join("\n");
        const next = g("2:أولويات اليوم التالي") || adm.map((r) => String(r[4] || "").trim()).filter(Boolean).join("\n");
        return { t1, fixedTop: sk.length, t2: att ? [["أفراد", tp, String(totalPresent), (HDR().dept || "المقر الرئيسي")], ["أسر", "", "", (HDR().dept || "المقر الرئيسي")]] : null,
          fields: { "2:أبرز الإنجازات": fmtLines([attTxt].concat(doneLines).filter(Boolean).join("\n")), "2:المعيقات والإجراء المتخذ": fmtLines(block), "2:مستهدفات اليوم التالي": fmtLines(next) },
          n: t1.length, nAdmin: 0, nTracks: att ? att.tracks.length : 0, nDone: adm.filter(done).length };
      }
    }
  };
  /* شريط التقدّم أثناء «خذ البيانات»: 4 مراحل مع نسبة مئوية ووقت منقضٍ؛ ويبقى «انتهى» ظاهراً بعد إعادة رسم النموذج */
  const PROG_STEPS = ["جلب الحضور من إحصائيات المسارات", "جلب الاستبيانات والتعهدات", "بناء الجدول", "تعبئة التقرير"];
  function progInner() {
    const p = prog; if (!p) return "";
    const el = Math.round(((p.end || Date.now()) - p.t0) / 1000), tm = Math.floor(el / 60) + ":" + String(el % 60).padStart(2, "0");
    const pct = p.done ? 100 : Math.max(2, Math.min(99, p.pct || 2));
    return '<div class="ar-prog-h"><b class="' + (p.err ? "bad" : p.done ? "ok" : "") + '">' + (p.err ? "✗ " : p.done ? "✓ " : "") + esc(p.label) + '</b><span>' + tm + '</span></div>'
      + '<div class="ar-bar' + (p.ind && !p.done && !p.err ? " ind" : "") + (p.err ? " bad" : p.done ? " ok" : "") + '"><i style="width:' + pct.toFixed(0) + '%"></i><em>' + (p.done ? "100%" : p.ind ? "" : pct.toFixed(0) + "%") + '</em></div>'
      + '<div class="ar-prog-steps">' + PROG_STEPS.map((x, i) => '<span class="' + (p.done || i + 1 < p.stage ? "done" : i + 1 === p.stage && !p.err ? "act" : "") + '">' + (i + 1) + ". " + esc(x) + '</span>').join("") + '</div>'
      + (p.detail ? '<div class="ar-prog-d">' + esc(p.detail) + '</div>' : "");
  }
  const progHtml = () => '<div class="ar-prog" id="ar-prog"' + (prog ? "" : " hidden") + ">" + progInner() + "</div>";
  function paintProg() { const e = $("ar-prog"); if (e) { e.hidden = !prog; e.innerHTML = progInner(); } }
  function progSet(stage, label, pct, o) { prog = Object.assign(prog && !prog.done ? prog : { t0: Date.now() }, { stage, label, pct, ind: false, done: false, err: false, end: 0, detail: "" }, o || {}); paintProg(); }
  let lastEnd = null;   // آخر نهاية جلب: سببها يُعرض في رسالة «وزّع وأنشئ» بدل عبارة عامة
  function progEnd(ok, label, detail) { lastEnd = { ok, label, detail: detail || "" }; clearInterval(progTimer); if (prog) { prog.done = ok; prog.err = !ok; prog.label = label; prog.detail = detail || ""; prog.end = Date.now(); } paintProg(); }
  /* جلب من نظام المركز مع تحديث الشريط من تقدّم الوكيل (نص ونسبة) أو بالزمن */
  async function gatherWithProgress(cc, mode, params, stage, label, base, span) {
    progSet(stage, label, base, { ind: true, detail: "قد يستغرق دقيقة؛ لا تغلق الصفحة." });
    setBusy(true); const t0 = Date.now(); clearInterval(progTimer);
    progTimer = setInterval(() => {
      const pr = cc.progress ? cc.progress() : null;
      if (prog && !prog.done && prog.stage === stage) {
        if (pr && pr.pct != null) { prog.ind = false; prog.pct = base + (pr.pct / 100) * span; } else { prog.ind = true; prog.pct = Math.min(base + span * 0.9, base + (Date.now() - t0) / 1000 * 1.2); }
        if (pr && pr.text) prog.detail = pr.text;
        paintProg();
      }
    }, 400);
    try { await cc.autoGather(mode, params); return t0; } finally { clearInterval(progTimer); setBusy(false); }
  }
  /* بقي التبويب مفتوحاً حتى يوم جديد: يُحفظ تقرير أمس ويبدأ النموذج فارغاً بتاريخ اليوم */
  function newDayCheck() {
    if (!d || !curId || fillBusy || (aiCtl)) return;
    if ((d.openDay || iso10(d.head && d.head.prep)) === iso(new Date())) return;
    archiveNow(); load(curId); renderForm(); renderPreview(); renderArchive();
    if (ui.toast) ui.toast("يوم جديد: بدأ نموذج فارغ بتاريخ اليوم (تقرير أمس محفوظ في الأرشيف)");
  }
  let fillBusy = false;
  async function fillFromArchive(o) {
    if (fillBusy) { ui.toast("الجلب جارٍ بالفعل، انتظر انتهاءه."); return false; }
    const dt = ($("ar-src-date") || {}).value || (d ? dateOf(tpl(), d.head) : ""); lastEnd = null;
    fillBusy = true; try { return await fillFromArchive1(o || {}); } finally { fillBusy = false; if (lastEnd) lastEnd.dt = dt; }
  }
  async function fillFromArchive1(o) {
    const t = tpl(), m = FROM_ARC[t.id]; if (!m) return;
    const dt = ($("ar-src-date") || {}).value || dateOf(t, d.head);
    const e = ARCH()[m.src + "|" + dt], cc = App.centerCmd;
    // التأكيد قبل بدء الجلب وأنت أمام الشاشة (نافذة التأكيد تُلغى تلقائياً إن انتقلتَ إلى صفحة أخرى أثناء الجلب)
    const hasNow = (d.tables.t1 || []).some((r, i) => i >= (d.fixedTop || 0) && r.some((c, ci) => ci && String(c || "").trim())) || anyField(d.fields);
    if (hasNow && !o.quiet && !window.confirm("ستُستبدل نصوص الجدول والحقول الحالية بالبيانات التي تُجلب الآن. متابعة؟")) return false;
    prog = null; progSet(1, "يبدأ جلب بيانات " + dt + "…", 3, { ind: true });
    let att = null, brief = null; const notes = [];
    try {
      /* الحضور والغياب من مصدر واحد: صفحة «إحصائيات المسارات» في المركز (بضغطتك). الصفحة تعطي الحاضرين فقط،
         فالمستهدف لكل مسار = المستهدف اليومي ÷ عدد المسارات، والغياب = المستهدف − الحاضرين */
      let imp = null;
      if (m.att && cc && cc.autoGather && cc.impactDay) {
        try {
          const ti = await gatherWithProgress(cc, "impactday", { from: dt, to: dt }, 1, "جلب الحضور من إحصائيات المسارات لـ " + dt + "…", 5, 50);
          const got = cc.impactDay(dt);
          if (got && got.at >= ti - 1000) imp = got; else notes.push(got ? "لم تصل إحصائية الحضور لهذا اليوم من المركز." : "فُتحت إحصائيات المسارات ولا حضور فيها لأي مسار بتاريخ " + dt + "؛ قد يكون حضور هذا اليوم لم يُسجَّل في نظام المركز بعد.");
        } catch (x) { notes.push("تعذّر جلب إحصائية الحضور: " + (x && x.message ? x.message : x)); }
      } else if (m.att) notes.push("الجلب التلقائي للحضور غير متاح في هذه النسخة.");
      if (imp) {
        const per = Math.round(num0(HDR().targetPeople) / Math.max(1, trackNames().length)), reg = rosterTargets(dt);
        /* المستهدف: عدد الموزَّعين فعلاً في المجموعة التي تحضر هذا اليوم، من صفحة المجموعات في المركز (مصدر واحد مع الحضور) */
        let gsz = null;
        if (cc.groupSizes) {
          try { await gatherWithProgress(cc, "grpnow", {}, 1, "جلب عدد الموزَّعين في كل مجموعة من نظام المركز…", 55, 25); gsz = cc.groupSizes(); if (!gsz) notes.push("لم تصل أعداد المجموعات من المركز؛ استُخدم تقدير المستهدف."); }
          catch (x) { notes.push("تعذّر جلب أعداد المجموعات: " + (x && x.message ? x.message : x) + "؛ استُخدم تقدير المستهدف."); }
        }
        const gOn = groupOn(dt);
        const sizeOf = (name) => { if (!gsz) return null; const l = gsz.groups.filter((x) => nrm(x.track).includes(nrm(name)) || nrm(name).includes(nrm(x.track))); return l.length ? l[Math.min(gOn.i, l.length - 1)].n : null; };
        const targetOf = (name) => { const z = sizeOf(name); if (z != null) return z; const g = (reg || []).find((x) => nrm(x.track).includes(nrm(name)) || nrm(name).includes(nrm(x.track))); return g ? g.n : per; };
        const tracks = imp.tracks.map((x) => { const name = String(x.track).replace(/^مسار\s+/, ""), tg = targetOf(name); return { track: name, expected: tg, present: x.n, absent: Math.max(0, tg - x.n) }; });
        att = { tracks, absent: tracks.reduce((p, x) => p + x.absent, 0), fromRoster: !!reg, fromGroups: !!gsz, group: gOn.i, groupBy: gOn.by };
      }
      // الاستبيانات القبلية والتعهدات: عدد من أكملها من المسجّلين
      if (m.pledge && showSv(d) && cc && cc.autoGather && cc.missingBrief) {
        try {
          const t1 = await gatherWithProgress(cc, "prepledge", {}, 2, "جلب الاستبيانات القبلية والتعهدات من نظام المركز…", 60, 24);
          const b = cc.missingBrief();
          if (b && b.at >= t1 - 1000) brief = b; else notes.push("لم تصل نتيجة جديدة للاستبيانات والتعهدات.");
        } catch (x) { notes.push("تعذّر جلب الاستبيانات والتعهدات: " + (x && x.message ? x.message : x)); }
      }
      if (!e && !att && !brief) {
        const have = Object.values(ARCH()).filter((x) => x.id === m.src).map((x) => x.date).sort().reverse().slice(0, 5);
        const msg = (notes.length ? notes.join(" ") + " — " : "لا حضور لهذا اليوم. ") + "ولا يوجد «" + m.label + "» مؤرشف بتاريخ " + dt + "." + (have.length ? " المتوفر من التقارير: " + have.join("، ") + "." : "");
        progEnd(false, "لم يكتمل الجلب", msg); aiStatus(msg, true); return;
      }
      progSet(3, "بناء جدول المسارات والأنشطة…", 88);
      // تغيّر النموذج أو التقرير المفتوح أثناء الجلب (فتحتَ صفحة أخرى): لا نكتب في تقرير آخر
      if (tpl().id !== t.id) { const msg = "انتهى الجلب لكن النموذج تغيّر أثناءه؛ عُد إلى «" + t.t + "» واضغط «خذ البيانات» مرة أخرى."; progEnd(false, "تغيّر النموذج أثناء الجلب", msg); aiStatus(msg, true); return; }
      ensureFixedRows();
      const out = m.fill(e ? e.d : null, att, dt, brief);
      progSet(4, "تعبئة التقرير…", 95);
      d.tables.t1 = out.t1; d.fixedTop = out.fixedTop; if (att) d.rosterTargets = !!att.fromRoster; const exc = d.excused; if (out.t2) d.tables.t2 = out.t2; Object.keys(out.fields).forEach((k) => { d.fields[k] = out.fields[k]; });
      if (exc) setExcused(d, exc);
      saveNow();
      const parts = [];
      if (att) parts.push(out.nTracks + " مسار من إحصائيات المسارات ليوم " + dt + " (" + (out.t2 ? out.t2[0][2] : "0") + " من " + String(HDR().targetPeople) + " حاضراً)");
      if (att && att.fromGroups) parts.push("المستهدف = الموزَّعون فعلاً في المجموعة " + (att.group === 1 ? "الثانية" : "الأولى") + " (" + (att.groupBy === "plan" ? "حسب خطة المرحلة وقلب الدوام" : "حسب أيام الأسبوع الثابتة؛ أدخل خطة المرحلة ليُحسب القلب") + ") من صفحة المجموعات");
      if (brief) parts.push("الاستبيانات القبلية والتعهد: " + brief.done + " من " + brief.total + " مسجَّلاً (المتبقي " + brief.missing + ")");
      { const sg = App.roster && App.roster.signStats ? App.roster.signStats(String(HDR().rosterStage || "").trim()) : null; if (sg && showSv(d)) parts.push("تعهدا التصوير وإخلاء المسؤولية (" + (sg.stage || "كل الطلبة") + " — " + sg.n + " طالباً): التصوير " + sg.photo + "، الإخلاء " + sg.liab + "، الاثنان معاً " + sg.both + " (من كشف الطلبة)"); }
      if (out.nAdmin) parts.push(out.nAdmin + " نشاطاً من «" + m.label + "» بعد الصفوف الثابتة");
      const done = "أُخذ بتاريخ " + dt + ": " + (parts.join(" + ") || "الصفوف الثابتة") + ". " + notes.join(" ") + (notes.length ? " " : "") + "الصفوف الثابتة في أول الجدول؛ أكمل المستهدف والمنجز لباقي الأنشطة، وغذِّني بملاحظاتك لأعيد صياغتها.";
      /* ما لم يصل من المركز يُقال هنا بسببه، لا «انتهى الجلب» أخضر فوق جدول فارغ */
      if (App.activities && App.activities.intoReport("PR-F01", dt, dt, { fields: d.fields, tables: { t1: [] } })) parts.push("الأنشطة الخارجية لهذا اليوم في «أبرز الإنجازات»");
      if (notes.length) progEnd(false, att || brief ? "اكتمل الجلب جزئياً" : "لم تصل أرقام من نظام المركز", notes.join(" "));
      else progEnd(true, "انتهى الجلب", parts.join(" + "));
      renderForm(); renderPreview(); aiStatus(done);
      return done;
    } catch (x) { progEnd(false, "تعذّر الجلب", String((x && x.message) || x)); aiStatus(String((x && x.message) || x), true); }
  }
  /* «خذ البيانات من التقارير اليومية المؤرشفة»: التقريران الأسبوعيان يستمدّان من يوميّاتهما المؤرشفة في أسبوع التقرير (ما فيها فقط؛ لا اختراع) */
  const num0 = (v) => Number(String(v == null ? "" : v).replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[^\d.]/g, "")) || 0;
  const numOf = (v) => { const x = String(v == null ? "" : v).replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[^\d.]/g, ""); return x && !isNaN(Number(x)) ? Number(x) : null; };
  const rnd = (x) => String(Math.round(x * 10) / 10);
  const clean1 = (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim();
  const flat = (x) => clean1(x).replace(/\s*[\r\n]+\s*/g, "؛ ");
  const tblOf = (e, id) => (((e.d || {}).tables || {})[id] || []);
  const fldOf = (e, k) => clean1((((e.d || {}).fields || {})[k]) || "");
  const isDone = (st) => App.admQuality.isDone(st);
  /* الحالة بصيغة واحدة عند الاعتماد */
  const oneStatus = (id, x) => { const c = { "AR-F01": 3, "AR-F02": 4 }[id]; if (c) (((x || {}).tables || {}).t1 || []).forEach((r) => { r[c] = App.admQuality.status(r[c]); }); };
  /* تشابه الصياغة بين يومين: نزيل التواريخ وكلمات الربط ونقارن مجموعة الكلمات (الأرقام تبقى فاصلة فلا يُدمج 97 مقصاً مع 6 مقصات) */
  const sigOf = (x) => new Set(clean1(x).replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/(ليوم|بتاريخ|يوم)?\s*\d{1,4}\s*[\/\-]\s*\d{1,2}(\s*[\/\-]\s*\d{1,4})?\s*م?/g, " ").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 1 && !/^(من|إلى|الى|على|في|مع|عن|ال|التي|الذي|و)$/.test(w)).map((w) => w.replace(/^ال/, "").replace(/^و(?=\p{L}{3,})/u, "")));
  const similar = (a, b) => { if (!a.size || !b.size) return false; let n = 0; a.forEach((w) => { if (b.has(w)) n++; }); return n / (a.size + b.size - n) >= 0.7; };
  const noDate = (x) => clean1(x).replace(/\s*الخاص\s+ب?يوم\s+(?:الأحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)\s*(?:\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{2,4}\s*م?)?/g, " الخاص اليومي").replace(/\s*(ليوم|بتاريخ)?\s*\d{1,2}\s*[\/\-]\s*\d{1,2}\s*[\/\-]\s*\d{2,4}\s*م?/g, "").replace(/\s+([.،])/g, "$1");
  const dedupLines = (arr) => { const kept = []; return arr.filter((x) => { const k = clean1(x); if (!k) return false; const sg = sigOf(k); if (kept.some((o) => similar(o, sg))) return false; kept.push(sg); return true; }); };
  const lateIn = (from, to) => (App.staffAtt && from ? App.staffAtt.lateCount(from, to) : null);
  /* دوام كل يوم في الفترة: المسجَّل في صفحة «دوام الموظفين» أولاً، وإلا ما في التقرير اليومي */
  function staffDaily(es, from, to) {
    const SA = App.staffAtt, rec = SA && from ? SA.days(from, to) : [], auto = SA && from ? SA.autoDays(from, to) : [];
    return [...new Set(es.map((e) => e.date).concat(rec, auto))].sort().map((date) => {
      const e = es.find((x) => x.date === date), own = e ? tblOf(e, "t2")[0] || [] : [];
      /* المسجَّل في الصفحة أولاً، ثم المكتوب في التقرير، ثم الحضور الافتراضي */
      if (!rec.includes(date) && (!auto.includes(date) || own.some((c) => String(c || "").trim()))) return { e: { date }, r: own };
      const r = SA.row(date); r[4] = r[4].split(String.fromCharCode(10)).join("، ");
      return { e: { date }, r };
    });
  }
  /* معاملات الإداري اليومي في الأسبوع بلا تكرار: ما تشابه نصه بين الأيام يصير بنداً واحداً (الأحدث يغلب في النص والحالة والمتابعة) */
  function adminItems(es) {
    const out = [];
    es.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((e) => tblOf(e, "t1").filter((r) => clean1(r[1])).forEach((r) => {
      const wk = noDate(r[1]), it = { work: wk, action: noDate(r[2]), status: App.admQuality.status(clean1(r[3])), follow: clean1(r[4]), date: e.date, sig: sigOf(wk), w: wordsOf(wk), tp: topicOf(wk), days: 1 };
      const i = out.findIndex((o) => similar(o.sig, it.sig) || (it.tp && it.tp === o.tp) || (overlap(o.w, it.w) >= 0.6 && ((o.work.match(/\d+/g) || []).join() === (wk.match(/\d+/g) || []).join())));
      if (i < 0) out.push(it); else { const o = out[i]; out[i] = Object.assign({}, o, { action: it.action || o.action, status: it.status || o.status, follow: it.follow || o.follow, date: it.date, days: o.days + 1 }); }   // الموضوع الواحد بند واحد بنصّه الأول وأحدث حالة
    }));
    return out.map(({ sig, w, tp, ...x }) => x);
  }
  /* ===== ملخص الأسبوعي: بند واحد للموضوع المتكرر عبر الأيام بلا تواريخ ===== */
  const STOP = new Set("من في على الى مع عن اسراع متابعه خاص خاصه التي الذي مما ادى تم قد او هذا يوم".split(" "));
  const wordsOf = (x) => new Set(clean1(x).replace(/[إأآ]/g, "ا").replace(/ى(?=\s|$)/g, "ى").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).map((w) => w.replace(/^(وال|بال|لل|ال)(?=..)/, "").replace(/^[وب](?=.{4})/, "").replace(/ة$/, "ه")).filter((w) => (w.length > 1 || /\d/.test(w)) && !STOP.has(w)));
  const overlap = (a, b) => { let n = 0; a.forEach((w) => { if (b.has(w)) n++; }); return n / (Math.min(a.size, b.size) || 1); };
  const linesOf = (v) => String(v || "").split(/\n+/).map((x) => noDate(x.replace(/^\s*[-–•*]+\s*/, "").replace(/^طلبات الدعم والقرارات\s*:\s*[-–•*]*\s*/, "").replace(/\s*[-–]\s*$/, ""))).filter(Boolean);
  const themeOf = (x) => (/منخفض|منخفص|الطقس|الأحوال الجوية|الحالة الجوية|أمطار/.test(x) ? "weather" : /مواصلات/.test(x) ? "transport" : /بشكير|بشاكير/.test(x) ? "towels" : /بطاقة (ال)?(تكريم|تهنئة)/.test(x) ? "card" : /(رابط|المنصة).*(معرض|تسجيل)|التسجيل.*المعرض/.test(x) ? "link" : "");
  const topicOf = (x) => (/بشكير|بشاكير/.test(x) ? "towels" : /^\s*(الإشراف|الاشراف)/.test(x) ? "field" : "");
  /* values: نصوص الأيام بترتيبها؛ الأحدث يغلب، وفي المواصلات الأوفى، وعدد غياب يوم واحد لا يُنسب للأسبوع */
  function digest(values, latest) {
    const out = [];
    values.flatMap(linesOf).forEach((line) => {
      const theme = themeOf(line), w = wordsOf(line);
      const hit = out.find((o) => (theme ? o.theme === theme : !o.theme && overlap(o.w, w) >= 0.6));
      if (!hit) out.push({ theme, w, line }); else if (theme !== "transport" || latest || line.length > hit.line.length) { hit.line = line; hit.w = w; }
    });
    return out.map((o) => (o.theme === "weather" ? o.line.replace(/تغيب\s*(عدد\s*)?\(?\s*\d+\s*\)?\s*(من\s+)?(المتدربين والمتدربات|متدرباً ومتدربة|متدرب[^\s،.]*)?/, "تغيب عدد من المتدربين والمتدربات") : o.line));
  }
  const bullets = (arr) => arr.map((x) => "- " + x).join("\n");
  /* عنوان كل إنجاز فقط (ما قبل النقطتين)؛ سطر الحضور اليومي له ملخصه في الحضور والغياب */
  const headlines = (values) => { const out = []; dedupLines(values.flatMap(linesOf).filter((x) => !/^حضور المتدربين/.test(x)).map((x) => { const h = x.split(":")[0].trim(); return h.split(/\s+/).length >= 3 ? h : x; })).forEach((h) => { const w = wordsOf(h), tp = topicOf(h); if (!out.some((o) => (tp && tp === o.tp) || overlap(o.w, w) >= 0.75)) out.push({ h, w, tp }); }); return out.map((o) => o.h); };
  /* المسؤول والموعد والوحدة من نص البند: اسم من ذُكر بلقبه (غير المدير)، وإلا اللجنة أو المنسق */
  const TTL = "(?:الأستاذ|الاستاذ|الأستاذة|الزميل|الزميلة|المهندس|المهندسة|م\\.|أ\\.|الدكتور|د\\.)", NM = "[\\u0621-\\u064A]+";
  const PERSON = new RegExp("(?:" + TTL + "\\s*)+(" + NM + "\\s+(?:أبو|ابو|عبد|بن|أم)\\s+" + NM + "|" + NM + "\\s+" + NM + ")", "g");
  function ownerOf(text) {
    const names = []; let m; PERSON.lastIndex = 0;
    while ((m = PERSON.exec(String(text || "")))) if (!/عصام|أبو خليل|جربوع/.test(m[1])) names.push(m[1]);
    if (names.length) return names[names.length - 1];
    return /تجهيز|تعبئة/.test(text) ? "طاقم المشروع" : /استلام|فحص|توريد|مورد|حقيب|شنط/.test(text) ? "لجنة الاستلام" : "منسق المشروع";
  }
  const whenOf = (text, wk) => (/الإشراف|الاشراف|سير العملية|انتظام العملية|سير وانتظام/.test(text) ? (wk || "طوال الأسبوع") : /التقرير.*اليومي|التقارير الإدارية/.test(text) ? "كل يوم" : "هذا الأسبوع");
  const unitOf = (text) => (/رابط/.test(text) ? "رابط" : /بطاقة/.test(text) ? "بطاقة" : /المسارات|مسارات/.test(text) ? (trackNames().length || 5) + " مسارات" : "");
  const splitDash = (v) => (" " + String(v || "")).split(/\s+[-–]\s+(?=\S)|\n+/).map((x) => clean1(x.replace(/^\s*[-–•*]+\s*/, ""))).filter(Boolean);
  /* ما صحّحتَه واعتمدتَه سابقاً يغلب التخمين: المسؤول والموعد من أقرب بند مشابه في التقارير الأسبوعية المعتمدة (الأحدث أولاً) */
  function learned(text) {
    const w = wordsOf(text); if (w.size < 3) return {};
    let best = 0, out = {};
    Object.values(ARCH()).filter((e) => /-F02$/.test(e.id) && isApproved(e.d)).sort((a, b) => b.date.localeCompare(a.date)).forEach((e) => {
      (e.id === "AR-F02" ? tblOf(e, "t1").map((r) => [r[1], r[2], r[3]]) : tblOf(e, "t2").map((r) => [r[1], r[3], r[4]])).forEach(([work, who, when]) => {
        const v = wordsOf(work), s = v.size < 3 || !clean1(who) ? 0 : overlap(w, v);
        if (s >= 0.7 && s > best) { best = s; out = { who: clean1(who), when: /\d/.test(when || "") ? "" : clean1(when) }; }
      });
    });
    return out;
  }
  /* أولويات «الأسبوع القادم» في آخر تقرير إداري أسبوعي قبل هذا التاريخ */
  const prevPriorities = (before) => { const p = Object.values(ARCH()).filter((e) => e.id === "AR-F02" && e.date < before).sort((a, b) => b.date.localeCompare(a.date))[0]; return p ? splitDash((((p.d || {}).fields || {})["2:أولويات الأسبوع القادم"]) || "") : []; };
  const uniqTopics = (arr) => arr.filter((x, i) => !arr.slice(0, i).some((y) => overlap(wordsOf(x), wordsOf(y)) >= 0.6));
  const planRow = (x) => { const L = learned(x); return ["", x, unitOf(x), L.who || ownerOf(x), L.when || whenOf(x, "طوال أيام الأسبوع")]; };
  const pctCol = (rows) => rows.forEach((r) => { const tg = numOf(r[3]), ac = numOf(r[4]); if (tg > 0 && ac != null && !clean1(r[5])) r[5] = Math.round((ac / tg) * 100) + "%"; });
  /* ملاحظات الأنشطة: «الغياب: ن بسبب كذا» يُختصر إلى السبب مرة واحدة، وغيرها بند لكل نشاط */
  function notesDigest(acts) {
    const reasons = [], other = [];
    acts.forEach((a) => {
      const own = [];
      a.txt.map((x) => noDate(x.replace(/^\[[^\]]*\]\s*/, ""))).forEach((x) => {
        const m = x.match(/^الغياب\s*:?\s*\d+\s*(?:بسبب\s*)?(.*)$/);
        if (m) { const r = clean1(m[1]); if (r && !reasons.some((o) => (themeOf(o) && themeOf(o) === themeOf(r)) || overlap(wordsOf(o), wordsOf(r)) >= 0.6)) reasons.push(r); }
        else if (!/^[\d\s.]*$/.test(x)) own.push(x);
      });
      if (own.length) other.push(a.name + ": " + digest(own).join("؛ "));
    });
    return bullets((reasons.length ? ["أسباب غياب المتدربين خلال الفترة: " + reasons.join("، ")] : []).concat(other));
  }
  const FROM_RANGE = {
    "AR-F02": {
      srcs: ["AR-F01"], label: "التقارير الإدارية اليومية", title: "التقارير اليومية المؤرشفة", hint: "البنود والإنجازات والمعيقات وأولويات القادم وملخص الدوام",
      fill(es) {
        const items = adminItems(es), tables = {}, fields = {};
        tables.t1 = items.map((i) => { const L = learned(i.work); return ["", i.work, L.who || ownerOf(i.work + " " + i.action), L.when || whenOf(i.work), i.status, i.follow || (isDone(i.status) ? "" : "متابعة الإنجاز")]; });
        const day = (key) => es.map((e) => (((e.d || {}).fields || {})[key]) || "");
        fields["2:المعيقات والقرارات المطلوبة"] = bullets(digest(day("2:المعيقات / المستجدات")).concat(digest(day("2:طلبات الدعم والقرارات")).map((x) => "طلب/قرار: " + x)));
        const lastPri = [...es].reverse().map((e) => fldOf(e, "2:أولويات اليوم التالي")).find(Boolean);
        /* أولوية الأسبوع السابق التي ظهر بندها ولم يُنجز تُرحَّل */
        const carry = arguments[3] ? prevPriorities(arguments[3]).filter((p) => { const m = items.find((i) => overlap(wordsOf(p), wordsOf(i.work)) >= 0.6); return m && !isDone(m.status); }) : [];
        fields["2:أولويات الأسبوع القادم"] = bullets(uniqTopics((lastPri ? splitDash(lastPri) : dedupLines(items.map((i) => i.follow))).concat(carry)));
        const by = (re) => bullets(headlines([bullets(items.filter((i) => re.test(i.work + " " + i.action)).map((i) => i.work))]));   // عنوان البند فقط؛ تفصيله في جدول المتابعة
        fields["0:المراسلات والاجتماعات"] = by(/اجتماع|مراسل|مخاطب|زيارة|لقاء|معرض|تنسيق|اتصال/);
        fields["0:المشتريات واللوجستيات"] = by(/شراء|مشتري|توريد|مواد|لوجست|أقمشة|نقل|استلام/);
        fields["0:السلامة والمرافق"] = by(/سلامة|وقاية|صيانة|مرفق|نظافة|كهرباء|مولد|حريق|السحايا|تدابير/);
        const att = staffDaily(es, arguments[3], arguments[4]), nums = att.filter((a) => numOf(a.r[1]) != null);
        if (nums.length) {
          const avg = (i) => { const v = nums.map((a) => numOf(a.r[i])).filter((x) => x != null); return v.length ? v.reduce((p, c) => p + c, 0) / v.length : null; };
          const sum = (i) => nums.map((a) => numOf(a.r[i])).filter((x) => x != null).reduce((p, c) => p + c, 0);
          const parts = [];
          if (nums.length) parts.push("خلال " + nums.length + " يوم عمل: متوسط الحضور " + rnd(avg(1)) + (avg(0) != null ? " من " + rnd(avg(0)) : "") + "، مجموع الغياب " + rnd(sum(2)) + "، مجموع الإجازات " + rnd(sum(3)) + (lateIn(arguments[3], arguments[4]) ? "، مجموع التأخير " + lateIn(arguments[3], arguments[4]) : "") + ".");
          fields["0:الموارد البشرية والدوام"] = parts.join("\n");
        }
        return { tables, fields, n: items.length, days: es.length };
      }
    },
    "PR-F02": {
      srcs: ["PR-F01", "AR-F01"], label: "تقارير الإنجاز اليومية (وإلا الإدارية اليومية)", title: "التقارير اليومية المؤرشفة", hint: "البنود ومجاميع المستهدف والمنجز وأعداد المستفيدين ومستهدفات الغد",
      fill(es, srcId) {
        const tables = {}, fields = {};
        if (srcId === "PR-F01") {
          const acts = new Map(); let people = { "أفراد": [0, 0, false], "أسر": [0, 0, false] };
          /* المسار الواحد باسم واحد ولو كُتب مختصراً في يوم («التجميل النسائي» = «التجميل النسائي - كوافير») */
          const trackOf = (nm) => { const m = nm.match(/^تدريب (?:مسار )?(.+)$/); if (!m) return ""; const k = tkey(m[1]); return trackNames().find((x) => { const y = tkey(x); return y === k || y.startsWith(k) || k.startsWith(y); }) || ""; };
          /* صفوف الحالة (الاستبيانات والتعهدات والتوقيع وسير التدريب): مستهدفها ثابت ومنجزها تراكمي، فتؤخذ من آخر يوم لا مجموع الأيام */
          const STATE = /^\s*متابعة\s+(تعبئة|التوقيع|سير)/;
          es.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((e) => {
            tblOf(e, "t1").filter((r) => clean1(r[1])).forEach((r) => {
              const nm = clean1(r[1]), sm = nm.match(STATE), trk = sm ? "" : trackOf(nm), k = sm ? "حالة:" + sm[1] : trk ? "مسار:" + trk : nm, a = acts.get(k) || { name: nm, unit: "", tg: null, ac: null, max: null, byG: [null, null], txt: [], state: !!sm };
              if (sm && /تعبئة|التوقيع/.test(sm[1])) return;   // الاستبيانات والتوقيع متابعة يومية لا إنجاز أسبوعي
              if (trk && nm.length > a.name.length) a.name = nm;
              if (!a.unit && clean1(r[2])) a.unit = clean1(r[2]);
              const tg = numOf(r[3]), ac = numOf(r[4]);
              if (a.state) { a.name = nm; if (clean1(r[2])) a.unit = clean1(r[2]); if (tg != null) a.tg = tg; if (ac != null) a.ac = ac; a.txt = clean1(r[5]) ? ["[" + e.date + "] " + clean1(r[5])] : []; }
              else { if (tg != null) a.tg = (a.tg || 0) + tg; if (ac != null) { a.ac = (a.ac || 0) + ac; a.max = Math.max(a.max || 0, ac); const g = groupOn(e.date).i ? 1 : 0; a.byG[g] = Math.max(a.byG[g] || 0, ac); } if (clean1(r[5])) a.txt.push("[" + e.date + "] " + clean1(r[5])); }
              acts.set(k, a);
            });
            tblOf(e, "t2").forEach((r) => { const p = people[clean1(r[0])]; if (!p) return; const tg = numOf(r[1]), ac = numOf(r[2]); if (tg != null) { p[0] += tg; p[2] = true; } if (ac != null) { p[1] += ac; p[2] = true; } });
          });
          /* مسار التدريب: مستهدف المسار الواحد (لا مجموع الأيام)، والفعلي للمجموعتين معاً: أعلى حضور لكل مجموعة في يومها؛ ويصحّحه «طلاب موزعون» من المركز عند الجلب */
          const per = Math.round(num0(HDR().targetSurveys) / Math.max(1, trackNames().length));
          tables.t1 = [...acts.values()].map((a) => { const tr = /^تدريب مسار/.test(a.name) && /متدرب/.test(a.unit); return ["", a.name, a.unit, tr && per ? String(per) : a.tg == null ? "" : String(a.tg), a.ac == null ? "" : String(tr && a.max != null ? (a.byG[0] || 0) + (a.byG[1] || 0) : a.ac), "", ""]; });
          pctCol(tables.t1);
          const day = (key) => es.map((e) => (((e.d || {}).fields || {})[key]) || "");
          const res = headlines(day("2:أبرز الإنجازات")).map((x) => "- " + x);
          fields["1:النتائج والمستفيدون والمناطق"] = res.join("\n");
          /* المعيقات في «الانحرافات» وما بعد «طلبات الدعم والقرارات» في «التصحيح والدعم» (الأحدث يغلب، بلا تواريخ ولا أعداد يوم واحد) */
          const obs = [], reqs = [], sp = (v) => splitDash(v).join("\n");
          day("2:المعيقات والإجراء المتخذ").forEach((v) => { const p = String(v || "").split(/طلبات الدعم والقرارات\s*:?/); obs.push(sp(p[0])); reqs.push(sp(p.slice(1).join("\n"))); });
          fields["1:الانحرافات وأسباب التأخير"] = bullets(digest(obs));
          fields["1:التصحيح والدعم المطلوب"] = bullets(digest(reqs, true));
          const lastRaw = [...es].reverse().map((e) => (((e.d || {}).fields || {})["2:مستهدفات اليوم التالي"]) || "").find((x) => clean1(x));
          if (lastRaw) tables.t2 = splitDash(lastRaw).map(planRow);
          return { tables, fields, n: acts.size, days: es.length };
        }
        const items = adminItems(es);
        tables.t1 = items.map((i) => ["", i.work, "", "", "", "", ""]);
        fields["1:النتائج والمستفيدون والمناطق"] = items.filter((i) => isDone(i.status)).map((i) => "- " + i.work + (i.action ? " — " + i.action : "")).join("\n");
        fields["1:الانحرافات وأسباب التأخير"] = items.filter((i) => i.status && !isDone(i.status)).map((i) => "- " + i.work + ": " + i.status).join("\n");
        const day = (key) => es.map((e) => (((e.d || {}).fields || {})[key]) || "");
        fields["1:التصحيح والدعم المطلوب"] = bullets(digest(day("2:المعيقات / المستجدات")).concat(digest(day("2:طلبات الدعم والقرارات"))));
        const lastPri = [...es].reverse().map((e) => fldOf(e, "2:أولويات اليوم التالي")).find(Boolean);
        if (lastPri) tables.t2 = splitDash(lastPri).map(planRow);
        return { tables, fields, n: items.length, days: es.length };
      }
    },
    /* الشهري الإداري: من الأسبوعيات الإدارية (وإلا من اليوميات)، والأعداد محسوبة من بنودها */
    "AR-F03": {
      srcs: ["AR-F02", "AR-F01"], label: "التقارير الإدارية الأسبوعية (وإلا اليومية)", title: "التقارير الأسبوعية المؤرشفة",
      hint: "مؤشرات الأداء (أعداد محسوبة من البنود) والمراجعة الإدارية والقرارات والأولويات",
      fill(es, srcId, byId, from, to) {
        const weeks = srcId === "AR-F02" ? es : (() => { const p = FROM_RANGE["AR-F02"].fill(es); return [{ id: "AR-F02", date: es[0].date, d: { tables: p.tables, fields: p.fields } }]; })();
        const items = new Map();
        weeks.forEach((w) => tblOf(w, "t1").filter((r) => clean1(r[1])).forEach((r) => items.set(clean1(r[1]), { work: clean1(r[1]), status: clean1(r[4]) })));
        const list = [...items.values()], doneN = list.filter((i) => isDone(i.status)).length, cnt = (re) => list.filter((i) => re.test(i.work)).length;
        const dEs = (byId && byId["AR-F01"]) || (srcId === "AR-F01" ? es : []), dItems = adminItems(dEs), dDone = dItems.filter((i) => isDone(i.status)).length;
        const abs = staffDaily(dEs, from, to).map((a) => (numOf(a.r[0]) != null ? numOf(a.r[2]) || 0 : numOf(a.r[2]))).filter((x) => x != null), absSum = abs.reduce((p, c) => p + c, 0);
        const fx = (a, b, c, n) => [a, b == null ? "" : String(b), c == null ? "" : String(c), n || ""];
                const tables = { t1: [
          dItems.length ? fx("المعاملات المنجزة \"تدريب\"", dItems.length, dDone, "") : fx("المعاملات المنجزة \"تدريب\"", list.length || null, list.length ? doneN : null, ""),
          fx("التكليفات المنفذة", list.length || null, list.length ? doneN : null, ""),
          fx("الاجتماعات / الزيارات", null, list.length ? cnt(/اجتماع|زيارة|لقاء|معرض/) : null, ""),
          fx("طلبات الشراء المعالجة", null, list.length ? cnt(/شراء|مشتري|توريد/) : null, ""),
          fx("حالات الغياب", null, abs.length ? absSum : null, ""),
          fx("التأخير", null, lateIn(from, to), "")
        ] };
        const wlD = (key) => weeks.flatMap((w) => String((((w.d || {}).fields || {})[key]) || "").split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => (/^-\s*\[/.test(l) ? l : "- [" + w.date + "] " + l.replace(/^[-–•*]\s*/, ""))));
        /* بقية الحقول ملخّصة: الموضوع المتكرر عبر الأسابيع بند واحد بلا تواريخ، والطلبات/القرارات تُلخَّص على حدة */
        const wl = (key) => { const raw = weeks.map((w) => String((((w.d || {}).fields || {})[key]) || "").split(/\n+/).map((l) => l.replace(/^\s*-?\s*\[[^\]]*\]\s*/, "")).join("\n")), isReq = (l) => /^\s*[-–•*]?\s*طلب\s*\/\s*قرار/.test(l), pick = (f) => raw.map((v) => v.split(/\n+/).filter(f).join("\n")); return digest(pick((l) => !isReq(l))).concat(digest(pick(isReq))).map((x) => "- " + x); };
        const fields = {};
        const plans = String(HDR().plansAR03 || "").split(/\n+/).map((x) => x.trim());   // «المخطط» ثابت شهرياً من البيانات الثابتة (الفعلي من الأسبوعيات)
        tables.t1.forEach((r, i) => { if (plans[i]) r[1] = plans[i]; });
        fields["1:شؤون الموظفين والالتزام"] = wlD("0:الموارد البشرية والدوام").join("\n");
        fields["1:الموارد والمرافق والإمدادات"] = wl("0:المشتريات واللوجستيات").concat(wl("0:السلامة والمرافق")).join("\n");
        fields["1:المراسلات والتنسيق"] = wl("0:المراسلات والاجتماعات").join("\n");
        const bl = wl("2:المعيقات والقرارات المطلوبة");
        fields["1:المخاطر والملاحظات الرقابية"] = bl.filter((l) => !/قرار|طلب/.test(l)).join("\n");
        fields["2:القرارات المطلوبة"] = bl.filter((l) => /قرار|طلب/.test(l)).join("\n");
        const lastPri = [...weeks].reverse().map((w) => clean1((((w.d || {}).fields || {})["2:أولويات الأسبوع القادم"]) || "")).find(Boolean);
        fields["2:الأولويات والإجراءات التصحيحية"] = lastPri || "";
        return { tables, fields, n: list.length, days: weeks.length };
      }
    },
    /* الشهري للإنجاز: من الأسبوعيات (وإلا من يوميات الإنجاز) */
    "PR-F03": {
      srcs: ["AR-F03", "PR-F02", "PR-F01"], label: "التقرير الإداري الشهري لنفس الشهر (وإلا تقارير الإنجاز الأسبوعية)", title: "التقرير الإداري الشهري لنفس الشهر",
      hint: "مجاميع المستهدف والفعلي والتراكمي والمستفيدين والانحرافات والأولويات",
      fill(es, srcId) {
        if (srcId === "AR-F03") return fromMonthlyAdmin(es[es.length - 1]);
        const weeks = srcId === "PR-F02" ? es : (() => { const p = FROM_RANGE["PR-F02"].fill(es, "PR-F01"); return [{ id: "PR-F02", date: es[0].date, d: { tables: p.tables, fields: p.fields } }]; })();
        const acts = new Map();
        weeks.forEach((w) => tblOf(w, "t1").filter((r) => clean1(r[1])).forEach((r) => {
          const k = clean1(r[1]), a = acts.get(k) || { name: k, unit: "", tg: null, ac: null, cum: null };
          if (/^\s*متابعة\s+(تعبئة|التوقيع)/.test(k)) return;   // متابعة يومية لا إنجاز
          if (!a.unit && clean1(r[2])) a.unit = clean1(r[2]);
          const tg = numOf(r[3]), ac = numOf(r[4]), cu = numOf(r[6]);
          if (/^تدريب مسار/.test(k)) { if (tg != null) a.tg = tg; if (ac != null) a.ac = ac; }   // عدد المتدربين في المسار: آخر أسبوع لا مجموع الأسابيع
          else { if (tg != null) a.tg = (a.tg || 0) + tg; if (ac != null) a.ac = (a.ac || 0) + ac; }
          if (cu != null) a.cum = cu;
          acts.set(k, a);
        }));
        const s = (v) => (v == null ? "" : String(v));
        const tables = { t1: [...acts.values()].map((a) => ["", a.name + (a.unit ? " / " + a.unit : ""), s(a.tg), s(a.ac), s(a.cum), "", ""]) };
        const wlD = (key) => weeks.flatMap((w) => String((((w.d || {}).fields || {})[key]) || "").split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => (/^-\s*\[/.test(l) ? l : "- [" + w.date + "] " + l.replace(/^[-–•*]\s*/, ""))));
        /* بقية الحقول ملخّصة: الموضوع المتكرر عبر الأسابيع بند واحد بلا تواريخ، والطلبات/القرارات تُلخَّص على حدة */
        const wl = (key) => { const raw = weeks.map((w) => String((((w.d || {}).fields || {})[key]) || "").split(/\n+/).map((l) => l.replace(/^\s*-?\s*\[[^\]]*\]\s*/, "")).filter((l) => !App.admPlus.isOffLine(l)).join("\n")), isReq = (l) => /^\s*[-–•*]?\s*طلب\s*\/\s*قرار/.test(l), pick = (f) => raw.map((v) => v.split(/\n+/).filter(f).join("\n")); return digest(pick((l) => !isReq(l))).concat(digest(pick(isReq))).map((x) => "- " + x); };
        const fields = {};
        const sumRe = (re) => weeks.map((w) => { const m = String((((w.d || {}).fields || {})["1:النتائج والمستفيدون والمناطق"]) || "").match(re); return m ? Number(m[1]) : null; }).filter((x) => x != null);
        const ind = sumRe(/أفراد: الفعلي (\d+)/), fam = sumRe(/أسر: الفعلي (\d+)/), add = (a) => a.reduce((p, c) => p + c, 0);
        const ben = [];
        if (ind.length) ben.push("أفراد: " + add(ind)); if (fam.length) ben.push("أسر: " + add(fam));
        if (ben.length) fields["1:المستفيدون الفريدون / الأسر"] = "مجموع الأسابيع — " + ben.join("، ") + " (قد يتكرر المستفيد بين الأسابيع؛ الفريدون يُحصون من الكشوف)";
        fields["2:الانحرافات والمخاطر"] = wl("1:الانحرافات وأسباب التأخير").join("\n");
        fields["2:الإجراءات التصحيحية"] = wl("1:التصحيح والدعم المطلوب").join("\n");
        const lastT2 = [...weeks].reverse().map((w) => tblOf(w, "t2").filter((r) => clean1(r[1])).map((r) => "- " + clean1(r[1]))).find((x) => x.length);
        fields["2:أولويات الشهر القادم"] = lastT2 ? lastT2.join("\n") : "";
        return { tables, fields, n: acts.size, days: weeks.length };
      }
    }
  };
  const SRC_NAME = { "AR-F03": "إداري شهري", "AR-F01": "يومية إدارية", "PR-F01": "يومية إنجاز", "AR-F02": "أسبوعية إدارية", "PR-F02": "أسبوعية إنجاز" };
  /* تقرير الإنجاز الشهري من التقرير الإداري الشهري للشهر نفسه، على نمط تقرير نوفمبر المعتمد: أربعة مؤشرات بتراكميها، وفقرات المستفيدين والمناطق والجودة والتحقق، ثم المخاطر والإجراءات والأولويات.
     أعداد المراحل السابقة وخريجوها والمستهدف الكلي ثوابت تُعدَّل من «البيانات الثابتة»؛ وصفّا الحقائب والحزم يُرحَّلان من تقرير الشهر السابق */
  const ORD = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة"];
  function fromMonthlyAdmin(e) {
    const x = (e && e.d) || {}, f = x.fields || {}, S = App.admStat, st = x.stat, c = st ? S.calc(st) : null, has = !!(c && c.T), H = HDR();
    const val = (v) => String(v == null ? "" : v).trim(), n = (v) => S.nz(v), t1 = (x.tables || {}).t1 || [];
    const prev = String(H.prPhases || "").split(/\n+/).map(n).filter(Boolean), cur = has ? c.T : 0, cum = prev.reduce((p, v) => p + v, 0) + cur, total = n(H.prTotal), grads = n(H.prGrads), phase = (st && st.phase) || ORD[prev.length] || "الحالية";
    const pct = (a1, b1) => (b1 ? (a1 / b1 === 1 || a1 === 0 ? Math.round((a1 / b1) * 100) + "%" : ((a1 / b1) * 100).toFixed(1) + "%") : "");
    const plan = n((st && st.plan) || H.targetSurveys), before = Object.values(ARCH()).filter((a1) => a1.id === "PR-F03" && a1.date < e.date).sort((a1, b1) => b1.date.localeCompare(a1.date))[0];
    const carry = (re, name, def) => { const r = before && (((before.d || {}).tables || {}).t1 || []).find((y) => re.test(String(y[1] || ""))); return r ? ["", String(r[1]), r[2], r[3], r[4], r[5], r[6]] : ["", name].concat(def); };
    const rows = [
      ["", "المتدربون الملتحقون بالتدريب (متدرب/ة)", String(plan || ""), has ? String(cur) : "", has ? String(cum) : "", String(total || ""), has ? pct(cum, total) : ""],
      ["", "خريجو المراحل المكتملة (خريج)", "0", "0", String(grads), String(total || ""), pct(grads, total)],
      carry(/الحقائب/, "المسارات المهنية المزوّدة بالحقائب التدريبية (مسار)", ["4", "4", "4", "4", "100%"]),
      carry(/الحزم/, "الحزم الرقمية المشتراة للمسارات الرقمية (حزمة)", ["2", "0", "0", "2", "0%"])
    ];
    const fields = {};
    if (has) {
      const find = (dist, re) => dist.rows.find((r) => re.test(r.name)) || { n: 0, pct: "0.0%" };
      const dis = find(c.health, /إعاقة/), noInc = find(c.income, /معدوم/), div = find(c.marital, /مطلق/), wid = find(c.marital, /أرمل/);
      const phases = prev.map((v, i) => v + " المرحلة " + ORD[i]).concat([cur + " المرحلة " + phase]);
      fields["1:المستفيدون الفريدون / الأسر"] = [
        "- " + cur + " مستفيداً ومستفيدة فريدين في المرحلة " + phase + " (" + c.F + " إناث بنسبة " + S.pc(c.F, cur) + "، و" + c.M + " ذكور بنسبة " + S.pc(c.M, cur) + ").",
        "- منهم " + dis.n + " من ذوي الإعاقة (" + dis.pct + ")، و" + noInc.n + " معدومو الدخل (" + noInc.pct + ")، والمطلقات (" + div.pct + ") والأرامل (" + wid.pct + ").",
        "- العدد التراكمي منذ بداية المشروع " + cum + " مستفيداً (" + phases.join("، ") + ")."].join("\n");
      const reg = c.region.rows.filter((r) => r.n), trs = c.tr.slice().sort((a1, b1) => b1.t - a1.t), spread = trs.length ? trs[0].t - trs[trs.length - 1].t : 0;
      fields["1:المناطق والتغطية والفجوات"] = [
        reg.length ? "- التوزيع الجغرافي: " + reg.map((r) => r.name + " " + r.n + " مستفيداً (" + r.pct + ")").join("، و") + "." : "",
        "- التوزيع على المسارات " + (spread <= 6 ? "متوازن" : "متفاوت") + ": " + trs.map((r) => r.name.replace(/^مسار\s+/, "") + " " + r.t).join("، ") + "."].filter(Boolean).join("\n");
    }
    const lines = (v) => val(v).split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => "- " + l.replace(/^[-–•*]\s*/, ""));
    const quality = (has && plan ? ["- " + (cur > plan ? "تجاوز" : cur < plan ? "بلغ" : "طابق") + " عدد الحاضرين المخطط للمرحلة " + phase + " بنسبة " + Math.round((cur / plan) * 100) + "% (" + cur + " من " + plan + ")."] : []).concat(lines(f["1:الموارد والمرافق والإمدادات"]), lines(f["1:المراسلات والتنسيق"]));
    fields["1:جودة التنفيذ وآراء المستفيدين"] = quality.join("\n");
    fields["1:مصادر التحقق والمرفقات"] = ["- كشوفات الحضور اليومية" + (st && st.from && st.to ? " وتقرير تحليل حضور المستفيدين (" + S.periodLine(st, c).replace(/\s*\(\d+ يوماً\)$/, "") + ")" : "") + ".", "- محاضر فحص واستلام الحقائب التدريبية.", "- محاضر الاجتماعات.", "- استبيانات التقييم القبلي، وتعهدات الالتزام بالتدريب، وكشوفات الموافقة على التصوير.", "- الصور التوثيقية للأنشطة، والتقرير الإداري الشهري (KSACH-AR-F03)."].join("\n");
    const notes = t1.map((r) => (val(r[3]) && !/^\+/.test(val(r[3])) && /شراء|الغياب|التأخير/.test(val(r[0])) ? val(r[3]) : "")).filter(Boolean);
    fields["2:الانحرافات والمخاطر"] = lines(f["1:المخاطر والملاحظات الرقابية"]).concat(notes.flatMap(lines)).join("\n");
    fields["2:الإجراءات التصحيحية"] = lines(f["2:القرارات المطلوبة"]).join("\n");
    fields["2:أولويات الشهر القادم"] = lines(f["2:الأولويات والإجراءات التصحيحية"]).join("\n");
    const extra = "التقرير الإداري الشهري للشهر نفسه (المصدر): " + JSON.stringify({ مؤشرات: t1, الحقول: f }).slice(0, 5000) + "\nالمطلوب نمط تقرير الإنجاز المعتمد: كل حقل نقاط تبدأ بشرطة وتنتهي بنقطة. أبقِ أرقام الجدول والمستفيدين كما هي ولا تُعد جدولاً. «المناطق والتغطية والفجوات»: أبقِ سطري التوزيع وأضف سطراً يبدأ بـ«الفجوات:» من واقع المخاطر. «جودة التنفيذ»: أنجز ما تم فعلاً من أنشطة المصدر. «الانحرافات والمخاطر» ثم «الإجراءات التصحيحية» ثم «أولويات الشهر القادم» من المصدر، بلا تكرار بينها.";
    return { tables: { t1: rows }, fields, n: rows.length, days: 1, extra };
  }
  /* تجميع بيانات الفترة من الأرشيف (تُستعمل في «خذ البيانات» وفي دمجها مع ملاحظات المعدّ عند التوليد) */
  function rangeData(t, force) {
    const m = FROM_RANGE[t.id]; if (!m) return null;
    const [from, to] = force || [($("ar-rg-from") || {}).value || dgRange(t)[0], ($("ar-rg-to") || {}).value || dgRange(t)[1]];
    const all = Object.values(ARCH()), pick = (id) => all.filter((e) => e.id === id && e.date >= from && e.date <= to && !skipOff(e)).sort((a, b) => a.date.localeCompare(b.date));
    const byId = {}; m.srcs.forEach((id) => { byId[id] = pick(id); });
    const srcId = m.srcs.find((id) => byId[id].length) || "", es = srcId ? byId[srcId] : [];
    return { m, from, to, es, srcId, out: es.length ? m.fill(es, srcId, byId, from, to) : null };
  }
  const mergeOn = (t) => !!FROM_RANGE[t.id] && d.mergeBase !== false;
  function baseOf(t) { if (!mergeOn(t)) return null; const r = rangeData(t); return r && r.out && (r.out.n || Object.values(r.out.fields).some(Boolean)) ? r : null; }
  const mergeNote = (base) => (base ? " (دُمجت بيانات " + base.out.days + " تقرير مؤرشف مع ملاحظاتك في تقرير واحد)" : "");
  /* أرقام المسارات في الأسبوعي من صفحة «المجموعات التدريبية» في المركز (بضغطة المستخدم): الفعلي = «طلاب موزعون» لكل مسار في أحدث مرحلة، والمستهدف 250 ÷ عدد المسارات */
  const tkey = (x) => nrm(x).replace(/^(تدريب )?مسار /, "").replace(/كوفير/g, "كوافير");
  /* أرقام المركز لزوج الأسبوع أو الشهر بعد إنشائه (بضغطة المستخدم): الأسبوعي من المجموعات، والشهري من إحصائيات المسارات */
  async function periodGather(kind, at) {
    const cc = App.centerCmd, id = kind === "week" ? "PR-F02" : "AR-F03", e = ARCH()[id + "|" + at];
    if (!e) return { ok: false, text: "" };
    if (!cc || !cc.autoGather) return { ok: false, text: "جلب المركز غير متاح في هذه النسخة." };
    if (fillBusy) return { ok: false, text: "جلب آخر جارٍ من نظام المركز، فلم تُحدَّث أرقامه هنا." };
    fillBusy = true;
    try {
      if (kind === "week") {
        const out = { tables: { t1: JSON.parse(JSON.stringify(((e.d.tables || {}).t1) || [])) } }, text = await centerAttendance(TPLS.find((x) => x.id === id), "", "", out), ok = /^الفعلي من/.test(text);
        if (ok) withDoc(id, at, (doc) => { doc.tables.t1 = out.tables.t1; });
        return { ok, text: text || "لم يُجلب شيء من المركز." };
      }
      const [y, mo] = at.split("-").map(Number), to = iso(new Date(y, mo, 0, 12));
      await gatherWithProgress(cc, "trackstat", { from: at, to }, 1, "جلب إحصائيات المسارات من نظام المركز…", 10, 80);
      const r = cc.trackStatRange && cc.trackStatRange(at, to); if (!r) throw new Error("لم تصل أرقام إحصائيات المسارات");
      withDoc(id, at, () => { ensureStat(); Object.assign(d.stat, { from: at, to, tr: r.tr, health: r.health, marital: r.marital, income: r.income, region: r.region, txt: {}, fetchedAt: Date.now() }); });
      return { ok: true, text: "جُلبت أرقام التقرير الإحصائي من المركز." };
    } catch (x) { return { ok: false, text: "تعذّر جلب أرقام المركز (" + (x && x.message ? x.message : x) + ")." }; } finally { fillBusy = false; prog = null; paintProg(); }
  }
  async function centerAttendance(t, from, to, out) {
    const cc = App.centerCmd; if (t.id !== "PR-F02" || !cc || !cc.autoGather || !cc.groupCounts) return "";
    try {
      await gatherWithProgress(cc, "grpnow", {}, 1, "جلب توزيع الطلاب على المجموعات من نظام المركز…", 10, 80);
      const got = cc.groupCounts(); if (!got || !got.tr.length) return "لم تصل أرقام المجموعات من المركز؛ بقيت أرقام اليوميات.";
      const per = Math.round(num0(HDR().targetSurveys) / Math.max(1, trackNames().length));   // مستهدف المسار الواحد (250 ÷ 5 مسارات = 50)
      let hit = 0;
      got.tr.forEach(([name, n]) => {
        const row = (out.tables.t1 || []).find((r) => /^تدريب مسار/.test(r[1]) && tkey(r[1]) === tkey(name));
        if (!row) { (out.tables.t1 = out.tables.t1 || []).push(["", "تدريب مسار " + name, "متدرب/ة", per ? String(per) : "", String(n), "", ""]); return; }
        if (per) row[3] = String(per);
        row[4] = String(n); row[5] = ""; hit++;
      });
      pctCol(out.tables.t1);
      return "الفعلي من «طلاب موزعون» في صفحة المجموعات (" + got.stage + ") لـ " + got.tr.length + " مسار" + (hit < got.tr.length ? " (منها " + (got.tr.length - hit) + " بلا صف في اليوميات فأُضيف)" : "") + ".";
    } catch (e) { return "تعذّر جلب المجموعات من المركز (" + (e && e.message ? e.message : e) + ")؛ بقيت أرقام اليوميات."; }
  }
  async function fillFromRange() {
    const t = tpl(), m = FROM_RANGE[t.id]; if (!m) return;
    const r = rangeData(t), from = r.from, to = r.to, srcId = r.srcId, out = r.out;
    if (!out) { aiStatus("لا توجد تقارير مؤرشفة بين " + from + " و" + to + " (المصدر: " + m.label + "). اكتبها أولاً فتُحفظ تلقائياً في الأرشيف.", true); return; }
    if (!out.n && !Object.values(out.fields).some(Boolean)) { aiStatus("التقارير المؤرشفة في هذه الفترة لا تحوي ما يُنقل.", true); return; }
    const has = anyField(d.fields) || Object.keys(out.tables).some((id) => (d.tables[id] || []).some((r2) => r2.some((c, ci) => ci && String(c || "").trim())));
    if (has && !window.confirm("ستُستبدل نصوص الجداول والحقول المملوءة بما في التقارير المؤرشفة. متابعة؟")) return;
    const cn = await centerAttendance(t, from, to, out);
    const acts = App.activities ? App.activities.intoReport(t.id, from, to, out) : 0;   // الأنشطة والفعاليات الخارجية في الفترة
    App.admPlus.intoReport(t.id, from, to, out);   // المعيقات المسجّلة بمددها
    if (tpl().id !== t.id) { aiStatus("تغيّر النموذج أثناء الجلب؛ أعد الضغط على «خذ البيانات».", true); return; }
    Object.keys(out.tables).forEach((id) => { if (out.tables[id].length) d.tables[id] = out.tables[id]; });
    Object.keys(out.fields).forEach((k) => { if (out.fields[k]) d.fields[k] = out.fields[k]; });
    App.admLearn.applyRules(t.id, d); App.admLearn.snap(d); { const c0 = calc(t.id, dateOf(t, d.head)); if (c0) App.admDesk.keepBase(d, c0); }
    saveNow(); renderForm(); renderPreview();
    const unap = r.es.filter((e) => !isApproved(e.d)).length;
    aiStatus((cn ? cn + " " : "") + (acts ? "أُضيف " + acts + " نشاطاً خارجياً. " : "") + (unap ? "⚠️ منها " + unap + " غير معتمد. " : "") + "أُخذت بيانات " + out.days + " تقرير مؤرشف (" + SRC_NAME[srcId] + ") بين " + from + " و" + to + ": " + out.n + " بنداً. راجعها، وأكمل ما ليس فيها (المستهدفات الكلية والمسؤولين والمواعيد والقيم غير المنقولة)، أو اكتب ملاحظاتك واضغط «توليد التقرير» فتُدمج معها في تقرير واحد.");
  }
  const arcF = { id: "", from: "", to: "", q: "" };
  function arcSnippet(e) {
    const dd = entryDigest(e).split("\n").slice(1).join(" ").replace(/^- /, "");
    return dd.length > 110 ? dd.slice(0, 110) + "…" : dd;
  }
  /* الشهري يُعرف في الأرشيف بتاريخ إعداده (مفتاحه أول الشهر) */
  const shownDate = (e) => (/-F03$/.test(e.id) && iso10(((e.d || {}).head || {}).prep)) || e.date;
  function fillArchiveList() {
    const body = $("ar-arc-list"); if (!body) return;
    const A = ARCH(), q = arcF.q.trim();
    const all = Object.keys(A).map((k) => Object.assign({ key: k }, A[k]));
    const hit = all.filter((e) => (!arcF.from || shownDate(e) >= arcF.from) && (!arcF.to || shownDate(e) <= arcF.to) && (!q || JSON.stringify([e.d.notes, e.d.fields, e.d.tables]).includes(q)));
    const tabs = $("ar-arc-tabs");   // تبويب لكل نوع تقرير، وعدده بحسب التاريخ والبحث
    if (tabs) tabs.innerHTML = [["", "الكل"]].concat(TPLS.map((x) => [x.id, x.t.replace("للمشروع", "").replace(/^تقرير /, "").replace(/^التقرير /, "").trim()])).map(([id, label]) => {
      const n = id ? hit.filter((e) => e.id === id).length : hit.length;
      return '<button type="button" role="tab" class="ar-tab' + (n ? "" : " empty") + '" aria-selected="' + (arcF.id === id) + '" data-ar-act="arc-tab" data-id="' + id + '">' + esc(label) + " <b>" + n + "</b></button>";
    }).join("");
    const rows = hit.filter((e) => !arcF.id || e.id === arcF.id)
      .sort((a, b) => shownDate(b).localeCompare(shownDate(a)) || a.id.localeCompare(b.id));
    const cnt = $("ar-arc-count"); if (cnt) cnt.textContent = rows.length === all.length ? all.length + " تقرير" : rows.length + " من " + all.length;
    body.innerHTML = rows.length ? rows.slice(0, 300).map((e) => { const tt = TPLS.find((x) => x.id === e.id);
      return "<tr><td class=\"ar-n\">" + esc(["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][new Date(shownDate(e) + "T12:00:00").getDay()] || "") + "</td><td class=\"ar-n\">" + esc(shownDate(e)) + (/-F03$/.test(e.id) ? "<br><small>شهر " + +e.date.slice(5, 7) + "/" + e.date.slice(0, 4) + "</small>" : "") + "</td><td>" + esc(tt ? tt.t : e.id) + "</td><td class=\"ar-arc-sn\">" + esc(arcSnippet(e)) + "</td><td class=\"ar-arc-act\"><button type=\"button\" class=\"btn secondary small\" data-ar-act=\"arc-open\" data-k=\"" + esc(e.key) + "\">فتح</button> <button type=\"button\" class=\"btn secondary small\" data-ar-act=\"arc-word\" data-k=\"" + esc(e.key) + "\">Word</button> <button type=\"button\" class=\"btn secondary small\" data-ar-act=\"arc-pdf\" data-k=\"" + esc(e.key) + "\" title=\"استخراج PDF\">PDF</button> <button type=\"button\" class=\"conv-link\" data-ar-hist=\"" + esc(e.key) + "\" title=\"نسخ سابقة من هذا التقرير\">↺</button> <button type=\"button\" class=\"conv-link\" data-ar-act=\"arc-del\" data-k=\"" + esc(e.key) + "\" title=\"احذف من الأرشيف\">✕</button></td></tr>"; }).join("")
      : "<tr><td colspan=\"5\" class=\"cc-note\">" + (all.length ? "لا نتائج بهذه التصفية." : "لا تقارير مؤرشفة بعد: يُحفظ كل تقرير تكتب فيه تلقائياً بتاريخه.") + "</td></tr>";
  }
  function renderArchive() {
    const host = $("ar-archive"); if (!host) return;
    if (!$("ar-arc-list")) {
      host.innerHTML = "<div class=\"ar-arc-head\"><h3>🗂️ أرشيف التقارير</h3><button type=\"button\" class=\"conv-link\" data-ar-hist=\"\">↺ استرجاع تقرير محذوف</button><span id=\"ar-arc-count\" class=\"cc-note\"></span></div>"
        + "<p class=\"cc-note\">يُحفظ كل تقرير تكتب فيه تلقائياً بنموذجه وتاريخه ويظهر هنا على كل جهاز. افتحه في أي وقت لتعديله أو تصديره، أو استعن به في تقرير آخر من زر «📚 أضف ملخصها إلى الملاحظات».</p>"
        + "<div class=\"ar-tabs\" id=\"ar-arc-tabs\" role=\"tablist\"></div>"
        + "<div class=\"grid-fields\"><label class=\"field\"><span>من تاريخ</span><input type=\"date\" id=\"ar-arc-from\"></label><label class=\"field\"><span>إلى تاريخ</span><input type=\"date\" id=\"ar-arc-to\"></label><label class=\"field\"><span>بحث في النص</span><input id=\"ar-arc-q\" placeholder=\"كلمة من التقرير\"></label></div>"
        + "<div class=\"ar-grid-wrap\"><table class=\"ar-grid ar-arc\"><thead><tr><th>اليوم</th><th>التاريخ</th><th>النموذج</th><th>ملخص</th><th></th></tr></thead><tbody id=\"ar-arc-list\"></tbody></table></div>";
    }
    fillArchiveList();
    renderBoard();
  }

  /* ===== فحص الأرقام، والاعتماد، ورفع التقرير المصحَّح، ولوحة الحالة (الفحص والقراءة في adm-check.js) ===== */
  const isApproved = (x) => !!x && (x.approved === true || (!!x.applied && x.approved !== false));
  const warnings = () => (App.admCheck && d ? App.admCheck.check(tpl(), d) : []);
  function paintChecks() {
    const ab = $("ar-approve"); if (ab && d) { ab.textContent = isApproved(d) ? "✔ معتمد (إلغاء)" : "✔ اعتمد التقرير"; ab.classList.toggle("secondary", !isApproved(d)); }
    const el = $("ar-checks"); if (!el) return;
    const w = warnings(); el.hidden = !w.length;
    el.innerHTML = w.length ? "<b>⚠️ راجع قبل التصدير (" + w.length + ") — لا يُغيَّر شيء من عندنا:</b><ul>" + w.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "";
  }
  const okToExport = () => { const w = warnings(); return !w.length || window.confirm("في التقرير ما يحتاج انتباهك:\n\n• " + w.slice(0, 8).join("\n• ") + (w.length > 8 ? "\n… و" + (w.length - 8) + " غيرها" : "") + "\n\nهل تصدّره كما هو؟"); };
  function toggleApprove() {
    const t = tpl(), on = !isApproved(d);
    if (on && !hasContent(t, d)) { ui.toast("التقرير فارغ: لا يُعتمد"); return; }
    const w = on ? warnings() : [];
    if (w.length && !window.confirm("في التقرير ما يحتاج انتباهك:\n\n• " + w.slice(0, 8).join("\n• ") + "\n\nهل تعتمده كما هو؟")) return;
    if (on) oneStatus(t.id, d);
    const learnt = on ? App.admLearn.approved(t.id, dateOf(t, d.head), d) : 0;
    d.approved = on; saveNow(); archiveNow(); if (learnt && store.save) store.save(); paintChecks(); renderArchive();
    ui.toast(on ? "اعتُمد التقرير" + (learnt ? "، وتعلّم الموقع من " + learnt + " من تعديلاتك" : ": صار مرجعاً للأسلوب في التقارير القادمة") : "أُلغي الاعتماد");
  }
  /* رفع الإداري المصحَّح يُتبعه تقرير الإنجاز لنفس الفترة. اليومي والأسبوعي: النصوص فقط (أرقام الجدول من نظام المركز لا من الإداري).
     الشهري: يُبنى من الإداري الشهري كما هو أصلاً. المعتمد من الإنجاز لا يُمسّ إلا بموافقتك. */
  const PAIR = { "AR-F01": ["PR-F01", "أبرز الإنجازات والمعيقات ومستهدفات الغد؛ أرقام الجدول لا تتغيّر"], "AR-F02": ["PR-F02", "التصحيح والدعم المطلوب وأولويات الأسبوع القادم؛ أرقام الجدول لا تتغيّر"], "AR-F03": ["PR-F03", "جدوله وحقوله المبنية من الإداري الشهري"] };
  const textLines = (v) => String(v || "").split("\n").map((x) => x.trim()).filter(Boolean);
  function followPair(id, dt, src) {
    const pid = (PAIR[id] || [])[0]; if (!pid) return "";
    const pt = TPLS.find((x) => x.id === pid), key = pid + "|" + dateOf(pt, defaults(pt, dt).head), e = ARCH()[key];
    if (e && isApproved(e.d) && !window.confirm("«" + pt.t + "» لهذه الفترة معتمد. أعدّله ليطابق الإداري المصحَّح؟ (يُلغى اعتماده)")) return " ولم يتغيّر «" + pt.t + "» المعتمد.";
    if (pid === "PR-F01") {
      withDoc(pid, dt, (doc) => {
        const att = textLines(doc.fields["2:أبرز الإنجازات"]).find((x) => /حضور المتدربين/.test(x));   // سطر الحضور من المركز يبقى أولاً
        const out = FROM_ARC["PR-F01"].fill(src, null, dt, null);
        Object.keys(out.fields).forEach((k) => { if (out.fields[k]) doc.fields[k] = out.fields[k]; });
        if (att) doc.fields["2:أبرز الإنجازات"] = [att].concat(textLines(doc.fields["2:أبرز الإنجازات"]).filter((x) => x !== att)).join("\n");
      });
    } else if (pid === "PR-F02") {
      if (!e && !periodBuild(pid, dt).ok) return "";
      withDoc(pid, dt, (doc) => {
        const f = (src && src.fields) || {}, block = String(f["2:المعيقات والقرارات المطلوبة"] || "").trim();
        const pri = textLines(f["2:أولويات الأسبوع القادم"]).map((x) => x.replace(/^[-–•*]+/, "").trim()).filter(Boolean);
        if (block) doc.fields["1:التصحيح والدعم المطلوب"] = block;
        if (pri.length) doc.tables.t2 = pri.map((x) => ["", x, "", "", ""]);
      });
    } else if (!periodBuild(pid, dt).ok) return "";
    if (store.save) store.save();
    renderArchive();
    return (e ? " وعُدّل «" : " وأُنشئ «") + pt.t + "» تبعاً له.";
  }
  async function uploadCorrect(file) {
    try {
      const p = await App.admCheck.parseDocx(await file.arrayBuffer(), TPLS), t = TPLS.find((x) => x.id === p.id);
      const probe = { head: p.head }, dt = dateOf(t, p.head);
      if (!dt) throw new Error("لم أجد تاريخ التقرير في ترويسة الملف");
      const key = t.id + "|" + dt;
      archiveNow();
      const old = ARCH()[key];
      let ch = old ? App.admCheck.diff(t, old.d, p) : [];
      const w = App.admCheck.check(t, Object.assign({}, probe, p, { stat: null }));
      const msg = t.t + " — " + dt + "\n\n"
        + (old ? (ch.length ? "الفروق عن المحفوظ (" + ch.length + "):\n• " + ch.slice(0, 12).join("\n• ") + (ch.length > 12 ? "\n… و" + (ch.length - 12) + " غيرها" : "") : "لا فروق عن المحفوظ.") : "لا تقرير محفوظاً بهذا التاريخ: سيُضاف.")
        + (w.length ? "\n\nتنبيهات على الملف:\n• " + w.slice(0, 6).join("\n• ") : "")
        + "\n\nأحفظه كما في الملف وأعتمده؟" + (PAIR[t.id] ? "\n\nوبعدها يُعدَّل تقرير الإنجاز لنفس الفترة تلقائياً (" + PAIR[t.id][1] + ")." : "");
      if (!window.confirm(msg)) return false;
      if (old) App.admLearn.addLesson(t, dt, App.admLearn.uploaded(t, old.d, p));
      if (old) App.admLearn.note(t.id, dt, App.admLearn.changes(t, old.d.gen || old.d, p).length);
      if (curId !== t.id) load(t.id);
      curId = t.id;
      const base = old ? JSON.parse(JSON.stringify(old.d)) : defaults(t, dt);
      Object.assign(base.head, p.head); base.head.noAuto = false;
      base.fields = Object.assign(base.fields || {}, p.fields);
      base.tables = Object.assign(base.tables || {}, p.tables);
      if (p.stat) base.stat = Object.assign(App.admStat.ensure(base.stat || {}, trackNames(), ""), p.stat);
      if (t.id === "PR-F01") { const i = base.tables.t1.findIndex((r) => /^متابعة سير التدريب/.test(String(r[1] || ""))); base.fixedTop = i >= 0 ? i + 1 : base.fixedTop; base.surveyRows = base.tables.t1.some((r) => isSv(r)); }
      base.approved = true; base.applied = String(Date.now()); delete base._arch; delete base.gen;
      ARCH()[key] = { id: t.id, date: dt, savedAt: Date.now(), d: base };
      if (store.save) store.save();
      d = JSON.parse(JSON.stringify(base)); d._arch = key;   // المفتوح هو المرفوع، فلا تكتب فوقه المسودة السابقة
      openArchived(key);
      const also = followPair(t.id, dt, base), done = "حُفظ التقرير المصحَّح واعتُمد (" + dt + ")." + also;
      ui.toast(done); if (also) aiStatus(done);
      return true;
    } catch (e) { console.error(e); ui.toast("تعذّرت قراءة الملف: " + (e.message || e)); aiStatus("تعذّرت قراءة الملف: " + (e.message || e), true); return false; }
  }
  /* «غياب بعذر»: يُقسم غياب سطر الحضور كما في التقارير المعتمدة «(غياب 6، بعذر 3)» */
  function setExcused(doc, n) {
    const want = Math.max(0, parseInt(n, 10) || 0); doc.excused = want;
    Object.keys(doc.fields || {}).forEach((k) => {
      doc.fields[k] = String(doc.fields[k]).replace(/(حضور المتدربين في المسارات:\s*\d+\s*من\s*\d+\s*\()\s*غياب\s*(\d+)(?:\s*[،,]\s*بعذر\s*(\d+))?\s*\)/, (all, head, a, b) => {
        const total = +a + +(b || 0), e = Math.min(want, total);
        return head + "غياب " + (total - e) + (e ? "، بعذر " + e : "") + ")";
      });
    });
  }
  /* تقارير متأخرة (آخر أسبوعين): يوم عمل بلا تقرير أو مسودة، وأسبوع أو شهر انتهى دون تقريره */
  /* «اعتبره معتمداً»: تقرير يوم أو أسبوع لم يُعمل ولا يُراد عمله يُعدّ معتمداً ولو فارغاً فلا يظهر في المتأخرات */
  const waived = () => { const st = store.get(); return (st.reportWaive = st.reportWaive && typeof st.reportWaive === "object" ? st.reportWaive : {}); };
  function waive(id, date) { waived()[id + "|" + date] = new Date().toISOString().slice(0, 10); if (store.save) store.save(); }
  /* «يوم إجازة»: علامة العطلة نفسها في «دوام الموظفين»، فلا يُطلب تقرير ذلك اليوم ولا يُحتسب دوامه؛ والمسودة إن وُجدت تبقى */
  const markedOff = (dt) => !!(((App.staffAtt && App.staffAtt.get(dt)) || {}).holiday);
  const skipOff = (e) => /01$/.test(e.id) && markedOff(e.date) && !isApproved(e.d);   // مسودة يوم إجازة: لا تظهر في الحالة ولا تدخل الأسبوعي والشهري
  const offWhy = (dt) => ((App.staffAtt && App.staffAtt.get(dt)) || {}).why || "";
  const OFF_WHY = ["إجازة رسمية", "إجازة عيد", "أحوال جوية", "قرار إدارة المركز", "ظرف طارئ"];
  /* نافذة السبب: للتسجيل أو لتعديل سبب إجازة مسجَّلة */
  function askOff(dt, span) {
    const old = $("ar-offdlg"); if (old) old.remove();
    const g = document.createElement("dialog"), had = !span && markedOff(dt), day = (id, t) => '<label class="field"><span>' + t + '</span><input type="date" id="' + id + '" value="' + esc(dt) + '"></label>'; g.id = "ar-offdlg"; g.className = "ar-offdlg"; g.dir = "rtl";
    g.innerHTML = '<form method="dialog"><h3>🏖️ ' + (span ? "إجازة لفترة" : had ? "سبب إجازة " + esc(dt) : "تسجيل إجازة") + '</h3><div class="ar-off-span">' + day("ar-off-from", "من") + day("ar-off-to", "إلى") + '</div><label class="field"><span>سبب الإجازة (اختياري، ويظهر في التقرير الأسبوعي والشهري)</span><input id="ar-off-why" maxlength="120" autocomplete="off" value="' + esc(offWhy(dt)) + '" placeholder="اكتب السبب أو اختر"></label><div class="ar-chips">' + OFF_WHY.map((w) => '<button type="button" class="ar-st" data-why="' + w + '">' + w + "</button>").join("") + "</div>"
      + '<p class="cc-note" id="ar-off-n" role="status"></p><div class="btn-row"><button type="submit" class="btn" value="ok">' + (had ? "احفظ السبب" : "سجّل الإجازة") + "</button>" + (span ? '<button type="button" class="btn secondary" data-undo>ألغِ إجازات الفترة</button>' : "") + '<button type="button" class="btn secondary" data-x>رجوع</button></div></form>';
    document.body.appendChild(g); const inp = g.querySelector("#ar-off-why"), A = g.querySelector("#ar-off-from"), B = g.querySelector("#ar-off-to"), list = () => offDays(A.value, B.value);
    const say = () => { const l = list(), busy = l.filter((x) => { const r = App.staffAtt.get(x); return r && !r.holiday && Object.keys(r.marks || {}).length; }).length; g.querySelector("#ar-off-n").textContent = !l.length ? (A.value && B.value && A.value > B.value ? "تاريخ النهاية قبل البداية." : "لا أيام عمل في هذه الفترة (الجمعة والسبت إجازة أصلاً).") : (l.length > 1 ? "أيام العمل في الفترة: " + l.length + ". " : "") + (busy ? "سُجّل لموظفين غياب أو إجازة أو تأخير في " + (l.length > 1 ? "بعضها" : "هذا اليوم") + "، ولن يُحتسب ما دام إجازة." : ""); };
    g.addEventListener("click", (e) => { const w = e.target.closest("[data-why]"); if (w) { inp.value = w.dataset.why; return inp.focus(); } if (e.target.closest("[data-undo]")) { const l = list().filter(markedOff); if (!l.length) return App.ui.toast("لا إجازات مسجَّلة في هذه الفترة"); g.remove(); return setOff(l, false); } if (e.target.closest("[data-x]")) g.remove(); });
    g.addEventListener("change", (e) => { if (e.target === A && B.value < A.value) B.value = A.value; say(); });
    g.addEventListener("submit", (e) => { e.preventDefault(); const v = inp.value.trim(), l = list(); if (!l.length) return say(); g.remove(); setOff(l, true, v); });   // فور الضغط، لا بعد حدث الإغلاق
    g.addEventListener("close", () => g.remove());   // زر Esc
    say(); g.showModal(); inp.focus();
  }
  /* أيام العمل بين تاريخين (حتى شهرين) */
  function offDays(a, b) { const out = []; if (!a || !b) return out; const x = new Date(a + "T12:00:00"); for (let i = 0; i < 62 && iso(x) <= b; i++, x.setDate(x.getDate() + 1)) if (x.getDay() !== 5 && x.getDay() !== 6) out.push(iso(x)); return out; }
  function setOff(dts, on, why) {
    const SA = App.staffAtt, l = [].concat(dts), dt = l[0], now = iso(new Date());
    l.forEach((x) => { const r = SA.get(x), marks = (r && r.marks) || {}, note = (r && r.note) || ""; if (!on && r && !Object.keys(marks).length && !note) SA.remove(x); else if (on || r) SA.put(x, marks, note, on, x > now, why); });
    ["ar-late", "dash-late"].forEach((x) => { if ($(x)) lateCard(x === "ar-late" ? "view-admreports" : ""); });
    renderBoard(); if (App.admDay && $("ar-day")) App.admDay.refresh();
    const sv = $("view-staffatt"); if (sv && sv.classList.contains("active")) SA.render(); App.admDesk.refreshMonth();
    const y = offWhy(dt) ? " (" + offWhy(dt) + ")" : "";
    App.ui.toast(l.length > 1 ? (on ? "سُجّلت إجازة " + l.length + " من أيام العمل" + y : "أُلغيت إجازة " + l.length + " من أيام العمل") : on ? "سُجّل " + dt + " يوم إجازة" + y + " ولا يحتاج تقريراً. للتراجع: «ألغِ الإجازة» في «حالة التقارير» بتبويب الأرشيف" : "أُلغيت إجازة " + dt);
  }
  function lateList(now) {
    const A = Object.keys(ARCH()).map((k) => ARCH()[k]), today = now || iso(new Date());
    const first = A.filter((e) => e.id === "AR-F01").map((e) => e.date).sort()[0]; if (!first) return [];
    const at = (s, n) => { const x = new Date(s + "T12:00:00"); x.setDate(x.getDate() + n); return iso(x); };
    const out = [], SA = App.staffAtt;
    const need = (id, from, to, label) => {
      if (waived()[id + "|" + from]) return;
      const e = A.filter((x) => x.id === id && x.date >= from && x.date <= to)[0], name = TPLS.find((t) => t.id === id).t;
      if (!e) out.push({ id, date: from, from, text: name + " — " + label + ": لم يُعمل" });
      else if (!isApproved(e.d)) out.push({ id, date: e.date, from, text: name + " — " + label + ": مسودة لم تُعتمد" });
    };
    for (let i = 1; i <= 14; i++) {
      const dt = at(today, -i), wd = new Date(dt + "T12:00:00").getDay();
      if (dt < first) break;
      if (wd !== 5 && wd !== 6 && !(SA && SA.holiday(dt))) ["AR-F01", "PR-F01"].forEach((id) => need(id, dt, dt, dt));
    }
    const sat = at(today, -((new Date(today + "T12:00:00").getDay() + 1) % 7));
    [1, 2].forEach((k) => { const from = at(sat, -7 * k); if (at(from, 6) >= first) ["AR-F02", "PR-F02"].forEach((id) => need(id, from, at(from, 6), "أسبوع " + from)); });
    const prev = at(today.slice(0, 7) + "-01", -1).slice(0, 7);
    if (+today.slice(8) >= 3 && prev + "-31" >= first) ["AR-F03", "PR-F03"].forEach((id) => need(id, prev + "-01", prev + "-31", "شهر " + +prev.slice(5)));
    return out;
  }
  function lateCard(where) {
    const view = $(where || "view-dashboard"); if (!view) return;
    const elId = where ? "ar-late" : "dash-late";
    let el = $(elId);
    if (!el) {
      el = document.createElement("div"); el.id = elId; el.className = "card dash-late";
      const grid = where && view.querySelector(".letters-layout"), head = view.querySelector(".page-header");
      view.insertBefore(el, grid || (head ? head.nextSibling : view.firstChild));   // في صفحة التقارير: تحت لوحة اليوم
      el.addEventListener("click", (e) => { const o = e.target.closest("[data-off]"); if (o) return askOff(o.dataset.off); const b = e.target.closest("[data-late]"); if (!b) return; const [id, dt] = b.dataset.late.split("|"); const nav = document.querySelector('.nav button[data-view="admreports"]'); if (nav) nav.click(); startAt(id, dt); });
    }
    const list = !App.profile || App.profile.canView("admreports") ? lateList() : [];
    el.hidden = !list.length;
    el.innerHTML = list.length ? "<h3>⏰ تقارير متأخرة (" + list.length + ")</h3><ul>" + list.slice(0, 8).map((x) => '<li><span>' + esc(x.text) + '</span><span class="late-acts">' + (/01$/.test(x.id) && App.staffAtt ? '<button type="button" class="btn secondary small" data-off="' + x.from + '">🏖️ يوم إجازة</button>' : "") + '<button type="button" class="btn secondary small" data-late="' + x.id + "|" + x.date + '">افتح</button></span></li>').join("") + "</ul>" + (list.length > 8 ? '<p class="cc-note">و' + (list.length - 8) + " غيرها.</p>" : "") : "";
  }
  let boardMonth = "";
  function startAt(id, dt) {
    archiveNow(); load(id); archiveNow();
    const A = ARCH(), t = tpl(); d = defaults(t, dt); dgFrom = dgTo = null; refreshNo(); refreshFixed();
    if (A[id + "|" + dateOf(t, d.head)]) return openArchived(id + "|" + dateOf(t, d.head));
    try { localStorage.setItem(KEY + "last", curId); } catch (e) { /* */ }
    saveNow(); renderForm(); renderPreview(); renderArchive();
  }
  function boardHtml() {
    const today = iso(new Date()), mon = boardMonth || today.slice(0, 7), [y, m] = mon.split("-").map(Number), A = Object.keys(ARCH()).map((k) => Object.assign({ key: k }, ARCH()[k]));
    const cell = (id, from, to) => {
      const e = A.filter((x) => x.id === id && x.date >= from && x.date <= to && !(from === to && skipOff(x))).sort((a, b) => b.date.localeCompare(a.date))[0];
      if (e) return '<button type="button" class="ar-st ' + (isApproved(e.d) ? "ok" : "draft") + '" data-ar-act="arc-open" data-k="' + esc(e.key) + '">' + (isApproved(e.d) ? "✔ معتمد" : "✎ مسودة") + "</button>";
      if (from === to && markedOff(from)) return '<span class="cc-note">إجازة' + (offWhy(from) ? ": " + esc(offWhy(from)) : "") + "</span>";
      return from > today ? '<span class="cc-note">—</span>' : '<button type="button" class="ar-st none" data-ar-act="board-new" data-id="' + id + '" data-d="' + from + '">لم يُعمل</button>';
    };
    const table = (title, ids, rows) => '<table class="ar-grid ar-board"><thead><tr><th>' + title + "</th><th>الإداري</th><th>الإنجاز</th></tr></thead><tbody>" + rows.map(([lb, a, b]) => '<tr><td class="ar-n">' + lb + "</td><td>" + cell(ids[0], a, b) + "</td><td>" + cell(ids[1], a, b) + "</td></tr>").join("") + "</tbody></table>";
    const days = [], weeks = [], DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], last = new Date(y, m, 0).getDate();
    for (let i = 1; i <= last; i++) {
      const x = new Date(y, m - 1, i, 12), s = iso(x);
      if (x.getDay() !== 5 && x.getDay() !== 6 && s <= today) days.unshift([DAYS[x.getDay()] + " " + i + (!App.staffAtt ? "" : markedOff(s) ? ' <button type="button" class="ar-off on" data-ar-act="day-off" data-d="' + s + '">ألغِ الإجازة</button><button type="button" class="ar-off" data-ar-act="day-why" data-d="' + s + '">' + (offWhy(s) ? "عدّل السبب" : "أضف السبب") + "</button>" : ["AR-F01", "PR-F01"].every((id) => A.some((e) => e.id === id && e.date === s && isApproved(e.d))) ? "" : ' <button type="button" class="ar-off" data-ar-act="day-off" data-on="1" data-d="' + s + '">إجازة؟</button>'), s, s]);   // الجمعة والسبت إجازة
      if (x.getDay() === 6 && s <= today) { const end = new Date(x); end.setDate(end.getDate() + 6); weeks.push(["من " + i, s, iso(end)]); }
    }
    const mr = [[MONTHS[m - 1], mon + "-01", mon + "-31"]];
    return '<div class="ar-arc-head"><h3>📋 حالة التقارير</h3><span class="late-acts"><button type="button" class="btn secondary small" data-ar-act="off-range">🏖️ إجازة لفترة</button><input type="month" id="ar-board-month" value="' + mon + '"></span></div><div class="ar-board-wrap">'
      + table("اليوم", ["AR-F01", "PR-F01"], days) + "<div>" + table("الأسبوع", ["AR-F02", "PR-F02"], weeks) + table("الشهر", ["AR-F03", "PR-F03"], mr) + "</div></div>";
  }
  function renderBoard() {
    const arc = $("ar-archive"); if (!arc) return;
    let el = $("ar-board");
    if (!el) { el = document.createElement("div"); el.id = "ar-board"; el.className = "card ar-arc-card no-print"; arc.parentNode.insertBefore(el, arc); el.addEventListener("click", onBoardClick); el.addEventListener("change", (e) => { if (e.target.id === "ar-board-month") { boardMonth = e.target.value; renderBoard(); } }); }
    el.innerHTML = boardHtml(); App.admDesk.marks();
  }
  function onBoardClick(e) {
    const b = e.target.closest("button[data-ar-act]"); if (!b) return;
    e.stopPropagation();
    if (b.dataset.arAct === "off-range") return askOff(iso(new Date()), true);
    if (b.dataset.arAct === "day-why") return askOff(b.dataset.d);
    if (b.dataset.arAct === "day-off") return b.dataset.on ? askOff(b.dataset.d) : setOff(b.dataset.d, false);
    if (b.dataset.arAct === "arc-open") openArchived(b.dataset.k); else startAt(b.dataset.id, b.dataset.d);
    const f = $("ar-form"); if (f && f.scrollIntoView) f.scrollIntoView({ block: "start" });
  }

  /* ===== واجهة «الإدخال الواحد» (adm-day.js): كتابة تقرير في الأرشيف دون تبديل التقرير المفتوح ===== */
  function borrow(id, doc, fn) {
    const prev = { curId, d, dgFrom, dgTo };
    curId = id; d = doc; dgFrom = dgTo = null;
    const back = () => { curId = prev.curId; d = prev.d; dgFrom = prev.dgFrom; dgTo = prev.dgTo; };
    let r; try { r = fn(); } catch (e) { back(); throw e; }
    back(); return r;
  }
  const docOf = (e, key) => { const base = defaults(TPLS.find((x) => x.id === e.id)), x = JSON.parse(JSON.stringify(e.d)); x.head = Object.assign({}, base.head, x.head); x.fields = x.fields || {}; x.tables = Object.assign({}, base.tables, x.tables); x.sign = Object.assign({}, SIGN_FIXED); x._arch = key; return x; };
  function withDoc(id, dt, fn) {
    archiveNow(); clearTimeout(timer);
    const t = TPLS.find((x) => x.id === id), probe = defaults(t, dt), date = dateOf(t, probe.head), key = id + "|" + date, e = ARCH()[key];
    const doc = e ? docOf(e, key) : probe;
    const slim = borrow(id, doc, () => { if (!e) { refreshNo(); refreshFixed(); } fn(d); d.approved = false; d.openDay = iso(new Date()); const s = JSON.parse(JSON.stringify(d)); delete s._arch; return s; });
    ARCH()[key] = { id, date, savedAt: Date.now(), d: slim };
    /* مسودة هذا النموذج بالتاريخ نفسه تُستبدل حتى لا تكتب لاحقاً فوق الجديد */
    const copy = Object.assign(JSON.parse(JSON.stringify(slim)), { _arch: key });
    try { const old = JSON.parse(localStorage.getItem(KEY + id) || "null"); if (old && old.head && dateOf(t, old.head) === date) localStorage.setItem(KEY + id, JSON.stringify(copy)); } catch (x) { /* */ }
    if (d && curId === id && dateOf(t, d.head) === date) d = copy;
    return JSON.parse(JSON.stringify(slim));
  }
  function periodBuild(id, at) {
    const t = TPLS.find((x) => x.id === id), probe = defaults(t, at);
    const r = borrow(id, probe, () => rangeData(t, dgRange(t)));
    const out = r && r.out, key = id + "|" + dateOf(t, probe.head);
    if (out && App.activities) App.activities.intoReport(id, r.from, r.to, out);   // كما في «خذ البيانات»
    if (out) App.admPlus.intoReport(id, r.from, r.to, out);   // المعيقات المسجّلة بمددها
    if (!out || (!out.n && !Object.values(out.fields).some(Boolean))) return { ok: false, title: t.t, key, unapproved: 0 };
    withDoc(id, at, (doc) => {
      Object.keys(out.tables).forEach((k) => { if (out.tables[k].length) doc.tables[k] = JSON.parse(JSON.stringify(out.tables[k])); });
      Object.keys(out.fields).forEach((k) => { if (out.fields[k]) doc.fields[k] = out.fields[k]; });
      App.admDesk.keepBase(doc, out); App.admLearn.applyRules(id, doc); App.admLearn.snap(doc);
    });
    return { ok: true, title: t.t, key, unapproved: r.es.filter((x) => !isApproved(x.d)).length };
  }
  const dailyFill = (doc, sd, dt) => { ensureFixedRows(); return FROM_ARC["PR-F01"].fill(sd, null, dt, null, null); };
  async function fileOf(e) {
    const prev = { curId, d };
    curId = e.id; d = docOf(e, e.id + "|" + e.date);
    try { const name = fileName(), job = fillDocx(); return { name, blob: await job }; } finally { curId = prev.curId; d = prev.d; }
  }
  /* معاينة تقرير من الأرشيف في أي حاوية دون تبديل المفتوح، واعتماد أكثر من تقرير معاً */
  const previewInto = (key, host) => { const e = ARCH()[key]; if (e) borrow(e.id, docOf(e, key), () => paginateForm(host, formNodes())); };
  function approveMany(keys) {
    const es = keys.map((k) => ARCH()[k]).filter(Boolean);
    const w = es.reduce((s, e) => s.concat(App.admCheck ? App.admCheck.check(TPLS.find((x) => x.id === e.id), e.d) : []), []);
    if (w.length && !window.confirm("في التقريرين ما يحتاج انتباهك:\n\n• " + w.slice(0, 8).join("\n• ") + "\n\nهل تعتمدهما كما هما؟")) return false;
    const at = Date.now();
    es.forEach((e) => { oneStatus(e.id, e.d); App.admLearn.approved(e.id, e.date, e.d); e.d.approved = true; e.d.applied = String(at); e.savedAt = at; });
    if (store.save) store.save();
    if (d && keys.includes(d._arch)) { d = docOf(ARCH()[d._arch], d._arch); try { localStorage.setItem(KEY + curId, JSON.stringify(d)); } catch (x) { /* */ } renderForm(); renderPreview(); }
    renderArchive();
    return true;
  }
  /* ما تحسبه المصادر للفترة الآن دون كتابته */
  function calc(id, at) {
    const t = TPLS.find((x) => x.id === id), r = borrow(id, defaults(t, at), () => rangeData(t, dgRange(t)));
    if (!r || !r.out) return null;
    if (App.activities) App.activities.intoReport(id, r.from, r.to, r.out);
    App.admPlus.intoReport(id, r.from, r.to, r.out);
    return r.out;
  }
  const coreApi = { calc, items: adminItems, repaint: () => { if (d) { renderForm(); if (!App.admTabs || App.admTabs.current() === "edit") renderPreview(); } }, preview: () => { if (d) renderPreview(); }, previewInto, approveMany, setExcused, lateList, similar: (a, b) => similar(sigOf(a), sigOf(b)), sameTopic: (a, b) => { const x = wordsOf(a), y = wordsOf(b); return x.size > 2 && y.size > 2 && overlap(x, y) >= 0.6; }, prevPriorities, rosterTargets, flush: () => { saveNow(); archiveNow(); }, rangeOf: (id, r) => rangeData(TPLS.find((x) => x.id === id), r), splitNotes, lessonsText, gather: () => { lastEnd = null; return fillFromArchive({ quiet: true }); }, gatherEnd: () => lastEnd, HDR: () => HDR(), ARCH: () => ARCH(), save: () => { if (store.save) store.save(); renderArchive(); }, isApproved, withDoc, periodBuild, periodGather, dailyFill,
    open: (key) => { clearTimeout(timer); const e = ARCH()[key]; if (!e) return false; if (d && d._arch === key) d = docOf(e, key); return openArchived(key); },
    warnings: (e) => (App.admCheck ? App.admCheck.check(TPLS.find((x) => x.id === e.id), e.d) : []), fileOf };

  /* ===== التصدير ===== */
  /* اسم أي ملف يُستخرج (Word وPDF والطباعة): اسم التقرير وتاريخه، وفي النهاية اسم المشروع */
  const FILE_PROJECT = "التمكين الاقتصادي";
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const MONTH_FILE = { "PR-F03": "تقرير الإنجاز الشهري", "AR-F03": "التقرير الإداري الشهري" };
  const monthFile = () => { const m = /(\d{1,2})\s*\/\s*(\d{4})/.exec(String(d.head.month || "")); return MONTH_FILE[tpl().id] && m && MONTHS[+m[1] - 1] ? MONTH_FILE[tpl().id] + " - مشروع " + FILE_PROJECT + "- " + MONTHS[+m[1] - 1] + " " + m[2] : ""; };
  const fileName = () => monthFile() ? App.docRender.cleanFileName(monthFile()) : App.docRender.cleanFileName(tpl().t + " " + (d.head.day || d.head.week || d.head.month || d.head.prep || "").replace(/\//g, "-") + " - " + FILE_PROJECT);
  async function exportWord() {
    try { const blob = await fillDocx(); ui.download(fileName() + ".docx", blob); ui.toast("تم تصدير التقرير على نموذجه الأصلي"); }
    catch (e) { console.error(e); ui.toast("تعذّر إنشاء ملف Word: " + (e.message || e)); }
  }

  let ready = false;
  function init() {
    if (ready || !$("ar-form")) return; ready = true;
    let last = ""; try { last = localStorage.getItem(KEY + "last") || ""; } catch (e) { /* */ }
    load(TPLS.some((x) => x.id === last) ? last : TPLS[0].id);
    const host = $("view-admreports");
    window.addEventListener("pagehide", archiveNow);
    window.addEventListener("focus", () => { if ($("ar-bridge-state")) bridgePing(); newDayCheck(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) archiveNow(); else newDayCheck(); });
    host.addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset.arFx) {
        HDR()[el.dataset.arFx] = el.value; clearTimeout(fxTimer); fxTimer = setTimeout(() => { if (store.save) store.save(); }, 600);
        if (!["trackOrder", "blockerFixed", "seqStart", "seqFrom", "plansAR03"].includes(el.dataset.arFx)) refreshFixed(); const hi = document.querySelector('[data-ar-h="' + el.dataset.arFx + '"]'); if (hi && hi !== el) hi.value = d.head[el.dataset.arFx] || "";
        document.querySelectorAll('[data-ar-fx="' + el.dataset.arFx + '"]').forEach((x) => { if (x !== el) x.value = HDR()[el.dataset.arFx]; });   // مزامنة الحقل والصندوق والخلية
        if (el.dataset.arFx === "targetPeople") { const tc = document.querySelector('[data-ar-c="t2|0|1"]'); if (tc) tc.value = String(HDR().targetPeople); }
        saveSoon(); return;
      }
      if (el.hasAttribute && el.hasAttribute("data-ar-fxc")) { HDR()[el.dataset.arFxc] = el.checked ? "1" : "0"; clearTimeout(fxTimer); fxTimer = setTimeout(() => { if (store.save) store.save(); }, 600); return; }
      if (el.hasAttribute && el.hasAttribute("data-ar-sv")) {
        if (!el.checked && (d.tables.t1 || []).some((r) => isSv(r) && String(r[4] || "").trim()) && !window.confirm("في الصفين أرقام ستُحذف من هذا التقرير. متابعة؟")) { el.checked = true; return; }
        d.surveyRows = el.checked; ensureFixedRows(); saveSoon(); renderForm(); renderPreview();
        aiStatus(d.surveyRows ? "أُضيف الصفان. اضغط «خذ البيانات» لجلب أرقامهما أو اكتبها بيدك." : "حُذف الصفان من هذا التقرير."); return;
      }
      if (el.hasAttribute && el.hasAttribute("data-ar-mb")) { d.mergeBase = el.checked; saveSoon(); return; }
      if (el.id === "ar-dg-from") { dgFrom = el.value; if (!dgTo) dgTo = ($("ar-dg-to") || {}).value; return; }
      if (el.id === "ar-dg-to") { dgTo = el.value; if (!dgFrom) dgFrom = ($("ar-dg-from") || {}).value; return; }
      if (el.id && el.id.indexOf("ar-arc-") === 0) { arcF[el.id.slice(7)] = el.value; fillArchiveList(); return; }
      if (el.dataset.arH) { if (DATE_KEYS.includes(el.dataset.arH) && !oldDates) oldDates = { day: d.head.day, week: d.head.week, month: d.head.month }; d.head[el.dataset.arH] = el.value; if (el.dataset.arH === "no") d.head.noAuto = false; }
      else if (el.dataset.arF) d.fields[el.dataset.arF] = el.value;
      else if (el.dataset.arC) {
        const [tid, r, c] = el.dataset.arC.split("|"); d.tables[tid][+r][+c] = el.value;
        if (tid === "t1" && c === "4") { syncBeneficiaries(); const bi = document.querySelector('[data-ar-c="t2|0|2"]'); if (bi && d.tables.t2 && d.tables.t2[0]) bi.value = d.tables.t2[0][2] || ""; }
      }
      else if (el.dataset.arSt) {
        const p = el.dataset.arSt.split("|"), st = d.stat; ensureStat();
        if (p[0] === "txt") st.txt[p[1]] = el.value; else if (p[0] === "trn") st.tr[+p[1]][0] = el.value; else if (p[0] === "reg") st.region[+p[1]][0] = el.value;
        else if (p.length === 3) st[p[0]][+p[1]][+p[2]] = el.value; else st[p[0]] = el.value;
        clearTimeout(statTimer); statTimer = setTimeout(() => { const f = document.querySelector(".ar-stat"); if (f) { const act = document.activeElement, id = act && act.dataset ? act.dataset.arSt : null, pos = act && act.selectionStart; f.outerHTML = statForm(); if (id) { const n2 = document.querySelector('[data-ar-st="' + id + '"]'); if (n2) { n2.focus(); try { n2.setSelectionRange(pos, pos); } catch (x) { /* date */ } } } } }, 700);
      }
      else if (el.dataset.arS) d.sign[el.dataset.arS] = el.value;
      else if (el.id === "ar-notes") d.notes = el.value;
      else return;
      saveSoon();
    });
    host.addEventListener("change", (e) => {
      if (e.target.dataset && ["trackOrder", "blockerFixed", "seqStart", "seqFrom", "plansAR03"].includes(e.target.dataset.arFx)) { refreshFixed(); refreshNo(); saveNow(); renderForm(); renderPreview(); return; }   // تُطبَّق قائمة المسارات عند الخروج من الخانة
      if (e.target.dataset && e.target.dataset.arH) {
        const mk = e.target.dataset.arH; checkDateConflict(); refreshNo(); if (mk === "month") { dgFrom = dgTo = null; renderForm(); }
        const ni = document.querySelector('[data-ar-h="no"]'); if (ni && d) ni.value = d.head.no || "";
        saveNow(); renderPreview(); return;
      }
      if (e.target.id === "ar-upload-file") { const file = e.target.files[0]; e.target.value = ""; if (file) uploadCorrect(file); return; }
      if (e.target.id !== "ar-tpl") return;
      archiveNow(); saveNow(); load(e.target.value); try { localStorage.setItem(KEY + "last", curId); } catch (x) { /* */ }
      renderForm(); renderPreview();
    });
    host.addEventListener("click", async (e) => {
      const cell = e.target.closest(".ar-grid td"); if (cell && e.target.tagName === "TD") { const inp = cell.querySelector("input"); if (inp) { inp.focus(); return; } }   // النقر على أي موضع في الخلية يفتحها للكتابة
      const b = e.target.closest("button"); if (!b) return;
      const a = b.dataset.arAct || b.id;
      if (a === "ai-all") return aiAll();
      if (a === "ai-bridge") return aiViaBridge();
      if (a === "bridge-help") { aiStatus("لتوليد التقرير بـ Claude بضغطة واحدة: شغّل مرة واحدة الملف tools\\claude-bridge.cmd على جهازك واتركه مفتوحاً (يحتاج Node.js وClaude Code مسجَّل الدخول: claude auth login). يعمل باشتراكك بلا مفتاح API، ويرى Claude نص الطلب فقط."); return; }
      if (a === "ai-one") return aiOne(b.dataset.k);
      if (a === "ai-stop") { if (aiCtl) aiCtl.abort(); return; }
      if (a === "ai-settings") { if (App.letters && App.letters.openAiSettings) App.letters.openAiSettings(); return; }
      if (a === "st-fetch") { setBusy(true); try { await fetchStat(); } catch (e) { aiStatus("تعذّر الجلب: " + (e.message || e), true); } finally { setBusy(false); } return; }
      if (a === "st-add") { ensureStat(); d.stat.region.push(["", ""]); saveNow(); renderForm(); return renderPreview(); }
      if (a === "st-del") { ensureStat(); if (d.stat.region.length > 1) d.stat.region.splice(+b.dataset.r, 1); saveNow(); renderForm(); return renderPreview(); }
      if (a === "row-add") { const s = tpl().sec.find((x) => x.tbl && x.tbl.id === b.dataset.t); d.tables[b.dataset.t].push(s.tbl.heads.map(() => "")); saveNow(); renderForm(); return renderPreview(); }
      if (a === "row-del") { d.tables[b.dataset.t].splice(+b.dataset.r, 1); saveNow(); renderForm(); return renderPreview(); }
      if (a === "arc-open") { if (openArchived(b.dataset.k)) { ui.toast("فُتح التقرير من الأرشيف"); const f = $("ar-form"); if (f && f.scrollIntoView) f.scrollIntoView({ block: "start" }); } return; }
      if (a === "arc-word") { if (openArchived(b.dataset.k)) exportWord(); return; }
      if (a === "arc-pdf") { if (openArchived(b.dataset.k) && okToExport()) downloadPdf(); return; }
      if (a === "arc-del") { if (!window.confirm("يُحذف هذا التقرير من الأرشيف نهائياً. متابعة؟")) return; const A = ARCH(); delete A[b.dataset.k]; tombstone(b.dataset.k); if (d && d._arch === b.dataset.k) d._arch = null; if (store.save) store.save(); renderArchive(); return; }
      if (a === "arc-tab") { arcF.id = b.dataset.id; return fillArchiveList(); }
      if (a === "arc-digest") return addDigest();
      if (a === "new-at") return newReportAt();
      if (a === "arc-from") return fillFromArchive();
      if (a === "arc-range") return fillFromRange();
      if (a === "cl-copy") return copyForClaude();
      if (a === "cl-apply") return applyPasted();
      if (a === "new") { if (!window.confirm("تُمسح مسودة هذا النموذج وتبدأ مسودة جديدة (يبقى ما حُفظ منها في الأرشيف). متابعة؟")) return; archiveNow(); d = defaults(tpl()); saveNow(); renderForm(); return renderPreview(); }
      if (a === "ar-word") return okToExport() && exportWord();
      if (a === "ar-print") return okToExport() && printForm(false);
      if (a === "ar-pdf") return okToExport() && downloadPdf();
      if (a === "ar-approve") return toggleApprove();
      if (a === "ar-upload") return $("ar-upload-file").click();
      if (a === "ar-copy") return ui.copyText(blocks().map((x) => x.text || (x.headers ? [x.headers.join(" | ")].concat(x.rows.map((r) => r.join(" | "))).join("\n") : "")).filter(Boolean).join("\n\n")).then(() => ui.toast("نُسخ نص التقرير"));
    });
  }
  function render() { init(); renderForm(); renderPreview(); renderArchive(); bridgePing(); if (App.admTabs) App.admTabs.show(); }
  App.admReports = { _groupOn: groupOn, _showSv: showSv, _trackCount: trackCount, lateList, waive, setOff, askOff, markedOff, offWhy, skipOff, _board: renderBoard, lateCard, init, render, _core: coreApi, _upload: (file) => uploadCorrect(file), _startAt: startAt, TPLS, blocks: () => blocks(), fillDocx: () => fillDocx(), _state: () => d, _load: load, _pct: pctOf, _fmt: fmtLines, _itemLines: itemLines, _workLine: workLine, _rankNo: (id, dt) => rankNo(TPLS.find((x) => x.id === id), dt), _fileName: () => fileName(), _fixedSkeleton: (sv) => fixedSkeleton(sv), _archiveNow: archiveNow, _archive: ARCH };
})(window.App = window.App || {});
