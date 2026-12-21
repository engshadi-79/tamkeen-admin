/* نافذة اليوم الخارجية: مهام اليوم، وما يجب الانتباه له غداً (المهارات الحياتية وغيرها).
   تُفتح بزر في لوحة المنسق نافذةً صغيرة تبقى فوق باقي النوافذ (Picture-in-Picture) إن دعمها المتصفح، وإلا نافذة عادية.
   تتجدد كل نصف دقيقة وهي مفتوحة؛ والضغط على بند يفتح صفحته في الموقع. بلا أسماء متدربين: عناوين ومواعيد فقط. */
(function (App) {
  "use strict";
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return iso(d); };
  const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  let win = null, timer = 0;

  /* ما يخص اليوم، وما يخص الغد ولم يظهر في اليوم؛ جلسات المهارات الحياتية تؤخذ لغدها مباشرة */
  function data() {
    const d = today(), t = tomorrow();
    const now = (App.coord.needs(d) || []).filter((x) => x.tone !== "info");
    const keys = new Set(now.map((x) => x.key));
    const next = (App.coord.needs(t) || []).filter((x) => x.tone !== "info" && !keys.has(x.key) && x.group !== "المهارات الحياتية");
    const ls = App.lifeSkills ? App.lifeSkills.list().filter((x) => !x.done && x.date === t).map((x) => ({ group: "المهارات الحياتية", tone: "warn", title: "جلسة " + x.track + (x.time ? " (" + x.time + ")" : ""), sub: "غداً " + WD[new Date(t + "T12:00:00").getDay()] + (x.note ? " · " + x.note : ""), href: "#coord", key: "ls:" + x.id })) : [];
    return { d, t, now, next: ls.concat(next) };
  }
  const list = (items, empty) => items.length ? "<ul>" + items.map((x) => '<li class="' + x.tone + '" data-href="' + esc(x.href || "") + '"><span class="g">' + esc(x.group) + "</span><b>" + esc(x.title) + "</b>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</li>").join("") + "</ul>" : '<p class="empty">' + empty + "</p>";
  function body() {
    const o = data(), time = new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" });
    return "<header><h1>نافذة اليوم</h1><small>" + WD[new Date().getDay()] + " · " + esc(o.d) + " · آخر تحديث " + esc(time) + "</small></header>"
      + "<h2>اليوم <em>" + o.now.length + "</em></h2>" + list(o.now, "✔ لا شيء يحتاجك اليوم.")
      + "<h2>للانتباه غداً <em>" + o.next.length + "</em></h2>" + list(o.next, "لا شيء لغد.");
  }
  const CSS = "body{margin:0;padding:10px;font:14px Tahoma,Arial,sans-serif;background:#f8fafc;color:#0f172a}header h1{margin:0;font-size:18px}header small{color:#64748b}h2{font-size:15px;margin:14px 0 6px;border-bottom:2px solid #cbd5e1;padding-bottom:3px}h2 em{font-style:normal;background:#1e40af;color:#fff;border-radius:10px;padding:0 8px;font-size:12px}ul{list-style:none;margin:0;padding:0}li{background:#fff;border-radius:8px;padding:7px 10px;margin:5px 0;border-right:5px solid #94a3b8;cursor:pointer;display:flex;flex-direction:column;gap:2px}li.bad{border-color:#dc2626}li.warn{border-color:#d97706}li small{color:#475569}li .g{font-size:11px;color:#64748b}.empty{color:#166534;margin:4px 0}";
  function paint() {
    if (!win || win.closed) { clearInterval(timer); timer = 0; win = null; return; }
    try { win.document.body.innerHTML = body(); } catch (e) { /* التجديد القادم يعيد المحاولة */ }
  }
  async function open() {
    if (win && !win.closed) { try { win.focus(); } catch (e) { /* لا شيء */ } return paint(); }
    try {
      if (window.documentPictureInPicture) win = await window.documentPictureInPicture.requestWindow({ width: 400, height: 640 });
    } catch (e) { win = null; }
    if (!win) win = window.open("", "tamkeen-today", "width=420,height=680,popup=yes");
    if (!win) return App.ui.toast("المتصفح منع النافذة. اسمح بالنوافذ المنبثقة لهذا الموقع.");
    const doc = win.document; doc.open(); doc.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>نافذة اليوم</title><style>' + CSS + "</style></head><body></body></html>"); doc.close();
    doc.addEventListener("click", (e) => { const li = e.target.closest && e.target.closest("[data-href]"); if (!li) return; const h = li.dataset.href; try { window.focus(); if (h) window.location.hash = h.replace(/^#/, "#"); } catch (err) { /* لا شيء */ } });
    paint(); clearInterval(timer); timer = setInterval(paint, 30000);
  }
  App.todayWindow = { open, data, body };
})(window.App = window.App || {});
