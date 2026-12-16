/* PDF لكل التقارير، الموجودة والقادمة: يضيف زر «PDF» بجانب كل زر تصدير Word.
   الضغط عليه يشغّل زر Word نفسه في وضع PDF، فيخرج الملف PDF من الصفحات ذاتها (App.docRender.exportWord).
   أي تقرير جديد يصدّر Word عبر App.docRender يحصل على PDF دون أي كود إضافي. */
(function (App) {
  "use strict";
  // أزرار لها PDF خاص بها، أو ليست تقارير على الترويسة
  const SKIP = '[data-pdf-skip],[data-cc="inv-word"],[data-cc="pledge-chairs-word"],[data-ar-act],#view-converter button';
  const isWord = (b) => /Word/.test(b.textContent || "") && !/PDF|Excel|رفع|استيراد|من ملف|قالب/.test(b.textContent || "");

  function enhance(root) {
    root.querySelectorAll("button, a.btn").forEach((b) => {
      if (b.dataset.pdfDone || !isWord(b) || b.matches(SKIP)) return;
      b.dataset.pdfDone = "1";
      const near = [...b.parentNode.children];
      if (near.some((x) => x !== b && /PDF/.test(x.textContent || "") && !x.dataset.pdfTwin)) return;
      if (b.nextElementSibling && b.nextElementSibling.dataset.pdfTwin) return;
      const p = document.createElement("button");
      p.type = "button";
      p.dataset.pdfTwin = "1";
      p.className = b.className;
      p.textContent = (b.textContent || "").trim() === "Word" ? "PDF" : (b.textContent || "").replace(/Word/g, "PDF").trim();
      p.title = "تنزيل PDF مباشرة";
      p.disabled = b.disabled;
      p.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();
        App.docRender.pdfMode = true;      // يبقى حتى الضغطة التالية من المستخدم
        b.click();
      });
      b.after(p);
    });
  }

  document.addEventListener("click", (e) => {
    if (e.isTrusted && App.docRender) App.docRender.pdfMode = false;
  }, true);

  document.addEventListener("DOMContentLoaded", () => {
    let due = false;
    const run = () => { due = false; enhance(document.body); };
    new MutationObserver(() => { if (!due) { due = true; requestAnimationFrame(run); } })
      .observe(document.body, { childList: true, subtree: true });
    run();
  });
})(window.App = window.App || {});
