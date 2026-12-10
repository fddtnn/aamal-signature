/* Aamal Al Arab — Signature: curtain-tracks coverflow.
   Glides continuously; a resting cursor or finger holds it, lifting it lets it carry on.
   Tap the front photo to stop it and drop its details down. */
(function () {
  "use strict";
  var root = document.documentElement;
  var flow = document.querySelector(".tflow");
  if (!flow) return;
  var stage = flow.querySelector(".tflow__stage");
  var cards = Array.prototype.slice.call(flow.querySelectorAll(".tcard"));
  var faces = cards.map(function (c) { return c.querySelector(".tcard__face"); });
  var dots = Array.prototype.slice.call(flow.querySelectorAll(".tflow__dots button"));
  var countEl = flow.querySelector(".tflow__count b");
  var n = cards.length;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MS_PER_CARD = 2600;             // medium glide: one card every ~2.6 s, never stopping
  var pos = 0, target = null, cur = -1;
  var hover = false, held = false, open = false, inView = false, dragging = false;
  var rtl = function () { return root.dir === "rtl"; };
  var mod = function (a) { return ((a % n) + n) % n; };
  var gapPct = function () { return innerWidth <= 720 ? 64 : 74; };

  function render() {
    var gap = gapPct(), m = rtl() ? -1 : 1;
    cards.forEach(function (el, k) {
      var d = k - pos;
      d = d - n * Math.round(d / n);             // shortest way round the ring
      var ad = Math.abs(d), cd = Math.max(-2, Math.min(2, d));
      var x = m * d * gap, rot = -m * cd * 18, z = -ad * 160, sc = 1 - Math.min(ad, 1) * 0.16;
      el.style.transform = "translateX(" + x.toFixed(2) + "%) translateZ(" + z.toFixed(1) + "px) rotateY(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")";
      if (!open) {
        el.style.opacity = ad <= 1.4 ? 1 : Math.max(0, 1 - (ad - 1.4) / 1.2).toFixed(3);
        var b = 1 - Math.min(ad, 1) * 0.1;
        el.style.filter = ad < 0.02 ? "none" : "saturate(" + (1 - Math.min(ad, 1) * 0.2).toFixed(3) + ") brightness(" + b.toFixed(3) + ")";
      }
      el.style.zIndex = String(100 - Math.round(ad * 10));
      el.style.pointerEvents = ad > 2.2 ? "none" : "auto";
    });
    var c = mod(Math.round(pos));
    if (c !== cur) {
      cur = c;
      cards.forEach(function (el, k) {
        el.classList.toggle("is-cur", k === c);
        var d = k - c; d = Math.abs(d - n * Math.round(d / n));
        faces[k].tabIndex = d > 1 ? -1 : 0;
      });
      dots.forEach(function (b, k) { b.classList.toggle("is-on", k === c); b.setAttribute("aria-current", k === c ? "true" : "false"); });
      countEl.textContent = String(c + 1).padStart(2, "0");
    }
  }

  function moving() { return !reduce && !hover && !held && !open && !dragging && inView && target === null; }

  var last = 0;
  function tick(t) {
    var dt = last ? Math.min(64, t - last) : 16; last = t;
    if (target !== null) {
      var diff = target - pos, k = 1 - Math.pow(0.0025, dt / 1000 * 1.6);   // smooth ease-out
      if (Math.abs(diff) < 0.002) { pos = target; target = null; } else pos += diff * k;
      render();
    } else if (moving()) {
      pos += dt / MS_PER_CARD;
      render();
    }
    requestAnimationFrame(tick);
  }

  /* move to card k by the shortest way round */
  function goTo(k) {
    if (open) close(true);
    var base = Math.round(target !== null ? target : pos), d = mod(k) - mod(base);
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    target = base + d;
    if (reduce) { pos = target; target = null; render(); }
  }

  function fitOpen() {
    var c = cards[cur];
    stage.style.height = (faces[cur].offsetHeight + c.querySelector(".tcard__det-in").scrollHeight + 46) + "px";
  }
  function openCard() {
    target = Math.round(pos);
    open = true;
    flow.classList.add("is-open"); cards[cur].classList.add("is-open");
    faces[cur].setAttribute("aria-expanded", "true");
    cards.forEach(function (el) { el.style.opacity = ""; el.style.filter = ""; });
    fitOpen();
    refreshST();
  }
  function close() {
    cards.forEach(function (c, k) { c.classList.remove("is-open"); faces[k].setAttribute("aria-expanded", "false"); });
    flow.classList.remove("is-open");
    stage.style.height = "";
    open = false;
    render();
    refreshST();
  }
  function refreshST() { if (window.ScrollTrigger) setTimeout(function () { window.ScrollTrigger.refresh(); }, 760); }

  var swallowClick = false;
  faces.forEach(function (f, k) {
    f.addEventListener("click", function () {
      if (swallowClick) { swallowClick = false; return; }
      if (k !== cur) { goTo(k); return; }
      if (open) close(); else openCard();
    });
  });
  flow.querySelector(".tflow__next").addEventListener("click", function () { goTo(cur + 1); });
  flow.querySelector(".tflow__prev").addEventListener("click", function () { goTo(cur - 1); });
  dots.forEach(function (b, k) { b.addEventListener("click", function () { goTo(k); }); });

  stage.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && open) { close(); faces[cur].focus(); return; }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    var fwd = (e.key === "ArrowLeft") === rtl();
    goTo(cur + (fwd ? 1 : -1));
  });
  /* keyboard users: hold while a photo has focus */
  stage.addEventListener("focusin", function () { hover = true; });
  stage.addEventListener("focusout", function () { hover = false; });

  /* cursor resting on the slider holds it; moving off lets it glide on */
  stage.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
  stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hover = false; });

  /* finger: touching holds it, dragging moves it by hand, lifting lets it glide on */
  var sx = 0, sy = 0, sp = 0, axis = null;
  stage.addEventListener("touchstart", function (e) {
    held = true; axis = null; dragging = false;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; sp = target !== null ? target : pos; target = null; pos = sp;
  }, { passive: true });
  stage.addEventListener("touchmove", function (e) {
    var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if (!axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (axis !== "x" || open) return;
    dragging = true;
    var step = stage.querySelector(".tcard").offsetWidth * gapPct() / 100;
    pos = sp + (rtl() ? dx : -dx) / step;
    render();
  }, { passive: true });
  function release() {
    held = false;
    if (dragging) { dragging = false; swallowClick = true; target = Math.round(pos); setTimeout(function () { swallowClick = false; }, 400); }
  }
  stage.addEventListener("touchend", release, { passive: true });
  stage.addEventListener("touchcancel", release, { passive: true });

  /* glide only while the section is on screen */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }, { threshold: 0.2 }).observe(stage);
  } else { inView = true; }

  addEventListener("resize", function () { render(); if (open) fitOpen(); }, { passive: true });
  new MutationObserver(function () { render(); if (open) fitOpen(); }).observe(root, { attributes: true, attributeFilter: ["dir"] });

  render();
  requestAnimationFrame(tick);
  window.__tflow = { state: function () { return { pos: +pos.toFixed(3), cur: cur, hover: hover, held: held, open: open }; } };
})();
