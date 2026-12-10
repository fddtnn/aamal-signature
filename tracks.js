/* Aamal Al Arab — Signature: curtain-tracks coverflow.
   Glides on its own; tap the front photo to stop it and drop its details down. */
(function () {
  "use strict";
  var root = document.documentElement;
  var flow = document.querySelector(".tflow");
  if (!flow) return;
  var stage = flow.querySelector(".tflow__stage");
  var cards = Array.prototype.slice.call(flow.querySelectorAll(".tcard"));
  var dots = Array.prototype.slice.call(flow.querySelectorAll(".tflow__dots button"));
  var countEl = flow.querySelector(".tflow__count b");
  var n = cards.length, idx = 0, open = false, hover = false, inView = false, timer = null;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var AUTO_MS = 3800;
  var rtl = function () { return root.dir === "rtl"; };

  function layout() {
    var mob = innerWidth <= 720, gap = mob ? 64 : 74;
    cards.forEach(function (el, k) {
      var d = k - idx;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      var ad = Math.abs(d), m = rtl() ? -1 : 1;
      var x = m * d * gap, rot = -m * d * 18, z = -ad * 160, sc = ad ? 0.84 : 1;
      el.style.transform = "translateX(" + x + "%) translateZ(" + z + "px) rotateY(" + rot + "deg) scale(" + sc + ")";
      el.style.opacity = ad > 2 ? 0 : ad === 2 ? 0.45 : 1;
      el.style.zIndex = 10 - ad;
      el.style.filter = ad ? "saturate(.8) brightness(.9)" : "none";
      el.style.pointerEvents = ad > 2 ? "none" : "auto";
      el.classList.toggle("is-cur", ad === 0);
      var face = el.querySelector(".tcard__face");
      face.tabIndex = ad > 1 ? -1 : 0;
      face.setAttribute("aria-hidden", ad > 2 ? "true" : "false");
    });
    dots.forEach(function (b, k) { b.classList.toggle("is-on", k === idx); b.setAttribute("aria-current", k === idx ? "true" : "false"); });
    countEl.textContent = String(idx + 1).padStart(2, "0");
  }

  function go(i) {
    if (open) close(true);
    idx = (i + n) % n;
    layout();
  }

  function arm() {
    clearTimeout(timer);
    if (reduce || hover || open || !inView) return;
    timer = setTimeout(function () { flow.classList.add("is-auto"); go(idx + 1); arm(); }, AUTO_MS);
  }
  function manual(i) { flow.classList.remove("is-auto"); go(i); arm(); }

  function fitOpen() {
    var c = cards[idx];
    var face = c.querySelector(".tcard__face"), inner = c.querySelector(".tcard__det-in");
    stage.style.height = (face.offsetHeight + inner.scrollHeight + 46) + "px";
  }
  function openCard() {
    var c = cards[idx];
    open = true; clearTimeout(timer);
    flow.classList.remove("is-auto");
    flow.classList.add("is-open"); c.classList.add("is-open");
    c.querySelector(".tcard__face").setAttribute("aria-expanded", "true");
    fitOpen();
    if (window.ScrollTrigger) setTimeout(function () { window.ScrollTrigger.refresh(); }, 760);
  }
  function close(silent) {
    cards.forEach(function (c) { c.classList.remove("is-open"); c.querySelector(".tcard__face").setAttribute("aria-expanded", "false"); });
    flow.classList.remove("is-open");
    stage.style.height = "";
    open = false;
    if (window.ScrollTrigger) setTimeout(function () { window.ScrollTrigger.refresh(); }, 760);
    if (!silent) arm();
  }

  cards.forEach(function (c, k) {
    c.querySelector(".tcard__face").addEventListener("click", function () {
      if (k !== idx) { manual(k); return; }
      if (open) close(); else openCard();
    });
  });
  flow.querySelector(".tflow__next").addEventListener("click", function () { manual(idx + 1); });
  flow.querySelector(".tflow__prev").addEventListener("click", function () { manual(idx - 1); });
  dots.forEach(function (b, k) { b.addEventListener("click", function () { manual(k); }); });

  stage.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && open) { close(); cards[idx].querySelector(".tcard__face").focus(); return; }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    var fwd = (e.key === "ArrowLeft") === rtl();
    manual(idx + (fwd ? 1 : -1));
    cards[idx].querySelector(".tcard__face").focus({ preventScroll: true });
  });

  /* pause while the mouse rests on the slider (touch screens keep gliding) */
  stage.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hover = true; clearTimeout(timer); } });
  stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hover = false; arm(); } });

  /* swipe follows the reading direction */
  var sx = null, sy = null;
  stage.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; clearTimeout(timer); }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (sx == null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) manual(idx + ((dx > 0) === rtl() ? 1 : -1));
    else arm();
  });

  /* glide only while the section is on screen */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) arm(); else clearTimeout(timer); }, { threshold: 0.25 }).observe(stage);
  } else { inView = true; }

  addEventListener("resize", function () { layout(); if (open) fitOpen(); }, { passive: true });
  /* language switch flips direction */
  new MutationObserver(function () { layout(); if (open) fitOpen(); }).observe(root, { attributes: true, attributeFilter: ["dir"] });

  layout();
  arm();
})();
