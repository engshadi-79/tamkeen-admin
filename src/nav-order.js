/* ترتيب القائمة الجانبية حسب رغبة المستخدم: زر «ترتيب القائمة» يُظهر أسهماً بجانب كل صفحة،
   تنقلها لأعلى أو لأسفل، وتعبر بها إلى القسم المجاور عند بلوغ طرف القسم.
   الترتيب يُحفظ في هذا المتصفح فقط، و«الترتيب الأصلي» يعيده كما كان. */
(function (App) {
  const KEY = "tamkeen-admin:nav-order-v6";   // v6: أُلغي قسم «أدوات الملفات» وضُمّ إلى «الأدوات والإدارة» (الترتيب القديم لا يُطبَّق عليه)
  let original = null;

  const groups = () => [...document.querySelectorAll("#primary-nav > .nav-group")];
  const listOf = (g) => g.querySelector(":scope > ul");
  const viewOf = (li) => { const b = li.querySelector("button[data-view]"); return b ? b.dataset.view : ""; };
  const snapshot = () => { const o = {}; groups().forEach((g) => { o[g.dataset.group] = [...listOf(g).children].map(viewOf).filter(Boolean); }); return o; };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(snapshot())); } catch (e) { /* ممتلئ */ } };

  /* يطبّق ترتيباً: الصفحات المذكورة تُنقل إلى أقسامها بترتيبها، وما لم يُذكر (صفحة جديدة) يبقى في مكانه */
  function apply(order) {
    if (!order) return;
    groups().forEach((g) => {
      (order[g.dataset.group] || []).forEach((view) => {
        const b = document.querySelector(`#primary-nav button[data-view="${view}"]`);
        if (b) listOf(g).appendChild(b.closest("li"));
      });
    });
  }

  function move(li, dir) {
    const gs = groups();
    const gi = gs.indexOf(li.closest(".nav-group"));
    if (dir < 0) {
      if (li.previousElementSibling) li.parentNode.insertBefore(li, li.previousElementSibling);
      else if (gi > 0) { listOf(gs[gi - 1]).appendChild(li); gs[gi - 1].classList.add("open"); }
      else return;
    } else {
      if (li.nextElementSibling) li.parentNode.insertBefore(li.nextElementSibling, li);
      else if (gi < gs.length - 1) { const ul = listOf(gs[gi + 1]); ul.insertBefore(li, ul.firstChild); gs[gi + 1].classList.add("open"); }
      else return;
    }
    save();
    li.scrollIntoView({ block: "nearest" });
  }

  /* المفضلة: نجمة ★ في وضع الترتيب تثبّت الصفحة في قسم أعلى القائمة (تُحفظ في هذا المتصفح). أزرارها تضغط الزر الأصلي. */
  const FAV_KEY = "tamkeen-admin:nav-fav-v1";
  const favs = () => { try { const v = JSON.parse(localStorage.getItem(FAV_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const real = (view) => document.querySelector('#primary-nav button[data-view="' + view + '"]');
  /* الاستخدام: عدّاد ضغطات لكل صفحة في هذا المتصفح، يخفّ وزن القديم منه (يضعف إلى النصف كل أسبوعين) */
  const USE_KEY = "tamkeen-admin:nav-use-v1";
  const use = () => { try { const v = JSON.parse(localStorage.getItem(USE_KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  const score = (u, now) => (u ? u.n * Math.pow(0.5, Math.max(0, (now - u.last) / 86400000) / 14) : 0);
  function bump(view) {
    const m = use(), now = Date.now(), u = m[view] || { n: 0, last: now };
    m[view] = { n: score(u, now) + 1, last: now };          // يُثبَّت الوزن الحالي ثم يُضاف الضغط
    try { localStorage.setItem(USE_KEY, JSON.stringify(m)); } catch (e) { /* ممتلئ */ }
  }
  /* الأكثر استخداماً: من بلغ وزنه ضغطتين فأكثر، بلا المفضلة، والظاهر لهذا المستخدم فقط */
  /* صفحات المجموعة المدمجة تُعدّ مكاناً واحداً: يظهر منها أكثرها استخداماً وحده (وإلا أضاء بندان معاً) */
  const groupOf = (v) => {
    const g = App.navMerge && App.navMerge.MERGES.find((x) => x.tabs.some((t) => t[0] === v));
    return g && document.querySelector('#primary-nav button[data-merged="' + g.k + '"]') ? "merge:" + g.k : v;
  };
  function topUsed(max) {
    const m = use(), now = Date.now(), seen = new Set(favs().map(groupOf));
    return Object.keys(m).map((v) => [v, score(m[v], now)]).filter((x) => x[1] >= 1.9)
      .sort((a, b) => b[1] - a[1]).map((x) => [x[0], real(x[0])]).filter((x) => x[1] && !x[1].hidden)
      .filter((x) => { const k = groupOf(x[0]); if (seen.has(k)) return false; seen.add(k); return true; })
      .map((x) => x[1]).slice(0, max || 5);
  }
  /* يرتّب كل قسم بالأكثر استخداماً أولاً، ويبقي ترتيب من لم يُستخدم كما هو */
  function sortByUse() {
    const m = use(), now = Date.now(), snap = snapshot(), out = {};
    Object.keys(snap).forEach((g) => { out[g] = snap[g].map((v, i) => [v, i]).sort((a, b) => (score(m[b[0]], now) - score(m[a[0]], now)) || a[1] - b[1]).map((x) => x[0]); });
    apply(out); save();
  }
  const itemsHtml = (list) => "<ul>" + list.map((b) => '<li><button type="button" data-fav-view="' + b.dataset.view + '"' + (b.classList.contains("active") ? ' class="active"' : "") + ">" + b.innerHTML + "</button></li>").join("") + "</ul>";
  function renderFav() {
    const nav = document.getElementById("primary-nav"); if (!nav) return;
    let box = document.getElementById("nav-fav");
    const shown = favs().map(real).filter((b) => b && !b.hidden), often = topUsed(5);
    if (!shown.length && !often.length) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement("li"); box.id = "nav-fav"; box.className = "nav-fav"; }
    const html = (shown.length ? '<span class="nav-fav-head">★ المفضلة</span>' + itemsHtml(shown) : "") + (often.length ? '<span class="nav-fav-head">↻ الأكثر استخداماً</span>' + itemsHtml(often) : "");
    if (box.innerHTML !== html) box.innerHTML = html;
    const first = nav.querySelector(".nav-group");
    if (first && box.nextElementSibling !== first) first.parentNode.insertBefore(box, first);
  }
  function toggleFav(view) {
    const l = favs(), i = l.indexOf(view);
    if (i >= 0) l.splice(i, 1); else l.push(view);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(l)); } catch (e) { /* ممتلئ */ }
    renderFav(); paintStars();
  }
  function paintStars() {
    const l = favs();
    document.querySelectorAll("#primary-nav [data-nav-fav]").forEach((b) => { const on = l.includes(b.dataset.navFav); b.textContent = on ? "★" : "☆"; b.setAttribute("aria-pressed", String(on)); });
  }

  function setEdit(on) {
    document.body.classList.toggle("nav-editing", on);
    const btn = document.getElementById("btn-nav-order");
    if (btn) btn.textContent = on ? "تم الترتيب ✓" : "ترتيب القائمة";
    const reset = document.getElementById("btn-nav-reset");
    if (reset) reset.hidden = !on;
    const byUse = document.getElementById("btn-nav-usage");
    if (byUse) byUse.hidden = !on;
    document.querySelectorAll("#primary-nav .nav-move").forEach((x) => x.remove());
    if (!on) return;
    groups().forEach((g) => g.classList.add("open"));
    document.querySelectorAll("#primary-nav .nav-group > ul > li").forEach((li) => {
      const box = document.createElement("span");
      box.className = "nav-move";
      box.innerHTML = `<button type="button" data-nav-move="-1" title="لأعلى" aria-label="نقل لأعلى">▲</button><button type="button" data-nav-move="1" title="لأسفل" aria-label="نقل لأسفل">▼</button>`;
      const view = viewOf(li);
      if (view) box.insertAdjacentHTML("afterbegin", '<button type="button" data-nav-fav="' + view + '" title="أضفها للمفضلة أو أزلها" aria-label="المفضلة">☆</button>');
      li.appendChild(box);
    });
  }

  function init() {
    const nav = document.getElementById("primary-nav");
    const foot = document.querySelector(".sidebar-foot .sf-actions");
    if (!nav || !foot || document.getElementById("btn-nav-order")) return;
    original = snapshot();
    apply(read());
    const btn = document.createElement("button");
    btn.id = "btn-nav-order"; btn.type = "button"; btn.textContent = "ترتيب القائمة";
    btn.title = "غيّر أماكن الصفحات في القائمة حسب رغبتك";
    const reset = document.createElement("button");
    reset.id = "btn-nav-reset"; reset.type = "button"; reset.textContent = "الترتيب الأصلي"; reset.hidden = true;
    const byUse = document.createElement("button");
    byUse.id = "btn-nav-usage"; byUse.type = "button"; byUse.textContent = "رتّب حسب الاستخدام"; byUse.hidden = true;
    byUse.title = "يضع الأكثر استخداماً أولاً داخل كل قسم، ويمكنك تعديله بعدها";
    foot.prepend(btn, byUse, reset);
    byUse.addEventListener("click", () => { sortByUse(); setEdit(true); paintStars(); if (App.ui) App.ui.toast("رُتّبت صفحات كل قسم بالأكثر استخداماً"); });
    btn.addEventListener("click", () => { setEdit(!document.body.classList.contains("nav-editing")); paintStars(); });
    reset.addEventListener("click", () => {
      try { localStorage.removeItem(KEY); } catch (e) { /* */ }
      apply(original);
      setEdit(true);
      if (App.ui) App.ui.toast("أُعيدت القائمة إلى ترتيبها الأصلي");
    });
    renderFav();
    /* يتبع ظهور الصفحات حسب الصلاحية والصفحة المفتوحة */
    new MutationObserver((ms) => { if (ms.some((m) => m.target.matches && m.target.matches("button[data-view]"))) renderFav(); })
      .observe(nav, { subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
    nav.addEventListener("click", (e) => {
      const v = e.target.closest("button[data-view]");
      if (v && !document.body.classList.contains("nav-editing") && !e.target.closest("[data-nav-move],[data-nav-fav]")) { bump(v.dataset.view); setTimeout(renderFav, 0); }
      const f = e.target.closest("[data-fav-view]");
      if (f) { const t = real(f.dataset.favView); if (t) t.click(); return; }
      const s = e.target.closest("[data-nav-fav]");
      if (s) { e.preventDefault(); e.stopPropagation(); toggleFav(s.dataset.navFav); return; }
      const b = e.target.closest("[data-nav-move]");
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      move(b.closest("li"), Number(b.dataset.navMove));
    });
  }

  App.navOrder = { init, apply, snapshot, renderFav, toggleFav, favs, bump, topUsed, sortByUse, _use: use };
})(window.App = window.App || {});
