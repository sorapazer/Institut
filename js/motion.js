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

  /* ---------- Lesefortschritt, Sprung nach oben, Inhaltsverzeichnis, Einblenden ---------- */
  var bar = document.createElement("div"); bar.className = "hx-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  var topBtn = document.createElement("button"); topBtn.type = "button"; topBtn.className = "hx-top";
  topBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  function topLabel() { topBtn.setAttribute("aria-label", window.I18N ? window.I18N.pick({ en: "Back to top", de: "Nach oben", fr: "Haut de page" }) : "Back to top"); }
  topLabel();
  topBtn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce.matches ? "auto" : "smooth" }); });
  document.body.appendChild(topBtn);

  var REVEAL = ".hx-card, .hx-journal, .hx-lex, .hx-s, .method, .program, .issue, .ak-card, .ak-how > div";
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.remove("hx-pre"); en.target.classList.add("hx-shown"); io.unobserve(en.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  function scanReveal() {
    if (!io || reduce.matches) return;
    var vh = window.innerHeight;
    Array.prototype.forEach.call(document.querySelectorAll(REVEAL), function (el) {
      if (el.hxSeen || !el.offsetParent) return;
      el.hxSeen = true;
      if (el.getBoundingClientRect().top > vh * 0.95) { el.classList.add("hx-pre"); io.observe(el); }
    });
  }
  function chrome2() {
    var doc = document.documentElement, max = doc.scrollHeight - window.innerHeight, y = window.scrollY || 0;
    bar.style.setProperty("--p", max > 0 ? clamp(y / max, 0, 1) : 0);
    topBtn.classList.toggle("is-on", y > 900);
    var links = document.querySelectorAll(".view.active .toc a[href^='#']"), cur = null, edge = header.offsetHeight + 60;
    Array.prototype.forEach.call(links, function (a) {
      if (!a.offsetParent) return;
      var t = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
      if (t && t.offsetParent && t.getBoundingClientRect().top <= edge) cur = a;
    });
    Array.prototype.forEach.call(links, function (a) { a.classList.toggle("is-current", a === cur); });
  }
  var t2 = false;
  function request2() { if (!t2) { t2 = true; window.requestAnimationFrame(function () { t2 = false; chrome2(); }); } }
  function later() { window.setTimeout(function () { scanReveal(); request2(); }, 60); }
  window.addEventListener("scroll", request2, { passive: true });
  window.addEventListener("resize", request2);
  window.addEventListener("hashchange", later);
  if (window.I18N) window.I18N.onChange(function () { topLabel(); later(); });
  later();

  /* ---------- Bewegte Ringform in jedem Seitenkopf ---------- */
  function ringSvg(r, cls) {
    var c = 2 * Math.PI * r, gap = c * 75 / 360;
    return '<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="' + cls + '" cx="100" cy="100" r="' + r + '" fill="none" stroke-width="13" stroke-linecap="round" stroke-dasharray="' + (c - gap).toFixed(1) + " " + gap.toFixed(1) + '"/></svg>';
  }
  var ORB = '<div class="hx-tilt t1">' + ringSvg(80, "mk1") + '</div><div class="hx-tilt t2">' + ringSvg(56, "mk2") + '</div><div class="hx-tilt t3">' + ringSvg(32, "mk3") + '</div><div class="hx-orb-dot"></div>';
  function decorate() {
    Array.prototype.forEach.call(document.querySelectorAll(".page-head"), function (h) {
      if (h.querySelector(".ph-orb")) return;
      var o = document.createElement("div"); o.className = "ph-orb"; o.setAttribute("aria-hidden", "true"); o.innerHTML = ORB;
      h.appendChild(o);
    });
  }
  decorate();
  if ("MutationObserver" in window) {
    var pending = false;
    new MutationObserver(function () {
      if (pending) return; pending = true;
      window.setTimeout(function () { pending = false; decorate(); scanReveal(); }, 30);
    }).observe(document.getElementById("main"), { childList: true, subtree: true });
  }
})();
