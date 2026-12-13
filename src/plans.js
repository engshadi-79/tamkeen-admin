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
  const cur = () => list().find((p) => p.id === curId) || list()[0] || null;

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
  function calendar(p) {
    const total = daysOf(p), swap = num(p.swap, 13), other = p.first === "mw" ? "stt" : "mw";
    return [p.first, other].map((g) => {
      const out = []; let dt = p.start, guard = 0;
      const second = g === "mw" ? "stt" : "mw";
      while (out.length < total && guard++ < 1500) {
        if (pat(out.length < swap ? g : second).includes(at(dt).getDay()) && !isOff(dt)) out.push(dt);
        dt = next(dt);
      }
      return { base: g, then: second, dates: out };
    });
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

  /* ===== الصفحة ===== */
  function render() {
    const host = $("pl-body"); if (!host) return;
    const all = list(), p = cur(); if (p) curId = p.id;
    const bar = '<div class="pl-bar"><select id="pl-sel">' + all.map((x) => '<option value="' + x.id + '"' + (x.id === curId ? " selected" : "") + ">" + esc(x.stage) + "</option>").join("") + '</select><button type="button" class="btn" data-pl="new">خطة جديدة</button>' + (p ? '<button type="button" class="btn secondary" data-pl="copy">مرحلة جديدة من هذه</button><button type="button" class="btn secondary" data-pl="del">حذف</button>' : "") + "</div>";
    if (!p) { host.innerHTML = bar + '<div class="card"><p class="cc-note">لا خطط بعد. اضغط «خطة جديدة».</p></div>'; return; }
    const F = (k, label, type) => '<label class="field"><span>' + label + '</span><input data-pl-f="' + k + '" type="' + (type || "text") + '" value="' + esc(p[k]) + '"></label>';
    const cal = p.start ? calendar(p) : null, tracks = lines(p.tracks), C = contents(), total = daysOf(p);
    host.innerHTML = bar
      + '<div class="card"><h3>بيانات المرحلة</h3><div class="grid-fields">' + F("stage", "اسم المرحلة") + F("start", "تاريخ البداية", "date") + F("total", "ساعات المسار", "number") + F("daily", "ساعات اليوم", "number") + F("intro", "ساعات المهارات الحياتية", "number") + F("practical", "ساعات التطبيق العملي", "number") + F("swap", "تبديل الدوام بعد اليوم", "number") + F("seats", "متدربون لكل دورة", "number") + F("to", "الخطاب موجّه إلى") + F("signer", "معدّ الخطة") + "</div>"
      + '<p class="cc-note">المجموعة الأولى تبدأ بـ<b>' + patName(p.first) + "</b>، والثانية بالأيام الأخرى. <button type=\"button\" class=\"conv-link\" data-pl=\"swapg\">بدّل</button></p>"
      + '<label class="field"><span>المسارات (سطر لكل مسار)</span><textarea data-pl-f="tracks" rows="5">' + esc(p.tracks) + "</textarea></label></div>"
      + '<div class="card"><h3>الأنشطة المرافقة</h3><p class="cc-note">اترك التاريخين فارغين ليمتد النشاط طول المرحلة.</p><table class="ar-grid"><thead><tr><th>النشاط</th><th>من</th><th>إلى</th><th></th></tr></thead><tbody>'
      + (p.acts || []).map((a, i) => '<tr><td><input data-pl-a="' + i + '|name" value="' + esc(a.name) + '"></td><td><input type="date" data-pl-a="' + i + '|from" value="' + esc(a.from) + '"></td><td><input type="date" data-pl-a="' + i + '|to" value="' + esc(a.to) + '"></td><td><button type="button" class="conv-link" data-pl="delact" data-i="' + i + '">✕</button></td></tr>').join("")
      + '</tbody></table><button type="button" class="btn secondary small" data-pl="addact">+ نشاط</button></div>'
      + '<div class="card"><h3>محتوى المسارات</h3><p class="cc-note">سطر لكل يوم تدريبي (' + total + " يوماً). يُحفظ مرة واحدة ويُستعمل في كل مرحلة. أو استورده من خطة Word سابقة.</p>"
      + '<label class="btn secondary small">📥 استيراد من Word<input type="file" id="pl-imp" accept=".docx" hidden></label>'
      + tracks.map((t) => { const n = lines(C[trackKey(t)]).length; return "<details><summary>" + esc(t) + " — " + (n === total ? "✔ " : "") + n + " من " + total + ' يوماً</summary><textarea class="pl-content" data-pl-c="' + esc(trackKey(t)) + '" rows="10">' + esc(C[trackKey(t)] || "") + "</textarea></details>"; }).join("")
      + "</div>"
      + (cal ? '<div class="card"><h3>التقويم</h3><p class="cc-note">' + cal.map((g, i) => "المجموعة " + ord[i] + ": من " + dmy(g.dates[0]) + " إلى " + dmy(g.dates[g.dates.length - 1])).join(" — ") + '</p><div class="pl-actions"><button type="button" class="btn" data-pl="xlsx">تصدير المخطط Excel</button><button type="button" class="btn" data-pl="docx">تصدير الخطة التدريبية Word</button></div><div class="ar-grid-wrap"><table class="ar-grid pl-cal"><thead><tr><th>اليوم التدريبي</th><th>المجموعة الأولى</th><th>المجموعة الثانية</th><th>التصنيف</th></tr></thead><tbody>'
        + Array.from({ length: total }, (_, i) => "<tr><td>" + (i + 1) + "</td>" + cal.map((g) => "<td>" + (g.dates[i] ? WD[at(g.dates[i]).getDay()] + " " + dmy(g.dates[i]) : "—") + "</td>").join("") + "<td>" + typeOf(p, i + 1) + "</td></tr>").join("") + "</tbody></table></div></div>"
        : '<div class="card"><p class="cc-note">أدخل «تاريخ البداية» ليُحسب التقويم.</p></div>');
  }

  function newPlan(from) {
    const p = from ? Object.assign(JSON.parse(JSON.stringify(from)), { id: "sp" + Date.now().toString(36), stage: from.stage + " (نسخة)", start: "" }) : blank();
    if (from) (p.acts || []).forEach((a) => { a.from = ""; a.to = ""; });
    list().unshift(p); curId = p.id; save(); render();
    return p;
  }

  /* ===== Excel ===== */
  async function xlsx(p) {
    if (!window.ExcelJS) throw new Error("تعذّر تحميل مكتبة Excel");
    const cal = calendar(p), [from, to] = span(cal), days = allDays(from, to), tracks = lines(p.tracks);
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("خطة " + String(p.stage).replace(/[\\/?*[\]:]/g, " ").slice(0, 25), { views: [{ rightToLeft: true, state: "frozen", xSplit: 3, ySplit: 4 }], pageSetup: { orientation: "landscape", paperSize: 8, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    const FIRST = 4, LAST = FIRST + days.length - 1, line = { style: "thin", color: { argb: "FF808080" } }, box = { top: line, left: line, bottom: line, right: line };
    const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
    const cell = (r, c, v, opt) => { const x = ws.getCell(r, c); if (v !== undefined) x.value = v; x.border = box; x.alignment = { horizontal: "center", vertical: "middle", wrapText: true, readingOrder: "rtl" }; if (opt && opt.fill) x.fill = fill(opt.fill); x.font = { name: "Arial", size: (opt && opt.size) || 9, bold: !!(opt && opt.bold), color: { argb: (opt && opt.color) || "FF000000" } }; return x; };
    ws.getColumn(1).width = 5; ws.getColumn(2).width = 10; ws.getColumn(3).width = 48;
    for (let c = FIRST; c <= LAST; c++) ws.getColumn(c).width = 4.3;
    ws.mergeCells(1, 1, 1, LAST); cell(1, 1, "الخطة التدريبية لـ" + p.stage + " — مشروع التمكين الاقتصادي", { fill: "FF1F3864", color: "FFFFFFFF", bold: true, size: 13 }); ws.getRow(1).height = 26;
    ["الشهر", "اليوم", "التاريخ"].forEach((t, i) => { ws.mergeCells(2 + i, 1, 2 + i, 3); cell(2 + i, 1, t, { fill: "FFD9E1F2", bold: true }); });
    for (let i = 0, start = 0; i < days.length; i++) {
      const c = FIRST + i, d = at(days[i]), end = i === days.length - 1 || at(days[i + 1]).getMonth() !== d.getMonth();
      cell(3, c, WD[d.getDay()], { fill: isOff(days[i]) ? "FFBFBFBF" : "FFD9E1F2", size: 7 }); ws.getCell(3, c).alignment = { textRotation: 90, horizontal: "center", vertical: "middle" };
      cell(4, c, d.getDate(), { fill: isOff(days[i]) ? "FFBFBFBF" : "FFD9E1F2", bold: true });
      cell(2, c, undefined, { fill: "FF8EA9DB", bold: true });
      if (end) { if (i > start) ws.mergeCells(2, FIRST + start, 2, c); ws.getCell(2, FIRST + start).value = MONTHS[d.getMonth()] + " " + d.getFullYear(); start = i + 1; }
    }
    ws.getRow(3).height = 46;
    let r = 5;
    const row = (label, opt) => { if (opt && opt.cat !== undefined) { cell(r, 1, opt.n); cell(r, 2, opt.cat); cell(r, 3, label); } else { ws.mergeCells(r, 1, r, 3); cell(r, 1, label, { bold: true }); }
      days.forEach((d, i) => { const v = opt && opt.value ? opt.value(d) : undefined, on = opt && opt.on && opt.on(d); cell(r, FIRST + i, v, { fill: isOff(d) ? "FFD9D9D9" : on ? opt.color : undefined, size: 8 }); }); r++; };
    cal.forEach((g, gi) => row("المجموعة " + ord[gi] + " (" + patName(g.base) + ") وبعد اليوم " + num(p.swap, 13) + " " + patName(g.then), { on: (d) => g.dates.includes(d), value: (d) => (g.dates.indexOf(d) >= 0 ? g.dates.indexOf(d) + 1 : undefined), color: gi ? "FFF4B183" : "FFA9D08E" }));
    cell(r, 1, "م", { fill: "FF1F3864", color: "FFFFFFFF", bold: true }); cell(r, 2, "مهني/ تقني", { fill: "FF1F3864", color: "FFFFFFFF", bold: true }); cell(r, 3, "الأنشطة", { fill: "FF1F3864", color: "FFFFFFFF", bold: true });
    days.forEach((d, i) => cell(r, FIRST + i, undefined, { fill: "FF1F3864" })); r++;
    const training = new Set(cal.flatMap((g) => g.dates));
    let n = 1;
    tracks.forEach((t) => row(t + " — مجموعة (1+2)", { n: n++, cat: isDigital(t) ? "تقني" : "مهني", on: (d) => training.has(d), color: isDigital(t) ? "FF9BC2E6" : "FFFFD966" }));
    (p.acts || []).filter((a) => a.name).forEach((a) => row(a.name, { n: n++, cat: "", on: (d) => d >= (a.from || from) && d <= (a.to || to), color: "FFC9C9FF" }));
    r += 1;
    const head = ["البند", "عدد الساعات", "ساعات اليوم", "أيام التدريب"], cols = [3, 4, 8, 12], widths = [1, 4, 4, 4];
    const put = (vals, opt) => { vals.forEach((v, i) => { if (widths[i] > 1) ws.mergeCells(r, cols[i], r, cols[i] + widths[i] - 1); cell(r, cols[i], v, opt); }); r++; };
    put(head, { fill: "FFD9E1F2", bold: true });
    const daily = num(p.daily, 5), parts = [["المهارات الحياتية وريادة الأعمال", num(p.intro, 10)], ["التدريب التخصصي المهني/التقني", num(p.total, 130) - num(p.intro, 10) - num(p.practical, 40)], ["التدريب العملي التطبيقي", num(p.practical, 40)]], r0 = r;
    parts.forEach(([name, h]) => put([name, h, daily, { formula: "D" + r + "/H" + r, result: h / daily }]));
    put(["الإجمالي", { formula: "SUM(D" + r0 + ":D" + (r - 1) + ")", result: num(p.total, 130) }, daily, { formula: "SUM(L" + r0 + ":L" + (r - 1) + ")", result: num(p.total, 130) / daily }], { bold: true });
    return wb.xlsx.writeBuffer();
  }

  /* ===== Word ===== */
  const xml = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  function para(text, o) {
    o = o || {};
    return '<w:p><w:pPr><w:bidi/><w:spacing w:after="' + (o.after == null ? 120 : o.after) + '"/>' + (o.center ? '<w:jc w:val="center"/>' : "") + (o.page ? "<w:pageBreakBefore/>" : "") + '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:rtl/>' + (o.bold ? "<w:b/><w:bCs/>" : "") + '<w:sz w:val="' + (o.size || 24) + '"/><w:szCs w:val="' + (o.size || 24) + '"/></w:rPr><w:t xml:space="preserve">' + xml(text) + "</w:t></w:r></w:p>";
  }
  function table(rows, widths, head) {
    const b = (t) => "<w:" + t + ' w:val="single" w:sz="4" w:space="0" w:color="808080"/>';
    return '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="' + widths.reduce((a, x) => a + x, 0) + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(b).join("") + "</w:tblBorders></w:tblPr><w:tblGrid>" + widths.map((w) => '<w:gridCol w:w="' + w + '"/>').join("") + "</w:tblGrid>"
      + rows.map((r, i) => "<w:tr>" + (head && !i ? "<w:trPr><w:tblHeader/></w:trPr>" : "") + r.map((c, j) => '<w:tc><w:tcPr><w:tcW w:w="' + widths[j] + '" w:type="dxa"/>' + (head && !i ? '<w:shd w:val="clear" w:color="auto" w:fill="D9E1F2"/>' : "") + "</w:tcPr>" + para(c, { after: 0, size: 20, bold: head && !i }) + "</w:tc>").join("") + "</w:tr>").join("") + "</w:tbl>" + para("", { after: 0 });
  }
  async function docx(p) {
    if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
    const cal = calendar(p), tracks = lines(p.tracks), total = daysOf(p), daily = num(p.daily, 5), C = contents(), swap = num(p.swap, 13);
    const intro = num(p.intro, 10), prac = num(p.practical, 40), spec = num(p.total, 130) - intro - prac, first = cal.flatMap((g) => g.dates).sort()[0];
    const range = (a, b) => "اليوم " + a + " - " + b;
    let body = para("بسم الله الرحمن الرحيم", { center: true, bold: true });
    if (p.to) body += para("سعادة " + p.to + " حفظه الله ورعاه،،،", { bold: true });
    body += para("الموضوع: الخطة التدريبية لمشروع التمكين الاقتصادي — " + p.stage + " والتي ستبدأ في " + dmy(first), { bold: true })
      + para("نهديكم أطيب التحيات، وبالإشارة إلى الموضوع أعلاه نضع بين أيديكم الخطة التدريبية لمشروع التمكين الاقتصادي للفئات الأشد ضعفاً وذوي الإعاقة في قطاع غزة.")
      + para("أولاً: الخطة التدريبية للمسارات", { bold: true, size: 28 })
      + table([["البند", "التوضيح"], ["عدد المسارات التدريبية", tracks.length + " (" + tracks.map((t) => t.replace(/^مسار\s*/, "")).join("، ") + ")"], ["عدد الساعات لكل مسار", num(p.total, 130) + " ساعة تدريبية"], ["ساعات التدريب اليومية", daily + " ساعات/اليوم"], ["الأيام التدريبية لكل مسار", total + " يوم تدريبي"], ["تاريخ بداية الدورة", dmy(first)], ["العطلة الأسبوعية", "الجمعة والسبت"], ["المتدربون لكل دورة", num(p.seats, 25) + " متدرباً/ة"]], [3200, 6400], true)
      + table([["البند", "التفاصيل"], ["المهارات الحياتية وريادة الأعمال", intro + " ساعات (" + range(1, intro / daily) + ")"], ["التدريب التخصصي المهني/التقني", spec + " ساعة (" + range(intro / daily + 1, total - prac / daily) + ")"], ["التدريب العملي التطبيقي", prac + " ساعة (" + range(total - prac / daily + 1, total) + ")"]], [3200, 6400], true)
      + para("ثانياً: آلية توزيع المجموعات وتبديل الدوام", { bold: true, size: 28 })
      + cal.map((g, i) => para("المجموعة " + ord[i] + ": الأيام 1 - " + swap + " أيام " + patName(g.base) + "، ثم الأيام " + (swap + 1) + " - " + total + " أيام " + patName(g.then) + "، من " + dmy(g.dates[0]) + " إلى " + dmy(g.dates[g.dates.length - 1]) + ".")).join("")
      + para("ثالثاً: التقويم التدريبي", { bold: true, size: 28, page: true })
      + table([["اليوم", "المجموعة الأولى", "يوم الأسبوع", "المجموعة الثانية", "يوم الأسبوع", "تصنيف الساعات"]].concat(Array.from({ length: total }, (_, i) => [String(i + 1)].concat(cal.flatMap((g) => (g.dates[i] ? [dmy(g.dates[i]), WD[at(g.dates[i]).getDay()]] : ["—", "—"])), [typeOf(p, i + 1)]))), [800, 1500, 1200, 1500, 1200, 3400], true);
    tracks.forEach((t, i) => {
      const rows = lines(C[trackKey(t)]);
      if (rows.length) body += para((i + 1) + ". " + t, { bold: true, size: 28, page: true }) + table([["اليوم", "تصنيف الساعات", "محتوى اليوم التدريبي (" + daily + " ساعات)"]].concat(Array.from({ length: total }, (_, k) => [String(k + 1), typeOf(p, k + 1), rows[k] || ""])), [800, 2600, 6200], true);
    });
    if (p.signer) body += para("معدّ الخطة: " + p.signer, { bold: true });
    const zip = new JSZip();
    zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="500" w:footer="500" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>');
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
    if (act === "del") { if (!window.confirm("حذف «" + p.stage + "»؟")) return; list().splice(list().indexOf(p), 1); curId = ""; }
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
    if (el.id === "pl-imp") {
      const f = el.files && el.files[0]; if (!f) return;
      try { const n = await importDocx(await f.arrayBuffer()); App.ui.toast(n ? "استُورد محتوى " + n + " مسار" : "لم أجد جداول «اليوم | تصنيف الساعات | محتوى» في الملف"); }
      catch (err) { App.ui.toast("تعذّرت قراءة الملف"); }
      return void render();
    }
    if (!p) return;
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
  }

  App.plans = { render: () => { init(); render(); }, create: newPlan, calendar, typeOf, xlsx, docx, importDocx, trackKey, _cur: cur };
})(window.App = window.App || {});
