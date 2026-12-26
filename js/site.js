/* Majkel site interactions: mobile nav, gallery filters, copy buttons, year */
(function () {
  "use strict";

  /* mobile nav */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("open")) {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".nav") && links.classList.contains("open")) {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* copy-to-clipboard buttons with toast */
  var toast = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2200);
  }
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      function done() { showToast("Copied: " + text); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (err) { /* best effort */ }
        document.body.removeChild(ta);
        done();
      }
    });
  });

  /* modal system, shared by the ToS and the price details */
  var scrollLocks = 0;
  function lockScroll() {
    scrollLocks += 1;
    document.body.style.overflow = "hidden";
  }
  function unlockScroll() {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (scrollLocks === 0) document.body.style.overflow = "";
  }
  var overlays = Array.prototype.slice.call(document.querySelectorAll(".modal-overlay"));
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the clicked box itself lifts off the page: a clone of its footprint flies
     from the box's rect into the popup's rect while the box goes invisible,
     and the popup content fades in as the clone lands */
  function flyBox(fromRect, toRect, onDone) {
    var clone = document.createElement("div");
    clone.className = "flight-box";
    clone.style.left = fromRect.left + "px";
    clone.style.top = fromRect.top + "px";
    clone.style.width = fromRect.width + "px";
    clone.style.height = fromRect.height + "px";
    document.body.appendChild(clone);
    void clone.offsetWidth; /* flush so the flight animates from the box */
    clone.style.left = toRect.left + "px";
    clone.style.top = toRect.top + "px";
    clone.style.width = toRect.width + "px";
    clone.style.height = toRect.height + "px";
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      if (clone.parentNode) clone.parentNode.removeChild(clone);
      if (onDone) onDone();
    }
    clone.addEventListener("transitionend", finish);
    setTimeout(finish, 420); /* safety net if transitionend is swallowed */
  }

  function openOverlay(ov, origin) {
    if (ov.classList.contains("open")) return;
    ov._lastFocus = document.activeElement;
    ov._origin = origin || null;
    ov._closing = false;
    ov.classList.add("open");
    ov.setAttribute("aria-hidden", "false");
    lockScroll();
    var modal = ov.querySelector(".modal");
    var closeBtn = ov.querySelector(".modal-close");
    var content = modal ? Array.prototype.slice.call(modal.querySelectorAll(".modal-head, .modal-body, .modal-foot")) : [];

    function reveal() {
      ov.classList.remove("is-flying"); /* the landed box becomes the real popup */
      if (modal) {
        modal.style.transition = "none";
        modal.style.transform = "none";
        modal.style.opacity = "1";
      }
      /* content fades in from the top, gently staggered */
      if (!reducedMotion) {
        content.forEach(function (el) {
          el.style.transition = "none";
          el.style.opacity = "0";
          el.style.transform = "translateY(-18px)";
        });
        void modal.offsetWidth;
        content.forEach(function (el, i) {
          var delay = i * 60;
          el.style.transition = "opacity 0.3s ease " + delay + "ms, transform 0.34s cubic-bezier(0.22, 1.35, 0.36, 1) " + delay + "ms";
          el.style.opacity = "1";
          el.style.transform = "translateY(0)";
        });
        setTimeout(function () {
          content.forEach(function (el) {
            el.style.transition = "";
            el.style.transitionDelay = "";
            el.style.opacity = "";
            el.style.transform = "";
          });
        }, 750);
      }
      if (closeBtn) closeBtn.focus();
    }

    if (modal && origin && !reducedMotion) {
      origin.classList.add("is-detached"); /* the box lifts off its slot */
      ov._detachedEl = origin;
      ov.classList.add("is-flying"); /* hide the real popup while the clone flies */
      var from = origin.getBoundingClientRect();
      var to = modal.getBoundingClientRect();
      flyBox(from, to, reveal);
    } else {
      if (ov._detachedEl) { ov._detachedEl.classList.remove("is-detached"); ov._detachedEl = null; }
      reveal();
    }
  }
  function closeOverlay(ov, opts) {
    opts = opts || {};
    if (!ov.classList.contains("open") || ov._closing) return;
    var modal = ov.querySelector(".modal");
    var closeBtn = ov.querySelector(".modal-close");
    var detachedEl = ov._detachedEl;
    var content = modal ? Array.prototype.slice.call(modal.querySelectorAll(".modal-head, .modal-body, .modal-foot")) : [];
    var finish = function () {
      ov._closing = false;
      ov.classList.remove("open");
      ov.classList.remove("is-flying");
      ov.setAttribute("aria-hidden", "true");
      content.forEach(function (el) {
        el.style.transition = "";
        el.style.transitionDelay = "";
        el.style.opacity = "";
        el.style.transform = "";
      });
      if (modal) { modal.style.transition = ""; modal.style.transform = ""; modal.style.opacity = ""; modal.style.visibility = ""; }
      /* keep the popup hidden while the backdrop fades out, so it never
         flashes back for a split second */
      if (modal) {
        modal.style.visibility = "hidden";
        setTimeout(function () { modal.style.visibility = ""; }, 240);
      }
      if (detachedEl) { detachedEl.classList.remove("is-detached"); ov._detachedEl = null; }
      if (!opts.skipFlip && ov._lastFocus && typeof ov._lastFocus.focus === "function") ov._lastFocus.focus();
      unlockScroll();
    };
    ov._closing = true;
    var origin = ov._origin;
    if (modal && origin && !opts.skipFlip && !reducedMotion) {
      /* content slides out first, then the box tucks back into its slot */
      content.forEach(function (el) {
        el.style.transition = "opacity 0.14s ease, transform 0.14s ease";
        el.style.opacity = "0";
        el.style.transform = "translateY(-14px)";
      });
      setTimeout(function () {
        ov.classList.add("is-flying"); /* hide the popup while the clone tucks in */
        content.forEach(function (el) {
          el.style.transition = "";
          el.style.opacity = "";
          el.style.transform = "";
        });
        var from = modal.getBoundingClientRect();
        var to = detachedEl ? detachedEl.getBoundingClientRect() : origin.getBoundingClientRect();
        flyBox(from, to, finish);
      }, 150);
    } else {
      finish();
    }
  }
  function topOverlay() {
    var open = overlays.filter(function (o) { return o.classList.contains("open"); });
    return open.length ? open[open.length - 1] : null;
  }
  overlays.forEach(function (ov) {
    ov.addEventListener("click", function (e) {
      if (e.target === ov) closeOverlay(ov);
    });
    var closeBtn = ov.querySelector(".modal-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { closeOverlay(ov); });
    Array.prototype.slice.call(ov.querySelectorAll("[data-close-modal]")).forEach(function (el) {
      el.addEventListener("click", function () { closeOverlay(ov, { skipFlip: true }); });
    });
    ov.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var focusable = ov.querySelectorAll("a[href], button:not([disabled])");
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var top = topOverlay();
    if (top) { closeOverlay(top); return; }
    var nav = document.getElementById("nav-links");
    var navToggle = document.querySelector(".nav-toggle");
    if (nav && nav.classList.contains("open")) {
      nav.classList.remove("open");
      if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      if (navToggle) navToggle.focus();
    }
  });

  /* ToS modal openers */
  var tosOverlay = document.getElementById("tos-modal");
  Array.prototype.slice.call(document.querySelectorAll("[data-open-tos]")).forEach(function (btn) {
    btn.addEventListener("click", function () { openOverlay(tosOverlay, btn); });
  });
  var tosBox = document.getElementById("tos-open");
  if (tosBox) {
    tosBox.addEventListener("click", function () { openOverlay(tosOverlay, tosBox); });
    tosBox.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openOverlay(tosOverlay, tosBox);
      }
    });
  }

  /* "How it's done" nav link: bring the process section to the center of
     the viewport instead of the default top-aligned anchor jump */
  Array.prototype.slice.call(document.querySelectorAll('a[href="#process"]')).forEach(function (link) {
    link.addEventListener("click", function (e) {
      var target = document.getElementById("process");
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
      if (window.history && history.pushState) history.pushState(null, "", "#process");
    });
  });

  /* price detail modal: one panel per commission type */
  var priceOverlay = document.getElementById("price-modal");
  var PRICE_NAMES = { headshot: "Profile Pictures", halfbody: "Halfbody", fullbody: "Fullbody", refsheet: "Reference sheet" };

  /* quote builder: checkbox add-ons, absolute or percent of base, live total */
  function wireQuotePanel(panel) {
    var base = parseInt(panel.getAttribute("data-base"), 10) || 0;
    var amountEl = panel.querySelector(".quote-total-amount");
    function recalc() {
      var total = base;
      Array.prototype.slice.call(panel.querySelectorAll(".addon-check")).forEach(function (cb) {
        if (!cb.checked) return;
        if (cb.dataset.add) total += parseInt(cb.dataset.add, 10);
        else if (cb.dataset.pct) total += Math.round(base * parseInt(cb.dataset.pct, 10) / 100);
      });
      if (amountEl) amountEl.textContent = "≈ " + total + " EUR";
      Array.prototype.slice.call(panel.querySelectorAll(".addon")).forEach(function (row) {
        var cb = row.querySelector(".addon-check");
        row.classList.toggle("checked", !!(cb && cb.checked));
      });
    }
    function fillPctCosts() {
      Array.prototype.slice.call(panel.querySelectorAll(".addon-cost[data-pct]")).forEach(function (span) {
        var pct = parseInt(span.getAttribute("data-pct"), 10);
        span.textContent = "+" + Math.round(base * pct / 100) + " EUR";
      });
    }
    Array.prototype.slice.call(panel.querySelectorAll(".addon-check")).forEach(function (cb) {
      cb.addEventListener("change", recalc);
    });
    fillPctCosts();
    recalc();
    panel._recalcQuote = function (reset) {
      if (reset) {
        Array.prototype.slice.call(panel.querySelectorAll(".addon-check")).forEach(function (cb) {
          cb.checked = false;
        });
      }
      recalc();
    };
  }

  function openPrice(type, originEl) {
    if (!priceOverlay) return;
    var isPfp = type === "headshot";
    priceOverlay.classList.toggle("is-pfp", isPfp);
    Array.prototype.slice.call(priceOverlay.querySelectorAll(".price-detail")).forEach(function (p) {
      var show = p.getAttribute("data-for") === type;
      p.hidden = !show;
      if (show && typeof p._recalcQuote === "function") p._recalcQuote(true);
    });
    var title = document.getElementById("price-modal-title");
    var dialog = priceOverlay.querySelector(".modal");
    if (isPfp) {
      if (title) title.textContent = "";
      if (dialog) {
        dialog.setAttribute("aria-label", "Profile Pictures");
        dialog.removeAttribute("aria-labelledby");
      }
    } else {
      if (title) title.textContent = (PRICE_NAMES[type] || "Commission") + " commission details";
      if (dialog) dialog.setAttribute("aria-labelledby", "price-modal-title");
    }
    openOverlay(priceOverlay, originEl);
  }
  Array.prototype.slice.call(document.querySelectorAll(".price-detail")).forEach(wireQuotePanel);
  /* coming-soon cards are display-only: no modal, no click/keyboard wiring */
  Array.prototype.slice.call(document.querySelectorAll(".price-card[data-price]")).forEach(function (card) {
    if (card.classList.contains("price-card-soon")) return;
    card.addEventListener("click", function () { openPrice(card.getAttribute("data-price"), card); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPrice(card.getAttribute("data-price"), card);
      }
    });
  });

  /* abliterated prices on the coming-soon listings: the digits never settle
     into readable numbers. Slow, subtle drift — one digit at a time, and the
     span keeps a locked width so nothing around it ever shifts. With reduced
     motion the scramble is simply frozen in place. */
  (function wirePriceGlitch() {
    var GLYPHS = "#?%&@$"; /* no digits in the pool: the price stays unreadable */
    var els = Array.prototype.slice.call(document.querySelectorAll(".price-glitch"));
    if (!els.length) return;
    els.forEach(function (el) {
      var digits = el.getAttribute("data-digits") || "";
      /* lock the width to the real digits, so glyph swaps can't move the box;
         re-measure once webfonts finish loading in case metrics change */
      function lockWidth() {
        var w = el.getBoundingClientRect().width;
        if (w) el.style.width = w + "px";
      }
      lockWidth();
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(lockWidth);
      }
      /* seed a scrambled state right away so the numbers are never shown */
      el.textContent = digits.split("").map(function () {
        return GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
      }).join("");
      if (reducedMotion) return;
      function inView() {
        var r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight);
      }
      function drift() {
        if (document.hidden || !inView()) return;
        if (Math.random() > 0.45) return; /* most ticks do nothing: keep it calm */
        var chars = el.textContent.split(""); /* drift from the current scramble */
        var i = Math.floor(Math.random() * chars.length);
        chars[i] = GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
        el.textContent = chars.join("");
      }
      setInterval(drift, 620 + Math.random() * 480);
    });
  })();
  var priceTosBtn = document.getElementById("price-open-tos");
  if (priceTosBtn) {
    priceTosBtn.addEventListener("click", function () { openOverlay(tosOverlay, priceTosBtn); });
  }

  /* hero headline word cycle: the squiggled word rotates through a list and
     the slot glides to each word's width, so the rest of the sentence
     follows it — no blank gap, no jump. Reduced motion gets an instant swap. */
  (function wireHeroWord() {
    var word = document.getElementById("hero-word");
    if (!word) return;
    var slot = word.closest(".squiggle-slot");
    var WORDS = ["clean", "Majkel", "fluffy", "creative", "satisfying"];
    /* hidden probe used to measure a word's natural width without touching layout */
    var probe = document.createElement("span");
    probe.className = "squiggle-word";
    probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;";
    if (slot) slot.appendChild(probe);
    function measure(text) {
      probe.textContent = text;
      return probe.offsetWidth;
    }
    var idx = 0;
    var swapping = false;
    function swap() {
      if (swapping) return;
      idx = (idx + 1) % WORDS.length;
      var next = WORDS[idx];
      if (reducedMotion || !slot) { word.textContent = next; return; }
      swapping = true;
      word.classList.remove("squiggle-word-in");
      word.classList.add("squiggle-word-out");
      setTimeout(function () {
        var from = slot.getBoundingClientRect().width;
        var to = measure(next);
        /* pin the slot at its current width, swap the word while it is
           invisible, then glide the slot to the new word's width */
        slot.style.transition = "none";
        slot.style.width = from + "px";
        word.textContent = next;
        void slot.offsetWidth;
        slot.style.transition = "width 0.42s cubic-bezier(0.22, 1.35, 0.36, 1)";
        slot.style.width = to + "px";
        word.classList.remove("squiggle-word-out");
        word.classList.add("squiggle-word-in");
        setTimeout(function () {
          slot.style.transition = "";
          slot.style.width = "";
          swapping = false;
        }, 480);
      }, 280);
    }
    setInterval(swap, 2800);
  })();

  /* live clocks: Majkel in Warsaw, visitor local time */
  function tickClock() {
    var myEl = document.getElementById("my-time");
    if (!myEl) return;
    var now = new Date();
    try {
      myEl.textContent = new Intl.DateTimeFormat(undefined, {
        timeZone: "Europe/Warsaw",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
      }).format(now);
      var yourEl = document.getElementById("your-time");
      if (yourEl) {
        yourEl.textContent = new Intl.DateTimeFormat(undefined, {
          hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
        }).format(now);
      }
      var parts = new Intl.DateTimeFormat(undefined, {
        timeZone: "Europe/Warsaw", timeZoneName: "short"
      }).formatToParts(now);
      var zone = "CET";
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === "timeZoneName") { zone = parts[i].value; break; }
      }
      var zoneEl = document.getElementById("my-zone");
      if (zoneEl) zoneEl.textContent = zone;
    } catch (err) {
      myEl.textContent = now.toLocaleTimeString();
    }
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* scroll reveals: same springy language as the opening, one-time pops.
     JS adds .anim-pending (hide) so without JS everything stays visible. */
  function wireScrollReveal() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    var groups = [
      ["#prices .section-head", "rise", 0],
      ["#prices .price-card", "rise", 80],
      ["#process .steps li", "slide", 95],
      ["#about .about-art", "pop", 0],
      ["#about .about-copy > *", "rise", 80],
      ["#contact .contact-panel > h2", "rise", 0],
      ["#contact .contact-panel > p", "rise", 70],
      ["#contact .contact-btn", "pop", 70],
      ["#contact .tos-box", "rise", 140],
      [".footer-inner", "rise", 0]
    ];
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el); /* reveal once, then leave it alone */
        el.classList.add("in");
        el.addEventListener("animationend", function () {
          /* clear the animation so hover transforms work again */
          el.classList.remove("anim-pending", "in");
          el.removeAttribute("data-motion");
          el.style.animationDelay = "";
        }, { once: true });
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    groups.forEach(function (g) {
      Array.prototype.slice.call(document.querySelectorAll(g[0])).forEach(function (el, i) {
        el.classList.add("anim-pending");
        el.setAttribute("data-motion", g[1]);
        el.style.animationDelay = (i * g[2]) + "ms";
        observer.observe(el);
      });
    });
  }
  wireScrollReveal();

  /* footer year */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
