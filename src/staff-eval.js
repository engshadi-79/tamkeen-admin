/* تقييم الموظفين: سجل ملاحظات بالوقائع (بلا درجات)، ثم تقرير لكل موظف عن فترة.
   البيانات حسّاسة: تبقى على الخادم وفي ذاكرة الصفحة فقط، ولا تُكتب في تخزين الجهاز ولا تمرّ بالمزامنة. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const TYPES = ["إيجابي", "يحتاج تحسيناً", "للعلم"];
  const AXES = ["الالتزام والدوام", "إنجاز المهام", "جودة العمل", "التعاون مع الفريق", "التعامل مع المتدربين", "المبادرة"];
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dmy = (s) => { const [y, m, d] = String(s).split("-"); return +d + "/" + +m + "/" + y; };
  let all = null, error = "", editing = "", person = "", from = "", to = "";

  const staff = () => (App.staffAtt ? App.staffAtt.roster() : []);
  const notes = () => (all || []).filter((n) => n.kind !== "summary");
  const inPeriod = (n) => n.date >= from && n.date <= to;
  const people = () => [...new Set(staff().concat(notes().filter(inPeriod).map((n) => n.person)))];
  const summaryId = (name) => "sum|" + from + "|" + to + "|" + name.slice(0, 50);
  const summaryOf = (name) => ((all || []).find((n) => n.id === summaryId(name)) || {}).text || "";

  /* محتوى تقرير موظف (تستعمله الشاشة وملف Word) */
  function report(name) {
    const mine = notes().filter((n) => n.person === name).sort((a, b) => a.date.localeCompare(b.date));
    const list = mine.filter(inPeriod);
    const att = App.staffAtt && App.staffAtt.personStats ? App.staffAtt.personStats(name, from, to) : null;
    return {
      name, list, att,
      counts: TYPES.map((t) => list.filter((n) => n.type === t).length),
      axes: AXES.map((a) => ({ axis: a, items: list.filter((n) => n.axis === a) })).filter((x) => x.items.length),
      strengths: list.filter((n) => n.type === TYPES[0]),
      improve: list.filter((n) => n.type === TYPES[1]),
      agreed: list.filter((n) => n.action),
      earlier: mine.filter((n) => n.date < from && n.action && !n.done),
      summary: summaryOf(name),
    };
  }
  const attText = (att) => att && att.days ? "أيام العمل المحتسبة " + att.days + " — غياب " + att["غياب"].length + "، إجازة " + att["إجازة"].length + "، تأخير " + att["تأخير"].length : "لا توجد أيام دوام محتسبة في الفترة";

  async function load() {
    error = "";
    try { all = await App.cloud.staffNotes(); }
    catch (e) { all = null; error = e && e.message ? e.message : "تعذّر التحميل"; }
    draw();
  }

  const options = (list, cur, first) => (first ? '<option value="">' + first + "</option>" : "") + list.map((x) => "<option" + (x === cur ? " selected" : "") + ">" + esc(x) + "</option>").join("");

  function formHtml() {
    const n = notes().find((x) => x.id === editing) || {};
    return '<div class="card"><h3>' + (editing ? "تعديل ملاحظة" : "ملاحظة جديدة") + '</h3><div class="se-form">'
      + '<label class="field"><span>الموظف</span><select id="se-person">' + options([...new Set(staff().concat(n.person ? [n.person] : []))], n.person || person, "— اختر —") + "</select></label>"
      + '<label class="field"><span>التاريخ</span><input type="date" id="se-date" value="' + esc(n.date || iso(new Date())) + '"></label>'
      + '<label class="field"><span>النوع</span><select id="se-type">' + options(TYPES, n.type || TYPES[0]) + "</select></label>"
      + '<label class="field"><span>المحور</span><select id="se-axis">' + options(AXES, n.axis || AXES[0]) + "</select></label>"
      + '<label class="field se-wide"><span>ما حدث (بالوقائع)</span><textarea id="se-text" rows="3">' + esc(n.text) + "</textarea></label>"
      + '<label class="field se-wide"><span>ما اتُّفق عليه (اختياري)</span><input type="text" id="se-action" value="' + esc(n.action) + '"></label>'
      + '<button type="button" class="btn" data-se="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-se="cancel">إلغاء</button>' : "") + "</div></div>";
  }

  const noteHtml = (n) => '<div class="se-note' + (n.done ? " se-done" : "") + '"><b>' + dmy(n.date) + " — " + esc(n.type) + " — " + esc(n.axis) + "</b><p>" + esc(n.text) + "</p>"
    + (n.action ? '<p class="cc-note">اتُّفق على: ' + esc(n.action) + ' <label><input type="checkbox" data-se-done="' + esc(n.id) + '"' + (n.done ? " checked" : "") + "> تمّ</label></p>" : "")
    + '<button type="button" class="btn secondary small" data-se="edit" data-id="' + esc(n.id) + '">تعديل</button> <button type="button" class="btn secondary small" data-se="del" data-id="' + esc(n.id) + '">حذف</button></div>';

  function reportHtml() {
    const names = people();
    let html = '<div class="card"><h3>تقرير الفترة</h3><div class="se-form">'
      + '<label class="field"><span>من</span><input type="date" id="se-from" value="' + from + '"></label>'
      + '<label class="field"><span>إلى</span><input type="date" id="se-to" value="' + to + '"></label>'
      + '<label class="field"><span>الموظف</span><select id="se-who">' + options(names, person, "الكل (ملخص)") + "</select></label>"
      + '<button type="button" class="btn secondary" data-se="word">⤓ تقرير Word' + (person ? "" : " للجميع") + "</button></div>";
    if (!names.length) return html + '<p class="cc-note">لا أسماء بعد: أضفها في «دوام الموظفين».</p></div>';
    if (!person) {
      html += '<table class="ar-grid"><thead><tr><th>الموظف</th><th>إيجابي</th><th>يحتاج تحسيناً</th><th>للعلم</th><th>الدوام</th></tr></thead><tbody>'
        + names.map((name) => { const r = report(name); return '<tr><td><button type="button" class="btn secondary small" data-se="open" data-name="' + esc(name) + '">' + esc(name) + "</button></td>" + r.counts.map((c) => "<td>" + c + "</td>").join("") + "<td>" + esc(attText(r.att)) + "</td></tr>"; }).join("") + "</tbody></table>";
      const none = names.filter((name) => !report(name).list.length);
      if (none.length) html += '<p class="pl-warn">لم تُسجَّل ملاحظة في هذه الفترة لـ: ' + none.map(esc).join("، ") + "</p>";
      return html + "</div>";
    }
    const r = report(person);
    html += "<h4>" + esc(person) + "</h4><p>" + esc(attText(r.att)) + "</p>"
      + (r.earlier.length ? "<h4>متابعة ما اتُّفق عليه سابقاً</h4>" + r.earlier.map(noteHtml).join("") : "")
      + (r.list.length ? r.axes.map((x) => "<h4>" + esc(x.axis) + " (" + x.items.length + ")</h4>" + x.items.map(noteHtml).join("")).join("") : '<p class="cc-note">لا ملاحظات في هذه الفترة.</p>')
      + '<label class="field se-wide"><span>خلاصة المدير (تظهر في التقرير)</span><textarea id="se-summary" rows="4" data-of="' + esc(summaryId(person)) + '">' + esc(r.summary) + "</textarea></label>"
      + '<button type="button" class="btn small" data-se="summary">حفظ الخلاصة</button>';
    return html + "</div>";
  }

  /* reportOnly: لا يُعاد رسم النموذج فيضيع ما يُكتب فيه */
  function draw(reportOnly) {
    const host = $("se-body"); if (!host) return;
    if (error) { host.innerHTML = '<div class="card"><p class="pl-warn">⚠ ' + esc(error) + '</p><p class="cc-note">تحتاج الصفحة إلى تسجيل الدخول بحساب المدير، وإلى دالة الخادم بالنسخة 30. لا يُحفظ شيء قبل ذلك.</p><button type="button" class="btn secondary small" data-se="reload">أعد المحاولة</button></div>'; return; }
    if (!all) { host.innerHTML = '<p class="cc-note">جارٍ التحميل…</p>'; return; }
    const box = $("se-report"), typed = $("se-summary"), keep = typed && typed.dataset.of === summaryId(person) && typed.value !== typed.defaultValue ? typed.value : null;
    if (reportOnly && box) box.innerHTML = reportHtml();
    else host.innerHTML = formHtml() + '<div id="se-report">' + reportHtml() + "</div>";
    if (keep !== null && $("se-summary")) $("se-summary").value = keep;
  }

  /* ===== Word ===== */
  const xml = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const para = (text, o) => { o = o || {}; const size = o.size || 28; return '<w:p><w:pPr><w:bidi/><w:spacing w:after="80"/>' + (o.center ? '<w:jc w:val="center"/>' : "") + '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Sakkal Majalla" w:hAnsi="Sakkal Majalla" w:cs="Sakkal Majalla"/>' + (o.bold ? "<w:b/><w:bCs/>" : "") + (o.color ? '<w:color w:val="' + o.color + '"/>' : "") + '<w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/><w:rtl/></w:rPr><w:t xml:space="preserve">' + xml(text) + "</w:t></w:r></w:p>"; };
  const head = (t) => para(t, { bold: true, size: 30, color: "0F4C5C" });
  const line = (n) => para("• " + dmy(n.date) + " — " + n.axis + ": " + n.text + (n.action ? " (اتُّفق على: " + n.action + (n.done ? " — تمّ" : "") + ")" : ""));
  const section = (title, items) => head(title) + (items.length ? items.map(line).join("") : para("—"));
  function body(name) {
    const r = report(name);
    return para("تقرير متابعة الأداء", { bold: true, center: true, size: 36, color: "0F4C5C" })
      + para("الموظف: " + name, { bold: true }) + para("الفترة: من " + dmy(from) + " إلى " + dmy(to))
      + head("الحضور") + para(attText(r.att))
      + section("نقاط القوة", r.strengths) + section("ما يحتاج تطويراً", r.improve)
      + section("ملاحظات للعلم", r.list.filter((n) => n.type === TYPES[2]))
      + (r.earlier.length ? section("متابعة ما اتُّفق عليه سابقاً (لم يُغلق)", r.earlier) : "")
      + head("خلاصة المدير") + (r.summary || " ").split("\n").map((t) => para(t)).join("")
      + para(" ") + para("توقيع المدير: ........................          توقيع الموظف: ........................");
  }
  async function docx(names) {
    const zip = new window.JSZip();
    const brk = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    zip.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file("word/document.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + names.map(body).join(brk)
      + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/><w:bidi/></w:sectPr></w:body></w:document>');
    return zip.generateAsync({ type: "uint8array" });
  }

  async function save(note) {
    const r = await App.cloud.staffNoteSave(note);
    const i = all.findIndex((n) => n.id === r.note.id);
    if (i < 0) all.push(r.note); else all[i] = r.note;
  }

  async function onClick(e) {
    const b = e.target.closest("[data-se]"); if (!b) return;
    const act = b.dataset.se;
    try {
      if (act === "reload") return void load();
      if (act === "save") {
        const old = notes().find((n) => n.id === editing) || {};
        const note = { id: editing || "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), kind: "note", person: $("se-person").value, date: $("se-date").value, type: $("se-type").value, axis: $("se-axis").value, text: $("se-text").value.trim(), action: $("se-action").value.trim(), done: !!old.done };
        if (!note.person || !note.date || !note.text) return void App.ui.toast("اختر الموظف واكتب ما حدث");
        b.disabled = true; await save(note); editing = ""; App.ui.toast("حُفظت الملاحظة");
      } else if (act === "cancel") editing = "";
      else if (act === "edit") editing = b.dataset.id;
      else if (act === "del") {
        if (!window.confirm("حذف هذه الملاحظة نهائياً؟")) return;
        await App.cloud.staffNoteDelete(b.dataset.id); all = all.filter((n) => n.id !== b.dataset.id);
      } else if (act === "open") person = b.dataset.name;
      else if (act === "summary") { await save({ id: summaryId(person), kind: "summary", person, from, to, text: $("se-summary").value.trim() }); App.ui.toast("حُفظت الخلاصة"); }
      else if (act === "word") {
        const names = person ? [person] : people();
        if (!names.length) return void App.ui.toast("لا أسماء للتقرير");
        App.ui.download("تقرير الأداء " + (person || "للجميع") + " " + from + " - " + to + ".docx", new Blob([await docx(names)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
        return;
      }
      draw(act === "open" || act === "summary" || act === "del" && b.dataset.id !== editing);
      if (act === "edit") $("se-text").focus();
    } catch (err) { b.disabled = false; App.ui.toast("تعذّر: " + err.message); }
  }
  async function onChange(e) {
    const el = e.target;
    if (el.id === "se-from" && el.value > "2000") from = el.value;
    else if (el.id === "se-to" && el.value > "2000") to = el.value;
    else if (el.id === "se-who") person = el.value;
    else if (el.dataset.seDone) {
      const n = notes().find((x) => x.id === el.dataset.seDone);
      if (n) try { await save(Object.assign({}, n, { done: el.checked })); } catch (err) { App.ui.toast("تعذّر: " + err.message); }
    } else return;
    draw(true);
  }
  /* يُعاد التحميل من الخادم كلما فُتحت الصفحة */
  function render() {
    const view = $("view-staffeval"); if (!view) return;
    /* لا data-se على القسم نفسه: كانت كل ضغطة داخله تُعدّ زراً فيُعاد الرسم وتُغلق القائمة */
    if (!view.dataset.bound) { view.dataset.bound = "1"; view.addEventListener("click", onClick); view.addEventListener("change", onChange); }
    if (!from) { const d = new Date(); from = iso(new Date(d.getFullYear(), d.getMonth(), 1)); to = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }
    draw();
    load();
  }
  /* الخروج من الحساب يمسح ما في الذاكرة */
  const forget = () => { all = null; editing = person = ""; if ($("se-body")) $("se-body").innerHTML = ""; };
  if (App.cloud && App.cloud.onAuth) App.cloud.onAuth(() => { if (!(App.profile && App.profile.isAdmin())) forget(); });

  App.staffEval = { render, report, docx, forget };
})(window.App = window.App || {});
