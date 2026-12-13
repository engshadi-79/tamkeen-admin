/* فحص أرقام التقارير الإدارية قبل التصدير (ينبّه ولا يغيّر شيئاً)، وقراءة تقرير Word المصحَّح لحفظه معتمداً. يستعمله adm-reports.js. */
(function () {
  const App = window.App = window.App || {};
  const WNS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const LAT = (v) => String(v == null ? "" : v).replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x));
  const num = (v) => { const s = LAT(v).replace(/[%٪,\s]/g, ""); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null; };
  const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").replace(/[:：]\s*$/, "").trim();

  /* فترة الشهري: «الشهر / السنة» مع تاريخ الإعداد، وفترة التحليل الإحصائي ونصّه مع الشهر */
  function periodCheck(d, out) {
    const h = d.head || {}, mm = LAT(h.month || "").match(/(\d{1,2})\s*\/\s*(\d{4})/); if (!mm) return;
    const key = mm[2] + "-" + mm[1].padStart(2, "0"), label = +mm[1] + "/" + mm[2], pm = LAT(h.prep || "").match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (pm) {
      const pk = pm[1] + "-" + pm[2].padStart(2, "0");
      if (key > pk) out.push("الفترة: «الشهر / السنة» " + label + " بعد تاريخ الإعداد " + pm[0]);
      else if (key === pk && +pm[3] < 20) out.push("الفترة: «الشهر / السنة» " + label + " وتاريخ الإعداد " + pm[0] + " والشهر لم ينتهِ؛ أليس المقصود الشهر السابق؟");
    }
    const st = d.stat; if (!st) return;
    if ([st.from, st.to].some((x) => x && String(x).slice(0, 7) !== key)) out.push("الفترة: التحليل الإحصائي من " + (st.from || "؟") + " إلى " + (st.to || "؟") + "، والتقرير لشهر " + label);
    const said = String((st.txt || {}).intro1 || "").match(/\d{2}-\d{2}-\d{4}/g) || [];
    const wrong = said.find((x) => x.slice(6) + "-" + x.slice(3, 5) !== key);
    if (wrong) out.push("الفترة: نص التحليل الإحصائي يذكر " + wrong + "، والتقرير لشهر " + label);
  }
  /* حضور أقل من الحدّ (من «البيانات الثابتة»): غالباً لم يكتمل تسجيله في نظام المركز وقت الجلب */
  function lowCheck(d, out) {
    const p = ((d.tables || {}).t2 || [])[0] || [], a = num(p[1]), b = num(p[2]);
    const core = App.admReports && App.admReports._core, min = +((core && core.HDR().attMin) || 70);
    if (a && b != null && String(p[2]).trim() !== "" && (b / a) * 100 < min) out.push("تنبيه: الحضور " + b + " من " + a + " (" + Math.round((b / a) * 100) + "%) أقل من " + min + "%؛ تأكد أن التسجيل اكتمل في نظام المركز");
  }

  /* فحص محتوى الأسبوعيين: تنبيه فقط */
  function contentCheck(t, d, out) {
    const core = App.admReports && App.admReports._core, ar = t.id === "AR-F02", cut = (v) => "«" + norm(v).slice(0, 45) + "»";
    const rows = (((d.tables || {})[ar ? "t1" : "t2"]) || []).filter((r) => norm(r[1]));
    const [who, when] = ar ? [2, 3] : [3, 4], tb = ar ? "المتابعة" : "مستهدفات الأسبوع القادم";
    const blank = rows.filter((r) => !norm(r[who]) || !norm(r[when]));
    if (blank.length) out.push(tb + ": " + blank.length + " بند بلا مسؤول أو موعد، أولها " + cut(blank[0][1]));
    if (core && core.sameTopic) rows.forEach((r, i) => { const o = rows.slice(0, i).find((x) => core.sameTopic(x[1], r[1])); if (o) out.push(tb + ": قد يكونان بنداً واحداً: " + cut(o[1]) + " و" + cut(r[1])); });
    if (ar) rows.filter((r) => /^(منجز|تمت|مكتمل)/.test(norm(r[4])) && /^متابعة (ال)?[إا]نجاز/.test(norm(r[5]))).forEach((r) => out.push("المتابعة: " + cut(r[1]) + " منجز وإجراؤه التالي «متابعة الإنجاز»"));
    const text = Object.values(d.fields || {}).concat(rows.map((r) => r[1])).join("\n"), day = text.match(/(ليوم|يوم) (الأحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الخميس)|هذا اليوم|(^|\s)(أمس|غداً)(\s|$)/m);
    if (day) out.push("عبارة يوم واحد في تقرير أسبوعي: «" + day[0].trim() + "»");
    const wk = LAT((d.head || {}).week || "").match(/\d{4}-\d{2}-\d{2}/);
    if (ar && wk && core && core.prevPriorities) core.prevPriorities(wk[0]).forEach((p) => {
      const m = rows.find((r) => core.sameTopic(p, r[1]));
      if (!m) out.push("من أولويات الأسبوع السابق ولم يرد في المتابعة: " + cut(p));
      else if (!/^(منجز|تمت|مكتمل)/.test(norm(m[4]))) out.push("من أولويات الأسبوع السابق ولم يُنجز: " + cut(p));
    });
  }

  /* ===== الفحص ===== */
  function check(t, d) {
    const out = [], T = (id) => ((d.tables || {})[id] || []);
    if (/-F03$/.test(t.id)) periodCheck(d, out);
    if (/-F02$/.test(t.id)) contentCheck(t, d, out);
    if (t.id === "PR-F01") lowCheck(d, out);
    if (t.id === "PR-F01") {
      let tg = 0, dn = 0, tracks = 0, whole = true;
      T("t1").forEach((r, i) => {
        const a = num(r[3]), b = num(r[4]), note = LAT(r[5]), at = "الصف " + (i + 1) + " «" + String(r[1] || "").slice(0, 45) + "»";
        if (/^تدريب مسار/.test(String(r[1] || ""))) { tracks++; if (a == null || b == null) whole = false; else { tg += a; dn += b; } }
        if (a == null || b == null) return;
        const gap = a - b;
        /* «المتبقي: 15 من 256 مسجَّلاً»: يُحسب المتبقي من المسجّلين لا من المستهدف حين يُذكر عددهم */
        let m = note.match(/المتبقي\s*[:：]?\s*(\d+)(?:\s*من\s*(\d+)\s*مسج)?/);
        if (m) { const base = m[2] ? +m[2] : a; if (+m[1] !== base - b) out.push(at + ": المتبقي المكتوب " + m[1] + "، و" + (m[2] ? "المسجَّلون" : "المستهدف") + " − المنجز = " + base + " − " + b + " = " + (base - b)); }
        m = note.match(/الغياب\s*[:：]\s*(\d+)(?:\D*?بعذر\s*[:：]?\s*(\d+))?/);
        if (m && +m[1] + +(m[2] || 0) !== gap) out.push(at + ": الغياب " + m[1] + (m[2] ? " وبعذر " + m[2] : "") + "، والمستهدف − المنجز = " + gap);
        m = note.match(/نقص(?:\s+عدد)?\s+(\d+)/);
        if (m && +m[1] !== gap) out.push(at + ": النقص المكتوب " + m[1] + "، والمستهدف − المنجز = " + gap);
      });
      if (tracks && whole) {
        const p = T("t2")[0] || [], a = num(p[1]), b = num(p[2]);
        if (a != null && a !== tg && !d.rosterTargets) out.push("المستفيدون: العدد المستهدف " + a + "، ومجموع مستهدف المسارات " + tg);
        if (b != null && b !== dn) out.push("المستفيدون: العدد الفعلي " + b + "، ومجموع المنجز في المسارات " + dn);
        const m = LAT(Object.values(d.fields || {}).join("\n")).match(/(\d+)\s*من\s*(\d+)\s*\(\s*غياب\s*(\d+)(?:\s*[،,]\s*بعذر\s*(\d+))?/);
        if (m) {
          // مستهدف المسارات من كشف الطلبة (المسجّلون) قد يختلف عن مستهدف المشروع، وسطر الإنجاز يُحسب على مستهدف المشروع
          const tt = d.rosterTargets && a != null ? a : tg, gapAll = d.rosterTargets ? Math.max(0, tt - dn) : tt - dn;
          if (+m[1] !== dn) out.push("أبرز الإنجازات: الحاضرون " + m[1] + "، ومجموع المنجز في المسارات " + dn);
          if (+m[2] !== tt) out.push("أبرز الإنجازات: المستهدف " + m[2] + "، و" + (d.rosterTargets ? "مستهدف المستفيدين " : "مجموع مستهدف المسارات ") + tt);
          if (+m[3] + +(m[4] || 0) !== gapAll) out.push("أبرز الإنجازات: الغياب " + m[3] + (m[4] ? " وبعذر " + m[4] : "") + "، والمستهدف − الحاضرين = " + gapAll);
        }
      }
    }
    if (t.id === "AR-F01") {
      const r = T("t2")[0] || [], all = num(r[0]), pr = num(r[1]);
      if (all != null && pr != null) { const sum = pr + (num(r[2]) || 0) + (num(r[3]) || 0); if (sum !== all) out.push("الدوام: الحضور والغياب والإجازات = " + sum + "، وإجمالي العاملين " + all); }
    }
    t.sec.forEach((s) => {
      if (!s.tbl || !s.tbl.pct) return;
      const [pi, ai, bi] = s.tbl.pct;
      T(s.tbl.id).forEach((r, i) => {
        const p = num(r[pi]), a = num(r[ai]), b = num(r[bi]);
        if (p != null && a != null && b) { const real = Math.round((a / b) * 100); if (Math.abs(real - p) > 1) out.push(s.t + " — الصف " + (i + 1) + ": النسبة المكتوبة " + p + "%، والمحسوبة " + real + "%"); }
      });
    });
    if (t.stat && d.stat && App.admStat) {
      const c = App.admStat.calc(d.stat);
      if (c.T) [["health", "الوضع الصحي"], ["marital", "الحالة الاجتماعية"], ["income", "مستوى الدخل"], ["region", "المنطقة"]].forEach(([k, lb]) => { if (c[k].total && c[k].total !== c.T) out.push("التقرير الإحصائي: مجموع «" + lb + "» " + c[k].total + "، وإجمالي الحاضرين " + c.T); });
    }
    return out;
  }

  /* ===== قراءة ملف Word ===== */
  const kids = (n, tag) => [...n.childNodes].filter((c) => c.namespaceURI === WNS && c.localName === tag);
  const all = (n, tag) => [...n.getElementsByTagNameNS(WNS, tag)];
  const pText = (p) => all(p, "*").map((x) => (x.localName === "t" ? x.textContent : x.localName === "br" ? "\n" : x.localName === "tab" && x.parentNode.localName === "r" ? " " : "")).join("");
  const cellText = (c) => all(c, "p").map(pText).join("\n").split("\n").map((x) => x.trim()).filter(Boolean).join("\n");

  /* يرجع { id, head, tables, fields, stat } من ملف أحد النماذج، أو يرمي سبباً مفهوماً */
  async function parseDocx(buf, TPLS) {
    if (!window.JSZip) throw new Error("مكتبة الضغط غير محمّلة");
    let xml;
    try { xml = new DOMParser().parseFromString(await (await window.JSZip.loadAsync(buf)).file("word/document.xml").async("string"), "application/xml"); }
    catch (e) { throw new Error("ليس ملف Word صالحاً (‎.docx)"); }
    const text = all(xml, "p").map(pText).join("\n");
    const code = (text.match(/KSACH-(?:AR|PR)-F\d+/) || [])[0];
    const tbls = all(xml, "tbl").map((tb) => kids(tb, "tr").map((tr) => kids(tr, "tc").map(cellText))).filter((x) => x.length);
    const score = (t) => t.sec.filter((s) => (s.tbl ? tbls.some((r) => r[0].map(norm).join("|") === s.tbl.heads.map(norm).join("|")) : tbls.some((r) => r.some((x) => s.f.some((lb) => norm(x[0]) === norm(lb)))))).length;
    const t = TPLS.filter((x) => x.code === code).sort((a, b) => score(b) - score(a))[0];
    if (!t || !score(t)) throw new Error("لم أتعرّف على النموذج: يجب أن يكون في الملف رمزه (مثل KSACH-AR-F01) وجداوله");
    const out = { id: t.id, head: {}, tables: {}, fields: {}, stat: null };
    const headKey = new Map(t.head.map(([lb, k]) => [norm(lb), k]));
    const STAT = { "المسار التدريبي|ذكور|إناث|الإجمالي": "tr", "الوضع الصحي|العدد|النسبة": "health", "الحالة الاجتماعية|العدد|النسبة": "marital", "مستوى الدخل|العدد|النسبة": "income", "المنطقة|العدد|النسبة": "region" };
    tbls.forEach((rows) => {
      const h = rows[0].map(norm).join("|");
      if (t.stat && STAT[h]) {
        const k = STAT[h], body = rows.slice(1).filter((r) => r[0] && norm(r[0]) !== "الإجمالي");
        (out.stat = out.stat || {})[k] = body.map((r) => (k === "tr" ? [r[0], r[1] || "", r[2] || ""] : [r[0], r[1] || ""]));
        return;
      }
      const sec = t.sec.find((s) => s.tbl && s.tbl.heads.map(norm).join("|") === h);
      if (sec) {
        const w = sec.tbl.heads.length, fit = (r) => r.concat(Array(w).fill("")).slice(0, w);
        out.tables[sec.tbl.id] = sec.tbl.fixed
          ? sec.tbl.fixed.map((fx) => { const r = rows.slice(1).find((x) => norm(x[0]) === norm(fx)); return r ? [fx].concat(fit(r).slice(1)) : fit([fx]); })
          : rows.slice(1).map(fit).map((r) => (sec.tbl.num ? [""].concat(r.slice(1)) : r)).filter((r) => r.some((c) => c));
        return;
      }
      rows.forEach((r) => r.forEach((c, i) => {
        const lb = norm(c), nx = r[i + 1];
        if (nx === undefined) return;
        if (headKey.has(lb)) out.head[headKey.get(lb)] = nx;
        t.sec.forEach((s, si) => (s.f || []).forEach((f) => { if (norm(f) === lb) out.fields[si + ":" + f] = nx === "—" ? "" : nx; }));
      }));
    });
    return out;
  }

  /* الفروق بين المحفوظ والملف، أسطراً مقروءة */
  function diff(t, a, b) {
    const out = [], flat = (v) => String(v == null ? "" : v).replace(/[\s•\-–.]+/g, " ").trim(), cut = (v) => (flat(v) ? flat(v).slice(0, 40) : "فارغ");
    t.sec.forEach((s, si) => {
      if (s.tbl) {
        const x = ((a.tables || {})[s.tbl.id] || []).filter((r) => r.some((c) => flat(c))), y = (b.tables || {})[s.tbl.id];
        if (!y) return;
        const key = s.tbl.num ? 1 : 0, used = new Set();
        y.forEach((r, i) => {
          let k = x.findIndex((o, j) => !used.has(j) && flat(o[key]) === flat(r[key]));
          if (k < 0 && s.tbl.heads.length && y.length === x.length) k = used.has(i) ? -1 : i;
          if (k < 0) { out.push(s.t + ": صف جديد «" + cut(r[key]) + "»"); return; }
          used.add(k);
          s.tbl.heads.forEach((h, ci) => { if (!(s.tbl.num && ci === 0) && flat(x[k][ci]) !== flat(r[ci])) out.push(s.t + " — صف " + (i + 1) + "، " + h + ": " + cut(x[k][ci]) + " ← " + cut(r[ci])); });
        });
        x.forEach((o, j) => { if (!used.has(j)) out.push(s.t + ": صف محذوف «" + cut(o[key]) + "»"); });
      }
      (s.f || []).forEach((lb) => { const k = si + ":" + lb; if (b.fields && k in b.fields && flat((a.fields || {})[k]) !== flat(b.fields[k])) out.push("تغيّر نص «" + lb + "»"); });
    });
    return out;
  }

  App.admCheck = { check, parseDocx, diff };
})();
