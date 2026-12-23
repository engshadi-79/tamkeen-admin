/* ضغط PDF بلا فقد: كل شهادة (أو دفعة) مدمجة تحمل نسختها من الخطوط والخلفية، فيتكرر الشيء نفسه مئات المرات.
   هذه الدالة تُبقي نسخة واحدة من كل كائن متطابق حرفياً وتوجّه الإشارات إليها. لا تُعاد معالجة صورة ولا خط: الشكل لا يتغيّر.
   تعمل على وثيقة pdf-lib في المتصفح نفسه (وفي Node للاختبار). */
(function (root) {
  "use strict";
  async function sha(bytes) {
    const d = new Uint8Array(await root.crypto.subtle.digest("SHA-256", bytes));
    return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  /* لا تُدمج صفحات ولا شجرتها ولا الفهرس: تطابقها لا يعني أنها واحدة */
  const KEEP = /^\/(Page|Pages|Catalog|Annot|Outlines)$/;

  async function shrink(doc, P) {
    P = P || root.PDFLib;
    const { PDFName, PDFDict, PDFArray, PDFRef, PDFRawStream, PDFStream } = P;
    await doc.flush();                                  // ما نسخته copyPages والصور المؤجلة يصير كائنات فعلية
    const ctx = doc.context, type = PDFName.of("Type"), hashes = new Map();
    let removed = 0;
    for (let pass = 0; pass < 8; pass++) {              // الصورة تشير إلى قناعها، والخط إلى ملفه: تتطابق الأصول ثم أصحابها
      const first = new Map(), swap = new Map();
      for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
        const dict = obj instanceof PDFDict ? obj : obj instanceof PDFStream ? obj.dict : null;
        if (dict && dict.get(type) && KEEP.test(String(dict.get(type)))) continue;
        let key;
        if (obj instanceof PDFRawStream) {
          let h = hashes.get(obj); if (!h) { h = await sha(obj.contents); hashes.set(obj, h); }
          key = "s " + obj.dict.toString() + h;
        } else if (obj instanceof PDFStream) continue;   // تيارات مولَّدة لم تُثبَّت: تُترك
        else if (obj instanceof PDFDict || obj instanceof PDFArray) key = "o " + obj.toString();
        else continue;
        if (first.has(key)) swap.set(ref, first.get(key)); else first.set(key, ref);
      }
      if (!swap.size) break;
      const walk = (o) => {
        if (o instanceof PDFDict) o.entries().forEach(([k, v]) => { if (v instanceof PDFRef) { if (swap.has(v)) o.set(k, swap.get(v)); } else walk(v); });
        else if (o instanceof PDFArray) for (let i = 0; i < o.size(); i++) { const v = o.get(i); if (v instanceof PDFRef) { if (swap.has(v)) o.set(i, swap.get(v)); } else walk(v); }
        else if (o instanceof PDFStream) walk(o.dict);
      };
      for (const [ref, obj] of ctx.enumerateIndirectObjects()) if (!swap.has(ref)) walk(obj);
      swap.forEach((_to, from) => ctx.delete(from));
      removed += swap.size;
    }
    return removed;
  }

  if (typeof module === "object" && module.exports) module.exports = shrink;
  else { root.App = root.App || {}; root.App.pdfShrink = shrink; }
})(typeof window !== "undefined" ? window : globalThis);
