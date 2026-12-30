/* نقطة التشغيل: التنقل بين الأقسام، النسخ الاحتياطي، وربط الوحدات */
(function (App) {
  const { store, ui } = App;
  const VIEWS = ["dashboard", "coord", "office", "events", "plans", "staffeval", "staff", "licenses", "purchases", "admissions", "curriculum", "impact", "graduates", "certs", "activities", "expos", "visits", "stories", "circulars", "media", "regulations", "donor", "overview", "mycount", "reportsguide", "admreports", "staffatt", "tracks", "letters", "report", "meetings", "registry", "roster", "rtl", "converter", "center", "hospitality", "forms", "sheets", "tasks", "history", "admin", "inventory", "audit"];

  /* مسار التنقّل: يُشتق من القائمة الجانبية، فيكفي بناؤه مرة واحدة لكل صفحة */
  /* «المزيد»: أزرار الترويسة الثانوية (data-more) تُنقل كما هي إلى قائمة منسدلة، فتبقى أحداثها وصلاحياتها كما كانت */
  function moreMenus() {
    document.querySelectorAll(".view > .page-head > .btn-row").forEach((row) => {
      const items = [...row.querySelectorAll(":scope > [data-more]")];
      if (!items.length || row.querySelector(":scope > .more-menu")) return;
      const d = document.createElement("details");
      d.className = "more-menu";
      d.innerHTML = `<summary class="btn secondary" title="بقية أدوات هذه الصفحة"><span class="material-symbols-outlined btn-ico" aria-hidden="true">more_horiz</span>المزيد</summary><div class="more-pop" role="menu"></div>`;
      const pop = d.querySelector(".more-pop");
      items.forEach((b) => pop.appendChild(b));
      row.appendChild(d);
      // بعد النقر على بند تُغلق القائمة (بعد أن يكمل الزر عمله، كفتح نافذة اختيار الملفات)
      pop.addEventListener("click", (e) => { if (e.target.closest("button, a, label")) setTimeout(() => { d.open = false; }, 0); });
    });
    document.addEventListener("click", (e) => document.querySelectorAll(".more-menu[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; }));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".more-menu[open]").forEach((d) => { d.open = false; }); });
  }

  function paintCrumb(view) {
    const sec = document.getElementById("view-" + view);
    if (!sec || sec.querySelector(".crumb")) return;
    const btn = document.querySelector(`.nav button[data-view="${view}"]`);
    if (!btn) return;
    const label = (btn.querySelector(".nav-text") || btn).textContent.trim();
    const group = btn.closest(".nav-group");
    const headBtn = group && group.querySelector(".nav-head");
    const section = headBtn ? headBtn.textContent.trim() : "الرئيسية";
    const title = sec.querySelector(".page-head h2, .page-header .page-title, .cv-intro-copy h2");
    if (!title) return;
    const host = title.closest("div");
    if (!host) return;
    const nav = document.createElement("nav");
    nav.className = "crumb";
    nav.setAttribute("aria-label", "مسار التنقّل");
    const sep = () => `<span class="material-symbols-outlined crumb-sep">chevron_left</span>`;
    nav.innerHTML = `<span>تمكين</span>${sep()}<span>${ui.esc(section)}</span>${sep()}<b>${ui.esc(label)}</b>`;
    host.insertBefore(nav, host.firstChild);
    // أيقونة الصفحة بجانب عنوانها: نفس أيقونة بندها في القائمة، فتتعرّف الصفحة بنظرة
    const ico = (btn.querySelector(".ico") || {}).textContent;
    if (ico && !title.querySelector(".ph-ico")) title.insertAdjacentHTML("afterbegin", `<span class="ph-ico material-symbols-outlined" aria-hidden="true">${ui.esc(ico.trim())}</span>`);
  }

  function show(view) {
    // بلا صفحة محددة: المنسق يبدأ من «ابدأ يومك»
    if (!VIEWS.includes(view)) view = !view && App.profile && App.profile.isAdmin() ? "coord" : "dashboard";
    // صفحة ممنوعة على هذا المستخدم: يُنقل إلى أول صفحة مسموحة
    if (App.profile && !App.profile.canView(view)) view = App.profile.firstView();
    const sidebar = document.querySelector(".sidebar");
    const menu = document.getElementById("mobile-menu-toggle");
    if (sidebar && menu && window.matchMedia("(max-width: 760px)").matches) {
      sidebar.classList.remove("nav-open");
      menu.setAttribute("aria-expanded", "false");
      const nav = document.getElementById("primary-nav");
      nav.inert = true;
      nav.setAttribute("aria-hidden", "true");
    }
    VIEWS.forEach((v) => {
      document.getElementById("view-" + v).classList.toggle("active", v === view);
      document.querySelector(`[data-view="${v}"]`).classList.toggle("active", v === view);
    });
    openGroupOf(view);
    paintCrumb(view);
    if (view === "dashboard") { App.dashboard.render(); if (App.plans && App.profile && App.profile.isAdmin()) App.plans.dashboard(); }
    if (view === "reportsguide" && App.reportGuide) App.reportGuide.render();
    if (view === "admreports" && App.admReports) App.admReports.render();
    if (view === "staffatt" && App.staffAtt) App.staffAtt.render();
    if (view === "tracks") App.tracks.render();
    if (view === "letters") App.letters.render();
    if (view === "report") App.report.render();
    if (view === "meetings") App.meetings.render();
    if (view === "registry") App.registry.render();
    if (view === "roster") App.roster.render();
    if (view === "office" && App.office) App.office.render();
    if (view === "events" && App.events) App.events.render();
    if (view === "staffeval" && App.staffEval) App.staffEval.render();
    if (view === "staff" && App.staffFiles) App.staffFiles.render();
    if (view === "licenses" && App.licenses) App.licenses.render();
    if (view === "purchases" && App.purchases) App.purchases.render();
    if (view === "admissions" && App.admissions) App.admissions.render();
    if (view === "curriculum" && App.curriculum) App.curriculum.render();
    if (view === "impact" && App.impact) App.impact.render();
    if (view === "graduates" && App.graduates) App.graduates.render();
    if (view === "certs" && App.certificates) App.certificates.render();
    if (view === "activities" && App.activities) App.activities.render();
    if (view === "expos" && App.expo) App.expo.render();
    if (view === "visits" && App.visits) App.visits.render();
    if (view === "stories" && App.stories) App.stories.render();
    if (view === "circulars" && App.circulars) App.circulars.render();
    if (view === "media" && App.media) App.media.render();
    if (view === "donor" && App.donor) App.donor.render();
    if (view === "overview" && App.overview) App.overview.render();
    if (view === "audit" && App.audit) App.audit.render();
    if (view === "regulations" && App.regulations) App.regulations.render();
    if (view === "coord" && App.coord) App.coord.render();
    if (view === "plans" && App.plans) { App.plans.render(); if (App.execPlan) App.execPlan.render(); }
    if (view === "mycount" && App.inventory) App.inventory.renderMine();
    if (view === "inventory" && App.inventory) App.inventory.render();
    if (view === "rtl") App.rtlPage.render();
    if (view === "converter") App.converter.render();
    if (view === "center" && App.centerCmd && App.centerCmd.render) App.centerCmd.render();
    if (view === "hospitality") App.hospitality.render();
    if (view === "forms" && App.forms) App.forms.render();
    if (view === "tasks") App.tasks.render();
    if (view === "sheets") App.sheets.render();
    if (view === "history") App.history.render();
    if (view === "admin") App.admin.render();
    if (location.hash.slice(1) !== view) history.replaceState(null, "", "#" + view);
    window.scrollTo(0, 0);
  }

  /* أقسام القائمة الجانبية: ستة عشر بنداً في عمود واحد يصعب تصفّحها، فتُجمع وتُطوى.
     القسم الذي فيه الصفحة المفتوحة يُفتح دائماً، وبقيّة الأقسام تتذكّر حالتها. */
  const GROUPS_KEY = "tamkeen-admin:nav-groups";
  const readGroups = () => { try { return JSON.parse(localStorage.getItem(GROUPS_KEY) || "{}") || {}; } catch (e) { return {}; } };
  const writeGroups = (v) => { try { localStorage.setItem(GROUPS_KEY, JSON.stringify(v)); } catch (e) { /* ممتلئ */ } };

  function openGroupOf(view) {
    const btn = document.querySelector(`[data-view="${view}"]`);
    const group = btn && btn.closest(".nav-group");
    if (group) group.classList.add("open");
  }

  function initGroups() {
    document.querySelectorAll(".nav-group").forEach((g) => {
      const name = g.dataset.group;
      // عند كل فتح للموقع: «عملي اليومي» مفتوح، وبقية الأقسام مطوية.
      // القسم الذي فيه الصفحة المفتوحة يُفتح تلقائياً (openGroupOf)، والنقر على عنوان قسم يفتحه ويطويه في الجلسة الحالية.
      if (name === "main") g.classList.add("open");
      const head = g.querySelector(".nav-head");
      if (!head) return;
      head.addEventListener("click", () => {
        g.classList.toggle("open");
        const next = readGroups();
        next[name] = g.classList.contains("open");
        writeGroups(next);
      });
    });
  }

  /* رقم النسخة التي يشغّلها هذا المتصفح فعلاً، وزر يمسح المخزَّن ويجلب الأحدث.
     بدونه لا يعرف المستخدم (ولا نحن) أنه ما زال على إصدار قديم. */
  function showVersion() {
    // أعلى رقم إصدار بين كل ملفات الصفحة: كل ملف يُرفع رقمه حين يتغيّر وحده
    const nums = [...document.querySelectorAll("script[src],link[rel=stylesheet][href]")]
      .map((el) => ((el.getAttribute("src") || el.getAttribute("href") || "").match(/[?&]v=(\d+)/) || [])[1])
      .filter(Boolean).map(Number);
    const v = nums.length ? Math.max(...nums) : "";
    const out = document.getElementById("foot-version");
    if (out && v) out.textContent = `النسخة ${v}`;
    const btn = document.getElementById("foot-refresh");
    if (btn) btn.addEventListener("click", async () => {
      try {
        if ("serviceWorker" in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
        }
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch (e) { /* متصفح بلا تخزين مؤقت */ }
      location.reload(true);
    });
  }

  /* ===== الوضع الليلي (رموز قالب Gentelella) ===== */
  const THEME_KEY = "tamkeen-admin:theme";
  function applyTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.innerHTML = `<span class="material-symbols-outlined">${mode === "light" ? "dark_mode" : "light_mode"}</span>`;
      btn.title = mode === "light" ? "التحويل إلى الوضع الليلي" : "التحويل إلى الوضع النهاري";
      btn.setAttribute("aria-label", btn.title);
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mode === "light" ? "#f6f4ef" : "#0b0f19");
  }
  function initTheme() {
    let mode = "";
    try { mode = localStorage.getItem(THEME_KEY) || ""; } catch (e) { /* تخزين غير متاح */ }
    if (mode !== "light" && mode !== "dark") mode = "light";   // هوية منجز نهارية؛ والليلي باختيار المستخدم
    applyTheme(mode);
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* تخزين غير متاح */ }
    });
  }

  /* زر «تثبيت التطبيق»: يظهر حين يسمح المتصفح بالتثبيت (كروم وإيدج وأندرويد) */
  function initInstall() {
    let prompt = null;
    const btn = document.getElementById("pwa-install");
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; btn.hidden = false; });
    window.addEventListener("appinstalled", () => { btn.hidden = true; ui.toast("ثُبّت مساعد تمكين على هذا الجهاز"); });
    btn.addEventListener("click", async () => {
      if (!prompt) return;
      prompt.prompt();
      await prompt.userChoice.catch(() => null);
      prompt = null;
      btn.hidden = true;
    });
  }

  function initBackup() {
    document.getElementById("btn-export").addEventListener("click", () => {
      ui.download(`نسخة-احتياطية-تمكين-${ui.todayISO()}.json`, store.exportJSON(), "application/json");
      ui.toast("تم تنزيل النسخة الاحتياطية");
    });

    const fileInput = document.getElementById("import-file");
    document.getElementById("btn-import").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files[0];
      fileInput.value = "";
      if (!file || !confirm("سيتم استبدال جميع البيانات الحالية بمحتوى الملف. هل تريد المتابعة؟")) return;
      try {
        store.importJSON(await file.text());
        show(location.hash.slice(1));
        ui.toast("تمت استعادة البيانات بنجاح");
      } catch (e) {
        ui.toast("الملف غير صالح أو تالف");
      }
    });

    document.getElementById("btn-reset").addEventListener("click", () => {
      if (!confirm("سيتم حذف جميع البيانات والعودة إلى القيم الافتراضية. يُنصح بتنزيل نسخة احتياطية أولاً. هل تريد المتابعة؟")) return;
      store.reset();
      show(location.hash.slice(1));
      ui.toast("تمت إعادة الضبط");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    store.load();
    App.tracks.init();
    App.tasks.init();
    App.letters.init();
    App.driveUI.init();
    App.profile.init();
    App.shared.init();
    App.ai.migrateToShared();
    initTheme();
    App.registry.init();
    showVersion();
    if (App.watch) App.watch.init();
    App.roster.init();
    if (App.inventory) App.inventory.init();
    App.admin.init();
    App.rtlPage.init();
    App.meetings.init();
    App.aiAssist.attach();
    App.report.init();
    App.converter.init();
    App.hospitality.init();
    if (App.forms) App.forms.init();
    App.sheets.init();
    App.history.init();
    App.notify.init();
    App.rosterAudit.init();
    App.search.init();
    initInstall();
    initBackup();

    // تحديث الأقسام التي لا تحتوي على حقول قيد التحرير
    store.onChange(() => {
      { App.dashboard.render(); if (App.plans && App.profile && App.profile.isAdmin()) App.plans.dashboard(); }
      App.tasks.render();
    });

    document.querySelectorAll("[data-view]").forEach((btn) =>
      btn.addEventListener("click", () => show(btn.dataset.view))
    );
    if (App.navOrder) App.navOrder.init();
    if (App.audit) App.audit.init();
    // إضافات تاب النماذج (حذف جماعي، معاينة، «جديد»، بحث موحّد): ملف مستقل يُحمَّل بعد الواجهة
    { const fx = document.createElement("script"); fx.src = "src/forms-extra.js?v=3"; fx.async = true; document.body.appendChild(fx); }
    initGroups();
    moreMenus();
    if (App.reportGuide && App.reportGuide.boot) App.reportGuide.boot();   // الجمع التلقائي في موعد: لا يعمل إلا إن فعّلته في «مراحل التقارير»
    const menu = document.getElementById("mobile-menu-toggle");
    const nav = document.getElementById("primary-nav");
    const mobile = window.matchMedia("(max-width: 760px)");
    nav.inert = mobile.matches;
    nav.setAttribute("aria-hidden", String(mobile.matches));
    menu.addEventListener("click", () => {
      const open = document.querySelector(".sidebar").classList.toggle("nav-open");
      menu.setAttribute("aria-expanded", String(open));
      nav.inert = !open;
      nav.setAttribute("aria-hidden", String(!open));
    });
    window.addEventListener("resize", () => {
      const isMobile = mobile.matches;
      if (!isMobile) {
        document.querySelector(".sidebar").classList.remove("nav-open");
        nav.inert = false;
        nav.removeAttribute("aria-hidden");
        menu.setAttribute("aria-expanded", "false");
      } else if (!document.querySelector(".sidebar").classList.contains("nav-open")) {
        nav.inert = true;
        nav.setAttribute("aria-hidden", "true");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const sidebar = document.querySelector(".sidebar");
      if (sidebar.classList.contains("nav-open")) {
        sidebar.classList.remove("nav-open");
        menu.setAttribute("aria-expanded", "false");
        nav.inert = true;
        nav.setAttribute("aria-hidden", "true");
        menu.focus();
      }
    });
    // تثبيت الأداة كتطبيق والعمل عند ضعف الإنترنت
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("sw.js").catch(() => { /* غير متاح */ });
    }
    if (location.protocol.startsWith("http")) freshen();
    window.addEventListener("hashchange", () => show(location.hash.slice(1)));
    show(location.hash.slice(1));
  });

  /* نسخة جديدة منشورة: المتصفح قد يعطي index.html من ذاكرته فتبقى وحدات
     قديمة تعمل والمستخدم لا يدري. تُقرأ النسخة الحيّة مرة عند الإقلاع،
     وتُفتح الصفحة من جديد إن اختلفت — مرة واحدة لكل نسخة كي لا تدور. */
  const MARK = "tamkeen-freshened";
  async function freshen() {
    const tag = document.querySelector('script[src*="app.js?v="]');
    const mine = tag && (tag.getAttribute("src").match(/v=(\d+)/) || [])[1];
    if (!mine) return;
    let live;
    try {
      const html = await fetch("index.html", { cache: "no-store" }).then((r) => r.text());
      live = (html.match(/app\.js\?v=(\d+)/) || [])[1];
    } catch (e) { return; }          // بلا إنترنت: تبقى النسخة المخزّنة
    if (!live || live === mine) { try { sessionStorage.removeItem(MARK); } catch (e) { /* خاص */ } return; }
    try {
      if (sessionStorage.getItem(MARK) === live) return;
      sessionStorage.setItem(MARK, live);
    } catch (e) { return; }
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch (e) { /* لا تخزين */ }
    // عنوان مختلف كي لا يُعاد تقديم الصفحة من الذاكرة نفسها
    location.replace(`${location.pathname}?v=${live}${location.hash}`);
  }
  App.freshen = freshen;
})(window.App = window.App || {});
