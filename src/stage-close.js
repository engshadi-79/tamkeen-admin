/* إقفال المرحلة: قائمة تحقق تُحسب من بيانات الموقع، وبنود يؤكدها المنسق بيده، ثم حزمة واحدة بملفات المرحلة. */
(function (App) {
  "use strict";
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const store = () => App.store.get();
  const safe = (fn, or) => { try { return fn(); } catch (e) { console.warn("stage-close", e); return or; } };
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const MANUAL = [["cert", "طُبعت شهادات الخريجين وراجعتُ الأسماء"], ["bags", "سُلّمت الحقائب ووُقّعت التعهدات"], ["lists", "جُهّزت كشوف حفلة التخرج (المذيع والكراسي والدعوات)"], ["keys", "سُلّمت القاعات والأدوات وأُعيدت العهد"], ["photos", "حُفظت صور المرحلة في أرشيفها"]];
  let pick = "", busy = false;
  const plans = () => (store().stagePlans || []).filter((p) => p.start || p.file);
  const cur = () => plans().find((p) => p.id === pick) || plans().slice().sort((a, b) => String(b.start).localeCompare(String(a.start)))[0] || null;
  const rec = (p) => { const s = store(); s.stageClose = s.stageClose && typeof s.stageClose === "object" ? s.stageClose : {}; return (s.stageClose[p.id] = s.stageClose[p.id] || { manual: {} }); };
  function span(p) { const days = safe(() => App.plans.model(p).days, []) || []; return { from: days[0] || p.start || "", to: days[days.length - 1] || p.start || "" }; }
  const reports = (sp) => { const A = App.admReports._core.ARCH(); return Object.keys(A).map((k) => A[k]).filter((e) => e && e.d && e.date >= sp.from && e.date <= sp.to); };

  function checks(p, now) {
    const sp = span(p), today = now || iso(new Date()), out = [], C = App.coord;
    const add = (label, ok, why, href) => out.push({ label, ok, why: why || "", href: href || "" });   // ok = null: لا بيانات للحكم
    safe(() => { const a = App.planTrack.activities(p, App.plans.model(p), today), left = a.filter((x) => x.state !== "done"); add("أنشطة الخطة", !left.length, left.length ? left.length + " من " + a.length + " لم تُؤكَّد: " + left.slice(0, 4).map((x) => x.name).join("، ") + (left.length > 4 ? "…" : "") : "", "#plans"); });
    safe(() => { const l = reports(sp), bad = l.filter((e) => !App.admReports._core.isApproved(e.d)); add("اعتماد التقارير المحفوظة", l.length ? !bad.length : null, l.length ? (bad.length ? bad.length + " من " + l.length + " غير معتمد" : "") : "لا تقارير في فترة المرحلة", "#admreports"); });
    safe(() => { const l = (App.admReports.lateList(today) || []).filter((x) => !x.from || (x.from >= sp.from && x.from <= sp.to)); add("لا تقارير متأخرة", !l.length, l.length ? l.length + ": " + l.slice(0, 3).map((x) => x.text).join("، ") + (l.length > 3 ? "…" : "") : "", "#admreports"); });
    safe(() => {
      const c = App.dashboard.centre(), d = c.dates || {};
      add("تعهدات المتدربين", d.pledge ? !c.stats.noPledge : null, d.pledge ? (c.stats.noPledge ? c.stats.noPledge + " بلا تعهد" : "") + " (قراءة " + dmy(d.pledge) + ")" : "لم تُقرأ من نظام المركز", "#center");
      add("استبيانات المتدربين", d.survey ? !c.stats.noSurvey : null, d.survey ? (c.stats.noSurvey ? c.stats.noSurvey + " لم يعبّئوا" : "") + " (قراءة " + dmy(d.survey) + ")" : "لم تُقرأ من نظام المركز", "#center");
    });
    safe(() => { const s = App.roster.signStats(""); if (!s) return add("تعهدا التصوير والإخلاء", null, "لا عمودين لهما في كشف المستفيدين", "#roster"); add("تعهدا التصوير والإخلاء", s.n > 0 && s.both === s.n, s.both === s.n ? "" : (s.n - s.both) + " من " + s.n + " لم يكتمل توقيعهم (" + (s.stage || "الكل") + ")", "#roster"); });
    safe(() => { const r = App.centerCmd.attRisk(); add("متابعة المتغيّبين", r ? !r.list.some(C.needsCall) : null, r ? (r.list.filter(C.needsCall).length || "") && r.list.filter(C.needsCall).length + " لم تتابعهم" : "لا قراءة حضور محفوظة", "#coord"); });
    safe(() => { const l = C.followUps(today).filter((x) => x.kind === "task"); add("المهام المفتوحة", !l.length, l.length ? l.length + " مهمة" : "", "#tasks"); });
    safe(() => { const l = (store().coordIssues || []).filter((x) => x.status !== "solved"); add("المشكلات المفتوحة", !l.length, l.length ? l.length + " مشكلة" : "", "#coord"); });
    safe(() => { const inv = App.inventory.alerts(); add("جرد المسارات", !inv.bad.length, inv.bad.length ? inv.bad.length + " صنفاً ناقصاً أو معطلاً" : "", "#inventory"); });
    safe(() => { const a = App.backupBox.age(); add("نسخة احتياطية حديثة", a != null && a < 7, a == null ? "لم تُنزَّل من هذا الجهاز" : a >= 7 ? "مضى عليها " + a + " يوماً" : "", ""); });
    return out;
  }
  const manualDone = (p) => MANUAL.filter(([k]) => rec(p).manual[k]).length;
  function blocks(p) {
    const sp = span(p), l = checks(p), m = rec(p).manual;
    return [{ kind: "title", text: "قائمة إقفال " + (p.stage || "المرحلة") }, { kind: "para", text: "فترة المرحلة: من " + dmy(sp.from) + " إلى " + dmy(sp.to) + " — أُعدّت في " + dmy(iso(new Date())) },
      { kind: "table", headers: ["م", "البند", "الحالة", "التفصيل"], rows: l.map((x) => [x.label, x.ok == null ? "لا بيانات" : x.ok ? "مكتمل" : "ناقص", x.why.trim() || "—"]).concat(MANUAL.map(([k, t]) => [t, m[k] ? "مكتمل" : "لم يُؤكَّد", m[k] ? "أُكّد في " + dmy(m[k]) : "—"])).map((r, i) => [String(i + 1)].concat(r)), sizePt: 14 }];
  }
  function html() {
    const p = cur();
    if (!p) return '<div class="card"><p>لا خطة مرحلة محفوظة. أنشئ خطة المرحلة أولاً من صفحة «الخطط».</p><a class="btn secondary small" href="#plans">الخطط</a></div>';
    const sp = span(p), l = checks(p), m = rec(p).manual, done = l.filter((x) => x.ok).length + manualDone(p), all = l.length + MANUAL.length;
    const T = App.trackStats, man = MANUAL.map(([k, t]) => ({ label: t, ok: !!m[k] })), all2 = l.concat(man), grp = (f) => all2.filter(f).map((x) => x.label);
    const G = [["مكتمل", "#166534", "#14532d", grp((x) => x.ok)], ["ناقص", "#b91c1c", "#991b1b", grp((x) => x.ok === false)], ["بلا بيانات للحكم", "#475569", "#334155", grp((x) => x.ok == null)]];
    const tiles = T ? T.section("close-stats", "حال الإقفال", (p.stage || "المرحلة") + " · " + dmy(sp.from) + " – " + dmy(sp.to), G.map(([t, a, b, list]) => T.tile({ title: t, a, b, n: list.length, unit: "من " + all + " بنداً", pct: (list.length / all) * 100, list })), "اكتمل <b>" + done + "</b> من " + all + " (" + Math.round((done / all) * 100) + "%)") : "";
    return tiles + '<div class="card cd-day" id="sc-card"><div class="cd-head"><h3>إقفال المرحلة</h3><b>' + done + " من " + all + '</b></div><label class="field"><span>المرحلة</span><select id="sc-plan">' + plans().map((x) => '<option value="' + esc(x.id) + '"' + (x === p ? " selected" : "") + ">" + esc(x.stage || x.start) + "</option>").join("") + '</select></label><p class="cc-note">من ' + dmy(sp.from) + " إلى " + dmy(sp.to) + '</p><div class="cd-bar"><i style="width:' + Math.round((done / all) * 100) + '%"></i></div><ul>'
      + l.map((x) => '<li class="' + (x.ok ? "ok" : "no") + '"><span class="cd-mark">' + (x.ok == null ? "؟" : x.ok ? "✓" : "○") + "</span><span><b>" + esc(x.label) + "</b>" + (x.why.trim() ? "<small>" + esc(x.why) + "</small>" : "") + "</span>" + (!x.ok && x.href ? '<a class="btn secondary small" href="' + x.href + '">افتح</a>' : "") + "</li>").join("")
      + MANUAL.map(([k, t]) => '<li class="' + (m[k] ? "ok" : "no") + '"><label class="cd-chk"><input type="checkbox" data-sc-m="' + k + '"' + (m[k] ? " checked" : "") + "><b>" + t + "</b></label></li>").join("") + "</ul>"
      + '<div class="btn-row"><button type="button" class="btn" data-sc="zip"' + (busy ? " disabled" : "") + '>📦 نزّل حزمة المرحلة</button><button type="button" class="btn secondary" data-sc="word">قائمة الإقفال Word</button>' + (App.admPlus ? '<button type="button" class="btn secondary" data-px="final" data-id="' + esc(p.id) + '">📘 التقرير الختامي</button>' : "") + '</div><p class="cc-note" id="sc-say">الحزمة: كل التقارير الإدارية المحفوظة في فترة المرحلة (Word) مرتبة بمجلدات، والتقرير الختامي، وتقرير المنسق، وقائمة الإقفال. كشوف الحفلة تُنزَّل من «كشوف حفلة التخرج».</p></div>';
  }
  async function bundle() {
    const p = cur(); if (!p || busy) return;
    if (!window.JSZip) return App.ui.toast("مكتبة الضغط غير محمّلة");
    const sp = span(p), l = reports(sp).sort((a, b) => a.date.localeCompare(b.date)), draft = l.filter((e) => !App.admReports._core.isApproved(e.d)).length;
    if (draft && !window.confirm("في الحزمة " + draft + " تقريراً غير معتمد. تنزيلها كما هي؟")) return;
    const say = (t) => { const x = document.getElementById("sc-say"); if (x) x.textContent = t; };
    busy = true;
    try {
      const z = new window.JSZip(), used = {}, failed = [];
      const DIR = { F01: "يومية", F02: "أسبوعية", F03: "شهرية" };
      for (let i = 0; i < l.length; i++) {
        say("يجهّز التقرير " + (i + 1) + " من " + l.length + "…");
        try {
          const f = await App.admReports._core.fileOf(l[i]), dir = "التقارير/" + (DIR[l[i].id.slice(3, 6)] || "أخرى") + "/";
          const n = dir + f.name; used[n] = (used[n] || 0) + 1;
          z.file(n + (used[n] > 1 ? " (" + used[n] + ")" : "") + ".docx", await f.blob.arrayBuffer());
        } catch (e) { failed.push(l[i].id + " " + l[i].date); }
      }
      say("يجهّز تقرير المنسق وقائمة الإقفال…");
      const to = sp.to < iso(new Date()) ? sp.to : iso(new Date());
      z.file("تقرير المنسق للمرحلة.docx", await App.coord.report(sp.from, to, ""));
      if (App.admPlus) try { z.file("التقرير الختامي للمرحلة.docx", await App.admPlus.finalWord(p)); } catch (e) { console.error(e); failed.push("التقرير الختامي"); }
      const K = App.plans.kit, [h, per, tb] = blocks(p);
      z.file("قائمة الإقفال.docx", await K.file(K.para(h.text, { center: true, bold: true, size: 36 }) + K.para(per.text) + K.table([tb.headers].concat(tb.rows), [600, 3600, 1400, 4000]) + (failed.length ? K.para("تقارير تعذّر تجهيزها: " + failed.join("، "), { bold: true }) : "")));
      App.ui.download("حزمة " + String(p.stage || "المرحلة").replace(/[\\/:*?"<>|]+/g, "-") + ".zip", await z.generateAsync({ type: "blob", compression: "DEFLATE" }));
      say("نُزّلت الحزمة: " + (l.length - failed.length) + " تقريراً" + (failed.length ? "، وتعذّر " + failed.length + ": " + failed.join("، ") : "") + ".");
    } catch (e) { say("تعذّر تجهيز الحزمة: " + (e.message || e)); }
    finally { busy = false; const b = document.querySelector('[data-sc="zip"]'); if (b) b.disabled = false; }
  }
  document.addEventListener("click", (e) => {
    /* data-sc يستعمله أيضاً شريط نطاق «أوامر المركز» (tracks/stages): لا يخصّنا منه إلا زرّا الحزمة والقائمة */
    const b = e.target.closest && e.target.closest('[data-sc="zip"],[data-sc="word"]'); if (!b) return;
    if (b.dataset.sc === "zip") { b.disabled = true; bundle().finally(() => { b.disabled = false; }); }
    else App.docRender.exportWord(blocks(cur()), "قائمة إقفال " + (cur().stage || "المرحلة"));
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "sc-plan") { pick = e.target.value; App.coord.render(); }
    else if (e.target.dataset && e.target.dataset.scM) { const m = rec(cur()).manual; if (e.target.checked) m[e.target.dataset.scM] = iso(new Date()); else delete m[e.target.dataset.scM]; App.store.save(); App.coord.render(); }
  });
  App.stageClose = { html, checks, span, reports, blocks, bundle, _cur: cur };
})(window.App = window.App || {});
