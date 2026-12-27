/* كشف المستلمين: تُرفع صور كشوف التوقيع الورقية فتُقرأ (مزوّد الذكاء المضبوط، كأداة «مطابقة أوراق التوقيع») ويُطابَق من وقّع
   مع الخريجين المحفوظين في قائمة الشهادات (شهادة لكل طالب)، ثم تراجع بيدك وتطبع الكشف. لا قراءة من نظام المركز.
   المحفوظ لكل مستلم: { الحفل، رقم الشهادة } فقط في eventMarks؛ الأسماء تبقى في قائمة الشهادات المقصورة على المديرين. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const st = { evId: "", q: "", busy: false, msg: "", doubts: [], unknown: [] };

  const ev = () => ((App.store.get().celebrations || []).find((e) => e.id === st.evId)) || null;
  const marks = () => { const s = App.store.get(); return (s.eventMarks = Array.isArray(s.eventMarks) ? s.eventMarks : []); };
  /* الخريجون: شهادة سارية لكل طالب */
  function grads() {
    const c = App.store.get().certCache, rows = ((c && c.rows) || []).filter((r) => !r.status || /سار/.test(r.status));
    const one = App.certificates && App.certificates._one ? App.certificates._one(rows) : rows;
    return one.slice().sort((a, b) => String(a.track).localeCompare(String(b.track), "ar") || String(a.student).localeCompare(String(b.student), "ar"));
  }
  const receivedSet = (e) => new Set(marks().filter((m) => m.ev === e.id && m.cert && m.on).map((m) => m.cert));
  function set(e, cert, on) {
    const id = e.id + "|cert|" + cert, l = marks(), m = l.find((x) => x.id === id), at = new Date().toISOString();
    if (m) { m.on = !!on; m.at = at; } else if (on) l.push({ id, ev: e.id, cert, on: true, at, createdAt: at }); else return;
  }

  /* صفوف قُرئت ← المستلمون المؤكَّدون، والمشكوك فيهم للمراجعة، ومن لم يُعرف */
  function apply(e, rows) {
    const list = grads(), signed = rows.filter((r) => r.signed === true);
    const res = App.ccUtil.matchNames(list.map((g) => ({ name: g.student })), signed.map((r) => ({ name: r.name })));
    st.doubts = []; st.unknown = [];
    let sure = 0;
    res.pairs.forEach((p) => {
      const g = list[p.reg];
      if (p.sure) { set(e, g.no, true); sure++; } else st.doubts.push({ cert: g.no, name: g.student, track: g.track, read: signed[p.found].name, file: signed[p.found].file });
    });
    res.unmatchedFound.forEach((i) => st.unknown.push({ read: signed[i].name, file: signed[i].file }));
    App.store.save();
    return { read: rows.length, signed: signed.length, sure, doubts: st.doubts.length, unknown: st.unknown.length };
  }

  async function readFiles(files) {
    const e = ev(); if (!e || st.busy || !files.length) return;
    st.busy = true; st.msg = "تجهيز الصور…"; paint();
    try {
      const images = [];
      for (const f of files) images.push(await App.centerSign.prepare(f));
      const out = await App.centerSign.readSheets(images, { batch: 1, onProgress: (d, n) => { st.msg = "قراءة الصور: " + d + " من " + n + "…"; const el = $("er-msg"); if (el) el.textContent = st.msg; } });
      const s = apply(e, out.rows);
      st.msg = "قُرئ " + s.read + " اسماً، منها " + s.signed + " موقّعاً: عُلِّم " + s.sure + " مستلماً"
        + (s.doubts ? "، و" + s.doubts + " تحتاج تأكيدك" : "") + (s.unknown ? "، و" + s.unknown + " لم أعرف صاحبها" : "")
        + (out.failed.length ? ". تعذّرت قراءة: " + out.failed.map((x) => x.name).join("، ") + (out.quota ? " (حد الاستخدام اليومي)" : "") : "") + ".";
    } catch (x) { st.msg = x && x.message === "NO_KEY" ? "أضف مفتاح Gemini أو Claude من «الإعدادات» ثم أعد الرفع." : "تعذّرت القراءة: " + (x.message || x); }
    finally { st.busy = false; paint(); }
  }

  /* ===== الكشف للطباعة وWord ===== */
  function report(e) {
    const got = receivedSet(e), list = grads(), tracks = [...new Set(list.map((g) => g.track))];
    const out = [{ kind: "title", text: "كشف الحاضرين المستلمين للحقائب — " + e.title }];
    out.push({ kind: "table", headers: ["المسار", "الخريجون", "استلموا", "لم يستلموا"], widths: [0.46, 0.18, 0.18, 0.18], align: ["left", "center", "center", "center"],
      rows: tracks.map((t) => { const l = list.filter((g) => g.track === t), n = l.filter((g) => got.has(g.no)).length; return [t, String(l.length), String(n), String(l.length - n)]; })
        .concat([["الإجمالي", String(list.length), String(list.filter((g) => got.has(g.no)).length), String(list.filter((g) => !got.has(g.no)).length)]]) });
    const table = (rows) => ({ kind: "table", headers: ["م", "الاسم", "رقم الشهادة"], widths: [0.08, 0.57, 0.35], align: ["center", "left", "center"], rows: rows.map((g, i) => [String(i + 1), g.student, g.no]) });
    [[true, "المستلمون"], [false, "لم يُسجَّل استلامهم"]].forEach(([has, label]) => tracks.forEach((t) => {
      const l = list.filter((g) => g.track === t && got.has(g.no) === has);
      if (l.length) out.push({ kind: "pagebreak" }, { kind: "title", text: label + " — " + t, sizePt: 13 }, table(l));
    }));
    if (e.signer) out.push({ kind: "signature", lines: ["منسق المشروع", e.signer] });
    return out;
  }
  async function output(kind) {
    const e = ev(); if (!e) return;
    if (!receivedSet(e).size && !window.confirm("لم يُعلَّم أي مستلم بعد. تطبع الكشف هكذا؟")) return;
    const name = "كشف المستلمين - " + e.title;
    if (kind === "print") return App.docRender.print(report(e), name, false);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (x) { /* يُحمَّل عند الحاجة */ }
    return App.docRender.exportWord(report(e), App.docRender.cleanFileName(name));
  }

  function listHtml(e) {
    const got = receivedSet(e), q = String(st.q || "").trim(), key = App.ccUtil.arKey;
    const list = grads().filter((g) => !q || key(g.student + " " + g.track).includes(key(q)));
    const tracks = [...new Set(list.map((g) => g.track))];
    return tracks.map((t) => {
      const l = list.filter((g) => g.track === t), n = l.filter((g) => got.has(g.no)).length;
      return '<details class="er-track"' + (q ? " open" : "") + "><summary><b>" + esc(t) + "</b> — استلم " + n + " من " + l.length + '</summary><div class="er-names">'
        + l.map((g) => '<label class="cc-chk"><input type="checkbox" data-er-cert="' + esc(g.no) + '"' + (got.has(g.no) ? " checked" : "") + "> <span>" + esc(g.student) + "</span></label>").join("") + "</div></details>";
    }).join("");
  }
  function body(e) {
    const all = grads();
    if (!all.length) return '<p class="cc-note">لا قائمة خريجين محفوظة. افتح «شهادات المركز» واجلب الشهادات مرة، ثم عُد.</p>';
    const got = receivedSet(e), n = all.filter((g) => got.has(g.no)).length;
    return '<p class="ed-total"><b>' + App.ui.fmt(n) + "</b> استلموا من " + App.ui.fmt(all.length) + " خريجاً</p>"
      + '<div class="btn-row"><label class="btn">📷 ارفع صور كشوف التوقيع<input type="file" id="er-files" accept="image/*" multiple hidden' + (st.busy ? " disabled" : "") + "></label>"
      + '<button type="button" class="btn secondary" data-er="word">⬇️ الكشف Word</button><button type="button" class="btn secondary" data-er="print">🖨️ طباعة / PDF</button></div>'
      + '<p class="cc-note">صور JPG أو PNG، ورقة في كل صورة وواضحة. تُرسل إلى مزوّد الذكاء بمفتاحك للقراءة فقط ولا تُحفظ. يُعلَّم من في خانته توقيع، وما تعلّمه بيدك يبقى.</p>'
      + '<p class="cc-note" id="er-msg" role="status">' + esc(st.msg) + "</p>"
      + (st.doubts.length ? '<div class="er-doubts"><b>تحتاج تأكيدك</b>' + st.doubts.map((d, i) => '<div><span>قُرئ «' + esc(d.read) + "» ← أقرب خريج: <b>" + esc(d.name) + "</b> (" + esc(d.track) + ')</span> <button type="button" class="btn secondary small" data-er="yes" data-i="' + i + '">نعم هو</button> <button type="button" class="btn secondary small" data-er="no" data-i="' + i + '">لا</button></div>').join("") + "</div>" : "")
      + (st.unknown.length ? '<details class="er-unknown"><summary>أسماء موقّعة لم أعرف صاحبها (' + st.unknown.length + ")</summary><ul>" + st.unknown.map((u) => "<li>" + esc(u.read) + " <small>" + esc(u.file) + "</small></li>").join("") + "</ul><p class=\"cc-note\">علّمها من القائمة أدناه بالبحث عن الاسم.</p></details>" : "")
      + '<input type="search" id="er-q" placeholder="ابحث بالاسم أو المسار" value="' + esc(st.q) + '"><div id="er-list">' + listHtml(e) + "</div>";
  }
  const paint = () => { const box = $("er-body"), e = ev(); if (box && e) box.innerHTML = body(e); };
  function card(e) {
    if (e.id !== st.evId) Object.assign(st, { evId: e.id, q: "", msg: "", doubts: [], unknown: [] });
    return '<div class="card er-card"><h3>كشف المستلمين — من كشوف التوقيع</h3><div id="er-body">' + body(e) + "</div></div>";
  }

  document.addEventListener("click", (x) => {
    const b = x.target.closest && x.target.closest("[data-er]"), e = ev(); if (!b || !e) return;
    const act = b.dataset.er;
    if (act === "word" || act === "print") return output(act);
    const d = st.doubts[+b.dataset.i]; if (!d) return;
    if (act === "yes") { set(e, d.cert, true); App.store.save(); }
    else st.unknown.push({ read: d.read, file: d.file });
    st.doubts.splice(+b.dataset.i, 1); paint();
  });
  document.addEventListener("change", (x) => {
    const t = x.target, e = ev(); if (!e) return;
    if (t.id === "er-files") { const f = [...t.files]; t.value = ""; return readFiles(f); }
    if (t.dataset && t.dataset.erCert != null) {
      set(e, t.dataset.erCert, t.checked); App.store.save();
      const tr = t.closest("details"), head = tr && tr.querySelector("summary"), boxes = tr ? [...tr.querySelectorAll("input")] : [];
      if (head) head.innerHTML = head.innerHTML.replace(/استلم \d+ من/, "استلم " + boxes.filter((c) => c.checked).length + " من");
      const got = receivedSet(e), tot = document.querySelector("#er-body .ed-total b"); if (tot) tot.textContent = App.ui.fmt(grads().filter((g) => got.has(g.no)).length);
    }
  });
  document.addEventListener("input", (x) => {
    if (x.target.id !== "er-q") return;
    st.q = x.target.value; const box = $("er-list"), e = ev(); if (box && e) box.innerHTML = listHtml(e);
  });

  App.eventReceipts = { card, apply, report, set, grads, _read: readFiles, _state: st };
})(window.App = window.App || {});
