/* مكتب التقارير: سجل الطلبات المرفوعة للإدارة، وحضور كل مسار، وتنبيه «تغيّرت مصادره»، وجاهزية الشهر، وعرض PowerPoint.
   لا يكتب في تقرير محفوظ إلا بضغطة المستخدم. */
(function () {
  const App = window.App = window.App || {};
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(String(v == null ? "" : v));
  const core = () => App.admReports._core, AR = () => App.admReports, Q = () => App.admQuality, P = () => App.admPlus, I = () => App.admInsight;
  const ARCH = () => core().ARCH(), H = () => core().HDR(), today = () => App.ui.todayISO();
  const NL = String.fromCharCode(10), PROJ = "التمكين الاقتصادي";
  const safe = (fn, or) => { try { return fn(); } catch (e) { console.warn("adm-desk", e); return or; } };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const flat = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  const bare = (v) => flat(v).replace(/^[-–•*]+\s*/, "").replace(/[.\s]+$/, "");
  const rows = (v) => String(v || "").split(/\n/).filter((l) => flat(l));
  const num = (v) => { const m = String(v == null ? "" : v).replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
  const dmy = (d) => String(d || "").slice(0, 10).split("-").reverse().join("/");
  const iso = (x) => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  const shift = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return iso(x); };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
  const wday = (d) => new Date(d + "T12:00:00").getDay();
  const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const MON = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthName = (at) => MON[+at.slice(5, 7) - 1] + " " + at.slice(0, 4);
  const monthEnd = (at) => iso(new Date(+at.slice(0, 4), +at.slice(5, 7), 0, 12));
  const days = (n) => P().u.days(n), cnt = (...a) => P().u.cnt(...a);
  const btn = (a, t, x, cls) => '<button type="button" class="btn ' + (cls || "secondary small") + '" data-dk="' + a + '"' + (x || "") + ">" + t + "</button>";
  const layer = (id) => { let el = $(id); if (!el) { el = document.createElement("div"); el.id = id; el.className = "ar-both no-print"; document.body.appendChild(el); } return el; };
  const shut = (id) => { const el = $(id); if (el) { el.hidden = true; el.innerHTML = ""; } };
  const bar = (t, b) => '<div class="ar-both-box"><div class="ar-both-bar"><b>' + t + "</b><span>" + b + "</span></div>";
  const PAIRS = () => App.admDay.PAIRS, KIND = (id) => (/01$/.test(id) ? "day" : /02$/.test(id) ? "week" : "month");
  const tplOf = (id) => AR().TPLS.find((t) => t.id === id);

  /* ===== 1) سجل الطلبات المرفوعة للإدارة =====
     {id, text, date: رُفع في, to: الجهة, status, at: تاريخ الرد, reply} */
  const RST = { wait: "بانتظار الرد", ok: "تمت الموافقة", done: "نُفّذ", no: "رُفض" };
  const reqs = () => (H().reqs || []).filter((x) => x && flat(x.text));
  const ASKL = /^[-–•*\s]*(?:طلب\s*\/\s*قرار|مطلوب|المطلوب)\s*[:：]\s*/, TAIL = /\s*\(رُفع (?:إلى [^()]*? )?في \d{1,2}\/\d{1,2}\/\d{4}.*$/;
  const askText = (v) => bare(String(v || "").replace(/^\s*-?\s*\[[^\]]*\]\s*/, "").replace(ASKL, "").replace(TAIL, ""));
  const sameReq = (a, b) => I().sameAsk(askText(a), askText(b));
  const closed = (x) => x.status === "done" || x.status === "no";
  const reqOf = (t) => reqs().find((x) => sameReq(x.text, t));
  function reqAdd(text, date) { const l = (H().reqs = H().reqs || []), x = { id: App.store.uid(), text: bare(text), date: date || today(), to: "", status: "wait", at: "", reply: "" }; l.push(x); core().save(); return x; }
  function reqSet(id, k, v) { const x = reqs().find((r) => r.id === id); if (!x) return; x[k] = v; if (k === "status") x.at = v === "wait" ? "" : x.at || today(); core().save(); }
  const reqCand = (dt) => I().askGroups(dt).filter((g) => g.days.length > 1 && gap(g.days[g.days.length - 1], dt) <= 14 && !reqs().some((x) => sameReq(x.text, g.t) && !(closed(x) && x.at && g.days[g.days.length - 1] > x.at))).slice(0, 8);
  const waited = (x, to) => days(Math.max(1, gap(x.date, to)));
  /* حال الطلب كما كان في نهاية الفترة */
  function reqLine(x, to) {
    const now = x.status !== "wait" && (!x.at || x.at <= to) ? x.status : "wait", on = x.at ? " في " + dmy(x.at) : "";
    return bare(x.text) + " (رُفع" + (flat(x.to) ? " إلى " + bare(x.to) : "") + " في " + dmy(x.date) + (now === "wait" ? (gap(x.date, to) > 0 ? "، وبانتظار الرد منذ " + waited(x, to) : "") : now === "ok" ? "، وتمت الموافقة عليه" + on : now === "done" ? "، ونُفّذ" + on + (x.at && gap(x.date, x.at) > 0 ? " بعد " + waited(x, x.at) : "") : "، ورُفض" + on) + (now !== "wait" && flat(x.reply) ? "، والرد: " + bare(x.reply) : "") + ").";
  }
  const REQ_F = { "AR-F02": "2:المعيقات والقرارات المطلوبة", "AR-F03": "2:القرارات المطلوبة" };
  function reqInto(id, from, to, f) {
    const k = REQ_F[id]; if (!k || !f) return 0; const now = today(), end = to < now || from > now ? to : now;
    const l = reqs().filter((x) => x.date <= end && !(closed(x) && x.at && x.at < from)); if (!l.length) return 0;
    let have = rows(f[k]);
    l.forEach((x) => {
      const hit = have.filter((h) => (id === "AR-F03" || ASKL.test(h)) && sameReq(h, x.text)), s = "- طلب/قرار: " + reqLine(x, end);
      if (hit.length) { const at = have.indexOf(hit[0]); have[at] = s; have = have.filter((h, j) => j === at || !hit.includes(h)); } else have.push(s);
    });
    f[k] = have.join(NL); return l.length;
  }
  const reqNote = (x) => "السلام عليكم ورحمة الله وبركاته" + NL + "نذكّر بطلبنا المرفوع" + (flat(x.to) ? " إلى " + bare(x.to) : "") + " بتاريخ " + dmy(x.date) + ":" + NL + "• " + bare(x.text) + "." + NL + "مضى عليه " + waited(x, today()) + ". نرجو إفادتنا بما تم بشأنه." + NL + "مشروع " + PROJ;
  const reqAlerts = (dt) => reqs().filter((x) => x.status === "wait" && gap(x.date, dt) > 14).map((x) => ({ key: "req|" + x.id, tone: "warn", t: "طلب بلا رد منذ " + days(gap(x.date, dt)) + ": " + bare(x.text), s: "رُفع في " + dmy(x.date) + (flat(x.to) ? " إلى " + bare(x.to) : "") + ". سجّل الرد في «سجل الطلبات» حين يصل.", note: reqNote(x) }));
  let cand = [];
  function reqHtml(m) {
    const dt = m.date; if (!dt) return ""; cand = safe(() => reqCand(dt), []); const all = reqs().slice().sort((a, b) => closed(a) - closed(b) || a.date.localeCompare(b.date)), open = all.filter((x) => !closed(x)), old = all.filter(closed);
    const row = (x) => '<li class="ar-iss"><span><b>' + esc(x.text) + "</b> <small>— " + (x.status === "wait" ? "بانتظار الرد منذ " + waited(x, dt < x.date ? x.date : dt) : RST[x.status] + (x.at ? " في " + dmy(x.at) : "")) + '</small></span><span class="ar-iss-f"><label>رُفع في <input type="date" data-dk-q="date" data-id="' + esc(x.id) + '" value="' + esc(x.date) + '"></label><input type="text" data-dk-q="to" data-id="' + esc(x.id) + '" value="' + esc(x.to) + '" placeholder="رُفع إلى" aria-label="رُفع إلى"><select data-dk-q="status" data-id="' + esc(x.id) + '" aria-label="حال الطلب">' + Object.keys(RST).map((k) => '<option value="' + k + '"' + (k === x.status ? " selected" : "") + ">" + RST[k] + "</option>").join("") + "</select>"
      + (x.status === "wait" ? btn("rq-copy", "انسخ تذكيراً", ' data-id="' + esc(x.id) + '"') : '<label>في <input type="date" data-dk-q="at" data-id="' + esc(x.id) + '" value="' + esc(x.at) + '"></label><input type="text" data-dk-q="reply" data-id="' + esc(x.id) + '" value="' + esc(x.reply) + '" placeholder="نص الرد (اختياري)" aria-label="نص الرد">') + btn("rq-del", "حذف", ' data-id="' + esc(x.id) + '"') + "</span></li>";
    return '<details class="ar-fixedbox" data-more="q" id="ar-reqs"' + (m.moreQ ? " open" : "") + "><summary>📮 سجل الطلبات المرفوعة (قائم: " + open.length + (cand.length ? " · لم يُسجَّل: " + cand.length : "") + ')</summary><p class="cc-note">الطلب المسجَّل يدخل الإداري الأسبوعي والشهري سطراً واحداً بتاريخ رفعه وحاله، بدل تكراره.</p>'
      + (open.length ? '<ul class="ar-pend">' + open.map(row).join("") + "</ul>" : "")
      + (cand.length ? '<h4>طلبات تكررت في تقاريرك ولم تُسجَّل</h4><ul class="ar-pend">' + cand.map((g, i) => "<li><span>" + esc(g.t) + " <small>— ورد في " + days(g.days.length) + "، أولها " + dmy(g.days[0]) + '</small></span><span class="ar-two">' + btn("rq-reg", "+ سجّله", ' data-i="' + i + '"') + "</span></li>").join("") + "</ul>" : "")
      + '<div class="ar-two dk-new"><input type="text" id="dk-new" maxlength="300" placeholder="طلب جديد رُفع للإدارة" aria-label="طلب جديد">' + btn("rq-new", "+ أضف") + "</div>"
      + (old.length ? "<details" + (m.moreQold ? " open" : "") + "><summary>طلبات انتهت (" + old.length + ')</summary><ul class="ar-pend">' + old.map(row).join("") + "</ul></details>" : "") + "</details>";
  }

  /* ===== 2) حضور كل مسار من اليوميات ===== */
  const short = (n) => flat(n).replace(/^تدريب\s+مسار\s+/, "").replace(/^مسار\s+/, "");
  function trackDays(a, b) {
    return Object.values(ARCH()).filter((e) => e && e.d && e.id === "PR-F01" && e.date >= a && e.date <= b && !AR().skipOff(e)).sort((x, y) => x.date.localeCompare(y.date))
      .flatMap((e) => (((e.d.tables || {}).t1) || []).slice(0, AR()._trackCount(e.d)).map((r) => ({ date: e.date, name: short(r[1]), need: num(r[3]), got: num(r[4]) })).filter((x) => x.name && x.need && x.got != null));
  }
  const pc = (o) => (o && o.need ? Math.round((o.got / o.need) * 100) : null);
  function trackWeeks(a, b) {
    const l = trackDays(a, b), wk = [], by = new Map(), all = { name: "كل المسارات", w: {}, t: { got: 0, need: 0, d: new Set() } };
    l.forEach((x) => {
      const w = App.admDay._range("week", x.date)[0]; if (!wk.includes(w)) wk.push(w); if (!by.has(x.name)) by.set(x.name, { name: x.name, w: {}, t: { got: 0, need: 0, d: new Set() } });
      [by.get(x.name), all].forEach((o) => [o.t, (o.w[w] = o.w[w] || { got: 0, need: 0, d: new Set() })].forEach((c) => { c.got += x.got; c.need += x.need; c.d.add(x.date); }));
    });
    return { weeks: wk, list: [...by.values()].sort((x, y) => pc(y.t) - pc(x.t)), all, n: all.t.d.size };
  }
  function trackAlerts(dt) {
    const s = App.admDay._range("week", dt)[0], T = trackWeeks(shift(s, -49), dt), min = +(H().attMin || 70), out = [], full = T.weeks.filter((w) => T.all.w[w].d.size > 1), last = full[full.length - 1]; if (!last || gap(last, dt) > 13) return out;
    const fell = T.list.map((t) => ({ t, f: I().falling(full.map((w) => ({ a: w, v: pc(t.w[w]) })), "v") })).filter((x) => x.f && x.f[2].a === last);
    fell.forEach(({ t, f }) => out.push({ key: "trk|" + t.name + "|" + last, tone: "warn", t: "حضور مسار " + t.name + " ينخفض ثلاثة أسابيع متتالية: " + f.map((w) => w.v + "%").join(" ← "), s: "آخرها أسبوع " + dmy(last), trk: true }));
    const low = T.list.filter((t) => pc(t.w[last]) != null && pc(t.w[last]) < min && !fell.some((x) => x.t === t));
    if (low.length && low.length < T.list.length) out.push({ key: "trklow|" + last + "|" + low.length, tone: "warn", t: (low.length === 1 ? "مسار حضوره" : "مسارات حضورها") + " دون " + min + "% في أسبوع " + dmy(last) + ": " + low.map((t) => t.name + " " + pc(t.w[last]) + "%").join("، "), s: "حضور المسارات كلها في الأسبوع نفسه " + pc(T.all.w[last]) + "%", trk: true });
    return out;
  }
  const COL = ["#0f766e", "#b45309", "#4338ca", "#be123c", "#475569", "#15803d", "#a21caf", "#0369a1"], DASH = [[], [14, 7], [3, 6], [20, 6, 4, 6], [], [14, 7], [3, 6], [20, 6, 4, 6]];
  function trackChart(T) {
    const wk = T.weeks, L = T.list.slice(0, 8); if (!wk.length || !L.length) return null;
    const W = 1000, line = wk.length > 1, leg = line ? Math.ceil(L.length / 3) * 32 : 0, Hh = (line ? 360 : 40 + L.length * 44) + leg, c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, Hh); g.direction = "rtl";
    if (!line) { L.forEach((t, i) => { const y = 24 + i * 44, v = pc(t.t), w = Math.min(100, v) * 5.6; g.fillStyle = "#1f2937"; g.font = "20px Tajawal, Arial"; g.textAlign = "right"; g.fillText(t.name, 980, y + 20); g.fillStyle = COL[0]; g.fillRect(660 - w, y, w, 26); g.fillStyle = "#1f2937"; g.font = "bold 20px Tajawal, Arial"; g.textAlign = "right"; g.fillText(v + "%", 650 - w, y + 20); }); }
    else {
      const T0 = leg + 24, B = Hh - 44, X = (i) => 920 - (i * 880) / Math.max(1, wk.length - 1), vals = L.flatMap((t) => wk.map((w) => pc(t.w[w])).filter((v) => v != null)), lo = Math.max(0, Math.floor((Math.min(...vals) - 5) / 20) * 20), Y = (v) => B - ((Math.min(100, v) - lo) / (100 - lo)) * (B - T0);
      g.textAlign = "center"; for (let v = lo; v <= 100; v += 20) { g.strokeStyle = "#dbe2ea"; g.lineWidth = 1; g.beginPath(); g.moveTo(24, Y(v)); g.lineTo(940, Y(v)); g.stroke(); g.fillStyle = "#475569"; g.font = "19px Tajawal, Arial"; g.fillText(v + "%", 972, Y(v) + 6); }
      wk.forEach((w, i) => { g.fillStyle = "#475569"; g.font = "19px Tajawal, Arial"; g.fillText(w.slice(8) + "/" + w.slice(5, 7), Math.max(40, X(i)), B + 30); });
      L.forEach((t, j) => {
        g.strokeStyle = g.fillStyle = COL[j]; g.lineWidth = 4; g.setLineDash(DASH[j]); g.beginPath(); let on = false; wk.forEach((w, i) => { const v = pc(t.w[w]); if (v == null) { on = false; return; } if (on) g.lineTo(X(i), Y(v)); else g.moveTo(X(i), Y(v)); on = true; }); g.stroke();
        const x = 960 - (j % 3) * 325, y = 22 + Math.floor(j / 3) * 32; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x - 44, y - 6); g.stroke(); g.setLineDash([]); wk.forEach((w, i) => { const v = pc(t.w[w]); if (v != null) { g.beginPath(); g.arc(X(i), Y(v), 5, 0, 7); g.fill(); } });
        g.fillStyle = "#1f2937"; g.font = "20px Tajawal, Arial"; g.textAlign = "right"; g.fillText(t.name, x - 54, y); g.textAlign = "center";
      });
    }
    return { src: c.toDataURL("image/png"), w: W, h: Hh };
  }
  let K = null;
  const trkTitle = () => "حضور المسارات التدريبية";
  const wholeMonth = (a, b) => a.slice(8) === "01" && b === monthEnd(a);
  function trkBlocks(pt) {
    const T = K.T, S = pt || 12, wk = T.weeks.slice(-6), im = trackChart(Object.assign({}, T, { weeks: wk })), v = (o) => (pc(o) == null ? "—" : pc(o) + "%"), w = 0.5 / wk.length, line = (t) => [t.name].concat(wk.map((x) => v(t.w[x])), v(t.t));
    const out = [{ kind: "title", text: trkTitle() }, { kind: "para", text: "مشروع " + PROJ + " — من " + dmy(K.a) + " إلى " + dmy(K.b), sizePt: S }, { kind: "para", text: "النسبة = مجموع الحضور ÷ مجموع المستهدف في اليوميات المحفوظة، وعددها " + T.n + ".", sizePt: S }];
    out.push({ kind: "table", headers: ["المسار"].concat(wk.map((x) => "أسبوع " + x.slice(8) + "/" + x.slice(5, 7)), "الفترة كلها"), widths: [0.34].concat(wk.map(() => w), 0.16), align: ["left"].concat(wk.map(() => "center"), "center"), rows: T.list.map(line).concat([line(T.all)]), sizePt: S, tight: true });
    if (im) out.push({ kind: "image", src: im.src, widthPt: 440, heightPt: Math.round((440 * im.h) / im.w), alt: "حضور المسارات أسبوعياً" });
    return out;
  }
  /* جملة الشهري: من الأعلى إلى الأدنى */
  const TRK_LINE = /^[-–•*\s]*حضور المسارات في /;
  const trkLine = (T, at) => "حضور المسارات في " + monthName(at) + ": " + T.list.map((t) => t.name + " " + pc(t.t) + "%").join("، ") + ". والمتوسط العام " + pc(T.all.t) + "%.";
  function openTrk(a, b) {
    core().flush(); const t = today(); if (!a) { b = t; a = shift(App.admDay._range("week", t)[0], -49); }
    K = { a, b, T: trackWeeks(a, b > t && a <= t ? t : b) }; drawTrk();
  }
  function drawTrk() {
    const el = layer("ar-trk"), ok = K.T.list.length, mon = ok && wholeMonth(K.a, K.b), saved = mon && ARCH()["PR-F03|" + K.a]; el.hidden = false;
    el.innerHTML = bar("📊 " + trkTitle(), (ok ? btn("tk-pdf", "⬇️ PDF", ' data-perm="export"', "navy small") + btn("tk-word", "⬇️ Word", ' data-perm="export"') : "") + btn("tk-close", "إغلاق"))
      + '<div class="sa-form"><label class="field"><span>من</span><input type="date" id="tk-a" value="' + K.a + '"></label><label class="field"><span>إلى</span><input type="date" id="tk-b" value="' + K.b + '"></label></div>'
      + (!ok ? '<p class="cc-note">لا أرقام مسارات في يوميات هذه الفترة.</p>' : (mon ? '<div class="btn-row">' + btn("tk-line", "أضف الخلاصة إلى إنجاز " + monthName(K.a), saved ? "" : " disabled") + btn("tk-pic", "أضف الرسم إلى ملحق صوره", saved ? "" : " disabled") + "</div>" + (saved ? "" : '<p class="cc-note">أنشئ تقرير الإنجاز الشهري أولاً لتضيف إليه.</p>') : '<p class="cc-note">لإضافة الخلاصة إلى التقرير الشهري اختر الشهر كاملاً.</p>') + '<p class="cc-note" id="tk-n"></p><div class="pages" id="tk-pages"></div>') + "</div>";
    if (ok) { let n = 0; for (const pt of [12, 11, 10.5]) { K.pt = pt; n = App.docRender.paginate($("tk-pages"), trkBlocks(pt)); if (n < 2) break; } $("tk-n").textContent = App.docRender.pageCountLabel(n); }
  }
  async function saveTrk(how) {
    const b = trkBlocks(K.pt), n = App.docRender.cleanFileName(trkTitle() + " " + (wholeMonth(K.a, K.b) ? monthName(K.a) : K.a + " إلى " + K.b) + " - " + PROJ); if (how === "pdf") return App.docRender.exportPdf(b, n);
    try { await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ } return App.docRender.exportWord(b, n);
  }
  const okEdit = (key) => !core().isApproved(ARCH()[key].d) || window.confirm("التقرير معتمد. التعديل يلغي اعتماده حتى تعتمده ثانية. متابعة؟");
  function trkToMonth() {
    const key = "PR-F03|" + K.a, k = "1:جودة التنفيذ وآراء المستفيدين", s = "- " + trkLine(K.T, K.a); if (!ARCH()[key] || !okEdit(key)) return;
    const put = (x) => { if (x && x.fields) x.fields[k] = rows(x.fields[k]).filter((l) => !TRK_LINE.test(l)).concat(s).join(NL); };
    core().withDoc("PR-F03", K.a, (d) => { put(d); put(d.gen); }); core().save(); core().repaint(); App.ui.toast("أُضيفت خلاصة المسارات إلى «جودة التنفيذ»");
  }
  async function trkPic() {
    const im = trackChart(K.T), key = "PR-F03|" + K.a; if (!im || !ARCH()[key] || !okEdit(key)) return; const blob = await (await fetch(im.src)).blob(), n0 = P().photos(key).length;
    shut("ar-trk"); P()._openPhotos(key); await P()._addFiles([new File([blob], "حضور المسارات.png", { type: "image/png" })]); const l = P().photos(key); if (l.length > n0) { const cap = "حضور المسارات في " + monthName(key.split("|")[1]); P().setPhotos(key, l.slice(0, -1).filter((p) => p.cap !== cap).concat(Object.assign({}, l[l.length - 1], { cap }))); P()._openPhotos(key); App.ui.toast("أُضيف الرسم إلى ملحق التقرير"); }
  }

  /* ===== 3) «تغيّرت مصادره»: مقارنة ما حسبته المصادر وقت الإنشاء (d.base) بما تحسبه الآن =====
     لا يمسّ سطراً عدّلته بيدك */
  const keepBase = (doc, out) => { doc.base = clone({ fields: out.fields || {}, tables: out.tables || {} }); };
  const keyCol = (id) => (id === "AR-F03" ? 0 : 1), rk = (r, c) => flat(r[c]), like = (a, b) => bare(a) === bare(b) || core().similar(a, b) || App.admLearn.near(a, b) >= 0.75;
  const still = (v) => bare(v).replace(/، وبانتظار الرد منذ [^)]*/, "");   // عدّاد الأيام ليس تغيّراً
  function diff(id, at) {
    const e = ARCH()[id + "|" + at], b0 = e && e.d && e.d.base; if (!b0) return null; const raw = safe(() => core().calc(id, at), null); if (!raw) return null;
    const ruled = (o) => { const x = clone({ fields: o.fields || {}, tables: o.tables || {} }); safe(() => App.admLearn.applyRules(id, x)); return x; }, base = ruled(b0), now = ruled(raw);   // القواعد المعتمدة على الطرفين، فلا يُحسب اعتماد قاعدة تغيّراً في المصادر
    const out = { id, at, raw: clone({ fields: raw.fields || {}, tables: raw.tables || {} }), now, f: [], cells: [], rows: [], n: 0, mine: 0 };
    [...new Set(Object.keys(base.fields).concat(Object.keys(out.now.fields)))].forEach((k) => {
      const A = rows(base.fields[k]), B = rows(out.now.fields[k]), D = rows((e.d.fields || {})[k]), has = (l, x) => l.some((y) => still(y) === still(x));
      const add = B.filter((x) => !has(A, x)), del = A.filter((x) => !has(B, x)), ch = [];
      const left = del.slice();
      add.forEach((x) => { const i = left.findIndex((y) => like(y, x)), old = i < 0 ? null : left.splice(i, 1)[0]; if (has(D, x)) { if (old && has(D, old)) ch.push({ del: old }); return; } if (old && !has(D, old)) { out.mine++; return; } ch.push({ del: old, add: x }); });
      left.forEach((x) => { if (has(D, x)) ch.push({ del: x }); });
      if (ch.length) { out.f.push({ k, ch }); out.n += ch.length; }
    });
    const c = keyCol(id);
    Object.keys(out.now.tables).forEach((t) => {
      const A = base.tables[t] || [], B = out.now.tables[t] || [], D = (e.d.tables || {})[t] || [], find = (l, r) => l.find((x) => rk(x, c) === rk(r, c)), sec = (tplOf(id).sec.find((s) => s.tbl && s.tbl.id === t) || {}).tbl || {}, heads = sec.heads || [];
      B.filter((r) => rk(r, c)).forEach((r) => {
        const o = find(A, r), m = find(D, r);
        if (!o) { if (!m && !D.some((x) => like(x[c] || "", r[c]))) { out.rows.push({ t, add: r }); out.n++; } return; }
        if (m) r.forEach((v, i) => { if (i === c || flat(v) === flat(o[i])) return; if (flat(m[i]) === flat(v)) return; if (flat(m[i]) !== flat(o[i])) { out.mine++; return; } out.cells.push({ t, name: rk(r, c), i, head: heads[i] || "", old: flat(o[i]), to: v }); out.n++; });
      });
      A.filter((r) => rk(r, c) && !find(B, r)).forEach((r) => { const m = find(D, r); if (m && m.every((v, i) => !i || flat(v) === flat(r[i]))) { out.rows.push({ t, del: rk(r, c) }); out.n++; } });
    });
    return out;
  }
  function merge(d, x) {
    const c = keyCol(x.id); d.fields = d.fields || {}; d.tables = d.tables || {};
    x.f.forEach(({ k, ch }) => {
      let l = rows(d.fields[k]); const at = (s) => l.findIndex((y) => still(y) === still(s));
      ch.forEach((h) => { const i = h.del ? at(h.del) : -1; if (i >= 0) l.splice(i, 1, ...(h.add ? [h.add] : [])); else if (h.add && at(h.add) < 0) l.push(h.add); });
      d.fields[k] = l.join(NL);
    });
    x.cells.forEach((q) => { const r = (d.tables[q.t] || []).find((y) => rk(y, c) === q.name); if (r && flat(r[q.i]) === q.old) r[q.i] = q.to; });
    x.rows.forEach((q) => { const l = (d.tables[q.t] = d.tables[q.t] || []); if (q.del) { const i = l.findIndex((y) => rk(y, c) === q.del); if (i >= 0) l.splice(i, 1); } else { const i = l.findIndex((y) => !y.some((v) => flat(v))); if (i >= 0) l[i] = clone(q.add); else l.push(clone(q.add)); } });
  }
  const mark = (k) => { const [id, at] = k.split("|"), x = diff(id, at); return x && x.n ? x : null; };
  let Dr = null, timer = 0;
  /* علامات «حالة التقارير» تُحسب بعد الرسم كي لا تؤخره */
  function marks() {
    clearTimeout(timer); timer = setTimeout(() => {
      document.querySelectorAll('#ar-board button[data-ar-act="arc-open"]').forEach((b) => { const k = b.dataset.k || ""; if (/01\|/.test(k) || (b.nextElementSibling && b.nextElementSibling.dataset.dk === "dr-open")) return; const x = safe(() => mark(k), null); if (x) b.insertAdjacentHTML("afterend", '<button type="button" class="ar-off dk-dr" data-dk="dr-open" data-k="' + esc(k) + '">🔄 تغيّرت مصادره (' + x.n + ")</button>"); });
    }, 30);
  }
  function openDr(k) {
    core().flush(); const x = mark(k); Dr = x; if (!x) { shut("ar-drift"); App.ui.toast("التقرير مطابق لمصادره الآن"); return AR()._board(); }
    const el = layer("ar-drift"), t = tplOf(x.id), q = (s, c) => '<p class="dk-' + c + '">' + (c === "add" ? "+ " : "− ") + esc(bare(s)) + "</p>"; el.hidden = false;
    el.innerHTML = bar("🔄 " + esc(t.t) + " — " + esc(x.at.slice(0, x.id.endsWith("3") ? 7 : 10)), btn("dr-go", "حدّث هذه الأسطر", "", "navy small") + btn("dr-close", "إغلاق")) + '<p class="cc-note">تغيّرت اليوميات أو السجلات بعد إنشاء هذا التقرير. يُحدَّث ما هو أدناه وحده، ويبقى ما كتبته أو عدّلته كما هو' + (x.mine ? " (" + cnt(x.mine, "موضع واحد", "موضعان", "مواضع", "موضعاً") + " عدّلته بيدك وتغيّر مصدره، فراجعه)" : "") + ".</p>"
      + x.f.map((f) => "<h4>" + esc(f.k.slice(f.k.indexOf(":") + 1)) + "</h4>" + f.ch.map((h) => (h.del ? q(h.del, "del") : "") + (h.add ? q(h.add, "add") : "")).join("")).join("")
      + (x.cells.length || x.rows.length ? "<h4>الجداول</h4>" + x.cells.map((c) => "<p>" + esc(c.name) + (c.head ? " — " + esc(c.head) : "") + ": <bdi>" + esc(c.old || "فارغ") + "</bdi> ← <b><bdi>" + esc(c.to || "فارغ") + "</bdi></b></p>").join("") + x.rows.map((r) => q(r.del || r.add[keyCol(x.id)], r.del ? "del" : "add")).join("") : "") + "</div>";
  }
  function applyDr() {
    if (!Dr) return; const x = Dr, key = x.id + "|" + x.at; if (!okEdit(key)) return;
    core().withDoc(x.id, x.at, (d) => { merge(d, x); if (d.gen) merge(d.gen, x); d.base = clone(x.raw); }); core().save(); core().repaint(); Dr = null; shut("ar-drift"); AR()._board(); if (M) openMonth(M); App.ui.toast("حُدّث التقرير من مصادره، ويحتاج اعتماداً");
  }

  /* ===== 4) جاهزية الشهر ===== */
  let M = "";
  function monthCheck(mo) {
    const a = mo + "-01", b = monthEnd(a), t = today(), end = b < t ? b : shift(t, -1), A = ARCH(), at = (id, d) => A[id + "|" + d], name = { "AR-F01": "الإداري", "PR-F01": "الإنجاز", "AR-F02": "الإداري", "PR-F02": "الإنجاز", "AR-F03": "الإداري", "PR-F03": "الإنجاز" };
    const waived = App.store.get().reportWaive || {}, first = Object.values(A).filter((e) => e.id === "AR-F01").map((e) => e.date).sort()[0] || "9", G = { miss: [], draft: [], num: [], week: [], drift: [], req: [] }, work = [];
    const pair = (ids, d, label, to) => ids.forEach((id) => { if (waived[id + "|" + d]) return; const e = at(id, d); if (!e) to.miss.push({ id, d, day: label, n: name[id], st: "لم يُعمل", off: /01$/.test(id) ? d : "" }); else if (!core().isApproved(e.d)) to.draft.push({ id, d, day: label, n: name[id], st: "مسودة" }); });
    for (let d = a; d <= end; d = shift(d, 1)) { const w = wday(d); if (w === 5 || w === 6 || AR().markedOff(d) || d < first) continue; work.push(d); pair(PAIRS().day, d, WD[w] + " " + dmy(d), G); }
    work.forEach((d) => PAIRS().day.forEach((id) => { const e = at(id, d); if (!e) return; safe(() => core().warnings(e), []).filter((s) => !/^تنبيه: الحضور/.test(s)).slice(0, 2).forEach((s) => G.num.push({ id, d, t: dmy(d) + "، " + name[id] + ": " + s })); if (id === "PR-F01") { const n = AR()._trackCount(e.d), r = ((e.d.tables || {}).t1 || []).slice(0, n), no = r.filter((x) => num(x[4]) == null).length, got = num((((e.d.tables || {}).t2 || [])[0] || [])[2]); if (no) G.num.push({ id, d, t: dmy(d) + ": " + (no === n ? "لا أرقام حضور للمسارات" : "ينقص حضور " + cnt(no, "مسار واحد", "مسارين", "مسارات", "مساراً")) }); if (got === 0) G.num.push({ id, d, t: dmy(d) + ": حضور المتدربين مسجَّل صفراً" }); } }));
    const W = { miss: [], draft: [] }; for (let s = App.admDay._range("week", a)[0]; s <= b; s = shift(s, 7)) if (shift(s, 5) < t && shift(s, 5) >= a && shift(s, 5) >= first) { pair(PAIRS().week, s, "أسبوع " + dmy(s), W); PAIRS().week.forEach((id) => { const x = at(id, s) && safe(() => mark(id + "|" + s), null); if (x) G.drift.push({ k: id + "|" + s, t: "أسبوع " + dmy(s) + "، " + name[id] + ": " + cnt(x.n, "تغيير واحد", "تغييران", "تغييرات", "تغييراً") }); }); }
    G.week = W.miss.concat(W.draft).sort((x, y) => x.d.localeCompare(y.d)); PAIRS().month.forEach((id) => { const x = at(id, a) && safe(() => mark(id + "|" + a), null); if (x) G.drift.push({ k: id + "|" + a, t: "الشهري " + name[id] + ": " + cnt(x.n, "تغيير واحد", "تغييران", "تغييرات", "تغييراً") }); });
    reqs().filter((x) => x.status === "wait" && x.date <= b).forEach((x) => G.req.push({ t: bare(x.text) + " — بانتظار الرد منذ " + waited(x, t) })); return { mo, a, b, work: work.length, G, pair: PAIRS().month.map((id) => at(id, a)), total: G.miss.length + G.draft.length + G.num.length + G.week.length + G.drift.length };
  }
  function openMonth(mo) {
    core().flush(); M = mo; const c = monthCheck(mo), el = layer("ar-mon"), G = c.G; el.hidden = false;
    /* سطر واحد لليوم أو الأسبوع، وزر لكل تقرير */
    const fold = (l, st) => { const m = new Map(); l.forEach((x) => { if (!m.has(x.d)) m.set(x.d, { t: x.day, off: x.off, l: [] }); m.get(x.d).l.push(x); }); return [...m.values()].map((g) => Object.assign(g, { b: g.l.map((x) => btn("mo-go", x.n + (st ? " (" + x.st + ")" : ""), ' data-k="' + x.id + "|" + x.d + '"')).join("") })); };
    const go = (x) => btn("mo-go", "افتح", ' data-k="' + x.id + "|" + x.d + '"'), sec = (t, l, act, n) => "<details" + (l.length ? " open" : "") + "><summary>" + (l.length ? "✗ " : "✓ ") + t + (l.length ? " (" + (n || l.length) + ")" : "") + "</summary>" + (l.length ? '<ul class="ar-pend">' + l.map((x) => "<li><span>" + esc(x.t) + '</span><span class="ar-two">' + act(x) + "</span></li>").join("") + "</ul>" : "") + "</details>";
    el.innerHTML = bar("🗓️ جاهزية " + monthName(c.a), btn("mo-close", "إغلاق")) + '<div class="sa-form"><label class="field"><span>الشهر</span><input type="month" id="mo-m" value="' + mo + '"></label></div>'
      + '<p class="dk-sum ' + (c.total ? "no" : "ok") + '">' + (!c.work ? "لا أيام عمل لها تقارير في هذا الشهر." : c.total ? "يحتاج " + cnt(c.total, "إجراءً واحداً", "إجراءين", "إجراءات", "إجراءً") + " قبل الإقفال، من " + c.work + " يوم عمل." : "✓ الشهر جاهز: " + c.work + " يوم عمل بتقاريرها معتمدة ومتطابقة.") + "</p>"
      + sec("يوميات لم تُعمل", fold(G.miss), (x) => x.b + btn("mo-off", "🏖️ إجازة", ' data-d="' + x.off + '"'), G.miss.length) + sec("مسودات لم تُعتمد", fold(G.draft), (x) => x.b, G.draft.length) + sec("أرقام ناقصة أو غير متطابقة", G.num, go) + sec("أسبوعيات لم تُعمل أو لم تُعتمد", fold(G.week, true), (x) => x.b, G.week.length) + sec("تقارير تغيّرت مصادرها", G.drift, (x) => btn("dr-open", "اعرض التغيير", ' data-k="' + x.k + '"'))
      + (G.req.length ? "<details><summary>📮 طلبات بلا رد (" + G.req.length + ')</summary><ul class="ar-pend">' + G.req.map((x) => "<li><span>" + esc(x.t) + "</span></li>").join("") + "</ul></details>" : "")
      + '<h4>الشهريان</h4><p class="cc-note">' + ["الإداري", "الإنجاز"].map((n, i) => n + ": " + (!c.pair[i] ? "لم يُنشأ" : core().isApproved(c.pair[i].d) ? "معتمد" : "مسودة")).join(" · ") + '</p><div class="btn-row">' + btn("mo-make", "انتقل إلى إنشاء الشهريين", "", "navy small") + btn("tk-open", "📊 حضور المسارات", ' data-a="' + c.a + '"') + btn("pp-open", "📽️ عرض PowerPoint", ' data-a="' + c.a + '"') + "</div></div>";
  }
  function openRep(k) { const [id, d] = k.split("|"); shut("ar-mon"); M = ""; if (ARCH()[k]) core().open(k); else AR()._startAt(id, d); App.admTabs.go("edit"); }

  /* ===== 5) عرض PowerPoint للشهر =====
     نموذج واحد للشرائح يُرسم في المعاينة وPDF، ويُكتب في الملف نصاً وجداول قابلة للتعديل (1280×720 نقطة) */
  const INK = "1E293B", TEAL = "0F766E", GOLD = "B5893C", FONT = "Sakkal Majalla";
  let S = null;
  function deck(at) {
    const b = P().brief("month", at), t = today(), end = monthEnd(at), T = trackWeeks(at, end > t ? t : end);
    return { at, title: "عرض " + monthName(at), rows: b.rows, sec: b.sec, T };
  }
  const size = (l, big) => { const n = l.reduce((s, x) => s + Math.ceil((x.length + 1) / 78), 0); return n <= 7 ? big : n <= 9 ? big - 3 : n <= 12 ? big - 6 : big - 9; };
  function slides(D) {
    const out = [], head = (t) => [{ t: "rect", x: 0, y: 0, w: 1280, h: 14, fill: TEAL }, { t: "rect", x: 1080, y: 104, w: 140, h: 5, fill: GOLD }, { t: "text", x: 60, y: 34, w: 1160, h: 66, text: [t], size: 36, bold: true, color: TEAL }, { t: "text", x: 60, y: 672, w: 1160, h: 34, text: ["مشروع " + PROJ + " — " + monthName(D.at)], size: 14, color: "64748B" }];
    const logo = S && S.logo ? [{ t: "img", x: 500, y: 90, w: 280, h: Math.round((280 * S.logo.h) / S.logo.w), src: S.logo.src, alt: "شعار مركز تمكين" }] : [];
    out.push([{ t: "rect", x: 0, y: 0, w: 1280, h: 24, fill: TEAL }, { t: "rect", x: 0, y: 696, w: 1280, h: 24, fill: TEAL }].concat(logo, [{ t: "text", x: 90, y: 350, w: 1100, h: 90, text: ["التقرير الشهري لمشروع " + PROJ], size: 44, bold: true, color: TEAL, center: true }, { t: "text", x: 90, y: 450, w: 1100, h: 60, text: [monthName(D.at)], size: 32, color: INK, center: true }, { t: "text", x: 90, y: 530, w: 1100, h: 50, text: ["مركز مسارات التمكين للتدريب والتطوير"], size: 22, color: "475569", center: true }]));
    if (D.rows.length) out.push(head("أرقام الشهر").concat({ t: "table", x: 60, y: 150, w: 1160, cols: [0.43, 0.19, 0.17, 0.21], rows: [["المؤشر", "هذا الشهر", "السابق", "التغيّر"]].concat(D.rows), size: 24, rh: 66 }));
    if (D.T.list.length) { const im = trackChart(D.T), ih = im ? Math.round((700 * im.h) / im.w) : 0; out.push(head("حضور المسارات").concat({ t: "table", x: 800, y: 150, w: 420, cols: [0.72, 0.28], rows: [["المسار", "الحضور"]].concat(D.T.list.slice(0, 8).map((x) => [x.name, pc(x.t) + "%"]), [["كل المسارات", pc(D.T.all.t) + "%"]]), size: 20, rh: 50 }, im ? { t: "img", x: 60, y: 150, w: 700, h: Math.min(500, ih), src: im.src, alt: "رسم حضور المسارات أسبوعياً" } : [])); }
    D.sec.forEach((s) => { const l = String(s.v || "").split(/\n+/).map(bare).filter(Boolean); if (l.length) out.push(head(s.t).concat({ t: "text", x: 60, y: 140, w: 1160, h: 510, text: l, size: size(l, 28), color: INK, bullet: true })); });
    return out;
  }
  const PT = 96 / 72;
  const elHtml = (e) => {
    const box = "position:absolute;left:" + e.x + "px;top:" + e.y + "px;width:" + e.w + "px;" + (e.h ? "height:" + e.h + "px;" : "");
    if (e.t === "rect") return '<div style="' + box + "background:#" + e.fill + '"></div>';
    if (e.t === "img") return '<img alt="' + esc(e.alt) + '" src="' + e.src + '" style="' + box + '">';
    if (e.t === "table") return '<table style="' + box + "border-collapse:collapse;table-layout:fixed;font-size:" + e.size * PT + 'px"><tbody>' + e.rows.map((r, i) => '<tr style="height:' + e.rh + 'px">' + r.map((c, j) => '<td style="width:' + e.cols[j] * 100 + "%;padding:4px 12px;border:1px solid #CBD5E1;text-align:" + (j ? "center" : "right") + ";background:#" + (i ? (i % 2 ? "FFFFFF" : "F1F5F9") : TEAL) + ";color:#" + (i ? INK : "FFFFFF") + ";font-weight:" + (i ? 400 : 700) + '">' + esc(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table>";
    return '<div style="' + box + "font-size:" + e.size * PT + "px;line-height:1.25;color:#" + e.color + ";font-weight:" + (e.bold ? 700 : 400) + ";text-align:" + (e.center ? "center" : "right") + '">' + e.text.map((x) => '<p style="margin:0 0 ' + (e.bullet ? 14 : 0) + "px;" + (e.bullet ? "padding-right:30px;text-indent:-24px" : "") + '">' + (e.bullet ? "• " : "") + esc(x) + "</p>").join("") + "</div>";
  };
  const slideHtml = (l) => '<div class="dk-slide" dir="rtl" style="position:relative;width:1280px;height:720px;background:#fff;overflow:hidden;font-family:\'' + FONT + "', 'Tajawal', Arial\">" + l.map(elHtml).join("") + "</div>";
  /* ملف PowerPoint */
  const X = (v) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), E = (px) => Math.round(px * 9525);
  const run = (t, z, col, b) => '<a:r><a:rPr lang="ar-SA" sz="' + Math.round(z * 100) + '"' + (b ? ' b="1"' : "") + ' dirty="0"><a:solidFill><a:srgbClr val="' + col + '"/></a:solidFill><a:latin typeface="' + FONT + '"/><a:cs typeface="' + FONT + '"/></a:rPr><a:t>' + X(t) + "</a:t></a:r>";
  const para = (t, e) => '<a:p><a:pPr ' + (e.bullet ? 'marL="342900" indent="-342900" ' : "") + 'algn="' + (e.center ? "ctr" : "r") + '" rtl="1">' + (e.bullet ? '<a:spcAft><a:spcPts val="1000"/></a:spcAft><a:buFont typeface="Arial"/><a:buChar char="•"/>' : "<a:buNone/>") + "</a:pPr>" + run(t, e.size, e.color, e.bold) + "</a:p>";
  const xfrm = (e, p) => "<" + p + ':xfrm><a:off x="' + E(e.x) + '" y="' + E(e.y) + '"/><a:ext cx="' + E(e.w) + '" cy="' + E(e.h) + '"/></' + p + ":xfrm>";
  function elXml(e, i, rid) {
    const nv = (n, d) => '<p:cNvPr id="' + (i + 2) + '" name="' + n + " " + (i + 1) + '"' + (d ? ' descr="' + X(d) + '"' : "") + "/>";
    if (e.t === "img") return "<p:pic><p:nvPicPr>" + nv("صورة", e.alt) + '<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>' + xfrm(e, "a") + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>';
    if (e.t === "table") {
      const ln = ["L", "R", "T", "B"].map((s) => "<a:ln" + s + ' w="9525"><a:solidFill><a:srgbClr val="CBD5E1"/></a:solidFill></a:ln' + s + ">").join("");
      return "<p:graphicFrame><p:nvGraphicFramePr>" + nv("جدول") + '<p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>' + xfrm(Object.assign({}, e, { h: e.rh * e.rows.length }), "p") + '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr rtl="1" firstRow="1" bandRow="1"/><a:tblGrid>' + e.cols.map((c) => '<a:gridCol w="' + E(e.w * c) + '"/>').join("") + "</a:tblGrid>"
        + e.rows.map((r, n) => '<a:tr h="' + E(e.rh) + '">' + r.map((c, j) => "<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>" + para(c, { center: j > 0, size: e.size, color: n ? INK : "FFFFFF", bold: !n }) + '</a:txBody><a:tcPr anchor="ctr">' + ln + '<a:solidFill><a:srgbClr val="' + (n ? (n % 2 ? "FFFFFF" : "F1F5F9") : TEAL) + '"/></a:solidFill></a:tcPr></a:tc>').join("") + "</a:tr>").join("") + "</a:tbl></a:graphicData></a:graphic></p:graphicFrame>";
    }
    const rect = e.t === "rect";
    return "<p:sp><p:nvSpPr>" + nv(rect ? "شكل" : "نص") + "<p:cNvSpPr" + (rect ? "" : ' txBox="1"') + "/><p:nvPr/></p:nvSpPr><p:spPr>" + xfrm(e, "a") + '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' + (rect ? '<a:solidFill><a:srgbClr val="' + e.fill + '"/></a:solidFill><a:ln><a:noFill/></a:ln>' : "<a:noFill/>") + '</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="1"><a:normAutofit/></a:bodyPr><a:lstStyle/>' + (rect ? '<a:p><a:endParaRPr lang="ar-SA"/></a:p>' : e.text.map((t) => para(t, e)).join("")) + "</p:txBody></p:sp>";
  }
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"', XH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', RT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  const rels = (l) => XH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + l.map(([id, t, to]) => '<Relationship Id="' + id + '" Type="' + RT + t + '" Target="' + to + '"/>').join("") + "</Relationships>";
  const TREE = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  async function pptx(list, title) {
    const z = new window.JSZip(), n = list.length, CT = "application/vnd.openxmlformats-officedocument.presentationml."; let media = 0;
    const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>', line = '<a:ln w="6350">' + fill + "</a:ln>", clr = (k, v) => "<a:" + k + '><a:srgbClr val="' + v + '"/></a:' + k + ">", fnt = (k) => "<a:" + k + '><a:latin typeface="' + FONT + '"/><a:ea typeface=""/><a:cs typeface="' + FONT + '"/></a:' + k + ">";
    z.file("[Content_Types].xml", XH + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/presentation.xml" ContentType="' + CT + 'presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="' + CT + 'slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="' + CT + 'slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' + list.map((_, i) => '<Override PartName="/ppt/slides/slide' + (i + 1) + '.xml" ContentType="' + CT + 'slide+xml"/>').join("") + "</Types>");
    z.file("_rels/.rels", XH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + RT + 'officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    z.file("docProps/core.xml", XH + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + X(title) + "</dc:title></cp:coreProperties>");
    z.file("ppt/presentation.xml", XH + "<p:presentation " + NS + ' rtl="1" saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>' + list.map((_, i) => '<p:sldId id="' + (256 + i) + '" r:id="rId' + (i + 3) + '"/>').join("") + '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
    z.file("ppt/_rels/presentation.xml.rels", rels([["rId1", "slideMaster", "slideMasters/slideMaster1.xml"], ["rId2", "theme", "theme/theme1.xml"]].concat(list.map((_, i) => ["rId" + (i + 3), "slide", "slides/slide" + (i + 1) + ".xml"]))));
    z.file("ppt/theme/theme1.xml", XH + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Tamkeen"><a:themeElements><a:clrScheme name="Tamkeen">' + [["dk1", "000000"], ["lt1", "FFFFFF"], ["dk2", INK], ["lt2", "F1F5F9"], ["accent1", TEAL], ["accent2", GOLD], ["accent3", "4338CA"], ["accent4", "BE123C"], ["accent5", "475569"], ["accent6", "15803D"], ["hlink", "0369A1"], ["folHlink", "6B21A8"]].map(([k, v]) => clr(k, v)).join("") + '</a:clrScheme><a:fontScheme name="Tamkeen">' + fnt("majorFont") + fnt("minorFont") + '</a:fontScheme><a:fmtScheme name="Tamkeen"><a:fillStyleLst>' + fill.repeat(3) + "</a:fillStyleLst><a:lnStyleLst>" + line.repeat(3) + "</a:lnStyleLst><a:effectStyleLst>" + "<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3) + "</a:effectStyleLst><a:bgFillStyleLst>" + fill.repeat(3) + "</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>");
    z.file("ppt/slideMasters/slideMaster1.xml", XH + "<p:sldMaster " + NS + '><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>' + TREE + '</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>');
    z.file("ppt/slideMasters/_rels/slideMaster1.xml.rels", rels([["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"], ["rId2", "theme", "../theme/theme1.xml"]]));
    z.file("ppt/slideLayouts/slideLayout1.xml", XH + "<p:sldLayout " + NS + ' type="blank" preserve="1"><p:cSld name="فارغ"><p:spTree>' + TREE + "</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>");
    z.file("ppt/slideLayouts/_rels/slideLayout1.xml.rels", rels([["rId1", "slideMaster", "../slideMasters/slideMaster1.xml"]]));
    list.forEach((l, i) => {
      const r = [["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"]], body = l.map((e, j) => { let id = ""; if (e.t === "img") { media++; id = "rId" + (r.length + 1); r.push([id, "image", "../media/image" + media + ".png"]); z.file("ppt/media/image" + media + ".png", e.src.slice(e.src.indexOf(",") + 1), { base64: true }); } return elXml(e, j, id); }).join("");
      z.file("ppt/slides/slide" + (i + 1) + ".xml", XH + "<p:sld " + NS + "><p:cSld><p:spTree>" + TREE + body + "</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>"); z.file("ppt/slides/_rels/slide" + (i + 1) + ".xml.rels", rels(r));
    });
    return z.generateAsync({ type: "blob", mimeType: CT.replace(/\.$/, "") + ".presentation", compression: "DEFLATE" });
  }
  let logoP = null;
  const logo = () => (logoP = logoP || new Promise((ok) => { const i = new Image(); i.onload = () => { const c = document.createElement("canvas"), k = Math.min(1, 700 / i.naturalWidth); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); ok({ src: c.toDataURL("image/png"), w: c.width, h: c.height }); }; i.onerror = () => { logoP = null; ok(null); }; i.src = "assets/logo.png"; }));
  async function openDeck(at) {
    core().flush(); const D = deck(at); if (!D.rows.length && !D.T.list.length && !D.sec.some((s) => flat(s.v))) return App.ui.toast("لا تقارير محفوظة في " + monthName(at)); S = { D, logo: await logo() }; drawDeck();
  }
  function drawDeck() {
    const el = layer("ar-ppt"), no = ["AR-F03", "PR-F03"].filter((id) => !ARCH()[id + "|" + S.D.at]); el.hidden = false;
    el.innerHTML = bar("📽️ " + esc(S.D.title), btn("pp-file", "⬇️ PowerPoint", ' data-perm="export"', "navy small") + btn("pp-pdf", "⬇️ PDF", ' data-perm="export"') + btn("pp-close", "إغلاق")) + '<div class="ar-both-cols ar-doc-cols"><div>' + (no.length ? '<p class="cc-note">' + (no.length > 1 ? "التقريران الشهريان غير محفوظين" : "أحد التقريرين الشهريين غير محفوظ") + "، فبعض النصوص من اليوميات أو فارغة.</p>" : "") + '<p class="cc-note">كل سطر نقطة في الشريحة. امسح النص لحذف شريحته. ما تعدّله هنا يدخل العرض وحده ولا يغيّر التقرير.</p>'
      + S.D.sec.map((s, i) => '<label class="field"><span>' + s.t + '</span><textarea rows="5" data-dk-s="' + i + '">' + esc(s.v) + "</textarea></label>").join("") + '</div><div><p class="cc-note" id="pp-n"></p><div id="pp-pages"></div></div></div></div>'; paintDeck();
  }
  function paintDeck() { S.list = slides(S.D); $("pp-n").textContent = cnt(S.list.length, "شريحة واحدة", "شريحتان", "شرائح", "شريحة"); $("pp-pages").innerHTML = S.list.map((l) => '<div class="dk-fit">' + slideHtml(l) + "</div>").join(""); fit(); }
  const fit = () => document.querySelectorAll("#pp-pages .dk-fit").forEach((f) => { const k = f.clientWidth / 1280; f.style.height = 720 * k + "px"; f.firstElementChild.style.transform = "scale(" + k + ")"; });
  const deckName = () => App.docRender.cleanFileName("عرض " + monthName(S.D.at) + " - " + PROJ);
  async function saveDeck(how) {
    const name = deckName(), list = S.list; if (how === "ppt") return App.ui.download(name + ".pptx", await pptx(list, name));
    const h = document.createElement("div"); h.style.cssText = "position:fixed;left:-5000px;top:0"; h.innerHTML = list.map(slideHtml).join(""); document.body.appendChild(h);
    try { await Promise.all([...h.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))); return await App.pdfDirect.fromPages(h.children, name, { pxW: 1280, pxH: 720, ptW: 960, ptH: 540 }); } finally { h.remove(); }
  }

  const monthBtns = (at, off) => btn("mo-open", "🗓️ جاهزية الشهر", ' data-a="' + esc(at) + '"') + btn("tk-open", "📊 حضور المسارات", ' data-a="' + esc(at) + '"') + btn("pp-open", "📽️ عرض PowerPoint", ' data-a="' + esc(at) + '"' + (off ? " disabled" : ""));

  /* ===== الأحداث ===== */
  const redo = () => { const m = App.admDay._model(); if (m) { m.moreQ = true; App.admDay.refresh(); } };
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-dk]"); if (!b) return; const a = b.dataset.dk, id = b.dataset.id, at = b.dataset.a, run1 = (p) => { b.disabled = true; Promise.resolve(p).catch((x) => { console.error(x); App.ui.toast("تعذّر التنزيل: " + (x.message || x)); }).finally(() => { b.disabled = false; }); };
    if (a === "rq-reg") { const g = cand[+b.dataset.i]; if (g) { reqAdd(g.t, g.days[0]); App.ui.toast("سُجّل الطلب: حدّد الجهة وصحّح تاريخ الرفع إن لزم"); } return redo(); }
    if (a === "rq-new") { const v = flat($("dk-new").value); if (!v) return $("dk-new").focus(); if (reqOf(v) && !closed(reqOf(v))) return App.ui.toast("هذا الطلب مسجَّل من قبل"); reqAdd(v, App.admDay._model().date); return redo(); }
    if (a === "rq-del") { if (!window.confirm("حذف هذا الطلب من السجل؟")) return; H().reqs = (H().reqs || []).filter((x) => x.id !== id); core().save(); return redo(); }
    if (a === "rq-copy") { const x = reqs().find((r) => r.id === id); return x && App.ui.copyText(reqNote(x)).then(() => App.ui.toast("نُسخ التذكير: راجعه ثم أرسله")); }
    if (a === "tk-open") return at ? openTrk(at, monthEnd(at)) : openTrk();
    if (a === "tk-close") return shut("ar-trk");
    if (a === "tk-pdf" || a === "tk-word") return run1(saveTrk(a.slice(3)));
    if (a === "tk-line") return trkToMonth();
    if (a === "tk-pic") return run1(trkPic());
    if (a === "dr-open") { e.stopPropagation(); return openDr(b.dataset.k); }
    if (a === "dr-go") return applyDr();
    if (a === "dr-close") { Dr = null; return shut("ar-drift"); }
    if (a === "mo-open") return openMonth(at.slice(0, 7));
    if (a === "mo-close") { M = ""; return shut("ar-mon"); }
    if (a === "mo-go") return openRep(b.dataset.k);
    if (a === "mo-off") return AR().askOff(b.dataset.d);
    if (a === "mo-make") { const m = App.admDay._model(); if (m) m.monthOf = M; shut("ar-mon"); M = ""; App.admTabs.go("today"); App.admDay.refresh(); const p = $("ar-periods"); if (p) p.scrollIntoView({ block: "center" }); return; }
    if (a === "pp-open") return run1(openDeck(at));
    if (a === "pp-close") { S = null; return shut("ar-ppt"); }
    if (a === "pp-file" || a === "pp-pdf") return run1(saveDeck(a === "pp-pdf" ? "pdf" : "ppt"));
  });
  document.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset || {}; if (d.dkQ) { if ((d.dkQ === "date" || d.dkQ === "at") && !t.value) return redo(); reqSet(d.id, d.dkQ, d.dkQ === "to" || d.dkQ === "reply" ? flat(t.value) : t.value); return redo(); }
    if (t.id === "tk-a" || t.id === "tk-b") { const a = $("tk-a").value, b = $("tk-b").value; if (a && b && a <= b) openTrk(a, b); return; }
    if (t.id === "mo-m" && t.value) return openMonth(t.value);
  });
  let tp = 0; document.addEventListener("input", (e) => { const i = (e.target.dataset || {}).dkS; if (i == null || !S) return; S.D.sec[+i].v = e.target.value; clearTimeout(tp); tp = setTimeout(() => { if (S) paintDeck(); }, 300); });
  window.addEventListener("resize", () => { if (S) fit(); });

  App.admDesk = { reqs, reqAdd, reqSet, reqOf, reqCand, reqLine, reqInto, reqAlerts, reqHtml, trackWeeks, trackAlerts, trackChart, trkLine, openTrk, keepBase, diff, merge, marks, openDr, monthCheck, openMonth, monthBtns, deck, slides, pptx, openDeck, refreshMonth: () => { if (M) openMonth(M); }, _S: () => S };
})();
