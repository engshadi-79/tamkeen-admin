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
  /* ===== المعاينة بتصميم النموذج نفسه (ألوانه وجداوله وترتيبه) على صفحات الترويسة ===== */
  const cell = (v) => esc(String(v == null ? "" : v)).replace(/\n/g, "<br>");
  function formNodes() {
    const t = tpl(), h = d.head, N = [], el = (html) => { const w = document.createElement("div"); w.innerHTML = html.trim(); return w.firstElementChild; };
    N.push(el(`<div class="arf-title">${esc(t.t)}</div>`), el(`<div class="arf-code">${esc(t.code)}</div>`), el(`<div class="arf-per">الدورية: ${esc(t.per.split(" — ")[0])} | ${esc(t.purpose)}</div>`));
    const hv = t.head.map(([lb, k]) => [lb, h[k] || ""]);
    N.push(el(`<table class="arf-t arf-head"><colgroup><col style="width:21.4%"><col style="width:28.6%"><col style="width:21.4%"><col style="width:28.6%"></colgroup><tbody>${[0, 2, 4].map((i) => `<tr><th>${esc(hv[i][0])}</th><td>${cell(hv[i][1])}</td><th>${esc(hv[i + 1][0])}</th><td>${cell(hv[i + 1][1])}</td></tr>`).join("")}</tbody></table>`));
    t.sec.forEach((s, si) => {
      N.push(el(`<div class="arf-sec">${esc(s.t)}</div>`));
      if (s.f) N.push(el(`<table class="arf-t arf-fields"><colgroup><col style="width:33%"><col style="width:67%"></colgroup><tbody>${s.f.map((lb) => `<tr><th>${esc(lb)}</th><td>${cell(d.fields[fkey(si, lb)] || "")}</td></tr>`).join("")}</tbody></table>`));
      if (s.tbl) {
        const rows = (d.tables[s.tbl.id] || []).map((r) => pctOf(s, r));
        const minRows = s.tbl.fixed ? 0 : Math.max(rows.length, s.tbl.num ? (t.id === "AR-F01" ? 9 : Math.max(3, s.tbl.rows || 3)) : 1);
        const all = rows.concat(Array.from({ length: Math.max(0, minRows - rows.length) }, () => s.tbl.heads.map(() => "")));
        N.push(el(`<table class="arf-t arf-data"><thead><tr>${s.tbl.heads.map((x, ci) => `<th${s.tbl.num && ci === 0 ? ' class="arf-n"' : ""}>${esc(x)}</th>`).join("")}</tr></thead><tbody>${all.map((r, ri) => `<tr>${s.tbl.heads.map((x, ci) => (s.tbl.num && ci === 0) ? `<td class="arf-n">${ri + 1}</td>` : (s.tbl.fixed && ci === 0) ? `<th>${esc(r[0])}</th>` : `<td>${cell(r[ci])}</td>`).join("")}</tr>`).join("")}</tbody></table>`));
      }
      if (s.note) N.push(el(`<div class="arf-note">${esc(s.note)}</div>`));
    });
    if (t.note) N.push(el(`<div class="arf-note">${esc(t.note)}</div>`));
    N.push(el(`<div class="arf-sec">الإعداد والمراجعة والاعتماد</div>`));
    const sg = t.id === "AR-F01" ? ["", "", ""] : ["الاسم والتوقيع: ", "الاسم والتوقيع: ", "الاسم والتوقيع: "], dt = t.id === "AR-F01" ? "" : "التاريخ: ";
    N.push(el(`<table class="arf-t arf-data"><thead><tr><th>معدّ التقرير</th><th>المسؤول المباشر</th><th>جهة الاعتماد</th></tr></thead><tbody><tr><td>${esc(sg[0] + (d.sign.by || ""))}</td><td>${esc(sg[1] + (d.sign.boss || ""))}</td><td>${esc(sg[2] + (d.sign.approve || ""))}</td></tr><tr><td>${esc(dt + (d.head.prep || ""))}</td><td>${esc(dt)}</td><td>${esc(dt)}</td></tr></tbody></table>`));
    return N;
  }
  /* توزيع العناصر على صفحات الترويسة؛ الجدول الطويل يُقسَم بين الصفحات مع تكرار رأسه */
  function paginateForm(container, nodes) {
    container.innerHTML = "";
    const newPage = () => { const p = document.createElement("div"); p.className = "lh-page arf-page"; const b = document.createElement("div"); b.className = "lh-body arf-body"; p.appendChild(b); container.appendChild(p); return b; };
    const over = (b) => b.scrollHeight > b.clientHeight + 1;
    let body = newPage(), pages = 1;
    nodes.forEach((n) => {
      body.appendChild(n);
      if (!over(body)) return;
      if (n.tagName === "TABLE" && n.tBodies[0] && n.tBodies[0].rows.length > 1) {
        const rows = [...n.tBodies[0].rows]; n.tBodies[0].innerHTML = "";
        let cur = n;
        rows.forEach((r) => {
          cur.tBodies[0].appendChild(r);
          if (over(body) && cur.tBodies[0].rows.length > 1) { r.remove(); body = newPage(); pages++; cur = n.cloneNode(false); if (n.tHead) cur.appendChild(n.tHead.cloneNode(true)); n.querySelectorAll("colgroup").forEach((cg) => cur.insertBefore(cg.cloneNode(true), cur.firstChild)); cur.appendChild(document.createElement("tbody")); body.appendChild(cur); cur.tBodies[0].appendChild(r); }
        });
        return;
      }
      if (body.children.length > 1) { n.remove(); body = newPage(); pages++; body.appendChild(n); }
    });
    return pages;
  }
  function renderPreview() {
    const host = $("ar-preview"); if (!host) return;
    const n = paginateForm(host, formNodes());
    const pc = $("ar-pages"); if (pc) pc.textContent = App.docRender ? App.docRender.pageCountLabel(n) : n + " صفحات";
  }
  function printForm(asPdf) {
    const root = $("print-root"); if (!root) return;
    document.body.classList.add("printing");
    paginateForm(root, formNodes());
    const title = document.title; document.title = fileName();
    const cleanup = () => { document.body.classList.remove("printing"); root.innerHTML = ""; document.title = title; window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    setTimeout(() => window.print(), 80);
    ui.toast(asPdf ? "اختر «حفظ بتنسيق PDF» ومقاس الورق Letter بدون هوامش" : "اختر الطابعة، ومقاس الورق Letter بدون هوامش");
  }

  /* ===== Word: يُملأ ملف النموذج الأصلي نفسه (assets/admforms) فيبقى تنسيقه وترويسته كما هما تماماً ===== */
  const WNS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const norm = (s) => String(s || "").replace(/\s+/g, " ").replace(/[إأآ]/g, "ا").trim();
  async function fillDocx() {
    if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
    const t = tpl(), res = await fetch("assets/admforms/" + t.id + ".docx?v=1");
    if (!res.ok) throw new Error("تعذّر تحميل ملف النموذج");
    const zip = await window.JSZip.loadAsync(await res.arrayBuffer());
    const xml = new DOMParser().parseFromString(await zip.file("word/document.xml").async("string"), "application/xml");
    const q = (n, tag) => [...n.getElementsByTagNameNS(WNS, tag)];
    const kids = (n, tag) => [...n.childNodes].filter((c) => c.namespaceURI === WNS && c.localName === tag);
    const txt = (n) => q(n, "t").map((x) => x.textContent).join("");
    /* نص في خلية: أول فقرة فيها تحتفظ بخصائصها، وكل سطر فقرة، والخط كخط النموذج */
    function setCell(tc, text, append) {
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
    }
    const hv = new Map(t.head.map(([lb, k]) => [norm(lb), d.head[k] || ""]));
    const fv = new Map(); t.sec.forEach((s, si) => (s.f || []).forEach((lb) => fv.set(norm(lb), d.fields[fkey(si, lb)] || "")));
    q(xml, "tbl").forEach((tbl) => {
      const trs = kids(tbl, "tr"); if (!trs.length) return;
      const cellsOf = (tr) => kids(tr, "tc"), head = cellsOf(trs[0]).map((c) => norm(txt(c)));
      // جدول بيانات: صفه الأول عناوين أحد جداول النموذج
      const s = t.sec.find((x) => x.tbl && x.tbl.heads.length === head.length && x.tbl.heads.every((h2, i) => norm(h2) === head[i]));
      if (s) {
        const rows = (d.tables[s.tbl.id] || []).map((r) => pctOf(s, r));
        if (s.tbl.fixed) { trs.slice(1).forEach((tr) => { const cs = cellsOf(tr), r = rows.find((x) => norm(x[0]) === norm(txt(cs[0]))); if (r) cs.forEach((c, ci) => { if (ci) setCell(c, r[ci] || ""); }); }); return; }
        const data = rows.filter((r) => r.some((c, ci) => String(c || "").trim() && !(s.tbl.num && ci === 0)));
        let body = trs.slice(1);
        while (body.length < data.length) { const cl = body[body.length - 1].cloneNode(true); tbl.appendChild(cl); body.push(cl); }
        data.forEach((r, ri) => cellsOf(body[ri]).forEach((c, ci) => { if (s.tbl.num && ci === 0) setCell(c, String(ri + 1)); else setCell(c, r[ci] || ""); }));
        return;
      }
      // جدول الاعتماد
      if (head.join("|") === ["معدّ التقرير", "المسؤول المباشر", "جهة الاعتماد"].map(norm).join("|")) {
        const vals = [d.sign.by, d.sign.boss, d.sign.approve];
        if (trs[1]) cellsOf(trs[1]).forEach((c, ci) => { if (vals[ci]) setCell(c, vals[ci], /الاسم/.test(txt(c))); });
        if (trs[2] && d.head.prep) { const c0 = cellsOf(trs[2])[0]; if (c0) setCell(c0, d.head.prep, /التاريخ/.test(txt(c0))); }
        return;
      }
      // جداول (عنوان | قيمة): الترويسة والحقول النصية
      trs.forEach((tr) => { const cs = cellsOf(tr); cs.forEach((c, ci) => { const k = norm(txt(c)), nx = cs[ci + 1]; if (!nx || norm(txt(nx))) return; if (hv.has(k)) setCell(nx, hv.get(k)); else if (fv.has(k)) setCell(nx, fv.get(k)); }); });
    });
    zip.file("word/document.xml", new XMLSerializer().serializeToString(xml));
    return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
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
        ${itemsTbl(t) ? `<p class="cc-note">اكتب كل معاملة في سطر مستقل؛ يضع كل سطر في صف «${esc(itemsTbl(t).heads[1])}» ويولّد له بقية الأعمدة (${esc(itemsTbl(t).heads.slice(2).join("، "))}).</p>` : ""}
        <textarea id="ar-notes" rows="${itemsTbl(t) ? 7 : 4}" placeholder="${itemsTbl(t) ? "اكتب كل معاملة في سطر مستقل، مثال:&#10;استلام 3 مراسلات من الجمعية&#10;اجتماع مع المدربين حول الجدول&#10;تأخر توريد الأقمشة" : "اكتب ملاحظاتك المختصرة عمّا حدث، مثال: استلمنا 3 مراسلات من الجمعية، اجتماع مع المدربين حول الجدول، تأخر توريد الأقمشة، 12 حاضراً من 14 موظفاً…"}">${esc(d.notes || "")}</textarea>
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
  /* الحالة تظهر في مربع الذكاء أعلى النموذج، فنُظهر الأخطاء أيضاً كإشعار حتى لا تضيع عمّن يضغط «صِغ» في أسفل الصفحة */
  const aiStatus = (txt, bad) => { const el = $("ar-ai-status"); if (el) { el.textContent = txt; el.classList.toggle("bad", !!bad); } if (bad && ui.toast) ui.toast(txt); };

  /* ===== الذكاء الاصطناعي ===== */
  const SYS = "أنت كاتب تقارير إدارية في مركز تدريب ضمن مشروع تنموي في قطاع غزة. اكتب بالعربية الفصحى بلغة إدارية رسمية موجزة ودقيقة، بجمل خبرية قصيرة أو نقاط. لا تخترع أرقاماً أو أسماء أو تواريخ لم تُذكر في الملاحظات؛ ما لا تعرفه اتركه فارغاً. لا تستعمل التنسيق (لا نجوم ولا عناوين ماركداون).";
  /* جدول «المعاملات»: كل سطر من الملاحظات صف، يوضع نصه كما كُتب في عمود العمل/المعاملة ويُولَّد الباقي */
  const itemsTbl = (t) => { const s = t.sec.find((x) => x.tbl && x.tbl.items); return s ? s.tbl : null; };
  const itemLines = (notes) => String(notes || "").split(/\n+/).map((x) => x.replace(/^\s*(?:[-–•*]+|\d+\s*[.)\-])\s*/, "").trim()).filter(Boolean);
  function schemaText(t, lines) {
    const L = [];
    t.sec.forEach((s, si) => {
      if (s.f) s.f.forEach((lb) => L.push(`- حقل "${fkey(si, lb)}": ${lb} (ضمن ${s.t})`));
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
  async function aiAll() {
    const notes = ($("ar-notes") || {}).value.trim(); d.notes = notes;
    if (!notes) { aiStatus("اكتب ملاحظاتك المختصرة أولاً.", true); return; }
    if (!aiReady()) return;
    const t = tpl(), lines = itemsTbl(t) ? itemLines(notes) : [], filled = Object.values(d.fields).some((x) => String(x || "").trim());
    if (filled && !window.confirm("ستُستبدل نصوص الحقول والجداول الحالية بما يولّده الذكاء الاصطناعي. متابعة؟")) return;
    aiCtl = new AbortController(); setBusy(true); aiStatus("جارٍ الكتابة…"); let text = "";
    const request = `املأ «${t.t}» (${t.code}) — الدورية: ${t.per}. الغرض: ${t.purpose}
بيانات الترويسة: ${t.head.map(([lb, k]) => lb + ": " + (d.head[k] || "—")).join("؛ ")}
ملاحظات المعدّ (المصدر الوحيد للمعلومات):
${notes}

أعد JSON فقط بهذا الشكل: {"fields": {"<معرّف الحقل>": "النص"}, "tables": {"<معرّف الجدول>": [["قيمة العمود الأول", "..."], ...]}}
الحقول والجداول المطلوبة:
${schemaText(t, lines)}
${lines.length ? "المعاملات بالترتيب:\n" + lines.map((l, i) => (i + 1) + ". " + l).join("\n") + "\n" : ""}- اكتب في كل حقل جملة إلى أربع جمل أو نقاطاً مفصولة بأسطر، مما ورد في الملاحظات.
- الجداول: صف لكل عنصر مذكور في الملاحظات، بلا عمود «م». الخلية التي لا تعرف قيمتها اتركها "".
- الحقل الذي لا تتناوله الملاحظات اتركه "".`;
    try {
      await App.ai.generate({ request, systemPrompt: SYS, signal: aiCtl.signal, onText: (c) => { text += c; aiStatus("جارٍ الكتابة… " + text.length + " حرفاً"); } });
      const j = jsonOf(text); let nf = 0, nt = 0;
      Object.keys(j.fields || {}).forEach((k) => { if (t.sec.some((s, si) => s.f && s.f.some((lb) => fkey(si, lb) === k))) { d.fields[k] = String(j.fields[k] || "").trim(); if (d.fields[k]) nf++; } });
      t.sec.forEach((s) => {
        if (!s.tbl || !Array.isArray((j.tables || {})[s.tbl.id])) return;
        const src = j.tables[s.tbl.id];
        if (s.tbl.items && lines.length) { const w = s.tbl.heads.length, n = w - 2; d.tables[s.tbl.id] = lines.map((ln, i) => [""].concat([ln]).concat((src[i] || []).map(String).slice(-n)).concat(Array(w).fill("")).slice(0, w)); }
        else if (s.tbl.fixed) d.tables[s.tbl.id] = s.tbl.fixed.map((fx, ri) => [fx].concat((src[ri] || []).slice(-(s.tbl.heads.length - 1)).map(String)).concat(Array(s.tbl.heads.length).fill("")).slice(0, s.tbl.heads.length));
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
  function setBusy(on) { document.querySelectorAll('[data-ar-act="ai-all"],[data-ar-act="ai-one"]').forEach((b) => { b.disabled = on; }); const s = document.querySelector('[data-ar-act="ai-stop"]'); if (s) s.hidden = !on; }
  const saveNow = () => { try { localStorage.setItem(KEY + curId, JSON.stringify(d)); } catch (e) { /* ممتلئ */ } };

  /* ===== التصدير ===== */
  const fileName = () => App.docRender.cleanFileName(tpl().t + " " + (d.head.day || d.head.week || d.head.month || d.head.prep || "").replace(/\//g, "-"));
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
      if (a === "ar-print") return printForm(false);
      if (a === "ar-pdf") return printForm(true);
      if (a === "ar-copy") return ui.copyText(blocks().map((x) => x.text || (x.headers ? [x.headers.join(" | ")].concat(x.rows.map((r) => r.join(" | "))).join("\n") : "")).filter(Boolean).join("\n\n")).then(() => ui.toast("نُسخ نص التقرير"));
    });
  }
  function render() { init(); renderForm(); renderPreview(); }
  App.admReports = { init, render, TPLS, blocks: () => blocks(), fillDocx: () => fillDocx(), _state: () => d, _load: load, _pct: pctOf };
})(window.App = window.App || {});
