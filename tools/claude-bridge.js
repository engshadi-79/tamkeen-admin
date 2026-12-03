#!/usr/bin/env node
/* جسر Claude المحلي لـ«مساعد تمكين الإداري».

   يعمل على جهازك فقط (127.0.0.1)، ويستقبل من الموقع طلب كتابة التقرير ويمرّره إلى Claude Code المثبّت عندك
   (الأمر `claude -p`) باشتراكك المسجَّل الدخول، ثم يعيد الردّ إلى الموقع — فيملأ الموقع الحقول والجداول بضغطة واحدة
   بلا مفتاح API وبلا نسخ ولصق.

   التشغيل:   node tools/claude-bridge.js     (أو انقر claude-bridge.cmd)
   المتطلبات: Node.js، وClaude Code مثبّت ومسجَّل الدخول (جرّب مرة:  claude auth login).

   الأمان:
   - يستمع على 127.0.0.1 فقط، ويرفض أي طلب لا يأتي من موقع مساعد تمكين (فحص Origin وHost).
   - يشغّل Claude بلا أي أدوات (--tools ""): يكتب نصاً فقط، لا يقرأ ملفاتك ولا ينفّذ أوامر.
   - طلب واحد في كل مرة، وحدّ لحجم الطلب ومهلة للتنفيذ. */
"use strict";
const http = require("http");
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const VERSION = 1;
const PORT = Number(process.env.BRIDGE_PORT) || 47831;
const HOST = "127.0.0.1";
/* يجد أمر claude: من PATH إن وُجد، وإلا من أماكن التثبيت المعروفة (عملية التشغيل التلقائي مع ويندوز قد لا ترث PATH المستخدم الكامل) */
function resolveClaude() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  if (process.platform !== "win32") return "claude";
  try { const r = spawnSync("where", ["claude"], { encoding: "utf8", windowsHide: true, shell: true }); if (r.status === 0 && String(r.stdout || "").trim()) return "claude"; } catch (e) { /* نجرّب الأماكن */ }
  const E = process.env, cands = [E.APPDATA && path.join(E.APPDATA, "npm", "claude.cmd"), E.USERPROFILE && path.join(E.USERPROFILE, ".local", "bin", "claude.exe"), E.LOCALAPPDATA && path.join(E.LOCALAPPDATA, "Programs", "claude", "claude.exe"), E.ProgramFiles && path.join(E.ProgramFiles, "nodejs", "claude.cmd")].filter(Boolean);
  const hit = cands.find((c) => { try { return fs.existsSync(c); } catch (e) { return false; } });
  return hit ? '"' + hit + '"' : "claude";
}
const CLAUDE_BIN = resolveClaude();
const MAX_BODY = 300 * 1024;
const TIMEOUT_MS = Number(process.env.BRIDGE_TIMEOUT_MS) || 240000;
const ALLOWED = ["https://tamkeen-admin.vercel.app", "http://localhost:4180", "http://127.0.0.1:4180"]
  .concat(String(process.env.BRIDGE_ORIGINS || "").split(",").map((x) => x.trim()).filter(Boolean));
const WORKDIR = fs.mkdtempSync(path.join(os.tmpdir(), "tamkeen-claude-bridge-"));   // مجلد فارغ: لا ملفات يراها Claude

let busy = false;
const log = (...a) => console.log(new Date().toLocaleTimeString("ar"), ...a);

function cors(req, res) {
  const o = req.headers.origin;
  if (o && ALLOWED.includes(o)) {
    res.setHeader("Access-Control-Allow-Origin", o);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    res.setHeader("Access-Control-Max-Age", "600");
  }
}
const send = (req, res, code, obj) => { cors(req, res); res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };
const hostOk = (req) => { const h = String(req.headers.host || "").toLowerCase(); return h === HOST + ":" + PORT || h === "localhost:" + PORT; };   // يمنع DNS rebinding
const originOk = (req) => !!req.headers.origin && ALLOWED.includes(req.headers.origin);

