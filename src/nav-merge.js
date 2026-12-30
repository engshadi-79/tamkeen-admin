/* دمج الصفحات المتقاربة في بندٍ واحد بتبويبات.
   لا تُنقل أي صفحة ولا تُغيَّر بياناتها: تبقى كل صفحة بقسمها وأزرارها كما هي، ويُخفى بنودها الزائدة من القائمة الجانبية
   فيبقى بند واحد باسم المجموعة، ويظهر في رأس كل صفحة شريط تبويبات للانتقال بين صفحات المجموعة.
   لا يُدمج إلا ما يراه هذا المستخدم فعلاً (الصفحات الخاصة بالمدير لا تظهر لغيره)؛ وإن بقيت صفحة واحدة ظهرت باسمها الأصلي. */
(function (App) {
  "use strict";
  const MERGES = [
    { k: "home", title: "الرئيسية", ico: "space_dashboard", tabs: [["coord", "لوحة المنسق"], ["dashboard", "اللوحة الرئيسية"], ["overview", "حال المشروع"]] },
    { k: "reports", title: "التقارير", ico: "assignment", tabs: [["admreports", "التقارير الإدارية"], ["reportsguide", "مراحل التقارير"], ["report", "التقرير الدوري"], ["donor", "تقرير الجهة الداعمة"]] },
    { k: "staff", title: "الموظفون", ico: "badge", tabs: [["staff", "الموظفون والمدربون"], ["staffatt", "دوام الموظفين"], ["staffeval", "تقييم الموظفين"]] },
    { k: "docs", title: "الوثائق والتعاميم", ico: "verified", tabs: [["licenses", "التراخيص والوثائق الرسمية"], ["regulations", "اللوائح والتعميمات"], ["circulars", "أرشيف تعميمات الموظفين"]] },
    { k: "mail", title: "المراسلات", ico: "mark_email_read", tabs: [["registry", "الوارد والصادر"], ["letters", "المراسلات والخطابات"]] },
    { k: "count", title: "الجرد", ico: "inventory_2", tabs: [["inventory", "جرد المسارات"], ["mycount", "جردي اليوم"]] },
    { k: "files", title: "أدوات الملفات", ico: "transform", tabs: [["converter", "تحويل ملف حسب قالب"], ["rtl", "تصحيح اتجاه Word و PPT"], ["sheets", "جداول البيانات"]] },
    { k: "party", title: "الفعاليات والضيافة", ico: "celebration", tabs: [["events", "الاحتفالات"], ["hospitality", "كشف توزيع الضيافة"]] },
    { k: "certs", title: "الشهادات والخريجون", ico: "workspace_premium", tabs: [["graduates", "الخريجون"], ["certs", "شهادات المركز"]] },
    { k: "log", title: "سجل التعديلات", ico: "history", tabs: [["history", "سجل الأقسام"], ["audit", "سجل صفحات المشروع"]] },
  ];
  const nav = () => document.getElementById("primary-nav");
  const btn = (v) => document.querySelector('#primary-nav button[data-view="' + v + '"]');
  const shown = (v) => { const b = btn(v); return !!b && !b.hidden; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const label = (b) => b.querySelector(".nav-text");
  const icon = (b) => b.querySelector(".ico");

  /* يعيد بند القائمة إلى اسمه وأيقونته الأصليين */
  function restore(b) {
    const l = label(b), i = icon(b);
    if (l && b.dataset.orig) l.textContent = b.dataset.orig;
    if (i && b.dataset.origIco) i.textContent = b.dataset.origIco;
    delete b.dataset.merged;
  }

  function sync() {
    if (!nav()) return;
    MERGES.forEach((m) => {
      const vis = m.tabs.filter((t) => shown(t[0]));
      const all = m.tabs.map((t) => btn(t[0])).filter(Boolean);
      all.forEach((b) => { if (b.dataset.orig == null && label(b)) { b.dataset.orig = label(b).textContent.trim(); b.dataset.origIco = (icon(b) || {}).textContent || ""; } });
      const on = vis.length >= 2;
      /* البند الأول ظهوراً في القائمة هو الذي يبقى باسم المجموعة، وغيره يُخفى */
      const first = on ? vis.map((t) => btn(t[0])).sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1))[0] : null;
      all.forEach((b) => {
        const li = b.closest("li"), merged = on && vis.some((t) => btn(t[0]) === b) && b !== first;
        if (li && li.classList.contains("nav-merged") !== merged) li.classList.toggle("nav-merged", merged);
        if (b === first) {
          const l = label(b), i = icon(b);
          if (l && l.textContent !== m.title) l.textContent = m.title;
          if (i && i.textContent !== m.ico) i.textContent = m.ico;
          b.dataset.merged = m.k;
        } else if (b.dataset.merged) restore(b);
      });
      tabsBar(m, on ? vis : []);
    });
    paint();
  }

  /* شريط التبويبات في رأس كل صفحة من المجموعة؛ يُزال إن لم تبقَ مجموعة */
  function tabsBar(m, vis) {
    m.tabs.forEach(([v]) => {
      const sec = document.getElementById("view-" + v); if (!sec) return;
      let bar = sec.querySelector(':scope > .merge-tabs');
      if (!vis.length || !vis.some((t) => t[0] === v)) { if (bar) bar.remove(); return; }
      const html = vis.map((t) => '<button type="button" role="tab" data-merge-view="' + t[0] + '">' + esc(t[1]) + "</button>").join("");
      if (!bar) { bar = document.createElement("div"); bar.className = "merge-tabs no-print"; bar.setAttribute("role", "tablist"); bar.setAttribute("aria-label", m.title); sec.insertBefore(bar, sec.firstChild); }
      if (bar.dataset.k !== m.k + "|" + html) { bar.innerHTML = html; bar.dataset.k = m.k + "|" + html; }
    });
  }

  /* تلوين: البند الباقي يُضاء إن كانت أي صفحة من المجموعة مفتوحة، والتبويب المفتوح يُميَّز */
  function paint() {
    MERGES.forEach((m) => {
      const cur = m.tabs.map((t) => t[0]).find((v) => { const s = document.getElementById("view-" + v); return s && s.classList.contains("active"); });
      const head = m.tabs.map((t) => btn(t[0])).find((b) => b && b.dataset.merged === m.k);
      if (head && !!cur !== head.classList.contains("active")) head.classList.toggle("active", !!cur);
      m.tabs.forEach(([v]) => {
        const sec = document.getElementById("view-" + v), bar = sec && sec.querySelector(":scope > .merge-tabs"); if (!bar) return;
        bar.querySelectorAll("[data-merge-view]").forEach((b) => { const sel = b.dataset.mergeView === v; if (b.getAttribute("aria-selected") !== String(sel)) b.setAttribute("aria-selected", String(sel)); });
      });
    });
  }

  let queued = false;
  /* مؤقّت لا requestAnimationFrame: الأخير يتوقف في تبويب غير ظاهر فيتأخر الدمج والتلوين */
  const later = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; sync(); }, 0); };

  function init() {
    if (!nav()) return;
    document.addEventListener("click", (e) => {
      const t = e.target.closest && e.target.closest("[data-merge-view]"); if (!t) return;
      const b = btn(t.dataset.mergeView); if (b) b.click();
    });
    sync();
    /* تغيّر «hidden» (صلاحيات) يعيد ترتيب الدمج؛ وتغيّر «class» (الصفحة المفتوحة) يكفيه التلوين فوراً */
    new MutationObserver((ms) => { if (ms.some((m) => m.attributeName === "hidden")) later(); paint(); })
      .observe(nav(), { subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
    window.addEventListener("hashchange", later);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  App.navMerge = { MERGES, sync, paint };
})(window.App = window.App || {});
