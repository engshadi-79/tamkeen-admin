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

  /* ===== من أين يقف كلٌّ وكيف يبدو ===== */
  const LOOKS = [["n", "محايد"], ["m", "رجل"], ["mb", "رجل بلحية"], ["w", "امرأة محجبة"], ["wh", "امرأة"]];
  const two = (n) => norm(n).split(" ").slice(0, 2).join(" ");
  const people = () => core().HDR().officePeople || {};
  /* المكان: ما اخترتَه هنا، وإلا مدرّبو المسار كما في صفحة «متابعة المسارات»، وإلا الإدارة */
  function placeOf(name, tracks) {
    const set = (people()[name] || {}).place;
    if (set === "admin") return "";
    if (set && tracks.some((t) => t.title === set)) return set;
    const all = App.store.get().tracks || [];
    const t = tracks.find((tr) => all.some((x) => same(x.name, tr.title) && [x.trainer1, x.trainer2].some((n) => n && two(n) === two(name))));
    return t ? t.title : "";
  }

  /* ===== الرسم ===== */
  const SLOT = 300, WIDE = SLOT * 5, HALL = 385, DESK = 280;
  const SKIN = "#f1c9a5", HAIR = "#3b2a20";
  const rect = (x, y, w, h, r, fill, extra) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"' + (extra || "") + "/>";
  const dot = (x, y, r, fill, extra) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (extra || "") + "/>";
  const path = (d, fill, extra) => '<path d="' + d + '" fill="' + fill + '"' + (extra || "") + "/>";
  const line = (d, stroke, w, extra) => '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || "") + "/>";
  const text = (x, y, cls, s, extra) => '<text x="' + x + '" y="' + y + '" class="' + cls + '"' + (extra || "") + ">" + esc(s) + "</text>";
  const delay = (i, step) => ' style="animation-delay:-' + ((i * step) % 5).toFixed(2) + 's"';

  /* غرفة بلا جدار أمامي (مقطع جانبي): جدار خلفي وأرضية وزوايا */
  const WALLS = [["#4b5f9e", "#6b4f3a"], ["#3f7f8c", "#6a5239"], ["#7a5f9a", "#5f4a3a"], ["#4f8a6a", "#6e553b"], ["#9a7a4f", "#5b4636"]];
  function room(x, y, w, h, floorY, k, win) {
    const [wall, floor] = WALLS[k % WALLS.length], l = x - w / 2, r = x + w / 2, b = y + h;
    let s = rect(l, y, w, h, 14, wall, ' stroke="#0b1230" stroke-width="6"')
      + path("M" + l + " " + floorY + " H" + r + " V" + (b - 10) + " q0 10 -10 10 H" + (l + 10) + " q-10 0 -10 -10 z", floor)
      + rect(l, floorY - 7, w, 9, 0, "#00000040");
    for (let i = 1; i < 6; i++) s += line("M" + (l + i * w / 6) + " " + floorY + " L" + (x + (i - 3) * w / 4.2) + " " + b, "#00000030", 2);
    s += line("M" + l + " " + (floorY + (b - floorY) * 0.5) + " H" + r, "#00000022", 2);
    if (win) {
      const wx = l + 18;
      s += rect(wx, y + 22, 64, 58, 5, "#bfe3ff", ' stroke="#e2e8f0" stroke-width="5"') + line("M" + (wx + 32) + " " + (y + 22) + " v58 M" + wx + " " + (y + 51) + " h64", "#e2e8f0", 4)
        + path("M" + (wx + 6) + " " + (y + 76) + " l20 -34 l10 0 z", "#ffffff", ' opacity=".35"');
    }
    s += dot(r - 40, y + 46, 17, "#f8fafc", ' stroke="#94a3b8" stroke-width="4"') + line("M" + (r - 40) + " " + (y + 46) + " v-10 M" + (r - 40) + " " + (y + 46) + " l8 5", "#334155", 3)
      + line("M" + x + " " + y + " v18", "#cbd5e1", 3) + path("M" + (x - 16) + " " + (y + 30) + " q16 -22 32 0 z", "#fde68a")
      + path("M" + (x - 16) + " " + (y + 30) + " L" + (x - 70) + " " + floorY + " H" + (x + 70) + " L" + (x + 16) + " " + (y + 30) + " z", "#fff7c2", ' opacity=".10"');
    return s;
  }

  /* الرأس: مركزه (x,y) */
  function head(look, x, y, shirt, i) {
    let back = "", front = "";
    if (look === "w") {
      back = path("M" + (x - 34) + " " + (y + 4) + " a34 36 0 0 1 68 0 l6 34 q-40 18 -80 0 z", shirt, ' style="filter:brightness(.72)"');
    } else if (look === "wh") {
      back = path("M" + (x - 31) + " " + (y + 2) + " a31 33 0 0 1 62 0 l3 34 q-14 8 -20 -4 l-28 0 q-6 12 -20 4 z", "#5a3825");
      front = path("M" + (x - 26) + " " + (y - 4) + " q4 -28 28 -26 q22 2 24 24 q-22 -2 -32 -14 q-6 12 -20 16 z", "#5a3825");
    } else if (look === "m" || look === "mb") {
      front = path("M" + (x - 26) + " " + (y - 5) + " q0 -26 27 -26 q27 0 25 27 q-6 -13 -14 -15 q-16 8 -38 14 z", HAIR);
      if (look === "mb") front += path("M" + (x - 25) + " " + (y + 4) + " q2 26 25 27 q23 -1 25 -27 q-6 12 -13 12 q-4 -6 -12 -6 t-12 6 q-7 0 -13 -12 z", HAIR);
    } else {
      front = path("M" + (x - 27) + " " + (y - 2) + " q-2 -31 27 -31 q29 0 27 31 q-8 -17 -27 -17 t-27 17 z", "#6b4a34");
    }
    const hood = look === "w" ? path("M" + (x - 29) + " " + (y - 2) + " a29 31 0 0 1 58 0 q-8 -20 -29 -20 t-29 20 z", shirt, ' style="filter:brightness(.72)"') : "";
    return back + dot(x, y, 25, SKIN) + front + hood
      + '<g class="of-eye"' + delay(i, 1.37) + ">" + dot(x - 9, y + 1, 3.4, "#22232b") + dot(x + 9, y + 1, 3.4, "#22232b") + "</g>"
      + line("M" + (x - 8) + " " + (y + 11) + " q8 7 16 0", look === "mb" ? "#f1c9a5" : "#8a4b3c", 2.6)
      + dot(x - 16, y + 9, 3.5, "#ef9a9a", ' opacity=".55"') + dot(x + 16, y + 9, 3.5, "#ef9a9a", ' opacity=".55"');
  }
  const torso = (x, y, h, shirt) => path("M" + (x - 34) + " " + (y + h) + " v" + (-h + 24) + " q0 -24 26 -24 h16 q26 0 26 24 v" + (h - 24) + " z", shirt)
    + path("M" + (x - 9) + " " + y + " l9 13 l9 -13 z", "#fff", ' opacity=".85"');

  /* واقف: قدماه عند (x,y) */
  function standing(it, x, y, i, point) {
    const sh = y - 108;
    const arm = (side, cls) => '<g class="' + cls + '" style="transform-origin:' + (x + side * 28) + "px " + (sh + 14) + 'px;animation-delay:-' + ((i * 0.9) % 3).toFixed(2) + 's">'
      + line("M" + (x + side * 28) + " " + (sh + 14) + (cls === "of-point" ? " l" + side * 22 + " -6 l" + side * 8 + " -30" : " l" + side * 14 + " 28 l" + side * 1 + " 22"), it.shirt, 13)
      + (cls === "of-point" ? dot(x + side * 58, sh - 22, 7, SKIN) : dot(x + side * 43, sh + 64, 7, SKIN)) + "</g>";
    return rect(x - 21, y - 56, 17, 52, 6, "#334155") + rect(x + 4, y - 56, 17, 52, 6, "#334155")
      + rect(x - 25, y - 8, 23, 10, 5, "#0f172a") + rect(x + 2, y - 8, 23, 10, 5, "#0f172a")
      + '<g class="of-breathe"' + delay(i, 0.7) + ">" + arm(-1, "of-hang") + arm(1, point ? "of-point" : "of-hang") + torso(x, sh, 56, it.shirt) + head(it.look, x, sh - 24, it.shirt, i) + "</g>";
  }

  /* قاعة مسار: سبورة وأمامها المدرّبون */
  function hall(t, ti, x, y, trainers) {
    const st = '<tspan fill="' + COLOR[t.tone] + '">● </tspan>';
    let s = room(x, y + 4, 288, HALL - 14, y + 262, ti + 1, false)
      + '<g class="of-desk" data-of="' + ti + '" tabindex="0" role="button" aria-label="' + esc(t.title + "، " + t.status) + '">'
      + rect(x - 130, y + 16, 260, 138, 10, "#f8fafc", ' class="of-tile" stroke="' + (t.low ? COLOR.bad : "#94a3b8") + '" stroke-width="6"')
      + rect(x - 90, y + 156, 180, 9, 4, "#94a3b8") + rect(x - 60, y + 151, 30, 6, 3, "#ef4444") + rect(x - 20, y + 151, 30, 6, 3, "#2563eb")
      + text(x, y + 50, "of-bt", cut(t.title, 22))
      + line("M" + (x - 70) + " " + (y + 62) + " h140", "#2563eb", 3, ' class="of-write"' + delay(ti, 1.1))
      + text(x, y + 94, "of-bs", cut(t.sub, 24), t.low ? ' style="fill:#dc2626"' : "")
      + '<text x="' + x + '" y="' + (y + 128) + '" class="of-bst">' + st + esc(t.status) + "</text></g>";
    const n = trainers.length;
    trainers.slice(0, 3).forEach(([p, i], k) => {
      const gap = n > 2 ? 92 : 132, px = x + ((Math.min(n, 3) - 1) / 2 - k) * gap;
      s += person(p, i, px, y + 322, k === 0 && !p.away);
    });
    if (!n) s += text(x, y + 255, "of-none", "لا مدرّب مسجَّل");
    return s;
  }
  function person(p, i, x, y, point) {
    return '<g class="of-desk" data-of="' + i + '" tabindex="0" role="button" aria-label="' + esc(p.title + "، " + p.status) + '">'
      + '<ellipse class="of-tile" cx="' + x + '" cy="' + (y + 1) + '" rx="44" ry="9" fill="#0b1437" stroke="' + COLOR[p.tone] + '"/>'
      + (p.away ? path("M" + (x - 30) + " " + (y - 50) + " v-34 q0 -20 22 -22 a24 24 0 1 1 16 0 q22 2 22 22 v34 z", "none", ' stroke="#64748b" stroke-width="3" stroke-dasharray="6 6"') : standing(p, x, y, i, point))
      + rect(x - 62, y + 14, 124, 42, 9, "#0b1437", ' opacity=".72"')
      + text(x, y + 33, "of-n", cut(p.title, 17))
      + text(x, y + 50, "of-st", "● " + p.status, ' style="fill:' + COLOR[p.tone] + '"') + "</g>";
  }

  /* مكتب إداري: جالس خلف مكتبه، واسمه على واجهة المكتب */
  function desk(p, i, x, y) {
    const boss = p.kind === "boss";
    const chair = rect(x - 40, y + 52, 80, 96, 20, "#2b3a67");
    const body = p.away ? text(x, y + 112, "of-none", p.status === "عطلة" ? "عطلة" : "المقعد فارغ")
      : '<g class="of-seat" data-seat="' + i + '"><g class="of-breathe"' + delay(i, 0.8) + ">" + torso(x, y + 84, 64, p.shirt) + head(p.look, x, y + 60, p.shirt, i) + "</g></g>";
    const hand = (side) => '<g class="of-type"' + delay(i * 2 + (side > 0 ? 1 : 0), 0.23) + ">" + line("M" + (x + side * 30) + " " + (y + 108) + " q" + side * 14 + " 22 " + -side * 10 + " 34", p.shirt, 12) + dot(x + side * 18, y + 142, 7, SKIN) + "</g>";
    return '<g class="of-desk" data-of="' + i + '" tabindex="0" role="button" aria-label="' + esc(p.title + "، " + p.status) + '">'
      + room(x, y + 8, 292, 228, y + 150, i, true)
      + chair + body
      + rect(x - 128, y + 144, 256, 14, 6, boss ? "#d4af37" : "#c99a6b")
      + (p.away ? "" : '<g class="of-seat" data-seat="' + i + '">' + hand(-1) + hand(1) + "</g>" + rect(x - 26, y + 141, 52, 6, 3, "#334155"))
      + rect(x + 58, y + 92, 62, 44, 6, "#0f172a") + rect(x + 63, y + 97, 52, 34, 3, COLOR[p.tone], ' class="of-screen" opacity=".5"' + delay(i, 0.6)) + rect(x + 84, y + 136, 10, 9, 2, "#0f172a")
      + rect(x - 112, y + 126, 20, 18, 4, "#f8fafc") + line("M" + (x - 106) + " " + (y + 120) + " q4 -6 0 -12", "#cbd5e1", 2.5, ' class="of-steam"' + delay(i, 0.9))
      + rect(x - 120, y + 158, 240, 66, 10, boss ? "#3a3115" : "#243263", ' class="of-tile" stroke="' + COLOR[p.tone] + '"')
      + text(x, y + 187, "of-dn", cut(p.title, 20))
      + text(x, y + 212, "of-st", "● " + p.status + (p.sub ? " — " + cut(p.sub, 14) : ""), ' style="fill:' + COLOR[p.tone] + '"')
      + "</g>";
  }

  let items = [], seats = [];
  function scene(tracks, staff, boss) {
    items = tracks.concat(staff, [boss]);
    const idx = new Map(items.map((x, i) => [x, i]));
    const rowX = (k, count) => { const inRow = Math.min(5, count - Math.floor(k / 5) * 5); return WIDE / 2 + ((inRow - 1) / 2 - (k % 5)) * SLOT; };
    let y = 0, s = "";
    const title = (t) => { s += text(WIDE - 10, y + 34, "of-h", t); y += 48; };
    if (tracks.length) {
      title("قاعات التدريب");
      tracks.forEach((t, k) => { s += hall(t, idx.get(t), rowX(k, tracks.length), y + Math.floor(k / 5) * HALL, staff.filter((p) => p.place === t.title).map((p) => [p, idx.get(p)])); });
      y += Math.ceil(tracks.length / 5) * HALL + 8;
    }
    title("الإدارة");
    s += rect(0, y - 6, WIDE, Math.ceil((1 + staff.filter((p) => !p.place).length) / 5) * DESK + 6, 16, "#141d45");
    const admins = [boss].concat(staff.filter((p) => !p.place));
    seats = [];
    admins.forEach((p, k) => {
      const x = rowX(k, admins.length), yy = y + Math.floor(k / 5) * DESK;
      s += desk(p, idx.get(p), x, yy);
      if (!p.away && p.kind !== "boss") seats.push({ i: idx.get(p), x, y: yy, p });
    });
    y += Math.ceil(admins.length / 5) * DESK + 24;
    return '<svg width="100%" viewBox="0 0 ' + WIDE + " " + y + '" role="group" aria-label="مكتب المركز">' + s + '<g class="of-walkers"></g></svg>';
  }

  /* ===== الحركة بين الموظفين: يقوم أحدهم بورقة إلى زميله ثم يعود ===== */
  const calm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function visit() {
    const root = $("view-office"), svg = document.querySelector("#of-body .of-stage svg");
    if (!svg || !root.classList.contains("active") || document.hidden || calm() || seats.length < 2) return false;
    const layer = svg.querySelector(".of-walkers"); if (!layer || layer.childElementCount > 1 || !layer.animate) return false;
    const busy = [...layer.children].map((g) => +g.dataset.from);
    const free = seats.filter((q) => !busy.includes(q.i)); if (free.length < 2) return false;
    const a = free[Math.floor(Math.random() * free.length)], rest = free.filter((q) => q !== a), b = rest[Math.floor(Math.random() * rest.length)];
    const hide = (v) => svg.querySelectorAll('[data-seat="' + a.i + '"]').forEach((el) => { el.style.visibility = v; });
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.dataset.from = a.i; g.setAttribute("class", "of-walker");
    g.innerHTML = standing(a.p, 0, 0, a.i, false) + '<g class="of-paper">' + rect(34, -66, 24, 30, 3, "#fff", ' stroke="#94a3b8"') + line("M39 -58 h14 M39 -51 h14 M39 -44 h9", "#94a3b8", 2) + "</g>"
      + '<g class="of-say" opacity="0">' + rect(-46, -196, 92, 36, 14, "#fff") + path("M-8 -160 l8 12 l8 -12 z", "#fff") + text(0, -172, "of-talk", ["صباح الخير", "للتوقيع", "تفضّل", "تمّت"][Math.floor(Math.random() * 4)]) + "</g>";
    layer.appendChild(g); hide("hidden");
    const at = (x, y) => "translate(" + x + "px," + y + "px)";
    const home = [a.x - 138, a.y + 258], dest = [b.x + 140, b.y + 258];
    const route = [home, [home[0], a.y + 262], [dest[0], b.y + 262], dest];
    const len = (r) => r.slice(1).reduce((n, p, k) => n + Math.hypot(p[0] - r[k][0], p[1] - r[k][1]), 0) || 1;
    const walk = (r) => { let d = 0; const total = len(r); return r.map((p, k) => { if (k) d += Math.hypot(p[0] - r[k - 1][0], p[1] - r[k - 1][1]); return { transform: at(p[0], p[1]), offset: d / total }; }); };
    const time = Math.max(2200, Math.min(6000, len(route) * 5));
    g.style.transform = at(home[0], home[1]);
    const go = g.animate(walk(route), { duration: time, fill: "forwards", easing: "ease-in-out" });
    go.onfinish = () => {
      const say = g.querySelector(".of-say"); say.setAttribute("opacity", "1"); g.classList.add("of-stop"); g.querySelector(".of-paper").style.visibility = "hidden";
      setTimeout(() => {
        say.setAttribute("opacity", "0"); g.classList.remove("of-stop");
        const back = g.animate(walk(route.slice().reverse()), { duration: time, fill: "forwards", easing: "ease-in-out" });
        back.onfinish = () => { g.remove(); hide(""); };
      }, 1800);
    };
    return true;
  }

  /* ===== شكل كل شخص ومكانه ===== */
  let editing = false;
  function editor(tracks, staff) {
    if (!staff.length) return "";
    const opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(label) + "</option>";
    return '<details class="of-edit"' + (editing ? " open" : "") + '><summary>🎨 شكل الشخصيات وأماكنها (اضغط الصورة لتغيير الشكل)</summary><div class="of-people">'
      + staff.map((p, i) => '<div><button type="button" data-of-look="' + i + '" title="' + esc((LOOKS.find((l) => l[0] === p.look) || LOOKS[0])[1]) + '"><svg width="56" height="64" viewBox="-40 -38 80 86">' + torso(0, 24, 26, p.shirt) + head(p.look, 0, 0, p.shirt, i) + "</svg></button>"
        + "<span>" + esc(p.title) + '</span><select data-of-place="' + i + '" aria-label="' + esc("مكان " + p.title) + '">' + opt("admin", "الإدارة (على مكتب)", p.place || "admin") + tracks.map((t) => opt(t.title, "مدرّب: " + t.title, p.place || "admin")).join("") + "</select></div>").join("")
      + "</div></details>";
  }
  function setPerson(name, patch) {
    const H = core().HDR(), all = H.officePeople = H.officePeople || {};
    all[name] = Object.assign({}, all[name], patch);
    core().save(); render();
  }

  function render() {
    const host = $("of-body"); if (!host || !App.admReports) return;
    const today = App.ui.todayISO(), tracks = trackDesks(today), staff = staffDesks(today), todo = waiting(today), log = feed();
    staff.forEach((p) => { p.place = placeOf(p.full, tracks); p.look = (people()[p.full] || {}).look || "n"; });
    const boss = { kind: "boss", title: "مكتبك", sub: "", status: todo.length ? todo.length + " بانتظارك" : "كل شيء تمام", tone: todo.length ? "wait" : "ok", shirt: "#d4af37", look: "n" };
    const here = staff.filter((s) => !s.away).length, withInv = tracks.filter((t) => t.tone !== "idle"), sent = withInv.filter((t) => t.tone === "ok").length;
    const chip = (label0, value) => "<span><b>" + value + "</b> " + label0 + "</span>";
    const when = (at) => new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(at));
    host.innerHTML = '<div class="of-top">' + chip("العاملون الحاضرون", here + "/" + staff.length) + chip("مسارات أرسلت الجرد", sent + "/" + withInv.length) + chip("تقارير متأخرة", core().lateList().length) + chip("بانتظارك", todo.length)
      + '<button type="button" class="of-btn" data-of-act="full">⛶ ملء الشاشة</button></div>'
      + '<div class="of-main"><div class="of-stage">' + scene(tracks, staff, boss) + (staff.length ? "" : '<p class="of-note">أضف أسماء العاملين من صفحة «دوام الموظفين» ليظهروا هنا.</p>') + editor(tracks, staff) + "</div>"
      + '<aside class="of-side"><div><h3>بانتظارك</h3>' + (todo.length ? "<ul>" + todo.map((x, i) => '<li style="border-color:' + COLOR[x.tone] + '"><button type="button" data-of-todo="' + i + '">' + esc(x.text) + "</button></li>").join("") + "</ul>" : '<p class="of-note">لا شيء الآن 👌</p>')
      + "</div><div><h3>آخر ما حدث</h3>" + (log.length ? '<ul class="of-log">' + log.map((x) => "<li><small>" + esc(when(x.at)) + "</small> " + esc(x.text) + "</li>").join("") + "</ul>" : '<p class="of-note">لا حركة بعد.</p>') + "</div></aside></div>";
    host._todo = todo; host._staff = staff;
    const ed = host.querySelector(".of-edit"); if (ed) ed.addEventListener("toggle", () => { editing = ed.open; });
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
      const lk = e.target.closest("[data-of-look]");
      if (lk) { const p = $("of-body")._staff[+lk.dataset.ofLook], n = LOOKS.findIndex((l) => l[0] === p.look); return setPerson(p.full, { look: LOOKS[(n + 1) % LOOKS.length][0] }); }
      const d = e.target.closest("[data-of]"); if (d) return openDesk(items[+d.dataset.of]);
      const t = e.target.closest("[data-of-todo]"); if (t) return openTodo($("of-body")._todo[+t.dataset.ofTodo]);
      if (e.target.closest('[data-of-act="full"]')) { const el = $("of-body"); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); }
    });
    root.addEventListener("change", (e) => { const pl = e.target.closest("[data-of-place]"); if (pl) setPerson($("of-body")._staff[+pl.dataset.ofPlace].full, { place: pl.value }); });
    root.addEventListener("keydown", (e) => { const d = e.target.closest && e.target.closest("[data-of]"); if (d && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openDesk(items[+d.dataset.of]); } });
    setInterval(() => { if (root.classList.contains("active") && !document.hidden && !editing && !root.querySelector(".of-walker")) render(); }, 60000);   // يلتقط ما وصل بالمزامنة
    setInterval(visit, 4500);
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  App.office = { render, _items: () => items, _visit: visit };
})();
