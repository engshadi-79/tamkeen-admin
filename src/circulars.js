/* أرشيف تعميمات مجموعة الموظفين على واتساب: كل تعميم قيد مستقل في قسم circulars.
   الموقع لا يتصل بواتساب: المستخدم يلصق الرسالة، أو يرفع ملف «تصدير الدردشة» فيُقرأ في المتصفح، ولا يُحفظ منه إلا ما يعلّمه. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const list = () => { const s = App.store.get(); return (s.circulars = Array.isArray(s.circulars) ? s.circulars : []); };
  const CATS = ["دوام وإجازات", "تدريب ومتدربون", "تقارير ومتابعة", "اجتماعات", "مالية ولوازم", "تعليمات إدارية", "تهنئة ومناسبات", "عام"];
  const MAX_PHOTOS = 3, SHOW = 200;
  const st = { edit: null, q: "", cat: "", month: "", shown: 30, pre: null, paste: "", busy: false };
  const west = (v) => String(v || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
  const norm = (s) => west(s).replace(/[\u064B-\u0652\u0640*_~]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().toLowerCase();
  const dmy = (d) => String(d || "").split("-").reverse().join("/");
  const plain = (t) => String(t || "").replace(/(^|[\s(«])([*_~])(\S(?:[^\n]*?\S)?)\2(?=$|[\s).،؛:»!؟])/gm, "$1$3");   // تنسيق واتساب ‎*غامق*‎
  const uid = () => "ta-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const sorted = (l) => l.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.time || "").localeCompare(String(a.time || "")));

  /* ===== قراءة الدردشة ===== */
  const DATE = "(\\d{1,4})[/.\\-](\\d{1,2})[/.\\-](\\d{1,4})", TIME = "(\\d{1,2}):(\\d{2})(?::\\d{2})?\\s*(ص|م|[AaPp]\\.?\\s?[Mm]\\.?)?";
  const HEAD = new RegExp("^\\[?" + DATE + "[,،]?\\s+" + TIME + "\\]?\\s*(?:[-–]\\s*)?(.*)$"), COPIED = new RegExp("^\\[" + TIME + "[,،]?\\s+" + DATE + "\\]\\s*(.*)$");
  const NOISE = /^(<?\s*(media omitted|تم (استبعاد|حذف|إدراج) (الوسائط|بدون)[^>]*)\s*>?|null|this message was deleted\.?|you deleted this message\.?|(لقد )?(تم حذف|حذفت) هذه الرسالة\.?|(image|video|audio|sticker|document|GIF) omitted)$/i;
  const ATTACHED = /\((?:file attached|الملف مرفق|ملف مرفق)\)|<(?:attached|مرفق|المرفق)\s*:/i;
  function parseChat(raw, names) {
    const lines = String(raw || "").replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "").replace(/[\u00A0\u202F]/g, " ").split(/\r?\n/), out = [];
    let cur = null;
    lines.forEach((line) => {
      const w = west(line); let m = w.match(HEAD), d = null;
      if (m) d = [m[1], m[2], m[3], m[4], m[5], m[6], m[7]]; else if ((m = w.match(COPIED))) d = [m[4], m[5], m[6], m[1], m[2], m[3], m[7]];
      if (!d) { if (cur) cur.text += "\n" + line; return; }
      cur = null;
      const rest = d[6] ? line.slice(line.length - d[6].length) : "", s = rest.match(/^([^:\n]{1,60}):\s?([\s\S]*)$/);
      if (!s) return;   // رسالة من النظام: انضم، غادر، غيّر اسم المجموعة
      cur = { d: d.slice(0, 3).map(Number), y: d[0].length === 4, h: +d[3], mi: d[4], ap: d[5] || "", sender: s[1].replace(/^~\s*/, "").trim(), text: s[2] }; out.push(cur);
    });
    /* يوم/شهر أم شهر/يوم؟ يُستدل من رقم أكبر من 12، والأصل يوم/شهر */
    const two = (n) => String(n).padStart(2, "0"), now = new Date(Date.now() + 864e5), max = now.getFullYear() + two(now.getMonth() + 1) + two(now.getDate());
    const short = out.filter((x) => !x.y), late = (m, d) => short.some((x) => (x.d[2] < 100 ? 2000 + x.d[2] : x.d[2]) + two(x.d[m]) + two(x.d[d]) > max);
    const mdy = !short.some((x) => x.d[0] > 12) && (short.some((x) => x.d[1] > 12) || (late(1, 0) && !late(0, 1)));   // أو كان يوم/شهر يقع في المستقبل
    return out.map((x) => {
      let [a, b, c] = x.d; const [y, mo, day] = x.y ? [a, b, c] : mdy ? [c, a, b] : [c, b, a];
      const h = /^(م|p)/i.test(x.ap) ? (x.h % 12) + 12 : x.ap ? x.h % 12 : x.h;
      let text = x.text.trim(); const files = ATTACHED.test(text) ? (names || []).filter((n) => text.includes(n)) : [];
      if (ATTACHED.test(text)) {
        const first = text.split("\n")[0], f = files.length ? "" : (first.replace(ATTACHED, "").replace(/>\s*$/, "").trim());
        if (f) files.push(f); text = text.split("\n").slice(1).join("\n").trim();
      }
      text = text.replace(/\s*<(?:تم تعديل هذه الرسالة|This message was edited)>\s*$/i, "");
      return { date: mo > 12 || !mo || !day || day > 31 ? "" : two(y < 100 ? 2000 + y : y) + "-" + two(mo) + "-" + two(day), time: two(h) + ":" + x.mi, sender: x.sender, text: NOISE.test(text) ? "" : plain(text), files };
    }).filter((x) => x.date && (x.text || x.files.length));
  }
  /* بصمة لمنع التكرار عند رفع ملف أحدث للمجموعة نفسها */
  const keyOf = (m) => { const s = m.date + "|" + norm(m.text) + "|" + (m.text ? "" : (m.files || []).join()); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length.toString(36); };
  const saved = (m) => { const k = m.key || keyOf(m); return list().some((x) => x.key === k); };
  const likely = (m) => m.text.length >= 40 && /تعميم|تنويه|تنبيه|اعلان|تذكير|الزملاء|الزميلات|الموظف|المدربين|يرجي|نرجو|الرجاء|يمنع|يتوجب|علي الجميع|ابتداء من|اعتبارا من|تقرر|الاداره/.test(norm(m.text));
  function titleOf(text) {
    const l = plain(text).split("\n").map((x) => x.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/^[\s\-–•.*#]+|[\s*:،.\-–]+$/g, "").trim()).filter(Boolean);
    const main = l.filter((x) => !/^(السلام عليكم|بسم الله|تحيه طيبه|صباح|مساء|الزملاء|الزميلات|الاخوه)/.test(norm(x)));
    let t = main[0] || l[0] || ""; if (norm(t).length < 12 && main[1]) t += ": " + main[1];
    return t.length > 80 ? t.slice(0, 80).replace(/\s+\S*$/, "") + "…" : t;
  }
  function catOf(text) {
    const n = norm(text), has = (re) => re.test(n);
    return has(/تهنئه|نهنئ|مبارك|كل عام|تعزيه|نعزي/) ? CATS[6] : has(/اجتماع/) ? CATS[3] : has(/دوام|اجاز|عطله|بصمه|حضور الموظف|انصراف|تاخير/) ? CATS[0] : has(/تقرير|تقارير|تسليم|كشف|كشوف/) ? CATS[2]
      : has(/راتب|رواتب|ماليه|صرف|مشتريات|لوازم|عهده|فاتوره|فواتير/) ? CATS[4] : has(/متدرب|طلاب|طلبه|دوره|تدريب|جلسه|محاضره/) ? CATS[1] : has(/يمنع|يتوجب|الالتزام|تعليمات|ضروره/) ? CATS[5] : CATS[7];
  }
  const make = (m) => ({ id: uid(), key: m.key || keyOf(m), title: titleOf(m.text) || (m.files && m.files.length ? "تعميم مرفق" : ""), cat: catOf(m.text), date: m.date, time: m.time || "", sender: m.sender || "", body: m.text, photos: [], files: [], url: "", createdAt: new Date().toISOString() });

  /* رسائل جلبتها إضافة «وكيل تمكين» من المحادثة المفتوحة في واتساب ويب (بضغطة المستخدم هناك) */
  function fromAgent(m) {
    const msgs = parseChat((m.items || []).map((x) => String(x.pre || "").trim() + " " + (x.image ? "صورة في واتساب (file attached)\n" : "") + String(x.text || "")).join("\n"));
    if (!msgs.length) return App.ui.toast("لم تُفهم تواريخ الرسائل: استعمل النسخ واللصق");
    st.edit = null; preview(msgs); st.pre.wa = true; st.pre.skipped = Number(m.skipped) || 0; st.pre.end = String(m.end || ""); st.pre.chat = /^(انقر|اضغط|click|tap)\s.*(معلومات|info)/i.test(m.chat || "") ? "" : String(m.chat || ""); render(); const el = $("ta-pre"); if (el) el.scrollIntoView({ block: "start" });
  }
  const post = (type) => window.postMessage({ type, source: "tamkeen-app" }, location.origin);
  window.addEventListener("message", (e) => {
    if (e.source !== window || !e.data || e.data.source !== "tamkeen-agent" || !/^wa/.test(e.data.type)) return;
    if (App.profile && !App.profile.canView("circulars")) return;
    if (e.data.type === "wa-new") { if (st.edit && !window.confirm("وصلت رسائل من واتساب. ترك التعميم المفتوح دون حفظ؟")) return; if (location.hash === "#circulars") post("wa-pull"); else location.hash = "#circulars"; }
    else if (e.data.type === "wa") fromAgent(e.data);
  });
  function preview(msgs, zip) {
    const seen = new Set(), rows = [];
    sorted(msgs).forEach((m) => { m.key = keyOf(m); if (seen.has(m.key)) return; seen.add(m.key); rows.push(m); });
    st.pre = { rows, zip: zip || null, pick: new Set(rows.filter((m) => likely(m) && !saved(m)).map((m) => m.key)), sender: "", q: "", only: rows.some(likely) ? "likely" : "" };   // لا شيء يشبه التعميم: اعرض الكل بدل قائمة فارغة
  }
  async function importFile(file) {
    try {
      let msgs, zip = null;
      if (/\.zip$/i.test(file.name)) {
        if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
        zip = await window.JSZip.loadAsync(file);
        const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir), txt = names.filter((n) => /\.txt$/i.test(n)).sort((a, b) => /chat|دردشة|واتساب/i.test(b) - /chat|دردشة|واتساب/i.test(a))[0];
        if (!txt) throw new Error("لا يوجد ملف دردشة داخل الملف المضغوط");
        msgs = parseChat(await zip.file(txt).async("string"), names.filter((n) => n !== txt));
      } else msgs = parseChat(await file.text());
      if (!msgs.length) throw new Error("لم أجد رسائل: المطلوب ملف «تصدير الدردشة» من واتساب");
      preview(msgs, zip); render(); const el = $("ta-pre"); if (el) el.scrollIntoView({ block: "start" });
    } catch (e) { console.error(e); App.ui.toast("تعذّرت القراءة: " + e.message); }
  }
  /* نص ملصوق: رسائل منسوخة برأسها (وقت واسم) أو نص تعميم واحد */
  function paste(text) {
    const msgs = parseChat(text);
    if (msgs.length > 1) { preview(msgs); msgs.forEach((m) => { if (!saved(m)) st.pre.pick.add(m.key); }); return render(); }
    const m = msgs[0] || { date: App.ui.todayISO(), time: "", sender: "", text: plain(String(text || "").trim()), files: [] };
    if (!m.text) return App.ui.toast("الصق نص التعميم أولاً");
    if (saved(m)) return App.ui.toast("هذا التعميم محفوظ من قبل");
    st.edit = make(m); render();
  }
  const preRows = () => { const p = st.pre, q = norm(p.q); return p.rows.filter((m) => (!p.sender || m.sender === p.sender) && (p.only === "likely" ? likely(m) : p.only === "files" ? m.files.length : p.only === "pick" ? p.pick.has(m.key) : true) && (!q || norm(m.text).includes(q))); };
  const PIC = /\.(jpe?g|png|webp)$/i;
  async function savePicked() {
    const p = st.pre, rows = p.rows.filter((m) => p.pick.has(m.key) && !saved(m)); if (!rows.length || st.busy) return;
    st.busy = true; let missed = 0;
    try {
      for (const m of rows) {
        const c = make(m);
        for (const n of m.files) {
          const z = p.zip && p.zip.file(n);
          if (z && PIC.test(n) && c.photos.length < MAX_PHOTOS) { const url = URL.createObjectURL(await z.async("blob")); try { c.photos.push(await shrink(url)); continue; } catch (e) { /* تُذكر كاسم ملف */ } finally { URL.revokeObjectURL(url); } }
          c.files.push(n.split("/").pop()); missed++;
        }
        list().push(c);
      }
      App.store.save(); st.pre = null;
      App.ui.toast("حُفظ " + rows.length + " تعميماً" + (missed ? "، و" + missed + " مرفقاً حُفظ اسمه فقط: أضف رابطه" : ""));
    } finally { st.busy = false; render(); }
  }
  function shrink(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1300 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); resolve({ src: c.toDataURL("image/jpeg", 0.72), w: c.width, h: c.height });
      };
      im.onerror = () => reject(new Error("تعذّرت قراءة الصورة")); im.src = src;
    });
  }
  const png = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0); ok(c.toDataURL("image/png")); }; im.onerror = no; im.src = src; });

  /* ===== المستندات ===== */
  function blocks(c) {
    const out = [{ kind: "title", text: c.title }, { kind: "bold", text: "التاريخ: " + dmy(c.date) + "     التصنيف: " + c.cat }];
    String(c.body || "").split(/\n+/).map((x) => x.trim()).filter(Boolean).forEach((t) => out.push({ kind: "para", text: t }));
    (c.photos || []).forEach((p) => { const k = Math.min(430 / p.w, 480 / p.h); out.push({ kind: "image", src: p.src, widthPt: Math.round(p.w * k), heightPt: Math.round(p.h * k), alt: c.title }); });
    if (c.url) out.push({ kind: "para", text: "رابط المرفق: " + c.url, sizePt: 10 });
    return out;
  }
  const index = (l) => [{ kind: "title", text: "كشف التعميمات" + (st.month ? " - " + st.month.split("-").reverse().join("/") : "") }, { kind: "table", headers: ["م", "التاريخ", "عنوان التعميم", "التصنيف"], widths: [0.07, 0.17, 0.54, 0.22], align: ["center", "center", "left", "center"], rows: l.map((c, i) => [String(i + 1), dmy(c.date), c.title, c.cat]) }];
  const book = (l) => index(l).concat(l.reduce((a, c) => a.concat([{ kind: "pagebreak" }], blocks(c)), []));
  async function output(b, name, how) {
    name = App.docRender.cleanFileName(name);
    if (how === "pdf") return App.docRender.exportPdf(b, name);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (x) { /* يُحمَّل عند الحاجة */ }
    const conv = []; for (const x of b) conv.push(x.kind === "image" ? Object.assign({}, x, { src: await png(x.src) }) : x);   // ملف Word يتوقّع PNG
    return App.docRender.exportWord(conv, name);
  }

  /* ===== الواجهة ===== */
  const btn = (a, t, cls, extra) => '<button type="button" class="btn ' + (cls || "secondary small") + '" data-ta="' + a + '"' + (extra || "") + ">" + t + "</button>";
  const opts = (l, v, all) => (all ? '<option value="">' + all + "</option>" : "") + l.map(([k, t]) => '<option value="' + esc(k) + '"' + (k === v ? " selected" : "") + ">" + esc(t) + "</option>").join("");
  const filtered = () => { const q = norm(st.q); return sorted(list().filter((c) => (!st.cat || c.cat === st.cat) && (!st.month || String(c.date).startsWith(st.month)) && (!q || norm([c.title, c.body, c.sender].join(" ")).includes(q)))); };
  const inp = (k, t, type, x) => '<label class="field"><span>' + t + '</span><input type="' + (type || "text") + '" data-ta-f="' + k + '" value="' + esc(st.edit[k]) + '"' + (x || "") + "></label>";

  function form(c) {
    return '<div class="card"><h3>' + (list().some((x) => x.id === c.id) ? "تعديل التعميم" : "تعميم جديد") + '</h3><div class="xa-grid">' + inp("title", "العنوان *") + inp("date", "التاريخ *", "date") + '<label class="field"><span>التصنيف</span><select data-ta-f="cat">' + opts(CATS.map((x) => [x, x]), c.cat) + "</select></label>" + inp("sender", "المرسل")
      + '<label class="field xa-wide"><span>نص التعميم</span><textarea rows="9" data-ta-f="body">' + esc(c.body) + "</textarea></label>" + inp("url", "رابط المرفق (اختياري)", "url", ' dir="ltr" placeholder="https://"') + "</div>"
      + ((c.files || []).length ? '<p class="cc-note">مرفقات لم تُحفظ: ' + esc(c.files.join("، ")) + "</p>" : "")
      + '<div class="xa-photos">' + (c.photos || []).map((p, i) => '<figure><img src="' + esc(p.src) + '" alt="صورة التعميم">' + btn("rm-photo", "إزالة", "", ' data-i="' + i + '"') + "</figure>").join("") + '<label class="btn secondary small">➕ صور (حتى ' + MAX_PHOTOS + ')<input type="file" id="ta-photos" accept="image/*" multiple hidden></label></div><div class="btn-row">' + btn("save", "حفظ التعميم", "small") + btn("cancel", "إلغاء", "secondary") + "</div></div>";
  }
  function preCard() {
    const p = st.pre, all = preRows(), rows = all.slice(0, SHOW), n = p.rows.filter((m) => p.pick.has(m.key) && !saved(m)).length, by = new Map(); p.rows.forEach((m) => by.set(m.sender, (by.get(m.sender) || 0) + 1));
    return '<div class="card" id="ta-pre"><h3>اختر التعميمات من رسائل ' + (p.chat ? "«" + esc(p.chat) + "»" : "المجموعة") + '</h3><p class="cc-note">وصلت ' + p.rows.length + " رسالة. " + (p.rows.some(likely) ? "علّمتُ ما يشبه التعميم، فراجعه." : "لم أجد بينها ما يشبه التعميم، فعلّم ما تريد بنفسك.") + " لا يُحفظ إلا المعلَّم.</p>"
      + (p.wa ? '<p class="cc-note" id="ta-wa-note">' + (p.skipped ? "<b>" + p.skipped + " من الصور أو الملفات بلا نص لم تُقرأ</b>، فأضفها يدوياً. " : "") + ({ range: "جُمعت كل رسائل المدة المختارة.", start: "جُمعت الرسائل إلى أقدم ما أتاحه واتساب ويب.", stopped: "أوقفتَ الجمع قبل اكتماله، فقد تنقص الرسائل الأقدم.", limit: "بلغ الجمع حده الأقصى، فقد تنقص الرسائل الأقدم.", changed: "توقف الجمع لأن المحادثة تبدّلت، فقد تنقص الرسائل الأقدم." }[p.end] || "قُرئت الرسائل المحمّلة في واتساب فقط. الإصدار 1.9.0 من الإضافة يجمع الأقدم تلقائياً.") + "</p>" : "")
      + '<div class="vs-bar"><input type="search" id="ta-pq" placeholder="ابحث في الرسائل" value="' + esc(p.q) + '"><select data-ta-p="only" aria-label="العرض">' + opts([["likely", "ما يشبه التعميم"], ["pick", "المعلَّمة فقط"], ["files", "ذات المرفقات"], ["", "كل الرسائل"]], p.only) + '</select><select data-ta-p="sender" aria-label="المرسل">' + opts([...by].sort((a, b) => b[1] - a[1]).map(([s, k]) => [s, s + " (" + k + ")"]), p.sender, "كل المرسلين") + "</select></div>"
      + '<div class="btn-row">' + btn("p-save", "احفظ " + n + " في الأرشيف", "small", n && !st.busy ? "" : " disabled") + btn("p-all", "علّم المعروض") + btn("p-none", "ألغِ تعليم المعروض") + btn("p-cancel", "إلغاء") + "</div>"
      + (rows.length ? '<div class="ta-pick">' + rows.map((m) => { const s = saved(m); return '<label class="ta-msg' + (s ? " saved" : "") + '"><input type="checkbox" data-ta-pick="' + m.key + '"' + (p.pick.has(m.key) && !s ? " checked" : "") + (s ? " disabled" : "") + "><span><small>" + dmy(m.date) + " " + esc(m.time) + " · " + esc(m.sender) + (s ? " · محفوظ من قبل" : "") + (m.files.length ? " · 📎 " + esc(m.files.map((f) => f.split("/").pop()).join("، ")) : "") + "</small>" + esc(m.text.length > 400 ? m.text.slice(0, 400) + "…" : m.text) + "</span></label>"; }).join("") + "</div>" + (all.length > SHOW ? '<p class="cc-note">يُعرض أحدث ' + SHOW + " من " + all.length + ": ضيّق البحث لترى غيرها.</p>" : "") : '<p class="cc-note">لا رسائل بهذا الاختيار.</p>') + "</div>";
  }
  const item = (c) => '<details class="card ta-item" data-id="' + c.id + '"><summary><b>' + esc(c.title) + '</b> <span class="xa-tag">' + esc(c.cat) + "</span><small>" + esc([dmy(c.date), c.sender].filter(Boolean).join(" · ")) + ((c.photos || []).length ? " · 🖼️" : "") + ((c.files || []).length && !c.url ? " · 📎 مرفق ناقص" : "") + '</small></summary><div class="ta-body">' + esc(c.body) + "</div>"
    + ((c.photos || []).length ? '<div class="xa-photos">' + c.photos.map((p) => '<figure><img src="' + esc(p.src) + '" alt="' + esc(c.title) + '" loading="lazy"></figure>').join("") + "</div>" : "") + ((c.files || []).length ? '<p class="cc-note">مرفقات في المجموعة لم تُحفظ هنا: ' + esc(c.files.join("، ")) + "</p>" : "")
    + (/^https?:\/\//i.test(c.url || "") ? '<p><a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">📎 فتح المرفق</a></p>' : "") + '<div class="btn-row">' + [["copy", "نسخ النص"], ["word", "Word"], ["pdf", "PDF"], ["edit", "تعديل"], ["del", "حذف"]].map(([k, t]) => btn(k, t, "", ' data-id="' + c.id + '"')).join("") + "</div></details>";
  function results() {
    const l = filtered(), off = l.length ? "" : " disabled";
    return '<div class="vs-bar"><span>' + l.length + " تعميماً</span>" + btn("index", "كشف Word", "", ' data-h="word"' + off) + btn("index", "كشف PDF", "", ' data-h="pdf"' + off) + btn("book", "النصوص كاملة Word", "", ' data-h="word"' + off) + btn("book", "النصوص كاملة PDF", "", ' data-h="pdf"' + off) + "</div>"
      + (l.length ? l.slice(0, st.shown).map(item).join("") + (l.length > st.shown ? btn("more", "اعرض المزيد (" + (l.length - st.shown) + ")") : "") : '<p class="cc-note">' + (list().length ? "لا تعميمات بهذا البحث." : "لا تعميمات بعد.") + "</p>");
  }
  function render() {
    const box = $("ta-body"); if (!box) return;
    if (!st.pre && !st.edit) post("wa-pull");   // رسائل تنتظر في الإضافة
    if (st.edit) { box.innerHTML = form(st.edit); return; }
    const months = [...new Set(list().map((c) => String(c.date).slice(0, 7)).filter(Boolean))].sort().reverse();
    box.innerHTML = (st.pre ? preCard() : '<details class="card" id="ta-add"' + (list().length ? "" : " open") + '><summary><b>➕ إضافة تعميمات من واتساب</b></summary><h4>جلب من واتساب ويب</h4><p class="cc-note">افتح المجموعة في واتساب ويب، ثم اضغط أيقونة إضافة «وكيل تمكين» ← «اجلب التعميمات». اختر المدة، فتمرّ الإضافة إلى أعلى المحادثة وتجمع رسائلها. يلزم الإصدار 1.9.0 من الإضافة: <a href="extension/tamkeen-center-agent.zip" download>تنزيل الإضافة</a></p><h4>أو لصق تعميم</h4><label class="field"><textarea rows="4" id="ta-paste" aria-label="نص التعميم" placeholder="انسخ الرسالة من المجموعة والصقها هنا">' + esc(st.paste) + '</textarea></label><div class="btn-row">' + btn("paste", "أضف الملصوق", "small") + btn("new", "تعميم فارغ أو صورة")
      + '</div><h4>أو أرشفة القديم دفعة واحدة</h4><p class="cc-note">في واتساب افتح المجموعة، ثم القائمة ← المزيد ← تصدير الدردشة. اختر «تضمين الوسائط» إن كانت التعميمات صوراً. ثم ارفع الملف هنا (zip أو txt).</p><div class="btn-row"><label class="btn secondary small">📥 ارفع ملف الدردشة<input type="file" id="ta-file" accept=".zip,.txt" hidden></label></div><p class="cc-note">يُقرأ الملف في متصفحك ولا يُرفع، ولا تُحفظ إلا الرسائل التي تختارها. وعند رفع ملف أحدث يُستبعد المحفوظ من قبل.</p></details>')
      + '<div class="card"><div class="vs-bar"><input type="search" id="ta-q" placeholder="ابحث في العنوان والنص" value="' + esc(st.q) + '"><select data-ta-s="cat" aria-label="التصنيف">' + opts(CATS.map((x) => [x, x]), st.cat, "كل التصنيفات") + '</select><select data-ta-s="month" aria-label="الشهر">' + opts(months.map((m) => [m, m.split("-").reverse().join("/")]), st.month, "كل الأشهر") + '</select></div><div id="ta-list">' + results() + "</div></div>";
  }
  function save() {
    const c = st.edit; if (!c) return false;
    if (!String(c.title || "").trim() || !c.date) { App.ui.toast("اكتب العنوان والتاريخ"); return false; }
    if (c.url && !/^https?:\/\/\S+$/i.test(c.url.trim())) { App.ui.toast("الرابط يجب أن يبدأ بـ https://"); return false; }
    const l = list(), i = l.findIndex((x) => x.id === c.id); if (i >= 0) l[i] = c; else l.push(c);
    App.store.save(); st.edit = null; st.paste = ""; render(); App.ui.toast("حُفظ التعميم"); return true;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#view-circulars [data-ta]"); if (!b) return;
    const a = b.dataset.ta, how = b.dataset.h, c = list().find((x) => x.id === b.dataset.id), p = st.pre;
    if (a === "paste") return paste($("ta-paste").value);
    if (a === "new") { st.edit = Object.assign(make({ date: App.ui.todayISO(), text: "", files: [] }), { key: "" }); return render(); }
    if (a === "cancel") { st.edit = null; return render(); }
    if (a === "save") return save();
    if (a === "rm-photo") { st.edit.photos.splice(+b.dataset.i, 1); return render(); }
    if (a === "more") { st.shown += 50; $("ta-list").innerHTML = results(); return; }
    if (a === "index") return output(index(filtered()), "كشف التعميمات " + App.ui.todayISO(), how);
    if (a === "book") return output(book(filtered()), "أرشيف التعميمات " + App.ui.todayISO(), how);
    if (a === "p-save") return savePicked();
    if (a === "p-cancel") { st.pre = null; return render(); }
    if (a === "p-all" || a === "p-none") { preRows().slice(0, SHOW).forEach((m) => (a === "p-all" ? p.pick.add(m.key) : p.pick.delete(m.key))); return render(); }
    if (!c) return;
    if (a === "copy") return navigator.clipboard.writeText(c.body || c.title).then(() => App.ui.toast("نُسخ النص"), () => App.ui.toast("تعذّر النسخ"));
    if (a === "word" || a === "pdf") return output(blocks(c), "تعميم - " + c.title, a);
    if (a === "edit") { st.edit = JSON.parse(JSON.stringify(c)); return render(); }
    if (a === "del" && window.confirm("حذف «" + c.title + "»؟")) { list().splice(list().indexOf(c), 1); App.store.save(); render(); }
  });
  document.addEventListener("change", async (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest("#view-circulars")) return;
    const d = t.dataset;
    if (t.id === "ta-file") { const f = t.files[0]; t.value = ""; if (f) importFile(f); return; }
    if (t.id === "ta-photos") {
      const files = [...t.files], c = st.edit; t.value = "";
      for (const f of files) { if (c.photos.length >= MAX_PHOTOS) { App.ui.toast("الحدّ " + MAX_PHOTOS + " صور"); break; } const url = URL.createObjectURL(f); try { c.photos.push(await shrink(url)); } catch (x) { App.ui.toast(x.message); } finally { URL.revokeObjectURL(url); } }
      return render();
    }
    if (d.taPick) { if (t.checked) st.pre.pick.add(d.taPick); else st.pre.pick.delete(d.taPick); const n = st.pre.rows.filter((m) => st.pre.pick.has(m.key) && !saved(m)).length, s = document.querySelector('#ta-pre [data-ta="p-save"]'); s.textContent = "احفظ " + n + " في الأرشيف"; s.disabled = !n; return; }
    if (d.taP !== undefined) { st.pre[d.taP] = t.value; return render(); }
    if (t.id === "ta-pq") { st.pre.q = t.value; return render(); }
    if (d.taS) { st[d.taS] = t.value; st.shown = 30; $("ta-list").innerHTML = results(); return; }
    if (d.taF && st.edit) st.edit[d.taF] = t.value;
  });
  document.addEventListener("input", (e) => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.id === "ta-q") { st.q = t.value; st.shown = 30; $("ta-list").innerHTML = results(); }
    else if (t.id === "ta-paste") st.paste = t.value;
    else if (t.dataset.taF && st.edit) st.edit[t.dataset.taF] = t.value;
  });

  App.circulars = { render, fromAgent, parseChat, paste, importFile, savePicked, titleOf, catOf, likely, blocks, index, book, save, _state: st };
})(window.App = window.App || {});
