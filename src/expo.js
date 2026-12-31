/* معارض المركز: زوايا ومعايير تقييم ولجنة ومتقدمات، ثم استمارات المقيّمين وكشف المقابلة والنتيجة النهائية وكشف المقبولات.
   كل معرض قيد مستقل في قسم expos. لا أسماء في ملفات الموقع: تُدخَل أو تُستورد من ملف Word الخاص بالمعرض. الصفحة للمدير. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const list = () => { const s = App.store.get(); return (s.expos = Array.isArray(s.expos) ? s.expos : []); };
  const uid = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const latin = (v) => String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, ".").trim();
  const num = (v) => { const s = latin(v); return s === "" || !isFinite(+s) ? null : +s; };
  const round = (v) => Math.round(v * 100) / 100;
  const dmy = (d) => String(d || "").split("-").reverse().join("/");
  const norm = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, "");
  const CRITERIA = [["جودة التنفيذ والتشطيب", 3], ["التصميم والأصالة التراثية", 2], ["جودة الخامات", 2], ["التغليف والعرض", 1], ["التسعير والقابلية التسويقية", 1], ["الجاهزية والأثر الاجتماعي", 1]];
  const newCorner = (name) => ({ id: uid("c"), name: name || "زاوية جديدة", criteria: CRITERIA.map(([t, w]) => ({ t, w })), people: [] });
  const newPerson = (name, phone) => ({ id: uid("p"), name, phone: phone || "", tables: "", stands: "", accepted: false, scores: {} });
  const st = { open: "", corner: "", member: "", note: "", crit: false };

  const expo = () => list().find((x) => x.id === st.open) || null;
  const cornerOf = (e) => e.corners.find((c) => c.id === st.corner) || e.corners[0] || null;
  /* درجة عضو لمتقدمة: مجموع المعايير إن أُدخل منها شيء، وإلا الدرجة المباشرة */
  function memberTotal(p, m) {
    const s = (p.scores || {})[m]; if (!s) return null;
    const c = (s.c || []).map(num).filter((v) => v !== null);
    return c.length ? round(c.reduce((a, b) => a + b, 0)) : num(s.t);
  }
  function total(e, p) { const v = e.members.map((m) => memberTotal(p, m)).filter((x) => x !== null); return v.length ? round(v.reduce((a, b) => a + b, 0)) : null; }
  const maxOf = (c) => c.criteria.reduce((a, k) => a + (num(k.w) || 0), 0);
  function ranks(e, c) {
    const t = c.people.map((p) => total(e, p)), out = {};
    c.people.forEach((p, i) => { out[p.id] = t[i] === null ? "" : 1 + t.filter((x) => x !== null && x > t[i]).length; });
    return out;
  }
  /* المشاركات فعلاً: المقبولات إلا من اعتذرت عن الحضور */
  const joins = (p) => !!p.accepted && p.reply !== "no";
  const accepted = (e) => e.corners.reduce((a, c) => a.concat(c.people.filter(joins).map((p) => ({ corner: c.name, p }))), []);

  /* القبول التلقائي: أعلى «العدد المطلوب» مجموعاً في الزاوية. ما علّمته أو ألغيته بيدك (pin) يبقى،
     والمتعادلات عند الحد يُقبلن جميعاً. المعتذرة تبقى في مكانها، والبديلة (sub) تُقبل فوق العدد فلا تُخرج غيرها. لا يعمل قبل إدخال أي درجة، فيبقى كشف الملف المستورد كما هو. */
  function applyQuota(e, c) {
    const n = num(c.quota); if (n === null || n < 1) return { on: false };
    const t = new Map(c.people.map((p) => [p.id, total(e, p)]));
    const unscored = c.people.filter((p) => t.get(p.id) === null).length;
    if (unscored === c.people.length) return { on: true, waiting: true };
    const slots = Math.max(0, n - c.people.filter((p) => p.pin === true && !p.sub).length);
    const order = c.people.filter((p) => p.pin === undefined && !p.sub && t.get(p.id) !== null).map((p) => t.get(p.id)).sort((a, b) => b - a);
    const cut = !slots || !order.length ? null : order[Math.min(slots, order.length) - 1];
    c.people.forEach((p) => { p.accepted = p.sub ? true : p.pin !== undefined ? p.pin : cut !== null && t.get(p.id) !== null && t.get(p.id) >= cut; });
    return { on: true, unscored, count: c.people.filter(joins).length, n };
  }
  const applyAll = (e) => e.corners.forEach((c) => applyQuota(e, c));
  function quotaNote(e, c) {
    const r = applyQuota(e, c), pins = c.people.filter((p) => p.pin !== undefined).length;
    if (!r.on) return "اكتب العدد ليُعلَّم المقبولات تلقائياً حسب الترتيب، أو علّمهن بيدك.";
    const out = [r.waiting ? "يُعلَّم المقبولات تلقائياً عند إدخال الدرجات." : "مقبولة " + r.count + " من " + c.people.length + " حسب الترتيب."];
    if (r.count > r.n) out.push((c.people.some((p) => p.sub) ? "" : "تعادل عند الحد: ") + "المقبولات أكثر من " + r.n + ".");
    if (!r.waiting && r.unscored) out.push("بلا درجات بعد: " + r.unscored + ".");
    const no = c.people.filter((p) => p.accepted && p.reply === "no").length; if (no) out.push("اعتذرت عن الحضور: " + no + ".");
    if (pins) out.push("عدّلتَ بيدك: " + pins + ".");
    return out.join(" ");
  }

  /* تغيير معايير زاوية: إن بقي عددها ودرجاتها تبقى الدرجات التفصيلية، وإلا تُحفظ درجة كل عضو النهائية كما هي */
  function setCriteria(c, crit) {
    const same = crit.length === c.criteria.length && crit.every((k, i) => num(k.w) === num(c.criteria[i].w));
    if (!same) c.people.forEach((p) => Object.keys(p.scores || {}).forEach((m) => {
      const s = p.scores[m]; if (!(s.c || []).some((v) => num(v) !== null)) return;
      const t = memberTotal(p, m); delete s.c; s.t = t === null ? "" : String(t);
    }));
    c.criteria = crit.map((k) => ({ t: k.t, w: k.w }));
  }

  /* ===== المستندات ===== */
  const head = (e, c, title) => [{ kind: "title", text: title }, { kind: "title", text: "معرض «" + e.name + "»", sizePt: 14 }].concat(c ? [{ kind: "bold", text: "الزاوية: " + c.name }] : []);
  const pages = (e, one, make) => (one ? [one] : e.corners).filter((c) => c.people.length).reduce((out, c) => out.concat(out.length ? [{ kind: "pagebreak" }] : [], make(c)), []);
  const show = (v) => (v === null || v === undefined ? "" : String(v));

  function formBlocks(e, one) {
    const who = e.members.includes(st.member) ? st.member : "";
    return pages(e, one, (c) => {
      const rest = 0.68 / c.criteria.length;
      return head(e, c, "التقييم والمقابلات الشخصية").concat([
        { kind: "table", headers: ["م", "الاسم"].concat(c.criteria.map((k) => k.t + " (" + k.w + ")")), widths: [0.05, 0.27].concat(c.criteria.map(() => rest)), widthPt: 540, sizePt: 10, rowHeightTw: 460,
          align: ["center", "left"].concat(c.criteria.map(() => "center")),
          rows: c.people.map((p, i) => [String(i + 1), p.name].concat(c.criteria.map((k, j) => show(who && ((p.scores || {})[who] || {}).c ? p.scores[who].c[j] : "")))) },
        { kind: "para", text: "اسم عضو لجنة التقييم: " + (who || "……………………………………………") },
        { kind: "para", text: "التوقيع: ……………………………………………" },
      ]);
    });
  }
  function resultBlocks(e, one) {
    return pages(e, one, (c) => {
      const rest = e.members.length ? 0.52 / e.members.length : 0;
      const out = head(e, c, "التقييم النهائي للمتقدمات للمشاركة").concat([
        { kind: "table", headers: ["م", "الاسم"].concat(e.members, ["المجموع"]), widths: [0.05, e.members.length ? 0.33 : 0.85].concat(e.members.map(() => rest), [0.1]), widthPt: 540, sizePt: 10, rowHeightTw: 420,
          align: ["center", "left"].concat(e.members.map(() => "center"), ["center"]),
          rows: c.people.map((p, i) => [String(i + 1), p.name].concat(e.members.map((m) => show(memberTotal(p, m))), [show(total(e, p))])) },
        { kind: "para", text: "المجموع من " + maxOf(c) * e.members.length + " (" + e.members.length + " أعضاء × " + maxOf(c) + " درجات)", sizePt: 11 },
      ]);
      if (e.approver) out.push({ kind: "signature", lines: ["اعتماد " + e.approver, "……………………………………", e.approverTitle || ""] });
      return out;
    });
  }
  function attendBlocks(e, one) {
    return pages(e, one, (c) => head(e, c, "كشف حضور مقابلة").concat([
      { kind: "table", headers: ["م", "الاسم", "ساعة الحضور", "التوقيع"], widths: [0.07, 0.45, 0.2, 0.28], rowHeightTw: 560, align: ["center", "left", "center", "center"], rows: c.people.map((p, i) => [String(i + 1), p.name, "", ""]) },
    ]));
  }
  function acceptedBlocks(e) {
    const a = accepted(e); if (!a.length) return [];
    let n = 0, last = "";
    return head(e, null, "كشف أسماء صاحبات المشاريع المقبولة للمشاركة").concat([
      { kind: "table", headers: ["م", "اسم الزاوية", "الاسم رباعي", "رقم الجوال", "عدد الطاولات", "عدد الستاندات"], widths: [0.06, 0.2, 0.36, 0.16, 0.11, 0.11], widthPt: 530, sizePt: 11, rowHeightTw: 420,
        align: ["center", "left", "left", "center", "center", "center"],
        rows: a.map((x) => { const first = x.corner !== last; last = x.corner; n = first ? 1 : n + 1; return [String(n), first ? x.corner : "", x.p.name, x.p.phone, x.p.tables, x.p.stands]; }) },
      { kind: "para", text: "عدد المقبولات: " + a.length + " · الطاولات: " + a.reduce((s, x) => s + (num(x.p.tables) || 0), 0) + " · الستاندات: " + a.reduce((s, x) => s + (num(x.p.stands) || 0), 0) },
    ]);
  }
  /* مبيعات كل مشاركة بعد المعرض (بالشيكل) */
  const SALES = [["amount", "المبيعات (شيكل)"], ["pieces", "القطع المباعة"], ["orders", "طلبيات لاحقة"]];
  const sold = (p) => num((p.sales || {}).amount) !== null;
  function salesOf(rows) {
    const out = { entered: rows.filter(sold).length, amount: 0, pieces: 0, orders: 0 };
    rows.forEach((p) => SALES.forEach(([k]) => { out[k] = round(out[k] + (num((p.sales || {})[k]) || 0)); }));
    return out;
  }
  const sellers = (e) => e.corners.reduce((a, c) => a.concat(c.people.filter((p) => joins(p) || sold(p)).map((p) => ({ corner: c.name, p }))), []);
  function salesBlocks(e) {
    const all = sellers(e); if (!all.some((x) => sold(x.p))) return [];
    const by = e.corners.map((c) => [c.name, all.filter((x) => x.corner === c.name).map((x) => x.p)]).filter(([, l]) => l.length);
    const line = (name, l) => { const s = salesOf(l); return [name, String(l.length), String(s.entered), String(s.amount), String(s.pieces), String(s.orders)]; };
    return head(e, null, "تقرير مبيعات المعرض").concat([
      { kind: "table", headers: ["الزاوية", "المشاركات", "أُدخلت مبيعاتهن", "المبيعات (شيكل)", "القطع", "الطلبيات"], widths: [0.3, 0.13, 0.15, 0.18, 0.11, 0.13], widthPt: 530, sizePt: 11, align: ["left", "center", "center", "center", "center", "center"],
        rows: by.map(([n, l]) => line(n, l)).concat([line("الإجمالي", all.map((x) => x.p))]) },
      { kind: "title", text: "مبيعات كل مشاركة", sizePt: 13 },
      { kind: "table", headers: ["م", "الزاوية", "الاسم", "المبيعات (شيكل)", "القطع", "الطلبيات", "ملاحظات"], widths: [0.05, 0.17, 0.28, 0.14, 0.09, 0.09, 0.18], widthPt: 540, sizePt: 10, align: ["center", "left", "left", "center", "center", "center", "left"],
        rows: all.map((x, i) => { const s = x.p.sales || {}; return [String(i + 1), x.corner, x.p.name, show(s.amount), show(s.pieces), show(s.orders), show(s.note)]; }) },
    ]);
  }
  function salesCard(e) {
    const all = sellers(e), s = salesOf(all.map((x) => x.p));
    if (!all.length) return "";
    const inp = (p, k, v, cls) => '<input class="' + cls + '" data-xp-s="' + k + '" data-p="' + p.id + '" value="' + esc(v) + '"' + (cls === "xp-in" ? ' inputmode="decimal"' : "") + ">";
    return '<details class="card" id="xp-sales"' + (st.sales || s.entered ? " open" : "") + '><summary><b>💰 مبيعات المشاركات</b></summary><p class="cc-note" id="xp-sales-sum" role="status">' + esc(salesLine(e)) + '</p><div class="ar-grid-wrap"><table class="ar-grid xp-grid"><thead><tr><th>م</th><th>الزاوية</th><th>الاسم</th>' + SALES.map(([, t]) => "<th>" + t + "</th>").join("") + "<th>ملاحظات</th></tr></thead><tbody>"
      + all.map((x, i) => "<tr><td>" + (i + 1) + "</td><td>" + esc(x.corner) + "</td><td>" + esc(x.p.name) + "</td>" + SALES.map(([k]) => "<td>" + inp(x.p, k, (x.p.sales || {})[k], "xp-in") + "</td>").join("") + "<td>" + inp(x.p, "note", (x.p.sales || {}).note, "xp-name") + "</td></tr>").join("") + "</tbody></table></div></details>";
  }
  function salesLine(e) {
    const all = sellers(e), s = salesOf(all.map((x) => x.p));
    return "أُدخلت مبيعات " + s.entered + " من " + all.length + " · الإجمالي " + s.amount + " شيكلاً · " + s.pieces + " قطعة · " + s.orders + " طلبية لاحقة.";
  }
  /* معرض جديد بزوايا السابق ومعاييره ولجنته، بلا متقدمات ولا تاريخ */
  function clone(e) {
    const x = { id: uid("xp"), name: e.name + " (نسخة)", date: "", place: e.place, members: e.members.slice(), approver: e.approver, approverTitle: e.approverTitle, corners: e.corners.map((c) => Object.assign(newCorner(c.name), { criteria: c.criteria.map((k) => ({ t: k.t, w: k.w })), quota: c.quota })) };
    list().push(x); return x;
  }
  /* رسائل القبول والاعتذار: ينسخها المستخدم أو يصدّرها ويرسلها بنفسه. لا اعتذار لمن لم تُدخل درجتها */
  const MSGS = { ok: "السلام عليكم {الاسم}،\nيسرّنا إبلاغكم بقبول مشاركتكم في معرض «{المعرض}» ({الزاوية}) يوم {التاريخ} في {المكان}.\nنرجو تأكيد الحضور.\nمركز مسارات التمكين", no: "السلام عليكم {الاسم}،\nنشكركم على التقدم للمشاركة في معرض «{المعرض}». نعتذر عن عدم تمكننا من قبول مشاركتكم هذه المرة لمحدودية الأماكن، ونأمل مشاركتكم في معارض قادمة.\nمركز مسارات التمكين" };
  const msgText = (k) => ((App.store.get().expoMsgs || {})[k]) || MSGS[k];
  function replies(e) {   // حسب ترتيب الزوايا، والمقبولات أولاً في كل زاوية
    applyAll(e); const pos = new Map(e.corners.map((c, i) => [c.name, i]));
    return e.corners.reduce((a, c) => a.concat(c.people.map((p) => ({ p, corner: c.name, kind: p.accepted ? "ok" : total(e, p) !== null ? "no" : "" }))), []).filter((x) => x.kind).sort((a, b) => pos.get(a.corner) - pos.get(b.corner) || (a.kind === "ok" ? 0 : 1) - (b.kind === "ok" ? 0 : 1)).map((x) => Object.assign(x, { sent: (x.p.sent || {})[x.kind] || "", phone: App.visits.phone(x.p.phone), text: [["{الاسم}", x.p.name], ["{المعرض}", e.name], ["{الزاوية}", x.corner], ["{التاريخ}", dmy(e.date)], ["{المكان}", e.place]].reduce((t, [k, v]) => t.split(k).join(v || ""), msgText(x.kind)) }));
  }
  /* متابعة الإرسال والرد: p.sent = {ok|no: تاريخ}، وp.reply = yes|no|none (فارغ: بانتظار الرد)، وp.sub = المعتذرة التي حلّت محلها */
  const REPLY = [["", "بانتظار الرد"], ["yes", "أكدت"], ["no", "اعتذرت"], ["none", "لم ترد"]], replyName = (p) => (REPLY.find(([k]) => k === (p.reply || "")) || REPLY[0])[1];
  const VIEWS = { "": ["كل الرسائل", () => true], unsent: ["لم تُرسل بعد", (x) => !x.sent && !(x.kind === "ok" && x.p.reply === "no")], wait: ["بانتظار الرد أو لم ترد", (x) => x.kind === "ok" && (!x.p.reply || x.p.reply === "none")], yes: ["أكدت الحضور", (x) => x.kind === "ok" && x.p.reply === "yes"], no: ["اعتذرت عن الحضور", (x) => x.kind === "ok" && x.p.reply === "no"] };
  const today = () => { const d = new Date(), z = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };
  const shown = (e) => replies(e).filter((VIEWS[st.view] || VIEWS[""])[1]);
  const vacancies = (c) => c.people.filter((p) => p.accepted && p.reply === "no" && !c.people.some((s) => s.sub === p.id));
  /* الاحتياط: غير المقبولات ذوات الدرجات من الأعلى، دون من ألغيتَ قبولها بيدك */
  const reserve = (e, c) => c.people.filter((p) => !p.accepted && p.pin !== false && p.reply !== "no" && total(e, p) !== null).sort((a, b) => total(e, b) - total(e, a));
  function substitute(e, id) {
    const c = e.corners.find((k) => k.people.some((p) => p.id === id)), v = c && vacancies(c)[0], p = c && reserve(e, c).find((x) => x.id === id);
    if (!v || !p) return null;
    p.sub = v.id; p.accepted = true; delete p.reply; applyQuota(e, c); return { p, v };
  }
  function confirmRows(e) {
    return e.corners.filter((c) => c.people.some((p) => p.accepted)).map((c) => { const a = c.people.filter((p) => p.accepted), n = (f) => a.filter(f).length;
      return { corner: c.name, all: a.length, sent: n((p) => (p.sent || {}).ok), yes: n((p) => p.reply === "yes"), no: n((p) => p.reply === "no"), none: n((p) => p.reply === "none"), wait: n((p) => !p.reply), open: vacancies(c).length }; });
  }
  const CONF = [["corner", "الزاوية"], ["all", "المقبولات"], ["sent", "أُرسلت لهن"], ["yes", "أكدن"], ["no", "اعتذرن"], ["none", "لم يردن"], ["wait", "بانتظار الرد"], ["open", "مكان شاغر"]];
  const confTotal = (rows) => CONF.reduce((o, [k]) => { o[k] = k === "corner" ? "الإجمالي" : rows.reduce((a, r) => a + r[k], 0); return o; }, {});
  function confirmBlocks(e) {
    const rows = confirmRows(e); if (!rows.length) return [];
    const nameOf = (c, id) => (c.people.find((p) => p.id === id) || {}).name || "", list2 = e.corners.reduce((a, c) => a.concat(c.people.filter((p) => p.accepted).map((p) => ({ c, p }))), []);
    return head(e, null, "كشف تأكيد الحضور").concat([
      { kind: "table", headers: CONF.map(([, t]) => t), widths: [0.26, 0.11, 0.11, 0.1, 0.1, 0.1, 0.11, 0.11], widthPt: 540, sizePt: 10, align: ["left"].concat(CONF.slice(1).map(() => "center")), rows: rows.concat([confTotal(rows)]).map((r) => CONF.map(([k]) => String(r[k]))) },
      { kind: "title", text: "المقبولات وردودهن", sizePt: 13 },
      { kind: "table", headers: ["م", "الزاوية", "الاسم", "رقم الجوال", "أُرسلت", "الرد"], widths: [0.05, 0.2, 0.31, 0.15, 0.13, 0.16], widthPt: 540, sizePt: 10, align: ["center", "left", "left", "center", "center", "center"],
        rows: list2.map(({ c, p }, i) => [String(i + 1), c.name, p.name + (p.sub ? " (بديلة عن " + nameOf(c, p.sub) + ")" : ""), p.phone, dmy((p.sent || {}).ok), replyName(p)]) },
    ]);
  }
  function confirmCard(e) {
    const rows = confirmRows(e); if (!rows.length) return "";
    const line = (r, tag) => "<tr>" + CONF.map(([k]) => "<" + tag + ">" + (k === "open" && r[k] ? '<span class="vs-st late">' + r[k] + "</span>" : esc(r[k])) + "</" + tag + ">").join("") + "</tr>";
    const need = e.corners.filter((c) => vacancies(c).length).map((c) => { const r = reserve(e, c);
      return '<div class="xp-note"><b>' + esc(c.name) + ":</b> اعتذرت " + vacancies(c).map((p) => "«" + esc(p.name) + "»").join(" و") + ". " + (r.length ? "الاحتياط حسب الدرجة:" + r.slice(0, 3).map((p) => '<div class="xp-res"><span>' + esc(p.name) + " <small>(" + show(total(e, p)) + ((p.sent || {}).no ? "، أُرسل لها اعتذار من المركز في " + dmy(p.sent.no) : "") + ")</small></span> " + btn("sub", "اقبلها بديلة", "", ' data-p="' + p.id + '"') + "</div>").join("") : "لا متقدمة أخرى بدرجة في هذه الزاوية.") + "</div>"; }).join("");
    return '<details class="card" id="xp-conf"' + (st.conf === false ? "" : " open") + "><summary><b>✅ تأكيد الحضور وقائمة الاحتياط</b></summary>" + need + '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr>' + CONF.map(([, t]) => "<th>" + t + "</th>").join("") + "</tr></thead><tbody>" + rows.map((r) => line(r, "td")).join("") + (rows.length > 1 ? line(confTotal(rows), "th") : "") + '</tbody></table></div><p class="cc-note">سجّل رد كل مقبولة في جدول الرسائل أعلاه. من تعتذر تخرج من كشف المقبولات، ولا تدخل بديلتها إلا بضغطتك.</p></details>';
  }
  function repliesCard(e) {
    const every = replies(e), all = shown(e), good = (x) => App.visits.goodPhone(x.phone); if (!e.corners.some((c) => c.people.length)) return "";
    const ta = (k, t) => '<label class="field xa-wide"><span>' + t + '</span><textarea rows="4" data-xp-msg="' + k + '">' + esc(msgText(k)) + "</textarea></label>";
    return '<details class="card" id="xp-msgs"' + (st.msgs ? " open" : "") + "><summary><b>✉️ رسائل القبول والاعتذار ومتابعتها</b></summary>" + (e.date && e.place ? "" : '<p class="xp-note">اكتب تاريخ المعرض ومكانه أولاً: يظهران في رسالة القبول.</p>') + '<div class="xa-grid">' + ta("ok", "رسالة القبول") + ta("no", "رسالة الاعتذار") + '</div><p class="cc-note">يُستبدل {الاسم} و{المعرض} و{الزاوية} و{التاريخ} و{المكان} تلقائياً. الإرسال بيدك، ومن لم تُدخل درجتها لا رسالة لها.</p><div class="btn-row"><label class="xp-view">اعرض: <select id="xp-view">' + Object.keys(VIEWS).map((k) => '<option value="' + k + '"' + (k === (st.view || "") ? " selected" : "") + ">" + VIEWS[k][0] + " (" + every.filter(VIEWS[k][1]).length + ")</option>").join("") + "</select></label>" + btn("msg-xl", "⬇️ Excel للمعروض: الجوال ونص الرسالة", "small", all.length ? "" : " disabled") + btn("sent-all", "علّم المعروض «أُرسلت»", "", all.some((x) => !x.sent && good(x)) ? "" : " disabled") + "</div>"
      + (all.length ? '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>م</th><th>الزاوية</th><th>الاسم</th><th>الرسالة</th><th></th><th>أُرسلت</th><th>رد المقبولة</th></tr></thead><tbody>' + all.map((x, i) => "<tr><td>" + (i + 1) + "</td><td>" + esc(x.corner) + "</td><td>" + esc(x.p.name) + '</td><td><span class="vs-st ' + (x.kind === "ok" ? "done" : "late") + '">' + (x.kind === "ok" ? "قبول" : "اعتذار") + "</span></td><td>" + btn("msg-copy", "نسخ", "", ' data-p="' + x.p.id + '"') + (good(x) ? ' <a class="btn secondary small" target="_blank" rel="noopener" href="https://wa.me/' + App.ccUtil.waIntl(x.phone, "970") + "?text=" + encodeURIComponent(x.text) + '">واتساب</a>' : ' <small class="cc-note">بلا جوال صالح</small>') + '</td><td><label class="xp-sent"><input type="checkbox" data-xp-sent="' + x.kind + '" data-p="' + x.p.id + '" aria-label="أُرسلت"' + (x.sent ? " checked" : "") + "> <small>" + dmy(x.sent) + "</small></label></td><td>" + (x.kind === "ok" ? '<select class="xp-reply" data-xp-reply="' + x.p.id + '" aria-label="رد المقبولة">' + REPLY.map(([k, t]) => '<option value="' + k + '"' + (k === (x.p.reply || "") ? " selected" : "") + ">" + t + "</option>").join("") + "</select>" : "—") + "</td></tr>").join("") + "</tbody></table></div>" : every.length ? '<p class="cc-note">لا رسائل بهذا الاختيار.</p>' : "") + "</details>";
  }
  async function repliesExcel(e, rows) {   // لا رسالة قبول لمن اعتذرت عن الحضور
    const all = (rows || replies(e)).filter((x) => !(x.kind === "ok" && x.p.reply === "no")), ok = all.filter((x) => App.visits.goodPhone(x.phone)), wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("الرسائل", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["م", "اسم الزاوية", "الاسم", "رقم الجوال", "نوع الرسالة", "نص الرسالة"]); ok.forEach((x, i) => ws.addRow([i + 1, x.corner, x.p.name, x.phone, x.kind === "ok" ? "قبول" : "اعتذار", x.text])); ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = [6, 34, 32, 14, 12, 90][i]; }); ws.autoFilter = "A1:F1";
    App.ui.download(App.docRender.cleanFileName("رسائل معرض " + e.name) + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    if (ok.length < all.length) App.ui.toast("بلا رسالة لعدم صلاحية الجوال: " + (all.length - ok.length));
  }
  /* نص النتائج في «الأنشطة الخارجية» (فيدخل تقارير الإنجاز) */
  function resultsText(e) {
    const n = accepted(e).length, s = salesOf(sellers(e).map((x) => x.p));
    return [n ? "مشاركة " + n + " من صاحبات المشاريع" : "", s.entered ? "مبيعات " + s.amount + " شيكلاً" + (s.pieces ? " (" + s.pieces + " قطعة)" : "") + (s.orders ? " و" + s.orders + " طلبية لاحقة" : "") : ""].filter(Boolean).join("، ");
  }
  function syncActivity(e) {
    const a = (App.store.get().activities || []).find((x) => x.id === "xa-" + e.id);
    if (a) a.results = resultsText(e);
  }

  const DOCS = { forms: ["استمارات المقيّمين", formBlocks], attend: ["كشف حضور المقابلة", attendBlocks], result: ["النتيجة النهائية", resultBlocks], accepted: ["كشف المقبولات", acceptedBlocks], confirm: ["كشف تأكيد الحضور", confirmBlocks], sales: ["تقرير المبيعات", salesBlocks] };
  async function output(kind, how) {
    const e = expo(); if (!e || !DOCS[kind]) return;
    applyAll(e);
    const blocks = DOCS[kind][1](e);
    if (!blocks.length) return App.ui.toast(kind === "accepted" || kind === "confirm" ? "علّم المقبولات أولاً" : kind === "sales" ? "أدخل المبيعات أولاً" : "لا متقدمات بعد");
    const name = App.docRender.cleanFileName(DOCS[kind][0] + " - معرض " + e.name);
    if (how === "pdf") return App.docRender.exportPdf(blocks, name);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (x) { /* يُحمَّل عند الحاجة */ }
    return App.docRender.exportWord(blocks, name);
  }

  /* ===== الاستيراد من ملف Word بالنماذج ===== */
  function readDocx(xml) {
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const doc = new DOMParser().parseFromString(xml, "application/xml"), body = doc.getElementsByTagNameNS(W, "body")[0];
    if (!body) throw new Error("ملف Word غير مقروء");
    const text = (el) => [...el.getElementsByTagNameNS(W, "p")].concat(el.localName === "p" ? [el] : []).map((p) => [...p.getElementsByTagNameNS(W, "t")].map((t) => t.textContent).join("")).join(" ").replace(/\s+/g, " ").trim();
    return [...body.children].map((el) => el.localName === "p" ? { p: text(el) }
      : el.localName === "tbl" ? { rows: [...el.children].filter((x) => x.localName === "tr").map((tr) => [...tr.children].filter((x) => x.localName === "tc").map(text)) } : null).filter(Boolean);
  }
  function parse(items) {
    const e = { id: uid("xp"), name: "", date: "", place: "", members: [], approver: "", approverTitle: "", corners: [] }, warn = [];
    let cur = null, wantTitle = false;
    const corner = (name) => {
      let c = e.corners.find((x) => norm(x.name) === norm(name));
      if (!c) { c = newCorner(name); e.corners.push(c); }
      return c;
    };
    const find = (c, name) => c.people.find((p) => norm(p.name) === norm(name));
    items.forEach((it) => {
      if (it.p !== undefined) {
        const t = it.p; if (!t) return;
        const x = t.match(/معرض\s*«([^»]+)»/); if (x && !e.name) e.name = x[1].trim();
        const z = t.match(/^الزاوية[^:：]*[:：]\s*(.+)$/); if (z) cur = corner(z[1].trim());
        const a = t.match(/^اعتماد\s+(.+)$/); if (a && !e.approver) { e.approver = a[1].trim(); wantTitle = true; return; }
        if (wantTitle && /رئيس|مدير/.test(t)) { e.approverTitle = t.replace(/^[.…\s]+/, ""); wantTitle = false; }
        return;
      }
      const h = it.rows[0] || [], body = it.rows.slice(1);
      const col = (re) => h.findIndex((x) => re.test(x)), iName = col(/الاسم/), iPhone = col(/الجوال|الهاتف/);
      if (iName < 0) return;
      if (iPhone >= 0) {   // كشف المقبولات
        const iCorner = col(/الزاوية/), iT = col(/الطاولات/), iS = col(/الستاند/);
        let c = cur;
        body.forEach((r) => {
          if (iCorner >= 0 && r[iCorner]) c = corner(r[iCorner]);
          const name = r[iName]; if (!name || !c) return;
          let p = find(c, name);
          if (!p) {
            const other = e.corners.find((k) => k !== c && find(k, name));
            warn.push("«" + name + "» في كشف المقبولات بزاوية «" + c.name + "» وليست في جدول تقييمها" + (other ? " (وردت في «" + other.name + "»)" : ""));
            p = newPerson(name); c.people.push(p);
          }
          p.accepted = true; p.phone = r[iPhone] || p.phone; if (iT >= 0) p.tables = r[iT] || ""; if (iS >= 0) p.stands = r[iS] || "";
        });
        return;
      }
      if (!cur) return;
      if (h.some((x) => /المجموع/.test(x))) {   // النتيجة النهائية: أسماء أعضاء اللجنة
        const m = h.slice(iName + 1, col(/المجموع/)).filter(Boolean);
        if (m.length && !e.members.length) e.members = m;
      }
      const w = body[0] && !body[0][iName] ? body[0].slice(iName + 1) : null;   // صف الدرجات القصوى
      if (w && w.some((v) => num(v) !== null)) cur.criteria = h.slice(iName + 1).map((t, i) => ({ t, w: num(w[i]) || 1 })).filter((k) => k.t);
      body.forEach((r) => {
        const name = r[iName]; if (!name) return;
        if (!find(cur, name)) cur.people.push(newPerson(name));
        else if (w && !warn.some((x) => x.includes(name))) warn.push("«" + name + "» مكررة في زاوية «" + cur.name + "» فأُدخلت مرة واحدة");
      });
    });
    if (!e.name) e.name = "معرض جديد";
    e.corners.forEach((c) => { const n = c.people.filter((p) => p.accepted).length; if (n) c.quota = String(n); });
    return { expo: e, warn };
  }
  function add(res) {
    const l = list(), i = l.findIndex((x) => norm(x.name) === norm(res.expo.name));
    if (i >= 0 && !window.confirm("يوجد معرض بالاسم نفسه «" + res.expo.name + "». استبداله بما في الملف؟ تضيع درجاته ومقبولاته المسجّلة.")) return false;
    if (i >= 0) { res.expo.id = l[i].id; res.expo.date = l[i].date; res.expo.place = l[i].place; l[i] = res.expo; } else l.push(res.expo);
    st.open = res.expo.id; st.corner = ""; st.member = ""; st.note = res.warn.join("\n");
    App.store.save(); render();
    return true;
  }
  async function importFile(file) {
    try {
      if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
      const z = await window.JSZip.loadAsync(await file.arrayBuffer()), f = z.file("word/document.xml");
      if (!f) throw new Error("ليس ملف Word ‏(docx)");
      const res = parse(readDocx(await f.async("string")));
      if (!res.expo.corners.length) throw new Error("لم أجد زوايا في الملف (سطر يبدأ بـ«الزاوية …:» يليه جدول الأسماء)");
      add(res);
    } catch (e) { console.error(e); App.ui.toast("تعذّر الاستيراد: " + e.message); }
  }

  /* يدخل المعرض «الأنشطة الخارجية» فيظهر في تقارير الإنجاز */
  function toActivity(e) {
    if (!e.date) { App.ui.toast("اكتب تاريخ المعرض أولاً"); return false; }
    const s = App.store.get(); s.activities = Array.isArray(s.activities) ? s.activities : [];
    const id = "xa-" + e.id, n = accepted(e).length, i = s.activities.findIndex((a) => a.id === id);
    const rec = Object.assign({ id, type: "معرض", photos: [], createdAt: new Date().toISOString() }, s.activities[i], { title: e.name, date: e.date, place: e.place, people: n ? String(n) : "",
      details: "معرض بزوايا: " + e.corners.map((c) => c.name).join("، "), results: resultsText(e) });
    if (i >= 0) s.activities[i] = rec; else s.activities.push(rec);
    App.store.save(); App.ui.toast("أُضيف إلى الأنشطة الخارجية، ويدخل تقارير الإنجاز");
    return true;
  }

  /* ===== الواجهة ===== */
  const field = (k, label, v, type) => '<label class="field"><span>' + label + '</span><input type="' + (type || "text") + '" data-xp-e="' + k + '" value="' + esc(v) + '"></label>';
  const btn = (a, t, cls, extra) => '<button type="button" class="btn ' + (cls || "secondary small") + '" data-xp="' + a + '"' + (extra || "") + ">" + t + "</button>";

  function index() {
    const l = list();
    return '<div class="card"><div class="btn-row">' + btn("new", "➕ معرض جديد", "navy") + '<label class="btn secondary">📥 استيراد من ملف Word<input type="file" id="xp-file" accept=".docx" hidden></label></div>'
      + '<p class="cc-note">الاستيراد يقرأ الزوايا ومعاييرها وأسماء المتقدمات ولجنة التقييم وكشف المقبولات من ملف النماذج نفسه.</p></div>'
      + (l.length ? l.slice().reverse().map((e) => '<div class="card"><div class="xa-head"><h3>' + esc(e.name) + '</h3><span class="xa-tag">' + e.corners.length + " زوايا</span></div><p class=\"cc-note\">" + esc([dmy(e.date), e.place, e.corners.reduce((a, c) => a + c.people.length, 0) + " متقدمة", accepted(e).length + " مقبولة"].filter(Boolean).join(" · ")) + '</p><div class="btn-row">' + btn("open", "فتح", "small", ' data-id="' + esc(e.id) + '"') + btn("clone", "نسخ لمعرض جديد", "", ' data-id="' + esc(e.id) + '"') + btn("del", "حذف", "", ' data-id="' + esc(e.id) + '"') + "</div></div>").join("")
        : '<div class="card"><p class="cc-note">لا معارض بعد.</p></div>');
  }

  function scoreTable(e, c) {
    const rk = ranks(e, c), who = e.members.includes(st.member) ? st.member : "";
    const cols = who ? c.criteria.map((k) => esc(k.t) + "<br><small>من " + esc(k.w) + "</small>") : e.members.map(esc);
    const cell = (p, i) => {
      if (who) { const v = (((p.scores || {})[who] || {}).c || [])[i]; return '<input class="xp-in" inputmode="decimal" data-xp-c="' + i + '" data-p="' + p.id + '" value="' + esc(v) + '">'; }
      const m = e.members[i], s = (p.scores || {})[m], detail = s && (s.c || []).some((v) => num(v) !== null);
      return '<input class="xp-in" inputmode="decimal" data-xp-m="' + i + '" data-p="' + p.id + '" value="' + esc(detail ? memberTotal(p, m) : (s || {}).t) + '"' + (detail ? ' readonly title="محسوبة من المعايير: عدّلها من الإدخال التفصيلي"' : "") + ">";
    };
    const inp = (p, k, v, cls) => '<input class="' + cls + '" data-xp-p="' + k + '" data-p="' + p.id + '" value="' + esc(v) + '">';
    return '<div class="ar-grid-wrap"><table class="ar-grid xp-grid"><thead><tr><th>م</th><th>الاسم</th><th>الجوال</th>' + cols.map((h) => "<th>" + h + "</th>").join("") + "<th>المجموع</th><th>الترتيب</th><th>مقبولة</th><th>طاولات</th><th>ستاندات</th><th></th></tr></thead><tbody>"
      + c.people.map((p, n) => "<tr><td>" + (n + 1) + "</td><td>" + inp(p, "name", p.name, "xp-name") + "</td><td>" + inp(p, "phone", p.phone, "xp-phone") + "</td>" + cols.map((x, i) => "<td>" + cell(p, i) + "</td>").join("")
        + '<td class="xp-total" data-t="' + p.id + '">' + show(total(e, p)) + '</td><td data-r="' + p.id + '">' + rk[p.id] + '</td><td><input type="checkbox" data-xp-ok="' + p.id + '" aria-label="مقبولة"' + (p.accepted ? " checked" : "") + ">" + (p.accepted && p.reply === "no" ? "<br><small>اعتذرت</small>" : p.sub ? "<br><small>بديلة</small>" : "") + "</td><td>" + inp(p, "tables", p.tables, "xp-in") + "</td><td>" + inp(p, "stands", p.stands, "xp-in") + '</td><td><button type="button" class="conv-link" data-xp="rm-person" data-p="' + p.id + '" aria-label="حذف ' + esc(p.name) + '">✕</button></td></tr>').join("")
      + "</tbody></table></div>";
  }

  function detail(e) {
    const c = cornerOf(e);
    const crit = c ? c.criteria.map((k) => k.t + " | " + k.w).join("\n") : "";
    return '<div class="card"><div class="btn-row">' + btn("back", "← كل المعارض") + btn("activity", "أضفه إلى الإنجازات") + '</div><h3>' + esc(e.name) + "</h3>"
      + (st.note ? '<div class="xp-note" role="status"><b>راجع ما في الملف:</b><br>' + esc(st.note).replace(/\n/g, "<br>") + " " + btn("note-x", "تم") + "</div>" : "")
      + "<details" + (e.date && e.members.length ? "" : " open") + '><summary>بيانات المعرض ولجنة التقييم</summary><div class="xa-grid">' + field("name", "اسم المعرض", e.name) + field("date", "التاريخ", e.date, "date") + field("place", "المكان", e.place)
      + field("approver", "اعتماد (الاسم)", e.approver) + field("approverTitle", "صفة المعتمِد", e.approverTitle)
      + '<label class="field xa-wide"><span>أعضاء لجنة التقييم (اسم في كل سطر)</span><textarea rows="4" data-xp-e="members">' + esc(e.members.join("\n")) + "</textarea></label></div></details></div>"
      + '<div class="card"><div class="xp-tabs" role="tablist">' + e.corners.map((k) => '<button type="button" role="tab" class="ar-tab" aria-selected="' + (c && k.id === c.id) + '" data-xp="corner" data-id="' + k.id + '">' + esc(k.name) + " <b>" + k.people.length + "</b></button>").join("") + btn("add-corner", "+ زاوية") + "</div>"
      + (c ? '<details class="xp-crit" id="xp-crit"' + (st.crit ? " open" : "") + "><summary>✏️ معايير التقييم لهذه الزاوية (من " + maxOf(c) + ') — تظهر في استمارة المقيّمين</summary><label class="field"><span>اسم الزاوية</span><input data-xp-k="name" value="' + esc(c.name) + '"></label><label class="field"><span>المعايير: سطر لكل معيار، بصيغة «المعيار | الدرجة القصوى»</span><textarea rows="6" data-xp-k="criteria">' + esc(crit) + "</textarea></label>" + (e.corners.length > 1 ? btn("crit-all", "طبّق هذه المعايير على كل زوايا المعرض") + " " : "") + btn("rm-corner", "حذف هذه الزاوية") + "</details>"
        + '<label class="field"><span>عدد المقبولات في هذه الزاوية</span><input type="number" min="0" data-xp-k="quota" value="' + esc(c.quota) + '"></label><p class="cc-note" id="xp-quota" role="status">' + esc(quotaNote(e, c)) + "</p>" + (c.people.some((p) => p.pin !== undefined) && num(c.quota) ? btn("unpin", "ألغِ تعديلاتي وأعد الترتيب التلقائي") : "")
        + '<label class="field"><span>إدخال الدرجات</span><select id="xp-member"><option value="">الدرجة النهائية لكل عضو</option>' + e.members.map((m) => '<option value="' + esc(m) + '"' + (m === st.member ? " selected" : "") + ">تفصيلي بالمعايير: " + esc(m) + "</option>").join("") + "</select></label>"
        + (c.people.length ? scoreTable(e, c) : '<p class="cc-note">لا متقدمات في هذه الزاوية بعد.</p>')
        + '<label class="field"><span>إضافة متقدمات (اسم في كل سطر)</span><textarea rows="2" id="xp-new"></textarea></label>' + btn("add-people", "أضف") : "")
      + "</div>"
      + repliesCard(e) + confirmCard(e) + salesCard(e)
      + '<div class="card"><h3>المستندات على الترويسة</h3>' + Object.keys(DOCS).map((k) => '<div class="xp-doc"><span>' + DOCS[k][0] + "</span>" + btn("doc", "Word", "", ' data-k="' + k + '" data-h="word"') + btn("doc", "PDF", "", ' data-k="' + k + '" data-h="pdf"') + (k === "forms" && c ? " " + btn("crit", "✏️ تعديل المعايير") : "") + "</div>").join("")
      + '<p class="cc-note">تشمل كل الزوايا، كل زاوية في صفحة. اختيار عضو في «إدخال الدرجات» يضع اسمه ودرجاته على استمارته.</p></div>';
  }

  function render() {
    const box = $("xp-body"); if (!box) return;
    const e = expo(); if (e) applyAll(e); box.innerHTML = e ? detail(e) : index();
  }

  function refreshTotals(e, c) {
    const rk = ranks(e, c), box = $("xp-body");
    c.people.forEach((p) => {
      const t = box.querySelector('[data-t="' + p.id + '"]'), r = box.querySelector('[data-r="' + p.id + '"]');
      if (t) t.textContent = show(total(e, p)); if (r) r.textContent = rk[p.id];
    });
    const note = $("xp-quota"); if (note) note.textContent = quotaNote(e, c);
    c.people.forEach((p) => { const k = box.querySelector('[data-xp-ok="' + p.id + '"]'); if (k) k.checked = !!p.accepted; });
  }

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest && ev.target.closest("#view-expos [data-xp]"); if (!b) return;
    const a = b.dataset.xp, e = expo(), c = e && cornerOf(e);
    if (a === "new") { const x = { id: uid("xp"), name: "معرض جديد", date: "", place: "", members: [], approver: "", approverTitle: "", corners: [newCorner("الزاوية الأولى")] }; list().push(x); st.open = x.id; st.corner = ""; st.note = ""; App.store.save(); return render(); }
    if (a === "open") { st.open = b.dataset.id; st.corner = ""; st.member = ""; st.note = ""; return render(); }
    if (a === "clone") { const y = list().find((z) => z.id === b.dataset.id); if (!y) return; const x = clone(y); st.open = x.id; st.corner = ""; st.member = ""; st.note = ""; App.store.save(); render(); return App.ui.toast("نُسخ المعرض: غيّر اسمه وتاريخه"); }
    if (a === "del") { const x = list().find((y) => y.id === b.dataset.id); if (x && window.confirm("حذف معرض «" + x.name + "» بكل أسمائه ودرجاته؟")) { list().splice(list().indexOf(x), 1); App.store.save(); render(); } return; }
    if (!e) return;
    if (a === "back") { st.open = ""; st.note = ""; return render(); }
    if (a === "note-x") { st.note = ""; return render(); }
    if (a === "msg-xl") return e.date && e.place ? repliesExcel(e, shown(e)) : App.ui.toast("اكتب تاريخ المعرض ومكانه أولاً");
    if (a === "msg-copy") { const x = replies(e).find((y) => y.p.id === b.dataset.p); return x && navigator.clipboard.writeText(x.text).then(() => App.ui.toast("نُسخت الرسالة"), () => App.ui.toast("تعذّر النسخ")); }
    if (a === "sent-all") {
      const l = shown(e).filter((x) => !x.sent && App.visits.goodPhone(x.phone)); if (!l.length || !window.confirm("تعليم " + l.length + " رسالة «أُرسلت» بتاريخ اليوم؟")) return;
      l.forEach((x) => { x.p.sent = Object.assign({}, x.p.sent, { [x.kind]: today() }); }); App.store.save(); return render();
    }
    if (a === "sub") { const r = substitute(e, b.dataset.p); if (!r) return; syncActivity(e); App.store.save(); render(); return App.ui.toast("قُبلت «" + r.p.name + "» بديلة: أرسل لها رسالة القبول"); }
    if (a === "activity") { applyAll(e); return toActivity(e); }
    if (a === "doc") return output(b.dataset.k, b.dataset.h);
    if (a === "corner") { st.corner = b.dataset.id; return render(); }
    if (a === "add-corner") { const k = newCorner("زاوية " + (e.corners.length + 1)); if (c) setCriteria(k, c.criteria); e.corners.push(k); st.corner = k.id; App.store.save(); return render(); }
    if (!c) return;
    if (a === "rm-corner") { if (window.confirm("حذف زاوية «" + c.name + "» بمتقدماتها ودرجاتها؟")) { e.corners.splice(e.corners.indexOf(c), 1); st.corner = ""; App.store.save(); render(); } return; }
    if (a === "add-people") {
      const names = String($("xp-new").value || "").split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
      names.forEach((n) => { if (!c.people.some((p) => norm(p.name) === norm(n))) c.people.push(newPerson(n)); });
      if (names.length) { App.store.save(); render(); }
      return;
    }
    if (a === "crit") { st.crit = true; render(); const d = $("xp-crit"); if (d) d.scrollIntoView({ block: "center" }); return; }
    if (a === "crit-all") { if (!window.confirm("تحلّ معايير «" + c.name + "» محل معايير كل الزوايا في هذا المعرض. متابعة؟")) return; e.corners.forEach((k) => { if (k !== c) setCriteria(k, c.criteria); }); applyAll(e); App.store.save(); App.ui.toast("طُبّقت المعايير على كل الزوايا"); return render(); }
    if (a === "unpin") { c.people.forEach((p) => { delete p.pin; }); applyQuota(e, c); App.store.save(); return render(); }
    if (a === "rm-person") { const p = c.people.find((x) => x.id === b.dataset.p); if (p && window.confirm("حذف «" + p.name + "» من الزاوية؟")) { c.people.splice(c.people.indexOf(p), 1); applyQuota(e, c); App.store.save(); render(); } }
  });

  document.addEventListener("change", (ev) => {
    const t = ev.target; if (!t || !t.closest || !t.closest("#view-expos")) return;
    if (t.id === "xp-file") { const f = t.files[0]; t.value = ""; if (f) importFile(f); return; }
    const e = expo(); if (!e) return;
    const c = cornerOf(e), d = t.dataset;
    if (d.xpS) {
      const p = e.corners.reduce((a, k) => a.concat(k.people), []).find((x) => x.id === d.p); if (!p) return;
      let v = t.value.trim();
      if (d.xpS !== "note" && v !== "") { if (num(v) === null || num(v) < 0) { App.ui.toast("اكتب رقماً"); v = ""; } else v = String(num(v)); t.value = v; }
      p.sales = Object.assign({}, p.sales, { [d.xpS]: v }); syncActivity(e); App.store.save();
      const sum = $("xp-sales-sum"); if (sum) sum.textContent = salesLine(e);
      return;
    }
    if (t.id === "xp-view") { st.view = t.value; return render(); }
    if (d.xpSent || d.xpReply) {
      const id = d.p || d.xpReply, k = e.corners.find((y) => y.people.some((z) => z.id === id)), p = k && k.people.find((z) => z.id === id); if (!p) return;
      if (d.xpSent) { p.sent = Object.assign({}, p.sent); if (t.checked) p.sent[d.xpSent] = today(); else delete p.sent[d.xpSent]; }
      else {
        const s = p.reply === "no" && t.value !== "no" && k.people.find((z) => z.sub === p.id);
        if (t.value) p.reply = t.value; else delete p.reply;
        syncActivity(e); if (s) App.ui.toast("«" + s.name + "» مقبولة بديلة عنها: ألغِ قبولها إن لم يبقَ لها مكان");
      }
      App.store.save(); render();
      const f = document.querySelector(d.xpSent ? '#xp-msgs [data-xp-sent][data-p="' + id + '"]' : '#xp-msgs [data-xp-reply="' + id + '"]'); if (f) f.focus({ preventScroll: true });
      return;
    }
    if (d.xpMsg) { const s = App.store.get(); s.expoMsgs = Object.assign({}, s.expoMsgs, { [d.xpMsg]: t.value.trim() }); App.store.save(); return render(); }
    if (t.id === "xp-member") { st.member = t.value; return render(); }
    if (d.xpE) {
      if (d.xpE === "members") e.members = t.value.split("\n").map((x) => x.trim()).filter((x, i, a) => x && a.indexOf(x) === i);
      else e[d.xpE] = t.value.trim();
      App.store.save(); return d.xpE === "members" || d.xpE === "name" ? render() : undefined;
    }
    if (!c) return;
    if (d.xpK) {
      if (d.xpK === "name") c.name = t.value.trim() || c.name;
      else if (d.xpK === "quota") c.quota = num(t.value) === null ? "" : String(Math.max(0, Math.floor(num(t.value))));
      else {
        const crit = t.value.split("\n").map((l) => { const [name, w] = l.split("|"); return { t: (name || "").trim(), w: num(w) || 1 }; }).filter((k) => k.t);
        if (crit.length) setCriteria(c, crit); else App.ui.toast("اكتب معياراً واحداً على الأقل");
      }
      applyQuota(e, c); App.store.save(); return render();
    }
    const p = c.people.find((x) => x.id === (d.p || d.xpOk)); if (!p) return;
    if (d.xpOk) { p.accepted = t.checked; const was = p.sub; if (!t.checked) delete p.sub; if (num(c.quota)) { p.pin = t.checked; applyQuota(e, c); App.store.save(); return render(); } App.store.save(); return was || p.reply === "no" || p.sent ? render() : undefined; }
    if (d.xpP) { p[d.xpP] = t.value.trim(); return App.store.save(); }
    if (d.xpC === undefined && d.xpM === undefined) return;
    const v = num(t.value), who = d.xpC !== undefined ? st.member : e.members[+d.xpM];
    const max = d.xpC !== undefined ? num((c.criteria[+d.xpC] || {}).w) : maxOf(c);
    if (t.value.trim() !== "" && (v === null || v < 0 || v > max)) { App.ui.toast("الدرجة رقم بين 0 و" + max); t.value = ""; }
    const val = t.value.trim() === "" ? "" : String(num(t.value));
    p.scores = p.scores || {};
    const s = (p.scores[who] = p.scores[who] || {});
    if (d.xpC !== undefined) { s.c = c.criteria.map((k, i) => (i === +d.xpC ? val : (s.c || [])[i] || "")); } else s.t = val;
    applyQuota(e, c); App.store.save(); refreshTotals(e, c);
  });

  document.addEventListener("toggle", (ev) => { if (ev.target.id === "xp-crit") st.crit = ev.target.open; if (ev.target.id === "xp-sales") st.sales = ev.target.open; if (ev.target.id === "xp-msgs") st.msgs = ev.target.open; if (ev.target.id === "xp-conf") st.conf = ev.target.open; }, true);

  App.expo = { render, clone, replies, repliesExcel, substitute, reserve, vacancies, confirmRows, shown, salesOf, sellers, applyQuota, parse, readDocx, add, total, memberTotal, ranks, accepted, toActivity, blocks: (k) => DOCS[k][1](expo()), importFile, _state: st };
})(window.App = window.App || {});
