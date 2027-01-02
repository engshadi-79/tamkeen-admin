/* لوحة المنسق: ما يحتاجني اليوم، ومتابعة موحّدة للتكليفات والمهام المتكررة، ومتابعة المتغيّبين، وسجل المشكلات، وتقرير المنسق.
   تجمع من بيانات النظام ومما قُرئ سابقاً من نظام المركز، ولا تقرأ من المركز شيئاً بنفسها. */
(function (App) {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => iso(new Date());
  const at = (s) => new Date(s + "T12:00:00");
  const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const dmy = (s) => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const store = () => App.store.get();
  const listOf = (k) => (store()[k] = Array.isArray(store()[k]) ? store()[k] : []);
  const mapOf = (k) => (store()[k] = store()[k] && typeof store()[k] === "object" ? store()[k] : {});
  const save = () => App.store.save();
  const plans = () => (store().stagePlans || []).filter((p) => p.start || p.file);
  /* جزء معطوب من البيانات لا يُسقط الصفحة كلها */
  const safe = (fn, or) => { try { return fn(); } catch (e) { console.warn("coord", e); return or; } };
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  const planActs = (day) => plans().flatMap((p) => safe(() => App.planTrack.activities(p, App.plans.model(p), day).map((a) => Object.assign({ plan: p }, a)), []));

  /* ===== المهام المتكررة: لا تُنشأ مهام فعلية، بل يُحسب موعدها الأخير وهل أُنجز ===== */
  function occurrence(r, day) {
    if (r.freq === "daily") { const w = at(day).getDay(); return w === 5 || w === 6 ? "" : day; }
    for (let i = 0; i < 62; i++) {
      const d = at(addDays(day, -i));
      if (r.freq === "weekly" ? d.getDay() === +r.day : d.getDate() === +r.day) return iso(d);
    }
    return "";
  }
  const dueRoutines = (day) => (store().coordRoutines || []).map((r) => ({ r, occ: occurrence(r, day) }))
    .filter((x) => x.occ && x.occ >= x.r.since && (x.r.done || "") < x.occ);
  const freqText = (r) => (r.freq === "daily" ? "كل يوم دوام" : r.freq === "weekly" ? "كل " + WD[+r.day] : "يوم " + r.day + " من كل شهر");
  function addRoutine(text, owner, freq, day, since) {
    listOf("coordRoutines").push({ id: App.store.uid(), text, owner: owner || "", freq, day: +day || 0, since: since || today(), done: "" });
    save();
  }

  /* ===== المشكلات ===== */
  const ISSUE = { open: "مفتوحة", raised: "رُفعت للإدارة", solved: "حُلّت" };
  const openIssues = () => (store().coordIssues || []).filter((x) => x.status !== "solved");
  function addIssue(text, owner, action, date) {
    listOf("coordIssues").push({ id: App.store.uid(), date: date || today(), text, owner: owner || "", action: action || "", status: "open", solvedAt: "" });
    save();
  }
  function setIssue(id, key, value) {
    const x = listOf("coordIssues").find((i) => i.id === id);
    if (!x) return;
    x[key] = value;
    if (key === "status") x.solvedAt = value === "solved" ? today() : "";
    save();
  }

  /* ===== المتغيّبون ===== */
  const ACTIONS = ["اتصلت به", "وعد بالعودة", "عذر مقبول", "لا يرد", "انسحب"];
  const riskKey = (e) => e.stu || e.name + "|" + e.track;
  const lastOf = (e) => ((store().absentLog || {})[riskKey(e)] || []).slice(-1)[0] || null;
  /* يحتاج متابعة: لم يُسجَّل له شيء، أو غاب من جديد بعد آخر متابعة */
  const needsCall = (e) => { const l = lastOf(e); return !l || (l.what !== "انسحب" && !!e.lastAbsent && String(e.lastAbsent).slice(0, 10) > l.at.slice(0, 10)); };
  const risk = () => safe(() => App.centerCmd.attRisk(), null);
  function logAbsent(key, what, note) {
    const all = mapOf("absentLog"), l = (all[key] = all[key] || []);
    l.push({ at: today(), what, note: note || "" });
    if (l.length > 20) l.shift();
    save();
  }

  /* ===== ما يحتاجني اليوم ===== */
  const snoozed = (key, day) => ((store().coordSnooze || {})[key] || "") > day;
  function snooze(key, day) {
    const all = mapOf("coordSnooze"), now = day || today();
    Object.keys(all).forEach((k) => { if (all[k] <= now) delete all[k]; });
    all[key] = addDays(now, 1);
    save();
  }
  function needs(now) {
    const day = now || today(), week = addDays(day, 7), out = [];
    const add = (group, tone, title, sub, href, done) => { const key = group + "|" + title; if (!snoozed(key, day)) out.push({ group, tone, title, sub: sub || "", href, done: done || null, key }); };
    safe(() => plans().forEach((p) => {
      const f = App.plans.flipNotice(p, day);
      if (f) add("الخطة", "bad", "قلب الدوام " + dmy(f.flip) + ": اطبع كشوف الحضور", p.stage, "#converter");
    }));
    planActs(day).forEach((a) => {
      const who = a.owner ? " — " + a.owner : " — بلا مسؤول", done = { kind: "plan", id: a.plan.id, name: a.name };
      if (a.state === "late" || a.state === "check") add("الخطة", a.state === "late" ? "bad" : "warn", a.name, (a.state === "late" ? "متأخر" : "انتهى موعده " + dmy(a.to) + "، أكّد تنفيذه") + who, "#plans", done);
      else if (a.from >= day && a.from <= week && a.state !== "done") add("الخطة", "info", a.name, "يبدأ " + dmy(a.from) + who, "#plans");
    });
    followUps(day).filter((x) => x.kind !== "plan" && x.due && x.due <= addDays(day, 3)).forEach((x) => {
      const group = x.kind === "registry" ? "الوارد" : x.kind === "routine" ? "المتكررة" : "المهام";
      add(group, x.due < day ? "bad" : "warn", x.text, (x.due < day ? "متأخر منذ " : "موعده ") + dmy(x.due) + (x.owner ? " — " + x.owner : ""), x.kind === "registry" ? "#registry" : x.kind === "routine" ? "#coord" : "#tasks",
        x.kind === "registry" ? null : { kind: x.kind, id: x.id });
    });
    openIssues().forEach((x) => add("المشكلات", x.status === "raised" ? "info" : "warn", x.text, ISSUE[x.status] + " منذ " + dmy(x.date) + (x.owner ? " — " + x.owner : ""), "#coord", { kind: "issue", id: x.id }));
    safe(() => (App.admReports.lateList(day) || []).slice(0, 6).forEach((x) => add("التقارير", "warn", x.text, "", "#admreports", { kind: "waive", id: x.id, name: x.from })));
    safe(() => App.admInsight.alerts(day).filter((a) => a.tone !== "info" && !a.issue).slice(0, 5).forEach((a) => add("إنذار مبكر", a.tone, a.t, a.s, "#admreports")));
    safe(() => { const n = App.reportGuide.nextDue(); if (n && n.left <= 3) add("التقارير", n.left < 0 ? "bad" : "warn", n.title, n.text + " (" + n.done + " من " + n.total + ")", "#reportsguide"); });
    safe(() => {
      const r = App.staffAtt.get(day);
      if (!r || r.holiday) return;
      r.names.forEach((n) => { const m = r.marks[n]; if (m && m.s) add("الموظفون", m.s === "غياب" ? "warn" : "info", n, m.s + (m.r ? ": " + m.r : ""), "#staffatt"); });
    });
    safe(() => {
      const c = App.dashboard.centre(), read = (d) => (d ? "قراءة " + dmy(d) : ""), age = read(c.dates.att) ? " — " + read(c.dates.att) : "";
      const low = c.tracks.filter((t) => t.attendance != null && t.attendance < c.threshold);
      if (low.length) add("المتدربون", "bad", low.length + " مساراً حضورها دون " + c.threshold + "%", low.map((t) => t.track).join("، ") + age, "#tracks");
      if (c.stats.noPledge) add("المتدربون", "warn", c.stats.noPledge + " متدرباً بلا تعهد", read(c.dates.pledge), "#roster");
      if (c.stats.noSurvey) add("المتدربون", "warn", c.stats.noSurvey + " متدرباً لم يعبّئوا استبياناً", read(c.dates.survey), "#center");
    });
    const rk = risk();
    if (rk && (rk.near || []).length) add("المتدربون", "warn", rk.near.length + " متدرباً اقتربوا من حد الغياب", "من قراءة " + rk.ago + " — رسائل جاهزة في تبويب «المتغيّبون»", "#coord");
    if (rk) { const open = rk.list.filter(needsCall).length; if (open) add("المتدربون", "bad", open + " متغيّباً لم تتابعهم", "من قراءة " + rk.ago + " — تبويب «المتغيّبون»", "#coord"); }
    safe(() => {
      const inv = App.inventory.alerts();
      if (inv.bad.length) add("الجرد", "warn", inv.bad.length + " صنفاً ناقصاً أو معطلاً في المسارات", "", "#inventory");
      if (inv.low.length) add("الجرد", "warn", inv.low.length + " صنفاً بلغ حدّه الأدنى", inv.low.map((x) => x.name).slice(0, 3).join("، "), "#inventory");
    });
    safe(() => App.trackHub.alerts().forEach((a) => add("القبول", a.tone, a.title, a.sub, "#overview")));
    safe(() => { const f = App.trackHub.fillAlert(); if (f) add("القبول", f.tone, f.title, f.sub, "#overview"); });
    safe(() => { const a = App.backupBox.age(); if (a == null || a >= 7) add("النسخ الاحتياطي", "warn", a == null ? "لم تُنزَّل نسخة احتياطية على هذا الجهاز بعد" : "آخر نسخة احتياطية قبل " + a + " أيام", "تبويب النسخ الاحتياطية في لوحة المنسق", "#coord"); });
    safe(() => App.lifeSkills.alerts(day).forEach((a) => add("المهارات الحياتية", a.tone, a.title, a.sub, "#coord")));
    safe(() => App.licenses.alerts(day).forEach(({ x, s }) => add("التراخيص", s.k === "bad" || (s.left != null && s.left < 0) ? "bad" : "warn", x.name, s.t + (x.expires ? " (" + dmy(x.expires) + ")" : "") + (x.issuer ? " — " + x.issuer : ""), "#licenses")));
    safe(() => App.media.alerts(day).forEach((a) => add("الإعلام", a.tone, a.title, a.sub, "#media")));
    safe(() => App.regulations.alerts(day).forEach((a) => add("اللوائح", a.tone, a.title, a.sub, "#regulations")));
    safe(() => App.graduates.alerts(day).forEach((a) => add("الشهادات", a.tone, a.title, a.sub, "#graduates")));
    safe(() => App.impact.alerts().forEach((a) => add("التقييم", a.tone, a.title, a.sub, "#impact")));
    safe(() => App.admissions.alerts(day).forEach((a) => add("القبول", a.tone, a.title, a.sub, "#admissions")));
    safe(() => App.visits.alerts().forEach((a) => add("الزيارات", a.tone, a.title, a.sub, "#visits")));
    safe(() => App.stories.alerts().forEach((a) => add("قصص النجاح", a.tone, a.title, a.sub, "#stories")));
    safe(() => App.purchases.alerts(day).forEach((a) => add("المشتريات", a.tone, a.title, a.sub, "#purchases")));
    safe(() => (store().events || []).forEach((ev) => {
      if (!ev.date || ev.date < day || ev.date > addDays(day, 30)) return;
      const late = (ev.before || []).filter((r) => !r.done && App.events.dueOf(ev, r.when) && App.events.dueOf(ev, r.when) <= day).length;
      add("الاحتفالات", late ? "warn" : "info", ev.title || "احتفال", dmy(ev.date) + (late ? " — " + late + " بنداً تحضيرياً متأخراً" : ""), "#events");
    }));
    const rank = { bad: 0, warn: 1, info: 2 };
    return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
  }
  /* رسالة قصيرة للإدارة: المهم فقط، ودوام الموظفين عدداً بلا أسماء */
  function digestExtra(day) {
    let text = "";
    safe(() => {                                       // دوام آخر يوم سُجّل خلال الأيام الأربعة الماضية (يتخطى العطلة)
      for (let i = 1; i <= 4; i++) {
        const d = addDays(day, -i), r = App.staffAtt && App.staffAtt.get(d); if (!r) continue;
        const c = {}; Object.values(r.marks || {}).forEach((m) => { c[m.s] = (c[m.s] || 0) + 1; });
        const parts = ["غياب", "إجازة", "تأخير"].filter((k) => c[k]).map((k) => k + " " + c[k]);
        text += "\n*دوام " + WD[at(d).getDay()] + " " + dmy(d) + "*: " + (parts.length ? parts.join("، ") : "لا غياب ولا إجازة") + "\n";
        break;
      }
    });
    safe(() => (store().celebrations || []).forEach((e) => {
      if (!e.date || e.date < day || e.date > addDays(day, 14)) return;
      const n = Math.round((at(e.date) - at(day)) / 86400000);
      text += "\n*الحفل*: " + e.title + " — " + (n ? "بعد " + n + " يوماً" : "اليوم") + " (" + dmy(e.date) + ")\n";
    }));
    return text;
  }
  function digest(now) {
    const day = now || today(), list = needs(day).filter((x) => x.tone !== "info");
    let text = "خلاصة يوم " + WD[at(day).getDay()] + " " + dmy(day) + "\n";
    GROUPS.forEach((g) => {
      const items = list.filter((x) => x.group === g);
      if (!items.length) return;
      if (g === "الموظفون") { text += "\n*" + g + "*: " + items.length + " غياب أو إجازة\n"; return; }
      text += "\n*" + g + "*\n" + items.slice(0, 4).map((x) => "• " + x.title + (x.sub ? " (" + x.sub + ")" : "")).join("\n") + (items.length > 4 ? "\n• و" + (items.length - 4) + " غيرها" : "") + "\n";
    });
    text += digestExtra(day);
    return text + (list.length ? "" : "\nلا شيء عاجل.");
  }

  /* ===== المتابعة الموحّدة ===== */
  function followUps(now) {
    const day = now || today(), out = [];
    (store().tasks || []).filter((t) => !t.done).forEach((t) => out.push({ kind: "task", src: t.meetingId ? "اجتماع" : "مهمة", id: t.id, text: t.text, owner: t.owner || "", due: t.dueDate || "" }));
    safe(() => App.registry.followUps().forEach((x) => out.push({ kind: "registry", src: "وارد", id: x.rec.id, text: (x.rec.number ? x.rec.number + " — " : "") + (x.rec.subject || "معاملة"), owner: "", due: x.rec.dueDate })));
    planActs(day).filter((a) => a.state !== "done" && a.from && a.from <= addDays(day, 7))
      .forEach((a) => out.push({ kind: "plan", src: "الخطة", id: a.plan.id, name: a.name, text: a.name, owner: a.owner, due: a.to }));
    dueRoutines(day).forEach(({ r, occ }) => out.push({ kind: "routine", src: "متكررة", id: r.id, text: r.text, owner: r.owner, due: occ }));
    return out.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  }
  function addTask(text, owner, due) {
    listOf("tasks").push({ id: App.store.uid(), text, owner, dueDate: due || null, done: false, createdAt: new Date().toISOString() });
    save();
  }
  function finish(kind, id, name) {
    if (kind === "task") {
      const t = (store().tasks || []).find((x) => x.id === id);
      if (t) { t.done = true; t.doneAt = today() + "T" + new Date().toTimeString().slice(0, 8); }
    } else if (kind === "plan") {
      const p = plans().find((x) => x.id === id);
      if (p) App.planTrack.setInfo(p, name, "s", "done");
    } else if (kind === "routine") {
      const r = listOf("coordRoutines").find((x) => x.id === id);
      if (r) r.done = today();
    } else if (kind === "waive") { App.admReports.waive(id, name); return; }
    else if (kind === "issue") return setIssue(id, "status", "solved");
    save();
  }
  function messageFor(owner, now) {
    const day = now || today(), list = followUps(day).filter((x) => x.owner === owner);
    return "السلام عليكم " + owner + "،\nالمطلوب منك حتى تاريخه:\n"
      + list.map((x, i) => i + 1 + ". " + x.text + (x.due ? " — الموعد " + dmy(x.due) + (x.due < day ? " (متأخر)" : "") : "")).join("\n")
      + "\nمع الشكر.";
  }

  /* ===== المقارنة الأسبوعية: تُحفظ أرقام كل أسبوع (يبدأ السبت) ===== */
  const weekOf = (day) => addDays(day, -((at(day).getDay() + 1) % 7));
  const METRICS = [["att", "حضور المتدربين", "%", 1], ["pledge", "وقّعوا التعهد", "%", 1], ["survey", "عبّأوا الاستبيان", "%", 1], ["plan", "تنفيذ الخطة", "%", 1], ["flagged", "تجاوزوا حد الغياب", "", -1]];
  function record(now) {
    const day = now || today(), weeks = mapOf("coordTrend"), before = JSON.stringify(weeks);
    const put = (d, k, v) => { if (v == null || !d) return; const w = weekOf(d); (weeks[w] = weeks[w] || {})[k] = Math.round(v); };
    safe(() => {
      const c = App.dashboard.centre(), total = c.tracks.reduce((a, t) => a + t.n, 0);
      const mean = (k) => { const l = c.tracks.filter((t) => t[k] != null), n = l.reduce((a, t) => a + t.n, 0); return n ? l.reduce((a, t) => a + t[k] * t.n, 0) / n : null; };
      if (total) { put(c.dates.att, "att", mean("attendance")); put(c.dates.pledge, "pledge", mean("pledgePct")); put(c.dates.survey, "survey", mean("surveyPct")); }
    });
    const rk = risk();
    if (rk) put(rk.at, "flagged", rk.list.length);
    safe(() => { const a = planActs(day).filter((x) => x.from && x.from <= day); if (a.length) put(day, "plan", (a.filter((x) => x.state === "done").length / a.length) * 100); });
    Object.keys(weeks).sort().slice(0, -30).forEach((k) => delete weeks[k]);
    if (JSON.stringify(weeks) !== before) save();
  }
  function compare(now) {
    const day = now || today(), weeks = store().coordTrend || {}, keys = Object.keys(weeks).filter((k) => k <= weekOf(day)).sort();
    return METRICS.map(([k, label, unit, good]) => {
      const have = keys.filter((w) => weeks[w][k] != null), last = have[have.length - 1], prev = have[have.length - 2];
      if (!last) return null;
      const v = weeks[last][k], p = prev ? weeks[prev][k] : null;
      return { label, unit, week: last, v, p, diff: p == null ? 0 : v - p, better: p == null || v === p ? "" : (v - p) * good > 0 ? "up" : "down" };
    }).filter(Boolean);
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
    const rk = risk();
    if (rk && rk.list.length) {
      body += K.para("متابعة المتغيّبين: " + rk.list.length + " — منهم لم يُتابَع: " + rk.list.filter(needsCall).length, { bold: true })
        + K.table([["المتدرب", "المسار", "الغياب", "آخر إجراء"]].concat(rk.list.map((e) => { const l = lastOf(e); return [e.name, e.track || "—", String(e.count), l ? l.what + " (" + dmy(l.at) + ")" + (l.note ? " — " + l.note : "") : "لم يُتابَع"]; })), [3300, 2200, 900, 3200]);
    }
    const cmp = compare(to);
    if (cmp.length) body += head("رابعاً: المقارنة الأسبوعية") + K.table([["المؤشر", "آخر أسبوع", "الأسبوع السابق"]].concat(cmp.map((x) => [x.label, x.v + x.unit, x.p == null ? "—" : x.p + x.unit])), [4800, 2400, 2400]);
    const done = (store().tasks || []).filter((t) => t.done && String(t.doneAt || "").slice(0, 10) >= from && String(t.doneAt || "").slice(0, 10) <= to);
    const open = followUps(today()).filter((x) => x.kind !== "plan");
    body += head((cmp.length ? "خامساً" : "رابعاً") + ": المهام والمتابعات") + K.para("أُنجز في الفترة: " + done.length + " — ما زال مفتوحاً: " + open.length + " — منه متأخر: " + open.filter((x) => x.due && x.due < today()).length, { bold: true });
    body += open.length ? K.table([["المهمة", "المسؤول", "الموعد"]].concat(open.map((x) => [x.text, x.owner || "—", dmy(x.due)])), [6000, 2000, 1600]) : none();
    const missing = safe(() => App.admReports.lateList(), []) || [];
    body += head("تقارير إدارية ناقصة أو غير معتمدة") + (missing.length ? missing.map((x) => K.para("• " + x.text)).join("") : none());
    const issues = (store().coordIssues || []).filter((x) => x.date <= to && (x.status !== "solved" || x.solvedAt >= from));
    body += head("المشكلات وملاحظات المنسق");
    body += issues.length ? K.table([["المشكلة", "التاريخ", "الإجراء", "المسؤول", "الحالة"]].concat(issues.map((x) => [x.text, dmy(x.date), x.action || "—", x.owner || "—", ISSUE[x.status]])), [3300, 1300, 2400, 1300, 1300]) : none("لا مشكلات مسجّلة.");
    if (String(notes || "").trim()) body += String(notes).split(/\n+/).map((x) => K.para(x)).join("");
    body += K.para(" ") + K.para("منسق المشروع: ........................          التوقيع: ........................");
    return K.file(body);
  }

  /* ===== الصفحة ===== */
  let tab = "today", owner = "";
  const GROUPS = ["الخطة", "المتكررة", "المهام", "الوارد", "المشكلات", "التقارير", "الموظفون", "المتدربون", "الجرد", "التراخيص", "المشتريات", "القبول", "التقييم", "الشهادات", "الإعلام", "اللوائح", "الاحتفالات", "النسخ الاحتياطي"];
  const TONE = { bad: "⛔", warn: "⚠️", info: "•" };
  const names = () => [...new Set((App.staffAtt ? App.staffAtt.roster() : []).concat(followUps().map((x) => x.owner).filter(Boolean)))];
  const datalist = (list) => '<datalist id="co-names">' + list.map((n) => '<option value="' + esc(n) + '">').join("") + "</datalist>";
  const field = (label, html, wide) => '<label class="field' + (wide ? " co-wide" : "") + '"><span>' + label + "</span>" + html + "</label>";
  const input = (id, type, value) => '<input type="' + (type || "text") + '" id="' + id + '"' + (id === "co-owner" || id === "co-r-owner" || id === "co-i-owner" ? ' list="co-names"' : "") + (value ? ' value="' + esc(value) + '"' : "") + ">";
  const table = (id, heads, rows) => '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="' + id + '"><thead><tr>' + heads.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + rows + "</tbody></table></div>";

  function compareHtml() {
    const cmp = compare();
    if (!cmp.length) return "";
    return '<div class="co-kpis">' + cmp.map((x) => '<div class="card co-kpi"><small>' + x.label + "</small><b>" + x.v + x.unit + "</b>"
      + (x.p == null ? "<small>أول أسبوع محفوظ</small>" : '<small class="co-' + x.better + '">' + (x.diff > 0 ? "▲ " : x.diff < 0 ? "▼ " : "= ") + Math.abs(x.diff) + " عن " + x.p + x.unit + "</small>") + "</div>").join("") + "</div>";
  }
  /* من أين أرقام المتدربين، ومتى قُرئت */
  function snapHtml() {
    const d = safe(() => App.dashboard.centre().dates, {}) || {};
    const part = (label, v) => label + ": " + (v ? dmy(v) : "لم يُقرأ");
    return '<div class="card co-snap"><span>أرقام المتدربين من «أوامر نظام المركز» — ' + [part("الحضور", d.att), part("التعهد", d.pledge), part("الاستبيانات", d.survey)].join(" · ") + "</span>"
      + '<a class="btn secondary small" href="#center">اقرأ من المركز</a></div>';
  }
  function todayHtml() {
    const list = needs();
    const top = (App.trackStats ? safe(() => App.trackStats.html(), "") : "") + (App.coordDay ? safe(() => App.coordDay.html(), "") : "") + snapHtml() + compareHtml() + '<div class="pl-actions"><button type="button" class="btn secondary small" data-co="digest">📋 انسخ خلاصة اليوم</button></div>';
    if (!list.length) return top + '<div class="card"><p>✔ لا شيء يحتاجك اليوم.</p></div>';
    const first = list.filter((x) => x.tone === "bad").concat(list.filter((x) => x.tone === "warn")).slice(0, 5);
    const goto = (x) => (x.href === "#coord" ? ' data-co-goto="' + (x.group === "المهارات الحياتية" ? "lifeskills" : x.group === "المشكلات" ? "issues" : x.group === "المتدربون" ? "absent" : "follow") + '"' : "");
    const now = first.length ? '<div class="card co-now"><div class="co-now-h"><h3>الأهم الآن</h3><span class="co-now-n">' + first.length + " من " + list.length + '</span></div><ul class="co-now-l">'
      + first.map((x) => '<li class="co-' + x.tone + '"><span class="co-chip">' + esc(x.group) + '</span><a class="co-now-t" href="' + x.href + '"' + goto(x) + "><b>" + esc(x.title) + "</b>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + '</a><button type="button" class="btn secondary small" data-co="snooze" data-key="' + esc(x.key) + '">أجّل</button></li>').join("") + "</ul></div>" : "";
    return top + now + '<div class="co-grid">' + GROUPS.map((g) => {
      const items = list.filter((x) => x.group === g);
      if (!items.length) return "";
      return '<div class="card co-card"><div class="co-now-h"><h3>' + g + '</h3><span class="co-now-n">' + items.length + "</span></div><ul>" + items.slice(0, 8).map((x) => '<li class="co-' + x.tone + '"><a class="co-now-t" href="' + x.href + '"' + goto(x) + "><b>" + esc(x.title) + "</b>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</a>"
        + '<span class="co-acts">' + (x.done ? '<button type="button" class="btn secondary small" data-co="done" data-kind="' + x.done.kind + '" data-id="' + esc(x.done.id) + '" data-name="' + esc(x.done.name || "") + '">' + (x.done.kind === "waive" ? "اعتبره معتمداً" : "✓ تم") + "</button>" : "")
        + '<button type="button" class="btn secondary small" data-co="snooze" data-key="' + esc(x.key) + '">أجّل</button></span></li>').join("")
        + "</ul>" + (items.length > 8 ? '<p class="cc-note">و' + (items.length - 8) + " غيرها في صفحتها.</p>" : "") + "</div>";
    }).join("") + "</div>";
  }
  /* مربع بتصميم مربعات المسارات: عدد كبير، وشريط نسبة، وأربع خانات، وسطر أخير، وزر يصفّي القائمة */
  const box = (t, v) => "<div><dt>" + t + "</dt><dd>" + v + "</dd></div>";
  const tile = (o) => '<li class="ts-card" style="--a:' + o.a + ";--b:" + o.b + '"><h4>' + o.title + '</h4><p class="ts-n"><span>' + o.n + "</span> " + o.unit + '</p><div class="ts-bar' + (o.n ? "" : " none") + '" aria-hidden="true">' + (o.n ? '<i style="width:' + o.pct + '%"></i>' : "") + "</div><dl>" + box(...o.b1) + box(...o.b2) + '</dl><dl class="ts-g">' + box(...o.b3) + box(...o.b4) + '</dl><p class="ts-d"><span>' + o.last[0] + "</span><b>" + o.last[1] + "</b></p>"
    + (o.n ? '<button type="button" class="ts-open" data-co="' + o.act + '" data-src="' + o.key + '" aria-pressed="' + o.on + '">' + (o.on ? "✓ معروضة في القائمة" : "اعرضها في القائمة") + "</button>" : "") + "</li>";
  /* مربعات المتابعة: التكليفات المفتوحة لكل مصدر، وموعدها. الضغط على مربع يصفّي القائمة تحته */
  let srcPick = "";
  const SRC = [["مهمة", "المهام", "#4338ca", "#6d28d9"], ["اجتماع", "قرارات الاجتماعات", "#115e59", "#065f46"], ["وارد", "الوارد", "#075985", "#1e40af"], ["الخطة", "أنشطة الخطة", "#9a3412", "#7c2d12"], ["متكررة", "المهام المتكررة", "#be185d", "#9d174d"]];
  function followStats(list, day) {
    return SRC.map(([src, title, a, b]) => {
      const l = list.filter((x) => x.src === src), c = (f) => l.filter(f).length;
      return { src, title, a, b, n: l.length, late: c((x) => x.due && x.due < day), now: c((x) => x.due === day), next: c((x) => x.due > day), none: c((x) => !x.due), free: c((x) => !x.owner) };
    });
  }
  function followTiles(list, day) {
    const l = followStats(list, day), sum = (k) => l.reduce((p, x) => p + x[k], 0);
    return '<section class="card ts" id="follow-stats"><h3>التكليفات المفتوحة</h3><small class="ts-note">' + (owner === "-" ? "بلا مسؤول" : owner ? "المسؤول: " + esc(owner) : "كل المسؤولين") + ' · اضغط مربعاً لعرض تكليفاته</small><ul class="ts-grid">'
      + l.map((x) => tile({ title: x.title, a: x.a, b: x.b, n: x.n, unit: "مفتوحة", pct: x.n ? (x.late / x.n) * 100 : 0, b1: ["متأخرة", x.late], b2: ["موعدها اليوم", x.now], b3: ["قادمة", x.next], b4: ["بلا موعد", x.none], last: ["بلا مسؤول", x.free], act: "src", key: x.src, on: srcPick === x.src })).join("")
      + '</ul><p class="ts-total">المجموع <b>' + sum("n") + "</b> · متأخرة <b>" + sum("late") + "</b> · موعدها اليوم <b>" + sum("now") + "</b> · بلا مسؤول <b>" + sum("free") + "</b></p></section>";
  }
  function followHtml() {
    const all = followUps(), who = names(), day = today();
    const mine = all.filter((x) => !owner || (owner === "-" ? !x.owner : x.owner === owner));
    if (srcPick && !mine.some((x) => x.src === srcPick)) srcPick = "";   // أُنجز آخرها أو تغيّر المسؤول: تعود القائمة كاملة
    const list = mine.filter((x) => !srcPick || x.src === srcPick);
    const routines = store().coordRoutines || [];
    return followTiles(mine, day) + '<div class="card"><h3>تكليف جديد</h3><div class="sa-form">' + field("المطلوب", input("co-text"), true) + field("المسؤول", input("co-owner")) + field("الموعد", input("co-due", "date"))
      + '<button type="button" class="btn small" data-co="add">أضف</button></div></div>' + datalist(who)
      + '<div class="card"><div class="sa-form">' + field("المسؤول", '<select id="co-filter"><option value="">الجميع</option><option value="-"' + (owner === "-" ? " selected" : "") + ">بلا مسؤول</option>" + who.map((n) => "<option" + (n === owner ? " selected" : "") + ">" + esc(n) + "</option>").join("") + "</select>")
      + (owner && owner !== "-" ? '<button type="button" class="btn secondary small" data-co="copy">📋 انسخ مهامه لواتساب</button>' : "") + (srcPick ? '<button type="button" class="btn secondary small" data-co="src" data-src="">' + SRC.find((x) => x[0] === srcPick)[1] + " فقط — اعرض الكل</button>" : "") + "</div>"
      + (list.length ? table("co-list", ["المصدر", "المطلوب", "المسؤول", "الموعد", ""], list.map((x) => "<tr" + (x.due && x.due < day ? ' class="sa-warn"' : "") + "><td>" + x.src + "</td><td>" + esc(x.text) + "</td><td>" + esc(x.owner || "—") + "</td><td>" + dmy(x.due) + "</td><td>"
        + (x.kind === "registry" ? '<a class="btn secondary small" href="#registry">افتح السجل</a>' : '<button type="button" class="btn secondary small" data-co="done" data-kind="' + x.kind + '" data-id="' + esc(x.id) + '" data-name="' + esc(x.name || "") + '">✓ تم</button>') + "</td></tr>").join("")) : '<p class="cc-note">لا تكليفات مفتوحة.</p>') + "</div>"
      + '<div class="card"><h3>المهام المتكررة</h3><p class="cc-note">تعرّفها مرة، فتظهر في موعدها إلى أن تعلّمها «تم».</p><div class="sa-form">'
      + field("المطلوب", input("co-r-text"), true) + field("المسؤول", input("co-r-owner"))
      + field("التكرار", '<select id="co-r-freq"><option value="weekly">أسبوعياً</option><option value="monthly">شهرياً</option><option value="daily">كل يوم دوام</option></select>')
      + field("اليوم", '<select id="co-r-wd">' + [6, 0, 1, 2, 3, 4].map((i) => '<option value="' + i + '"' + (i === 4 ? " selected" : "") + ">" + WD[i] + "</option>").join("") + "</select>")
      + field("يوم الشهر", '<input type="number" id="co-r-md" min="1" max="28" value="1">')
      + '<button type="button" class="btn small" data-co="routine">أضف</button></div>'
      + (routines.length ? table("co-routines", ["المطلوب", "المسؤول", "التكرار", "آخر إنجاز", ""], routines.map((r) => "<tr><td>" + esc(r.text) + "</td><td>" + esc(r.owner || "—") + "</td><td>" + freqText(r) + "</td><td>" + dmy(r.done) + '</td><td><button type="button" class="btn secondary small" data-co="delroutine" data-id="' + esc(r.id) + '">حذف</button></td></tr>').join("")) : "") + "</div>";
  }
  /* رسالة لمن تكرر غيابه، ورسالة لمدرب المسار بأسماء من يحتاجون متابعة */
  const shortName = (n) => String(n || "").trim().split(/\s+/).slice(0, 2).join(" ");
  const absentMsg = (e, thr) => "السلام عليكم " + shortName(e.name) + "،\nنفتقد حضوركم في تدريب " + (e.track || "المسار") + ": عدد أيام الغياب المسجّلة " + e.count + (e.lastAbsent ? "، آخرها " + dmy(e.lastAbsent) : "") + ".\n"
    + (e.count > thr ? "تجاوز الغياب الحد المسموح (" + thr + ")، ونرجو التواصل معنا اليوم لمعرفة السبب." : "الحد المسموح " + thr + "، ونرجو الانتظام في الحضور، أو إبلاغنا مسبقاً عند وجود عذر.") + "\nإدارة مشروع التمكين الاقتصادي";
  const trackMsg = (track, list, thr) => "السلام عليكم،\nمتدربون في مسار " + track + " يحتاجون متابعة الحضور (الحد المسموح " + thr + "):\n" + list.map((e, i) => i + 1 + ". " + e.name + " — غياب " + e.count + (e.streak >= 2 ? "، منها " + e.streak + " متتالية حتى آخر جلسة" : "")).join("\n") + "\nنرجو التواصل معهم وإفادتنا.";
  function nearHtml(rk) {
    const near = rk.near || [], all = rk.list.concat(near), tracks = [...new Set(all.map((e) => e.track).filter(Boolean))];
    return '<div class="card"><h3>تنبيه مبكر: اقتربوا من الحد (' + near.length + ')</h3><p class="cc-note">بلغوا ' + rk.thr + " غيابات، أو غابوا آخر جلستين متتاليتين. تواصل معهم قبل أن يتجاوزوا الحد.</p>"
      + (near.length ? table("co-near", ["المتدرب", "المسار", "الغياب", "متتالٍ الآن", "آخر غياب", ""], near.map((e) => "<tr><td>" + esc(e.name) + "</td><td>" + esc(e.track || "—") + "</td><td>" + e.count + "</td><td>" + (e.streak || 0) + "</td><td>" + dmy(e.lastAbsent) + '</td><td><button type="button" class="btn secondary small" data-co="absmsg" data-key="' + esc(riskKey(e)) + '">📋 رسالة له</button></td></tr>').join("")) : "<p>✔ لا أحد.</p>")
      + (tracks.length ? '<h4>رسالة لمدرب المسار</h4><div class="btn-row">' + tracks.map((t) => '<button type="button" class="btn secondary small" data-co="trackmsg" data-name="' + esc(t) + '">📋 ' + esc(t) + " (" + all.filter((e) => e.track === t).length + ")</button>").join("") + "</div>" : "") + "</div>";
  }
  function absentHtml() {
    const rk = risk(), day = safe(() => App.trackStats.dayHtml(), "");
    if (!rk) return day + '<div class="card"><p>لا قراءة حضور محفوظة. اقرأ الحضور من «أوامر نظام المركز»، ثم ارجع إلى هنا.</p><a class="btn secondary small" href="#center">أوامر نظام المركز</a></div>';
    const list = rk.list.slice().sort((a, b) => needsCall(b) - needsCall(a) || b.count - a.count);
    return day + safe(() => App.trackStats.absentHtml(rk), "") + nearHtml(rk) + '<div class="card"><h3>من تجاوزوا حد الغياب (أكثر من ' + rk.thr + ")</h3><p class=\"cc-note\">من قراءة " + esc(rk.ago) + " — العدد " + list.length + "، لم تتابع منهم " + list.filter(needsCall).length + ".</p>"
      + (list.length ? table("co-absent", ["المتدرب", "المسار", "الغياب", "آخر غياب", "آخر إجراء", "سجّل متابعة"], list.map((e) => {
        const l = lastOf(e);
        return "<tr" + (needsCall(e) ? ' class="sa-warn"' : "") + "><td>" + esc(e.name) + "</td><td>" + esc(e.track || "—") + "</td><td>" + e.count + "</td><td>" + dmy(e.lastAbsent) + "</td><td>" + (l ? esc(l.what) + "<br><small>" + dmy(l.at) + (l.note ? " — " + esc(l.note) : "") + "</small>" : "—")
          + '</td><td class="co-log"><select aria-label="الإجراء">' + ACTIONS.map((a) => "<option>" + a + "</option>").join("") + '</select><input type="text" placeholder="ملاحظة" aria-label="ملاحظة"><button type="button" class="btn secondary small" data-co="absent" data-key="' + esc(riskKey(e)) + '">سجّل</button><button type="button" class="btn secondary small" data-co="absmsg" data-key="' + esc(riskKey(e)) + '">📋 رسالة له</button></td></tr>';
      }).join("")) : "<p>✔ لا أحد تجاوز الحد.</p>") + "</div>";
  }
  /* مربعات المشكلات: لكل حالة عددها وعمرها وما ينقصها */
  let issuePick = "";
  const ISSUE_C = { open: ["#b91c1c", "#991b1b"], raised: ["#9a3412", "#7c2d12"], solved: ["#166534", "#14532d"] };
  function issueStats(list, day) {
    const gap = (a, b) => Math.max(0, Math.round((at(String(b).slice(0, 10)) - at(String(a).slice(0, 10))) / 86400000)), blank = (v) => !String(v || "").trim();
    return Object.keys(ISSUE).map((k) => {
      const l = list.filter((x) => (ISSUE[x.status] ? x.status : "open") === k), fresh = l.filter((x) => x.date && gap(x.date, day) < 7).length, t = l.filter((x) => x.date && x.solvedAt).map((x) => gap(x.date, x.solvedAt)), ages = l.filter((x) => x.date).map((x) => gap(x.date, day));
      return { k, n: l.length, fresh, old: l.length - fresh, noOwner: l.filter((x) => blank(x.owner)).length, noAction: l.filter((x) => blank(x.action)).length, days: k === "solved" ? (t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : null) : ages.length ? Math.max(...ages) : null };
    });
  }
  const dayWord = (n) => (n == null ? "—" : n === 0 ? "أقل من يوم" : n === 1 ? "يوم" : n === 2 ? "يومان" : n <= 10 ? n + " أيام" : n + " يوماً");
  function issueTiles(all) {
    const l = issueStats(all, today());
    return '<section class="card ts" id="issue-stats"><h3>المشكلات حسب حالتها</h3><small class="ts-note">اضغط مربعاً لعرض مشكلاته</small><ul class="ts-grid">'
      + l.map((x) => tile({ title: ISSUE[x.k], a: ISSUE_C[x.k][0], b: ISSUE_C[x.k][1], n: x.n, unit: "من المشكلات", pct: (x.n / (all.length || 1)) * 100, b1: ["آخر 7 أيام", x.fresh], b2: ["أقدم من ذلك", x.old], b3: ["بلا مسؤول", x.noOwner], b4: ["بلا إجراء", x.noAction], last: [x.k === "solved" ? "متوسط مدة الحل" : "أقدمها منذ", dayWord(x.days)], act: "isrc", key: x.k, on: issuePick === x.k })).join("")
      + '</ul><p class="ts-total">المجموع <b>' + all.length + "</b> · لم تُحل <b>" + (l[0].n + l[1].n) + "</b></p></section>";
  }
  function issuesHtml() {
    const all = (store().coordIssues || []).slice().sort((a, b) => (a.status === "solved") - (b.status === "solved") || b.date.localeCompare(a.date));
    if (issuePick && !all.some((x) => x.status === issuePick)) issuePick = "";   // تغيّرت حالة آخرها: تعود القائمة كاملة
    const list = all.filter((x) => !issuePick || x.status === issuePick);
    return issueTiles(all) + '<div class="card"><h3>مشكلة جديدة</h3><div class="sa-form">' + field("المشكلة", input("co-i-text"), true) + field("الإجراء المتخذ", input("co-i-action"), true) + field("المسؤول", input("co-i-owner")) + field("التاريخ", input("co-i-date", "date", today()))
      + '<button type="button" class="btn small" data-co="issue">أضف</button></div></div>' + datalist(names())
      + '<div class="card">' + (issuePick ? '<div class="btn-row"><button type="button" class="btn secondary small" data-co="isrc" data-src="">«' + ISSUE[issuePick] + "» فقط — اعرض الكل</button></div>" : "") + (all.length ? table("co-issues", ["التاريخ", "المشكلة", "الإجراء", "المسؤول", "الحالة", ""], list.map((x) => "<tr><td>" + dmy(x.date) + "</td><td>" + esc(x.text) + '</td><td><input type="text" data-co-issue="action" data-id="' + esc(x.id) + '" value="' + esc(x.action) + '"></td><td>' + esc(x.owner || "—")
        + '</td><td><select data-co-issue="status" data-id="' + esc(x.id) + '">' + Object.keys(ISSUE).map((k) => '<option value="' + k + '"' + (x.status === k ? " selected" : "") + ">" + ISSUE[k] + "</option>").join("") + '</select></td><td><button type="button" class="btn secondary small" data-co="delissue" data-id="' + esc(x.id) + '">حذف</button></td></tr>').join("")) : '<p class="cc-note">لا مشكلات مسجّلة.</p>') + "</div>";
  }
  /* مربعات تقرير المنسق: ما سيحويه التقرير للفترة المختارة */
  let repFrom = "", repTo = "";
  function reportStats(from, to) {
    const day = today(), acts = safe(() => planActs(to < day ? to : day).filter((a) => a.from && a.from <= to && a.to >= from), []), n = (l, f) => l.filter(f).length;
    const staff = safe(() => App.staffAtt.perPerson(from, to), []), sum = (k) => staff.reduce((a, x) => a + (x[k] || 0), 0);
    const c = safe(() => App.dashboard.centre(), null), rk = risk(), open = followUps(day).filter((x) => x.kind !== "plan");
    const done = (store().tasks || []).filter((t) => t.done && String(t.doneAt || "").slice(0, 10) >= from && String(t.doneAt || "").slice(0, 10) <= to).length;
    const iss = (store().coordIssues || []).filter((x) => x.date >= from && x.date <= to);
    const att = c && c.tracks.filter((t) => t.attendance != null), w = att ? att.reduce((a, t) => a + t.n, 0) : 0;
    return {
      plan: { n: acts.length, done: n(acts, (a) => a.state === "done"), late: n(acts, (a) => a.state === "late"), run: n(acts, (a) => a.state === "run"), wait: n(acts, (a) => a.state === "wait" || a.state === "check") },
      staff: { n: staff.length, p: sum("p"), a: sum("a"), o: sum("o"), l: sum("l") },
      trainees: c ? { n: c.stats.students, att: w ? Math.round(att.reduce((a, t) => a + t.attendance * t.n, 0) / w) : null, noPledge: c.stats.noPledge, noSurvey: c.stats.noSurvey, over: rk ? rk.list.length : null, uncalled: rk ? rk.list.filter(needsCall).length : null } : null,
      tasks: { n: open.length, late: n(open, (x) => x.due && x.due < day), done, free: n(open, (x) => !x.owner) },
      issues: { n: iss.length, solved: n(iss, (x) => x.status === "solved"), raised: n(iss, (x) => x.status === "raised"), open: n(iss, (x) => x.status !== "solved" && x.status !== "raised"), now: openIssues().length },
    };
  }
  function reportTiles(from, to) {
    const s = reportStats(from, to), T = App.trackStats, pc = (a, b) => (b ? Math.round((a / b) * 100) : null), v = (x) => (x == null ? "—" : x);
    return T.section("report-stats", "ما سيحويه التقرير", "من " + dmy(from) + " إلى " + dmy(to) + (s.trainees ? " · المتدربون من آخر قراءة من نظام المركز" : ""), [
      T.tile({ title: "تنفيذ الخطة", a: "#4338ca", b: "#6d28d9", n: s.plan.n, unit: "نشاطاً في الفترة", pct: pc(s.plan.done, s.plan.n), boxes: [["تم", s.plan.done], ["متأخر", s.plan.late], ["جارٍ", s.plan.run], ["لم يبدأ أو لم يُؤكَّد", s.plan.wait]], last: ["نسبة الإنجاز", s.plan.n ? pc(s.plan.done, s.plan.n) + "%" : "—"] }),
      T.tile({ title: "دوام الموظفين", a: "#115e59", b: "#065f46", n: s.staff.n, unit: "موظفاً", pct: pc(s.staff.p, s.staff.p + s.staff.a + s.staff.o), boxes: [["أيام حضور", s.staff.p], ["غياب", s.staff.a], ["إجازات", s.staff.o], ["تأخير", s.staff.l]], last: ["نسبة الحضور", s.staff.p + s.staff.a + s.staff.o ? pc(s.staff.p, s.staff.p + s.staff.a + s.staff.o) + "%" : "—"] }),
      T.tile({ title: "المتدربون", a: "#075985", b: "#1e40af", n: s.trainees ? s.trainees.n : "—", unit: "متدرباً", pct: s.trainees ? s.trainees.att : null, boxes: s.trainees ? [["الحضور", s.trainees.att == null ? "—" : s.trainees.att + "%"], ["تجاوزوا حد الغياب", v(s.trainees.over)], ["بلا تعهد", v(s.trainees.noPledge)], ["لم يعبّئوا الاستبيان", v(s.trainees.noSurvey)]] : [], last: s.trainees ? ["متغيّبون لم يُتابَعوا", v(s.trainees.uncalled)] : ["لا قراءة من نظام المركز", "—"] }),
      T.tile({ title: "المهام والمتابعات", a: "#9a3412", b: "#7c2d12", n: s.tasks.n, unit: "مفتوحة الآن", pct: s.tasks.n ? pc(s.tasks.late, s.tasks.n) : null, boxes: [["أُنجز في الفترة", s.tasks.done], ["متأخرة", s.tasks.late]], last: ["بلا مسؤول", s.tasks.free] }),
      T.tile({ title: "المشكلات", a: "#be185d", b: "#9d174d", n: s.issues.n, unit: "سُجّلت في الفترة", pct: s.issues.n ? pc(s.issues.solved, s.issues.n) : null, boxes: [["حُلّت", s.issues.solved], ["رُفعت للإدارة", s.issues.raised], ["مفتوحة", s.issues.open]], last: ["المفتوح الآن من كل الفترات", s.issues.now] }),
    ]);
  }
  function reportHtml() {
    const day = today(), from = repFrom || addDays(day, -6), to = repTo || day;
    return safe(() => reportTiles(from, to), "") + '<div class="card"><h3>تقرير المنسق</h3><p class="cc-note">يجمع تنفيذ الخطة، ودوام الموظفين، والمتدربين والمتغيّبين من آخر قراءة محفوظة، والمقارنة الأسبوعية، والمهام المفتوحة، والتقارير الناقصة، وسجل المشكلات.</p><div class="sa-form">'
      + field("من", input("co-from", "date", from)) + field("إلى", input("co-to", "date", to)) + "</div>"
      + '<label class="field"><span>ملاحظات إضافية (تُحفظ)</span><textarea id="co-notes" rows="4">' + esc(store().coordNotes || "") + "</textarea></label>"
      + '<button type="button" class="btn" data-co="report">⤓ تقرير Word</button></div>';
  }
  function render() {
    const host = $("co-body");
    if (!host) return;
    if (!host.dataset.bound) { host.dataset.bound = "1"; host.addEventListener("click", onClick); host.addEventListener("change", onChange); }
    safe(() => record());
    const TABS = [["today", "ما يحتاجني اليوم", todayHtml], ["follow", "المتابعة", followHtml], ["absent", "المتغيّبون", absentHtml], ["issues", "المشكلات", issuesHtml], ["report", "تقرير المنسق", reportHtml]]
      .concat([["lifeskills", "المهارات الحياتية", App.lifeSkills], ["trainee", "ملف المتدرب", App.traineeFile], ["close", "إقفال المرحلة", App.stageClose], ["gather", "سجل الجلب", App.gatherLog], ["backup", "النسخ الاحتياطية", App.backupBox]].filter((x) => x[2]).map(([k, t, mod]) => [k, t, () => safe(() => mod.html(), '<div class="card"><p>تعذّر عرض هذا القسم.</p></div>')]));
    host.innerHTML = '<div class="pl-bar">' + TABS.map(([k, t]) => '<button type="button" class="btn' + (tab === k ? "" : " secondary") + '" data-co-tab="' + k + '">' + t + "</button>").join("") + '<button type="button" class="btn secondary" data-co="popout" title="تبقى فوق باقي النوافذ وتتجدد">🗗 نافذة اليوم</button></div>'
      + TABS.find((t) => t[0] === tab)[2]();
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); App.ui.toast("نُسخت الرسالة، الصقها في واتساب"); }
    catch (err) { window.prompt("انسخ الرسالة:", text); }
  }
  const val = (id) => $(id).value.trim();
  async function onClick(e) {
    const goto = e.target.closest("[data-co-goto], [data-co-tab]");
    if (goto) { e.preventDefault(); tab = goto.dataset.coTab || goto.dataset.coGoto; return void render(); }
    const b = e.target.closest("[data-co]");
    if (!b) return;
    const act = b.dataset.co, id = b.dataset.id;
    if (act === "add") {
      if (!val("co-text")) return void $("co-text").focus();
      addTask(val("co-text"), val("co-owner"), val("co-due")); srcPick = "";   // ليظهر الجديد في القائمة
      App.ui.toast("أُضيف التكليف");
    } else if (act === "routine") {
      if (!val("co-r-text")) return void $("co-r-text").focus();
      const freq = val("co-r-freq");
      addRoutine(val("co-r-text"), val("co-r-owner"), freq, freq === "monthly" ? Math.min(28, Math.max(1, +val("co-r-md") || 1)) : val("co-r-wd"));
    } else if (act === "issue") {
      if (!val("co-i-text")) return void $("co-i-text").focus();
      addIssue(val("co-i-text"), val("co-i-owner"), val("co-i-action"), val("co-i-date")); issuePick = "";   // ليظهر الجديد في القائمة
    } else if (act === "done") finish(b.dataset.kind, id, b.dataset.name);
    else if (act === "snooze") snooze(b.dataset.key);
    else if (act === "popout") { if (App.todayWindow) App.todayWindow.open(); }
    else if (act === "src" || act === "isrc") {
      const k = b.dataset.src; if (act === "src") srcPick = k === srcPick ? "" : k; else issuePick = k === issuePick ? "" : k;
      render();
      const f = document.querySelector('#co-body .btn[data-co="' + act + '"]') || document.querySelector("#co-body .ts-open"); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: "center", behavior: "smooth" }); }
      return;
    }
    else if (act === "absent") { const td = b.closest("td"); logAbsent(b.dataset.key, td.querySelector("select").value, td.querySelector("input").value.trim()); }
    else if (act === "delroutine" || act === "delissue") {
      if (!window.confirm("حذف هذا البند؟")) return;
      const k = act === "delroutine" ? "coordRoutines" : "coordIssues";
      store()[k] = listOf(k).filter((x) => x.id !== id);
      save();
    } else if (act === "copy") return copy(messageFor(owner));
    else if (act === "digest") return copy(digest());
    else if (act === "absmsg" || act === "trackmsg") {
      const rk = risk(); if (!rk) return;
      const all = rk.list.concat(rk.near || []), e1 = all.find((x) => riskKey(x) === b.dataset.key);
      return copy(act === "trackmsg" ? trackMsg(b.dataset.name, all.filter((x) => x.track === b.dataset.name), rk.thr) : absentMsg(e1, rk.thr));
    }
    else if (act === "report") {
      const from = val("co-from"), to = val("co-to");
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
    else if ((el.id === "co-from" || el.id === "co-to") && el.value) { if (el.id === "co-from") repFrom = el.value; else repTo = el.value; const r = $("report-stats"); if (r) r.outerHTML = safe(() => reportTiles(repFrom || addDays(today(), -6), repTo || today()), ""); }
    else if (el.id === "co-notes") { store().coordNotes = el.value; save(); }
    else if (el.dataset.coIssue) { setIssue(el.dataset.id, el.dataset.coIssue, el.value); if (el.dataset.coIssue === "status") render(); }
  }

  /* القراءة المحفوظة تُسترجع بعد فتح الصفحة: أعد الرسم حين تصل */
  document.addEventListener("tamkeen:att-brief", () => { const v = $("view-coord"); if (v && v.classList.contains("active")) render(); });

  document.addEventListener("tamkeen:gather-log", () => { const v = $("view-coord"); if (v && v.classList.contains("active") && (tab === "gather" || tab === "today")) render(); });

  App.coord = { go: (k) => { tab = k; render(); }, absentMsg, trackMsg, render, needs, digest, followUps, followStats, issueStats, reportStats, addTask, addRoutine, addIssue, setIssue, logAbsent, needsCall, occurrence, record, compare, snooze, finish, messageFor, report };
})(window.App = window.App || {});
