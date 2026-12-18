/* نسخة احتياطية أسبوعية بضغطة، واسترجاع تقرير واحد من ملف نسخة دون المساس بغيره. */
(function (App) {
  "use strict";
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));
  const KEY = "tamkeen-admin:backup-at";
  const state = { list: [], name: "" };
  function lastAt() { let l = 0; try { l = Number(localStorage.getItem(KEY)) || 0; } catch (e) { /* */ } return l; }
  const age = () => { const t = lastAt(); return t ? Math.floor((Date.now() - t) / 864e5) : null; };
  async function download() {
    if (!window.JSZip) return App.ui.toast("مكتبة الضغط غير محمّلة");
    const z = new window.JSZip(), day = App.ui.todayISO(), data = App.store.get();
    z.file("البيانات-الكاملة.json", App.store.exportJSON());
    z.file("التقارير-الإدارية.json", JSON.stringify(data.admArchive || {}, null, 1));
    z.file("اقرأني.txt", "نسخة مساعد تمكين بتاريخ " + day + "\r\nلاسترجاع تقرير واحد: لوحة المنسق ← النسخ الاحتياطية ← اختر هذا الملف.\r\nفيها بيانات شخصية للمتدربين والموظفين: احفظها في مكان آمن.");
    App.ui.download("نسخة احتياطية - تمكين - " + day + ".zip", await z.generateAsync({ type: "blob", compression: "DEFLATE" }));
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* */ }
    App.ui.toast("نُزّلت النسخة الاحتياطية");
    if (App.coord) App.coord.render();
  }
  /* يقرأ ملف النسخة (zip أو json) ويستخرج تقاريره */
  async function readFile(file) {
    let text;
    if (/\.zip$/i.test(file.name)) {
      const z = await window.JSZip.loadAsync(await file.arrayBuffer());
      const f = z.file(/(البيانات-الكاملة|النسخة-الكاملة)\.json$/)[0] || z.file(/التقارير-الإدارية\.json$/)[0];
      if (!f) throw new Error("لا بيانات في هذا الملف");
      text = await f.async("string");
    } else text = await file.text();
    const j = JSON.parse(text), root = j.data || j, A = root.admArchive || root;
    const now = App.admReports._core.ARCH(), names = {}; App.admReports.TPLS.forEach((t) => { names[t.id] = t.t; });
    return Object.keys(A).filter((k) => /^[A-Z]{2}-F\d\d\w?\|/.test(k) && A[k] && A[k].d).map((k) => {
      const e = A[k], cur = now[k], same = cur && JSON.stringify([cur.d.head, cur.d.fields, cur.d.tables]) === JSON.stringify([e.d.head, e.d.fields, e.d.tables]);
      return { key: k, e, title: (names[e.id] || e.id) + " — " + e.date, st: !cur ? "محذوف" : same ? "مطابق" : "مختلف" };
    }).sort((a, b) => b.e.date.localeCompare(a.e.date));
  }
  function restore(key) {
    const x = state.list.find((y) => y.key === key); if (!x) return;
    if (!window.confirm("استرجاع «" + x.title + "» من النسخة؟" + (x.st === "مختلف" ? " سيحلّ محل التقرير الحالي، والحالي يبقى في سجل التعديلات." : "") + " لا يتغيّر أي تقرير آخر.")) return;
    const c = App.admReports._core, at = Date.now(), d = JSON.parse(JSON.stringify(x.e.d)); d.applied = String(at); delete d._arch;
    c.ARCH()[key] = { id: x.e.id, date: x.e.date, savedAt: at, d };
    c.save(); x.st = "مطابق";
    App.ui.toast("استُرجع التقرير"); App.coord.render();
  }
  function html() {
    const a = age(), l = state.list.filter((x) => x.st !== "مطابق");
    const T = App.trackStats, s = App.store.get(), A = s.admArchive || {}, keys = Object.keys(A).filter((k) => A[k] && A[k].d), ap = keys.filter((k) => App.admReports && App.admReports._core.isApproved(A[k].d)).length;
    const tasks = s.tasks || [], reg = s.registry || [], fresh = a != null && a < 7;
    const tiles = T ? T.section("backup-stats", "ما تحفظه النسخة", "", [
      T.tile({ title: "آخر نسخة من هذا الجهاز", a: fresh ? "#166534" : "#b91c1c", b: fresh ? "#14532d" : "#991b1b", n: a == null ? "—" : a === 0 ? "اليوم" : a, unit: a == null ? "لم تُنزَّل بعد" : a === 0 ? "" : "يوماً مضت", pct: a == null ? 0 : Math.max(0, 100 - (a / 7) * 100), last: ["التذكير", "كل 7 أيام"] }),
      T.tile({ title: "التقارير الإدارية", a: "#4338ca", b: "#6d28d9", n: keys.length, unit: "تقريراً", pct: keys.length ? (ap / keys.length) * 100 : null, boxes: [["معتمد", ap], ["غير معتمد", keys.length - ap]] }),
      T.tile({ title: "كشف المستفيدين", a: "#075985", b: "#1e40af", n: (s.roster || []).length, unit: "سجلاً", pct: null }),
      T.tile({ title: "الوارد والصادر", a: "#115e59", b: "#065f46", n: reg.length, unit: "قيداً", pct: null, boxes: [["وارد", reg.filter((r) => r.type === "in").length], ["صادر", reg.filter((r) => r.type === "out").length]] }),
      T.tile({ title: "المهام والمحاضر", a: "#9a3412", b: "#7c2d12", n: tasks.length, unit: "مهمة", pct: tasks.length ? (tasks.filter((t) => t.done).length / tasks.length) * 100 : null, boxes: [["منجزة", tasks.filter((t) => t.done).length], ["مفتوحة", tasks.filter((t) => !t.done).length]] }),
    ]) : "";
    return tiles + '<div class="card"><h3>نسخة احتياطية أسبوعية</h3><p>' + (a == null ? "لم تُنزَّل نسخة من هذا الجهاز بعد." : a ? "آخر نسخة من هذا الجهاز قبل " + a + " يوماً." : "نُزّلت نسخة اليوم.") + " يذكّرك «ابدأ يومك» كل سبعة أيام.</p>"
      + '<button type="button" class="btn" data-bk="get">⤓ نزّل النسخة الآن</button><p class="cc-note">فيها كل بيانات الموقع والتقارير (بلا ملفات الوارد والصادر المرفقة). تحتوي بيانات شخصية، فاحفظها في مكان آمن.</p></div>'
      + '<div class="card"><h3>استرجاع تقرير واحد</h3><p class="cc-note">من سجل الخادم، أو من ملف نسخة عندك. لا يتغيّر إلا التقرير الذي تختاره.</p><div class="btn-row"><button type="button" class="btn secondary" data-bk="server">تقارير محذوفة (من الخادم)</button><label class="btn secondary">اختر ملف نسخة<input type="file" id="bk-file" accept=".zip,.json" hidden></label></div>'
      + (state.name ? "<p><b>" + esc(state.name) + "</b>: " + state.list.length + " تقريراً، منها " + l.length + " محذوف أو مختلف عن الحالي.</p>" : "")
      + (l.length ? '<div class="ar-grid-wrap"><table class="ar-grid sa-grid" id="bk-list"><thead><tr><th>التقرير</th><th>مقارنةً بالحالي</th><th></th></tr></thead><tbody>' + l.slice(0, 80).map((x) => "<tr><td>" + esc(x.title) + "</td><td>" + x.st + '</td><td><button type="button" class="btn secondary small" data-bk="one" data-key="' + esc(x.key) + '">استرجعه</button></td></tr>').join("") + "</tbody></table></div>" : "") + "</div>";
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-bk]"); if (!b) return;
    if (b.dataset.bk === "get") download();
    else if (b.dataset.bk === "one") restore(b.dataset.key);
    else if (b.dataset.bk === "server") { document.querySelector('.nav button[data-view="admreports"]').click(); App.admTabs.go("archive"); App.admHistory.open(""); }
  });
  document.addEventListener("change", async (e) => {
    if (e.target.id !== "bk-file" || !e.target.files[0]) return;
    const f = e.target.files[0];
    try { state.list = await readFile(f); state.name = f.name; } catch (x) { state.list = []; state.name = ""; App.ui.toast("تعذّرت قراءة الملف: " + (x.message || x)); }
    App.coord.render();
  });
  App.backupBox = { html, age, download, _read: readFile, _state: state };
})(window.App = window.App || {});
