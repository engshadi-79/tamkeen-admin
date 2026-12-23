/* شهادات المركز: جلب الشهادات الصادرة من نظام المركز بحسب المرحلة والمسار والمجموعة، وعرضها وتنزيلها.
   قراءة فقط (لا إصدار ولا إلغاء)، ولا تبدأ إلا بضغطتك. القائمة ومرحلة كل شهادة تُحفظ في حسابك (certCache) فتبقى بعد تحديث الصفحة
   بلا قراءة جديدة؛ أما ملفات PDF فلا تُحفظ. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const nk = (s) => (App.fill && App.fill.nk ? App.fill.nk(s) : String(s || ""));
  const MIN_VERSION = [1, 7, 0];
  const BATCH = 5;                                              // عدد الملفات في كل أمر تنزيل
  const STAGES = [["1", "المرحلة الأولى", /الاول/], ["2", "المرحلة الثانية", /الثان/], ["3", "المرحلة الثالثة", /الثالث/]];
  const st = { dlv: "", one: true, stages: [], track: "", group: "", status: "سارية", q: "", rows: null, busy: false, msg: "", err: "", at: null, truncated: false, sel: new Set() };

  const field = (name) => (((App.centerSchema || {}).studentFilters || {}).fields || []).find((f) => f.name === name) || { options: [] };
  const trackOpts = () => field("track_id").options.filter((o) => o.v);
  const stageCourses = (stage, track) => {
    const s = STAGES.find((x) => x[0] === stage); if (!s) return [];
    const tr = track ? trackOpts().find((o) => String(o.v) === String(track)) : null;
    return field("training_course_id").options.filter((o) => o.v && s[2].test(nk(o.t)) && (!tr || nk(o.t).startsWith(nk(tr.t))));
  };
  /* رقم الطالب داخل رقم الشهادة: CERT-STU-… ← STU-… */
  const stuOf = (no) => String(no || "").replace(/^CERT-/i, "");
  const stageOf = (no, map) => {                      // المرحلة من رقم الطالب داخل رقم الشهادة، وإلا ""
    const s = stuOf(no);
    if (map.has(s)) return map.get(s);
    for (let i = s.lastIndexOf("-"); i > 3; i = s.lastIndexOf("-", i - 1)) if (map.has(s.slice(0, i))) return map.get(s.slice(0, i));
    return "";
  };
  const stageName = (k) => (STAGES.find((s) => s[0] === k) || ["", ""])[1];
  /* «المرحلة 1+2» لاسم الملف */
  const stagesTag = () => (st.stages.length ? " - المرحلة " + st.stages.slice().sort().join("+") : "");
  const hasStages = () => (st.rows || []).some((r) => r.stage);
  const trackTitle = () => { const o = trackOpts().find((x) => String(x.v) === String(st.track)); return o ? o.t : ""; };
  /* المحفوظ في الحساب: { at, rows }. يُقرأ عند فتح الصفحة، ويُحدَّث بكل جلب */
  const cache = () => { const c = App.store && App.store.get && App.store.get().certCache; return c && Array.isArray(c.rows) ? c : null; };
  const loadCache = () => { const c = cache(); if (c && c.rows.length && !st.rows) { st.rows = c.rows.map((r) => Object.assign({}, r)); st.at = c.at; st.truncated = !!c.truncated; } };
  function saveCache(fresh, truncated, looked) {
    const old = cache(), prev = new Map(((old && old.rows) || []).map((r) => [r.id, r]));
    /* المرحلة المعروفة سابقاً تبقى، إلا إن كانت من المراحل التي قُرئ طلابها الآن ولم تعد الشهادة تطابقها */
    fresh.forEach((r) => { const was = prev.has(r.id) ? prev.get(r.id).stage || "" : ""; if (!r.stage && was && !(looked || []).includes(was)) r.stage = was; });
    const tt = nk(trackTitle());
    const keep = st.track && old ? old.rows.filter((r) => nk(r.track) !== tt) : [];               // جلب مسار واحد لا يمسح غيره
    const at = new Date().toISOString();
    App.store.get().certCache = { at, rows: keep.concat(fresh), truncated: !!truncated, delivered: (old && old.delivered) || (App.store.get().certCache || {}).delivered || {} };
    App.store.save();
    return App.store.get().certCache;
  }
  const inScope = (r) => (!st.stages.length || st.stages.includes(r.stage)) && (!st.track || nk(r.track) === nk(trackTitle()));
  /* شهادة واحدة لكل طالب: من له أكثر من شهادة (CERT-STU-…-01 و-02) تبقى صاحبة الرقم الأعلى في آخرها.
     هكذا صدرت لطلاب الحلاقة شهادتان، والمعتمدة -02 (قالب «الحلاقة») كما حدّد المستخدم. */
  const holder = (no) => stuOf(no).replace(/-\d{1,3}$/, "");
  const serial = (no) => Number((String(no).match(/-(\d{1,3})$/) || [0, 0])[1]);
  function onePerStudent(rows) {
    const best = new Map();
    rows.forEach((r) => { const k = /STU-\d+-\d+-\d+$/i.test(r.no) ? holder(r.no) : r.id, b = best.get(k); if (!b || serial(r.no) > serial(b.no)) best.set(k, r); });
    const keep = new Set(best.values());
    return rows.filter((r) => keep.has(r));
  }
  /* بعد النطاق والحالة (فلا تُختار ملغاة على سارية)، وقبل المجموعة والبحث */
  const scoped = () => (st.rows || []).filter((r) => inScope(r) && (!st.status || nk(r.status).includes(nk(st.status))));
  const view = () => {
    if (!st.rows) return [];
    const q = nk(st.q).toLowerCase();
    return (st.one ? onePerStudent(scoped()) : scoped()).filter((r) => (!st.group || r.group === st.group)
      && (!st.dlv || (st.dlv === "yes") === !!delivered()[r.no])
      && (!q || nk(r.student + " " + r.no).toLowerCase().includes(q)));
  };
  const hidden = () => { if (!st.one || !st.rows) return 0; const l = scoped(); return l.length - onePerStudent(l).length; };
  const groups = () => [...new Set((st.rows || []).filter(inScope).map((r) => r.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));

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
    st.busy = true; st.err = ""; st.msg = "جارٍ الاتصال بنظام المركز…"; st.rows = null; st.group = ""; st.sel.clear(); render();
    try {
      await ensureAgent();
      const courses = st.stages.slice().sort().flatMap((k) => stageCourses(k, st.track).map((c) => Object.assign({ stage: k }, c)));
      if (st.stages.length && !courses.length) throw new Error("لا دورة لهذه المراحل" + (st.track ? " في هذا المسار" : "") + " في قائمة المركز المحفوظة.");
      const cmds = [{ type: "certs", label: "الشهادات الصادرة", params: st.track ? { track_id: String(st.track) } : {} }]
        .concat(courses.map((c) => ({ type: "list", label: c.t, params: { training_course_id: String(c.v) } })));
      const res = await send(cmds);
      const certs = res[0];
      if (!certs || certs.type !== "certs") throw new Error("لم تصل قائمة الشهادات من الإضافة.");
      const fresh = (certs.rows || []).map((r) => Object.assign({ stage: "" }, r));
      if (st.stages.length) {
        const map = new Map();
        res.slice(1).forEach((r, i) => ((r && r.rows) || []).forEach((row) => (row.cells || []).forEach((c) => (String(c).match(/STU-[\d-]+/g) || []).forEach((x) => map.set(x, courses[i].stage)))));
        if (!map.size) throw new Error("لم أجد أرقام طلاب لهذه المراحل، فلا يمكن تصفية الشهادات بها. ألغِ تحديد المراحل لعرض الكل.");
        fresh.forEach((r) => { r.stage = stageOf(r.no, map); });
      }
      const saved = saveCache(fresh, certs.truncated, st.stages.slice());
      st.rows = saved.rows.map((r) => Object.assign({}, r)); st.truncated = !!certs.truncated; st.at = saved.at;
      st.msg = "";
    } catch (e) { st.err = e.message || String(e); st.rows = null; }
    finally { st.busy = false; render(); }
  }
  /* سجل التسليم: رقم الشهادة ← تاريخ التسليم. يبقى عبر «حدّث» و«امسح المحفوظ»، في السجل نفسه المقصور على المديرين */
  const delivered = () => ((App.store.get().certCache || {}).delivered) || {};
  function mark(rows, on) {
    if (!rows.length) return;
    const s = App.store.get(), c = s.certCache || { at: null, rows: [] }, d = Object.assign({}, c.delivered), today = App.ui.todayISO();
    rows.forEach((r) => { if (on) d[r.no] = d[r.no] || today; else delete d[r.no]; });
    s.certCache = Object.assign({}, c, { delivered: d }); App.store.save(); st.sel.clear(); render();
    App.ui.toast(on ? "سُجّل تسليم " + rows.length + " شهادة" : "أُلغي تسليم " + rows.length + " شهادة");
  }
  const dmy = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");
  /* كشف استلام للتوقيع: جدول لكل مسار ومجموعة بالشهادات المحددة (أو المعروضة) */
  async function receipt(rows) {
    if (!rows.length) return;
    const groupsOf = new Map();
    ordered(rows).forEach((r) => { const k = [r.track || "بلا مسار", stageName(r.stage), r.group].filter(Boolean).join(" — "); if (!groupsOf.has(k)) groupsOf.set(k, []); groupsOf.get(k).push(r); });
    const blocks = []; let i = 0;
    for (const [k, list] of groupsOf) {
      if (i++) blocks.push({ kind: "pagebreak" });
      blocks.push({ kind: "title", text: "كشف استلام الشهادات" }, { kind: "title", text: k, sizePt: 13 },
        { kind: "table", headers: ["م", "اسم الخريج", "رقم الشهادة", "تاريخ الاستلام", "التوقيع"], widths: [0.06, 0.34, 0.27, 0.13, 0.2], align: ["center", "left", "center", "center", "center"], rowHeightTw: 480,
          rows: list.map((r, n) => [String(n + 1), r.student, r.no, dmy(delivered()[r.no]), ""]) });
    }
    await App.docRender.exportWord(blocks, "كشف استلام الشهادات " + App.ui.todayISO());
  }
  /* كل شهادة تُجلب من المركز نحو 1.6 ميغابايت وثانية تقريباً؛ والملف الناتج بعد الضغط صغير */
  const BATCH_CERTS = 60;
  const minutes = (n) => Math.max(1, Math.round((n * 1.2) / 60));
  /* دفعات الطباعة: كل مسار ومرحلة على حدة، وما زاد على 60 يُقسَّم */
  function batches(rows) {
    const by = new Map();
    ordered(rows).forEach((r) => { const k = [r.track || "بلا مسار", stageName(r.stage)].filter(Boolean).join(" — "); if (!by.has(k)) by.set(k, []); by.get(k).push(r); });
    const out = [];
    by.forEach((list, k) => { const parts = Math.ceil(list.length / BATCH_CERTS); for (let i = 0; i < parts; i++) out.push({ label: k + (parts > 1 ? " (" + (i + 1) + " من " + parts + ")" : ""), rows: list.slice(i * BATCH_CERTS, (i + 1) * BATCH_CERTS) }); });
    return out;
  }
  function forget() {
    const d = delivered(); delete App.store.get().certCache;
    if (Object.keys(d).length) App.store.get().certCache = { at: null, rows: [], delivered: d };
    App.store.save();
    st.rows = null; st.at = null; st.sel.clear(); st.group = ""; st.err = ""; render();
    App.ui.toast("مُسحت الشهادات المحفوظة");
  }

  const bytesOf = (b64) => { const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
  const safeName = (s) => String(s || "").replace(/[\\/:*?"<>|]+/g, "-").trim().slice(0, 100);
  const fileName = (r) => safeName((r.student || r.no) + " - " + r.no) + ".pdf";

  async function files(rows, done, total) {
    const got = new Map(), failed = [];
    for (let i = 0; i < rows.length; i += BATCH) {
      st.msg = "تنزيل " + Math.min(total || rows.length, (done || 0) + i + BATCH) + " من " + (total || rows.length) + "…"; const el = $("cr-status"); if (el) el.textContent = st.msg;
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

  /* ===== دمج الشهادات في ملف PDF واحد (مكتبة pdf-lib محلية، تُحمَّل عند أول استعمال؛ لا شيء يخرج من المتصفح) ===== */
  let libLoad = null;
  const loadLib = () => {
    if (window.PDFLib) return Promise.resolve();
    libLoad = libLoad || new Promise((resolve, reject) => {
      const s = document.createElement("script"); s.src = "vendor/pdf-lib.min.js";
      s.onload = resolve; s.onerror = () => { libLoad = null; s.remove(); reject(new Error("تعذّر تحميل مكتبة دمج PDF. تحقق من الاتصال ثم أعد المحاولة.")); };
      document.head.appendChild(s);
    });
    return libLoad;
  };
  /* ترتيب الطباعة: المسار ثم المرحلة ثم المجموعة ثم الاسم */
  const ordered = (rows) => rows.slice().sort((a, b) => String(a.track).localeCompare(String(b.track), "ar") || String(a.stage || "").localeCompare(String(b.stage || "")) || String(a.group).localeCompare(String(b.group), "ar") || String(a.student).localeCompare(String(b.student), "ar"));
  /* ملف يُبنى شهادة شهادة، ويُضغط كل بضع عشرات (بلا فقد: نسخة واحدة من الخطوط والخلفية)، فلا تتراكم النسخ في الذاكرة */
  const SHRINK_EVERY = 25;
  async function builder() {
    const P = window.PDFLib, doc = await P.PDFDocument.create(), bad = [];
    let n = 0, since = 0;
    return {
      bad, get count() { return n; }, get pages() { return doc.getPageCount(); },
      async add(row, bytes) {
        try {
          const src = await P.PDFDocument.load(bytes, { ignoreEncryption: true }); (await doc.copyPages(src, src.getPageIndices())).forEach((p) => doc.addPage(p)); n++;
          if (++since >= SHRINK_EVERY) { since = 0; await App.pdfShrink(doc, P); }
        } catch (e) { console.warn("certificates merge", e); bad.push(row); }
      },
      async bytes() { await App.pdfShrink(doc, P); return doc.save(); },
    };
  }
  /* يجلب الملفات من المركز على دفعات صغيرة ويسلّم كلاً منها فوراً، فلا تبقى كلها في الذاكرة */
  async function eachFile(rows, take) {
    const failed = [];
    for (let i = 0; i < rows.length; i += BATCH) {
      const part = rows.slice(i, i + BATCH), res = await files(part, i, rows.length);
      failed.push(...res.failed);
      for (const r of part) if (res.got.has(String(r.id))) await take(r, res.got.get(String(r.id)));
    }
    return failed;
  }
  /* mode: "one" ملف واحد للطباعة · "tracks" ملف لكل مسار */
  async function merged(rows, mode) {
    if (st.busy || !rows.length) return;
    st.busy = true; st.err = ""; render();
    try {
      await ensureAgent(); await loadLib();
      const list = ordered(rows), by = new Map();
      for (const r of list) { const k = mode === "tracks" ? r.track || "بلا مسار" : ""; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
      const made = []; let missing = 0, firstError = "";
      for (const [track, part] of by) {
        const b = await builder();
        const failed = await eachFile(part, (r, bytes) => b.add(r, bytes));
        missing += failed.length + b.bad.length; firstError = firstError || (failed[0] && failed[0].error) || "";
        if (!b.count) continue;
        st.msg = "ضغط " + b.count + " شهادة…"; const el = $("cr-status"); if (el) el.textContent = st.msg;
        const bytes = await b.bytes();
        made.push({ bytes, count: b.count, pages: b.pages, name: "شهادات " + (mode === "tracks" ? safeName(track) : App.ui.todayISO()) + stagesTag() + " (" + b.count + ").pdf" });
      }
      if (!made.length) throw new Error("لم يصل أي ملف" + (firstError ? " — " + firstError : ""));
      if (mode === "tracks") {
        if (made.length === 1) App.ui.download(made[0].name, new Blob([made[0].bytes], { type: "application/pdf" }));
        else {
          if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
          const z = new window.JSZip(); made.forEach((f) => z.file(f.name, f.bytes));
          App.ui.download("شهادات المسارات " + App.ui.todayISO() + ".zip", await z.generateAsync({ type: "blob", compression: "DEFLATE" }));
        }
        st.msg = "أُعدّ ملف PDF لكل مسار (" + made.length + ").";
      } else {
        const m = made[0];
        showPdf(m.bytes, { title: m.count + " شهادة · " + m.pages + " صفحة · " + sizeText(m.bytes.length), file: m.name });
        st.msg = "";
      }
      if (missing) st.msg += " تعذّر " + missing + " من الشهادات.";
    } catch (e) { st.err = e.message || String(e); }
    finally { st.busy = false; render(); }
  }

  const sizeText = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " ميغابايت" : Math.max(1, Math.round(n / 1024)) + " كيلوبايت");
  /* ضغط ملف PDF من الجهاز (مثل ملفات الدفعات المدمجة): لا يُرفع إلى أي مكان */
  async function compressFile(file) {
    if (st.busy || !file) return;
    st.busy = true; st.err = ""; st.msg = "جارٍ ضغط «" + file.name + "»…"; render();
    try {
      await loadLib();
      const src = new Uint8Array(await file.arrayBuffer());
      const doc = await window.PDFLib.PDFDocument.load(src, { updateMetadata: false });
      await App.pdfShrink(doc, window.PDFLib);
      const out = await doc.save();
      if (out.length >= src.length * 0.97) { st.msg = "«" + file.name + "» لا مكرر فيه يستحق: بقي بحجمه " + sizeText(src.length) + "."; return; }
      App.ui.download(file.name.replace(/\.pdf$/i, "") + " - مضغوط.pdf", new Blob([out], { type: "application/pdf" }));
      st.msg = "ضُغط من " + sizeText(src.length) + " إلى " + sizeText(out.length) + " دون فقد في الجودة (" + doc.getPageCount() + " صفحة).";
    } catch (e) { st.msg = ""; st.err = "تعذّر ضغط الملف: " + (/encrypt/i.test(e.message || "") ? "الملف محمي بكلمة مرور." : e.message || e); }
    finally { st.busy = false; render(); }
  }

  function showPdf(bytes, row) {
    const old = $("cr-dlg"); if (old) old.remove();
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const d = document.createElement("dialog"); d.id = "cr-dlg"; d.className = "cr-dlg"; d.dir = "rtl";
    d.innerHTML = '<div class="btn-row"><b>' + esc(row.title || row.student || row.no) + '</b><span class="cr-acts"><button type="button" class="btn" data-cr="print">طباعة</button><a class="btn secondary" href="' + url + '" download="' + esc(row.file || fileName(row)) + '">تنزيل</a><button type="button" class="btn secondary" data-cr="close">إغلاق</button></span></div><iframe title="الشهادة" src="' + url + '"></iframe>';
    d.addEventListener("close", () => { URL.revokeObjectURL(url); d.remove(); });
    document.body.appendChild(d);
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }

  const opt = (v, t, cur) => '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(t) + "</option>";
  const stageChips = () => '<div class="field cr-stages"><span>المراحل (بلا تحديد = الكل)</span><div>' + STAGES.map((s) => '<label class="cc-chk"><input type="checkbox" data-cr="stage" value="' + s[0] + '"' + (st.stages.includes(s[0]) ? " checked" : "") + (st.busy ? " disabled" : "") + "> <span>" + s[1] + "</span></label>").join("") + "</div></div>";
  const sel = (id, label, options) => '<label class="field"><span>' + label + '</span><select id="' + id + '"' + (st.busy ? " disabled" : "") + ">" + options + "</select></label>";

  function table() {
    const l = view();
    if (!l.length) return "<p>لا شهادات تطابق الاختيار.</p>";
    const all = l.every((r) => st.sel.has(r.id));
    return '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="cr-list"><thead><tr><th><input type="checkbox" data-cr="all" aria-label="تحديد الكل"' + (all ? " checked" : "") + '></th><th>رقم الشهادة</th><th>الطالب</th><th>المسار</th>' + (hasStages() ? "<th>المرحلة</th>" : "") + '<th>المجموعة</th><th>الحالة</th><th>تاريخ الإصدار</th><th>سُلّمت</th><th></th></tr></thead><tbody>'
      + l.map((r) => '<tr><td><input type="checkbox" data-cr="pick" data-id="' + esc(r.id) + '"' + (st.sel.has(r.id) ? " checked" : "") + '></td><td dir="ltr">' + esc(r.no) + "</td><td><b>" + esc(r.student) + "</b></td><td>" + esc(r.track) + "</td>" + (hasStages() ? "<td>" + esc(stageName(r.stage)) + "</td>" : "") + "<td>" + esc(r.group) + "</td><td>" + esc(r.status) + "</td><td>" + esc(r.date) + "</td><td>" + (delivered()[r.no] ? "✓ " + esc(dmy(delivered()[r.no])) : "—")
        + '</td><td class="cr-acts"><button type="button" class="btn secondary small" data-cr="show" data-id="' + esc(r.id) + '">عرض</button><button type="button" class="btn secondary small" data-cr="one" data-id="' + esc(r.id) + '">تنزيل PDF</button></td></tr>').join("")
      + "</tbody></table></div>";
  }

  function batchesCard(rows) {
    if (rows.length <= BATCH_CERTS) return "";
    return '<details class="cr-batches"><summary>' + rows.length + " شهادة تحتاج نحو " + minutes(rows.length) + " دقيقة من المركز — أو اطبع دفعة دفعة</summary><div class=\"btn-row\">"
      + batches(rows).map((b, i) => '<button type="button" class="btn secondary small" data-cr="batch" data-i="' + i + '"' + (st.busy ? " disabled" : "") + ">" + esc(b.label) + " · " + b.rows.length + " شهادة</button>").join("") + "</div></details>";
  }
  function render() {
    const box = $("cr-body"); if (!box) return;
    loadCache();
    const l = view();
    const unknown = st.stages.length ? (st.rows || []).filter((r) => !r.stage && (!st.track || nk(r.track) === nk(trackTitle()))).length : 0;
    const when = st.at ? new Date(st.at).toLocaleString("ar") : "";
    const picked = l.filter((r) => st.sel.has(r.id));
    box.innerHTML = '<div class="card"><div class="sf-bar">'
      + stageChips()
      + sel("cr-track", "المسار", opt("", "كل المسارات", st.track) + trackOpts().map((o) => opt(o.v, o.t, st.track)).join(""))
      + (st.rows ? sel("cr-group", "المجموعة", opt("", "كل المجموعات", st.group) + groups().map((g) => opt(g, g, st.group)).join("")) : "")
      + sel("cr-dlv", "التسليم", opt("", "الكل", st.dlv) + opt("no", "لم تُسلَّم", st.dlv) + opt("yes", "سُلّمت", st.dlv))
      + sel("cr-status-f", "الحالة", opt("سارية", "سارية", st.status) + opt("ملغاة", "ملغاة", st.status) + opt("", "الكل", st.status))
      + '<div class="field"><span>المكرر</span><div><label class="cc-chk"><input type="checkbox" data-cr="one"' + (st.one ? " checked" : "") + "> <span>شهادة واحدة لكل طالب</span></label></div></div>"
      + '</div><div class="btn-row"><button type="button" class="btn" data-cr="fetch"' + (st.busy ? " disabled" : "") + ">" + (st.rows ? "حدّث من المركز" : "جلب الشهادات من المركز") + "</button>"
      + (st.rows ? '<button type="button" class="btn secondary" data-cr="forget"' + (st.busy ? " disabled" : "") + ">امسح المحفوظ</button>" : "") + "</div>"
      + (when ? '<p class="cc-note">محفوظة في حسابك من جلب ' + esc(when) + " — تُعرض بلا قراءة جديدة من المركز.</p>" : "")
      + (unknown ? '<p class="cc-note">' + unknown + " شهادة بلا مرحلة معروفة؛ اضغط «حدّث من المركز» والمراحل محددة لمعرفتها.</p>" : "")
      + '<div class="btn-row"><label class="btn secondary cr-file">🗜️ ضغط ملف PDF من جهازك<input type="file" id="cr-compress" accept="application/pdf,.pdf" hidden' + (st.busy ? " disabled" : "") + "></label></div>"
      + '<p class="cc-note">قراءة فقط: لا يُصدَر ولا يُلغى شيء. يقرأ كل صفحات القائمة، فقد يستغرق دقيقة أو أكثر إن كثرت الشهادات.</p>'
      + '<p class="cc-note" id="cr-status" role="status">' + esc(st.msg) + "</p>" + (st.err ? '<p class="cc-alert warn">' + esc(st.err) + "</p>" : "") + "</div>"
      + (st.rows ? '<div class="card"><div class="sf-bar"><input type="search" id="cr-q" placeholder="ابحث بالاسم أو رقم الشهادة" value="' + esc(st.q) + '">'
        + '<button type="button" class="btn" data-cr="merge"' + (st.busy || !picked.length ? " disabled" : "") + ">🖨️ طباعة المحدد في PDF واحد (" + picked.length + ")</button>"
        + '<button type="button" class="btn secondary" data-cr="tracks"' + (st.busy || !l.length ? " disabled" : "") + ">PDF لكل مسار (" + (picked.length ? "المحدد" : "المعروض") + ")</button>"
        + '<button type="button" class="btn secondary" data-cr="zip"' + (st.busy || !picked.length ? " disabled" : "") + ">تنزيل ملفات منفصلة (ZIP)</button></div>"
        + '<p class="cc-note">عُرض ' + l.length + " من " + st.rows.length + " شهادة" + (hidden() ? " · أُخفيت " + hidden() + " مكررة (تبقى المنتهية بأعلى رقم)" : "") + (st.truncated ? " (القائمة أطول من حدّ القراءة، فضيّق المرشح)" : "") + ".</p>"
        + '<div class="btn-row"><button type="button" class="btn secondary" data-cr="mark"' + (!picked.length ? " disabled" : "") + ">✓ علّم المحدد مسلَّماً</button>"
        + '<button type="button" class="btn secondary" data-cr="unmark"' + (!picked.some((r) => delivered()[r.no]) ? " disabled" : "") + ">ألغِ التسليم</button>"
        + '<button type="button" class="btn secondary" data-cr="receipt"' + (!l.length ? " disabled" : "") + ">كشف الاستلام Word (" + (picked.length ? "المحدد" : "المعروض") + ")</button></div>"
        + batchesCard(picked.length ? picked : l)
        + '<div id="cr-table">' + table() + "</div></div>" : "");
  }

  const rowById = (id) => (st.rows || []).find((r) => r.id === id);
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cr]"); if (!b) return;
    const act = b.dataset.cr;
    if (act === "fetch") fetchList();
    else if (act === "forget") forget();
    else if (act === "close") { const d = $("cr-dlg"); if (d) { d.close(); d.remove(); } }
    else if (act === "zip") download(view().filter((r) => st.sel.has(r.id)));
    else if (act === "print") { const f = document.querySelector("#cr-dlg iframe"); try { f.contentWindow.focus(); f.contentWindow.print(); } catch (x) { App.ui.toast("استعمل زر الطباعة داخل عارض الملف"); } }
    else if (act === "mark" || act === "unmark") mark(view().filter((r) => st.sel.has(r.id)), act === "mark");
    else if (act === "receipt") { const l = view(), p = l.filter((r) => st.sel.has(r.id)); receipt(p.length ? p : l); }
    else if (act === "batch") { const l = view(), p = l.filter((r) => st.sel.has(r.id)), x = batches(p.length ? p : l)[+b.dataset.i]; if (x) merged(x.rows, "one"); }
    else if (act === "merge") merged(view().filter((r) => st.sel.has(r.id)), "one");
    else if (act === "tracks") { const l = view(), p = l.filter((r) => st.sel.has(r.id)); merged(p.length ? p : l, "tracks"); }
    else if (act === "one" || act === "show") { const r = rowById(b.dataset.id); if (r) download([r], act === "show"); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest("#view-certs")) return;
    if (t.dataset.cr === "pick") { if (t.checked) st.sel.add(t.dataset.id); else st.sel.delete(t.dataset.id); render(); }
    else if (t.dataset.cr === "all") { view().forEach((r) => { if (t.checked) st.sel.add(r.id); else st.sel.delete(r.id); }); render(); }
    else if (t.dataset.cr === "one") { st.one = t.checked; st.sel.clear(); render(); }
    else if (t.dataset.cr === "stage") { st.stages = t.checked ? [...new Set(st.stages.concat(t.value))] : st.stages.filter((x) => x !== t.value); st.group = ""; st.sel.clear(); st.err = ""; render(); }
    else if (t.id === "cr-track") { st.track = t.value; st.group = ""; st.sel.clear(); st.err = ""; render(); }
    else if (t.id === "cr-group") { st.group = t.value; st.sel.clear(); render(); }
    else if (t.id === "cr-compress") { const f = t.files && t.files[0]; t.value = ""; compressFile(f); }
    else if (t.id === "cr-dlv") { st.dlv = t.value; st.sel.clear(); render(); }
    else if (t.id === "cr-status-f") { st.status = t.value; st.sel.clear(); render(); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "cr-q") return;
    st.q = e.target.value; const box = $("cr-table"); if (box) box.innerHTML = table();
  });

  App.certificates = { render, view, groups, stageCourses, _state: st, _fetch: fetchList, _download: download, _merged: merged, _stageOf: stageOf, _forget: forget, _one: onePerStudent, _batches: batches, _mark: mark, _compress: compressFile };
})(window.App = window.App || {});