function killTree(child) {
  try { if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"]); else child.kill("SIGKILL"); } catch (e) { /* انتهت */ }
}

function askClaude(prompt, onAbort) {
  return new Promise((resolve) => {
    // الوسائط ثابتة والطلب عبر stdin فقط، فلا يدخل نص الطلب في سطر الأوامر
    // "" يُمرَّر حرفياً في ويندوز لأن الصدفة تُسقط الوسيط الفارغ فيُلتهم الوسيط التالي كاسم أداة
    const NONE = process.platform === "win32" ? String.fromCharCode(34, 34) : "";
    const args = ["-p", "--tools", NONE, "--no-session-persistence", "--output-format", "text"];
    try { fs.mkdirSync(WORKDIR, { recursive: true }); } catch (e) { /* سيظهر الخطأ عند التشغيل */ }   // تنظيف ويندوز للملفات المؤقتة قد يحذف المجلد والجسر يعمل
    let child;
    try { child = spawn(CLAUDE_BIN, args, { cwd: WORKDIR, shell: process.platform === "win32", windowsHide: true, stdio: ["pipe", "pipe", "pipe"] }); }
    catch (e) { return resolve({ ok: false, code: "spawn", error: "تعذّر تشغيل Claude Code: " + e.message }); }
    let out = "", err = "", done = false;
    const finish = (r) => { if (done) return; done = true; clearTimeout(timer); resolve(r); };
    const timer = setTimeout(() => { killTree(child); finish({ ok: false, code: "timeout", error: "انتهت مهلة Claude (" + Math.round(TIMEOUT_MS / 1000) + " ثانية). أعد المحاولة بملاحظات أقصر." }); }, TIMEOUT_MS);
    if (onAbort) onAbort(() => { killTree(child); finish({ ok: false, code: "aborted", error: "أُوقف الطلب." }); });
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("error", (e) => finish({ ok: false, code: "spawn", error: e.code === "ENOENT" ? "لم أجد الأمر claude. ثبّت Claude Code أولاً." : "تعذّر تشغيل Claude Code: " + e.message }));
    child.on("close", (code) => {
      const all = (out + "\n" + err).trim();
      if (/OAuth|authenticate|not logged in|log in|\/login/i.test(all) && (code !== 0 || !out.trim())) return finish({ ok: false, code: "login", error: "انتهت جلسة تسجيل الدخول في Claude Code. شغّل في الطرفية:  claude auth login  ثم أعد المحاولة." });
      if (code !== 0 && !out.trim()) return finish({ ok: false, code: "exit" + code, error: "فشل Claude Code (رمز " + code + "): " + (err.trim().split("\n").slice(-2).join(" ") || "بلا رسالة") });
      finish({ ok: true, text: out.trim() });
    });
    child.stdin.on("error", () => { /* أُغلق قبل الكتابة */ });
    child.stdin.end(prompt, "utf8");
  });
}

const server = http.createServer((req, res) => {
  if (!hostOk(req)) return send(req, res, 403, { ok: false, error: "host" });
  const url = (req.url || "").split("?")[0];
  // فحص الحالة يُجاب حتى بلا Origin ليفتحه المستخدم في المتصفح مباشرة: لا يكشف شيئاً سوى أن الجسر يعمل
  if (req.method === "GET" && url === "/ping" && !req.headers.origin) return send(req, res, 200, { ok: true, name: "tamkeen-claude-bridge", ver: VERSION, busy, note: "يعمل. الموقع المسموح له يتصل به تلقائياً." });
  if (req.method === "OPTIONS") { cors(req, res); if (!originOk(req)) log("رُفض موقع غير مسموح:", req.headers.origin || "(بلا Origin)"); res.writeHead(originOk(req) ? 204 : 403); return res.end(); }
  if (!originOk(req)) { log("رُفض موقع غير مسموح:", req.headers.origin || "(بلا Origin)", "— إن كان هذا موقع مساعد تمكين فشغّل الجسر مع BRIDGE_ORIGINS=" + (req.headers.origin || "<العنوان>")); return send(req, res, 403, { ok: false, error: "origin غير مسموح" }); }
  if (req.method === "GET" && url === "/ping") return send(req, res, 200, { ok: true, name: "tamkeen-claude-bridge", ver: VERSION, busy });
  if (req.method === "POST" && url === "/ask") {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { req.destroy(); } else chunks.push(c); });
    req.on("end", async () => {
      let body; try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch (e) { return send(req, res, 400, { ok: false, error: "طلب غير مفهوم" }); }
      const prompt = body && typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (!prompt) return send(req, res, 400, { ok: false, error: "الطلب فارغ" });
      if (busy) return send(req, res, 429, { ok: false, error: "الجسر مشغول بطلب آخر. انتظر قليلاً." });
      busy = true; log("طلب جديد:", prompt.length, "حرفاً");
      let abort = null; res.on("close", () => { if (!res.writableEnded && abort) abort(); });
      const t0 = Date.now();
      try {
        const r = await askClaude(prompt, (fn) => { abort = fn; });
        log(r.ok ? "تم في " + Math.round((Date.now() - t0) / 1000) + " ث (" + r.text.length + " حرفاً)" : "تعذّر: " + r.error);
        if (!res.writableEnded) send(req, res, 200, r);
      } finally { busy = false; }
    });
    return;
  }
  send(req, res, 404, { ok: false, error: "غير موجود" });
});

server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? "المنفذ " + PORT + " مستعمل: الجسر يعمل بالفعل في نافذة أخرى." : e.message); process.exit(1); });
server.listen(PORT, HOST, () => {
  log("جسر Claude يعمل على http://" + HOST + ":" + PORT + " — اتركه مفتوحاً وارجع إلى الموقع.");
  log("المواقع المسموح لها:", ALLOWED.join(" ، "));
});
process.on("SIGINT", () => { try { fs.rmSync(WORKDIR, { recursive: true, force: true }); } catch (e) { /* */ } process.exit(0); });
module.exports = { server, PORT, ALLOWED };
