/* صفحة «التقارير الإدارية» في ثلاثة تبويبات (اليوم، التحرير، الأرشيف)، وإصلاح تنبيهات الجاهزية بضغطة، ومعاينة تقريري اليوم معاً. */
(function () {
  const App = window.App = window.App || {};
  const $ = (id) => document.getElementById(id);
  const core = () => App.admReports._core;
  const TABS = [["today", "📝 اليوم"], ["edit", "✏️ التحرير"], ["archive", "🗂️ الأرشيف"]];
  const KEY = "tamkeen.artab";
  let tab = "today";
  try { tab = localStorage.getItem(KEY) || "today"; } catch (e) { /* */ }
  const view = () => $("view-admreports");
  const dayDate = () => { const x = $("ar-day-date"); return (x && x.value) || App.ui.todayISO(); };

  function build() {
    const v = view(); if (!v || $("ar-tabs-nav")) return;
    const nav = document.createElement("div"); nav.id = "ar-tabs-nav"; nav.className = "ar-viewtabs no-print"; nav.setAttribute("role", "tablist");
    nav.innerHTML = TABS.map(([k, t]) => '<button type="button" role="tab" data-artabgo="' + k + '">' + t + "</button>").join("");
    const head = v.querySelector(".page-head"); v.insertBefore(nav, head ? head.nextSibling : v.firstChild);
    v.classList.add("has-artabs");
  }
  function paint() {
    const v = view(); if (!v) return;
    v.dataset.artab = tab;
    v.querySelectorAll("[data-artabgo]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.artabgo === tab)));
  }
  function go(next) {
    build();
    if (TABS.some((t) => t[0] === next)) tab = next;
    try { localStorage.setItem(KEY, tab); } catch (e) { /* */ }
    paint();
    if (tab === "today") {
      const day = $("ar-day"); if (!day || day.hidden) App.admDay.toggle();
      App.admReports.lateCard("view-admreports");
    }
    if (tab === "archive" && App.admInsight) App.admInsight.mount();
    if (tab === "edit") core().preview();   // المعاينة تُقاس وهي ظاهرة
  }

  /* ===== معاينة التقريرين معاً ===== */
  function compare(dt, kind) {
    kind = App.admDay.PAIRS[kind] ? kind : "day";
    const keys = App.admDay.PAIRS[kind].map((id) => id + "|" + dt).filter((k) => core().ARCH()[k]);
    if (!keys.length) return App.ui.toast(kind === "day" ? "لا تقرير بتاريخ " + dt + " بعد: اكتب يومك أولاً" : "لم يُنشأ التقريران لهذه الفترة بعد");
    let el = $("ar-both");
    if (!el) {
      el = document.createElement("div"); el.id = "ar-both"; el.className = "ar-both no-print"; document.body.appendChild(el);
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-both]"); if (!b) return;
        if (b.dataset.both === "close") { el.hidden = true; return; }
        if (b.dataset.both === "edit") { el.hidden = true; core().open(b.dataset.k); return go("edit"); }
        if (b.dataset.both === "review") { el.hidden = true; return App.admQuality.openReview(el.dataset.kind, el.dataset.date); }
        if (b.dataset.both === "zip") return App.admDay.zipPair(el.dataset.kind, el.dataset.date);
        if (core().approveMany(el.dataset.keys.split(","))) { el.hidden = true; App.ui.toast("اعتُمد التقريران"); if (!$("ar-day").hidden) { if (el.dataset.kind === "day") App.admDay._load(el.dataset.date); else App.admDay.refresh(); } }
      });
    }
    el.dataset.keys = keys.join(","); el.dataset.date = dt; el.dataset.kind = kind; el.hidden = false;
    const all = keys.every((k) => core().isApproved(core().ARCH()[k].d));
    el.innerHTML = '<div class="ar-both-box"><div class="ar-both-bar"><b>معاينة تقريري ' + ({ day: "", week: "أسبوع ", month: "شهر " })[kind] + App.ui.esc(kind === "month" ? dt.slice(0, 7) : dt) + "</b><span>" + (all ? '<span class="pill ok">✔ معتمدان</span>' : '<button type="button" class="btn navy" data-both="approve">✔ اعتمد ' + (keys.length > 1 ? "الاثنين" : "التقرير") + "</button>")
      + ' <button type="button" class="btn secondary" data-both="zip">⬇️ حمّل الملفين (ZIP)</button> <button type="button" class="btn secondary" data-both="review">🔍 مراجعة أخيرة</button> <button type="button" class="btn secondary" data-both="close">إغلاق</button></span></div><div class="ar-both-cols">'
      + keys.map((k) => '<div><div class="ar-both-h"><span>' + (k.indexOf("AR-") === 0 ? "الإداري" : "الإنجاز") + '</span><button type="button" class="conv-link" data-both="edit" data-k="' + k + '">عدّله ✏️</button></div><div class="pages" data-pv="' + k + '"></div></div>').join("") + "</div></div>";
    el.querySelectorAll("[data-pv]").forEach((h) => core().previewInto(h.dataset.pv, h));
  }

  /* ===== إصلاح تنبيه الجاهزية ===== */
  const nav = (name) => { const b = document.querySelector('.nav button[data-view="' + name + '"]'); if (b) b.click(); };
  function openIn(key, field) {
    if (!core().open(key)) return App.ui.toast("لم يُنشأ هذا التقرير بعد: اكتب يومك أولاً");
    go("edit");
    const el = field && [...document.querySelectorAll("#ar-form textarea, #ar-form input")].find((x) => (x.dataset.arF || x.dataset.arC || "").indexOf(field) >= 0);
    if (el) { el.scrollIntoView({ block: "center" }); el.focus(); }
  }
  async function fix(what, dt) {
    if (what === "دوام الموظفين") return nav("staffatt");
    if (what === "التقرير الإداري") { const t = document.querySelector('#ar-day [data-day="free"]'); if (t) { t.scrollIntoView({ block: "center" }); t.focus(); } return; }
    if (what === "حضور المسارات" || what === "الاستبيانات والتعهدات") {
      if (!core().open("PR-F01|" + dt)) return App.ui.toast("أنشئ تقرير اليوم أولاً ثم اجلب الأرقام");
      go("edit");
      await core().gather(); core().flush(); core().save();
      return;
    }
    if (what === "تطابق الأرقام") {
      const key = ["AR-F01|" + dt, "PR-F01|" + dt].find((k) => core().ARCH()[k] && core().warnings(core().ARCH()[k]).length);
      return key && openIn(key);
    }
    if (what === "طلبات الدعم والقرارات") return openIn("AR-F01|" + dt, "طلبات الدعم");
    if (what === "جرد المسارات") window.open("https://wa.me/?text=" + encodeURIComponent(App.inventory.reminderText(dt)), "_blank", "noopener");
  }

  document.addEventListener("click", (e) => {
    const c = (s) => e.target.closest && e.target.closest(s);
    const t = c("[data-artabgo]"); if (t) return go(t.dataset.artabgo);
    const f = c("[data-fix]"); if (f) return fix(f.dataset.fix, dayDate());
    if (c("[data-both-open]")) return compare(dayDate());
    // فتح تقرير من الأرشيف أو لوحة الحالة أو التقارير المتأخرة يقود إلى التحرير
    if (c('[data-ar-act="arc-open"], [data-ar-act="board-new"], [data-late], #ar-hist [data-h="restore"]')) setTimeout(() => go("edit"), 0);
  }, true);

  /* يُستدعى كلما عُرضت الصفحة */
  function show() { build(); paint(); go(tab); }
  App.admTabs = { show, go, compare, fix, current: () => tab };
})();
