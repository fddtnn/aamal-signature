/* Aamal Al Arab — Signature: "Spaces we designed" as moving columns.
   Visible photos are dealt into 2 or 3 columns; while the section scrolls by,
   each column drifts at its own speed. Filters, "view all" and the lightbox
   keep working as before (projects.js toggles .is-out / .is-collapsed). */
(function () {
  "use strict";
  var gal = document.querySelector(".gal"), grid = gal && gal.querySelector(".gal__grid");
  if (!grid) return;
  var items = Array.prototype.slice.call(grid.querySelectorAll(".gitem"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = [-0.08, 0.065, -0.03, 0.05];          // share of the section height each column travels
  var cols = [], nCols = 0, inView = false;

  grid.classList.add("is-cols");
  function want() { var w = window.innerWidth; return w <= 720 ? 2 : w < 1180 ? 3 : 4; }
  function tall(g) { return g.classList.contains("gitem--wide") ? 0.8 : g.classList.contains("gitem--big") ? 1.4 : 1.25; }
  function shown(g) {
    if (g.classList.contains("is-out")) return false;
    if (g.classList.contains("is-extra") && gal.classList.contains("is-collapsed") && gal.getAttribute("data-f") === "all") return false;
    return true;
  }
  function build() {
    var n = want();
    if (n !== nCols) {
      cols.forEach(function (c) { c.remove(); });
      cols = [];
      for (var i = 0; i < n; i++) { var c = document.createElement("div"); c.className = "gcol"; grid.appendChild(c); cols.push(c); }
      nCols = n;
    }
    // hidden photos park in the last column
    // each photo goes to the currently shortest column, so the columns end level
    var hs = cols.map(function () { return 0; });
    items.forEach(function (g) {
      if (!shown(g)) return;
      var k = 0; for (var i = 1; i < n; i++) if (hs[i] < hs[k] - 0.01) k = i;
      cols[k].appendChild(g); hs[k] += tall(g) + 0.06;
    });
    items.forEach(function (g) { if (!shown(g)) cols[n - 1].appendChild(g); });
    // a filter with fewer photos than columns: hide the empty columns and centre the rest
    cols.forEach(function (c) { c.hidden = !Array.prototype.some.call(c.children, shown); });
    grid.style.setProperty("--gc", n);
    frame();
  }

  function frame() {
    if (reduce) return;
    var r = grid.getBoundingClientRect(), vh = window.innerHeight;
    var p = (vh - r.top) / (vh + r.height);           // 0 when the grid enters, 1 when it leaves
    p = Math.max(0, Math.min(1, p));
    cols.forEach(function (c, i) {
      c.style.transform = "translate3d(0," + ((p - 0.5) * SPEED[i % SPEED.length] * r.height).toFixed(1) + "px,0)";
    });
  }
  function loop() { if (!inView) return; frame(); requestAnimationFrame(loop); }

  build();
  new MutationObserver(build).observe(gal, { attributes: true, attributeFilter: ["class", "data-f"] });
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(build, 120); });
  if (!reduce && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      var was = inView; inView = es[0].isIntersecting;
      if (inView && !was) requestAnimationFrame(loop);
    }, { rootMargin: "200px 0px" }).observe(grid);
  }
})();
