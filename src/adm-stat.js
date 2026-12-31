/* التقرير الإحصائي الملحق بالتقرير الإداري الشهري (AR-F03): أرقام الحضور حسب المسار والجنس والوضع الصحي والحالة الاجتماعية والدخل والمنطقة،
   مع النسب والفقرات التحليلية والرسوم البيانية تُحسب كلها من الأرقام المُدخَلة. يستعمله adm-reports.js في النموذج والمعاينة وملف Word. */
(function () {
  const App = window.App = window.App || {};
  const LAT = (v) => String(v == null ? "" : v).replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/[٫]/g, ".");
  const nz = (v) => { const n = Number(LAT(v).replace(/[^\d.]/g, "")); return isFinite(n) ? n : 0; };
  const fmt = (n) => String(n);
  const pc = (n, t) => (t ? (Math.round((n / t) * 1000) / 10).toFixed(1) + "%" : "0.0%");
  const dmy = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "-" + m[2] + "-" + m[1] : ""; };
  const dayCount = (a, b) => { if (!a || !b) return 0; const x = new Date(a + "T12:00:00"), y = new Date(b + "T12:00:00"); return Math.max(0, Math.round((y - x) / 864e5) + 1); };
  const join = (a) => (a.length <= 1 ? a.join("") : a.slice(0, -1).join("، ") + " و" + a[a.length - 1]);
  const DIST = { health: ["سليم", "ذوي إعاقة"], marital: ["أعزب", "متزوج", "مطلق", "أرمل"], income: ["معدوم الدخل", "أقل من 500 شيكل", "من 500 حتى 1000 شيكل", "أكثر من 1000 شيكل"] };

  function defaults(trackNames, plan) {
    return { from: "", to: "", plan: String(plan || ""), phase: "الثالثة",
      tr: trackNames.map((n) => ["مسار " + n, "", ""]),
      health: DIST.health.map((n) => [n, ""]), marital: DIST.marital.map((n) => [n, ""]), income: DIST.income.map((n) => [n, ""]),
      region: [["", ""], ["", ""]], txt: {} };
  }
  /* يكمّل ما نقص في نسخة محفوظة قديمة */
  function ensure(st, trackNames, plan) {
    const df = defaults(trackNames, plan); Object.keys(df).forEach((k) => { if (st[k] === undefined) st[k] = df[k]; });
    if (!st.tr || !st.tr.length) st.tr = trackNames.map((n) => ["مسار " + n, "", ""]);
    return st;
  }
  const sumCol = (rows, i) => rows.reduce((p, r) => p + nz(r[i]), 0);
  function calc(st) {
    const tr = st.tr.map((r) => ({ name: r[0], m: nz(r[1]), f: nz(r[2]), t: nz(r[1]) + nz(r[2]) }));
    const M = tr.reduce((p, r) => p + r.m, 0), F = tr.reduce((p, r) => p + r.f, 0), T = M + F;
    const dist = (rows) => { const t = sumCol(rows, 1); return { rows: rows.map((r) => ({ name: r[0], n: nz(r[1]), pct: pc(nz(r[1]), t) })), total: t }; };
    const region = dist(st.region.filter((r) => String(r[0] || "").trim() || nz(r[1])));
    return { tr, M, F, T, health: dist(st.health), marital: dist(st.marital), income: dist(st.income), region, days: dayCount(st.from, st.to) };
  }
  /* الفقرات الأوتوماتيكية؛ ما يكتبه المستخدم في حقل النص يحلّ محلها */
  function autoTexts(st, c, proj) {
    const trs = c.tr.map((r) => r.name.replace(/^مسار\s+/, "")), per = st.from && st.to ? "الفترة الممتدة من " + dmy(st.from) + " إلى " + dmy(st.to) + (c.days ? " (" + c.days + " يوماً)" : "") : "";
    const out = {};
    out.intro1 = "يقدّم هذا التقرير تحليلاً إحصائياً لبيانات حضور المستفيدين في المسارات التدريبية " + (trs.length === 5 ? "الخمسة " : "") + "التابعة لـ" + (proj || "المشروع") + (per ? "، وذلك خلال " + per : "") + ". يهدف التقرير إلى رصد أعداد الحاضرين وتوزيعهم حسب الجنس، والوضع الصحي، والحالة الاجتماعية، ومستوى الدخل، والمنطقة الجغرافية، بما يدعم متابعة سير المشروع وتوجيه القرارات التشغيلية.";
    let plan = nz(st.plan), cmp = "";
    if (plan && c.T) { const diff = c.T - plan; cmp = diff > 0 ? "، متجاوزاً العدد المخطط للمرحلة " + st.phase + " (" + plan + ") بـ" + diff + " (" + pc(c.T, plan) + ")" : diff < 0 ? "، أقل من العدد المخطط للمرحلة " + st.phase + " (" + plan + ") بـ" + (-diff) + " (" + pc(c.T, plan) + ")" : "، مطابقاً للعدد المخطط للمرحلة " + st.phase + " (" + plan + ")"; }
    out.intro2 = "بلغ إجمالي عدد الحاضرين خلال فترة التقرير " + c.T + " مستفيداً ومستفيدة" + cmp + (trs.length ? "، موزعين على " + (trs.length === 5 ? "خمس" : trs.length) + " مسارات تدريبية هي: " + join(trs) + "." : ".");
    if (c.T && c.tr.length) {
      const mx = Math.max(...c.tr.map((r) => r.t)), mn = Math.min(...c.tr.map((r) => r.t)), hi = c.tr.filter((r) => r.t === mx).map((r) => r.name.replace(/^مسار\s+/, "")), lo = c.tr.filter((r) => r.t === mn).map((r) => r.name.replace(/^مسار\s+/, ""));
      out.note1 = "يُلاحظ من الجدول والشكل أعلاه أن " + (hi.length > 1 ? "مسارات " : "مسار ") + join(hi) + " سجّل" + (hi.length > 1 ? "ت" : "") + " أعلى عدد حضور بواقع " + mx + " مستفيداً" + (hi.length > 1 ? " لكل منها" : "") + (mx === mn ? "، وهو ما يعكس تساوي أعداد الحضور بين المسارات" : "، في حين سجّل" + (lo.length > 1 ? "ت مسارات " : " مسار ") + join(lo) + " أقل عدد حضور بواقع " + mn + " مستفيداً") + ". " + (mx === mn ? "" : "ولا يتجاوز الفارق بين أعلى المسارات وأدناها " + (mx - mn) + " مستفيدين، ما " + (mx - mn <= 6 ? "يعكس توازناً واضحاً في توزيع الدفعة على المسارات." : "يشير إلى تفاوت في توزيع الدفعة على المسارات."));
      const allF = c.tr.filter((r) => r.t && !r.m).map((r) => r.name.replace(/^مسار\s+/, "")), allM = c.tr.filter((r) => r.t && !r.f).map((r) => r.name.replace(/^مسار\s+/, ""));
      out.note2 = "من إجمالي " + c.T + " حاضراً، بلغ عدد الإناث " + c.F + " مستفيدة بنسبة " + pc(c.F, c.T) + " مقابل " + c.M + " مستفيداً من الذكور بنسبة " + pc(c.M, c.T) + "." + (allF.length || allM.length ? " ويبقى " + [allF.length ? (allF.length > 1 ? "مسارا " : "مسار ") + join(allF) + " نسائي" + (allF.length > 1 ? "ين" : "اً") + " بالكامل" : "", allM.length ? (allM.length > 1 ? "مسارا " : "مسار ") + join(allM) + " ذكوري" + (allM.length > 1 ? "ين" : "اً") + " بالكامل" : ""].filter(Boolean).join("، و") + "." : "");
    } else { out.note1 = ""; out.note2 = ""; }
    return out;
  }
  const text = (st, c, proj) => { const a = autoTexts(st, c, proj), o = {}; Object.keys(a).forEach((k) => { o[k] = String((st.txt || {})[k] || "").trim() || a[k]; }); return o; };
  const periodLine = (st, c) => (st.from && st.to ? dmy(st.from) + " إلى " + dmy(st.to) + (c.days ? " (" + c.days + " يوماً)" : "") : "");
  const totalLine = (c) => c.T + " مستفيداً ومستفيدة" + (c.tr.length ? " عبر " + (c.tr.length === 5 ? "خمس" : c.tr.length) + " مسارات تدريبية" : "");

  /* ===== الرسوم (Canvas → PNG) بألوان التقرير ===== */
  const COL = { g: "#0e5b47", y: "#c9a24b", t: "#2e9373", l: "#e0c47b", r: "#b5694a" };
  const FONT = "Tahoma, 'Segoe UI', Arial, sans-serif";
  const niceMax = (v) => { if (v <= 0) return 10; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p, n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10; let m = n * p; if (m < v * 1.08) m *= 1.25; return m; };
  function mk(W, H, title) {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.direction = "rtl"; g.textAlign = "center"; g.fillStyle = "#111";
    g.font = "bold " + Math.round(W * 0.027) + "px " + FONT; g.fillText(title, W / 2, Math.round(W * 0.03) + 8);
    return { cv, g };
  }
  const fs = (W, k) => Math.max(11, Math.round(W * k)) + "px " + FONT;
  function axes(g, W, H, L, R, T, B, max, step) {
    g.strokeStyle = "#222"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(L, T); g.lineTo(L, H - B); g.lineTo(W - R, H - B); g.stroke();
    g.font = fs(W, 0.017); g.fillStyle = "#222"; g.textAlign = "right";
    for (let v = 0; v <= max + 1e-9; v += step) { const y = H - B - ((H - B - T) * v) / max; g.beginPath(); g.moveTo(L - 6, y); g.lineTo(L, y); g.stroke(); g.fillText(String(v), L - 10, y + 5); }
    g.textAlign = "center";
  }
  function bar(labels, vals, cols, title, W, H) {
    const { cv, g } = mk(W, H, title), L = Math.round(W * 0.075), R = Math.round(W * 0.02), T = Math.round(H * 0.11), B = Math.round(H * 0.13), max = niceMax(Math.max(...vals, 1)), step = max / 5;
    axes(g, W, H, L, R, T, B, max, step);
    const n = labels.length, slot = (W - L - R) / n, bw = Math.min(slot * 0.55, W * 0.12);
    labels.forEach((lb, i) => { const x = L + slot * i + slot / 2, h = ((H - B - T) * vals[i]) / max; g.fillStyle = cols[i % cols.length]; g.fillRect(x - bw / 2, H - B - h, bw, h);
      g.fillStyle = "#111"; g.font = fs(W, 0.019); g.fillText(String(vals[i]), x, H - B - h - 8); g.font = fs(W, 0.015); g.fillText(lb, x, H - B + Math.round(H * 0.06), slot * 0.95); });
    return cv;
  }
  function gbar(labels, series, title, W, H) {
    const { cv, g } = mk(W, H, title), L = Math.round(W * 0.05), R = Math.round(W * 0.02), T = Math.round(H * 0.11), B = Math.round(H * 0.13), max = niceMax(Math.max(...series.flatMap((s) => s.v), 1)), step = max / 5;
    axes(g, W, H, L, R, T, B, max, step);
    const n = labels.length, slot = (W - L - R) / n, bw = slot * 0.32;
    labels.forEach((lb, i) => { const cx = L + slot * i + slot / 2;
      series.forEach((s, k) => { const x = cx + (k === 0 ? -bw / 2 : bw / 2), h = ((H - B - T) * s.v[i]) / max; if (s.v[i]) { g.fillStyle = s.c; g.fillRect(x - bw / 2, H - B - h, bw, h); g.fillStyle = "#111"; g.font = fs(W, 0.015); g.fillText(String(s.v[i]), x, H - B - h - 7); } });
      g.fillStyle = "#111"; g.font = fs(W, 0.015); g.fillText(lb, cx, H - B + Math.round(H * 0.06), slot * 0.95); });
    g.font = fs(W, 0.017); series.forEach((s, k) => { const y = T + 14 + k * 26; g.fillStyle = s.c; g.fillRect(L + 14, y - 11, 22, 14); g.fillStyle = "#111"; g.textAlign = "left"; g.fillText(s.n, L + 44, y + 2); g.textAlign = "center"; });
    return cv;
  }
  function hbar(labels, vals, cols, title, W, H) {
    const { cv, g } = mk(W, H, title), tot = vals.reduce((p, c) => p + c, 0), T = Math.round(H * 0.11), B = Math.round(H * 0.1), R = Math.round(W * 0.03), L = Math.round(W * 0.2), max = niceMax(Math.max(...vals, 1) * 1.15), n = labels.length, slot = (H - T - B) / n, bh = slot * 0.55;
    g.strokeStyle = "#222"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(L, T); g.lineTo(L, H - B); g.lineTo(W - R, H - B); g.stroke();
    g.font = fs(W, 0.017); g.fillStyle = "#222"; for (let k = 0; k <= 5; k++) { const v = (max / 5) * k, x = L + ((W - L - R) * v) / max; g.fillText(String(Math.round(v)), x, H - B + 24); }
    labels.forEach((lb, i) => { const yc = H - B - slot * i - slot / 2, w = ((W - L - R) * vals[i]) / max; g.fillStyle = cols[i % cols.length]; g.fillRect(L, yc - bh / 2, w, bh);
      g.fillStyle = "#111"; g.font = fs(W, 0.017); g.textAlign = "left"; g.fillText(vals[i] + " (" + pc(vals[i], tot) + ")", L + w + 8, yc + 6); g.textAlign = "right"; g.font = fs(W, 0.016); g.fillText(lb, L - 10, yc + 5, L - 14); g.textAlign = "center"; });
    return cv;
  }
  function pie(labels, vals, cols, title, W, H) {
    const { cv, g } = mk(W, H, title), tot = vals.reduce((p, c) => p + c, 0) || 1, cx = W / 2, cy = H / 2 + 20, r = Math.min(W, H) * 0.36;
    let a = -Math.PI / 2;
    vals.forEach((v, i) => { const da = (v / tot) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + da); g.closePath(); g.fillStyle = cols[i % cols.length]; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke();
      const m = a + da / 2; g.fillStyle = "#fff"; g.font = fs(W, 0.025); g.fillText(pc(v, tot), cx + Math.cos(m) * r * 0.58, cy + Math.sin(m) * r * 0.58 - 4); g.fillText("(" + v + ")", cx + Math.cos(m) * r * 0.58, cy + Math.sin(m) * r * 0.58 + 26);
      g.fillStyle = "#111"; g.font = fs(W, 0.026); g.fillText(labels[i], cx + Math.cos(m) * (r + 56), cy + Math.sin(m) * (r + 40)); a += da; });
    return cv;
  }
  /* الأشكال السبعة بنفس مقاسات صور التقرير الأصلي (بكسل) */
  const SIZES = [[1200, 675], [1200, 675], [825, 825], [900, 630], [1125, 675], [1050, 675], [1050, 675]];
  function figures(st, c) {
    const names = c.tr.map((r) => r.name.replace(/^مسار\s+/, "")), reg = c.region.rows, one = (a) => a.length ? a : [{ name: "—", n: 0 }];
    return [
      { cap: "شكل (1): عدد الحضور حسب المسار التدريبي", cv: () => bar(names, c.tr.map((r) => r.t), [COL.g], "عدد الحضور حسب المسار التدريبي", ...SIZES[0]) },
      { cap: "شكل (2): التوزيع حسب الجنس لكل مسار تدريبي", cv: () => gbar(names, [{ n: "ذكور", c: COL.g, v: c.tr.map((r) => r.m) }, { n: "إناث", c: COL.y, v: c.tr.map((r) => r.f) }], "التوزيع حسب الجنس لكل مسار", ...SIZES[1]) },
      { cap: "شكل (3): التوزيع الإجمالي حسب الجنس", cv: () => pie(["ذكور", "إناث"], [c.M, c.F], [COL.g, COL.y], "التوزيع الإجمالي حسب الجنس (" + c.T + " مستفيد)", ...SIZES[2]) },
      { cap: "شكل (4): التوزيع حسب الوضع الصحي", cv: () => hbar(c.health.rows.map((r) => r.name), c.health.rows.map((r) => r.n), [COL.g, COL.r], "التوزيع حسب الوضع الصحي", ...SIZES[3]) },
      { cap: "شكل (5): التوزيع حسب الحالة الاجتماعية", cv: () => bar(c.marital.rows.map((r) => r.name), c.marital.rows.map((r) => r.n), [COL.g, COL.y, COL.t, COL.l], "التوزيع حسب الحالة الاجتماعية", ...SIZES[4]) },
      { cap: "شكل (6): التوزيع حسب مستوى الدخل", cv: () => hbar(c.income.rows.map((r) => r.name), c.income.rows.map((r) => r.n), [COL.g, COL.y, COL.t, COL.l], "التوزيع حسب مستوى الدخل", ...SIZES[5]) },
      { cap: "شكل (7): التوزيع الجغرافي للمستفيدين حسب المنطقة", cv: () => bar(one(reg).map((r) => r.name), one(reg).map((r) => r.n), [COL.g, COL.y, COL.t, COL.l], "التوزيع الجغرافي للمستفيدين حسب المنطقة", ...SIZES[6]) }
    ];
  }
  const pngBytes = async (cv) => Uint8Array.from(atob(cv.toDataURL("image/png").split(",")[1]), (c) => c.charCodeAt(0));   // فوري: toBlob ينتظر خمول المتصفح فيتأخر ثواني لكل رسم

  App.admStat = { defaults, ensure, calc, text, periodLine, totalLine, figures, pngBytes, nz, pc, DIST };
})();
