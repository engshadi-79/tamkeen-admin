/* شهادات المركز: جلب الشهادات الصادرة من نظام المركز بحسب المرحلة والمسار والمجموعة، وعرضها وتنزيلها.
   قراءة فقط (لا إصدار ولا إلغاء)، ولا تبدأ إلا بضغطتك. القائمة وملفاتها في ذاكرة الصفحة وحدها: لا تُحفظ على القرص ولا في أي خدمة. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const nk = (s) => (App.fill && App.fill.nk ? App.fill.nk(s) : String(s || ""));
  const MIN_VERSION = [1, 7, 0];
  const BATCH = 5;                                              // عدد الملفات في كل أمر تنزيل
  const STAGES = [["1", "المرحلة الأولى", /الاول/], ["2", "المرحلة الثانية", /الثان/], ["3", "المرحلة الثالثة", /الثالث/]];
  const st = { stage: "", track: "", group: "", status: "سارية", q: "", rows: null, stuByStage: null, busy: false, msg: "", err: "", at: null, truncated: false, sel: new Set() };

  const field = (name) => (((App.centerSchema || {}).studentFilters || {}).fields || []).find((f) => f.name === name) || { options: [] };
  const trackOpts = () => field("track_id").options.filter((o) => o.v);
  const stageCourses = (stage, track) => {
    const s = STAGES.find((x) => x[0] === stage); if (!s) return [];
    const tr = track ? trackOpts().find((o) => String(o.v) === String(track)) : null;
    return field("training_course_id").options.filter((o) => o.v && s[2].test(nk(o.t)) && (!tr || nk(o.t).startsWith(nk(tr.t))));
  };
  /* رقم الطالب داخل رقم الشهادة: CERT-STU-… ← STU-… */
  const stuOf = (no) => String(no || "").replace(/^CERT-/i, "");
  const inSet = (no, set) => {
    const s = stuOf(no);
    if (set.has(s)) return true;
    for (let i = s.lastIndexOf("-"); i > 3; i = s.lastIndexOf("-", i - 1)) if (set.has(s.slice(0, i))) return true;
    return false;
  };
  const view = () => {
    if (!st.rows) return [];
    const q = nk(st.q).toLowerCase();
    return st.rows.filter((r) => (!st.group || r.group === st.group) && (!st.status || nk(r.status).includes(nk(st.status)))
      && (!st.stuByStage || inSet(r.no, st.stuByStage)) && (!q || nk(r.student + " " + r.no).toLowerCase().includes(q)));
  };
  const groups = () => [...new Set((st.rows || []).filter((r) => !st.stuByStage || inSet(r.no, st.stuByStage)).map((r) => r.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));

  async function ensureAgent() {
    if (!App.centerAgent || !(await App.centerAgent.ready(800))) throw new Error("إضافة «وكيل تمكين» غير موصولة. ثبّتها ثم حدّث الصفحة (F5).");
    const v = String(App.centerAgent.version() || "").split(".").map(Number);
    for (let i = 0; i < 3; i++) { if ((v[i] || 0) > MIN_VERSION[i]) return; if ((v[i] || 0) < MIN_VERSION[i]) throw new Error("الشهادات تحتاج إضافة «وكيل تمكين» بالإصدار 1.7.0 أو أحدث. حدّثها من رابط التنزيل ثم حدّث الصفحة."); }
  }
  async function send(commands) {
    const out = await App.centerAgent.run(commands, { onProgress: (t) => { st.msg = String(t).replace(/^\[\d+\/\d+\]\s*/, ""); const el = $("cr-status"); if (el) el.textContent = st.msg; } });
    const res = out.results || [];
    const bad = res.find((r) => r && r.error); if (bad) throw new Error(bad.error);
    return res;
  }

  async function fetchList() {
    if (st.busy) return;
    st.busy = true; st.err = ""; st.msg = "جارٍ الاتصال بنظام المركز…"; st.rows = null; st.stuByStage = null; st.group = ""; st.sel.clear(); render();
    try {
      await ensureAgent();
      const courses = st.stage ? stageCourses(st.stage, st.track) : [];
      if (st.stage && !courses.length) throw new Error("لا دورة لهذه المرحلة" + (st.track ? " في هذا المسار" : "") + " في قائمة المركز المحفوظة.");
      const cmds = [{ type: "certs", label: "الشهادات الصادرة", params: st.track ? { track_id: String(st.track) } : {} }]
        .concat(courses.map((c) => ({ type: "list", label: c.t, params: { training_course_id: String(c.v) } })));
      const res = await send(cmds);
      const certs = res[0];
      if (!certs || certs.type !== "certs") throw new Error("لم تصل قائمة الشهادات من الإضافة.");
      st.rows = certs.rows || []; st.truncated = !!certs.truncated; st.at = new Date();
      if (st.stage) {
        const set = new Set();
        res.slice(1).forEach((r) => ((r && r.rows) || []).forEach((row) => (row.cells || []).forEach((c) => (String(c).match(/STU-[\d-]+/g) || []).forEach((x) => set.add(x)))));
        if (!set.size) throw new Error("لم أجد أرقام طلاب لهذه المرحلة، فلا يمكن تصفية الشهادات بها. اختر «كل المراحل».");
        st.stuByStage = set;
      }
      st.msg = "";
    } catch (e) { st.err = e.message || String(e); st.rows = null; }
    finally { st.busy = false; render(); }
  }

  const bytesOf = (b64) => { const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
  const safeName = (s) => String(s || "").replace(/[\\/:*?"<>|]+/g, "-").trim().slice(0, 100);
  const fileName = (r) => safeName((r.student || r.no) + " - " + r.no) + ".pdf";

  async function files(rows) {
    const got = new Map(), failed = [];
    for (let i = 0; i < rows.length; i += BATCH) {
      st.msg = "تنزيل " + Math.min(rows.length, i + BATCH) + " من " + rows.length + "…"; const el = $("cr-status"); if (el) el.textContent = st.msg;
      const r = (await send([{ type: "certfiles", label: "ملفات الشهادات", ids: rows.slice(i, i + BATCH).map((x) => x.id) }]))[0];
      if (!r || r.type !== "certfiles") throw new Error("لم تصل الملفات من الإضافة.");
      r.files.forEach((f) => got.set(String(f.id), bytesOf(f.b64))); failed.push(...r.failed);
    }
    return { got, failed };
  }

  async function download(rows, preview) {
    if (st.busy || !rows.length) return;
    st.busy = true; st.err = ""; render();
    try {
      await ensureAgent();
      const { got, failed } = await files(rows);
      const ok = rows.filter((r) => got.has(String(r.id)));
      if (!ok.length) throw new Error("لم يصل أي ملف" + (failed[0] ? " — " + failed[0].error : ""));
      if (preview) showPdf(got.get(String(ok[0].id)), ok[0]);
      else if (rows.length === 1) App.ui.download(fileName(ok[0]), new Blob([got.get(String(ok[0].id))], { type: "application/pdf" }));
      else {
        if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
        const z = new window.JSZip();
        ok.forEach((r) => z.file(safeName(r.track || "بلا مسار") + "/" + safeName(r.group || "بلا مجموعة") + "/" + fileName(r), got.get(String(r.id))));
        App.ui.download("الشهادات " + App.ui.todayISO() + ".zip", await z.generateAsync({ type: "blob", compression: "DEFLATE" }));
      }
      st.msg = failed.length ? "نُزّل " + ok.length + " وتعذّر " + failed.length + "." : "";
    } catch (e) { st.err = e.message || String(e); }
    finally { st.busy = false; render(); }
  }

  function showPdf(bytes, row) {
    const old = $("cr-dlg"); if (old) old.remove();
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const d = document.createElement("dialog"); d.id = "cr-dlg"; d.className = "cr-dlg"; d.dir = "rtl";
    d.innerHTML = '<div class="btn-row"><b>' + esc(row.student || row.no) + '</b><button type="button" class="btn secondary" data-cr="close">إغلاق</button></div><iframe title="الشهادة" src="' + url + '"></iframe>';
    d.addEventListener("close", () => { URL.revokeObjectURL(url); d.remove(); });
    document.body.appendChild(d);
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }

  const opt = (v, t, cur) => '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(t) + "</option>";
  const sel = (id, label, options) => '<label class="field"><span>' + label + '</span><select id="' + id + '"' + (st.busy ? " disabled" : "") + ">" + options + "</select></label>";

  function table() {
    const l = view();
    if (!l.length) return "<p>لا شهادات تطابق الاختيار.</p>";
    const all = l.every((r) => st.sel.has(r.id));
    return '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="cr-list"><thead><tr><th><input type="checkbox" data-cr="all" aria-label="تحديد الكل"' + (all ? " checked" : "") + '></th><th>رقم الشهادة</th><th>الطالب</th><th>المسار</th><th>المجموعة</th><th>الحالة</th><th>تاريخ الإصدار</th><th></th></tr></thead><tbody>'
      + l.map((r) => '<tr><td><input type="checkbox" data-cr="pick" data-id="' + esc(r.id) + '"' + (st.sel.has(r.id) ? " checked" : "") + '></td><td dir="ltr">' + esc(r.no) + "</td><td><b>" + esc(r.student) + "</b></td><td>" + esc(r.track) + "</td><td>" + esc(r.group) + "</td><td>" + esc(r.status) + "</td><td>" + esc(r.date)
        + '</td><td class="cr-acts"><button type="button" class="btn secondary small" data-cr="show" data-id="' + esc(r.id) + '">عرض</button><button type="button" class="btn secondary small" data-cr="one" data-id="' + esc(r.id) + '">تنزيل PDF</button></td></tr>').join("")
      + "</tbody></table></div>";
  }

  function render() {
    const box = $("cr-body"); if (!box) return;
    const l = view();
    const picked = l.filter((r) => st.sel.has(r.id));
    box.innerHTML = '<div class="card"><div class="sf-bar">'
      + sel("cr-stage", "المرحلة", opt("", "كل المراحل", st.stage) + STAGES.map((s) => opt(s[0], s[1], st.stage)).join(""))
      + sel("cr-track", "المسار", opt("", "كل المسارات", st.track) + trackOpts().map((o) => opt(o.v, o.t, st.track)).join(""))
      + (st.rows ? sel("cr-group", "المجموعة", opt("", "كل المجموعات", st.group) + groups().map((g) => opt(g, g, st.group)).join("")) : "")
      + sel("cr-status-f", "الحالة", opt("سارية", "سارية", st.status) + opt("ملغاة", "ملغاة", st.status) + opt("", "الكل", st.status))
      + '</div><div class="btn-row"><button type="button" class="btn" data-cr="fetch"' + (st.busy ? " disabled" : "") + ">جلب الشهادات من المركز</button></div>"
      + '<p class="cc-note">قراءة فقط: لا يُصدَر ولا يُلغى شيء. يقرأ كل صفحات القائمة، فقد يستغرق دقيقة أو أكثر إن كثرت الشهادات.</p>'
      + '<p class="cc-note" id="cr-status" role="status">' + esc(st.msg) + "</p>" + (st.err ? '<p class="cc-alert warn">' + esc(st.err) + "</p>" : "") + "</div>"
      + (st.rows ? '<div class="card"><div class="sf-bar"><input type="search" id="cr-q" placeholder="ابحث بالاسم أو رقم الشهادة" value="' + esc(st.q) + '">'
        + '<button type="button" class="btn" data-cr="zip"' + (st.busy || !picked.length ? " disabled" : "") + ">تنزيل المحدد (" + picked.length + ")</button></div>"
        + '<p class="cc-note">عُرض ' + l.length + " من " + st.rows.length + " شهادة" + (st.truncated ? " (القائمة أطول من حدّ القراءة، فضيّق المرشح)" : "") + ".</p>"
        + '<div id="cr-table">' + table() + "</div></div>" : "");
  }

  const rowById = (id) => (st.rows || []).find((r) => r.id === id);
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cr]"); if (!b) return;
    const act = b.dataset.cr;
    if (act === "fetch") fetchList();
    else if (act === "close") { const d = $("cr-dlg"); if (d) { d.close(); d.remove(); } }
    else if (act === "zip") download(view().filter((r) => st.sel.has(r.id)));
    else if (act === "one" || act === "show") { const r = rowById(b.dataset.id); if (r) download([r], act === "show"); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest("#view-certs")) return;
    if (t.dataset.cr === "pick") { if (t.checked) st.sel.add(t.dataset.id); else st.sel.delete(t.dataset.id); render(); }
    else if (t.dataset.cr === "all") { view().forEach((r) => { if (t.checked) st.sel.add(r.id); else st.sel.delete(r.id); }); render(); }
    else if (t.id === "cr-stage") { st.stage = t.value; st.rows = null; st.stuByStage = null; st.err = ""; render(); }
    else if (t.id === "cr-track") { st.track = t.value; st.rows = null; st.stuByStage = null; st.err = ""; render(); }
    else if (t.id === "cr-group") { st.group = t.value; st.sel.clear(); render(); }
    else if (t.id === "cr-status-f") { st.status = t.value; st.sel.clear(); render(); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "cr-q") return;
    st.q = e.target.value; const box = $("cr-table"); if (box) box.innerHTML = table();
  });

  App.certificates = { render, view, groups, stageCourses, _state: st, _fetch: fetchList, _download: download, _inSet: inSet };
})(window.App = window.App || {});
