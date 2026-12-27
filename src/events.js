/* الاحتفالات (حفلات التخرّج وتوزيع الحقائب): بيانات الحفل، المسارات والمقاعد، اللجان، خطوات ما قبل الحفل،
   فقرات يوم الحفل، السلامة والوصول لذوي الإعاقة، وما بعد الحفل — مع متابعة الإنجاز والطباعة وWord على الترويسة.
   القالب هنا عام بلا أسماء أشخاص؛ الأسماء تبقى في بيانات المستخدم المتزامنة فقط. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const list = () => { const st = App.store.get(); return (st.celebrations = Array.isArray(st.celebrations) ? st.celebrations : []); };
  const save = () => App.store.save();
  let curId = "";
  const cur = () => list().find((e) => e.id === curId) || list()[0] || null;

  /* أقسام الصفحة: [المفتاح، العنوان، الأعمدة [الحقل، التسمية، سطور]، هل له خانة «تمّ»] */
  const SECTIONS = [
    ["tracks", "المسارات والمقاعد", [["name", "المسار التدريبي"], ["count", "عدد الخريجين"], ["color", "لون المقاعد"], ["place", "موقع الكتلة"], ["lead", "المشرف على الترتيب"]], false],
    ["before", "قبل الحفل", [["when", "التوقيت (D-5…)"], ["title", "البند"], ["detail", "التفاصيل", 2], ["owner", "المسؤول"]], true],
    ["committees", "اللجان والمهام", [["name", "اللجنة"], ["members", "الأعضاء", 2], ["tasks", "المهام", 2]], false],
    ["program", "يوم الحفل — البرنامج", [["when", "التوقيت"], ["title", "الفقرة"], ["owner", "المنفّذ"], ["detail", "ملاحظات", 2]], true],
    ["access", "الوصول لذوي الإعاقة واللمسات الإبداعية", [["title", "البند"], ["detail", "التنفيذ", 2]], true],
    ["safety", "الأمن والسلامة والطوارئ", [["title", "الحالة"], ["detail", "الإجراء", 2]], true],
    ["after", "بعد الحفل", [["when", "التوقيت"], ["title", "البند"], ["detail", "التنفيذ", 2], ["owner", "المسؤول"]], true],
  ];
  const FIELDS = [["title", "اسم الحفل"], ["date", "تاريخ الحفل", "date"], ["place", "المكان"], ["hours", "مدة البرنامج"], ["staff", "الكادر الأمني واللوجستي"], ["signer", "منسق المشروع (التوقيع)"]];

  const rows = (keys, data) => data.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] || ""])));
  function template() {
    const W = ["when", "title", "detail", "owner"], T = ["title", "detail"];
    const trackNames = (App.tracks && App.tracks.ordered ? App.tracks.ordered() : []).map((t) => t.name);
    return {
      title: "حفل تخريج المتدربين وتوزيع الحقائب التدريبية", date: "", place: "", hours: "من 10:00 ص حتى 02:00 ظ", staff: "40 حراسة يوم الحفل + 10 مبيت + 20 نقل", signer: "", notes: "",
      tracks: rows(["name", "count", "color", "place", "lead"], trackNames.map((n) => [n])),
      before: rows(W, [
        ["D-5", "الدعوات الرسمية والإعلامية", "دعوة الشخصيات الاعتبارية والمؤسسات الدولية والمجتمع المحلي ووسائل الإعلام.", "لجنة العلاقات العامة"],
        ["D-3", "المطبوعات والهوية البصرية", "البنر الرئيسي، اللوحات الإرشادية، أرقام المقاعد، كشوفات التوقيع، بطاقات كبار الضيوف.", "لجنة المطبوعات"],
        ["D-1", "تمهيد الطرق المؤدية", "تنظيف الطرق وتسويتها لسهولة وصول المركبات وسيارات ذوي الإعاقة.", "فريق الخدمات"],
        ["D-1", "نقل الحقائب والمستلزمات", "نقلها إلى موقع الحفل وتخزينها في الغرفة الملاصقة للمنصة.", "فريق النقل وإدارة المخازن"],
        ["D-1", "تجهيز الساحة وترقيم المقاعد", "المنصة والأعلام، طاولات المعرض، صف الكراسي وفق المخطط اللوني وإلصاق الأرقام.", ""],
        ["D-1", "المبيت الأمني", "تأمين الحقائب والتجهيزات الصوتية والمنصة طوال الليل.", "فريق الحراسات الليلي"],
        ["D-0", "الانتشار والفحص النهائي (07:30 – 08:30)", "الحراسات على البوابات، فحص الصوت والشاشات والمولد، طاولات الاستقبال، وصول الإسعاف.", "المنسق العام"],
      ]),
      committees: rows(["name", "members", "tasks"], [
        ["استقبال الشخصيات الاعتبارية", "", "استقبال الشخصيات والوفود عند المدخل ومرافقتهم."],
        ["البروتوكول والمراسم", "", "إرشاد الضيوف إلى مقاعد الصفوف الأمامية."],
        ["توقيع الضيوف", "", "توثيق الحضور في سجل التشريفات."],
        ["استقبال وتوقيع الخريجين", "", "مطابقة الأسماء وأرقام الجلوس وأخذ التوقيعات وتوجيههم."],
        ["ترتيب الخريجين على الكراسي", "", "الجلوس حسب الألوان والأرقام وتجهيز صفوف الصعود."],
        ["التكريم وتسليم الحقائب", "", "تسليم الشهادات والحقائب على المنصة."],
        ["عريف الحفل", "", "إدارة الفقرات والترحيب ورسائل الطوارئ."],
        ["منادي أسماء الخريجين", "", "النداء حسب المسار والرقم."],
        ["مترجم لغة الإشارة", "", "ترجمة الكلمات والفقرات من موقع بارز."],
        ["التوثيق والإعلام", "", "التصوير وعرض الفيديو التعريفي."],
        ["الأمن والحراسات والتنظيم", "", "البوابات وحركة الحضور ونقل الحقائب للمنصة."],
        ["الفريق الطبي والطوارئ", "", "إسعاف أو مسعف مع حقيبة طوارئ قرب المدخل."],
      ]),
      program: rows(W.slice(0, 2).concat(["owner", "detail"]), [
        ["08:30 – 09:30", "استقبال وتسكين الخريجين", "لجنة الخريجين ومدربو المسارات", "المقاعد القريبة من المنحدر لذوي الإعاقة الحركية."],
        ["09:00 – 09:55", "استقبال كبار الضيوف", "الاستقبال والبروتوكول", "ضيافة خفيفة قبل البدء."],
        ["09:55 – 10:00", "التهيئة والانضباط", "عريف الحفل", "إغلاق الممرات وصعود المترجم والعريف."],
        ["10:00 – 10:02", "الافتتاح والترحيب", "عريف الحفل", "مع الترجمة بلغة الإشارة."],
        ["10:02 – 10:05", "السلام الوطني الفلسطيني ثم السعودي", "تسجيل صوتي", ""],
        ["10:05 – 10:10", "كلمة رئيس المركز", "رئيس المركز", ""],
        ["10:10 – 10:13", "فقرة فنية تراثية ووطنية", "تسجيل صوتي", ""],
        ["10:13 – 10:15", "كلمة المتدربين والمتدربات", "أحد الخريجين", "تجهيز مسار صعود ميسّر وميكروفون منخفض إن لزم."],
        ["10:15 – 10:18", "عرض مرئي لأنشطة المشروع", "فريق الإعلام", ""],
        ["10:18 – 10:20", "كلمة المؤسسات الدولية أو المجتمع المدني", "يُحدَّد", ""],
        ["10:20 – 01:30", "تسليم الشهادات والحقائب", "لجنة التكريم ومنادي الأسماء", "تدفّق مستمر: صف على المنصة وصف ينتظر وصف في الممر."],
        ["01:30 – 02:00", "افتتاح المعرض وتفقّده", "كبار الضيوف والخريجون", ""],
      ]),
      access: rows(T, [
        ["منحدرات آمنة للمنصة", "منحدر بانحدار لطيف وحواجز جانبية."],
        ["مرافقو الدعم الحركي", "4 أفراد يرافقون ذوي الإعاقة الحركية والبصرية من البوابة حتى التكريم."],
        ["ترجمة لغة الإشارة", "إضاءة مركّزة وخلفية موحّدة خلف المترجم."],
        ["ركن التصوير التذكاري", "زاوية بشعارات المركز والشركاء قرب مخرج المعرض."],
        ["إدارة الصوت أثناء التكريم", "موسيقى وطنية هادئة وفواصل قصيرة بين المسارات."],
      ]),
      safety: rows(T, [
        ["الطرق المفتوحة", "الطرق المؤدية خالية قبل الحفل وأثناءه لسيارات الإسعاف والإخلاء."],
        ["الإخلاء الفوري", "العريف والحراسات يوجّهون الحضور بهدوء إلى البوابة البعيدة عن الخطر."],
        ["الطوارئ الجوية", "انتقال منظّم إلى المبنى المجاور عبر الممرات الجانبية."],
        ["النزاعات", "تدخّل فوري للحراسات وإخراج المتسببين دون إرباك الفقرات."],
        ["الجاهزية الطبية", "الإسعاف قرب البوابة الرئيسية وممر الطوارئ."],
      ]),
      after: rows(W, [
        ["02:00 – 02:30", "مغادرة الضيوف والخريجين", "مرافقة كبار الضيوف وتنظيم الخروج دون ازدحام.", "البروتوكول والحراسات"],
        ["02:30 – 03:30", "جرد المتبقي وتأمين العهدة", "حصر الحقائب غير المستلمة وتسليم مقتنيات المعرض بكشوفات.", ""],
        ["03:30 – 05:00", "إخلاء الموقع", "فك التجهيزات ونقل العهدة وتنظيف الساحة.", "الخدمات والحراسات"],
        ["D+0", "النشر الإعلامي", "البيان الصحفي مع الصور والفيديو.", "فريق الإعلام"],
        ["D+2", "التقرير الختامي والتقييم", "التقرير مع كشوفات الاستلام ونسب الحضور والدروس المستفادة.", ""],
      ]),
    };
  }

  /* «D-3» ← تاريخ الخطوة إن عُرف تاريخ الحفل */
  const dueOf = (ev, when) => {
    const m = /D\s*([-+])\s*(\d+)/i.exec(String(when || "")); if (!m || !ev.date) return "";
    const x = new Date(ev.date + "T12:00:00"); x.setDate(x.getDate() + (m[1] === "-" ? -1 : 1) * +m[2]);
    return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  };
  const progress = (ev) => SECTIONS.filter((s) => s[3]).reduce((a, [k]) => { (ev[k] || []).forEach((r) => { a.all++; if (r.done) a.done++; }); return a; }, { done: 0, all: 0 });
  const total = (ev) => (ev.tracks || []).reduce((a, t) => a + (parseInt(t.count, 10) || 0), 0);

  function summary(ev) {
    const p = progress(ev), today = App.ui.todayISO(), left = ev.date ? Math.round((new Date(ev.date + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000) : null;
    const late = (ev.before || []).filter((r) => !r.done && dueOf(ev, r.when) && dueOf(ev, r.when) <= today).length;
    return '<div class="ev-kpis" id="ev-kpis">'
      + '<span><b>' + (left == null ? "—" : left > 0 ? left : left === 0 ? "اليوم" : "انتهى") + "</b>" + (left == null ? "حدّد تاريخ الحفل" : left > 0 ? "يوماً على الحفل" : "موعد الحفل") + "</span>"
      + '<span><b>' + total(ev) + "</b>خريجاً وخريجة</span>"
      + '<span><b>' + p.done + " / " + p.all + "</b>خطوة منجزة</span>"
      + '<span class="' + (late ? "bad" : "") + '"><b>' + late + "</b>خطوة حان موعدها ولم تُنجز</span>"
      + '<progress max="' + (p.all || 1) + '" value="' + p.done + '" aria-label="نسبة الإنجاز"></progress></div>';
  }

  function section(ev, [key, title, cols, check]) {
    const data = ev[key] || [], today = App.ui.todayISO(), done = data.filter((r) => r.done).length;
    return '<details class="card ev-sec" data-ev-sec="' + key + '"' + (open.has(key) ? " open" : "") + "><summary>" + title + " <small>" + (check ? done + " / " + data.length : data.length) + "</small></summary>"
      + '<div class="ar-grid-wrap"><table class="ar-grid ev-grid"><thead><tr>' + (check ? "<th>تمّ</th>" : "<th>#</th>") + cols.map((c) => "<th>" + c[1] + "</th>").join("") + "<th></th></tr></thead><tbody>"
      + data.map((r, i) => {
        const due = key === "before" ? dueOf(ev, r.when) : "";
        return '<tr class="' + (r.done ? "ev-done" : due && due <= today ? "ev-late" : "") + '"><td>' + (check ? '<input type="checkbox" data-ev-done="' + key + ":" + i + '"' + (r.done ? " checked" : "") + ' aria-label="تمّ">' : i + 1) + "</td>"
          + cols.map(([f, l, n]) => "<td>" + '<textarea rows="' + (n || 1) + '" data-ev-cell="' + key + ":" + i + ":" + f + '" aria-label="' + l + '">' + esc(r[f]) + "</textarea>" + (f === "when" && due ? "<small>" + due + "</small>" : "") + "</td>").join("")
          + '<td><button type="button" class="btn secondary small" data-ev-del="' + key + ":" + i + '" aria-label="حذف السطر">✕</button></td></tr>';
      }).join("")
      + '</tbody></table></div><button type="button" class="btn secondary small" data-ev-add="' + key + '">＋ إضافة سطر</button></details>';
  }

  /* ===== مخطط وصور الحفل: صور مباشرة، أو من ملف Word (تُستخرج صور متنه). تُصغَّر وتُحفظ مع بيانات الحفل لا في ملفات الموقع ===== */
  const MAX_IMAGES = 6;
  const readUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error("تعذّرت قراءة الصورة")); im.src = src; });
  async function redraw(src, type, max) {
    const im = await loadImg(src), k = Math.min(1, max / im.naturalWidth), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return { src: c.toDataURL(type, 0.82), w: c.width, h: c.height };
  }
  async function wordImages(file) {
    if (!window.JSZip && App.docx && App.docx.load) await App.docx.load();
    if (!window.JSZip) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/jszip.min.js"; s.onload = res; s.onerror = () => rej(new Error("تعذّر تحميل قارئ Word")); document.head.append(s); });
    const zip = await window.JSZip.loadAsync(file), rels = zip.file("word/_rels/document.xml.rels"); if (!rels) return [];
    const names = [...(await rels.async("string")).matchAll(/Target="\/?(?:word\/)?(media\/[^"]+\.(?:png|jpe?g))"/gi)].map((m) => "word/" + m[1]);
    const out = [];
    for (const n of names) { const f = zip.file(n); if (!f) continue; const blob = await f.async("blob"); if (blob.size < 100000) continue; out.push(await readUrl(new Blob([blob], { type: /png$/i.test(n) ? "image/png" : "image/jpeg" }))); }
    return out;
  }
  async function addImages(files) {
    const ev = cur(); if (!ev) return;
    try {
      const srcs = [];
      for (const f of files) { if (/\.docx$/i.test(f.name)) srcs.push(...await wordImages(f)); else if (/^image\//.test(f.type)) srcs.push(await readUrl(f)); }
      if (!srcs.length) return App.ui.toast("لم أجد صوراً في الملف");
      ev.images = ev.images || [];
      for (const s of srcs) { if (ev.images.length >= MAX_IMAGES) { App.ui.toast("الحدّ " + MAX_IMAGES + " صور للحفل"); break; } ev.images.push(Object.assign(await redraw(s, "image/jpeg", 1400), { caption: "" })); }
      save(); render();
    } catch (err) { App.ui.toast("تعذّرت إضافة الصورة: " + (err.message || err)); }
  }
  const imagesBox = (ev) => '<div class="card ev-imgs"><div class="ar-arc-head"><h3>مخطط وصور الحفل</h3><label class="btn secondary small">➕ إضافة صورة أو ملف Word<input type="file" id="ev-file" accept="image/*,.docx" multiple hidden></label></div>'
    + ((ev.images || []).length ? (ev.images || []).map((im, i) => '<figure><img src="' + esc(im.src) + '" alt="' + esc(im.caption || "مخطط الحفل") + '" loading="lazy"><figcaption><input data-ev-cap="' + i + '" placeholder="وصف الصورة (يُطبع تحتها)" value="' + esc(im.caption) + '"><button type="button" class="btn secondary small" data-ev-imgdel="' + i + '">حذف</button></figcaption></figure>').join("")
      : '<p class="cc-note">أضف صورة المخطط، أو اختر ملف Word الذي فيه التصوّر فتُستخرج صوره. تظهر في الطباعة وملف Word.</p>') + "</div>";
  /* ===== تحديث الحفل من ملف Word المحدَّث: كل ما اختلف أو أُضيف في الملف يُطبَّق مباشرة (بطلب المستخدم)، مع ملخص وزر تراجع =====
     ما ليس في الملف يبقى كما هو؛ وتاريخ الخطاب ليس تاريخ الحفل فلا يُستورد. */
  const nk = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  const clean = (s) => String(s || "").replace(/\s+/g, " ").replace(/^\s*(بتكليف|بتشكيل)[^:]*:\s*/, "").replace(/^مدرب من كل مسار\s*:\s*/, "").replace(/[\s.،]+$/, "").trim();
  const words = (s) => [...new Set(nk(clean(s)).replace(/[،,.:;"“”«»()\[\]+\/\\\-–—|·]/g, " ").split(" ").filter(Boolean))].sort().join(" ");
  const timeKey = (s) => (String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/\d{1,2}:\d{2}/g) || []).join("-");
  const STOP = /^(لجنه|قوه|طاقم|فريق|الفريق|و|في|من|علي|الي)$/;
  const nameSet = (s) => new Set(nk(s).replace(/^\s*\d+\s*[.\-)]\s*/, "").replace(/[،,.:()\/\-–]/g, " ").split(" ").filter((w) => w && !STOP.test(w)).map((w) => w.replace(/^(وال|ال|و)(?=...)/, "")));
  const alike = (a, b) => { const x = nameSet(a), y = nameSet(b); if (!x.size || !y.size) return 0; let n = 0; x.forEach((w) => { if (y.has(w)) n++; }); return n / Math.min(x.size, y.size); };

  async function parseWord(file) {
    if (!window.JSZip && App.docx && App.docx.load) await App.docx.load();
    if (!window.JSZip) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/jszip.min.js"; s.onload = res; s.onerror = () => rej(new Error("تعذّر تحميل قارئ Word")); document.head.append(s); });
    const zip = await window.JSZip.loadAsync(file), main = zip.file("word/document.xml");
    if (!main) throw new Error("ليس ملف Word");
    const dom = new DOMParser().parseFromString(await main.async("string"), "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const kids = (el, tag) => [...el.children].filter((x) => x.localName === tag && x.namespaceURI === W);
    const paraText = (p) => [...p.getElementsByTagNameNS(W, "*")].map((x) => (x.localName === "t" ? x.textContent : x.localName === "tab" || x.localName === "br" ? " " : "")).join("");
    const cellText = (c) => [...c.getElementsByTagNameNS(W, "p")].map(paraText).map((t) => t.trim()).filter(Boolean).join(" · ");
    const out = { tracks: [], before: [], committees: [], program: [], after: [], access: [], safety: [], staff: "", hours: "" };
    [...dom.getElementsByTagNameNS(W, "tbl")].forEach((tbl) => {
      const rows = kids(tbl, "tr").map((tr) => kids(tr, "tc").map(cellText));
      if (rows.length < 2) return;
      const head = rows[0].map(nk), col = (rx) => head.findIndex((h) => rx.test(h)), body = rows.slice(1);
      const take = (map) => body.map((r) => Object.fromEntries(Object.entries(map).map(([k, i]) => [k, i >= 0 ? String(r[i] || "").trim() : ""])));
      if (col(/عدد الخريجين/) >= 0 && col(/المسار/) >= 0) out.tracks.push(...take({ name: col(/المسار/), count: col(/عدد/), color: col(/لون|اللوني/), place: col(/موقع/) }).filter((r) => r.name && !/اجمالي/.test(nk(r.name))));
      else if (col(/^اللجنه/) >= 0 && col(/الاسماء/) >= 0) out.committees.push(...take({ name: col(/^اللجنه/), members: col(/الاسماء/), tasks: col(/المهام/) }).filter((r) => r.name));
      else if (col(/^الفقره/) >= 0 && col(/التوقيت/) >= 0) out.program.push(...take({ title: col(/^الفقره/), owner: col(/المتحدث|المنفذ/), when: col(/التوقيت/), detail: col(/الملاحظات/) }).filter((r) => r.title));
      else if (col(/المرحله الزمنيه/) >= 0) out.after.push(...take({ when: col(/المرحله الزمنيه/), title: col(/البند/), detail: col(/اليه/) }).filter((r) => r.title));
      else if (col(/^التوقيت/) >= 0 && col(/البند/) >= 0) out.before.push(...take({ when: col(/^التوقيت/), title: col(/البند/), detail: col(/التفاصيل/), owner: col(/الجهه/) }).filter((r) => r.title));
      else if (col(/الكادر الامني/) >= 0) { out.staff = String(rows[1][col(/الكادر الامني/)] || "").trim(); if (col(/مده البرنامج/) >= 0) out.hours = String(rows[1][col(/مده البرنامج/)] || "").trim(); }
    });
    /* البنود المنقّطة: «◆ 08:30 – 09:30 | الفقرة: التفاصيل» (الاستقبال)، و«◆ 1. الحالة: الإجراء» تحت محور السلامة، و«▪ البند: التنفيذ» (ذوو الإعاقة والإبداع) */
    let inSafety = false;
    [...dom.getElementsByTagNameNS(W, "p")].forEach((p) => {
      const t = paraText(p).replace(/\s+/g, " ").trim(); if (!t) return;
      const h = nk(t); if (/المحور/.test(h)) inSafety = /السلامه/.test(h);
      const m = t.match(/^([◆▪])\s*(.+)$/); if (!m) return;
      const body = m[2], colon = body.search(/:(?!\d)/), head = colon > 0 ? body.slice(0, colon).trim() : body, rest = colon > 0 ? body.slice(colon + 1).trim() : "";
      const timed = head.match(/^(\d{1,2}:\d{2}\s*[–\-—]\s*\d{1,2}:\d{2})[^|]*\|\s*(.+)$/);
      if (timed) out.program.push({ when: timed[1], title: timed[2], owner: "", detail: rest });
      else if (m[1] === "▪" && rest) out.access.push({ title: head, detail: rest });
      else if (m[1] === "◆" && inSafety && rest) out.safety.push({ title: head.replace(/^\d+\s*[.\-)]\s*/, ""), detail: rest });
    });
    if (!out.committees.length && !out.program.length && !out.tracks.length) throw new Error("لم أجد في الملف جداول اللجان أو البرنامج أو المسارات");
    return out;
  }

  /* الفروق بين الحفل الحالي والملف. facts (أسماء، منفّذ، عدد، لون، توقيت) تُحدَّد تلقائياً، والنصوص الوصفية تُترك لاختيارك */
  const SPEC = [
    ["committees", "اللجان", [["members", "الأعضاء", true], ["tasks", "المهام", false]], (r, x) => alike(r.name, x.name)],
    ["program", "البرنامج", [["owner", "المنفّذ", true], ["when", "التوقيت", true], ["title", "الفقرة", false], ["detail", "ملاحظات", false]], (r, x) => (timeKey(r.when) && timeKey(r.when) === timeKey(x.when) ? 2 : alike(r.title, x.title))],
    ["tracks", "المسارات", [["count", "عدد الخريجين", true], ["color", "لون المقاعد", true], ["place", "الموقع", false]], (r, x) => alike(r.name.replace(/^مسار\s*/, ""), x.name.replace(/^مسار\s*/, ""))],
    ["before", "قبل الحفل", [["owner", "المسؤول", true], ["detail", "التفاصيل", false]], (r, x) => alike(r.title, x.title)],
    ["after", "بعد الحفل", [["detail", "التنفيذ", false]], (r, x) => alike(r.title, x.title)],
    ["access", "الوصول لذوي الإعاقة والإبداع", [["detail", "التنفيذ", false]], (r, x) => alike(r.title, x.title)],
    ["safety", "الأمن والسلامة", [["detail", "الإجراء", false]], (r, x) => alike(r.title, x.title)],
  ];
  function diff(ev, doc) {
    const out = [];
    SPEC.forEach(([key, label, fields, score]) => {
      const mine = ev[key] || [], used = new Set();
      (doc[key] || []).forEach((x) => {
        let best = null, top = 0;
        mine.forEach((r) => { if (used.has(r)) return; const v = score({ name: "", title: "", when: "", ...r }, x); if (v > top) { top = v; best = r; } });
        const title = String(x.name || x.title || "").replace(/^\s*\d+\s*[.\-)]\s*/, "");
        if (!best || top < 0.6) {
          const row = Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "name" ? title : clean(v)]));
          out.push({ section: label, row: title, field: "سطر جديد", old: "", neu: clean(x.members || x.owner || x.detail || x.count || ""), checked: false, apply: () => { (ev[key] = ev[key] || []).push(row); } });
          return;
        }
        used.add(best);
        fields.forEach(([f, name, fact]) => {
          const neu = clean(x[f]);
          if (!neu || words(neu) === words(best[f])) return;
          if (f === "when" && timeKey(neu) === timeKey(best[f])) return;
          out.push({ section: label, row: best.name || best.title || title, field: name, old: String(best[f] || ""), neu, checked: fact, apply: () => { best[f] = neu; } });
        });
      });
    });
    [["staff", "الكادر الأمني واللوجستي"], ["hours", "مدة البرنامج"]].forEach(([f, l]) => {
      if (doc[f] && words(doc[f]) !== words(ev[f])) out.push({ section: "بيانات الحفل", row: l, field: "النص", old: String(ev[f] || ""), neu: clean(doc[f]), apply: () => { ev[f] = clean(doc[f]); } });
    });
    return out;
  }
  /* ما قبل آخر تحديث (بلا الصور) ليُسترجَع بضغطة */
  const UNDO = ["tracks", "before", "committees", "program", "access", "safety", "after", "staff", "hours"];
  function report(items) {
    const old = $("ev-diff"); if (old) old.remove();
    const d = document.createElement("dialog"); d.id = "ev-diff"; d.className = "fill-dlg ev-diff"; d.dir = "rtl";
    d.innerHTML = "<h3>" + (items.length ? "حُدّث الحفل من الملف (" + items.length + " تغييراً)" : "لا فرق: الحفل مطابق للملف") + "</h3>"
      + (items.length ? '<p class="cc-note">للرجوع عنها: زر «تراجع عن تحديث Word».</p><div class="fill-list">' + items.map((x) => '<div class="fill-row"><span><b>' + esc(x.section) + " — " + esc(x.row) + "</b> <em>" + esc(x.field) + "</em><br>" + (x.old ? "<del>" + esc(x.old) + "</del><br>" : "") + "<ins>" + esc(x.neu) + "</ins></span></div>").join("") + "</div>" : "")
      + '<div class="btn-row"><button type="button" class="btn" data-d="no">تم</button></div>';
    document.body.appendChild(d);
    d.addEventListener("close", () => d.remove());
    d.addEventListener("click", (e) => { if (e.target.closest("[data-d]")) { d.close(); d.remove(); } });
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  async function updateFromWord(file) {
    const ev = cur(); if (!ev || !file) return;
    try {
      const items = diff(ev, await parseWord(file));
      if (items.length) {
        const snap = JSON.stringify(Object.fromEntries(UNDO.map((k) => [k, ev[k]])));
        items.forEach((x) => x.apply());
        ev.wordUndo = snap; ev.updatedFromWord = new Date().toISOString(); save(); render();
      }
      report(items);
    } catch (e) { App.ui.toast("تعذّرت قراءة الملف: " + (e.message || e)); }
  }
  function undoWord() {
    const ev = cur(); if (!ev || !ev.wordUndo || !window.confirm("يعود الحفل إلى ما كان قبل آخر تحديث من Word. متابعة؟")) return;
    Object.assign(ev, JSON.parse(ev.wordUndo)); delete ev.wordUndo; delete ev.updatedFromWord; save(); render(); App.ui.toast("رجعنا إلى ما قبل التحديث");
  }

  async function output(kind) {
    const ev = cur(); if (!ev) return;
    if (kind === "print") return App.docRender.print(blocks(ev), ev.title, false);
    try { if (App.docx && App.docx.load) await App.docx.load(); } catch (e) { /* يُحمَّل عند الحاجة */ }
    const pngs = []; for (const im of ev.images || []) pngs.push((await redraw(im.src, "image/png", 1100)).src);   // ملف Word يتوقّع PNG
    let k = 0;
    App.docRender.exportWord(blocks(ev).map((b) => (b.kind === "image" ? Object.assign({}, b, { src: pngs[k++] }) : b)), App.docRender.cleanFileName(ev.title));
  }

  const open = new Set(["before"]);
  function render() {
    const host = $("ev-body"); if (!host) return;
    const ev = cur(); curId = ev ? ev.id : "";
    host.innerHTML = '<div class="card ev-bar"><label class="field"><span>الحفل</span><select id="ev-pick">' + list().map((e) => '<option value="' + esc(e.id) + '"' + (e.id === curId ? " selected" : "") + ">" + esc(e.title + (e.date ? " — " + e.date : "")) + "</option>").join("") + "</select></label>"
      + '<button type="button" class="btn navy" data-ev-act="new">➕ حفل جديد من النموذج</button>'
      + (ev ? '<button type="button" class="btn secondary" data-ev-act="print">🖨️ طباعة على الترويسة</button><button type="button" class="btn secondary" data-ev-act="word">⬇️ Word</button><label class="btn secondary">⬆️ حدّث من ملف Word<input type="file" id="ev-word-up" accept=".docx" hidden></label>' + (ev.wordUndo ? '<button type="button" class="btn secondary" data-ev-act="unword">↩️ تراجع عن تحديث Word</button>' : "") + '<button type="button" class="btn secondary" data-ev-act="remove">🗑️ حذف الحفل</button>' : "") + "</div>"
      + (!ev ? '<div class="card"><p class="cc-note">لا يوجد حفل بعد. اضغط «حفل جديد من النموذج» ليظهر لك قالب جاهز بخطواته ولجانه، ثم عدّله.</p></div>'
        : summary(ev) + '<div class="card ev-info">' + FIELDS.map(([f, l, t]) => '<label class="field"><span>' + l + '</span><input type="' + (t || "text") + '" data-ev-f="' + f + '" value="' + esc(ev[f]) + '"></label>').join("")
          + '<label class="field ev-wide"><span>ملاحظات عامة</span><textarea rows="2" data-ev-f="notes">' + esc(ev.notes) + "</textarea></label></div>"
          + (App.eventDay ? App.eventDay.card(ev) : "") + (App.eventReceipts ? App.eventReceipts.card(ev) : "") + imagesBox(ev) + SECTIONS.map((s) => section(ev, s)).join(""));
  }

  /* ===== الطباعة وWord ===== */
  function blocks(ev) {
    const out = [{ kind: "title", text: ev.title }];
    const info = FIELDS.filter(([f]) => f !== "title" && f !== "signer" && ev[f]).map(([f, l]) => [l, ev[f]]).concat(total(ev) ? [["إجمالي الخريجين", String(total(ev))]] : []);
    if (info.length) out.push({ kind: "table", headers: ["البند", "البيان"], widths: [0.3, 0.7], align: ["center", "left"], rows: info });
    if (ev.notes) out.push({ kind: "para", text: ev.notes });
    (ev.images || []).forEach((im) => {
      const w = Math.min(468, 400 * (im.w / im.h));   // لا يتجاوز عرض الصفحة ولا طولها
      out.push({ kind: "image", src: im.src, widthPt: Math.round(w), heightPt: Math.round(w * (im.h / im.w)), alt: im.caption || "مخطط الحفل" });
      if (im.caption) out.push({ kind: "para", text: im.caption });
    });
    SECTIONS.forEach(([key, title, cols, check]) => {
      const data = (ev[key] || []).filter((r) => cols.some(([f]) => String(r[f] || "").trim()));
      if (!data.length) return;
      const w = cols.map(([f, , n]) => (n ? 2.4 : f === "count" || f === "when" ? 0.9 : 1.3)), all = [0.45].concat(w, check ? [0.45] : []), sum = all.reduce((a, b) => a + b, 0);
      out.push({ kind: "title", text: title, sizePt: 13 });
      out.push({
        kind: "table", headers: ["م"].concat(cols.map((c) => c[1]), check ? ["تمّ"] : []), widths: all.map((x) => x / sum), align: ["center"].concat(cols.map(() => "left"), check ? ["center"] : []),
        rows: data.map((r, i) => [String(i + 1)].concat(cols.map(([f]) => String(r[f] || "")), check ? [r.done ? "✓" : ""] : [])),
      });
    });
    if (ev.signer) out.push({ kind: "signature", lines: ["منسق المشروع", ev.signer] });
    return out;
  }

  function create(data) {
    const ev = Object.assign({ id: "ev-" + Date.now().toString(36) }, data || template());
    list().unshift(ev); curId = ev.id; save(); render();
    return ev;
  }

  function onClick(e) {
    const sum = e.target.closest("details[data-ev-sec] > summary");
    if (sum) { const d = sum.parentNode; if (d.open) open.delete(d.dataset.evSec); else open.add(d.dataset.evSec); return; }
    const b = e.target.closest("button"); if (!b) return;
    const ev = cur();
    if (b.dataset.evAct === "new") return create();
    if (!ev) return;
    if (b.dataset.evAct === "print" || b.dataset.evAct === "word") return output(b.dataset.evAct);
    if (b.dataset.evAct === "unword") return undoWord();
    if (b.dataset.evImgdel) { if (!window.confirm("حذف هذه الصورة؟")) return; ev.images.splice(+b.dataset.evImgdel, 1); save(); return render(); }
    if (b.dataset.evAct === "remove") { if (!window.confirm("يُحذف «" + ev.title + "» بكل بياناته. متابعة؟")) return; const l = list(); l.splice(l.indexOf(ev), 1); curId = ""; save(); return render(); }
    if (b.dataset.evAdd) { (ev[b.dataset.evAdd] = ev[b.dataset.evAdd] || []).push({}); open.add(b.dataset.evAdd); save(); return render(); }
    if (b.dataset.evDel) { const [k, i] = b.dataset.evDel.split(":"), r = ev[k][+i]; if (Object.values(r).some(Boolean) && !window.confirm("حذف هذا السطر؟")) return; ev[k].splice(+i, 1); save(); return render(); }
  }
  function onChange(e) {
    const x = e.target, ev = cur();
    if (x.id === "ev-pick") { curId = x.value; return render(); }
    if (!ev) return;
    if (x.id === "ev-file") return addImages([...x.files]);
    if (x.id === "ev-word-up") { const f = x.files[0]; x.value = ""; return updateFromWord(f); }
    if (x.dataset.evCap != null) { ev.images[+x.dataset.evCap].caption = x.value; return save(); }
    if (x.dataset.evCell) { const [k, i, f] = x.dataset.evCell.split(":"); ev[k][+i][f] = x.value; save(); if (f === "when" || f === "count") render(); return; }
    if (x.dataset.evDone) { const [k, i] = x.dataset.evDone.split(":"); ev[k][+i].done = x.checked; save(); return render(); }
    if (x.dataset.evF) { ev[x.dataset.evF] = x.value; save(); if (x.dataset.evF !== "notes") render(); }
  }
  function init() {
    const host = $("ev-body"); if (!host) return;
    host.addEventListener("click", onClick); host.addEventListener("change", onChange);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  App.events = { updateFromWord, parseWord, diff, addImages, render, create, blocks, progress, dueOf, template, _cur: cur };
})(window.App = window.App || {});
