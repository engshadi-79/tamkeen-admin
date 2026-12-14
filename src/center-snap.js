/* أرقام المتدربين للوحتين، من قراءات «أوامر نظام المركز» التي يجريها المستخدم بضغطته.
   تُحفظ أعداداً لكل مسار بلا أسماء، فتبقى بعد قراءة أداة أخرى وتظهر على بقية أجهزته. */
(function (App) {
  const PARTS = ["att", "pledge", "survey"];
  const saved = () => App.store.get().centerSummary || {};

  /* يضمّ ما في القراءات الحالية: كل جزء يحلّ محل سابقه إن كان أحدث منه */
  function absorb(fresh) {
    const old = saved();
    const newer = PARTS.filter((k) => fresh && fresh[k] && (!old[k] || fresh[k].at > old[k].at));
    if (!newer.length) return old;
    const next = Object.assign({}, old);
    newer.forEach((k) => { next[k] = fresh[k]; });
    App.store.get().centerSummary = next;
    App.store.save();
    return next;
  }

  /* شكل جاهز للعرض: {at, dates, stats, tracks:[{track, n, attendance, pledgePct, surveyPct}]} */
  function summary() {
    let fresh = null;
    try { fresh = App.centerCmd && App.centerCmd.trainees ? App.centerCmd.trainees() : null; } catch (e) { console.warn("center-snap", e); }
    const s = absorb(fresh);
    const dates = {};
    PARTS.forEach((k) => { dates[k] = s[k] ? s[k].at.slice(0, 10) : ""; });
    const names = [...new Set(PARTS.flatMap((k) => Object.keys((s[k] || {}).tracks || {})))];
    const done = (part, name) => {
      const t = s[part] && s[part].total[name];
      return t ? Math.max(0, 100 - (((s[part].tracks[name] || 0) / t) * 100)) : null;
    };
    const tracks = names.map((name) => ({
      track: name,
      n: (s.pledge && s.pledge.total[name]) || (s.survey && s.survey.total[name]) || (s.att && s.att.total[name]) || 0,
      attendance: s.att && s.att.tracks[name] != null ? s.att.tracks[name] : null,
      pledgePct: done("pledge", name),
      surveyPct: done("survey", name),
    })).sort((a, b) => b.n - a.n);
    const mean = (list) => { const l = list.filter((t) => t.attendance != null), n = l.reduce((x, t) => x + t.n, 0); return n ? l.reduce((x, t) => x + t.attendance * t.n, 0) / n : null; };
    const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
    return {
      at: Object.values(dates).sort().pop() || "",
      dates,
      tracks,
      stats: {
        attendance: mean(tracks),
        students: tracks.reduce((a, t) => a + t.n, 0),
        noPledge: s.pledge ? sum(s.pledge.tracks) : 0,
        noSurvey: s.survey ? sum(s.survey.tracks) : 0,
      },
    };
  }

  App.centerSnap = { summary, absorb };
})(window.App = window.App || {});
