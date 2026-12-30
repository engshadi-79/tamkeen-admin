/* قصص نجاح الخريجين: ترشيح من الزيارات والمعارض، وموافقة النشر، وصياغة، وصفحة للمانح وكتيّب ونص للنشر.
   لا يُصدَّر ولا يدخل تقريراً إلا ما وافق صاحبه عليه. كل قصة قيد مستقل في قسم stories. الصفحة للمدير. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const list = () => { const s = App.store.get(); return (s.stories = Array.isArray(s.stories) ? s.stories : []); };
  const uid = () => "st-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const norm = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, "");
  const latin = (v) => String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const num = (v) => Number(latin(v).replace(/[^\d.]/g, "")) || 0;
  const dmy = (d) => String(d || "").split("-").reverse().join("/");
  const STATUS = { candidate: "مرشّحة", draft: "قيد الكتابة", approved: "معتمدة", published: "منشورة" };
  const CONSENT = { "": "لم تُؤخذ بعد", full: "باسمه وصورته", alias: "باسم مستعار دون صور للوجه", none: "لا تُنشر" };
  const PARTS = [["before", "الوضع قبل التدريب"], ["challenge", "التحدي"], ["learned", "ما اكتسبه من التدريب"], ["now", "مشروعه أو عمله الآن"]];
  const NUMBERS = [["incomeBefore", "الدخل الشهري قبل (شيكل)"], ["incomeAfter", "الدخل الشهري بعد (شيكل)"], ["sales", "مبيعات المعارض (شيكل)"]];
  const st = { edit: null, status: "", busy: false, msg: "" };

  const publishable = (s) => s.consent === "full" || s.consent === "alias";
  const shownName = (s) => (s.consent === "full" ? s.name : String(s.alias || "").trim() || "أحد خريجي المسار");
  /* مع الاسم المستعار: يُستبدل الاسم الحقيقي الكامل أينما ورد في النص */
  const hide = (s, text) => (s.consent === "full" || !s.name ? String(text || "") : String(text || "").split(s.name).join(shownName(s)));
  const words = (t) => String(t || "").split(/[^\u0621-\u064Aa-zA-Z]+/);
  function leaks(s) {
    if (s.consent !== "alias") return false;
    const first = String(s.name || "").trim().split(/\s+/)[0];
    const text = [s.story, s.social, s.quote].concat(PARTS.map(([k]) => s[k])).map((t) => hide(s, t)).join(" ");
    return first.length > 2 && words(text).includes(first) && !words(shownName(s)).includes(first);
  }
  const photosFor = (s) => (s.photos || []).filter((p) => s.consent === "full" || (s.consent === "alias" && p.noFace));

  /* الصور والفيديوهات روابط خارجية يضيفها المستخدم (Drive، يوتيوب، فيسبوك…): لا يُحفظ في الموقع إلا الرابط */
  function cleanUrl(v) {
    const t = String(v || "").trim(); if (!t || /\s/.test(t)) return "";
    try { const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(t) ? t : "https://" + t); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch (e) { return ""; }
  }
  const kindOf = (url) => (/youtu\.?be|vimeo\.com|tiktok\.com|\/(reel|reels|watch|videos?)\b|\.(mp4|mov|webm|m4v)(\?|$)/i.test(url) ? "فيديو" : "صورة");
  const linksFor = (s) => (s.links || []).filter((l) => s.consent === "full" || (s.consent === "alias" && l.noFace));

  /* ===== الترشيح ===== */
  function candidates() {
    const have = new Set(list().map((s) => norm(s.name))), out = new Map();
    const put = (name, data, score, why) => {
      const k = norm(name); if (!k || have.has(k)) return;
      const c = out.get(k) || { name, score: 0, why: [], data: {} };
      c.score += score; c.why.push(why); Object.keys(data).forEach((x) => { if (data[x] && !c.data[x]) c.data[x] = data[x]; }); out.set(k, c);
    };
    const s = App.store.get();
    (s.visits || []).forEach((p) => {
      const done = (p.log || []).filter((v) => /^(تمت الزيارة|تم الاتصال)$/.test(v.result) && v.work).sort((a, b) => a.date.localeCompare(b.date)), last = done[done.length - 1];
      if (!last || !/مشروع خاص|يعمل لدى/.test(last.work)) return;
      const f = App.visits ? App.visits.followUps(p).filter((x) => x.visit && /مشروع خاص|يعمل لدى/.test(x.visit.work)) : [];
      put(p.name, { track: p.track, stage: p.stage, now: last.work, incomeAfter: last.income, source: "الزيارات" }, (last.work === "مشروع خاص" ? 3 : 2) + f.length * 2,
        last.work + (f.length ? "، استمر " + f[f.length - 1].m + " أشهر" : "") + (num(last.income) ? "، دخله " + num(last.income) : ""));
    });
    (s.expos || []).forEach((e) => e.corners.forEach((c) => c.people.forEach((p) => {
      const amount = num((p.sales || {}).amount); if (!amount) return;
      put(p.name, { track: c.name, sales: String(amount), source: "المعارض" }, 1 + Math.min(4, amount / 200), "مبيعات " + amount + " شيكلاً في معرض");
    })));
    return [...out.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "ar"));
  }
  function create(data) {
    return Object.assign({ id: uid(), name: "", alias: "", track: "", stage: "", area: "", before: "", challenge: "", learned: "", now: "", quote: "", incomeBefore: "", incomeAfter: "", sales: "", story: "", social: "", links: [], consent: "", status: "draft", date: App.ui.todayISO(), createdAt: new Date().toISOString() }, data);
  }

  /* ===== المستندات ===== */
  const images = (s) => photosFor(s).map((p) => { const w = Math.min(300, 220 * (p.w / p.h)); return { kind: "image", src: p.src, widthPt: Math.round(w), heightPt: Math.round(w * (p.h / p.w)), alt: "صورة من القصة" }; });
  function storyBlocks(s) {
    if (!publishable(s)) return [];
    const info = [["المسار", s.track], ["المرحلة", s.stage === "1" ? "الأولى" : s.stage === "2" ? "الثانية" : s.stage], ["المنطقة", s.area]].filter((x) => x[1]);
    const out = [{ kind: "title", text: "قصة نجاح: " + shownName(s) }];
    if (info.length) out.push({ kind: "table", headers: ["البند", "البيان"], widths: [0.25, 0.75], align: ["center", "left"], rows: info });
    if (String(s.story || "").trim()) String(hide(s, s.story)).split(/\n+/).filter(Boolean).forEach((t) => out.push({ kind: "para", text: t }));
    else PARTS.forEach(([k, t]) => { if (String(s[k] || "").trim()) out.push({ kind: "title", text: t, sizePt: 13 }, { kind: "para", text: hide(s, s[k]) }); });
    if (String(s.quote || "").trim()) out.push({ kind: "bold", text: "«" + hide(s, s.quote).replace(/^[«"]+|[»"]+$/g, "") + "»" });
    const nums = NUMBERS.filter(([k]) => num(s[k])).map(([k, t]) => [t, String(num(s[k]))]);
    if (nums.length) out.push({ kind: "title", text: "بالأرقام", sizePt: 13 }, { kind: "table", headers: ["المؤشر", "القيمة"], widths: [0.6, 0.4], align: ["left", "center"], rows: nums });
    out.push(...images(s));
    const links = linksFor(s);
    if (links.length) out.push({ kind: "title", text: "الصور والفيديوهات", sizePt: 13 }, { kind: "table", headers: ["النوع", "الوصف", "الرابط"], widths: [0.12, 0.28, 0.6], align: ["center", "left", "left"], sizePt: 9, rows: links.map((l) => [l.kind, hide(s, l.title), l.url]) });
    links.forEach((l) => { let qr = null; try { qr = App.qrImage && App.qrImage(l.url, 72); } catch (e) { /* رابط أطول من سعة الرمز */ } if (qr) out.push({ kind: "para", text: "امسح الرمز لفتح ال" + l.kind + (l.title ? ": " + hide(s, l.title) : ""), sizePt: 10 }, Object.assign({ kind: "image", alt: "رمز الرابط" }, qr)); });
    out.push({ kind: "para", text: s.consent === "full" ? "نُشرت هذه القصة بموافقة صاحبها." : "نُشرت هذه القصة بموافقة صاحبها باسم مستعار.", sizePt: 10 });
    return out;
  }
  /* نموذج موافقة يوقّعه صاحب القصة. s فارغة: نموذج للتعبئة باليد */
  function consentBlocks(s) {
    const v = s || {}, dots = "........................................", box = "☐ ";
    return [{ kind: "title", text: "نموذج موافقة على نشر قصة نجاح" },
      { kind: "table", headers: ["البند", "البيان"], widths: [0.25, 0.75], align: ["center", "left"], rowHeightTw: 480, rows: [["الاسم", v.name || ""], ["المسار", v.track || ""], ["المرحلة", v.stage === "1" ? "الأولى" : v.stage === "2" ? "الثانية" : v.stage || ""], ["رقم الجوال", ""]] },
      { kind: "para", text: "أوافق على أن يستخدم مركز مسارات التمكين قصتي في تقاريره ومواده الإعلامية، وفق ما أختاره أدناه (ضع علامة أمام اختيار واحد):" },
      { kind: "para", text: box + "النشر باسمي وصوري" }, { kind: "para", text: box + "النشر باسم مستعار، ودون صور يظهر فيها وجهي" }, { kind: "para", text: box + "لا أوافق على النشر" },
      { kind: "para", text: "أين يُسمح بالنشر:   " + box + "تقارير الجهات المانحة      " + box + "صفحات التواصل الاجتماعي      " + box + "المطبوعات" },
      { kind: "para", text: "شُرح لي الغرض من النشر، وموافقتي طوعية ولا تؤثر على أي خدمة أحصل عليها، ويحق لي سحبها في أي وقت بإبلاغ المركز، فيتوقف النشر الجديد بعد ذلك." },
      { kind: "para", text: "إن كان صاحب القصة دون 18 عاماً يوقّع ولي أمره." },
      { kind: "para", text: "الاسم: " + dots + "     التوقيع: ........................     التاريخ: ....../....../........" },
      { kind: "para", text: "عن المركز: " + dots + "     التوقيع: ........................" }];
  }
  const bookList = () => list().filter((s) => publishable(s) && (s.status === "approved" || s.status === "published"));
  function bookBlocks() {
    const l = bookList(); if (!l.length) return [];
    const head = [{ kind: "title", text: "قصص نجاح من خريجي مشروع التمكين الاقتصادي" }, { kind: "table", headers: ["م", "صاحب القصة", "المسار"], widths: [0.1, 0.55, 0.35], align: ["center", "left", "left"], rows: l.map((s, i) => [String(i + 1), shownName(s), s.track]) }];
    return l.reduce((out, s) => out.concat([{ kind: "pagebreak" }], storyBlocks(s)), head);
  }
  async function output(blocks, name, how) {
    name = App.docRender.cleanFileName(name);
    if (how === "pdf") return App.docRender.exportPdf(blocks, name);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (x) { /* يُحمَّل عند الحاجة */ }
    const conv = [];                                            // ملف Word يتوقّع PNG
    for (const b of blocks) conv.push(b.kind === "image" ? Object.assign({}, b, { src: (await redraw(b.src, "image/png", 900)).src }) : b);
    return App.docRender.exportWord(conv, name);
  }
  function guard(s) {
    if (!publishable(s)) { App.ui.toast(s.consent === "none" ? "صاحب القصة لا يوافق على النشر" : "حدّد موافقة النشر أولاً"); return false; }
    return !leaks(s) || window.confirm("الاسم الأول الحقيقي ما زال يظهر في النص مع أن النشر باسم مستعار. التصدير كما هو؟");
  }

  /* ===== الصياغة ===== */
  const NAME_TAG = "[الاسم]";
  /* لا يُرسل للذكاء الاصطناعي اسم ولا جوال: يوضع رمز مكان الاسم ثم يُعاد */
  function notes(s) {
    const safe = (t) => String(t || "").split(s.name || "\u0000").join(NAME_TAG).replace(/\d{9,}/g, "");
    return [["المسار", s.track]].concat(PARTS.map(([k, t]) => [t, s[k]]), [["عبارة بلسانه", s.quote]], NUMBERS.map(([k, t]) => [t, num(s[k]) ? String(num(s[k])) : ""]))
      .filter((x) => String(x[1] || "").trim()).map(([k, v]) => k + ": " + safe(v)).join("\n");
  }
  const restore = (s, t) => String(t || "").split(NAME_TAG).join(shownName(s)).trim();
  async function draft(kind) {
    const s = st.edit; if (!s || st.busy) return;
    if (!PARTS.some(([k]) => String(s[k] || "").trim())) return App.ui.toast("اكتب ملاحظاتك في خانات القصة أولاً");
    if (!App.ai || !App.ai.hasKey()) return App.ui.toast("لا مفتاح ذكاء اصطناعي محفوظ: أضفه من «الإعدادات»، أو اكتب القصة بنفسك");
    st.busy = true; st.msg = "جارٍ الكتابة…"; render();
    let text = "";
    try {
      await App.ai.generate({
        context: notes(s), onText: (c) => { text += c; }, systemPrompt: "أنت محرر عربي يكتب قصص نجاح قصيرة لمشروع تدريب مهني. لا تخترع أي معلومة أو رقم أو اسم غير وارد في المحتوى. اترك الرمز " + NAME_TAG + " كما هو حيث يُذكر صاحب القصة. اكتب بلغة تحفظ الكرامة ولا تستدر الشفقة. أعد النص وحده.",
        request: kind === "social" ? "منشور قصير لوسائل التواصل (لا يزيد على 60 كلمة) عن صاحب القصة " + NAME_TAG : "قصة من ثلاث إلى أربع فقرات قصيرة (نحو 200 كلمة) عن " + NAME_TAG,
      });
      if (!text.trim()) throw new Error("لم يصل نص");
      s[kind === "social" ? "social" : "story"] = restore(s, text); st.msg = "تمت الصياغة: راجع النص وتأكد من كل معلومة، ثم احفظ.";
    } catch (e) { st.msg = "تعذّرت الصياغة: " + e.message; }
    st.busy = false; if (st.edit === s) render();
  }
  const socialText = (s) => socialBody(s) + linksFor(s).map((l) => "\n" + (l.kind === "فيديو" ? "🎬 " : "📷 ") + l.url).join("");
  const socialBody = (s) => String(s.social || "").trim() ? hide(s, s.social) : "✨ قصة نجاح من مركز مسارات التمكين\n" + shownName(s) + (s.track ? " — " + s.track : "") + (s.quote ? "\n«" + hide(s, s.quote).replace(/^[«"]+|[»"]+$/g, "") + "»" : s.now ? "\n" + hide(s, s.now) : "");

  /* ===== في تقارير الإنجاز ===== */
  function intoReport(tplId, from, to, out) {
    const key = tplId === "PR-F01" ? "2:أبرز الإنجازات" : tplId === "PR-F02" ? "1:النتائج والمستفيدون والمناطق" : tplId === "PR-F03" ? "1:المناطق والتغطية والفجوات" : "";
    const l = bookList().filter((s) => s.date && (!from || s.date >= from) && (!to || s.date <= to));
    if (!key || !l.length || !out) return 0;
    const fields = (out.fields = out.fields || {}), have = String(fields[key] || "");
    if (have.includes("قصص النجاح الموثقة:")) return 0;
    const tracks = [...new Set(l.map((s) => s.track).filter(Boolean))];
    fields[key] = [have, "- قصص النجاح الموثقة: " + l.length + (tracks.length ? " (" + tracks.join("، ") + ")" : "")].filter(Boolean).join("\n");
    return l.length;
  }
  function alerts() {
    const n = list().filter((s) => !s.consent).length;
    return n ? [{ tone: "info", title: n + " قصة نجاح بانتظار موافقة النشر", sub: "لا تُصدَّر ولا تدخل التقارير قبل تحديدها" }] : [];
  }

  /* ===== الصور ===== */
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

  /* ===== الواجهة ===== */
  const btn = (a, t, cls, extra) => '<button type="button" class="btn ' + (cls || "secondary small") + '" data-sy="' + a + '"' + (extra || "") + ">" + t + "</button>";
  const inp = (s, k, t) => '<label class="field"><span>' + t + '</span><input type="text" data-sy-f="' + k + '" value="' + esc(s[k]) + '"></label>';
  const area = (s, k, t, rows) => '<label class="field xa-wide"><span>' + t + '</span><textarea rows="' + (rows || 2) + '" data-sy-f="' + k + '">' + esc(s[k]) + "</textarea></label>";
  const select = (s, k, t, map) => '<label class="field"><span>' + t + '</span><select data-sy-f="' + k + '">' + Object.keys(map).map((v) => '<option value="' + v + '"' + ((s[k] || "") === v ? " selected" : "") + ">" + map[v] + "</option>").join("") + "</select></label>";

  function form(s) {
    return '<div class="card"><h3>' + (list().some((x) => x.id === s.id) ? "تعديل القصة" : "قصة جديدة") + "</h3>"
      + '<div class="xa-grid">' + inp(s, "name", "الاسم *") + inp(s, "track", "المسار") + inp(s, "stage", "المرحلة") + inp(s, "area", "المنطقة (بلا عنوان تفصيلي)")
      + select(s, "consent", "موافقة النشر", CONSENT) + (s.consent === "alias" ? inp(s, "alias", "الاسم المستعار") : "") + select(s, "status", "الحالة", STATUS) + '<label class="field"><span>تاريخ القصة</span><input type="date" data-sy-f="date" value="' + esc(s.date) + '"></label></div>'
      + '<div class="vs-bar"><span>نموذج الموافقة للتوقيع:</span>' + btn("consent", "Word", "", ' data-h="word"') + btn("consent", "PDF", "", ' data-h="pdf"') + '</div><div class="xa-grid"><label class="field xa-wide"><span>رابط نسخة الموافقة الموقّعة</span><input type="url" dir="ltr" placeholder="https://" data-sy-f="consentUrl" value="' + esc(s.consentUrl) + '"></label></div>'
      + (publishable(s) && !s.consentUrl ? '<p class="cc-note">لا نسخة موقّعة مرفقة: يحسن أن تحفظ رابطها قبل النشر.</p>' : "")
      + (leaks(s) ? '<p class="xp-note">الاسم الأول الحقيقي يظهر في النص مع أن النشر باسم مستعار: عدّله قبل التصدير.</p>' : "")
      + '<h4>القصة</h4><div class="xa-grid">' + PARTS.map(([k, t]) => area(s, k, t)).join("") + area(s, "quote", "عبارة بلسانه") + NUMBERS.map(([k, t]) => inp(s, k, t)).join("") + "</div>"
      + '<h4>الصور والفيديوهات</h4><div class="xa-photos">' + (s.photos || []).map((p, i) => '<figure><img src="' + esc(p.src) + '" alt="صورة من القصة"><label class="cc-chk"><input type="checkbox" data-sy-face="' + i + '"' + (p.noFace ? " checked" : "") + "> بلا وجه</label>" + btn("rm-photo", "إزالة", "", ' data-i="' + i + '"') + "</figure>").join("")
      + "</div>" + ((s.links || []).length ? '<div class="ar-grid-wrap"><table class="ar-grid" id="sy-links"><thead><tr><th>النوع</th><th>الوصف</th><th>الرابط</th><th>بلا وجه</th><th></th></tr></thead><tbody>' + s.links.map((l, i) => '<tr><td>' + esc(l.kind) + "</td><td>" + esc(l.title) + '</td><td dir="ltr"><a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.url.length > 60 ? l.url.slice(0, 57) + "…" : l.url) + '</a></td><td><input type="checkbox" data-sy-lface="' + i + '" aria-label="بلا وجه"' + (l.noFace ? " checked" : "") + "></td><td>" + btn("rm-link", "إزالة", "", ' data-i="' + i + '"') + "</td></tr>").join("") + "</tbody></table></div>" : "")
      + '<div class="xa-grid"><label class="field"><span>رابط صورة أو فيديو</span><input type="url" id="sy-url" dir="ltr" placeholder="https://"></label><label class="field"><span>الوصف (اختياري)</span><input type="text" id="sy-url-title"></label></div><div class="btn-row">' + btn("add-link", "➕ أضف الرابط") + '</div><p class="cc-note">تأكد أن الرابط مفتوح لمن سيصله (في Google Drive: «أي شخص لديه الرابط»).</p>'
      + (s.consent === "alias" ? '<p class="cc-note">مع الاسم المستعار لا تُنشر إلا الروابط المعلَّمة «بلا وجه»، وتأكد أن الفيديو لا يذكر الاسم.</p>' : "")
      + '<h4>النص النهائي <small class="cc-note">(إن تركته فارغاً عُرضت الخانات أعلاه)</small></h4><div class="btn-row">' + btn("ai-story", "✨ صِغ القصة", "", st.busy ? " disabled" : "") + btn("ai-social", "✨ صِغ منشوراً قصيراً", "", st.busy ? " disabled" : "") + '</div><p class="cc-note" role="status">' + esc(st.msg || "لا يُرسل الاسم ولا الجوال إلى الذكاء الاصطناعي.") + "</p>"
      + '<div class="xa-grid">' + area(s, "story", "نص القصة", 7) + area(s, "social", "نص النشر على وسائل التواصل", 3) + "</div>"
      + '<div class="btn-row">' + btn("save", "حفظ القصة", "") + btn("cancel", "إلغاء", "secondary") + btn("doc", "صفحة المانح Word", "", ' data-h="word"') + btn("doc", "PDF", "", ' data-h="pdf"') + btn("copy", "انسخ نص النشر") + "</div></div>";
  }

  function render() {
    const box = $("sy-body"); if (!box) return;
    if (st.edit) { box.innerHTML = form(st.edit); return; }
    const cand = candidates(), l = list().filter((s) => !st.status || s.status === st.status).slice().reverse(), book = bookList().length;
    box.innerHTML = '<div class="card"><div class="btn-row">' + btn("new", "➕ قصة جديدة", "navy") + btn("consent", "نموذج موافقة فارغ PDF", "secondary", ' data-h="pdf"') + btn("consent", "Word", "secondary", ' data-h="word"')
      + '<label class="field" style="min-width:0"><span>الحالة</span><select id="sy-status"><option value="">الكل</option>' + Object.keys(STATUS).map((k) => '<option value="' + k + '"' + (st.status === k ? " selected" : "") + ">" + STATUS[k] + "</option>").join("") + "</select></label>"
      + btn("book", "⬇️ كتيّب القصص Word", "secondary", ' data-h="word"' + (book ? "" : " disabled")) + btn("book", "الكتيّب PDF", "secondary", ' data-h="pdf"' + (book ? "" : " disabled")) + "</div>"
      + '<p class="cc-note">' + list().length + " قصة · في الكتيّب " + book + " (المعتمدة والمنشورة الموافَق على نشرها).</p></div>"
      + '<details class="card"' + (list().length ? "" : " open") + "><summary><b>🌟 مرشّحون من الزيارات والمعارض (" + cand.length + ")</b></summary>"
      + (cand.length ? '<div class="ar-grid-wrap"><table class="ar-grid" id="sy-cand"><thead><tr><th>م</th><th>الاسم</th><th>سبب الترشيح</th><th></th></tr></thead><tbody>' + cand.slice(0, 20).map((c, i) => "<tr><td>" + (i + 1) + "</td><td>" + esc(c.name) + "</td><td>" + esc(c.why.join(" · ")) + "</td><td>" + btn("pick", "أنشئ قصة", "", ' data-n="' + esc(c.name) + '"') + "</td></tr>").join("") + "</tbody></table></div>"
        : '<p class="cc-note">يظهر هنا من تسجّل له عملاً في «الزيارات الميدانية»، أو مبيعات في «معارض المركز».</p>') + "</details>"
      + (l.length ? l.map((s) => '<div class="card"><div class="xa-head"><h3>' + esc(s.name) + '</h3><span class="xa-tag">' + STATUS[s.status] + '</span></div><p class="cc-note">' + esc([s.track, s.area, dmy(s.date), "النشر: " + CONSENT[s.consent || ""], publishable(s) ? (s.consentUrl ? "الموافقة الموقّعة محفوظة" : "بلا نسخة موقّعة") : ""].filter(Boolean).join(" · ")) + '</p><div class="btn-row">' + btn("edit", "فتح", "small", ' data-id="' + s.id + '"') + btn("del", "حذف", "", ' data-id="' + s.id + '"') + "</div></div>").join("")
        : '<div class="card"><p class="cc-note">لا قصص بعد.</p></div>');
  }

  function save() {
    const s = st.edit; if (!s) return false;
    if (!String(s.name || "").trim()) { App.ui.toast("اكتب اسم صاحب القصة"); return false; }
    const l = list(), i = l.findIndex((x) => x.id === s.id);
    if (i >= 0) l[i] = s; else l.push(s);
    App.store.save(); st.edit = null; st.msg = ""; render(); App.ui.toast("حُفظت القصة");
    return true;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#view-stories [data-sy]"); if (!b) return;
    const a = b.dataset.sy, x = list().find((s) => s.id === b.dataset.id);
    if (a === "new") { st.edit = create(); st.msg = ""; return render(); }
    if (a === "pick") { const c = candidates().find((y) => y.name === b.dataset.n); if (c) { st.edit = create(Object.assign({ name: c.name }, c.data)); st.msg = ""; render(); } return; }
    if (a === "edit") { st.edit = JSON.parse(JSON.stringify(x)); st.msg = ""; return render(); }
    if (a === "del") { if (x && window.confirm("حذف قصة «" + x.name + "»؟")) { list().splice(list().indexOf(x), 1); App.store.save(); render(); } return; }
    if (a === "book") return output(bookBlocks(), "كتيب قصص النجاح " + App.ui.todayISO(), b.dataset.h);
    if (a === "consent") return output(consentBlocks(st.edit), "نموذج موافقة نشر" + (st.edit && st.edit.name ? " - " + st.edit.name : ""), b.dataset.h);
    const s = st.edit; if (!s) return;
    if (a === "cancel") { st.edit = null; return render(); }
    if (a === "save") return save();
    if (a === "rm-photo") { s.photos.splice(+b.dataset.i, 1); return render(); }
    if (a === "add-link") {
      const url = cleanUrl(($("sy-url") || {}).value); if (!url) return App.ui.toast("الرابط غير صحيح: يجب أن يبدأ بـ https://");
      s.links = s.links || []; if (s.links.some((l) => l.url === url)) return App.ui.toast("الرابط مضاف من قبل");
      s.links.push({ url, kind: kindOf(url), title: $("sy-url-title").value.trim(), noFace: false }); return render();
    }
    if (a === "rm-link") { s.links.splice(+b.dataset.i, 1); return render(); }
    if (a === "ai-story") return draft("story");
    if (a === "ai-social") return draft("social");
    if (a === "doc") return guard(s) ? output(storyBlocks(s), "قصة نجاح - " + shownName(s), b.dataset.h) : undefined;
    if (a === "copy" && guard(s)) return navigator.clipboard.writeText(socialText(s)).then(() => App.ui.toast("نُسخ نص النشر"), () => App.ui.toast("تعذّر النسخ"));
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest("#view-stories")) return;
    if (t.id === "sy-status") { st.status = t.value; return render(); }
    if (!st.edit) return;
    if (t.dataset.syLface !== undefined) { st.edit.links[+t.dataset.syLface].noFace = t.checked; return; }
    if (t.dataset.syFace !== undefined) { st.edit.photos[+t.dataset.syFace].noFace = t.checked; return; }
    if (t.dataset.syF === "consentUrl") { const u = cleanUrl(t.value); if (t.value.trim() && !u) App.ui.toast("الرابط غير صحيح"); st.edit.consentUrl = t.value = u; return; }
    if (t.dataset.syF) { st.edit[t.dataset.syF] = t.value; if (t.dataset.syF === "consent") render(); }
  });
  document.addEventListener("input", (e) => { const t = e.target; if (t.dataset && t.dataset.syF && st.edit) st.edit[t.dataset.syF] = t.value; });

  App.stories = { render, candidates, create, save, storyBlocks, consentBlocks, bookBlocks, socialText, shownName, leaks, notes, draft, intoReport, alerts, _state: st };
})(window.App = window.App || {});
