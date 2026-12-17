/* ملف المتدرب: بحث بالاسم أو الهوية أو الجوال يجمع ما في الموقع عنه في بطاقة واحدة:
   كشف المستفيدين، وآخر قراءة حضور، وآخر قراءة نواقص، ومتابعات الغياب. لا يقرأ من نظام المركز. */
(function (App) {
  "use strict";
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const digits = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "");
  const norm = (s) => String(s == null ? "" : s).replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  const trk = (t) => norm(String(t || "").replace(/\s*المرحلة.*$/, "").replace(/^مسار\s*/, ""));
  const dmy = (s) => { if (!s || s === "—") return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };
  const store = () => App.store.get();
  const FLAGS = { pre: "الاستبيان القبلي", post: "الاستبيان البعدي", impact: "استبيان قياس الأثر", pledge: "التعهد", noPhone: "جوال صالح", noGroup: "مجموعة" };
  const state = { q: "", pick: "", track: "" };

  function center() {
    const c = App.centerCmd; if (!c) return {};
    const snap = (c._snap && c._snap.get && c._snap.get()) || {}, data = snap.data || {}, st = c.state || {};
    return { att: (st.att && st.att.out) || data.att, mis: (st.mis && st.mis.out) || data.mis, thr: Number((st.att && st.att.thr) || 3) };
  }
  /* كل الأشخاص المعروفين. الدمج بالهوية أو الجوال، ثم بالاسم مع المسار؛ وعند التشابه بلا دليل يبقون منفصلين */
  function people() {
    const s = store(), cols = ((s.rosterMeta || {}).columns || []), col = (re, not) => (cols.find((c) => re.test(String(c.label || c.key)) && !(not && not.test(String(c.label || c.key)))) || {}).key;
    const K = { name: col(/الاسم|اسم/, /مدرب|مسار|مجموع/), id: col(/هوية/), phone: col(/جوال|هاتف|موبايل/), track: col(/المسار/), group: col(/المجموعة/), stage: col(/المرحلة/) };
    const out = [], byId = {}, byName = {};
    const put = (x) => { x.key = "p" + out.length; out.push(x); if (x.id) byId[x.id] = x; (byName[norm(x.name)] = byName[norm(x.name)] || []).push(x); return x; };
    (s.roster || []).forEach((r) => {
      const v = r.values || {}, name = String(v[K.name] || "").trim(); if (!name) return;
      put({ name, id: digits(v[K.id]), phone: digits(v[K.phone]), track: String(v[K.track] || ""), group: String(v[K.group] || ""), stage: String(v[K.stage] || ""), roster: cols.map((c) => [c.label || c.key, String(v[c.key] == null ? "" : v[c.key]).trim()]).filter((x) => x[1]) });
    });
    const find = (x) => {
      const id = digits(x.id); if (id && byId[id]) return byId[id];
      const same = (byName[norm(x.name)] || []).filter((p) => !(id && p.id && p.id !== id));
      const ph = digits(x.phone), near = same.filter((p) => (ph && p.phone && ph.slice(-9) === p.phone.slice(-9)) || (trk(p.track) && trk(p.track) === trk(x.track)));
      return near.length === 1 ? near[0] : !near.length && same.length === 1 && (!trk(same[0].track) || !trk(x.track)) ? same[0] : null;
    };
    const c = center();
    ((c.att && c.att.students) || []).forEach((e) => { const p = find(e) || put({ name: e.name || "", id: "", phone: "", track: e.track || "", group: e.group || "", stage: "" }); p.att = e; if (e.stu) p.stu = e.stu; if (!p.group) p.group = e.group || ""; });
    ((c.mis && c.mis.rows) || []).forEach((e) => { const p = out.find((y) => e.stu && y.stu === e.stu) || find(e) || put({ name: e.name || "", id: digits(e.id), phone: digits(e.phone), track: e.track || "", group: e.group || "", stage: e.stage || "" }); p.mis = e; if (e.stu) p.stu = e.stu; if (!p.phone) p.phone = digits(e.phone); if (!p.id) p.id = digits(e.id); });
    const log = s.absentLog || {};
    out.forEach((p) => { const l = (p.stu && log[p.stu]) || log[p.name + "|" + ((p.att || {}).track || p.track)]; if (l) p.log = l; });
    return out;
  }
  function search(q, list) {
    const l = list || people(), t = norm(q), d = digits(q);
    if (t.length < 2) return [];
    if (d.length >= 4) return l.filter((p) => [p.id, p.phone, digits(p.stu)].some((x) => x && x.includes(d)));
    const words = t.split(" ");
    return l.filter((p) => { const n = norm(p.name); return words.every((w) => n.includes(w)); });
  }
  /* ما ينقصه بصيغة واضحة */
  function missing(p) {
    const c = center(), m = c.mis; if (!m) return null;
    if (p.mis) return Object.keys(p.mis.flags || {}).length ? Object.keys(p.mis.flags).map((k) => FLAGS[k] || k) : [m.kind === "pledge" ? FLAGS.pledge : FLAGS[m.kind] || "ناقص في آخر قراءة"];
    return [];
  }
  const misScope = () => { const m = center().mis; if (!m) return ""; const k = m.picks && m.picks.length ? m.picks : m.kind === "all" || m.kind === "risk" ? ["pre", "post", "impact", "pledge"] : [m.kind]; return k.map((x) => FLAGS[x] || "").filter(Boolean).join("، "); };
  const stamp = (o) => { const d = o && new Date(o.at); return d && !isNaN(d) ? dmy(d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate()) : ""; };
  const count = (e) => (e.absent || 0);
  function facts(p) {
    const c = center(), m = missing(p), e = p.att;
    return {
      base: [["الاسم", p.name], ["رقم الهوية", p.id], ["الجوال", p.phone], ["رقم الطالب", p.stu], ["المسار", p.track], ["المجموعة", p.group], ["المرحلة", p.stage]].filter((x) => x[1]),
      extra: (p.roster || []).filter(([l, v]) => ![p.name, p.track, p.group, p.stage].includes(v) && !/هوية|جوال|هاتف/.test(l)),
      att: e ? [["حاضر", e.present || 0], ["متأخر", e.late || 0], ["غائب", count(e)], ["بعذر", e.excused || 0], ["الجلسات", e.sessions || 0], ["آخر غياب", dmy(e.lastAbsent)], ["أطول غياب متتالٍ", e.maxStreak || 0]] : null,
      attNote: c.att ? (e ? "من قراءة " + stamp(c.att) + (count(e) > c.thr ? " — تجاوز حد الغياب (" + c.thr + ")" : count(e) === c.thr ? " — وصل إلى حد الغياب (" + c.thr + ")" : "") : "لم يظهر في آخر قراءة حضور (" + stamp(c.att) + ").") : "لا قراءة حضور محفوظة على هذا الجهاز.",
      mis: m, misNote: m ? "من قراءة " + stamp(c.mis) + " — تشمل: " + misScope() : "لا قراءة نواقص محفوظة على هذا الجهاز.",
      log: p.log || [],
    };
  }
  function blocks(p) {
    const f = facts(p), T = (heads, rows) => ({ kind: "table", headers: heads, rows: rows.map((r) => r.map(String)), sizePt: 14 });
    const out = [{ kind: "title", text: "ملف المتدرب" }, T(["البند", "البيان"], f.base.concat(f.extra)), { kind: "bold", text: "الحضور" }];
    if (f.att) out.push(T(f.att.map((x) => x[0]), [f.att.map((x) => x[1])]));
    out.push({ kind: "para", text: f.attNote }, { kind: "bold", text: "الاستبيانات والتعهدات" }, { kind: "para", text: f.mis ? (f.mis.length ? "ينقصه: " + f.mis.join("، ") + "." : "لا ينقصه شيء مما شملته القراءة.") + " " + f.misNote : f.misNote });
    if (f.log.length) out.push({ kind: "bold", text: "متابعات الغياب" }, T(["التاريخ", "الإجراء", "الملاحظة"], f.log.map((l) => [dmy(l.at), l.what, l.note || "—"])));
    return out;
  }
  function card(p) {
    const f = facts(p), dl = (l) => '<dl class="tf-dl">' + l.map((x) => "<div><dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + "</dd></div>").join("") + "</dl>";
    return '<div class="card tf-card" id="tf-card"><div class="cd-head"><h3>' + esc(p.name) + '</h3><button type="button" class="btn secondary small" data-tf="back">رجوع للنتائج</button></div>' + dl(f.base.slice(1).concat(f.extra))
      + "<h4>الحضور</h4>" + (f.att ? dl(f.att) : "") + '<p class="cc-note">' + esc(f.attNote) + "</p>"
      + "<h4>الاستبيانات والتعهدات</h4>" + (f.mis ? (f.mis.length ? '<p class="cc-alert warn">ينقصه: ' + esc(f.mis.join("، ")) + "</p>" : "<p>✓ لا ينقصه شيء مما شملته القراءة.</p>") : "") + '<p class="cc-note">' + esc(f.misNote) + "</p>"
      + (f.log.length ? "<h4>متابعات الغياب</h4><ul>" + f.log.slice().reverse().map((l) => "<li>" + dmy(l.at) + " — " + esc(l.what) + (l.note ? " — " + esc(l.note) : "") + "</li>").join("") + "</ul>" : "")
      + '<div class="btn-row"><button type="button" class="btn secondary small" data-tf="word">تنزيل Word</button><button type="button" class="btn secondary small" data-tf="live">ملفه الحيّ من نظام المركز</button></div></div>';
  }
  /* متدربو مسار في المرحلة المعروضة بالمربعات؛ من لا تُعرف مرحلته يبقى في القائمة */
  const STG = ["الاولي", "الثانيه", "الثالثه"], stg = (v) => STG.find((w) => norm(v).includes(w)) || "";
  const ofTrack = (t, stage, list) => (list || people()).filter((p) => trk(p.track) === trk(t) && (!stg(stage) || !stg(p.stage) || stg(p.stage) === stg(stage)));
  function results() {
    const all = people(), p = state.pick && all.find((x) => x.key === state.pick && x.name === state.name);
    if (p) return card(p);
    if (norm(state.q).length < 2) {
      if (!state.track) return '<p class="cc-note">يبحث في ' + all.length + " متدرباً من كشف المستفيدين وآخر القراءات المحفوظة على هذا الجهاز. أو اضغط مربع مسار لعرض متدربيه.</p>" + (App.trackStats ? App.trackStats.html(true) : "");
      const st = App.trackStats ? App.trackStats.stage() : "", m = ofTrack(state.track, st, all).sort((a, b) => a.name.localeCompare(b.name, "ar"));
      return '<div class="card"><div class="cd-head"><h3>' + esc(state.track) + (st ? " — " + esc(st) : "") + '</h3><button type="button" class="btn secondary small" data-tf="tracks">كل المسارات</button></div>'
        + (m.length ? '<p class="cc-note">' + m.length + " متدرباً من كشف المستفيدين وآخر القراءات المحفوظة على هذا الجهاز. قد يختلف العدد عن المربع، فأعداده من نظام المركز.</p>" + table(m) : "<p>لا متدربين محفوظين من هذا المسار على هذا الجهاز. اقرأ الحضور من «أوامر نظام المركز»، أو استورد كشف المستفيدين، ثم ارجع إلى هنا.</p>") + "</div>";
    }
    const l = search(state.q, all);
    if (!l.length) return "<p>لا نتيجة. جرّب جزءاً من الاسم، أو آخر أرقام الهوية أو الجوال.</p>";
    return '<p class="cc-note">' + l.length + " نتيجة" + (l.length > 30 ? "، تظهر أول 30" : "") + '.</p>' + table(l.slice(0, 30));
  }
  function table(l) {
    return '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="tf-list"><thead><tr><th>الاسم</th><th>المسار</th><th>المرحلة</th><th>الغياب</th><th>ينقصه</th><th></th></tr></thead><tbody>'
      + l.map((x) => { const m = missing(x); return "<tr><td>" + esc(x.name) + "</td><td>" + esc(x.track || "—") + "</td><td>" + esc(x.stage || "—") + "</td><td>" + (x.att ? count(x.att) : "—") + "</td><td>" + (m ? (m.length ? esc(m.join("، ")) : "✓") : "—") + '</td><td><button type="button" class="btn secondary small" data-tf="open" data-key="' + x.key + '" data-name="' + esc(x.name) + '">افتح الملف</button></td></tr>'; }).join("") + "</tbody></table></div>";
  }
  const html = () => '<div class="card"><h3>ملف المتدرب</h3><label class="field"><span>الاسم أو رقم الهوية أو الجوال</span><input type="search" id="tf-q" autocomplete="off" value="' + esc(state.q) + '"></label></div><div id="tf-out">' + results() + "</div>";
  const paint = () => { const o = document.getElementById("tf-out"); if (o) o.innerHTML = results(); };
  let timer = 0;
  document.addEventListener("input", (e) => { if (e.target.id !== "tf-q") return; state.q = e.target.value; state.pick = ""; clearTimeout(timer); timer = setTimeout(paint, 180); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-tf]"); if (!b) return;
    const act = b.dataset.tf;
    if (act === "open") { state.pick = b.dataset.key; state.name = b.dataset.name; paint(); }
    else if (act === "track" || act === "tracks") {
      state.track = act === "track" ? b.dataset.name : ""; state.pick = ""; state.q = ""; const q = document.getElementById("tf-q"); if (q) q.value = "";
      paint(); const f = document.querySelector(act === "track" ? '#tf-out [data-tf="tracks"]' : "#tf-out .ts-open"); if (f) f.focus();
    } else if (act === "back") { state.pick = ""; paint(); }
    else {
      const p = people().find((x) => x.key === state.pick); if (!p) return;
      if (act === "word") App.docRender.exportWord(blocks(p), "ملف المتدرب " + p.name);
      else { App.centerCmd.state.stu.q = p.id || p.stu || p.name; location.hash = "center"; setTimeout(() => App.centerCmd.openMode("student"), 60); App.ui.toast("اضغط زر البحث لقراءة ملفه من نظام المركز"); }
    }
  });
  App.traineeFile = { html, people, search, ofTrack, facts, _state: state, open: (q) => { state.q = q; state.track = ""; state.pick = ""; } };
})(window.App = window.App || {});
