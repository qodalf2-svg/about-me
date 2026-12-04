(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  const SKY_META = {
    pagi: {
      themeColor: "#2d62a4",
      greeting: "Selamat pagi dari Klaten",
      params: {
        zenith: [0.13, 0.39, 0.76],
        horizon: [0.95, 0.78, 0.61],
        sunColor: [1.0, 0.92, 0.74],
        cloudLit: [1.0, 0.97, 0.91],
        cloudShadow: [0.38, 0.49, 0.66],
        sunDir: [0.46, 0.48, 0.75],
        starAmount: 0.0,
        beamStrength: 0.45,
        cloudDensity: 0.64
      }
    },
    siang: {
      themeColor: "#134d95",
      greeting: "Selamat siang dari Klaten",
      params: {
        zenith: [0.05, 0.27, 0.7],
        horizon: [0.56, 0.81, 0.98],
        sunColor: [1.0, 0.98, 0.91],
        cloudLit: [1.0, 1.0, 1.0],
        cloudShadow: [0.34, 0.5, 0.72],
        sunDir: [0.22, 0.74, 0.63],
        starAmount: 0.0,
        beamStrength: 0.32,
        cloudDensity: 0.68
      }
    },
    sore: {
      themeColor: "#221719",
      greeting: "Selamat sore dari Klaten",
      params: {
        zenith: [0.08, 0.14, 0.32],
        horizon: [0.93, 0.47, 0.24],
        sunColor: [1.0, 0.72, 0.38],
        cloudLit: [1.0, 0.76, 0.5],
        cloudShadow: [0.18, 0.15, 0.26],
        sunDir: [-0.46, 0.42, 0.78],
        starAmount: 0.2,
        beamStrength: 0.55,
        cloudDensity: 0.66
      }
    },
    malam: {
      themeColor: "#08111f",
      greeting: "Selamat malam dari Klaten",
      params: {
        zenith: [0.014, 0.036, 0.092],
        horizon: [0.068, 0.145, 0.28],
        sunColor: [0.84, 0.92, 1.0],
        cloudLit: [0.34, 0.46, 0.64],
        cloudShadow: [0.032, 0.06, 0.125],
        sunDir: [-0.34, 0.66, 0.67],
        starAmount: 1.0,
        beamStrength: 0.24,
        cloudDensity: 0.56
      }
    }
  };

  function getWibParts(date) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).formatToParts(date);

    const map = {};
    for (const part of parts) map[part.type] = part.value;
    return {
      hour: parseInt(map.hour || "12", 10),
      hhmm: `${map.hour || "12"}:${map.minute || "00"}`,
      hhmmss: `${map.hour || "12"}:${map.minute || "00"}:${map.second || "00"}`
    };
  }

  function getPhaseFromHour(hour) {
    if (hour >= 4 && hour < 11) return "pagi";
    if (hour >= 11 && hour < 15) return "siang";
    if (hour >= 15 && hour < 18) return "sore";
    return "malam";
  }

  const dateFormatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  let activePhase = "";
  const greetingEl = document.getElementById("wib-greeting");
  const dateEl = document.getElementById("wib-date");
  const clockEl = document.getElementById("wib-clock");
  const headerClockEl = document.getElementById("header-clock");
  const yearEl = document.getElementById("year");
  const themeColorMeta = document.getElementById("meta-theme-color");

  function applySkyPhase(phase) {
    const next = SKY_META[phase] ? phase : "malam";
    if (next === activePhase) return;
    activePhase = next;
    document.documentElement.setAttribute("data-sky", activePhase);
    if (themeColorMeta) themeColorMeta.setAttribute("content", SKY_META[activePhase].themeColor);
    if (greetingEl) greetingEl.textContent = SKY_META[activePhase].greeting;
    if (skyRenderer) skyRenderer.setTargetPhase(activePhase);
  }

  function updateClock() {
    const now = new Date();
    const wib = getWibParts(now);
    const phase = getPhaseFromHour(wib.hour);

    if (clockEl) clockEl.textContent = `${wib.hhmmss} WIB`;
    if (headerClockEl) headerClockEl.textContent = `${wib.hhmm} WIB`;
    if (dateEl) dateEl.textContent = dateFormatter.format(now);
    if (yearEl) {
      yearEl.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        year: "numeric"
      }).format(now);
    }

    applySkyPhase(phase);
  }

  // Smooth scroll (Lenis on fine-pointer desktop only; native 120Hz inertia on touch devices).
  let lenis = null;
  const scrollSubscribers = new Set();
  const notifyScrollSubscribers = (scrollY) => {
    for (const fn of scrollSubscribers) fn(scrollY);
  };

  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.config({ ignoreMobileResize: true });
  }

  const useLenis = Boolean(window.Lenis && finePointerQuery.matches && !reducedMotionQuery.matches);
  if (useLenis) {
    lenis = new window.Lenis({
      lerp: 0.088,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false
    });

    lenis.on("scroll", (instance) => {
      if (window.ScrollTrigger) window.ScrollTrigger.update();
      notifyScrollSubscribers(instance.scroll);
    });

    if (window.gsap) {
      window.gsap.ticker.add((time) => {
        if (lenis) lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const lenisRaf = (ts) => {
        if (!lenis) return;
        lenis.raf(ts);
        window.requestAnimationFrame(lenisRaf);
      };
      window.requestAnimationFrame(lenisRaf);
    }
  } else {
    // Single rAF-coalesced native scroll dispatcher (zero double updates on mobile).
    let scrollTicking = false;
    window.addEventListener("scroll", () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
        notifyScrollSubscribers(window.scrollY);
      });
    }, { passive: true });
  }

  // GPU-only gold scroll progress bar in header (zero layout reads during scroll).
  const scrollProgressBar = document.getElementById("scroll-progress-bar");
  if (scrollProgressBar) {
    let maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const updateMaxScroll = () => {
      maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    };
    window.addEventListener("load", updateMaxScroll, { passive: true });
    window.addEventListener("resize", updateMaxScroll, { passive: true });
    scrollSubscribers.add((scrollY) => {
      const pct = Math.min(1, Math.max(0, scrollY / maxScroll));
      scrollProgressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
    });
  }

  // Frosted header surface appears only once the user scrolls into content.
  const siteHeader = document.getElementById("atas");
  if (siteHeader) {
    let headerScrolled = false;
    const syncHeaderState = (scrollY) => {
      const next = scrollY > 18;
      if (next === headerScrolled) return;
      headerScrolled = next;
      siteHeader.classList.toggle("is-scrolled", next);
    };
    scrollSubscribers.add(syncHeaderState);
    syncHeaderState(window.scrollY);
  }

  // Mobile navigation drawer with Escape handling and focus restoration.
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  let closeMobileNav = () => {};
  if (menuToggle && mobileNav) {
    const setMenuOpen = (open) => {
      mobileNav.hidden = !open;
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Tutup menu navigasi" : "Buka menu navigasi");
    };
    closeMobileNav = () => setMenuOpen(false);

    menuToggle.addEventListener("click", () => {
      setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
    });

    mobileNav.addEventListener("click", (event) => {
      if (event.target instanceof HTMLAnchorElement) setMenuOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileNav.hidden) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
  }

  // Hold below-the-fold sections hidden until first scroll (clean hero at y=0, tight spacing once scrolled).
  const stageSurfaceEl = document.querySelector(".stage-surface");
  let hasScrolledReveal = reducedMotionQuery.matches || window.scrollY > 14 || Boolean(window.location.hash && window.location.hash !== "#atas");
  const onFirstScrollRevealCallbacks = [];

  if (stageSurfaceEl && !hasScrolledReveal) {
    stageSurfaceEl.classList.add("is-awaiting-scroll");
  }

  const unlockScrollReveal = () => {
    if (hasScrolledReveal) return;
    hasScrolledReveal = true;
    if (stageSurfaceEl) {
      stageSurfaceEl.classList.remove("is-awaiting-scroll");
    }
    while (onFirstScrollRevealCallbacks.length > 0) {
      const fn = onFirstScrollRevealCallbacks.shift();
      if (typeof fn === "function") fn();
    }
  };

  if (!hasScrolledReveal) {
    scrollSubscribers.add((scrollY) => {
      if (scrollY > 14 && !document.body.classList.contains("is-lanyard-locked")) {
        unlockScrollReveal();
      }
    });
  }

  // Route in-page anchor links smoothly via Lenis (desktop) or native smooth scrollTo (mobile).
  document.addEventListener("click", (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;
    const target = document.querySelector(hash);
    if (!target) return;
    event.preventDefault();
    closeMobileNav();
    if (hash !== "#atas") unlockScrollReveal();
    if (lenis) {
      if (hash === "#atas") {
        lenis.scrollTo(0, { duration: 1.05 });
      } else {
        lenis.scrollTo(target, { offset: -72, duration: 1.15 });
      }
      return;
    }
    const top = hash === "#atas"
      ? 0
      : Math.max(0, target.getBoundingClientRect().top + window.scrollY - 72);
    window.scrollTo({
      top,
      behavior: reducedMotionQuery.matches ? "auto" : "smooth"
    });
  });

  // Typewriter role cycle.
  const typewriterEl = document.getElementById("typewriter-text");
  const roles = ["fomo", "penasaran", "nyoba", "bosen"];
  if (typewriterEl) {
    let roleIdx = 0;
    let charIdx = roles[0].length;
    let deleting = true;
    let timerId = null;

    const tick = () => {
      if (reducedMotionQuery.matches) {
        typewriterEl.textContent = roles.join(", ");
        return;
      }
      if (document.hidden) {
        timerId = window.setTimeout(tick, 500);
        return;
      }

      const word = roles[roleIdx];
      if (deleting) {
        charIdx = Math.max(0, charIdx - 1);
        typewriterEl.textContent = word.slice(0, charIdx) || "\u00a0";
        if (charIdx === 0) {
          deleting = false;
          roleIdx = (roleIdx + 1) % roles.length;
          timerId = window.setTimeout(tick, 240);
          return;
        }
        timerId = window.setTimeout(tick, 55);
      } else {
        charIdx = Math.min(word.length, charIdx + 1);
        typewriterEl.textContent = word.slice(0, charIdx);
        if (charIdx === word.length) {
          deleting = true;
          timerId = window.setTimeout(tick, 1400);
          return;
        }
        timerId = window.setTimeout(tick, 90);
      }
    };

    if (reducedMotionQuery.matches) {
      typewriterEl.textContent = roles.join(", ");
    } else {
      timerId = window.setTimeout(tick, 1300);
    }

    reducedMotionQuery.addEventListener("change", () => {
      if (timerId) window.clearTimeout(timerId);
      if (reducedMotionQuery.matches) {
        typewriterEl.textContent = roles.join(", ");
      } else {
        roleIdx = 0;
        charIdx = 0;
        deleting = false;
        tick();
      }
    });
  }

  // Word-by-word section heading reveal (GSAP + ScrollTrigger) + Rough Notation highlights.
  const wordRevealTitles = Array.from(document.querySelectorAll("[data-word-reveal]"));
  const roughAnnotations = new Map();

  const buildRoughConfig = (el, animate) => {
    const type = el.dataset.rnType || "underline";
    if (type === "highlight") {
      return {
        type: "highlight",
        color: "rgba(234, 179, 8, 0.28)",
        iterations: 2,
        padding: [2, 6],
        animate,
        animationDuration: 760
      };
    }
    if (type === "circle") {
      return {
        type: "circle",
        color: "#f2c66d",
        strokeWidth: 1.75,
        iterations: 2,
        padding: [5, 12],
        animate,
        animationDuration: 820
      };
    }
    return {
      type: "underline",
      color: "#f2c66d",
      strokeWidth: 2.2,
      iterations: 2,
      padding: 2,
      animate,
      animationDuration: 740
    };
  };

  const showRoughForTitle = (titleEl, animate) => {
    if (!window.RoughNotation) return;
    const targets = Array.from(titleEl.querySelectorAll(".rn-highlight"));
    for (const target of targets) {
      if (roughAnnotations.has(target)) continue;
      const annotation = window.RoughNotation.annotate(target, buildRoughConfig(target, animate));
      roughAnnotations.set(target, annotation);
      annotation.show();
    }
  };

  const splitTitleWords = (titleEl) => {
    const wordInners = [];
    const fragment = document.createDocumentFragment();

    const makeWordSpan = (text, rnSource) => {
      const mask = document.createElement("span");
      mask.className = "word-mask";
      const inner = document.createElement("span");
      inner.className = "word-inner";

      if (rnSource) {
        const clone = document.createElement("span");
        clone.className = rnSource.className;
        if (rnSource.dataset.rnType) clone.dataset.rnType = rnSource.dataset.rnType;
        if (rnSource.hasAttribute("translate")) clone.setAttribute("translate", rnSource.getAttribute("translate"));
        clone.textContent = text;
        inner.appendChild(clone);
      } else {
        inner.textContent = text;
      }

      mask.appendChild(inner);
      wordInners.push(inner);
      return mask;
    };

    const appendSegmentedText = (rawText, rnSource) => {
      const parts = rawText.split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          fragment.appendChild(document.createTextNode(" "));
        } else {
          fragment.appendChild(makeWordSpan(part, rnSource));
        }
      }
    };

    for (const node of Array.from(titleEl.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        appendSegmentedText(node.textContent || "", null);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node;
        appendSegmentedText(el.textContent || "", el.classList.contains("rn-highlight") ? el : null);
      }
    }

    titleEl.textContent = "";
    titleEl.appendChild(fragment);
    return wordInners;
  };

  const setupHeadingAnimations = () => {
    if (wordRevealTitles.length === 0) return;

    if (reducedMotionQuery.matches || !window.gsap || !window.ScrollTrigger) {
      for (const titleEl of wordRevealTitles) {
        showRoughForTitle(titleEl, false);
      }
      return;
    }

    for (const titleEl of wordRevealTitles) {
      const words = splitTitleWords(titleEl);
      if (words.length === 0) continue;
      const headEl = titleEl.closest(".section-head") || titleEl;
      const isAboutHeading = titleEl.id === "tentang-heading";

      const runHeadingTween = () => {
        window.gsap.fromTo(
          words,
          { yPercent: 108, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.095,
            ease: "power3.out",
            clearProps: "willChange",
            onComplete: () => {
              titleEl.classList.add("is-revealed");
              showRoughForTitle(titleEl, true);
            }
          }
        );
      };

      if (isAboutHeading && !hasScrolledReveal) {
        window.gsap.set(words, { yPercent: 108, opacity: 0 });
        onFirstScrollRevealCallbacks.push(runHeadingTween);
        continue;
      }

      window.gsap.fromTo(
        words,
        { yPercent: 108, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.095,
          ease: "power3.out",
          clearProps: "willChange",
          scrollTrigger: {
            trigger: headEl,
            start: "top 90%",
            once: true
          },
          onComplete: () => {
            titleEl.classList.add("is-revealed");
            showRoughForTitle(titleEl, true);
          }
        }
      );
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      });
    }
    window.addEventListener("load", () => {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }, { once: true });
  };

  setupHeadingAnimations();

  // GSAP ScrollTrigger: desktop-only GPU parallax (mobile stays 100% native 120Hz scroll with zero scrub jank).
  if (window.gsap && window.ScrollTrigger && !reducedMotionQuery.matches && window.innerWidth >= 860) {
    const heroEl = document.querySelector(".hero");
    const parallaxLayers = Array.from(document.querySelectorAll("[data-parallax]"));

    if (heroEl && parallaxLayers.length > 0) {
      for (const layer of parallaxLayers) {
        const speed = parseFloat(layer.dataset.parallax || "0.2");
        window.gsap.to(layer, {
          yPercent: -speed * 36,
          force3D: true,
          ease: "none",
          scrollTrigger: {
            trigger: heroEl,
            start: "top top",
            end: "bottom top",
            scrub: 0.25
          }
        });
      }
    }

    const parallaxCards = Array.from(document.querySelectorAll("[data-parallax-card]"));
    for (const card of parallaxCards) {
      window.gsap.fromTo(
        card,
        { y: 14 },
        {
          y: -12,
          force3D: true,
          ease: "none",
          scrollTrigger: {
            trigger: card,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.3
          }
        }
      );
    }
  }

  // Interactive 3D flip card carousel (#skills-deck) with swipe, keyboard, and ScrollTrigger reveal.
  const deckEl = document.getElementById("skills-deck");
  const deckViewport = document.getElementById("deck-viewport");
  const deckCounter = document.getElementById("deck-counter");
  const deckHint = document.getElementById("deck-hint");
  const deckPrevBtn = document.getElementById("deck-prev");
  const deckNextBtn = document.getElementById("deck-next");
  const deckSlots = Array.from(document.querySelectorAll("[data-deck-slot]"));
  const deckButtons = Array.from(document.querySelectorAll("[data-flip-card]"));
  const deckDots = Array.from(document.querySelectorAll("[data-deck-dot]"));

  if (deckEl && deckSlots.length === 3 && deckButtons.length === 3) {
    const total = deckSlots.length;
    let activeIdx = 0;
    const flipped = new Set(reducedMotionQuery.matches ? [0, 1, 2] : []);
    let autoFlipTimer = null;

    const renderDeck = () => {
      const prevIdx = (activeIdx + total - 1) % total;
      const nextIdx = (activeIdx + 1) % total;

      deckSlots.forEach((slot, idx) => {
        const pos = idx === activeIdx ? "center" : idx === prevIdx ? "prev" : "next";
        slot.dataset.pos = pos;
      });

      deckButtons.forEach((btn, idx) => {
        const isOpen = flipped.has(idx);
        btn.classList.toggle("is-flipped", isOpen);
        btn.setAttribute("aria-pressed", String(isOpen));
      });

      deckDots.forEach((dot, idx) => {
        const active = idx === activeIdx;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", String(active));
      });

      if (deckCounter) {
        deckCounter.textContent = `${String(activeIdx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
      }
      if (deckHint) {
        deckHint.textContent = flipped.has(activeIdx)
          ? "Ketuk kartu untuk membalik ke belakang"
          : "Ketuk kartu tengah untuk membuka";
      }
    };

    const goToCard = (nextIdx, flipOpenAfter) => {
      const target = ((nextIdx % total) + total) % total;
      if (autoFlipTimer) {
        window.clearTimeout(autoFlipTimer);
        autoFlipTimer = null;
      }
      // Close previously active card slightly before moving so side cards look crisp like a deck.
      if (!reducedMotionQuery.matches && target !== activeIdx) {
        flipped.delete(activeIdx);
      }
      activeIdx = target;
      renderDeck();

      if (flipOpenAfter) {
        autoFlipTimer = window.setTimeout(() => {
          flipped.add(activeIdx);
          renderDeck();
        }, reducedMotionQuery.matches ? 0 : 240);
      }
    };

    deckButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        if (idx !== activeIdx) {
          goToCard(idx, true);
          return;
        }
        if (flipped.has(idx)) flipped.delete(idx);
        else flipped.add(idx);
        renderDeck();
      });
    });

    if (deckPrevBtn) deckPrevBtn.addEventListener("click", () => goToCard(activeIdx - 1, true));
    if (deckNextBtn) deckNextBtn.addEventListener("click", () => goToCard(activeIdx + 1, true));
    deckDots.forEach((dot, idx) => {
      dot.addEventListener("click", () => goToCard(idx, true));
    });

    if (deckViewport) {
      deckViewport.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goToCard(activeIdx - 1, true);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          goToCard(activeIdx + 1, true);
        }
      });

      let swipeStartX = 0;
      let swipeStartY = 0;
      deckViewport.addEventListener("touchstart", (event) => {
        if (!event.touches[0]) return;
        swipeStartX = event.touches[0].clientX;
        swipeStartY = event.touches[0].clientY;
      }, { passive: true });

      deckViewport.addEventListener("touchend", (event) => {
        if (!event.changedTouches[0]) return;
        const dx = event.changedTouches[0].clientX - swipeStartX;
        const dy = event.changedTouches[0].clientY - swipeStartY;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          goToCard(dx < 0 ? activeIdx + 1 : activeIdx - 1, true);
        }
      }, { passive: true });
    }

    renderDeck();

    // Auto-flip first active card open when the carousel scrolls into view.
    if (!reducedMotionQuery.matches) {
      let hasAutoFlipped = false;
      const triggerInitialFlip = () => {
        if (hasAutoFlipped) return;
        hasAutoFlipped = true;
        autoFlipTimer = window.setTimeout(() => {
          flipped.add(activeIdx);
          renderDeck();
        }, 420);
      };

      if (window.ScrollTrigger) {
        window.ScrollTrigger.create({
          trigger: deckEl,
          start: "top 76%",
          once: true,
          onEnter: triggerInitialFlip
        });
      } else if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            triggerInitialFlip();
            obs.disconnect();
          }
        }, { threshold: 0.2 });
        obs.observe(deckEl);
      }
    }
  }

  // Subtle 3D perspective mouse-tilt on Velamare spotlight artwork frame.
  const tiltStages = Array.from(document.querySelectorAll("[data-tilt-frame]"));
  if (finePointerQuery.matches && !reducedMotionQuery.matches && tiltStages.length > 0) {
    for (const stage of tiltStages) {
      const frame = stage.querySelector(".feature-art-frame");
      if (!frame) continue;
      let tiltRaf = null;
      let rx = 0;
      let ry = 0;

      stage.addEventListener("pointermove", (event) => {
        const rect = stage.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
        const ny = (event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
        ry = nx * 9;
        rx = -ny * 8;
        if (tiltRaf) return;
        tiltRaf = window.requestAnimationFrame(() => {
          frame.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.015)`;
          tiltRaf = null;
        });
      });

      stage.addEventListener("pointerleave", () => {
        if (tiltRaf) {
          window.cancelAnimationFrame(tiltRaf);
          tiltRaf = null;
        }
        frame.style.transform = "";
      });
    }
  }

  // Lightweight pure-CSS GPU card reveal via IntersectionObserver (zero scroll-frame JS jank).
  const motionGroups = Array.from(document.querySelectorAll("[data-motion-group]"));
  const motionCards = Array.from(document.querySelectorAll("[data-motion-card]"));

  if (!reducedMotionQuery.matches && motionCards.length > 0 && "IntersectionObserver" in window) {
    document.documentElement.classList.add("has-motion");

    const revealGroupCards = (group) => {
      if (group.dataset.groupRevealed === "true") return;
      group.dataset.groupRevealed = "true";
      const cards = Array.from(group.querySelectorAll("[data-motion-card]"));
      cards.forEach((card, idx) => {
        card.style.transitionDelay = `${idx * 55}ms`;
        card.dataset.entered = "true";
      });
    };

    const groupObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!hasScrolledReveal && entry.target.closest("#tentang")) {
              onFirstScrollRevealCallbacks.push(() => revealGroupCards(entry.target));
              groupObserver.unobserve(entry.target);
              continue;
            }
            revealGroupCards(entry.target);
            groupObserver.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px 140px 0px", threshold: 0.01 }
    );

    for (const group of motionGroups) {
      groupObserver.observe(group);
    }

    // Use Motion.hover on fine pointer devices only.
    if (window.Motion && finePointerQuery.matches && typeof window.Motion.hover === "function") {
      for (const card of motionCards) {
        if (card.id === "deck-viewport" || card.classList.contains("deck-meta-bar")) continue;
        window.Motion.hover(card, (element) => {
          window.Motion.animate(
            element,
            { y: -5, scale: 1.012 },
            { type: "spring", stiffness: 360, damping: 24 }
          );
          return () => {
            window.Motion.animate(
              element,
              { y: 0, scale: 1 },
              { type: "spring", stiffness: 300, damping: 26 }
            );
          };
        });

        if (card.hasAttribute("data-motion-interactive") && typeof window.Motion.press === "function") {
          window.Motion.press(card, (element) => {
            window.Motion.animate(element, { scale: 0.99 }, { duration: 0.1 });
            return () => {
              window.Motion.animate(
                element,
                { scale: 1 },
                { type: "spring", stiffness: 400, damping: 24 }
              );
            };
          });
        }
      }
    }
  } else {
    for (const card of motionCards) card.dataset.entered = "true";
  }

  // Lottie animation in the features/skills section (#keahlian), looping slowly.
  const lottieContainer = document.getElementById("skills-lottie");
  if (lottieContainer && window.lottie) {
    const skillsAnim = window.lottie.loadAnimation({
      container: lottieContainer,
      renderer: "svg",
      loop: true,
      autoplay: !reducedMotionQuery.matches,
      path: "./assets/lottie/explore-orbit.json"
    });
    skillsAnim.setSpeed(0.45);

    let lottieInViewport = true;
    const syncLottiePlayback = () => {
      if (reducedMotionQuery.matches) {
        skillsAnim.goToAndStop(90, true);
        return;
      }
      if (document.hidden || !lottieInViewport) {
        skillsAnim.pause();
      } else {
        skillsAnim.play();
      }
    };

    skillsAnim.addEventListener("DOMLoaded", () => {
      if (reducedMotionQuery.matches) {
        skillsAnim.goToAndStop(90, true);
      }
    });

    if ("IntersectionObserver" in window) {
      const lottieObserver = new IntersectionObserver(
        (entries) => {
          lottieInViewport = entries.some((entry) => entry.isIntersecting);
          syncLottiePlayback();
        },
        { threshold: 0.05 }
      );
      lottieObserver.observe(lottieContainer);
    }

    document.addEventListener("visibilitychange", syncLottiePlayback);
    reducedMotionQuery.addEventListener("change", syncLottiePlayback);
  }

  // Mouse spotlight tracking on desktop pointers.
  const spotlightCards = Array.from(document.querySelectorAll(".spotlight-card"));
  if (finePointerQuery.matches && !reducedMotionQuery.matches) {
    for (const card of spotlightCards) {
      let rafPending = false;
      let nextX = 0;
      let nextY = 0;

      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        nextX = event.clientX - rect.left;
        nextY = event.clientY - rect.top;
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(() => {
          card.style.setProperty("--spot-x", `${nextX}px`);
          card.style.setProperty("--spot-y", `${nextY}px`);
          rafPending = false;
        });
      });
    }
  }

  // Copy email helper.
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyEmailFeedback = document.getElementById("copy-email-feedback");
  if (copyEmailBtn && copyEmailFeedback) {
    let clearTimer = null;
    const announce = (msg) => {
      copyEmailFeedback.textContent = msg;
      if (clearTimer) window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        copyEmailFeedback.textContent = "";
      }, 3200);
    };

    copyEmailBtn.addEventListener("click", async () => {
      const address = "qodalf@gmail.com";
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(address);
          announce("Alamat email qodalf@gmail.com berhasil disalin.");
        } else {
          announce("Salin manual: qodalf@gmail.com");
        }
      } catch {
        announce("Gagal menyalin otomatis. Salin manual: qodalf@gmail.com");
      }
    });
  }

  // Scroll-triggered background audio (Bertaut by Nadin Amizah) with gentle fade-in.
  const audioEl = document.getElementById("bg-audio");
  const audioPlayBtn = document.getElementById("audio-play-btn");
  const audioMuteBtn = document.getElementById("audio-mute-btn");
  const audioStatus = document.getElementById("audio-status");
  const audioProgressFill = document.getElementById("audio-progress-fill");
  const iconPlay = audioPlayBtn ? audioPlayBtn.querySelector(".audio-icon-play") : null;
  const iconPause = audioPlayBtn ? audioPlayBtn.querySelector(".audio-icon-pause") : null;
  const volOnIcon = document.getElementById("audio-vol-on");
  const volOffIcon = document.getElementById("audio-vol-off");

  if (audioEl && audioPlayBtn && audioMuteBtn && audioStatus) {
    const TARGET_VOLUME = 0.55;
    let userPausedManually = false;
    let hasAutoStarted = false;
    let fadeRaf = null;

    const formatTime = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return "00:00";
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    const fadeVolumeIn = () => {
      if (fadeRaf) window.cancelAnimationFrame(fadeRaf);
      const startTs = performance.now();
      const durationMs = 1200;
      audioEl.volume = 0.02;

      const step = (ts) => {
        const progress = Math.min(1, (ts - startTs) / durationMs);
        audioEl.volume = 0.02 + (TARGET_VOLUME - 0.02) * progress;
        if (progress < 1 && !audioEl.paused) {
          fadeRaf = window.requestAnimationFrame(step);
        } else {
          fadeRaf = null;
        }
      };
      fadeRaf = window.requestAnimationFrame(step);
    };

    const setSvgHidden = (el, hide) => {
      if (!el) return;
      if (hide) el.setAttribute("hidden", "");
      else el.removeAttribute("hidden");
    };

    const syncAudioUI = (playing) => {
      audioPlayBtn.setAttribute("aria-pressed", String(playing));
      audioPlayBtn.setAttribute("aria-label", playing ? "Jeda Bertaut" : "Putar Bertaut oleh Nadin Amizah");
      setSvgHidden(iconPlay, playing);
      setSvgHidden(iconPause, !playing);
    };

    const startPlayback = async (withFade) => {
      if (!audioEl.paused) {
        syncAudioUI(true);
        return true;
      }
      audioStatus.textContent = "Memuat…";
      try {
        audioEl.volume = withFade ? 0.02 : TARGET_VOLUME;
        await audioEl.play();
        syncAudioUI(true);
        if (withFade) fadeVolumeIn();
        return true;
      } catch {
        syncAudioUI(false);
        audioStatus.textContent = "Ketuk putar untuk Bertaut";
        return false;
      }
    };

    const detachScrollTriggers = () => {
      scrollSubscribers.delete(onFirstScroll);
      window.removeEventListener("wheel", onScrollGesture);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onScrollGesture);
      window.removeEventListener("keydown", onScrollKey);
    };

    const triggerFromScroll = async () => {
      if (hasAutoStarted || userPausedManually) return;
      if (document.body.classList.contains("is-lanyard-locked")) return;
      const started = await startPlayback(true);
      if (started) {
        hasAutoStarted = true;
        detachScrollTriggers();
      }
    };

    // Browser autoplay policies allow playback on touch/wheel/key scroll gestures;
    // scroll event also retries for browsers that permit it directly.
    let touchStartY = 0;
    const onTouchStart = (event) => {
      if (event.touches[0]) touchStartY = event.touches[0].clientY;
    };

    const onScrollGesture = (event) => {
      if (event.type === "touchmove" && event.touches[0]) {
        if (Math.abs(event.touches[0].clientY - touchStartY) < 6) return;
      }
      triggerFromScroll();
    };

    const onFirstScroll = (scrollY) => {
      if (scrollY > 12) triggerFromScroll();
    };

    const onScrollKey = (event) => {
      if (["ArrowDown", "PageDown", "Space", " "].includes(event.key)) {
        triggerFromScroll();
      }
    };

    scrollSubscribers.add(onFirstScroll);
    window.addEventListener("wheel", onScrollGesture, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onScrollGesture, { passive: true });
    window.addEventListener("keydown", onScrollKey);

    audioPlayBtn.addEventListener("click", async () => {
      if (!audioEl.paused) {
        userPausedManually = true;
        audioEl.pause();
        return;
      }
      userPausedManually = false;
      const started = await startPlayback(false);
      if (started) {
        hasAutoStarted = true;
        detachScrollTriggers();
      }
    });

    audioEl.addEventListener("playing", () => {
      syncAudioUI(true);
      const dur = formatTime(audioEl.duration);
      audioStatus.textContent = `${formatTime(audioEl.currentTime)} / ${dur}`;
    });

    audioEl.addEventListener("pause", () => {
      syncAudioUI(false);
      if (audioEl.currentTime > 0 && Number.isFinite(audioEl.duration)) {
        audioStatus.textContent = `Dijeda ${formatTime(audioEl.currentTime)}`;
      } else {
        audioStatus.textContent = "Mulai saat digulir";
      }
    });

    audioEl.addEventListener("timeupdate", () => {
      if (!Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
      audioStatus.textContent = `${formatTime(audioEl.currentTime)} / ${formatTime(audioEl.duration)}`;
      if (audioProgressFill) {
        audioProgressFill.style.width = `${(audioEl.currentTime / audioEl.duration) * 100}%`;
      }
    });

    audioEl.addEventListener("error", () => {
      syncAudioUI(false);
      audioStatus.textContent = "Audio gagal dimuat";
    });

    audioMuteBtn.addEventListener("click", () => {
      audioEl.muted = !audioEl.muted;
      audioMuteBtn.setAttribute("aria-pressed", String(audioEl.muted));
      audioMuteBtn.setAttribute("aria-label", audioEl.muted ? "Aktifkan suara musik" : "Bisukan musik");
      setSvgHidden(volOnIcon, audioEl.muted);
      setSvgHidden(volOffIcon, !audioEl.muted);
    });
  }

  // 3D looking-up atmospheric WebGL raymarching sky renderer.
  function createSkyRenderer(canvas) {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false
    });
    if (!gl) return null;

    const vertSrc = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      varying vec2 v_uv;

      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_look;
      uniform vec3 u_zenith;
      uniform vec3 u_horizon;
      uniform vec3 u_sunColor;
      uniform vec3 u_cloudLit;
      uniform vec3 u_cloudShadow;
      uniform vec3 u_sunDir;
      uniform float u_starAmount;
      uniform float u_beamStrength;
      uniform float u_cloudDensity;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);

        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

        float nx00 = mix(n000, n100, f.x);
        float nx10 = mix(n010, n110, f.x);
        float nx01 = mix(n001, n101, f.x);
        float nx11 = mix(n011, n111, f.x);
        float nxy0 = mix(nx00, nx10, f.y);
        float nxy1 = mix(nx01, nx11, f.y);
        return mix(nxy0, nxy1, f.z);
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.54;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p.xz = rot * p.xz;
          p = p * 2.08 + vec3(11.3, 4.7, 7.1);
          a *= 0.49;
        }
        return v;
      }

      float cloudMap(vec3 p, float t) {
        vec3 q = p * vec3(0.36, 0.56, 0.36);
        q.xz += vec2(t * 0.055, t * 0.02);
        float base = fbm(q);
        float puff = 1.0 - abs(noise3(q * 2.6 - vec3(0.0, t * 0.025, 0.0)) * 2.0 - 1.0);
        float h = clamp((p.y - 1.45) / 2.4, 0.0, 1.0);
        float profile = smoothstep(0.0, 0.16, h) * smoothstep(1.0, 0.44, h);
        float shape = base * 0.72 + puff * 0.28;
        float threshold = 0.58 - u_cloudDensity * 0.25;
        return clamp((shape - threshold) * 4.4 * profile, 0.0, 1.0);
      }

      float cloudShadowMap(vec3 p, float t) {
        vec3 q = p * vec3(0.36, 0.56, 0.36);
        q.xz += vec2(t * 0.055, t * 0.02);
        float v = 0.58 * noise3(q) + 0.28 * noise3(q * 2.08 + vec3(11.3, 4.7, 7.1));
        float h = clamp((p.y - 1.45) / 2.4, 0.0, 1.0);
        float profile = smoothstep(0.0, 0.16, h) * smoothstep(1.0, 0.44, h);
        float threshold = 0.48 - u_cloudDensity * 0.22;
        return clamp((v - threshold) * 4.2 * profile, 0.0, 1.0);
      }

      float stars(vec3 rd, float t) {
        vec2 dome = rd.xz / (rd.y + 0.35);
        vec2 grid = floor(dome * 84.0);
        vec2 cell = fract(dome * 84.0) - 0.5;
        float r = hash21(grid);
        if (r < 0.962) return 0.0;
        vec2 offset = vec2(hash21(grid + 13.7), hash21(grid + 29.1)) - 0.5;
        float dist = length(cell - offset * 0.65);
        float twinkle = 0.62 + 0.38 * sin(t * (1.8 + r * 3.0) + r * 40.0);
        return smoothstep(0.1, 0.012, dist) * twinkle * smoothstep(0.04, 0.36, rd.y);
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

        // Camera POV pitched upward ~45 degrees, adapting cleanly to portrait (9:16) and landscape.
        float yaw = u_look.x * 0.3;
        float pitch = clamp(0.76 + u_look.y * 0.22, 0.36, 1.24);

        vec3 forward = normalize(vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)));
        vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
        vec3 up = normalize(cross(right, forward));
        vec3 rd = normalize(forward + uv.x * 1.05 * right + uv.y * 1.05 * up);

        float elev = clamp(rd.y, 0.0, 1.0);
        vec3 sky = mix(u_zenith, u_horizon, pow(1.0 - elev, 2.25));

        vec3 sunDir = normalize(u_sunDir);
        float sunCos = max(dot(rd, sunDir), 0.0);

        // Atmospheric scattering glow and subtle crepuscular rays.
        sky += u_sunColor * pow(sunCos, 5.0) * 0.26;
        sky += u_sunColor * pow(sunCos, 34.0) * 0.44;
        sky += u_sunColor * smoothstep(0.9968, 0.9994, sunCos) * 1.3;

        float beamAngle = atan(rd.x - sunDir.x, rd.y - sunDir.y);
        float rays = (sin(beamAngle * 13.0 + u_time * 0.07) * 0.5 + 0.5)
                   * (sin(beamAngle * 6.0 - u_time * 0.04) * 0.5 + 0.5);
        sky += u_sunColor * rays * pow(sunCos, 4.0) * u_beamStrength * 0.26;

        // High-altitude wispy cirrus clouds.
        if (rd.y > 0.05) {
          vec2 cirrusUv = (rd.xz / (rd.y + 0.14)) * 0.48 + vec2(u_time * 0.008, -u_time * 0.004);
          float c1 = fbm(vec3(cirrusUv * vec2(2.1, 0.65), 2.1));
          float cirrus = smoothstep(0.55, 0.82, c1) * smoothstep(0.05, 0.34, rd.y) * 0.3;
          sky = mix(sky, mix(u_cloudLit, u_sunColor, 0.18), cirrus);
        }

        // Night starfield occluded naturally by clouds.
        if (u_starAmount > 0.01 && rd.y > 0.04) {
          float s1 = stars(rd, u_time);
          float s2 = stars(rd * 1.7 + vec3(0.11, 0.0, 0.07), u_time * 0.7) * 0.7;
          sky += vec3(0.88, 0.94, 1.0) * (s1 + s2) * u_starAmount;
        }

        // Volumetric cumulus raymarching.
        if (rd.y > 0.03) {
          float tMin = 1.45 / max(rd.y, 0.08);
          float tMax = 3.85 / max(rd.y, 0.08);
          tMax = min(tMax, tMin + 13.5);
          float stepLen = (tMax - tMin) / 16.0;
          float dither = hash21(gl_FragCoord.xy + fract(u_time) * 31.0);
          float t = tMin + stepLen * dither;

          vec3 cloudAccum = vec3(0.0);
          float transmittance = 1.0;
          float phase = 0.3 + 0.7 * pow(sunCos, 5.0);

          for (int i = 0; i < 16; i++) {
            vec3 pos = rd * t;
            float dens = cloudMap(pos, u_time);
            if (dens > 0.01) {
              float l1 = cloudShadowMap(pos + sunDir * 0.48, u_time);
              float l2 = cloudShadowMap(pos + sunDir * 1.1, u_time);
              float atten = exp(-(l1 * 1.85 + l2 * 1.05));
              float heightTint = clamp((pos.y - 1.45) / 2.4, 0.0, 1.0);

              vec3 col = mix(u_cloudShadow, u_cloudLit, clamp(atten * 0.88 + heightTint * 0.28, 0.0, 1.0));
              col += u_sunColor * atten * phase * 0.38;

              float distFade = exp(-t * 0.025);
              col = mix(u_horizon, col, clamp(distFade, 0.34, 1.0));

              float alpha = 1.0 - exp(-dens * stepLen * 0.72);
              cloudAccum += transmittance * col * alpha;
              transmittance *= (1.0 - alpha);
              if (transmittance < 0.03) break;
            }
            t += stepLen;
          }

          float horizonFade = smoothstep(0.03, 0.18, rd.y);
          sky = mix(sky, cloudAccum + sky * transmittance, horizonFade);
        }

        // Subtle dithering prevents gradient banding on 8-bit displays.
        float grain = (hash21(gl_FragCoord.xy + fract(u_time * 0.5)) - 0.5) * 0.012;
        sky = sky / (1.0 + sky * 0.2);
        sky = pow(clamp(sky + grain, 0.0, 1.0), vec3(0.96));
        gl_FragColor = vec4(sky, 1.0);
      }
    `;

    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);

    const loc = {
      res: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_time"),
      look: gl.getUniformLocation(program, "u_look"),
      zenith: gl.getUniformLocation(program, "u_zenith"),
      horizon: gl.getUniformLocation(program, "u_horizon"),
      sunColor: gl.getUniformLocation(program, "u_sunColor"),
      cloudLit: gl.getUniformLocation(program, "u_cloudLit"),
      cloudShadow: gl.getUniformLocation(program, "u_cloudShadow"),
      sunDir: gl.getUniformLocation(program, "u_sunDir"),
      starAmount: gl.getUniformLocation(program, "u_starAmount"),
      beamStrength: gl.getUniformLocation(program, "u_beamStrength"),
      cloudDensity: gl.getUniformLocation(program, "u_cloudDensity")
    };

    const cloneParams = (p) => ({
      zenith: p.zenith.slice(),
      horizon: p.horizon.slice(),
      sunColor: p.sunColor.slice(),
      cloudLit: p.cloudLit.slice(),
      cloudShadow: p.cloudShadow.slice(),
      sunDir: p.sunDir.slice(),
      starAmount: p.starAmount,
      beamStrength: p.beamStrength,
      cloudDensity: p.cloudDensity
    });

    const initialPhase = document.documentElement.getAttribute("data-sky") || "malam";
    const cur = cloneParams(SKY_META[initialPhase].params);
    let target = SKY_META[initialPhase].params;

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let scrollBias = 0;

    let simTime = 24.0;
    let lastRenderTs = 0;
    let lastScrollTs = 0;
    let rafId = null;
    let contextLost = false;
    const IDLE_FPS_MS = 1000 / 30;
    const SCROLL_FPS_MS = 1000 / 18;
    const isTouchDevice = !finePointerQuery.matches;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isCompact = Math.min(w, h) < 600;
      const maxEdge = isCompact ? 320 : 640;
      const maxScale = isCompact ? 0.45 : 0.6;
      const scale = Math.min(maxScale, maxEdge / Math.max(w, h, 1));
      canvas.width = Math.max(160, Math.round(w * scale));
      canvas.height = Math.max(160, Math.round(h * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const lerp = (a, b, t) => a + (b - a) * t;
    const lerpVec3 = (out, to, t) => {
      out[0] = lerp(out[0], to[0], t);
      out[1] = lerp(out[1], to[1], t);
      out[2] = lerp(out[2], to[2], t);
    };

    const drawFrame = (blendFactor) => {
      if (contextLost) return;
      lerpVec3(cur.zenith, target.zenith, blendFactor);
      lerpVec3(cur.horizon, target.horizon, blendFactor);
      lerpVec3(cur.sunColor, target.sunColor, blendFactor);
      lerpVec3(cur.cloudLit, target.cloudLit, blendFactor);
      lerpVec3(cur.cloudShadow, target.cloudShadow, blendFactor);
      lerpVec3(cur.sunDir, target.sunDir, blendFactor);
      cur.starAmount = lerp(cur.starAmount, target.starAmount, blendFactor);
      cur.beamStrength = lerp(cur.beamStrength, target.beamStrength, blendFactor);
      cur.cloudDensity = lerp(cur.cloudDensity, target.cloudDensity, blendFactor);

      smoothX = lerp(smoothX, pointerX, blendFactor);
      smoothY = lerp(smoothY, pointerY + scrollBias, blendFactor);

      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.time, simTime);
      gl.uniform2f(loc.look, smoothX, smoothY);
      gl.uniform3fv(loc.zenith, cur.zenith);
      gl.uniform3fv(loc.horizon, cur.horizon);
      gl.uniform3fv(loc.sunColor, cur.sunColor);
      gl.uniform3fv(loc.cloudLit, cur.cloudLit);
      gl.uniform3fv(loc.cloudShadow, cur.cloudShadow);
      gl.uniform3fv(loc.sunDir, cur.sunDir);
      gl.uniform1f(loc.starAmount, cur.starAmount);
      gl.uniform1f(loc.beamStrength, cur.beamStrength);
      gl.uniform1f(loc.cloudDensity, cur.cloudDensity);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.classList.add("is-ready");
    };

    const shouldAnimate = () => !document.hidden && !reducedMotionQuery.matches && !contextLost;

    const loop = (ts) => {
      rafId = null;
      if (!shouldAnimate()) return;
      // On touch devices, yield GPU completely to 60-120fps scroll inertia while actively scrolling
      const scrollingNow = (ts - lastScrollTs) < 160;
      if (!(isTouchDevice && scrollingNow)) {
        const frameBudget = scrollingNow ? SCROLL_FPS_MS : IDLE_FPS_MS;
        if (ts - lastRenderTs >= frameBudget) {
          const dt = Math.min(0.1, (ts - (lastRenderTs || ts)) / 1000);
          lastRenderTs = ts;
          simTime += dt;
          drawFrame(Math.min(1, dt * 2.2));
        }
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const ensureLoop = () => {
      if (shouldAnimate() && rafId === null) {
        lastRenderTs = performance.now();
        rafId = window.requestAnimationFrame(loop);
      } else if (!shouldAnimate() && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener("pointermove", (event) => {
      if (!finePointerQuery.matches || reducedMotionQuery.matches) return;
      pointerX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = -(event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    }, { passive: true });

    let cachedScrollRange = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const refreshScrollRange = () => {
      cachedScrollRange = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    };

    scrollSubscribers.add((scrollY) => {
      lastScrollTs = performance.now();
      if (reducedMotionQuery.matches) return;
      const progress = Math.min(1, Math.max(0, scrollY / cachedScrollRange));
      scrollBias = -progress * 0.42;
    });

    let lastResizeW = window.innerWidth;
    let lastResizeH = window.innerHeight;
    window.addEventListener("load", refreshScrollRange, { passive: true });
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Ignore mobile browser URL-bar show/hide height jitters so WebGL never clears/flashes mid-scroll!
      if (w === lastResizeW && Math.abs(h - lastResizeH) < 180) {
        refreshScrollRange();
        return;
      }
      lastResizeW = w;
      lastResizeH = h;
      resize();
      refreshScrollRange();
      drawFrame(1.0);
    }, { passive: true });

    document.addEventListener("visibilitychange", ensureLoop);
    reducedMotionQuery.addEventListener("change", () => {
      if (reducedMotionQuery.matches) {
        pointerX = 0;
        pointerY = 0;
        scrollBias = 0;
        drawFrame(1.0);
      }
      ensureLoop();
    });

    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      contextLost = true;
      canvas.classList.remove("is-ready");
      ensureLoop();
    });

    canvas.addEventListener("webglcontextrestored", () => {
      contextLost = false;
      resize();
      drawFrame(1.0);
      ensureLoop();
    });

    resize();
    drawFrame(1.0);
    ensureLoop();

    return {
      setTargetPhase(phase) {
        target = (SKY_META[phase] || SKY_META.malam).params;
        if (!shouldAnimate()) drawFrame(1.0);
      }
    };
  }

  // 3D Hanging Lanyard Intro Gate (no drag; tap card to flip smoothly with zero refresh, tap strap to cut & open site).
  const lanyardGate = document.getElementById("lanyard-gate");
  const lanyardStage = lanyardGate ? lanyardGate.querySelector(".lanyard-stage") : null;
  const lanyardStrapBtn = document.getElementById("lanyard-strap-btn");
  const lanyardCardBtn = document.getElementById("lanyard-card-btn");
  const lanyardCardRotor = document.getElementById("lanyard-card-rotor");
  const reopenPassBtns = [
    document.getElementById("reopen-lanyard-desktop"),
    document.getElementById("reopen-lanyard-mobile")
  ].filter(Boolean);

  if (lanyardGate && lanyardStrapBtn && lanyardCardBtn && lanyardCardRotor) {
    let isFlipped = false;
    let isCutting = false;
    let revealTimer = null;
    let hideTimer = null;

    if (lenis && document.body.classList.contains("is-lanyard-locked")) {
      lenis.stop();
    }

    const setFlipped = (next) => {
      isFlipped = Boolean(next);
      lanyardCardRotor.classList.toggle("is-flipped", isFlipped);
      lanyardCardBtn.setAttribute("aria-pressed", String(isFlipped));
      lanyardCardBtn.setAttribute(
        "aria-label",
        isFlipped
          ? "Kartu sedang di sisi belakang. Ketuk untuk kembali ke sisi depan."
          : "Ketuk kartu untuk membalik sisi depan dan belakang."
      );
    };

    const cutStrapAndEnter = () => {
      if (isCutting) return;
      isCutting = true;

      if (revealTimer) window.clearTimeout(revealTimer);
      if (hideTimer) window.clearTimeout(hideTimer);

      lanyardCardBtn.style.transform = "";
      lanyardGate.classList.add("is-cutting");

      const reduce = reducedMotionQuery.matches;
      const revealDelay = reduce ? 40 : 340;
      const hideDelay = reduce ? 120 : 880;

      revealTimer = window.setTimeout(() => {
        lanyardGate.classList.add("is-revealing");
        document.body.classList.remove("is-lanyard-locked");
      }, revealDelay);

      hideTimer = window.setTimeout(() => {
        lanyardGate.hidden = true;
        lanyardGate.classList.remove("is-cutting", "is-revealing");
        isCutting = false;
        if (lenis) lenis.start();
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      }, hideDelay);
    };

    const reopenLanyardGate = () => {
      if (revealTimer) window.clearTimeout(revealTimer);
      if (hideTimer) window.clearTimeout(hideTimer);

      isCutting = false;
      setFlipped(false);
      lanyardCardBtn.style.transform = "";
      lanyardGate.classList.remove("is-cutting", "is-revealing");
      lanyardGate.hidden = false;
      document.body.classList.add("is-lanyard-locked");
      if (lenis) lenis.stop();

      if (lanyardStage && !reducedMotionQuery.matches) {
        lanyardStage.style.animation = "none";
        void lanyardStage.offsetWidth;
        lanyardStage.style.animation = "";
      }
    };

    lanyardCardBtn.addEventListener("click", () => {
      if (isCutting) return;
      setFlipped(!isFlipped);
    });

    lanyardStrapBtn.addEventListener("click", cutStrapAndEnter);

    for (const btn of reopenPassBtns) {
      btn.addEventListener("click", reopenLanyardGate);
    }

    // Subtle hover tilt on fine pointers only (strictly NO drag/pull interaction)
    if (finePointerQuery.matches) {
      lanyardCardBtn.addEventListener("pointermove", (event) => {
        if (reducedMotionQuery.matches || isCutting) return;
        const rect = lanyardCardBtn.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        const rx = (-ny * 7).toFixed(2);
        const ry = (nx * 9).toFixed(2);
        lanyardCardBtn.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      }, { passive: true });

      lanyardCardBtn.addEventListener("pointerleave", () => {
        lanyardCardBtn.style.transform = "";
      }, { passive: true });
    }
  }

  const skyCanvas = document.getElementById("sky-canvas");
  const skyRenderer = skyCanvas ? createSkyRenderer(skyCanvas) : null;

  updateClock();
  window.setInterval(updateClock, 1000);
})();
