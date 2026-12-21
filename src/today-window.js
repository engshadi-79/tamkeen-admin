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
    const now = (App.coord.needs(d) || []).filter((x) => x.tone !== "info" && !(x.group === "المهارات الحياتية" && /^غداً/.test(x.sub)));
    const keys = new Set(now.map((x) => x.key));
    const next = (App.coord.needs(t) || []).filter((x) => x.tone !== "info" && !keys.has(x.key) && x.group !== "المهارات الحياتية");
    const ls = App.lifeSkills ? App.lifeSkills.list().filter((x) => !x.done && x.date === t).map((x) => ({ group: "المهارات الحياتية", tone: "warn", title: "جلسة " + x.track + (x.time ? " (" + x.time + ")" : ""), sub: "غداً " + WD[new Date(t + "T12:00:00").getDay()] + (x.note ? " · " + x.note : ""), href: "#coord", key: "ls:" + x.id })) : [];
    return { d, t, now, next: ls.concat(next) };
  }
  const ICON = { "المهارات الحياتية": "🧠", "الخطة": "🗓", "الوارد": "📥", "المهام": "✅", "المتكررة": "🔁", "المشكلات": "⚠️", "التقارير": "📊", "التراخيص": "🪪", "المشتريات": "🛒", "القبول": "🎯", "الإعلام": "📣", "المتدربون": "👥", "الموظفون": "🧑‍💼", "الجرد": "📦", "الاحتفالات": "🎉", "اللوائح": "📜", "الشهادات": "🎓", "التقييم": "📈" };
  const list = (items, empty) => items.length ? '<div class="list">' + items.map((x) => '<div class="card ' + x.tone + '" data-href="' + esc(x.href || "") + '"><span class="ic">' + (ICON[x.group] || "•") + '</span><div class="tx"><b>' + esc(x.title) + "</b>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + '</div><span class="tag">' + esc(x.group) + "</span></div>").join("") + "</div>" : '<div class="empty">' + empty + "</div>";
  function body() {
    const o = data(), time = new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" }), urgent = o.now.filter((x) => x.tone === "bad").length;
    const date = new Date().toLocaleDateString("ar", { day: "numeric", month: "long" });
    return '<header><div><h1>نافذة اليوم</h1><p>' + WD[new Date().getDay()] + " " + esc(date) + '</p></div><div class="stats"><span><b>' + o.now.length + "</b>اليوم</span><span class=\"r\"><b>" + urgent + "</b>عاجل</span><span><b>" + o.next.length + "</b>غداً</span></div></header>"
      + '<main><h2><i></i>اليوم</h2>' + list(o.now, "✔ لا شيء يحتاجك اليوم") + '<h2 class="nx"><i></i>للانتباه غداً</h2>' + list(o.next, "لا شيء لغد") + '</main><footer>آخر تحديث ' + esc(time) + " · تتجدد تلقائياً</footer>";
  }
  const CSS = ":root{color-scheme:light dark;--bg:#f1f5f9;--card:#fff;--tx:#0f172a;--mut:#64748b;--line:#e2e8f0}@media(prefers-color-scheme:dark){:root{--bg:#0b1220;--card:#162033;--tx:#e8eefc;--mut:#94a3b8;--line:#25324a}}"
    + "*{box-sizing:border-box}body{margin:0;font:14px/1.5 'Segoe UI',Tahoma,Arial,sans-serif;background:var(--bg);color:var(--tx)}"
    + "header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 16px 18px;background:linear-gradient(135deg,#1e40af,#7c3aed);color:#fff;border-radius:0 0 22px 22px;box-shadow:0 8px 24px #1e40af44}"
    + "h1{margin:0;font-size:20px;font-weight:800}header p{margin:2px 0 0;opacity:.85;font-size:13px}.stats{display:flex;gap:6px}.stats span{background:#ffffff26;backdrop-filter:blur(6px);border-radius:12px;padding:5px 10px;text-align:center;font-size:11px;min-width:54px}.stats b{display:block;font-size:18px;line-height:1.1}.stats .r{background:#ef4444cc}"
    + "main{padding:6px 14px 4px}h2{display:flex;align-items:center;gap:8px;font-size:14px;margin:18px 2px 8px;color:var(--mut);font-weight:700}h2 i{width:8px;height:8px;border-radius:50%;background:#2563eb}h2.nx i{background:#f59e0b}"
    + ".list{display:flex;flex-direction:column;gap:8px}.card{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;cursor:pointer;position:relative;overflow:hidden;transition:transform .12s,box-shadow .12s}.card:hover{transform:translateY(-1px);box-shadow:0 6px 16px #0f172a1f}"
    + ".card:before{content:'';position:absolute;inset:0 auto 0 0;width:4px;background:#94a3b8}.card.bad:before{background:#ef4444}.card.warn:before{background:#f59e0b}"
    + ".ic{font-size:20px;width:38px;height:38px;display:grid;place-items:center;border-radius:11px;background:var(--bg);flex:none}.card.bad .ic{background:#ef444422}.card.warn .ic{background:#f59e0b22}"
    + ".tx{flex:1;min-width:0}.tx b{display:block;font-size:13.5px;font-weight:700}.tx small{display:block;color:var(--mut);font-size:12px}.tag{font-size:10.5px;color:var(--mut);background:var(--bg);border-radius:20px;padding:2px 8px;white-space:nowrap;align-self:flex-start}"
    + ".empty{background:var(--card);border:1px dashed var(--line);border-radius:14px;padding:14px;text-align:center;color:#16a34a}footer{text-align:center;color:var(--mut);font-size:11px;padding:14px}";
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
