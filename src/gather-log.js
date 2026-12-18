/* سجل عمليات الجلب من نظام المركز: متى جُلب كل شيء، وهل نجح، وسبب الفشل، وإعادة المحاولة بضغطة.
   يُحفظ على هذا الجهاز فقط، بلا أسماء ولا أرقام هويات. لا يبدأ أي قراءة من نفسه. */
(function (App) {
  "use strict";
  const KEY = "tamkeen-admin:gather-log", MAX = 120;
  const MODES = { trackcount: "أعداد الطلبة في المسارات", attday: "متغيّبو يوم واحد", impactday: "حضور المسارات ليوم التقرير", trackstat: "إحصائيات المسارات لفترة", prepledge: "الاستبيانات القبلية والتعهدات", attend: "الحضور والغياب", missing: "النواقص (استبيانات وتعهدات)", gaps: "البيانات الناقصة", impact: "قياس الأثر", grad: "جاهزية التخرج", groups: "المجموعات والمدربون", grpnow: "الموزعون على المجموعات", monthly: "التقرير الشهري الموحّد" };
  const read = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const write = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, MAX))); } catch (e) { /* ممتلئ */ } };
  function add(x) {
    write([Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now() }, x)].concat(read()));
    document.dispatchEvent(new CustomEvent("tamkeen:gather-log"));
  }
  /* سبب الفشل ← ما الذي تفعله */
  function advice(err) {
    const e = String(err || "");
    if (/حدّث إضافة|الإصدار/.test(e)) return "حدّث الإضافة من الرابط، ثم حدّث الصفحة (F5).";
    if (/لم تردّ الإضافة|أُعيد تحميل الإضافة|غير متصلة|غير مثبّتة/.test(e)) return "تأكد أن إضافة «وكيل تمكين» مفعّلة، ثم حدّث الصفحة (F5).";
    if (/سجّل دخولك|لم يبدأ التنفيذ/.test(e)) return "افتح نظام المركز وسجّل دخولك، ثم أعد المحاولة.";
    if (/بضغطة منك/.test(e)) return "مضى وقت طويل بعد ضغطتك. أعد المحاولة من هنا.";
    if (/أداة أخرى تعمل/.test(e)) return "انتظر انتهاء العملية الجارية، ثم أعد المحاولة.";
    if (/لا حضور/.test(e)) return "سجّل حضور اليوم في نظام المركز أولاً، ثم أعد المحاولة.";
    return "أعد المحاولة. إن تكرر الخطأ فأرسل نصه للدعم.";
  }
  /* اسم العملية بلا بيانات شخصية: ما فيه بحث باسم أو هوية يُكتب «بحث» */
  function nameOf(commands) {
    const c = (commands || [])[0] || {}, p = c.params || {};
    let t = c.type === "lookup" || p.q ? "بحث عن متدرب" : c.type === "attendance" ? "الحضور والغياب" : c.type === "page" || c.type === "list" ? String(c.label || "قراءة قائمة") : /edit|status|write|register|move|cancel/i.test(String(c.type)) ? "تعديل في نظام المركز" : "قراءة من نظام المركز";
    t = t.replace(/\d{7,}/g, "…").slice(0, 70);
    return t + (commands && commands.length > 1 ? " (+" + (commands.length - 1) + ")" : "");
  }

  let inside = 0;
  function wrapGather() {
    const cc = App.centerCmd; if (!cc || !cc.autoGather || cc.autoGather.logged) return;
    const real = cc.autoGather;
    const fn = async (mode, p) => {
      const t0 = Date.now(); inside++;
      const base = { mode, params: p || {}, what: (MODES[mode] || mode) + (p && p.from ? " — " + p.from + (p.to && p.to !== p.from ? " إلى " + p.to : "") : p && p.month ? " — " + p.month : "") };
      try {
        const r = await real(mode, p);
        const empty = mode === "impactday" && cc.impactDay && !cc.impactDay(p.from);
        add(Object.assign(base, { ok: !empty, ms: Date.now() - t0, err: empty ? "فُتحت الصفحة ولا حضور مسجّلاً فيها لهذا اليوم." : "" }));
        return r;
      } catch (e) { add(Object.assign(base, { ok: false, ms: Date.now() - t0, err: String((e && e.message) || e) })); throw e; }
      finally { inside--; }
    };
    fn.logged = true; cc.autoGather = fn;
  }
  function wrapRun() {
    const a = App.centerAgent; if (!a || !a.run || a.run.logged) return;
    const real = a.run;
    const fn = async (commands, hooks) => {
      if (inside) return real(commands, hooks);   // مسجَّلة ضمن عمليتها
      const t0 = Date.now(), what = nameOf(commands);
      try { const r = await real(commands, hooks); add({ what, ok: true, ms: Date.now() - t0, err: "" }); return r; }
      catch (e) { add({ what, ok: false, ms: Date.now() - t0, err: String((e && e.message) || e) }); throw e; }
    };
    fn.logged = true; a.run = fn;
  }
  wrapRun(); wrapGather();

  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const when = (ms) => new Intl.DateTimeFormat("ar-PS-u-nu-latn", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
  /* آخر حالة لكل نوع جلب؛ الفشل يُعدّ قائماً ما لم ينجح النوع نفسه بعده */
  function latest() { const seen = {}; read().forEach((x) => { const k = x.mode || x.what; if (!seen[k]) seen[k] = x; }); return Object.values(seen); }
  const failing = (since) => latest().filter((x) => !x.ok && x.at >= (since || 0));

  function html() {
    const l = read(), last = latest().filter((x) => x.mode);
    if (!l.length) return '<div class="card"><h3>سجل الجلب</h3><p>لا عمليات جلب مسجّلة على هذا الجهاز بعد. كل قراءة من نظام المركز ستظهر هنا بوقتها ونتيجتها.</p></div>';
    const btn = (x) => (x.mode && !x.ok ? '<button type="button" class="btn secondary small" data-gl="retry" data-id="' + x.id + '">↻ أعد المحاولة</button>' : "");
    const res = (x) => (x.ok ? "✓ نجح" : "✗ فشل");
    const T = App.trackStats, short = (ms) => new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
    const tiles = T && last.length ? T.section("gather-stats", "آخر حالة لكل نوع", "لكل نوع: عدد المحاولات المسجّلة على هذا الجهاز، وآخرها", last.map((x) => {
      const of = l.filter((y) => y.mode === x.mode), ok = of.filter((y) => y.ok).length;
      return T.tile({ title: MODES[x.mode] || x.what, a: x.ok ? "#166534" : "#b91c1c", b: x.ok ? "#14532d" : "#991b1b", n: of.length, unit: "محاولة", pct: (ok / of.length) * 100, boxes: [["نجحت", ok], ["فشلت", of.length - ok], ["آخر محاولة", short(x.at)], ["مدتها", Math.max(1, Math.round((x.ms || 0) / 1000)) + " ث"]], last: ["النتيجة", x.ok ? "✓ نجح" : "✗ فشل"], btn: x.ok ? "" : '<button type="button" class="ts-open" data-gl="retry" data-id="' + x.id + '">↻ أعد المحاولة</button>' });
    }), "نجح آخرها <b>" + last.filter((x) => x.ok).length + "</b> · فشل آخرها <b>" + last.filter((x) => !x.ok).length + "</b>") : "";
    return tiles + (last.length ? '<div class="card"><h3>تفاصيل آخر حالة</h3><div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="gl-last"><thead><tr><th>البيانات</th><th>آخر محاولة</th><th>النتيجة</th><th></th></tr></thead><tbody>'
      + last.map((x) => "<tr" + (x.ok ? "" : ' class="sa-warn"') + "><td>" + esc(x.what) + "</td><td>" + when(x.at) + "</td><td>" + res(x) + (x.err ? "<br><small>" + esc(x.err) + "<br><b>" + esc(advice(x.err)) + "</b></small>" : "") + "</td><td>" + btn(x) + "</td></tr>").join("") + "</tbody></table></div></div>" : "")
      + '<div class="card"><h3>كل العمليات</h3><p class="cc-note">آخر ' + l.length + " عملية على هذا الجهاز. لا يُحفظ هنا اسم متدرب ولا رقم هوية.</p>"
      + '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="gl-all"><thead><tr><th>الوقت</th><th>العملية</th><th>المدة</th><th>النتيجة</th></tr></thead><tbody>'
      + l.slice(0, 60).map((x) => "<tr" + (x.ok ? "" : ' class="sa-warn"') + "><td>" + when(x.at) + "</td><td>" + esc(x.what) + "</td><td>" + Math.max(1, Math.round((x.ms || 0) / 1000)) + " ث</td><td>" + res(x) + (x.err ? "<br><small>" + esc(x.err) + "</small>" : "") + "</td></tr>").join("")
      + '</tbody></table></div><button type="button" class="btn secondary small" data-gl="clear">امسح السجل</button></div>';
  }
  async function retry(id) {
    const x = read().find((y) => y.id === id); if (!x || !x.mode) return;
    /* حضور يوم التقرير: الإعادة تملأ التقرير نفسه لا القراءة وحدها */
    if (x.mode === "impactday" && App.admReports && App.admReports._core.ARCH()["PR-F01|" + x.params.from]) { location.hash = "admreports"; await new Promise((r) => setTimeout(r, 60)); return App.admTabs.fix("حضور المسارات", x.params.from); }
    App.ui.toast("يُعاد الجلب: " + x.what);
    try { await App.centerCmd.autoGather(x.mode, x.params); App.ui.toast("تم الجلب: " + x.what); } catch (e) { App.ui.toast("لم يكتمل الجلب: " + (e.message || e)); }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-gl]"); if (!b) return;
    if (b.dataset.gl === "retry") { b.disabled = true; retry(b.dataset.id); }
    else if (window.confirm("مسح سجل الجلب من هذا الجهاز؟")) { write([]); document.dispatchEvent(new CustomEvent("tamkeen:gather-log")); }
  });
  App.gatherLog = { html, read, add, latest, failing, advice, retry, _wrap: () => { wrapRun(); wrapGather(); }, _nameOf: nameOf };
})(window.App = window.App || {});
