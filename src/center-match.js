/* مطابقة التوقيعات — جزء من «أوامر نظام المركز» (center-cmd.js)، فُصل في ملف مستقل.
   يأخذ من الملف الأصلي ما يحتاجه (c)، ويصل إلى بقية الأجزاء عبر (link). */
(function (App) {
  App.centerParts = App.centerParts || {};
  App.centerParts.match = function (c0, link) {
  const { ui, esc, clean, digits, phoneNorm, lsGet, lsSet, state, STAGES, filterField, trackOpts, courseOpts, optLabel, dataTable, normName, 
    estimateReads, requireAgent15, trackNamesOf, SIG_CELL, sigWaBlock, sigMatrixBlock, stuFrom, lookupPeople, SRC_L, render, 
    refreshStatus, grpCode, scopeNow, runCommands } = c0;
  const pledgeTrackOf = (...a) => link.pledgeTrackOf(...a);
  const sigMatrix = (...a) => link.sigMatrix(...a);
  const sigMatrixHeads = (...a) => link.sigMatrixHeads(...a);
  const sigMatrixRow = (...a) => link.sigMatrixRow(...a);

  /* ===== مطابقة التوقيعات: صور الأوراق ← قراءة بالذكاء الاصطناعي ← مقارنة بالمسجلين ===== */
  function sigCommands(soft, cfg) {
    const c = cfg || state.sig, groups = (state.groups || []).length;
    if (!c.stages.length && !c.tracks.length && !groups) { if (soft) return []; throw new Error("اختر المرحلة (والمسار والمجموعة إن شئت) من شريط «النطاق» أولاً، فالمقارنة تكون مع المسجلين في المرحلة نفسها."); }
    const common = c.status ? { status: c.status } : {};
    const mk = (params, label) => ({ type: "list", label, params: Object.assign({}, params, common) });
    if (c.stages.length) {
      const stageKeys = STAGES.filter((x) => c.stages.includes(x.t)).map((x) => x.k);
      const courses = courseOpts().filter((x) => stageKeys.includes(x.stage) && (!c.tracks.length || c.tracks.includes(x.track)));
      if (!courses.length) { if (soft) return []; throw new Error("لا توجد دورة تجمع المسار والمرحلة المختارين."); }
      return courses.map((x) => mk({ training_course_id: x.v }, x.t));
    }
    if (c.tracks.length) return c.tracks.map((id) => mk({ track_id: String(id) }, optLabel("track_id", id)));
    return [mk({}, "الطلاب")];
  }
  const sigHead = (heads, rx) => heads.findIndex((h) => rx.test(clean(h)));
  function sigRegistered(results) {
    const out = [], seen = new Set();
    (results || []).filter((r) => r && r.type === "list").forEach((r) => {
      const iN = sigHead(r.heads, /^(الاسم|اسم الطالب)$/), iS = sigHead(r.heads, /^رقم الطالب$/), iI = sigHead(r.heads, /^رقم الهوية$/), iP = sigHead(r.heads, /^الجوال$/), iG = sigHead(r.heads, /^المجموعة/);
      if (iN < 0) return;
      r.rows.forEach((x) => {
        const name = clean(x.cells[iN]); if (!name) return;
        const key = (iS >= 0 && clean(x.cells[iS])) || (iI >= 0 && clean(x.cells[iI])) || name;
        if (seen.has(key)) return; seen.add(key);
        out.push({ key, name, stu: iS >= 0 ? clean(x.cells[iS]) : "", id: iI >= 0 ? clean(x.cells[iI]) : "", phone: iP >= 0 ? clean(x.cells[iP]) : "", group: iG >= 0 ? clean(x.cells[iG]) : "", course: r.label || "" });
      });
    });
    return out;
  }
  /* ما لم يُطابَق أو طُوبق بالاسم وحده يُبحث عنه في نظام المركز بالهوية (أو الجوال إن لم تُقرأ الهوية). قراءة فقط، ضمن ضغطتك على «اجلب المسجلين وقارن» */
  const SIG_LOOKUP_MAX = 300, SIG_NAME_MAX = 150;
  async function sigResolve() {
    const c = state.sig; c.lookups = c.lookups || {};
    const targets = sigPendingLookups();
    const slice = targets.slice(0, SIG_LOOKUP_MAX);   // كل الأسماء في ضغطة واحدة (كان أول 40 فقط فيبقى الباقي بلا بحث)
    if (!slice.length) return;
    const items = [], owner = [];
    slice.forEach((t) => (t.qs || [t.q]).forEach((q) => { items.push({ q }); owner.push(t); }));
    const r = (await runCommands([{ type: "lookup", label: "بحث بالهوية والجوال في الطلاب والمتقدمين والطلبات", sources: ["students", "applicants", "applications"], items }], { noCache: true }))[0];
    const got = new Map(slice.map((t) => [t.f.id, []]));
    /* يُقبل الصف إن طابق الرقمُ نفسه (هوية أو أحد الجوالات)، وإلا فبتقييم الأدلة كلها (رقم بفرق خانة + الاسم) */
    const exact = (f, s2) => { const id = digits(f.nid), ph = phoneNorm(f.phone); return (id.length >= 9 && s2.id === id) || (ph.length >= 9 && (s2.phones || [s2.phone]).includes(ph)); };
    ((r && r.items) || []).forEach((it, i) => { const t = owner[i]; if (t && it && it.count) got.get(t.f.id).push(...lookupPeople(it).filter((s2) => exact(t.f, s2) || sigCandScore(t.f, s2) >= 0.85)); });
    slice.forEach((t) => {
      // الشخص نفسه قد يظهر طالباً ومتقدماً وطلباً: يُبقى أغنى صف (الطالب أولاً) ويُدمج ما ينقصه من الآخرين
      const rank = { students: 0, applicants: 1, applications: 2 }, byKey = new Map();
      got.get(t.f.id).sort((a, b) => rank[a.source] - rank[b.source]).forEach((s2) => {
        const k = s2.id || (s2.phones || [])[0] || normName(s2.name), cur = byKey.get(k) || [...byKey.values()].find((x) => normName(x.name) === normName(s2.name));
        if (!cur) byKey.set(k, Object.assign({}, s2)); else ["id", "phone", "track", "stage", "group", "stu"].forEach((f2) => { if (!cur[f2] && s2[f2]) cur[f2] = s2[f2]; });
      });
      const list = [...byKey.values()];
      c.lookups[t.f.id] = list.length ? { q: (t.qs || [t.q]).join(" / "), list, tried: t.qs || [t.q] } : { q: (t.qs || [t.q]).join(" / "), list: [], none: true, tried: t.qs || [t.q] };
    });
    c.lookupCapped = targets.length > slice.length;
  }
  /* ===== جلسة المطابقة المحفوظة على هذا الجهاز: المقروء من الصور، والمسجلون المجلوبون، والبحث والقرارات، والصور التي قُرئت =====
     كل صور جديدة تُقرأ وتُضاف، ولا يُعاد جلب المسجلين إلا بطلبك. الصور نفسها لا تُحفظ، والجلسة تُمسح بزر «امسح الجلسة». */
  const SIG_SES = "tamkeen:sig-session";
  function sigLoad() {
    try {
      const d = JSON.parse(localStorage.getItem(SIG_SES) || "null"); if (!d || d.v !== 1) return;
      const c = state.sig; ["rows", "reg", "regScope", "regAt", "manual", "dupOf", "lookups", "nameHits", "fileKeys", "done", "titles", "savedAt"].forEach((k) => { if (d[k] !== undefined && d[k] !== null) c[k] = d[k]; });
    } catch (e) { /* لا جلسة */ }
  }
  function sigSaveNow() {
    const c = state.sig; if (!c.rows && !c.reg) return;
    try { c.savedAt = new Date().toISOString(); localStorage.setItem(SIG_SES, JSON.stringify({ v: 1, savedAt: c.savedAt, rows: c.rows, reg: c.reg, regScope: c.regScope, regAt: c.regAt, manual: c.manual, dupOf: c.dupOf, lookups: c.lookups, nameHits: c.nameHits, fileKeys: c.fileKeys, done: c.done, titles: c.titles })); } catch (e) { /* التخزين ممتلئ أو غير متاح */ }
  }
  let sigTimer = 0;
  const sigSaveSoon = () => { clearTimeout(sigTimer); sigTimer = setTimeout(sigSaveNow, 400); };
  function sigClear() {
    try { localStorage.removeItem(SIG_SES); } catch (e) { /* */ }
    Object.assign(state.sig, { rows: null, reg: null, regScope: null, regAt: "", manual: {}, dupOf: {}, lookups: {}, nameHits: {}, fileKeys: [], done: [], titles: [], files: [], failed: [], savedAt: "" });
  }
  const sigFileKey = (f) => { const d = f.data || ""; let h = 0; const st = Math.max(1, Math.floor(d.length / 4000)); for (let i = 0; i < d.length; i += st) h = (h * 31 + d.charCodeAt(i)) | 0; return d.length + ":" + (h >>> 0).toString(36); };
  const sigScopeNow = () => { const sc = scopeNow(); return JSON.stringify({ t: sc.tracks.slice().sort(), s: sc.stages.slice().sort(), g: (state.groups || []).slice().sort(), st: state.sig.status || "" }); };
  const sigScopeText = (raw) => { try { const o = JSON.parse(raw); return [o.s.length ? o.s.join("، ") : "", o.t.length ? "مسارات: " + trackNamesOf(o.t).join("، ") : "", o.g.length ? "مجموعات: " + o.g.join("، ") : ""].filter(Boolean).join(" · ") || "كل النطاق"; } catch (e) { return ""; } };
  /* من يحتاج بحثاً في النظام ولم يُبحث عنه بعد (بهويته أو جواله) */
  function sigPendingLookups() {
    const c = state.sig; if (!c.reg || !c.rows) return [];
    const need = [];
    sigForms().forEach((fm) => { const o = sigCompute(fm); if (o) need.push(...o.orphans, ...o.items.filter((x) => x.st === "review" && x.found).map((x) => x.found)); });
    const seen = new Set(), out = [];
    need.forEach((f) => {
      if (seen.has(f.id)) return;
      const nid = digits(f.nid), ph = phoneNorm(f.phone), qs = [nid.length >= 9 ? nid : "", ph.length >= 9 ? ph : ""].filter(Boolean);
      // بحث سابق لم يجده وفاته رقم (كان يُبحث بالهوية وحدها حين تُقرأ): يُعاد بكل الأرقام
      const lk = (c.lookups || {})[f.id], tried = lk ? (lk.tried || [lk.q]) : [];
      if (lk && !(lk.none && qs.some((q) => !tried.includes(q)))) return;
      seen.add(f.id); if (qs.length) out.push({ f, q: qs[0], qs });
    });
    return out;
  }
  const sigAllHeads = () => ["الاسم", "رقم الهوية", "الجوال", "المجموعة", "الدورة", "الحالة", "الاسم المقروء من الورقة", "الورقة", "المطابقة"];
  const sigAllRow = (x) => [x.reg.name, x.reg.id, x.reg.phone, grpCode(x.reg.group) || x.reg.group, x.reg.course, SIG_ST[x.st], x.found ? x.found.name : "", x.found ? sigShort(x.found.file) : "", x.how];
  const sigShort = (t) => { t = String(t || ""); return t.length > 22 ? t.slice(0, 10) + "…" + t.slice(-8) : t; };
  const sigFoundHeads = () => ["الاسم في النظام", "الاسم المقروء من الورقة", "رقم الهوية", "الجوال", "المرحلة", "المجموعة", "المسار", "الحكم", "طريقة التعرّف"];
  const sigFoundRow = (x) => [x.s.name, x.f.name, x.s.id || x.f.nid || "", x.s.phone || x.f.phone || "", x.s.stage, x.s.group, x.s.track, x.f.signed === true ? "موقّع" : "غير محسوم", ((state.sig.lookups || {})[x.f.id] || {}).by === "name" ? "بالاسم" : "بالهوية/الجوال"];
  /* ===== أين كل اسم لم يُعرف؟ المسار والمجموعة لكل اسم مقروء =====
     المصادر بالترتيب: النظام (إن دلّ البحث على طالب واحد) ← ما قُرئ من الورقة (الترويسة أو عمود المجموعة)
     ← زملاؤه في نفس الورقة الذين عُرفوا (أوراق التوقيع تكون لمجموعة واحدة عادةً) ← أقرب اسم في النظام. */
  function sigSheetCtx() {
    const ctx = new Map(), forms = sigForms();
    (forms.length ? forms : [undefined]).forEach((fm) => {
      const o = sigCompute(fm); if (!o) return;
      o.items.forEach((x) => {
        if (!x.found || !x.found.file) return;
        const e = ctx.get(x.found.file) || { g: new Map(), t: new Map() };
        const g = grpCode(x.reg.group) || clean(x.reg.group), t = pledgeTrackOf(x.reg.course);
        if (g) e.g.set(g, (e.g.get(g) || 0) + 1);
        if (t) e.t.set(t, (e.t.get(t) || 0) + 1);
        ctx.set(x.found.file, e);
      });
    });
    return ctx;
  }
  /* ملف Excel أو CSV كشفٌ لكل المجموعات، فلا يُستنتج منه مكان أحد؛ صور الأوراق وحدها ورقة لمجموعة واحدة */
  const sigSheetLike = (file) => !/\.(xlsx?|csv|ods)$/i.test(String(file || ""));
  const sigTop = (m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0];
  function sigWhere(f, ctx) {
    const lk = (state.sig.lookups || {})[f.id], s1 = lk && lk.list && lk.list.length === 1 ? lk.list[0] : null;
    const nh = (state.sig.nameHits || {})[f.id], n1 = nh && nh.list && nh.list.length ? (nh.list[0].s || nh.list[0]) : null;
    const e = ctx && ctx.get(f.file), tot = e ? [...e.g.values()].reduce((a, b) => a + b, 0) : 0;
    let group = "", gHow = "";
    if (s1 && s1.group) { group = grpCode(s1.group) || clean(s1.group); gHow = "من النظام"; }
    else if (clean(f.groupAuto)) { const gm = clean(f.groupAuto).match(/(?:^|[^A-Za-z0-9])(S\d+\s*G\d+|G\d+)(?![A-Za-z0-9])/i); group = gm ? gm[1].replace(/\s+/g, "").toUpperCase() : clean(f.groupAuto); gHow = "من الورقة"; }
    else if (e && e.g.size && sigSheetLike(f.file) && sigTop(e.g)[1] / tot >= 0.6) { const [g, n] = sigTop(e.g); group = g; gHow = "زملاؤه في الورقة (" + ui.fmt(n) + " من " + ui.fmt(tot) + ")"; }
    else if (n1 && n1.group) { group = grpCode(n1.group) || clean(n1.group); gHow = "أقرب اسم في النظام"; }
    let track = sigTrackOf(f), tHow = track ? "من الورقة" : "";
    if (!track && s1 && s1.track) { track = s1.track; tHow = "من النظام"; }
    if (!track && e && e.t.size && sigSheetLike(f.file) && sigTop(e.t)[1] / [...e.t.values()].reduce((a, b) => a + b, 0) >= 0.6) { track = sigTop(e.t)[0]; tHow = "زملاؤه في الورقة"; }
    if (!track && n1 && n1.track) { track = n1.track; tHow = "أقرب اسم في النظام"; }
    return { track: clean(track).replace(/^مسار\s*/, ""), tHow, group, gHow };
  }
  const sigWhereCells = (w) => [w.track || "—", w.group || "—", [w.track && w.tHow ? "المسار: " + w.tHow : "", w.group && w.gHow ? "المجموعة: " + w.gHow : ""].filter(Boolean).join(" · ")];
  const sigLookupText = (f) => {
    const lk0 = (state.sig.lookups || {})[f.id];
    if (lk0 && lk0.none && lk0.tried) {   // بُحث بالهوية والجوال فلم يُعثر عليه: يُذكر ما بُحث به، ثم نتيجة البحث بالاسم إن وُجدت
      const idq = lk0.tried.find((q) => q === digits(f.nid)), phq = lk0.tried.find((q) => q !== idq);
      const what = "بحثتُ " + [idq ? "بالهوية " + idq : "", phq ? "بالجوال " + phq : ""].filter(Boolean).join(" و") + " فلم أجد طالباً";
      const nh = (state.sig.nameHits || {})[f.id];
      return what + (nh ? (nh.list.length ? "؛ وبالاسم: " + nh.list.map((x) => (x.s || x).name + " (" + Math.round((x.score || 0) * 100) + "%)").join("، ") : "؛ ولا شبيه لاسمه في النظام") : "؛ لم يُبحث باسمه بعد");
    }
    const lk = (state.sig.lookups || {})[f.id];
    if (!lk || (lk.none && ((state.sig.nameHits || {})[f.id] || {}).list)) { const nh = (state.sig.nameHits || {})[f.id]; if (!nh) return ""; if (!nh.list.length) return "بحثتُ عن اسمه في كل النظام فلم أجد شبيهاً"; return "بالاسم في النظام: " + nh.list.map((x) => x.s.name + [x.s.stage, x.s.group ? "مجموعة " + x.s.group : "", x.s.track].filter(Boolean).map((y) => " · " + y).join("") + " (" + Math.round(x.score * 100) + "%)").join(" ‖ "); }
    if (lk.none) return "بحثتُ عنه بـ" + (digits(f.nid).length >= 9 ? "الهوية" : "الجوال") + " في النظام فلم أجد طالباً";
    if (lk.list.length > 1) return "وُجد " + lk.list.length + " طلاب بهذا الرقم في النظام: " + lk.list.slice(0, 3).map((s) => s.name).join("، ");
    const s = lk.list[0];
    return "في النظام" + (s.source && s.source !== "students" ? " (" + (SRC_L[s.source] || s.source) + ")" : "") + ": " + s.name + [s.id && s.id !== digits(f.nid) ? "هويته " + s.id : "", s.stage, s.group ? "مجموعة " + s.group : "", s.track].filter(Boolean).map((x) => " · " + x).join("");
  };
  /* ===== ذاكرة تصحيحات المطابقة: ما ربطتَه بيدك (أو دلّت عليه الهوية/الجوال) لا تصحّحه ثانية =====
     اسم مقروء (موحَّد الهمزات) ← مسجّل؛ و«ليس هو» يُحفظ حظراً. تبقى على هذا الجهاز بين الجلسات، وتُمسح بزر خاص. */
  const SIG_LEARN_KEY = "tamkeen:sig-learn", SIG_BLOCK_KEY = "tamkeen:sig-block", SIG_LEARN_MAX = 3000;
  const sigAk = (name) => App.ccUtil.arKey(name);
  const sigLearnGet = () => { const o = lsGet(SIG_LEARN_KEY, {}); return o && typeof o === "object" ? o : {}; };
  const sigBlockGet = () => { const o = lsGet(SIG_BLOCK_KEY, {}); return o && typeof o === "object" ? o : {}; };
  function sigLearnAdd(readName, reg) {
    const ak = sigAk(readName); if (!ak || !reg || ak === sigAk(reg.name)) return;
    const L = sigLearnGet();
    if (L[ak] && L[ak].r === reg.key) return;
    L[ak] = { r: reg.key, n: reg.name, t: Date.now() };
    const ks = Object.keys(L); if (ks.length > SIG_LEARN_MAX) ks.sort((a, b) => L[a].t - L[b].t).slice(0, ks.length - SIG_LEARN_MAX).forEach((k) => delete L[k]);
    lsSet(SIG_LEARN_KEY, L);
    const B = sigBlockGet(); if (B[ak + "|" + reg.key]) { delete B[ak + "|" + reg.key]; lsSet(SIG_BLOCK_KEY, B); }
  }
  function sigLearnBlock(readName, reg) {
    const ak = sigAk(readName); if (!ak || !reg) return;
    const B = sigBlockGet(); B[ak + "|" + reg.key] = 1; lsSet(SIG_BLOCK_KEY, B);
    const L = sigLearnGet(); if (L[ak] && L[ak].r === reg.key) { delete L[ak]; lsSet(SIG_LEARN_KEY, L); }
  }
  const sigLearnClear = () => { lsSet(SIG_LEARN_KEY, {}); lsSet(SIG_BLOCK_KEY, {}); };
  /* ما ثبت بالهوية أو الجوال أو البحث وكان الاسم المقروء مختلفاً: يُحفظ ليُعرَف الاسم نفسه لاحقاً بلا رقم */
  function sigLearnAuto() {
    if (!state.sig.reg || !state.sig.rows) return;
    sigForms().forEach((fm) => {
      const o = sigCompute(fm); if (!o) return;
      o.items.forEach((x) => { if (x.found && /^(طابقت الهوية|طابق الجوال|عُثر عليه)/.test(x.how) && App.ccUtil.nameScore(x.reg.name, x.found.name) < 0.9) sigLearnAdd(x.found.name, x.reg); });
    });
  }
  /* ===== نماذج متعددة في الصور (مثل تعهد الحقيبة وكشف الحضور): لكل نموذج مقارنته وتقريره ===== */
  const SIG_DEF_FORM = "النموذج 1";
  const sigFormOf = (r) => clean(r && r.form) || SIG_DEF_FORM;
  function sigForms() {
    const seen = [];
    ((state.sig.rows) || []).forEach((r) => { if (r.keep === false) return; const f = sigFormOf(r); if (!seen.includes(f)) seen.push(f); });
    return seen.length ? seen : [SIG_DEF_FORM];
  }
  /* اسم نموذج الدفعة: ما كتبه المستخدم، وإلا ما استخرجه الذكاء الاصطناعي من الترويسة موحَّداً مع نموذج سابق قريب الاسم */
  function sigAssignForm(r, userForm) {
    const user = clean(userForm); if (user) return user;
    const auto = clean(r.formAuto); if (!auto) return "";
    const known = sigForms().filter((f) => f !== SIG_DEF_FORM);
    const near = known.map((f) => ({ f, sc: App.ccUtil.nameScore(f, auto) })).sort((a, b) => b.sc - a.sc)[0];
    return near && near.sc >= 0.7 ? near.f : auto;
  }
  function sigRenameForm(from, to) {
    const c = state.sig; to = clean(to); if (!to || to === from) return;
    (c.rows || []).forEach((r) => { if (sigFormOf(r) === from) r.form = to; });
    Object.keys(c.manual || {}).forEach((k) => { if (k.startsWith(from + "|")) { c.manual[to + "|" + k.slice(from.length + 1)] = c.manual[k]; delete c.manual[k]; } });
  }
  /* يقابل المسجلين بالأسماء المقروءة (لنموذج واحد)، ويطبّق قرارات المراجعة اليدوية */
  /* أثناء رسم واحد تُحسب المطابقة مرة لكل نموذج (كانت تُعاد عشرات المرات فيبطؤ كل نقر) */
  let sigMemo = null; function sigMemoSet(m) { sigMemo = m; }
  function sigCompute(form) {
    if (!sigMemo) return sigComputeRaw(form);
    const k = form === undefined ? "\u0000" : String(form);
    if (!sigMemo.has(k)) sigMemo.set(k, sigComputeRaw(form));
    return sigMemo.get(k);
  }
  function sigComputeRaw(form) {
    const c = state.sig; if (!c.reg || !c.rows) return null;
    const found = c.rows.filter((r) => r.keep !== false && (form === undefined || sigFormOf(r) === form));
    const m = App.ccUtil.matchNames(c.reg.map((x) => ({ name: x.name, id: x.id, phone: x.phone, track: pledgeTrackOf(x.course) })), found.map((f) => ({ name: f.name, id: f.nid, phone: f.phone, track: sigTrackOf(f) })));
    /* نتائج البحث في نظام المركز بالهوية/الجوال لما لم يُطابَق (أو طُوبق بالاسم وحده): إن دلّ على مسجّل في القائمة اعتُمد الربط */
    const blocks = sigBlockGet(), learned = sigLearnGet();
    m.pairs = m.pairs.filter((p) => !blocks[sigAk(found[p.found].name) + "|" + c.reg[p.reg].key]);   // «ليس هو» سابق
    const foundIdx = new Map(found.map((f, j) => [f.id, j]));
    const regOf = (s) => c.reg.findIndex((r) => (s.stu && r.stu && s.stu === r.stu) || (s.id && r.id && String(s.id) === String(r.id)));
    const usedReg = new Set(), usedFoundIdx = new Set();
    m.pairs.forEach((p) => { if (p.sure) { usedReg.add(p.reg); usedFoundIdx.add(p.found); } });
    Object.keys(c.lookups || {}).forEach((fid) => {
      const lk = c.lookups[fid], j = foundIdx.get(fid);
      if (j === undefined || !lk || !lk.list || lk.list.length !== 1) return;
      const ri = regOf(lk.list[0]); if (ri < 0 || usedReg.has(ri)) return;
      const at = m.pairs.findIndex((p) => p.found === j || p.reg === ri);
      const np = { reg: ri, found: j, score: lk.by === "name" || lk.by === "retrack" ? lk.score : 1, sure: true, by: lk.by === "name" ? "lookupname" : lk.by === "retrack" ? "retrack" : "lookup", mismatch: false };
      if (at >= 0) m.pairs[at] = np; else m.pairs.push(np);
      usedReg.add(ri); usedFoundIdx.add(j);
    });
    // تصحيحات سابقة: اسم مقروء ربطتَه بمسجّل من قبل
    found.forEach((f, j) => {
      if (usedFoundIdx.has(j)) return;
      const Lr = learned[sigAk(f.name)]; if (!Lr) return;
      const ri = c.reg.findIndex((r) => r.key === Lr.r); if (ri < 0 || usedReg.has(ri) || blocks[sigAk(f.name) + "|" + Lr.r]) return;
      const at = m.pairs.findIndex((p) => p.found === j || p.reg === ri), np = { reg: ri, found: j, score: 1, sure: true, by: "learned", mismatch: false };
      if (at >= 0) m.pairs[at] = np; else m.pairs.push(np);
      usedReg.add(ri); usedFoundIdx.add(j);
    });
    const byReg = new Map(m.pairs.map((p) => [p.reg, p]));
    const usedFound = new Set();
    const items = c.reg.map((r, i) => {
      const man = c.manual[(form === undefined ? "" : form) + "|" + r.key];
      let f = null, how = "", score = 0, state1, rev = false;
      if (man && man !== "none") { f = found.find((x) => x.id === man) || null; how = f ? "مراجعتك" : ""; score = 1; }
      else if (man === "none") { how = "رفضتَ المطابقة"; }
      else { const p = byReg.get(i); if (p) { f = found[p.found]; score = p.score; rev = !p.sure; how = p.by === "learned" ? "من تصحيح سابق لك" : p.by === "lookupname" ? "عُثر عليه بالاسم في النظام" : p.by === "retrack" ? "عُرف بالمقارنة مع طلاب مساره في النظام" : p.by === "lookup" ? "عُثر عليه بالهوية/الجوال في النظام" : p.by === "id" ? "طابقت الهوية" : p.by === "phone" ? "طابق الجوال" : p.by === "swap" ? "الجوال مكتوب في خانة الهوية (أو العكس)" : p.by === "id~phone~" ? "الهوية والجوال كلاهما بفرق خانة (خطأ قراءة في الرقمين)" : p.by === "id~" ? "هوية بفرق خانة واحدة (خطأ قراءة) ويؤكّدها الاسم" : p.by === "phone~" ? "جوال بفرق خانة واحدة (خطأ قراءة) ويؤكّده الاسم" : p.mismatch ? "الاسم يتفق لكن رقم الهوية/الجوال يختلف" : p.sure ? "" : "تحتاج مراجعة"; } }
      if (f) usedFound.add(f.id);
      if (!f) state1 = "absent";
      else if (rev) state1 = "review";
      else if (f.signed === true) state1 = "signed";
      else if (f.signed === false) state1 = "blank";
      else state1 = "review";
      return { reg: r, found: f, score, how, st: state1 };
    });
    const orphans = [], resolved = [];
    found.filter((f) => !usedFound.has(f.id) && f.signed !== false).forEach((f) => {
      const lk = (c.lookups || {})[f.id];
      if (lk && lk.list && lk.list.length === 1) resolved.push({ f, s: lk.list[0] }); else orphans.push(f);   // عُرف بالهوية/الجوال في النظام: يُعرض باسمه في النظام
    });
    /* مقروء لا يطابق أحداً وبلا توقيع: لا يُعرض للربط (لا قيمة لتوقيعه) لكنه يُذكر في قائمة «غير المعروفة» ولا يضيع */
    const lost = found.filter((f) => !usedFound.has(f.id) && f.signed === false && !((c.lookups || {})[f.id] && ((c.lookups || {})[f.id].list || []).length === 1));
    /* قراءة مكررة لطالب عُرف في هذا النموذج (الورقة نفسها رُفعت مرتين، أو اسمه في ورقتين): ليست «غير معروفة»
       الدليل: رقم مطابق، أو الرقمان قريبان، أو رقم قريب مع اسم متشابه، أو اسم شبه مطابق */
    const U = App.ccUtil, matched = items.filter((x) => x.found);
    const dupOf = (f) => {
      const fid = digits(f.nid), fph = phoneNorm(f.phone).slice(-9); let best = null;
      matched.forEach((x) => {
        if (x.found.id === f.id) return;
        const rid = digits(x.reg.id), rph = phoneNorm(x.reg.phone).slice(-9), ns = U.nameScore(x.reg.name, f.name);
        const idEq = fid.length >= 8 && fid === rid, phEq = fph.length >= 9 && fph === rph;
        const idN = fid.length >= 8 && rid.length >= 8 && U.digitDist(fid, rid) <= 1, phN = fph.length >= 9 && rph.length >= 9 && U.digitDist(fph, rph) <= 1;
        if ((idEq || phEq || (idN && phN) || ((idN || phN) && ns >= 0.6) || ns >= 0.85) && (!best || ns > best.ns)) best = { x, ns };
      });
      return best ? best.x : null;
    };
    const dupMarks = c.dupOf || {};
    const dups = [], keepNotDup = (f) => {
      const mk = dupMarks[f.id] && matched.find((x) => x.reg.key === dupMarks[f.id]);   // حدّدتَه أنت «هو نفسه» وهو مطابَق من ورقة أخرى
      const d = mk || dupOf(f); if (d) { dups.push({ f, reg: d.reg }); return false; } return true;
    };
    return { items, orphans: orphans.filter(keepNotDup), resolved, found, lost: lost.filter(keepNotDup), dups };
  }
  const SIG_ST = { signed: "وقّع", blank: "اسمه في الورقة بلا توقيع", absent: "لا يظهر اسمه في الأوراق", review: "يحتاج مراجعة" };
  function sigUnsignedRows(form) { const o = sigCompute(form); return o ? o.items.filter((x) => x.st === "absent" || x.st === "blank") : []; }
  const sigHeads = () => ["الاسم", "رقم الطالب", "رقم الهوية", "الجوال", "المجموعة", "الدورة", "الحالة"];
  const sigRowCells = (x) => [x.reg.name, x.reg.stu, x.reg.id, x.reg.phone, x.reg.group, x.reg.course, SIG_ST[x.st]];
  function sigSheets() {
    const forms = sigForms(), multi = forms.length > 1, out = [];
    if (multi) { const m = sigMatrix(); if (m) out.push({ name: "ما ينقص كل طالب", heads: sigMatrixHeads(m), rows: m.rows.map(sigMatrixRow) }); }
    if (multi) out.push({ name: "النماذج", heads: ["الرقم", "اسم النموذج", "عدد الأسماء المقروءة"], rows: forms.map((f, i) => [String(i + 1), f, String((state.sig.rows || []).filter((r) => r.keep !== false && sigFormOf(r) === f).length)]) });
    forms.forEach((fm, i) => sigSheetsFor(fm).forEach((x) => out.push(multi ? Object.assign({}, x, { name: ("ن" + (i + 1) + " - " + x.name).slice(0, 31) }) : x)));
    return out;
  }
  function sigSheetsFor(form) {
    const o = sigCompute(form); if (!o) return [];
    const by = (st) => o.items.filter((x) => st.includes(x.st));
    return [
      { name: "المتابعة (الكل)", heads: sigAllHeads(), rows: o.items.map(sigAllRow) },
      { name: "لم يوقّعوا", heads: sigHeads(), rows: by(["absent", "blank"]).map(sigRowCells) },
      { name: "تحتاج مراجعة", heads: ["الاسم المسجّل", "الاسم المقروء", "الهوية المقروءة", "الجوال المقروء", "درجة التشابه", "ملاحظة", "الدورة"], rows: by(["review"]).map((x) => [x.reg.name, x.found ? x.found.name : "", x.found ? x.found.nid || "" : "", x.found ? x.found.phone || "" : "", x.found ? Math.round(x.score * 100) + "%" : "", x.how, x.reg.course]) },
      { name: "عُرفوا بالبحث", heads: sigFoundHeads(), rows: o.resolved.map(sigFoundRow) },
      { name: "أسماء في الأوراق", heads: ["الاسم المقروء", "الهوية", "الجوال", "المسار", "المجموعة", "كيف عُرف مكانه", "نتيجة البحث في النظام", "الورقة", "الحكم", "الثقة"], rows: ((ctxX) => o.orphans.concat(o.lost).map((f) => [f.name, f.nid || "", f.phone || ""].concat(sigWhereCells(sigWhere(f, ctxX)), [sigLookupText(f), f.file, f.signed === true ? "موقّع" : "غير محسوم", Math.round(f.conf * 100) + "%"])))(sigSheetCtx()) },
      { name: "وقّعوا", heads: sigHeads(), rows: by(["signed"]).map(sigRowCells) },
    ].filter((x) => x.rows.length);
  }
  const QUOTA_HELP = (read, left) => "بلغتَ الحد اليومي المجاني لمزوّد الذكاء الاصطناعي (Gemini المجاني: نحو 20 طلباً في اليوم لكل نموذج)" + (read ? "؛ قُرئ ما أمكن (" + ui.fmt(read) + ") وبقي " + ui.fmt(left) + " صورة." : ".") + " الحلول: ١) اختر «٥» في «صور في الطلب» فتُقرأ عدة صور بطلب واحد وتتسع الحصة، ٢) جرّب «سريع (نموذج أخف)» فحصته منفصلة، ٣) بدّل المزوّد إلى Claude إن كان مفتاحه مضبوطاً، ٤) فعّل الفوترة لمفتاح Gemini فيزول الحد، ٥) أو أكمل غداً.";
  async function sigReadImages() {
    const c = state.sig;
    if (!c.files.length) throw new Error("أضف صور الأوراق أولاً.");
    if (!App.ai || !App.ai.hasKey()) throw new Error("NO_KEY");
    c.files.forEach((f) => { if (!f.key) f.key = sigFileKey(f); });
    const pending = c.files.filter((f) => !(c.fileKeys || []).includes(f.key));
    const skipped = c.files.length - pending.length;
    if (!pending.length) { c.files = []; state.resultError = "هذه الصور سبق قراءتها في الجلسة الحالية، فلم أقرأها مرة ثانية."; return render(); }
    if (skipped) ui.toast("تُجوِّزت " + ui.fmt(skipped) + " صورة سبق قراءتها");
    c.reading = true; c.prog = "جارٍ قراءة الصور…"; c.failed = []; render();
    if (App.ai && App.ai.resetKeyStats) App.ai.resetKeyStats();
    const t0 = Date.now(); let dn = 0, tot = pending.length;
    const tick = setInterval(() => { c.prog = (dn ? "قُرئت " + dn + " من " + tot + " صورة" : "جارٍ قراءة " + tot + " صورة" + (App.ai && App.ai.keyCount && App.ai.keyCount() > 1 ? " بـ " + App.ai.keyCount() + " مفاتيح" : "")) + " · " + Math.round((Date.now() - t0) / 1000) + " ث"; const el = document.getElementById("cc-sig-prog"); if (el) el.textContent = c.prog; }, 1000);
    try {
      const r = await App.centerSign.readSheets(pending, { fast: c.fast, batch: c.batch, onProgress: (d, n) => { dn = d; tot = n; c.prog = "قُرئت " + d + " من " + n + " صورة…"; const el = document.getElementById("cc-sig-prog"); if (el) el.textContent = c.prog; } });
      const failedNames = new Set(r.failed.map((x) => x.name)), keyOf = new Map(pending.map((f) => [f.name, f.key]));
      const add = r.rows.map((x) => Object.assign({ keep: true }, x, { form: "" }, { id: String(keyOf.get(x.file) || "").replace(/\W/g, "").slice(-6) + "|" + x.id }));
      add.forEach((x) => { x.form = sigAssignForm(x, c.formName); });
      c.rows = (c.rows || []).concat(add); c.failed = r.failed; c.titles = (c.titles || []).concat(r.titles);
      c.fileKeys = c.fileKeys || []; c.done = c.done || [];
      pending.forEach((f) => { if (!failedNames.has(f.name)) { c.fileKeys.push(f.key); c.done.push({ name: f.name, key: f.key, rows: add.filter((x) => x.file === f.name).length, at: new Date().toISOString() }); } });
      c.files = c.files.filter((f) => failedNames.has(f.name));   // ما قُرئ يُزال من الانتظار، وما أخفق يبقى لإعادة المحاولة
      if (r.quota) state.resultError = QUOTA_HELP(add.length, r.failed.length);
      else if (!add.length && !r.failed.length) state.resultError = "لم أجد أسماء في الصور. تأكد أن الصورة واضحة وتظهر فيها قائمة الأسماء.";
      else state.resultError = "";
    } finally { clearInterval(tick); c.reading = false; c.prog = ""; const vl = App.ai && App.ai.visionLast; c.took = Math.round((Date.now() - t0) / 1000) + " ث" + (vl && vl.model ? " · " + vl.model : "") + sigKeysNote(); try { sigLearnAuto(); } catch (e) { /* */ } render(); }
  }
  /* توزيع الطلبات على المفاتيح بعد القراءة، مثل « · 3 مفاتيح (4/4/3 طلبات)» */
  function sigKeysNote() {
    const st = App.ai && App.ai.keyStats ? Object.values(App.ai.keyStats()) : [], n = App.ai && App.ai.keyCount ? App.ai.keyCount() : 1;
    return n > 1 && st.length ? " · " + n + " مفاتيح (" + st.sort((a, b) => b - a).join("/") + " طلبات)" : "";
  }
  /* ===== بحث بالاسم في كل النظام عمّن لا هوية ولا جوال له ولم يُطابَق =====
     القراءة بالهوية/الجوال لا تنفع مع اسم بلا رقم، فيُبحث بالاسم في النظام كله (لا في المرحلة المختارة وحدها) بصيغ متعددة
     لأن البحث نصٌّ متصل: الاسم كاملاً، ثم أول اسمين، ثم آخر اسمين (يلتقط خطأً في الوسط). المرشحون يُقيَّمون بتشابه الأسماء. قراءة فقط. */
  const NAME_Q_MAX = 260;
  /* البحث في النظام حرفي: «أحمد» لا تجد «احمد»، و«نادر الطويل» لا تجد «نادر صابر الطويل». فتُجرَّب صيغ الاسم بهمزاته وبتوحيدها،
     وإن لم يظهر مرشح قوي بعد المرحلة الأولى فتُجرَّب كلماته منفردة (يُقيَّم المرشحون بالتشابه فلا يضرّ اتساع النتائج) */
  const sigNorm = (t) => String(t || "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  const sigToks = (name) => clean(name).split(" ").filter((x) => x.length > 1);
  const uniq = (a) => a.filter((q, i) => q && a.indexOf(q) === i);
  function sigNameQueries(name, wide) {
    const t = sigToks(name); if (!t.length) return [];
    if (wide) return uniq(t.filter((x) => x.length >= 3).flatMap((x) => [x, sigNorm(x)]));
    const forms = [t.join(" ")];
    if (t.length > 2) forms.push(t.slice(0, 2).join(" "), t.slice(-2).join(" "));
    if (t.length > 3) forms.push(t.slice(0, 3).join(" "));
    return uniq(forms.flatMap((q) => [q, sigNorm(q)]));
  }
  function sigPendingNameSearch() {
    const c = state.sig; if (!c.reg || !c.rows) return [];
    const seen = new Set(), out = [];
    sigForms().forEach((fm) => { const o = sigCompute(fm); if (o) o.orphans.forEach((f) => { if (seen.has(f.id) || (c.nameHits || {})[f.id]) return; const lk = (c.lookups || {})[f.id]; if (lk && lk.list && lk.list.length) return; seen.add(f.id); out.push(f); }); });
    return out;
  }
  /* أجزاء أرقام الصف للبحث: أول 6 وآخر 6 من الهوية، وآخر 7 من الجوال (البحث في النظام نصّي) */
  function sigDigitQueries(f) {
    const id = digits(f.nid), ph = phoneNorm(f.phone), out = [];
    if (id.length >= 8) out.push(id.slice(0, 6), id.slice(-6));
    if (ph.length >= 9) out.push(ph.slice(-7));
    return out.filter((q, i) => out.indexOf(q) === i);
  }
  /* تقييم مرشح من النظام لصف مقروء بكل الأدلة: الاسم + أرقام بفرق خانة + المسار */
  function sigCandScore(f, s) {
    const U = App.ccUtil, nameless = /^\(بلا اسم/.test(f.name) || !U.nameTokens(f.name).length;
    let sc = nameless ? 0 : U.nameScore(f.name, s.name);
    const id = digits(f.nid), ph = phoneNorm(f.phone), sid = digits(s.id), sph = phoneNorm(s.phone);
    const sphs = (s.phones && s.phones.length ? s.phones : [sph]).filter((x) => x && x.length >= 9);
    const idNear = id.length >= 8 && sid.length >= 8 && U.digitDist(id, sid) <= 1, phNear = ph.length >= 9 && sphs.some((x) => U.digitDist(ph.slice(-9), x.slice(-9)) <= 1);
    if (idNear && phNear) sc = Math.max(sc, 0.95);   // رقمان قريبان معاً: دليلان مستقلان ولو أخطأت قراءة الاسم
    else if ((idNear || phNear) && (nameless || sc >= 0.45)) sc = Math.max(sc, 0.93);
    const st = U.sameTrack(sigTrackOf(f), s.track);
    if (st === true) sc = Math.min(1, sc + 0.05); else if (st === false) sc *= 0.8;
    return sc;
  }
  async function sigNameSearch() {
    const c = state.sig; c.nameHits = c.nameHits || {};
    const targets = sigPendingNameSearch().slice(0, SIG_NAME_MAX);
    if (!targets.length) return 0;
    const cand = new Map(targets.map((f) => [f.id, new Map()]));
    const pass = async (people, wide) => {
      const qs = new Map();   // الاستعلام ← من يحتاجه
      const add = (q, f) => { if (!qs.has(q) && qs.size < NAME_Q_MAX) qs.set(q, []); if (qs.has(q) && !qs.get(q).includes(f)) qs.get(q).push(f); };
      const everywhere = new Set(), ALL3 = ["students", "applicants", "applications"];
      people.forEach((f) => {
        if (!/^\(بلا اسم/.test(f.name)) sigNameQueries(f.name, wide).forEach((q, k) => { add(q, f); if (!wide && k < 2) everywhere.add(q); });   // الاسم كاملاً (بهمزاته وبتوحيدها) في الصفحات الثلاث
        if (!wide) sigDigitQueries(f).forEach((q) => { add(q, f); everywhere.add(q); });   // أجزاء الهوية/الجوال: تلتقط رقماً مقروءاً بخطأ خانة
      });
      const list = [...qs.keys()]; if (!list.length) return;
      const r = (await runCommands([{ type: "lookup", label: "بحث بالاسم في الطلاب والمتقدمين والطلبات", items: list.map((q) => (everywhere.has(q) ? { q, sources: ALL3 } : { q })) }], { noCache: true }))[0];
      ((r && r.items) || []).forEach((it, i) => {
        if (!it || !it.count) return;
        const ppl = lookupPeople(it);
        (qs.get(list[i]) || []).forEach((f) => ppl.forEach((s) => { const sc = sigCandScore(f, s); if (sc >= 0.62) { const k = s.stu || s.id || s.name, m = cand.get(f.id); if (!m.has(k) || m.get(k).score < sc) m.set(k, { s, score: sc }); } }));
      });
    };
    await pass(targets, false);
    const weak = (f) => { let b = 0; cand.get(f.id).forEach((x) => { if (x.score > b) b = x.score; }); return b < 0.8; };
    await pass(targets.filter(weak), true);
    targets.forEach((f) => {
      const list = [...cand.get(f.id).values()].sort((a, b) => b.score - a.score).slice(0, 4);
      c.nameHits[f.id] = { list, at: Date.now() };
      /* مرشح واحد قوي وبعيد عن الثاني: يُعتمد (بالاسم) فيظهر باسمه في النظام أو يُربط بمسجّل إن كان في القائمة */
      if (list.length && list[0].score >= 0.85 && (list.length === 1 || list[0].score - list[1].score >= 0.1)) { c.lookups = c.lookups || {}; c.lookups[f.id] = { q: f.name, list: [list[0].s], by: "name", score: list[0].score }; }
    });
    return targets.length;
  }
  async function runSigNameSearch() {
    state.busy = true; state.resultError = ""; state.progress = ""; render(); refreshStatus();
    try {
      requireAgent15();
      const n = await sigNameSearch(), found = Object.values(state.sig.nameHits || {}).filter((h) => h.list.length).length;
      ui.toast(n ? "بحثتُ عن " + ui.fmt(n) + " اسماً في النظام، وجدتُ مرشحين لـ" + ui.fmt(found) : "لا أسماء تحتاج بحثاً");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  /* بحث شامل عن غير المعروفين: بالهوية والجوال أولاً، ثم بالاسم لمن بقي */
  async function runSigFindAll() {
    state.busy = true; state.resultError = ""; state.progress = ""; render(); refreshStatus();
    try {
      requireAgent15();
      // إعادة البحث عن كل غير المعروفين (لا من لم يُبحث عنه فقط): ما بُحث سابقاً كان في صفحة الطلاب وحدها
      const c = state.sig; c.lookups = c.lookups || {}; c.nameHits = c.nameHits || {};
      sigUnknownAll().forEach((f) => { const lk = c.lookups[f.id]; if (!lk || lk.none || !lk.list || lk.list.length !== 1) delete c.lookups[f.id]; delete c.nameHits[f.id]; });
      await sigResolve(); sigLearnAuto();
      const n = await sigNameSearch(); sigLearnAuto();
      const left = sigUnknownAll().length;
      ui.toast("انتهى البحث" + (n ? " (بحثتُ بالاسم عن " + ui.fmt(n) + ")" : "") + " — بقي " + ui.fmt(left) + " غير معروف");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  async function runSigLookup() {
    const c = state.sig;
    state.busy = true; state.resultError = ""; state.progress = ""; render(); refreshStatus();
    try {
      requireAgent15();
      await sigResolve(); sigLearnAuto();
      ui.toast("انتهى البحث في النظام");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  async function runSign() {
    const c = state.sig;
    if (!c.rows || !c.rows.length) { state.resultError = "اقرأ الصور أولاً، ثم اجلب المسجلين."; return render(); }
    state.busy = true; state.resultError = ""; state.progress = ""; render(); refreshStatus();
    try {
      requireAgent15();
      const cmds = sigCommands();
      const results = await runCommands(cmds);
      c.reg = sigRegistered(results); c.regScope = sigScopeNow(); c.regAt = new Date().toISOString();
      if (!c.reg.length) throw new Error("لم أجد مسجلين في المرحلة المختارة. تحقق من المرحلة والمسار وحالة الطالب.");
      c.manual = c.manual || {};
      state.progress = "أبحث في النظام بالهوية أو الجوال عمّن لم يُطابَق…";
      try { await sigResolve(); } catch (e) { if (/الجلسة|NO_AGENT/.test(String(e && e.message))) throw e; /* البحث مكمِّل: إخفاقه لا يُسقط المقارنة */ }
      sigLearnAuto();
      const n = sigUnsignedRows().length;
      ui.toast(n ? "⚠ " + ui.fmt(n) + " مسجّلاً لم يوقّعوا" : "كل المسجلين وقّعوا ✓");
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  function sigSessionBar() {
    const c = state.sig; if (!(c.rows && c.rows.length) && !c.reg) return "";
    const nImg = (c.done || []).length, nRows = (c.rows || []).filter((r) => r.keep !== false).length;
    const when = (iso) => { try { return new Date(iso).toLocaleString("ar", { dateStyle: "short", timeStyle: "short" }); } catch (e) { return ""; } };
    const stale = c.reg && c.regScope && c.regScope !== sigScopeNow();
    return `<div class="cc-alert ok cc-sig-ses" role="status"><span>💾 <b>جلسة محفوظة</b> على هذا الجهاز: ${ui.fmt(nImg)} صورة مقروءة · ${ui.fmt(nRows)} اسماً${c.reg ? " · " + ui.fmt(c.reg.length) + " مسجّلاً جُلبوا" + (c.regAt ? " (" + esc(when(c.regAt)) + ")" : "") + (c.regScope ? " من: " + esc(sigScopeText(c.regScope)) : "") : " · لم تُجلب قائمة المسجلين بعد"}.</span><button type="button" class="btn secondary small" data-cc="sig-clear">امسح الجلسة وابدأ من جديد</button></div>
      <p class="cc-note">🧠 ذاكرة التصحيحات: <b>${ui.fmt(Object.keys(sigLearnGet()).length)}</b> اسماً مقروءاً رُبط بمسجّل سابقاً (يُعرَف تلقائياً في الأوراق القادمة) · ${ui.fmt(Object.keys(sigBlockGet()).length)} حظر «ليس هو» <button type="button" class="cc-link" data-cc="sig-learn-clear">امسح الذاكرة</button></p>
      ${stale ? '<p class="cc-alert warn">النطاق المختار الآن يختلف عن النطاق الذي جُلب منه المسجلون المحفوظون. اضغط «حدّث المسجلين من النظام» إن أردت المقارنة بالنطاق الجديد.</p>' : ""}
      ${sigForms().length > 1 || sigForms()[0] !== SIG_DEF_FORM ? `<details class="cc-help"><summary>النماذج (${ui.fmt(sigForms().length)}) — غيّر الاسم لتوحيد نموذجين أو تصحيحه</summary><div class="cc-grid">${sigForms().map((f) => `<label class="cc-field"><span>${ui.fmt((c.rows || []).filter((r) => r.keep !== false && sigFormOf(r) === f).length)} اسماً</span><input type="text" data-sig-fname="${esc(f)}" value="${esc(f)}"></label>`).join("")}</div></details>` : ""}
      ${nImg ? `<details class="cc-help"><summary>الصور التي قُرئت (${ui.fmt(nImg)})</summary><div class="cc-note">${c.done.map((d) => esc(sigShort(d.name)) + " — " + ui.fmt(d.rows) + " اسم").join("<br>")}</div></details>` : ""}`;
  }

  /* ===== مصدر ثانٍ لمطابقة التوقيعات: ملف Excel بأسماء (بدل الصور أو معها) ===== */
  const SIG_NO_RX = /^(لا|لم|غير|بدون|no|false|0|-|—|×|✗|x)$/i;
  function sigTrackOf(f) {
    if (!f) return "";
    const direct = clean(f.track || f.trackAuto);
    if (direct) return direct;
    const text = App.ccUtil.arKey([f.titleAuto, f.formAuto, f.form].filter(Boolean).join(" "));
    if (!text) return "";
    const hit = trackOpts().map((o) => o.t).find((t) => { const k = App.ccUtil.trackKey(t); return k.length >= 4 && text.includes(k); });
    return hit || "";
  }
  const sigXlTrackCol = (heads) => heads.findIndex((h) => /^(ال)?مسار|المسار الحالي|^track/i.test(clean(h)));
  const sigXlFormCol = (heads) => heads.findIndex((h) => /نوع النموذج|اسم النموذج|^النموذج|^نموذج/.test(h));
  function sigXlView() {
    const x = state.sig.xl, opt = (i, cur, txt) => `<option value="${i}" ${Number(cur) === i ? "selected" : ""}>${esc(txt)}</option>`;
    const head = `<details class="cc-help cc-sigxl" ${x || state.sig.xlErr ? "open" : ""}><summary><b>أو ملف Excel بأسماء</b> — مصدر ثانٍ يُضاف إلى المقارنة نفسها (بدل الصور أو معها)</summary>
      <label class="cc-field cc-wide"><span>ملف Excel (.xlsx) فيه أسماء من وقّعوا أو حضروا</span><input type="file" id="cc-sig-xl" accept=".xlsx"></label>`;
    const err = state.sig.xlErr ? `<p class="cc-alert err" role="alert">⚠ ${esc(state.sig.xlErr)}</p>` : "";
    if (!x) return head + err + `<p class="cc-note">يُقرأ الملف على جهازك فقط. تختار بعدها عمود الاسم (والهوية والجوال إن وُجدا) وكيف يُعدّ التوقيع.</p></details>`;
    const sh = x.sheets[x.sheet] || x.sheets[0], hs = sh.heads, m = x.map;
    const colSel = (k, none) => `<label class="cc-field"><span>${{ name: "عمود الاسم", id: "عمود الهوية", phone: "عمود الجوال", sign: "عمود التوقيع", form: "عمود النموذج (اختياري)", track: "عمود المسار (يحسّن الدقة)" }[k]}</span><select data-sigxl="${k}">${k === "sign" ? opt(-1, m.sign, "لا عمود: كل من في الملف موقّع") : opt(-1, m[k], none)}${hs.map((h, i) => opt(i, m[k], h)).join("")}</select></label>`;
    const n = sh.rows.filter((r) => clean(r[m.name]) || digits(r[m.id]).length >= 8 || phoneNorm(r[m.phone]).length >= 9).length;
    return head + `<p class="cc-note">الملف: <b>${esc(x.name)}</b> · ${ui.fmt(n)} اسماً في الورقة المختارة. <button type="button" class="cc-link" data-cc="sig-xl-clear">إزالة الملف</button></p>
      <div class="cc-grid">${x.sheets.length > 1 ? `<label class="cc-field"><span>الورقة</span><select data-sigxl="sheet">${x.sheets.map((s, i) => opt(i, x.sheet, s.name)).join("")}</select></label>` : ""}${colSel("name", "— اختر —")}${colSel("id", "— بلا —")}${colSel("phone", "— بلا —")}${colSel("form", "— بلا: نموذج واحد —")}${colSel("track", "— بلا —")}${colSel("sign", "")}</div>
      <p class="cc-note">عمود التوقيع (إن اخترتَه): الخلية الفارغة أو «لا / غير / ×» تعني <b>لم يوقّع</b>، وغير ذلك <b>وقّع</b>.</p>
      <div class="cc-row"><button type="button" class="btn navy" data-cc="sig-xl-add" ${m.name >= 0 && n ? "" : "disabled"}>أضف أسماء الملف إلى المقارنة</button></div></details>`;
  }
  function sigXlAdd() {
    const c = state.sig, x = c.xl; if (!x) return;
    const sh = x.sheets[x.sheet] || x.sheets[0], m = x.map; if (m.name < 0) return ui.toast("اختر عمود الاسم");
    const key = "xl:" + x.name + ":" + x.size + ":" + sh.name + ":" + m.name + ":" + m.sign + ":" + m.form + ":" + m.track;
    c.fileKeys = c.fileKeys || []; c.done = c.done || [];
    if (c.fileKeys.includes(key)) { state.resultError = "هذا الملف بهذه الأعمدة سبقت إضافته في الجلسة."; return render(); }
    const tag = String(key.length) + sh.rows.length, add = [];
    sh.rows.forEach((r, i) => {
      const nid0 = m.id >= 0 ? digits(r[m.id]) : "", ph0 = m.phone >= 0 ? phoneNorm(r[m.phone]) : "";
      let name = clean(r[m.name]);
      if (!name) { if (nid0.length >= 8 || ph0.length >= 9) name = "(بلا اسم" + (nid0 ? " — هوية " + nid0 : " — جوال " + ph0) + ")"; else return; }   // يُطابَق بالهوية/الجوال
      const sv = m.sign >= 0 ? clean(r[m.sign]) : "";
      const signed = m.sign < 0 ? true : !!sv && !SIG_NO_RX.test(sv);
      const row = { id: "xl" + tag + "|" + x.name + ":" + i, file: x.name, name, nid: nid0, phone: ph0, signed, conf: 1, keep: true, formAuto: m.form >= 0 ? clean(r[m.form]) : "", track: m.track >= 0 ? clean(r[m.track]) : "" };
      row.form = sigAssignForm(row, m.form >= 0 ? "" : c.formName); add.push(row);
    });
    if (!add.length) { state.resultError = "لا أسماء في العمود المختار."; return render(); }
    c.rows = (c.rows || []).concat(add); c.fileKeys.push(key); c.done.push({ name: x.name, key, rows: add.length, at: new Date().toISOString() });
    c.xl = null; c.xlErr = ""; state.resultError = ""; try { sigLearnAuto(); } catch (e) { /* */ }
    sigSaveSoon(); ui.toast("أُضيف " + ui.fmt(add.length) + " اسماً من الملف"); render();
  }
  function sigView() {
    const c = state.sig, ai = App.ai && App.ai.settings ? App.ai.settings() : {};
    const hasKey = App.ai && App.ai.hasKey && App.ai.hasKey();
    const provider = ai.provider === "claude" ? "Claude" : "Gemini";
    const statusOpts = (filterField("status").options || []);
    return `<section class="cc-card" id="cc-sig">
      <header class="cc-card-h"><h3>مطابقة التوقيعات</h3><p>ارفع صور أوراق التوقيع، فيقرأ الذكاء الاصطناعي الأسماء ويحكم أيوجد توقيع، ثم تُقارَن بالمسجلين في المرحلة التي تختارها من «النطاق» لتعرف من لم يوقّع. للقراءة فقط، والمقارنة بطلب منك وحدك.</p></header>
      <div class="cc-card-b">
        ${sigSessionBar()}
        <datalist id="cc-sig-forms">${sigForms().filter((f) => f !== SIG_DEF_FORM).map((f) => `<option value="${esc(f)}">`).join("")}</datalist>
        <label class="cc-field cc-wide"><span>اسم النموذج لهذه الدفعة (اختياري)</span><input type="text" list="cc-sig-forms" data-sig="form" value="${esc(c.formName || "")}" placeholder="اتركه فارغاً ليُستخرج من عنوان كل ورقة"></label>
        <label class="cc-field cc-wide"><span>١. صور الأوراق (JPG أو PNG، أضف دفعة بعد دفعة؛ تُضاف إلى ما قُرئ سابقاً)</span><input type="file" id="cc-sig-files" accept="image/*" multiple></label>
        ${c.files.length ? `<div class="cc-sig-thumbs">${c.files.map((f, i) => `<figure><img src="${f.thumb}" alt="${esc(f.name)}"><figcaption>${esc(f.name)}</figcaption><button type="button" class="cc-link" data-cc="sig-rm" data-i="${i}">إزالة</button></figure>`).join("")}</div>` : ""}
        ${sigXlView()}
        <p class="cc-note">🔒 تُرسَل الصور إلى <b>${provider}</b> بمفتاحك لقراءتها فقط، ولا تُحفظ في تمكين ولا تُرفع إلى أي مكان آخر. وفيها أسماء متدربين.${hasKey ? "" : ' <b class="cc-bad">لا يوجد مفتاح ذكاء اصطناعي: أضفه من صفحة «المراسلات والتقارير» ← إعدادات الذكاء الاصطناعي.</b>'}</p>
        <div class="cc-row"><button type="button" class="btn navy" data-cc="sig-read" ${c.files.length && !c.reading ? "" : "disabled"}>${c.reading ? "جارٍ القراءة…" : "٢. اقرأ الصور"}</button><label class="cc-field" style="min-width:0"><span>السرعة</span><select data-sig="speed"><option value="" ${c.fast ? "" : "selected"}>دقيق (افتراضي)</option><option value="fast" ${c.fast ? "selected" : ""}>سريع (نموذج أخف)</option></select></label><label class="cc-field" style="min-width:0" title="إرسال عدة صور في طلب واحد يوفّر الحصة المجانية اليومية"><span>صور في الطلب</span><select data-sig="batch">${[1, 2, 3, 5].map((n) => `<option value="${n}" ${Number(c.batch) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label><span class="cc-note" id="cc-sig-prog">${esc(c.prog || (c.took ? "آخر قراءة: " + c.took : ""))}</span></div>
        ${c.failed.length ? `<p class="cc-alert warn">تعذّرت قراءة ${ui.fmt(c.failed.length)} صورة: ${c.failed.map((x) => esc(x.name + " (" + x.error + ")")).join("، ")}</p>` : ""}
        ${c.rows ? (c.reg ? `<details class="cc-help cc-sig-rows-fold"><summary><b>الأسماء المقروءة من الأوراق</b> (${ui.fmt((c.rows || []).filter((x) => x.keep !== false).length)}) — لتصحيح اسم أو توقيع</summary>${sigRowsEditor()}</details>` : sigRowsEditor()) : ""}
        <div class="cc-grid"><label class="cc-field"><span>حالة الطالب في المقارنة</span><select data-sig="status"><option value="">كل الحالات</option>${statusOpts.filter((o) => o.v !== "").map((o) => `<option value="${esc(o.v)}" ${String(c.status) === String(o.v) ? "selected" : ""}>${esc(o.t)}</option>`).join("")}</select></label></div>
        <p class="cc-note">٣. اختر <b>المرحلة</b> (والمسار والمجموعة إن شئت) من شريط «النطاق» أعلاه، ثم اضغط «${c.reg ? "حدّث المسجلين من النظام" : "اجلب المسجلين وقارن"}». ${c.reg ? "المسجلون محفوظون فلا حاجة لجلبهم في كل مرة: أضف صوراً جديدة واقرأها فتُحدَّث النتيجة فوراً." : ""}</p>
      </div>
      <footer class="cc-actions"><div class="cc-sum"><b>${ui.fmt(estimateReads("run-sig"))} أمر قراءة</b><span>${esc(scopeSummaryText())}</span></div>
        <div class="cc-act"><button type="button" class="btn navy" data-cc="run-sig" ${state.busy || !(c.rows && c.rows.length) ? "disabled" : ""}>${state.busy ? "جارٍ القراءة…" : c.reg ? "حدّث المسجلين من النظام" : "اجلب المسجلين وقارن"}</button>${c.reg && sigPendingNameSearch().length ? `<button type="button" class="btn secondary" data-cc="sig-namesearch" ${state.busy ? "disabled" : ""} title="قراءة من نظام المركز بالاسم في كل المراحل، لمن لا هوية ولا جوال له ولم يُطابَق">ابحث بالاسم في كل النظام (${ui.fmt(sigPendingNameSearch().length)})</button>` : ""}${c.reg && sigPendingLookups().length ? `<button type="button" class="btn secondary" data-cc="sig-lookup" ${state.busy ? "disabled" : ""} title="قراءة من النظام بالهوية أو الجوال فقط، لمن لم يُطابَق">ابحث في النظام عمّن لم يُطابَق (${ui.fmt(sigPendingLookups().length)})</button>` : ""}</div></footer></section>`;
  }
  const scopeSummaryText = () => { const sc = scopeNow(); return [sc.stages.length ? "المراحل: " + sc.stages.join("، ") : "", sc.tracks.length ? "مسارات: " + trackNamesOf(sc.tracks).join("، ") : "", (state.groups || []).length ? "مجموعات: " + state.groups.join("، ") : ""].filter(Boolean).join(" · ") || "اختر النطاق"; };
  function sigRowsEditor() {
    const c = state.sig, rows = c.rows;
    const signed = rows.filter((r) => r.keep !== false && r.signed === true).length, unsure = rows.filter((r) => r.keep !== false && (r.signed === null || r.conf < 0.6)).length;
    return `<div class="cc-sig-rows"><h4>الأسماء المقروءة <small>${ui.fmt(rows.filter((r) => r.keep !== false).length)} اسماً · ${ui.fmt(signed)} موقّعاً${unsure ? " · " + ui.fmt(unsure) + " تحتاج نظرتك" : ""}</small></h4>
      <p class="cc-note">راجع القراءة قبل المقارنة: صحّح الاسم، وفعّل «وقّع» إن رأيتَ توقيعاً لم يُلتقط، واحذف ما ليس متدرباً. السطور الصفراء قراءتها غير مؤكدة.</p>
      <div class="cc-scroll"><table class="cc-table"><thead><tr><th>الاسم كما قُرئ</th><th>النموذج</th><th>رقم الهوية</th><th>الجوال</th><th>وقّع</th><th>الثقة</th><th>الورقة</th><th></th></tr></thead><tbody>${rows.map((r, i) => r.keep === false ? "" : `<tr class="${r.signed === null || r.conf < 0.6 ? "cc-sig-unsure" : ""}"><td><input type="text" value="${esc(r.name)}" data-sig-name="${i}" aria-label="الاسم"></td><td><input type="text" list="cc-sig-forms" value="${esc(r.form || "")}" placeholder="${esc(SIG_DEF_FORM)}" data-sig-form="${i}" aria-label="النموذج" size="12"></td><td><input type="text" inputmode="numeric" value="${esc(r.nid || "")}" data-sig-nid="${i}" aria-label="رقم الهوية" size="11"></td><td><input type="text" inputmode="numeric" value="${esc(r.phone || "")}" data-sig-phone="${i}" aria-label="الجوال" size="10"></td><td><input type="checkbox" data-sig-signed="${i}" ${r.signed === true ? "checked" : ""} aria-label="وقّع">${r.signed === null ? ' <small>؟</small>' : ""}</td><td>${Math.round(r.conf * 100)}%</td><td><small>${esc(r.file)}</small></td><td><button type="button" class="cc-link" data-cc="sig-del" data-i="${i}">حذف</button></td></tr>`).join("")}</tbody></table></div>
      <div class="cc-row"><button type="button" class="btn secondary small" data-cc="sig-add">+ اسم ناقص</button></div></div>`;
  }
  function sigResultFor(form, idx, multi) {
    const c = state.sig, o = sigCompute(form), K = (k) => k + (multi ? "-" + idx : ""), FM = esc(form);
    if (!o) return "";
    const cnt = (st) => o.items.filter((x) => x.st === st).length;
    const miss = o.items.filter((x) => x.st === "absent" || x.st === "blank"), review = o.items.filter((x) => x.st === "review");
    const tbl = (k, items) => dataTable(k, sigHeads(), items.map(sigRowCells));
    /* الخلاصة البسيطة: أربع قوائم واضحة بأعدادها، قائمة واحدة تُعرض في كل مرة */
    const TABS = [["absent", "لا يظهر اسمهم في الأوراق", o.items.filter((x) => x.st === "absent").length], ["blank", "اسمهم في الورقة بلا توقيع", o.items.filter((x) => x.st === "blank").length], ["signed", "وقّعوا", cnt("signed")], ["orph", "أسماء في الأوراق غير معروفة", o.orphans.length + o.lost.length]];
    c.view = c.view || {}; const vk = String(idx || 0);
    let cur = c.view[vk]; if (!TABS.some((t) => t[0] === cur)) cur = (TABS.find((t) => t[2] > 0) || TABS[0])[0];
    const tabBody = cur === "orph" ? dataTable(K("sv-orph"), ["الاسم المقروء", "الحكم", "الورقة", "نتيجة البحث في النظام"], o.orphans.concat(o.lost).map((f) => [f.name, f.signed === true ? "موقّع" : f.signed === false ? "بلا توقيع" : "غير محسوم", sigShort(f.file), sigLookupText(f)]))
      : tbl(K("sv-" + cur), o.items.filter((x) => x.st === cur));
    /* تدقيق: كل اسم مقروء يجب أن يكون في موضع واحد معروف؛ غير المحسوب (بلا توقيع ولا يطابق أحداً) يُذكر صراحةً */
    const nMatched = o.items.filter((x) => x.found).length, nUnk = o.orphans.length + o.lost.length, nLost = o.found.length - nMatched - o.resolved.length - nUnk;
    const audit = `تدقيق: قُرئ <b>${ui.fmt(o.found.length)}</b> اسماً في الأوراق ← طابق مسجّلين <b>${ui.fmt(nMatched)}</b>، وعُرف بالبحث من خارج القائمة <b>${ui.fmt(o.resolved.length)}</b>، وغير معروف <b>${ui.fmt(nUnk)}</b>${o.lost.length ? ` (منهم <b>${ui.fmt(o.lost.length)}</b> بلا توقيع)` : ""}${nLost > 0 ? `، و<b>${ui.fmt(nLost)}</b> غير محسوب (راجع «الأسماء المقروءة»)` : ""}. ${nUnk ? "بقي أسماء غير معروفة: في زر «أسماء في الأوراق غير معروفة» أعلاه." : "✓ كل الأسماء المقروءة معروفة."}`;
    const summary = `<div class="cc-sigsum"><div class="cc-sigsum-tabs" role="tablist">${TABS.map((t) => `<button type="button" role="tab" aria-selected="${t[0] === cur}" class="cc-sigsum-tab${t[0] === cur ? " on" : ""}${t[0] === "signed" ? " ok" : t[0] === "orph" ? "" : " bad"}" data-cc="sig-view" data-v="${t[0]}" data-idx="${idx || 0}"><b>${ui.fmt(t[2])}</b> ${t[1]}</button>`).join("")}</div>
      ${TABS.find((t) => t[0] === cur)[2] ? tabBody : '<p class="cc-note">لا أحد في هذه القائمة.</p>'}
      ${review.length ? `<p class="cc-note">و<b>${ui.fmt(review.length)}</b> يحتاجون مراجعتك: افتح «التفاصيل والمراجعة» أدناه.</p>` : ""}
      <p class="cc-note cc-sigaudit">${audit}</p></div>`;
    /* ===== العرض المبسّط: ثلاثة جداول فقط ===== */
    const okItems = o.items.filter((x) => x.st === "signed" || x.st === "review");
    const t1 = okItems.map((x) => [x.reg.name, x.reg.id, x.reg.phone, grpCode(x.reg.group) || x.reg.group, x.found ? x.found.name : "", x.how, x.st === "signed" ? "✓ وقّع" : "؟ يحتاج مراجعة"])
      .concat(o.resolved.map((x) => [x.s.name, x.s.id || x.f.nid || "", x.s.phone || x.f.phone || "", x.s.group || "", x.f.name, "من النظام (خارج قائمة المرحلة المختارة)", x.f.signed === true ? "✓ وقّع" : "غير محسوم"]));
    const t2 = miss.map((x) => [x.reg.name, x.reg.id, x.reg.phone, grpCode(x.reg.group) || x.reg.group, x.st === "blank" ? "اسمه في الورقة بلا توقيع" : "لا يظهر اسمه في الأوراق"]);
    const ctx3 = sigSheetCtx(), unkW = o.orphans.concat(o.lost).map((f) => ({ f, w: sigWhere(f, ctx3) })).sort((a, b) => (a.w.track || "ي").localeCompare(b.w.track || "ي", "ar") || (a.w.group || "ي").localeCompare(b.w.group || "ي", "ar", { numeric: true }));
    const unk = unkW.map((x) => x.f), t3 = unkW.map(({ f, w }) => [f.name, f.nid || "", f.phone || ""].concat(sigWhereCells(w), [f.signed === true ? "موقّع" : f.signed === false ? "بلا توقيع" : "غير محسوم", sigShort(f.file), sigLookupText(f)]));
    const box3 = (k, title, badge, bad, heads, rows, empty, top) => `<article class="cc-res cc-sig3"><header class="cc-res-h"><div class="cc-res-t"><h4>${title}</h4><span class="cc-badge${bad && rows.length ? " bad" : ""}">${ui.fmt(rows.length)}</span></div></header>${top || ""}${rows.length ? dataTable(K(k), heads, rows) : `<p class="cc-note">${empty}</p>`}</article>`;
    const simple = `<div class="cc-sig-simple">
      ${box3("s3-found", "١. من وُجدوا في الأوراق", 0, false, ["الاسم", "رقم الهوية", "الجوال", "المجموعة", "الاسم في الورقة", "كيف عُرف", "الحالة"], t1, "لم يُطابَق أحد بعد.")}
      ${box3("s3-miss", "٢. المتبقون الذين لم يوقّعوا", 0, true, ["الاسم", "رقم الهوية", "الجوال", "المجموعة", "السبب"], t2, "✓ كل المسجلين وقّعوا.")}
      ${box3("s3-unk", "٣. أسماء من الأوراق لم تُعرف", 0, true, ["الاسم المقروء", "رقم الهوية", "الجوال", "المسار", "المجموعة", "كيف عُرف مكانه", "التوقيع", "الورقة", "نتيجة البحث في النظام"], t3, "✓ كل الأسماء المقروءة عُرفت.", sigRetrackBar(unk))}
      ${review.length ? `<p class="cc-note">منهم <b>${ui.fmt(review.length)}</b> «يحتاج مراجعة» في الجدول الأول: أكّدهم أو ارفضهم من «التفاصيل والأدوات» أدناه.</p>` : ""}
      ${sigDigitBox(unk)}
      ${sigDupBox(o.dups || [])}
      <div class="cc-stats"><button type="button" class="btn secondary small" data-cc="export-sig">تنزيل Excel</button></div></div>`;
    return `<section class="cc-results"><h3 class="cc-results-title"><span class="cv-step-tag">٣</span> ${multi ? "النموذج: " + FM + " <small>(" + ui.fmt(o.found.length) + " اسماً مقروءاً)</small>" : "نتيجة المطابقة"}</h3>
      ${simple}
      <details class="cc-help cc-sigall"><summary><b>التفاصيل والأدوات</b> — المراجعة والتأكيد، ربط الأسماء غير المعروفة، البحث في النظام، والتدقيق</summary>
      ${summary}
      <details class="cc-help cc-sigall-in"><summary><b>التفاصيل والمراجعة</b> — كل المسجلين، ما يحتاج مراجعتك (${ui.fmt(review.length)})، وربط الأسماء غير المعروفة</summary>
      <details class="cc-help" data-open="sigfollow" ${state.open.sigfollow ? "open" : ""}><summary><b>جدول المتابعة</b> — كل المسجلين (${ui.fmt(o.items.length)}) بحالة توقيع كل منهم؛ يكتمل كلما أضفتَ صوراً</summary>${dataTable(K("sig-all"), sigAllHeads(), o.items.map(sigAllRow))}</details>
      ${miss.length ? `<div class="cc-alert err" role="alert"><span>⚠ <b>${ui.fmt(miss.length)}</b> من ${ui.fmt(o.items.length)} مسجّلاً لم يوقّعوا.</span><button type="button" class="btn secondary small" data-cc="sig-copy" data-form="${FM}">نسخ قائمة غير الموقّعين</button></div>` : '<p class="cc-alert ok">✓ كل المسجلين وقّعوا.</p>'}
      <div class="cc-stats"><span class="cc-stat"><b>${ui.fmt(o.items.length)}</b> مسجّلاً</span><span class="cc-stat"><b>${ui.fmt(cnt("signed"))}</b> وقّعوا</span>${o.resolved.length ? `<span class="cc-stat"><b>${ui.fmt(o.resolved.length)}</b> عُرفوا بالهوية/الجوال (خارج القائمة)</span>` : ""}<span class="cc-stat"><b>${ui.fmt(cnt("absent"))}</b> لا يظهرون في الأوراق</span><span class="cc-stat"><b>${ui.fmt(cnt("blank"))}</b> بلا توقيع</span><span class="cc-stat"><b>${ui.fmt(review.length)}</b> تحتاج مراجعة</span><span class="cc-stat"><b>${ui.fmt(o.orphans.length)}</b> أسماء لا تطابق أحداً</span>
        <button type="button" class="btn secondary small" data-cc="export-sig">تنزيل Excel</button></div>
      ${review.length ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>تحتاج مراجعتك</h4><span class="cc-badge">${ui.fmt(review.length)}</span></div></header><p class="cc-note">تشابه جزئي بين اسم مسجّل واسم مقروء. أكّد أو ارفض.</p>
        <div class="cc-sig-rev">${review.map((x) => `<div class="cc-sig-r"><span><b>${esc(x.reg.name)}</b> ↔ ${x.found ? esc(x.found.name) : "—"} <small>${x.found ? Math.round(x.score * 100) + "%" + (x.found.signed === true ? " · موقّع" : x.found.signed === false ? " · بلا توقيع" : " · توقيع غير محسوم") + (x.how ? " · " + esc(x.how) : "") + (x.found.nid ? " · هوية " + esc(x.found.nid) : "") + (x.found.phone ? " · جوال " + esc(x.found.phone) : "") + (sigLookupText(x.found) ? " · <b>" + esc(sigLookupText(x.found)) + "</b>" : "") : ""}</small></span><span><button type="button" class="btn secondary small" data-cc="sig-ok" data-form="${FM}" data-k="${esc(x.reg.key)}" data-f="${x.found ? esc(x.found.id) : ""}">نعم هو</button> <button type="button" class="btn secondary small" data-cc="sig-no" data-form="${FM}" data-k="${esc(x.reg.key)}" data-f="${x.found ? esc(x.found.id) : ""}">ليس هو</button></span></div>`).join("")}</div></article>` : ""}
      ${miss.length ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>لم يوقّعوا</h4><span class="cc-badge bad">${ui.fmt(miss.length)}</span></div></header>${tbl(K("sig-miss"), miss)}</article>` : ""}
      ${o.resolved.length ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>عُرفوا بالهوية أو الجوال أو الاسم من نظام المركز</h4><span class="cc-badge">${ui.fmt(o.resolved.length)}</span></div></header><p class="cc-note">رقم الهوية أو الجوال المقروء (أو الاسم إن لم يكن له رقم وتشابه تشابهاً قوياً واضحاً) دلّ على طالب في النظام ليس ضمن قائمة المرحلة/الحالة المختارة، فعُرض باسمه في النظام ولو كان اسمه في الورقة مكتوباً خطأً.</p>${dataTable(K("sig-found"), sigFoundHeads(), o.resolved.map(sigFoundRow))}</article>` : ""}
      ${o.orphans.length ? `<article class="cc-res"><header class="cc-res-h"><div class="cc-res-t"><h4>أسماء في الأوراق لا تطابق مسجّلاً في هذه المرحلة</h4><span class="cc-badge">${ui.fmt(o.orphans.length)}</span></div></header><p class="cc-note">قد تكون قراءة خاطئة أو متدرباً من مرحلة أخرى. إن كان أحدها لمسجّل فاختره:</p>
        <div class="cc-sig-rev">${o.orphans.map((f) => `<div class="cc-sig-r"><span><b>${esc(f.name)}</b> <small>${f.signed === true ? "موقّع" : "غير محسوم"} · ${esc(sigShort(f.file))}${sigLookupText(f) ? " · <b>" + esc(sigLookupText(f)) + "</b>" : ""}</small></span><select data-sig-assign="${esc(f.id)}" data-form="${FM}"><option value="">— ليس من المسجلين —</option>${miss.map((x) => `<option value="${esc(x.reg.key)}">${esc(x.reg.name)}</option>`).join("")}</select>${(((state.sig.nameHits || {})[f.id] || {}).list || []).map((x, k) => `<button type="button" class="btn secondary small" data-cc="sig-pick" data-f="${esc(f.id)}" data-k="${k}" title="اعتمد هذا الطالب من النظام">هو: ${esc(x.s.name)}${x.s.stage ? " · " + esc(x.s.stage) : ""}</button>`).join(" ")}</div>`).join("")}</div></article>` : ""}
      <details class="cc-help"><summary>الذين وقّعوا (${ui.fmt(cnt("signed"))})</summary>${cnt("signed") ? tbl(K("sig-ok"), o.items.filter((x) => x.st === "signed")) : '<p class="cc-note">لا أحد.</p>'}</details>
      </details>
      </details>
      <p class="cc-note">القراءة بالذكاء الاصطناعي قد تخطئ في الأسماء المكتوبة بخط اليد أو الصور غير الواضحة، فراجع «تحتاج مراجعتك» قبل أن تعتمد القائمة. لا يُكتب شيء في نظام المركز.</p></section>`;
  }

  /* ===== غير المعروفين: فصلهم حسب المسار ومقارنتهم من جديد بكل طلاب مسارهم في النظام (كل المراحل والحالات) =====
     غالباً هم من مرحلة أو حالة أخرى في المسار نفسه فلا يظهرون في قائمة المرحلة المختارة. أمر قراءة واحد لكل مسار،
     ومن لا مسار له يُقارَن بكل الطلاب. ما يُجزم به يُعرف (lookups)، والقريب غير المؤكَّد يصير مرشحاً بزر «هو: …». قراءة فقط. */
  function sigUnknownAll() {
    const seen = new Set(), out = [];
    sigForms().forEach((fm) => { const o = sigCompute(fm); if (o) o.orphans.concat(o.lost).forEach((f) => { if (!seen.has(f.id)) { seen.add(f.id); out.push(f); } }); });
    return out;
  }
  const trackIdOf = (name) => { if (!name) return ""; const o = trackOpts().find((t) => App.ccUtil.sameTrack(t.t, name) === true); return o ? String(o.v) : ""; };
  function sigRetrackPlan() {
    const groups = new Map();
    sigUnknownAll().forEach((f) => { const k = trackIdOf(sigTrackOf(f)) || "*"; (groups.get(k) || groups.set(k, []).get(k)).push(f); });
    return groups;
  }
  /* «التجميل 5 · الحلاقة 3 · بلا مسار 2» */
  function sigUnknownByTrack(list) {
    const m = new Map();
    list.forEach((f) => { const t = (sigTrackOf(f) || "بلا مسار مكتوب").replace(/^مسار\s*/, ""); m.set(t, (m.get(t) || 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => esc(t) + " <b>" + ui.fmt(n) + "</b>").join(" · ");
  }
  function sigRetrackBar(list) {
    if (!list.length) return "";
    const n = sigRetrackPlan().size;
    return `<div class="cc-sig-retrack"><p class="cc-note">حسب المسار: ${sigUnknownByTrack(list)}</p>
      <div class="cc-row"><button type="button" class="btn navy small" data-cc="sig-findall" ${state.busy ? "disabled" : ""}><span class="material-symbols-outlined btn-ico" aria-hidden="true">person_search</span>ابحث عنهم في النظام بالهوية والجوال والاسم (${ui.fmt(list.length)})</button><span class="cc-note">في الطلاب والمتقدمين والطلبات، ويُعاد البحث عن الجميع في كل ضغطة. قراءة فقط.</span></div>
      <div class="cc-row"><button type="button" class="btn navy small" data-cc="sig-retrack" ${state.busy ? "disabled" : ""}>افصلهم حسب المسار وقارن مرة أخرى (${ui.fmt(n)} ${n === 1 ? "أمر قراءة" : "أوامر قراءة"})</button>
      <span class="cc-note">يجلب كل طلاب مسار كل اسم من النظام (كل المراحل والحالات) ويقارن بالاسم والهوية والجوال وأخطاء القراءة. قراءة فقط.</span></div></div>`;
  }
  async function sigRetrack() {
    const c = state.sig, groups = sigRetrackPlan(); if (!groups.size) return;
    state.busy = true; state.resultError = ""; state.progress = ""; render(); refreshStatus();
    try {
      requireAgent15();
      const keys = [...groups.keys()];
      const res = await runCommands(keys.map((k) => (k === "*" ? { type: "list", label: "كل الطلاب", params: {} } : { type: "list", label: optLabel("track_id", k), params: { track_id: k } })), { noGroup: true });
      c.lookups = c.lookups || {}; c.nameHits = c.nameHits || {};
      let sure = 0, maybe = 0;
      keys.forEach((k, i) => {
        const r = res[i]; if (!r || r.type !== "list" || !Array.isArray(r.rows)) return;
        const pool = r.rows.map((x) => stuFrom(r, x)).filter((x) => x.name), fs = groups.get(k);
        const m = App.ccUtil.matchNames(pool.map((x) => ({ name: x.name, id: x.id, phone: x.phone, track: x.track })), fs.map((f) => ({ name: f.name, id: f.nid, phone: f.phone, track: sigTrackOf(f) })));
        m.pairs.forEach((p) => {
          const f = fs[p.found], st = pool[p.reg];
          if (p.sure) { c.lookups[f.id] = { q: "", list: [st], by: "retrack", score: p.score }; sure++; }
          else { c.nameHits[f.id] = { list: [{ s: st, score: p.score }], at: Date.now() }; maybe++; }
        });
      });
      sigLearnAuto(); sigSaveSoon();
      ui.toast("عُرف " + ui.fmt(sure) + " اسماً بالمقارنة حسب المسار" + (maybe ? "، و" + ui.fmt(maybe) + " مرشحاً للمراجعة" : ""));
    } catch (err) { state.resultError = err.message || String(err); }
    finally { state.busy = false; render(); refreshStatus(); }
  }
  /* عدة نماذج: جدول واحد لكل الطلاب بعمود لكل نموذج (وقّع أم لا)، وجدول واحد يجمع الأسماء غير المعروفة من كل النماذج */
  /* ===== اقتراحات بالأرقام: اسم لم يُعرف يوافق مسجّلاً في ٥ أرقام صحيحة فأكثر من الهوية أو الجوال — والقرار لك =====
     الهوية: أطول جزء متصل مشترك (٥ أرقام متتالية فأكثر، في أي موضع). الجوال: آخر ٧ أرقام فقط
     (البادئة 059/056 مشتركة بين الجميع فتصنع توافقاً كاذباً). «هو نفسه» يربطه بالمسجّل في كل النماذج، و«ليس هو» يُخفي الاقتراح. */
  const SIG_DIG_MIN = 5;
  function digitAgree(a, b) {
    a = String(a || ""); b = String(b || "");
    if (a.length < SIG_DIG_MIN || b.length < SIG_DIG_MIN) return { n: 0, mark: esc(b) };

    let best = 0, at = -1;
    for (let i = 0; i < b.length; i++) for (let j = 0; j < a.length; j++) { let k = 0; while (i + k < b.length && j + k < a.length && b[i + k] === a[j + k]) k++; if (k > best) { best = k; at = i; } }
    const run = new Set(); for (let k = 0; k < best; k++) run.add(at + k);
    const m = run;   // أرقام متتالية فقط (جزء متصل)، لا متفرقة في مواضعها
    return { n: m.size, mark: [...b].map((ch, i) => (m.has(i) ? "<b>" + ch + "</b>" : ch)).join("") };
  }
  const phTail = (p) => phoneNorm(p).slice(-7);
  function sigDigitCands(f) {
    const c = state.sig, blocks = sigBlockGet(), U = App.ccUtil, fid = digits(f.nid), fph = phTail(f.phone);
    if (fid.length < SIG_DIG_MIN && fph.length < SIG_DIG_MIN) return [];
    return (c.reg || []).map((r) => {
      if (blocks[sigAk(f.name) + "|" + r.key]) return null;
      const ia = digitAgree(fid, digits(r.id)), pa = digitAgree(fph, phTail(r.phone));
      if (ia.n < SIG_DIG_MIN && pa.n < SIG_DIG_MIN) return null;
      const rp = phoneNorm(r.phone);
      return { r, ia, pa, phMark: esc(rp.slice(0, Math.max(0, rp.length - 7))) + pa.mark, sc: ia.n + pa.n + 3 * U.nameScore(r.name, f.name) };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 4);
  }
  function sigDigitBox(list) {
    const seen = new Set(), items = [];
    (list || []).forEach((f) => { const k = sigAk(f.name) + "|" + digits(f.nid); if (seen.has(k)) return; seen.add(k); const cands = sigDigitCands(f); if (cands.length) items.push({ f, cands }); });
    if (!items.length) return "";
    const n = (x) => `<small class="cc-dig-n">${ui.fmt(x)} أرقام متتالية</small>`;
    const fms = sigForms(), taken = new Set();
    (fms.length ? fms : [undefined]).forEach((fm) => { const o = sigCompute(fm); if (o) o.items.forEach((x) => { if (x.found) taken.add(x.reg.key); }); });
    return `<article class="cc-res cc-sigdig"><header class="cc-res-h"><div class="cc-res-t"><h4>🔢 اقتراحات بالأرقام — ٥ أرقام متتالية صحيحة فأكثر</h4><span class="cc-badge">${ui.fmt(items.length)}</span></div></header>
      <p class="cc-note">اسمٌ لم يُعرف يوافق مسجّلاً في ٥ أرقام <b>متتالية</b> فأكثر من الهوية أو من آخر ٧ أرقام في الجوال. الأرقام المتطابقة <b>بالخط العريض</b>. قرّر أنت: «هو نفسه» يربطه به (وبنسخه في النماذج الأخرى)، و«ليس هو» يُخفي الاقتراح.</p>
      ${items.map(({ f, cands }) => `<div class="cc-dig-item"><div class="cc-dig-read"><b>${esc(f.name || "(بلا اسم)")}</b><span>الهوية المقروءة: <code dir="ltr">${esc(f.nid || "—")}</code></span><span>الجوال المقروء: <code dir="ltr">${esc(f.phone || "—")}</code></span><small>${esc(sigShort(f.file))}</small></div>
        ${cands.map((x) => `<div class="cc-dig-c"><div class="cc-dig-who"><b>${esc(x.r.name)}</b><small>${esc([grpCode(x.r.group) || x.r.group, pledgeTrackOf(x.r.course)].filter(Boolean).join(" · "))}</small>${taken.has(x.r.key) ? `<small class="cc-dig-taken">مطابَق من ورقة أخرى — إن كان هو فهذه قراءة مكررة له</small>` : ""}</div>
          <span class="cc-dig-num">الهوية <code dir="ltr">${x.ia.mark || "—"}</code> ${x.ia.n >= SIG_DIG_MIN ? n(x.ia.n) : ""}</span><span class="cc-dig-num">الجوال <code dir="ltr">${x.phMark || "—"}</code> ${x.pa.n >= SIG_DIG_MIN ? n(x.pa.n) : ""}</span>
          <span class="cc-dig-act"><button type="button" class="btn navy small" data-cc="sig-dig-ok" data-f="${esc(f.id)}" data-k="${esc(x.r.key)}">✓ هو نفسه</button><button type="button" class="btn secondary small" data-cc="sig-dig-no" data-f="${esc(f.id)}" data-k="${esc(x.r.key)}">✕ ليس هو</button></span></div>`).join("")}</div>`).join("")}</article>`;
  }
  function sigDigitDecide(fid, regKey, yes) {
    const c = state.sig, f = (c.rows || []).find((r) => r.id === fid), rg = (c.reg || []).find((r) => r.key === regKey);
    if (!f || !rg) return;
    const k = sigAk(f.name) + "|" + digits(f.nid), same = (c.rows || []).filter((r) => r.keep !== false && sigAk(r.name) + "|" + digits(r.nid) === k);
    if (yes) {
      c.manual = c.manual || {}; c.dupOf = c.dupOf || {};
      const single = sigForms().length <= 1; let linked = 0, dup = 0;
      same.forEach((r) => {
        // المسجّل مطابَق في هذا النموذج من ورقة أخرى: هذه قراءة مكررة له، فلا تُنزع مطابقته الأولى (كان النقر يبدّل صفاً بصف فيبدو أنه لم يفعل شيئاً)
        const o = sigComputeRaw(single ? undefined : sigFormOf(r)), it = o && o.items.find((x) => x.reg.key === regKey);
        if (it && it.found && it.found.id !== r.id && it.found.signed !== false) { c.dupOf[r.id] = regKey; dup++; }
        else { c.manual[sigFormOf(r) + "|" + regKey] = r.id; if (single) c.manual["|" + regKey] = r.id; linked++; }
      });
      sigLearnAdd(f.name, rg);
      ui.toast(linked ? "رُبط «" + f.name + "» بـ«" + rg.name + "»" + (dup ? " (وفي " + dup + " نموذج كان مطابَقاً من ورقة أخرى: سُجّلت قراءة مكررة)" : "") : "«" + rg.name + "» مطابَق من ورقة أخرى: سُجّلت هذه قراءة مكررة له");
    } else { sigLearnBlock(f.name, rg); ui.toast("لن يُقترح هذا المسجّل لهذا الاسم مرة أخرى"); }
    sigSaveSoon(); render();
  }
  /* القراءات المكررة لطلاب عُرفوا: مطويّة تحت غير المعروفين، ليُرى أن الاسم لم يضع بل قُرئ مرتين */
  function sigDupBox(list) {
    const seen = new Set(), rows = [];
    list.forEach((d) => { const k = d.f.id; if (seen.has(k)) return; seen.add(k); rows.push([d.f.name, d.f.nid || "", d.f.phone || "", d.reg.name, d.reg.id || "", sigShort(d.f.file)]); });
    if (!rows.length) return "";
    return `<details class="cc-help cc-sigdups"><summary><b>قراءات مكررة لطلاب عُرفوا (${ui.fmt(rows.length)})</b> — الورقة نفسها مرفوعة مرتين أو الاسم في ورقتين؛ لا تُحسب «غير معروفة»</summary>${dataTable("sig-dups", ["الاسم المقروء", "الهوية المقروءة", "الجوال المقروء", "هو نفسه", "هويته في النظام", "الورقة"], rows)}</details>`;
  }
  function sigMultiSimple(forms) {
    const m = sigMatrix(); if (!m) return "";
    const heads = ["الاسم", "رقم الهوية", "الجوال", "المجموعة", ...forms, "الحالة"];
    const rows = m.rows.map((x) => [x.reg.name, x.reg.id, x.reg.phone, grpCode(x.reg.group) || x.reg.group, ...x.sts.map((st) => SIG_CELL[st]),
      x.miss.length ? "✗ ينقصه: " + x.miss.join("، ") : x.rev.length ? "؟ مراجعة: " + x.rev.join("، ") : "✓ وقّع " + (forms.length === 2 ? "النموذجين" : "كل النماذج")]);
    const full = m.rows.filter((x) => !x.miss.length && !x.rev.length).length, lack = m.rows.filter((x) => x.miss.length).length;
    // غير المعروفين من كل النماذج في جدول واحد: الاسم نفسه في عدة نماذج صفّ واحد بعمود «النماذج»
    const unk = new Map();
    forms.forEach((f) => {
      const o = sigCompute(f); if (!o) return;
      o.orphans.concat(o.lost).forEach((x) => {
        const k = App.ccUtil.arKey(x.name) + "|" + digits(x.nid);
        const e = unk.get(k) || unk.set(k, { f: x, forms: [], signed: [] }).get(k);
        if (!e.forms.includes(f)) e.forms.push(f);
        e.signed.push(x.signed === true ? "موقّع" : x.signed === false ? "بلا توقيع" : "غير محسوم");
      });
    });
    const ctxU = sigSheetCtx();
    const uVals0 = [...unk.values()].map((e) => Object.assign(e, { w: sigWhere(e.f, ctxU) }));
    const uVals = uVals0.sort((a, b) => (a.w.track || "ي").localeCompare(b.w.track || "ي", "ar") || (a.w.group || "ي").localeCompare(b.w.group || "ي", "ar", { numeric: true }) || a.f.name.localeCompare(b.f.name, "ar"));
    const uRows = uVals.map((e) => [e.f.name, e.f.nid || "", e.f.phone || ""].concat(sigWhereCells(e.w), [e.forms.join("، "), [...new Set(e.signed)].join("، "), sigShort(e.f.file), sigLookupText(e.f)]));
    const box = (k, title, bad, hs, rs, empty, stats) => `<article class="cc-res cc-sig3"><header class="cc-res-h"><div class="cc-res-t"><h4>${title}</h4><span class="cc-badge${bad && rs.length ? " bad" : ""}">${ui.fmt(rs.length)}</span></div></header>${stats || ""}${rs.length ? dataTable(k, hs, rs) : `<p class="cc-note">${empty}</p>`}</article>`;
    return `<section class="cc-results"><h3 class="cc-results-title"><span class="cv-step-tag">٣</span> نتيجة المطابقة <small>(${ui.fmt(forms.length)} نماذج: ${forms.map(esc).join("، ")})</small></h3>
      <div class="cc-sig-simple">
      ${box("sm-all", "١. كل الطلاب في النماذج", false, heads, rows, "لا مسجلين.", `<div class="cc-stats"><span class="cc-stat ok"><b>${ui.fmt(full)}</b> وقّع ${forms.length === 2 ? "النموذجين" : "كل النماذج"}</span><span class="cc-stat bad"><b>${ui.fmt(lack)}</b> ينقصه نموذج أو أكثر</span>${m.rows.length - full - lack ? `<span class="cc-stat"><b>${ui.fmt(m.rows.length - full - lack)}</b> يحتاج مراجعة</span>` : ""}</div>`)}
      ${box("sm-unk", "٢. أسماء من الأوراق لم تُعرف (كل النماذج)", true, ["الاسم المقروء", "رقم الهوية", "الجوال", "المسار", "المجموعة", "كيف عُرف مكانه", "النماذج", "التوقيع", "الورقة", "نتيجة البحث في النظام"], uRows, "✓ كل الأسماء المقروءة عُرفت.", sigRetrackBar(uVals.map((e) => e.f)))}
      ${sigDigitBox(uVals.map((e) => e.f))}
      ${sigDupBox(forms.flatMap((fm) => ((sigCompute(fm) || {}).dups || [])))}
      <div class="cc-stats"><button type="button" class="btn secondary small" data-cc="export-sig">تنزيل Excel</button></div></div></section>`;
  }
  function sigResult() {
    const forms = sigForms(), multi = forms.length > 1;
    const extra = sigMatrixBlock() + (!multi && state.sig.reg && state.sig.rows ? `<section class="cc-results">${sigWaBlock()}</section>` : "");
    if (multi) return sigMultiSimple(forms) + (extra ? `<details class="cc-help cc-sig-tools"><summary><b>أدوات إضافية</b> — ما ينقص كل طالب بتفصيله، ورسالة واتساب بالنواقص</summary>${extra}</details>` : "")
      + `<details class="cc-help cc-sig-perform"><summary><b>تفاصيل كل نموذج على حدة</b> — المراجعة والتأكيد وربط الأسماء لكل نموذج</summary>${forms.map((f, i) => sigResultFor(f, i, true)).join("")}</details>`;
    return (extra ? `<details class="cc-help cc-sig-tools"><summary><b>أدوات إضافية</b> — ما ينقص كل طالب في كل النماذج، ورسالة واتساب بالنواقص</summary>${extra}</details>` : "") + (multi ? `<section class="cc-results"><p class="cc-alert ok">في الصور ${ui.fmt(forms.length)} نماذج: ${forms.map((f) => "<b>" + esc(f) + "</b>").join("، ")}. لكل نموذج مقارنته وتقريره أدناه، ويضمّها ملف Excel في ورقات منفصلة.</p></section>` : "") + forms.map((f, i) => sigResultFor(f, i, multi)).join("");
  }

  return { sigCommands, sigRegistered, sigLoad, sigSaveNow, sigSaveSoon, sigClear, sigFileKey, sigPendingLookups, sigSheetCtx, sigWhere, 
    sigLookupText, sigLearnGet, sigLearnAdd, sigLearnBlock, sigLearnClear, sigLearnAuto, sigForms, sigRenameForm, sigMemoSet, 
    sigCompute, sigUnsignedRows, sigSheets, QUOTA_HELP, sigReadImages, sigDigitQueries, sigCandScore, runSigNameSearch, runSigFindAll, 
    runSigLookup, runSign, sigTrackOf, sigXlTrackCol, sigXlFormCol, sigXlAdd, sigView, scopeSummaryText, sigUnknownAll, sigRetrackPlan, 
    sigRetrack, digitAgree, sigDigitCands, sigDigitDecide, sigResult };
  };
})(window.App = window.App || {});
