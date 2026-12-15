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
