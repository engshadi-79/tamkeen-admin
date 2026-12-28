/* يوم الحفل: تسجيل الحضور برقم الكرسي (ويشمل استلام الحقيبة والشهادة) ثم التقرير الختامي.
   لا أسماء هنا: كل علامة قيد مستقل { الحفل، المسار، رقم الكرسي } في قسم eventMarks، فيسجّل عدة أشخاص من أجهزتهم معاً بلا أن يمسح أحدهم غيره.
   تُحفظ على الجهاز فوراً وتُزامن حين يتوفر الإنترنت. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const marks = () => { const s = App.store.get(); return (s.eventMarks = Array.isArray(s.eventMarks) ? s.eventMarks : []); };
  const num = (v) => Number(String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "")) || 0;
  let pick = "", evId = "";
  const live = () => ((App.store.get().celebrations || []).find((e) => e.id === evId)) || null;

  /* مسارات الحفل بعدد كراسيها: الأرقام تبدأ من 1 (أو من ev.chairStart) في كل مسار كما تُطبع */
  const tracksOf = (ev) => (ev.tracks || []).filter((t) => String(t.name || "").trim() && num(t.count)).map((t) => ({ name: String(t.name).trim(), count: num(t.count), color: String(t.color || "") }));
  const first = (ev) => Math.max(1, num(ev.chairStart) || 1);
  const idOf = (ev, track, n) => ev.id + "|" + track + "|" + n;
  const presentSet = (ev, track) => new Set(marks().filter((m) => m.ev === ev.id && m.track === track && m.on).map((m) => m.n));

  function set(ev, track, n, on) {
    const id = idOf(ev, track, n), l = marks(), m = l.find((x) => x.id === id);
    if (m) { if (!!m.on === !!on) return false; m.on = !!on; m.at = new Date().toISOString(); }
    else { if (!on) return false; const at = new Date().toISOString(); l.push({ id, ev: ev.id, track, n, on: true, at, createdAt: at }); }
    App.store.save();
    return true;
  }
  function stats(ev) {
    const rows = tracksOf(ev).map((t) => {
      const have = presentSet(ev, t.name), absent = [];
      for (let n = first(ev); n < first(ev) + t.count; n++) if (!have.has(n)) absent.push(n);
      return Object.assign({}, t, { present: t.count - absent.length, absent });
    });
    const total = rows.reduce((a, r) => a + r.count, 0), present = rows.reduce((a, r) => a + r.present, 0);
    return { rows, total, present, left: total - present };
  }

  /* [[1,2,3],[7]] ← «1–3، 7» */
  function ranges(list) {
    const out = [];
    for (const n of list) { const last = out[out.length - 1]; if (last && last[1] === n - 1) last[1] = n; else out.push([n, n]); }
    return out.map(([a, b]) => (a === b ? String(a) : a + "–" + b)).join("، ");
  }

  function body(ev) {
    const st = stats(ev);
    if (!st.rows.length) return '<p class="cc-note">أدخل «عدد الخريجين» لكل مسار في «المسارات والمقاعد» ليظهر تسجيل الحضور.</p>';
    const cur = st.rows.find((r) => r.name === pick) || st.rows[0]; pick = cur.name;
    const have = presentSet(ev, cur.name);
    let grid = "";
    for (let n = first(ev); n < first(ev) + cur.count; n++) grid += '<button type="button" class="ed-chair' + (have.has(n) ? " on" : "") + '" data-ed-chair="' + n + '" aria-pressed="' + have.has(n) + '">' + n + "</button>";
    return '<p class="ed-total"><b>' + App.ui.fmt(st.present) + "</b> حاضر من " + App.ui.fmt(st.total) + " · المتبقي من الحقائب <b>" + App.ui.fmt(st.left) + "</b></p>"
      + '<div class="ed-tracks">' + st.rows.map((r) => '<button type="button" class="ed-track' + (r.name === cur.name ? " on" : "") + '" data-ed-track="' + esc(r.name) + '"><b>' + esc(r.name) + "</b><small>" + r.present + " / " + r.count + (r.color ? " · " + esc(r.color) : "") + "</small></button>").join("") + "</div>"
      + '<form class="ed-enter" id="ed-form"><input type="text" inputmode="numeric" id="ed-n" placeholder="رقم الكرسي" autocomplete="off"><button type="submit" class="btn navy">✓ حضر واستلم</button></form>'
      + '<p class="cc-note" id="ed-msg" role="status"></p><div class="ed-grid">' + grid + "</div>";
  }
  function card(ev) {
    if (ev.id !== evId) pick = "";
    evId = ev.id;
    return '<div class="card ed-card"><div class="ar-arc-head"><h3>يوم الحفل — تسجيل الحضور والاستلام</h3><button type="button" class="btn secondary small" data-ed="word">📄 التقرير الختامي Word</button><button type="button" class="btn secondary small" data-ed="print">🖨️ طباعة / PDF</button></div>'
      + '<details class="ed-more"' + (marks().some((m) => m.ev === ev.id && m.on) ? " open" : "") + '><summary>تسجيل الحضور برقم الكرسي</summary><div id="ed-body">' + body(ev) + "</div></details>"
      + '<label class="field ev-wide"><span>الملاحظات والدروس المستفادة (تظهر في التقرير الختامي)</span><textarea rows="3" id="ed-lessons">' + esc(ev.lessons) + "</textarea></label></div>";
  }
  const refresh = (msg) => { const box = $("ed-body"), ev = live(); if (!box || !ev) return; box.innerHTML = body(ev); if (msg && $("ed-msg")) $("ed-msg").textContent = msg; };

  function enter(ev, value) {
    const t = stats(ev).rows.find((r) => r.name === pick); if (!t) return "";
    const n = num(value);
    if (n < first(ev) || n >= first(ev) + t.count) return "لا كرسي بالرقم «" + value + "» في " + t.name + " (من " + first(ev) + " إلى " + (first(ev) + t.count - 1) + ")";
    return set(ev, t.name, n, true) ? "✓ سُجّل الكرسي " + n : "الكرسي " + n + " مسجَّل من قبل";
  }

  /* ===== التقرير الختامي ===== */
  function report(ev) {
    const got = App.eventReceipts && App.eventReceipts.summary ? App.eventReceipts.summary(ev) : null;   // كشف المستلمين أولى من أرقام الكراسي
    const st = got ? { rows: [], total: got.total, present: got.present, left: got.total - got.present } : stats(ev), pc = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "—");
    const out = [{ kind: "title", text: "التقرير الختامي — " + ev.title }];
    const info = [["تاريخ الحفل", ev.date], ["المكان", ev.place], ["مدة البرنامج", ev.hours], ["الكادر", ev.staff]].filter((x) => x[1]);
    if (info.length) out.push({ kind: "table", headers: ["البند", "البيان"], widths: [0.3, 0.7], align: ["center", "left"], rows: info });
    if (got) {
      out.push({ kind: "title", text: "الحضور واستلام الحقائب (من كشوف التوقيع)", sizePt: 13 });
      out.push({ kind: "table", headers: ["المسار", "الخريجون", "حضروا واستلموا", "لم يحضروا", "النسبة"], widths: [0.4, 0.15, 0.17, 0.15, 0.13], align: ["left", "center", "center", "center", "center"],
        rows: got.rows.map((r) => [r.name, String(r.count), String(r.present), String(r.count - r.present), pc(r.present, r.count)]).concat([["الإجمالي", String(got.total), String(got.present), String(got.total - got.present), pc(got.present, got.total)]]) });
    }
    if (st.rows.length) {
      out.push({ kind: "title", text: "الحضور واستلام الحقائب", sizePt: 13 });
      out.push({ kind: "table", headers: ["المسار", "الخريجون", "حضروا واستلموا", "لم يحضروا", "النسبة"], widths: [0.4, 0.15, 0.17, 0.15, 0.13], align: ["left", "center", "center", "center", "center"],
        rows: st.rows.map((r) => [r.name, String(r.count), String(r.present), String(r.absent.length), pc(r.present, r.count)]).concat([["الإجمالي", String(st.total), String(st.present), String(st.left), pc(st.present, st.total)]]) });
      const miss = st.rows.filter((r) => r.absent.length && r.present);
      if (miss.length) {
        out.push({ kind: "title", text: "أرقام الكراسي التي لم تُستلم حقائبها", sizePt: 13 });
        out.push({ kind: "table", headers: ["المسار", "أرقام الكراسي"], widths: [0.3, 0.7], align: ["left", "left"], rows: miss.map((r) => [r.name, ranges(r.absent)]) });
      }
      if (!st.present) out.push({ kind: "para", text: "لم يُسجَّل الحضور بأرقام الكراسي، فأعداد الحضور أعلاه غير معتمدة." });
    }
    [["before", "ما قبل الحفل"], ["program", "برنامج يوم الحفل"], ["after", "ما بعد الحفل"]].forEach(([k, title]) => {
      const rows = (ev[k] || []).filter((r) => String(r.title || "").trim());
      if (!rows.length) return;
      out.push({ kind: "title", text: title + " — نُفّذ " + rows.filter((r) => r.done).length + " من " + rows.length, sizePt: 13 });
      out.push({ kind: "table", headers: ["م", "البند", "الحالة"], widths: [0.08, 0.72, 0.2], align: ["center", "left", "center"], rows: rows.map((r, i) => [String(i + 1), r.title, r.done ? "نُفّذ" : "لم يُعلَّم منفَّذاً"]) });
    });
    if (String(ev.lessons || "").trim()) out.push({ kind: "title", text: "الملاحظات والدروس المستفادة", sizePt: 13 }, { kind: "para", text: ev.lessons });
    if (ev.signer) out.push({ kind: "signature", lines: ["منسق المشروع", ev.signer] });
    return out;
  }
  async function output(ev, kind) {
    const name = "التقرير الختامي - " + ev.title;
    if (kind === "print") return App.docRender.print(report(ev), name, false);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ }
    return App.docRender.exportWord(report(ev), App.docRender.cleanFileName(name));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-ed-chair],[data-ed-track],[data-ed]"), ev = live(); if (!b || !ev) return;
    if (b.dataset.ed) return output(ev, b.dataset.ed);
    if (b.dataset.edTrack != null) { pick = b.dataset.edTrack; return refresh(); }
    const n = Number(b.dataset.edChair), on = !b.classList.contains("on");
    set(ev, pick, n, on); refresh(on ? "✓ سُجّل الكرسي " + n : "أُلغي تسجيل الكرسي " + n);
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "ed-form") return;
    e.preventDefault();
    const ev = live(); if (!ev) return;
    const msg = enter(ev, $("ed-n").value); refresh(msg);
    const i = $("ed-n"); if (i) i.focus();
  });
  document.addEventListener("change", (e) => { const ev = e.target.id === "ed-lessons" ? live() : null; if (ev) { ev.lessons = e.target.value; App.store.save(); } });

  App.eventDay = { card, stats, set, report, ranges, enter, _pick: (t) => { pick = t; } };
})(window.App = window.App || {});
