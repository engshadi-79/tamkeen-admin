/* «ابدأ يومك» أعلى لوحة المنسق: خطوات اليوم بالترتيب، ولكل ناقص زر واحد ينجزه. لا يقرأ من نظام المركز إلا بضغطة. */
(function (App) {
  "use strict";
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const safe = (fn, or) => { try { return fn(); } catch (e) { console.warn("coord-day", e); return or; } };
  const store = () => App.store.get();
  const FIX = { "دوام الموظفين": "افتح الدوام", "التقرير الإداري": "اكتب يومك", "حضور المسارات": "اجلب الآن", "الاستبيانات والتعهدات": "اجلب الآن", "تطابق الأرقام": "صحّح", "طلبات الدعم والقرارات": "اكتبها", "جرد المسارات": "ذكّرهم" };

  function steps(day) {
    const dt = day || iso(new Date()), w = new Date(dt + "T12:00:00").getDay(), out = [];
    if (w === 5) return out;
    safe(() => App.admDay.ready(dt).forEach((x) => out.push({ label: x.label, ok: x.ok, why: x.why, act: x.ok ? "" : "fix", btn: FIX[x.label] || "افتح" })));
    safe(() => { const n = App.hospitality.spentOn(dt.slice(0, 7), dt); out.push({ label: "الضيافة", ok: n > 0, why: n > 0 ? "" : "لم يُكتب عدد اليوم", act: "go", to: "hospitality", btn: "اكتب العدد" }); });
    safe(() => { const A = App.admReports._core.ARCH(), l = ["AR-F01", "PR-F01"].map((id) => A[id + "|" + dt]), ok = l.every((e) => e && App.admReports._core.isApproved(e.d)); out.push({ label: "اعتماد التقريرين", ok, why: l.some((e) => !e) ? "يُعتمدان بعد إنشائهما" : "لم يُعتمدا بعد", act: l.every(Boolean) ? "approve" : "", btn: "عاين واعتمد" }); });
    safe(() => { const b = App.backupBox.age(); out.push({ label: "النسخة الاحتياطية الأسبوعية", ok: b != null && b < 7, why: b == null ? "لم تُنزَّل بعد" : "مضى عليها " + b + " يوماً", act: "backup", btn: "نزّلها" }); });
    return out;
  }
  function html() {
    const dt = iso(new Date()), l = steps(dt), done = l.filter((x) => x.ok).length;
    const name = new Intl.DateTimeFormat("ar-PS-u-nu-latn", { weekday: "long", day: "numeric", month: "numeric" }).format(new Date());
    if (!l.length) return '<div class="card cd-day"><h3>ابدأ يومك — ' + esc(name) + "</h3><p>اليوم عطلة.</p></div>";
    const fail = safe(() => App.gatherLog.failing(Date.now() - 864e5), []);
    return '<div class="card cd-day" id="cd-day"><div class="cd-head"><h3>ابدأ يومك — ' + esc(name) + "</h3><b>" + done + " من " + l.length + '</b></div><div class="cd-bar"><i style="width:' + Math.round((done / l.length) * 100) + '%"></i></div><ul>'
      + l.map((x) => '<li class="' + (x.ok ? "ok" : "no") + '"><span class="cd-mark">' + (x.ok ? "✓" : "○") + "</span><span><b>" + esc(x.label) + "</b>" + (x.why && !x.ok ? "<small>" + esc(x.why) + "</small>" : "") + "</span>" + (!x.ok && x.act ? '<button type="button" class="btn small" data-cd="' + x.act + '" data-label="' + esc(x.label) + '" data-to="' + (x.to || "") + '">' + esc(x.btn) + "</button>" : "") + "</li>").join("")
      + "</ul>" + (fail.length ? '<p class="cc-alert warn">آخر جلب لم ينجح: ' + esc(fail[0].what) + " — " + esc(fail[0].err) + ' <button type="button" class="btn secondary small" data-co-tab="gather">سجل الجلب</button></p>' : "") + "</div>";
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-cd]"); if (!b) return;
    const dt = iso(new Date()), act = b.dataset.cd;
    if (act === "go") location.hash = b.dataset.to;
    else if (act === "approve") App.admTabs.compare(dt);
    else if (act === "backup") App.backupBox.download();
    else if (act === "fix") {
      if (b.dataset.label !== "دوام الموظفين" && b.dataset.label !== "جرد المسارات") {
        document.querySelector('.nav button[data-view="admreports"]').click();
        if (b.dataset.label === "التقرير الإداري") { App.admTabs.go("today"); App.admDay._load(dt); }
      }
      App.admTabs.fix(b.dataset.label, dt);
    }
  });
  App.coordDay = { html, steps };
})(window.App = window.App || {});
