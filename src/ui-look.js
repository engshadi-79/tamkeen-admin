/* الشكل الجديد هو الافتراضي، وزر أسفل القائمة يعيد الشكل السابق (الاختيار يُحفظ في هذا المتصفح).
   يُحمَّل في <head> كي لا يومض الشكل القديم عند الفتح. */
(function () {
  const KEY = "tamkeen-admin:ui-look";
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const root = document.documentElement;
  root.classList.toggle("ui2", read() !== "old");
  document.addEventListener("DOMContentLoaded", () => {
    const foot = document.querySelector(".sidebar-foot .sf-actions");
    if (!foot) return;
    const b = document.createElement("button");
    b.type = "button"; b.id = "btn-ui-look";
    const paint = () => { b.textContent = root.classList.contains("ui2") ? "الشكل السابق" : "الشكل الجديد"; };
    paint();
    b.addEventListener("click", () => {
      const on = root.classList.toggle("ui2");
      try { localStorage.setItem(KEY, on ? "new" : "old"); } catch (e) { /* ممتلئ */ }
      paint();
    });
    foot.appendChild(b);
  });
})();

/* بحث في القائمة الجانبية: يصفّي البنود بالاسم ويفتح الأقسام المطابقة؛ Enter يفتح أول نتيجة، وEsc يمسح */
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.getElementById("primary-nav");
    if (!nav || document.getElementById("nav-search")) return;
    const wrap = document.createElement("div");
    wrap.className = "nav-search";
    wrap.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">search</span><input type="search" id="nav-search" placeholder="بحث في القائمة…" aria-label="بحث في القائمة" autocomplete="off">';
    nav.parentNode.insertBefore(wrap, nav);
    const inp = wrap.querySelector("input");
    const norm = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase().trim();
    const apply = () => {
      const q = norm(inp.value);
      nav.classList.toggle("searching", !!q);
      nav.querySelectorAll(".nav-group").forEach((g) => {
        let any = false;
        g.querySelectorAll(":scope > ul > li").forEach((li) => {
          const b = li.querySelector("button[data-view]");
          const ok = !q || (b && !b.hidden && norm(b.textContent).includes(q));
          li.classList.toggle("nav-nomatch", !ok);
          if (ok && q) any = true;
        });
        g.classList.toggle("nav-nomatch", !!q && !any);
      });
    };
    inp.addEventListener("input", apply);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { inp.value = ""; apply(); }
      else if (e.key === "Enter") {
        const b = nav.querySelector(".nav-group:not(.nav-nomatch) li:not(.nav-nomatch) button[data-view]:not([hidden])");
        if (b) { b.click(); inp.value = ""; apply(); inp.blur(); }
      }
    });
  });
})();

/* قوائم «المزيد» المنسدلة: تبقى كاملة داخل الشاشة (تنقلب جهة الفتح، ثم تُزاح إن لزم) */
(function () {
  const fit = (d) => {
    const pop = d.querySelector(":scope > .more-pop");
    if (!pop || !d.open) return;
    pop.style.insetInlineStart = ""; pop.style.insetInlineEnd = ""; pop.style.transform = "";
    const vw = document.documentElement.clientWidth, m = 8;
    let r = pop.getBoundingClientRect();
    if (r.left < m || r.right > vw - m) {
      const s = pop.style, rtl = getComputedStyle(pop).direction === "rtl";
      s.insetInlineStart = "auto"; s.insetInlineEnd = "0";   // جهة معاكسة
      r = pop.getBoundingClientRect();
      if (r.left < m || r.right > vw - m) {                  // ما زالت خارجة: ازاحة أفقية
        const dx = r.left < m ? m - r.left : (vw - m) - r.right;
        pop.style.transform = "translateX(" + Math.round(dx) + "px)";
      }
      void rtl;
    }
  };
  document.addEventListener("toggle", (e) => { const d = e.target; if (d && d.tagName === "DETAILS" && d.querySelector(":scope > .more-pop")) fit(d); }, true);
  window.addEventListener("resize", () => document.querySelectorAll("details[open] > .more-pop").forEach((p) => fit(p.parentNode)));
})();

/* عرض القائمة المفتوحة = أطول عنوان فيها (مع الأيقونة والحواشي)، فلا يُقصّ أي عنوان */
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const sb = document.querySelector(".sidebar"), nav = document.getElementById("primary-nav");
    if (!sb || !nav) return;
    const cx = document.createElement("canvas").getContext("2d");
    const fit = () => {
      const texts = [...nav.querySelectorAll("button[data-view]:not([hidden]) .nav-text")], ref = texts.find((x) => x.getClientRects().length);
      if (!ref) return;
      const btn = ref.closest("button"), cs = getComputedStyle(ref), s = sb.getBoundingClientRect(), b = btn.getBoundingClientRect(), r = ref.getBoundingClientRect();
      cx.font = "700 " + cs.fontSize + " " + cs.fontFamily;   // العنوان النشط غامق
      const widest = Math.max(...texts.map((x) => cx.measureText(x.textContent.trim()).width));
      const start = s.right - r.right, end = b.left - s.left + parseFloat(getComputedStyle(btn).paddingLeft);
      document.documentElement.style.setProperty("--mj-panel", Math.round(Math.min(380, Math.max(220, widest + start + end + 6))) + "px");
    };
    sb.addEventListener("mouseenter", fit);
    sb.addEventListener("focusin", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  });
})();
