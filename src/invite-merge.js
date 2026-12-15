/* دمج الأسماء في ملف Word فيه بطاقات دعوة (مثل دمج المراسلات): كل بطاقة صندوق نص يحوي اسماً؛ تُكرَّر الصفحة بقدر الحاجة
   وتُوزَّع الأسماء على البطاقات من الأعلى إلى الأسفل. بلا خادم: الملف يُعدَّل داخل المتصفح. */
(function (App) {
  "use strict";
  const WNS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const MC = "http://schemas.openxmlformats.org/markup-compatibility/2006";
  const WP = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing";
  const XMLNS = "http://www.w3.org/XML/1998/namespace";
  const q = (n, ns, tag) => [...n.getElementsByTagNameNS(ns, tag)];

  /* بطاقات الصفحة: كل صندوق نص (مع نسخته الاحتياطية في mc:Fallback) بطاقة، مرتّبة من الأعلى إلى الأسفل */
  function slotsOf(nodes) {
    const groups = new Map();
    nodes.forEach((root) => q(root, WNS, "txbxContent").forEach((tb) => {
      let a = tb.parentNode; while (a && !(a.namespaceURI === MC && a.localName === "AlternateContent") && !(a.namespaceURI === WNS && a.localName === "r")) a = a.parentNode;
      const key = a || tb; if (!groups.has(key)) groups.set(key, { tbs: [], y: 0, x: 0 });
      const g = groups.get(key); g.tbs.push(tb);
      if (a) { const pv = q(a, WP, "positionV")[0], ph = q(a, WP, "positionH")[0]; g.y = pv ? Number((q(pv, WP, "posOffset")[0] || {}).textContent) || 0 : 0; g.x = ph ? Number((q(ph, WP, "posOffset")[0] || {}).textContent) || 0 : 0; }
    }));
    return [...groups.values()].sort((a, b) => a.y - b.y || a.x - b.x);
  }
  function setText(tb, text) {
    const ps = q(tb, WNS, "p"); if (!ps.length) return;
    const p = ps[0], runs = q(p, WNS, "r").filter((r) => q(r, WNS, "t").length);
    const keep = runs[0]; if (!keep) return;
    runs.slice(1).forEach((r) => r.parentNode.removeChild(r));
    const ts = q(keep, WNS, "t"); ts.slice(1).forEach((t) => t.parentNode.removeChild(t));
    ts[0].textContent = text; ts[0].setAttributeNS(XMLNS, "xml:space", "preserve");
    ps.slice(1).forEach((x) => x.parentNode.removeChild(x));
  }
  /* نسخة صفحة: أرقام الرسوم فريدة وبلا معرّفات فقرات مكرّرة */
  let nextId = 9000;
  function cleanCopy(node) {
    q(node, WP, "docPr").forEach((d) => d.setAttribute("id", String(++nextId)));
    [node, ...node.getElementsByTagName("*")].forEach((e) => { [...e.attributes].forEach((at) => { if (/^(w14:paraId|w14:textId|wp14:anchorId|wp14:editId|w:rsid\w*)$/.test(at.name)) e.removeAttribute(at.name); }); });
  }
  /* names: الأسماء بالترتيب. تُرجع { blob, pages, perPage } */
  async function fill(buf, names) {
    if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
    const zip = await window.JSZip.loadAsync(buf), part = zip.file("word/document.xml"); if (!part) throw new Error("الملف ليس مستند Word صالحاً");
    const xml = new DOMParser().parseFromString(await part.async("string"), "application/xml");
    const body = q(xml, WNS, "body")[0]; if (!body) throw new Error("تعذّرت قراءة المستند");
    const kids = [...body.childNodes].filter((c) => !(c.namespaceURI === WNS && c.localName === "sectPr"));
    const sect = [...body.childNodes].find((c) => c.namespaceURI === WNS && c.localName === "sectPr");
    const per = slotsOf(kids).length; if (!per) throw new Error("لم أجد بطاقات (صناديق نص) في الملف. ضع الاسم داخل صندوق نص في كل بطاقة.");
    const list = names.map((x) => String(x || "").trim()).filter(Boolean), pages = Math.max(1, Math.ceil(list.length / per));
    const proto = kids.map((k) => k.cloneNode(true));
    kids.forEach((k) => body.removeChild(k));
    for (let pg = 0; pg < pages; pg++) {
      const copy = proto.map((k) => k.cloneNode(true));
      if (pg) { copy.forEach(cleanCopy); const p0 = copy.find((c) => c.namespaceURI === WNS && c.localName === "p"); if (p0) { let pp = [...p0.childNodes].find((c) => c.namespaceURI === WNS && c.localName === "pPr"); if (!pp) { pp = xml.createElementNS(WNS, "w:pPr"); p0.insertBefore(pp, p0.firstChild); }
        if (![...pp.childNodes].some((c) => c.localName === "pageBreakBefore")) {   // بعد pStyle وkeepNext وkeepLines حسب ترتيب المخطط
          const last = [...pp.childNodes].filter((c) => ["pStyle", "keepNext", "keepLines"].includes(c.localName)).pop();
          pp.insertBefore(xml.createElementNS(WNS, "w:pageBreakBefore"), last ? last.nextSibling : pp.firstChild);
        } } }
      slotsOf(copy).forEach((s, i) => { const nm = list[pg * per + i] || ""; s.tbs.forEach((tb) => setText(tb, nm)); });
      copy.forEach((c) => body.insertBefore(c, sect || null));
    }
    zip.file("word/document.xml", new XMLSerializer().serializeToString(xml));
    return { blob: await zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), pages, perPage: per };
  }

  /* ===== PDF: تُرسم البطاقات من تخطيط القالب نفسه (الخلفية ومواضع الأسماء وخطها) ثم تُحوَّل صفحاتها إلى PDF ===== */
  const EMU = 9525, TW = 1 / 15;   // EMU ← px، وtwip ← px
  const num = (e) => Number((e && e.textContent) || 0) || 0;
  async function layout(buf) {
    const zip = await window.JSZip.loadAsync(buf), xml = new DOMParser().parseFromString(await zip.file("word/document.xml").async("string"), "application/xml");
    const sect = q(xml, WNS, "sectPr").pop(), pgSz = sect && q(sect, WNS, "pgSz")[0], mar = sect && q(sect, WNS, "pgMar")[0];
    const at = (e, a, d) => { const v = e && (e.getAttributeNS(WNS, a) || e.getAttribute("w:" + a)); return v == null || v === "" ? d : Number(v); };
    const pageW = at(pgSz, "w", 11906) * TW, pageH = at(pgSz, "h", 16838) * TW, mL = at(mar, "left", 1440) * TW, mT = at(mar, "top", 1440) * TW;
    /* الخلفية: صورة الترويسة (header) إن وُجدت */
    let bg = null;
    try {
      const rid = (q(sect, WNS, "headerReference")[0] || {}).getAttributeNS && q(sect, WNS, "headerReference")[0].getAttribute("r:id");
      const rels = new DOMParser().parseFromString(await zip.file("word/_rels/document.xml.rels").async("string"), "application/xml");
      const rel = [...rels.getElementsByTagName("Relationship")].find((r) => r.getAttribute("Id") === rid);
      if (rel) {
        const hp = "word/" + rel.getAttribute("Target"), hx = new DOMParser().parseFromString(await zip.file(hp).async("string"), "application/xml");
        const hr = new DOMParser().parseFromString(await zip.file(hp.replace("word/", "word/_rels/") + ".rels").async("string"), "application/xml");
        const blip = hx.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main", "blip")[0], emb = blip && blip.getAttribute("r:embed");
        const tg = [...hr.getElementsByTagName("Relationship")].find((r) => r.getAttribute("Id") === emb), ext = q(hx, WP, "extent")[0];
        if (tg) { const bytes = await zip.file("word/" + tg.getAttribute("Target")).async("base64"); bg = { url: "data:image/" + (/\.jpe?g$/i.test(tg.getAttribute("Target")) ? "jpeg" : "png") + ";base64," + bytes, w: ext ? Number(ext.getAttribute("cx")) / EMU : pageW, h: ext ? Number(ext.getAttribute("cy")) / EMU : pageH }; }
      }
    } catch (e) { bg = null; }
    const theme = zip.file("word/theme/theme1.xml") ? await zip.file("word/theme/theme1.xml").async("string") : "", tf = (/<a:font script="Arab" typeface="([^"]+)"/.exec(theme) || [])[1] || "Arial";
    const body = q(xml, WNS, "body")[0], kids = [...body.childNodes].filter((c) => !(c.namespaceURI === WNS && c.localName === "sectPr"));
    const boxes = slotsOf(kids).map((s) => {
      const anc = s.tbs[0], a = (() => { let n = anc; while (n && !(n.namespaceURI === WP && n.localName === "anchor")) n = n.parentNode; if (n) return n; let m = anc; while (m && m.localName !== "AlternateContent") m = m.parentNode; return m ? q(m, WP, "anchor")[0] : null; })();
      const ph = a && q(a, WP, "positionH")[0], pv = a && q(a, WP, "positionV")[0], ex = a && q(a, WP, "extent")[0];
      const p = q(anc, WNS, "p")[0], pp = p && q(p, WNS, "pPr")[0], rp = p && (q(p, WNS, "rPr")[0] || {}), run = p && q(p, WNS, "r")[0], rpr = (run && q(run, WNS, "rPr")[0]) || rp;
      const jc = pp && q(pp, WNS, "jc")[0], sz = rpr && q(rpr, WNS, "sz")[0], col = rpr && q(rpr, WNS, "color")[0], rf = rpr && q(rpr, WNS, "rFonts")[0];
      const ascii = rf && rf.getAttribute("w:ascii");
      return {
        x: (ph && ph.getAttribute("relativeFrom") === "page" ? 0 : mL) + num(q(ph || anc, WP, "posOffset")[0]) / EMU,
        y: (pv && pv.getAttribute("relativeFrom") === "page" ? 0 : mT) + num(q(pv || anc, WP, "posOffset")[0]) / EMU,
        w: ex ? Number(ex.getAttribute("cx")) / EMU : 253, h: ex ? Number(ex.getAttribute("cy")) / EMU : 36,
        align: jc ? ({ left: "left", right: "right", center: "center", both: "justify" })[jc.getAttribute("w:val")] || "center" : "right",
        pt: sz ? Number(sz.getAttribute("w:val")) / 2 : 11, bold: !!(rpr && q(rpr, WNS, "b").length), color: col && col.getAttribute("w:val") !== "auto" ? "#" + col.getAttribute("w:val") : "#000", font: ascii || tf,
      };
    });
    return { pageW, pageH, bg, boxes };
  }
  async function pdf(buf, names, name) {
    if (!App.pdfDirect) throw new Error("وحدة PDF غير محمّلة");
    const L = await layout(buf), per = L.boxes.length; if (!per) throw new Error("لم أجد بطاقات (صناديق نص) في الملف.");
    const list = names.map((x) => String(x || "").trim()).filter(Boolean), pages = Math.max(1, Math.ceil(list.length / per));
    const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-12000px;top:0;";
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    host.innerHTML = Array.from({ length: pages }, (_, pg) => '<div class="inv-pg" style="position:relative;overflow:hidden;background:#fff;width:' + L.pageW + "px;height:" + L.pageH + "px;" + (L.bg ? "background-image:url(" + L.bg.url + ");background-repeat:no-repeat;background-size:" + L.bg.w + "px " + L.bg.h + "px;background-position:right top;" : "") + '">'
      + L.boxes.map((b, i) => '<div style="position:absolute;box-sizing:border-box;left:' + b.x + "px;top:" + b.y + "px;width:" + b.w + "px;height:" + b.h + "px;padding:4.8px 9.6px;direction:rtl;text-align:" + b.align + ";font-family:" + esc(b.font) + ',Arial,Tahoma,sans-serif;font-size:' + b.pt + "pt;line-height:1.2;font-weight:" + (b.bold ? 700 : 400) + ";color:" + b.color + ';overflow:hidden">' + esc(list[pg * per + i] || "") + "</div>").join("") + "</div>").join("");
    document.body.appendChild(host);
    try { await document.fonts.ready; await App.pdfDirect.fromPages(host.querySelectorAll(".inv-pg"), name, { pxW: Math.round(L.pageW), pxH: Math.round(L.pageH), ptW: Math.round(L.pageW * 0.75), ptH: Math.round(L.pageH * 0.75) }); }
    finally { host.remove(); }
    return { pages, perPage: per };
  }
  App.inviteMerge = { fill, pdf, _layout: layout };
})(window.App = window.App || {});
