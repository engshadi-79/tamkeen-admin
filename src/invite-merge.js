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
  App.inviteMerge = { fill };
})(window.App = window.App || {});
