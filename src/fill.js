/* «تعبئة من ملف»: يقرأ ملف تعبئة من جهاز المستخدم، ويعرض معاينة، ولا يملأ إلا الخانات الفارغة.
   الملف يبقى على الجهاز؛ لا أسماء ولا بيانات في ملفات الموقع. كل صفحة تعطي دالة plan(records). */
(function (App) {
  "use strict";
  const esc = (v) => App.ui.esc(v == null ? "" : String(v));

  function parse(text, page) {
    let d; try { d = JSON.parse(String(text).replace(/^﻿/, "")); } catch (e) { throw new Error("الملف ليس ملف تعبئة صالحاً"); }
    if (!d || d.app !== "tamkeen-fill" || !Array.isArray(d.records)) throw new Error("الملف ليس ملف تعبئة صالحاً");
    if (d.page !== page) throw new Error("هذا الملف لصفحة أخرى");
    return d.records;
  }

  /* items: [{title, note, changes:[نص], apply()}] */
  function preview(items, done) {
    const old = document.getElementById("fill-dlg"); if (old) old.remove();
    const todo = items.filter((x) => x.changes.length), skip = items.length - todo.length;
    const d = document.createElement("dialog"); d.id = "fill-dlg"; d.className = "fill-dlg"; d.dir = "rtl";
    d.innerHTML = "<h3>معاينة التعبئة</h3><p class=\"cc-note\">لا تُغيَّر خانة فيها قيمة. ألغِ تحديد من لا تريده." + (skip ? " (" + skip + " بلا جديد)" : "") + "</p>"
      + (todo.length ? '<div class="fill-list">' + todo.map((x, i) => '<label class="fill-row"><input type="checkbox" data-i="' + i + '" checked><span><b>' + esc(x.title) + "</b>" + (x.note ? " <em>" + esc(x.note) + "</em>" : "") + "<small>" + esc(x.changes.join(" · ")) + "</small></span></label>").join("") + "</div>" : "<p>لا جديد: كل ما في الملف موجود.</p>")
      + '<div class="btn-row">' + (todo.length ? '<button type="button" class="btn" data-f="ok">عبّئ المحدد</button>' : "") + '<button type="button" class="btn secondary" data-f="no">إغلاق</button></div>';
    document.body.appendChild(d);
    d.addEventListener("close", () => d.remove());
    d.addEventListener("click", (e) => {
      const b = e.target.closest("[data-f]"); if (!b) return;
      if (b.dataset.f === "ok") {
        const on = [...d.querySelectorAll("input[data-i]")].filter((c) => c.checked).map((c) => todo[+c.dataset.i]);
        on.forEach((x) => x.apply());
        if (on.length) { App.store.save(); done(); }
        App.ui.toast("عُبّئ " + on.length);
      }
      d.close(); d.remove();
    });
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }

  function open(page, plan, done) {
    const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json";
    i.addEventListener("change", async () => {
      const f = i.files[0]; if (!f) return;
      try { preview(plan(parse(await f.text(), page)), done); } catch (e) { App.ui.toast(e.message); }
    });
    i.click();
  }

  /* طابور تعبئة جاهز في بيانات الحساب نفسها (لا في ملفات الموقع): يُطبَّق مرة واحدة تلقائياً دون رفع يدوي.
     كل بند {page, records, done}؛ تُملأ الخانات الفارغة فقط بالمنطق نفسه، ويُؤشَّر البند منجزاً ليبقى أثره في سجل الطابور. */
  const MODS = () => ({ staff: App.staffFiles, licenses: App.licenses, purchases: App.purchases, admissions: App.admissions, curriculum: App.curriculum, graduates: App.graduates, media: App.media, regulations: App.regulations });
  function auto() {
    const s = App.store.get(), q = s.fillQueue;
    if (!Array.isArray(q) || !q.some((x) => x && !x.done)) return 0;
    if (!(App.profile && App.profile.isAdmin && App.profile.isAdmin())) return 0;
    let total = 0, pages = [];
    q.forEach((it) => {
      if (!it || it.done) return;
      const mod = MODS()[it.page]; if (!mod || !mod.plan) return;
      let todo = [];
      try { todo = mod.plan(it.records || []).filter((x) => x.changes.length); todo.forEach((x) => x.apply()); } catch (e) { console.warn("fill auto", it.page, e); return; }
      it.done = new Date().toISOString().slice(0, 10); it.applied = todo.length; total += todo.length; pages.push(it.page);
    });
    if (pages.length) {
      App.store.save(); App.ui.toast("عُبّئت البيانات تلقائياً: " + total + " بنداً");
      try { ["staffFiles", "licenses", "purchases"].forEach((k) => { const m = { staffFiles: "staffFiles", licenses: "licenses", purchases: "purchases" }[k]; if (App[m] && App[m].render) App[m].render(); }); } catch (e) { /* العرض يتجدد عند الفتح */ }
    }
    return total;
  }
  let tick = 0;
  document.addEventListener("DOMContentLoaded", () => { clearInterval(tick); tick = setInterval(() => { try { auto(); } catch (e) { /* يعيد بعد قليل */ } }, 15000); });

  /* مفاتيح مطابقة مشتركة: نص بلا تشكيل ولا همزات، ومفتاح المسار مهما اختلفت صياغة اسمه */
  const nk = (s) => String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
  const tk = (t) => { const k = nk(t).match(/تجميل|حلاق|اكسس|خياط|تطريز|مساعد|تسويق|ترجم|جرافيك|مهارات/); return k ? (k[0] === "تطريز" ? "خياط" : k[0]) : nk(t).replace(/^مسار\s*/, ""); };
  const dmy = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-"); return +d + "/" + +m + "/" + y; };

  App.fill = { open, preview, parse, auto, nk, tk, dmy };
})(window.App = window.App || {});
