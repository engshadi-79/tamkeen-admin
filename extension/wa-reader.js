/* قارئ واتساب ويب: يُحقن مرة واحدة عند ضغط «اجلب التعميمات» في نافذة الإضافة، في التبويب المفتوح أمام المستخدم فقط.
   يمرّر المحادثة المفتوحة إلى الأعلى ويجمع رسائلها حتى المدة المختارة (__tamkeenDays، و0 = كل المحادثة)، مع شريط فيه زر إيقاف.
   لا يفتح محادثة أخرى، ويتوقف إن بدّلها المستخدم، ولا يرسل شيئاً، ولا يقرأ كوكيز ولا تخزين الموقع.
   يضغط زرين فقط: «قراءة المزيد» في الرسالة الطويلة، وزر واتساب لجلب الرسائل الأقدم من الجوال. */
(() => {
  const main = document.querySelector("#main");
  if (!main) return { ok: false, error: "افتح مجموعة الموظفين أولاً، ثم اضغط الزر" };
  if (window.__tamkeenWa) return { ok: false, error: "الجمع جارٍ الآن في صفحة واتساب" };
  if (!main.querySelector("[data-pre-plain-text]")) return { ok: false, error: "لم أجد رسائل نصية في هذه المحادثة. إن كانت الرسائل ظاهرة أمامك فقد غيّر واتساب صفحته: استعمل النسخ واللصق وأخبر من يصون الإضافة" };
  window.__tamkeenWa = true;
  const days = Number(window.__tamkeenDays) || 0, MAX = 5000, LIMIT = 10 * 60000, IDLE = 9000, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const MORE = /^(…|\.\.\.)?\s*(قراءة المزيد|اقرأ المزيد|عرض المزيد|read more)\s*$/i, OLDER = /(رسائل أقدم|الرسائل الأقدم|الرسائل القديمة|older messages)/i;
  /* اسم المحادثة: أول نص في الرأس، دون سطر «انقر هنا للاطلاع على معلومات المجموعة» الذي تحته */
  const HINT = /^(انقر|اضغط|click|tap)\s.*(معلومات|info)/i;
  const nameOf = () => { const m = document.querySelector("#main"); return m ? [...m.querySelectorAll('header span[title], header span[dir="auto"]')].map((s) => (s.textContent || s.getAttribute("title") || "").trim()).find((t) => t && !HINT.test(t)) || "" : ""; };
  /* نص العنصر بأسطره ورموزه (الرموز التعبيرية صور لها alt) */
  const read = (n) => {
    if (n.nodeType === 3) return n.nodeValue;
    if (n.nodeType !== 1) return "";
    if (n.tagName === "BR") return "\n";
    if (n.tagName === "IMG") return n.getAttribute("alt") || "";
    if (n.getAttribute("role") === "button" && MORE.test(n.textContent.trim())) return "";
    const t = [...n.childNodes].map(read).join("");
    return /^(LI|P|DIV|BLOCKQUOTE)$/.test(n.tagName) && t && !t.endsWith("\n") ? t + "\n" : t;
  };
  /* تاريخ الرسالة yyyymmdd، يوم/شهر إلا إن دلّت الرسائل على العكس */
  const parts = (pre) => { const m = String(pre).replace(/[\u200e\u200f]/g, "").replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).match(/(\d{1,4})[/.\-](\d{1,2})[/.\-](\d{1,4})/); return m ? m.slice(1).map(Number) : null; };
  const num = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), tomorrow = num(new Date(Date.now() + 864e5));
  let mdy = false, dmy = false;
  const make = (p, us) => p[0] > 31 ? p[0] * 10000 + p[1] * 100 + p[2] : (p[2] < 100 ? 2000 + p[2] : p[2]) * 10000 + (us ? p[0] * 100 + p[1] : p[1] * 100 + p[0]);
  const learn = (p) => { if (!p || p[0] > 31) return; if (p[0] > 12) dmy = true; else if (p[1] > 12 || make(p, false) > tomorrow) mdy = true; };
  const dateOf = (pre) => { const p = parts(pre); return p ? make(p, mdy && !dmy) : 0; };
  const from = days ? num(new Date(Date.now() - days * 864e5)) : 0;

  const chat = nameOf(), done = new WeakMap(), seen = new Set(), noText = new Set();
  let items = [], stop = "";
  const bar = document.createElement("div"); bar.id = "tamkeen-wa-bar"; bar.dir = "rtl";
  bar.style.cssText = "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:99999;background:#1f2937;color:#fff;padding:12px 18px;border-radius:12px;font:15px/1.6 Tahoma,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center";
  const label = document.createElement("span"), mk = (id, t, bg, why) => { const b = document.createElement("button"); b.id = id; b.type = "button"; b.textContent = t; b.style.cssText = "border:0;border-radius:8px;padding:7px 12px;cursor:pointer;color:#fff;font:inherit;background:" + bg; b.onclick = () => { stop = why; }; return b; };
  bar.append(label, mk("tamkeen-wa-stop", "توقف وأرسل ما جُمع", "#4f46e5", "stopped"), mk("tamkeen-wa-cancel", "إلغاء", "#6b7280", "cancel")); document.body.append(bar);

  async function collect() {
    const els = [...main.querySelectorAll("[data-pre-plain-text]")].filter((el) => done.get(el) !== el.getAttribute("data-pre-plain-text"));
    for (let k = 0; k < 6; k++) {
      const more = els.flatMap((el) => [...el.querySelectorAll('[role="button"], .read-more-button')]).filter((b) => MORE.test(b.textContent.trim()));
      if (!more.length) break;
      more.forEach((b) => b.click()); await sleep(250);
    }
    const fresh = [];
    els.forEach((el) => {
      const pre = el.getAttribute("data-pre-plain-text"); done.set(el, pre); learn(parts(pre));
      const spans = [...el.querySelectorAll("span.selectable-text")].filter((s) => !s.parentElement.closest("span.selectable-text") && !s.closest('[role="button"], .quoted-mention, [aria-label*="quoted" i], [aria-label*="مقتبسة"]'));
      const text = spans.map(read).join("\n").trim(), row = el.closest('[role="row"]') || el.parentElement, image = !!(row && row.querySelector('img[src^="blob:"]'));
      const idEl = el.closest("[data-id]"), key = idEl ? idEl.getAttribute("data-id") : pre + "|" + text;
      if ((text || image) && !seen.has(key)) { seen.add(key); fresh.push({ pre, text, image }); }
    });
    items = fresh.concat(items);   // نمرّر إلى الأعلى، فالجديد أقدم
    /* صور وملفات بلا نص: لا تُقرأ، فنذكر عددها */
    main.querySelectorAll('[role="row"]').forEach((r) => { if (r.querySelector(".message-in, .message-out") && !r.querySelector("[data-pre-plain-text]")) { const d = r.querySelector("[data-id]") || r.closest("[data-id]"); noText.add(d ? d.getAttribute("data-id") : r); } });
    return fresh.length;
  }
  const oldest = () => items.reduce((m, x) => { const d = dateOf(x.pre); return d && (!m || d < m) ? d : m; }, 0);
  const show = () => { const o = String(oldest() || ""); label.textContent = "تمكين يجمع الرسائل: " + items.length + (o ? "، وصل إلى " + o.slice(6) + "/" + o.slice(4, 6) + "/" + o.slice(0, 4) : "") + ". أبقِ هذا التبويب مفتوحاً أمامك."; };

  (async () => {
    let end = "start";
    try {
      await collect(); show();
      let box = main.querySelector("[data-pre-plain-text]");
      while (box && box !== document.body && !(box.scrollHeight > box.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      if (box === document.body) box = null;
      let t0 = Date.now(), last = Date.now(), height = box ? box.scrollHeight : 0;
      while (box) {
        if (stop) { end = stop; break; }
        if (!box.isConnected || nameOf() !== chat) { end = "changed"; break; }
        if (from && oldest() && oldest() < from) { end = "range"; break; }
        if (items.length >= MAX || Date.now() - t0 > LIMIT) { end = "limit"; break; }
        if (document.hidden) {   // لا يحمّل المتصفح الأقدم في تبويب خلفي: ننتظر العودة ولا نعدّه نهاية المحادثة
          label.textContent = "تمكين: توقف الجمع مؤقتاً حتى تعود إلى هذا التبويب (" + items.length + " رسالة)."; const h = Date.now(); await sleep(500); t0 += Date.now() - h; last = Date.now(); continue;
        }
        const moved = box.scrollTop > 1;
        box.scrollTop = Math.max(0, box.scrollTop - Math.round(box.clientHeight * 0.8));
        await sleep(moved ? 200 : 500);
        if (!box.isConnected || nameOf() !== chat) { end = "changed"; break; }
        if (!moved) { const b = [...main.querySelectorAll('button, [role="button"]')].find((x) => !x.closest("[data-pre-plain-text], header, footer") && OLDER.test(x.textContent)); if (b && Date.now() - last > 1500) { b.click(); await sleep(1500); } }
        const n = await collect(); show();
        if (n || moved || box.scrollHeight !== height) last = Date.now();
        height = box.scrollHeight;
        if (Date.now() - last > IDLE) break;   // لا أقدم: بداية المحادثة أو ما يتيحه واتساب
      }
      if (end === "cancel") return bar.remove();
      const out = items.filter((x) => !from || !dateOf(x.pre) || dateOf(x.pre) >= from).slice(-MAX);
      if (!out.length) throw new Error("لا رسائل نصية في المدة المختارة");
      const r = await chrome.runtime.sendMessage({ type: "wa", chat: chat.slice(0, 80), skipped: noText.size, end, items: out });
      if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر الإرسال إلى تمكين");
      bar.remove();
    } catch (e) { bar.replaceChildren(document.createTextNode("تمكين: " + e.message)); setTimeout(() => bar.remove(), 9000); } finally { window.__tamkeenWa = false; }
  })();
  return { ok: true, chat };
})();
