/* تعلّم التقارير من تصحيحات المستخدم: يقارن ما ولّده الموقع بما اعتُمد، ويحفظ الفروق دروساً، ويقترح المتكرر منها قاعدة دائمة
   لا تُطبَّق إلا بموافقته، ويختار أقرب تقرير معتمد مثالاً. الدروس والقواعد في إعداد admHeader، ولقطة ما وُلّد في d.gen حتى الاعتماد. */
(function () {
  const App = window.App = window.App || {};
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const core = () => App.admReports._core;
  const H = () => core().HDR();
  const tplOf = (id) => App.admReports.TPLS.find((t) => t.id === id);
  const flat = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  const bare = (v) => flat(v).replace(/^[-–•*]+\s*/, "").replace(/[.\s]+$/, "");
  const LAT = (v) => String(v).replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x));
  const noNum = (v) => LAT(bare(v)).replace(/[\d%٪/.,:\-\s]+/g, " ").trim();
  const words = (v) => new Set(noNum(v).replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\s]/gu, " ").split(/\s+/).map((w) => w.replace(/^(وال|بال|لل|ال)(?=..)/, "")).filter((w) => w.length > 2));
  const near = (a, b) => { const x = words(a), y = words(b); if (!x.size || !y.size) return 0; let n = 0; x.forEach((w) => { if (y.has(w)) n++; }); return n / Math.min(x.size, y.size); };
  const cut = (v, n) => { const x = bare(v); return x.length > n ? x.slice(0, n) + "…" : x; };
  const MAX = 30, PER = 18;

  /* ===== لقطة ما ولّده الموقع ===== */
  const snap = (d) => { d.gen = JSON.parse(JSON.stringify({ fields: d.fields || {}, tables: d.tables || {} })); };

  /* ===== الفروق: سطراً بسطر في الحقول، وخلية بخلية في الجداول. فرق الأرقام وحدها ليس أسلوباً فلا يُحفظ ===== */
  function pairLines(a, b) {
    const x = String(a || "").split("\n").map(bare).filter(Boolean), y = String(b || "").split("\n").map(bare).filter(Boolean);
    const goneX = x.filter((l) => !y.includes(l)), newY = y.filter((l) => !x.includes(l)), out = [], used = new Set();
    goneX.forEach((l) => {
      let best = -1, s = 0.45; newY.forEach((z, i) => { const v = used.has(i) ? 0 : near(l, z); if (v > s) { s = v; best = i; } });
      if (best < 0) out.push([l, ""]); else { used.add(best); out.push([l, newY[best]]); }
    });
    newY.forEach((z, i) => { if (!used.has(i)) out.push(["", z]); });
    return out;
  }
  const CENTER = /^(حضور المتدربين|تدريب مسار|متابعة (سير التدريب|تعبئة|التوقيع))/;   // يكتبها الجلب من المركز لا المستخدم
  function changes(t, a, b) {
    const out = [], add = (at, f, to) => { if (noNum(f) !== noNum(to) && !CENTER.test(bare(f || to))) out.push({ at, f: cut(f, 160), t: cut(to, 160) }); };
    t.sec.forEach((s, si) => {
      (s.f || []).forEach((lb) => { const k = si + ":" + lb; if (b.fields && k in b.fields) pairLines((a.fields || {})[k], b.fields[k]).forEach(([f, to]) => add(lb, f, to)); });
      if (!s.tbl || !(b.tables || {})[s.tbl.id] || (s.tbl.heads[0] !== "م" && !s.tbl.fixed) || (t.id === "PR-F01" && s.tbl.id === "t2")) return;
      const key = s.tbl.num ? 1 : 0, live = (x) => ((x.tables || {})[s.tbl.id] || []).filter((r) => r.some((c, i) => !(key && i === 0) && flat(c))), x = live(a), y = live(b), used = new Set();
      y.forEach((r, ri) => {
        if (!flat(r[key])) return;
        let i = x.findIndex((o, j) => !used.has(j) && bare(o[key]) === bare(r[key]));
        if (i < 0) { let sc = 0.5; x.forEach((o, j) => { const v = used.has(j) || y.some((z) => bare(z[key]) === bare(o[key])) ? 0 : near(o[key], r[key]); if (v > sc) { sc = v; i = j; } }); }
        if (i < 0 && x[ri] && !flat(x[ri][key]) && !used.has(ri)) i = ri;   // صف كُتب كله إلا اسم العمل
        if (i < 0) return add(s.tbl.heads[key], "", r[key]);
        used.add(i); if (CENTER.test(bare(r[key]))) return;
        s.tbl.heads.forEach((h, c) => { if (!(s.tbl.num && c === 0)) add(h, x[i][c], r[c]); });
      });
      x.forEach((o, j) => { if (!used.has(j) && flat(o[key])) add(s.tbl.heads[key], o[key], ""); });
    });
    return out.slice(0, PER);
  }
  /* الملف المرفوع يصحّح المحفوظ، ومعه ما تغيّر قبل الرفع عمّا وُلّد */
  function uploaded(t, old, p) {
    const a = changes(t, old, p), b = old.gen ? changes(t, old.gen, p) : [];
    return a.concat(b.filter((x) => !a.some((y) => y.at === x.at && y.t === x.t && y.f === x.f))).slice(0, PER);
  }
  const say = (c) => c.at + ": " + (!c.f ? "أضاف «" + c.t + "»" : !c.t ? "حذف «" + c.f + "»" : c.f + " ← " + c.t);

  /* ===== الدروس ===== */
  function addLesson(t, date, ch) {
    if (!ch.length) return 0;
    const h = H(); h.lessons = h.lessons || {};
    const L = h.lessons[t.id] = (h.lessons[t.id] || []).filter((x) => x.date !== date);
    L.push({ date, at: Date.now(), ch: ch.map(say), e: ch }); while (L.length > MAX) L.shift();
    return ch.length;
  }
  /* عدد تعديلاتك على كل تقرير: يبيّن هل يقترب الموقع من أسلوبك */
  function note(id, date, n) { const h = H(), g = (h.learnLog = h.learnLog || {}), l = (g[id] = (g[id] || []).filter((x) => x.d !== date)); l.push({ d: date, n }); l.sort((a, b) => a.d.localeCompare(b.d)); while (l.length > 40) l.shift(); }
  function progress() {
    return Object.entries(H().learnLog || {}).filter((x) => x[1].length).map(([id, l]) => { const avg = (a) => Math.round((a.reduce((p, x) => p + x.n, 0) / a.length) * 10) / 10, now = l.slice(-5), old = l.slice(-10, -5); return { id, l: l.slice(-12), n: l.length, now: avg(now), old: old.length >= 3 ? avg(old) : null }; });
  }
  /* عند الاعتماد: الفرق بين ما وُلّد وما اعتُمد درس، ثم تُحذف اللقطة */
  function approved(id, date, d) {
    if (!d || !d.gen) return 0;
    const n = addLesson(tplOf(id), date, changes(tplOf(id), d.gen, d)); note(id, date, n); delete d.gen; return n;
  }
  /* ما يُرسل إلى الذكاء: القواعد كلها، وآخر ثلاثة دروس، ثم الأقرب إلى موضوع اليوم */
  function text(t, ctx) {
    const rules = active(t.id), all = (H().lessons || {})[t.id] || [], last = all.slice(-3), rest = all.slice(0, -3).map((x) => ({ x, s: ctx ? near(ctx, x.ch.join(" ")) : 0 })).sort((a, b) => b.s - a.s || b.x.at - a.x.at).slice(0, 4).map((r) => r.x), L = rest.concat(last);
    let left = 3600; const rows = L.slice().reverse().map((x) => { const s = "• تقرير " + x.date + ":\n  " + x.ch.join("\n  "); left -= s.length; return left > 0 ? s : ""; }).filter(Boolean).reverse();
    return (rules.length ? "قواعد ثابتة وضعها المستخدم، التزم بها كلها:\n" + rules.map((r) => "• " + r.text).join("\n") + "\n" : "")
      + (rows.length ? "تصحيحات سابقة أجراها المستخدم على ما ولّده الموقع لهذا النموذج (الصيغة: قبل ← بعد). تعلّم منها الأسلوب ولا تكرر هذه الأخطاء، ولا تنقل منها واقعة ولا رقماً:\n" + rows.join("\n") + "\n" : "");
  }

  /* ===== القواعد ===== */
  const rules = () => { const h = H(); return (h.rules = Array.isArray(h.rules) ? h.rules : []); };
  const active = (id) => rules().filter((r) => r.on !== false && (!r.scope || r.scope === id));
  const toks = (v) => bare(v).split(/\s+/).map((w) => w.replace(/[،؛.:]+$/, "")).filter(Boolean);
  /* العبارات المستبدلة بين سطرين (بمطابقة أطول تسلسل مشترك) */
  function swaps(a, b) {
    const x = toks(a).slice(0, 60), y = toks(b).slice(0, 60), n = x.length, m = y.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0, f = [], t = [];
    const shut = () => { if (f.length && t.length && f.length <= 5 && t.length <= 6 && !/\d/.test(LAT(f.concat(t).join("")))) out.push([f.join(" "), t.join(" ")]); f = []; t = []; };
    while (i < n || j < m) { if (i < n && j < m && x[i] === y[j]) { shut(); i++; j++; } else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) f.push(x[i++]); else t.push(y[j++]); }
    shut(); return out;
  }
  const keyOf = (s) => [s.kind, s.from || "", s.to || "", s.scope || "", s.at || ""].join("|");
  function suggestions() {
    const found = new Map(), no = H().rulesNo || [], put = (s, date) => { const k = keyOf(s), o = found.get(k) || Object.assign(s, { key: k, dates: new Set() }); o.dates.add(date); found.set(k, o); };
    Object.entries(H().lessons || {}).forEach(([id, L]) => { const lone = []; L.forEach((x) => (x.e || []).forEach((c) => {
      if (/^(الحالة|المسؤول|الموعد)$/.test(c.at)) return;
      if (c.f && c.t) return swaps(c.f, c.t).forEach(([from, to]) => put({ kind: "swap", from, to, text: "اكتب «" + to + "» بدل «" + from + "»" }, x.date));
      const kind = c.f ? "drop" : "add", v = c.f || c.t; if (words(v).size < 2) return;
      const same = lone.find((o) => o.kind === kind && o.at === c.at && near(o.v, v) >= 0.8), base = same ? same.v : v; if (!same) lone.push({ kind, at: c.at, v });
      put(kind === "drop" ? { kind, at: c.at, from: base, scope: id, text: "لا تكتب في «" + c.at + "» ما معناه: " + base } : { kind, at: c.at, to: base, scope: id, text: "اذكر في «" + c.at + "» إن انطبق على الفترة: " + base }, x.date);
    })); });
    return [...found.values()].filter((s) => s.dates.size >= 2 && !no.includes(s.key) && !rules().some((r) => r.key === s.key)).sort((a, b) => b.dates.size - a.dates.size).slice(0, 12);
  }
  /* استبدال «بدل/اكتب» في نص ولّده الموقع: كلمات كاملة، ولا يُعاد على ما صُحّح */
  function swapIn(v, list) {
    return list.reduce((s, r) => {
      if (!r.from || !r.to || s.indexOf(r.from) < 0) return s;
      const q = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), M = "\u0001", has = r.to.indexOf(r.from) >= 0, h = has ? s.split(r.to).join(M) : s;
      const done = h.replace(new RegExp("(^|[^\\p{L}\\p{M}\\p{N}])" + q(r.from) + "(?![\\p{L}\\p{M}\\p{N}])", "gu"), (a, p) => p + r.to);
      return has ? done.split(M).join(r.to) : done;
    }, s0(v));
  }
  const s0 = (v) => String(v == null ? "" : v);
  function applyRules(id, d) {
    const list = active(id).filter((r) => r.kind === "swap"); if (!list.length || !d) return;
    Object.keys(d.fields || {}).forEach((k) => { d.fields[k] = swapIn(d.fields[k], list); });
    tplOf(id).sec.filter((s) => s.tbl && s.tbl.num && !(id === "PR-F03")).forEach((s) => ((d.tables || {})[s.tbl.id] || []).forEach((r, i) => { if (id === "PR-F01" && i < (d.fixedTop || 0)) return; r.forEach((c, ci) => { if (ci && typeof c === "string" && c) r[ci] = swapIn(c, list); }); }));
  }

  /* ===== أقرب تقرير معتمد مثالاً ===== */
  const topics = (e) => { const d = e.d || {}, t = tplOf(e.id), tb = t && t.sec.find((s) => s.tbl && s.tbl.num); return [Object.values(d.fields || {}).join(" ")].concat(tb ? ((d.tables || {})[tb.tbl.id] || []).map((r) => r[1]) : []).join(" "); };
  function example(id, before, ctx) {
    const all = Object.values(core().ARCH()).filter((e) => e.id === id && e.date < before).sort((a, b) => (a.date < b.date ? 1 : -1)), ok = all.filter((e) => core().isApproved(e.d)), pool = (ok.length ? ok : all.slice(0, 1)).slice(0, 40);
    if (!pool.length) return null;
    const c = words(ctx || ""), score = (e, i) => { if (!c.size) return -i; const w = words(topics(e)); let n = 0; c.forEach((x) => { if (w.has(x)) n++; }); return n / c.size - i * 0.004; };   // عند التقارب يغلب الأحدث
    return pool.map((e, i) => ({ e, s: score(e, i) })).sort((a, b) => b.s - a.s)[0].e;
  }

  /* ===== اللوحة ===== */
  const names = () => App.admReports.TPLS.reduce((o, t) => { o[t.id] = t.t; return o; }, {});
  let open = false;
  function html() {
    const S = suggestions(), R = rules(), L = Object.entries(H().lessons || {}).filter((x) => x[1].length), n = names(), total = L.reduce((a, x) => a + x[1].length, 0), b = (a, t, x) => '<button type="button" class="btn secondary small" data-learn="' + a + '"' + (x || "") + ">" + t + "</button>";
    return '<details class="ar-fixedbox" id="ar-learn"' + (open ? " open" : "") + "><summary>🧠 ما تعلّمه الموقع من تصحيحاتك (" + total + " تقريراً مصحَّحاً، " + R.length + " قاعدة" + (S.length ? "، " + S.length + " اقتراح ينتظرك" : "") + ")</summary>"
      + '<p class="cc-note">عند اعتماد تقرير أنشأه الموقع يقارنه بما ولّده، ويحفظ تعديلاتك ليكتب التالي بأسلوبك.</p>'
      + progressHtml(n)
      + (S.length ? "<h4>تصحيحات تكررت: أجعلها قاعدة؟</h4><ul class=\"ar-pend\">" + S.map((s, i) => "<li><span>" + esc(s.text) + " <small>— تكرر في " + s.dates.size + " تقارير</small></span><span>" + b("yes", "✓ اعتمدها", ' data-i="' + i + '"') + " " + b("no", "✕ لا", ' data-i="' + i + '"') + "</span></li>").join("") + "</ul>" : "")
      + "<h4>القواعد</h4>" + (R.length ? '<ul class="ar-pend">' + R.map((r, i) => '<li><label><input type="checkbox" data-learn-on="' + i + '"' + (r.on !== false ? " checked" : "") + "> " + esc(r.text) + (r.scope ? " <small>— " + esc(n[r.scope] || r.scope) + "</small>" : "") + "</label>" + b("del", "حذف", ' data-i="' + i + '"') + "</li>").join("") + "</ul>" : '<p class="cc-note">لا قواعد بعد.</p>')
      + '<div class="btn-row"><input type="text" id="ar-rule-new" aria-label="قاعدة جديدة" placeholder="اكتب قاعدة، مثل: لا تذكر أسماء الموردين">' + b("new", "+ أضف قاعدة") + "</div>"
      + (L.length ? "<details><summary>آخر التصحيحات</summary>" + L.map(([id, l]) => "<h4>" + esc(n[id] || id) + '</h4><ul class="ar-pend">' + l.slice(-5).reverse().map((x) => "<li><span><b>" + esc(x.date) + "</b><br>" + x.ch.slice(0, 6).map(esc).join("<br>") + (x.ch.length > 6 ? "<br>… و" + (x.ch.length - 6) + " غيرها" : "") + "</span>" + b("forget", "انسَه", ' data-id="' + id + '" data-d="' + esc(x.date) + '"') + "</li>").join("") + "</ul>").join("") + "</details>" : "") + "</details>";
  }
  function progressHtml(n) {
    const P = progress(); if (!P.length) return '<p class="cc-note">📉 عدد تعديلاتك على كل تقرير يظهر هنا بعد أول اعتماد.</p>';
    return "<h4>كم تعدّل على ما يكتبه الموقع؟ (الأقل أفضل، والأحدث يساراً)</h4><ul class=\"ar-pend\">" + P.map((p) => { const mx = Math.max(1, ...p.l.map((x) => x.n)), dif = p.old == null ? null : Math.round((p.now - p.old) * 10) / 10;
      return "<li><span>" + esc(n[p.id] || p.id) + " <small>— متوسط آخر " + Math.min(5, p.n) + ": " + p.now + " تعديلاً" + (dif == null ? (p.n < 8 ? " · الحكم على التحسّن بعد 8 تقارير" : "") : dif < 0 ? " · تحسّن: كان " + p.old : dif > 0 ? " · زاد: كان " + p.old : " · كما كان") + '</small></span><span class="ar-spark" role="img" aria-label="' + esc("التعديلات من الأقدم إلى الأحدث: " + p.l.map((x) => x.n).join("، ")) + '">' + p.l.map((x) => '<i style="height:' + Math.max(8, Math.round((x.n / mx) * 100)) + '%" title="' + esc(x.d) + ": " + x.n + '"></i>').join("") + "</span></li>"; }).join("") + "</ul>";
  }
  const redraw = () => { const el = document.getElementById("ar-learn"); if (el) el.outerHTML = html(); };
  document.addEventListener("click", (e) => {
    const sm = e.target.closest && e.target.closest("#ar-learn > summary"); if (sm) { open = !sm.parentNode.open; return; }
    const b = e.target.closest && e.target.closest("[data-learn]"); if (!b) return;
    const a = b.dataset.learn, i = +b.dataset.i, h = H();
    if (a === "yes" || a === "no") {
      const s = suggestions()[i]; if (!s) return redraw();
      if (a === "yes") rules().push({ key: s.key, kind: s.kind, from: s.from || "", to: s.to || "", scope: s.scope || "", text: s.text, on: true, at: Date.now() });
      else { (h.rulesNo = h.rulesNo || []).push(s.key); if (h.rulesNo.length > 200) h.rulesNo.shift(); }
    } else if (a === "del") { if (!window.confirm("حذف القاعدة «" + rules()[i].text + "»؟")) return; const r = rules().splice(i, 1)[0]; if (r.key) (h.rulesNo = h.rulesNo || []).push(r.key); }
    else if (a === "new") { const v = flat(document.getElementById("ar-rule-new").value); if (!v) return; const m = v.match(/^اكتب\s*«(.+?)»\s*بدل\s*«(.+?)»$/); rules().push(m ? { kind: "swap", from: m[2], to: m[1], text: v, on: true, at: Date.now() } : { kind: "note", text: v, on: true, at: Date.now() }); }
    else if (a === "forget") h.lessons[b.dataset.id] = h.lessons[b.dataset.id].filter((x) => x.date !== b.dataset.d);
    core().save(); redraw();
  });
  document.addEventListener("change", (e) => { const d = e.target.dataset; if (d && d.learnOn !== undefined) { rules()[+d.learnOn].on = e.target.checked; core().save(); } });

  App.admLearn = { snap, changes, uploaded, note, progress, approved, addLesson, text, applyRules, example, suggestions, swaps, swapIn, near, words, html };
})();
