/* بطاقة المسار: مصدر واحد لأعداد كل مسار ومرحلة.
   الرقم الواحد يُدخَل أو يُجلب في أكثر من صفحة (القبول، الشهادات والخريجون، المناهج والحقائب، وقراءة المركز).
   هذه الوحدة لا تخزّن شيئاً: تجمعها من الصفحات نفسها وتقارنها، وتسدّ الخانات الفارغة من أوثق مصدر
   (المركز ثم القبول ثم الشهادات ثم المناهج)، ولا تغيّر أبداً خانة فيها قيمة. أعداد فقط بلا أسماء. */
(function (App) {
  "use strict";
  const STAGES = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة"];
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
  const key = (t) => (App.fill && App.fill.tk ? App.fill.tk(t) : String(t || ""));
  const short = (t) => String(t || "").replace(/\s*المرحلة.*$/, "").replace(/^مسار\s*/, "").trim();

  const admRows = () => safe(() => App.admissions.rows(), []);
  const gradRows = () => safe(() => App.graduates.rows(), []);
  const curRows = () => safe(() => App.curriculum.list(), []);
  /* أعداد المركز: { المرحلة: { اسم المسار: {m,f,u} } } من آخر قراءة محفوظة */
  const centerStages = () => safe(() => ((App.store.get().centerSummary || {}).sex || {}).stages || {}, {});

  /* كل (مسار، مرحلة) فيها رقم في أي مصدر؛ لكل واحد مصادره وما يخالف بعضه */
  function cards() {
    const map = new Map();
    const at = (track, stage) => {
      const k = key(track); if (!k || !stage) return null;
      const id = k + "|" + stage;
      if (!map.has(id)) map.set(id, { id, key: k, track: short(track), stage, adm: null, grad: null, cur: null, cen: 0, seats: 0 });
      return map.get(id);
    };
    admRows().forEach((x) => { const c = at(x.track, x.stage); if (c) { c.adm = x; c.seats = num(x.seats); c.track = short(x.track); } });
    gradRows().forEach((x) => { const c = at(x.track, x.stage); if (c) c.grad = x; });
    const cur = curRows();
    cur.forEach((x) => STAGES.forEach((s, i) => { if (num(x["n" + (i + 1)])) at(x.track, s); }));
    /* قراءة المركز تخصّ المرحلة الحالية وحدها: أكبر المراحل عدداً؛ وما سواها بقايا قليلة من مراحل سابقة لا يُعتمد عليها */
    const cs = centerStages(), tot = (st) => Object.values(cs[st] || {}).reduce((a, v) => a + num(v.m) + num(v.f) + num(v.u), 0);
    const now = STAGES.filter((st) => tot(st) > 0).sort((x, y) => tot(y) - tot(x))[0];
    if (now) Object.keys(cs[now] || {}).forEach((t) => {
      const v = cs[now][t], n = num(v.m) + num(v.f) + num(v.u);
      if (n) { const c = at(t, now); if (c) c.cen = n; }
    });
    return [...map.values()].map((c) => {
      const i = STAGES.indexOf(c.stage) + 1;
      c.cur = cur.find((x) => key(x.track) === c.key) || null;
      c.v = {
        accepted: c.adm ? num(c.adm.accepted) : 0,
        enrolled: c.grad ? num(c.grad.enrolled) : 0,
        curN: c.cur ? num(c.cur["n" + i]) : 0,
        center: c.cen,
      };
      const vals = [["القبول: المقبولون", c.v.accepted], ["الشهادات: المسجَّلون", c.v.enrolled], ["المناهج: المتدربون", c.v.curN], ["المركز", c.v.center]].filter((p) => p[1]);
      c.vals = vals;
      c.conflict = new Set(vals.map((p) => p[1])).size > 1;
      return c;
    }).sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || a.track.localeCompare(b.track, "ar"));
  }

  /* خطة السدّ: لا تُلمس خانة فيها قيمة. الأولوية: المركز ثم القبول ثم الشهادات ثم المناهج */
  function plan() {
    const out = [];
    cards().forEach((c) => {
      const i = STAGES.indexOf(c.stage) + 1, v = c.v, changes = [], ops = [];
      const best = (...xs) => xs.find((n) => n > 0) || 0;
      if (c.adm && !v.accepted) { const n = best(v.center); if (n) { changes.push("القبول ← المقبولون " + n + " (من المركز)"); ops.push(() => { c.adm.accepted = n; }); } }
      if (c.grad && !v.enrolled) { const n = best(v.center, v.accepted, v.curN); if (n) { changes.push("الشهادات ← المسجَّلون " + n); ops.push(() => { c.grad.enrolled = n; }); } }
      if (c.cur && !v.curN) { const n = best(v.center, v.accepted, v.enrolled); if (n) { changes.push("المناهج ← متدربو " + c.stage + " " + n); ops.push(() => { c.cur["n" + i] = n; }); } }
      if (changes.length) out.push({ title: c.track + " — " + c.stage, note: "", changes, apply: () => ops.forEach((f) => f()) });
    });
    return out;
  }

  /* تنبيهات «ما يحتاجني اليوم»: رقم المسار نفسه مختلف بين صفحتين */
  function alerts() {
    return cards().filter((c) => c.conflict).map((c) => ({
      tone: "warn", title: "أرقام " + c.track + " (" + c.stage + ") متعارضة", sub: c.vals.map((p) => p[0] + " " + p[1]).join(" · "),
    }));
  }

  /* اقتراح سدّ: يظهر في «ما يحتاجني اليوم» متى صارت في بطاقات المسارات خانات فارغة يمكن سدّها من مصدر آخر */
  function fillAlert() {
    const n = plan().length;
    return n ? { tone: "info", title: n + " مساراً فيه خانات فارغة يمكن سدّها من أعداد المركز والقبول", sub: "افتح «حال المشروع» واضغط «سدّ الخانات الفارغة»" } : null;
  }

  function html() {
    const l = cards();
    if (!l.length) return "";
    const fill = plan().length;
    const cell = (n, c) => (n ? '<td class="' + (c.conflict ? "sf-warn" : "") + '">' + n + "</td>" : "<td>—</td>");
    return '<div class="card" id="th-card"><h3>بطاقة المسار — مصدر واحد للأعداد</h3>'
      + '<p class="cc-note">الرقم نفسه يظهر في القبول والشهادات والمناهج وقراءة المركز. اللون البرتقالي يعني أن الصفحات تختلف عليه، وسدّ الفراغ لا يغيّر أي خانة فيها قيمة.</p>'
      + '<div class="ar-grid-wrap"><table class="ar-grid sa-grid"><thead><tr><th>المسار</th><th>المرحلة</th><th>المقاعد</th><th>المقبولون</th><th>المركز</th><th>مسجَّلو الشهادات</th><th>متدربو الحقيبة</th></tr></thead><tbody>'
      + l.map((c) => "<tr><td><b>" + esc(c.track) + "</b></td><td>" + esc(c.stage) + "</td>" + cell(c.seats, { conflict: false }) + cell(c.v.accepted, c) + cell(c.v.center, c) + cell(c.v.enrolled, c) + cell(c.v.curN, c) + "</tr>").join("")
      + "</tbody></table></div>"
      + '<div class="btn-row"><button type="button" class="btn" data-th="fill" ' + (fill ? "" : "disabled") + ">سدّ الخانات الفارغة من المصادر" + (fill ? " (" + fill + ")" : "") + "</button></div></div>";
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-th='fill']"); if (!b) return;
    App.fill.preview(plan(), () => { if (App.overview) App.overview.render(); });
  });

  App.trackHub = { cards, plan, alerts, fillAlert, html };
})(window.App = window.App || {});
