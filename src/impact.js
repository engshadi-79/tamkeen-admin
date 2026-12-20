/* التقييم وقياس الأثر: لكل مسار في كل مرحلة متوسط التقييم القبلي والبعدي (من 5) ونسبة الإجابات الإيجابية ورضا المتدربين.
   من الأرقام تُحسب نسبة التحسن ومعامل الكسب المعياري (Hake) ومستوى الأثر بشرائح استبانة القياس المعتمدة، وتُقارن المراحل.
   الصفحة متوسطات وأعداد فقط: لا ردود فردية ولا أسماء متدربين. الأرقام تُدخل من تقرير نظام الاستبانات ولا يُجلب شيء تلقائياً. */
(function (App) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const num = (v) => { const n = Math.round(Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""))); return isFinite(n) && n > 0 ? n : 0; };
  /* متوسط على مقياس 1–5 بكسر عشري، ويقبل الفاصلة العربية والإنجليزية؛ خارج المدى يُعدّ فارغاً */
  const dec = (v) => { const n = Number(String(v == null ? "" : v).replace(/[٫,]/g, ".").replace(/[^\d.]/g, "")); return isFinite(n) && n >= 1 && n <= 5 ? Math.round(n * 100) / 100 : 0; };
  const pc = (v) => { const n = Number(String(v == null ? "" : v).replace(/[٫,]/g, ".").replace(/[^\d.]/g, "")); return isFinite(n) && n > 0 && n <= 100 ? Math.round(n * 10) / 10 : 0; };
  const f2 = (n) => (Math.round(n * 100) / 100).toFixed(2);
  const STAGES = ["المرحلة الأولى", "المرحلة الثانية", "المرحلة الثالثة"];
  const TRACKS = ["الحلاقة الرجالية", "التجميل النسائي (كوافير)", "التطريز والخياطة", "صناعة الاكسسوارات والأشغال اليدوية", "التصميم الجرافيكي", "التسويق الرقمي", "المساعد الافتراضي وإدارة الأعمال عن بعد", "الترجمة والعمل الحر الرقمي"];
  const PALETTE = [["#4338ca", "#6d28d9"], ["#be185d", "#9d174d"], ["#115e59", "#065f46"], ["#9a3412", "#7c2d12"], ["#075985", "#1e40af"], ["#0f766e", "#115e59"], ["#a16207", "#854d0e"], ["#7e22ce", "#6b21a8"]];
  /* شرائح مستوى الأثر من استبانة القياس القبلي والبعدي */
  const LEVELS = [[10, "محدود", "#b91c1c"], [26, "مقبول", "#a16207"], [51, "جيد", "#075985"], [76, "مرتفع", "#166534"], [Infinity, "مرتفع جداً", "#14532d"]];
  const levelOf = (p) => (p == null ? null : LEVELS.find((l) => p < l[0]));
  let stage = "", editing = "";

  const rows = () => { const s = App.store.get(); s.impactRows = Array.isArray(s.impactRows) ? s.impactRows : []; return s.impactRows; };
  const save = () => App.store.save();
  const uid = () => "im" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const stages = () => [...new Set(STAGES.concat(rows().map((x) => x.stage)).filter(Boolean))];
  const curStage = () => stage || (App.trackStats && App.trackStats.stage ? App.trackStats.stage() : "") || (rows().slice(-1)[0] || {}).stage || STAGES[STAGES.length - 1];
  const mine = (st) => rows().filter((x) => x.stage === (st || curStage()));
  /* حسابات سجل واحد */
  const improve = (x) => (x.pre && x.post ? Math.round(((x.post - x.pre) / x.pre) * 100) : null);
  const gain = (x) => (x.pre && x.post && x.pre < 5 ? Math.round(((x.post - x.pre) / (5 - x.pre)) * 100) / 100 : null);
  const wavg = (l, k, w) => { const t = l.filter((x) => x[k] && num(x[w])); const n = t.reduce((a, x) => a + num(x[w]), 0); return n ? t.reduce((a, x) => a + x[k] * num(x[w]), 0) / n : 0; };

  function summary(st) {
    const l = mine(st), sum = (f) => l.reduce((a, x) => a + f(x), 0);
    const pre = wavg(l, "pre", "nPre"), post = wavg(l, "post", "nPost"), sat = wavg(l, "sat", "nSat"), pPre = wavg(l, "posPre", "nPre"), pPost = wavg(l, "posPost", "nPost");
    const ok = l.filter((x) => improve(x) != null), best = ok.slice().sort((a, b) => improve(b) - improve(a))[0] || null, low = l.filter((x) => x.post).sort((a, b) => a.post - b.post)[0] || null;
    const imp = pre && post ? Math.round(((post - pre) / pre) * 100) : null;
    return { tracks: l.length, nPre: sum((x) => num(x.nPre)), nPost: sum((x) => num(x.nPost)), nSat: sum((x) => num(x.nSat)), target: sum((x) => num(x.target)), pre, post, sat, pPre, pPost, imp,
      gain: pre && post && pre < 5 ? Math.round(((post - pre) / (5 - pre)) * 100) / 100 : null, level: levelOf(imp), best, low, below: l.filter((x) => x.post && x.post < 4).length, weakSat: l.filter((x) => x.sat && x.sat < 4).length };
  }
  /* لـ«ما يحتاجه اليوم»: مسارات المرحلة المعروضة التي بعديها تحت حد الكفاءة (4) أو رضاها تحت 4 */
  function alerts() {
    const out = [];
    mine().forEach((x) => {
      if (x.post && x.post < 4) out.push({ tone: "warn", title: "أثر ضعيف — " + x.track, sub: "المتوسط البعدي " + f2(x.post) + " دون حدّ الكفاءة 4.0 (" + x.stage + ")" });
      if (x.sat && x.sat < 4) out.push({ tone: "warn", title: "رضا منخفض — " + x.track, sub: "متوسط الرضا " + f2(x.sat) + " من 5 (" + x.stage + ")" });
    });
    return out;
  }

  function tiles() {
    const s = summary(), T = App.trackStats; if (!T) return "";
    const st = curStage(), lv = s.level, prevs = stages().filter((z) => z !== st && mine(z).length), pv = prevs.length ? summary(prevs[prevs.length - 1]) : null;
    return T.section("imp-stats", "قياس الأثر — " + st, "متوسطات من 5 مرجّحة بعدد المجيبين · غيّر المرحلة من القائمة تحت المربعات", [
      T.tile({ title: "نسبة التحسن", a: "#4338ca", b: "#6d28d9", n: s.imp == null ? "—" : (s.imp >= 0 ? "+" : "") + s.imp + "%", unit: s.pre ? f2(s.pre) + " ← " + f2(s.post) : "أدخل المتوسطات", pct: s.imp == null ? null : Math.min(100, Math.max(0, s.imp)), last: ["مستوى الأثر", lv ? lv[1] : "—"] }),
      T.tile({ title: "معامل الكسب (Hake)", a: "#115e59", b: "#065f46", n: s.gain == null ? "—" : f2(s.gain), unit: "من 1.00", pct: s.gain == null ? null : s.gain * 100, last: ["أقصى تحسن ممكن", s.pre ? f2(5 - s.pre) : "—"] }),
      T.tile({ title: "الاستجابات الإيجابية", a: "#075985", b: "#1e40af", n: s.pPost ? Math.round(s.pPost) + "%" : "—", unit: "بعد التدريب (4 و5)", pct: s.pPost || null, boxes: [["قبل", s.pPre ? Math.round(s.pPre) + "%" : "—"], ["بعد", s.pPost ? Math.round(s.pPost) + "%" : "—"]] }),
      T.tile({ title: "رضا المتدربين", a: "#166534", b: "#14532d", n: s.sat ? f2(s.sat) : "—", unit: "من 5", pct: s.sat ? (s.sat / 5) * 100 : null, boxes: [["مجيبون", s.nSat], ["مسارات تحت 4", s.weakSat]], last: ["النسبة", s.sat ? Math.round((s.sat / 5) * 100) + "%" : "—"] }),
      T.tile({ title: "عدد المجيبين", a: "#9a3412", b: "#7c2d12", n: s.nPost, unit: "في التقييم البعدي", pct: s.target ? (s.nPost / s.target) * 100 : null, boxes: [["قبلي", s.nPre], ["مستهدفون", s.target || "—"]], last: ["نسبة الاستجابة", s.target ? Math.round((s.nPost / s.target) * 100) + "%" : "—"] }),
      T.tile({ title: "الأعلى أثراً", a: s.below ? "#b91c1c" : "#be185d", b: s.below ? "#991b1b" : "#9d174d", n: s.best ? "+" + improve(s.best) + "%" : "—", unit: s.best ? s.best.track : "لا مسار بعد", pct: null, boxes: [["بعدي تحت 4", s.below], ["مقارنة بالسابقة", pv && s.imp != null && pv.imp != null ? (s.imp - pv.imp >= 0 ? "+" : "") + (s.imp - pv.imp) + " نقطة" : "—"]], last: ["الأدنى بعدياً", s.low ? s.low.track + " " + f2(s.low.post) : "—"] }),
    ], "المسارات المسجَّلة <b>" + s.tracks + "</b>");
  }
  function trackTiles() {
    const T = App.trackStats, l = mine(); if (!T || !l.length) return "";
    return T.section("imp-tracks", "المسارات — " + curStage(), "الشريط: نسبة التحسن", l.map((x, i) => { const p = improve(x), lv = levelOf(p); return T.tile({
      title: x.track, a: PALETTE[i % PALETTE.length][0], b: PALETTE[i % PALETTE.length][1], n: p == null ? "—" : (p >= 0 ? "+" : "") + p + "%", unit: x.pre && x.post ? f2(x.pre) + " ← " + f2(x.post) : "ينقص القبلي أو البعدي", pct: p == null ? null : Math.min(100, Math.max(0, p)),
      boxes: [["معامل الكسب", gain(x) == null ? "—" : f2(gain(x))], ["الرضا", x.sat ? f2(x.sat) : "—"], ["إيجابي قبل/بعد", (x.posPre ? Math.round(x.posPre) : "—") + " / " + (x.posPost ? Math.round(x.posPost) : "—")], ["مجيبون", num(x.nPost)]],
      last: ["مستوى الأثر", lv ? lv[1] : "—"], btn: '<button type="button" class="ts-open" data-im="edit" data-id="' + esc(x.id) + '">عدّل أرقام المسار</button>' }); }), "");
  }

  const field = (label, html, wide) => '<label class="field' + (wide ? " sf-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const inp = (id, v, ph, list, mode) => '<input type="text" inputmode="' + (mode || "decimal") + '" id="' + id + '" value="' + esc(v || v === 0 ? v : "") + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + (list ? ' list="' + list + '"' : "") + ">";
  const names = () => [...new Set(TRACKS.concat(rows().map((x) => x.track)).filter(Boolean))];

  function stageBar() {
    return '<div class="sf-bar"><label class="field"><span>المرحلة المعروضة</span><select id="im-stage">' + stages().map((s) => "<option" + (s === curStage() ? " selected" : "") + ">" + esc(s) + "</option>").join("") + "</select></label>"
      + '<input type="text" id="im-newstage" placeholder="مرحلة أخرى (اكتب اسمها)"><button type="button" class="btn secondary small" data-im="newstage">اعرضها</button>'
      + '<button type="button" class="btn secondary small" data-im="fill">عبّئ المستهدفين</button><button type="button" class="btn secondary small" data-im="xlsx">⤓ Excel</button></div>';
  }
  function form() {
    const x = rows().find((y) => y.id === editing) || {};
    return '<div class="card" id="im-form"><h3>' + (editing ? "تعديل أرقام مسار" : "أرقام مسار") + " — " + esc(curStage()) + '</h3><div class="sf-form">'
      + field("المسار", inp("im-track", x.track, "", "im-names", "text") + '<datalist id="im-names">' + names().map((t) => '<option value="' + esc(t) + '">').join("") + "</datalist>", true)
      + field("متوسط التقييم القبلي (من 5)", inp("im-pre", x.pre, "مثل 2.43")) + field("متوسط التقييم البعدي (من 5)", inp("im-post", x.post, "مثل 4.46"))
      + field("إيجابي قبلي % (4 و5)", inp("im-posPre", x.posPre, "مثل 22")) + field("إيجابي بعدي % (4 و5)", inp("im-posPost", x.posPost, "مثل 90"))
      + field("متوسط رضا المتدربين (من 5)", inp("im-sat", x.sat, "مثل 4.50")) + field("المستهدفون بالتقييم", inp("im-target", x.target || "", "", "", "numeric"))
      + field("مجيبون قبلي", inp("im-nPre", x.nPre || "", "", "", "numeric")) + field("مجيبون بعدي", inp("im-nPost", x.nPost || "", "", "", "numeric")) + field("مجيبون على الرضا", inp("im-nSat", x.nSat || "", "", "", "numeric"))
      + field("أضعف بند بعدي", inp("im-weak", x.weak, "مثل: بدء مشروع صغير 4.2"), true) + field("أضعف بند رضا", inp("im-weakSat", x.weakSat, "مثل: توفر المعدات 4.0"), true)
      + field("ملاحظات", '<textarea id="im-notes" rows="2">' + esc(x.notes) + "</textarea>", true) + "</div>"
      + '<div class="btn-row"><button type="button" class="btn" data-im="save">حفظ</button>' + (editing ? '<button type="button" class="btn secondary" data-im="cancel">إلغاء</button>' : "") + '</div>'
      + '<p class="cc-note">المتوسطات تُنسخ من تقرير نظام الاستبانات (المتوسط العام لبنود المسار). اكتب مسارًا موجودًا في هذه المرحلة وعبّئ ما تغيّر فقط. نسبة التحسن = (البعدي − القبلي) ÷ القبلي، ومعامل الكسب = التحسن ÷ (5 − القبلي).</p></div>';
  }
  function table() {
    const l = mine(), s = summary();
    const lvCell = (p) => { const v = levelOf(p); return v ? '<b style="color:' + v[2] + '">' + v[1] + "</b>" : "—"; };
    return '<div class="card"><h3>أرقام المسارات</h3>' + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="im-list"><thead><tr><th>المسار</th><th>قبلي</th><th>بعدي</th><th>التحسن</th><th>الكسب</th><th>المستوى</th><th>إيجابي قبل/بعد %</th><th>الرضا</th><th>مجيبون ق/ب/ر</th><th></th></tr></thead><tbody>'
      + l.map((x) => { const p = improve(x); return "<tr><td><b>" + esc(x.track) + "</b>" + (x.weak ? "<br><small>أضعف بند: " + esc(x.weak) + "</small>" : "") + (x.weakSat ? "<br><small>أضعف رضا: " + esc(x.weakSat) + "</small>" : "") + (x.notes ? "<br><small>" + esc(x.notes) + "</small>" : "") + "</td><td>" + (x.pre ? f2(x.pre) : "—") + '</td><td class="' + (x.post && x.post < 4 ? "sf-warn" : "") + '">' + (x.post ? f2(x.post) : "—") + "</td><td>" + (p == null ? "—" : (p >= 0 ? "+" : "") + p + "%") + "</td><td>" + (gain(x) == null ? "—" : f2(gain(x))) + "</td><td>" + lvCell(p) + "</td><td>" + (x.posPre || "—") + " / " + (x.posPost || "—") + '</td><td class="' + (x.sat && x.sat < 4 ? "sf-warn" : "") + '">' + (x.sat ? f2(x.sat) : "—") + "</td><td>" + num(x.nPre) + " / " + num(x.nPost) + " / " + num(x.nSat)
        + '</td><td class="lc-act"><button type="button" class="btn secondary small" data-im="edit" data-id="' + esc(x.id) + '">تعديل</button><button type="button" class="btn secondary small" data-im="del" data-id="' + esc(x.id) + '">حذف</button></td></tr>'; }).join("")
      + '<tr class="ac-total"><td><b>المشروع (مرجّح)</b></td><td>' + (s.pre ? f2(s.pre) : "—") + "</td><td>" + (s.post ? f2(s.post) : "—") + "</td><td>" + (s.imp == null ? "—" : (s.imp >= 0 ? "+" : "") + s.imp + "%") + "</td><td>" + (s.gain == null ? "—" : f2(s.gain)) + "</td><td>" + lvCell(s.imp) + "</td><td>" + (s.pPre ? Math.round(s.pPre) : "—") + " / " + (s.pPost ? Math.round(s.pPost) : "—") + "</td><td>" + (s.sat ? f2(s.sat) : "—") + "</td><td>" + s.nPre + " / " + s.nPost + " / " + s.nSat + "</td><td></td></tr>"
      + "</tbody></table></div>" : "<p>لا أرقام لهذه المرحلة بعد. أدخل أول مسار من النموذج أدناه.</p>") + "</div>";
  }
  /* مقارنة المراحل: المتوسطات الإجمالية لكل مرحلة لها أرقام */
  function compare() {
    const l = stages().filter((z) => mine(z).length); if (l.length < 2) return "";
    return '<div class="card"><h3>مقارنة المراحل</h3><div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="im-cmp"><thead><tr><th>المرحلة</th><th>المسارات</th><th>قبلي</th><th>بعدي</th><th>التحسن</th><th>الكسب</th><th>الرضا</th><th>المجيبون (بعدي)</th></tr></thead><tbody>'
      + l.map((z) => { const s = summary(z); return "<tr><td><b>" + esc(z) + "</b></td><td>" + s.tracks + "</td><td>" + (s.pre ? f2(s.pre) : "—") + "</td><td>" + (s.post ? f2(s.post) : "—") + "</td><td>" + (s.imp == null ? "—" : (s.imp >= 0 ? "+" : "") + s.imp + "%") + "</td><td>" + (s.gain == null ? "—" : f2(s.gain)) + "</td><td>" + (s.sat ? f2(s.sat) : "—") + "</td><td>" + s.nPost + "</td></tr>"; }).join("")
      + "</tbody></table></div></div>";
  }
  function scale() {
    return '<div class="card"><details><summary><b>شرائح مستوى الأثر المعتمدة</b></summary><ul class="cc-note">' + [["أقل من 10%", "محدود: التدريب لم يحدث فجوة تطويرية كافية"], ["10% – 25%", "مقبول: اكتساب أساسيات وحاجة لتطوير مستمر"], ["26% – 50%", "جيد: نقلة نوعية واضحة في القدرات والتمكين"], ["51% – 75%", "مرتفع: نجاح قوي ومؤشر على كفاءة التدريب والمدرب"], ["أكثر من 75%", "مرتفع جداً: تحول جذري لمتدربين كانوا يفتقرون للمهارة"]].map((r) => "<li><b>" + r[0] + "</b> — " + r[1] + "</li>").join("") + "</ul></details></div>";
  }

  function render() {
    const box = $("im-body"); if (!box) return;
    box.innerHTML = tiles() + stageBar() + trackTiles() + table() + compare() + form() + scale();
  }

  const val = (id) => (($(id) || {}).value || "").trim();
  function saveRow() {
    const track = val("im-track"); if (!track) return App.ui.toast("اكتب اسم المسار");
    const old0 = rows().find((x) => (editing ? x.id === editing : x.stage === curStage() && x.track === track)) || null, keep = !!old0 && !editing;
    const d = (id, k, fn) => (keep && val(id) === "" ? old0[k] || 0 : fn(val(id))), t = (id, k) => (keep && val(id) === "" ? old0[k] || "" : val(id));
    const bad = ["im-pre", "im-post", "im-sat"].filter((id) => val(id) && !dec(val(id)));
    if (bad.length) return App.ui.toast("المتوسط يجب أن يكون بين 1 و5");
    if (["im-posPre", "im-posPost"].some((id) => val(id) && !pc(val(id)))) return App.ui.toast("النسبة الإيجابية بين 1 و100");
    const rec = { stage: curStage(), track, pre: d("im-pre", "pre", dec), post: d("im-post", "post", dec), posPre: d("im-posPre", "posPre", pc), posPost: d("im-posPost", "posPost", pc), sat: d("im-sat", "sat", dec),
      target: d("im-target", "target", num), nPre: d("im-nPre", "nPre", num), nPost: d("im-nPost", "nPost", num), nSat: d("im-nSat", "nSat", num), weak: t("im-weak", "weak"), weakSat: t("im-weakSat", "weakSat"), notes: t("im-notes", "notes"), at: Date.now() };
    const l = rows(), i = l.findIndex((x) => x.id === editing || (!editing && x.stage === rec.stage && x.track === rec.track));
    if (i >= 0) l[i] = Object.assign({}, l[i], rec); else l.push(Object.assign({ id: uid() }, rec));
    editing = ""; save(); App.ui.toast("حُفظت أرقام المسار"); render();
  }
  /* المستهدفون بالتقييم: الذين أتمّوا في «الشهادات»، وإلا المقبولون في «القبول»؛ للخانات الفارغة فقط */
  function fillTargets() {
    const same = (mod) => (x) => (mod ? mod.rows().find((y) => y.stage === x.stage && y.track === x.track) : null); let n = 0;
    mine().forEach((x) => { if (num(x.target)) return; const g = same(App.graduates)(x), a = same(App.admissions)(x), v = num(g && g.completed) || num(a && a.accepted); if (v) { x.target = v; n++; } });
    if (n) save(); App.ui.toast(n ? "عُبّئ المستهدفون في " + n + " مسار" : "لا شيء لتعبئته (أضف أرقام المسار هنا أولاً، وأعداده في الشهادات أو القبول)"); render();
  }
  async function xlsx() {
    if (!window.ExcelJS) return App.ui.toast("مكتبة Excel غير محمّلة");
    const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet("قياس الأثر", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.addRow(["المرحلة", "المسار", "قبلي", "بعدي", "نسبة التحسن %", "معامل الكسب", "مستوى الأثر", "إيجابي قبلي %", "إيجابي بعدي %", "رضا المتدربين", "المستهدفون", "مجيبون قبلي", "مجيبون بعدي", "مجيبون رضا", "أضعف بند بعدي", "أضعف بند رضا", "ملاحظات"]);
    rows().forEach((x) => { const p = improve(x), lv = levelOf(p); ws.addRow([x.stage, x.track, x.pre || "", x.post || "", p == null ? "" : p, gain(x) == null ? "" : gain(x), lv ? lv[1] : "", x.posPre || "", x.posPost || "", x.sat || "", num(x.target), num(x.nPre), num(x.nPost), num(x.nSat), x.weak, x.weakSat, x.notes]); });
    ws.getRow(1).font = { bold: true }; ws.columns.forEach((c, i) => { c.width = i === 1 || i >= 14 ? 30 : 14; });
    App.ui.download("التقييم وقياس الأثر - " + today() + ".xlsx", new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-im]"); if (!b) return;
    const a = b.dataset.im, id = b.dataset.id;
    if (a === "save") saveRow();
    else if (a === "cancel") { editing = ""; render(); }
    else if (a === "edit") { editing = id; render(); const f = $("im-form"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); }
    else if (a === "del") { const x = rows().find((y) => y.id === id); if (x && window.confirm("حذف أرقام «" + x.track + "» من " + x.stage + "؟")) { App.store.get().impactRows = rows().filter((y) => y.id !== id); save(); render(); } }
    else if (a === "newstage") { const v = val("im-newstage"); if (v) { stage = v; render(); } }
    else if (a === "fill") fillTargets();
    else if (a === "xlsx") xlsx();
  });
  document.addEventListener("change", (e) => { if (e.target.id === "im-stage") { stage = e.target.value; editing = ""; render(); } });

  App.impact = { render, summary, alerts, rows, improve, gain, levelOf, _stage: (s) => { stage = s; } };
})(window.App = window.App || {});
