/* أدوات مشتركة للواجهة */
(function (App) {
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function todayISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  /* صيغة رقمية تُقرأ من اليمين: يوم/شهر/سنةم — علامة الاتجاه (RLM) بين الأجزاء تمنع المتصفح و Word
     من قلب التاريخ إلى اتجاه اليسار، فيبقى اليوم يميناً و«م» ملاصقاً للسنة */
  function formatDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}‏/${m}‏/${y}م`;
  }

  const isOverdue = (task) => !task.done && task.dueDate && task.dueDate < todayISO();

  const fmt = (n, digits = 0) => Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: digits });

  function progressBar(pct) {
    const p = Math.round(Math.min(100, Math.max(0, pct)));
    return `<div class="progress-cell"><div class="progress" style="flex:1"><i style="width:${p}%"></i></div><span class="pct">${p}%</span></div>`;
  }

  let toastTimer;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      // احتياطي للمتصفحات التي تمنع الحافظة عند الفتح من ملف محلي
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("تم نسخ النص");
  }

  function download(filename, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* كتابة التاريخ بلوحة المفاتيح: المتصفح يعلن التغيير مع كل رقم (السنة 2 ثم 20 ثم 202)، فكانت الصفحة تُعيد رسم نفسها قبل اكتمال
     التاريخ ويضيع الحقل. لذلك يُعلَن المكتوب مرة واحدة: عند التوقف عن الكتابة أو Enter أو مغادرة الحقل، ولا تُعلَن سنة ناقصة.
     الاختيار من التقويم يُعلَن فوراً كما كان. */
  (function () {
    const KIND = /^(date|month|week|datetime-local|time)$/, PAUSE = 1200;
    let c = null;   // الحقل الذي يُكتب فيه الآن: { el, last: آخر قيمة أُعلنت, held: الأحداث المؤجلة, timer }
    const isDate = (el) => !!el && el.tagName === "INPUT" && KIND.test(el.type);
    const ready = (el) => !!el.value && (el.type === "time" || parseInt(el.value, 10) >= 1900);
    function tell() {
      const x = c, types = x.held, act = document.activeElement; clearTimeout(x.timer); x.held = null; x.last = x.el.value;
      types.forEach((t) => x.el.dispatchEvent(new Event(t, { bubbles: true })));
      /* إن أعادت الصفحة رسم نفسها يبقى المؤشر في مكانه */
      if (act && act.id && !act.isConnected && document.activeElement === document.body) { const n = document.getElementById(act.id); if (n) n.focus({ preventScroll: true }); }
    }
    function finish() {
      const x = c; if (!x) return;
      if (x.held && x.el.isConnected) {
        if (ready(x.el) || (!x.el.value && !x.el.validity.badInput)) tell();
        else { x.el.value = x.last; toast("التاريخ غير مكتمل: اكتب السنة بأربعة أرقام"); }
      }
      clearTimeout(x.timer); c = null;
    }
    window.addEventListener("keydown", (e) => {
      const el = e.target; if (!isDate(el) || e.key === "Tab" || e.key === "Escape") return;
      if (e.key === "Enter") return finish();
      if (!c || c.el !== el) { finish(); c = { el, held: null, timer: 0 }; }
      if (!c.held) c.last = el.value;
      c.keyed = true;
    }, true);
    window.addEventListener("pointerdown", (e) => { if (!c) return; if (e.target === c.el) c.keyed = false; else finish(); }, true);
    window.addEventListener("blur", (e) => { if (c && e.target === c.el) setTimeout(() => { if (!c || e.target !== c.el) return; if (document.activeElement !== c.el) finish(); else if (c.held && ready(c.el)) tell(); }, 0); }, true);
    ["input", "change"].forEach((t) => window.addEventListener(t, (e) => {
      if (!c || e.target !== c.el || !e.isTrusted) return;
      if (!c.keyed) { clearTimeout(c.timer); c.held = null; return; }
      e.stopImmediatePropagation(); (c.held = c.held || new Set()).add(t);
      clearTimeout(c.timer); c.timer = setTimeout(() => { if (c && c.held && ready(c.el)) tell(); }, PAUSE);
    }, true));
  })();

  App.ui = { esc, todayISO, formatDate, isOverdue, fmt, progressBar, toast, copyText, download };
})(window.App = window.App || {});
