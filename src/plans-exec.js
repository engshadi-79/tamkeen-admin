/* الخطة التنفيذية للمشروع كله: أشهر، لكل شهر أسابيعه، وأنشطة ملوّنة على الأسابيع.
   تُستورد من ملف Excel وتُعدَّل بالضغط، وتُحفظ في بيانات المستخدم المتزامنة (projectPlan). لا أسماء أشخاص في الكود. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const get = () => { const p = App.store.get().projectPlan; return p && p.rows ? p : null; };
  const save = () => App.store.save();
  const MONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
  let editing = false, undo = [], last = null;

  /* الأسابيع بالترتيب: [سنة، شهر من صفر، أسبوع من 1] */
  const weeks = (p) => p.months.flatMap(([ym, n]) => Array.from({ length: n }, (_, i) => [+ym.slice(0, 4), +ym.slice(5) - 1, i + 1]));
  const ymOf = (y, m) => y + "-" + String(m + 1).padStart(2, "0");
  /* أسبوع اليوم: 1-7 الأول، 8-14 الثاني، 15-21 الثالث، وما بعده الرابع */
  function weekIndex(p, date) {
    const d = date || new Date(), ym = ymOf(d.getFullYear(), d.getMonth()), w = Math.min(4, Math.ceil(d.getDate() / 7));
    let at = 0;
    for (const [m, n] of p.months) { if (m === ym) return at + Math.min(w, n) - 1; at += n; }
    return ym < p.months[0][0] ? -1 : at;
  }
  const label = (p, i) => { const w = weeks(p)[i]; return w ? "الأسبوع " + w[2] + " من " + MONTHS[w[1]] + " " + w[0] : ""; };
  const expand = (r) => new Set(r.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k)));
  const ranges = (set) => [...set].sort((a, b) => a - b).reduce((out, i) => { const l = out[out.length - 1]; if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); return out; }, []);

  /* الجاري هذا الأسبوع، وما يبدأ أو ينتهي خلال الأسابيع الأربعة القادمة */
  function now(p, date) {
    const i = weekIndex(p, date), running = [], starting = [], ending = [];
    p.rows.forEach((r) => {
      const on = expand(r.r); if (!on.size) return;
      const first = Math.min(...on), end = Math.max(...on);
      if (on.has(i)) running.push(r.n);
      if (first > i && first <= i + 4) starting.push([r.n, first]);
      if (end >= i && end <= i + 4) ending.push([r.n, end]);
    });
    return { i, running, starting, ending };
  }
  function summary(p) {
    const n = now(p), total = weeks(p).length, li = (a) => a.map((x) => "<li>" + esc(x[0]) + " — " + label(p, x[1]) + "</li>").join("");
    return '<p class="cc-note">' + (n.i < 0 ? "لم تبدأ بعد" : n.i >= total ? "انتهت" : "نحن في " + label(p, n.i) + " — الأسبوع " + (n.i + 1) + " من " + total) + "</p>"
      + (n.running.length ? "<h4>جارٍ هذا الأسبوع</h4><ul>" + n.running.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "")
      + (n.starting.length ? "<h4>يبدأ خلال شهر</h4><ul>" + li(n.starting) + "</ul>" : "")
      + (n.ending.length ? "<h4>ينتهي خلال شهر</h4><ul>" + li(n.ending) + "</ul>" : "");
  }
  const card = () => { const p = get(); if (!p) return ""; return '<details class="card pl-today"><summary><b>الخطة التنفيذية للمشروع — هذا الأسبوع</b> (' + now(p).running.length + " أنشطة جارية)</summary>" + summary(p) + '<button type="button" class="btn secondary small" data-pl-open="exec">افتح الخطة</button></details>'; };

  /* ===== الاستيراد ===== */
  /* خانة الشهر تاريخ (ملفات Excel) أو نص «تشرين الثاني 2026» (تصدير الموقع) */
  function monthOf(v) {
    if (v instanceof Date) return ymOf(v.getUTCFullYear(), v.getUTCMonth());
    const s = String(v), m = MONTHS.findIndex((x) => s.includes(x)), y = (s.match(/20\d\d/) || [])[0];
    return m >= 0 && y ? ymOf(+y, m) : "";
  }
  async function parseXlsx(buf) {
    const { colorOf, val, txt } = App.plans.cells;
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
    for (const ws of wb.worksheets) {
      let H = 0, col = 0;
      ws.eachRow((r, i) => {
        if (H) return;
        const has = [1, 2, 3, 4].some((c) => txt(r.getCell(c)) === "الأنشطة");
        if (!has) return;
        for (let c = 4; c <= 8; c++) if (monthOf(val(r.getCell(c)))) { H = i; col = c; return; }
      });
      if (!H) continue;
      const months = []; let n = 0;
      while (+val(ws.getCell(H + 1, col + n)) > 0) {
        const ym = monthOf(val(ws.getCell(H, col + n))); if (!ym) break;
        const l = months[months.length - 1];
        if (l && l[0] === ym) l[1]++; else months.push([ym, 1]);
        n++;
      }
      const rows = [];
      for (let r = H + 2; +val(ws.getCell(r, 1)) > 0; r++) {
        const name = txt(ws.getCell(r, 3)).replace(/\s+/g, " "), cat = txt(ws.getCell(r, 2));
        const colors = Array.from({ length: n }, (_, i) => colorOf(ws.getCell(r, col + i)));
        rows.push({ n: name, c: cat === name ? "" : cat, k: colors.find(Boolean) || "8EA9DB", r: ranges(new Set(colors.map((c, i) => (c ? i : -1)).filter((i) => i >= 0))) });
      }
      let title = ""; ws.eachRow((r, i) => { if (!title && i < H && /الخطة/.test(txt(r.getCell(1)))) title = txt(r.getCell(1)); });
      if (months.length && rows.length) return { title: title || "الخطة التنفيذية للمشروع", months, rows };
    }
    throw new Error("لم أجد صف «الأنشطة» بأشهره");
  }
  async function importXlsx(buf) {
    const p = await parseXlsx(buf), old = get();
    if (old && old.edited && !window.confirm("الخطة الحالية عُدّلت في الموقع. استبدالها بما في الملف؟")) return old;
    App.store.get().projectPlan = p; undo = []; save(); return p;
  }

  /* ===== التعديل ===== */
  function change(fn) {
    const p = get(); if (!p) return false;
    const before = JSON.stringify(p);
    if (fn(p) === false) { App.store.get().projectPlan = JSON.parse(before); return false; }
    undo.push(before); if (undo.length > 50) undo.shift();
    p.edited = true; save(); return true;
  }
  function undoLast() { const b = undo.pop(); if (!b) return false; App.store.get().projectPlan = JSON.parse(b); save(); return true; }
  const paint = (i, week, value) => change((p) => { const r = p.rows[i]; if (!r) return false; const on = expand(r.r); if (value) on.add(week); else on.delete(week); r.r = ranges(on); });
  const addMonth = () => change((p) => { const l = p.months[p.months.length - 1][0], y = +l.slice(0, 4), m = +l.slice(5); if (p.months[p.months.length - 1][1] < 4) p.months[p.months.length - 1][1] = 4; else p.months.push([ymOf(m === 12 ? y + 1 : y, m % 12), 4]); });

  /* ===== التصدير ===== */
  async function xlsx(p) {
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("الخطة التنفيذية", { views: [{ rightToLeft: true, state: "frozen", xSplit: 3, ySplit: 5 }], pageSetup: { orientation: "landscape", paperSize: 8, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    const all = weeks(p), LAST = 3 + all.length, line = { style: "thin", color: { argb: "FF808080" } };
    const cell = (r, c, v, o) => { const x = ws.getCell(r, c); if (v !== undefined) x.value = v; x.border = { top: line, left: line, bottom: line, right: line }; x.alignment = { horizontal: c === 3 && r > 5 ? "right" : "center", vertical: "middle", wrapText: true, readingOrder: "rtl" }; if (o && o.fill) x.fill = { type: "pattern", pattern: "solid", fgColor: { argb: o.fill } }; x.font = { name: "Arial", size: (o && o.size) || 10, bold: !!(o && o.bold) }; };
    ws.getColumn(1).width = 6; ws.getColumn(2).width = 10; ws.getColumn(3).width = 55;
    for (let c = 4; c <= LAST; c++) ws.getColumn(c).width = 3.6;
    ws.mergeCells(1, 1, 1, LAST); cell(1, 1, p.title, { bold: true, size: 14 }); ws.getRow(1).height = 28;
    ws.mergeCells(3, 4, 3, LAST); cell(3, 4, "الأشهر", { fill: "FFF4B183", bold: true });
    ["الرقم", "مهني/ تقني", "الأنشطة"].forEach((t, i) => { ws.mergeCells(4, i + 1, 5, i + 1); cell(4, i + 1, t, { fill: "FFD9E1F2", bold: true }); });
    let c = 4;
    p.months.forEach(([ym, n]) => { for (let i = 0; i < n; i++) { cell(4, c + i, undefined, { fill: "FFFFFF00", bold: true }); cell(5, c + i, i + 1, { size: 8 }); } if (n > 1) ws.mergeCells(4, c, 4, c + n - 1); ws.getCell(4, c).value = MONTHS[+ym.slice(5) - 1] + " " + ym.slice(0, 4); c += n; });
    p.rows.forEach((r, i) => { const y = 6 + i, on = expand(r.r); cell(y, 1, i + 1); cell(y, 2, r.c); cell(y, 3, r.n); all.forEach((w, k) => cell(y, 4 + k, undefined, { fill: on.has(k) ? "FF" + r.k : undefined })); ws.getRow(y).height = 20; });
    return wb.xlsx.writeBuffer();
  }

  /* ===== الصفحة ===== */
  function render() {
    const host = $("ple-body"); if (!host) return;
    const p = get(), old = host.querySelector(".pl-gantt"), keep = old && { x: old.scrollLeft, y: old.scrollTop };
    const load = '<label class="btn secondary">📥 استيراد من Excel<input type="file" id="ple-xl" accept=".xlsx" hidden></label>';
    if (!p) { host.innerHTML = '<div class="card"><p class="cc-note">لا خطة تنفيذية بعد. استورد ملف «الخطة التنفيذية المحدثة».</p>' + load + "</div>"; return; }
    const all = weeks(p), cur = weekIndex(p);
    const cls = (i) => (i === cur ? "now " : "") + (all[i][2] === 1 ? "month" : "");
    host.innerHTML = '<div class="card"><h3>' + esc(p.title) + "</h3>" + summary(p)
      + (editing ? '<div class="pl-edit"><p class="cc-note">اضغط أي أسبوع لتلوينه أو محوه، ومع Shift تمتدّ من آخر ضغطة.</p><div class="pl-actions"><button type="button" class="btn secondary small" data-ple="undo">↶ تراجع</button><button type="button" class="btn secondary small" data-ple="month">+ شهر</button><button type="button" class="btn secondary small" data-ple="addrow">+ نشاط</button></div></div>' : "")
      + '<div class="pl-gantt"><table><thead><tr><th>الأشهر</th>' + p.months.map(([ym, n]) => '<th class="month" colspan="' + n + '">' + MONTHS[+ym.slice(5) - 1] + " " + ym.slice(0, 4) + "</th>").join("") + "</tr><tr><th>الأنشطة</th>" + all.map((w, i) => '<th class="' + cls(i) + '">' + w[2] + "</th>").join("") + "</tr></thead><tbody>"
      + p.rows.map((r, y) => { const on = expand(r.r); return "<tr><th>" + (editing ? '<input data-ple-name="' + y + '" value="' + esc(r.n) + '"><input type="color" data-ple-color="' + y + '" value="#' + esc(r.k) + '"><button type="button" class="conv-link" data-ple="delrow" data-i="' + y + '">✕</button>' : (y + 1) + ". " + esc(r.n)) + "</th>" + all.map((w, i) => '<td class="' + cls(i) + (editing ? " press" : "") + '"' + (editing ? ' data-ple="cell" data-i="' + y + '" data-w="' + i + '"' : "") + (on.has(i) ? ' style="background:#' + esc(r.k) + '"' : "") + "></td>").join("") + "</tr>"; }).join("")
      + '</tbody></table></div><div class="pl-actions"><button type="button" class="btn secondary" data-ple="edit">' + (editing ? "✓ إنهاء التعديل" : "✏ تعديل المخطط") + '</button><button type="button" class="btn" data-ple="xlsx">تصدير Excel</button>' + load + "</div></div>";
    const box = host.querySelector(".pl-gantt"), th = box.querySelector("th.now");
    if (keep) { box.scrollLeft = keep.x; box.scrollTop = keep.y; }
    else if (th) { const b = box.getBoundingClientRect(), c = th.getBoundingClientRect(); box.scrollLeft += c.left + c.width / 2 - (b.left + b.width / 2); }
  }

  function tab(name) {
    document.querySelectorAll("#view-plans [data-pltab]").forEach((b) => b.classList.toggle("secondary", b.dataset.pltab !== name));
    if ($("pl-body")) $("pl-body").hidden = name !== "stage";
    if ($("ple-body")) $("ple-body").hidden = name !== "exec";
    if ($("plg-body")) $("plg-body").hidden = name !== "guide";
    if ($("pln-body")) $("pln-body").hidden = name !== "new";
    if (name === "new" && App.planWizard) App.planWizard.open();
    if (name === "exec") render(); else if (name === "stage") App.plans.render();
  }

  async function onClick(e) {
    const t = e.target.closest("[data-pltab]"); if (t) return void tab(t.dataset.pltab);
    const b = e.target.closest("[data-ple]"); if (!b) return;
    const act = b.dataset.ple, p = get();
    if (!p) return;
    if (act === "edit") { editing = !editing; last = null; }
    else if (act === "cell") {
      const i = +b.dataset.i, w = +b.dataset.w;
      if (e.shiftKey && last && last.i === i) change((q) => { const on = expand(q.rows[i].r); for (let k = Math.min(last.w, w); k <= Math.max(last.w, w); k++) if (last.value) on.add(k); else on.delete(k); q.rows[i].r = ranges(on); });
      else { const value = !expand(p.rows[i].r).has(w); paint(i, w, value); last = { i, w, value }; }
    } else if (act === "undo") { if (!undoLast()) App.ui.toast("لا شيء للتراجع عنه"); }
    else if (act === "month") addMonth();
    else if (act === "addrow") change((q) => { q.rows.push({ n: "نشاط جديد", c: "", k: "8EA9DB", r: [] }); });
    else if (act === "delrow") change((q) => { q.rows.splice(+b.dataset.i, 1); });
    else if (act === "xlsx") {
      try { App.ui.download("الخطة التنفيذية للمشروع.xlsx", new Blob([await xlsx(p)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })); }
      catch (err) { App.ui.toast("تعذّر التصدير: " + err.message); }
      return;
    }
    render();
  }
  async function onChange(e) {
    const el = e.target;
    if (el.id === "ple-xl") {
      const f = el.files && el.files[0]; if (!f) return;
      try { await importXlsx(await f.arrayBuffer()); App.ui.toast("استُوردت الخطة التنفيذية"); } catch (err) { App.ui.toast("تعذّر الاستيراد: " + err.message); }
    } else if (el.dataset.pleName !== undefined) change((p) => { p.rows[+el.dataset.pleName].n = el.value; });
    else if (el.dataset.pleColor !== undefined) change((p) => { p.rows[+el.dataset.pleColor].k = el.value.slice(1).toUpperCase(); });
    else return;
    render();
  }
  function init() {
    const view = $("view-plans"); if (!view || view.dataset.exec) return;
    view.dataset.exec = "1"; view.addEventListener("click", onClick); view.addEventListener("change", onChange);
  }

  App.execPlan = { render: () => { init(); if ($("ple-body") && !$("ple-body").hidden) render(); }, open: () => { init(); tab("exec"); }, get, parseXlsx, importXlsx, paint, undoLast, addMonth, weekIndex, now, card, xlsx };
})(window.App = window.App || {});
