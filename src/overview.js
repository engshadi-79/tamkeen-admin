/* حال المشروع: شاشة واحدة بمؤشرات صفحات إدارة المشروع، وما يحتاج تدخلاً فيها، مع فتح الصفحة المعنية بضغطة.
   لا تخزّن شيئاً: تقرأ من الصفحات نفسها. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const GROUPS = { "التراخيص": "licenses", "المشتريات": "purchases", "القبول": "admissions", "التقييم": "impact", "الشهادات": "graduates", "الإعلام": "media", "اللوائح": "regulations" };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  const go = (view, label) => '<button type="button" class="ts-open" data-ov="' + view + '">' + label + "</button>";

  const needs = () => safe(() => App.coord.needs(App.ui.todayISO()), []).filter((x) => GROUPS[x.group]);

  function tiles() {
    const T = App.trackStats; if (!T) return "";
    const n = needs(), bad = (g) => n.filter((x) => x.group === g).length;
    const one = (view, title, a, b, value, unit, share, boxes, group) => {
      const k = group ? bad(group) : 0;
      return T.tile({ title, a: k ? "#9a3412" : a, b: k ? "#7c2d12" : b, n: value, unit, pct: share, boxes, last: ["تحتاج تدخلاً", k], btn: go(view, "افتح الصفحة") });
    };
    const out = [];
    const ad = safe(() => App.admissions.stats(), null), gr = safe(() => App.graduates.stats(), null), im = safe(() => App.impact.summary(), null), cu = safe(() => App.curriculum.stats(), null);
    const pu = safe(() => App.purchases.stats(), null), li = safe(() => App.licenses.stats(), null), me = safe(() => App.media.stats(), null), rg = safe(() => App.regulations.stats(), null);
    if (ad) out.push(one("admissions", "القبول", "#4338ca", "#6d28d9", ad.accepted, "مقبولاً من " + ad.seats + " مقعد", pct(ad.accepted, ad.seats), [["الطلبات", ad.apps], ["جلسات قادمة", ad.upcoming]], "القبول"));
    if (cu) out.push(one("curriculum", "المناهج والحقائب", "#115e59", "#065f46", cu.pct + "%", "اكتمال الوثائق", cu.pct, [["المسارات", cu.n], ["بلا حقيبة", cu.noBag]], null));
    if (im) out.push(one("impact", "قياس الأثر", "#075985", "#1e40af", im.imp == null ? "—" : (im.imp >= 0 ? "+" : "") + im.imp + "%", "نسبة التحسن", null, [["الرضا", im.sat ? (Math.round(im.sat * 100) / 100) : "—"], ["المسارات", im.tracks]], "التقييم"));
    if (gr) out.push(one("graduates", "الشهادات", "#166534", "#14532d", gr.delivered, "سُلّمت من " + gr.completed + " خريج", pct(gr.delivered, gr.completed), [["بانتظار الطباعة", gr.toPrint], ["بانتظار التسليم", gr.toDeliver]], "الشهادات"));
    if (pu) out.push(one("purchases", "المشتريات", "#475569", "#334155", pu.wait + pu.run, "طلباً قيد الإجراء", null, [["بانتظار الموافقة", pu.wait], ["متأخرة التوريد", pu.late]], "المشتريات"));
    if (li) out.push(one("licenses", "التراخيص", "#0f766e", "#115e59", li.ok, "وثيقة سارية من " + li.n, pct(li.ok, li.n), [["تنتهي قريباً", li.soon], ["منتهية", li.bad]], "التراخيص"));
    if (me) out.push(one("media", "الإعلام", "#be185d", "#9d174d", me.sent, "تسليماً من " + me.dels, pct(me.sent, me.dels), [["متأخرة", me.late], ["المنشور", me.pub]], "الإعلام"));
    if (rg) out.push(one("regulations", "اللوائح والتعميمات", "#7e22ce", "#6b21a8", rg.all, "وثيقة سارية", null, [["توقيع ناقص", rg.openAck], ["مراجعة", rg.rev]], "اللوائح"));
    return T.section("ov-stats", "حال المشروع", "المربع البرتقالي فيه ما يحتاج تدخلاً", out, "تنبيهات الصفحات <b>" + n.length + "</b>");
  }
  function list() {
    const n = needs(), rank = { bad: 0, warn: 1, info: 2 };
    n.sort((a, b) => (rank[a.tone] ?? 3) - (rank[b.tone] ?? 3));
    return '<div class="card"><h3>ما يحتاج تدخلاً</h3>' + (n.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="ov-list"><thead><tr><th>القسم</th><th>البند</th><th>التفاصيل</th><th></th></tr></thead><tbody>'
      + n.map((x) => '<tr><td>' + esc(x.group) + '</td><td class="' + (x.tone === "bad" ? "sf-warn" : "") + '"><b>' + esc(x.title) + "</b></td><td>" + esc(x.sub) + '</td><td><button type="button" class="btn secondary small" data-ov="' + GROUPS[x.group] + '">افتح</button></td></tr>').join("")
      + "</tbody></table></div>" : "<p>لا شيء يحتاج تدخلاً في صفحات المشروع الآن.</p>") + "</div>";
  }
  function render() { const box = $("ov-body"); if (box) box.innerHTML = tiles() + list() + (App.trackHub ? safe(() => App.trackHub.html(), "") : ""); }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-ov]"); if (!b) return;
    const t = document.querySelector('#primary-nav [data-view="' + b.dataset.ov + '"]'); if (t) t.click();
  });
  App.overview = { render, needs };
})(window.App = window.App || {});
