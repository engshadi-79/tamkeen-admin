/* «اجلب التعميمات»: نافذة الإضافة ← صفحة واتساب وهمية ← الخلفية ← أرشيف التعميمات في تمكين. */
const { spawn } = require("child_process"), http = require("http"), fs = require("fs"), os = require("os"), path = require("path");
const ROOT = path.resolve(__dirname, "..", ".."), EXT = process.env.KX_EXT || path.join(os.tmpdir(), "tamkeen-ext-test"), PORT = 9334;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), steps = [];
const step = (n, ok, x) => { steps.push(ok); console.log((ok ? "✓ " : "✗ ") + n + (x ? " — " + x : "")); };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css" };
const msg = (pre, body, extra) => '<div role="row">' + (extra || "") + '<div class="copyable-text" data-pre-plain-text="' + pre + '">' + body + "</div></div>";
const sp = (t) => '<span dir="rtl" class="_ao3e selectable-text copyable-text"><span>' + t + "</span></span>";
const WA = '<!doctype html><meta charset="utf-8"><title>واتساب</title><div id="side">محادثة خاصة لا تُقرأ</div><div id="main"><header><div><span dir="auto">مجموعة تجريبية</span></div><span title="انقر هنا للاطلاع على معلومات المجموعة">انقر هنا للاطلاع على معلومات المجموعة</span></header><div role="row"><div class="message-in"><img src="blob:http://x/2"></div></div>'
  + msg("[9:15 ص، 10/12/2026] مدير تجريبي: ", sp('<strong>تعميم إداري</strong> <img alt="📢" src="data:,"><br>يرجى من جميع الموظفين الالتزام بمواعيد الدوام<b id="rest"></b>') + '<div role="button" onclick="document.getElementById(\'rest\').textContent=\' الرسمي من الثامنة صباحاً.\';this.remove()">قراءة المزيد</div>')
  + msg("[9:20 ص، 10/12/2026] موظف تجريبي: ", '<div role="button"><span class="quoted-mention selectable-text">نص مقتبس لا يُقرأ</span></div>' + sp("تمام"))
  + msg("[9:30 ص، 11/12/2026] مدير تجريبي: ", sp("صورة الجدول الجديد لجميع الموظفين، يرجى الاطلاع عليه"), '<img src="blob:http://x/1">') + "</div>";
/* محادثة تحمّل الأقدم عند بلوغ أعلاها، كما يفعل واتساب. days: عمر كل دفعة بالأيام، وendless بلا نهاية */
const lazy = (days, endless) => '<!doctype html><meta charset="utf-8"><div id="main"><header><span dir="auto">مجموعة متدرجة</span></header><div id="sc" style="height:300px;overflow-y:auto"></div></div><script>const D=' + JSON.stringify(days) + ',E=' + !!endless + ',sc=document.getElementById("sc");let k=0,busy=0;'
  + 'const add=()=>{if(k>=D.length&&!E)return;const g=k<D.length?D[k]:k,d=new Date(Date.now()-g*864e5),h=[];for(let i=0;i<5;i++)h.push(\'<div role="row" style="height:90px"><div data-id="m\'+k+"-"+i+\'"><div data-pre-plain-text="[\'+(i+1)+":00 م، "+d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear()+\'] مدير تجريبي: "><span class="selectable-text">تعميم للموظفين: يرجى الالتزام بالتعليمات رقم \'+k+"-"+i+"</span></div></div></div>");k++;const o=sc.scrollHeight;sc.insertAdjacentHTML("afterbegin",h.join(""));sc.scrollTop+=sc.scrollHeight-o;};'
  + 'add();sc.scrollTop=sc.scrollHeight;sc.addEventListener("scroll",()=>{if(sc.scrollTop<5&&!busy){busy=1;setTimeout(()=>{busy=0;add()},300)}});</script>';
