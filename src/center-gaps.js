/* البيانات الناقصة في سجل الطالب وإكمالها — جزء من «أوامر نظام المركز» (center-cmd.js)، فُصل في ملف مستقل.
   يأخذ من الملف الأصلي ما يحتاجه (c)، ويصل إلى بقية الأجزاء عبر (link). */
(function (App) {
  App.centerParts = App.centerParts || {};
  App.centerParts.gaps = function (c0, link) {
  const { ui, esc, SCHEMA, clean, digits, phoneNorm, fmtSheet, norm, state, filterField, trackOpts, courseOpts, optLabel, buildSelection, 
    dataTable, visibleRows, estimateReads, requireAgent15, render, refreshStatus, stageK, runCommands } = c0;
  const scopeSummaryText = (...a) => link.scopeSummaryText(...a);

  /* ===== بيانات ناقصة في سجل الطالب بنظام المركز (حقول فارغة في صفحة تعديل الطالب) =====
     الأداة تنقل صفحة تعديل كل طالب كما هي، فالفراغ هنا فراغ في النظام نفسه لا في الأداة. تتطلب «كل بيانات الطالب» (قراءة صفحة لكل طالب). */
  const GAP_SKIP = new Set(["track_id", "student_number", "status", "full_name", "national_id", "gender", "phone_1", "notes"]);
  const GAP_DEFAULT = ["marital_status", "birth_date", "current_address", "governorate_id", "education_level"];
  const gapFieldList = () => (SCHEMA().createStudent.fields || []).filter((f) => !GAP_SKIP.has(f.name) && /^(text|select|date|textarea|number)$/.test(f.type));
  const gapSelected = () => { const c = state.gaps, all = gapFieldList().map((f) => f.name); return (c.fields || GAP_DEFAULT).filter((n) => all.includes(n)); };
  /* فارغ = لا شيء، أو شَرطة بأي شكل («-» «--» «–» «—» «ـ»)، أو نقطة/شرطة سفلية، أو null / N/A — كلها تُعدّ ناقصة وتحتاج تعبئة */
  const isBlankCell = (v) => { const t = clean(v); return !t || /^[\s\-‐-―−ـ_.\/\\]+$/.test(t) || /^(null|undefined|n\/?a|none)$/i.test(t); };
  /* عمود الحقل في جدول التفاصيل: تطابق التسمية ثم احتواؤها (تسميات نموذج التعديل قد تختلف قليلاً عن لقطة الإضافة) */
  function gapCol(heads, f) {
    const k = norm(f.label); let i = heads.findIndex((h) => norm(h) === k);
    if (i < 0) i = heads.findIndex((h) => { const n = norm(h); return n.length >= 4 && (n.includes(k) || k.includes(n)); });
    return i;
  }
  /* ===== إكمال الفراغ من ملف «تصدير Excel» (بيانات المتقدم) =====
     حقول مثل «الحالة الاجتماعية» تُحفظ في سجل المتقدم لا في سجل الطالب، فتظهر فارغة في صفحة الطالب. ملف «تصدير Excel» من صفحة الطلاب
     يضم أعمدة الطالب وأعمدة المتقدم معاً، فيُقرأ على الجهاز وتُكمَّل به الخلايا الفارغة (بالهوية أو رقم الطالب). في ذاكرة الصفحة فقط. */
  const EXPORT_MAP = {   // حقل الطالب ← [عمود الطالب في التصدير، عمود المتقدم]
    marital_status: ["الحالة الاجتماعية", "الحالة الاجتماعية للمتقدم"], phone_2: ["الجوال 2", "جوال المتقدم 2"], birth_date: ["تاريخ الميلاد", "تاريخ ميلاد المتقدم"],
    health_status: ["الحالة الصحية", "الوضع الصحي للمتقدم"], governorate_id: ["المحافظة", "محافظة المتقدم"], population_community_id: ["التجمع السكاني", "تجمع المتقدم"],
    displacement_status: ["حالة النزوح", "حالة نزوح المتقدم"], residence_type_id: ["نوع الإقامة", "نوع إقامة المتقدم"], current_address: ["العنوان الحالي", "عنوان المتقدم"],
    family_members_count: ["عدد أفراد الأسرة", "عدد أفراد أسرة المتقدم"], breadwinner_status: ["معيل الأسرة", "معيل أسرة المتقدم"], employment_status: ["حالة العمل", "حالة عمل المتقدم"],
    income_type_id: ["مستوى الدخل", "دخل المتقدم"], education_level: ["المستوى التعليمي", "تعليم المتقدم"], specialization: ["التخصص", "تخصص المتقدم"],
  };
  const fieldLabelOf = (name) => ((gapFieldList().find((f) => f.name === name) || {}).label) || name;
  async function enrichLoad(file) {
    const wb = await App.centerXl.readWorkbook(file);
    const sh = wb.sheets.find((s) => s.heads.some((h) => clean(h) === "رقم الهوية")) || wb.sheets[0];
    const H = sh.heads.map(clean), ix = (n) => H.indexOf(n), iId = ix("رقم الهوية");
    if (iId < 0) throw new Error("لا عمود «رقم الهوية» في الملف. استعمل ملف «تصدير Excel» من صفحة «الطلاب المعتمدون» في نظام المركز.");
    const fields = Object.keys(EXPORT_MAP).map((name) => ({ name, s: ix(EXPORT_MAP[name][0]), a: ix(EXPORT_MAP[name][1]) })).filter((f) => f.s >= 0 || f.a >= 0);
    if (!fields.some((f) => f.a >= 0)) throw new Error("الملف بلا أعمدة «المتقدم» (مثل «الحالة الاجتماعية للمتقدم»)، فلا يُكمل شيئاً. صدّر الملف من صفحة الطلاب بالزر «تصدير Excel» نفسه.");
    const iN = ix("اسم الطالب"), iS = ix("رقم الطالب"), iP = ix("الجوال 1"), iG = ix("المجموعة الحالية"), iC = ix("الدورة الحالية"), iT = ix("المسار الحالي"), iSex = ix("الجنس"), iH = ix("هوية المتقدم");
    const byId = new Map(), byStu = new Map(), list = [];
    sh.rows.forEach((r) => {
      const id = digits(r[iId]) || (iH >= 0 ? digits(r[iH]) : ""), stu = iS >= 0 ? clean(r[iS]) : "";
      if (!id && !stu) return;
      const e = { name: iN >= 0 ? clean(r[iN]) : "", id, stu, phone: iP >= 0 ? phoneNorm(r[iP]) : "", group: iG >= 0 ? clean(r[iG]) : "", course: iC >= 0 ? clean(r[iC]) : "", track: iT >= 0 ? clean(r[iT]) : "", sex: iSex >= 0 ? clean(r[iSex]) : "", v: {} };
      fields.forEach((f) => { e.v[f.name] = { s: f.s >= 0 ? clean(r[f.s]) : "", a: f.a >= 0 ? clean(r[f.a]) : "" }; });
      list.push(e); if (id) byId.set(id, e); if (stu) byStu.set(stu, e);
    });
    if (!list.length) throw new Error("لا طلاب في الملف.");
    return { name: file.name, at: new Date(), list, byId, byStu, fields: fields.map((f) => f.name), n: list.length };
  }
  const enrichOf = (id, stu) => state.enrich && ((id && state.enrich.byId.get(id)) || (stu && state.enrich.byStu.get(stu))) || null;
  const enrichVal = (e, name) => { const v = e && e.v[name]; return !v ? "" : !isBlankCell(v.s) ? v.s : !isBlankCell(v.a) ? v.a : ""; };
  /* جدول نتيجة ← نسخة تُكمَّل خلاياه الفارغة من الملف (لا تغيّر ما فيه قيمة) */
  function enrichResult(r) {
    if (!state.enrich || !r || r.type !== "list") return r;
    const heads = r.heads || [], iI = heads.indexOf("رقم الهوية"), iS = heads.indexOf("رقم الطالب");
    if (iI < 0 && iS < 0) return r;
    const cols = gapFieldList().map((f) => ({ f, c: gapCol(heads, f) })).filter((x) => x.c >= 0 && state.enrich.fields.includes(x.f.name));
    if (!cols.length) return r;
    let n = 0;
    const rows = r.rows.map((x) => {
      const cells = x.cells, en = enrichOf(iI >= 0 ? digits(cells[iI]) : "", iS >= 0 ? clean(cells[iS]) : ""); if (!en) return x;
      let ch = null; cols.forEach(({ f, c }) => { if (isBlankCell(cells[c])) { const v = enrichVal(en, f.name); if (v) { ch = ch || cells.slice(); ch[c] = v; n++; } } });
      return ch ? Object.assign({}, x, { cells: ch }) : x;
    });
    return Object.assign({}, r, { rows, enriched: (r.enriched || 0) + n });
  }
  function enrichCard() {
    const e = state.enrich;
    return `<details class="cc-adv cc-enrich" data-open="enrich" ${state.open.enrich || e || state.enrichErr ? "open" : ""}><summary><span>إكمال الفراغ من ملف «تصدير Excel»</span>${e ? `<span class="cc-badge on">${ui.fmt(e.n)}</span>` : ""}<small>الحالة الاجتماعية وغيرها من بيانات المتقدم</small></summary>
      <p class="cc-note">حقول مثل «الحالة الاجتماعية» محفوظة في سجل <b>المتقدم</b> لا في سجل الطالب، فتظهر فارغة في صفحة الطالب وفي هذه التقارير. زر «تصدير Excel» في صفحة الطلاب بنظام المركز يضمها كلها. ارفع ملفه هنا فتُكمَّل به الخلايا الفارغة (بالهوية أو رقم الطالب). يُقرأ على جهازك فقط ويُمسح بإغلاق الصفحة.</p>
      <div class="cc-row"><label class="cc-chk"><input type="checkbox" data-enr="auto" ${state.enrichAuto ? "checked" : ""}> <span>أكمل تلقائياً من النظام عند تنفيذ التقرير (طلب واحد لكل دورة أو مسار)</span></label>
        <button type="button" class="btn secondary small" data-cc="enrich-now" ${canExport() && !state.busy ? "" : "disabled"} title="يجلب ملف التصدير من نظام المركز الآن بالمرشحات المختارة">اجلب الآن من النظام</button></div>
      <p class="cc-note">${canExport() ? "✓ إضافة «وكيل تمكين» عندك تدعم الجلب التلقائي (" + esc(App.centerAgent.version()) + ")." : (App.centerAgent && App.centerAgent.isReady() && App.centerAgent.version() ? "⚠ إضافتك (" + esc(App.centerAgent.version()) + ") قديمة: حدّثها إلى 1.5.8 لتفعيل الجلب التلقائي، أو ارفع الملف يدوياً أدناه." : "الجلب التلقائي يعمل عبر إضافة «وكيل تمكين» (1.5.8 فأحدث)؛ ويمكنك رفع الملف يدوياً أدناه.")}</p>
      <label class="cc-field cc-wide"><span>أو ارفع ملف التصدير يدوياً (.xlsx)</span><input type="file" id="cc-enrich-file" accept=".xlsx"></label>
      ${state.enrichErr ? `<p class="cc-alert err" role="alert">⚠ ${esc(state.enrichErr)}</p>` : ""}
      ${e ? `<p class="cc-note">الملف: <b>${esc(e.name)}</b> · ${ui.fmt(e.n)} طالباً · تُكمَّل: ${esc(e.fields.map(fieldLabelOf).join("، "))} <button type="button" class="cc-link" data-cc="enrich-clear">إزالة الملف</button></p>` : ""}</details>`;
  }
  /* ===== جلب ملف التصدير تلقائياً من نظام المركز (إضافة 1.5.8 فأحدث): طلب واحد لكل دورة/مسار بدل صفحة لكل طالب ===== */
  const agentHas = (min) => {
    const v = String((App.centerAgent && App.centerAgent.isReady() && App.centerAgent.version()) || ""), n = v.split(".").map(Number);
    return n.length >= 3 && (n[0] > 1 || (n[0] === 1 && (n[1] > 5 || (n[1] === 5 && n[2] >= min))));
  };
  const canExport = () => agentHas(8);
  function enrichMerge(a, b) {
    if (!a) return b; if (!b) return a;
    const m = new Map(); [a.list, b.list].forEach((arr) => arr.forEach((e) => m.set(e.id || "S:" + e.stu, e)));
    const list = [...m.values()], byId = new Map(), byStu = new Map();
    list.forEach((e) => { if (e.id) byId.set(e.id, e); if (e.stu) byStu.set(e.stu, e); });
    return { name: b.name, at: new Date(), list, byId, byStu, fields: [...new Set(a.fields.concat(b.fields))], n: list.length };
  }
  const b64File = (b64, name) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], name || "students-export.xlsx"); };
  /* plan = [{params, label}] ← أوامر تصدير؛ يضمّ الناتج إلى state.enrich ويعيد { all, fresh } (fresh = ما جُلب الآن فقط) */
  async function enrichFromSystem(plan) {
    if (!canExport()) {
      const v = (App.centerAgent && App.centerAgent.isReady() && App.centerAgent.version()) || "";
      throw new Error(v ? "جلب ملف التصدير تلقائياً يحتاج إضافة «وكيل تمكين» بالإصدار 1.5.8 فأحدث (عندك " + v + "). حدّثها من تنبيه التحديث، أو ارفع ملف التصدير يدوياً." : "جلب ملف التصدير تلقائياً يعمل عبر إضافة «وكيل تمكين» (1.5.8 فأحدث)؛ أو ارفع الملف يدوياً.");
    }
    const res = await runCommands(plan.map((p) => ({ type: "export", label: p.label, params: p.params })), { noCache: true, noGroup: true });
    let fresh = null;
    for (const r of res) {
      if (!r) continue;
      if (r.error) throw new Error(r.error);
      if (r.type !== "export" || !r.b64) throw new Error("لم يرجع الوكيل ملف تصدير. إن كانت إضافتك قديمة فحدّثها إلى 1.5.8.");
      fresh = enrichMerge(fresh, await enrichLoad(b64File(r.b64, r.name)));
    }
    if (!fresh) throw new Error("لم يرجع النظام ملف تصدير.");
    fresh.name = "نظام المركز (جُلب تلقائياً)";
    state.enrich = enrichMerge(state.enrich, fresh); state.enrich.name = "نظام المركز (جُلب تلقائياً)";
    return { all: state.enrich, fresh };
  }
  /* هل يكفي ما في الذاكرة لهذه النتائج؟ (≥98% من طلابها موجودون) */
  function enrichCovers(results) {
    if (!state.enrich) return false;
    let n = 0, hit = 0;
    (results || []).filter((r) => r && r.type === "list").forEach((r) => { const iI = (r.heads || []).indexOf("رقم الهوية"); if (iI < 0) return; r.rows.forEach((x) => { n++; if (state.enrich.byId.has(digits(x.cells[iI]))) hit++; }); });
    return n > 0 && hit / n >= 0.98;
  }
  const needsEnrich = (results) => (results || []).some((r) => r && r.type === "list" && gapFieldList().some((f) => gapCol(r.heads || [], f) >= 0));
  function gapsExportPlan(cfg) {
    const c = cfg || state.gaps, common = c.status ? { status: c.status } : {}, stageKeys = (c.stages || []).map((t) => stageK(t) || t);
    if (stageKeys.length) {
      const courses = courseOpts().filter((x) => stageKeys.includes(x.stage) && (!c.tracks.length || c.tracks.includes(x.track)));
      if (!courses.length) throw new Error("لا توجد دورة تجمع المسار والمرحلة المختارين.");
      return courses.map((x) => ({ params: Object.assign({}, common, { training_course_id: x.v }), label: x.t }));
    }
    if (!c.tracks.length) return [{ params: Object.assign({}, common), label: "كل الطلاب" }];
    return trackOpts().map((o) => String(o.v)).filter((id) => c.tracks.includes(id)).map((id) => ({ params: Object.assign({}, common, { track_id: id }), label: optLabel("track_id", id) }));
  }
  function gapsListsFrom(e) {
    const fs = gapFieldList().filter((f) => e.fields.includes(f.name)), lab = fs.map((f) => f.label);
    const heads = ["الاسم", "رقم الطالب", "رقم الهوية", "الجوال", "المجموعة", "الدورة", "المسار", "الجنس"].concat(lab);
    return [{ heads, label: "", rows: e.list.map((x) => ({ cells: [x.name, x.stu, x.id, x.phone, x.group, x.course, x.track || "", x.sex || "(غير محدد)"].concat(fs.map((f) => (x.v[f.name] || {}).s || "")) })) }];
  }
  async function enrichNow() {
    state.busy = true; state.resultError = ""; state.enrichErr = ""; state.progress = ""; render(); refreshStatus();
    try {
      const plan = state.mode === "gaps" ? gapsExportPlan() : buildSelection().map((x) => ({ params: x.command.params, label: x.label }));
      await enrichFromSystem(plan);
      if (state.results) state.results = Object.assign({}, state.results, { results: state.results.results.map(enrichResult) });
      ui.toast("أُكمل الفراغ من بيانات المتقدم (" + ui.fmt(state.enrich.n) + " طالباً في الذاكرة)");
    } catch (err) { state.enrichErr = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  /* من قوائم نتائج (heads/rows) ← إحصاء الحقول الفارغة. المقروء = من له «الجنس» (حقل مطلوب فلا يُترك فارغاً) فمن لم تُقرأ بياناته لا يُعدّ ناقصاً */
  function gapStats(lists, fields) {
    const per = fields.map((f) => ({ f, blank: 0, filled: 0, viaApp: 0, found: !!(state.enrich && state.enrich.fields.includes(f.name)) })), rows = new Map();
    let total = 0, unread = 0;
    lists.forEach((l) => {
      const heads = l.heads || [], cols = fields.map((f) => gapCol(heads, f)), gi = heads.findIndex((h) => norm(h) === norm("الجنس"));
      const at = (h) => heads.indexOf(h), iN = at("الاسم"), iI = at("رقم الهوية"), iP = at("الجوال"), iG = at("المجموعة"), iS = at("رقم الطالب"), iC = at("الدورة"), iT = at("المسار");
      cols.forEach((c, k) => { if (c >= 0) per[k].found = true; });
      (l.rows || []).forEach((x) => {
        const cells = x.cells || x, key = (iS >= 0 && clean(cells[iS])) || (iI >= 0 && digits(cells[iI])) + "|" + (iN >= 0 ? clean(cells[iN]) : "");
        if (rows.has(key)) return;
        total++;
        const read = gi >= 0 ? !isBlankCell(cells[gi]) : cols.some((c) => c >= 0 && !isBlankCell(cells[c]));
        if (!read) { unread++; rows.set(key, null); return; }
        const miss = [], vals = fields.map(() => ""), en = enrichOf(iI >= 0 ? digits(cells[iI]) : "", iS >= 0 ? clean(cells[iS]) : "");
        cols.forEach((c, k) => {
          if (c < 0 && !per[k].found) return;
          let blank = c < 0 ? true : isBlankCell(cells[c]);
          if (!blank) vals[k] = clean(cells[c]);
          else if (en && enrichVal(en, fields[k].name)) { blank = false; vals[k] = enrichVal(en, fields[k].name); per[k].viaApp++; }
          if (blank) { per[k].blank++; miss.push(fields[k].label); } else per[k].filled++;
        });
        rows.set(key, { name: iN >= 0 ? clean(cells[iN]) : "", id: iI >= 0 ? digits(cells[iI]) : "", phone: iP >= 0 ? phoneNorm(cells[iP]) : "", stu: iS >= 0 ? clean(cells[iS]) : "", group: iG >= 0 ? clean(cells[iG]) : "", course: (iC >= 0 ? clean(cells[iC]) : "") || l.label || "", track: iT >= 0 ? clean(cells[iT]) : "", vals, missing: miss });
      });
    });
    const list = [...rows.values()].filter(Boolean);
    return { per, total, read: list.length, unread, list, withGaps: list.filter((r) => r.missing.length) };
  }
  /* تنبيه في «تقرير جاهز»: أي حقل فارغ في النظام نفسه (فلا يُظنّ عطلاً في الأداة) */
  function gapNote(lists) {
    const fs = gapFieldList(), st = gapStats(lists.map((r) => ({ heads: r.heads, rows: visibleRows(r), label: r.label })), fs);
    if (!st.read) return "";
    const hit = st.per.filter((p) => p.found && p.blank).sort((a, b) => b.blank - a.blank);
    if (!hit.length) return "";
    const pct = (p) => Math.round((p.blank / st.read) * 100);
    return `<div class="cc-alert warn cc-gapnote" role="status"><span>ℹ️ <b>حقول فارغة في نظام المركز نفسه</b> (الأداة تنقل صفحة تعديل الطالب كما هي، فالفراغ ليس عطلاً فيها): ${hit.slice(0, 6).map((p) => `«${esc(p.f.label)}» عند <b>${ui.fmt(p.blank)}</b> من ${ui.fmt(st.read)} (${pct(p)}%)`).join(" · ")}${hit.length > 6 ? " …" : ""}.${st.unread ? ` لم تُقرأ بيانات ${ui.fmt(st.unread)} طالباً فلم يُحسبوا.` : ""}${state.enrich ? "" : " <b>تنبيه:</b> بعض هذه الحقول (كالحالة الاجتماعية) محفوظة في سجل «المتقدم»؛ ارفع ملف «تصدير Excel» من صفحة الطلاب لإكمالها."}</span><button type="button" class="btn secondary small" data-cc="go-gaps">من هم الناقصون؟ ← أداة «بيانات ناقصة»</button></div>`;
  }
  function gapsView() {
    const c = state.gaps, sel = new Set(gapSelected());
    const n = estimateReads("run-gaps");
    return `<section class="cc-card" id="cc-gaps">
      <header class="cc-card-h"><h3>بيانات ناقصة في النظام</h3><p>يقرأ صفحة تعديل كل طالب ويعدّ الحقول الفارغة في <b>نظام المركز نفسه</b>، ثم يعرض من ينقصه أي حقل لتُكمل بياناته. للقراءة فقط — لا يُكتب شيء في النظام.</p></header>
      <div class="cc-card-b">
        <fieldset class="cc-fs cc-wide"><legend>الحقول المطلوب فحصها <em>${ui.fmt(sel.size)}</em></legend>
          <div class="cc-chips">${gapFieldList().map((f) => `<label class="cc-chk"><input type="checkbox" data-gaps="f:${esc(f.name)}" ${sel.has(f.name) ? "checked" : ""}> <span>${esc(f.label)}</span></label>`).join("")}</div>
          <div class="cc-row"><button type="button" class="cc-link" data-cc="gaps-all">تحديد الكل</button><button type="button" class="cc-link" data-cc="gaps-none">إلغاء الكل</button></div></fieldset>
        ${enrichCard()}
        <label class="cc-field"><span>حالة الطالب</span><select data-gaps="status">${filterField("status").options.map((o) => `<option value="${esc(o.v)}" ${String(o.v) === c.status ? "selected" : ""}>${esc(o.t)}</option>`).join("")}</select></label>
        <p class="cc-note">اختر المسار والمرحلة من شريط «النطاق» أعلاه (بلا اختيار تُقرأ كل المسارات). تُقرأ صفحة لكل طالب، بحد أقصى 400 طالب في كل مسار أو دورة، فاختر المرحلة لتضييق القراءة. بعد القراءة تغيير الحقول المحددة يُحدّث النتيجة فوراً بلا قراءة جديدة.</p>
      </div>
      <footer class="cc-actions"><div class="cc-sum"><b>${canExport() ? ui.fmt(n) + (n === 1 ? " طلب تصدير واحد" : " طلبات تصدير") : state.cache && state.cache.details && !c.status ? "⚡ من الذاكرة المحمّلة" : "تقدير القراءة: حتى " + ui.fmt(n) + " أمر"}</b><span>${esc(scopeSummaryText())}</span></div>
        <div class="cc-act">${state.enrich ? `<button type="button" class="btn secondary" data-cc="gaps-file" ${sel.size ? "" : "disabled"} title="يحلّل ملف التصدير نفسه بلا أي قراءة من نظام المركز">حلّل ملف التصدير مباشرة (بلا قراءة)</button>` : ""}<button type="button" class="btn navy" data-cc="run-gaps" ${state.busy || !sel.size ? "disabled" : ""}>${state.busy ? "جارٍ القراءة…" : "اقرأ وابحث عن الناقص"}</button></div></footer>
    </section>`;
  }
  async function runGaps() {
    const c = state.gaps; c.out = null; state.busy = true; state.resultError = ""; state.progress = ""; render(); refreshStatus();
    try {
      if (canExport()) {   // الأسرع والأدق: ملف «تصدير Excel» نفسه (طلب لكل دورة/مسار) بدل صفحة لكل طالب
        const { fresh } = await enrichFromSystem(gapsExportPlan());
        c.out = { at: new Date(), file: true, src: "system", lists: gapsListsFrom(fresh) };
        return;
      }
      requireAgent15();
      const common = c.status ? { status: c.status } : {}, mk = (params, label) => ({ type: "list", label, params: Object.assign({}, params, common), details: true });
      let cmds;
      const stageKeys = (c.stages || []).map((t) => stageK(t) || t);
      if (stageKeys.length) {
        const courses = courseOpts().filter((x) => stageKeys.includes(x.stage) && (!c.tracks.length || c.tracks.includes(x.track)));
        if (!courses.length) throw new Error("لا توجد دورة تجمع المسار والمرحلة المختارين.");
        cmds = courses.map((x) => mk({ training_course_id: x.v }, x.t));
      } else cmds = trackOpts().map((o) => String(o.v)).filter((id) => !c.tracks.length || c.tracks.includes(id)).map((id) => mk({ track_id: id }, optLabel("track_id", id)));
      const res = await runCommands(cmds, { noGroup: true });
      const lists = res.filter((r) => r && r.type === "list").map((r, i) => ({ heads: r.heads, rows: r.rows, label: r.label || cmds[i].label, details: r.details }));
      if (!lists.length) throw new Error("لم تُرجع القراءة قوائم طلاب.");
      c.out = { at: new Date(), lists };
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  const gapRowsOut = (st) => st.withGaps.slice().sort((a, b) => b.missing.length - a.missing.length || a.name.localeCompare(b.name, "ar")).map((r) => [r.name, r.id, r.phone, r.course, r.group, r.missing.join("، "), String(r.missing.length)]);
  function gapsResult() {
    const o = state.gaps.out; if (!o) return "";
    const fs = gapFieldList().filter((f) => gapSelected().includes(f.name)), st = gapStats(o.lists, fs);
    const miss = st.per.filter((p) => !p.found).map((p) => p.f.label), capped = o.lists.some((l) => l.details && l.details.capped);
    const sumRows = st.per.filter((p) => p.found).map((p) => [p.f.label, ui.fmt(p.filled), ui.fmt(p.viaApp), ui.fmt(p.blank), st.read ? Math.round((p.blank / st.read) * 100) + "%" : "—"]);
    const GH = ["الاسم", "رقم الهوية", "الجوال", "المسار / الدورة", "المجموعة", "ينقصه", "عدد الناقص"];
    return `<section class="cc-results"><h3 class="cc-results-title"><span class="cv-step-tag">٢</span> بيانات ناقصة <small>(${ui.fmt(st.read)} طالباً مقروءاً)</small></h3>
      <div class="cc-stats"><span class="cc-stat"><b>${ui.fmt(st.read)}</b> طالباً ${o.file ? "في الملف" : "قُرئت بياناته"}</span>${st.per.some((p) => p.viaApp) ? `<span class="cc-stat ok"><b>${ui.fmt(st.per.reduce((a, p) => a + p.viaApp, 0))}</b> خلية أُكملت من بيانات المتقدم</span>` : ""}<span class="cc-stat ${st.withGaps.length ? "bad" : "ok"}"><b>${ui.fmt(st.withGaps.length)}</b> ينقصهم حقل أو أكثر</span>${st.unread ? `<span class="cc-stat"><b>${ui.fmt(st.unread)}</b> لم تُقرأ بياناتهم</span>` : ""}
        <button type="button" class="btn secondary small" data-cc="gaps-xlsx">تنزيل Excel</button><button type="button" class="btn secondary small" data-cc="gaps-copy">نسخ الملخص</button></div>
      ${o.file ? `<p class="cc-note">المصدر: ${o.src === "system" ? "ملف «تصدير Excel» جُلب من نظام المركز بطلب واحد لكل دورة أو مسار" : "ملف التصدير الذي رفعتَه (بلا قراءة من النظام)"}. الخلية الفارغة في سجل الطالب تُكمَّل من سجل المتقدم قبل أن تُحسب ناقصة.</p>` : ""}
      ${miss.length ? `<p class="cc-alert warn">لم أجد عمود: ${esc(miss.join("، "))} في بيانات النظام، فلم تُحسب.</p>` : ""}
      ${st.unread || capped ? `<p class="cc-alert warn">قُرئت بيانات بعض الطلاب فقط (الحد الأقصى ٤٠٠ في كل مسار أو دورة، أو تعذّرت قراءة صفحاتهم): من لم تُقرأ بياناته لا يُعدّ ناقصاً. ضيّق النطاق بالمرحلة لتشمل القراءة الجميع.</p>` : ""}
      <article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>الحقول: كم فارغ في النظام؟</h4></div></header>${dataTable("gap-sum", ["الحقل", "مُدخَل", "منه من المتقدم", "فارغ", "نسبة الفارغ"], sumRows)}</article>
      ${st.withGaps.length ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>من ينقصه؟</h4><span class="cc-badge bad">${ui.fmt(st.withGaps.length)}</span></div></header>${dataTable("gap-list", GH, gapRowsOut(st))}</article>` : '<p class="cc-alert ok">✓ لا ينقص أحداً شيء في الحقول المختارة.</p>'}
      <p class="cc-note">الفراغ هو فراغ في نظام المركز نفسه، وتكمله من صفحة «تعديل» الطالب هناك.</p></section>`;
  }
  async function gapsOutput(kind) {
    const o = state.gaps.out; if (!o) return;
    const fs = gapFieldList().filter((f) => gapSelected().includes(f.name)), st = gapStats(o.lists, fs);
    if (kind === "copy") {
      const lines = st.per.filter((p) => p.found).map((p) => "• " + p.f.label + ": فارغ عند " + p.blank + " من " + st.read);
      return ui.copyText("*بيانات ناقصة في نظام المركز*\n" + lines.join("\n") + "\nينقصهم شيء: " + st.withGaps.length + " طالباً").then(() => ui.toast("نُسخ الملخص"));
    }
    const wb = new ExcelJS.Workbook();
    fmtSheet(wb.addWorksheet("ملخص الحقول"), ["الحقل", "مُدخَل", "منه من المتقدم", "فارغ"], st.per.filter((p) => p.found).map((p) => [p.f.label, p.filled, p.viaApp, p.blank]));
    /* ورقة للتعبئة: بيانات الطالب ثم عمود لكل حقل مختار؛ الموجود يظهر، والناقص خلية فارغة مظلّلة تملؤها أنت */
    const fl = st.per.filter((p) => p.found).map((p) => p.f), fk = fl.map((f) => fs.indexOf(f));
    const base = ["الاسم", "رقم الطالب", "رقم الهوية", "الجوال", "المسار", "الدورة", "المجموعة"];
    const list = st.withGaps.slice().sort((a, b) => (a.track || a.course).localeCompare(b.track || b.course, "ar") || (a.group || "").localeCompare(b.group || "", "ar") || a.name.localeCompare(b.name, "ar"));
    const ws = wb.addWorksheet("من ينقصه (للتعبئة)");
    fmtSheet(ws, base.concat(fl.map((f) => f.label), ["عدد الناقص"]), list.map((x) => [x.name, x.stu, x.id, x.phone, x.track || "", x.course, x.group].concat(fk.map((k) => x.vals[k] || ""), [x.missing.length])));
    const edge = { style: "thin", color: { argb: "FFE0B000" } };
    list.forEach((x, i) => fk.forEach((k, j) => { if (!x.vals[k]) { const cell = ws.getRow(i + 2).getCell(base.length + j + 1); cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } }; cell.border = { top: edge, bottom: edge, left: edge, right: edge }; } }));
    fl.forEach((f, j) => { const col = ws.getColumn(base.length + j + 1); col.width = Math.max(col.width || 0, 16); });
    return ui.download("بيانات ناقصة " + ui.todayISO() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  return { gapFieldList, gapSelected, isBlankCell, gapCol, enrichLoad, enrichOf, enrichVal, enrichResult, enrichCard, agentHas, canExport, 
    enrichFromSystem, enrichCovers, needsEnrich, gapsExportPlan, gapsListsFrom, enrichNow, gapStats, gapNote, gapsView, runGaps, 
    gapsResult, gapsOutput };
  };
})(window.App = window.App || {});
