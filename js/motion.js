/* Bewegung der Startseite: die Ringe folgen Zeiger und Scrollen, das Zitat leuchtet wortweise auf,
   der Abschnitt zu den drei Dimensionen bleibt stehen. Ohne dieses Skript und bei reduzierter Bewegung ist alles statisch lesbar. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var wide = window.matchMedia("(min-width: 900px)");
  var header = document.querySelector(".site-header");
  var start = document.getElementById("view-start");
  var orbIn = document.querySelector(".hx-orb-in");
  var pin = document.getElementById("hx-pin");
  var stack = document.getElementById("hx-stack");
  if (!header || !start || !orbIn || !pin || !stack) return;
  var keyed = Array.prototype.slice.call(pin.querySelectorAll("[data-k]"));
  var quotes = Array.prototype.slice.call(document.querySelectorAll(".hx-q"));
  var px = 0, py = 0, ticking = false;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function splitQuotes() {
    quotes.forEach(function (q) {
      if (q.classList.contains("is-live")) return;
      var parts = q.textContent.split(" ");
      q.textContent = "";
      parts.forEach(function (p, i) {
        var s = document.createElement("span");
        s.className = "w"; s.textContent = p;
        q.appendChild(s);
        if (i < parts.length - 1) q.appendChild(document.createTextNode(" "));
      });
      q.classList.add("is-live");
    });
  }
  function unsplitQuotes() {
    quotes.forEach(function (q) { if (q.classList.contains("is-live")) { q.textContent = q.textContent; q.classList.remove("is-live"); } });
  }

  function update() {
    ticking = false;
    var y = window.scrollY || 0, vh = window.innerHeight;
    header.classList.toggle("is-scrolled", y > 8);
    document.documentElement.style.setProperty("--hdr", header.offsetHeight + "px");
    if (!start.classList.contains("active")) return;
    if (reduce.matches) {
      unsplitQuotes(); pin.classList.remove("is-live"); stack.style.removeProperty("--spread");
      keyed.forEach(function (el) { el.classList.remove("on"); });
      return;
    }
    orbIn.style.setProperty("--ry", (px * 16 + y * 0.06) + "deg");
    orbIn.style.setProperty("--rx", (-py * 14) + "deg");
    splitQuotes();
    quotes.forEach(function (q) {
      if (!q.offsetParent) return;
      var words = q.querySelectorAll(".w"), r = q.getBoundingClientRect();
      var p = clamp((vh * 0.9 - r.top) / (vh * 0.55), 0, 1), n = Math.ceil(p * words.length);
      Array.prototype.forEach.call(words, function (w, i) { w.classList.toggle("lit", i < n); });
    });
    var live = wide.matches;
    pin.classList.toggle("is-live", live);
    if (live) {
      var pr = pin.getBoundingClientRect(), total = pin.offsetHeight - vh;
      if (total <= 0) return;
      var q2 = clamp(-pr.top / total, 0, 1), step = Math.min(3, Math.floor(q2 * 4));
      stack.style.setProperty("--spread", (34 + 70 * clamp(q2 * 1.8, 0, 1)) + "px");
      keyed.forEach(function (el) { el.classList.toggle("on", Number(el.getAttribute("data-k")) === step); });
    } else {
      stack.style.removeProperty("--spread");
      keyed.forEach(function (el) { el.classList.remove("on"); });
    }
  }
  function request() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }

  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  window.addEventListener("hashchange", function () { window.setTimeout(request, 0); });
  window.addEventListener("pointermove", function (e) {
    px = e.clientX / window.innerWidth - 0.5; py = e.clientY / window.innerHeight - 0.5; request();
  }, { passive: true });
  if (reduce.addEventListener) reduce.addEventListener("change", request);
  if (window.I18N) window.I18N.onChange(function () { window.setTimeout(request, 0); });
  window.setTimeout(request, 0);
})();
