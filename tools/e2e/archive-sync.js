/* مزامنة أرشيف التقارير: جهاز بأرشيف فارغ أو ناقص لا يمسح ما على الخادم، والحذف المتعمّد يبقى محذوفاً. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "..", "src", "shared.js"), "utf8");
let fails = 0, total = 0;
const ok = (name, cond, extra) => { total++; if (!cond) fails++; console.log((cond ? "✓ " : "✗ ") + name + (cond ? "" : " — " + extra)); };
const copy = (x) => JSON.parse(JSON.stringify(x));
/* خادم وهمي يحاكي القائم: كل إعداد يُستبدل كاملاً بما يُرسل */
const server = { settings: new Map() };
const cloud = { ready: () => true, user: () => ({ admin: true }), onAuth() {},
  async syncAll(cols) { const out = {}; Object.keys(cols).forEach((n) => { const m = (server[n] = server[n] || new Map()); (cols[n].records || []).forEach((r) => m.set(r.id, copy(r))); out[n] = { records: [...m.values()].map(copy), deleted: {} }; }); return out; } };
function device(data) {
  const ls = {}, st = data;
  const win = { console, setTimeout: () => 0, clearTimeout() {}, localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } }, document: { querySelector: () => null, getElementById: () => null, querySelectorAll: () => [], addEventListener() {} } };
  win.window = win;
  win.App = { store: { get: () => st, save() {}, reloadIfChanged() {} }, ui: { toast() {}, fmt: String, esc: String }, cloud };
  vm.runInNewContext(code, win);
  return { st, sync: () => win.App.shared.sync(false), ls };
}
const rep = (n, savedAt) => ({ id: "AR-F01", date: n, savedAt, d: { n } });
(async () => {
  const A = device({ admArchive: { a: rep("a", 10), b: rep("b", 10), c: rep("c", 10) } });
  await A.sync();
  const keys = () => Object.keys(server.settings.get("admArchive").value).sort().join();
  ok("الجهاز الأول يرفع أرشيفه", keys() === "a,b,c", keys());
  const B = device({ admArchive: {} });
  await B.sync(); await B.sync();
  ok("جهاز جديد بأرشيف فارغ لا يمسح، بل يستلم الكل", keys() === "a,b,c" && Object.keys(B.st.admArchive).length === 3, keys());
  B.st.admArchive = {}; await B.sync(); await B.sync();
  ok("جهاز أُفرغ أرشيفه بعد المزامنة لا يمسح ما على الخادم", keys() === "a,b,c" && Object.keys(B.st.admArchive).length === 3, keys());
  A.st.admArchive.d = rep("d", 20); await A.sync();
  B.st.admArchive.e = rep("e", 30); await B.sync(); await B.sync();
  ok("جهازان يضيفان: يبقى التقريران", keys() === "a,b,c,d,e", keys());
  /* نسخة قديمة من الموقع تكتب أرشيفاً ناقصاً فوق الخادم: الجهاز المحدَّث يعيد ما فُقد */
  server.settings.set("admArchive", { id: "admArchive", value: { a: rep("a", 99) } });
  B.st.admArchive.a = rep("a", 100); await B.sync(); await B.sync();
  ok("بعد مسح من نسخة قديمة، الجهاز الذي يملك التقارير يعيدها", keys() === "a,b,c,d,e", keys());
  delete B.st.admArchive.c; B.st.admArchiveDeleted = { c: 200 }; await B.sync(); await B.sync();
  await A.sync(); A.st.admArchive.f = rep("f", 300); await A.sync(); await A.sync();
  ok("الحذف المتعمّد يبقى محذوفاً عند الجميع", keys() === "a,b,d,e,f" && !A.st.admArchive.c, keys() + " | " + Object.keys(A.st.admArchive));
  console.log(fails + " إخفاق من " + total);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log("✗ " + e.stack); console.log("1 إخفاق من 1"); process.exit(1); });
