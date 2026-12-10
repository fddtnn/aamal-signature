/* Aamal Al Arab — Signature: curtain-tracks coverflow.
   Glides like 7houses (rest, then a slow glide); a resting cursor or finger holds it, lifting it lets it carry on.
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
  var AUTO_MS = 3800, GLIDE_MS = 1600; // same rhythm as 7houses: rest 3.8 s, then a slow 1.6 s glide
  var pos = 0, target = null, tw = null, wait = 0, cur = -1;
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

  function moving() { return !reduce && !hover && !held && !open && !dragging && inView; }

  var ease = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  function glide(to, dur) {
    target = to;
    if (reduce) { pos = to; target = null; tw = null; render(); return; }
    tw = { from: pos, to: to, t0: performance.now(), dur: dur };
  }
  var last = 0;
  function tick(t) {
    var dt = last ? Math.min(64, t - last) : 16; last = t;
    if (tw) {
      var p = Math.min(1, (t - tw.t0) / tw.dur);
      pos = tw.from + (tw.to - tw.from) * ease(p);
      if (p >= 1) { pos = tw.to; tw = null; target = null; }
      render();
    } else if (moving()) {
      wait += dt;                                  // rest on the photo, then glide to the next
      if (wait >= AUTO_MS) { wait = 0; glide(Math.round(pos) + 1, GLIDE_MS); }
    }
    requestAnimationFrame(tick);
  }

  /* move to card k by the shortest way round */
  function goTo(k) {
    if (open) close(true);
    var base = Math.round(target !== null ? target : pos), d = mod(k) - mod(base);
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    wait = 0;
    glide(base + d, 800);
  }

  function fitOpen() {
    var c = cards[cur];
    stage.style.height = (faces[cur].offsetHeight + c.querySelector(".tcard__det-in").scrollHeight + 46) + "px";
  }
  function openCard() {
    if (pos !== Math.round(pos)) glide(Math.round(pos), 500);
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
    open = false; wait = 0;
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
  stage.addEventListener("focusin", function (e) { var t = e.target; try { if (t.matches(":focus-visible")) hover = true; } catch (x) {} });
  stage.addEventListener("focusout", function () { hover = false; });

  /* cursor resting on the slider holds it; moving off lets it glide on */
  stage.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hover = true; wait = 0; } });
  stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hover = false; });

  /* finger: touching holds it, dragging moves it by hand, lifting lets it glide on */
  var sx = 0, sy = 0, sp = 0, axis = null, tStart = 0;
  stage.addEventListener("touchstart", function (e) {
    held = true; axis = null; dragging = false; tStart = Date.now();
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; sp = pos; target = null; tw = null; wait = 0;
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
    held = false; wait = 0;
    /* a long press only holds the slider; it must not open the details on lift */
    if (!dragging && Date.now() - tStart > 450) { swallowClick = true; setTimeout(function () { swallowClick = false; }, 400); }
    if (dragging) { dragging = false; swallowClick = true; glide(Math.round(pos), 500); setTimeout(function () { swallowClick = false; }, 400); }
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
