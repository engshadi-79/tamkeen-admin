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
        { t: "1. الأعمال الإدارية والمعاملات", tbl: { id: "t1", heads: ["م", "العمل / المعاملة", "الإجراء المتخذ", "الحالة", "المتابعة المطلوبة"], rows: 5, num: true } },
        { t: "2. شؤون الموظفين والدوام", tbl: { id: "t2", heads: ["إجمالي العاملين", "الحضور", "الغياب", "الإجازات", "ملاحظات الدوام"], rows: 1 } },
        { t: "3. المستجدات والاحتياجات", f: ["المعيقات / المستجدات", "طلبات الدعم والقرارات", "أولويات اليوم التالي"] }] },
    { id: "AR-F02", code: "KSACH-AR-F02", grp: "التقارير الإدارية", t: "التقرير الإداري الأسبوعي", per: "نهاية كل أسبوع", purpose: "يلخص سير العمل الإداري والتنسيق والالتزام بالتكليفات.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["الأسبوع من / إلى", "week"]), sec: [
        { t: "1. ملخص الوضع الإداري", f: ["الموارد البشرية والدوام", "المراسلات والاجتماعات", "المشتريات واللوجستيات", "السلامة والمرافق"] },
        { t: "2. متابعة الأعمال والتكليفات", tbl: { id: "t1", heads: ["م", "التكليف / الإجراء", "المسؤول", "الموعد", "الحالة", "الإجراء التالي"], rows: 5, num: true } },
        { t: "3. القضايا المرفوعة وأولويات الأسبوع القادم", f: ["المعيقات والقرارات المطلوبة", "أولويات الأسبوع القادم"] }] },
    { id: "AR-F03", code: "KSACH-AR-F03", grp: "التقارير الإدارية", t: "التقرير الإداري الشهري", per: "نهاية كل شهر", purpose: "يستخدم لتقييم الانضباط الإداري وكفاءة الموارد والالتزام بالإجراءات.",
      head: STD_HEAD(["القسم / الموقع", "dept"], ["الشهر / السنة", "month"]), sec: [
        { t: "1. مؤشرات الأداء الإداري", tbl: { id: "t1", heads: ["المؤشر", "المخطط / المطلوب", "الفعلي", "ملاحظات / تفسير"], fixed: ["المعاملات المنجزة", "التكليفات المنفذة", "الاجتماعات / الزيارات", "طلبات الشراء المعالجة", "حالات الغياب / التأخير"] } },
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
        { t: "1. الإنجاز اليومي", tbl: { id: "t1", heads: ["م", "النشاط / المؤشر", "الوحدة", "المستهدف", "المنجز", "الفرق / السبب"], rows: 5, num: true } },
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
  let curId = "", d = null, timer = 0, aiCtl = null;
  const tpl = () => TPLS.find((x) => x.id === curId) || TPLS[0];
  const fkey = (si, label) => si + ":" + label;
  const iso = (dt) => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  function defaults(t) {
    const now = new Date(), sat = new Date(now); sat.setDate(now.getDate() - ((now.getDay() + 1) % 7));
    const thu = new Date(sat); thu.setDate(sat.getDate() + 5);
    const proj = (store.PROJECT && store.PROJECT.name) || "مشروع التمكين الاقتصادي للفئات الأشد ضعفاً وذوي الإعاقة في قطاع غزة (PP-003)";
    const head = { project: proj, by: (App.profile && App.profile.name && App.profile.name()) || store.get().signer || "", dept: "مركز مسارات التمكين للتدريب والتطوير", day: iso(now), prep: iso(now),
      week: iso(sat) + " / " + iso(thu), month: String(now.getMonth() + 1).padStart(2, "0") + " / " + now.getFullYear(), donor: (store.get().reportSettings || {}).recipient || "", span: "", no: t.code.replace("KSACH-", "") + "-" + iso(now).replace(/-/g, "") };
    const tables = {};
    t.sec.forEach((s) => { if (s.tbl) tables[s.tbl.id] = (s.tbl.fixed || Array.from({ length: s.tbl.rows || 3 })).map((fx) => s.tbl.heads.map((h, ci) => (s.tbl.fixed && ci === 0 ? fx : ""))); });
    return { head, fields: {}, tables, sign: { by: head.by, boss: "", approve: "" } };
  }
  function load(id) {
    curId = id;
    let v = null; try { v = JSON.parse(localStorage.getItem(KEY + id) || "null"); } catch (e) { v = null; }
    d = v && v.head ? v : defaults(tpl());
  }
  const saveSoon = () => { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEY + curId, JSON.stringify(d)); } catch (e) { /* ممتلئ */ } renderPreview(); }, 300); };

  /* نسبة الإنجاز تُحسب تلقائياً حين يُترك عمودها فارغاً: pct = [عمود النتيجة، البسط، المقام] */
  function pctOf(s, row) {
    if (!s.tbl.pct) return row;
    const [pi, ai, bi] = s.tbl.pct, n = (v) => Number(String(v || "").replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/[^\d.]/g, ""));
    if (String(row[pi] || "").trim() || !String(row[ai] || "").trim() || !String(row[bi] || "").trim()) return row;
    const b = n(row[bi]), r = row.slice(); r[pi] = b ? Math.round((n(row[ai]) / b) * 100) + "%" : "لا ينطبق"; return r;
  }

  /* ===== كتل المستند على الترويسة (نفس محرك المراسلات: معاينة وWord وطباعة) ===== */
  function blocks() {
    const t = tpl(), h = d.head, out = [{ kind: "title", text: t.t }, { kind: "meta", text: t.code + " · الدورية: " + t.per + " — " + t.purpose, sizePt: 10 }];
    const hv = t.head.map(([label, k]) => [label, h[k] || ""]);
    out.push({ kind: "table", headers: [hv[0][0], hv[1][0]], widths: [0.5, 0.5], rows: [[hv[0][1], hv[1][1]]], sizePt: 11 });
    out.push({ kind: "table", headers: hv.slice(2).map((x) => x[0]), widths: [0.25, 0.25, 0.25, 0.25], rows: [hv.slice(2).map((x) => x[1])], sizePt: 11 });
    t.sec.forEach((s, si) => {
      out.push({ kind: "bold", text: s.t });
      if (s.f) out.push({ kind: "table", headers: ["البند", "المحتوى"], widths: [0.28, 0.72], rows: s.f.map((lb) => [lb, (d.fields[fkey(si, lb)] || "").trim() || "—"]), sizePt: 11 });
      if (s.tbl) {
        let rows = (d.tables[s.tbl.id] || []).map((r) => pctOf(s, r)).filter((r) => r.some((c, ci) => String(c || "").trim() && !(s.tbl.fixed && ci === 0) && !(s.tbl.num && ci === 0)) || s.tbl.fixed);
        if (s.tbl.num) rows = rows.map((r, i) => [String(i + 1)].concat(r.slice(1)));
        if (!rows.length) rows = [s.tbl.heads.map((x, ci) => (ci === 0 && s.tbl.num ? "1" : "—"))];
        out.push({ kind: "table", headers: s.tbl.heads, rows, sizePt: 10.5, align: s.tbl.heads.map((x, ci) => (ci === 0 && s.tbl.num) || /^(الوحدة|المستهدف|الفعلي|المنجز|الإنجاز %|التراكمي|تراكمي %|مستهدف|فعلي|العدد|إجمالي|الحضور|الغياب|الإجازات)/.test(x) ? "center" : null) });
      }
      if (s.note) out.push({ kind: "para", text: s.note, sizePt: 9.5 });
    });
    if (t.note) out.push({ kind: "para", text: t.note, sizePt: 9.5 });
    out.push({ kind: "bold", text: "الإعداد والمراجعة والاعتماد" });
    out.push({ kind: "table", headers: ["معدّ التقرير", "المسؤول المباشر", "جهة الاعتماد"], widths: [0.34, 0.33, 0.33], align: ["center", "center", "center"],
      rows: [["الاسم والتوقيع: " + (d.sign.by || ""), "الاسم والتوقيع: " + (d.sign.boss || ""), "الاسم والتوقيع: " + (d.sign.approve || "")], ["التاريخ: " + (d.head.prep || ""), "التاريخ:", "التاريخ:"]], sizePt: 10.5 });
    return out;
  }
  function renderPreview() {
    const host = $("ar-preview"); if (!host || !App.docRender) return;
    const n = App.docRender.paginate(host, blocks());
    const pc = $("ar-pages"); if (pc) pc.textContent = App.docRender.pageCountLabel(n);
  }

  /* ===== النموذج ===== */
  const HEAD_TYPES = { day: "date", prep: "date" };
  function renderForm() {
    const host = $("ar-form"); if (!host) return;
    const t = tpl(), groups = [...new Set(TPLS.map((x) => x.grp))];
    host.innerHTML = `<label class="field"><span>النموذج</span><select id="ar-tpl">${groups.map((g) => `<optgroup label="${esc(g)}">${TPLS.filter((x) => x.grp === g).map((x) => `<option value="${x.id}" ${x.id === t.id ? "selected" : ""}>${esc(x.t)} — ${esc(x.code)}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <p class="ar-purpose">${esc(t.purpose)} <small>(الدورية: ${esc(t.per)})</small></p>
      <div class="grid-fields">${t.head.map(([label, k]) => `<label class="field"><span>${esc(label)}</span><input type="${HEAD_TYPES[k] || "text"}" data-ar-h="${k}" value="${esc(d.head[k] || "")}"></label>`).join("")}</div>
      <div class="ai-box ar-ai">
        <div class="ai-head"><span>✨ اكتب التقرير كاملاً بالذكاء الاصطناعي</span><button class="btn secondary small" type="button" data-ar-act="ai-settings">الإعدادات</button></div>
        <textarea id="ar-notes" rows="4" placeholder="اكتب ملاحظاتك المختصرة عمّا حدث، مثال: استلمنا 3 مراسلات من الجمعية، اجتماع مع المدربين حول الجدول، تأخر توريد الأقمشة، 12 حاضراً من 14 موظفاً…">${esc(d.notes || "")}</textarea>
        <div class="btn-row"><button class="btn" type="button" data-ar-act="ai-all">توليد التقرير</button><button class="btn danger" type="button" data-ar-act="ai-stop" hidden>إيقاف</button></div>
        <p class="ai-status" id="ar-ai-status" role="status"></p>
        <p class="cc-note">يملأ الحقول والجداول بلغة إدارية رسمية من ملاحظاتك فقط، ولا يخترع أرقاماً: ما لم تذكره يتركه فارغاً لتكمله. راجع النص قبل التصدير.</p>
      </div>
      ${t.sec.map((s, si) => `<fieldset class="ar-sec"><legend>${esc(s.t)}</legend>
        ${s.f ? s.f.map((lb) => `<label class="field ar-f"><span>${esc(lb)} <button type="button" class="conv-link" data-ar-act="ai-one" data-k="${esc(fkey(si, lb))}" title="صِغ هذا الحقل بالذكاء الاصطناعي من ملاحظاتك فيه">✨ صِغ</button></span><textarea rows="3" data-ar-f="${esc(fkey(si, lb))}">${esc(d.fields[fkey(si, lb)] || "")}</textarea></label>`).join("") : ""}
        ${s.tbl ? `<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr>${s.tbl.heads.map((h) => `<th>${esc(h)}</th>`).join("")}${s.tbl.fixed ? "" : "<th></th>"}</tr></thead><tbody>${(d.tables[s.tbl.id] || []).map((r, ri) => `<tr>${s.tbl.heads.map((h, ci) => (s.tbl.num && ci === 0) ? `<td class="ar-n">${ri + 1}</td>` : (s.tbl.fixed && ci === 0) ? `<td class="ar-n">${esc(r[0])}</td>` : `<td><input data-ar-c="${s.tbl.id}|${ri}|${ci}" value="${esc(r[ci] || "")}" ${s.tbl.pct && s.tbl.pct[0] === ci ? 'placeholder="تلقائي"' : ""}></td>`).join("")}${s.tbl.fixed ? "" : `<td><button type="button" class="conv-link" data-ar-act="row-del" data-t="${s.tbl.id}" data-r="${ri}" title="احذف الصف">✕</button></td>`}</tr>`).join("")}</tbody></table></div>
          ${s.tbl.fixed ? "" : `<button type="button" class="btn secondary small" data-ar-act="row-add" data-t="${s.tbl.id}">+ صف</button>`}` : ""}
        ${s.note ? `<p class="cc-note">${esc(s.note)}</p>` : ""}</fieldset>`).join("")}
      ${t.note ? `<p class="cc-note">${esc(t.note)}</p>` : ""}
      <fieldset class="ar-sec"><legend>الإعداد والمراجعة والاعتماد</legend><div class="grid-fields">
        <label class="field"><span>معدّ التقرير</span><input data-ar-s="by" value="${esc(d.sign.by || "")}"></label>
        <label class="field"><span>المسؤول المباشر</span><input data-ar-s="boss" value="${esc(d.sign.boss || "")}"></label>
        <label class="field"><span>جهة الاعتماد</span><input data-ar-s="approve" value="${esc(d.sign.approve || "")}"></label></div></fieldset>
      <div class="btn-row"><button type="button" class="btn secondary small" data-ar-act="new">مسودة جديدة لهذا النموذج</button></div>`;
  }
  const aiStatus = (txt, bad) => { const el = $("ar-ai-status"); if (el) { el.textContent = txt; el.classList.toggle("bad", !!bad); } };

  /* ===== الذكاء الاصطناعي ===== */
  const SYS = "أنت كاتب تقارير إدارية في مركز تدريب ضمن مشروع تنموي في قطاع غزة. اكتب بالعربية الفصحى بلغة إدارية رسمية موجزة ودقيقة، بجمل خبرية قصيرة أو نقاط. لا تخترع أرقاماً أو أسماء أو تواريخ لم تُذكر في الملاحظات؛ ما لا تعرفه اتركه فارغاً. لا تستعمل التنسيق (لا نجوم ولا عناوين ماركداون).";
  function schemaText(t) {
    const L = [];
    t.sec.forEach((s, si) => {
      if (s.f) s.f.forEach((lb) => L.push(`- حقل "${fkey(si, lb)}": ${lb} (ضمن ${s.t})`));
      if (s.tbl) L.push(`- جدول "${s.tbl.id}" (${s.t}) أعمدته: ${s.tbl.heads.filter((h, ci) => !(s.tbl.num && ci === 0)).join(" | ")}${s.tbl.fixed ? " — صفوفه ثابتة بالترتيب: " + s.tbl.fixed.join("، ") + " (أعد قيم الأعمدة بعد الأول لكل صف)" : ""}`);
    });
    return L.join("\n");
  }
  const jsonOf = (txt) => { const a = txt.indexOf("{"), b = txt.lastIndexOf("}"); if (a < 0 || b < a) throw new Error("لم يرجع النموذج بيانات مفهومة. أعد المحاولة."); return JSON.parse(txt.slice(a, b + 1)); };
  function aiReady() {
    if (!App.ai || !App.ai.hasKey()) { aiStatus("أدخل مفتاح الذكاء الاصطناعي أولاً من «الإعدادات».", true); if (App.letters && App.letters.openAiSettings) App.letters.openAiSettings(); return false; }
    return true;
  }
  async function aiAll() {
    const notes = ($("ar-notes") || {}).value.trim(); d.notes = notes;
    if (!notes) { aiStatus("اكتب ملاحظاتك المختصرة أولاً.", true); return; }
    if (!aiReady()) return;
    const t = tpl(), filled = Object.values(d.fields).some((x) => String(x || "").trim());
    if (filled && !window.confirm("ستُستبدل نصوص الحقول والجداول الحالية بما يولّده الذكاء الاصطناعي. متابعة؟")) return;
    aiCtl = new AbortController(); setBusy(true); aiStatus("جارٍ الكتابة…"); let text = "";
    const request = `املأ «${t.t}» (${t.code}) — الدورية: ${t.per}. الغرض: ${t.purpose}
بيانات الترويسة: ${t.head.map(([lb, k]) => lb + ": " + (d.head[k] || "—")).join("؛ ")}
ملاحظات المعدّ (المصدر الوحيد للمعلومات):
${notes}

أعد JSON فقط بهذا الشكل: {"fields": {"<معرّف الحقل>": "النص"}, "tables": {"<معرّف الجدول>": [["قيمة العمود الأول", "..."], ...]}}
الحقول والجداول المطلوبة:
${schemaText(t)}
- اكتب في كل حقل جملة إلى أربع جمل أو نقاطاً مفصولة بأسطر، مما ورد في الملاحظات.
- الجداول: صف لكل عنصر مذكور في الملاحظات، بلا عمود «م». الخلية التي لا تعرف قيمتها اتركها "".
- الحقل الذي لا تتناوله الملاحظات اتركه "".`;
    try {
      await App.ai.generate({ request, systemPrompt: SYS, signal: aiCtl.signal, onText: (c) => { text += c; aiStatus("جارٍ الكتابة… " + text.length + " حرفاً"); } });
      const j = jsonOf(text); let nf = 0, nt = 0;
      Object.keys(j.fields || {}).forEach((k) => { if (t.sec.some((s, si) => s.f && s.f.some((lb) => fkey(si, lb) === k))) { d.fields[k] = String(j.fields[k] || "").trim(); if (d.fields[k]) nf++; } });
      t.sec.forEach((s) => {
        if (!s.tbl || !Array.isArray((j.tables || {})[s.tbl.id])) return;
        const src = j.tables[s.tbl.id];
        if (s.tbl.fixed) d.tables[s.tbl.id] = s.tbl.fixed.map((fx, ri) => [fx].concat((src[ri] || []).slice(-(s.tbl.heads.length - 1)).map(String)).concat(Array(s.tbl.heads.length).fill("")).slice(0, s.tbl.heads.length));
        else d.tables[s.tbl.id] = src.map((r) => (s.tbl.num ? [""] : []).concat((r || []).map(String)).concat(Array(s.tbl.heads.length).fill("")).slice(0, s.tbl.heads.length));
        nt++;
      });
      saveNow(); renderForm(); renderPreview();
      aiStatus("تم: كُتب " + nf + " حقلاً و" + nt + " جدولاً. راجع النصوص وأكمل الفارغ قبل التصدير.");
    } catch (e) {
      aiStatus(e.name === "AbortError" ? "أُوقف التوليد." : e.message === "NO_KEY" ? "أدخل مفتاح الذكاء الاصطناعي أولاً." : (e.message || String(e)), e.name !== "AbortError");
    } finally { aiCtl = null; setBusy(false); }
  }
  async function aiOne(k) {
    if (!aiReady()) return;
    const t = tpl(), ta = document.querySelector(`[data-ar-f="${CSS.escape(k)}"]`), cur = (ta && ta.value.trim()) || "", lb = k.split(":").slice(1).join(":");
    const notes = ($("ar-notes") || {}).value.trim();
    if (!cur && !notes) { aiStatus("اكتب في الحقل ملاحظات مختصرة (أو في مربع الملاحظات أعلاه) ثم اضغط «صِغ».", true); return; }
    aiCtl = new AbortController(); setBusy(true); aiStatus("جارٍ صياغة «" + lb + "»…"); let text = "";
    try {
      await App.ai.generate({ systemPrompt: SYS, signal: aiCtl.signal,
        request: `صِغ محتوى حقل «${lb}» في «${t.t}» بلغة إدارية رسمية موجزة (جملة إلى أربع جمل أو نقاط مفصولة بأسطر). أعد النص وحده بلا مقدمة.
${cur ? "ملاحظات الحقل:\n" + cur : ""}${notes ? "\nملاحظات التقرير العامة (استعمل منها ما يخص هذا الحقل فقط):\n" + notes : ""}`,
        onText: (c) => { text += c; if (ta) ta.value = text.replace(/^\s+/, ""); } });
      d.fields[k] = text.trim(); if (ta) ta.value = d.fields[k]; saveNow(); renderPreview(); aiStatus("تمت صياغة «" + lb + "». راجعها.");
    } catch (e) {
      if (ta) ta.value = cur; d.fields[k] = cur;
      aiStatus(e.name === "AbortError" ? "أُوقف التوليد." : (e.message || String(e)), e.name !== "AbortError");
    } finally { aiCtl = null; setBusy(false); }
  }
  function setBusy(on) { document.querySelectorAll('[data-ar-act="ai-all"],[data-ar-act="ai-one"]').forEach((b) => { b.disabled = on; }); const s = document.querySelector('[data-ar-act="ai-stop"]'); if (s) s.hidden = !on; }
  const saveNow = () => { try { localStorage.setItem(KEY + curId, JSON.stringify(d)); } catch (e) { /* ممتلئ */ } };

  /* ===== التصدير ===== */
  const fileName = () => App.docRender.cleanFileName(tpl().t + " " + (d.head.day || d.head.week || d.head.month || d.head.prep || "").replace(/\//g, "-"));
  async function exportWord() { try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ } App.docRender.exportWord(blocks(), fileName()); }

  let ready = false;
  function init() {
    if (ready || !$("ar-form")) return; ready = true;
    let last = ""; try { last = localStorage.getItem(KEY + "last") || ""; } catch (e) { /* */ }
    load(TPLS.some((x) => x.id === last) ? last : TPLS[0].id);
    const host = $("view-admreports");
    host.addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset.arH) { d.head[el.dataset.arH] = el.value; if (el.dataset.arH === "by" && !d.sign.by) d.sign.by = el.value; }
      else if (el.dataset.arF) d.fields[el.dataset.arF] = el.value;
      else if (el.dataset.arC) { const [tid, r, c] = el.dataset.arC.split("|"); d.tables[tid][+r][+c] = el.value; }
      else if (el.dataset.arS) d.sign[el.dataset.arS] = el.value;
      else if (el.id === "ar-notes") d.notes = el.value;
      else return;
      saveSoon();
    });
    host.addEventListener("change", (e) => {
      if (e.target.id !== "ar-tpl") return;
      saveNow(); load(e.target.value); try { localStorage.setItem(KEY + "last", curId); } catch (x) { /* */ }
      renderForm(); renderPreview();
    });
    host.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const a = b.dataset.arAct || b.id;
      if (a === "ai-all") return aiAll();
      if (a === "ai-one") return aiOne(b.dataset.k);
      if (a === "ai-stop") { if (aiCtl) aiCtl.abort(); return; }
      if (a === "ai-settings") { if (App.letters && App.letters.openAiSettings) App.letters.openAiSettings(); return; }
      if (a === "row-add") { const s = tpl().sec.find((x) => x.tbl && x.tbl.id === b.dataset.t); d.tables[b.dataset.t].push(s.tbl.heads.map(() => "")); saveNow(); renderForm(); return renderPreview(); }
      if (a === "row-del") { d.tables[b.dataset.t].splice(+b.dataset.r, 1); saveNow(); renderForm(); return renderPreview(); }
      if (a === "new") { if (!window.confirm("تُمسح مسودة هذا النموذج وتبدأ مسودة جديدة. متابعة؟")) return; d = defaults(tpl()); saveNow(); renderForm(); return renderPreview(); }
      if (a === "ar-word") return exportWord();
      if (a === "ar-print") return App.docRender.print(blocks(), fileName(), false);
      if (a === "ar-pdf") return App.docRender.print(blocks(), fileName(), true);
      if (a === "ar-copy") return ui.copyText(blocks().map((x) => x.text || (x.headers ? [x.headers.join(" | ")].concat(x.rows.map((r) => r.join(" | "))).join("\n") : "")).filter(Boolean).join("\n\n")).then(() => ui.toast("نُسخ نص التقرير"));
    });
  }
  function render() { init(); renderForm(); renderPreview(); }
  App.admReports = { init, render, TPLS, blocks: () => blocks(), _state: () => d, _load: load, _pct: pctOf };
})(window.App = window.App || {});
