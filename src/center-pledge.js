/* كشوف حفلة التخرج: التعهد والدعوات والرسائل — جزء من «أوامر نظام المركز» (center-cmd.js)، فُصل في ملف مستقل.
   يأخذ من الملف الأصلي ما يحتاجه (c)، ويصل إلى بقية الأجزاء عبر (link). */
(function (App) {
  App.centerParts = App.centerParts || {};
  App.centerParts.pledge = function (c0, link) {
  const { ui, esc, clean, digits, lsGet, lsSet, fmtSheet, state, filterField, stageOf, stageFromGroup, estimateReads, requireAgent15, render, 
    refreshStatus, grpCode, runCommands } = c0;
  const sigCommands = (...a) => link.sigCommands(...a);
  const sigRegistered = (...a) => link.sigRegistered(...a);
  const sigForms = (...a) => link.sigForms(...a);
  const sigCompute = (...a) => link.sigCompute(...a);
  const scopeSummaryText = (...a) => link.scopeSummaryText(...a);
  const enrichOf = (...a) => link.enrichOf(...a);
  const enrichVal = (...a) => link.enrichVal(...a);
  const canExport = (...a) => link.canExport(...a);
  const enrichFromSystem = (...a) => link.enrichFromSystem(...a);
  const gapsExportPlan = (...a) => link.gapsExportPlan(...a);
  const kvGet = (...a) => link.kvGet(...a);

  /* ===== كشف تعهد استلام الحقيبة: ديباجة + جدول توقيع على الترويسة، بترقيم الأوراق (5-1) (5-2) ===== */
  const PLEDGE_KEY = "tamkeen:pledge-opts", HEAR_KEY = "tamkeen:pledge-hearing";
  const hearKey = (s) => digits(s.id) || clean(s.name);
  /* تحديد السمعيين يُحفظ في مخزن التطبيق (يتزامن مع السحابة ويبقى بعد تحديث بيانات الطلاب) ونسخة احتياطية على الجهاز */
  const hearStore = () => { const st = (App.store && App.store.get && App.store.get()) || {}; return st.pledgeHearing || (st.pledgeHearing = {}); };
  const hearGet = () => Object.assign({}, lsGet(HEAR_KEY, {}), hearStore());
  const hearSet = (k, v) => { const m = lsGet(HEAR_KEY, {}); m[k] = v; lsSet(HEAR_KEY, m); hearStore()[k] = v; if (App.store && App.store.save) App.store.save(); };
  const pledgeOpts = () => Object.assign({}, App.pledgeSheet.DEFAULTS, lsGet(PLEDGE_KEY, {}));
  const pledgeSave = () => lsSet(PLEDGE_KEY, state.pledge.opts);
  function pledgeStudents() {
    const c = state.pledge; if (state.enrich && (c.students || []).some((s) => !s.health)) pledgeFillGender();   // من الذاكرة فقط، بلا جلب من النظام
    const hm = hearGet(); (c.students || []).forEach((s) => { const v = hm[hearKey(s)]; if (typeof v === "boolean") s.hearing = v; else delete s.hearing; });   // تحديدك لكل طالب (يُحفظ على جهازك)
    const only = pledgeOnly();
    return only.length ? c.students.filter((s) => only.includes(trackOf(s))) : c.students || [];
  }
  /* المسارات المختارة للطباعة (بلا تحديد = الكل): تسري على كل المخرجات دون جلب جديد، وأرقام الكراسي تبدأ في كل مسار فلا تتغيّر */
  const trackOf = (s) => String(s.track || "").trim() || "بلا مسار";
  const pledgeOnly = () => { const c = state.pledge, have = new Set((c.students || []).map(trackOf)); return (c.only || []).filter((t) => have.has(t)); };
  function pledgeTrackPick() {
    const count = new Map(); (state.pledge.students || []).forEach((s) => { const k = trackOf(s); count.set(k, (count.get(k) || 0) + 1); });
    if (count.size < 2) return "";
    const on = pledgeOnly();
    return '<fieldset class="cc-fs cc-pl-tracks"><legend>المسارات المطبوعة <small>(بلا تحديد = الكل)</small></legend><div class="cc-chips">'
      + [...count.keys()].sort((a, b) => a.localeCompare(b, "ar")).map((t) => '<label class="cc-chk"><input type="checkbox" data-pltrack="' + esc(t) + '"' + (on.includes(t) ? " checked" : "") + "> <span>" + esc(t.replace(/^مسار\s*/, "")) + " (" + ui.fmt(count.get(t)) + ")</span></label>").join("")
      + "</div>" + (on.length ? '<p class="cc-note">تُطبع ' + ui.fmt(pledgeStudents().length) + " من " + ui.fmt(state.pledge.students.length) + " طالباً، في كل الأزرار أدناه.</p>" : "") + "</fieldset>";
  }
  /* جنس كل طالب في الكشف: من ملف التصدير في الذاكرة (بالهوية) إن لم يكن معروفاً */
  function pledgeFillGender() {
    let n = 0;
    (state.pledge.students || []).forEach((s) => { const e = enrichOf(digits(s.id), ""); if (!e) return; if (!s.gender && e.sex) { s.gender = e.sex; n++; } if (!s.health) s.health = enrichVal(e, "health_status"); });
    return n;
  }
  /* عدد الذكور والإناث للجميع ولكل مسار (مستقلاً عن خيار فصل الكشف بالجنس) */
  const pledgeSexData = (list) => {
    const by = {}, tot = { m: 0, f: 0, u: 0 };
    (list || []).forEach((s) => {
      const k = String(s.track || "").trim() || "بلا مسار", x = App.pledgeSheet.sexOf(s.gender), key = x === "ذكور" ? "m" : x === "إناث" ? "f" : "u";
      (by[k] = by[k] || { m: 0, f: 0, u: 0 })[key]++; tot[key]++;
    });
    return { by, tot, keys: Object.keys(by).sort((a, b) => a.localeCompare(b, "ar")) };
  };
  const pledgeSexTable = (list) => {
    const { by, tot, keys } = pledgeSexData(list), anyU = tot.u > 0;
    const row = (name, r, strong) => `<tr${strong ? ' style="font-weight:800"' : ""}><td>${esc(name)}</td><td>${ui.fmt(r.m)}</td><td>${ui.fmt(r.f)}</td>${anyU ? `<td>${ui.fmt(r.u)}</td>` : ""}<td>${ui.fmt(r.m + r.f + r.u)}</td></tr>`;
    return `<details class="cc-fs" data-open="sex" ${state.open.sex ? "open" : ""}><summary><span>عدد الذكور والإناث</span></summary><div class="cc-actions"><button type="button" class="btn secondary small" data-cc="pledge-sex-xlsx">تنزيل Excel</button></div><table class="cc-table"><thead><tr><th>المسار</th><th>ذكور</th><th>إناث</th>${anyU ? "<th>غير محدد</th>" : ""}<th>المجموع</th></tr></thead><tbody>${row("الجميع", tot, true)}${keys.map((k) => row(k, by[k])).join("")}</tbody></table>${anyU ? '<p class="cc-note">«غير محدد» = لم يصل جنسهم بعد؛ اضغط «اجلب الجنس من النظام» أو ارفع ملفاً فيه عمود «الجنس».</p>' : ""}</details>`;
  };
  const pledgeUnknownSex = () => (state.pledge.students || []).filter((s) => App.pledgeSheet.sexOf(s.gender) === "غير محدد").length;
  async function pledgeGenderFetch() {
    state.busy = true; state.resultError = ""; render(); refreshStatus();
    try { await enrichFromSystem(gapsExportPlan(state.pledge)); const n = pledgeFillGender(); ui.toast("عُرف جنس " + ui.fmt(n) + " طالباً"); }
    catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  /* أكبر عدد صفوف يتّسع في الورقة الواحدة المطبوعة على الترويسة مع الديباجة الحالية (يُقاس فعلياً بالتقسيم إلى صفحات) */
  const fitCache = {};
  function pledgeFitRows(o, mode) {
    const key = JSON.stringify([mode || "", o.title, o.announcerTitle, o.preamble, o.repeatPreamble]);
    if (fitCache[key]) return fitCache[key];
    const sample = Array.from({ length: 40 }, (_, i) => ({ name: "اسم متدرب رباعي طويل نسبياً " + (i + 1), id: "1000000000", stage: "المرحلة الثالثة", group: "S3G1", course: "" }));
    const host = document.createElement("div");
    host.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size";
    document.body.appendChild(host);
    let fit = 5;
    try {
      for (let k = 6; k <= 36; k++) {
        const pages = App.docRender.paginate(host, App.pledgeSheet.build(sample.slice(0, k), Object.assign({}, o, { perPage: k, split: "none" }), mode).blocks);
        if (pages > 1) break;
        fit = k;
      }
    } finally { host.remove(); }
    return (fitCache[key] = Math.max(5, fit - 1));   // هامش صف واحد لاختلاف Word عن الطباعة
  }
  /* قياس عرض النص بخط المستندات نفسه (Sakkal Majalla في Word والطباعة) ← بالنقاط، لضبط عرض أعمدة الكشف حسب نصّها */
  let measureCtx = null;
  const pledgeMeasure = (text, bold, sizePt) => {
    try { measureCtx = measureCtx || document.createElement("canvas").getContext("2d"); } catch (e) { measureCtx = null; }
    if (!measureCtx) return String(text || "").length * sizePt * 0.55;
    measureCtx.font = (bold ? "700 " : "") + sizePt + 'pt "Sakkal Majalla", "Traditional Arabic", "Segoe UI", Tahoma, sans-serif';
    return measureCtx.measureText(String(text == null ? "" : text)).width * 0.75;   // px ← pt
  };
  function pledgeBlocks(mode) {
    const st = pledgeStudents(); if (!st.length) return null;
    if (!state.pledge.opts) state.pledge.opts = pledgeOpts();
    const o = Object.assign({}, state.pledge.opts, { measure: pledgeMeasure });
    // عدد الصفوف في الورقة واحد للنسختين، فتتطابق الأسماء في كل صفحة وعدد الصفحات والترقيم
    if (o.autoFit) { state.pledge.fit = pledgeFitRows(o); o.perPage = state.pledge.fit; }
    if (mode === "health") return App.pledgeSheet.build(st, o, "health");   // عدد الصفوف في الورقة نفسه، فتتطابق الأسماء في كل ورقة مع الكشوف الأخرى
    if (mode !== "announcer") return App.pledgeSheet.build(st, o);
    // نسخة المذيع: نصغّر خط الجدول إن لزم حتى تتّسع الصفوف نفسها في صفحة واحدة لكل ورقة
    const host = document.createElement("div");
    host.style.cssText = "position:absolute;left:-12000px;top:0;width:8.5in;container-type:inline-size";
    document.body.appendChild(host);
    let res = null;
    try {
      for (const size of [18, 16, 14, 13, 12, 11, 10]) {   // الأسماء ثابتة 18؛ وتصغر بقية الأعمدة إن لزم لتتّسع صفوف الورقة نفسها
        res = App.pledgeSheet.build(st, Object.assign({}, o, { announcerSizePt: size }), "announcer");
        if (App.docRender.paginate(host, res.blocks) === res.pages) break;
      }
    } finally { host.remove(); }
    return res;
  }
  /* ===== بطاقات الدعوة: قالب Word لكل مسار (يُحفظ على الجهاز) تُدمج فيه أسماء ذلك المسار ===== */
  const INV_K = "tamkeen:invite-tpl:";
  const invTracks = () => [...new Set((state.pledge.students || []).map((s) => clean(s.track)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
  function invLoad() {
    const tr = invTracks(), sig = tr.join("|"), v = state.inv; if (v.sig === sig) return; v.sig = sig;
    Promise.all(tr.map((t) => kvGet(INV_K + t).then((r) => [t, r && r.name]))).then((rs) => { v.have = {}; rs.forEach(([t, nm]) => { if (nm) v.have[t] = nm; }); render(); });
  }
  function invView() {
    const tr = invTracks(), v = state.inv; if (tr.length) invLoad();
    if (!tr.includes(v.track)) v.track = tr[0] || "";
    const cur = v.track, have = v.have[cur], n = cur ? (state.pledge.students || []).filter((s) => clean(s.track) === cur).length : 0;
    return `<fieldset class="cc-fs cc-wide"><legend>💌 بطاقات الدعوة (دمج الأسماء في قالب Word)</legend>
      <p class="cc-note">ارفع ملف Word فيه بطاقات الدعوة (كل بطاقة صندوق نص فيه اسم) لمسار واحد، فتُوزَّع أسماء متدربي ذلك المسار على البطاقات صفحةً بعد صفحة كدمج المراسلات. يُحفظ القالب لهذا المسار على جهازك فلا ترفعه مرة أخرى.</p>
      ${tr.length ? `<div class="cc-row"><label class="cc-field" style="min-width:16em"><span>المسار</span><select data-inv="track">${tr.map((t) => `<option value="${esc(t)}"${t === cur ? " selected" : ""}>${esc(t)}${v.have[t] ? " ✓" : ""}</option>`).join("")}</select></label>
        <label class="cc-field"><span>${have ? "استبدال القالب" : "قالب Word لهذا المسار"}</span><input type="file" id="cc-inv-file" accept=".docx"></label>
        <button type="button" class="btn navy" data-cc="inv-word" ${have && n ? "" : "disabled"}>تنزيل بطاقات ${esc(cur)} (${ui.fmt(n)} اسماً)</button>
        <button type="button" class="btn secondary" data-cc="inv-pdf" ${have && n ? "" : "disabled"} title="ملف PDF بصفحات من القالب نفسه (الأسماء صورة لا نص)">تنزيل PDF</button></div>
        <p class="cc-note">${have ? "القالب المحفوظ لهذا المسار: <b>" + esc(have) + "</b>." : "لم يُرفع قالب لهذا المسار بعد."}</p>` : `<p class="cc-note">اجلب الطلاب أو ارفع قائمة Excel فيها عمود المسار أولاً.</p>`}
    </fieldset>`;
  }
  async function invPdf() {
    const cur = state.inv.track, names = (state.pledge.students || []).filter((s) => clean(s.track) === cur).map((s) => clean(s.name));
    const rec = await kvGet(INV_K + cur); if (!rec || !rec.buf) { state.resultError = "ارفع قالب Word لهذا المسار أولاً."; return render(); }
    try { ui.toast("يجري إعداد ملف PDF…"); const r = await App.inviteMerge.pdf(rec.buf, names, "بطاقات دعوة " + cur + " " + ui.todayISO()); ui.toast("نُزّل ملف PDF: " + ui.fmt(names.length) + " اسماً في " + ui.fmt(r.pages) + " صفحة"); }
    catch (e) { state.resultError = "تعذّر إنشاء PDF: " + (e.message || e); render(); }
  }
  async function invDownload() {
    const v = state.inv, cur = v.track, names = (state.pledge.students || []).filter((s) => clean(s.track) === cur).map((s) => clean(s.name));
    const rec = await kvGet(INV_K + cur); if (!rec || !rec.buf) { state.resultError = "ارفع قالب Word لهذا المسار أولاً."; return render(); }
    try {
      const r = await App.inviteMerge.fill(rec.buf, names);
      ui.download("بطاقات دعوة " + cur + " " + ui.todayISO() + ".docx", r.blob);
      ui.toast("نُزّل ملف Word: " + ui.fmt(names.length) + " اسماً في " + ui.fmt(r.pages) + " صفحة (" + ui.fmt(r.perPage) + " بطاقات في الصفحة)");
    } catch (e) { state.resultError = "تعذّر دمج الأسماء: " + (e.message || e); render(); }
  }
  /* «44 رقماً (من 1 إلى …)»: لمسار واحد المدى، ولعدة مسارات عددها وأكبر رقم */
  function chairSummary(o, n) {
    const items = App.pledgeSheet.chairs(pledgeStudents(), o, o.chairStart), tracks = new Set(items.map((x) => x.track)).size;
    const first = Math.max(1, Number(o.chairStart) || 1), last = items.reduce((m, x) => Math.max(m, x.n), first);
    return ui.fmt(n) + " رقماً (" + (tracks > 1 ? "في " + ui.fmt(tracks) + " مسارات، كلٌّ من " + ui.fmt(first) + "، وأكبر رقم " + ui.fmt(last) : "من " + ui.fmt(first) + " إلى " + ui.fmt(last)) + ") على " + ui.fmt(Math.ceil(n / 4)) + " ورقة A4.";
  }

  function pledgeView() {
    const c = state.pledge; if (!c.opts) c.opts = pledgeOpts();
    const o = c.opts, n = pledgeStudents().length, built = n ? pledgeBlocks() : null;
    const sel = (v, cur) => (v === cur ? " selected" : "");
    const warns = n ? [o.genderSplit && pledgeUnknownSex(), o.disabledLast && !c.students.some((x) => x.health)].filter(Boolean).length : 0;
    return `<section class="cc-card cc-pl" id="cc-pledge">
      <header class="cc-card-h"><h3>🎉 كشوف حفلة التخرج</h3><p>اجلب الطلاب، ثم صدّر ما تحتاجه. بقية الأقسام مغلقة حتى تفتحها.</p></header>
      <div class="cc-card-b">
        <div class="cc-pl-step">
          <div class="cc-pl-h"><span class="cc-pl-num">١</span><b>الطلاب</b>${n ? `<span class="cc-pl-count cc-alert ok">${ui.fmt(n)} طالباً · ${ui.fmt(built.pages)} ${built.pages === 1 ? "ورقة" : "ورقة/أوراق"}${o.genderSplit ? " · ذكور " + ui.fmt(built.bySex["ذكور"] || 0) + " · إناث " + ui.fmt(built.bySex["إناث"] || 0) + (built.bySex["غير محدد"] ? " · غير محدد " + ui.fmt(built.bySex["غير محدد"]) : "") : ""}${c.source ? " · " + esc(c.source) : ""}</span>` : '<span class="cc-pl-count empty">لم يُجلب أحد بعد</span>'}</div>
          <div class="cc-row"><button type="button" class="btn navy" data-cc="run-pledge" ${state.busy ? "disabled" : ""}>${state.busy ? "جارٍ القراءة…" : "⤓ اجلب الطلاب من المركز"}</button>
            <span class="cc-note">${ui.fmt(estimateReads("run-pledge"))} أمر قراءة · ${esc(scopeSummaryText())}</span></div>
          <label class="cc-field cc-wide"><span>أو ارفع قائمة من Excel (أعمدة: الاسم، الهوية، وأيضاً المرحلة والمجموعة إن وُجدت)</span><input type="file" id="cc-pledge-file" accept=".xlsx"></label>
        </div>
        <div class="cc-pl-step">
          <div class="cc-pl-h"><span class="cc-pl-num">٢</span><b>التصدير</b></div>
          ${n ? pledgeTrackPick() : ""}
          <button type="button" class="btn navy cc-pl-all" data-cc="pledge-bundle" ${n ? "" : "disabled"} title="تعهد استلام الحقيبة، نسخة المذيع، كشوف رسائل SMS، أرقام الكراسي">⬇ تصدير الكل في ملف مضغوط واحد</button>
          <div class="cc-pl-tiles">
            <div class="cc-pl-tile"><div class="cc-pl-th"><span class="cc-pl-ico" aria-hidden="true">📝</span><div><b>كشف التوقيع</b><small>تعهد استلام الحقيبة</small></div></div><div class="cc-pl-tb"><button type="button" class="btn navy" data-cc="pledge-print" ${n ? "" : "disabled"}>طباعة</button><button type="button" class="btn secondary" data-cc="pledge-word" ${n ? "" : "disabled"}>Word</button></div></div>
            <div class="cc-pl-tile"><div class="cc-pl-th"><span class="cc-pl-ico" aria-hidden="true">🎤</span><div><b>نسخة المذيع</b><small>الأسماء بخط كبير</small></div></div><div class="cc-pl-tb"><button type="button" class="btn secondary" data-cc="pledge-ann-print" ${n ? "" : "disabled"}>طباعة</button><button type="button" class="btn secondary" data-cc="pledge-ann-word" ${n ? "" : "disabled"}>Word</button></div></div>
            <div class="cc-pl-tile"><div class="cc-pl-th"><span class="cc-pl-ico" aria-hidden="true">🩺</span><div><b>الوضع الصحي</b><small>سليم / ذو إعاقة</small></div></div><div class="cc-pl-tb"><button type="button" class="btn secondary" data-cc="pledge-health-print" ${n ? "" : "disabled"}>طباعة</button><button type="button" class="btn secondary" data-cc="pledge-health-word" ${n ? "" : "disabled"}>Word</button></div></div>
            <div class="cc-pl-tile"><div class="cc-pl-th"><span class="cc-pl-ico" aria-hidden="true">📱</span><div><b>رسائل SMS</b><small>كل المسارات، وكل مسار بملف</small></div></div><div class="cc-pl-tb"><button type="button" class="btn secondary" data-cc="pledge-sms-xlsx" ${n ? "" : "disabled"}>Excel</button></div></div>
            <div class="cc-pl-tile"><div class="cc-pl-th"><span class="cc-pl-ico" aria-hidden="true">📚</span><div><b>كل الكشوف</b><small>التوقيع والمذيع والصحي</small></div></div><div class="cc-pl-tb"><button type="button" class="btn secondary" data-cc="pledge-all-word" ${n ? "" : "disabled"}>Word</button></div></div>
          </div>
        </div>
        <fieldset class="cc-fs cc-wide"><legend>⚙️ إعدادات الكشف والطباعة</legend>
        <div class="cc-grid">
          <label class="cc-field cc-wide"><span>عنوان الكشف</span><input type="text" data-pl="title" value="${esc(o.title)}"></label>
          <label class="cc-field cc-wide"><span>عنوان نسخة المذيع</span><input type="text" data-pl="announcerTitle" value="${esc(o.announcerTitle)}"></label>
          <label class="cc-field cc-wide"><span>الديباجة (نص التعهد)</span><textarea data-pl="preamble" rows="4">${esc(o.preamble)}</textarea></label>
          <label class="cc-field"><span>ترقيم الأوراق</span><select data-pl="prefixMode"><option value="count"${sel("count", o.prefixMode)}>حسب عدد أوراق المجموعة: (5-1) (5-2)…</option><option value="all"${sel("all", o.prefixMode)}>حسب عدد كل الأوراق</option><option value="fixed"${sel("fixed", o.prefixMode)}>رقم ثابت أكتبه</option><option value="none"${sel("none", o.prefixMode)}>تسلسل فقط: (1) (2)…</option></select></label>
          <label class="cc-field"><span>الرقم الثابت (مثل 5)</span><input type="text" data-pl="prefix" value="${esc(o.prefix)}" ${o.prefixMode === "fixed" ? "" : "disabled"}></label>
          <label class="cc-field"><span>صفوف في الورقة</span><input type="number" min="5" max="40" data-pl="perPage" value="${esc(o.autoFit && c.fit ? c.fit : o.perPage)}" ${o.autoFit ? "disabled" : ""}></label>
          <label class="cc-chk"><input type="checkbox" data-pl="autoFit" ${o.autoFit ? "checked" : ""}> <span>عدد الصفوف يلائم الصفحة تلقائياً</span></label>
          <label class="cc-field"><span>حالة الطالب</span><select data-pledge="status">${(filterField("status").options || []).map((x) => `<option value="${esc(x.v)}" ${String(c.status) === String(x.v) ? "selected" : ""}>${esc(x.t)}</option>`).join("")}</select></label>
          <label class="cc-chk"><input type="checkbox" data-pl="repeatPreamble" ${o.repeatPreamble ? "checked" : ""}> <span>كرّر الديباجة في أعلى كل ورقة</span></label>
          <label class="cc-chk"><input type="checkbox" data-pl="disabledLast" ${o.disabledLast ? "checked" : ""}> <span>أسماء ذوي الإعاقة في آخر كشف كل مسار${n ? " (" + ui.fmt(c.students.filter(App.pledgeSheet.isDis).length) + " طالباً معروفاً)" : ""}</span></label>
          <label class="cc-chk"><input type="checkbox" data-pl="genderSplit" ${o.genderSplit ? "checked" : ""}> <span>كشف للإناث وكشف للذكور في كل مسار</span></label>
          <label class="cc-field"><span>تقسيم الأوراق</span><select data-pl="split"><option value="track"${sel("track", o.split)}>بحسب المسار (كل المراحل والمجموعات معاً)</option><option value="group"${sel("group", o.split)}>بحسب المجموعة</option><option value="none"${sel("none", o.split)}>كشف واحد للجميع</option></select></label>
        </div>
        <p class="cc-note">الرقم الأول هو عدد الأوراق يحسبه التطبيق، والثاني رقم الورقة: مجموعة من خمس أوراق تُرقَّم (5-1) إلى (5-5). الورقة الوحيدة بلا رقم. الأسماء مرتبة أبجدياً.</p>
          <div class="cc-row"><button type="button" class="btn secondary small" data-cc="pledge-reset">الديباجة الافتراضية</button></div>
        </fieldset>
        ${n ? `<details class="cc-pl-data" data-open="pldata" ${state.open.pldata ? "open" : ""}><summary><b>📊 البيانات والتنبيهات</b>${warns ? `<span class="cc-badge">⚠ ${ui.fmt(warns)}</span>` : ""}</summary>
          ${n ? pledgeSexTable(c.students) : ""}
          ${n && o.genderSplit && pledgeUnknownSex() ? `<p class="cc-alert warn" role="status"><span>⚠ لا أعرف جنس <b>${ui.fmt(pledgeUnknownSex())}</b> طالباً فوُضعوا في ورقة «جنس غير محدد». الجنس يأتي من ملف «تصدير Excel» في النظام${canExport() ? "" : " (يحتاج إضافة وكيل تمكين 1.5.8)"}، أو من عمود «الجنس» في ملف Excel الذي ترفعه.</span> <button type="button" class="btn secondary small" data-cc="pledge-gender" ${canExport() && !state.busy ? "" : "disabled"}>اجلب الجنس من النظام</button></p>` : ""}
          ${n && o.disabledLast ? pledgeHearBox(c.students) : ""}
          ${n && o.disabledLast && !c.students.some((x) => x.health) ? `<p class="cc-alert warn" role="status"><span>⚠ لا أعرف الحالة الصحية لأي طالب، فلن يُفرز ذوو الإعاقة في آخر الكشف. تأتي من ملف «تصدير Excel» في النظام${canExport() ? "" : " (يحتاج إضافة وكيل تمكين 1.5.8)"}، أو من عمود «الحالة الصحية» في ملف Excel الذي ترفعه. الجلب بضغطتك فقط.</span> <button type="button" class="btn secondary small" data-cc="pledge-gender" ${canExport() && !state.busy ? "" : "disabled"}>اجلب الحالة الصحية من النظام</button></p>` : ""}
        </details>` : ""}
        <fieldset class="cc-fs cc-wide cc-chairs"><legend>🪑 أرقام الكراسي للاحتفال</legend>
          <p class="cc-note">ورقة A4 مقسّمة إلى أربعة أرباع، في كل ربع رقم كبير، بخطوط قصّ متقطّعة. يبدأ الترقيم <b>من جديد في كل مسار</b> بترتيب الكشوف نفسه (${o.genderSplit ? "الذكور ثم الإناث، ثم " : ""}الاسم أبجدياً)، فرقم كرسي الطالب ترتيبه في مساره. وعند تعدد المسارات يُكتب اسم المسار على البطاقة.</p>
          <div class="cc-row"><label class="cc-field" style="min-width:0"><span>ابدأ الترقيم من</span><input type="number" min="1" data-pl="chairStart" value="${esc(o.chairStart || 1)}" style="width:7em"></label>
            <label class="cc-chk"><input type="checkbox" data-pl="chairCol" ${o.chairCol !== false ? "checked" : ""}> <span>عمود «الكرسي» (رقم كرسي الطالب) قبل التوقيع في الكشف، وبجانب الاسم في نسخة المذيع</span></label>
            <label class="cc-chk"><input type="checkbox" data-pl="chairLogos" ${o.chairLogos !== false ? "checked" : ""}> <span>الشعاران أعلى كل بطاقة (المركز السعودي يميناً، تمكين يساراً)</span></label>
            <label class="cc-chk"><input type="checkbox" data-pl="chairNames" ${o.chairNames ? "checked" : ""}> <span>اسم الطالب تحت الرقم</span></label>
            <label class="cc-chk"><input type="checkbox" data-pl="chairTags" ${o.chairTags ? "checked" : ""}> <span>المسار${o.genderSplit ? " والجنس" : ""} بخط صغير</span></label></div>
          ${n ? `<p class="cc-note">${chairSummary(o, n)}</p>` : ""}
          <div class="cc-row"><button type="button" class="btn navy" data-cc="pledge-chairs" ${n ? "" : "disabled"}>طباعة أرقام الكراسي (A4)</button>
            <button type="button" class="btn secondary" data-cc="pledge-chairs-word" ${n ? "" : "disabled"} title="ملف Word بالشكل نفسه (A4، أربعة أرقام في الصفحة) لتعدّله أو تطبعه من Word">تنزيل Word</button>
            <button type="button" class="btn secondary" data-cc="pledge-chairs-xlsx" ${n ? "" : "disabled"} title="قائمة: رقم الكرسي والاسم والهوية والمسار والجنس والمجموعة والمرحلة">تنزيل Excel (القائمة)</button></div>
        </fieldset>
        ${invView()}
      </div>
    </section>`;
  }
  async function runPledge() {
    const c = state.pledge;
    state.busy = true; state.resultError = ""; state.progress = ""; render(); refreshStatus();
    try {
      requireAgent15();
      const results = await runCommands(sigCommands(false, c));
      const reg = sigRegistered(results);
      if (!reg.length) throw new Error("لم أجد مسجلين في المرحلة المختارة. تحقق من المرحلة والمسار وحالة الطالب.");
      c.students = reg.map((r) => { const g = grpCode(r.group) || ""; return { name: r.name, id: r.id, phone: r.phone || "", group: g, course: r.course, track: pledgeTrackOf(r.course), stage: stageOf(r.course) || stageFromGroup(g) || "" }; });
      c.source = "نظام المركز";
      if (c.opts && c.opts.genderSplit) {
        pledgeFillGender();
        if (pledgeUnknownSex() && canExport()) { try { await enrichFromSystem(gapsExportPlan(c)); pledgeFillGender(); } catch (e) { state.resultError = "جُلب الطلاب، لكن تعذّر جلب الجنس: " + (e.message || e); } }
      }
      ui.toast("جُلب " + ui.fmt(c.students.length) + " طالباً");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  /* اسم المسار من عنوان الدورة: «مسار الحلاقة الرجالية - المرحلة الثالثة» ← «مسار الحلاقة الرجالية» */
  const pledgeTrackOf = (course) => { const t = clean(course), m = t.match(/\s*[-–—]?\s*المرحلة\s*\S+/); return clean((m ? t.replace(m[0], "") : t).replace(/[-–—\s]+$/, "")); };
  async function pledgeFromFile(f) {
    const wb = await App.centerXl.readWorkbook(f);
    if (!wb.sheets.length) throw new Error("الملف فارغ.");
    const sh = wb.sheets[0], m = App.centerXl.detect(sh.heads, sh.rows), iS = sh.heads.findIndex((h) => /مرحلة|stage/i.test(h)), iT = sh.heads.findIndex((h) => /^(ال)?مسار|track/i.test(h)), iP = sh.heads.findIndex((h) => /جوال|هاتف|موبايل|phone|mobile/i.test(h)), iG = sh.heads.findIndex((h) => /^(ال)?جنس$|gender|sex/i.test(clean(h))), iH = sh.heads.findIndex((h) => /صح|إعاق|اعاق|health/i.test(clean(h)));
    if (m.name < 0) throw new Error("لم أجد عمود الاسم في الملف.");
    const get = (r, i) => (i >= 0 ? clean(r[i]) : "");
    state.pledge.students = sh.rows.map((r) => { const g = get(r, m.group); return { name: get(r, m.name), id: get(r, m.id), phone: get(r, iP), group: g, course: "", track: get(r, iT), gender: get(r, iG), health: get(r, iH), stage: get(r, iS) || stageFromGroup(g) || "" }; }).filter((s) => s.name);
    state.pledge.source = "ملف " + f.name;
  }
  /* جدول ذوي الإعاقة: الحالة الصحية وبجانبها خانة «إعاقة سمعية؟» (تُحفظ بالطالب) */
  function pledgeHearBox(students) {
    const dis = students.filter(App.pledgeSheet.isDis).sort((a, b) => clean(a.track).localeCompare(clean(b.track), "ar") || clean(a.name).localeCompare(clean(b.name), "ar"));
    if (!dis.length) return "";
    const nh = dis.filter(App.pledgeSheet.isHear).length;
    return `<details class="cc-help cc-wide" data-open="hear" ${state.open.hear ? "open" : ""}><summary><b>♿ ذوو الإعاقة (${ui.fmt(dis.length)}) — حدّد من إعاقته سمعية (${ui.fmt(nh)})</b></summary>
      <p class="cc-note">يُطبع غير السمعيين من ذوي الإعاقة قبل السمعيين، والسمعيون في آخر الأسماء في كل مسار، في كل الكشوف.</p>
      <div class="cc-tbl-wrap"><table class="cc-tbl"><thead><tr><th>الاسم</th><th>المسار</th><th>الحالة الصحية</th><th>إعاقة سمعية؟</th></tr></thead><tbody>${dis.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.track || "")}</td><td>${esc(s.health)}</td><td><input type="checkbox" data-hear="${esc(hearKey(s))}" ${App.pledgeSheet.isHear(s) ? "checked" : ""} aria-label="إعاقة سمعية: ${esc(s.name)}"></td></tr>`).join("")}</tbody></table></div></details>`;
  }
  async function pledgeAll(kind) { for (const m of [undefined, "announcer", "health"]) await pledgeOutput(kind, m); }
  async function pledgeOutput(kind, mode) {
    const b = pledgeBlocks(mode); if (!b) return;
    const title = mode === "health" ? (state.pledge.opts.healthTitle || "كشف الوضع الصحي للمتدربين") : mode === "announcer" ? (state.pledge.opts.announcerTitle || "كشف أسماء الخريجين") : (state.pledge.opts.title || "تعهد استلام الحقيبة");
    if (kind === "print") return App.docRender.print(b.blocks, title, false);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ }
    await App.docRender.exportWord(b.blocks, App.docRender.cleanFileName(title + (mode === "announcer" ? " - للمذيع" : "") + " " + ui.todayISO()));
  }
  /* كشف رسائل SMS: ملف كامل فيه كل المسارات، ثم ملف مستقل لكل مسار باسمه. الجوال والهوية نصّ حتى لا يضيع الصفر */
  const SMS_HEADS = ["الاسم", "رقم الهوية", "رقم الجوال", "المسار", "المرحلة", "رقم الكرسي", "لون القطاع"];
  /* لون مقاعد المسار من صفحة الاحتفالات (أحدث حفل): تُطابَق الأسماء بالكلمات لأن صيغتها تختلف عن نظام المركز */
  const trackWords = (t) => new Set(String(t || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/[()\/\-–]/g, " ").split(/\s+/).map((w) => w.replace(/^(وال|ال|و)(?=...)/, "")).filter((w) => w && w !== "مسار"));
  function seatColor(track) {
    const ev = (App.store.get().celebrations || [])[0], a = trackWords(track); let best = "", top = 0;
    ((ev && ev.tracks) || []).forEach((t) => { const b = trackWords(t.name); let n = 0; b.forEach((w) => { if (a.has(w)) n++; }); const v = n / (Math.min(a.size, b.size) || 1); if (v > top && v >= 0.6) { top = v; best = String(t.color || ""); } });
    return best;
  }
  async function pledgeSmsXlsx() {
    const st = pledgeStudents(); if (!st.length) return false;
    const have = st.filter((s) => clean(s.phone)).length;
    if (!have) { state.resultError = "لا توجد أرقام جوالات في القائمة. اضغط «اجلب الطلاب من المركز» من جديد، أو ارفع ملف Excel فيه عمود «الجوال»."; render(); return false; }
    const list = st.slice().sort((a, b) => clean(a.track).localeCompare(clean(b.track), "ar") || clean(a.name).localeCompare(clean(b.name), "ar"));
    const o = state.pledge.opts || pledgeOpts(), seats = new Map(App.pledgeSheet.chairs(st, o, o.chairStart).map((x) => [x.name + "|" + x.id, x.n]));
    const colors = new Map(), colorOf = (t) => { if (!colors.has(t)) colors.set(t, seatColor(t)); return colors.get(t); };
    const row = (s) => [clean(s.name), String(clean(s.id)), String(clean(s.phone)), clean(s.track), clean(s.stage), seats.has(clean(s.name) + "|" + clean(s.id)) ? String(seats.get(clean(s.name) + "|" + clean(s.id))) : "", colorOf(clean(s.track))];
    const save = async (wb, name) => ui.download(name + " " + ui.todayISO() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const all = new ExcelJS.Workbook();
    fmtSheet(all.addWorksheet("كل المسارات"), SMS_HEADS, list.map(row));
    await save(all, "كشف رسائل SMS - كل المسارات");
    const used = new Set();
    for (const tr of [...new Set(list.map((s) => clean(s.track)))]) {   // ملف مستقل لكل مسار، باسم المسار
      const base = (tr.replace(/[\\/:*?"<>|\[\]]/g, " ").trim() || "بلا مسار").slice(0, 80);
      let name = base, k = 2; while (used.has(name)) name = base + " " + (k++); used.add(name);
      const wb = new ExcelJS.Workbook();
      fmtSheet(wb.addWorksheet("الأرقام"), SMS_HEADS, list.filter((s) => clean(s.track) === tr).map(row));
      ui.download(name + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    }
    ui.toast("جُهّزت ملفات الرسائل (" + ui.fmt(have) + " رقماً" + (st.length > have ? "، و" + ui.fmt(st.length - have) + " بلا رقم" : "") + ")");
    return true;
  }
  /* يجمع كل ما ينزّله make في ملف مضغوط واحد بدل تنزيلات متتابعة. يعيد [نتيجة make، عدد الملفات] */
  async function zipDownloads(zipName, make) {
    const real = ui.download, files = [];
    let res;
    try {
      ui.download = (name, blob) => files.push([name, blob]);
      res = await make();
    } finally { ui.download = real; }
    if (files.length) {
      const zip = new JSZip();
      for (const [name, blob] of files) zip.file(name, await blob.arrayBuffer());
      ui.download(zipName + " " + ui.todayISO() + ".zip", await zip.generateAsync({ type: "blob", compression: "DEFLATE" }));
    }
    return [res, files.length];
  }
  async function pledgeSmsZip() {
    if (!pledgeStudents().length) return;
    try { const [, n] = await zipDownloads("أرقام رسائل SMS", pledgeSmsXlsx); if (n) ui.toast("نُزّل ملف مضغوط فيه " + ui.fmt(n) + " ملفات: كل المسارات، ثم كل مسار باسمه"); }
    catch (e) { state.resultError = "تعذّر التصدير: " + (e.message || e); render(); }
  }
  /* كل الملفات دفعة واحدة: التعهد، نسخة المذيع، ملفات الرسائل، أرقام الكراسي */
  async function pledgeBundle() {
    const st = pledgeStudents(); if (!st.length) return;
    try {
      const [sms, n] = await zipDownloads("ملفات حفل تسليم الحقيبة", async () => {
        /* استراحة بين الملفات ليبقى المتصفح مستجيباً ويظهر التقدم (مئات الأسماء تأخذ ثوانيَ لكل ملف) */
        const step = async (text) => { ui.toast(text); await new Promise((r) => setTimeout(r, 60)); };
        for (const m of [undefined, "announcer"]) {   // Word و PDF لكشف التوقيع ونسخة المذيع
          const what = m ? "نسخة المذيع" : "كشف التوقيع";
          await step("يجري تجهيز " + what + " (Word)…");
          await pledgeOutput("word", m);
          await step("يجري تجهيز " + what + " (PDF)… لا تغلق الصفحة");
          App.docRender.pdfMode = true;
          try { await pledgeOutput("word", m); } finally { App.docRender.pdfMode = false; }
        }
        await step("يجري تجهيز كشوف الرسائل وأرقام الكراسي…");
        const ok = await pledgeSmsXlsx();
        const o = state.pledge.opts || pledgeOpts(), items = App.pledgeSheet.chairs(st, o, o.chairStart);
        ui.download("أرقام الكراسي " + ui.todayISO() + ".docx", await App.chairNumbers.docx(items, { names: !!o.chairNames, tags: !!o.chairTags || new Set(items.map((x) => x.track)).size > 1, logos: o.chairLogos !== false }));
        return ok;
      });
      ui.toast(sms ? "نُزّل ملف مضغوط فيه " + ui.fmt(n) + " ملفات" : "نُزّل الملف المضغوط بلا كشف الرسائل لعدم وجود أرقام جوالات");
    } catch (e) { state.resultError = "تعذّر التصدير: " + (e.message || e); render(); }
  }

  /* ما ينقص كل طالب: صفّه في كل نموذج (وقّع/لم يوقّع/مراجعة) وقائمة النماذج التي لم يوقّعها */
  const SIG_CELL = { signed: "✓ وقّع", blank: "✗ ناقص (بلا توقيع)", absent: "✗ ناقص", review: "؟ مراجعة" };
  function sigMatrix() {
    const forms = sigForms(), os = forms.map((f) => sigCompute(f));
    if (!os.length || os.some((o) => !o)) return null;
    const rows = os[0].items.map((it, i) => {
      const sts = os.map((o) => o.items[i].st);
      return { reg: it.reg, sts, miss: forms.filter((f, k) => sts[k] === "absent" || sts[k] === "blank"), rev: forms.filter((f, k) => sts[k] === "review") };
    });
    rows.sort((a, b) => b.miss.length - a.miss.length || a.reg.name.localeCompare(b.reg.name, "ar"));
    return { forms, rows };
  }
  /* الأعمدة: بيانات الطالب (مع المسار والمرحلة والمجموعة)، ثم عمود مستقل لكل نموذج، ثم عدد الناقص وملخّصه */
  const sigMatrixHeads = (m) => ["الاسم", "رقم الهوية", "الجوال", "المسار", "المرحلة", "المجموعة", ...m.forms, "عدد الناقص", "ينقصه"];
  const sigMatrixRow = (x) => [x.reg.name, x.reg.id, x.reg.phone, pledgeTrackOf(x.reg.course), stageOf(x.reg.course) || stageFromGroup(grpCode(x.reg.group) || "") || "", grpCode(x.reg.group) || x.reg.group, ...x.sts.map((s) => SIG_CELL[s]), x.miss.length, x.miss.length ? x.miss.join("، ") : x.rev.length ? "مكتمل (يحتاج مراجعة: " + x.rev.join("، ") + ")" : "مكتمل ✓"];

  return { hearSet, pledgeOpts, pledgeSave, pledgeStudents, pledgeFillGender, pledgeSexData, pledgeGenderFetch, pledgeBlocks, INV_K, invPdf, 
    invDownload, pledgeView, runPledge, pledgeTrackOf, pledgeFromFile, pledgeAll, pledgeOutput, pledgeSmsZip, pledgeBundle, SIG_CELL, 
    sigMatrix, sigMatrixHeads, sigMatrixRow };
  };
})(window.App = window.App || {});
