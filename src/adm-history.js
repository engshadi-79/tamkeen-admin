/* استرجاع نسخة سابقة من تقرير (أو تقرير محذوف) من سجل التعديلات على الخادم: الخادم يحفظ الأرشيف قبل كل تعديل. */
(function () {
  const App = window.App = window.App || {};
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const core = () => App.admReports._core;
  const PAGE = 40, GAP = 10 * 60000;   // نسخ متتالية خلال عشر دقائق تُعدّ نسخة واحدة (أحدثها)
  const state = { key: "", versions: [], deleted: [], lastId: null, more: false, busy: false, note: "" };

  const nameOf = (id) => (App.admReports.TPLS.find((t) => t.id === id) || {}).t || id;
  const body = (e) => JSON.stringify([e.d.head, e.d.fields, e.d.tables, !!e.d.approved, (e.d.stat || {}).txt]);
  const when = (ms) => new Intl.DateTimeFormat("ar-PS-u-nu-latn", { weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
  function summary(e) {
    const f = Object.values(e.d.fields || {}).join(" "), t = Object.values(e.d.tables || {}).reduce((n, rows) => n + rows.filter((r) => r.slice(1).some((c) => String(c || "").trim())).length, 0);
    const s = (f || ((((e.d.tables || {}).t1 || [])[0] || [])[1] || "")).replace(/\s+/g, " ").trim();
    return t + " صف · " + (s.slice(0, 90) || "بلا نصوص") + (s.length > 90 ? "…" : "");
  }

  /* يضيف ما في دفعة من سجل التعديلات: نسخ المفتاح المطلوب، أو التقارير التي اختفت من الأرشيف */
  function absorb(revs) {
    const now = core().ARCH();
    revs.forEach((r) => {
      const old = (((r.before || {}).value) || {});
      if (state.key) {
        const e = old[state.key]; if (!e || !e.d) return;
        const cur = now[state.key];
        if (cur && body(cur) === body(e)) return;
        if (state.versions.some((v) => body(v.e) === body(e) || Math.abs((v.e.savedAt || 0) - (e.savedAt || 0)) < GAP)) return;
        state.versions.push({ e, who: r.who });
      } else {
        Object.keys(old).forEach((k) => { if (!now[k] && old[k] && old[k].d && !state.deleted.some((x) => x.key === k)) state.deleted.push({ key: k, e: old[k], who: r.who }); });
      }
    });
  }
  async function load() {
    if (state.busy) return;
    state.busy = true; state.note = ""; draw();
    try {
      const opts = { col: "settings", recId: "admArchive", limit: PAGE };
      if (state.lastId) opts.beforeId = state.lastId;
      const list = await App.cloud.history(opts);
      absorb(list.filter((r) => r.col === "settings" && r.rec_id === "admArchive"));
      state.more = list.length === PAGE;
      if (list.length) state.lastId = list[list.length - 1].id;
    } catch (e) { state.note = "تعذّر قراءة سجل التعديلات: " + (e.message || e) + " (يلزم تسجيل الدخول واتصال)"; state.more = false; }
    state.busy = false; draw();
  }
  function panel() {
    let el = $("ar-hist");
    if (!el) {
      const arc = $("ar-archive"); if (!arc) return null;
      el = document.createElement("div"); el.id = "ar-hist"; el.className = "card ar-arc-card no-print"; el.hidden = true;
      arc.parentNode.insertBefore(el, arc);
      el.addEventListener("click", onClick);
    }
    return el;
  }
  function draw() {
    const el = panel(); if (!el || el.hidden) return;
    const [id, date] = state.key.split("|");
    const rows = state.key ? state.versions.map((v, i) => ({ i, title: when(v.e.savedAt), v })) : state.deleted.map((v, i) => ({ i, title: nameOf(v.e.id) + " — " + v.e.date, v }));
    el.innerHTML = '<div class="ar-arc-head"><h3>↺ ' + (state.key ? "نسخ سابقة: " + esc(nameOf(id)) + " — " + esc(date) : "تقارير محذوفة") + '</h3><button type="button" class="conv-link" data-h="x">إغلاق ✕</button></div>'
      + (rows.length ? '<ul class="ar-pend">' + rows.map((r) => "<li><span><b>" + esc(r.title) + "</b> <small>" + (r.v.e.d.approved ? "✔ معتمد" : "✎ مسودة") + (r.v.who ? " · " + esc(r.v.who) : "") + "<br>" + esc(summary(r.v.e)) + '</small></span><button type="button" class="btn secondary small" data-h="restore" data-i="' + r.i + '">استرجع</button></li>').join("") + "</ul>"
        : '<p class="cc-note">' + (state.busy ? "يقرأ سجل التعديلات…" : state.note ? esc(state.note) : state.key ? "لا نسخة مختلفة في ما قُرئ من السجل." : "لا تقرير محذوفاً في ما قُرئ من السجل.") + "</p>")
      + (state.busy && rows.length ? '<p class="cc-note">يقرأ…</p>' : state.more ? '<button type="button" class="btn secondary small" data-h="more">ابحث أقدم</button>' : "");
  }
  function open(key) {
    const el = panel(); if (!el) return;
    Object.assign(state, { key: key || "", versions: [], deleted: [], lastId: null, more: false, busy: false, note: "" });
    el.hidden = false; draw(); el.scrollIntoView({ block: "start" });
    return load();
  }
  function restore(i) {
    const v = state.key ? state.versions[i] : state.deleted[i]; if (!v) return;
    const key = state.key || v.key, A = core().ARCH(), cur = A[key];
    if (cur && !window.confirm("يُستبدل التقرير الحالي بالنسخة المختارة. (الحالي يبقى في سجل التعديلات ويمكن استرجاعه). متابعة؟")) return;
    const at = Date.now(), d = JSON.parse(JSON.stringify(v.e.d)); d.applied = String(at); delete d._arch;
    A[key] = { id: v.e.id, date: v.e.date, savedAt: at, d };
    core().save();
    $("ar-hist").hidden = true;
    core().open(key);
    App.ui.toast("استُرجعت النسخة وفُتح التقرير");
  }
  function onClick(e) {
    const b = e.target.closest("[data-h]"); if (!b) return;
    if (b.dataset.h === "x") $("ar-hist").hidden = true;
    else if (b.dataset.h === "more") load();
    else restore(+b.dataset.i);
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-ar-hist]"); if (b) open(b.dataset.arHist); });
  App.admHistory = { open, _state: state };
})();
