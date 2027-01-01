/* اختبار واجهة «أوامر المركز» آلياً: صفحة تمكين الحقيقية ضد وكيل وهمي (بلا إضافة). يشغّل ui-suite.js داخل الصفحة. */
const { spawn } = require("child_process");
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const TAMKEEN = path.resolve(__dirname, "..", "..");
const EXT = process.env.KX_EXT || path.join(os.tmpdir(), "tamkeen-ext-test");   // تبنيه run.js
const PORT = 9334;
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), "kx-edge-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);
const steps = [];
const step = (n, ok, extra) => { steps.push((ok ? "✓ " : "✗ ") + n + (extra ? " — " + extra : "")); log(steps[steps.length - 1]); };

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url); this.id = 0; this.cb = new Map();
    this.ready = new Promise((r) => this.ws.addEventListener("open", r));
    this.ws.addEventListener("message", (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.cb.has(m.id)) { const { res, rej } = this.cb.get(m.id); this.cb.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    });
  }
  async send(method, params = {}) {
    await this.ready; const id = ++this.id;
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.cb.delete(id); rej(new Error("مهلة CDP: " + method)); }, 600000);
      this.cb.set(id, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const r = await this.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error("eval: " + JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails).slice(0, 300));
    return r.result.value;
  }
  close() { try { this.ws.close(); } catch (e) { /* */ } }
}
const getJson = async (p) => (await fetch("http://127.0.0.1:" + PORT + p)).json();
async function waitFor(fn, ms, what) {
  const t0 = Date.now(); let last = "";
  for (;;) {
    const v = await fn().catch((e) => { last = e.message; return null; });
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error("انتهت المهلة: " + what + (last ? " [" + last.slice(0, 140) + "]" : ""));
    await sleep(300);
  }
}
const students = async () => (await fetch("http://localhost:4197/__students")).json();

/* خادمان ثابتان: صفحة تمكين الحقيقية على 4180، وصفحة اختبار صغيرة على 4196 */
const MIME = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const f = path.join(TAMKEEN, u === "/" ? "index.html" : u);
  if (!f.startsWith(TAMKEEN) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("no"); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" });
  res.end(fs.readFileSync(f));
}).listen(4180);
http.createServer((req, res) => {
  if (req.url.startsWith("/center-agent.js")) { res.writeHead(200, { "Content-Type": MIME[".js"] }); return res.end(fs.readFileSync(path.join(TAMKEEN, "src", "center-agent.js"))); }
  res.writeHead(200, { "Content-Type": MIME[".html"] });
  res.end('<!doctype html><meta charset="utf-8"><body>stub<script src="/center-agent.js"></script></body>');
}).listen(4196);


