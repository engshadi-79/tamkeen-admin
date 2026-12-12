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
    const off = [5, 6].includes(new Date(today + "T12:00:00").getDay()) || SA.holiday(today), r = SA.get(today);
    return SA.roster().map((name, i) => {
      const mk = (r && r.marks[name]) || {};
      const [status, tone] = off ? ["عطلة", "idle"] : mk.s === "غياب" ? ["غائب", "bad"] : mk.s === "إجازة" ? ["إجازة", "wait"] : mk.s === "تأخير" ? ["متأخر", "wait"] : ["حاضر", "ok"];
      return { kind: "staff", title: name.split(/\s+/).slice(0, 2).join(" "), full: name, sub: mk.r || "", status, tone, shirt: SHIRTS[(i + 3) % SHIRTS.length], away: tone === "bad" || status === "إجازة" || off };
    });
  }
  function waiting(today) {
    const out = [], friday = [5, 6].includes(new Date(today + "T12:00:00").getDay());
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
  const KITCHEN = "@kitchen", BOSS = "@boss", RECEPTION = "@reception", STUDIO = "@studio", SPECIAL = [KITCHEN, BOSS, RECEPTION, STUDIO];
  const special = (p) => SPECIAL.includes(p.place);
  const people = () => core().HDR().officePeople || {};
  /* المكان: ما اخترتَه هنا، وإلا مدرّبو المسار كما في صفحة «متابعة المسارات»، وإلا الإدارة */
  function placeOf(name, tracks) {
    const set = (people()[name] || {}).place;
    if (set === "admin") return "";
    if (SPECIAL.includes(set)) return set;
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
    return back + dot(x, y, 25, SKIN, ' stroke="#00000038" stroke-width="2"') + front + hood
      + '<g class="of-eye"' + delay(i, 1.37) + ">" + dot(x - 9, y + 1, 4.3, "#1b1c24") + dot(x + 9, y + 1, 4.3, "#1b1c24") + "</g>"
      + line("M" + (x - 8) + " " + (y + 11) + " q8 7 16 0", look === "mb" ? "#f1c9a5" : "#8a4b3c", 2.6)
      + dot(x - 16, y + 9, 3.5, "#ef9a9a", ' opacity=".55"') + dot(x + 16, y + 9, 3.5, "#ef9a9a", ' opacity=".55"');
  }
  const torso = (x, y, h, shirt) => path("M" + (x - 34) + " " + (y + h) + " v" + (-h + 24) + " q0 -24 26 -24 h16 q26 0 26 24 v" + (h - 24) + " z", shirt, ' stroke="#00000040" stroke-width="2"')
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
      + room(x, y + 8, 256, 228, y + 150, i, true)
      + chair + body
      + rect(x - 112, y + 144, 224, 14, 6, boss ? "#d4af37" : "#c99a6b")
      + (p.away ? "" : '<g class="of-seat" data-seat="' + i + '">' + hand(-1) + hand(1) + "</g>" + rect(x - 26, y + 141, 52, 6, 3, "#334155"))
      + rect(x + 52, y + 92, 58, 44, 6, "#0f172a") + rect(x + 57, y + 97, 48, 34, 3, COLOR[p.tone], ' class="of-screen" opacity=".5"' + delay(i, 0.6)) + rect(x + 76, y + 136, 10, 9, 2, "#0f172a")
      + rect(x - 100, y + 126, 20, 18, 4, "#f8fafc") + line("M" + (x - 94) + " " + (y + 120) + " q4 -6 0 -12", "#cbd5e1", 2.5, ' class="of-steam"' + delay(i, 0.9))
      + rect(x - 108, y + 158, 216, 66, 10, boss ? "#3a3115" : "#243263", ' class="of-tile" stroke="' + COLOR[p.tone] + '"')
      + text(x, y + 187, "of-dn", cut(p.title, 17))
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
    s += rect(0, y - 6, WIDE, Math.ceil((1 + staff.filter((p) => !p.place || special(p)).length) / 5) * DESK + 6, 16, "#141d45");
    const admins = [boss].concat(staff.filter((p) => !p.place || special(p)));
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
  /* ===== منظور المقر: مقر الشركة بمنظور متساوي القياس (جدارا الخلف وحجرات زجاجية ومكاتب) ===== */
  const IA = 64, IB = 32;
  const ip = (x, y, z) => [(x - y) * IA, (x + y) * IB - (z || 0)];
  const ipt = (q) => { const p = ip(q[0], q[1], q[2]); return p[0].toFixed(1) + "," + p[1].toFixed(1); };
  const ipoly = (pts, fill, extra) => '<polygon points="' + pts.map(ipt).join(" ") + '" fill="' + fill + '"' + (extra || "") + "/>";
  const iline = (a, b, stroke, w, extra) => '<line x1="' + ip(a[0], a[1], a[2])[0].toFixed(1) + '" y1="' + ip(a[0], a[1], a[2])[1].toFixed(1) + '" x2="' + ip(b[0], b[1], b[2])[0].toFixed(1) + '" y2="' + ip(b[0], b[1], b[2])[1].toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round"' + (extra || "") + "/>";
  const WOOD = ["#c9955f", "#a87648", "#8f6139"], WHITE = ["#f5f7fb", "#d3dae7", "#b9c3d6"], DARK = ["#3b445a", "#262d3e", "#1c2231"], BEIGE = ["#e8d5b0", "#cdb88f", "#b8a27a"], STEEL = ["#9aa7bd", "#7b889e", "#657287"], SOFA = ["#7d8fb3", "#62759b", "#52638a"];
  function ibox(x, y, w, d, h, c, z0) {
    z0 = z0 || 0; const z1 = z0 + h, st = ' stroke="#00000030" stroke-width="1"';
    return ipoly([[x, y + d, z1], [x + w, y + d, z1], [x + w, y + d, z0], [x, y + d, z0]], c[1], st)
      + ipoly([[x + w, y, z1], [x + w, y + d, z1], [x + w, y + d, z0], [x + w, y, z0]], c[2], st)
      + ipoly([[x, y, z1], [x + w, y, z1], [x + w, y + d, z1], [x, y + d, z1]], c[0], st);
  }
  const plant = (x, y, k) => { const [cx, cy] = ip(x, y, 0); return '<g transform="translate(' + cx.toFixed(1) + " " + cy.toFixed(1) + ") scale(" + (k || 1) + ')"><path d="M-13 0 l4 -24 h18 l4 24 z" fill="#b8734a"/><ellipse cx="0" cy="-52" rx="27" ry="31" fill="#3f8a4a"/><ellipse cx="-15" cy="-42" rx="16" ry="23" fill="#4aa058"/><ellipse cx="15" cy="-44" rx="15" ry="25" fill="#357a40"/></g>'; };
  const chairAt = (x, y) => ibox(x - 0.3, y - 0.3, 0.6, 0.6, 7, DARK, 20) + ibox(x - 0.3, y - 0.3, 0.6, 0.1, 30, DARK, 24) + ibox(x - 0.07, y - 0.07, 0.14, 0.14, 20, STEEL);
  const glassX = (x, y1, y2, z) => ipoly([[x, y1, 0], [x, y2, 0], [x, y2, z || 150], [x, y1, z || 150]], "#bfe8f5", ' opacity=".2" stroke="#2a3550" stroke-width="3"') + iline([x, y1, z || 150], [x, y2, z || 150], "#2a3550", 5) + iline([x, y1, 0], [x, y1, z || 150], "#2a3550", 4) + iline([x, y2, 0], [x, y2, z || 150], "#2a3550", 4);
  const glassY = (y, x1, x2, z) => ipoly([[x1, y, 0], [x2, y, 0], [x2, y, z || 150], [x1, y, z || 150]], "#bfe8f5", ' opacity=".2" stroke="#2a3550" stroke-width="3"') + iline([x1, y, z || 150], [x2, y, z || 150], "#2a3550", 5) + iline([x1, y, 0], [x1, y, z || 150], "#2a3550", 4) + iline([x2, y, 0], [x2, y, z || 150], "#2a3550", 4);
  const sitFig = (p, i, x, y, z) => { const [cx, cy] = ip(x, y, z); return '<g data-seat="' + i + '" transform="translate(' + cx.toFixed(1) + " " + cy.toFixed(1) + ') scale(1.1)"><g class="of-breathe"' + delay(i, 0.8) + ">" + torso(0, 0, 60, p.shirt) + head(p.look, 0, -26, p.shirt, i) + "</g></g>"; };
  const standFig = (p, i, x, y, point) => { const [cx, cy] = ip(x, y, 0); return '<g transform="translate(' + cx.toFixed(1) + " " + cy.toFixed(1) + ') scale(1.1)">' + standing(p, 0, 0, i, point) + "</g>"; };
  const pill = (x, y, s, tone) => { const w = Math.max(96, String(s).length * 18 + 44); return '<g class="of-nm"><rect x="' + (x - w / 2).toFixed(1) + '" y="' + (y - 30) + '" width="' + w + '" height="44" rx="22" fill="#0b1437" opacity=".9" stroke="' + COLOR[tone] + '" stroke-width="2"/><text x="' + x.toFixed(1) + '" y="' + (y + 3) + '" class="of-pn">' + esc(s) + "</text></g>"; };
  const firstName = (p) => String(p.title).split(" ")[0];
  const hit = (it, i, inner) => '<g class="of-desk" data-of="' + i + '" tabindex="0" role="button" aria-label="' + esc(it.title + "، " + it.status) + '">' + inner + "</g>";
  const skewY = (x, y, z) => { const [cx, cy] = ip(x, y, z); return "matrix(1 .5 0 1 " + cx.toFixed(1) + " " + cy.toFixed(1) + ")"; };   // نص على جدار y=ثابت
  const skewX = (x, y, z) => { const [cx, cy] = ip(x, y, z); return "matrix(1 -.5 0 1 " + cx.toFixed(1) + " " + cy.toFixed(1) + ")"; };   // نص على جدار x=ثابت

  let seatsIso = [];
  function hqScene(tracks, staff, boss, zones) {
    items = tracks.concat(staff, [boss]);
    const idx = new Map(items.map((x, i) => [x, i])), admins = staff.filter((p) => !p.place), cooks = staff.filter((p) => p.place === KITCHEN), recep = staff.filter((p) => p.place === RECEPTION), shooters = staff.filter((p) => p.place === STUDIO), rowsA = Math.ceil(admins.length / 3), rowsT = Math.ceil(Math.max(tracks.length, 1) / 2);
    const W = 19.2, H = 190, D = Math.max(shooters.length ? 17.8 : 13.5, 5.8 + rowsA * 3.1 + 0.9, 7 + rowsT * 3.6 + 0.6), ents = [];
    const put = (depth, svg) => ents.push([depth, svg]);
    seatsIso = [];
    /* الأرضية والجدران */
    let names0 = "";
    let s = ipoly([[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]], "#cf9d68", ' stroke="#8a5f3a" stroke-width="2"')
      + ipoly([[0, D, 0], [W, D, 0], [W, D, -26], [0, D, -26]], "#8f6139") + ipoly([[W, 0, 0], [W, D, 0], [W, D, -26], [W, 0, -26]], "#6f4a2c");
    for (let y = 1; y < D; y++) s += iline([0, y, 0], [W, y, 0], "#00000014", 1.5);
    for (let x = 2; x < W; x += 2) s += iline([x, 0, 0], [x, D, 0], "#0000000d", 1.5);
    s += ipoly([[0, 0, 0], [0, D, 0], [0, D, H], [0, 0, H]], "#e9e3d7") + ipoly([[0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]], "#f4efe5", ' stroke="#00000018"')
      + ipoly([[0, 0, H], [0, D, H], [-0.25, D, H], [-0.25, 0, H]], "#bdb6a6") + ipoly([[0, 0, H], [W, 0, H], [W, -0.25, H], [0, -0.25, H]], "#cfc8b8")
      + iline([0, 0, 0], [0, D, 0], "#00000026", 8) + iline([0, 0, 0], [W, 0, 0], "#00000026", 8);
    /* نوافذ */
    const winX = (y1, y2) => ipoly([[0, y1, 70], [0, y2, 70], [0, y2, 165], [0, y1, 165]], "#a9d6ef", ' stroke="#f1f5f9" stroke-width="5"') + iline([0, (y1 + y2) / 2, 70], [0, (y1 + y2) / 2, 165], "#f1f5f9", 4) + iline([0, y1, 118], [0, y2, 118], "#f1f5f9", 4);
    const winY = (x1, x2) => ipoly([[x1, 0, 70], [x2, 0, 70], [x2, 0, 165], [x1, 0, 165]], "#a9d6ef", ' stroke="#f1f5f9" stroke-width="5"') + iline([(x1 + x2) / 2, 0, 70], [(x1 + x2) / 2, 0, 165], "#f1f5f9", 4) + iline([x1, 0, 118], [x2, 0, 118], "#f1f5f9", 4);
    s += winX(0.6, 3.4) + winX(4.6, 6.0) + winX(6.4, 8.3) + winY(0.8, 4.6) + winY(6.2, 9.2) + winY(9.4, 10.8);
    /* أرضيات المناطق */
    s += ipoly([[13, 0, 0], [W, 0, 0], [W, 5, 0], [13, 5, 0]], "#1f2940") + ipoly([[13, 0, 0], [W, 0, 0], [W, 0, H], [13, 0, H]], "#17203a")
      + ipoly([[5.5, 0, 0], [11, 0, 0], [11, 4.5, 0], [5.5, 4.5, 0]], "#ebe6da");
    for (let k = 1; k < 5; k++) s += iline([5.5 + k, 0, 0], [5.5 + k, 4.5, 0], "#00000010", 1.5);
    s += ipoly([[0.7, 0.7, 0], [4.8, 0.7, 0], [4.8, 3.5, 0], [0.7, 3.5, 0]], "#8aa6c0", ' opacity=".7"') + ipoly([[0.5, 4.6, 0], [4.8, 4.6, 0], [4.8, 8.6, 0], [0.5, 8.6, 0]], "#7686a6", ' opacity=".55"')
      + ipoly([[0.6, 9.5, 0], [4.8, 9.5, 0], [4.8, 13.6, 0], [0.6, 13.6, 0]], "#a89c88", ' opacity=".8"');
    /* لوحات الجدار: شاشة الاجتماعات، لافتة المدير، لوحة المراقبة */
    s += ipoly([[0, 5.3, 66], [0, 7.5, 66], [0, 7.5, 150], [0, 5.3, 150]], "#16213b", ' stroke="#0b1226" stroke-width="4"');
    [[5.55, 5.9, 38], [5.95, 6.3, 62], [6.35, 6.7, 48], [6.75, 7.1, 78]].forEach((b) => { s += ipoly([[0, b[0], 74], [0, b[1], 74], [0, b[1], 74 + b[2]], [0, b[0], 74 + b[2]]], "#38bdf8", ' opacity=".85"'); });
    s += ipoly([[0, 10.2, 100], [0, 13.2, 100], [0, 13.2, 162], [0, 10.2, 162]], "#2a2312", ' stroke="#d4af37" stroke-width="4"')
      + '<g transform="' + skewX(0, 13.2, 162) + '"><text x="96" y="30" class="of-sign">' + esc(boss.sign) + '</text><text x="96" y="52" class="of-sign2" style="fill:' + COLOR[boss.tone] + '">' + esc(boss.status) + "</text></g>"
      + ipoly([[14.2, 0, 82], [17.8, 0, 82], [17.8, 0, 152], [14.2, 0, 152]], "#0d1830", ' stroke="#38bdf8" stroke-width="2"')
      + '<polyline class="of-led" fill="none" stroke="#22d3ee" stroke-width="3" points="' + [[14.4, 100], [15, 124], [15.6, 108], [16.2, 138], [16.8, 118], [17.6, 140]].map((q) => ipt([q[0], 0, q[1]])).join(" ") + '"/>'
      + '<g transform="' + skewY(13.3, 0, 186) + '"><text x="180" y="-2" class="of-neon">أوامر نظام المركز</text></g>';
    /* المناطق: أثاث ثابت */
    // صالة الاستقبال (الوارد والصادر)
    put(4.2, ibox(3.4, 0.7, 1.2, 1.2, 28, BEIGE) + ibox(3.4, 0.7, 1.2, 0.3, 54, BEIGE));
    if (recep.length) {
      recep.slice(0, 2).forEach((p, q) => {
        const x = 1.5 + q * 1.5, y = 2.5, i = idx.get(p);
        put(x + y + 0.1, chairAt(x, y) + (p.away ? "" : hit(p, i, sitFig(p, i, x, y + 0.1, 100))));
        names0 += hit(p, i, pill(ip(x, y + 0.1, 100)[0], ip(x, y + 0.1, 100)[1] - 88, firstName(p) + (p.tone === "ok" ? "" : " · " + p.status), p.tone));
      });
      put(7, ibox(0.7, 2.9, 3.2, 0.9, 34, WOOD) + ibox(0.7, 2.9, 3.2, 0.9, 4, WHITE, 34) + ibox(3.0, 3.0, 0.14, 0.6, 22, DARK, 38));
    } else put(5.2, ibox(1.9, 2.3, 1.1, 1.1, 22, WHITE) + ibox(0.8, 0.9, 1.2, 1.2, 28, BEIGE) + ibox(0.8, 0.9, 1.2, 0.3, 54, BEIGE) + plant(1.7, 2.9, 0.8));
    put(2.2, plant(4.9, 0.7, 1.1)); put(5.5, plant(0.8, 3.7, 1));
    // قاعة الاجتماعات
    [1.9, 2.9, 3.9].forEach((x) => { put(x + 5.2, chairAt(x, 5.0)); });
    put(7.2, ibox(1.3, 5.4, 3.2, 2, 28, WOOD) + ibox(1.9, 5.8, 0.4, 0.3, 4, WHITE, 28) + ibox(3.2, 6.2, 0.4, 0.3, 4, WHITE, 28));
    [1.9, 2.9, 3.9].forEach((x) => { put(x + 8.1, chairAt(x, 8.0)); });
    // المطبخ والضيافة
    put(5.5, ibox(5.7, 0.05, 3.6, 0.9, 36, WOOD) + ibox(5.7, 0.05, 3.6, 0.9, 3, WHITE, 36) + ibox(5.7, 0.05, 3.2, 0.45, 36, WOOD, 104) + ibox(7.0, 0.25, 0.45, 0.45, 20, DARK, 39));
    put(10.3, ibox(9.7, 0.05, 1.0, 1.0, 118, STEEL));
    cooks.slice(0, 4).forEach((p, q) => {
      const x = 6.4 + q * 1.15, y = 1.7, i = idx.get(p), [cx, cy] = ip(x, y, 0);
      put(x + y + 0.9, hit(p, i, (p.away ? '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="22" ry="9" fill="none" stroke="#64748b" stroke-dasharray="4 4"/>' : standFig(p, i, x, y, false)) + pill(cx, cy + (p.away ? -16 : -190), firstName(p) + (p.tone === "ok" ? "" : " · " + p.status), p.tone)));
    });
    put(11.6, ibox(7.2, 2.3, 1.8, 1.1, 28, WOOD)); [[7.6, 2.0], [8.6, 2.0], [7.6, 3.8], [8.6, 3.8]].forEach((q) => put(q[0] + q[1] + 0.3, chairAt(q[0], q[1])));
    put(16.2, ibox(5.5, 4.4, 5.5, 0.15, 40, WHITE) + plant(10.8, 4.7, 0.9));
    // غرفة المراقبة (أوامر نظام المركز)
    for (let k = 0; k < 5; k++) { const x = 13.4 + k * 1.1; put(x + 1.2, ibox(x, 0.1, 0.95, 1.0, 132, DARK) + [30, 60, 90, 112].map((z, q) => ipoly([[x + 0.12, 1.1, z], [x + 0.83, 1.1, z], [x + 0.83, 1.1, z + 8], [x + 0.12, 1.1, z + 8]], q % 2 ? "#22d3ee" : "#4ade80", ' class="of-led"' + delay(k + q, 0.5))).join("")); }
    put(20, ibox(14.8, 2.6, 3.4, 1.2, 34, ["#d9e0ec", "#b7c1d3", "#a2adc2"]) + ibox(15.3, 2.8, 0.14, 0.9, 26, DARK, 34) + ibox(16.8, 2.8, 0.14, 0.9, 26, DARK, 34) + ipoly([[15.44, 2.9, 40], [15.44, 3.6, 40], [15.44, 3.6, 56], [15.44, 2.9, 56]], "#22d3ee", ' class="of-screen" opacity=".7"'));
    put(22.5, chairAt(16.2, 4.4)); put(19, plant(18.5, 4.4, 1));
    // المدير
    put(12, chairAt(2.7, 10.4) + (boss.away ? "" : sitFig(boss, idx.get(boss), 2.7, 10.45, 100).replace('data-seat="' + idx.get(boss) + '"', "")));
    put(13.2, ibox(1.3, 11.0, 2.8, 1.3, 34, WOOD) + ibox(3.3, 11.15, 0.14, 0.8, 26, DARK, 34) + ipoly([[3.44, 11.25, 40], [3.44, 11.9, 40], [3.44, 11.9, 56], [3.44, 11.25, 56]], COLOR[boss.tone], ' class="of-screen" opacity=".7"'));
    put(15, ibox(3.4, 12.6, 1.0, 1.0, 26, ["#b98a64", "#9c7352", "#876243"]) + ibox(3.4, 12.6, 1.0, 0.25, 46, ["#b98a64", "#9c7352", "#876243"])); put(13.3, plant(0.8, 13.0, 1.1)); put(14, plant(4.6, 9.8, 0.9));
    if (shooters.length) {
      s += ipoly([[0.5, 14.0, 0], [4.8, 14.0, 0], [4.8, D - 0.3, 0], [0.5, D - 0.3, 0]], "#6b7280", ' opacity=".5"')
        + ipoly([[0, 14.3, 12], [0, 17.3, 12], [0, 17.3, 175], [0, 14.3, 175]], "#e5e7eb", ' stroke="#9ca3af" stroke-width="3"')
        + '<g transform="' + skewX(0, 17.3, 170) + '"><text x="96" y="-6" class="of-neon" style="fill:#475569">استوديو التصوير</text></g>';
      put(16.5, iline([1.6, 14.9, 0], [1.6, 14.9, 125], "#475569", 5) + ibox(1.4, 14.7, 0.4, 0.7, 40, WHITE, 125) + iline([3.9, 15.2, 0], [3.9, 15.2, 125], "#475569", 5) + ibox(3.7, 15.0, 0.4, 0.7, 40, WHITE, 125));
      put(20.6, iline([3.1, 16.7, 72], [2.8, 17.0, 0], "#334155", 4) + iline([3.1, 16.7, 72], [3.4, 17.0, 0], "#334155", 4) + iline([3.1, 16.7, 72], [3.1, 16.4, 0], "#334155", 4) + ibox(2.95, 16.55, 0.5, 0.35, 20, DARK, 72));
      shooters.slice(0, 2).forEach((p, q) => {
        const x = 1.6 + q * 1.3, y = 16.4, i = idx.get(p), [cx, cy] = ip(x, y, 0);
        put(x + y + 0.6, hit(p, i, (p.away ? '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="22" ry="9" fill="none" stroke="#64748b" stroke-dasharray="4 4"/>' : standFig(p, i, x, y, false)) + pill(cx, cy + (p.away ? -16 : -190), firstName(p) + (p.tone === "ok" ? "" : " · " + p.status), p.tone)));
      });
      put(15, glassY(13.8, 0, 5));
    }
    // الإداريون: عنقودا مكاتب
    const deskUnit = (x, y, w, tone) => ibox(x, y, w, 1, 4, WHITE, 30) + ibox(x + 0.04, y + 0.04, 0.08, 0.9, 30, STEEL) + ibox(x + w - 0.12, y + 0.04, 0.08, 0.9, 30, STEEL) + ibox(x + w - 0.75, y + 0.1, 0.6, 0.8, 30, ["#e6ebf4", "#c8d0df", "#b0bacd"]);
    admins.forEach((p, k) => {
      const ox = 6.0 + (k % 3) * 2.4, oy = 5.8 + Math.floor(k / 3) * 3.1, yd = oy + 1.0, px = ox + 0.95, py = yd - 0.35, i = idx.get(p), last = k % 3 === 2 || k === admins.length - 1;
      let g = ipoly([[ox - 0.05, oy - 0.3, 0], [ox + 1.95, oy - 0.3, 0], [ox + 1.95, oy + 2.3, 0], [ox - 0.05, oy + 2.3, 0]], COLOR[p.tone], ' opacity=".14" stroke="' + COLOR[p.tone] + '" stroke-width="2"') + chairAt(px, py);
      if (!p.away) { g += hit(p, i, sitFig(p, i, px, py + 0.1, 100)); seatsIso.push({ i, x: px, y: py, p }); }
      g += deskUnit(ox + 0.1, yd, 1.7) + ibox(ox + 1.4, yd + 0.3, 0.14, 0.6, 24, DARK, 34) + ipoly([[ox + 1.54, yd + 0.4, 40], [ox + 1.54, yd + 0.8, 40], [ox + 1.54, yd + 0.8, 54], [ox + 1.54, yd + 0.4, 54]], COLOR[p.tone], ' class="of-screen" opacity=".7"' + delay(k, 0.6));
      put(ox + oy + 2.0, g);
      put(ox + oy - 0.3, glassX(ox - 0.05, oy - 0.3, oy + 2.3) + glassY(oy - 0.3, ox - 0.05, ox + 1.95));
      if (last) put(ox + 1.95 + oy + 2.3, glassX(ox + 1.95, oy - 0.3, oy + 2.3));
    });
    // قاعات التدريب: سبورة والمدرّبون أمامها
    tracks.forEach((t, k) => {
      const bx = 14.9 + (k % 2) * 2.8, by = 7.2 + Math.floor(k / 2) * 3.6, ti = idx.get(t), tr = staff.filter((p) => p.place === t.title);
      let g = ipoly([[bx - 1.35, by - 0.4, 0], [bx + 1.35, by - 0.4, 0], [bx + 1.35, by + 2.5, 0], [bx - 1.35, by + 2.5, 0]], "#cbd5e1", ' opacity=".35"')
        + ipoly([[bx - 1.35, by - 0.4, 0], [bx + 1.35, by - 0.4, 0], [bx + 1.35, by + 2.5, 0], [bx - 1.35, by + 2.5, 0]], COLOR[t.tone], ' opacity=".16" stroke="' + COLOR[t.tone] + '" stroke-width="3"')
        + iline([bx - 0.85, by, 0], [bx - 0.85, by, 110], "#64748b", 5) + iline([bx + 0.85, by, 0], [bx + 0.85, by, 110], "#64748b", 5)
        + ipoly([[bx - 1.05, by, 200], [bx + 1.05, by, 200], [bx + 1.05, by, 110], [bx - 1.05, by, 110]], "#f8fafc", ' stroke="' + (t.low ? COLOR.bad : "#94a3b8") + '" stroke-width="5"')
        + '<g transform="' + skewY(bx - 1.05, by, 200) + '"><text x="67" y="26" class="of-bd1">' + esc(cut(t.title, 15)) + '</text><text x="67" y="50" class="of-bd2"' + (t.low ? ' style="fill:#dc2626"' : "") + ">" + esc(cut(t.sub, 17)) + '</text><text x="67" y="75" class="of-bd3" style="fill:' + (t.tone === "ok" ? "#15803d" : t.tone === "wait" ? "#b45309" : "#475569") + '">● ' + esc(cut(t.status, 14)) + "</text></g>";
      g = hit(t, ti, g);
      const n = Math.min(tr.length, 3);
      tr.slice(0, 3).forEach((p, q) => { const x = bx + ((n - 1) / 2 - q) * 0.9, y = by + 1.65, i = idx.get(p); g += hit(p, i, (p.away ? '<ellipse cx="' + ip(x, y, 0)[0].toFixed(1) + '" cy="' + ip(x, y, 0)[1].toFixed(1) + '" rx="22" ry="9" fill="none" stroke="#64748b" stroke-dasharray="4 4"/>' : standFig(p, i, x, y, q === 0)) + pill(ip(x, y, 0)[0], ip(x, y, 0)[1] + (p.away ? -16 : -190), firstName(p) + (p.tone === "ok" ? "" : " · " + p.status), p.tone)); });
      if (!tr.length) g += '<text x="' + ip(bx, by + 1.2, 0)[0].toFixed(1) + '" y="' + ip(bx, by + 1.2, 0)[1].toFixed(1) + '" class="of-none">لا مدرّب مسجَّل</text>';
      put(bx + by + 0.9, g);
      put(bx - 1.35 + by - 0.4, glassX(bx - 1.35, by - 0.4, by + 2.5) + glassY(by - 0.4, bx - 1.35, bx + 1.35));
      if (k % 2 === 1 || k === tracks.length - 1) put(bx + 1.35 + by + 2.5, glassX(bx + 1.35, by - 0.4, by + 2.5));
    });
    // أسماء الإداريين فوق رؤوسهم
    let names = names0;
    seatsIso.forEach((q) => { const [cx, cy] = ip(q.x, q.y + 0.1, 100); names += hit(q.p, q.i, pill(cx, cy - 88, firstName(q.p) + (q.p.tone === "ok" ? "" : " · " + q.p.status), q.p.tone)); });
    admins.filter((p) => p.away).forEach((p) => { const k = admins.indexOf(p), [cx, cy] = ip(6.0 + (k % 3) * 2.4 + 0.95, 5.8 + Math.floor(k / 3) * 3.1 + 0.65, 60); names += hit(p, idx.get(p), pill(cx, cy - 18, firstName(p) + " · " + p.status, p.tone)); });
    names += hit(boss, idx.get(boss), pill(ip(2.7, 10.45, 0)[0], ip(2.7, 10.45, 100)[1] - 88, boss.title + (boss.presence === "حاضر" ? "" : " · " + boss.presence), boss.away ? "bad" : boss.tone));
    /* الزجاج الفاصل */
    put(14.2, glassX(5, 9.2, D - 0.2) + glassY(9.2, 0, 5)); put(9.2, glassX(5, 4.2, 9.2) + glassY(4.2, 0, 5));
    put(5.6, ibox(5.45, 0, 0.1, 1.2, 150, WHITE) + ibox(5.45, 2.8, 0.1, 1.7, 150, WHITE) + ibox(5.45, 1.2, 0.1, 1.6, 30, WHITE, 120));
    put(25.2, glassX(13, 0, 5) + glassY(5, 13, 14.4) + glassY(5, 15.6, W));
    ents.sort((a, b) => a[0] - b[0]); s += ents.map((e) => e[1]).join("") + names;
    /* بطاقات المناطق (قابلة للضغط) */
    const lab = (key, title, sub, tx, unused, lx, ly) => {
      const w = Math.max(title.length * 21, sub.length * 15) + 56, [x1, y1] = ip(tx[0], tx[1], tx[2]);
      return '<g class="of-zone" data-oz="' + key + '" tabindex="0" role="button" aria-label="' + esc(title + "، " + sub) + '"><path d="M' + lx + " " + ly + " L" + x1.toFixed(1) + " " + y1.toFixed(1) + '" class="of-lead"/><circle cx="' + x1.toFixed(1) + '" cy="' + y1.toFixed(1) + '" r="7" fill="#7dd3fc"/>'
        + '<rect x="' + (lx - w / 2) + '" y="' + (ly - 38) + '" width="' + w + '" height="84" rx="14" class="of-zbox"/><text x="' + lx + '" y="' + (ly - 4) + '" class="of-zt">' + esc(title) + '</text><text x="' + lx + '" y="' + (ly + 28) + '" class="of-zs">' + esc(sub) + "</text></g>";
    };
    const L = ip(0, D, 0), R = ip(W, 0, 0), B = ip(W, D, 0);
    const labels = [
      lab("conf", "قاعة الاجتماعات", zones.conf, [2.5, 6.5, 70], 0, ip(0, 6.5, 0)[0] - 330, ip(0, 6.5, 0)[1] - 190),
      lab("exec", "مكتب المدير", zones.exec, [1.6, 12.2, 110], 0, ip(0, 11.5, 0)[0] - 250, ip(0, 11.5, 0)[1] - 30),
      lab("lounge", "الاستقبال والوارد والصادر", zones.lounge, [2.4, 2.2, 40], 0, 0, -H - 90),
      lab("kitchen", "الضيافة والمطبخ", zones.kitchen, [8, 1.5, 70], 0, ip(8, 0, 0)[0] + 150, -H + 30),
      lab("tech", "غرفة أوامر نظام المركز", zones.tech, [17, 3, 80], 0, R[0] + 120, R[1] - 330),
      shooters.length ? lab("studio", "استوديو التصوير", zones.studio, [2.2, 16.2, 60], 0, L[0] - 100, L[1] + 70) : "",
      lab("work", "مكاتب الإداريين", zones.work, [9, 10, 0], 0, ip(5, D, 0)[0] - 240, ip(5, D, 0)[1] + 40),
      lab("train", "قاعات التدريب", zones.train, [17, 11, 0], 0, B[0] + 300, B[1] - 40)
    ];
    const vb = [L[0] - 330, -H - 170, R[0] - L[0] + 700, B[1] + H + 250];
    return '<svg width="100%" viewBox="' + vb.map((v) => Math.round(v)).join(" ") + '" role="group" aria-label="مقر المركز">' + s + '<g class="of-walkers"></g>' + labels.join("") + "</svg>";
  }

  function visit() {
    const root = $("view-office"), svg = document.querySelector("#of-body .of-stage > svg"), iso = view === "hq", pool = iso ? seatsIso : seats;
    if (!svg || !root.classList.contains("active") || document.hidden || calm() || pool.length < 2) return false;
    const layer = svg.querySelector(".of-walkers"); if (!layer || layer.querySelectorAll(".of-walker").length > 1 || !layer.animate) return false;
    const busy = [...layer.children].map((g) => +g.dataset.from);
    const free = pool.filter((q) => !busy.includes(q.i)); if (free.length < 2) return false;
    const a = free[Math.floor(Math.random() * free.length)], rest = free.filter((q) => q !== a), b = rest[Math.floor(Math.random() * rest.length)];
    const hide = (v) => svg.querySelectorAll('[data-seat="' + a.i + '"]').forEach((el) => { el.style.visibility = v; });
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g"), k = iso ? 1.1 : 1, word = ["صباح الخير", "للتوقيع", "تفضّل", "تمّت"][Math.floor(Math.random() * 4)];
    g.dataset.from = a.i; g.setAttribute("class", "of-walker");
    g.innerHTML = '<g transform="scale(' + k + ')">' + standing(a.p, 0, 0, a.i, false) + '<g class="of-paper">' + rect(34, -66, 24, 30, 3, "#fff", ' stroke="#94a3b8"') + line("M39 -58 h14 M39 -51 h14 M39 -44 h9", "#94a3b8", 2) + "</g></g>"
      + '<g class="of-say" opacity="0">' + rect(-46, -196 * k - 6, 92, 36, 14, "#fff") + path("M-8 " + (-160 * k - 6) + " l8 12 l8 -12 z", "#fff") + text(0, -172 * k - 6, "of-talk", word) + "</g>";
    layer.appendChild(g); hide("hidden");
    const at = (x, y) => "translate(" + x + "px," + y + "px)";
    let route;
    if (iso) {
      const aisles = [5.6, 8.2, 10.6, 13.0], mid = (a.x + b.x) / 2, aisle = aisles.reduce((m, v) => (Math.abs(v - mid) < Math.abs(m - mid) ? v : m), aisles[0]);
      route = [[a.x, a.y + 0.7], [aisle, a.y + 0.7], [aisle, b.y + 0.7], [b.x + 0.2, b.y + 0.7]].map((q) => ip(q[0], q[1], 0));
    } else {
      const home = [a.x - 138, a.y + 258], dest = [b.x + 140, b.y + 258];
      route = [home, [home[0], a.y + 262], [dest[0], b.y + 262], dest];
    }
    const len = (r) => r.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - r[i][0], p[1] - r[i][1]), 0) || 1;
    const walk = (r) => { let d = 0; const total = len(r); return r.map((p, i) => { if (i) d += Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]); return { transform: at(p[0], p[1]), offset: d / total }; }); };
    const time = Math.max(2200, Math.min(7000, len(route) * (iso ? 9 : 5)));
    g.style.transform = at(route[0][0], route[0][1]);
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
  /* فقاعات حوار عابرة فوق رؤوس الجالسين */
  function chat() {
    const root = $("view-office"), svg = document.querySelector("#of-body .of-stage > svg");
    if (view !== "hq" || !svg || !root.classList.contains("active") || document.hidden || calm() || !seatsIso.length) return;
    const layer = svg.querySelector(".of-walkers"), q = seatsIso[Math.floor(Math.random() * seatsIso.length)]; if (!layer) return;
    const [cx, cy] = ip(q.x, q.y, 100), g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "of-bubble");
    g.innerHTML = rect(cx + 20, cy - 108, 50, 30, 14, "#fff") + path("M" + (cx + 26) + " " + (cy - 80) + " l-4 12 l14 -12 z", "#fff") + text(cx + 45, cy - 87, "of-talk", ["…", "💬", "👍", "✔"][Math.floor(Math.random() * 4)]);
    layer.appendChild(g); setTimeout(() => g.remove(), 2300);
  }

  /* ===== شكل كل شخص ومكانه ===== */
  let editing = false, view = (function () { try { const v = localStorage.getItem("ofView3"); return v === "rooms" || v === "hq" ? v : "3d"; } catch (e) { return "3d"; } })();
  const setView = (v) => { view = v === "rooms" || v === "hq" ? v : "3d"; try { localStorage.setItem("ofView3", view); } catch (e) { /* */ } render(); };
  function zonesOf(todo, staff, tracks) {
    const st = App.store.get(), today = App.ui.todayISO(), admins = staff.filter((x) => !x.place), here = admins.filter((x) => !x.away).length;
    const cooksHere = staff.filter((x) => x.place === KITCHEN), mgr0 = staff.find((x) => x.place === BOSS), reco = staff.filter((x) => x.place === RECEPTION), shoot = staff.filter((x) => x.place === STUDIO), meet = (st.meetings || []).filter((m) => m && m.date).map((m) => String(m.date)).sort().pop(), withInv = tracks.filter((t) => t.tone !== "idle"), sent = withInv.filter((t) => t.tone === "ok").length;
    const reg = (st.registry || []).filter((r) => !r.deletedAt && String(r.date || r.fileDate || "").slice(0, 10) === today).length;
    return { exec: (mgr0 ? mgr0.title + " · " : "") + (todo.length ? todo.length + " بانتظارك" : "كل شيء تمام"), conf: meet ? "آخر محضر " + +meet.slice(8, 10) + "/" + +meet.slice(5, 7) : "لا محاضر بعد", lounge: (reco.length ? "الاستقبال: " + reco.map((x) => x.title.split(" ")[0] + (x.away ? " (" + x.status + ")" : "")).join("، ") + " · " : "") + (reg ? "قيود اليوم: " + reg : "لا قيود اليوم"), studio: shoot.length ? "المصوّر: " + shoot.map((x) => x.title.split(" ")[0] + (x.away ? " (" + x.status + ")" : "")).join("، ") : "لا مصوّر مسجَّل", kitchen: cooksHere.length ? "في المطبخ: " + cooksHere.filter((x) => !x.away).length + "/" + cooksHere.length : "كشف توزيع الضيافة", tech: "أوامر نظام المركز", work: "حاضرون " + here + "/" + admins.length, train: withInv.length ? "أرسلت الجرد " + sent + "/" + withInv.length : "قاعات المسارات" };
  }
  function editor(tracks, staff) {
    if (!staff.length) return "";
    const opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(label) + "</option>";
    return '<details class="of-edit"' + (editing ? " open" : "") + '><summary>🎨 شكل الشخصيات وأماكنها (اضغط الصورة لتغيير الشكل)</summary><div class="of-people">'
      + staff.map((p, i) => '<div><button type="button" data-of-look="' + i + '" title="' + esc((LOOKS.find((l) => l[0] === p.look) || LOOKS[0])[1]) + '">' + (p.photo ? '<img class="of-face" src="' + esc(p.photo) + '" alt="">' : '<svg width="56" height="64" viewBox="-40 -38 80 86">' + torso(0, 24, 26, p.shirt) + head(p.look, 0, 0, p.shirt, i) + "</svg>") + "</button>" + (p.photo ? '<button type="button" data-of-nophoto="' + i + '" title="إزالة الصورة">🗑️</button>' : "")
        + "<span>" + esc(p.title) + '</span><select data-of-place="' + i + '" aria-label="' + esc("مكان " + p.title) + '">' + opt("admin", "الإدارة (على مكتب)", p.place || "admin") + opt(BOSS, "المدير (مكتب المدير)", p.place || "admin") + opt(RECEPTION, "الاستقبال", p.place || "admin") + opt(STUDIO, "استوديو التصوير (المصوّر)", p.place || "admin") + opt(KITCHEN, "الضيافة (المطبخ)", p.place || "admin") + tracks.map((t) => opt(t.title, "مدرّب: " + t.title, p.place || "admin")).join("") + "</select></div>").join("")
      + "</div></details>";
  }
  /* ===== صور العاملين: تُقص حول الوجه وتُصغَّر وتُحفظ في بياناتك المزامَنة (لا في ملفات الموقع) =====
     المطابقة باسم تختاره أنت؛ لا يُتعرَّف على أحد من وجهه. اسم الملف إن طابق اسم عامل يُقترح. */
  let pending = [];
  async function facePhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = () => rej(new Error("تعذّرت قراءة " + file.name)); x.src = url; });
      const w = im.naturalWidth, h = im.naturalHeight, side = Math.min(w, h) * 0.74, c = document.createElement("canvas"); c.width = c.height = 128;
      const top = Math.max(0, Math.min(h - side, h * 0.38 - side / 2));
      c.getContext("2d").drawImage(im, (w - side) / 2, top, side, side, 0, 0, 128, 128);
      return c.toDataURL("image/jpeg", 0.82);
    } finally { URL.revokeObjectURL(url); }
  }
  /* اسم الملف هو اسم صاحبه: نتسامح في الألقاب والهمزات والمسافات، ولا نقبل إلا تطابقاً مع عامل واحد */
  const nameKey = (v) => norm(String(v || "").replace(/[_\-.()0-9٠-٩]+/g, " ").replace(/(^|\s)(م|أ|د|صورة|السيد|السيدة)(?=\s|$)/g, " ")).replace(/ى/g, "ي").replace(/(^|\s)(عبد|ابو|ام) /g, "$1$2");
  function matchName(fileName, staff) {
    const key = nameKey(String(fileName).replace(/\.[^.]+$/, "")), words = key.split(" ").filter(Boolean);
    if (!words.length) return "";
    const tests = [(k) => k === key, (k) => words.length > 1 && words.every((w) => k.split(" ").includes(w)), (k) => k.split(" ").length > 1 && k.split(" ").every((w) => words.includes(w)), (k) => words.length === 1 && k.split(" ")[0] === key];
    for (const t of tests) { const hit = staff.filter((p) => t(nameKey(p.full))); if (hit.length === 1) return hit[0].full; if (hit.length) return ""; }
    return "";
  }
  async function addPhotos(files) {
    const staff = ($("of-body") || {})._staff || [];
    for (const f of files) {
      if (!/^image\//.test(f.type)) continue;
      try {
        const name = matchName(f.name, staff);
        pending.push({ src: await facePhoto(f), name: pending.some((x) => x.name === name) ? "" : name, file: f.name.replace(/\.[^.]+$/, "") });
      } catch (e) { App.ui.toast(String(e.message || e)); }
    }
    savePhotos();   // ما طابق اسمه يُحفظ فوراً، والباقي يبقى لتختار اسمه
  }
  function savePhotos() {
    const H = core().HDR(), all = H.officePeople = H.officePeople || {}, done = pending.filter((x) => x.name);
    done.forEach((x) => { all[x.name] = Object.assign({}, all[x.name], { photo: x.src }); });
    pending = pending.filter((x) => !x.name);
    if (done.length) { core().save(); App.ui.toast("حُفظت " + done.length + " صورة"); }
    render();
  }
  function photoPanel(staff) {
    if (!pending.length) return "";
    const taken = new Set(pending.map((x) => x.name).filter(Boolean));
    return '<div class="of-photos"><h3>صور لم يطابق اسمها أحداً: اختر الاسم</h3><div>' + pending.map((x, i) => '<figure><img src="' + esc(x.src) + '" alt="صورة ' + (i + 1) + '"><small>' + esc(x.file) + '</small><select data-of-photo="' + i + '" aria-label="اسم صاحب الصورة ' + (i + 1) + '"><option value="">— الاسم —</option>'
      + staff.filter((p) => p.full === x.name || !taken.has(p.full)).map((p) => '<option value="' + esc(p.full) + '"' + (p.full === x.name ? " selected" : "") + ">" + esc(p.full) + (p.photo ? " (له صورة)" : "") + "</option>").join("")
      + "</select></figure>").join("") + '</div><button type="button" class="of-btn" data-of-act="photos-save">حفظ الصور المختارة (' + taken.size + ')</button> <button type="button" class="of-btn" data-of-act="photos-cancel">إلغاء الباقي</button></div>';
  }
  function setPerson(name, patch) {
    const H = core().HDR(), all = H.officePeople = H.officePeople || {};
    all[name] = Object.assign({}, all[name], patch);
    core().save(); render();
  }

  function render() {
    const host = $("of-body"); if (!host || !App.admReports) return;
    const today = App.ui.todayISO(), tracks = trackDesks(today), staff = staffDesks(today), todo = waiting(today), log = feed();
    staff.forEach((p) => { p.place = placeOf(p.full, tracks); p.look = (people()[p.full] || {}).look || "n"; p.photo = (people()[p.full] || {}).photo || ""; });
    const mgr = staff.find((p) => p.place === BOSS), rest = staff.filter((p) => p !== mgr);
    const boss = { kind: "boss", title: mgr ? mgr.title : "مكتبك", full: mgr ? mgr.full : "", sign: mgr ? "مكتب المدير" : "مكتبك", sub: "", status: todo.length ? todo.length + " بانتظارك" : "كل شيء تمام", tone: todo.length ? "wait" : "ok", shirt: "#d4af37", look: mgr ? mgr.look : "n", photo: mgr ? mgr.photo : "", away: !!(mgr && mgr.away), presence: mgr ? mgr.status : "حاضر" };
    const here = staff.filter((s) => !s.away).length, withInv = tracks.filter((t) => t.tone !== "idle"), sent = withInv.filter((t) => t.tone === "ok").length;
    const chip = (label0, value) => "<span><b>" + value + "</b> " + label0 + "</span>";
    const when = (at) => new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(at));
    host.innerHTML = '<div class="of-top">' + chip("العاملون الحاضرون", here + "/" + staff.length) + chip("مسارات أرسلت الجرد", sent + "/" + withInv.length) + chip("تقارير متأخرة", core().lateList().length) + chip("بانتظارك", todo.length)
      + '<span class="of-views"><button type="button" data-of-view="3d"' + (view === "3d" ? ' class="on"' : "") + '>🧊 ثلاثي الأبعاد</button><button type="button" data-of-view="hq"' + (view === "hq" ? ' class="on"' : "") + '>🏢 المقر</button><button type="button" data-of-view="rooms"' + (view === "rooms" ? ' class="on"' : "") + '>🚪 الغرف</button></span><button type="button" class="of-btn" data-of-act="full">⛶ ملء الشاشة</button>' + (staff.length ? '<label class="of-btn of-upload">📷 صور الموظفين<input type="file" id="of-photos" accept="image/*" multiple hidden></label>' : "") + "</div>" + photoPanel(staff)
      + '<div class="of-main"><div class="of-stage">' + (view === "3d" ? '<div class="of-3d"></div>' : view === "hq" ? hqScene(tracks, rest, boss, zonesOf(todo, staff, tracks)) : scene(tracks, rest, boss)) + (staff.length ? "" : '<p class="of-note">أضف أسماء العاملين من صفحة «دوام الموظفين» ليظهروا هنا.</p>') + editor(tracks, staff) + "</div>"
      + '<aside class="of-side"><div><h3>بانتظارك</h3>' + (todo.length ? "<ul>" + todo.map((x, i) => '<li style="border-color:' + COLOR[x.tone] + '"><button type="button" data-of-todo="' + i + '">' + esc(x.text) + "</button></li>").join("") + "</ul>" : '<p class="of-note">لا شيء الآن 👌</p>')
      + "</div><div><h3>آخر ما حدث</h3>" + (log.length ? '<ul class="of-log">' + log.map((x) => "<li><small>" + esc(when(x.at)) + "</small> " + esc(x.text) + "</li>").join("") + "</ul>" : '<p class="of-note">لا حركة بعد.</p>') + "</div></aside></div>";
    host._todo = todo; host._staff = staff;
    if (view === "3d") {
      items = tracks.concat(rest, [boss]); seats = []; seatsIso = [];
      const model = { items, tracks, staff: rest, boss, todo, zones: zonesOf(todo, staff, tracks), open: openDesk, openZone };
      /* بلا WebGL أو تعذّر تحميل المكتبة: نعود للمقر المرسوم لهذه الجلسة دون تغيير اختيارك المحفوظ */
      App.office3d.mount(host.querySelector(".of-3d"), model).catch((e) => { console.warn("3d", e); view = "hq"; render(); });
    }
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
  function openZone(k) {
    const go = { studio: "staffatt", conf: "meetings", lounge: "registry", kitchen: "hospitality", tech: "center", work: "staffatt", train: "inventory" };
    if (k === "exec") { nav("admreports"); return App.admTabs.go("today"); }
    if (go[k]) nav(go[k]);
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
      const vw = e.target.closest("[data-of-view]"); if (vw) return setView(vw.dataset.ofView);
      const oz = e.target.closest("[data-oz]"); if (oz) return openZone(oz.dataset.oz);
      if (e.target.closest('[data-of-act="photos-save"]')) return savePhotos();
      if (e.target.closest('[data-of-act="photos-cancel"]')) { pending = []; return render(); }
      const np = e.target.closest("[data-of-nophoto]"); if (np) return setPerson($("of-body")._staff[+np.dataset.ofNophoto].full, { photo: "" });
      const lk = e.target.closest("[data-of-look]");
      if (lk) { const p = $("of-body")._staff[+lk.dataset.ofLook], n = LOOKS.findIndex((l) => l[0] === p.look); return setPerson(p.full, { look: LOOKS[(n + 1) % LOOKS.length][0] }); }
      const d = e.target.closest("[data-of]"); if (d) return openDesk(items[+d.dataset.of]);
      const t = e.target.closest("[data-of-todo]"); if (t) return openTodo($("of-body")._todo[+t.dataset.ofTodo]);
      if (e.target.closest('[data-of-act="full"]')) { const el = $("of-body"); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); }
    });
    root.addEventListener("change", (e) => { if (e.target.id === "of-photos") return addPhotos([...e.target.files]); const ph = e.target.closest("[data-of-photo]"); if (ph) { pending[+ph.dataset.ofPhoto].name = ph.value; return render(); } const pl = e.target.closest("[data-of-place]"); if (pl) setPerson($("of-body")._staff[+pl.dataset.ofPlace].full, { place: pl.value }); });
    root.addEventListener("keydown", (e) => { const t = e.target.closest && e.target.closest("[data-of],[data-oz]"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (t.dataset.oz) openZone(t.dataset.oz); else openDesk(items[+t.dataset.of]); } });
    setInterval(() => { if (root.classList.contains("active") && !document.hidden && !editing && !pending.length && !root.querySelector(".of-walker")) render(); }, 60000);   // يلتقط ما وصل بالمزامنة
    setInterval(visit, 4500); setInterval(chat, 2600);
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  App.office = { addPhotos, render, _items: () => items, _visit: visit, setView, _view: () => view };
})();
