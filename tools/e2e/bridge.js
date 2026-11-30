/* يختبر جسر Claude المحلي (tools/claude-bridge.js) بأمر claude وهمي: الأصول، العزل، الأخطاء. لا يحتاج تسجيل دخول. */
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "brtest-"));
const stubJs = path.join(dir, "stub.js");
fs.writeFileSync(stubJs, `
let inp = ""; process.stdin.setEncoding("utf8"); process.stdin.on("data", (d) => inp += d);
process.stdin.on("end", () => {
  const m = process.env.STUB_MODE || "ok";
  if (/MODE_LOGIN/.test(inp)) { console.error("Failed to authenticate: OAuth session expired"); process.exit(1); }
  if (/MODE_SLOW/.test(inp)) { setTimeout(() => console.log("late"), 60000); return; }
  console.log(JSON.stringify({ args: process.argv.slice(2), got: inp, cwd: process.cwd() }));
});`);
const stub = process.platform === "win32" ? path.join(dir, "claude.cmd") : path.join(dir, "claude");
fs.writeFileSync(stub, process.platform === "win32" ? `@echo off\r\nnode "${stubJs}" %*\r\n` : `#!/bin/sh\nexec node "${stubJs}" "$@"\n`, { mode: 0o755 });

const PORT = 47900 + Math.floor(Math.random() * 90);
const results = []; let failed = 0;
const ok = (name, cond, extra) => { results.push((cond ? "✓ " : "✗ ") + name + (extra ? " — " + extra : "")); if (!cond) failed++; };

function req(method, p, { origin, host, body } = {}) {
  return new Promise((resolve) => {
    const headers = {}; if (origin) headers.Origin = origin; if (host) headers.Host = host; if (body) headers["Content-Type"] = "application/json";
    const r = http.request({ host: "127.0.0.1", port: PORT, path: p, method, headers }, (res) => { let b = ""; res.on("data", (c) => b += c); res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: b })); });
    r.on("error", (e) => resolve({ status: 0, body: String(e) }));
    if (body) r.write(typeof body === "string" ? body : JSON.stringify(body)); r.end();
  });
}
const OK_ORIGIN = "https://tamkeen-admin.vercel.app";

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, "..", "claude-bridge.js")], { env: Object.assign({}, process.env, { BRIDGE_PORT: String(PORT), CLAUDE_BIN: stub, BRIDGE_TIMEOUT_MS: "4000" }), stdio: "ignore" });
  for (let i = 0; i < 40; i++) { const r = await req("GET", "/ping", { origin: OK_ORIGIN }); if (r.status === 200) break; await new Promise((r2) => setTimeout(r2, 150)); }
  try {
    let r = await req("GET", "/ping", { origin: OK_ORIGIN });
    ok("ping من موقع مساعد تمكين", r.status === 200 && JSON.parse(r.body).ok === true && r.headers["access-control-allow-origin"] === OK_ORIGIN && r.headers["access-control-allow-private-network"] === "true", r.body);
    r = await req("GET", "/ping", { origin: "https://evil.example" });
    ok("يرفض موقعاً آخر", r.status === 403 && !r.headers["access-control-allow-origin"], String(r.status));
    r = await req("GET", "/ping");
    ok("/ping بلا Origin يُجاب (ليجرّبه المستخدم في المتصفح) لكن بلا ترويسات CORS", r.status === 200 && JSON.parse(r.body).ok === true && !r.headers["access-control-allow-origin"], String(r.status));
    r = await req("POST", "/ask", { body: { prompt: "x" } });
    ok("/ask بلا Origin مرفوض", r.status === 403, String(r.status));
    r = await req("GET", "/ping", { origin: OK_ORIGIN, host: "evil.example:" + PORT });
    ok("يرفض Host غريباً (DNS rebinding)", r.status === 403, String(r.status));
    r = await req("OPTIONS", "/ask", { origin: OK_ORIGIN });
    ok("فحص preflight يمرّ للموقع المسموح", r.status === 204 && /POST/.test(r.headers["access-control-allow-methods"] || ""), String(r.status));
    r = await req("POST", "/ask", { origin: OK_ORIGIN, body: { prompt: "مرحبا يا Claude" } });
    let j = {}; try { j = JSON.parse(r.body); } catch (e) { /* */ }
    let inner = {}; try { inner = JSON.parse(j.text); } catch (e) { /* */ }
    ok("يمرّر الطلب عبر stdin بلا نص في سطر الأوامر، وبلا أدوات", j.ok === true && inner.got === "مرحبا يا Claude" && inner.args.includes("-p") && inner.args.includes("--no-session-persistence") && inner.args[inner.args.indexOf("--tools") + 1] === "" && !inner.args.some((a) => /مرحبا/.test(a)), r.body.slice(0, 200));
    ok("يعمل في مجلد مؤقت فارغ لا في مجلد المشروع", /tamkeen-claude-bridge-/.test(inner.cwd || ""), inner.cwd);
    r = await req("POST", "/ask", { origin: OK_ORIGIN, body: { prompt: "MODE_LOGIN" } }); j = JSON.parse(r.body);
    ok("خطأ تسجيل الدخول برسالة واضحة", j.ok === false && j.code === "login" && /claude auth login/.test(j.error), j.error);
    r = await req("POST", "/ask", { origin: OK_ORIGIN, body: { prompt: "  " } });
    ok("يرفض طلباً فارغاً", r.status === 400, String(r.status));
    r = await req("POST", "/ask", { origin: OK_ORIGIN, body: "ليس JSON" });
    ok("يرفض جسماً غير JSON", r.status === 400, String(r.status));
    r = await req("POST", "/ask", { origin: "https://evil.example", body: { prompt: "x" } });
    ok("يرفض /ask من موقع غريب", r.status === 403, String(r.status));
    const t0 = Date.now(); r = await req("POST", "/ask", { origin: OK_ORIGIN, body: { prompt: "MODE_SLOW" } }); j = JSON.parse(r.body);
    ok("مهلة التنفيذ تقطع الطلب البطيء", j.ok === false && j.code === "timeout" && Date.now() - t0 < 15000, j.error);
    r = await req("POST", "/ask", { origin: OK_ORIGIN, body: { prompt: "بعد المهلة" } }); j = JSON.parse(r.body);
    ok("يعود جاهزاً بعد المهلة", j.ok === true, r.body.slice(0, 80));
  } catch (e) { ok("اختبار الجسر", false, String(e)); }
  srv.kill();
  console.log(results.join("\n")); console.log(failed + " إخفاق من " + results.length);
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* */ }
  process.exit(failed ? 1 : 0);
})();