http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(ROOT, u === "/" ? "index.html" : u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
}).listen(4180);
http.createServer((q, r) => { r.writeHead(200, { "Content-Type": MIME[".html"] }); r.end(q.url.startsWith("/wa-empty") ? "<body>لا محادثة" : q.url.startsWith("/wa-range") ? lazy([1, 4, 20, 400]) : q.url.startsWith("/wa-long") ? lazy([1], true) : WA); }).listen(4196);
function cdp(url) {
  const ws = new WebSocket(url), cb = new Map(); let id = 0; const ready = new Promise((r) => ws.addEventListener("open", r));
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (cb.has(m.id)) { cb.get(m.id)(m); cb.delete(m.id); } });
  const send = async (method, params) => { await ready; return new Promise((res, rej) => { const n = ++id, t = setTimeout(() => rej(new Error("مهلة CDP: " + method)), 30000); cb.set(n, (m) => { clearTimeout(t); m.error ? rej(new Error(m.error.message)) : res(m.result); }); ws.send(JSON.stringify({ id: n, method, params: params || {} })); }); };
  return { send, eval: async (x) => { const r = await send("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails).slice(0, 300)); return r.result.value; } };
}
const json = async (p) => (await fetch("http://127.0.0.1:" + PORT + p)).json();
const until = async (fn, what, ms) => { const t0 = Date.now(); for (;;) { const v = await fn().catch(() => null); if (v) return v; if (Date.now() - t0 > (ms || 25000)) throw new Error("انتهت المهلة: " + what); await sleep(250); } };
(async () => {
  const edge = spawn(process.env.BROWSER, ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + fs.mkdtempSync(path.join(os.tmpdir(), "kx-edge-")), "--load-extension=" + EXT, "--disable-features=DisableLoadExtensionCommandLineSwitch", "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
  try {
    const b = cdp((await until(() => json("/json/version"), "المتصفح")).webSocketDebuggerUrl);
    const open = async (url, before) => { const { targetId } = await b.send("Target.createTarget", { url: before ? url : "about:blank" }), t = await until(async () => (await json("/json")).find((x) => x.id === targetId), "تبويب"), c = cdp(t.webSocketDebuggerUrl); await c.send("Page.enable"); if (before) await c.send("Page.addScriptToEvaluateOnNewDocument", { source: before }); await (before ? c.send("Page.reload") : c.send("Page.navigate", { url })); return c; };
    const sw = await until(async () => { for (const x of (await json("/json")).filter((y) => y.type === "service_worker" && y.url.endsWith("/background.js"))) if (/تمكين/.test(await cdp(x.webSocketDebuggerUrl).eval("chrome.runtime.getManifest().name").catch(() => ""))) return x; return null; }, "الإضافة"), base = sw.url.replace("background.js", "");
    const app = await open("http://localhost:4180/"); await until(() => app.eval("document.readyState==='complete' && !!(window.App && App.circulars && App.formsExtra)"), "تمكين", 40000);
    await app.eval("(() => { const l = document.getElementById('login-screen'); if (l) l.remove(); document.body.classList.remove('locked'); App.store.get().circulars = []; return 1; })()");
    await open("http://localhost:4196/wa"); await open("http://localhost:4196/wa-empty"); await sleep(600);
    const popup = (u) => open(base + "popup.html", "if (window.chrome && chrome.tabs) { const o = chrome.tabs.query.bind(chrome.tabs); chrome.tabs.query = async (q) => q.active ? (await o({})).filter((t) => (t.url || '') === '" + u + "') : o(q); }");
    const p0 = await popup("http://localhost:4180/"); await until(() => p0.eval("!!document.getElementById('wa')"), "نافذة الإضافة " + base); await sleep(400);
    step("الزر لا يظهر خارج واتساب ويب", await p0.eval("document.getElementById('wa').hidden === true"));
    const p1 = await popup("http://localhost:4196/wa-empty"); await until(() => p1.eval("!document.getElementById('wa').hidden"), "ظهور الزر"); await p1.eval("document.getElementById('wa-go').click()"); await sleep(1200);
    step("بلا محادثة مفتوحة: رسالة واضحة ولا إرسال", /افتح مجموعة الموظفين/.test(await p1.eval("document.getElementById('wa-msg').textContent")));
    const p2 = await popup("http://localhost:4196/wa"); await until(() => p2.eval("!document.getElementById('wa').hidden"), "ظهور الزر"); await p2.eval("document.getElementById('wa-days').value='0'; document.getElementById('wa-go').click()").catch(() => 0);
    const got = JSON.parse(await until(() => app.eval("App.circulars._state.pre && JSON.stringify({ chat: App.circulars._state.pre.chat, rows: App.circulars._state.pre.rows, pick: App.circulars._state.pre.pick.size, skipped: App.circulars._state.pre.skipped, note: (document.getElementById('ta-wa-note') || {}).textContent, hash: location.hash, saved: App.store.get().circulars.length })"), "وصول الرسائل إلى تمكين"));
    const long = got.rows.find((r) => /تعميم إداري/.test(r.text)), pic = got.rows.find((r) => /الجدول/.test(r.text));
    step("تصل رسائل المجموعة المفتوحة وحدها إلى المراجعة دون حفظ", got.chat === "مجموعة تجريبية" && got.rows.length === 3 && got.hash === "#circulars" && got.saved === 0 && got.pick === 2 && !/محادثة خاصة/.test(JSON.stringify(got)), JSON.stringify(got).slice(0, 700));
    step("التعميم الطويل كامل بأسطره وتاريخه، بلا المقتبس", !!long && /📢\nيرجى/.test(long.text) && /الثامنة صباحاً/.test(long.text) && !/قراءة المزيد/.test(long.text) && long.date === "2026-12-10" && long.time === "09:15" && long.sender === "مدير تجريبي" && !/مقتبس/.test(JSON.stringify(got)), long && long.text);
    step("الصور بلا نص يُذكر عددها مع حال الجمع", got.skipped === 1 && /1 من الصور/.test(got.note) && got.note.length > 40, got.note);
    step("الصورة تُذكر كمرفق ناقص", !!pic && pic.files.length === 1, JSON.stringify(pic));
    await app.eval("App.circulars._state.pre = null; App.circulars.render(); 1"); await sleep(700);
    step("لا تبقى الرسائل في الإضافة بعد التسليم", await app.eval("App.circulars._state.pre === null"));
    const pre = "App.circulars._state.pre && JSON.stringify({ n: App.circulars._state.pre.rows.length, end: App.circulars._state.pre.end, t: App.circulars._state.pre.rows.map((r) => r.text.split(' ').pop()) })";
    const wr = await open("http://localhost:4196/wa-range"); await sleep(400); const p3 = await popup("http://localhost:4196/wa-range"); await until(() => p3.eval("!document.getElementById('wa').hidden"), "ظهور الزر"); await p3.eval("document.getElementById('wa-days').value='7'; document.getElementById('wa-go').click()");
    await sleep(1500); const hid = await wr.eval("document.hidden + '|' + (document.getElementById('tamkeen-wa-bar') || {}).textContent"); step("التبويب الخلفي: ينتظر ولا ينهي الجمع ناقصاً", /^true\|.*مؤقتاً/.test(hid), hid); await wr.send("Page.bringToFront");
    const g3 = JSON.parse(await until(() => app.eval(pre), "رسائل المدة", 30000));
    step("يمرّر إلى الأعلى ويجمع المدة المختارة وحدها دون تكرار", g3.n === 10 && g3.end === "range" && new Set(g3.t).size === 10 && g3.t.every((x) => /^[01]-/.test(x)), JSON.stringify(g3));
    step("يختفي الشريط بعد التسليم", await wr.eval("!document.getElementById('tamkeen-wa-bar')"));
    await app.eval("App.circulars._state.pre = null; 1");
    const wl = await open("http://localhost:4196/wa-long"); await sleep(400); const p4 = await popup("http://localhost:4196/wa-long"); await until(() => p4.eval("!document.getElementById('wa').hidden"), "ظهور الزر"); await p4.eval("document.getElementById('wa-days').value='0'; document.getElementById('wa-go').click()"); await sleep(600); await wl.send("Page.bringToFront");
    await until(() => wl.eval("/: (1[5-9]|[2-9]\\d)/.test((document.getElementById('tamkeen-wa-bar') || {}).textContent || '')"), "تقدم الجمع"); await wl.eval("document.getElementById('tamkeen-wa-stop').click()");
    const g4 = JSON.parse(await until(() => app.eval(pre), "رسائل بعد الإيقاف")); step("زر الإيقاف يرسل ما جُمع", g4.n >= 15 && g4.end === "stopped", g4.n + " " + g4.end);
    await app.eval("App.circulars._state.pre = null; 1"); await p4.eval("document.getElementById('wa-go').disabled = false; document.getElementById('wa-go').click()"); await wl.send("Page.bringToFront"); await until(() => wl.eval("!!document.getElementById('tamkeen-wa-bar')"), "الشريط");
    await wl.eval("document.querySelector('#main header span').textContent = 'محادثة أخرى'"); const g5 = JSON.parse(await until(() => app.eval(pre), "توقف عند التبديل")); step("يتوقف إن بُدّلت المحادثة", g5.end === "changed", g5.n + " " + g5.end);
  } catch (e) { step("خطأ في الاختبار", false, e.message); } finally { try { edge.kill(); } catch (e) { /* */ } }
  console.log(steps.filter((x) => !x).length + " إخفاق من " + steps.length); process.exit(steps.every(Boolean) ? 0 : 1);
})();
