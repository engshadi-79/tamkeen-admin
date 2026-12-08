/* «مكتب المركز»: رسم متساوي القياس للمسارات والعاملين بحالتهم من بيانات تمكين المحفوظة (للمدير وحده).
   لا يقرأ شيئاً من نظام المركز؛ يعرض ما وصل التطبيق فقط. */
(function () {
  const App = window.App = window.App || {};
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const NL = String.fromCharCode(10);
  const core = () => App.admReports._core;
  const lines = (v) => String(v || "").split(NL).map((x) => x.trim()).filter(Boolean);
  const norm = (s) => String(s || "").replace(/^مسار\s+/, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  const same = (a, b) => !!a && !!b && (norm(a).includes(norm(b)) || norm(b).includes(norm(a)));
  const cut = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + "…" : String(s));
  const COLOR = { ok: "#22c55e", wait: "#f59e0b", bad: "#ef4444", idle: "#94a3b8" };
  const SHIRTS = ["#0ea5e9", "#a855f7", "#f97316", "#14b8a6", "#ec4899", "#eab308", "#6366f1", "#10b981"];

  /* ===== البيانات ===== */
  const invLocs = () => (App.store.get().invLocs || []).filter((l) => l.type === "track");
  const invCount = (date, loc) => (App.store.get().invCounts || []).find((c) => c.id === date + "|" + loc);
  function attendanceOf(track) {
    const list = Object.values(core().ARCH()).filter((e) => e.id === "PR-F01").sort((a, b) => b.date.localeCompare(a.date));
    for (const e of list) {
      const r = ((e.d.tables || {}).t1 || []).find((x) => /^تدريب مسار/.test(String(x[1] || "")) && same(String(x[1]).replace(/^تدريب\s+/, ""), track));
      if (r && String(r[4] || "").trim()) return { present: r[4], target: r[3], date: e.date };
    }
    return null;
  }
  function trackDesks(today) {
    let names = lines(core().HDR().trackOrder);
    if (!names.length) names = invLocs().map((l) => l.name);
    return names.map((name, i) => {
      const loc = invLocs().find((l) => same(l.name, name)), items = loc ? (App.store.get().invItems || []).filter((x) => x.loc === loc.id && x.active !== false).length : 0;
      const c = loc && invCount(today, loc.id), sent = !!(c && c.done && (c.done.m || c.done.e)), att = attendanceOf(name);
      const pct = att && +att.target ? Math.round((+att.present / +att.target) * 100) : null;
      return { kind: "track", loc: loc ? loc.id : "", title: norm(name) === "" ? name : name.replace(/^مسار\s+/, ""), shirt: SHIRTS[i % SHIRTS.length],
        sub: att ? "حضور " + att.present + "/" + att.target + (att.date === today ? "" : " (" + +att.date.slice(8) + "/" + +att.date.slice(5, 7) + ")") : "لا أرقام حضور",
        status: !items ? "بلا أصناف جرد" : sent ? "أرسل الجرد" : "لم يرسل الجرد", tone: !items ? "idle" : sent ? "ok" : "wait", low: pct != null && pct < +(core().HDR().attMin || 70) };
    });
  }
  function staffDesks(today) {
    const SA = App.staffAtt; if (!SA) return [];
    const off = new Date(today + "T12:00:00").getDay() === 5 || SA.holiday(today), r = SA.get(today);
    return SA.roster().map((name, i) => {
      const mk = (r && r.marks[name]) || {};
      const [status, tone] = off ? ["عطلة", "idle"] : mk.s === "غياب" ? ["غائب", "bad"] : mk.s === "إجازة" ? ["إجازة", "wait"] : mk.s === "تأخير" ? ["متأخر", "wait"] : ["حاضر", "ok"];
      return { kind: "staff", title: name.split(/\s+/).slice(0, 2).join(" "), full: name, sub: mk.r || "", status, tone, shirt: SHIRTS[(i + 3) % SHIRTS.length], away: tone === "bad" || status === "إجازة" || off };
    });
  }
  function waiting(today) {
    const out = [], friday = new Date(today + "T12:00:00").getDay() === 5;
    if (!friday && App.admDay) App.admDay.ready(today).filter((x) => !x.ok).forEach((x) => out.push({ tone: "wait", text: "تقرير اليوم: " + x.label, go: "today" }));
    core().lateList().slice(0, 5).forEach((x) => out.push({ tone: "bad", text: x.text, go: "late", key: x.id + "|" + x.date }));
    const inv = App.inventory && App.inventory.daySummary(today);
    if (inv) inv.short.forEach((s) => out.push({ tone: "bad", text: "نقص في جرد " + s.loc + ": " + s.items.join("، "), go: "inventory" }));
    if (App.admDay) App.admDay.pending(today).slice(0, 3).forEach((i) => out.push({ tone: "idle", text: "معلّق " + (i.age ? "منذ " + i.age + " يوم: " : ": ") + i.work.split(":")[0], go: "today" }));
    return out;
  }
  function feed() {
    const st = App.store.get(), out = [], locName = (id) => ((st.invLocs || []).find((l) => l.id === id) || {}).name || "";
    Object.values(core().ARCH()).forEach((e) => { const t = App.admReports.TPLS.find((x) => x.id === e.id); if (e.savedAt > 1e12 && t) out.push({ at: e.savedAt, text: (e.d.approved ? "اعتُمد " : "حُفظ ") + t.t + " (" + e.date + ")" }); });
    (st.invCounts || []).forEach((c) => Object.keys(c.done || {}).forEach((s) => { if (c.done[s]) out.push({ at: c.done[s], text: "أُرسل جرد " + (s === "m" ? "الصباح" : "المساء") + ": " + locName(c.loc) }); }));
    (st.staffDays || []).forEach((r) => { if (+r.stamp > 1e12) out.push({ at: +r.stamp, text: "سُجّل دوام " + r.id }); });
    (st.invMoves || []).slice(0, 30).forEach((m) => { if (m.ts) out.push({ at: m.ts, text: "حركة مخزن: " + (m.itemName || "") }); });
    return out.sort((a, b) => b.at - a.at).slice(0, 9);
  }

  /* ===== الرسم ===== */
  const W = 118, H = 59;   // نصف عرض وارتفاع بلاطة الأرضية
  const pt = (x, y) => [(y - x) * W, (x + y) * H];   // محور x يتجه يساراً (العربية: يبدأ من اليمين)
  const poly = (pts, fill, extra) => '<polygon points="' + pts.map((p) => p.join(",")).join(" ") + '" fill="' + fill + '"' + (extra || "") + "/>";
  function box(cx, cy, w, h, z, top, left, right) {
    const a = [cx, cy - h / 2 - z], b = [cx + w / 2, cy - z], c = [cx, cy + h / 2 - z], d = [cx - w / 2, cy - z];
    return poly([d, c, [c[0], c[1] + z], [d[0], d[1] + z]], left) + poly([c, b, [b[0], b[1] + z], [c[0], c[1] + z]], right) + poly([a, b, c, d], top);
  }
  function desk(it, i, x, y) {
    const [cx, cy] = pt(x, y), boss = it.kind === "boss";
    const person = it.away ? '<ellipse cx="' + cx + '" cy="' + (cy - 20) + '" rx="13" ry="6" fill="none" stroke="#475569" stroke-dasharray="3 3"/>'
      : '<rect x="' + (cx - 13) + '" y="' + (cy - 70) + '" width="26" height="40" rx="11" fill="' + it.shirt + '"/><circle cx="' + cx + '" cy="' + (cy - 81) + '" r="11" fill="#e8b58c"/>';
    return '<g class="of-desk" data-of="' + i + '" tabindex="0" role="button" aria-label="' + esc(it.title + "، " + it.status) + '">'
      + poly([[cx, cy - 36], [cx + 72, cy], [cx, cy + 36], [cx - 72, cy]], "transparent", ' class="of-tile" stroke="' + COLOR[it.tone] + '"')
      + person
      + box(cx, cy + 4, boss ? 112 : 92, boss ? 52 : 44, 26, "#e2e8f0", "#94a3b8", "#cbd5e1")
      + poly([[cx - 18, cy - 26], [cx + 14, cy - 12], [cx + 14, cy - 40], [cx - 18, cy - 54]], "#1e293b")
      + poly([[cx - 14, cy - 29], [cx + 10, cy - 19], [cx + 10, cy - 37], [cx - 14, cy - 47]], COLOR[it.tone], ' opacity=".55"')
      + "</g>";
  }
  function label(it, i, x, y) {
    const [cx, cy] = pt(x, y), h = it.sub ? 70 : 48, top = cy - 98 - h, w = 204;
    return '<g class="of-label" data-of="' + i + '">'
      + '<rect x="' + (cx - w / 2) + '" y="' + top + '" width="' + w + '" height="' + h + '" rx="11" fill="#0b1437" stroke="' + (it.low ? COLOR.bad : "#334155") + '"/>'
      + '<text x="' + cx + '" y="' + (top + 21) + '" class="of-t">' + esc(cut(it.title, 22)) + "</text>"
      + (it.sub ? '<text x="' + cx + '" y="' + (top + 41) + '" class="of-s"' + (it.low ? ' style="fill:#fca5a5"' : "") + ">" + esc(cut(it.sub, 24)) + "</text>" : "")
      + '<text x="' + cx + '" y="' + (top + h - 9) + '" class="of-st" style="fill:' + COLOR[it.tone] + '">● ' + esc(it.status) + "</text></g>";
  }
  let items = [];
  function scene(tracks, staff, boss) {
    const per = Math.max(4, Math.min(6, tracks.length || 5)), placed = [];
    tracks.forEach((t, i) => placed.push([t, (i % per) * 1.25, Math.floor(i / per) * 1.35]));
    const base = Math.ceil(Math.max(1, tracks.length) / per) * 1.35 + 0.35;
    staff.forEach((s, i) => placed.push([s, (i % per) * 1.25, base + Math.floor(i / per) * 1.25]));
    const rows = Math.ceil(staff.length / per);
    placed.push([boss, (per - 1) * 1.25 / 2, base + rows * 1.25 + 0.35]);
    items = placed.map((p) => p[0]);
    const maxX = (per - 1) * 1.25 + 0.75, maxY = base + rows * 1.25 + 1.05;
    const floor = [pt(-0.75, -0.75), pt(maxX, -0.75), pt(maxX, maxY), pt(-0.75, maxY)];
    const xs = floor.map((p) => p[0]), ys = floor.map((p) => p[1]);
    const vb = [Math.min(...xs) - 30, Math.min(...ys) - 100, Math.max(...xs) - Math.min(...xs) + 60, Math.max(...ys) - Math.min(...ys) + 130];
    const order = placed.map((p, i) => [p, i]).sort((a, b) => a[0][1] + a[0][2] - (b[0][1] + b[0][2]));
    return '<svg width="100%" viewBox="' + vb.join(" ") + '" role="group" aria-label="مكتب المركز">'
      + poly(floor, "#1b2a5e", ' stroke="#3b4a7f"') + poly([floor[3], floor[2], [floor[2][0], floor[2][1] + 16], [floor[3][0], floor[3][1] + 16]], "#131f47")
      + order.map(([p, i]) => desk(p[0], i, p[1], p[2])).join("") + order.map(([p, i]) => label(p[0], i, p[1], p[2])).join("") + "</svg>";
  }

  function render() {
    const host = $("of-body"); if (!host || !App.admReports) return;
    const today = App.ui.todayISO(), tracks = trackDesks(today), staff = staffDesks(today), todo = waiting(today), log = feed();
    const boss = { kind: "boss", title: "مكتبك", sub: todo.length ? todo.length + " بانتظارك" : "", status: todo.length ? "بانتظارك" : "كل شيء تمام", tone: todo.length ? "wait" : "ok", shirt: "#d4af37" };
    const here = staff.filter((s) => !s.away).length, withInv = tracks.filter((t) => t.tone !== "idle"), sent = withInv.filter((t) => t.tone === "ok").length;
    const chip = (label0, value) => "<span><b>" + value + "</b> " + label0 + "</span>";
    const when = (at) => new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(at));
    host.innerHTML = '<div class="of-top">' + chip("العاملون الحاضرون", here + "/" + staff.length) + chip("مسارات أرسلت الجرد", sent + "/" + withInv.length) + chip("تقارير متأخرة", core().lateList().length) + chip("بانتظارك", todo.length)
      + '<button type="button" class="of-btn" data-of-act="full">⛶ ملء الشاشة</button></div>'
      + '<div class="of-main"><div class="of-stage">' + scene(tracks, staff, boss) + (staff.length ? "" : '<p class="of-note">أضف أسماء العاملين من صفحة «دوام الموظفين» ليظهروا هنا.</p>') + "</div>"
      + '<aside class="of-side"><div><h3>بانتظارك</h3>' + (todo.length ? "<ul>" + todo.map((x, i) => '<li style="border-color:' + COLOR[x.tone] + '"><button type="button" data-of-todo="' + i + '">' + esc(x.text) + "</button></li>").join("") + "</ul>" : '<p class="of-note">لا شيء الآن 👌</p>')
      + "</div><div><h3>آخر ما حدث</h3>" + (log.length ? '<ul class="of-log">' + log.map((x) => "<li><small>" + esc(when(x.at)) + "</small> " + esc(x.text) + "</li>").join("") + "</ul>" : '<p class="of-note">لا حركة بعد.</p>') + "</div></aside></div>";
    host._todo = todo;
  }

  const nav = (name) => { const b = document.querySelector('.nav button[data-view="' + name + '"]'); if (b) b.click(); };
  function openDesk(it) {
    if (!it) return;
    if (it.kind === "staff") return nav("staffatt");
    if (it.kind === "boss") { nav("admreports"); return App.admTabs.go("today"); }
    if (it.loc) { nav("inventory"); return App.inventory.openCount(it.loc); }
    nav("inventory");
  }
  function openTodo(x) {
    if (!x) return;
    if (x.go === "inventory") return nav("inventory");
    nav("admreports");
    if (x.go === "late") { const [id, dt] = x.key.split("|"); App.admReports._startAt(id, dt); return App.admTabs.go("edit"); }
    App.admTabs.go("today");
  }
  function init() {
    const root = $("view-office"); if (!root) return;
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-of]"); if (d) return openDesk(items[+d.dataset.of]);
      const t = e.target.closest("[data-of-todo]"); if (t) return openTodo($("of-body")._todo[+t.dataset.ofTodo]);
      if (e.target.closest('[data-of-act="full"]')) { const el = $("of-body"); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); }
    });
    root.addEventListener("keydown", (e) => { const d = e.target.closest && e.target.closest("[data-of]"); if (d && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openDesk(items[+d.dataset.of]); } });
    setInterval(() => { if (root.classList.contains("active") && !document.hidden) render(); }, 60000);   // يلتقط ما وصل بالمزامنة
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  App.office = { render, _items: () => items };
})();
