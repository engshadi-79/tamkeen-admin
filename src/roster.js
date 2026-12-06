/* قوائم المستفيدين والتعهدات: يُرفع ملف Excel فتُنشأ القائمة بأعمدتها كما هي،
   وتُكمَّل البيانات داخل الصفحة وتُحفظ تلقائياً وتُزامَن مع بقية الأجهزة.
   رفع ملف جديد لاحقاً يقارن بالمفتاح (رقم الهوية) فيضيف الأسماء الجديدة ويحافظ على ما عُلِّم. */
(function (App) {
  const { store, ui } = App;
  const $ = (id) => document.getElementById(id);
  const esc = ui.esc;

  const rows = () => (store.get().roster = store.get().roster || []);
  const lines = (t) => String(t || "").split("\n").map((l) => l.trim()).filter(Boolean);
  /* لا يُعاد بناء الكائن في كل نداء: الكتابة في المخزن تُعدّ تغييراً فتُطلق مزامنة،
     فكان مجرد فتح الصفحة يرفع «أعمدة المستفيدين» من جديد كل مرة. */
  const META_DEF = { columns: [], keyColumn: "", name: "", importedAt: "", lastImport: null };
  const meta = () => {
    const d = store.get();
    const cur = d.rosterMeta;
    if (!cur) return (d.rosterMeta = Object.assign({}, META_DEF));
    const missing = Object.keys(META_DEF).filter((k) => !(k in cur));
    if (missing.length) missing.forEach((k) => { cur[k] = META_DEF[k]; });
    return cur;
  };

  const DONE = "تم";
  const NOT_DONE = "لم يتم";
  const TRUE_WORDS = ["true", "نعم", "تم", "موقع", "موقّع", "✓", "yes", "1"];
  const FALSE_WORDS = ["false", "لا", "لم", "لم يتم", "غير", "no", "0", ""];
  const isBoolWord = (v) => TRUE_WORDS.includes(String(v).trim().toLowerCase()) || FALSE_WORDS.includes(String(v).trim().toLowerCase());
  const toBool = (v) => v === true || TRUE_WORDS.includes(String(v).trim().toLowerCase());
  /* قيمة خلية القائمة: نص أحد الخيارات (القيم القديمة صح/خطأ تُترجم) */
  const cellValue = (v, col) => {
    if (v === true) return col.doneValue || DONE;
    if (v === false) return (col.options || []).find((o) => o !== (col.doneValue || DONE)) || NOT_DONE;
    return String(v == null ? "" : v);
  };
  const isDone = (rec, col) => cellValue(rec.values[col.key], col) === (col.doneValue || DONE);
  /* عمود بخيارين فقط يُعرض مربع تعليم؛ وبأكثر من خيارين يُعرض قائمة منسدلة */
  const isYesNo = (col) => (col.options || []).length === 2;
  const otherValue = (col) => (col.options || []).find((o) => o !== (col.doneValue || DONE)) || NOT_DONE;

  /* مفتاح لاتيني ثابت لكل عمود حتى لا يتأثر بتغيّر صياغة العنوان */
  function slug(label, used) {
    let base = String(label).trim().replace(/\s+/g, "_").replace(/[^\w؀-ۿ]/g, "").slice(0, 24) || "col";
    let key = base;
    let i = 2;
    while (used.includes(key)) key = `${base}_${i++}`;
    return key;
  }

  /* نوع العمود: قائمة اختيار إن كانت قيمه محدودة (نعم/لا أو خيارات قليلة)، وإلا حقل كتابة */
  function columnMeta(label, values) {
    const filled = values.map((v) => String(v == null ? "" : v).trim()).filter((v) => v !== "");
    const pledge = /تعهد|توقيع|حضور|استلام|تسليم|موافقة|حالة/.test(label);
    if ((filled.length && filled.every(isBoolWord)) || (pledge && filled.every((v) => isBoolWord(v)))) {
      return { type: "select", options: [DONE, NOT_DONE], doneValue: DONE };
    }
    const distinct = [...new Set(filled)];
    if (pledge && distinct.length && distinct.length <= 6 && distinct.every((v) => v.length <= 20)) {
      return { type: "select", options: distinct, doneValue: distinct.find((v) => toBool(v)) || distinct[0] };
    }
    return { type: "text" };
  }

  const normId = (v) => String(v == null ? "" : v).replace(/[^\d٠-٩A-Za-z]/g, "").replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c));
  const normName = (v) => String(v || "").trim().replace(/\s+/g, " ").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

  /* مطابقة عنوان عمود في الملف بعمود في النظام: تجاهل المسافات والأرقام والهمزات */
  const normHead = (s) => String(s || "").trim().toLowerCase()
    .replace(/[\u064B-\u0652]/g, "").replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/^ال/, "").replace(/[\s_\d().-]/g, "");

  function matchColumn(label, columns) {
    const n = normHead(label);
    return columns.find((c) => normHead(c.label) === n)
      || columns.find((c) => { const m = normHead(c.label); return m.length > 3 && (m.includes(n) || n.includes(m)); })
      || null;
  }

  /* ===== الاستيراد ===== */
  let pending = null; // { columns, keyColumn, records, fileName }

  async function readFile(file) {
    const data = await App.converterCore.readDataFile(await file.arrayBuffer());
    const system = meta().columns;
    const used = system.map((c) => c.key);
    const columns = data.headers.map((h) => {
      const hit = system.length ? matchColumn(h, system) : null;
      if (hit) return Object.assign({}, hit, { fileHeader: h });
      const key = slug(h, used);
      used.push(key);
      return Object.assign({ key, label: h, fileHeader: h }, columnMeta(h, data.rows.map((r) => r[h])));
    });
    const keyCol = columns.find((c) => /هوية|هويه|رقم.*وطني|id/i.test(c.label)) || columns[0];
    const records = data.rows.map((r) => {
      const rec = { id: store.uid(), values: {} };
      columns.forEach((c) => {
        const raw = r[c.fileHeader || c.label];
        if (c.type !== "select") { rec.values[c.key] = String(raw == null ? "" : raw).trim(); return; }
        const text = String(raw == null ? "" : raw).trim();
        // قيم الملف (true/نعم/تم…) تُترجم إلى أحد خيارات العمود
        rec.values[c.key] = isBoolWord(text) ? (toBool(text) ? (c.doneValue || DONE) : (c.options || []).find((o) => o !== (c.doneValue || DONE)) || NOT_DONE)
          : (c.options || []).includes(text) ? text : text;
      });
      return rec;
    });
    return { columns, keyColumn: keyCol ? keyCol.key : "", records, fileName: file.name.replace(/\.[^.]+$/, ""), count: records.length };
  }

  const keyOf = (rec, keyColumn, columns) => {
    const v = rec.values[keyColumn];
    const col = columns.find((c) => c.key === keyColumn);
    return col && /هوية|هويه|id|رقم/i.test(col.label) ? normId(v) : normName(v);
  };

  /* المقارنة مع القائمة الحالية: جديد، أو موجود، أو موجود ببيانات مختلفة */
  function compare(incoming) {
    const m = meta();
    const current = new Map(rows().map((r) => [keyOf(r, m.keyColumn, m.columns), r]));
    const added = [], same = [], changed = [];
    const shared = m.columns.filter((c) => incoming.columns.some((ic) => ic.key === c.key));
    incoming.records.forEach((rec) => {
      const k = keyOf(rec, m.keyColumn, incoming.columns);
      const old = k && current.get(k);
      if (!old) { added.push(rec); return; }
      const diffs = shared.filter((c) => c.type !== "check" && String(old.values[c.key] || "") !== String(rec.values[c.key] || "") && String(rec.values[c.key] || "") !== "");
      if (diffs.length) changed.push({ old, rec, diffs }); else same.push(rec);
    });
    const extraColumns = incoming.columns.filter((c) => !m.columns.some((x) => x.key === c.key));
    return { added, same, changed, extraColumns };
  }

  async function pickFile(file) {
    if (!file) return;
    $("ros-import-status").textContent = "جارٍ قراءة الملف…";
    try {
      const data = await readFile(file);
      pending = data;
      const m = meta();
      if (!rows().length) {
        $("ros-import-body").innerHTML = `<p><b>${esc(file.name)}</b>: ${ui.fmt(data.count)} سجل، ${ui.fmt(data.columns.length)} عمود في الملف.</p>
          <p class="conv-hint">اختر الأعمدة التي تريدها في النظام. هذه الأعمدة تصبح ثابتة، وأي ملف ترفعه لاحقاً يُقرأ عليها فقط.</p>
          <div class="conv-multi" id="ros-pick-cols">${data.columns.map((c) => `
            <label class="conv-check"><input type="checkbox" data-col="${esc(c.key)}" checked> ${esc(c.label)}${c.type === "check" ? " <span class=\"reg-kind\">(خانة تعليم)</span>" : ""}</label>`).join("")}</div>
          <label class="field"><span>عمود المطابقة (يمنع تكرار الأسماء عند الرفع القادم)</span>
            <select id="ros-key">${data.columns.map((c) => `<option value="${esc(c.key)}" ${c.key === data.keyColumn ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select></label>`;
        $("ros-import-apply").textContent = `إنشاء القائمة (${ui.fmt(data.count)} سجل)`;
      } else {
        const cmp = compare(data);
        pending.cmp = cmp;
        $("ros-import-body").innerHTML = `<p><b>${esc(file.name)}</b>: ${ui.fmt(data.count)} سجل.</p>
          <ul class="ros-cmp">
            <li><b>${ui.fmt(cmp.added.length)}</b> اسم جديد سيُضاف</li>
            <li><b>${ui.fmt(cmp.same.length)}</b> موجود مسبقاً بلا تغيير</li>
            <li><b>${ui.fmt(cmp.changed.length)}</b> موجود ببيانات مختلفة في الملف</li>
          </ul>
          ${cmp.changed.length ? `<label class="conv-check strong"><input type="checkbox" id="ros-update-existing"> تحديث بيانات الموجودين من الملف (الاسم والجوال والمسار…)</label>` : ""}
          ${cmp.extraColumns.length ? `<label class="conv-check strong"><input type="checkbox" id="ros-add-columns"> إضافة أعمدة جديدة موجودة في الملف فقط: ${cmp.extraColumns.map((c) => esc(c.label)).join("، ")}</label>` : ""}
          <p class="conv-hint">تبقى أعمدة النظام كما هي، وأي عمود إضافي في الملف يُتجاهَل ما لم تختر إضافته. وخانات التعليم التي عُلِّمت داخل الأداة لا تتغيّر أبداً عند الرفع.</p>`;
        $("ros-import-apply").textContent = cmp.added.length ? `إضافة ${ui.fmt(cmp.added.length)} اسم جديد` : "تطبيق";
      }
      $("ros-import-apply").disabled = false;
      $("ros-import-status").textContent = "";
      $("ros-import-modal").classList.add("open");
    } catch (e) {
      $("ros-import-status").textContent = e.message;
      ui.toast(e.message);
    }
  }

  function applyImport() {
    if (roOnly()) return;
    if (!pending) return;
    const m = meta();
    if (!rows().length) {
      const picked = [...document.querySelectorAll("#ros-pick-cols [data-col]")].filter((b) => b.checked).map((b) => b.dataset.col);
      m.columns = pending.columns.filter((c) => !picked.length || picked.includes(c.key)).map((c) => ({ key: c.key, label: c.label, type: c.type }));
      if (!m.columns.some((c) => c.key === pending.keyColumn) && m.columns.length) pending.keyColumn = m.columns[0].key;
      m.keyColumn = ($("ros-key") && $("ros-key").value) || pending.keyColumn;
      m.name = pending.fileName;
      m.importedAt = new Date().toISOString();
      store.get().roster = pending.records.map((r) => {
        const values = {};
        m.columns.forEach((c) => { values[c.key] = r.values[c.key] !== undefined ? cellValue(r.values[c.key], c) : ""; });
        return Object.assign(r, { values, addedAt: m.importedAt, source: pending.fileName });
      });
      m.lastImport = { at: m.importedAt, file: pending.fileName, added: pending.records.length, changed: 0 };
      ui.toast(`أُنشئت القائمة بـ ${ui.fmt(pending.records.length)} سجل`);
    } else {
      const cmp = pending.cmp;
      const now = new Date().toISOString();
      // الأعمدة الجديدة في الملف تُضاف فقط إذا اختار المستخدم ذلك، وإلا تُتجاهَل
      if ($("ros-add-columns") && $("ros-add-columns").checked) {
        cmp.extraColumns.forEach((c) => {
          m.columns.push(c);
          rows().forEach((r) => { if (r.values[c.key] === undefined) r.values[c.key] = ""; });
        });
      }
      cmp.added.forEach((rec) => {
        const values = {};
        m.columns.forEach((c) => { values[c.key] = rec.values[c.key] !== undefined ? cellValue(rec.values[c.key], c) : (c.type === "select" ? (c.options || []).find((o) => o !== (c.doneValue || DONE)) || "" : ""); });
        rec.values = values;
        rows().push(Object.assign(rec, { addedAt: now, source: pending.fileName, isNew: true }));
      });
      const updateExisting = $("ros-update-existing") && $("ros-update-existing").checked;
      let updated = 0;
      if (updateExisting) {
        cmp.changed.forEach(({ old, rec, diffs }) => {
          diffs.forEach((c) => { old.values[c.key] = rec.values[c.key]; });
          old.valuesAt = Object.assign({}, old.valuesAt, ...diffs.map((c) => ({ [c.key]: now })));
          old.updatedAt = now;
          updated++;
        });
      }
      m.lastImport = { at: now, file: pending.fileName, added: cmp.added.length, changed: updated };
      ui.toast(`أُضيف ${ui.fmt(cmp.added.length)} اسم جديد${updated ? ` وحُدّث ${ui.fmt(updated)}` : ""}`);
    }
    store.save();
    pending = null;
    closeImport();
    render();
  }

  const closeImport = () => { $("ros-import-modal").classList.remove("open"); $("ros-import-apply").disabled = true; };

  /* ===== التصفية ===== */
  const filter = { q: "", col: {}, only: "", stage: "", track: "" };

  /* ترتيب العرض فقط (لا يمسّ ترتيب البيانات المحفوظة)، ويتذكّره كل جهاز */
  const SORT_KEY = "tamkeen-admin:ros-sort";
  const SORTS = [
    { id: "track", label: "المسار ثم الاسم" },
    { id: "name", label: "الاسم أبجدياً" },
    { id: "group", label: "المجموعة ثم الاسم" },
    { id: "none", label: "كما هي بلا ترتيب" },
  ];
  let sortMode = (() => { try { return localStorage.getItem(SORT_KEY) || "track"; } catch (e) { return "track"; } })();
  const normLabel = (s) => String(s || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه");
  const colBy = (re) => meta().columns.find((c) => re.test(normLabel(c.label)));
  const collator = new Intl.Collator("ar", { numeric: true, sensitivity: "base" });

  function sortRows(list) {
    if (sortMode === "none") return list;
    const name = colBy(/اسم/);
    const second = sortMode === "track" ? colBy(/مسار/) : sortMode === "group" ? colBy(/مجموعه/) : null;
    const val = (r, c) => (c ? String(r.values[c.key] == null ? "" : r.values[c.key]).trim() : "");
    // الفارغ في الآخر، والتساوي يحفظ الترتيب الأصلي (الترتيب مستقر)
    const cmp = (a, b) => (!a && b ? 1 : a && !b ? -1 : collator.compare(a, b));
    return list.slice().sort((a, b) => (second ? cmp(val(a, second), val(b, second)) : 0) || cmp(val(a, name), val(b, name)));
  }

  /* من يكتب في هذه الصفحة: المستخدم rasha (رشا بركة) ومديرو النظام؛ وغيرهم يرون البيانات حيّة بلا تعديل */
  const canEdit = () => {
    const u = App.cloud && App.cloud.ready && App.cloud.ready() && App.cloud.user && App.cloud.user();
    if (!u) return true;   // بلا حساب (محلي): لا قيد
    return !!u.admin || String(u.username || "").toLowerCase() === "rasha" || String(u.name || "").trim() === "رشا بركة";
  };
  const roOnly = () => { if (canEdit()) return false; ui.toast("هذه الصفحة للعرض فقط: التعديل لرشا ولمدير النظام"); return true; };
  const STAGE_KEY = "المرحلة", STAGES_DEF = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة"];
  const stagesOf = () => { const m = meta(); return Array.isArray(m.stages) && m.stages.length ? m.stages : STAGES_DEF; };
  const trackCol = () => colBy(/مسار/);
  /* عمود «المرحلة»: يُضاف بعد المسار (تضيفه رشا أو المدير مرة واحدة ويصل للجميع بالمزامنة) */
  function ensureStageCol() {
    const m = meta(), have = m.columns.find((c) => c.key === STAGE_KEY);
    if (have) { if (have.type !== "stage" && canEdit()) { have.type = "stage"; store.save(); } return; }
    if (!canEdit() || !rows().length) return;
    const ti = m.columns.findIndex((c) => /مسار/.test(normLabel(c.label)));
    m.columns.splice(ti >= 0 ? ti + 1 : m.columns.length, 0, { key: STAGE_KEY, label: "المرحلة", type: "stage" });
    rows().forEach((r) => { if (r.values[STAGE_KEY] === undefined) r.values[STAGE_KEY] = ""; });
    store.save();
  }
  /* السجلات ضمن المرحلة المختارة (ثم ضمن المسار إن طُلب) — منها تُؤخذ خيارات المسار والمجموعة فلا يظهر إلا ما يتبع المرحلة */
  function scopeRows(withTrack) {
    const tc = trackCol();
    return rows().filter((r) => {
      if (filter.stage) { const v = String(r.values[STAGE_KEY] || "").trim(); if (filter.stage === "__none" ? v !== "" : v !== filter.stage) return false; }
      if (withTrack && filter.track && tc && String(r.values[tc.key] || "").trim() !== filter.track) return false;
      return true;
    });
  }
  function stageFilterHtml() {
    const tc = trackCol(), tracks = tc ? [...new Set(scopeRows(false).map((r) => String(r.values[tc.key] || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar")) : [];
    const stages = [...new Set(stagesOf().concat(rows().map((r) => String(r.values[STAGE_KEY] || "").trim()).filter(Boolean)))];
    const ed = canEdit();
    return `<select id="ros-stage" title="عرض طلبة مرحلة واحدة فقط"><option value="">المرحلة: الكل</option>${stages.map((x) => `<option ${filter.stage === x ? "selected" : ""}>${esc(x)}</option>`).join("")}<option value="__none" ${filter.stage === "__none" ? "selected" : ""}>بلا مرحلة</option></select>
      <select id="ros-track" title="المسار">${"<option value=\"\">المسار: الكل</option>" + tracks.map((x) => `<option ${filter.track === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
      ${ed ? `<select id="ros-bulk-stage" title="يعيّن المرحلة لكل السجلات المعروضة الآن (صفِّ بالمسار أولاً)"><option value="">عيّن مرحلة للمعروض…</option>${stages.map((x) => `<option>${esc(x)}</option>`).join("")}</select><button class="btn secondary" type="button" id="ros-add-stage">+ مرحلة</button><button class="btn" type="button" id="ros-fetch-stage" title="يجلب من نظام المركز طلبة المرحلة المختارة ويضيفهم">⬇️ جلب طلبة المرحلة من المركز</button>` : ""}`;
  }
  /* دمج طلبة مرحلة جاؤوا من المركز: يُطابَق الطالب بالهوية داخل المرحلة نفسها (يُحدَّث جواله ومساره ومجموعته)، وإلا فبسجل بلا مرحلة (تُعيَّن له)، وإلا يُضاف سجل جديد؛ والتعهدات والملاحظات لا تُمسّ */
  function mergeFromCenter(list, stage) {
    const m = meta(), colId = colBy(/هوي|هويه/), colName = colBy(/اسم/), colPhone = colBy(/جوال/), colTrack = trackCol(), colGroup = colBy(/مجموعه/);
    if (!colId) throw new Error("لا يوجد عمود للهوية في القائمة لمطابقة الطلبة.");
    const idOf = (r) => normId(r.values[colId.key]), stOf = (r) => String(r.values[STAGE_KEY] || "").trim();
    let added = 0, updated = 0, assigned = 0;
    list.forEach((x) => {
      const id = normId(x.id); if (!id) return;
      let rec = rows().find((r) => idOf(r) === id && stOf(r) === stage);
      if (!rec) { rec = rows().find((r) => idOf(r) === id && !stOf(r)); if (rec) { rec.values[STAGE_KEY] = stage; assigned++; } }
      const vals = { [colId.key]: x.id };
      if (colName) vals[colName.key] = x.name; if (colPhone && x.phone) vals[colPhone.key] = x.phone; if (colTrack && x.track) vals[colTrack.key] = x.track; if (colGroup && x.group) vals[colGroup.key] = x.group;
      if (!rec) {
        rec = { id: store.uid(), values: {}, addedAt: new Date().toISOString(), source: "جلب من المركز: " + stage, isNew: true };
        m.columns.forEach((c) => { rec.values[c.key] = c.type === "select" ? (c.options || []).find((o) => o !== (c.doneValue || DONE)) || "" : ""; });
        rec.values[STAGE_KEY] = stage; Object.assign(rec.values, vals); rows().push(rec); added++;
      } else { const before = JSON.stringify(rec.values); Object.keys(vals).forEach((k) => { if (vals[k]) rec.values[k] = vals[k]; }); if (JSON.stringify(rec.values) !== before) updated++; }
    });
    return { added, updated, assigned };
  }
  async function fetchStage() {
    if (roOnly()) return;
    const st = filter.stage; if (!st || st === "__none") { ui.toast("اختر المرحلة أولاً من قائمة «المرحلة»"); return; }
    if (!App.centerCmd || !App.centerCmd.studentsForStage) { ui.toast("جلب المركز غير متاح في هذه النسخة"); return; }
    if (!confirm("سيقرأ الموقع من نظام المركز طلبة «" + st + "» (قراءة فقط): يضيف الجدد، ويحدّث جوال ومسار ومجموعة الموجودين، ولا يمسّ التعهدات ولا الملاحظات. متابعة؟")) return;
    const btn = $("ros-fetch-stage"); if (btn) { btn.disabled = true; btn.textContent = "…يُجلب من المركز"; }
    try {
      const list = await App.centerCmd.studentsForStage(st);
      const r = mergeFromCenter(list, st);
      store.save(); filter.q = ""; render();
      ui.toast("«" + st + "»: " + ui.fmt(list.length) + " طالباً من المركز — أُضيف " + ui.fmt(r.added) + " وحُدّث " + ui.fmt(r.updated) + " وعُيّنت مرحلتهم لـ " + ui.fmt(r.assigned));
    } catch (e) { ui.toast("تعذّر الجلب: " + (e.message || e)); render(); }
  }
  function lockUI() {
    const ed = canEdit();
    ["ros-add", "ros-add-col", "ros-cols", "ros-clear"].forEach((id) => { const b = $(id); if (b) b.hidden = !ed; });
    document.querySelectorAll("#view-roster [data-ros-import]").forEach((b) => { b.hidden = !ed; });
    document.querySelectorAll("#ros-body input, #ros-body select").forEach((el) => { el.disabled = !ed; });
    document.querySelectorAll("#ros-body [data-del]").forEach((b) => { b.hidden = !ed; });
    ["ros-intro", "ros-closing"].forEach((id) => { const e = $(id); if (e) e.disabled = !ed; });
    const sub = $("ros-sub"); if (sub && !ed && sub.textContent.indexOf("عرض فقط") < 0) sub.textContent += " · عرض فقط (التعديل لرشا ومدير النظام)";
  }
  function checkColumns() { return meta().columns.filter((c) => c.type === "select"); }
  function facetColumns() {
    // أعمدة نصية قليلة القيم تصلح للتصفية (المسار، المجموعة…)
    return meta().columns.filter((c) => {
      if (c.type === "select") return false;
      const vals = new Set(rows().map((r) => String(r.values[c.key] || "").trim()).filter(Boolean));
      return c.type !== "stage" && c !== trackCol() && vals.size > 1 && vals.size <= 30;   // المرحلة والمسار لهما مرشّحان خاصان
    });
  }

  function filtered() {
    const q = filter.q.trim();
    const list = rows().filter((r) => {
      if (q && !Object.values(r.values).some((v) => String(v).includes(q))) return false;
      for (const [key, val] of Object.entries(filter.col)) {
        if (!val) continue;
        const col = meta().columns.find((c) => c.key === key);
        if (!col) continue;
        if (col.type === "select") {
          if (cellValue(r.values[key], col) !== val) return false;
        } else if (String(r.values[key] || "") !== val) return false;
      }
      if (filter.stage) { const v = String(r.values[STAGE_KEY] || "").trim(); if (filter.stage === "__none" ? v !== "" : v !== filter.stage) return false; }
      if (filter.track) { const tc = trackCol(); if (tc && String(r.values[tc.key] || "").trim() !== filter.track) return false; }
      if (filter.only === "new" && !r.isNew) return false;
      if (filter.only === "incomplete" && checkColumns().every((c) => isDone(r, c))) return false;
      return true;
    });
    return sortRows(list);
  }

  /* إن ضاع تعريف الأعمدة (مزامنة قديمة أو جهاز آخر) تُعاد بناؤه من مفاتيح البيانات نفسها */
  function recoverColumns() {
    const m = meta();
    if (m.columns.length || !rows().length) return false;
    const keys = [];
    rows().forEach((r) => Object.keys(r.values || {}).forEach((k) => { if (!keys.includes(k)) keys.push(k); }));
    if (!keys.length) return false;
    m.columns = keys.map((k) => {
      const label = k.replace(/_/g, " ").trim();
      const values = rows().map((r) => r.values[k]);
      return Object.assign({ key: k, label }, columnMeta(label, values));
    });
    if (!m.keyColumn || !keys.includes(m.keyColumn)) {
      const idCol = m.columns.find((c) => /هوية|هويه|id/i.test(c.label));
      m.keyColumn = idCol ? idCol.key : m.columns[0].key;
    }
    store.save();
    ui.toast(`استُرجع تعريف ${ui.fmt(m.columns.length)} عمود من بيانات القائمة`);
    return true;
  }

  /* ترقية القوائم القديمة: أعمدة الصح/الخطأ أو التي قيمها «تم / لم يتم» تصبح قوائم اختيار */
  function migrate() {
    const m = meta();
    let changed = false;
    m.columns.forEach((c) => {
      if (c.type === "select") {
        if (!c.options || !c.options.length) { c.options = [DONE, NOT_DONE]; c.doneValue = c.doneValue || DONE; changed = true; }
        return;
      }
      const vals = rows().map((r) => r.values[c.key]);
      const boolish = vals.length && vals.every((v) => v === true || v === false || isBoolWord(v));
      if (c.type === "check" || boolish) {
        c.type = "select";
        c.options = [DONE, NOT_DONE];
        c.doneValue = DONE;
        rows().forEach((r) => { r.values[c.key] = cellValue(r.values[c.key], c); });
        changed = true;
      }
    });
    if (changed) store.save();
  }

  /* ===== العرض ===== */
  function render() { renderInner(); lockUI(); }
  function renderInner() {
    recoverColumns();
    migrate();
    ensureStageCol();
    const m = meta();
    const has = rows().length > 0;
    $("ros-empty").hidden = has;
    $("ros-main").hidden = !has;
    if (!has) return;

    $("ros-title").textContent = m.name || "قائمة المستفيدين";
    if (document.activeElement !== $("ros-intro")) $("ros-intro").value = m.intro || "";
    if (document.activeElement !== $("ros-closing")) $("ros-closing").value = m.closing || "";
    $("ros-sub").textContent = `${ui.fmt(rows().length)} سجل · ${ui.fmt(m.columns.length)} عمود`
      + (m.lastImport ? ` · آخر رفع: ${ui.formatDate(String(m.lastImport.at).slice(0, 10))} (${ui.fmt(m.lastImport.added)} جديد)` : "");

    // شريط التصفية
    const facets = facetColumns();
    $("ros-filters").innerHTML = `
      <div class="reg-search-box"><input type="text" id="ros-search" placeholder="بحث بالاسم أو الهوية أو الجوال" value="${esc(filter.q)}"></div>
      ${(() => { const h = stageFilterHtml(); const tc0 = trackCol(); if (filter.track && tc0 && !scopeRows(false).some((r) => String(r.values[tc0.key] || "").trim() === filter.track)) filter.track = ""; return h; })()}
      ${facets.map((c) => {
        const vals = [...new Set(scopeRows(/مجموعه/.test(normLabel(c.label))).map((r) => String(r.values[c.key] || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
        if (filter.col[c.key] && !vals.includes(filter.col[c.key])) filter.col[c.key] = "";
        return `<select data-facet="${esc(c.key)}"><option value="">${esc(c.label)}: الكل</option>${vals.map((v) => `<option ${filter.col[c.key] === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`;
      }).join("")}
      ${checkColumns().map((c) => `<select data-facet="${esc(c.key)}">
          <option value="">${esc(c.label)}: الكل</option>
          ${(c.options || []).map((o) => `<option ${filter.col[c.key] === o ? "selected" : ""}>${esc(o)}</option>`).join("")}
        </select>`).join("")}
      <select id="ros-sort" title="ترتيب العرض">${SORTS.map((s) => `<option value="${s.id}" ${sortMode === s.id ? "selected" : ""}>ترتيب: ${s.label}</option>`).join("")}</select>
      <select id="ros-only">
        <option value="">كل السجلات</option>
        <option value="incomplete" ${filter.only === "incomplete" ? "selected" : ""}>الناقص فقط</option>
        <option value="new" ${filter.only === "new" ? "selected" : ""}>المضاف في آخر رفع</option>
      </select>`;

    // مؤشرات التعليم
    const list = filtered();
    // بطاقة مؤشر لكل خانة تعليم: أيقونة حالتها، ومقياس إنجاز، ونسبة ملوّنة
    $("ros-stats").innerHTML = checkColumns().map((c) => {
      const done = rows().filter((r) => isDone(r, c)).length;
      const left = rows().length - done;
      const pctAll = rows().length ? Math.round((done / rows().length) * 100) : 0;
      const tone = pctAll >= 100 ? "is-ok" : pctAll >= 80 ? "" : "is-warn";
      const mark = pctAll >= 100 ? "task_alt" : pctAll >= 80 ? "pending_actions" : "priority_high";
      return `<div class="stat">
        <div class="stat-row">
          <div>
            <div class="label">${esc(c.label)}</div>
            <div class="value">${ui.fmt(done)} <span class="stat-of">/ ${ui.fmt(rows().length)}</span></div>
          </div>
          <span class="stat-mark ${tone} material-symbols-outlined">${mark}</span>
        </div>
        <div class="stat-meter ${tone}"><i style="width:${pctAll}%"></i></div>
        <div class="stat-foot">
          <span>المتبقي ${ui.fmt(left)}</span>
          <span class="stat-pct ${tone}">${ui.fmt(pctAll)}%</span>
        </div>
      </div>`;
    }).join("") || `<div class="stat">
      <div class="stat-row">
        <div><div class="label">السجلات</div><div class="value">${ui.fmt(rows().length)}</div></div>
        <span class="stat-mark material-symbols-outlined">groups_3</span>
      </div>
      <div class="stat-foot"><span>لا توجد خانات تعليم</span></div>
    </div>`;

    $("ros-count").textContent = list.length === rows().length ? `${ui.fmt(list.length)} سجل` : `${ui.fmt(list.length)} من ${ui.fmt(rows().length)}`;

    $("ros-head").innerHTML = `<tr><th>#</th>${m.columns.map((c) => `<th>${esc(c.label)}</th>`).join("")}<th></th></tr>`;
    $("ros-body").innerHTML = list.length ? list.map((r, i) => `<tr data-id="${r.id}" class="${r.isNew ? "ros-new" : ""}">
        <td class="nowrap">${ui.fmt(i + 1)}</td>
        ${m.columns.map((c) => {
          if (c.type === "stage") { const v = String(r.values[c.key] || ""); return `<td><select data-k="${esc(c.key)}" class="ros-sel">${[...new Set(["", ...stagesOf(), v])].map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></td>`; }
          if (c.type !== "select") return `<td${/^اسم/.test(normLabel(c.label)) ? ' class="ros-nm"' : ""}><input type="text" data-k="${esc(c.key)}" value="${esc(r.values[c.key] || "")}"></td>`;
          const v = cellValue(r.values[c.key], c);
          // خياران فقط (تم / لم يتم): مربع تعليم كما في Excel. أكثر من خيارين: قائمة منسدلة
          if (isYesNo(c)) return `<td class="ros-check"><input type="checkbox" data-k="${esc(c.key)}" ${v === (c.doneValue || DONE) ? "checked" : ""} aria-label="${esc(c.label)}" title="${esc(c.label)}"></td>`;
          const opts = [...new Set([...(c.options || []), v].filter(Boolean))];
          return `<td><select data-k="${esc(c.key)}" class="ros-sel ${v === (c.doneValue || DONE) ? "done" : v ? "not" : ""}" aria-label="${esc(c.label)}">
            <option value=""></option>
            ${opts.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}
          </select></td>`;
        }).join("")}
        <td class="reg-actions nowrap">
          <button class="act-btn edit" data-notes title="ملاحظات المتابعة"><span class="material-symbols-outlined btn-ico">edit_note</span>${(r.notes || []).length ? ` ${ui.fmt(r.notes.length)}` : ""}</button>
          ${!App.profile.can || App.profile.can("delete") ? `<button class="act-btn del" data-del title="حذف السجل"><span class="material-symbols-outlined btn-ico">delete</span></button>` : ""}
        </td>
      </tr>`).join("")
      : `<tr><td colspan="${m.columns.length + 2}" class="empty">لا توجد سجلات مطابقة.</td></tr>`;
  }

  /* ===== إدارة أعمدة النظام ===== */
  function renderColumns() {
    const m = meta();
    $("ros-cols-list").innerHTML = m.columns.map((c, i) => `<li data-key="${esc(c.key)}">
        <input type="text" data-col-label value="${esc(c.label)}" aria-label="اسم العمود">
        <select data-col-type>
          <option value="text" ${c.type === "text" ? "selected" : ""}>حقل كتابة</option>
          <option value="select" ${c.type === "select" ? "selected" : ""}>قائمة اختيار</option>
        </select>
        ${c.type === "select" ? `<input type="text" data-col-options value="${esc((c.options || []).join("، "))}" title="الخيارات مفصولة بفاصلة" placeholder="تم، لم يتم">
          <select data-col-done title="القيمة التي تعني الإنجاز">${(c.options || []).map((o) => `<option ${o === (c.doneValue || DONE) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>` : ""}
        ${c.key === m.keyColumn ? `<span class="reg-kind">عمود المطابقة</span>` : `<button type="button" class="conv-link" data-col-key title="اجعله عمود المطابقة"><span class="material-symbols-outlined btn-ico">key</span></button>`}
        <button type="button" class="conv-link" data-col-up ${i === 0 ? "disabled" : ""} title="تحريك لأعلى"><span class="material-symbols-outlined btn-ico">arrow_drop_up</span></button>
        <button type="button" class="conv-link danger" data-col-del title="حذف العمود من النظام"><span class="material-symbols-outlined btn-ico">close</span></button>
      </li>`).join("") || `<li class="conv-hint">لا توجد أعمدة بعد.</li>`;
  }

  function onColumnsClick(e) {
    if (roOnly()) return;
    const li = e.target.closest("li[data-key]");
    if (!li) return;
    const m = meta();
    const key = li.dataset.key;
    const idx = m.columns.findIndex((c) => c.key === key);
    if (e.target.closest("[data-col-del]")) {
      const col = m.columns[idx];
      if (!confirm(`حذف العمود «${col.label}» وكل قيمه من ${ui.fmt(rows().length)} سجل؟`)) return;
      m.columns.splice(idx, 1);
      rows().forEach((r) => { delete r.values[key]; });
      if (m.keyColumn === key) m.keyColumn = m.columns.length ? m.columns[0].key : "";
    } else if (e.target.closest("[data-col-up]")) {
      m.columns.splice(idx - 1, 0, m.columns.splice(idx, 1)[0]);
    } else if (e.target.closest("[data-col-key]")) {
      m.keyColumn = key;
    } else return;
    store.save();
    renderColumns();
    render();
  }

  function onColumnsEdit(e) {
    if (roOnly()) return;
    const li = e.target.closest("li[data-key]");
    if (!li) return;
    const col = meta().columns.find((c) => c.key === li.dataset.key);
    if (!col) return;
    if (e.target.hasAttribute("data-col-label")) col.label = e.target.value;
    if (e.target.hasAttribute("data-col-type")) {
      col.type = e.target.value;
      if (col.type === "select") {
        col.options = col.options && col.options.length ? col.options : [DONE, NOT_DONE];
        col.doneValue = col.doneValue || col.options[0];
      }
      rows().forEach((r) => { r.values[col.key] = cellValue(r.values[col.key], col); });
      renderColumns();
    }
    if (e.target.hasAttribute("data-col-options")) {
      col.options = e.target.value.split(/[،,]/).map((o) => o.trim()).filter(Boolean);
      if (!col.options.includes(col.doneValue)) col.doneValue = col.options[0] || DONE;
    }
    if (e.target.hasAttribute("data-col-done")) col.doneValue = e.target.value;
    autoSave();
    render();
  }

  /* ===== ملاحظات المتابعة: عدة ملاحظات لكل شخص، لكل واحدة تاريخ وكاتب ===== */
  let notesId = null;

  const notesOf = (rec) => (rec.notes = rec.notes || []);
  const nameOf = (rec) => {
    const col = meta().columns.find((c) => /اسم/.test(c.label)) || meta().columns[0];
    return col ? rec.values[col.key] || "" : "";
  };

  function openNotes(rec) {
    notesId = rec.id;
    $("ros-notes-title").textContent = `📝 ملاحظات: ${nameOf(rec)}`;
    $("ros-note-text").value = "";
    renderNotes();
    $("ros-notes-modal").classList.add("open");
    setTimeout(() => $("ros-note-text").focus(), 50);
  }
  const closeNotes = () => { $("ros-notes-modal").classList.remove("open"); notesId = null; };

  function renderNotes() {
    const rec = rows().find((r) => r.id === notesId);
    if (!rec) return;
    const list = notesOf(rec).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
    $("ros-notes-list").innerHTML = list.length ? list.map((n) => `<li>
        <span class="act-when">${esc(ui.formatDate(String(n.at).slice(0, 10)))}${n.by ? ` · ${esc(n.by)}` : ""}</span>
        <span>${esc(n.text)}</span>
        <button type="button" class="conv-link danger" data-note-del="${esc(n.id)}" title="حذف الملاحظة"><span class="material-symbols-outlined btn-ico">close</span></button>
      </li>`).join("") : `<li class="conv-hint">لا توجد ملاحظات بعد.</li>`;
  }

  function addNote() {
    if (roOnly()) return;
    const rec = rows().find((r) => r.id === notesId);
    const text = $("ros-note-text").value.trim();
    if (!rec || !text) { $("ros-note-text").focus(); return; }
    notesOf(rec).push({ id: store.uid(), text, at: new Date().toISOString(), by: App.profile ? App.profile.name() : "" });
    rec.updatedAt = new Date().toISOString();
    store.save();
    $("ros-note-text").value = "";
    renderNotes();
    render();
    ui.toast("أُضيفت الملاحظة");
  }

  /* ===== الإضافة اليدوية ===== */
  function addRecord() {
    if (roOnly()) return;
    const m = meta();
    const rec = { id: store.uid(), values: {}, addedAt: new Date().toISOString(), source: "إضافة يدوية", isNew: true };
    m.columns.forEach((c) => { rec.values[c.key] = c.type === "select" ? (c.options || []).find((o) => o !== (c.doneValue || DONE)) || "" : ""; });
    rows().unshift(rec);
    store.save();
    filter.q = "";
    filter.only = "";
    render();
    // التركيز على أول خانة كتابة في السطر الجديد
    const tr = document.querySelector(`#ros-body tr[data-id="${rec.id}"]`);
    const first = tr && tr.querySelector('input[type="text"]');
    if (first) { first.focus(); tr.scrollIntoView({ block: "center" }); }
    ui.toast("أُضيف سجل جديد — اكتب بياناته");
  }

  function addColumn() {
    if (roOnly()) return;
    const label = prompt("اسم العمود الجديد (مثال: تعهد استلام الأدوات)");
    if (!label || !label.trim()) return;
    const isSelect = confirm("هل هذا العمود قائمة اختيار (تم / لم يتم)؟\nموافق = قائمة اختيار، إلغاء = حقل كتابة");
    const m = meta();
    const key = slug(label, m.columns.map((c) => c.key));
    m.columns.push(isSelect ? { key, label: label.trim(), type: "select", options: [DONE, NOT_DONE], doneValue: DONE } : { key, label: label.trim(), type: "text" });
    rows().forEach((r) => { r.values[key] = isSelect ? NOT_DONE : ""; });
    store.save();
    render();
    ui.toast(`أُضيف عمود «${label.trim()}»`);
  }

  /* ===== الحفظ التلقائي ===== */
  let saveTimer = null;
  const autoSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { store.save(); $("ros-saved").textContent = "✓ حُفظ"; setTimeout(() => { $("ros-saved").textContent = ""; }, 1500); }, 400); };

  function onEdit(e) {
    const tr = e.target.closest("tr[data-id]");
    const key = e.target.dataset.k;
    if (!tr || !key) return;
    const rec = rows().find((r) => r.id === tr.dataset.id);
    if (!rec) return;
    const col = meta().columns.find((c) => c.key === key);
    if (e.target.type === "checkbox") {
      rec.values[key] = e.target.checked ? (col.doneValue || DONE) : otherValue(col);
    } else {
      rec.values[key] = e.target.value;
      if (e.target.tagName === "SELECT" && col.type !== "stage") e.target.className = `ros-sel ${e.target.value === (col.doneValue || DONE) ? "done" : e.target.value ? "not" : ""}`;
    }
    rec.updatedAt = new Date().toISOString();
    // وقت تعديل هذه الخانة وحدها: الخادم يدمج الخانات فلا تمسح نسخةُ جهاز آخر ما عُدّل هنا
    rec.valuesAt = Object.assign({}, rec.valuesAt, { [key]: rec.updatedAt });
    rec.updatedBy = App.profile ? App.profile.name() : "";
    autoSave();
    if (e.target.tagName === "SELECT" || e.target.type === "checkbox") {
      // تحديث المؤشرات فقط، دون إعادة بناء الجدول أثناء الكتابة
      const m = meta();
      $("ros-stats").innerHTML = m.columns.filter((c) => c.type === "select").map((c) => {
        const done = rows().filter((r) => isDone(r, c)).length;
        return `<div class="stat"><div class="label">${esc(c.label)}</div><div class="value">${ui.fmt(done)} / ${ui.fmt(rows().length)}</div>
          <div class="sub">${ui.fmt(rows().length ? Math.round((done / rows().length) * 100) : 0)}% · المتبقي ${ui.fmt(rows().length - done)}</div></div>`;
      }).join("");
    }
  }

  /* ===== التصدير ===== */
  async function exportExcel() {
    if (typeof ExcelJS === "undefined") { ui.toast("تعذّر تحميل مكتبة Excel"); return; }
    const m = meta();
    const wb = new ExcelJS.Workbook();
    const sh = wb.addWorksheet(m.name ? m.name.slice(0, 28) : "القائمة", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    sh.columns = m.columns.map((c) => ({ header: c.label, key: c.key, width: c.type === "check" ? 14 : 24 }))
      .concat([{ header: "ملاحظات المتابعة", key: "__notes", width: 40 }]);
    filtered().forEach((r) => {
      const row = {};
      m.columns.forEach((c) => { row[c.key] = c.type === "select" ? cellValue(r.values[c.key], c) : r.values[c.key] || ""; });
      row.__notes = (r.notes || []).map((n) => `${ui.formatDate(String(n.at).slice(0, 10))}: ${n.text}`).join(" | ");
      sh.addRow(row);
    });
    sh.getRow(1).font = { bold: true };
    sh.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDFF4F4" } };
    ui.download(`${m.name || "قائمة المستفيدين"} - ${ui.todayISO()}.xlsx`, new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  /* تقرير النواقص: صف لكل طالب فيه كل ما لم يُعلَّم له، مقسّماً حسب المسار، وفق التصفية الظاهرة */
  function missingBlocks() {
    const m = meta();
    const list = filtered();
    const yesNo = checkColumns().filter(isYesNo);
    const nameCol = m.columns.find((c) => /اسم/.test(c.label)) || m.columns[0];
    const tc = trackCol();
    const lacking = list.map((r) => ({ r, miss: yesNo.filter((c) => !isDone(r, c)) })).filter((x) => x.miss.length);
    const scope = [filter.stage && filter.stage !== "__none" ? filter.stage : "", filter.track].filter(Boolean).join(" — ");
    const out = [
      { kind: "title", text: "بسم الله الرحمن الرحيم" },
      { kind: "meta", text: `التاريخ: ${ui.formatDate(ui.todayISO())}`, sizePt: 12 },
      { kind: "para", text: "" },
      { kind: "title", text: `تقرير النواقص${scope ? " — " + scope : ""}` },
      { kind: "para", text: `عدد الطلبة: ${ui.fmt(list.length)} — لديهم نواقص: ${ui.fmt(lacking.length)} — مكتملون: ${ui.fmt(list.length - lacking.length)}` },
    ];
    if (!lacking.length) {
      out.push({ kind: "para", text: "لا توجد نواقص: كل البنود معلَّمة." });
    } else {
      out.push({ kind: "bold", text: "أولاً: عدد النواقص في كل بند" }, {
        kind: "table",
        headers: ["البند", "لم يُعلَّم"],
        widths: [0.75, 0.25],
        align: [null, "center"],
        rows: yesNo.map((c) => [c.label, ui.fmt(lacking.filter((x) => x.miss.includes(c)).length)]),
      });
      const groups = new Map();
      lacking.forEach((x) => {
        const t = tc ? String(x.r.values[tc.key] || "").trim() || "بلا مسار" : "";
        if (!groups.has(t)) groups.set(t, []);
        groups.get(t).push(x);
      });
      groups.forEach((items, t) => {
        out.push({ kind: "para", text: "" }, { kind: "bold", text: `${t || "أسماء من لديهم نواقص"} (${ui.fmt(items.length)})` }, {
          kind: "table",
          headers: ["م", nameCol.label, "النواقص", "العدد"],
          widths: [0.07, 0.35, 0.48, 0.1],
          align: ["center", null, null, "center"],
          rows: items.map((x, i) => [String(i + 1), String(x.r.values[nameCol.key] || ""), x.miss.map((c) => c.label).join("، "), ui.fmt(x.miss.length)]),
        });
      });
    }
    out.push({ kind: "para", text: "" }, { kind: "signature", lines: [store.get().signerTitle, store.get().signer].filter(Boolean) });
    return out;
  }

  /* تقرير على الترويسة: نسب التعليم ثم أسماء الناقصين */
  function reportBlocks() {
    const m = meta();
    const list = filtered();
    const checks = checkColumns();
    const intro = lines($("ros-intro").value);
    const closing = lines($("ros-closing").value);
    const out = [
      { kind: "title", text: "بسم الله الرحمن الرحيم" },
      { kind: "meta", text: `التاريخ: ${ui.formatDate(ui.todayISO())}`, sizePt: 12 },
      { kind: "para", text: "" },
      { kind: "title", text: `تقرير ${m.name || "قائمة المستفيدين"}` },
      { kind: "para", text: "" },
    ];
    if (intro.length) {
      intro.forEach((t) => out.push({ kind: "para", text: t }));
      out.push({ kind: "para", text: "" });
    }
    if (checks.length) {
      out.push({ kind: "bold", text: "أولاً: ملخص الإنجاز" });
      out.push({
        kind: "table",
        headers: ["البند", "تم", "لم يتم", "النسبة"],
        widths: [0.46, 0.18, 0.18, 0.18],
        align: [null, "center", "center", "center"],
        rows: checks.map((c) => {
          const done = list.filter((r) => isDone(r, c)).length;
          return [c.label, ui.fmt(done), ui.fmt(list.length - done), `${ui.fmt(list.length ? Math.round((done / list.length) * 100) : 0)}%`];
        }),
      });
    }
    const nameCol = m.columns.find((c) => /اسم/.test(c.label)) || m.columns[0];
    checks.forEach((c) => {
      const missing = list.filter((r) => !isDone(r, c));
      if (!missing.length) return;
      out.push({ kind: "para", text: "" }, { kind: "bold", text: `الذين لم يُنجزوا: ${c.label} (${ui.fmt(missing.length)})` });
      out.push({
        kind: "table",
        headers: ["م", nameCol.label, ...m.columns.filter((x) => x.type !== "select" && x !== nameCol).slice(0, 3).map((x) => x.label)],
        widths: null,
        rows: missing.map((r, i) => [String(i + 1), r.values[nameCol.key] || "", ...m.columns.filter((x) => x.type !== "select" && x !== nameCol).slice(0, 3).map((x) => String(r.values[x.key] || ""))]),
      });
    });
    const withNotes = list.filter((r) => (r.notes || []).length);
    if ($("ros-notes-in-report").checked && withNotes.length) {
      out.push({ kind: "para", text: "" }, { kind: "bold", text: `ملاحظات المتابعة (${ui.fmt(withNotes.length)})` });
      out.push({
        kind: "table",
        headers: ["م", nameCol.label, "الملاحظة", "التاريخ"],
        widths: [0.07, 0.3, 0.45, 0.18],
        align: ["center", null, null, "center"],
        rows: withNotes.flatMap((r, i) => (r.notes || []).map((n, j) => [j ? "" : String(i + 1), j ? "" : r.values[nameCol.key] || "", n.text, ui.formatDate(String(n.at).slice(0, 10))])),
      });
    }
    if (closing.length) {
      out.push({ kind: "para", text: "" }, { kind: "bold", text: "التوصيات" });
      closing.forEach((t) => out.push({ kind: "para", text: t }));
    }
    out.push({ kind: "para", text: "" }, { kind: "signature", lines: [store.get().signerTitle, store.get().signer].filter(Boolean) });
    return out;
  }

  function init() {
    $("ros-file").addEventListener("change", (e) => { pickFile(e.target.files[0]); e.target.value = ""; });
    document.querySelectorAll("[data-ros-import]").forEach((b) => b.addEventListener("click", () => $("ros-file").click()));
    $("ros-import-apply").addEventListener("click", applyImport);
    $("ros-import-cancel").addEventListener("click", closeImport);
    $("ros-import-modal").addEventListener("click", (e) => { if (e.target.id === "ros-import-modal") closeImport(); });
    $("ros-body").addEventListener("input", onEdit);
    $("ros-body").addEventListener("change", onEdit);
    $("ros-body").addEventListener("click", (e) => {
      const tr0 = e.target.closest("tr[data-id]");
      if (e.target.closest("[data-notes]")) { openNotes(rows().find((r) => r.id === tr0.dataset.id)); return; }
      if (!e.target.closest("[data-del]")) return;
      if (roOnly()) return;
      const tr = e.target.closest("tr[data-id]");
      const rec = rows().find((r) => r.id === tr.dataset.id);
      const m = meta();
      const nameCol = m.columns.find((c) => /اسم/.test(c.label)) || m.columns[0];
      if (!confirm(`حذف السجل «${rec.values[nameCol.key] || ""}»؟`)) return;
      store.get().roster = rows().filter((r) => r.id !== rec.id);
      store.save();
      render();
    });
    $("ros-filters").addEventListener("input", (e) => {
      // إعادة البناء تُنشئ المربع من جديد، فيعود المؤشر إلى أوله ويُدرج الحرف التالي قبل ما كُتب:
      // يُعاد المؤشر إلى موضعه بعد الرسم
      if (e.target.id === "ros-search") {
        const at = e.target.selectionStart;
        filter.q = e.target.value;
        render();
        const box = $("ros-search");
        box.focus();
        try { box.setSelectionRange(at, at); } catch (err) { /* بعض المتصفحات تمنعه على أنواع أخرى */ }
      }
    });
    $("ros-filters").addEventListener("click", (e) => {
      if (e.target.id === "ros-fetch-stage") { fetchStage(); return; }
      if (e.target.id !== "ros-add-stage") return;
      if (roOnly()) return;
      const n = (prompt("اسم المرحلة الجديدة (مثال: المرحلة الرابعة)") || "").trim(); if (!n) return;
      const cur = stagesOf().slice(); if (!cur.includes(n)) { cur.push(n); meta().stages = cur; store.save(); }
      render();
    });
    $("ros-filters").addEventListener("change", (e) => {
      if (e.target.dataset.facet) filter.col[e.target.dataset.facet] = e.target.value;
      if (e.target.id === "ros-only") filter.only = e.target.value;
      if (e.target.id === "ros-stage") filter.stage = e.target.value;
      if (e.target.id === "ros-track") filter.track = e.target.value;
      if (e.target.id === "ros-bulk-stage" && e.target.value) {   // تعيين مرحلة لكل المعروض
        if (roOnly()) { e.target.value = ""; return; }
        const list = filtered(), st = e.target.value;
        if (list.length && confirm("تعيين «" + st + "» لـ " + ui.fmt(list.length) + " سجلاً معروضاً الآن؟")) {
          list.forEach((r) => { r.values[STAGE_KEY] = st; });
          const cur = stagesOf(); if (!cur.includes(st)) meta().stages = cur.concat(st);
          store.save(); ui.toast("عُيّنت " + st + " لـ " + ui.fmt(list.length) + " سجلاً");
        }
      }
      if (e.target.id === "ros-sort") {
        sortMode = e.target.value;
        try { localStorage.setItem(SORT_KEY, sortMode); } catch (err) { /* تخزين غير متاح */ }
      }
      render();
    });
    ["intro", "closing"].forEach((k) => $("ros-" + k).addEventListener("input", (e) => { meta()[k] = e.target.value; autoSave(); }));
    $("ros-add").addEventListener("click", addRecord);
    $("ros-add-col").addEventListener("click", addColumn);
    $("ros-cols").addEventListener("click", () => { renderColumns(); $("ros-cols-modal").classList.add("open"); });
    $("ros-cols-close").addEventListener("click", () => $("ros-cols-modal").classList.remove("open"));
    $("ros-cols-modal").addEventListener("click", (e) => { if (e.target.id === "ros-cols-modal") $("ros-cols-modal").classList.remove("open"); });
    $("ros-cols-list").addEventListener("click", onColumnsClick);
    $("ros-cols-list").addEventListener("input", onColumnsEdit);
    $("ros-cols-list").addEventListener("change", onColumnsEdit);
    $("ros-note-add").addEventListener("click", addNote);
    $("ros-notes-close").addEventListener("click", closeNotes);
    $("ros-notes-modal").addEventListener("click", (e) => { if (e.target.id === "ros-notes-modal") closeNotes(); });
    $("ros-notes-list").addEventListener("click", (e) => {
      const id = e.target.dataset.noteDel;
      if (!id) return;
      const rec = rows().find((r) => r.id === notesId);
      rec.notes = notesOf(rec).filter((n) => n.id !== id);
      store.save();
      renderNotes();
      render();
    });
    $("ros-sync").addEventListener("click", async () => {
      const btn = $("ros-sync");
      btn.disabled = true;
      const label = btn.textContent;
      btn.textContent = "…جارٍ المزامنة";
      await App.shared.sync(true);
      render();
      ui.toast(`تمت المزامنة — ${ui.fmt(rows().length)} سجل`);
      btn.textContent = label;
      btn.disabled = false;
    });
    // التصدير يمرّ على التدقيق أولاً: إن وُجدت ملاحظات تُعرض ويختار المستخدم المتابعة
    $("ros-export").addEventListener("click", () => (App.rosterAudit ? App.rosterAudit.beforeExport(exportExcel) : exportExcel()));
    $("ros-report").addEventListener("click", () => App.docRender.print(reportBlocks(), `تقرير ${meta().name || "المستفيدين"} - ${ui.todayISO()}`, false));
    $("ros-report-word").addEventListener("click", () => App.docRender.exportWord(reportBlocks(), `تقرير ${meta().name || "المستفيدين"} - ${ui.todayISO()}`));
    const missingName = () => `تقرير النواقص - ${ui.todayISO()}`;
    $("ros-missing").addEventListener("click", () => App.docRender.print(missingBlocks(), missingName(), false));
    $("ros-missing-word").addEventListener("click", () => App.docRender.exportWord(missingBlocks(), missingName()));
    $("ros-clear").addEventListener("click", () => {
      if (roOnly()) return;
      if (!confirm("حذف القائمة كاملة من الأداة؟ لا يمكن التراجع، وتُحذف عند بقية المستخدمين أيضاً.")) return;
      if (App.shared) App.shared.allowWipe("roster");
      store.get().roster = [];
      store.get().rosterMeta = { columns: [], keyColumn: "", name: "", importedAt: "", lastImport: null };
      store.save();
      render();
    });
  }

  /* إحصاء تعهدي التصوير وإخلاء المسؤولية لمرحلة واحدة (لتقرير الإنجاز اليومي): stage فارغة = أحدث مرحلة فيها طلبة */
  function signStats(stage) {
    const m = meta(), all = rows(), cols = m.columns.filter(isYesNo);
    const photo = cols.find((c) => /تصوير/.test(c.label)), liab = cols.find((c) => /[إا]خلاء/.test(c.label));
    if (!photo || !liab) return null;
    const present = [...new Set(all.map((r) => String(r.values[STAGE_KEY] || "").trim()).filter(Boolean))];
    const st = stage || STAGES_DEF.slice().reverse().find((x) => present.includes(x)) || present[present.length - 1] || "";
    const list = st ? all.filter((r) => String(r.values[STAGE_KEY] || "").trim() === st) : all;
    const p = list.filter((r) => isDone(r, photo)).length, l = list.filter((r) => isDone(r, liab)).length;
    return { stage: st, n: list.length, photo: p, liab: l, both: list.filter((r) => isDone(r, photo) && isDone(r, liab)).length };
  }
  App.roster = { init, render, _canEdit: canEdit, signStats, _stageCol: STAGE_KEY, _merge: mergeFromCenter };
})(window.App = window.App || {});
