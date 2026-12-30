/* قارئ واتساب ويب: يُحقن مرة واحدة عند ضغط «اجلب التعميمات» في نافذة الإضافة، في التبويب المفتوح أمام المستخدم فقط.
   يقرأ الرسائل المحمّلة في المحادثة المفتوحة. لا يمرّر، ولا يفتح محادثة أخرى، ولا يرسل، ولا يقرأ كوكيز ولا تخزين الموقع.
   الضغط الوحيد: «قراءة المزيد» داخل الرسالة الطويلة، وإلا جاء التعميم مبتوراً. */
(async () => {
  const main = document.querySelector("#main");
  if (!main) return { ok: false, error: "افتح مجموعة الموظفين أولاً، ثم اضغط الزر" };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const MORE = /^(…|\.\.\.)?\s*(قراءة المزيد|اقرأ المزيد|عرض المزيد|read more)\s*$/i;
  for (let round = 0; round < 6; round++) {
    const more = [...main.querySelectorAll('[data-pre-plain-text] [role="button"], [data-pre-plain-text] .read-more-button')].filter((b) => MORE.test(b.textContent.trim()));
    if (!more.length) break;
    more.forEach((b) => b.click());
    await sleep(250);
  }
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
  const items = [];
  main.querySelectorAll("[data-pre-plain-text]").forEach((el) => {
    const spans = [...el.querySelectorAll("span.selectable-text")].filter((s) => !s.parentElement.closest("span.selectable-text") && !s.closest('[role="button"], .quoted-mention, [aria-label*="quoted" i], [aria-label*="مقتبسة"]'));
    const text = spans.map(read).join("\n").trim(), row = el.closest('[role="row"]') || el.parentElement;
    const image = !!(row && row.querySelector('img[src^="blob:"]'));
    if (text || image) items.push({ pre: el.getAttribute("data-pre-plain-text"), text, image });
  });
  /* اسم المحادثة: أول نص في الرأس، دون سطر «انقر هنا للاطلاع على معلومات المجموعة» الذي تحته */
  const HINT = /^(انقر|اضغط|click|tap)\s.*(معلومات|info)/i;
  const title = [...main.querySelectorAll('header span[title], header span[dir="auto"]')].map((s) => (s.textContent || s.getAttribute("title") || "").trim()).find((t) => t && !HINT.test(t)) || "";
  /* صور وملفات بلا نص: لا تُقرأ، فنذكر عددها */
  const skipped = [...main.querySelectorAll('[role="row"]')].filter((r) => r.querySelector(".message-in, .message-out") && !r.querySelector("[data-pre-plain-text]")).length;
  if (!items.length) return { ok: false, error: "لم أجد رسائل نصية في هذه المحادثة. إن كانت الرسائل ظاهرة أمامك فقد غيّر واتساب صفحته: استعمل النسخ واللصق وأخبر من يصون الإضافة" };
  return { ok: true, chat: title.slice(0, 80), skipped, items: items.slice(-1000) };
})();
