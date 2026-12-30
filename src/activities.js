/* الأنشطة والفعاليات الخارجية (معارض، زيارات، مشاركات…): سجل مستقل، لكل نشاط تقرير Word/PDF بصوره،
   ويدخل تلقائياً في تقارير الإنجاز (اليومي والأسبوعي والشهري) عند «خذ البيانات». كل نشاط قيد مستقل في قسم activities. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const list = () => { const s = App.store.get(); return (s.activities = Array.isArray(s.activities) ? s.activities : []); };
  const TYPES = ["معرض", "بازار وتسويق منتجات", "زيارة ميدانية", "مشاركة في فعالية", "ورشة خارجية", "استقبال وفد", "تغطية إعلامية", "أخرى"];
  const MAX_PHOTOS = 4;
  const st = { edit: null, from: "", to: "", type: "" };
  const num = (v) => Number(String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "")) || 0;
  const dmy = (d) => String(d || "").split("-").reverse().join("/");

  const inRange = (from, to) => list().filter((a) => a.date && (!from || a.date >= from) && (!to || a.date <= to)).sort((a, b) => a.date.localeCompare(b.date));
  /* سطر النشاط كما يدخل التقارير */
  const line = (a) => (a.type && a.type !== "أخرى" ? a.type + ": " : "") + a.title + (a.place ? " — " + a.place : "") + (num(a.people) ? " (" + num(a.people) + " مستفيداً)" : "") + " بتاريخ " + dmy(a.date) + (a.results ? "، " + String(a.results).replace(/\s*\n\s*/g, "؛ ").replace(/[.\s]+$/, "") : "");

  /* تُضاف إلى ناتج «خذ البيانات» في تقرير الإنجاز: أسطر في حقل النتائج، وصف في جدول المؤشرات */
  function intoReport(tplId, from, to, out) {
    const visits = (App.visits && out ? App.visits.intoReport(tplId, from, to, out) : 0) + (App.stories && out ? App.stories.intoReport(tplId, from, to, out) : 0);
    const acts = inRange(from, to); if (!acts.length || !out) return visits ? 1 : 0;
    const fields = (out.fields = out.fields || {}), tables = (out.tables = out.tables || {});
    const add = (key) => {
      const have = String(fields[key] || ""), fresh = acts.filter((a) => !have.includes(a.title)).map((a) => "- " + line(a));
      if (fresh.length) fields[key] = [have, ...fresh].filter(Boolean).join("\n");
    };
    const t1 = (tables.t1 = tables.t1 || []), has = (a) => t1.some((r) => String(r[1] || "").includes(a.title));
    if (tplId === "PR-F01") add("2:أبرز الإنجازات");
    else if (tplId === "PR-F02") { add("1:النتائج والمستفيدون والمناطق"); acts.filter((a) => !has(a)).forEach((a) => t1.push(["", "نشاط خارجي: " + a.title, "مستفيد", "", num(a.people) ? String(num(a.people)) : "", "", ""])); }
    else if (tplId === "PR-F03") { add("1:المناطق والتغطية والفجوات"); acts.filter((a) => !has(a)).forEach((a) => t1.push(["", "نشاط خارجي: " + a.title + " (مستفيد)", "", num(a.people) ? String(num(a.people)) : "", "", "", ""])); }
    return acts.length;
  }

  /* ===== التقارير ===== */
  const images = (a) => (a.photos || []).map((p) => { const w = Math.min(440, 300 * (p.w / p.h)); return { kind: "image", src: p.src, widthPt: Math.round(w), heightPt: Math.round(w * (p.h / p.w)), alt: a.title }; });
  function report(a) {
    const rows = [["النوع", a.type], ["التاريخ", dmy(a.date)], ["المكان", a.place], ["الجهات المشاركة", a.partner], ["عدد المستفيدين", num(a.people) ? String(num(a.people)) : ""], ["المسؤول", a.owner]].filter((x) => x[1]);
    const out = [{ kind: "title", text: "تقرير نشاط: " + a.title }, { kind: "table", headers: ["البند", "البيان"], widths: [0.3, 0.7], align: ["center", "left"], rows }];
    [["goal", "الهدف والفئة المستهدفة"], ["details", "وصف النشاط وآلية التنفيذ"], ["results", "أبرز النتائج والأثر"], ["challenges", "التحديات والدروس المستفادة"], ["next", "التوصيات والمتابعة"]].forEach(([k, t]) => {
      if (String(a[k] || "").trim()) out.push({ kind: "title", text: t, sizePt: 13 }, { kind: "para", text: a[k] });
    });
    if ((a.photos || []).length) out.push({ kind: "title", text: "صور من النشاط", sizePt: 13 }, ...images(a));
    out.push({ kind: "signature", lines: ["منسق المشروع", ""] });
    return out;
  }
  function summary(from, to) {
    const acts = inRange(from, to);
    const period = from || to ? " (" + (from ? "من " + dmy(from) : "") + (to ? " إلى " + dmy(to) : "") + ")" : "";
    return [{ kind: "title", text: "الأنشطة والفعاليات الخارجية للمشروع" + period },
      { kind: "table", headers: ["م", "التاريخ", "النشاط", "المكان", "المستفيدون", "أبرز النتائج"], widths: [0.05, 0.13, 0.27, 0.15, 0.1, 0.3], align: ["center", "center", "left", "left", "center", "left"],
        rows: acts.map((a, i) => [String(i + 1), dmy(a.date), (a.type ? a.type + ": " : "") + a.title, a.place || "", num(a.people) ? String(num(a.people)) : "", a.results || ""]) },
      { kind: "para", text: "عدد الأنشطة: " + acts.length + " · مجموع المستفيدين: " + acts.reduce((p, a) => p + num(a.people), 0) }];
  }
  async function output(blocks, name, kind) {
    if (kind === "print") return App.docRender.print(blocks, name, false);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ }
    const conv = [];                                            // ملف Word يتوقّع PNG
    for (const b of blocks) conv.push(b.kind === "image" ? Object.assign({}, b, { src: await redraw(b.src, "image/png", 900).then((r) => r.src) }) : b);
    return App.docRender.exportWord(conv, App.docRender.cleanFileName(name));
  }

  function redraw(src, type, max) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        resolve({ src: c.toDataURL(type, 0.75), w: c.width, h: c.height });
      };
      im.onerror = () => reject(new Error("تعذّرت قراءة الصورة"));
      im.src = src;
    });
  }
  async function addPhotos(files) {
    const a = st.edit; if (!a) return;
    a.photos = a.photos || [];
    for (const f of files) {
      if (a.photos.length >= MAX_PHOTOS) { App.ui.toast("الحدّ " + MAX_PHOTOS + " صور للنشاط"); break; }
      const url = URL.createObjectURL(f);
      try { a.photos.push(await redraw(url, "image/jpeg", 1000)); } catch (e) { App.ui.toast(e.message); }
      finally { URL.revokeObjectURL(url); }
    }
    render();
  }

  /* ===== الواجهة ===== */
  const field = (k, label, type, a) => '<label class="field"><span>' + label + '</span><input type="' + type + '" data-xa-f="' + k + '" value="' + esc(a[k]) + '"' + (type === "text" && k === "people" ? ' inputmode="numeric"' : "") + "></label>";
  const area = (k, label, a) => '<label class="field ac-wide"><span>' + label + '</span><textarea rows="2" data-xa-f="' + k + '">' + esc(a[k]) + "</textarea></label>";
  function form(a) {
    return '<div class="card ac-form"><h3>' + (list().some((x) => x.id === a.id) ? "تعديل النشاط" : "نشاط جديد") + '</h3><div class="xa-grid">'
      + field("title", "اسم النشاط *", "text", a) + '<label class="field"><span>النوع</span><select data-xa-f="type">' + TYPES.map((t) => "<option" + (a.type === t ? " selected" : "") + ">" + t + "</option>").join("") + "</select></label>"
      + field("date", "التاريخ *", "date", a) + field("place", "المكان", "text", a) + field("partner", "الجهات المشاركة", "text", a) + field("people", "عدد المستفيدين", "text", a) + field("owner", "المسؤول", "text", a)
      + area("goal", "الهدف والفئة المستهدفة", a) + area("details", "وصف النشاط وآلية التنفيذ", a) + area("results", "أبرز النتائج والأثر (تظهر في تقارير الإنجاز)", a) + area("challenges", "التحديات والدروس المستفادة", a) + area("next", "التوصيات والمتابعة", a) + "</div>"
      + '<div class="xa-photos">' + (a.photos || []).map((p, i) => '<figure><img src="' + esc(p.src) + '" alt="صورة النشاط"><button type="button" class="cc-link" data-xa="rm-photo" data-i="' + i + '">إزالة</button></figure>').join("")
      + '<label class="btn secondary small">➕ صور (حتى ' + MAX_PHOTOS + ')<input type="file" id="xa-photos" accept="image/*" multiple hidden></label></div>'
      + '<div class="btn-row"><button type="button" class="btn" data-xa="save">حفظ النشاط</button><button type="button" class="btn secondary" data-xa="cancel">إلغاء</button></div></div>';
  }
  function render() {
    const box = $("xa-body"); if (!box) return;
    if (st.edit) { box.innerHTML = form(st.edit); return; }
    const all = inRange(st.from, st.to).filter((a) => !st.type || a.type === st.type).reverse();
    box.innerHTML = '<div class="card"><div class="btn-row"><button type="button" class="btn navy" data-xa="new">➕ نشاط جديد</button>'
      + '<label class="field" style="min-width:0"><span>من</span><input type="date" id="xa-from" value="' + esc(st.from) + '"></label><label class="field" style="min-width:0"><span>إلى</span><input type="date" id="xa-to" value="' + esc(st.to) + '"></label>'
      + '<label class="field" style="min-width:0"><span>النوع</span><select id="xa-type"><option value="">الكل</option>' + TYPES.map((t) => "<option" + (st.type === t ? " selected" : "") + ">" + t + "</option>").join("") + "</select></label>"
      + '<button type="button" class="btn secondary" data-xa="sum-word"' + (all.length ? "" : " disabled") + '>⬇️ كشف Word</button><button type="button" class="btn secondary" data-xa="sum-print"' + (all.length ? "" : " disabled") + ">طباعة / PDF</button></div>"
      + '<p class="cc-note">' + all.length + " نشاطاً · " + App.ui.fmt(all.reduce((p, a) => p + num(a.people), 0)) + " مستفيداً. تدخل هذه الأنشطة تقارير الإنجاز عند «خذ البيانات» بحسب تاريخها.</p></div>"
      + (all.length ? all.map((a) => '<div class="card ac-item"><div class="xa-head"><h3>' + esc(a.title) + '</h3><span class="xa-tag">' + esc(a.type) + "</span></div><p class=\"cc-note\">" + esc([dmy(a.date), a.place, a.partner, num(a.people) ? num(a.people) + " مستفيداً" : ""].filter(Boolean).join(" · ")) + "</p>"
        + (a.results ? "<p>" + esc(a.results) + "</p>" : "") + ((a.photos || []).length ? '<div class="xa-photos">' + a.photos.map((p) => '<figure><img src="' + esc(p.src) + '" alt="' + esc(a.title) + '" loading="lazy"></figure>').join("") + "</div>" : "")
        + '<div class="btn-row">' + [["edit", "تعديل"], ["word", "تقرير Word"], ["print", "طباعة / PDF"], ["del", "حذف"]].map(([k, t]) => '<button type="button" class="btn secondary small" data-xa="' + k + '" data-id="' + esc(a.id) + '">' + t + "</button>").join("") + "</div></div>").join("")
        : '<div class="card"><p class="cc-note">لا أنشطة بعد. اضغط «نشاط جديد» لإضافة معرض أو زيارة أو مشاركة.</p></div>');
  }

  function save() {
    const a = st.edit; if (!a) return false;
    if (!String(a.title || "").trim() || !a.date) { App.ui.toast("اكتب اسم النشاط وتاريخه"); return false; }
    const l = list(), i = l.findIndex((x) => x.id === a.id);
    if (i >= 0) l[i] = a; else l.push(a);
    App.store.save(); st.edit = null; render(); App.ui.toast("حُفظ النشاط");
    return true;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#view-activities [data-xa]"); if (!b) return;
    const act = b.dataset.xa, a = list().find((x) => x.id === b.dataset.id);
    if (act === "new") { st.edit = { id: "xa-" + Date.now().toString(36), type: TYPES[0], date: App.ui.todayISO(), title: "", createdAt: new Date().toISOString(), photos: [] }; return render(); }
    if (act === "cancel") { st.edit = null; return render(); }
    if (act === "save") return save();
    if (act === "rm-photo") { st.edit.photos.splice(+b.dataset.i, 1); return render(); }
    if (act === "sum-word" || act === "sum-print") return output(summary(st.from, st.to), "كشف الأنشطة الخارجية " + App.ui.todayISO(), act === "sum-print" ? "print" : "word");
    if (!a) return;
    if (act === "edit") { st.edit = JSON.parse(JSON.stringify(a)); return render(); }
    if (act === "word" || act === "print") return output(report(a), "تقرير نشاط - " + a.title, act);
    if (act === "del" && window.confirm("حذف «" + a.title + "»؟")) { list().splice(list().indexOf(a), 1); App.store.save(); render(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest("#view-activities")) return;
    if (t.id === "xa-photos") { const f = [...t.files]; t.value = ""; return addPhotos(f); }
    if (t.id === "xa-from" || t.id === "xa-to" || t.id === "xa-type") { st[t.id.slice(3)] = t.value; return render(); }
    if (t.dataset.xaF && st.edit) st.edit[t.dataset.xaF] = t.value;
  });
  document.addEventListener("input", (e) => { const t = e.target; if (t.dataset && t.dataset.xaF && st.edit) st.edit[t.dataset.xaF] = t.value; });

  App.activities = { render, intoReport, report, summary, inRange, line, save, _state: st };
})(window.App = window.App || {});
