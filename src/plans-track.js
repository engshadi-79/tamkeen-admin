/* متابعة تنفيذ خطة المرحلة: حالة كل نشاط ومسؤوله، النسخة المعتمدة، سجل التعديلات، وتقرير «المخطط مقابل الفعلي».
   كل ذلك يُحفظ داخل الخطة نفسها (p.track و p.base و p.log) فيتزامن معها. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = s.split("-"); return +d + "/" + +m + "/" + y; };
  const who = () => ((App.cloud && App.cloud.user && App.cloud.user()) || {}).name || "";
  const roster = () => (App.staffAtt ? App.staffAtt.roster() : []);
  const STATES = { done: "تم", late: "متأخر", run: "جارٍ", wait: "لم يبدأ", check: "انتهى موعده — أكّد" };
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  /* ===== الحالة ===== */
  const span = (m, row) => { const days = m.days.filter((d) => row.on.has(d)); return days.length ? [days[0], days[days.length - 1]] : ["", ""]; };
  const info = (p, name) => (p.track || {})[name] || {};
  function stateOf(p, m, row, now) {
    const t = info(p, row.name), [from, to] = span(m, row), day = now || today();
    if (t.s === "done" || t.s === "late") return t.s;
    if (!from || day < from) return "wait";
    return day <= to ? "run" : "check";
  }
  const activities = (p, m, now) => m.rows.map((r) => {
    const [from, to] = span(m, r), t = info(p, r.name);
    return { name: r.name, cat: r.cat, from, to, state: stateOf(p, m, r, now), owner: t.owner || "", note: t.note || "" };
  });
  function setInfo(p, name, key, value) {
    const t = (p.track = p.track || {}), x = (t[name] = t[name] || {});
    x[key] = value; x.at = new Date().toISOString();
    if (key === "s") log(p, "حالة «" + name + "»: " + (value ? STATES[value] : "تلقائية"));
    if (key === "owner") log(p, "مسؤول «" + name + "»: " + (value || "بلا"));
  }
  /* يظهر في المخطط بجانب اسم النشاط */
  const markOf = (p, m, row) => { const s = stateOf(p, m, row); return s === "done" ? "✔ " : s === "late" ? "⚠ " : ""; };

  /* ===== سجل التعديلات ===== */
  function log(p, what) {
    const list = (p.log = p.log || []), last = list[list.length - 1], now = new Date();
    /* التلوين المتتابع للنشاط نفسه سطر واحد */
    if (last && last.what === what && last.who === who() && now - new Date(last.at) < 5 * 60000) last.at = now.toISOString();
    else list.push({ at: now.toISOString(), who: who(), what });
    if (list.length > 200) list.splice(0, list.length - 200);
  }
  const expand = (r) => { const s = new Set(); (r || []).forEach(([a, b]) => { for (let i = a; i <= b; i++) s.add(i); }); return s; };
  /* يصف الفرق بين نسختين من مخطط الخطة بجمل مفهومة */
  function describe(a, b) {
    if (!a || !b) return ["تعديل المخطط"];
    const out = [];
    b.groups.forEach((g, i) => {
      const old = (a.groups[i] || {}).d || [], added = g.d.filter((x) => !old.includes(x)), gone = old.filter((x) => !g.d.includes(x));
      const days = (l) => l.slice(0, 3).map((x) => dmy(addDays(b.from, x))).join("، ") + (l.length > 3 ? " …" : "");
      if (added.length || gone.length) out.push("أيام المجموعة " + (i ? "الثانية" : "الأولى") + ":" + (gone.length ? " حُذف " + days(gone) : "") + (added.length ? " أُضيف " + days(added) : ""));
    });
    if (a.flip !== b.flip) out.push("تاريخ قلب الشفت: " + (b.flip >= 0 ? dmy(addDays(b.from, b.flip)) : "بلا"));
    const before = new Map(a.rows.map((r) => [r.n, r]));
    b.rows.forEach((r) => {
      const o = before.get(r.n);
      if (!o) out.push("أُضيف أو سُمّي نشاط «" + r.n + "»");
      else if ([...expand(o.r)].join() !== [...expand(r.r)].join()) out.push("مواعيد «" + r.n + "»");
    });
    a.rows.forEach((r) => { if (!b.rows.some((x) => x.n === r.n)) out.push("حُذف أو سُمّي نشاط «" + r.n + "»"); });
    if (a.n !== b.n && !out.length) out.push("طول المخطط");
    return out;
  }

  /* ===== النسخة المعتمدة ===== */
  function snapshot(p, m) {
    p.base = { at: new Date().toISOString(), who: who(), flip: m.flip, rows: Object.fromEntries(m.rows.map((r) => [r.name, span(m, r)])), groups: m.groups.map((g) => g.dates.slice()) };
    log(p, "اعتماد نسخة الخطة");
  }
  function diffBase(p, m) {
    const b = p.base, out = [];
    if (!b) return out;
    m.rows.forEach((r) => {
      const [from, to] = span(m, r), old = b.rows[r.name];
      if (!old) out.push("نشاط أُضيف بعد الاعتماد: " + r.name);
      else if (old[0] !== from || old[1] !== to) out.push(r.name + ": كان " + dmy(old[0]) + " – " + dmy(old[1]) + " وصار " + dmy(from) + " – " + dmy(to));
    });
    Object.keys(b.rows).forEach((n) => { if (!m.rows.some((r) => r.name === n)) out.push("نشاط حُذف بعد الاعتماد: " + n); });
    m.groups.forEach((g, i) => {
      const old = b.groups[i] || [], moved = g.dates.filter((d) => !old.includes(d)).length;
      if (moved || old.length !== g.dates.length) out.push("المجموعة " + (i ? "الثانية" : "الأولى") + ": " + moved + " يوم تدريبي تغيّر موعده");
    });
    if ((b.flip || "") !== (m.flip || "")) out.push("قلب الشفت: كان " + dmy(b.flip) + " وصار " + dmy(m.flip));
    return out;
  }

  /* ===== اللوحة داخل صفحة الخطط ===== */
  let open = false;
  const opt = (v, t, cur) => '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(t) + "</option>";
  function panel(p, m) {
    const acts = activities(p, m), done = acts.filter((a) => a.state === "done").length, staff = roster(), diff = diffBase(p, m), lg = (p.log || []).slice(-15).reverse();
    const late = acts.filter((a) => a.state === "late").length, check = acts.filter((a) => a.state === "check").length;
    const month = today().slice(0, 8) + "01";
    const rows = acts.map((a) => {
      const s = info(p, a.name).s || "", auto = s ? "تلقائي" : "تلقائي: " + STATES[a.state], name = esc(a.name);
      return '<tr class="pl-st-' + a.state + '"><td>' + name + "</td><td>" + dmy(a.from) + " – " + dmy(a.to) + "</td>"
        + '<td><select data-trk="s" data-name="' + name + '">' + opt("", auto, s) + opt("done", "تم", s) + opt("late", "متأخر", s) + "</select></td>"
        + '<td><select data-trk="owner" data-name="' + name + '">' + opt("", "—", a.owner) + [...new Set(staff.concat(a.owner ? [a.owner] : []))].map((n) => opt(n, n, a.owner)).join("") + "</select></td>"
        + '<td><input type="text" data-trk="note" data-name="' + name + '" value="' + esc(a.note) + '"></td></tr>';
    }).join("");
    return '<details class="card pl-track" id="pl-track"' + (open ? " open" : "") + "><summary><b>متابعة التنفيذ</b> — تم " + done + " من " + acts.length + " (" + (acts.length ? Math.round((done / acts.length) * 100) : 0) + "%)" + (late ? " · متأخر " + late : "") + (check ? " · بانتظار تأكيدك " + check : "") + "</summary>"
      + '<div class="ar-grid-wrap"><table class="ar-grid"><thead><tr><th>النشاط</th><th>الفترة</th><th>الحالة</th><th>المسؤول</th><th>ملاحظة / سبب التأخر</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
      + '<div class="pl-actions"><button type="button" class="btn secondary small" data-trk-act="base">' + (p.base ? "أعد اعتماد النسخة الحالية" : "اعتمد هذه النسخة") + "</button>"
      + '<label class="field"><span>تقرير من</span><input type="date" id="trk-from" value="' + month + '"></label><label class="field"><span>إلى</span><input type="date" id="trk-to" value="' + today() + '"></label>'
      + '<button type="button" class="btn small" data-trk-act="report">⤓ المخطط مقابل الفعلي (Word)</button></div>'
      + (p.base ? "<h4>الفرق عن النسخة المعتمدة (" + dmy(p.base.at.slice(0, 10)) + ")</h4>" + (diff.length ? "<ul>" + diff.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : '<p class="cc-note">لا فرق.</p>') : "")
      + (lg.length ? "<h4>آخر التعديلات</h4><ul>" + lg.map((x) => "<li>" + dmy(x.at.slice(0, 10)) + (x.who ? " — " + esc(x.who) : "") + ": " + esc(x.what) + "</li>").join("") + "</ul>" : "")
      + "</details>";
  }

  /* ===== اللوحة الرئيسية: ما يبدأ هذا الأسبوع وما تأخر ===== */
  function weekCard(p, m, now) {
    const day = now || today(), end = addDays(day, 7), acts = activities(p, m, day);
    const soon = acts.filter((a) => a.from >= day && a.from <= end && a.state !== "done"), late = acts.filter((a) => a.state === "late" || a.state === "check");
    const li = (a, t) => "<li><b>" + esc(a.name) + "</b> — " + t + (a.owner ? " · " + esc(a.owner) : " · بلا مسؤول") + "</li>";
    return (soon.length ? "<h4>يبدأ هذا الأسبوع</h4><ul>" + soon.map((a) => li(a, dmy(a.from))).join("") + "</ul>" : "")
      + (late.length ? "<h4>متأخر أو بانتظار التأكيد</h4><ul>" + late.map((a) => li(a, STATES[a.state] + " (" + dmy(a.to) + ")")).join("") + "</ul>" : "");
  }

  /* ===== تقرير المخطط مقابل الفعلي ===== */
  async function report(p, m, from, to) {
    const K = App.plans.kit, end = to < today() ? to : today();
    const acts = activities(p, m, end).filter((a) => a.from && a.from <= to && a.to >= from);
    const count = (s) => acts.filter((a) => a.state === s).length;
    let body = K.para("تقرير تنفيذ الخطة: المخطط مقابل الفعلي", { center: true, bold: true, size: 36 })
      + K.para(p.stage + " — من " + dmy(from) + " إلى " + dmy(to), { center: true, bold: true })
      + K.para("الأنشطة المخططة في الفترة: " + acts.length + " — تم منها: " + count("done") + " — متأخر: " + count("late"), { bold: true })
      + K.table([["النشاط", "المخطط", "الفعلي", "المسؤول", "ملاحظات"]].concat(acts.map((a) => [a.name, dmy(a.from) + " – " + dmy(a.to), a.state === "check" ? "لم يُؤكَّد" : STATES[a.state], a.owner || "—", a.note || "—"])), [2700, 2200, 1200, 1700, 2000])
      + K.para("أيام التدريب", { bold: true })
      + K.table([["المجموعة", "المخطط في الفترة", "مضى منها حتى تاريخه"]].concat(m.groups.map((g, i) => [i ? "الثانية" : "الأولى", String(g.dates.filter((d) => d >= from && d <= to).length), String(g.dates.filter((d) => d >= from && d <= end).length)])), [3000, 3000, 3000]);
    const diff = diffBase(p, m), lg = (p.log || []).filter((x) => x.at.slice(0, 10) >= from && x.at.slice(0, 10) <= to);
    body += K.para("الفرق عن النسخة المعتمدة", { bold: true }) + (p.base ? (diff.length ? diff.map((x) => K.para("• " + x)).join("") : K.para("لا فرق.")) : K.para("لم تُعتمد نسخة بعد."));
    body += K.para("التعديلات خلال الفترة", { bold: true }) + (lg.length ? lg.map((x) => K.para("• " + dmy(x.at.slice(0, 10)) + ": " + x.what)).join("") : K.para("لا تعديلات."));
    return K.file(body);
  }

  /* يعيد true إن لزم إعادة رسم الصفحة */
  async function onClick(p, m, e) {
    const b = e.target.closest("[data-trk-act]");
    if (!b) return false;
    if (b.dataset.trkAct === "base") {
      if (p.base && !window.confirm("تحلّ النسخة الحالية محل المعتمدة السابقة. متابعة؟")) return false;
      snapshot(p, m); App.store.save(); return true;
    }
    const from = $("trk-from").value, to = $("trk-to").value;
    if (!from || !to || from > to) { App.ui.toast("اختر الفترة"); return false; }
    try { App.ui.download("المخطط مقابل الفعلي - " + p.stage + " " + from + " - " + to + ".docx", new Blob([await report(p, m, from, to)], { type: DOCX })); }
    catch (err) { App.ui.toast("تعذّر التقرير: " + err.message); }
    return false;
  }
  function onChange(p, el) {
    if (!el.dataset.trk) return false;
    setInfo(p, el.dataset.name, el.dataset.trk, el.value); App.store.save();
    return true;
  }
  const toggled = (v) => { open = v; };

  App.planTrack = { stateOf, activities, setInfo, markOf, log, describe, snapshot, diffBase, panel, weekCard, report, onClick, onChange, toggled };
})(window.App = window.App || {});
