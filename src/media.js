/* الإعلام والتوثيق: (1) تسليمات إعلامية مطلوبة من الجهة الداعمة بمواعيدها: تقرير إعلامي شهري في الأسبوع الأول من كل شهر، بيانات صحفية،
   خطة الرقابة والتقييم كل ثلاثة أشهر؛ (2) سجل المحتوى الإعلامي: خبر أو قصة نجاح أو تغطية أو تصميم أو فيديو، بقناته وحالته ورابطه
   وموافقة النشر إن ظهر فيه أشخاص. الصفحة سجل بيانات فقط: لا ترفع صوراً ولا فيديوهات، وموضعها يُكتب كمسار ملف. تُحفظ على الخادم. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const gap = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthName = (ym) => { const [y, m] = String(ym).split("-"); return MONTHS[+m - 1] ? MONTHS[+m - 1] + " " + y : ym; };
  const DKINDS = ["تقرير إعلامي شهري", "خطة الرقابة والتقييم", "بيان صحفي", "تقرير مرحلي", "أخرى"];
  const DSTATUS = [["todo", "لم يبدأ"], ["draft", "قيد الإعداد"], ["sent", "سُلِّم"]];
  const IKINDS = ["خبر", "بيان صحفي", "قصة نجاح", "تغطية فعالية", "تصميم أو ملصق", "فيديو", "أخرى"];
  const ISTATUS = [["draft", "مسودة"], ["approved", "معتمد"], ["published", "منشور"]];
  const CHANNELS = ["فيسبوك", "إنستغرام", "واتساب", "الموقع", "الصحافة", "تلفزيون وإذاعة", "أخرى"];
  const PALETTE = [["#4338ca", "#6d28d9"], ["#be185d", "#9d174d"], ["#115e59", "#065f46"], ["#9a3412", "#7c2d12"], ["#075985", "#1e40af"], ["#0f766e", "#115e59"], ["#7e22ce", "#6b21a8"]];
  const lab = (list, k) => (list.find((x) => x[0] === k) || [k, k])[1];
  let editD = "", editI = "", q = "", fKind = "";

  const dels = () => { const s = App.store.get(); s.mediaDeliverables = Array.isArray(s.mediaDeliverables) ? s.mediaDeliverables : []; return s.mediaDeliverables; };
  const items = () => { const s = App.store.get(); s.mediaItems = Array.isArray(s.mediaItems) ? s.mediaItems : []; return s.mediaItems; };
  const save = () => App.store.save();
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  const isLate = (x, d) => x.status !== "sent" && x.due && x.due < d;
  /* موعد التقرير الشهري: اليوم السابع من الشهر التالي */
  const dueOfMonth = (ym) => { const [y, m] = ym.split("-").map(Number), ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1; return ny + "-" + String(nm).padStart(2, "0") + "-07"; };

  function stats(day) {
    const d = day || today(), D = dels(), I = items(), sent = D.filter((x) => x.status === "sent");
    const monthly = D.filter((x) => x.kind === "تقرير إعلامي شهري"), dueNow = monthly.filter((x) => x.due && x.due <= d), open = D.filter((x) => x.status !== "sent").sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
    const pub = I.filter((x) => x.status === "published"), people = I.filter((x) => x.people), noConsent = people.filter((x) => !x.consent && x.status !== "draft");
    const last = pub.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] || null;
    const byKind = {}; I.forEach((x) => { byKind[x.kind] = (byKind[x.kind] || 0) + 1; });
    const ch = {}; I.forEach((x) => { const c = x.channel || "أخرى"; (ch[c] = ch[c] || { n: 0, pub: 0 }).n++; if (x.status === "published") ch[c].pub++; });
    return { dels: D.length, sent: sent.length, late: D.filter((x) => isLate(x, d)).length, openN: open.length, next: open[0] || null, monthly: monthly.length, monthlySent: monthly.filter((x) => x.status === "sent").length, monthlyDue: dueNow.length, monthlyDueSent: dueNow.filter((x) => x.status === "sent").length,
      items: I.length, pub: pub.length, draft: I.filter((x) => x.status === "draft").length, approved: I.filter((x) => x.status === "approved").length, people: people.length, noConsent: noConsent.length, consent: people.filter((x) => x.consent).length, byKind, ch,
      last, lastAgo: last && last.date ? gap(last.date, d) : null, stories: I.filter((x) => x.kind === "قصة نجاح").length };
  }
  /* لـ«ما يحتاجه اليوم»: تسليم إعلامي متأخر أو يحلّ خلال 3 أيام، ومحتوى فيه أشخاص بلا موافقة نشر */
  function alerts(day) {
    const d = day || today(), out = [];
    dels().filter((x) => x.status !== "sent" && x.due).forEach((x) => { const g = gap(d, x.due); if (g < 0) out.push({ tone: "bad", title: "تسليم إعلامي متأخر — " + x.kind + (x.period ? " " + monthName(x.period) : ""), sub: "كان موعده " + dmy(x.due) + " (متأخر " + (-g) + " يوماً)" }); else if (g <= 3) out.push({ tone: "warn", title: "تسليم إعلامي قريب — " + x.kind + (x.period ? " " + monthName(x.period) : ""), sub: (g === 0 ? "موعده اليوم" : "موعده بعد " + g + " يوم") + " (" + dmy(x.due) + ")" }); });
    items().filter((x) => x.people && !x.consent && x.status !== "draft").forEach((x) => out.push({ tone: "warn", title: "محتوى فيه أشخاص بلا موافقة نشر — " + (x.title || x.kind), sub: lab(ISTATUS, x.status) + (x.channel ? " على " + x.channel : "") }));
    return out;
  }

  function tiles() {
    const s = stats(), T = App.trackStats; if (!T) return "";
    return T.section("med-stats", "حال الإعلام والتوثيق", "تسليمات الجهة الداعمة وسجل المحتوى", [
      T.tile({ title: "التسليمات الإعلامية", a: s.late ? "#b91c1c" : "#4338ca", b: s.late ? "#991b1b" : "#6d28d9", n: s.sent, unit: "سُلّمت من " + s.dels, pct: pct(s.sent, s.dels), boxes: [["مفتوحة", s.openN], ["متأخرة", s.late]], last: ["أقربها", s.next ? dmy(s.next.due) : "—"] }),
      T.tile({ title: "التقارير الشهرية", a: "#075985", b: "#1e40af", n: s.monthlyDueSent + "/" + s.monthlyDue, unit: "مستحق ومسلَّم حتى اليوم", pct: pct(s.monthlyDueSent, s.monthlyDue), boxes: [["الكل", s.monthly], ["سُلّمت", s.monthlySent]], last: ["موعدها", "7 من كل شهر"] }),
      T.tile({ title: "المحتوى الإعلامي", a: "#115e59", b: "#065f46", n: s.items, unit: "مادة", pct: pct(s.pub, s.items), boxes: [["منشورة", s.pub], ["معتمدة", s.approved], ["مسودة", s.draft], ["قصص نجاح", s.stories]], last: ["آخر نشر", s.last ? "قبل " + s.lastAgo + " يوماً" : "—"] }),
      T.tile({ title: "موافقات النشر", a: s.noConsent ? "#9a3412" : "#166534", b: s.noConsent ? "#7c2d12" : "#14532d", n: s.noConsent, unit: "تنقصها موافقة", pct: pct(s.consent, s.people), boxes: [["فيها أشخاص", s.people], ["موافقتها موثّقة", s.consent]], last: ["القاعدة", "لا نشر بلا موافقة"] }),
    ], "");
  }
  function channelTiles() {
    const s = stats(), T = App.trackStats, ks = Object.keys(s.ch); if (!T || !ks.length) return "";
    return T.section("med-channels", "المحتوى حسب القناة", "الشريط: نسبة المنشور من مواد القناة", ks.map((c, i) => T.tile({ title: c, a: PALETTE[i % PALETTE.length][0], b: PALETTE[i % PALETTE.length][1], n: s.ch[c].n, unit: "مادة", pct: pct(s.ch[c].pub, s.ch[c].n), boxes: [["منشورة", s.ch[c].pub], ["غير منشورة", s.ch[c].n - s.ch[c].pub]] })), "");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (id, v, type, ph) => '<input type="' + (type || "text") + '" id="' + id + '" value="' + esc(v == null ? "" : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ">";
  const sel = (id, list, cur) => '<select id="' + id + '">' + list.map((o) => { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select>";

  function delTable() {
    const d = today(), l = dels().slice().sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
    return '<div class="card"><h3>التسليمات الإعلامية</h3>' + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="md-list"><thead><tr><th>النوع</th><th>الفترة</th><th>الموعد</th><th>الحالة</th><th>تاريخ التسليم</th><th>موضع الملف</th><th></th></tr></thead><tbody>'
      + l.map((x) => '<tr class="' + (isLate(x, d) ? "as-today" : x.status === "sent" ? "as-past" : "") + '"><td><b>' + esc(x.kind) + "</b>" + (x.notes ? "<br><small>" + esc(x.notes) + "</small>" : "") + "</td><td>" + (x.period ? monthName(x.period) : "—") + "</td><td>" + dmy(x.due) + "</td><td>" + lab(DSTATUS, x.status) + (isLate(x, d) ? " ⚠" : "") + "</td><td>" + dmy(x.sentAt) + "</td><td>" + esc(x.where || "—")
        + '</td><td class="lc-act">' + (x.status !== "sent" ? '<button type="button" class="btn secondary small" data-md="done" data-id="' + esc(x.id) + '">سُلِّم</button>' : "") + '<button type="button" class="btn secondary small" data-md="edit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-md="del" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
      + "</tbody></table></div>" : "<p>لا تسليمات بعد. أنشئ التقارير الشهرية من الزر أدناه، أو أضف تسليماً.</p>") + "</div>";
  }
  function delForm() {
    const x = dels().find((y) => y.id === editD) || {};
    return '<div class="card" id="md-form"><h3>' + (editD ? "تعديل تسليم" : "تسليم إعلامي") + '</h3><div class="sf-form">'
      + field("النوع", sel("md-kind", DKINDS, x.kind || DKINDS[0])) + field("الفترة (للشهري)", inp("md-period", x.period, "month")) + field("الموعد", inp("md-due", x.due, "date")) + field("الحالة", sel("md-status", DSTATUS, x.status || "todo"))
      + field("تاريخ التسليم", inp("md-sentAt", x.sentAt, "date")) + field("موضع الملف", inp("md-where", x.where, "text", "مثل: التقارير/الإعلامية/تقرير نوفمبر"), true) + field("ملاحظات", '<textarea id="md-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-md="save">حفظ</button>' + (editD ? '<button type="button" class="btn secondary" data-md="cancel">إلغاء</button>' : "")
      + '<label class="field" style="display:inline-flex;gap:6px;align-items:center;margin:0"><span>التقارير الشهرية من شهر</span><input type="month" id="md-gen" value="2026-04"></label><button type="button" class="btn secondary" data-md="gen">أنشئ تقارير الأشهر الناقصة</button></div>'
      + '<p class="cc-note">الزر ينشئ تقريراً شهرياً لكل شهر منتهٍ من الشهر المحدد حتى الشهر الماضي، موعده السابع من الشهر التالي، دون تكرار ما أُنشئ.</p></div>';
  }
  function itemTable() {
    const ql = q.trim(), l = items().filter((x) => (!fKind || x.kind === fKind) && (!ql || [x.title, x.channel, x.track, x.notes].join(" ").includes(ql))).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    return '<div class="card"><h3>سجل المحتوى الإعلامي</h3><div class="sf-bar"><input type="search" id="mi-q" placeholder="ابحث بالعنوان أو القناة أو المسار" value="' + esc(q) + '"><label class="field"><span>النوع</span><select id="mi-fkind"><option value="">الكل</option>' + IKINDS.map((k) => "<option" + (k === fKind ? " selected" : "") + ">" + k + "</option>").join("") + '</select></label><button type="button" class="btn secondary small" data-md="xlsx">⤓ Excel</button></div>'
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="mi-list"><thead><tr><th>التاريخ</th><th>العنوان</th><th>النوع</th><th>القناة</th><th>الحالة</th><th>موافقة</th><th>الرابط / الموضع</th><th></th></tr></thead><tbody>'
        + l.map((x) => "<tr><td>" + dmy(x.date) + "</td><td><b>" + esc(x.title || "—") + "</b>" + (x.track ? "<br><small>" + esc(x.track) + "</small>" : "") + "</td><td>" + esc(x.kind) + "</td><td>" + esc(x.channel || "—") + "</td><td>" + lab(ISTATUS, x.status) + '</td><td class="' + (x.people && !x.consent && x.status !== "draft" ? "sf-warn" : "") + '">' + (x.people ? (x.consent ? "موثّقة" : "ناقصة") : "لا أشخاص") + "</td><td>" + (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">رابط</a>' : "") + (x.where ? " " + esc(x.where) : "") + (!x.url && !x.where ? "—" : "")
          + '</td><td class="lc-act"><button type="button" class="btn secondary small" data-md="iedit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-md="idel" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")
        + "</tbody></table></div>" : "<p>لا محتوى مسجَّل بعد.</p>") + "</div>";
  }
  function itemForm() {
    const x = items().find((y) => y.id === editI) || {};
    return '<div class="card" id="mi-form"><h3>' + (editI ? "تعديل مادة إعلامية" : "مادة إعلامية") + '</h3><div class="sf-form">'
      + field("العنوان", inp("mi-title", x.title), true) + field("النوع", sel("mi-kind", IKINDS, x.kind || IKINDS[0])) + field("القناة", sel("mi-channel", CHANNELS, x.channel || CHANNELS[0])) + field("التاريخ", inp("mi-date", x.date || today(), "date")) + field("الحالة", sel("mi-status", ISTATUS, x.status || "draft"))
      + field("المسار", inp("mi-track", x.track)) + field("الرابط", inp("mi-url", x.url, "url", "https://")) + field("موضع الملفات (صور أو فيديو)", inp("mi-where", x.where, "text", "مثل: الاعلام/تغطية الافتتاح"), true)
      + field("فيها أشخاص (صور أو أسماء أو قصة)", '<select id="mi-people"><option value="0"' + (x.people ? "" : " selected") + '>لا</option><option value="1"' + (x.people ? " selected" : "") + ">نعم</option></select>")
      + field("موافقة النشر موثّقة", '<select id="mi-consent"><option value="0"' + (x.consent ? "" : " selected") + '>لا</option><option value="1"' + (x.consent ? " selected" : "") + ">نعم</option></select>")
      + field("ملاحظات", '<textarea id="mi-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-md="isave">حفظ</button>' + (editI ? '<button type="button" class="btn secondary" data-md="icancel">إلغاء</button>' : "") + '</div><p class="cc-note">لا تُكتب أسماء المستفيدين في العنوان. وما فيه أشخاص يلزمه موافقة موثّقة قبل اعتماده أو نشره.</p></div>';
  }

  function render() {
    const box = $("md-body"); if (!box) return;
    box.innerHTML = tiles() + channelTiles() + delTable() + delForm() + itemTable() + itemForm();
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  function saveDel() {
    const kind = val("md-kind"), status = val("md-status"), sentAt = val("md-sentAt");
    if (status === "sent" && !sentAt) return App.ui.toast("اكتب تاريخ التسليم لما سُلِّم");
    if (kind === "تقرير إعلامي شهري" && !val("md-period")) return App.ui.toast("اختر شهر التقرير");
    const rec = { kind, period: val("md-period"), due: val("md-due") || (kind === "تقرير إعلامي شهري" && val("md-period") ? dueOfMonth(val("md-period")) : ""), status, sentAt: status === "sent" ? sentAt : "", where: val("md-where"), notes: val("md-notes"), at: Date.now() };
    const l = dels(), i = l.findIndex((x) => x.id === editD);
    if (!rec.due) return App.ui.toast("اكتب موعد التسليم");
    if (i < 0 && kind === "تقرير إعلامي شهري" && l.some((x) => x.kind === kind && x.period === rec.period)) return App.ui.toast("تقرير هذا الشهر موجود؛ افتحه للتعديل");
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid("md") }, rec));
    editD = ""; save(); App.ui.toast("حُفظ التسليم"); render();
  }
  function genMonths() {
    const from = val("md-gen"); if (!/^\d{4}-\d{2}$/.test(from)) return App.ui.toast("اختر شهر البداية");
    const now = new Date(), last = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0"), l = dels(); let n = 0, cur = from;
    for (let guard = 0; cur < last && guard < 120; guard++) {
      if (!l.some((x) => x.kind === "تقرير إعلامي شهري" && x.period === cur)) { l.push({ id: uid("md"), kind: "تقرير إعلامي شهري", period: cur, due: dueOfMonth(cur), status: "todo", at: Date.now() }); n++; }
      const [y, m] = cur.split("-").map(Number); cur = (m === 12 ? y + 1 : y) + "-" + String(m === 12 ? 1 : m + 1).padStart(2, "0");
    }
    save(); App.ui.toast(n ? "أُنشئ " + n + " تقرير شهري" : "لا أشهر ناقصة"); render();
  }
  function saveItem() {
    const title = val("mi-title"); if (!title) return App.ui.toast("اكتب عنوان المادة");
    const people = val("mi-people") === "1", consent = people && val("mi-consent") === "1", status = val("mi-status");
    if (people && !consent && status !== "draft") return App.ui.toast("ما فيه أشخاص لا يُعتمد ولا يُنشر قبل توثيق الموافقة؛ اتركه مسودة");
    const rec = { title, kind: val("mi-kind"), channel: val("mi-channel"), date: val("mi-date"), status, track: val("mi-track"), url: val("mi-url"), where: val("mi-where"), people, consent, notes: val("mi-notes"), at: Date.now() };
    if (rec.url && !/^https?:\/\//i.test(rec.url)) return App.ui.toast("الرابط يبدأ بـ https://");
    const l = items(), i = l.findIndex((x) => x.id === editI);
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid("mi") }, rec));
    editI = ""; save(); App.ui.toast("حُفظت المادة"); render();
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("التسليمات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["النوع", "الفترة", "الموعد", "الحالة", "تاريخ التسليم", "موضع الملف", "ملاحظات"]);
    dels().slice().sort((a, b) => String(a.due).localeCompare(String(b.due))).forEach((x) => ws.addRow([x.kind, x.period ? monthName(x.period) : "", dmy(x.due), lab(DSTATUS, x.status), dmy(x.sentAt), x.where, x.notes]));
    const w2 = wb.addWorksheet("المحتوى", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    w2.addRow(["التاريخ", "العنوان", "النوع", "القناة", "الحالة", "المسار", "فيها أشخاص", "الموافقة", "الرابط", "الموضع", "ملاحظات"]);
    items().slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach((x) => w2.addRow([dmy(x.date), x.title, x.kind, x.channel, lab(ISTATUS, x.status), x.track, x.people ? "نعم" : "لا", x.people ? (x.consent ? "موثّقة" : "ناقصة") : "", x.url, x.where, x.notes]));
    [ws, w2].forEach((w) => { w.getRow(1).font = { bold: true }; w.columns.forEach((c, i) => { c.width = i === 1 || i >= 8 ? 30 : 16; }); });
    App.ui.download("الإعلام والتوثيق - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-md]"); if (!b) return;
    const a = b.dataset.md, id = b.dataset.id, scroll = (el) => { const f = $(el); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); };
    if (a === "save") saveDel();
    else if (a === "cancel") { editD = ""; render(); }
    else if (a === "edit") { editD = id; render(); scroll("md-form"); }
    else if (a === "done") { const x = dels().find((y) => y.id === id); if (x) { x.status = "sent"; x.sentAt = today(); save(); render(); } }
    else if (a === "del") { const x = dels().find((y) => y.id === id); if (x && window.confirm("حذف تسليم «" + x.kind + (x.period ? " " + monthName(x.period) : "") + "»؟")) { App.store.get().mediaDeliverables = dels().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "gen") genMonths();
    else if (a === "isave") saveItem();
    else if (a === "icancel") { editI = ""; render(); }
    else if (a === "iedit") { editI = id; render(); scroll("mi-form"); }
    else if (a === "idel") { const x = items().find((y) => y.id === id); if (x && window.confirm("حذف المادة «" + (x.title || x.kind) + "»؟")) { App.store.get().mediaItems = items().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "xlsx") xlsx();
  });
  document.addEventListener("change", (e) => { if (e.target.id === "mi-fkind") { fKind = e.target.value; render(); } });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "mi-q") return;
    q = e.target.value; const pos = e.target.selectionStart; render(); const s = $("mi-q"); if (s) { s.focus(); s.setSelectionRange(pos, pos); }
  });

  /* تعبئة من ملف: مادة بنفس العنوان تُكمَّل خاناتها الفارغة، وغيرها تُضاف */
  function plan(records) {
    const F = App.fill, l = items(), used = new Set(), FL = { kind: "النوع", channel: "القناة", date: "التاريخ", status: "الحالة", track: "المسار", where: "مكان الملف", notes: "ملاحظات" };
    return records.map((r) => {
      const title = String((r && r.title) || "").trim(); if (!title) return { title: "", changes: [] };
      const x = l.find((y) => !used.has(y.id) && F.nk(y.title) === F.nk(title)); if (x) used.add(x.id);
      const set = {}, ch = x ? [] : ["مادة جديدة"];
      Object.keys(FL).forEach((k) => { if (r[k] && !(x && x[k])) { set[k] = String(r[k]); ch.push(FL[k] + ": " + (k === "date" ? F.dmy(r[k]) : k === "notes" ? "…" : r[k])); } });
      return { title, changes: ch, apply() { if (x) Object.assign(x, set, { at: Date.now() }); else l.push(Object.assign({ id: uid("mi"), title, kind: "خبر", status: "draft", people: 0, consent: false }, set, { at: Date.now() })); } };
    });
  }
  App.media = { plan, render, stats, alerts, dels, items, dueOfMonth };
})(window.App = window.App || {});
