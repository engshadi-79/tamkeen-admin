/* تبويبات صفحة الزيارات: أسئلة الزيارة، متابعة الاحتياجات، ملف الخريج، لوحة الأثر، واستيراد نتائج الجولات من Word.
   البيانات في قيود visits نفسها (v.ans إجابات، p.cases حالة الاحتياج). اللوحة والتقرير أعداد بلا أسماء. الصفحة للمدير. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const V = () => App.visits._x;
  const list = () => V().list();
  const today = () => App.ui.todayISO();
  const st = { q: "", open: "", need: "", state: "live", preview: null };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "—");
  const btn = (a, t, cls, extra) => '<button type="button" class="btn ' + (cls || "secondary small") + '" data-vm="' + a + '"' + (extra || "") + ">" + t + "</button>";
  /* أول رقم في الخانة (٥٠٠ أو 1,200 أو «500-700») */
  const money = (v) => { const m = String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/(\d)[,٬](?=\d{3})/g, "$1").match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
  const table = (headers, widths, rows, more) => Object.assign({ kind: "table", headers, widths, align: headers.map((h, i) => (i ? "center" : "left")), rows }, more);

  /* ===== أسئلة الزيارة ===== */
  const SURVEY = [{ t: "رضا الخريج عن التدريب", type: "choice", o: ["ممتاز", "جيد", "مقبول", "ضعيف"] }, { t: "هل يستخدم الحقيبة التدريبية؟", type: "choice", o: ["نعم", "جزئياً", "لا"] }, { t: "عدد الزبائن في آخر شهر", type: "number" }, { t: "هل يحتاج تدريباً متقدماً؟", type: "choice", o: ["نعم", "لا"] }];
  const survey = () => { const s = App.store.get().visitSurvey; return Array.isArray(s) ? s : SURVEY; };
  const surveyText = () => survey().map((q) => q.t + (q.type === "choice" ? " | " + q.o.join("، ") : q.type === "number" ? " | رقم" : "")).join("\n");
  function parseSurvey(text) {
    const seen = new Set();
    return String(text || "").split("\n").map((l) => {
      const i = l.indexOf("|"), t = (i < 0 ? l : l.slice(0, i)).replace(/\s+/g, " ").trim(), r = i < 0 ? "" : l.slice(i + 1).trim();
      if (!t || seen.has(t)) return null; seen.add(t);
      if (/^(رقم|عدد)$/.test(r)) return { t, type: "number" };
      const o = r.split(/[،,]/).map((x) => x.trim()).filter((x, k, a) => x && a.indexOf(x) === k);
      return o.length > 1 ? { t, type: "choice", o } : { t, type: "text" };
    }).filter(Boolean);
  }
  function surveyFields() {
    const s = survey(); if (!s.length) return "";
    return '<div class="xa-grid vs-survey">' + s.map((q) => '<label class="field"><span>' + esc(q.t) + "</span>" + (q.type === "choice" ? '<select data-vs-q="' + esc(q.t) + '"><option value="">—</option>' + q.o.map((o) => "<option>" + esc(o) + "</option>").join("") + "</select>" : '<input type="text"' + (q.type === "number" ? ' inputmode="numeric"' : "") + ' data-vs-q="' + esc(q.t) + '">') + "</label>").join("") + "</div>";
  }
  function answers(root) {
    const out = {}; root.querySelectorAll("[data-vs-q]").forEach((el) => { const v = el.value.trim(); if (v) out[el.dataset.vsQ] = v; });
    return Object.keys(out).length ? out : undefined;
  }
  /* آخر إجابة لكل خريج عن كل سؤال، ضمن الفترة إن حُدّدت. الأسئلة النصية تُعدّ ولا تُنشر إجاباتها */
  function surveyStats(rows, from, to) {
    return survey().map((q) => {
      const got = rows.map((p) => V().log(p).filter((v) => V().isDone(v) && v.ans && v.ans[q.t] && (!from || v.date >= from) && (!to || v.date <= to)).pop()).filter(Boolean).map((v) => v.ans[q.t]);
      if (q.type === "choice") return { q, n: got.length, opts: q.o.map((o) => [o, got.filter((x) => x === o).length]) };
      if (q.type === "number") { const x = got.map(money).filter((v) => v !== null); return { q, n: x.length, sum: x.reduce((a, v) => a + v, 0), avg: x.length ? Math.round((x.reduce((a, v) => a + v, 0) / x.length) * 10) / 10 : null }; }
      return { q, n: got.length };
    });
  }
  function surveyBlocks(rows, from, to) {
    const s = surveyStats(rows, from, to).filter((x) => x.n); if (!s.length) return [];
    const lines = s.reduce((a, x) => a.concat(x.opts ? x.opts.map(([o, n]) => [x.q.t, o, String(n), pct(n, x.n)]) : [[x.q.t, x.q.type === "number" ? "المتوسط " + x.avg : "إجابات نصية", String(x.n), "—"]]), []);
    return [{ kind: "title", text: "نتائج أسئلة الزيارة", sizePt: 13 }, table(["السؤال", "الإجابة", "العدد", "النسبة"], [0.42, 0.28, 0.14, 0.16], lines)];
  }

  /* ===== الاحتياجات: حالة لكل احتياج عند كل خريج ===== */
  const CASE = { open: "مفتوح", referred: "أُحيل", done: "تم", none: "تعذّر" };
  function cases(rows) {
    const out = [];
    (rows || list()).forEach((p) => {
      const by = new Map(); V().log(p).filter(V().isDone).forEach((v) => (v.needs || []).forEach((n) => { if (!by.has(n)) by.set(n, []); by.get(n).push(v.date); }));
      by.forEach((dates, need) => {
        const c = (p.cases || {})[need] || {}, last = dates[dates.length - 1], closed = c.status === "done" || c.status === "none";
        const again = closed && c.at < last;   // ذُكر ثانية بعد إغلاقه
        out.push({ p, need, since: again ? last : dates[0], status: again ? "open" : c.status || "open", owner: c.owner || "", note: c.note || "" });
      });
    });
    return out.sort((a, b) => a.since.localeCompare(b.since) || a.p.name.localeCompare(b.p.name, "ar"));
  }
  function setCase(id, need, patch) {
    const p = list().find((x) => x.id === id); if (!p) return;
    p.cases = p.cases || {}; p.cases[need] = Object.assign({ status: "open" }, p.cases[need], patch); if (patch.status) p.cases[need].at = today();
    App.store.save();
  }
  const liveCases = () => cases().filter((c) => c.status === "open" || c.status === "referred");
  const days = (d) => Math.round((new Date(today() + "T12:00:00") - new Date(d + "T12:00:00")) / 864e5);
  function alerts() {
    const old = cases().filter((c) => c.status === "open" && days(c.since) > 14).length;
    return old ? [{ tone: "warn", title: old + " احتياجاً لخريجين مفتوحاً منذ أكثر من أسبوعين", sub: "صفحة الزيارات الميدانية ← الاحتياجات" }] : [];
  }
  const shownCases = () => (st.state === "live" ? liveCases() : cases().filter((c) => !st.state || c.status === st.state)).filter((c) => !st.need || c.need === st.need);
  const caseTable = (rows) => { const all = cases(rows); return table(["الاحتياج"].concat(Object.values(CASE), "المجموع"), [0.3, 0.14, 0.14, 0.14, 0.14, 0.14], V().NEEDS.map((n) => { const l = all.filter((c) => c.need === n); return [n].concat(Object.keys(CASE).map((k) => String(l.filter((c) => c.status === k).length)), String(l.length)); })); };
  function caseBlocks(rows) {
    return [{ kind: "title", text: "كشف متابعة احتياجات الخريجين" }, { kind: "table", headers: ["م", "الاسم", "المسار", "الجوال", "الاحتياج", "منذ", "المسؤول", "الحالة", "ملاحظة"], widths: [0.04, 0.2, 0.15, 0.11, 0.12, 0.1, 0.1, 0.07, 0.11], widthPt: 560, sizePt: 9, align: ["center", "left", "left", "center", "left", "center", "left", "center", "left"],
      rows: rows.map((c, i) => [String(i + 1), c.p.name, c.p.track, c.p.phone1, c.need, V().dmy(c.since), c.owner, CASE[c.status], c.note]) }];
  }
  function needsTab() {
    const all = cases(), rows = shownCases(), o = V().opts;
    return '<div class="vs-tiles">' + Object.keys(CASE).map((k) => '<div class="vs-tile"><b>' + all.filter((c) => c.status === k).length + "</b><span>" + CASE[k] + "</span></div>").join("") + '</div><div class="card"><div class="vs-bar"><select data-vm-f="state" aria-label="الحالة">' + o([["live", "المفتوح والمُحال"]].concat(Object.entries(CASE)), st.state, "كل الحالات") + '</select><select data-vm-f="need" aria-label="الاحتياج">' + o(V().NEEDS.map((n) => [n, n]), st.need, "كل الاحتياجات") + "</select>" + btn("cases", "Word", "", ' data-h="word"' + (rows.length ? "" : " disabled")) + btn("cases", "PDF", "", ' data-h="pdf"' + (rows.length ? "" : " disabled")) + "</div>"
      + (rows.length ? '<div class="ar-grid-wrap"><table class="ar-grid" id="vm-cases"><thead><tr><th>م</th><th>الاسم</th><th>الجوال</th><th>الاحتياج</th><th>منذ</th><th>الحالة</th><th>المسؤول</th><th>ملاحظة</th></tr></thead><tbody>' + rows.map((c, i) => { const x = ' data-id="' + c.p.id + '" data-n="' + esc(c.need) + '"'; return "<tr><td>" + (i + 1) + '</td><td><button type="button" class="conv-link" data-vm="file" data-id="' + c.p.id + '">' + esc(c.p.name) + "</button><br><small>" + esc(c.p.track) + '</small></td><td dir="ltr">' + esc(c.p.phone1) + "</td><td>" + esc(c.need) + "</td><td>" + V().dmy(c.since) + (c.status === "open" && days(c.since) > 14 ? ' <span class="vs-st late">' + days(c.since) + " يوماً</span>" : "") + '</td><td><select data-vm-c="status"' + x + ' aria-label="الحالة">' + o(Object.entries(CASE), c.status) + '</select></td><td><input type="text" data-vm-c="owner"' + x + ' aria-label="المسؤول" value="' + esc(c.owner) + '"></td><td><input type="text" data-vm-c="note"' + x + ' aria-label="ملاحظة" value="' + esc(c.note) + '"></td></tr>'; }).join("") + "</tbody></table></div>"
        : '<p class="cc-note">' + (all.length ? "لا احتياجات بهذا الاختيار." : "تظهر هنا الاحتياجات التي تعلّمها عند تسجيل الزيارة أو الاتصال.") + "</p>") + "</div>";
  }

  /* ===== نتائج الجولات من كشف Word المعبّأ ===== */
  /* نص خلية «نتيجة الزيارة» ← نتيجة وحالة عمل ودخل واحتياجات. ما لا يُفهم يُترك للمستخدم */
  function parseResult(text) {
    const n = V().norm(text), has = (re) => re.test(n), R = V().RESULTS, W = V().WORK;
    if (!n) return null;
    const work = has(/متوقف/) ? W[3] : has(/لا[يت]عمل|عاطل|(لا[يت]وجد|لا[يت]ملك|ليسلديه|ليسله|بدون|بلا)(اي)?(مشروع|عمل)/) ? W[2] : has(/مشروع/) ? W[0] : has(/[يت]عمل|موظف/) ? W[1] : "";
    const result = has(/^تمت|تمتالزياره|^تم$|^تمالزياره|زرنا/) ? R[0] : has(/لم[يت]وجد|غيرموجود/) ? R[1] : has(/تعذر|لم[يت]تم/) ? R[2] : has(/اعتذر|رفض/) ? R[3] : has(/موجل|مؤجل|تاجيل|تاجل/) ? R[4] : work ? R[0] : "";
    const inc = String(text).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/دخل[^\d]{0,15}(\d[\d,]*)/);
    const needs = [[/ادوات|معدات/, 0], [/موادخام|خامات/, 1], [/تسويق/, 2], [/تمويل|قرض/, 3], [/تدريباضافي|تدريبمتقدم/, 4]].filter(([re]) => has(re)).map(([, i]) => V().NEEDS[i]);
    return { result, work: result === R[0] ? work : "", income: inc && result === R[0] ? String(money(inc[1])) : "", needs: result === R[0] ? needs : [] };
  }
  function readResults(xml) {
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", doc = new DOMParser().parseFromString(xml, "application/xml"), body = doc.getElementsByTagNameNS(W, "body")[0], out = [];
    const text = (el) => [...el.getElementsByTagNameNS(W, "p")].concat(el.localName === "p" ? [el] : []).map((p) => [...p.getElementsByTagNameNS(W, "t")].map((t) => t.textContent).join("")).join(" ").replace(/\s+/g, " ").trim();
    let date = "", team = "", track = "", cols = null;
    [...(body ? body.children : [])].forEach((el) => {
      if (el.localName === "p") {
        const t = text(el), d = t.replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).match(/تاريخ الزيارة:?\s*(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})/); if (d) { date = d[3] + "-" + d[2].padStart(2, "0") + "-" + d[1].padStart(2, "0"); team = ""; }
        const m = t.match(/فريق الزيارة:?\s*(.+)$/); if (m) team = m[1].trim(); return;
      }
      if (el.localName !== "tbl") return;
      [...el.getElementsByTagNameNS(W, "tr")].forEach((tr) => {
        const r = [...tr.getElementsByTagNameNS(W, "tc")].map(text), find = (re) => r.findIndex((x) => re.test(x));
        if (find(/نتيجة الزيارة/) >= 0 && find(/الاسم/) >= 0) { cols = { name: find(/الاسم/), res: find(/نتيجة الزيارة/), track: find(/المسار/) }; track = ""; return; }
        if (!cols) return;
        if (cols.track >= 0 && r[cols.track]) track = r[cols.track];
        if (r[cols.name] && r[cols.res]) out.push({ name: r[cols.name], track, text: r[cols.res], date, team });
      });
    });
    return out;
  }
  const whyNot = (r) => (!r.p ? "الاسم غير موجود في المتابعة" : r.date > today() ? "التاريخ لاحق لليوم" : (r.p.log || []).some((x) => x.date === (r.date || (st.preview || {}).date) && x.kind !== "call") ? "مسجّلة من قبل" : !r.v.result ? "اختر النتيجة" : "");
  function matchResults(rows) {
    const n = V().norm;
    return rows.map((r) => {
      const same = list().filter((p) => n(p.name) === n(r.name)), p = same.find((x) => n(x.track) === n(r.track)) || (same.length === 1 ? same[0] : null), v = parseResult(r.text) || { result: "", work: "", income: "", needs: [] };
      return Object.assign({ p, v }, r);
    });
  }
  async function importResults(files) {
    try {
      let rows = [];
      for (const f of files) { const z = await window.JSZip.loadAsync(await f.arrayBuffer()), x = z.file("word/document.xml"); if (!x) throw new Error("«" + f.name + "» ليس ملف Word ‏(docx)"); rows = rows.concat(readResults(await x.async("string"))); }
      if (!rows.length) throw new Error("لا نتائج في الملف: المطلوب كشف الفريق نفسه وعمود «نتيجة الزيارة» معبّأ");
      st.preview = { rows: matchResults(rows), date: today() }; V().render(); const el = $("vm-preview"); if (el) el.scrollIntoView({ block: "start" });
    } catch (e) { console.error(e); App.ui.toast("تعذّر الاستيراد: " + e.message); }
  }
  function previewCard() {
    if (!st.preview) return "";
    const rows = st.preview.rows, ok = rows.filter((r) => !whyNot(r)), noDate = rows.some((r) => r.p && !r.date), pick = (i, k, l) => '<select data-vm-p="' + k + '" data-i="' + i + '" aria-label="' + (k === "work" ? "حالة العمل" : "النتيجة") + '">' + V().opts(l.map((x) => [x, x]), rows[i].v[k], "—") + "</select>";
    return '<div class="card" id="vm-preview"><h3>راجع النتائج قبل حفظها</h3><p class="cc-note">النتيجة والعمل مستخلصان من النص المكتوب، فصحّحهما هنا إن لزم. النص نفسه يُحفظ في الملاحظات.</p><p class="cc-note">تُحفظ ' + ok.length + " نتيجة، ولا تُحفظ " + (rows.length - ok.length) + ".</p>" + (noDate ? '<label class="field"><span>تاريخ الزيارة (الكشف بلا تاريخ)</span><input type="date" id="vm-pdate" max="' + today() + '" value="' + st.preview.date + '"></label>' : "")
      + '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>الاسم</th><th>المكتوب في الكشف</th><th>التاريخ</th><th>النتيجة</th><th>العمل</th><th>الدخل</th><th>الاحتياجات</th></tr></thead><tbody>' + rows.map((r, i) => "<tr><td>" + esc(r.name) + "</td><td>" + esc(r.text) + "</td><td>" + (V().dmy(r.date) || "—") + "</td>" + (whyNot(r) && r.v.result || !r.p ? '<td colspan="4"><span class="vs-st late">' + whyNot(r) + "</span></td>" : "<td>" + pick(i, "result", V().RESULTS) + "</td><td>" + pick(i, "work", V().WORK) + "</td><td>" + esc(r.v.income) + "</td><td>" + esc(r.v.needs.join("، ")) + "</td>") + "</tr>").join("") + '</tbody></table></div><div class="btn-row">' + btn("p-save", "احفظ " + ok.length + " نتيجة", "small", ok.length ? "" : " disabled") + btn("p-cancel", "إلغاء") + "</div></div>";
  }
  function savePreview() {
    const ok = st.preview.rows.filter((r) => !whyNot(r)), fallback = st.preview.date;
    let n = 0;
    ok.forEach((r) => { const date = r.date || fallback; if ((r.p.log || []).some((x) => x.date === date && x.kind !== "call")) return; V().record(r.p, Object.assign({}, r.v, { date, by: r.team || r.p.team || "", note: r.text })); n++; });
    App.store.save(); st.preview = null; V().render(); App.ui.toast("حُفظت " + n + " نتيجة");
  }

  /* ===== ملف الخريج ===== */
  function fileOf(p) {
    const n = V().norm, s = App.store.get(), key = n(p.name);
    const certs = ((s.certCache || {}).rows || []).filter((r) => n(V().person(r.student).name) === key);
    const sales = (s.expos || []).reduce((a, e) => a.concat(e.corners.reduce((b, c) => b.concat(c.people.filter((x) => n(x.name) === key).map((x) => ({ expo: e.name, date: e.date, corner: c.name, accepted: x.accepted, s: x.sales || {} }))), [])), []);
    return { p, certs, visits: V().log(p), needs: cases([p]), sales, stories: (s.stories || []).filter((x) => n(x.name) === key) };
  }
  const kindName = (v) => (v.kind === "call" ? "اتصال" : "زيارة");
  const STORY = { candidate: "مرشّحة", draft: "قيد الكتابة", approved: "معتمدة", published: "منشورة" };
  function fileParts(f) {
    const d = V().dmy, p = f.p;
    return [
      ["البيانات", ["البند", "البيان"], [["المسار", p.track], ["المرحلة", V().STAGE[p.stage] || p.stage], ["الجوال", [p.phone1, p.phone2].filter(Boolean).join(" / ")], ["العنوان", V().place(p)]].filter((r) => r[1])],
      ["الشهادات", ["رقم الشهادة", "المسار", "الحالة"], f.certs.map((c) => [c.no, c.track, c.status || ""])],
      ["الزيارات والاتصالات", ["التاريخ", "النوع", "النتيجة", "العمل", "الدخل", "ملاحظات"], f.visits.map((v) => [d(v.date), kindName(v), v.result, v.work, v.income, [v.note].concat(Object.entries(v.ans || {}).map(([q, a]) => q + ": " + a)).filter(Boolean).join(" · ")])],
      ["الاحتياجات", ["الاحتياج", "منذ", "الحالة", "المسؤول"], f.needs.map((c) => [c.need, d(c.since), CASE[c.status], c.owner])],
      ["المعارض", ["المعرض", "التاريخ", "الزاوية", "القبول", "المبيعات (شيكل)"], f.sales.map((x) => [x.expo, d(x.date), x.corner, x.accepted ? "مقبولة" : "غير مقبولة", x.s.amount || "—"])],
      ["قصص النجاح", ["التاريخ", "الحالة", "موافقة النشر"], f.stories.map((x) => [d(x.date), STORY[x.status] || "", { full: "باسمه", alias: "باسم مستعار", none: "لا تُنشر" }[x.consent] || "لم تُؤخذ"])],
    ];
  }
  const fileBlocks = (f) => [{ kind: "title", text: "ملف الخريج: " + f.p.name }].concat(fileParts(f).filter((x) => x[2].length).reduce((a, [t, h, rows]) => a.concat({ kind: "title", text: t, sizePt: 13 }, table(h, h.length === 2 ? [0.25, 0.75] : h.map(() => 1 / h.length), rows.map((r) => r.map((c) => String(c == null ? "" : c))), { sizePt: 10 })), []));
  function found() { const q = V().norm(st.q); return q.length < 2 ? [] : list().filter((p) => V().norm([p.name, p.phone1, p.phone2].join(" ")).includes(q)).slice(0, 15); }
  const results = () => { const l = found(); return l.length ? '<div class="btn-row">' + l.map((p) => btn("file", esc(p.name) + " <small>" + esc(p.track) + "</small>", "", ' data-id="' + p.id + '"')).join("") + "</div>" : '<p class="cc-note">' + (V().norm(st.q).length < 2 ? "اكتب حرفين على الأقل من الاسم أو أرقاماً من الجوال." : "لا نتائج.") + "</p>"; };
  function fileTab() {
    const p = list().find((x) => x.id === st.open);
    return '<div class="card"><div class="vs-bar"><input type="search" id="vm-q" placeholder="ابحث عن خريج بالاسم أو الجوال" value="' + esc(st.q) + '"></div><div id="vm-found">' + (p && !st.q ? "" : results()) + "</div></div>"
      + (p ? '<div class="card" id="vm-file"><div class="xa-head"><h3>' + esc(p.name) + '</h3></div><div class="btn-row">' + btn("file-doc", "Word", "", ' data-h="word"') + btn("file-doc", "PDF", "", ' data-h="pdf"') + btn("record", "سجّل زيارة أو اتصالاً", "small") + "</div>" + fileParts(fileOf(p)).map(([t, h, rows]) => "<h4>" + t + "</h4>" + (rows.length ? '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr>' + h.map((x) => "<th>" + x + "</th>").join("") + "</tr></thead><tbody>" + rows.map((r) => "<tr>" + r.map((c) => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>" : '<p class="cc-note">لا شيء مسجّل.</p>')).join("") + '<p class="cc-note">تُربط الشهادات والمعارض والقصص بتطابق الاسم، فمن كُتب اسمه بصيغة أخرى لا يظهر ما يخصه.</p></div>' : "");
  }

  /* ===== لوحة الأثر ===== */
  const FEW = 3;   // متوسط الدخل لا يُعرض لأقل من 3، حتى لا يكشف دخل شخص بعينه
  function impact(rows) {
    const s = App.visits.summary(rows), f = App.visits.followStats(rows), inc = [], change = [];
    rows.forEach((p) => {
      const got = V().log(p).filter((v) => V().isDone(v) && money(v.income) !== null), last = got[got.length - 1]; if (!last) return;
      if (V().WORKING.includes(V().workOf(p))) inc.push(money(last.income));
      if (got.length > 1) change.push(money(last.income) - money(got[0].income));
    });
    const avg = (a) => (a.length >= FEW ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
    return Object.assign({}, s, { f3: f[0], f6: f[1], incomeN: inc.length, income: avg(inc), changeN: change.length, change: avg(change) });
  }
  const line = (name, rows) => { const x = impact(rows); return [name, String(x.total), String(x.reached), x.rate === null ? "—" : x.rate + "%", x.income === null ? "—" : String(x.income), x.f3.rate === null ? "—" : x.f3.rate + "%", x.f6.rate === null ? "—" : x.f6.rate + "%"]; };
  const HEAD = ["", "الخريجون", "تابعناهم", "نسبة العمل", "متوسط الدخل", "الاستمرار بعد 3 أشهر", "الاستمرار بعد 6 أشهر"];
  function impactData() {
    const rows = list(), stages = [...new Set(rows.map((p) => p.stage).filter(Boolean))].sort(), expos = App.store.get().expos || [], sales = App.expo ? App.expo.salesOf(expos.reduce((a, e) => a.concat(App.expo.sellers(e).map((x) => x.p)), [])) : { entered: 0, amount: 0 };
    return { all: impact(rows), byTrack: V().byTrack(rows).map(([k, l]) => line(k, l)), byStage: stages.map((k) => line("المرحلة " + (V().STAGE[k] || k), rows.filter((p) => p.stage === k))), total: line("الإجمالي", rows), sales, expos: expos.length, stories: (App.store.get().stories || []).filter((x) => x.status === "approved" || x.status === "published").length };
  }
  const caveat = (x) => "الأرقام ممن تابعناهم وهم " + x.reached + " من " + x.total + " خريجاً (" + pct(x.reached, x.total) + ")، ونسبة العمل من " + x.known + " سُجّلت حالة عملهم، ومتوسط الدخل من " + x.incomeN + " من العاملين.";
  function impactBlocks() {
    const d = impactData(), x = d.all, w = [0.28, 0.11, 0.11, 0.11, 0.13, 0.13, 0.13], T = (h, rows) => table([h].concat(HEAD.slice(1)), w, rows, { widthPt: 540, sizePt: 10 });
    return [{ kind: "title", text: "لوحة أثر ما بعد التدريب" }, table(["المؤشر", "القيمة"], [0.65, 0.35], [["خريجون تابعناهم بزيارة أو اتصال", x.reached + " من " + x.total], ["نسبة العمل", x.rate === null ? "—" : x.rate + "%"], ["متوسط الدخل الشهري للعاملين (شيكل)", x.income === null ? "—" : String(x.income)], ["متوسط تغيّر الدخل بين أول متابعة وآخرها (شيكل)", x.change === null ? "—" : String(x.change)], ["مبيعات المعارض (شيكل)", d.sales.entered ? String(d.sales.amount) : "—"], ["قصص نجاح معتمدة", String(d.stories)]]),
      { kind: "title", text: "حسب المسار", sizePt: 13 }, T("المسار", d.byTrack.concat([d.total])), { kind: "title", text: "حسب المرحلة", sizePt: 13 }, T("المرحلة", d.byStage)]
      .concat(surveyBlocks(list()), [{ kind: "title", text: "الاحتياجات وما نُفّذ منها", sizePt: 13 }, caseTable(), { kind: "para", text: caveat(x), sizePt: 10 }, { kind: "signature", lines: ["منسق المشروع", ""] }]);
  }
  function impactTab() {
    const d = impactData(), x = d.all, tile = (t, v) => '<div class="vs-tile"><b>' + v + "</b><span>" + t + "</span></div>", sv = surveyStats(list()).filter((q) => q.n);
    const T = (h, rows) => '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr>' + [h].concat(HEAD.slice(1)).map((c) => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>" + rows.map((r) => "<tr>" + r.map((c) => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
    const bar = (t, n, all) => '<div class="vm-bar"><span>' + esc(t) + '</span><div><i style="width:' + (all ? Math.round((n / all) * 100) : 0) + '%"></i></div><b>' + n + " (" + pct(n, all) + ")</b></div>";
    return '<div class="vs-tiles">' + tile("تابعناهم", x.reached + " من " + x.total) + tile("نسبة العمل", x.rate === null ? "—" : x.rate + "%") + tile("متوسط دخل العاملين (شيكل)", x.income === null ? "—" : x.income) + tile("الاستمرار بعد 3 أشهر", x.f3.rate === null ? "—" : x.f3.rate + "%") + tile("الاستمرار بعد 6 أشهر", x.f6.rate === null ? "—" : x.f6.rate + "%") + tile("مبيعات المعارض (شيكل)", d.sales.entered ? d.sales.amount : "—") + tile("قصص معتمدة", d.stories) + "</div>"
      + '<div class="card"><div class="btn-row">' + btn("impact", "⬇️ PDF للمانح", "small", ' data-h="pdf"') + btn("impact", "Word", "", ' data-h="word"') + '</div><p class="cc-note">' + caveat(x) + " المتوسط لا يُعرض لأقل من " + FEW + " خريجين. المستند أعداد بلا أسماء.</p><h4>حسب المسار</h4>" + T("المسار", d.byTrack.concat([d.total])) + "<h4>حسب المرحلة</h4>" + T("المرحلة", d.byStage) + "</div>"
      + (sv.length ? '<div class="card"><h3>نتائج أسئلة الزيارة</h3>' + sv.map((q) => "<h4>" + esc(q.q.t) + ' <small class="cc-note">(' + q.n + " إجابة)</small></h4>" + (q.opts ? q.opts.map(([o, n]) => bar(o, n, q.n)).join("") : q.avg !== undefined ? "<p>المتوسط " + q.avg + "</p>" : '<p class="cc-note">إجابات نصية: تجدها في ملف كل خريج.</p>')).join("") + "</div>" : "");
  }

  const surveyTab = () => '<div class="card"><h3>أسئلة الزيارة</h3><p class="cc-note">سؤال في كل سطر. بعد علامة | اكتب الخيارات بينها فاصلة، أو «رقم»، أو اتركه بلا علامة للإجابة النصية. تظهر الأسئلة عند تسجيل كل زيارة أو اتصال، ونتائجها في التقرير ولوحة الأثر.</p><label class="field"><textarea rows="8" id="vm-survey" aria-label="أسئلة الزيارة">' + esc(surveyText()) + '</textarea></label><div class="btn-row">' + btn("survey", "حفظ الأسئلة", "small") + btn("survey-x", "أعد الأسئلة الأصلية") + '</div><p class="cc-note">يحسن تثبيت الأسئلة قبل أول جولة: تغيير صياغة سؤال يجعله سؤالاً جديداً، وتبقى إجاباته القديمة في ملف كل خريج فقط.</p></div>';

  const TABS = [["", "المتابعة"], ["needs", "الاحتياجات"], ["file", "ملف الخريج"], ["impact", "لوحة الأثر"], ["survey", "أسئلة الزيارة"]];
  const tabs = (cur) => '<div class="xp-tabs" role="tablist">' + TABS.map(([k, t]) => '<button type="button" role="tab" class="ar-tab" aria-selected="' + (cur === k) + '" data-vm="tab" data-k="' + k + '">' + t + (k === "needs" && liveCases().length ? " <b>" + liveCases().length + "</b>" : "") + "</button>").join("") + "</div>";
  const body = (cur) => ({ needs: needsTab, file: fileTab, impact: impactTab, survey: surveyTab }[cur] || (() => ""))();
  function openFile(id) { st.open = id; st.q = ""; App.visits._state.tab = "file"; V().render(); }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#view-visits [data-vm]"); if (!b) return;
    const a = b.dataset.vm, how = b.dataset.h, out = V().output;
    if (a === "tab") { App.visits._state.tab = b.dataset.k; return V().render(); }
    if (a === "file") return openFile(b.dataset.id);
    if (a === "cases") return out(caseBlocks(shownCases()), "احتياجات الخريجين " + today(), how);
    if (a === "impact") return out(impactBlocks(), "لوحة أثر ما بعد التدريب " + today(), how);
    if (a === "file-doc") { const p = list().find((x) => x.id === st.open); return p && out(fileBlocks(fileOf(p)), "ملف الخريج - " + p.name, how); }
    if (a === "record") { App.visits._state.tab = ""; App.visits._state.open = st.open; V().render(); const el = $("vs-profile"); if (el) el.scrollIntoView({ block: "start" }); return; }
    if (a === "p-save") return savePreview();
    if (a === "p-cancel") { st.preview = null; return V().render(); }
    if (a === "survey") { App.store.get().visitSurvey = parseSurvey($("vm-survey").value); App.store.save(); V().render(); return App.ui.toast("حُفظت الأسئلة: " + survey().length); }
    if (a === "survey-x" && window.confirm("إعادة الأسئلة الأصلية بدل أسئلتك؟")) { App.store.get().visitSurvey = SURVEY.map((q) => Object.assign({}, q)); App.store.save(); V().render(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest("#view-visits")) return;
    const d = t.dataset;
    if (t.id === "vm-results") { const f = [...t.files]; t.value = ""; if (f.length) importResults(f); return; }
    if (t.id === "vm-pdate") { if (t.value && t.value <= today()) st.preview.date = t.value; return V().render(); }
    if (d.vmP) { st.preview.rows[+d.i].v[d.vmP] = t.value; return V().render(); }
    if (d.vmF) { st[d.vmF] = t.value; return V().render(); }
    if (d.vmC) { setCase(d.id, d.n, { [d.vmC]: t.value.trim() }); if (d.vmC === "status") V().render(); }
  });
  document.addEventListener("input", (e) => { if (e.target.id !== "vm-q") return; st.q = e.target.value; const box = $("vm-found"); if (box) box.innerHTML = results(); });

  App.visitsMore = { tabs, body, surveyFields, answers, parseSurvey, surveyStats, surveyBlocks, cases, caseTable, setCase, alerts, parseResult, readResults, importResults, previewCard, fileOf, fileBlocks, impact, impactBlocks, openFile, money, _survey: survey, _state: st };
})(window.App = window.App || {});
