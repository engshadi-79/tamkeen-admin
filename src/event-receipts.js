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
    let mk = m;
    if (mk) { mk.on = !!on; mk.at = at; } else if (on) { mk = { id, ev: e.id, cert, on: true, at, createdAt: at }; l.push(mk); } else return;
    deliver(mk, !!on);
  }
  /* من استلم حقيبته تُسجَّل شهادته «سُلّمت» في «شهادات المركز». وعند إلغاء الاستلام يُلغى التسليم فقط إن كنّا نحن من سجّله */
  function deliver(mk, on) {
    const s = App.store.get(), c = s.certCache; if (!c) return;
    const d = Object.assign({}, c.delivered);
    if (on && !d[mk.cert]) { d[mk.cert] = App.ui.todayISO(); mk.cd = true; }
    else if (!on && mk.cd) { delete d[mk.cert]; mk.cd = false; }
    else return;
    s.certCache = Object.assign({}, c, { delivered: d });
  }

  /* صفوف قُرئت ← المستلمون المؤكَّدون، والمشكوك فيهم للمراجعة، ومن لم يُعرف */
  function apply(e, rows) {
    const list = grads(), signed = rows.filter((r) => r.signed === true);
    const res = App.ccUtil.matchNames(list.map((g) => ({ name: bare(g.student) })), signed.map((r) => ({ name: r.name })));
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

  /* صفحات ملف PDF كملفات من صفحة واحدة (بمكتبة pdf-lib المحلية) */
  async function pdfPages(file) {
    if (!window.PDFLib) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/pdf-lib.min.js"; s.onload = res; s.onerror = () => rej(new Error("تعذّر تحميل قارئ PDF")); document.head.appendChild(s); });
    const P = window.PDFLib, src = await P.PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true }), out = [];
    if (src.getPageCount() > 60) throw new Error("الملف " + src.getPageCount() + " صفحة: قسّمه إلى ملفات لا تزيد عن 60 صفحة.");
    for (let i = 0; i < src.getPageCount(); i++) {
      const one = await P.PDFDocument.create(); (await one.copyPages(src, [i])).forEach((p) => one.addPage(p));
      out.push({ name: file.name + " — ص" + (i + 1), mime: "application/pdf", data: await one.saveAsBase64() });
    }
    return out;
  }

  async function readFiles(files) {
    const e = ev(); if (!e || st.busy || !files.length) return;
    st.busy = true; st.msg = "تجهيز الصور…"; paint();
    try {
      const images = [];
      for (const f of files) {
        if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") images.push(...await pdfPages(f));
        else images.push(await App.centerSign.prepare(f));
      }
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

  /* ===== من لم يستلم: Excel بأرقام الجوال (من كشف الطلبة، بمطابقة الاسم) ورسالة جاهزة ===== */
  const missing = (e) => { const got = receivedSet(e); return grads().filter((g) => !got.has(g.no)); };
  /* اسم الخريج في الشهادة ملصوق برقم هويته: المطابقة مع كشف الطلبة بالرقم أولاً ثم بالاسم دونه */
  const bare = (s) => String(s || "").replace(/[\u200E\u200F]/g, "").replace(/\d{6,}/g, "").replace(/\s+/g, " ").trim();
  function phones() {
    const by = new Map(), ids = new Map();
    (App.store.get().roster || []).forEach((r) => { const v = r.values || r, k = App.ccUtil.arKey(v["اسم_الطالب"]), p = String(v["الجوال_1"] || "").trim(), id = String(v["رقم_الهوية"] || "").replace(/\D/g, ""); if (!p) return; if (k && !by.has(k)) by.set(k, p); if (id && !ids.has(id)) ids.set(id, p); });
    return (name) => ids.get((String(name).match(/\d{9}/) || [""])[0]) || by.get(App.ccUtil.arKey(bare(name))) || "";
  }
  const MSG = (e) => "السلام عليكم ورحمة الله،\nلم يُسجَّل استلامك الحقيبة التدريبية في «" + e.title + "».\nيرجى مراجعة مركز مسارات التمكين لاستلامها، ومعك إثبات الهوية.";
  const followRows = (e) => { const ph = phones(); return missing(e).map((g) => [g.student, ph(g.student), g.track, g.no]); };
  async function followXlsx(e) {
    const rows = followRows(e); if (!rows.length) return App.ui.toast("لا أحد متغيّب");
    if (!window.ExcelJS) return App.ui.toast("تعذّر تحميل مكتبة Excel");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("لم يستلموا", { views: [{ rightToLeft: true }] });
    ws.addRow(["الاسم", "رقم الجوال", "المسار", "رقم الشهادة"]).font = { bold: true };
    rows.forEach((r) => ws.addRow(r)); ws.columns.forEach((c, i) => { c.width = [34, 16, 40, 30][i]; if (i === 1) c.numFmt = "@"; });
    const none = rows.filter((r) => !r[1]).length;
    App.ui.download("لم يستلموا الحقائب " + App.ui.todayISO() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    App.ui.toast("في الملف " + rows.length + (none ? "، منهم " + none + " بلا رقم" : ""));
  }
  /* ===== محضر مطابقة الحقائب ===== */
  const num = (v) => { const t = String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, ""); return t === "" ? null : Number(t); };
  function bagsReport(e) {
    const got = receivedSet(e), list = grads(), given = list.filter((g) => got.has(g.no)).length, bought = num(e.bagsBought), counted = num(e.bagsCounted);
    const left = bought == null ? null : bought - given, diff = left == null || counted == null ? null : counted - left, s = (v) => (v == null ? "—" : String(v));
    const tracks = [...new Set(list.map((g) => g.track))];
    const out = [{ kind: "title", text: "محضر مطابقة الحقائب التدريبية — " + e.title },
      { kind: "table", headers: ["البند", "العدد"], widths: [0.7, 0.3], align: ["left", "center"], rows: [["الحقائب المشتراة للحفل", s(bought)], ["المسلَّمة للخريجين (من كشف المستلمين)", String(given)], ["المتبقي المفترض (المشتراة − المسلَّمة)", s(left)], ["المتبقي المعدود فعلياً في المخزن", s(counted)], ["الفرق (المعدود − المفترض)", diff == null ? "—" : diff === 0 ? "لا فرق" : (diff > 0 ? "زيادة " : "عجز ") + Math.abs(diff)]] },
      { kind: "title", text: "المسلَّم لكل مسار", sizePt: 13 },
      { kind: "table", headers: ["المسار", "الخريجون", "المسلَّمة"], widths: [0.6, 0.2, 0.2], align: ["left", "center", "center"], rows: tracks.map((t) => { const l = list.filter((g) => g.track === t); return [t, String(l.length), String(l.filter((g) => got.has(g.no)).length)]; }) },
      { kind: "table", headers: ["لجنة المطابقة", "الاسم", "التوقيع"], widths: [0.3, 0.4, 0.3], align: ["center", "center", "center"], rowHeightTw: 600, rows: [["أمين المخزن", "", ""], ["عضو لجنة التسليم", "", ""], ["منسق المشروع", e.signer || "", ""]] }];
    return out;
  }
  async function bags(kind) {
    const e = ev(); if (!e) return;
    if (num(e.bagsBought) == null) return App.ui.toast("اكتب عدد الحقائب المشتراة أولاً");
    const name = "محضر مطابقة الحقائب - " + e.title;
    if (kind === "print") return App.docRender.print(bagsReport(e), name, false);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (x) { /* */ }
    return App.docRender.exportWord(bagsReport(e), App.docRender.cleanFileName(name));
  }
  const after = (e) => '<details class="er-after"><summary><b>من لم يستلم</b> ومحضر مطابقة الحقائب</summary>'
    + '<div class="btn-row"><button type="button" class="btn secondary" data-er="follow">⬇️ Excel من لم يستلم (بالجوال)</button><button type="button" class="btn secondary" data-er="copy">📋 انسخ رسالة التذكير</button></div>'
    + '<label class="field"><span>رسالة التذكير</span><textarea rows="3" id="er-note">' + esc(e.remindText || MSG(e)) + "</textarea></label>"
    + '<div class="btn-row"><label class="field" style="min-width:0"><span>الحقائب المشتراة</span><input type="text" inputmode="numeric" data-er-f="bagsBought" value="' + esc(e.bagsBought) + '"></label><label class="field" style="min-width:0"><span>المتبقي المعدود</span><input type="text" inputmode="numeric" data-er-f="bagsCounted" value="' + esc(e.bagsCounted) + '"></label>'
    + '<button type="button" class="btn secondary" data-er="bags-word">محضر المطابقة Word</button><button type="button" class="btn secondary" data-er="bags-print">طباعة</button></div></details>';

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
      + '<div class="btn-row"><label class="btn">📷 ارفع كشوف التوقيع (صور أو PDF)<input type="file" id="er-files" accept="image/*,.pdf,application/pdf" multiple hidden' + (st.busy ? " disabled" : "") + "></label>"
      + '<button type="button" class="btn secondary" data-er="word">⬇️ الكشف Word</button><button type="button" class="btn secondary" data-er="print">🖨️ طباعة / PDF</button></div>'
      + '<p class="cc-note">صور JPG أو PNG (ورقة في كل صورة) أو ملف PDF ممسوح، بوضوح. تُرسل إلى مزوّد الذكاء بمفتاحك للقراءة فقط ولا تُحفظ. يُعلَّم من في خانته توقيع، وما تعلّمه بيدك يبقى.</p>'
      + '<p class="cc-note" id="er-msg" role="status">' + esc(st.msg) + "</p>"
      + (st.doubts.length ? '<div class="er-doubts"><b>تحتاج تأكيدك</b>' + st.doubts.map((d, i) => '<div><span>قُرئ «' + esc(d.read) + "» ← أقرب خريج: <b>" + esc(d.name) + "</b> (" + esc(d.track) + ')</span> <button type="button" class="btn secondary small" data-er="yes" data-i="' + i + '">نعم هو</button> <button type="button" class="btn secondary small" data-er="no" data-i="' + i + '">لا</button></div>').join("") + "</div>" : "")
      + (st.unknown.length ? '<details class="er-unknown"><summary>أسماء موقّعة لم أعرف صاحبها (' + st.unknown.length + ")</summary><ul>" + st.unknown.map((u) => "<li>" + esc(u.read) + " <small>" + esc(u.file) + "</small></li>").join("") + "</ul><p class=\"cc-note\">علّمها من القائمة أدناه بالبحث عن الاسم.</p></details>" : "")
      + after(e)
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
    if (act === "follow") return followXlsx(e);
    if (act === "copy") { const t = $("er-note"); return navigator.clipboard.writeText(t ? t.value : MSG(e)).then(() => App.ui.toast("نُسخت الرسالة"), () => App.ui.toast("تعذّر النسخ: حدّد النص وانسخه")); }
    if (act === "bags-word" || act === "bags-print") return bags(act === "bags-print" ? "print" : "word");
    const d = st.doubts[+b.dataset.i]; if (!d) return;
    if (act === "yes") { set(e, d.cert, true); App.store.save(); }
    else st.unknown.push({ read: d.read, file: d.file });
    st.doubts.splice(+b.dataset.i, 1); paint();
  });
  document.addEventListener("change", (x) => {
    const t = x.target, e = ev(); if (!e) return;
    if (t.id === "er-note") { e.remindText = t.value; App.store.save(); return; }
    if (t.dataset && t.dataset.erF) { e[t.dataset.erF] = t.value; App.store.save(); return; }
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

  const summary = (e) => {
    const got = receivedSet(e); if (!got.size) return null;
    const list = grads(), tracks = [...new Set(list.map((g) => g.track))];
    const rows = tracks.map((t) => { const l = list.filter((g) => g.track === t), n = l.filter((g) => got.has(g.no)).length; return { name: t, count: l.length, present: n }; });
    return { rows, total: list.length, present: rows.reduce((a, r) => a + r.present, 0) };
  };
  App.eventReceipts = { card, apply, report, set, grads, summary, followRows, bagsReport, _pdfPages: pdfPages, _read: readFiles, _state: st };
})(window.App = window.App || {});
