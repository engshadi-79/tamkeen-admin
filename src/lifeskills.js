/* جدول المهارات الحياتية: موعد كل مسار (التاريخ واليوم والوقت)، مع تنبيه قبله بيوم وفي يومه، وتنبيه لما مضى بلا تأشير.
   يُستورد من جدول Word المعتمد، ويظهر تنبيهه في جرس الصفحة ولوحة المنسق. بلا أسماء أشخاص: مسارات وتواريخ فقط. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const dayName = (s) => WD[new Date(s + "T12:00:00").getDay()];
  const nk = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  const list = () => { const s = App.store.get(); s.lifeSkills = Array.isArray(s.lifeSkills) ? s.lifeSkills : []; return s.lifeSkills; };
  const save = () => App.store.save();
  const uid = () => "ls" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let trackF = "", editing = "";

  const trackNames = () => {
    const a = (App.tracks && App.tracks.ordered ? App.tracks.ordered() : []).map((t) => t.name).filter(Boolean);
    list().forEach((x) => { if (x.track && !a.some((n) => nk(n) === nk(x.track))) a.push(x.track); });
    return a;
  };
  const sorted = () => list().slice().sort((a, b) => a.date.localeCompare(b.date) || String(a.track).localeCompare(String(b.track), "ar"));

  function stats(day) {
    const d = day || today(), l = list();
    const upcoming = l.filter((x) => !x.done && x.date >= d), late = l.filter((x) => !x.done && x.date < d);
    return { n: l.length, done: l.filter((x) => x.done).length, today: l.filter((x) => x.date === d && !x.done), tomorrow: l.filter((x) => gap(d, x.date) === 1 && !x.done),
      week: l.filter((x) => { const g = gap(d, x.date); return g >= 0 && g <= 6 && !x.done; }), upcoming, late,
      next: upcoming.slice().sort((a, b) => a.date.localeCompare(b.date))[0] || null };
  }

  /* للوحة المنسق: جلسة اليوم وغداً، وما مضى بلا تأشير */
  function alerts(day) {
    const d = day || today(), out = [];
    list().filter((x) => !x.done).forEach((x) => {
      const g = gap(d, x.date), t = "المهارات الحياتية — " + x.track + (x.time ? " (" + x.time + ")" : "");
      if (g === 0) out.push({ tone: "bad", title: t, sub: "جلسة اليوم " + dayName(x.date) + (x.note ? " · " + x.note : ""), g });
      else if (g === 1) out.push({ tone: "warn", title: t, sub: "غداً " + dayName(x.date) + " " + dmy(x.date), g });
      else if (g < 0 && g >= -7) out.push({ tone: "warn", title: t, sub: "مضت منذ " + -g + " يوم ولم تُؤشَّر «تمّت»", g });
    });
    return out.sort((a, b) => a.g - b.g);
  }
  /* لجرس الصفحة (notify.js): نفس البنود بشكل التنبيه */
  function bell(day) {
    return alerts(day).map((a) => ({ id: "ls:" + a.title + ":" + a.sub, kind: a.g === 0 ? "danger" : "warn", icon: "🧠", text: a.title, sub: a.sub, view: "coord" }));
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    return T.section("ls-stats", "مواعيد المهارات الحياتية", "التنبيه قبل الجلسة بيوم وفي يومها، ويظهر في الجرس ولوحة المنسق", [
      T.tile({ title: "اليوم", a: s.today.length ? "#b91c1c" : "#475569", b: s.today.length ? "#991b1b" : "#334155", n: s.today.length, unit: "جلسة", pct: null, last: ["غداً", s.tomorrow.length] }),
      T.tile({ title: "هذا الأسبوع", a: "#075985", b: "#1e40af", n: s.week.length, unit: "جلسة خلال 7 أيام", pct: null, last: ["القادمة", s.next ? dmy(s.next.date) + " " + s.next.track : "—"] }),
      T.tile({ title: "المتبقية", a: "#166534", b: "#14532d", n: s.upcoming.length, unit: "جلسة", pct: s.n ? (s.done / s.n) * 100 : null, boxes: [["تمّت", s.done], ["الكل", s.n]] }),
      T.tile({ title: "مضت بلا تأشير", a: s.late.length ? "#9a3412" : "#475569", b: s.late.length ? "#7c2d12" : "#334155", n: s.late.length, unit: "جلسة", pct: null, last: ["أشّر «تمّت»", "من الجدول"] }),
    ], "الكل <b>" + s.n + "</b>");
  }

  /* لكل مسار: جلساته وأقربها */
  function perTrack() {
    const d = today(), rows = trackNames().map((t) => { const l = sorted().filter((x) => nk(x.track) === nk(t)), up = l.filter((x) => !x.done && x.date >= d)[0]; return { t, n: l.length, done: l.filter((x) => x.done).length, up }; }).filter((r) => r.n);
    if (!rows.length) return "";
    return '<div class="card"><h3>حسب المسار</h3><div class="ar-grid-wrap"><table class="ar-grid sa-grid"><thead><tr><th>المسار</th><th>الجلسات</th><th>تمّت</th><th>الجلسة القادمة</th><th></th></tr></thead><tbody>'
      + rows.map((r) => "<tr><td><b>" + esc(r.t) + "</b></td><td>" + r.n + "</td><td>" + r.done + "</td><td>" + (r.up ? esc(dayName(r.up.date) + " " + dmy(r.up.date) + (r.up.time ? " · " + r.up.time : "")) + " <small>(" + (gap(d, r.up.date) === 0 ? "اليوم" : gap(d, r.up.date) === 1 ? "غداً" : "بعد " + gap(d, r.up.date) + " أيام") + ")</small>" : "—")
        + '</td><td><button type="button" class="btn secondary small" data-ls="track" data-t="' + esc(r.t) + '">' + (trackF === r.t ? "✓ معروض" : "اعرض جلساته") + "</button></td></tr>").join("") + "</tbody></table></div></div>";
  }

  function form() {
    const x = list().find((y) => y.id === editing) || {};
    return '<div class="card" id="ls-form"><h3>' + (editing ? "تعديل جلسة" : "جلسة جديدة") + '</h3><div class="sf-form">'
      + '<label class="field"><span>المسار</span><select id="ls-track">' + trackNames().map((n) => "<option" + (n === (x.track || trackF) ? " selected" : "") + ">" + esc(n) + "</option>").join("") + "</select></label>"
      + '<label class="field"><span>التاريخ</span><input type="date" id="ls-date" value="' + esc(x.date || "") + '"></label>'
      + '<label class="field"><span>الوقت (اختياري)</span><input type="time" id="ls-time" value="' + esc(x.time || "") + '"></label>'
      + '<label class="field sf-wide"><span>ملاحظة (القاعة أو المدرب)</span><input type="text" id="ls-note" value="' + esc(x.note || "") + '"></label></div>'
      + '<div class="btn-row"><button type="button" class="btn" data-ls="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-ls="cancel">إلغاء</button>' : "")
      + '<label class="btn secondary">📥 استيراد الجدول (Word)<input type="file" id="ls-docx" accept=".docx" hidden></label></div></div>';
  }

  function table() {
    const d = today(), l = sorted().filter((x) => !trackF || nk(x.track) === nk(trackF));
    return '<div class="card"><div class="sf-bar"><select id="ls-filter"><option value="">كل المسارات</option>' + trackNames().map((n) => "<option" + (n === trackF ? " selected" : "") + ">" + esc(n) + "</option>").join("") + '</select><button type="button" class="btn secondary small" data-ls="xlsx">⤓ Excel</button></div>'
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="ls-list"><thead><tr><th>التاريخ</th><th>اليوم</th><th>المسار</th><th>الوقت</th><th>ملاحظة</th><th>الحالة</th><th></th></tr></thead><tbody>'
        + l.map((x) => { const g = gap(d, x.date), st = x.done ? "تمّت" : g === 0 ? "اليوم" : g === 1 ? "غداً" : g > 1 ? "بعد " + g + " أيام" : "مضت ولم تُؤشَّر"; return '<tr class="' + (x.done ? "ls-done" : g === 0 ? "lc-bad" : g < 0 ? "lc-soon" : "") + '"><td>' + dmy(x.date) + "</td><td>" + dayName(x.date) + "</td><td>" + esc(x.track) + "</td><td>" + esc(x.time || "—") + "</td><td>" + esc(x.note || "") + "</td><td>" + st + "</td>"
          + '<td class="lc-act"><label class="cd-chk"><input type="checkbox" data-ls-done="' + esc(x.id) + '"' + (x.done ? " checked" : "") + "> تمّت</label>"
          + '<button type="button" class="btn secondary small" data-ls="edit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-ls="del" data-id="' + esc(x.id) + '">حذف</button></td></tr>'; }).join("") + "</tbody></table></div>"
        : "<p>لا جلسات بعد. استورد الجدول من Word، أو أضف جلسة من الأعلى.</p>") + "</div>";
  }

  const html = () => '<div id="ls-body">' + tiles() + perTrack() + form() + table() + "</div>";
  function render() { const box = $("ls-body"); if (!box) return; box.innerHTML = tiles() + perTrack() + form() + table(); }

  function saveForm() {
    const track = ($("ls-track") || {}).value, date = ($("ls-date") || {}).value;
    if (!track || !date) return App.ui.toast("اختر المسار والتاريخ");
    const rec = { track, date, time: ($("ls-time") || {}).value || "", note: (($("ls-note") || {}).value || "").trim() }, l = list(), i = l.findIndex((x) => x.id === editing);
    if (i < 0 && l.some((x) => x.date === date && nk(x.track) === nk(track))) return App.ui.toast("هذه الجلسة مسجَّلة");
    if (i >= 0) Object.assign(l[i], rec); else l.push(Object.assign({ id: uid(), done: false }, rec));
    editing = ""; save(); App.ui.toast("حُفظت الجلسة"); render(); notify();
  }

  /* قراءة جدول Word: أعمدة (م، المسار، اليوم، التاريخ) والمسار يُترك فارغاً في سطر اليوم الثاني */
  async function parseDocx(buf) {
    if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
    const x = await (await window.JSZip.loadAsync(buf)).file("word/document.xml").async("string");
    const doc = new DOMParser().parseFromString(x, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const rows = [...doc.getElementsByTagNameNS(W, "tr")].map((tr) => [...tr.getElementsByTagNameNS(W, "tc")].map((tc) => [...tc.getElementsByTagNameNS(W, "t")].map((t) => t.textContent).join("").replace(/\s+/g, " ").trim()));
    const out = []; let cur = "";
    rows.forEach((r) => {
      const m = /(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(20\d\d)/.exec(r.join(" ")); if (!m) return;
      const track = r.length >= 4 ? r[1] : r.length >= 3 ? r[0] : ""; if (track) cur = track;
      if (cur) out.push({ track: cur, date: m[3] + "-" + String(m[2]).padStart(2, "0") + "-" + String(m[1]).padStart(2, "0") });
    });
    return out;
  }
  /* يطابق اسم المسار في الجدول باسمه المسجَّل عندك (بلا «ال» وبلا اختلاف الهمزات) */
  function canon(name) {
    const k = (s) => nk(s).replace(/\bال/g, ""), a = k(name);
    const hit = trackNames().find((n) => k(n) === a) || trackNames().find((n) => k(n).includes(a) || a.includes(k(n)));
    return hit || name;
  }
  function plan(rows) {
    const l = list(), seen = new Set();
    return rows.map((r) => {
      const track = canon(r.track), key = track + "|" + r.date, dup = seen.has(key) || l.some((x) => x.date === r.date && nk(x.track) === nk(track)); seen.add(key);
      return { title: dayName(r.date) + " " + dmy(r.date) + " — " + track, changes: dup ? [] : ["جلسة جديدة"], apply() { l.push({ id: uid(), track, date: r.date, time: "", note: "", done: false }); } };
    });
  }
  async function importDocx(file) {
    try { const rows = await parseDocx(await file.arrayBuffer()); if (!rows.length) return App.ui.toast("لم أجد في الملف جدولاً بتواريخ"); App.fill.preview(plan(rows), () => { render(); notify(); }); }
    catch (e) { App.ui.toast("تعذّرت قراءة الملف: " + e.message); }
  }
  const notify = () => { try { if (App.notify && App.notify.refresh) App.notify.refresh(); if (App.coord && App.coord.render) App.coord.render(); } catch (e) { /* التنبيه تحسين لا شرط */ } };

  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("المهارات الحياتية", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["#", "المسار", "اليوم", "التاريخ", "الوقت", "ملاحظة", "الحالة"]);
    sorted().forEach((x, i) => ws.addRow([i + 1, x.track, dayName(x.date), dmy(x.date), x.time, x.note, x.done ? "تمّت" : ""]));
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = i === 1 ? 30 : 16; });
    App.ui.download("جدول المهارات الحياتية - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-ls]"); if (!b) return;
    const a = b.dataset.ls, id = b.dataset.id;
    if (a === "save") saveForm();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "edit") { editing = id; render(); const f = $("ls-form"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if (a === "del") { const x = list().find((y) => y.id === id); if (x && window.confirm("حذف جلسة «" + x.track + "» " + dmy(x.date) + "؟")) { App.store.get().lifeSkills = list().filter((y) => y.id !== id); save(); render(); notify(); } }
    else if (a === "track") { trackF = trackF === b.dataset.t ? "" : b.dataset.t; render(); }
    else if (a === "xlsx") xlsx();
  });
  document.addEventListener("change", (e) => {
    const x = e.target; if (!x.closest || !x.closest("#ls-body")) return;
    if (x.id === "ls-filter") { trackF = x.value; return render(); }
    if (x.id === "ls-docx") { const f = x.files && x.files[0]; if (f) importDocx(f); x.value = ""; return; }
    if (x.dataset.lsDone) { const r = list().find((y) => y.id === x.dataset.lsDone); if (r) { r.done = x.checked; save(); render(); notify(); } }
  });

  App.lifeSkills = { html, render, stats, alerts, bell, plan, parseDocx, list };
})(window.App = window.App || {});
