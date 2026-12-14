/* لوحة المنسق: ما يحتاجني اليوم، ومتابعة موحّدة للتكليفات، وتقرير المنسق.
   تجمع من بيانات النظام ومما قُرئ سابقاً من نظام المركز، ولا تقرأ من المركز شيئاً بنفسها. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const store = () => App.store.get();
  const plans = () => (store().stagePlans || []).filter((p) => p.start || p.file);
  /* جزء معطوب من البيانات لا يُسقط الصفحة كلها */
  const safe = (fn, or) => { try { return fn(); } catch (e) { console.warn("coord", e); return or; } };
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  const planActs = (day) => plans().flatMap((p) => safe(() => App.planTrack.activities(p, App.plans.model(p), day).map((a) => Object.assign({ plan: p }, a)), []));

  /* ===== ما يحتاجني اليوم ===== */
  function needs(now) {
    const day = now || today(), week = addDays(day, 7), out = [];
    const add = (group, tone, title, sub, href) => out.push({ group, tone, title, sub: sub || "", href });
    safe(() => plans().forEach((p) => {
      const f = App.plans.flipNotice(p, day);
      if (f) add("الخطة", "bad", "قلب الدوام " + dmy(f.flip) + ": اطبع كشوف الحضور", p.stage, "#converter");
    }));
    planActs(day).forEach((a) => {
      const who = a.owner ? " — " + a.owner : " — بلا مسؤول";
      if (a.state === "late" || a.state === "check") add("الخطة", a.state === "late" ? "bad" : "warn", a.name, (a.state === "late" ? "متأخر" : "انتهى موعده " + dmy(a.to) + "، أكّد تنفيذه") + who, "#plans");
      else if (a.from >= day && a.from <= week && a.state !== "done") add("الخطة", "info", a.name, "يبدأ " + dmy(a.from) + who, "#plans");
    });
    followUps(day).filter((x) => x.kind !== "plan" && x.due && x.due <= addDays(day, 3))
      .forEach((x) => add(x.kind === "registry" ? "الوارد" : "المهام", x.due < day ? "bad" : "warn", x.text, (x.due < day ? "متأخر منذ " : "موعده ") + dmy(x.due) + (x.owner ? " — " + x.owner : ""), x.kind === "registry" ? "#registry" : "#tasks"));
    safe(() => (App.admReports.lateList(day) || []).slice(0, 6).forEach((x) => add("التقارير", "warn", x.text, "", "#admreports")));
    safe(() => { const n = App.reportGuide.nextDue(); if (n && n.left <= 3) add("التقارير", n.left < 0 ? "bad" : "warn", n.title, n.text + " (" + n.done + " من " + n.total + ")", "#reportsguide"); });
    safe(() => {
      const r = App.staffAtt.get(day);
      if (!r || r.holiday) return;
      r.names.forEach((n) => { const m = r.marks[n]; if (m && m.s) add("الموظفون", m.s === "غياب" ? "warn" : "info", n, m.s + (m.r ? ": " + m.r : ""), "#staffatt"); });
    });
    safe(() => {
      const c = App.dashboard.centre(), age = c.at ? " — قراءة " + dmy(c.at) : "";
      const low = c.tracks.filter((t) => t.attendance != null && t.attendance < c.threshold);
      if (low.length) add("المتدربون", "bad", low.length + " مساراً حضورها دون " + c.threshold + "%", low.map((t) => t.track).join("، ") + age, "#screen");
      if (c.stats.noPledge) add("المتدربون", "warn", c.stats.noPledge + " متدرباً بلا تعهد", age.replace(" — ", ""), "#reports");
      if (c.stats.noSurvey) add("المتدربون", "warn", c.stats.noSurvey + " متدرباً لم يعبّئوا استبياناً", age.replace(" — ", ""), "#reports");
    });
    safe(() => { const a = App.centerCmd.attBrief(); if (a && a.flagged) add("المتدربون", "bad", a.flagged + " متدرباً تجاوزوا حد الغياب", "قراءة " + a.ago, "#center"); });
    safe(() => {
      const inv = App.inventory.alerts();
      if (inv.bad.length) add("الجرد", "warn", inv.bad.length + " صنفاً ناقصاً أو معطلاً في المسارات", "", "#inventory");
      if (inv.low.length) add("الجرد", "warn", inv.low.length + " صنفاً بلغ حدّه الأدنى", inv.low.map((x) => x.name).slice(0, 3).join("، "), "#inventory");
    });
    safe(() => (store().events || []).forEach((ev) => {
      if (!ev.date || ev.date < day || ev.date > addDays(day, 30)) return;
      const late = (ev.before || []).filter((r) => !r.done && App.events.dueOf(ev, r.when) && App.events.dueOf(ev, r.when) <= day).length;
      add("الاحتفالات", late ? "warn" : "info", ev.title || "احتفال", dmy(ev.date) + (late ? " — " + late + " بنداً تحضيرياً متأخراً" : ""), "#events");
    }));
    const rank = { bad: 0, warn: 1, info: 2 };
    return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
  }

  /* ===== المتابعة الموحّدة: المهام (ومنها قرارات الاجتماعات) والوارد وأنشطة الخطة ===== */
  function followUps(now) {
    const day = now || today(), out = [];
    (store().tasks || []).filter((t) => !t.done).forEach((t) => out.push({ kind: "task", src: t.meetingId ? "اجتماع" : "مهمة", id: t.id, text: t.text, owner: t.owner || "", due: t.dueDate || "" }));
    safe(() => App.registry.followUps().forEach((x) => out.push({ kind: "registry", src: "وارد", id: x.rec.id, text: (x.rec.number ? x.rec.number + " — " : "") + (x.rec.subject || "معاملة"), owner: "", due: x.rec.dueDate })));
    planActs(day).filter((a) => a.state !== "done" && a.from && a.from <= addDays(day, 7))
      .forEach((a) => out.push({ kind: "plan", src: "الخطة", id: a.plan.id, name: a.name, text: a.name, owner: a.owner, due: a.to }));
    return out.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  }
  function addTask(text, owner, due) {
    (store().tasks = store().tasks || []).push({ id: App.store.uid(), text, owner, dueDate: due || null, done: false, createdAt: new Date().toISOString() });
    App.store.save();
  }
  function finish(kind, id, name) {
    if (kind === "task") {
      const t = (store().tasks || []).find((x) => x.id === id);
      if (t) { t.done = true; t.doneAt = today() + "T" + new Date().toTimeString().slice(0, 8); }
    } else if (kind === "plan") {
      const p = plans().find((x) => x.id === id);
      if (p) App.planTrack.setInfo(p, name, "s", "done");
    }
    App.store.save();
  }
  function messageFor(owner, now) {
    const day = now || today(), list = followUps(day).filter((x) => x.owner === owner);
    return "السلام عليكم " + owner + "،\nالمطلوب منك حتى تاريخه:\n"
      + list.map((x, i) => i + 1 + ". " + x.text + (x.due ? " — الموعد " + dmy(x.due) + (x.due < day ? " (متأخر)" : "") : "")).join("\n")
      + "\nمع الشكر.";
  }

  /* ===== تقرير المنسق ===== */
  async function report(from, to, notes) {
    const K = App.plans.kit, head = (t) => K.para(t, { bold: true, size: 30, color: "0F4C5C" }), none = (t) => K.para(t || "لا شيء.");
    let body = K.para("تقرير منسق المشروع", { center: true, bold: true, size: 36 }) + K.para("من " + dmy(from) + " إلى " + dmy(to), { center: true, bold: true });
    const acts = planActs(to < today() ? to : today()).filter((a) => a.from && a.from <= to && a.to >= from);
    const STATE = { done: "تم", late: "متأخر", run: "جارٍ", wait: "لم يبدأ", check: "لم يُؤكَّد" };
    body += head("أولاً: تنفيذ الخطة");
    body += acts.length
      ? K.para("الأنشطة في الفترة: " + acts.length + " — تم: " + acts.filter((a) => a.state === "done").length + " — متأخر: " + acts.filter((a) => a.state === "late").length, { bold: true })
        + K.table([["النشاط", "الفترة", "الحالة", "المسؤول"]].concat(acts.map((a) => [a.name, dmy(a.from) + " – " + dmy(a.to), STATE[a.state], a.owner || "—"])), [3900, 2700, 1200, 1800])
      : none("لا أنشطة في الفترة.");
    const staff = safe(() => App.staffAtt.perPerson(from, to), []);
    body += head("ثانياً: دوام الموظفين");
    body += staff.length ? K.table([["الموظف", "الحضور", "الغياب", "الإجازات", "التأخير"]].concat(staff.map((x) => [x.n, String(x.p), String(x.a), String(x.o), String(x.l)])), [4200, 1350, 1350, 1350, 1350]) : none("لا دوام مسجَّل.");
    const c = safe(() => App.dashboard.centre(), null);
    body += head("ثالثاً: المتدربون");
    body += c && c.tracks.length
      ? K.para("حسب آخر قراءة من نظام المركز بتاريخ " + dmy(c.at) + " — عدد المتدربين: " + c.stats.students)
        + K.table([["المسار", "المتدربون", "الحضور", "وقّعوا التعهد", "عبّأوا الاستبيان"]].concat(c.tracks.map((t) => [t.track, String(t.n), t.attendance == null ? "—" : Math.round(t.attendance) + "%", t.pledgePct == null ? "—" : Math.round(t.pledgePct) + "%", t.surveyPct == null ? "—" : Math.round(t.surveyPct) + "%"])), [3600, 1400, 1300, 1600, 1700])
      : none("لا قراءة محفوظة من نظام المركز.");
    const done = (store().tasks || []).filter((t) => t.done && String(t.doneAt || "").slice(0, 10) >= from && String(t.doneAt || "").slice(0, 10) <= to);
    const open = followUps(today()).filter((x) => x.kind !== "plan");
    body += head("رابعاً: المهام والمتابعات") + K.para("أُنجز في الفترة: " + done.length + " — ما زال مفتوحاً: " + open.length + " — منه متأخر: " + open.filter((x) => x.due && x.due < today()).length, { bold: true });
    body += open.length ? K.table([["المهمة", "المسؤول", "الموعد"]].concat(open.map((x) => [x.text, x.owner || "—", dmy(x.due)])), [6000, 2000, 1600]) : none();
    const missing = safe(() => App.admReports.lateList(), []) || [];
    body += head("خامساً: تقارير إدارية ناقصة أو غير معتمدة") + (missing.length ? missing.map((x) => K.para("• " + x.text)).join("") : none());
    body += head("سادساً: المشكلات وملاحظات المنسق") + (String(notes || "").trim() ? String(notes).split(/\n+/).map((x) => K.para(x)).join("") : none());
    body += K.para(" ") + K.para("منسق المشروع: ........................          التوقيع: ........................");
    return K.file(body);
  }

  /* ===== الصفحة ===== */
  let tab = "today", owner = "";
  const GROUPS = ["الخطة", "المهام", "الوارد", "التقارير", "الموظفون", "المتدربون", "الجرد", "الاحتفالات"];
  const TONE = { bad: "⛔", warn: "⚠️", info: "•" };
  function todayHtml() {
    const list = needs();
    if (!list.length) return '<div class="card"><p>✔ لا شيء يحتاجك اليوم.</p></div>';
    return '<div class="co-grid">' + GROUPS.map((g) => {
      const items = list.filter((x) => x.group === g);
      if (!items.length) return "";
      return '<div class="card co-card"><h3>' + g + " <small>(" + items.length + ")</small></h3><ul>" + items.slice(0, 8).map((x) => '<li class="co-' + x.tone + '"><a href="' + x.href + '"><span>' + TONE[x.tone] + " <b>" + esc(x.title) + "</b></span>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</a></li>").join("")
        + "</ul>" + (items.length > 8 ? '<p class="cc-note">و' + (items.length - 8) + " غيرها في صفحتها.</p>" : "") + "</div>";
    }).join("") + "</div>";
  }
  function followHtml() {
    const all = followUps(), names = [...new Set((App.staffAtt ? App.staffAtt.roster() : []).concat(all.map((x) => x.owner).filter(Boolean)))];
    const list = all.filter((x) => !owner || (owner === "-" ? !x.owner : x.owner === owner)), day = today();
    return '<div class="card"><h3>تكليف جديد</h3><div class="sa-form">'
      + '<label class="field co-wide"><span>المطلوب</span><input type="text" id="co-text"></label>'
      + '<label class="field"><span>المسؤول</span><input type="text" id="co-owner" list="co-names"></label><datalist id="co-names">' + names.map((n) => '<option value="' + esc(n) + '">').join("") + "</datalist>"
      + '<label class="field"><span>الموعد</span><input type="date" id="co-due"></label><button type="button" class="btn small" data-co="add">أضف</button></div></div>'
      + '<div class="card"><div class="sa-form"><label class="field"><span>المسؤول</span><select id="co-filter"><option value="">الجميع</option><option value="-"' + (owner === "-" ? " selected" : "") + ">بلا مسؤول</option>" + names.map((n) => "<option" + (n === owner ? " selected" : "") + ">" + esc(n) + "</option>").join("") + "</select></label>"
      + (owner && owner !== "-" ? '<button type="button" class="btn secondary small" data-co="copy">📋 انسخ مهامه لواتساب</button>' : "") + "</div>"
      + (list.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="co-list"><thead><tr><th>المصدر</th><th>المطلوب</th><th>المسؤول</th><th>الموعد</th><th></th></tr></thead><tbody>'
        + list.map((x) => "<tr" + (x.due && x.due < day ? ' class="sa-warn"' : "") + "><td>" + x.src + "</td><td>" + esc(x.text) + "</td><td>" + esc(x.owner || "—") + "</td><td>" + dmy(x.due) + "</td><td>"
          + (x.kind === "registry" ? '<a class="btn secondary small" href="#registry">افتح السجل</a>' : '<button type="button" class="btn secondary small" data-co="done" data-kind="' + x.kind + '" data-id="' + esc(x.id) + '" data-name="' + esc(x.name || "") + '">✓ تم</button>') + "</td></tr>").join("")
        + "</tbody></table></div>" : '<p class="cc-note">لا تكليفات مفتوحة.</p>') + "</div>";
  }
  function reportHtml() {
    const day = today();
    return '<div class="card"><h3>تقرير المنسق</h3><p class="cc-note">يجمع تنفيذ الخطة، ودوام الموظفين، والمتدربين من آخر قراءة محفوظة، والمهام المفتوحة، والتقارير الناقصة.</p><div class="sa-form">'
      + '<label class="field"><span>من</span><input type="date" id="co-from" value="' + addDays(day, -6) + '"></label><label class="field"><span>إلى</span><input type="date" id="co-to" value="' + day + '"></label></div>'
      + '<label class="field"><span>المشكلات وملاحظاتك (تُحفظ)</span><textarea id="co-notes" rows="5">' + esc(store().coordNotes || "") + "</textarea></label>"
      + '<button type="button" class="btn" data-co="report">⤓ تقرير Word</button></div>';
  }
  function render() {
    const host = $("co-body");
    if (!host) return;
    if (!host.dataset.bound) { host.dataset.bound = "1"; host.addEventListener("click", onClick); host.addEventListener("change", onChange); }
    const TABS = [["today", "ما يحتاجني اليوم"], ["follow", "المتابعة"], ["report", "تقرير المنسق"]];
    host.innerHTML = '<div class="pl-bar">' + TABS.map(([k, t]) => '<button type="button" class="btn' + (tab === k ? "" : " secondary") + '" data-co-tab="' + k + '">' + t + "</button>").join("") + "</div>"
      + (tab === "today" ? todayHtml() : tab === "follow" ? followHtml() : reportHtml());
  }
  async function onClick(e) {
    const t = e.target.closest("[data-co-tab]");
    if (t) { tab = t.dataset.coTab; return void render(); }
    const b = e.target.closest("[data-co]");
    if (!b) return;
    const act = b.dataset.co;
    if (act === "add") {
      const text = $("co-text").value.trim();
      if (!text) return void $("co-text").focus();
      addTask(text, $("co-owner").value.trim(), $("co-due").value);
      App.ui.toast("أُضيف التكليف");
    } else if (act === "done") finish(b.dataset.kind, b.dataset.id, b.dataset.name);
    else if (act === "copy") {
      try { await navigator.clipboard.writeText(messageFor(owner)); App.ui.toast("نُسخت الرسالة، الصقها في واتساب"); }
      catch (err) { window.prompt("انسخ الرسالة:", messageFor(owner)); }
      return;
    } else if (act === "report") {
      const from = $("co-from").value, to = $("co-to").value;
      if (!from || !to || from > to) return void App.ui.toast("اختر الفترة");
      try { App.ui.download("تقرير المنسق " + from + " - " + to + ".docx", new Blob([await report(from, to, $("co-notes").value)], { type: DOCX })); }
      catch (err) { App.ui.toast("تعذّر التقرير: " + err.message); }
      return;
    }
    render();
  }
  function onChange(e) {
    const el = e.target;
    if (el.id === "co-filter") { owner = el.value; render(); }
    else if (el.id === "co-notes") { store().coordNotes = el.value; App.store.save(); }
  }

  App.coord = { render, needs, followUps, addTask, finish, messageFor, report };
})(window.App = window.App || {});
