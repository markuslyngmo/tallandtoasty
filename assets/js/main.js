(function () {
  "use strict";

  /* ---------- Undo the page-exit transition when restored from bfcache ---------- */
  // Without this, hitting Back on a browser that restores this page from its
  // back/forward cache would show it frozen at the exit animation's faded-out
  // end state (the "page-leaving" class + `animation: ... forwards` hold it).
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) document.documentElement.classList.remove("page-leaving");
  });

  /* ---------- Storage that survives being blocked ---------- */
  // With site data blocked, touching localStorage throws. Unguarded, that stops
  // this whole file and leaves every .reveal block on the page invisible.
  function readStore(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* not remembered, still works */ }
  }

  /* ---------- Theme toggle ---------- */
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");
  var stored = readStore("tt-theme");
  if (stored) root.setAttribute("data-theme", stored);

  function currentIsDark() {
    var attr = root.getAttribute("data-theme");
    if (attr) return attr === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function paintToggle() {
    if (!toggle) return;
    toggle.textContent = currentIsDark() ? "🌙 Night" : "☀️ Day";
  }
  paintToggle();

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentIsDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      writeStore("tt-theme", next);
      paintToggle();
      playSound("switch");
    });
  }

  /* ---------- Dropdown menu: close on outside click or Escape ---------- */
  var siteMenu = document.querySelector(".site-menu");
  if (siteMenu) {
    document.addEventListener("click", function (e) {
      if (siteMenu.open && !siteMenu.contains(e.target)) siteMenu.open = false;
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && siteMenu.open) {
        siteMenu.open = false;
        siteMenu.querySelector("summary").focus();
      }
    });
    siteMenu.addEventListener("toggle", function () { playSound(siteMenu.open ? "toggle-on" : "toggle-off"); });
  }

  /* ---------- Wrap tables for horizontal scroll on narrow screens ---------- */
  document.querySelectorAll(".page-frame table, main table").forEach(function (table) {
    if (table.parentElement.classList.contains("table-scroll")) return;
    var wrap = document.createElement("div");
    wrap.className = "table-scroll";
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  /* ---------- Scroll reveal (staggered) ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  revealEls.forEach(function (el, i) {
    el.style.transitionDelay = (i % 6) * 70 + "ms";
  });
  function reveal(el) {
    el.classList.add("in-view");
    // Once it has faded in, hand the element back to its own CSS. The reveal rules
    // would otherwise override the hover effect on the cards.
    setTimeout(function () {
      el.classList.remove("reveal", "in-view");
      el.style.transitionDelay = "";
    }, 1100);
  }
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            reveal(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(reveal);
  }

  /* ---------- Back to top ---------- */
  var backToTop = document.querySelector(".back-to-top");
  if (backToTop) {
    window.addEventListener("scroll", function () {
      backToTop.classList.toggle("visible", window.scrollY > 500);
    });
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ambient wandering giraffe (rare, decorative) ---------- */
  if (!reduceMotion && Math.random() < 0.35) {
    setTimeout(function () {
      var g = document.createElement("span");
      g.className = "ambient-giraffe";
      g.textContent = "🦒";
      g.setAttribute("aria-hidden", "true");
      document.body.appendChild(g);
      g.addEventListener("animationend", function () { g.remove(); });
    }, 6000 + Math.random() * 14000);
  }

  /* ---------- Easter egg: Konami code stampede ---------- */
  var konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  var progress = 0;
  var animals = ["🦒", "🦓", "🦁", "🐘", "🦏", "🐆"];

  document.addEventListener("keydown", function (e) {
    var key = e.key;
    if (key === konami[progress]) {
      progress++;
      if (progress === konami.length) {
        progress = 0;
        runStampede();
      }
    } else {
      progress = key === konami[0] ? 1 : 0;
    }
  });

  function runStampede() {
    var banner = document.createElement("div");
    banner.className = "stampede-banner";
    banner.textContent = "🦒 You found the safari secret! Stampede incoming...";
    document.body.appendChild(banner);
    setTimeout(function () { banner.remove(); }, 3200);

    for (var i = 0; i < 14; i++) {
      (function (i) {
        setTimeout(function () {
          var animal = document.createElement("span");
          animal.className = "stampede";
          animal.textContent = animals[Math.floor(Math.random() * animals.length)];
          animal.style.bottom = 4 + Math.random() * 60 + "px";
          animal.style.animationDuration = 2 + Math.random() * 1.6 + "s";
          document.body.appendChild(animal);
          setTimeout(function () { animal.remove(); }, 3400);
        }, i * 120);
      })(i);
    }
  }

  /* ---------- Console easter egg ---------- */
  console.log(
    "%c🦒 Hey there, curious developer.",
    "font-size:16px;font-weight:bold;color:#4A7C59;"
  );
  console.log(
    "%cTry the Konami code somewhere on this site: ↑ ↑ ↓ ↓ ← → ← → b a",
    "font-size:12px;color:#C06014;"
  );

  /* ---------- Sound engine (synthesized, no audio files) ---------- */
  var soundToggle = document.querySelector(".sound-toggle");
  var soundMuted = readStore("tt-sound") === "off";
  var audioCtx = null;

  function ensureAudioCtx() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function tone(ctx, t, freqFrom, freqTo, gainPeak, duration) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(freqTo, t + duration * 0.8);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t + duration * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function noiseClick(ctx, t, freq, gainPeak, duration) {
    var size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    var noise = ctx.createBufferSource();
    noise.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 1.1;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + duration + 0.01);
  }

  // Plays regardless of the mute setting — used only for the sound toggle's own feedback.
  function playRaw(kind) {
    var ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      var t = ctx.currentTime;
      if (kind === "click") {
        tone(ctx, t, 720, 320, 0.09, 0.09);
      } else if (kind === "search") {
        tone(ctx, t, 520, 900, 0.08, 0.09);
      } else if (kind === "toggle-on") {
        tone(ctx, t, 500, 780, 0.08, 0.07);
        tone(ctx, t + 0.06, 780, 1040, 0.07, 0.07);
      } else if (kind === "toggle-off") {
        tone(ctx, t, 420, 220, 0.07, 0.09);
      } else if (kind === "switch") {
        // A light switch flick: a sharp click, then a slightly duller settle.
        noiseClick(ctx, t, 1500, 0.12, 0.014);
        noiseClick(ctx, t + 0.05, 850, 0.1, 0.022);
      } else if (kind === "ding") {
        // Oven timer bell.
        tone(ctx, t, 1200, 1150, 0.09, 0.38);
        tone(ctx, t, 1800, 1750, 0.05, 0.32);
      } else if (kind === "coin") {
        // A quick metallic flip-and-land.
        noiseClick(ctx, t, 2400, 0.08, 0.01);
        noiseClick(ctx, t + 0.04, 2000, 0.07, 0.012);
        noiseClick(ctx, t + 0.09, 1200, 0.06, 0.02);
      } else if (kind === "stamp") {
        // A passport-stamp thud.
        noiseClick(ctx, t, 500, 0.11, 0.03);
      }
    } catch (e) { /* ignore */ }
  }

  function playSound(kind) {
    if (soundMuted) return;
    playRaw(kind);
  }
  window.ttPlaySound = playSound;

  function paintSoundToggle() {
    if (!soundToggle) return;
    soundToggle.textContent = soundMuted ? "🔇" : "🔊";
    soundToggle.classList.toggle("is-muted", soundMuted);
    soundToggle.setAttribute("aria-label", soundMuted ? "Unmute click sound" : "Mute click sound");
  }
  paintSoundToggle();

  if (soundToggle) {
    soundToggle.addEventListener("click", function () {
      var turningOn = soundMuted;
      soundMuted = !soundMuted;
      writeStore("tt-sound", soundMuted ? "off" : "on");
      paintSoundToggle();
      // Always audible, even when muting — it's the direct confirmation for this button.
      playRaw(turningOn ? "toggle-on" : "toggle-off");
    });
  }

  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest("a[href]");
    if (!link || e.defaultPrevented) return;

    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      playSound("click");
      return;
    }

    var href = link.getAttribute("href");
    if (!href || href.charAt(0) === "#") {
      playSound("click");
      return;
    }
    if (link.target === "_blank" || link.hasAttribute("download") || href.indexOf("mailto:") === 0 || href.indexOf("tel:") === 0) {
      playSound("click");
      return;
    }

    // Same-tab navigation: transition out and play the sound before leaving the page.
    e.preventDefault();
    playSound("click");
    document.documentElement.classList.add("page-leaving");
    var dest = link.href;
    var delay = reduceMotion ? 20 : 170;
    setTimeout(function () { window.location.href = dest; }, delay);
    // If the navigation never happens (a download, a blocked request), don't leave the page faded out.
    setTimeout(function () { document.documentElement.classList.remove("page-leaving"); }, delay + 2500);
  });

  /* ---------- Easter egg: 5x click the logo ---------- */
  var brand = document.querySelector(".brand");
  if (brand) {
    var brandHref = brand.getAttribute("href");
    var clicks = 0, clickTimer = null, navTimer = null;
    brand.addEventListener("click", function (e) {
      // Leave "open in new tab" clicks to the browser.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      clicks++;
      clearTimeout(clickTimer);
      clearTimeout(navTimer);
      clickTimer = setTimeout(function () { clicks = 0; }, 1500);

      if (clicks >= 5) {
        clicks = 0;
        clearTimeout(clickTimer);
        var mark = brand.querySelector(".brand-mark");
        if (mark) {
          mark.style.transition = "transform 0.6s ease";
          mark.style.transform = "scale(2.4) rotate(360deg)";
          setTimeout(function () { mark.style.transform = ""; }, 650);
        }
        var banner = document.createElement("div");
        banner.className = "stampede-banner";
        banner.textContent = "🦒 This giraffe has excellent posture. 5 clicks earned!";
        document.body.appendChild(banner);
        setTimeout(function () { banner.remove(); }, 2600);
      } else {
        // Give more clicks a moment to arrive before navigating home like a normal logo click.
        navTimer = setTimeout(function () {
          window.location.href = brandHref;
        }, 350);
      }
    });
  }
})();
