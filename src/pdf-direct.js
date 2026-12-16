/* تنزيل PDF مباشر بضغطة واحدة: صفحات الترويسة الظاهرة (lh-page) تُحوَّل إلى صور JPEG عبر SVG ثم تُضمَّن في ملف PDF بسيط.
   بلا مكتبات ولا خادم؛ النص في الملف صورة (لا يُنسخ منه). */
(function (App) {
  "use strict";
  const SCALE = 2;   // بدقة مضاعفة؛ المقاس الافتراضي Letter عند 96dpi (816×1056) وA4 اختياري
  let PX_W = 816, PX_H = 1056, PT_W = 612, PT_H = 792;

  const blobToDataUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  const imgCache = {};
  async function dataUrlOf(url) {
    if (imgCache[url]) return imgCache[url];
    const res = await fetch(url); if (!res.ok) throw new Error("تعذّر تحميل ترويسة الصفحة");
    return (imgCache[url] = await blobToDataUrl(await res.blob()));
  }
  /* نسخة من العنصر بأنماطه المحسوبة مضمَّنة (الصورة المرسومة لا ترى ملفات CSS) */
  function inlineClone(src) {
    const out = src.cloneNode(true), a = [src, ...src.querySelectorAll("*")], b = [out, ...out.querySelectorAll("*")];
    a.forEach((el, i) => {
      const cs = getComputedStyle(el), t = b[i]; let css = "";
      for (let k = 0; k < cs.length; k++) { const p = cs[k]; css += p + ":" + cs.getPropertyValue(p) + ";"; }
      t.setAttribute("style", css);
      t.removeAttribute("class");
    });
    return out;
  }
  /* ضبط الأسطر من الطرفين كلمةً كلمة: ضبط المتصفح يفرّق أحرف الكلمة العربية أحياناً عند الرسم في صورة.
     يعمل على صفحات الطباعة المؤقتة وحدها (print-root)، ويحافظ على انكسار الأسطر كما هو. */
  function justifyWords(page) {
    if (!page.closest("#print-root")) return;
    const plans = [];
    page.querySelectorAll("td, th, div, p").forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.textAlign !== "justify" || parseFloat(cs.textIndent) || !el.textContent.trim()) return;
      if ([...el.querySelectorAll("*")].some((x) => !/^(B|STRONG|BR)$/.test(x.tagName))) return;
      const pre = /pre/.test(cs.whiteSpace), words = [], rg = document.createRange(); let glue = false;
      const walk = (n, bold) => {
        if (n.nodeType === 1) { if (n.tagName === "BR") { if (words.length) words[words.length - 1].end = true; else words.push({ t: "", end: true }); glue = false; } else n.childNodes.forEach((x) => walk(x, true)); return; }
        if (n.nodeType !== 3) return;
        const re = /\n|[^\S\n]+|\S+/g; let m;
        while ((m = re.exec(n.data))) {
          if (m[0] === "\n") { if (pre && words.length) words[words.length - 1].end = true; glue = false; continue; }
          if (!m[0].trim()) { glue = false; continue; }
          rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
          const r = rg.getClientRects()[0]; words.push({ t: m[0], bold, y: r ? r.top + r.height / 2 : 0, glue }); glue = true;
        }
      };
      el.childNodes.forEach((x) => walk(x, false));
      const lines = [], tol = parseFloat(cs.fontSize) / 2; let cur = null, prevEnd = true;
      words.forEach((w) => { if (!cur || prevEnd || (!w.glue && Math.abs(w.y - cur.y) > tol)) { cur = { y: w.y, ws: [] }; lines.push(cur); } cur.ws.push(w); prevEnd = !!w.end; cur.end = prevEnd; });
      if (lines.length) { lines[lines.length - 1].end = true; plans.push([el, lines]); }
    });
    plans.forEach(([el, lines]) => {
      el.textContent = "";
      lines.forEach((ln) => {
        const d = document.createElement("div"); d.style.cssText = "white-space:nowrap;text-align:start;" + (ln.end ? "" : "display:flex;justify-content:space-between;");
        let sp = null;
        ln.ws.forEach((w) => {
          if (!w.glue || !sp) { if (sp && ln.end) d.appendChild(document.createTextNode(" ")); sp = document.createElement("span"); d.appendChild(sp); }
          if (w.bold) { const b = document.createElement("b"); b.textContent = w.t; sp.appendChild(b); } else sp.appendChild(document.createTextNode(w.t));
        });
        if (!d.textContent) d.innerHTML = "<br>";
        el.appendChild(d);
      });
    });
  }
  async function pageToJpeg(page) {
    justifyWords(page);
    const clone = inlineClone(page), bg = getComputedStyle(page).backgroundImage, m = /url\(["']?([^"')]+)["']?\)/.exec(bg || "");
    clone.style.cssText += ";width:" + PX_W + "px;height:" + PX_H + "px;aspect-ratio:auto;box-shadow:none;margin:0;position:relative;";
    if (m) clone.style.backgroundImage = 'url("' + (await dataUrlOf(new URL(m[1], location.href).href)) + '")';
    clone.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + PX_W + '" height="' + PX_H + '"><foreignObject width="100%" height="100%">' + new XMLSerializer().serializeToString(clone) + "</foreignObject></svg>";
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error("تعذّر رسم الصفحة")); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
    const cv = document.createElement("canvas"); cv.width = PX_W * SCALE; cv.height = PX_H * SCALE;
    const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    const url = cv.toDataURL("image/jpeg", 0.92), bin = atob(url.slice(url.indexOf(",") + 1)), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, w: cv.width, h: cv.height };
  }
  /* ملف PDF: صفحة Letter (612×792) لكل صورة */
  function buildPdf(imgs) {
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const push = (x) => { const u = typeof x === "string" ? enc.encode(x) : x; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; push(n + " 0 obj\n"); body(); push("\nendobj\n"); };
    const n = imgs.length; push("%PDF-1.4\n");
    obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
    obj(2, () => push("<< /Type /Pages /Count " + n + " /Kids [" + imgs.map((_, i) => (3 + i * 3) + " 0 R").join(" ") + "] >>"));
    imgs.forEach((im, i) => {
      const pg = 3 + i * 3, ct = pg + 1, xi = pg + 2, content = "q " + PT_W + " 0 0 " + PT_H + " 0 0 cm /Im0 Do Q";
      obj(pg, () => push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PT_W + " " + PT_H + "] /Resources << /XObject << /Im0 " + xi + " 0 R >> >> /Contents " + ct + " 0 R >>"));
      obj(ct, () => push("<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream"));
      obj(xi, () => { push("<< /Type /XObject /Subtype /Image /Width " + im.w + " /Height " + im.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + im.bytes.length + " >>\nstream\n"); push(im.bytes); push("\nendstream"); });
    });
    const total = 3 + n * 3, xref = len;
    push("xref\n0 " + total + "\n0000000000 65535 f \n");
    for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, "0") + " 00000 n \n");
    push("trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    const all = new Uint8Array(len); let p = 0; parts.forEach((u) => { all.set(u, p); p += u.length; });
    return new Blob([all], { type: "application/pdf" });
  }
  /* pages: عناصر lh-page ظاهرة في الصفحة (داخل حاوية بعرض 8.5in) */
  async function fromPages(pages, name, size) {
    PX_W = (size && size.pxW) || 816; PX_H = (size && size.pxH) || 1056; PT_W = (size && size.ptW) || 612; PT_H = (size && size.ptH) || 792;
    const list = [...pages]; if (!list.length) throw new Error("لا صفحات لتحويلها");
    const imgs = []; for (const p of list) imgs.push(await pageToJpeg(p));
    const blob = buildPdf(imgs);
    if (size && size.silent) return blob;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = (name || "تقرير") + ".pdf"; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return blob;
  }
  App.pdfDirect = { fromPages, _build: buildPdf };
})(window.App = window.App || {});