(async () => {
  const edge = spawn(process.env.BROWSER, [
    "--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + PROFILE,
    "--no-first-run", "--no-default-browser-check", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--disable-features=IntensiveWakeUpThrottling", "about:blank",
  ], { stdio: "ignore" });
  try {
    const ver = await waitFor(() => getJson("/json/version"), 20000, "المتصفح");
    const browser = new CDP(ver.webSocketDebuggerUrl);
    await browser.send("Browser.setDownloadBehavior", { behavior: "deny" });   // وإلا حُفظت ملفات الاختبار في مجلد تنزيلات المستخدم
    const t = await browser.send("Target.createTarget", { url: "about:blank" });
    const tt = await waitFor(async () => (await getJson("/json")).find((x) => x.id === t.targetId), 10000, "تبويب تمكين");
    const app = new CDP(tt.webSocketDebuggerUrl); await app.send("Runtime.enable");
    // أخطاء التحميل والتهيئة تُجمع من أول لحظة، لتظهر إن توقفت التهيئة
    await app.send("Page.enable");
    /* خطوط Google الخارجية تُحجب في الاختبار: تأخّرها أو تعذّرها كان يُنهي مهلة التحميل فيفشل كل شيء بلا خلل في الموقع */
    await app.send("Network.enable"); await app.send("Network.setBlockedURLs", { urls: ["*fonts.googleapis.com*", "*fonts.gstatic.com*"] });
    await app.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__errs=[];window.addEventListener('error',function(e){__errs.push(e.target&&e.target.tagName?'لم يُحمَّل '+(e.target.src||e.target.href):e.message+' @ '+String(e.filename).split('/').pop()+':'+e.lineno)},true);" });
    await app.send("Page.navigate", { url: "http://localhost:4180/" });
    /* التهيئة كاملة لا مجرد ظهور الوحدات: «أوامر المركز» تظهر قبل app.js وتهيّئ نفسها وحدها، فكانت الاختبارات تعمل أحياناً على واجهة
       أزرارها بلا معالجات (فشل متقلب في المحوّل). forms-extra يُحمَّل في آخر تهيئة app.js فهو الشاهد على اكتمالها. */
    const ready = () => waitFor(() => app.eval("document.readyState === 'complete' && !!(window.App && App.centerCmd && App.centerAgent && App.converterStore && App.formsExtra)"), 30000, "تحميل تمكين");
    try { await ready(); } catch (e) {
      log("⚠ التهيئة لم تكتمل، يُعاد التحميل مرة: " + JSON.stringify(await app.eval("(window.__errs || []).slice(0, 8)")));
      await app.send("Page.reload", { ignoreCache: true }); await sleep(500);
      try { await ready(); } catch (e2) { throw new Error("تهيئة التطبيق ناقصة: " + JSON.stringify(await app.eval("(window.__errs || []).slice(0, 8)"))); }
    }
    // نعرض تبويب أوامر المركز بدل شاشة الدخول
    await app.eval(`(()=>{const ls=document.getElementById('login-screen'); if(ls) ls.remove(); document.body.classList.remove('locked');
      document.querySelectorAll('.view').forEach(v=>v.classList.remove('active')); const v=document.getElementById('view-center'); v.classList.add('active'); v.style.display='block'; return 1})()`);
    await sleep(800);
    const suiteSrc = fs.readFileSync(path.join(__dirname, "ui-suite.js"), "utf8");
    const results = await app.eval("(" + suiteSrc + ")()");
    results.forEach((r) => { steps.push(r); log(r); });
    /* كتابة التاريخ بضغطات حقيقية (لا تصنعها الصفحة لنفسها): يصل مرة واحدة بعد اكتماله، والسنة الناقصة تعود لما كانت */
    await app.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    const press = async (k) => { const o = { key: k, code: k.length > 1 ? k : "Digit" + k, windowsVirtualKeyCode: k === "Enter" ? 13 : k.charCodeAt(0) }; await app.send("Input.dispatchKeyEvent", Object.assign({ type: "keyDown", text: k === "Enter" ? "\r" : k }, o)); await app.send("Input.dispatchKeyEvent", Object.assign({ type: "keyUp" }, o)); };
    const at = await app.eval(`(()=>{document.querySelectorAll('.view').forEach(v=>{const on=v.id==='view-admreports';v.hidden=!on;v.classList.toggle('active',on);v.style.display=on?'block':'none'});
      App.admReports.render(); App.admTabs.go('today'); App.admDay._load('2031-02-02'); App.admDay.refresh(); window.__dt=[];
      document.addEventListener('change',e=>{if(e.target.id==='ar-day-date')__dt.push(e.target.value)},true); const f=document.getElementById('ar-day-date'); f.focus(); return document.activeElement===f})()`);
    for (const k of "05052032") await press(k);
    const mid = await app.eval("__dt.length"); await press("Enter");
    const typed = await app.eval("({ n: __dt.slice(), date: App.admDay._model().date, on: document.activeElement.id })");
    step("كتابة التاريخ بلوحة المفاتيح: يصل مرة واحدة بعد اكتماله ويبقى المؤشر في الحقل", at && mid === 0 && typed.n.join() === "2032-05-05" && typed.date === "2032-05-05" && typed.on === "ar-day-date", JSON.stringify([at, mid, typed]));
    for (const k of "060620") await press(k);
    await app.eval("document.activeElement.blur()"); await sleep(200);
    const part = await app.eval("({ n: __dt.length, v: document.getElementById('ar-day-date').value, date: App.admDay._model().date })");
    step("كتابة التاريخ: السنة الناقصة لا تُعتمد ويعود التاريخ السابق", part.n === 1 && part.v === "2032-05-05" && part.date === "2032-05-05", JSON.stringify(part));
  } catch (e) {
    step("خطأ في الاختبار", false, e.message);
  } finally {
    try { edge.kill(); } catch (e) { /* */ }
    log("\n" + steps.filter((s) => s.startsWith("✗")).length + " إخفاق من " + steps.length);
    process.exit(0);
  }
})();
