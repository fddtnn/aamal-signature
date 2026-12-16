/* Arab Business — booking form: validate, save the request (api/lead.php), confirm, then offer WhatsApp.
   Used by index.html and visit.html. If saving fails (e.g. a host without PHP) it falls back to WhatsApp
   so the request is never lost. */
(function () {
  "use strict";
  var root = document.documentElement;
  var WA = "966596475546";
  var API = window.AB_LEAD_API || "api/lead.php";
  var L = function () { return root.lang === "en" ? "en" : "ar"; };
  var T = {
    req: { ar: "هذا الحقل مطلوب", en: "This field is required" },
    phone: { ar: "اكتب رقم جوال صحيح", en: "Enter a valid mobile number" },
    sending: { ar: "جاري إرسال الطلب…", en: "Sending your request…" }
  };

  /* keep campaign source (utm / click ids) for the whole visit */
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid", "ttclid", "ScCid"];
  var src = {};
  try { src = JSON.parse(sessionStorage.getItem("ab-src") || "{}"); } catch (e) {}
  var qs = new URLSearchParams(location.search);
  KEYS.forEach(function (k) { if (qs.get(k)) src[k] = qs.get(k).slice(0, 120); });
  if (!src.landing) src.landing = location.pathname;
  if (!src.referrer && document.referrer && document.referrer.indexOf(location.host) < 0) src.referrer = document.referrer.slice(0, 200);
  try { sessionStorage.setItem("ab-src", JSON.stringify(src)); } catch (e) {}

  var track = function (n, d) { if (window.AB_track) window.AB_track(n, d); };

  /* every "book" link counts as interest; WhatsApp links count as contact */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a");
    if (!a) return;
    if (a.matches("[data-book]")) track("book_click");
    if (/wa\.me\//.test(a.href) && !a.closest(".foot__credit")) track("contact");
  });

  function today() {
    var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function waText(v, id) {
    var ar = L() === "ar";
    var rows = ar
      ? ["السلام عليكم، طلب زيارة تصميم مجانية من موقع أعمال العرب" + (id ? " (رقم الطلب " + id + ")" : "") + ":", "",
         "الاسم: " + v.name, "الجوال: " + v.phone, "الخدمة: " + v.serviceLabel, "الحي: " + (v.district || "-"),
         "الموعد المفضل: " + (v.date || "-") + (v.periodLabel ? " · " + v.periodLabel : "")]
      : ["Hello, a free design visit request from the Arab Business website" + (id ? " (request " + id + ")" : "") + ":", "",
         "Name: " + v.name, "Mobile: " + v.phone, "Service: " + v.serviceLabel, "District: " + (v.district || "-"),
         "Preferred visit: " + (v.date || "-") + (v.periodLabel ? " · " + v.periodLabel : "")];
    if (v.notes) rows.push("", (ar ? "ملاحظات: " : "Notes: ") + v.notes);
    return "https://wa.me/" + WA + "?text=" + encodeURIComponent(rows.join("\n"));
  }

  function optLabel(sel) {
    if (!sel || sel.selectedIndex < 0) return "";
    var o = sel.options[sel.selectedIndex];
    return (o.getAttribute("data-" + L()) || o.textContent).trim();
  }

  function init(form) {
    var date = form.querySelector('input[type="date"]');
    if (date) date.min = today();
    var btn = form.querySelector('button[type="submit"]');
    var wrap = form.parentElement;
    var done = wrap.querySelector(".lead-done");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.classList.contains("is-busy")) return;
      var first = null, ar = L() === "ar";
      Array.prototype.forEach.call(form.querySelectorAll("[required]"), function (el) {
        var v = (el.value || "").trim(), msg = "";
        if (!v) msg = T.req[L()];
        else if (el.type === "tel" && v.replace(/\D/g, "").length < 9) msg = T.phone[L()];
        el.setAttribute("aria-invalid", msg ? "true" : "false");
        var er = el.closest("div").querySelector(".err"); if (er) er.textContent = msg;
        if (msg && !first) first = el;
      });
      if (first) { first.focus(); return; }

      var f = form.elements;
      var v = {
        name: f.name.value.trim(), phone: f.phone.value.trim(),
        service: f.service.value, serviceLabel: optLabel(f.service),
        district: f.district ? f.district.value.trim() : "",
        date: f.date ? f.date.value : "", period: f.period ? f.period.value : "", periodLabel: f.period && f.period.value ? optLabel(f.period) : "",
        notes: f.notes ? f.notes.value.trim() : "", website: f.website ? f.website.value : ""
      };
      var payload = {
        name: v.name, phone: v.phone, service: v.service, district: v.district, date: v.date, period: v.period,
        notes: v.notes, website: v.website, lang: L(), page: location.pathname, src: src
      };

      form.classList.add("is-busy"); btn.disabled = true;
      var old = btn.innerHTML; btn.querySelector("span[data-l='" + L() + "']").textContent = T.sending[L()];

      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
      fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: ctrl && ctrl.signal })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
        .then(function (j) { if (!j || !j.ok) return Promise.reject("bad"); finish(true, j.id); })
        .catch(function () { finish(false, ""); })
        .then(function () { clearTimeout(timer); form.classList.remove("is-busy"); btn.disabled = false; btn.innerHTML = old; });

      function finish(saved, id) {
        track("lead", { service: v.service, saved: saved });
        var url = waText(v, id);
        window.AB_LAST_WA = url;
        if (!done) return;
        done.classList.toggle("is-saved", saved);
        done.classList.toggle("is-fallback", !saved);
        Array.prototype.forEach.call(done.querySelectorAll(".lead-done__id"), function (s) { s.textContent = id || ""; });
        var wa = done.querySelector(".lead-done__wa"); if (wa) wa.href = url;
        form.hidden = true; done.hidden = false;
        var h = done.querySelector("h3"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
        var top = done.getBoundingClientRect().top + window.scrollY - 110;
        if (window.__lenis) window.__lenis.scrollTo(top); else window.scrollTo({ top: top, behavior: "smooth" });
        if (!saved) { // could not save: WhatsApp is the only way the request reaches us, so open it
          if (window.matchMedia("(pointer: coarse)").matches) location.href = url; else window.open(url, "_blank", "noopener");
        }
      }
    });

    var again = done && done.querySelector(".lead-done__again");
    if (again) again.addEventListener("click", function () {
      form.reset(); done.hidden = true; form.hidden = false;
      var x = form.querySelector("input"); if (x) x.focus();
    });

    Array.prototype.forEach.call(form.querySelectorAll("input,select,textarea"), function (el) {
      el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true") { el.setAttribute("aria-invalid", "false"); var er = el.closest("div").querySelector(".err"); if (er) er.textContent = ""; } });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("form[data-lead]"), init);

  /* <option> can't hold the bilingual spans, so swap their text with the page language */
  function optLang() {
    Array.prototype.forEach.call(document.querySelectorAll("option[data-ar]"), function (o) { o.textContent = o.getAttribute("data-" + L()); });
  }
  optLang();
  new MutationObserver(optLang).observe(root, { attributes: true, attributeFilter: ["lang"] });

  /* mobile dock: the "Ask us" button opens the existing chat assistant */
  Array.prototype.forEach.call(document.querySelectorAll("[data-open-chat]"), function (b) {
    b.addEventListener("click", function () { var l = document.querySelector(".chat-launch"); if (l) l.click(); });
  });
})();
