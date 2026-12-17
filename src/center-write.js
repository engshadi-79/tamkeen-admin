/* الكتابة في نظام المركز وسجل الإلغاءات وعرض قياس الأثر — جزء من «أوامر نظام المركز» (center-cmd.js)، فُصل في ملف مستقل.
   يأخذ من الملف الأصلي ما يحتاجه (c)، ويصل إلى بقية الأجزاء عبر (link). */
(function (App) {
  App.centerParts = App.centerParts || {};
  App.centerParts.write = function (c0, link) {
  const { ui, esc, clean, lsGet, lsSet, fmtSheet, state, STAGES, trackOpts, pctOf, lowCell, selOf, dataTable, idbDo, lhDate, gap, impHasCol, 
    impTables, impOptions, impFiltered, IMP_PAGES, IMP_PATH, impParams, attFlagged, attNear, attHeads, attTracksList, attTF, 
    attInTrack, attTable, attGroups, attDayHeads, attDayTable, render, refreshStatus, runCommands } = c0;
  const agentHas = (...a) => link.agentHas(...a);

  /* ===== إلغاء طلبات طلاب محددين من جدول الحضور («ملغي») ثم إخراجهم من مجموعاتهم — كتابة بعد معاينة وموافقة ===== */
  function attCancelBar() {
    const n = selOf("att-0").size;
    const trs = attTracksList(), all = ((state.att.out && state.att.out.students) || []);
    const trackSel = trs.length > 1 ? `<label class="cc-field cc-att-track"><span>المسار</span><select data-att-track="1"><option value="">كل المسارات (${ui.fmt(all.length)})</option>${trs.map((t) => `<option value="${esc(t)}" ${state.att.trackFilter === t ? "selected" : ""}>${esc(t)} (${ui.fmt(all.filter((e) => e.track === t).length)})</option>`).join("")}</select></label>` : "";
    return `${trackSel}<div class="cc-cancelbar"><div class="cc-row"><span class="cc-note"><b data-selcount="att-0">${ui.fmt(n)}</b> محدداً</span>
        <button type="button" class="cc-link" data-cc="att-sel-flag">حدّد المنذَرين</button><button type="button" class="cc-link" data-cc="att-sel-none">إلغاء التحديد</button>
        <button type="button" class="btn danger small" data-cc="att-cancel" data-selbtn="att-0" ${n && !state.busy ? "" : "disabled"}>اجعل طلباتهم «ملغي» ثم أخرجهم من مجموعاتهم</button></div>
      <p class="cc-note">⚠ كتابة في نظام المركز: تظهر أولاً معاينة بالأسماء وحالة طلب كل منهم، ولا يُكتب شيء قبل موافقتك. لكل طالب: يُغيَّر طلبه إلى «ملغي» ويُتحقَّق، ثم يُخرج من مجموعته إن بقي فيها. ${agentHas(9) ? "" : "<b>يحتاج إضافة «وكيل تمكين» 1.5.9.</b>"}</p></div>`;
  }
  const CANCEL_APP = { cancelled: "✓ أُلغي", already: "كان ملغي أصلاً", failed: "✗ تعذّر", invalid: "✗ لم يُنفَّذ", skipped: "لم يُنفَّذ" };
  const CANCEL_GRP = { removed: "✓ أُخرج", none: "ليس في مجموعة", failed: "✗ ما زال فيها", "": "—" };
  function attCancelResult() {
    const o = state.att.cancelOut; if (!o || !o.rows) return "";
    const ok = o.rows.filter((x) => (x.app === "cancelled" || x.app === "already") && x.group !== "failed").length;
    return `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>نتيجة الإلغاء في نظام المركز</h4><span class="cc-badge${ok < o.rows.length ? " bad" : ""}">${ui.fmt(ok)} من ${ui.fmt(o.rows.length)}</span></div></header>
      ${dataTable("att-cancel", ["الطالب", "الرقم", "الطلب", "المجموعة", "ملاحظة"], o.rows.map((x) => [x.name, x.stu, CANCEL_APP[x.app] || x.app, CANCEL_GRP[x.group] || x.group, x.message || (x.was ? "كانت حالته «" + x.was + "»" : "")]))}
      <p class="cc-note">أعد تحميل الحضور لاحقاً لترى أثر الإلغاء. للتراجع: غيّر حالة الطلب من صفحة الطلب في النظام (الحالة السابقة في عمود الملاحظة).</p></article>`;
  }
  async function attCancelRun() {
    const set = selOf("att-0"); if (!set.size) return;
    if (!agentHas(9)) { state.resultError = "إلغاء الطلبات يحتاج إضافة «وكيل تمكين» بالإصدار 1.5.9 فأحدث: حدّثها من تنبيه التحديث ثم أعد المحاولة."; return render(); }
    const studs = (state.att.out && state.att.out.students) || [];
    const items = [...set].map((stu) => { const e = studs.find((x) => x.stu === stu) || {}; return { stu, name: e.name || "", track: e.track || "" }; });
    state.busy = true; state.resultError = ""; state.progress = ""; state.att.cancelOut = null; render(); refreshStatus();
    try {
      const res = await runCommands([{ type: "cancel", label: "إلغاء طلبات وإخراج من المجموعات", items, status: "cancelled", removeFromGroup: true }], { noCache: true, noGroup: true });
      const r0 = res[0]; if (!r0 || r0.error) throw new Error((r0 && r0.error) || "لم تصل نتيجة الإلغاء.");
      state.att.cancelOut = r0;
      await logAdd(r0.rows, studs);
      r0.rows.filter((x) => x.app === "cancelled" || x.app === "already").forEach((x) => set.delete(x.stu));
      ui.toast("انتهى: " + ui.fmt(r0.rows.filter((x) => x.app === "cancelled").length) + " أُلغي، " + ui.fmt(r0.rows.filter((x) => x.group === "removed").length) + " أُخرج من مجموعته");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  /* ===== سجل الإلغاءات وتاريخ قراءات الحضور: على هذا الجهاز فقط (IndexedDB) =====
     السجل لا يُحذف بـ«مسح بيانات هذه الشاشة» (هو أثر ما كُتب في النظام)، ويُمسح من زرّه. الخمول يُخفيه ولا يحذفه. */
  const LOG_K = "cancelLog", HIST_K = "attHist", HIST_MAX = 12;
  const APP_CODE = { "مقدم": "submitted", "قيد المراجعة": "under_review", "مقبول": "accepted", "مرفوض": "rejected", "ملغي": "cancelled" };
  const kvGet = (k) => idbDo("readonly", (st) => st.get(k)).catch(() => null);
  const kvPut = (k, v) => idbDo("readwrite", (st) => st.put(v, k)).catch(() => {});
  async function extLoad() {
    const [lg, hs] = await Promise.all([kvGet(LOG_K), kvGet(HIST_K)]);
    state.cancelLog = Array.isArray(lg) ? lg : []; state.attHist = Array.isArray(hs) ? hs : [];
  }
  const logSave = () => kvPut(LOG_K, state.cancelLog || []);
  const histSave = () => kvPut(HIST_K, state.attHist || []);
  const dtText = (v) => { const d = new Date(v); return isNaN(d) ? "" : d.toLocaleString("ar", { dateStyle: "short", timeStyle: "short" }); };
  const logUndoable = (x) => !x.undone && (x.op && x.op !== "cancel" ? !!x.undoItem : x.app === "cancelled" && !!x.wasCode && x.wasCode !== "cancelled");
  const OP_L = { stustatus: "حالة الطالب", move: "نقل", appstatus: "حالة الطلب", edit: "تعديل بيانات" };
  async function logAddW(op, rows) {
    if (!state.cancelLog) await extLoad();
    const now = new Date().toISOString(), studs = (state.att.out && state.att.out.students) || [];
    rows.filter((x) => x.res === "done").forEach((x) => {
      const e = studs.find((s2) => s2.stu === x.stu) || {};
      state.cancelLog.unshift({ id: op + ":" + x.stu + "@" + now, at: now, op, name: x.name || e.name || "", stu: x.stu, track: e.track || "", group: e.group || "", was: x.from || "", now: x.to || "", app: "", grp: "", undoItem: x.undo || null, undone: null });
    });
    await logSave();
  }
  async function logAdd(rows, studs) {
    if (!state.cancelLog) await extLoad();
    const now = new Date().toISOString();
    rows.filter((x) => x.app === "cancelled" || x.group === "removed").forEach((x) => {
      const e = studs.find((s) => s.stu === x.stu) || {};
      state.cancelLog.unshift({ id: x.stu + "@" + now, at: now, name: x.name || e.name || "", stu: x.stu, track: e.track || "", group: e.group || "", was: x.was || "", wasCode: x.wasCode || APP_CODE[x.was] || "", app: x.app, grp: x.group || "", undone: null });
    });
    await logSave();
  }
  async function logUndoRun() {
    const set = selOf("att-log"); if (!set.size) return;
    if (!agentHas(10)) { state.resultError = "التراجع عن الإلغاء يحتاج إضافة «وكيل تمكين» بالإصدار 1.5.10 فأحدث: حدّثها من تنبيه التحديث ثم أعد المحاولة."; return render(); }
    const L = state.cancelLog || [];
    const ents = [...set].map((stu) => L.find((x) => x.stu === stu && logUndoable(x))).filter(Boolean);
    if (!ents.length) { ui.toast("لا شيء قابل للتراجع في المحدد"); return; }
    const canc = ents.filter((x) => !x.op || x.op === "cancel"), other = ents.filter((x) => x.op && x.op !== "cancel");
    if (other.length && !agentWrite()) { state.resultError = "التراجع عن هذه الأوامر يحتاج إضافة «وكيل تمكين» بالإصدار 1.6.0 فأحدث: حدّثها من تنبيه التحديث ثم أعد المحاولة."; return render(); }
    state.busy = true; state.resultError = ""; state.progress = ""; state.att.undoOut = null; render(); refreshStatus();
    try {
      const now = new Date().toISOString(); let ok = 0; const rowsAll = [];
      if (canc.length) {
        const res = await runCommands([{ type: "cancel", label: "تراجع عن الإلغاء", undo: true, items: canc.map((x) => ({ stu: x.stu, name: x.name, track: x.track, status: x.wasCode })), status: "", removeFromGroup: false }], { noCache: true, noGroup: true });
        const r0 = res[0]; if (!r0 || r0.error) throw new Error((r0 && r0.error) || "لم تصل نتيجة التراجع.");
        rowsAll.push(...r0.rows);
        r0.rows.forEach((row) => { const e = canc.find((x) => x.stu === row.stu); if (e && (row.app === "cancelled" || row.app === "already")) { e.undone = { at: now, to: row.to || e.was }; set.delete(e.stu); ok++; } });
      }
      for (const op of [...new Set(other.map((x) => x.op))]) {
        const grp = other.filter((x) => x.op === op);
        const res = await runCommands([{ type: op, label: "تراجع: " + (OP_L[op] || op), undo: true, items: grp.map((x) => x.undoItem) }], { noCache: true, noGroup: true });
        const r0 = res[0]; if (!r0 || r0.error) throw new Error((r0 && r0.error) || "لم تصل نتيجة التراجع.");
        rowsAll.push(...r0.rows.map((x) => Object.assign({}, x, { app: x.res === "done" || x.res === "same" ? "cancelled" : x.res })));
        r0.rows.forEach((row) => { const e = grp.find((x) => x.stu === row.stu || (x.undoItem && (x.undoItem.stu === row.stu || String(x.undoItem.app) === row.stu))); if (e && (row.res === "done" || row.res === "same")) { e.undone = { at: now, to: e.was }; set.delete(e.stu); ok++; } });
      }
      state.att.undoOut = { rows: rowsAll };
      await logSave();
      ui.toast("أُعيد " + ui.fmt(ok) + " من " + ui.fmt(ents.length) + " إلى ما كان عليه");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  function attLogCard() {
    if (state.mode !== "attend" && state.mode !== "write") return "";
    const L = state.cancelLog;
    if (L == null) return state.snapPaused ? `<p class="cc-note">🗂 سجل الإلغاءات مخفي بعد الخمول. <button type="button" class="cc-link" data-cc="log-show">أظهره</button></p>` : "";
    if (!L.length) return "";
    const n = selOf("att-log").size, live = L.filter((x) => !x.undone).length, u = state.att.undoOut;
    const bad = u && u.rows ? u.rows.filter((x) => x.app !== "cancelled" && x.app !== "already") : [];
    const ACT = (x) => x.op && x.op !== "cancel" ? (OP_L[x.op] || x.op) + ": " + (x.was ? x.was + " ← " : "") + x.now : [x.app === "cancelled" ? "أُلغي" : x.app === "already" ? "كان ملغي" : "", x.grp === "removed" ? "أُخرج من مجموعته" : ""].filter(Boolean).join(" · ");
    const rows = L.map((x) => [dtText(x.at), x.name, x.stu, x.track, x.group, x.was || "—", ACT(x), x.undone ? "↩ أُعيد" + (x.undone.to ? " إلى «" + x.undone.to + "»" : "") + " " + dtText(x.undone.at) : logUndoable(x) ? "" : "لا يُتراجع عنه هنا"]);
    return `<article class="cc-res cc-log"><header class="cc-res-h"><div class="cc-res-t"><h4>🗂 سجل ما نُفّذ في النظام (على هذا الجهاز)</h4><span class="cc-badge">${ui.fmt(live)} قائماً${L.length > live ? " · " + ui.fmt(L.length - live) + " تُراجع عنه" : ""}</span></div>
        <div class="cc-act"><button type="button" class="btn secondary small" data-cc="log-word">تقرير Word</button><button type="button" class="btn secondary small" data-cc="log-print">طباعة / PDF</button><button type="button" class="btn secondary small" data-cc="log-xlsx">Excel</button></div></header>
      ${bad.length ? `<p class="cc-alert warn">تعذّر التراجع عن: ${esc(bad.map((x) => x.name + (x.message ? " (" + x.message + ")" : "")).join("، "))}</p>` : ""}
      <div class="cc-cancelbar cc-undobar"><div class="cc-row"><span class="cc-note"><b data-selcount="att-log">${ui.fmt(n)}</b> محدداً</span><button type="button" class="cc-link" data-cc="log-sel-none">إلغاء التحديد</button>
        <button type="button" class="btn danger small" data-cc="log-undo" data-selbtn="att-log" ${n && !state.busy ? "" : "disabled"}>تراجع: أعدهم إلى ما كانوا عليه</button><button type="button" class="cc-link" data-cc="log-clear">مسح السجل</button></div>
        <p class="cc-note">⚠ التراجع كتابة في نظام المركز: معاينة أولاً ولا يُكتب شيء قبل موافقتك. للإلغاء يُعيد حالة الطلب وحدها (الإعادة إلى المجموعة من صفحة المجموعات في النظام)، وللأوامر الأخرى يُعيد القيمة السابقة نفسها. ${agentHas(10) ? "" : "<b>يحتاج إضافة «وكيل تمكين» 1.5.10.</b>"}</p></div>
      ${dataTable("att-log", ["التاريخ", "الطالب", "الرقم", "المسار", "المجموعة", "الحالة السابقة", "ما نُفّذ", "التراجع"], rows, { sel: 2 })}</article>`;
  }
  /* تقرير الإلغاءات للإدارة: بحسب المسار والمجموعة ثم الأسماء (بلا هويات) */
  const logLive = () => (state.cancelLog || []).filter((x) => !x.undone && (x.app === "cancelled" || x.grp === "removed"));
  function logByGroup(L) {
    const m = new Map();
    L.forEach((x) => { const k = (x.track || "بلا مسار") + "\u0000" + (x.group || ""); const g = m.get(k) || { track: x.track || "بلا مسار", group: x.group || "", n: 0, out: 0 }; g.n++; if (x.grp === "removed") g.out++; m.set(k, g); });
    return [...m.values()].sort((a, b) => a.track.localeCompare(b.track, "ar") || a.group.localeCompare(b.group, "ar"));
  }
  function cancelBlocks() {
    const L = logLive(); if (!L.length) { ui.toast("لا إلغاءات قائمة في السجل"); return null; }
    const days = L.map((x) => String(x.at).slice(0, 10)).sort(), G = logByGroup(L), out = L.filter((x) => x.grp === "removed").length;
    const fd = (d) => ui.formatDate(d) || d;
    return [{ kind: "title", text: "تقرير الطلبات الملغاة" }, lhDate(), gap(),
      { kind: "para", text: "أُلغي " + ui.fmt(L.filter((x) => x.app === "cancelled").length) + " طلباً" + (days[0] === days[days.length - 1] ? " في " + fd(days[0]) : " بين " + fd(days[0]) + " و" + fd(days[days.length - 1])) + "، وأُخرج " + ui.fmt(out) + " منهم من مجموعاتهم، وذلك لتجاوز حدّ الغياب." },
      { kind: "bold", text: "بحسب المسار والمجموعة" },
      { kind: "table", headers: ["المسار", "المجموعة", "الملغاة", "أُخرجوا من المجموعة"], widths: [0.46, 0.18, 0.16, 0.2], align: [null, "center", "center", "center"],
        rows: G.map((g) => [g.track, g.group || "—", ui.fmt(g.n), ui.fmt(g.out)]).concat([["المجموع", "", ui.fmt(L.length), ui.fmt(out)]]) }, gap(),
      { kind: "bold", text: "الأسماء" },
      { kind: "table", headers: ["م", "الاسم", "المسار", "المجموعة", "تاريخ الإلغاء", "الحالة السابقة"], widths: [0.06, 0.32, 0.22, 0.1, 0.15, 0.15], align: ["center", null, null, "center", "center", "center"],
        rows: L.slice().sort((a, b) => (a.track || "").localeCompare(b.track || "", "ar") || (a.group || "").localeCompare(b.group || "", "ar") || a.name.localeCompare(b.name, "ar")).map((x, i) => [ui.fmt(i + 1), x.name, x.track || "—", x.group || "—", fd(String(x.at).slice(0, 10)), x.was || "—"]) }, gap(),
      { kind: "para", text: "مصدر البيانات: الإلغاءات المنفّذة في نظام المركز من «مساعد تمكين». هوية الطالب وجواله غير مدرجين حمايةً للخصوصية." }];
  }
  async function logXlsx() {
    const L = logLive(); if (!L.length) return ui.toast("لا إلغاءات قائمة في السجل");
    const wb = new ExcelJS.Workbook();
    fmtSheet(wb.addWorksheet("بحسب المجموعة"), ["المسار", "المجموعة", "الملغاة", "أُخرجوا من المجموعة"], logByGroup(L).map((g) => [g.track, g.group, g.n, g.out]));
    fmtSheet(wb.addWorksheet("الأسماء"), ["التاريخ", "الاسم", "رقم الطالب", "المسار", "المجموعة", "الحالة السابقة", "ما نُفّذ"], L.map((x) => [dtText(x.at), x.name, x.stu, x.track, x.group, x.was, [x.app === "cancelled" ? "أُلغي" : "", x.grp === "removed" ? "أُخرج من مجموعته" : ""].filter(Boolean).join(" · ")]));
    return ui.download("الطلبات الملغاة " + ui.todayISO() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }
  /* (5) كل قراءة حضور تُحفظ ملخّصة؛ قراءة الفترة نفسها تحلّ محل سابقتها */
  async function histAdd(o) {
    if (!state.attHist) await extLoad();
    const rec = { id: String(Date.now()), at: new Date().toISOString(), from: o.from, to: o.to, sessions: o.sessions,
      students: o.students.map((e) => ({ stu: e.stu, name: e.name, track: e.track, group: e.group, absent: e.absent, excused: e.excused, sessions: e.sessions })) };
    o.histId = rec.id;
    state.attHist = [rec].concat(state.attHist.filter((h) => !(h.from === rec.from && h.to === rec.to))).slice(0, HIST_MAX);
    await histSave();
  }
  const ATT_VERD = { worse: "↑ ساء", better: "↓ تحسّن", same: "= كما هو", new: "جديد في الأحدث", gone: "غير موجود في الأحدث" };
  function attCompare(A, B) {   // A الأقدم، B الأحدث؛ المقارنة بنسبة الغياب من الجلسات لأن الفترتين قد تختلفان طولاً
    const cnt = (e) => e.absent + (state.att.excused ? e.excused : 0), rate = (e) => (e && e.sessions ? cnt(e) / e.sessions : null);
    const pa = new Map(A.students.map((e) => [e.stu, e])), pb = new Map(B.students.map((e) => [e.stu, e]));
    const tf = attTF(), keys = [...new Set([...pa.keys(), ...pb.keys()])];
    return keys.map((k) => {
      const a = pa.get(k), b = pb.get(k), e = b || a, ra = rate(a), rb = rate(b);
      const d = ra != null && rb != null ? rb - ra : null;
      const v = !a ? "new" : !b ? "gone" : Math.abs(d) < 0.05 ? "same" : d > 0 ? "worse" : "better";
      return { e, a, b, ra, rb, d, v };
    }).filter((x) => attInTrack(x.e, tf));
  }
  function attCmpCard() {
    const o = state.att.out; if (!o) return "";
    const H = (state.attHist || []).filter((h) => h.id !== o.histId && !(h.from === o.from && h.to === o.to));
    if (!H.length) return `<p class="cc-note">📊 تُحفظ كل قراءة حضور على هذا الجهاز: اقرأ فترة أخرى (مثل الأسبوع الماضي) وستقارن بينهما هنا، من تحسّن حضوره ومن ساء.</p>`;
    const pick = H.find((h) => h.id === state.att.cmpWith);
    const sel = `<label class="cc-field cc-att-track"><span>قارن بقراءة سابقة</span><select data-att-cmp="1"><option value="">اختر…</option>${H.map((h) => `<option value="${esc(h.id)}" ${pick === h ? "selected" : ""}>${esc(h.from)} ← ${esc(h.to)} · ${ui.fmt(h.students.length)} طالباً · ${ui.fmt(h.sessions)} جلسة</option>`).join("")}</select></label>`;
    if (!pick) return `<article class="cc-res cc-attcmp"><header class="cc-res-h"><div class="cc-res-t"><h4>📊 مقارنة فترتين</h4></div></header>${sel}</article>`;
    const cur = { from: o.from, to: o.to, students: o.students }, older = pick.from <= cur.from ? pick : cur, newer = older === pick ? cur : pick;
    const L = attCompare(older, newer), c = (v) => L.filter((x) => x.v === v).length;
    const pc = (r) => (r == null ? "—" : Math.round(r * 100) + "%"), ab = (e) => (e ? (e.absent + (state.att.excused ? e.excused : 0)) + " من " + e.sessions : "—");
    const ord = { worse: 0, new: 1, better: 2, same: 3, gone: 4 };
    const rows = L.sort((x, y) => ord[x.v] - ord[y.v] || (y.d || 0) - (x.d || 0) || x.e.name.localeCompare(y.e.name, "ar"))
      .map((x) => [x.e.name, x.e.stu, x.e.track, x.e.group, ab(x.a), pc(x.ra), ab(x.b), pc(x.rb), x.d == null ? "—" : (x.d > 0 ? "+" : "") + Math.round(x.d * 100) + " نقطة", ATT_VERD[x.v]]);
    return `<article class="cc-res cc-attcmp"><header class="cc-res-h"><div class="cc-res-t"><h4>📊 مقارنة فترتين: ${esc(older.from)} ← ${esc(older.to)} ثم ${esc(newer.from)} ← ${esc(newer.to)}</h4></div></header>${sel}
      <div class="cc-stats"><span class="cc-stat bad"><b>${ui.fmt(c("worse"))}</b> ساء حضوره</span><span class="cc-stat ok"><b>${ui.fmt(c("better"))}</b> تحسّن</span><span class="cc-stat"><b>${ui.fmt(c("same"))}</b> كما هو</span>${c("new") ? `<span class="cc-stat"><b>${ui.fmt(c("new"))}</b> جديد في الأحدث</span>` : ""}${c("gone") ? `<span class="cc-stat"><b>${ui.fmt(c("gone"))}</b> غير موجود في الأحدث</span>` : ""}</div>
      ${dataTable("att-cmp", ["الطالب", "الرقم", "المسار", "المجموعة", "غياب الأقدم", "نسبته", "غياب الأحدث", "نسبته", "التغيّر", "الحكم"], rows)}
      <p class="cc-note">المقارنة بنسبة الغياب من جلسات كل فترة (لأن الفترتين قد تختلفان طولاً)، وفرق أقل من 5 نقاط يُعدّ «كما هو». القراءات محفوظة على هذا الجهاز فقط (آخر ${HIST_MAX}).</p></article>`;
  }

  /* ===== «تنفيذ في النظام»: أوامر كتابة من هنا إلى نظام المركز (إضافة «وكيل تمكين» 1.6.0) =====
     كل أمر: معاينة في هذه الصفحة ← موافقتك ← كتابة بنموذج طازج ← تحقّق بالقراءة، ويُسجَّل في «سجل ما نُفّذ» مع التراجع. */
  const agentWrite = () => agentHas(99);   // 1.6.0 فأحدث
  const WR_OPS = [["stu", "حالة الطالب"], ["move", "النقل بين المجموعات"], ["app", "قبول/رفض الطلبات"], ["edit", "تعديل بيانات الطلاب"]];
  const STU_ST = [["active", "نشط"], ["under_review", "قيد المراجعة"], ["withdrawn", "منسحب"], ["graduated", "متخرج"], ["suspended", "موقوف"]];
  const APP_ST = [["submitted", "مقدم"], ["under_review", "قيد المراجعة"], ["interview_pending", "قيد المقابلة"], ["accepted", "مقبول"], ["rejected", "مرفوض"], ["waiting_list", "قائمة انتظار"], ["cancelled", "ملغي"]];
  /* أعمدة Excel ← حقول نموذج «تعديل» الطالب (الترتيب مهم: العنوان قبل نوع السكن) */
  const EDIT_COLS = [["current_address", /عنوان/], ["marital_status", /الحالة الاجتماعية/], ["phone_2", /(تواصل|جوال|هاتف)\s*(2|٢|الثاني|البديل)/], ["birth_date", /تاريخ الميلاد/],
    ["health_status", /الوضع الصحي|الحالة الصحية/], ["governorate_id", /المحافظة/], ["population_community_id", /التجمع/], ["displacement_status", /النزوح/],
    ["residence_type_id", /نوع السكن|طبيعة السكن/], ["family_members_count", /عدد أفراد/], ["breadwinner_status", /المعيل|معيل/], ["employment_status", /حالة العمل|العمل الحالي/],
    ["income_type_id", /الدخل/], ["education_level", /المستوى التعليمي|التحصيل/], ["specialization", /التخصص/], ["notes", /^ملاحظات$/]];
  const wrSel = (name, list, cur, attr) => `<select ${attr}>${list.map(([v, t]) => `<option value="${esc(v)}" ${cur === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  const wrLines = () => String(state.wr.text || "").split(/\r?\n/).map((l) => l.split(/[,\t;،]/).map((x) => clean(x))).filter((a) => a[0]);
  const attName = (stu) => { const e = ((state.att.out && state.att.out.students) || []).find((x) => x.stu === stu); return e || null; };
  function writeView() {
    const w = state.wr, n = wrLines().length, need = agentWrite() ? "" : `<p class="cc-alert warn">هذه الأوامر تحتاج إضافة «وكيل تمكين» بالإصدار <b>1.6.0</b> فأحدث. <a href="extension/tamkeen-center-agent.zip" download>نزّلها</a> وفكّ ضغطها فوق مجلدها القديم ثم اضغط ↻ في صفحة الإضافات.</p>`;
    const fromAtt = selOf("att-0").size ? `<button type="button" class="cc-link" data-cc="wr-from-att">أدرج المحددين في جدول الحضور (${ui.fmt(selOf("att-0").size)})</button>` : "";
    const tabs = `<div class="cc-chips" role="tablist">${WR_OPS.map(([k, t]) => `<button type="button" class="cc-pill ${w.op === k ? "on" : ""}" data-cc="wr-op" data-op="${k}">${esc(t)}</button>`).join("")}</div>`;
    let body = "", act = "";
    if (w.op === "stu" || w.op === "move") {
      const mv = w.op === "move";
      body = `<label class="cc-field cc-wide"><span>${mv ? "رقم الطالب (STU) أو هويته، ثم فاصلة والمجموعة الجديدة — طالب في كل سطر. سطر بلا مجموعة يأخذ «المجموعة للكل»" : "أرقام الطلاب (STU) أو أرقام هوياتهم — واحد في كل سطر"}</span>
          <textarea rows="6" data-wr="text" dir="ltr" placeholder="${mv ? "STU-20260101-00001, G2" : "STU-20260101-00001"}">${esc(w.text)}</textarea></label>
        <div class="cc-row">${fromAtt}<span class="cc-note">${ui.fmt(n)} سطراً</span></div>
        ${mv ? `<label class="cc-field"><span>المجموعة للكل (لمن لا مجموعة في سطره)</span><input type="text" data-wr="group" value="${esc(w.group)}" placeholder="مثل G2 أو S3G1"></label>`
          : `<label class="cc-field"><span>الحالة الجديدة</span>${wrSel("status", STU_ST, w.status, 'data-wr="status"')}</label>`}`;
      act = `<button type="button" class="btn danger" data-cc="wr-run" ${!state.busy ? "" : "disabled"}>معاينة ثم تنفيذ</button>`;
    } else if (w.op === "app") {
      const ts = [["", "كل المسارات"]].concat(trackOpts().map((o) => [String(o.v), o.t]));
      body = `<div class="cc-grid"><label class="cc-field"><span>المسار</span>${wrSel("t", ts, w.appTrack, 'data-wr="appTrack"')}</label>
          <label class="cc-field"><span>الطلبات التي حالتها</span>${wrSel("f", [["", "كل الحالات"]].concat(APP_ST), w.appFilter, 'data-wr="appFilter"')}</label>
          <div class="cc-field"><span>&nbsp;</span><button type="button" class="btn secondary" data-cc="wr-apps" ${state.busy ? "disabled" : ""}>اقرأ الطلبات</button></div></div>
        ${w.apps ? `<div class="cc-cancelbar"><div class="cc-row"><span class="cc-note"><b data-selcount="wr-apps">${ui.fmt(selOf("wr-apps").size)}</b> محدداً</span>
          <label class="cc-field"><span>اجعل حالتها</span>${wrSel("s", APP_ST, w.appStatus, 'data-wr="appStatus"')}</label>
          <button type="button" class="btn danger small" data-cc="wr-run" data-selbtn="wr-apps" ${selOf("wr-apps").size && !state.busy ? "" : "disabled"}>معاينة ثم تنفيذ</button></div></div>
          ${dataTable("wr-apps", ["رقم الطلب", "المتقدم", "المسار", "الحالة", "الدرجة", "تاريخ التقديم", "#"], w.apps.map((a) => [a.no, a.name, a.track, a.status, a.score, a.date, a.app]), { sel: 6 })}` : ""}`;
    } else {
      const items = w.edit || [], cols = [...new Set(items.flatMap((x) => Object.keys(x.fields)))];
      body = `<p class="cc-note">ارفع ملف Excel فيه عمود <b>رقم الطالب</b> (أو <b>رقم الهوية</b>) وأعمدة بأسماء الحقول (مثل الحالة الاجتماعية، تاريخ الميلاد، المحافظة، العنوان…). ملف «بيانات ناقصة» الذي تنزّله من أداة النواقص وتملؤه يصلح كما هو.</p>
        <label class="cc-field"><span>ملف Excel</span><input type="file" accept=".xlsx" id="cc-wr-file"></label>
        <label class="cc-chk"><input type="checkbox" data-wr="onlyEmpty" ${w.onlyEmpty ? "checked" : ""}> <span>املأ الفارغ فقط (لا تستبدل ما هو مُدخَل في النظام) — موصى به</span></label>
        ${items.length ? `<p class="cc-note">📄 ${esc(w.editFile)}: <b>${ui.fmt(items.length)}</b> طالباً، والحقول: ${esc(cols.map((k) => (EDIT_COLS.find((c) => c[0] === k) ? k : k)).map((k) => ({ current_address: "العنوان", marital_status: "الحالة الاجتماعية", phone_2: "رقم تواصل 2", birth_date: "تاريخ الميلاد", health_status: "الوضع الصحي", governorate_id: "المحافظة", population_community_id: "التجمع السكاني", displacement_status: "النزوح", residence_type_id: "نوع السكن", family_members_count: "عدد أفراد الأسرة", breadwinner_status: "المعيل", employment_status: "حالة العمل", income_type_id: "الدخل", education_level: "المستوى التعليمي", specialization: "التخصص", notes: "ملاحظات" }[k] || k)).join("، "))}</p>` : ""}`;
      act = `<button type="button" class="btn danger" data-cc="wr-run" ${items.length && !state.busy ? "" : "disabled"}>معاينة ثم تنفيذ (${ui.fmt(items.length)})</button>`;
    }
    return `<section class="cc-card" id="cc-write"><header class="cc-card-h"><h3>تنفيذ في نظام المركز</h3><p>أوامر تُكتب في النظام من هنا. تظهر معاينة بكل طالب وما سيتغيّر (قبل ← بعد)، ولا يُكتب شيء قبل موافقتك؛ وبعد كل كتابة يُقرأ النظام للتحقق، ويتوقف بعد 3 إخفاقات متتالية. كل ما نُفّذ يُسجَّل أسفل الصفحة مع زر «تراجع».</p></header>
      <div class="cc-card-b">${need}${tabs}${body}</div>
      ${act ? `<footer class="cc-actions"><div class="cc-sum"><span>⚠ كتابة في نظام المركز بعد موافقتك</span></div><div class="cc-act">${act}</div></footer>` : ""}</section>`;
  }
  const WR_RES = { done: "✓ نُفّذ", same: "لا تغيير", invalid: "✗ لن يُنفَّذ", failed: "✗ تعذّر", skipped: "لم يُنفَّذ" };
  function writeResult() {
    const o = state.wr.out;
    const res = o && o.rows ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>نتيجة التنفيذ: ${esc(o.label || "")}</h4><span class="cc-badge${o.rows.some((x) => x.res === "failed") ? " bad" : ""}">${ui.fmt(o.rows.filter((x) => x.res === "done").length)} نُفّذ من ${ui.fmt(o.rows.length)}</span></div></header>
      ${dataTable("wr-out", ["الطالب", "الرقم", "النتيجة", "قبل", "بعد", "ملاحظة"], o.rows.map((x) => [x.name, x.stu, WR_RES[x.res] || x.res, x.from || "", x.to || "", x.message || ""]))}</article>` : "";
    return `<section class="cc-results">${res}${attLogCard()}</section>`;
  }
  async function wrApps() {
    if (!agentWrite()) { state.resultError = "قراءة الطلبات وتغيير حالتها تحتاج إضافة «وكيل تمكين» 1.6.0 فأحدث."; return render(); }
    const w = state.wr; state.busy = true; state.resultError = ""; render(); refreshStatus();
    try {
      const params = {}; if (w.appTrack) params.track_id = w.appTrack; if (w.appFilter) params.status = w.appFilter;
      const r = (await runCommands([{ type: "apps", label: "قائمة الطلبات", params }], { noCache: true, noGroup: true }))[0];
      if (!r || r.error) throw new Error((r && r.error) || "لم تصل قائمة الطلبات.");
      w.apps = r.rows; selOf("wr-apps").clear();
      if (!r.rows.length) ui.toast("لا طلبات بهذا الشرط");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  function wrCommand() {
    const w = state.wr;
    if (w.op === "stu") return { type: "stustatus", label: "حالة الطالب ← " + (STU_ST.find((x) => x[0] === w.status) || [])[1], status: w.status, items: wrLines().map((a) => { const e = attName(a[0]); return { stu: a[0], name: (e && e.name) || "" }; }) };
    if (w.op === "move") {
      const items = wrLines().map((a) => { const e = attName(a[0]); return { stu: a[0], name: (e && e.name) || "", track: (e && e.track) || "", group: a[1] || w.group }; });
      if (items.some((x) => !x.group)) throw new Error("حدّد المجموعة الجديدة لكل سطر، أو اكتبها في «المجموعة للكل».");
      return { type: "move", label: "النقل بين المجموعات", items };
    }
    if (w.op === "app") {
      const set = selOf("wr-apps"), apps = w.apps || [];
      return { type: "appstatus", label: "حالة الطلبات ← " + (APP_ST.find((x) => x[0] === w.appStatus) || [])[1], status: w.appStatus, items: apps.filter((a) => set.has(String(a.app))).map((a) => ({ app: a.app, name: a.name })) };
    }
    return { type: "edit", label: "تعديل بيانات الطلاب", onlyEmpty: !!w.onlyEmpty, items: (w.edit || []).map((x) => ({ stu: x.stu, name: x.name, fields: x.fields })) };
  }
  async function wrRun() {
    if (!agentWrite()) { state.resultError = "هذه الأوامر تحتاج إضافة «وكيل تمكين» بالإصدار 1.6.0 فأحدث: نزّلها من الرابط أعلى الأداة ثم أعد المحاولة."; return render(); }
    let cmd; try { cmd = wrCommand(); } catch (e) { state.resultError = e.message; return render(); }
    if (!cmd.items.length) return ui.toast("لا طلاب في الأمر");
    state.busy = true; state.resultError = ""; state.progress = ""; state.wr.out = null; render(); refreshStatus();
    try {
      const r0 = (await runCommands([cmd], { noCache: true, noGroup: true }))[0];
      if (!r0 || r0.error) throw new Error((r0 && r0.error) || "لم تصل نتيجة التنفيذ.");
      state.wr.out = r0;
      await logAddW(cmd.type, r0.rows);
      if (cmd.type === "appstatus") { const done = new Set(r0.rows.filter((x) => x.res === "done").map((x) => x.stu)); (state.wr.apps || []).forEach((a) => { if (done.has(String(a.app))) { a.status = (r0.rows.find((x) => x.stu === String(a.app)) || {}).to || a.status; selOf("wr-apps").delete(String(a.app)); } }); }
      ui.toast("انتهى: نُفّذ " + ui.fmt(r0.rows.filter((x) => x.res === "done").length) + " من " + ui.fmt(r0.rows.length));
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  /* ملف Excel ← بنود تعديل: عمود رقم الطالب أو الهوية، وأعمدة الحقول بأسمائها */
  async function wrReadEdit(file) {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const txt = (c) => clean(c && c.text != null ? c.text : c && c.value != null ? c.value : "");
    for (const ws of wb.worksheets) {
      for (let hr = 1; hr <= Math.min(6, ws.rowCount); hr++) {
        const heads = []; ws.getRow(hr).eachCell({ includeEmpty: true }, (c, i) => { heads[i] = txt(c); });
        const iS = heads.findIndex((h) => /^رقم الطالب$/.test(h || "")), iI = heads.findIndex((h) => /رقم الهوية|^الهوية$/.test(h || "")), iN = heads.findIndex((h) => /^(الاسم|اسم الطالب|الاسم الرباعي)$/.test(h || ""));
        if (iS < 0 && iI < 0) continue;
        const map = []; heads.forEach((h, i) => { if (!h || i === iS || i === iI || i === iN) return; const f = EDIT_COLS.find(([, rx]) => rx.test(h)); if (f && !map.some((m) => m[0] === f[0])) map.push([f[0], i]); });
        if (!map.length) throw new Error("لم أجد في الملف أعمدة حقول معروفة (مثل الحالة الاجتماعية، تاريخ الميلاد، المحافظة، العنوان).");
        const items = [];
        for (let ri = hr + 1; ri <= ws.rowCount; ri++) {
          const row = ws.getRow(ri), key = (iS >= 0 && txt(row.getCell(iS))) || (iI >= 0 && txt(row.getCell(iI)));
          if (!key) continue;
          const fields = {}; map.forEach(([k, i]) => { const v = txt(row.getCell(i)); if (v) fields[k] = v; });
          if (Object.keys(fields).length) items.push({ stu: key, name: iN >= 0 ? txt(row.getCell(iN)) : "", fields });
        }
        return items;
      }
    }
    throw new Error("لم أجد في الملف عمود «رقم الطالب» أو «رقم الهوية».");
  }
  function attResult() {
    const o = state.att.out;
    if (!o) return attLogCard();
    const fl = attFlagged(), rows = attTable(), day = attDayTable(), near = attNear();
    return `<section class="cc-results"><h3 class="cc-results-title"><span class="cv-step-tag">٢</span> الحضور والغياب</h3>
      ${o.note ? `<p class="cc-alert warn">${esc(o.note)} ${(state.groups || []).length && (state.att.tracks || []).length ? "جرّب إزالة اختيار المسارات، فقد لا توجد المجموعات المختارة في تلك المسارات." : ""} (G1 وG2 للمرحلة الثانية، وS3G1 وS3G2 للثالثة.)</p>` : ""}
      ${fl.length ? `<div class="cc-alert err" role="alert"><span>⚠ <b>${ui.fmt(fl.length)}</b> طالباً تجاوزوا ${esc(state.att.thr)} غيابات${state.att.excused ? " (بالعذر)" : ""}. يظهرون أولاً في الجدول بعلامة «⚠ تجاوز».</span><button type="button" class="btn secondary small" data-cc="att-copy">نسخ قائمة المتجاوزين</button></div>` : `<p class="cc-note">لا طالب تجاوز ${esc(state.att.thr)} غيابات في هذه الفترة.</p>`}
      ${near.length ? `<div class="cc-alert warn cc-att-near" role="status"><span>🔔 <b>${ui.fmt(near.length)}</b> طالباً وصلوا إلى الحد (${esc(state.att.thr)} غيابات)${state.att.excused ? " بالعذر" : ""}: غياب واحد آخر يتجاوزونه. علامتهم في الجدول «🔔 على الحد».</span><button type="button" class="btn secondary small" data-cc="att-near-copy">نسخ قائمتهم</button><button type="button" class="cc-link" data-cc="att-sel-near">حدّدهم في الجدول</button></div>` : ""}
      ${(() => {
        const gs = attGroups();
        if (!gs.length) return "";
        const sum = gs.reduce((a, e) => a + e.absent.length, 0);
        return `<article class="cc-res cc-att-groups"><header class="cc-res-h"><div class="cc-res-t"><h4>غائبو ${esc(o.lastDay)} بحسب المجموعة</h4><span class="cc-badge">${ui.fmt(sum)} غائباً في ${ui.fmt(gs.length)} مجموعة</span></div><button type="button" class="btn secondary small" data-cc="att-wa-all">نسخ نصوص كل المجموعات</button></header>
          <div class="cc-att-gl">${gs.map((e, i) => `<div class="cc-att-g"><div><b>${esc(e.track)}</b>${e.group ? ` <small>${esc(e.group)}</small>` : ""}<span class="cc-badge ${e.absent.length > 3 ? "bad" : ""}">${ui.fmt(e.absent.length)}${e.total ? " / " + ui.fmt(e.total) : ""}</span></div>
            <p>${esc(e.absent.slice(0, 6).join("، "))}${e.absent.length > 6 ? " … و" + ui.fmt(e.absent.length - 6) + " آخرون" : ""}</p><button type="button" class="cc-link" data-cc="att-wa" data-i="${i}">نسخ نص واتساب</button></div>`).join("")}</div></article>`;
      })()}
      <div class="cc-stats"><span class="cc-stat"><b>${ui.fmt(o.sessions)}</b> جلسة قُرئت${o.truncated ? ` من ${ui.fmt(o.listed)} (اقتُصر على الحد الأقصى؛ ارفعه أو قصّر الفترة)` : ""}</span><span class="cc-stat"><b>${ui.fmt(o.students.length)}</b> طالباً</span><span class="cc-stat"><b>${ui.fmt(o.students.reduce((a, e) => a + e.absent, 0))}</b> غياباً</span>${rows.length ? '<button type="button" class="btn secondary small" data-cc="export-att">تنزيل Excel</button>' : ""}</div>
      ${rows.length ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>الغياب لكل طالب (${esc(o.from)} ← ${esc(o.to)})</h4><span class="cc-badge">${ui.fmt(rows.length)} طالباً</span></div></header>${attCancelBar()}${dataTable("att-0", attHeads(), rows, { sel: 1, track: false })}</article>${attCancelResult()}` : '<p class="cc-note">لا جلسات بسجلات حضور في هذه الفترة والنطاق.</p>'}
      ${day.length ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>غائبو آخر يوم (${esc(o.lastDay)})</h4><span class="cc-badge">${ui.fmt(day.length)}</span></div></header>${dataTable("att-1", attDayHeads(), day)}</article>` : ""}
      ${attCmpCard()}${attLogCard()}
      <p class="cc-note">قُرئت ${esc(new Date(o.at).toLocaleString("ar"))}. لا يُكتب شيء في نظام المركز.</p></section>`;
  }
  function impView() {
    const c = state.imp;
    return `<section class="cc-card" id="cc-imp">
      <header class="cc-card-h"><h3>إحصاءات قياس الأثر</h3><p>يقرأ صفحة «ملخص قياس الأثر» في نظام المركز لفترة تحددها، بكل جداولها وأرقامها، ثم تصفّيها هنا بالمسار والمرحلة. للقراءة فقط، وبطلب منك وحدك.</p></header>
      <div class="cc-card-b"><div class="cc-chips" role="tablist" aria-label="التقارير المطلوبة">${IMP_PAGES.map(([k, t]) => `<label class="cc-chk"><input type="checkbox" data-imp="pages" value="${k}" ${c.pages.includes(k) ? "checked" : ""}> <span>${esc(t)}</span></label>`).join("")}</div>
      <div class="cc-grid">
        <label class="cc-field"><span>من تاريخ</span><input type="date" data-imp="from" value="${esc(c.from)}"></label>
        <label class="cc-field"><span>إلى تاريخ (فارغ = اليوم)</span><input type="date" data-imp="to" value="${esc(c.to)}"></label>
        <label class="cc-field cc-wide"><span>معاملات إضافية للرابط (اختياري، مثل <code>status=all</code>؛ كلٌّ في سطر أو يفصلها &amp;)</span><input type="text" data-imp="extra" value="${esc(c.extra)}" placeholder="status=all"></label>
        <fieldset class="cc-fs"><legend>المسارات${c.tracks.length ? ` <em>${ui.fmt(c.tracks.length)}</em>` : ""}</legend><div class="cc-chips">${trackOpts().map((o) => `<label class="cc-chk"><input type="checkbox" data-imp="tracks" value="${esc(o.v)}" ${c.tracks.includes(String(o.v)) ? "checked" : ""}> <span>${esc(o.t.replace(/^مسار\s*/, ""))}</span></label>`).join("")}</div></fieldset>
        <fieldset class="cc-fs"><legend>المراحل${c.stages.length ? ` <em>${ui.fmt(c.stages.length)}</em>` : ""}</legend><div class="cc-chips">${STAGES.map((g) => `<label class="cc-chk"><input type="checkbox" data-imp="stages" value="${esc(g.t)}" ${c.stages.includes(g.t) ? "checked" : ""}> <span>${esc(g.t)}</span></label>`).join("")}</div><p class="cc-note">اتركها فارغة لتشمل كل المراحل. تُطبَّق على الجداول بعد الجلب دون قراءة جديدة.</p></fieldset>
      </div><p class="cc-note">الرابط المقروء: <code dir="ltr">/admin/evaluation-impact-reports/${IMP_PATH[c.pages[0]] || "summary"}?${esc(new URLSearchParams(impParams()).toString())}</code>${c.pages.length > 1 ? " وغيره من التقارير المختارة" : ""}. اختر أكثر من تقرير فيُنزَّل الناتج ملفاً مضغوطاً فيه ملف Excel لكل تقرير. «كل الحالات» هي الوضع الافتراضي لهذه الصفحة؛ وبعد القراءة تُعرض لك قوائم التصفية التي في صفحة النظام لتعرف معاملاتها.</p></div>
      <footer class="cc-actions"><div class="cc-sum"><b>${ui.fmt(c.pages.length || 1)} ${c.pages.length > 2 || !c.pages.length ? "أوامر" : c.pages.length === 2 ? "أمرا" : "أمر"} قراءة</b><span>${esc(c.from || "…")} ← ${esc(c.to || ui.todayISO())}</span></div>
        <div class="cc-act"><button type="button" class="btn navy" data-cc="run-imp" ${state.busy ? "disabled" : ""}>${state.busy ? "جارٍ القراءة…" : "اجلب الإحصاءات"}</button></div></footer></section>`;
  }
  /* اختيار المرحلة/المسار/المساق/الحالة من قوائم صفحة النظام نفسها، ثم إعادة الجلب بضغطة منك */
  function impServerFilters(o) {
    const fs = (o.filters || []).filter((x) => x.name && !/^date_(from|to)$/.test(x.name) && (x.type === "select" || x.type === "checkbox") && (x.options || []).length > 1);
    if (!fs.length) return "";
    const cur = (x) => (x.name in state.imp.srv ? state.imp.srv[x.name] : x.value || "");
    const grp = (x) => { const cv = x.name in state.imp.srv ? state.imp.srv[x.name] : (x.value || []); return `<fieldset class="cc-fs"><legend>${esc(x.label)}${cv.length ? ` <em>${ui.fmt(cv.length)}</em>` : ""}</legend><div class="cc-chips">${x.options.map((q) => `<label class="cc-chk"><input type="checkbox" data-impsrvc="${esc(x.name)}" value="${esc(q.v)}" ${cv.map(String).includes(String(q.v)) ? "checked" : ""}> <span>${esc(q.t)}</span></label>`).join("")}</div></fieldset>`; };
    return `<details class="cc-adv" data-open="syslist" ${state.open.syslist ? "open" : ""}><summary><span>اختر من قوائم النظام</span><small>${fs.map((x) => esc(x.label)).join("، ")}</small></summary>
      <div class="cc-grid">${fs.map((x) => x.type === "checkbox" ? grp(x) : `<label class="cc-field"><span>${esc(x.label)}</span><select data-impsrv="${esc(x.name)}">${x.options.map((q) => `<option value="${esc(q.v)}" ${String(cur(x)) === String(q.v) ? "selected" : ""}>${esc(q.t || "الكل")}</option>`).join("")}</select></label>`).join("")}</div>
      <div class="cc-row"><button type="button" class="btn navy small" data-cc="imp-apply" ${state.busy ? "disabled" : ""}>طبّق وأعد الجلب</button><span class="cc-note">يُرسَل اختيارك إلى صفحة النظام فتعيد حسابها، ويُقرأ أمر واحد.</span></div></details>`;
  }
  function impResult() {
    const o = state.imp.out;
    if (!o) return "";
    const opt = impOptions(), tabs = impFiltered(), f = state.imp;
    const sel = (k, list, label) => `<label class="cc-field"><span>${label}</span><select data-imp="${k}"><option value="">الكل</option>${list.map((x) => `<option value="${esc(x)}" ${f[k] === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
    const hasFilter = opt.courses.length > 0;
    return `<section class="cc-results"><h3 class="cc-results-title"><span class="cv-step-tag">٢</span> إحصاءات قياس الأثر</h3>
      ${Object.keys(state.imp.outs).length > 1 ? `<div class="cc-chips" role="tablist" aria-label="التقرير المعروض">${IMP_PAGES.filter(([k]) => state.imp.outs[k]).map(([k, t]) => `<label class="cc-chk"><input type="radio" name="imp-view" data-imp="view" value="${k}" ${state.imp.view === k ? "checked" : ""}> <span>${esc(t)}</span></label>`).join("")}</div>` : ""}
      ${(o.widened || []).length ? `<p class="cc-note">وُسِّعت التصفية الافتراضية في صفحة النظام إلى الجميع: ${o.widened.map(esc).join("، ")}.</p>` : ""}
      <div class="cc-stats"><span class="cc-stat"><b>${ui.fmt(tabs.length)}</b> جدولاً</span><span class="cc-stat"><b>${ui.fmt(tabs.reduce((a, t) => a + t.rows.length, 0))}</b> صفاً بعد التصفية</span>
        ${(o.stats || []).slice(0, 12).map((x) => `<span class="cc-stat"><b>${esc(x.value)}</b> ${esc(x.label)}</span>`).join("")}
        ${tabs.some((t) => t.rows.length) ? '<button type="button" class="btn secondary small" data-cc="export-imp">تنزيل Excel</button>' : ""}</div>
      ${hasFilter ? `<div class="cc-grid">${opt.courses.length ? sel("course", opt.courses, "المساق") : ""}</div>` : '<p class="cc-note">التصفية بالمسارات والمراحل المختارة أعلاه تُطبَّق على كل جدول فيه عمود أو نص يدل عليها.</p>'}
      ${(() => {
        const low = [];
        tabs.forEach((t) => { const ci = t.heads.findIndex((h) => /نسبة الاستجابة/.test(h)); if (ci < 0) return; const ni = t.heads.findIndex((h) => /النموذج|المسار/.test(h)); t.rows.forEach((r) => { if (lowCell(t.heads[ci], r[ci])) low.push({ name: ni >= 0 ? r[ni] : "", pct: pctOf(r[ci]) }); }); });
        if (!low.length) return "";
        low.sort((a, b) => a.pct - b.pct);
        return `<div class="cc-alert err" role="alert"><span>⚠ <b>${ui.fmt(low.length)}</b> صفاً نسبة استجابته دون ${ui.fmt(state.imp.respThr)}%. أدنى النسب: ${low.slice(0, 4).map((x) => esc((x.name || "—") + " (" + x.pct + "%)")).join("، ")}.</span></div>`;
      })()}
      <label class="cc-field cc-thr"><span>يُنبَّه إن قلّت نسبة الاستجابة عن (%)</span><input type="number" min="0" max="100" data-imp="respThr" value="${esc(state.imp.respThr)}"></label>
      ${!tabs.length ? `<p class="cc-alert warn">لم أجد جداول في الصفحة${o.text ? ". هذا مقتطف مما قرأتُه: " + esc(o.text.slice(0, 300)) : ""}. أرسل لي بنية الصفحة (سكربت tools/ksach-pages.js) لأضبط قراءتها.</p>` : ""}
      ${tabs.map((t) => `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>${esc(t.title)}</h4><span class="cc-badge">${ui.fmt(t.rows.length)} صفاً</span></div></header>
        ${t.noTrack || t.noStage ? `<p class="cc-alert warn">لا أجد في هذا الجدول ما يدل على ${t.noTrack && t.noStage ? "المسار والمرحلة" : t.noTrack ? "المسار" : "المرحلة"} (لا عمود ولا نص في الصفوف ولا في عنوانه «${esc(t.title)}»)، فلا يمكن تصفيته وهو يظهر كاملاً.</p>` : ""}
        ${t.rows.length ? dataTable("imp-" + t.i, t.heads, t.rows) : '<p class="cc-note">لا صفوف مطابقة للتصفية.</p>'}</article>`).join("")}
      ${(() => { const sn = impSnaps(); return `<div class="cc-row cc-imp-tools"><button type="button" class="btn secondary small" data-cc="imp-snap-save">احفظ لقطة للمقارنة</button>${impWaText() ? '<button type="button" class="btn secondary small" data-cc="imp-copy-wa">نسخ ملخص واتساب</button>' : ""}${sn.length ? `<label class="cc-field cc-inline"><span>قارن مع لقطة</span><select data-imp="cmpWith"><option value="">بلا مقارنة</option>${sn.map((x) => `<option value="${esc(x.id)}" ${state.imp.cmpWith === x.id ? "selected" : ""}>${esc(snapLabel(x))}</option>`).join("")}</select></label>${state.imp.cmpWith ? '<button type="button" class="cc-link" data-cc="imp-snap-del">احذف اللقطة</button>' : ""}` : ""}</div>`; })()}
      ${(o.courses || []).length ? `<p class="cc-note">دُمجت ${ui.fmt(o.courses.length)} قراءة من صفحة النظام (مضاف عمود «${esc(o.tables[0] && o.tables[0].heads[o.tables[0].heads.length - 1] || "الدورة التدريبية")}»): ${o.courses.map(esc).join("، ")}. بطاقات الأرقام العلوية لا تُدمج.</p>` : ""}
      ${(o.tables || []).some((t) => t.heads.includes("عدد الإجابات")) ? `<label class="cc-chk"><input type="checkbox" data-imp="hideZero" ${state.imp.hideZero ? "checked" : ""}> <span>إخفاء الأسئلة التي لا إجابات عليها (${ui.fmt((o.tables || []).reduce((a, t) => { const z = t.heads.indexOf("عدد الإجابات"); return a + (z < 0 ? 0 : t.rows.filter((r) => Number(String(r.cells[z]).replace(/,/g, "")) === 0).length); }, 0))} سؤالاً)</span></label><p class="cc-note">سبب الأصفار: صفحة النظام تعرض أسئلة كل النماذج لكل دورة، فتظهر أسئلة نموذج مسار آخر بلا إجابات في هذه الدورة.</p>` : ""}
      ${(o.stagesAtFetch && o.stagesAtFetch.join() !== (state.imp.stages || []).join()) ? '<p class="cc-alert warn" role="alert">غيّرتَ المراحل بعد الجلب؛ اضغط «اجلب الإحصاءات» ليُقرأ ما يطابق اختيارك الجديد.</p>' : ""}
      ${impServerFilters(o)}
      ${(o.filters || []).length ? `<details class="cc-adv" ${(state.imp.stages || []).length && tabs.some((t) => t.noStage) ? "open" : ""}><summary><span>قوائم التصفية في صفحة النظام</span><small>معاملات الرابط المتاحة</small></summary><div class="cc-note">${o.filters.map((x) => `<div><code dir="ltr">${esc(x.name)}</code> — ${esc(x.label)}${x.options ? ": " + x.options.slice(0, 12).map((p) => esc(p.t) + ` (<code dir="ltr">${esc(p.v)}</code>)`).join("، ") : ""}</div>`).join("")}</div></details>` : ""}
      ${impCompareView()}
      <p class="cc-note">قُرئت ${esc(new Date(o.at).toLocaleString("ar"))}. التصفية هنا محلية في صفحتك، فلا تُرسل شيئاً إلى النظام.</p></section>`;
  }
  async function impWorkbook(tabs) {
    const wb = new ExcelJS.Workbook(), used = new Set();
    tabs.forEach((t, i) => { let nm = (String(i + 1) + "-" + t.title).replace(/[\/?*[\]:]/g, " ").slice(0, 31); while (used.has(nm)) nm = nm.slice(0, 28) + "·" + used.size; used.add(nm); fmtSheet(wb.addWorksheet(nm), t.heads, t.rows); });
    return wb.xlsx.writeBuffer();
  }
  async function exportImpZip() {
    const c = state.imp, keep = { out: c.out, view: c.view, course: c.course }, zip = new JSZip();
    try {
      for (const [k, t] of IMP_PAGES) {
        if (!c.outs[k]) continue;
        c.out = c.outs[k]; c.view = k;
        const tabs = impFiltered().filter((x) => x.rows.length);
        if (tabs.length) zip.file(t.replace(/[\/?*:"<>|]/g, " ") + ".xlsx", await impWorkbook(tabs));
      }
    } finally { c.out = keep.out; c.view = keep.view; c.course = keep.course; }
    if (!Object.keys(zip.files).length) { ui.toast("لا صفوف للتنزيل بعد التصفية."); return; }
    ui.download("تقارير قياس الأثر " + ui.todayISO() + ".zip", await zip.generateAsync({ type: "blob" }));
  }
  /* لقطات قياس الأثر: تُحفظ في هذا المتصفح للمقارنة لاحقاً بلا قراءة جديدة */
  const IMP_SNAP_KEY = "tamkeen-admin:cc-imp-snaps";
  const impSnaps = () => { const a = lsGet(IMP_SNAP_KEY, []); return Array.isArray(a) ? a : []; };
  function impSnapSave() {
    const c = state.imp, keep = { out: c.out, view: c.view }, pages = {};
    try { Object.keys(c.outs).forEach((k) => { c.out = c.outs[k]; pages[k] = impTables().map((t) => ({ title: t.title, heads: t.heads, rows: t.rows.slice(0, 500) })); }); } finally { c.out = keep.out; c.view = keep.view; }
    const list = impSnaps(); list.unshift({ id: String(Date.now()), at: new Date().toISOString(), from: c.from, to: c.to || ui.todayISO(), pages });
    lsSet(IMP_SNAP_KEY, list.slice(0, 6));
    ui.toast("حُفظت لقطة قياس الأثر للمقارنة لاحقاً");
  }
  const snapLabel = (sn) => new Date(sn.at).toLocaleDateString("ar") + " (" + sn.from + " ← " + sn.to + ")";
  function impCompareView() {
    const c = state.imp, sn = c.cmpWith && impSnaps().find((x) => x.id === c.cmpWith);
    if (!sn) return "";
    const old = sn.pages[c.view] || [];
    const blocks = impFiltered().map((t, i) => {
      const o = old.find((x) => x.title === t.title && x.heads.join("|") === t.heads.join("|"));
      if (!o || !t.rows.length) return "";
      const d = App.ccUtil.diffTables({ heads: t.heads, rows: t.rows }, o);
      return `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>${esc(t.title)} — الآن مقابل السابق</h4><span class="cc-badge">${ui.fmt(d.matched)} صفاً متطابقاً</span></div></header>${dataTable("impcmp-" + i, d.heads, d.rows)}</article>`;
    }).join("");
    return `<h3 class="cc-results-title">المقارنة مع لقطة ${esc(snapLabel(sn))}</h3>${blocks || '<p class="cc-note">لا جداول مطابقة في هذه اللقطة لهذا التقرير (يلزم أن تكون اللقطة محفوظة من الصفحة نفسها بأعمدتها نفسها).</p>'}`;
  }
  /* ملخص جاهز للصق في واتساب من جدول الملخص (نسبة الاستجابة لكل مسار ونوع) */
  function impWaText() {
    const t = impFiltered().find((x) => impHasCol(x.heads, /نسبة الاستجابة/) >= 0 && impHasCol(x.heads, /^(ال)?مسار$/) >= 0 && x.rows.length);
    if (!t) return "";
    const I = (rx) => impHasCol(t.heads, rx), iT = I(/^(ال)?مسار$/), iK = I(/^النوع$/), iR = I(/نسبة الاستجابة/), iA = I(/أجابوا/), iG = I(/المستهدفون/), iM = I(/المتوسط|متوسط/);
    const cell = (r, i) => (i >= 0 ? clean(r[i]) : "");
    const by = new Map(); t.rows.forEach((r) => { const k = cell(r, iT).replace(/^مسار\s*/, ""); if (!by.has(k)) by.set(k, []); by.get(k).push(r); });
    const c = state.imp, lines = ["*ملخص قياس الأثر*", "الفترة: " + (c.from || "…") + " إلى " + (c.to || ui.todayISO())];
    if ((c.stages || []).length) lines.push("المرحلة: " + c.stages.join("، "));
    by.forEach((rows, k) => { lines.push("", "*" + k + "*"); rows.forEach((r) => lines.push("• " + (cell(r, iK) || "—") + ": استجابة " + cell(r, iR) + (iA >= 0 && iG >= 0 ? " (" + cell(r, iA) + " من " + cell(r, iG) + ")" : "") + (iM >= 0 && cell(r, iM) ? "، متوسط " + cell(r, iM) : ""))); });
    return lines.join("\n");
  }
  async function exportImp() {
    if (Object.keys(state.imp.outs).length > 1) return exportImpZip();
    const tabs = impFiltered().filter((t) => t.rows.length); if (!tabs.length) return;
    const wb = new ExcelJS.Workbook(), used = new Set();
    tabs.forEach((t, i) => { let nm = (String(i + 1) + "-" + t.title).replace(/[\\/?*[\]:]/g, " ").slice(0, 31); while (used.has(nm)) nm = nm.slice(0, 28) + "·" + used.size; used.add(nm); fmtSheet(wb.addWorksheet(nm), t.heads, t.rows); });
    ui.download("إحصاءات قياس الأثر " + ui.todayISO() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  return { attCancelRun, LOG_K, HIST_K, kvGet, kvPut, extLoad, logSave, logUndoRun, cancelBlocks, logXlsx, histAdd, agentWrite, wrLines, 
    writeView, writeResult, wrApps, wrCommand, wrRun, wrReadEdit, attResult, impView, impResult, IMP_SNAP_KEY, impSnaps, impSnapSave, 
    impWaText, exportImp };
  };
})(window.App = window.App || {});
