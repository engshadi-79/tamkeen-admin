/* «مكتب المركز» ثلاثي الأبعاد: المقر بغرفه وعامليه كما في بيانات تمكين. العرض فقط؛ البيانات والفتح من office.js.
   مكتبة three.js محلية في vendor/ وتُحمَّل عند فتح هذا العرض وحده. */
(function () {
  const App = window.App = window.App || {};
  const TONE = { ok: "#22c55e", wait: "#f59e0b", bad: "#ef4444", idle: "#94a3b8" };
  const SKIN = 0xf1c9a5, HAIR = 0x3b2a20;
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const first = (p) => String(p.title).split(" ")[0];
  let T = null, loading = null, W = null;   // W: العالم القائم (الرسّام والكاميرا يبقيان بين إعادات الرسم)

  const load = () => loading || (loading = import(new URL("vendor/three.module.min.js", document.baseURI).href).then((m) => (T = m)));

  /* ===== لبنات الرسم (الأشكال والخامات تُشارك فلا تتراكم في الذاكرة) ===== */
  const geos = new Map(), mats = new Map();
  const geo = (key, make) => geos.get(key) || geos.set(key, make()).get(key);
  const mat = (color, o) => { const key = color + JSON.stringify(o || ""); return mats.get(key) || mats.set(key, new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85 }, o))).get(key); };
  function mesh(g, material, x, y, z, parent) { const m = new T.Mesh(g, material); m.position.set(x, y, z); m.castShadow = !material.transparent; m.receiveShadow = true; parent.add(m); return m; }
  const box = (p, w, h, d, color, x, y, z, o) => mesh(geo("b" + [w, h, d], () => new T.BoxGeometry(w, h, d)), mat(color, o), x, y + h / 2, z, p);
  const cyl = (p, r1, r2, h, color, x, y, z, o) => mesh(geo("c" + [r1, r2, h], () => new T.CylinderGeometry(r1, r2, h, 14)), mat(color, o), x, y + h / 2, z, p);
  const ball = (p, r, color, x, y, z, o) => mesh(geo("s" + r, () => new T.SphereGeometry(r, 16, 12)), mat(color, o), x, y, z, p);

  function plant(p, x, z, k) { k = k || 1; cyl(p, 0.22 * k, 0.16 * k, 0.4 * k, 0xb8734a, x, 0, z); ball(p, 0.36 * k, 0x3f8a4a, x, 0.72 * k, z); ball(p, 0.26 * k, 0x4aa058, x - 0.18 * k, 0.95 * k, z + 0.05); ball(p, 0.22 * k, 0x357a40, x + 0.2 * k, 0.9 * k, z - 0.08); }
  function chair(p, x, z, back) { box(p, 0.6, 0.1, 0.6, 0x2b3350, x, 0.45, z); box(p, 0.6, 0.75, 0.1, 0x2b3350, x, 0.5, z + (back || -0.3)); cyl(p, 0.05, 0.05, 0.45, 0x8994a8, x, 0, z); cyl(p, 0.28, 0.28, 0.05, 0x262d3e, x, 0, z); }
  function deskAt(p, x, z, tone) {
    box(p, 1.7, 0.08, 0.85, 0xc9955f, x, 0.76, z);
    [-0.78, 0.78].forEach((dx) => box(p, 0.08, 0.76, 0.75, 0x657287, x + dx, 0, z));
    box(p, 0.06, 0.18, 0.06, 0x262d3e, x + 0.35, 0.84, z + 0.12); box(p, 0.7, 0.45, 0.05, 0x1c2231, x + 0.35, 1.0, z + 0.12);
    box(p, 0.62, 0.37, 0.01, TONE[tone] || TONE.idle, x + 0.35, 1.04, z + 0.088, { emissive: TONE[tone] || TONE.idle, emissiveIntensity: 0.55 });
    box(p, 0.5, 0.03, 0.18, 0xe5e7eb, x - 0.1, 0.84, z - 0.2); cyl(p, 0.06, 0.05, 0.13, 0xf8fafc, x - 0.6, 0.84, z);
  }
  /* جدار زجاجي بإطار داكن على طول المحور الأفقي أو العمودي */
  function glass(p, x1, z1, x2, z2) {
    const alongX = z1 === z2, len = Math.abs(alongX ? x2 - x1 : z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, dim = (l, t) => (alongX ? [l, t] : [t, l]);
    const [w, d] = dim(len, 0.05), [rw, rd] = dim(len, 0.09);
    box(p, w, 1.35, d, 0xbfe8f5, cx, 0.05, cz, { transparent: true, opacity: 0.2, roughness: 0.1 });
    box(p, rw, 0.08, rd, 0x2a3550, cx, 1.4, cz); box(p, rw, 0.06, rd, 0x2a3550, cx, 0, cz);
    for (let k = 0, n = Math.ceil(len / 1.8); k <= n; k++) { const o = -len / 2 + k * len / n; box(p, 0.08, 1.45, 0.08, 0x2a3550, cx + (alongX ? o : 0), 0, cz + (alongX ? 0 : o)); }
  }
  /* لوحة بنص عربي (سبورة أو لافتة) */
  function board(p, rows, w, h, x, y, z, bg, edge) {
    const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w);
    const g = c.getContext("2d"); g.fillStyle = bg || "#f8fafc"; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = edge || "#94a3b8"; g.lineWidth = 14; g.strokeRect(7, 7, c.width - 14, c.height - 14);
    g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle";
    rows.forEach((r, i) => { g.fillStyle = r[1] || "#0f172a"; g.font = "700 " + (r[2] || 46) + "px Cairo, Tahoma, sans-serif"; g.fillText(r[0], c.width / 2, c.height * (i + 0.8) / (rows.length + 0.6), c.width - 40); });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.userData.own = true; p.add(m);
    box(p, w + 0.1, h + 0.1, 0.06, 0x334155, x, y - (h + 0.1) / 2, z - 0.04);
    return m;
  }

  /* وجه من صورة: قرص يواجه الكاميرا دائماً مكان الرأس */
  function face(photo, ring) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const draw = (im) => { const g = c.getContext("2d"); g.save(); g.beginPath(); g.arc(64, 64, 60, 0, 7); g.clip(); g.fillStyle = "#e5e7eb"; g.fillRect(0, 0, 128, 128); if (im) g.drawImage(im, 0, 0, 128, 128); g.restore(); g.beginPath(); g.arc(64, 64, 60, 0, 7); g.lineWidth = 7; g.strokeStyle = ring; g.stroke(); tex.needsUpdate = true; };
    const im = new Image(); im.onload = () => draw(im); draw(); im.src = photo;
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.4 })); s.scale.set(0.72, 0.72, 1); s.userData.own = true; return s;
  }
  /* شخص: وركه عند (0,0.55)؛ pose(true) جالساً */
  function human(p, it) {
    const g = new T.Group(), body = new T.Group(); g.add(body); p.add(g);
    const shirt = new T.Color(it.shirt).getHex();
    const legs = [-0.13, 0.13].map((dx) => { const hip = new T.Group(); hip.position.set(dx, 0.62, 0); body.add(hip); box(hip, 0.19, 0.36, 0.19, 0x334155, 0, -0.36, 0); const knee = new T.Group(); knee.position.y = -0.34; hip.add(knee); box(knee, 0.17, 0.3, 0.17, 0x334155, 0, -0.28, 0); box(knee, 0.19, 0.09, 0.3, 0x0f172a, 0, -0.36, 0.06); return { hip, knee }; });
    cyl(body, 0.22, 0.28, 0.66, shirt, 0, 0.6, 0);
    const arms = [-1, 1].map((s) => { const sh = new T.Group(); sh.position.set(s * 0.3, 1.18, 0); body.add(sh); box(sh, 0.12, 0.34, 0.12, shirt, 0, -0.34, 0); const el = new T.Group(); el.position.y = -0.32; sh.add(el); box(el, 0.11, 0.28, 0.11, shirt, 0, -0.28, 0); ball(el, 0.07, SKIN, 0, -0.31, 0); return { sh, el }; });
    const head = new T.Group(); head.position.y = 1.47; body.add(head);
    if (it.photo) { const f = face(it.photo, TONE[it.tone] || TONE.idle); f.position.y = 0.12; head.add(f); }
    else { ball(head, 0.2, SKIN, 0, 0, 0); [-0.07, 0.07].forEach((dx) => ball(head, 0.025, 0x1b1c24, dx, 0.02, 0.19)); }
    if (it.photo) { /* الصورة فيها الشعر أو الحجاب */ }
    else if (it.look === "w") { const veil = new T.Color(shirt).multiplyScalar(0.6).getHex(); ball(head, 0.23, veil, 0, 0.03, -0.05); box(head, 0.42, 0.3, 0.14, veil, 0, -0.3, -0.12); }
    else { const hair = it.look === "wh" ? 0x5a3825 : HAIR; ball(head, 0.205, hair, 0, 0.06, -0.035); if (it.look === "wh") box(head, 0.4, 0.34, 0.12, hair, 0, -0.3, -0.14); if (it.look === "mb") ball(head, 0.12, hair, 0, -0.11, 0.09); }
    const pose = (sit) => { body.position.y = sit ? -0.1 : 0.04; legs.forEach((l) => { l.hip.rotation.x = sit ? -1.5 : 0; l.knee.rotation.x = sit ? 1.5 : 0; }); arms.forEach((a) => { a.sh.rotation.x = sit ? -0.55 : 0; a.el.rotation.x = sit ? -0.95 : 0; a.sh.rotation.z = 0; }); };
    return { g, arms, head, pose };
  }

  /* ===== المقر: مواضع الغرف ثابتة، وقاعات المسارات تتمدّد بعددها ===== */
  const ROOMS = { exec: [-9, 0, -13, -6], conf: [-18, -9, -13, -6], tech: [0, 9, -13, -6], kitchen: [9, 18, -13, -6], studio: [-18, -10, -4, 4], lounge: [-18, -10, 5, 13], work: [-9, 4, -4, 13], train: [5, 18, -4, 13] };
  const NAMES = { exec: "مكتب المدير", conf: "قاعة الاجتماعات", tech: "غرفة أوامر نظام المركز", kitchen: "المطبخ والضيافة", studio: "استوديو التصوير", lounge: "الاستقبال", work: "مكاتب الإداريين", train: "قاعات التدريب" };
  const FLOOR = { exec: 0x8c3b34, conf: 0x41597d, tech: 0x1f2940, kitchen: 0xd9d4c8, studio: 0x6b7280, lounge: 0x5b7a64, work: 0xb98a5a, train: 0x9a9181 };

  function build(M) {
    const root = new T.Group(), people = [], tags = [], desks = [];
    const items = M.items, idx = new Map(items.map((x, i) => [x, i]));
    const admins = M.staff.filter((p) => !p.place), at = (k) => M.staff.filter((p) => p.place === k);
    const rows = Math.max(1, Math.ceil(M.tracks.length / 2)), deskRows = Math.ceil(admins.length / 4), zEnd = Math.max(13, -4 + rows * 5.2, -2.4 + deskRows * 3.4 + 1);
    const R = JSON.parse(JSON.stringify(ROOMS)); R.work[3] = R.train[3] = zEnd; R.lounge[3] = zEnd;

    /* الأرض والممرات والجدران الخارجية */
    box(root, 37, 0.4, zEnd + 14, 0xa9794c, 0, -0.42, (zEnd - 13) / 2);
    for (let z = -12; z < zEnd; z += 1) box(root, 37, 0.005, 0.03, 0x8a5f3a, 0, -0.019, z);
    box(root, 37, 3, 0.3, 0xe9e3d7, 0, 0, -13.35); box(root, 0.3, 3, zEnd + 14, 0xded7c8, -18.65, 0, (zEnd - 13) / 2);
    for (let x = -15; x <= 15; x += 6) { box(root, 2.4, 1.2, 0.05, 0xa9d6ef, x, 1.3, -13.18, { emissive: 0x6aa9d6, emissiveIntensity: 0.35 }); box(root, 0.07, 1.2, 0.07, 0xf1f5f9, x, 1.3, -13.15); }
    Object.keys(R).forEach((k) => {
      const [x1, x2, z1, z2] = R[k];
      if (k === "studio" && !at("@studio").length) return;
      box(root, x2 - x1 - 0.3, 0.03, z2 - z1 - 0.3, FLOOR[k], (x1 + x2) / 2, -0.02, (z1 + z2) / 2);
      if (k !== "work" && k !== "train") { glass(root, x2 - 0.1, z1, x2 - 0.1, z2 - 0.6); glass(root, x1, z2 - 0.1, x1 + (x2 - x1) * 0.35, z2 - 0.1); glass(root, x1 + (x2 - x1) * 0.65, z2 - 0.1, x2, z2 - 0.1); }
      if (k !== "train") tags.push({ cls: "of3-room", zone: k, pos: new T.Vector3((x1 + x2) / 2, 2.7, z1 + 0.8), html: "<b>" + esc(NAMES[k]) + "</b><small>" + esc(M.zones[k] || "") + "</small>" });
    });

    /* شخص + بطاقة اسمه */
    const put = (it, x, z, ry, o) => {
      const i = idx.get(it), h = it.away ? null : human(root, it);
      if (h) { h.g.position.set(x, 0, z); h.g.rotation.y = ry; h.pose(!!o.sit); h.g.traverse((m) => { m.userData.person = i; }); }
      const tag = { cls: "of3-name", person: i, pos: new T.Vector3(x, o.sit ? 2.05 : 2.3, z), html: (it.photo ? '<img src="' + esc(it.photo) + '" alt="" style="border-color:' + TONE[it.tone] + '">' : '<i style="background:' + TONE[it.tone] + '"></i>') + esc(it.kind === "boss" ? it.title : first(it)) + (it.tone === "ok" || it.kind === "boss" ? "" : " · " + esc(it.status)) };
      tags.push(tag);
      people.push(Object.assign({ i, it, h, tag, x, z, ry, k: people.length }, o));
    };

    /* مكتب المدير */
    const [ex1, ex2, ez1] = R.exec, bx = (ex1 + ex2) / 2;
    box(root, 4.4, 0.02, 3.4, 0x6e2d28, bx, 0.012, ez1 + 3);
    chair(root, bx, ez1 + 1.9); deskAt(root, bx, ez1 + 2.9, M.boss.tone); box(root, 1.1, 0.08, 0.85, 0x7a4f2e, bx - 1.35, 0.76, ez1 + 2.9); box(root, 1.1, 0.76, 0.1, 0x7a4f2e, bx - 1.35, 0, ez1 + 2.9);
    ball(root, 0.2, 0x3b82f6, bx - 1.3, 1.06, ez1 + 2.9); cyl(root, 0.1, 0.14, 0.04, 0xd4af37, bx - 1.3, 0.84, ez1 + 2.9);
    [-1, 1].forEach((s) => chair(root, bx + s * 1.1, ez1 + 4.4, 0.3));
    box(root, 2.6, 1.9, 0.4, 0x7a4f2e, bx + 2.7, 0, ez1 + 0.3); for (let k = 0; k < 18; k++) box(root, 0.16, 0.34, 0.1, [0xef4444, 0x2563eb, 0xeab308, 0x10b981][k % 4], bx + 1.65 + (k % 9) * 0.24, 0.55 + Math.floor(k / 9) * 0.6, ez1 + 0.52);
    board(root, [[M.boss.sign, "#fde68a", 52], [M.boss.status, TONE[M.boss.tone], 44]], 2.6, 0.9, bx - 2.2, 2.2, ez1 + 0.2, "#2a2312", "#d4af37");
    plant(root, ex1 + 0.8, ez1 + 0.9, 1.2); put(M.boss, bx, ez1 + 1.95, 0, { sit: true });

    /* الاجتماعات */
    const [cx1, cx2, cz1] = R.conf, mx = (cx1 + cx2) / 2;
    box(root, 4.6, 0.1, 2.1, 0xc9955f, mx, 0.72, cz1 + 3.4); box(root, 0.5, 0.72, 1.2, 0x657287, mx, 0, cz1 + 3.4);
    [-1.6, 0, 1.6].forEach((dx) => { chair(root, mx + dx, cz1 + 1.9); chair(root, mx + dx, cz1 + 4.9, 0.3); box(root, 0.4, 0.02, 0.3, 0xf8fafc, mx + dx, 0.83, cz1 + 3.4); });
    board(root, [["قاعة الاجتماعات", "#e0f2fe", 48], [M.zones.conf, "#38bdf8", 40]], 3, 1.1, mx, 2.1, cz1 + 0.2, "#16213b", "#0b1226");

    /* غرفة الأوامر */
    const [tx1, tx2, tz1] = R.tech;
    for (let k = 0; k < 6; k++) { const x = tx1 + 1 + k * 1.1; box(root, 0.95, 2.1, 0.9, 0x1c2231, x, 0, tz1 + 0.7); for (let j = 0; j < 5; j++) box(root, 0.7, 0.07, 0.03, j % 2 ? 0x22d3ee : 0x4ade80, x, 0.35 + j * 0.33, tz1 + 1.16, { emissive: j % 2 ? 0x22d3ee : 0x4ade80, emissiveIntensity: 0.9 }); }
    deskAt(root, (tx1 + tx2) / 2, tz1 + 4.2, "ok"); deskAt(root, (tx1 + tx2) / 2 + 2, tz1 + 4.2, "ok"); chair(root, (tx1 + tx2) / 2, tz1 + 3.3);

    /* المطبخ */
    const [kx1, kx2, kz1] = R.kitchen;
    box(root, 6, 0.9, 0.9, 0xc9955f, kx1 + 3.3, 0, kz1 + 0.7); box(root, 6.1, 0.07, 1, 0xf5f7fb, kx1 + 3.3, 0.9, kz1 + 0.7); box(root, 1.1, 2.2, 1, 0x9aa7bd, kx2 - 1.2, 0, kz1 + 0.8);
    box(root, 0.5, 0.45, 0.4, 0x1c2231, kx1 + 1.6, 0.97, kz1 + 0.6); cyl(root, 0.18, 0.18, 0.3, 0xcbd5e1, kx1 + 3.6, 0.97, kz1 + 0.7);
    box(root, 2.6, 0.08, 1.4, 0xc9955f, kx1 + 4.2, 0.74, kz1 + 4.3); cyl(root, 0.1, 0.1, 0.74, 0x657287, kx1 + 4.2, 0, kz1 + 4.3);
    [-0.8, 0.8].forEach((dx) => { chair(root, kx1 + 4.2 + dx, kz1 + 3.2); chair(root, kx1 + 4.2 + dx, kz1 + 5.4, 0.3); });
    at("@kitchen").slice(0, 4).forEach((p, q) => put(p, kx1 + 1.2 + q * 1.4, kz1 + 1.9, q % 2 ? 0.4 : -0.4, {}));

    /* الاستقبال */
    const [lx1, , lz1] = R.lounge;
    box(root, 3.8, 1, 0.7, 0xc9955f, lx1 + 3.4, 0, lz1 + 3.4); box(root, 3.9, 0.07, 0.85, 0xf5f7fb, lx1 + 3.4, 1, lz1 + 3.4);
    [[lx1 + 1.1, lz1 + 5.6], [lx1 + 6.2, lz1 + 5.6]].forEach(([x, z]) => { box(root, 1.2, 0.45, 2, 0x7d8fb3, x, 0, z); box(root, 0.3, 0.95, 2, 0x62759b, x + (x < lx1 + 3 ? -0.5 : 0.5), 0, z); });
    box(root, 1, 0.4, 1, 0xf5f7fb, lx1 + 3.6, 0, lz1 + 5.8); plant(root, lx1 + 0.8, lz1 + 0.8, 1.3); plant(root, lx1 + 7, lz1 + 0.8, 1);
    at("@reception").slice(0, 2).forEach((p, q) => { const x = lx1 + 2.4 + q * 1.8; chair(root, x, lz1 + 2.3); put(p, x, lz1 + 2.35, 0, { sit: true }); });

    /* الاستوديو */
    if (at("@studio").length) {
      const [sx1, , sz1] = R.studio;
      box(root, 0.1, 2.4, 4.2, 0xe5e7eb, sx1 + 0.4, 0, sz1 + 4);
      [[sx1 + 2, sz1 + 1.4], [sx1 + 2, sz1 + 6.6]].forEach(([x, z]) => { cyl(root, 0.04, 0.04, 1.9, 0x475569, x, 0, z); box(root, 0.25, 0.55, 0.7, 0xf8fafc, x, 1.8, z, { emissive: 0xfff7e0, emissiveIntensity: 0.7 }); });
      cyl(root, 0.04, 0.3, 1.2, 0x334155, sx1 + 5, 0, sz1 + 4); box(root, 0.55, 0.38, 0.4, 0x262d3e, sx1 + 5, 1.2, sz1 + 4);
      at("@studio").slice(0, 2).forEach((p, q) => put(p, sx1 + 5.9, sz1 + 3 + q * 2, -Math.PI / 2, {}));
    }

    /* الإداريون: أربعة مكاتب في الصف */
    admins.forEach((p, k) => {
      const x = -7.2 + (k % 4) * 3.1, z = -1.8 + Math.floor(k / 4) * 3.4;
      box(root, 2.6, 0.03, 2.5, new T.Color(TONE[p.tone]).getHex(), x, 0, z, { transparent: true, opacity: 0.18 });
      chair(root, x, z - 0.55); deskAt(root, x, z + 0.35, p.tone);
      box(root, 0.08, 1.15, 1.9, 0xcbd5e1, x - 1.4, 0, z); put(p, x, z - 0.5, 0, { sit: true }); desks.push(idx.get(p));
    });
    plant(root, -8.4, zEnd - 0.8, 1.2); plant(root, 3.5, zEnd - 0.8, 1.2); plant(root, 3.5, -3.3, 1);

    /* قاعات المسارات: عمودان */
    const [rx1, rx2, rz1] = R.train, rw = (rx2 - rx1) / 2, rd = (zEnd - rz1) / rows;
    M.tracks.forEach((t, k) => {
      const col = k % 2, row = Math.floor(k / 2), x = rx1 + rw * (col + 0.5), z = rz1 + rd * row;
      box(root, rw - 0.35, 0.035, rd - 0.35, new T.Color(TONE[t.tone]).lerp(new T.Color(0x9a9181), 0.78).getHex(), x, 0, z + rd / 2);
      glass(root, x - rw / 2 + 0.05, z + 0.1, x - rw / 2 + 0.05, z + rd - 1.5); glass(root, x - rw / 2, z + 0.05, x + rw / 2, z + 0.05);
      [-1.4, 1.4].forEach((dx) => cyl(root, 0.04, 0.04, 1, 0x64748b, x + dx, 0, z + 0.45));
      const b = board(root, [[t.title, "#0f172a", 44], [t.sub, t.low ? "#dc2626" : "#1d4ed8", 38], ["● " + t.status, t.tone === "ok" ? "#15803d" : t.tone === "wait" ? "#b45309" : "#475569", 36]], 3.6, 1.45, x, 1.75, z + 0.5, "#f8fafc", t.low ? TONE.bad : "#94a3b8");
      b.userData.person = idx.get(t);
      tags.push({ cls: "of3-name of3-track", person: idx.get(t), pos: new T.Vector3(x, 2.75, z + 0.5), html: '<i style="background:' + TONE[t.tone] + '"></i>' + esc(t.title) });
      for (let q = 0; q < 4; q++) { const sx = x - 1.65 + q * 1.1; box(root, 0.75, 0.07, 0.5, 0xc9955f, sx, 0.68, z + rd - 1.5); box(root, 0.07, 0.68, 0.07, 0x657287, sx, 0, z + rd - 1.5); chair(root, sx, z + rd - 0.85, 0.28); }
      const tr = at(t.title).slice(0, 3);
      tr.forEach((p, q) => put(p, x + (q - (tr.length - 1) / 2) * 1.15, z + 1.7, 0, { teach: q === 0 }));
    });
    return { root, people, tags, desks, rooms: R, zEnd };
  }

  /* ===== العالم: رسّام وكاميرا تدور وتقترب ===== */
  function world() {
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color(0x0b1330);
    const camera = new T.PerspectiveCamera(38, 1.6, 0.5, 400);
    scene.add(new T.HemisphereLight(0xfff4e0, 0x35406a, 1.5));
    const sun = new T.DirectionalLight(0xffe2b8, 1.8); sun.position.set(14, 28, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 }); sun.shadow.bias = -0.0008; scene.add(sun);
    const box0 = document.createElement("div"); box0.className = "of3";
    box0.innerHTML = '<div class="of3-tabs"></div><div class="of3-view"><div class="of3-tags"></div></div><div class="of3-card" hidden></div><p class="of3-help">اسحب للدوران · العجلة أو إصبعان للتقريب · زر الفأرة الأيمن للتحريك · اضغط شخصاً أو سبورة</p>';
    const view = box0.querySelector(".of3-view"); view.prepend(renderer.domElement);
    const w = { renderer, scene, camera, box: box0, view, cam: { yaw: 0.55, pitch: 0.82, dist: 42, x: 0, z: 2 }, goal: null, model: null, built: null, sig: "", walker: null, nextWalk: 0, running: false };
    controls(w); return w;
  }
  function controls(w) {
    const el = w.view, pts = new Map(); let moved = 0, pinch = 0;
    const clamp = () => { const c = w.cam; c.pitch = Math.min(1.45, Math.max(0.25, c.pitch)); c.dist = Math.min(90, Math.max(6, c.dist)); c.x = Math.min(20, Math.max(-20, c.x)); c.z = Math.min(24, Math.max(-15, c.z)); };
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; pts.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); moved = 0; pinch = 0; w.goal = null; });
    el.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1], c = w.cam; moved += Math.abs(dx) + Math.abs(dy); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) c.dist *= pinch / d; pinch = d; }
      else if (e.buttons & 2 || e.shiftKey) { const k = c.dist / 700; c.x -= (dx * Math.cos(c.yaw) + dy * Math.sin(c.yaw)) * k; c.z -= (dy * Math.cos(c.yaw) - dx * Math.sin(c.yaw)) * k; }
      else { c.yaw -= dx * 0.006; c.pitch += dy * 0.005; }
      clamp();
    });
    const up = (e) => {
      if (!pts.delete(e.pointerId) || moved > 6 || e.type !== "pointerup" || !w.built) return;
      const r = w.renderer.domElement.getBoundingClientRect(), ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), w.camera);
      const hit = ray.intersectObject(w.built.root, true).find((h) => h.object.isSprite || !(h.object.material && h.object.material.transparent));
      if (hit && hit.object.userData.person != null) card(w, hit.object.userData.person); else w.box.querySelector(".of3-card").hidden = true;
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", (e) => { e.preventDefault(); w.goal = null; w.cam.dist *= e.deltaY > 0 ? 1.1 : 0.9; clamp(); }, { passive: false });
    w.box.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      e.stopPropagation();
      if (b.dataset.of3Go) return fly(w, b.dataset.of3Go);
      if (b.dataset.of3Person != null) return card(w, +b.dataset.of3Person);
      if (b.dataset.of3Zone) return fly(w, b.dataset.of3Zone);
      if (b.dataset.of3Open != null) return w.model.open(w.model.items[+b.dataset.of3Open]);
      if (b.dataset.of3OpenZone) return w.model.openZone(b.dataset.of3OpenZone);
      if (b.dataset.of3Close != null) w.box.querySelector(".of3-card").hidden = true;
    });
  }
  /* زر غرفة: تطير الكاميرا إليها، وبطاقتها تفتح صفحتها */
  function fly(w, key) {
    const R = w.built.rooms[key];
    w.goal = R ? { x: (R[0] + R[1]) / 2, z: (R[2] + R[3]) / 2, dist: Math.max(13, Math.max(R[1] - R[0], R[3] - R[2]) * 1.55), pitch: 0.85, yaw: 0.2 } : { x: 0, z: 2, dist: 42, pitch: 0.82, yaw: 0.55 };
    const c = w.box.querySelector(".of3-card"); c.hidden = !R;
    if (R) c.innerHTML = '<button type="button" class="of3-x" data-of3-close aria-label="إغلاق">✕</button><h4>' + esc(NAMES[key]) + "</h4><p>" + esc(w.model.zones[key] || "") + '</p><button type="button" class="of3-go" data-of3-open-zone="' + key + '">افتح صفحتها</button>';
  }
  function card(w, i) {
    const it = w.model.items[i], c = w.box.querySelector(".of3-card"); if (!it) return;
    const who = w.built.people.find((p) => p.i === i), t = w.built.tags.find((g) => g.person === i);
    if (t) w.goal = { x: t.pos.x, z: t.pos.z, dist: 12, pitch: 0.7, yaw: w.cam.yaw };
    const role = it.kind === "track" ? "مسار تدريبي" : it.kind === "boss" ? "المدير" : it.place === "@kitchen" ? "الضيافة" : it.place === "@reception" ? "الاستقبال" : it.place === "@studio" ? "التصوير" : it.place ? "مدرّب: " + it.place : "الإدارة";
    const trainers = it.kind === "track" ? w.model.staff.filter((p) => p.place === it.title).map(first).join("، ") : "";
    c.hidden = false;
    c.innerHTML = '<button type="button" class="of3-x" data-of3-close aria-label="إغلاق">✕</button>' + (it.photo ? '<img class="of-face" src="' + esc(it.photo) + '" alt="">' : "") + '<h4>' + esc(it.full || it.title) + "</h4><small>" + esc(role) + '</small><p><i style="background:' + TONE[it.tone] + '"></i>' + esc(it.status) + (it.sub ? " — " + esc(it.sub) : "") + "</p>"
      + (it.kind === "track" ? "<p>المدرّبون: " + esc(trainers || "لا أحد مسجَّل") + "</p>" : "") + (it.kind === "boss" && w.model.todo.length ? "<ul>" + w.model.todo.slice(0, 5).map((x) => "<li>" + esc(x.text) + "</li>").join("") + "</ul>" : "")
      + (who && who.it.away ? "<p>غير موجود في المكتب الآن</p>" : "") + '<button type="button" class="of3-go" data-of3-open="' + i + '">' + (it.kind === "track" ? "افتح الجرد" : it.kind === "boss" ? "افتح تقرير اليوم" : "افتح الدوام") + "</button>";
  }

  /* ===== الحركة: كتابة وشرح، وموظف يقوم بورقة إلى زميله ثم يعود ===== */
  const calm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function animate(w, now) {
    const s = now / 1000, B = w.built;
    if (!calm()) B.people.forEach((p) => {
      if (!p.h || p === (w.walker && w.walker.p)) return;
      if (p.sit) p.h.arms.forEach((a, n) => { a.el.rotation.x = -0.95 + Math.sin(s * 9 + p.k * 2 + n * 3) * 0.12; });
      else if (p.teach) { const a = p.h.arms[1]; a.sh.rotation.z = 1.7 + Math.sin(s * 2 + p.k) * 0.25; a.el.rotation.x = -0.5; }
      p.h.head.rotation.y = Math.sin(s * 0.6 + p.k * 1.7) * 0.35;
    });
    const pool = B.people.filter((p) => p.h && B.desks.includes(p.i));
    if (!w.walker && !calm() && pool.length > 1 && now > w.nextWalk) {
      const a = pool[Math.floor(Math.random() * pool.length)], rest = pool.filter((p) => p !== a), b = rest[Math.floor(Math.random() * rest.length)];
      const path = [[a.x, a.z], [a.x - 1.1, a.z - 0.2], [a.x - 1.1, a.z - 1.35], [b.x + 1.1, a.z - 1.35], [b.x + 1.1, b.z - 0.3]].map((q) => new T.Vector3(q[0], 0, q[1]));
      a.h.pose(false); w.walker = { p: a, path: path.concat(path.slice(0, -1).reverse()), n: 1, last: now, wait: 0, turn: path.length };
    }
    const k = w.walker; if (!k) return;
    const dt = Math.min(0.05, (now - k.last) / 1000), g = k.p.h.g; k.last = now;
    if (k.wait > now) return;
    const to = k.path[k.n], d = to.clone().sub(g.position), len = d.length(), step = 1.9 * dt;
    if (len > step) { g.position.addScaledVector(d, step / len); g.rotation.y = Math.atan2(d.x, d.z); g.position.y = Math.abs(Math.sin(s * 8)) * 0.05; k.p.h.arms.forEach((a, n) => { a.sh.rotation.x = Math.sin(s * 8 + n * Math.PI) * 0.4; }); }
    else {
      g.position.copy(to); k.n++;
      if (k.n === k.turn) k.wait = now + 1800;
      if (k.n >= k.path.length) { g.position.set(k.p.x, 0, k.p.z); g.rotation.y = k.p.ry; k.p.h.pose(true); w.walker = null; w.nextWalk = now + 3500; }
    }
    k.p.tag.pos.set(g.position.x, w.walker ? 2.3 : 2.05, g.position.z);
  }

  function frame(w, now) {
    const host = document.getElementById("view-office");
    if (!w.box.isConnected || !host || !host.classList.contains("active")) { w.running = false; return; }
    requestAnimationFrame((t) => frame(w, t));
    if (document.hidden) return;
    const width = w.view.clientWidth, height = w.view.clientHeight; if (!width || !height) return;
    const size = w.renderer.getSize(new T.Vector2()); if (size.x !== width || size.y !== height) { w.renderer.setSize(width, height, false); w.camera.aspect = width / height; w.camera.updateProjectionMatrix(); }
    const c = w.cam;
    if (w.goal) { let far = 0; Object.keys(w.goal).forEach((k) => { c[k] += (w.goal[k] - c[k]) * 0.09; far = Math.max(far, Math.abs(w.goal[k] - c[k])); }); if (far < 0.02) w.goal = null; }
    const dist = c.dist * Math.max(1, 1.5 / w.camera.aspect);   // الشاشة الضيقة تبتعد ليظهر المقر
    w.camera.position.set(c.x + Math.sin(c.yaw) * Math.cos(c.pitch) * dist, Math.sin(c.pitch) * dist, c.z + Math.cos(c.yaw) * Math.cos(c.pitch) * dist);
    w.camera.lookAt(c.x, 0.5, c.z);
    animate(w, now); place(w, width, height); w.renderer.render(w.scene, w.camera);
  }
  function place(w, width, height) {
    const v = new T.Vector3(), far = w.cam.dist > 34;
    w.view.classList.toggle("far", far);
    w.built.tags.forEach((t) => { v.copy(t.pos).project(w.camera); t.el.style.display = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.1 ? "" : "none"; t.el.style.transform = "translate(" + ((v.x + 1) / 2 * width).toFixed(1) + "px," + ((1 - v.y) / 2 * height).toFixed(1) + "px) translate(-50%,-100%)"; });
  }

  function dispose(root) { root.traverse((m) => { if (m.userData.own) { if (!m.isSprite) m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }); }

  async function mount(host, model) {
    await load();
    if (!W) W = world();
    const w = W; host.append(w.box); w.model = model;
    const sig = JSON.stringify([model.items, model.zones, model.todo.map((x) => x.text)]);
    if (sig !== w.sig) {
      if (w.built) { w.scene.remove(w.built.root); dispose(w.built.root); }
      w.built = build(model); w.scene.add(w.built.root); w.sig = sig; w.walker = null;
      const layer = w.box.querySelector(".of3-tags"); layer.textContent = "";
      w.built.tags.forEach((t) => { const b = document.createElement("button"); b.type = "button"; b.className = t.cls; b.innerHTML = t.html; if (t.person != null) b.dataset.of3Person = t.person; else b.dataset.of3Zone = t.zone; layer.append(b); t.el = b; });
      w.box.querySelector(".of3-tabs").innerHTML = ["", "work", "train", "exec", "conf", "lounge", "kitchen", "tech"].concat(model.staff.some((p) => p.place === "@studio") ? ["studio"] : []).map((k) => '<button type="button" data-of3-go="' + (k || "all") + '">' + esc(k ? NAMES[k] : "نظرة عامة") + "</button>").join("");
      w.box.querySelector(".of3-card").hidden = true;
    }
    if (!w.running) { w.running = true; requestAnimationFrame((t) => frame(w, t)); }
  }
  App.office3d = { mount, _world: () => W };
})();
