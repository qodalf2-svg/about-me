(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  // Atmospheric WIB phase metadata for warm alpine grading and subtle sky overlay.
  const SKY_META = {
    pagi: {
      themeColor: "#161310",
      greeting: "Selamat pagi dari Klaten",
      starAlpha: 0.0,
      mistRgb: [252, 236, 212],
      mistAlpha: 0.13
    },
    siang: {
      themeColor: "#171411",
      greeting: "Selamat siang dari Klaten",
      starAlpha: 0.0,
      mistRgb: [248, 240, 226],
      mistAlpha: 0.11
    },
    sore: {
      themeColor: "#19130f",
      greeting: "Selamat sore dari Klaten",
      starAlpha: 0.14,
      mistRgb: [255, 204, 156],
      mistAlpha: 0.15
    },
    malam: {
      themeColor: "#12100d",
      greeting: "Selamat malam dari Klaten",
      starAlpha: 0.56,
      mistRgb: [220, 206, 188],
      mistAlpha: 0.09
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

  const WORLD_META = {
    gunung: {
      label: "Gunung",
      themeColor: "#14120f",
      mistRgb: [250, 234, 210],
      mistScale: 1.0,
      pauseLabel: "Jeda langit",
      playLabel: "Putar langit",
      pauseAria: "Jeda animasi langit",
      playAria: "Lanjutkan animasi langit"
    },
    laut: {
      label: "Laut",
      themeColor: "#0b1419",
      mistRgb: [192, 228, 240],
      mistScale: 0.72,
      pauseLabel: "Jeda ombak",
      playLabel: "Putar ombak",
      pauseAria: "Jeda animasi ombak laut",
      playAria: "Lanjutkan animasi ombak laut"
    },
    perkotaan: {
      label: "Perkotaan",
      themeColor: "#0e1019",
      mistRgb: [208, 198, 246],
      mistScale: 0.45,
      pauseLabel: "Jeda lalu lintas",
      playLabel: "Putar lalu lintas",
      pauseAria: "Jeda animasi lalu lintas kota",
      playAria: "Lanjutkan animasi lalu lintas kota"
    }
  };
  let activeWorld = document.documentElement.getAttribute("data-world");
  if (!WORLD_META[activeWorld]) activeWorld = "gunung";
  let syncMotionButton = () => {};

  const panState = {
    vw: Math.max(window.innerWidth, 1),
    vh: Math.max(window.innerHeight, 1),
    panHeight: Math.round(window.innerHeight * 2.3),
    drawW: Math.max(window.innerWidth, 1),
    drawH: Math.round(window.innerHeight * 2.3),
    offsetX: 0,
    shiftY: 0
  };

  function syncThemeColor() {
    if (!themeColorMeta) return;
    const worldMeta = WORLD_META[activeWorld];
    const skyMeta = SKY_META[activePhase];
    themeColorMeta.setAttribute("content", (worldMeta && worldMeta.themeColor) || (skyMeta && skyMeta.themeColor) || "#14120f");
  }

  function applySkyPhase(phase) {
    const next = SKY_META[phase] ? phase : "malam";
    if (next === activePhase) return;
    activePhase = next;
    document.documentElement.setAttribute("data-sky", activePhase);
    syncThemeColor();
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

  // Single rAF-coalesced native scroll dispatcher.
  const scrollSubscribers = new Set();
  const notifyScrollSubscribers = (scrollY) => {
    for (const fn of scrollSubscribers) fn(scrollY);
  };

  let scrollTicking = false;
  window.addEventListener("scroll", () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      scrollTicking = false;
      notifyScrollSubscribers(window.scrollY);
    });
  }, { passive: true });

  // Scroll progress bar in header.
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

  // Scrolled header background toggle.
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

  // Mobile navigation drawer with Escape close and focus restoration.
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

  // Close mobile nav automatically when following in-page anchors.
  document.addEventListener("click", (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    closeMobileNav();
  });

  // Typewriter cycle in hero role line; pauses when user pauses sky or enables reduced motion.
  const typewriterEl = document.getElementById("typewriter-text");
  const roles = ["fomo", "penasaran", "nyoba", "bosen"];
  let userPausedMotion = false;
  let syncTypewriter = () => {};

  if (typewriterEl) {
    let roleIdx = 0;
    let charIdx = roles[0].length;
    let deleting = true;
    let timerId = null;

    const tick = () => {
      if (reducedMotionQuery.matches || userPausedMotion) {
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

    syncTypewriter = () => {
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (reducedMotionQuery.matches || userPausedMotion) {
        typewriterEl.textContent = roles.join(", ");
      } else {
        roleIdx = 0;
        charIdx = 0;
        deleting = false;
        tick();
      }
    };

    if (reducedMotionQuery.matches) {
      typewriterEl.textContent = roles.join(", ");
    } else {
      timerId = window.setTimeout(tick, 1300);
    }

    reducedMotionQuery.addEventListener("change", syncTypewriter);
  }

  // Interactive 3D flip-card skills deck (#skills-deck).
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
    const flipped = new Set([0]);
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
      if (!reducedMotionQuery.matches && target !== activeIdx) {
        flipped.delete(activeIdx);
      }
      activeIdx = target;
      renderDeck();

      if (flipOpenAfter) {
        autoFlipTimer = window.setTimeout(() => {
          flipped.add(activeIdx);
          renderDeck();
        }, reducedMotionQuery.matches ? 0 : 220);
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
  }

  // Copy email helper with live-region announcement.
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

  // Background audio player (Bertaut by Nadin Amizah) with scroll-triggered fade-in.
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

  // Subtle drifting mountain mist & twilight star overlay over the photorealistic hero backdrop.
  function createAtmosphereOverlay(canvas) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return null;

    let phase = document.documentElement.getAttribute("data-sky") || "malam";
    let simTime = 12.0;
    let lastRenderTs = 0;
    let rafId = null;
    let heroVisible = true;
    const FRAME_MS = 1000 / 30;

    // Deterministic high-altitude mist wisps & subtle upper-sky stars.
    const wisps = [
      { x: 0.16, y: 0.66, rx: 0.34, ry: 0.09, speed: 0.0085, alpha: 0.72 },
      { x: 0.58, y: 0.74, rx: 0.42, ry: 0.11, speed: 0.0062, alpha: 0.64 },
      { x: 0.84, y: 0.62, rx: 0.30, ry: 0.08, speed: 0.0098, alpha: 0.56 },
      { x: 0.36, y: 0.84, rx: 0.46, ry: 0.12, speed: 0.0050, alpha: 0.78 }
    ];

    const stars = Array.from({ length: 48 }, (_, i) => {
      const s1 = Math.sin(i * 127.1 + 19.3) * 43758.5453;
      const s2 = Math.sin(i * 269.5 + 73.1) * 24634.6345;
      const s3 = Math.sin(i * 419.2 + 11.7) * 19583.1234;
      const f = (v) => v - Math.floor(v);
      return {
        x: f(s1),
        y: 0.04 + f(s2) * 0.34,
        r: 0.7 + f(s3) * 1.15,
        twinkle: 0.8 + f(s1 + s2) * 2.2,
        offset: f(s2 + s3) * Math.PI * 2
      };
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(rect.width || window.innerWidth, 1);
      const h = Math.max(rect.height || window.innerHeight, 1);
      const scale = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(320, Math.round(w * scale));
      canvas.height = Math.max(240, Math.round(h * scale));
    };

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      const meta = SKY_META[phase] || SKY_META.malam;
      ctx.clearRect(0, 0, w, h);

      if (meta.starAlpha > 0.02) {
        for (const st of stars) {
          const pulse = 0.6 + 0.4 * Math.sin(simTime * st.twinkle + st.offset);
          const a = meta.starAlpha * pulse * 0.75;
          ctx.fillStyle = `rgba(232, 240, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const worldMeta = WORLD_META[activeWorld] || WORLD_META.gunung;
      const [r, g, b] = worldMeta.mistRgb || meta.mistRgb;
      const mistScale = worldMeta.mistScale ?? 1.0;
      for (const wisp of wisps) {
        const cx = ((wisp.x + simTime * wisp.speed) % 1.4 - 0.2) * w;
        const cy = (wisp.y + Math.sin(simTime * 0.18 + wisp.x * 6.0) * 0.012) * h;
        const radX = wisp.rx * w;
        const radY = wisp.ry * h;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, radY / Math.max(radX, 1));
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radX);
        const peak = meta.mistAlpha * mistScale * wisp.alpha;
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${peak.toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(peak * 0.38).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, radX, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      canvas.classList.add("is-ready");
    };

    const cloudBands = Array.from(document.querySelectorAll(".cloud-band[data-cloud-speed]")).map((el) => ({
      el,
      speed: parseFloat(el.getAttribute("data-cloud-speed") || "1") || 1,
      offset: parseFloat(el.getAttribute("data-cloud-offset") || "0") || 0
    }));

    const updateCloudBands = () => {
      for (const band of cloudBands) {
        const raw = (band.offset + simTime * band.speed) % 50;
        const xPct = raw > 0 ? raw - 50 : raw;
        band.el.style.transform = `translate3d(${xPct.toFixed(3)}%, 0, 0)`;
      }
    };

    const shouldAnimate = () => !document.hidden && !reducedMotionQuery.matches && !userPausedMotion;
    let lastCloudTs = 0;

    const loop = (ts) => {
      rafId = null;
      if (!shouldAnimate()) return;
      const dt = Math.min(0.1, (ts - (lastCloudTs || ts)) / 1000);
      lastCloudTs = ts;
      simTime += dt;
      updateCloudBands();
      if (ts - lastRenderTs >= FRAME_MS) {
        lastRenderTs = ts;
        drawFrame();
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const ensureLoop = () => {
      if (shouldAnimate() && rafId === null) {
        const now = performance.now();
        lastCloudTs = now;
        lastRenderTs = now;
        rafId = window.requestAnimationFrame(loop);
      } else if (!shouldAnimate() && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    // Deterministic hook for frame-accurate preview capture & testing.
    window.__setCloudTime = (nextSec) => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      simTime = Number(nextSec) || 0;
      updateCloudBands();
      drawFrame();
      if (worldMotionRenderer) worldMotionRenderer.setTime(simTime);
    };

    let lastResizeW = window.innerWidth;
    let lastResizeH = window.innerHeight;
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === lastResizeW && Math.abs(h - lastResizeH) < 180) return;
      lastResizeW = w;
      lastResizeH = h;
      resize();
      drawFrame();
    }, { passive: true });

    document.addEventListener("visibilitychange", ensureLoop);
    reducedMotionQuery.addEventListener("change", () => {
      updateCloudBands();
      drawFrame();
      ensureLoop();
    });

    resize();
    updateCloudBands();
    drawFrame();
    ensureLoop();

    return {
      setTargetPhase(nextPhase) {
        phase = SKY_META[nextPhase] ? nextPhase : "malam";
        drawFrame();
      },
      redraw() {
        drawFrame();
      },
      syncPlayback() {
        ensureLoop();
      }
    };
  }

  // Real-time WebGL ocean water shader directly over bg-ocean-journey.webp (zero video files).
  function createOceanWebGLRenderer(canvas) {
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false
    });
    if (!gl) return null;

    const VS = `
      attribute vec2 aPos;
      varying vec2 vScreen;
      void main() {
        vScreen = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const FS = `
      precision highp float;
      varying vec2 vScreen;
      uniform sampler2D uTex;
      uniform vec2 uViewport;
      uniform vec4 uPan;      // x=offsetX, y=shiftY, z=drawW, w=drawH
      uniform float uTime;
      uniform vec3 uSkyTint;
      uniform float uMotion;  // 1.0 animated, 0.0 static/reduced

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      // Piecewise cliff silhouette calibrated to bg-ocean-journey.webp (1920x2760)
      float cliffEdge(float y) {
        float x = 0.50;
        if (y < 0.215) {
          x = mix(0.495, 0.562, clamp((y - 0.175) / 0.040, 0.0, 1.0));
        } else if (y < 0.255) {
          x = mix(0.562, 0.482, (y - 0.215) / 0.040);
        } else if (y < 0.295) {
          x = mix(0.482, 0.438, (y - 0.255) / 0.040);
        } else if (y < 0.340) {
          x = mix(0.438, 0.456, (y - 0.295) / 0.045);
        } else {
          x = mix(0.456, 0.395, clamp((y - 0.340) / 0.055, 0.0, 1.0));
        }
        return x;
      }

      // Fast single-pass analytical Gerstner wave height + (dh/dx, dh/dy) gradient
      vec3 oceanWaveGrad(vec2 p, float t, vec2 dir, float persp) {
        vec2 q = vec2(p.x, p.y * persp);
        float n = vnoise(q * 3.8 - dir * t * 0.55) * 2.6;
        vec2 k1 = dir * 19.0;
        vec2 k2 = vec2(dir.x * 0.72 - dir.y * 0.54, dir.y * 0.88 + dir.x * 0.22) * 33.0;
        vec2 k3 = vec2(dir.x * 0.45 + dir.y * 0.62, dir.y * 0.80 - dir.x * 0.35) * 52.0;
        vec2 k4 = vec2(-dir.y * 0.40 + dir.x * 0.82, dir.y * 1.05) * 82.0;

        float ph1 = dot(q, k1) - t * 2.45 + n;
        float ph2 = dot(q, k2) - t * 3.20 + n * 0.7 + 1.3;
        float ph3 = dot(q, k3) - t * 4.10 - n * 0.5 + 2.6;
        float ph4 = dot(q, k4) - t * 5.20 + 0.9;

        float h = sin(ph1) * 0.46 + sin(ph2) * 0.27 + sin(ph3) * 0.16 + sin(ph4) * 0.09;
        vec2 g = cos(ph1) * 0.46 * k1
               + cos(ph2) * 0.27 * k2
               + cos(ph3) * 0.16 * k3
               + cos(ph4) * 0.09 * k4;
        return vec3(h, g * 0.018);
      }

      void main() {
        vec2 px = vScreen * uViewport;
        vec2 uv = vec2(
          (px.x - uPan.x) / max(uPan.z, 1.0),
          (px.y - uPan.y) / max(uPan.w, 1.0)
        );
        vec2 clampedUv = clamp(uv, 0.001, 0.999);
        vec4 baseTex = texture2D(uTex, clampedUv);
        vec3 col = baseTex.rgb;

        if (uMotion < 0.01) {
          gl_FragColor = vec4(col, 1.0);
          return;
        }

        float t = uTime;
        float baseLuma = dot(col, vec3(0.299, 0.587, 0.114));

        // --- Zone 1: Upper coastal cliff rolling ocean surf (y: 0.175..0.402, right of cliff) ---
        float cEdge = cliffEdge(clampedUv.y);
        float z1 = smoothstep(cEdge - 0.012, cEdge + 0.036, clampedUv.x)
                 * smoothstep(0.178, 0.208, clampedUv.y)
                 * (1.0 - smoothstep(0.352, 0.402, clampedUv.y));

        // --- Zone 2: Mid sunset horizon swells & sunlit shoreline swash (y: 0.506..0.678) ---
        float z2Depth = clamp((clampedUv.y - 0.506) / 0.172, 0.0, 1.0);
        float z2Swell = smoothstep(0.506, 0.520, clampedUv.y) * (1.0 - smoothstep(0.568, 0.596, clampedUv.y));
        float z2Swash = smoothstep(0.564, 0.594, clampedUv.y) * (1.0 - smoothstep(0.646, 0.678, clampedUv.y));
        float z2 = clamp(z2Swell + z2Swash, 0.0, 1.0);

        // --- Zone 3: Bottom twilight rocky beach surf (y: 0.800..0.962, dark boulders preserved) ---
        float seaStack = smoothstep(0.70, 0.745, clampedUv.x) * (1.0 - smoothstep(0.805, 0.845, clampedUv.y));
        float rockKeep = smoothstep(0.115, 0.255, baseLuma);
        float z3 = smoothstep(0.798, 0.822, clampedUv.y)
                 * (1.0 - smoothstep(0.932, 0.962, clampedUv.y))
                 * (1.0 - seaStack)
                 * rockKeep;

        // Dual-phase staggered flow weights (seamless continuous forward motion without snapping)
        float p0 = fract(t * 0.24);
        float p1 = fract(t * 0.24 + 0.5);
        float flowBlend = abs(2.0 * p0 - 1.0);

        // Apply Zone 1: Rolling coastal swells crashing diagonally toward the cliff
        if (z1 > 0.002) {
          float persp1 = mix(2.7, 1.25, clamp((clampedUv.y - 0.18) / 0.21, 0.0, 1.0));
          vec2 dir1 = normalize(vec2(-0.52, 0.85));
          vec3 wg1 = oceanWaveGrad(clampedUv * vec2(1.4, 2.2), t, dir1, persp1);
          float h0 = wg1.x;
          vec2 grad1 = wg1.yz;

          vec2 flow1 = dir1 * vec2(0.017, 0.013) * z1;
          vec2 rip1 = grad1 * vec2(0.014, 0.011) * z1;
          vec3 sA = texture2D(uTex, clamp(clampedUv - flow1 * (p0 - 0.5) + rip1, 0.001, 0.999)).rgb;
          vec3 sB = texture2D(uTex, clamp(clampedUv - flow1 * (p1 - 0.5) - rip1 * 0.65, 0.001, 0.999)).rgb;
          vec3 water1 = mix(sA, sB, flowBlend);

          float crest = smoothstep(0.28, 0.86, h0);
          float foamMask = smoothstep(0.26, 0.58, dot(water1, vec3(0.33))) * crest;
          float spec = pow(clamp(0.45 + grad1.y * 1.15 - grad1.x * 0.45, 0.0, 1.0), 4.0) * 0.26;
          water1 += uSkyTint * (spec * 0.55 + foamMask * 0.18);
          water1 *= (0.93 + 0.12 * h0);
          col = mix(col, water1, z1);
        }

        // Apply Zone 2: Perspective horizon swells + sunlit shallow wave swash & golden glints
        if (z2 > 0.002) {
          float persp2 = mix(4.2, 1.50, z2Depth);
          vec2 dir2 = vec2(0.08, 0.996);
          vec3 wg2 = oceanWaveGrad(clampedUv * vec2(1.6, 2.5), t * 1.12, dir2, persp2);
          float h0 = wg2.x;
          vec2 grad2 = wg2.yz;

          float flowAmp = mix(0.006, 0.017, z2Depth) * z2;
          vec2 flow2 = vec2(0.0016, flowAmp);
          vec2 rip2 = vec2(grad2.x * 0.016, grad2.y * 0.0085) * z2;

          vec3 sA = texture2D(uTex, clamp(clampedUv - flow2 * (p0 - 0.5) + rip2, 0.001, 0.999)).rgb;
          vec3 sB = texture2D(uTex, clamp(clampedUv - flow2 * (p1 - 0.5) - rip2 * 0.65, 0.001, 0.999)).rgb;
          vec3 water2 = mix(sA, sB, flowBlend);

          float sunCol = exp(-pow((clampedUv.x - 0.175) / 0.145, 2.0));
          float glintNoise = vnoise(vec2(clampedUv.x * 46.0 + sin(t * 0.7) * 1.2, clampedUv.y * 130.0 - t * 2.4));
          float glint = pow(clamp(glintNoise * (0.65 + 0.55 * h0), 0.0, 1.0), 5.0) * sunCol * z2;
          water2 = water2 * (0.94 + 0.11 * h0)
                 + vec3(1.0, 0.87, 0.64) * glint * 0.54
                 + uSkyTint * smoothstep(0.38, 0.90, h0) * z2Swell * 0.11;
          col = mix(col, water2, z2);
        }

        // Apply Zone 3: Twilight misty surf surging & ebbing around solid dark boulders
        if (z3 > 0.002) {
          float surge = sin(t * 0.95 - clampedUv.y * 18.0);
          vec2 dir3 = vec2(0.14, 0.99);
          vec3 wg3 = oceanWaveGrad(clampedUv * vec2(1.5, 2.1), t * 0.78, dir3, 1.75);
          float h0 = wg3.x;
          vec2 grad3 = wg3.yz;

          vec2 flow3 = vec2(0.0045 * surge, 0.010) * z3;
          vec2 rip3 = grad3 * vec2(0.011, 0.008) * z3;
          vec3 sA = texture2D(uTex, clamp(clampedUv - flow3 * (p0 - 0.5) + rip3, 0.001, 0.999)).rgb;
          vec3 sB = texture2D(uTex, clamp(clampedUv - flow3 * (p1 - 0.5) - rip3 * 0.6, 0.001, 0.999)).rgb;
          vec3 water3 = mix(sA, sB, flowBlend);

          float safeWeight = smoothstep(0.09, 0.22, dot(water3, vec3(0.299, 0.587, 0.114)));
          water3 = mix(col, water3, safeWeight);
          float foamPulse = smoothstep(0.15, 0.85, surge * 0.5 + 0.5) * smoothstep(0.26, 0.78, h0);
          water3 += mix(uSkyTint, vec3(0.95, 0.82, 0.72), 0.45) * foamPulse * 0.12;
          col = mix(col, water3, z3);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "aPos");
    const uTex = gl.getUniformLocation(prog, "uTex");
    const uViewport = gl.getUniformLocation(prog, "uViewport");
    const uPan = gl.getUniformLocation(prog, "uPan");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uSkyTint = gl.getUniformLocation(prog, "uSkyTint");
    const uMotion = gl.getUniformLocation(prog, "uMotion");

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let texReady = false;
    let texLoading = false;
    let simTime = 2.4;
    let rafId = null;
    let lastTs = 0;
    let lastDrawTs = 0;
    const FRAME_MS = 1000 / 36;

    const SKY_TINTS = {
      pagi: [0.96, 0.90, 0.80],
      siang: [0.94, 0.97, 1.0],
      sore: [1.0, 0.78, 0.58],
      malam: [0.72, 0.84, 0.96]
    };

    const resize = () => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.0);
      canvas.width = Math.max(320, Math.round(vw * dpr));
      canvas.height = Math.max(240, Math.round(vh * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const ensureTexture = () => {
      if (texReady || texLoading) return;
      texLoading = true;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        texReady = true;
        canvas.classList.add("is-ready");
        renderNow();
        ensureLoop();
      };
      img.onerror = () => {
        texLoading = false;
      };
      img.src = "./assets/img/bg-ocean-journey.webp?v=20";
    };

    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      texReady = false;
      texLoading = false;
      canvas.classList.remove("is-ready");
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    });

    const shouldAnimate = () =>
      texReady &&
      activeWorld === "laut" &&
      !document.hidden &&
      !reducedMotionQuery.matches &&
      !userPausedMotion;

    const renderNow = () => {
      if (!texReady || activeWorld !== "laut") return;
      const sky = document.documentElement.getAttribute("data-sky") || "malam";
      const tint = SKY_TINTS[sky] || SKY_TINTS.malam;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uTex, 0);
      gl.uniform2f(uViewport, panState.vw, panState.vh);
      gl.uniform4f(uPan, panState.offsetX, panState.shiftY, panState.drawW, panState.drawH);
      gl.uniform1f(uTime, simTime);
      gl.uniform3f(uSkyTint, tint[0], tint[1], tint[2]);
      gl.uniform1f(uMotion, reducedMotionQuery.matches ? 0.0 : 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const loop = (ts) => {
      rafId = null;
      if (!shouldAnimate()) return;
      const dt = Math.min(0.1, (ts - (lastTs || ts)) / 1000);
      lastTs = ts;
      simTime += dt;
      if (ts - lastDrawTs >= FRAME_MS) {
        lastDrawTs = ts;
        renderNow();
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const ensureLoop = () => {
      if (activeWorld === "laut") ensureTexture();
      if (shouldAnimate() && rafId === null) {
        const now = performance.now();
        lastTs = now;
        lastDrawTs = now;
        rafId = window.requestAnimationFrame(loop);
      } else if (!shouldAnimate() && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    let lastResizeW = window.innerWidth;
    let lastResizeH = window.innerHeight;
    window.addEventListener("resize", () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw === lastResizeW && Math.abs(vh - lastResizeH) < 180) return;
      lastResizeW = vw;
      lastResizeH = vh;
      resize();
      renderNow();
    }, { passive: true });

    document.addEventListener("visibilitychange", ensureLoop);
    reducedMotionQuery.addEventListener("change", () => {
      renderNow();
      ensureLoop();
    });

    resize();
    if (activeWorld === "laut") ensureTexture();

    return {
      isReady: () => texReady,
      renderNow,
      setTime(nextSec) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        simTime = Number(nextSec) || 0;
        renderNow();
      },
      syncPlayback() {
        renderNow();
        ensureLoop();
      }
    };
  }

  // Realistic scroll-locked living city traffic motion (Perkotaan theme).
  function createWorldMotionRenderer(canvas) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return null;

    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let simTime = 4.0;
    let rafId = null;
    let lastTs = 0;
    let lastDrawTs = 0;
    const FRAME_MS = 1000 / 30;

    const bayGlints = Array.from({ length: 28 }, (_, i) => {
      const f = (v) => v - Math.floor(v);
      const s1 = f(Math.sin(i * 93.7 + 19.1) * 43758.5453);
      const s2 = f(Math.sin(i * 211.3 + 41.7) * 24634.6345);
      const s3 = f(Math.sin(i * 353.9 + 61.3) * 19583.1234);
      return {
        nx: 0.05 + s1 * 0.37,
        ny: 0.285 + s2 * 0.048,
        len: 0.005 + s3 * 0.015,
        warm: s3 > 0.32,
        speed: 1.2 + s2 * 2.1,
        phase: s1 * Math.PI * 2
      };
    });

    // Helper for cubic Bezier point + derivative tangent.
    const evalCubic = (p0, c1, c2, p3, t) => {
      const u = 1 - t;
      const x = u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0];
      const y = u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1];
      const dx = 3 * u * u * (c1[0] - p0[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (p3[0] - c2[0]);
      const dy = 3 * u * u * (c1[1] - p0[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (p3[1] - c2[1]);
      return { x, y, dx, dy };
    };

    const makeLaneCars = (count, seed, minSpeed, maxSpeed, type) => {
      const f = (v) => v - Math.floor(v);
      const list = [];
      for (let i = 0; i < count; i++) {
        const s1 = f(Math.sin((seed * 31 + i) * 127.1 + 7.3) * 43758.5453);
        const s2 = f(Math.sin((seed * 47 + i) * 269.5 + 19.7) * 24634.6345);
        const s3 = f(Math.sin((seed * 71 + i) * 419.2 + 53.1) * 19583.1234);
        list.push({
          offset: (i / count) + (s1 - 0.5) * (0.45 / count),
          speed: minSpeed + s2 * (maxSpeed - minSpeed),
          size: 0.86 + s3 * 0.34,
          warmth: s1,
          brakePhase: s2 * Math.PI * 2,
          type
        });
      }
      return list;
    };

    // Pixel-calibrated city road lanes matched to bg-city-journey.webp (1920x2760).
    const cityStraightLanes = [
      // Top Marina Bay bridge (headlights coming down-left, taillights going up-right)
      { p0: [0.486, 0.292], p1: [0.292, 0.408], scale0: 0.24, scale1: 0.36, kind: "head", cars: makeLaneCars(5, 1, 0.048, 0.068, "micro") },
      { p0: [0.312, 0.412], p1: [0.500, 0.296], scale0: 0.36, scale1: 0.24, kind: "tail", cars: makeLaneCars(5, 2, 0.044, 0.064, "micro") },
      // Top waterfront arterial
      { p0: [0.535, 0.302], p1: [0.950, 0.346], scale0: 0.20, scale1: 0.28, kind: "head", cars: makeLaneCars(4, 3, 0.036, 0.052, "micro") },
      { p0: [0.945, 0.354], p1: [0.530, 0.310], scale0: 0.28, scale1: 0.20, kind: "tail", cars: makeLaneCars(4, 4, 0.034, 0.048, "micro") },

      // Bottom Upper Far Flyover Deck
      { p0: [-0.03, 0.720], p1: [1.03, 0.592], scale0: 0.68, scale1: 0.54, kind: "tail", cars: makeLaneCars(5, 7, 0.068, 0.095, "mid") },
      { p0: [1.03, 0.608], p1: [-0.03, 0.742], scale0: 0.56, scale1: 0.72, kind: "head", cars: makeLaneCars(5, 8, 0.072, 0.102, "mid") },

      // Bottom Main Foreground Elevated Highway Deck (4 crisp lanes with full vehicle bodies)
      { p0: [1.04, 0.642], p1: [-0.04, 0.804], scale0: 0.84, scale1: 1.08, kind: "head", cars: makeLaneCars(5, 9, 0.088, 0.118, "hero") },
      { p0: [1.04, 0.660], p1: [-0.04, 0.828], scale0: 0.88, scale1: 1.14, kind: "head", cars: makeLaneCars(4, 10, 0.105, 0.138, "hero") },
      { p0: [-0.04, 0.858], p1: [1.04, 0.678], scale0: 1.16, scale1: 0.88, kind: "tail", cars: makeLaneCars(5, 11, 0.086, 0.116, "hero") },
      { p0: [-0.04, 0.882], p1: [1.04, 0.696], scale0: 1.18, scale1: 0.90, kind: "tail", cars: makeLaneCars(4, 12, 0.074, 0.100, "hero") }
    ];

    const cityUnderpassLanes = [
      { p0: [0.38, 0.815], p1: [0.76, 1.03], scale0: 0.82, scale1: 1.24, kind: "head", cars: makeLaneCars(4, 13, 0.092, 0.125, "hero") },
      { p0: [0.64, 1.03], p1: [0.31, 0.835], scale0: 1.22, scale1: 0.80, kind: "tail", cars: makeLaneCars(4, 14, 0.084, 0.114, "hero") },
      { p0: [0.11, 0.875], p1: [0.46, 1.03], scale0: 0.86, scale1: 1.18, kind: "head", cars: makeLaneCars(3, 15, 0.076, 0.102, "hero") }
    ];

    // Mid sweeping curved highway ramp.
    const cityCurvedLanes = [
      {
        p0: [0.735, 0.582], c1: [0.805, 0.606], c2: [0.745, 0.628], p3: [0.28, 0.675],
        scale0: 0.34, scale1: 0.66, kind: "head", cars: makeLaneCars(6, 5, 0.072, 0.098, "mid")
      },
      {
        p0: [0.32, 0.680], c1: [0.825, 0.638], c2: [0.915, 0.612], p3: [0.758, 0.583],
        scale0: 0.66, scale1: 0.34, kind: "tail", cars: makeLaneCars(6, 6, 0.068, 0.092, "mid")
      }
    ];

    const resize = () => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(320, Math.round(vw * dpr));
      canvas.height = Math.max(240, Math.round(vh * dpr));
    };

    const mapX = (nx) => (panState.offsetX + nx * panState.drawW) * dpr;
    const mapY = (ny) => (ny * panState.drawH + panState.shiftY) * dpr;
    const unitPx = () => (panState.drawW / 1920) * dpr;

    // Draw one physically-proportioned night vehicle oriented along its exact road vector.
    const drawVehicle = (px, py, angle, scale, car, kind) => {
      const u = unitPx();
      const s = scale * car.size * u;
      if (px < -120 || px > canvas.width + 120 || py < -120 || py > canvas.height + 120) return;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);

      const isHead = kind === "head";
      const bodyLen = 28 * s;
      const bodyWid = 11.5 * s;
      const lampSpread = bodyWid * 0.34;
      const brakePulse = !isHead && Math.sin(simTime * 0.9 + car.brakePhase) > 0.72 ? 1.38 : 1.0;

      if (car.type === "micro") {
        // Distant bridge & arterial traffic: twin crisp light points + soft trail + subtle halation
        const glowR = 9 * s;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
        if (isHead) {
          grad.addColorStop(0, "rgba(255, 244, 214, 0.72)");
          grad.addColorStop(0.45, "rgba(255, 224, 168, 0.24)");
          grad.addColorStop(1, "rgba(255, 224, 168, 0)");
        } else {
          grad.addColorStop(0, "rgba(255, 76, 56, 0.72)");
          grad.addColorStop(0.45, "rgba(235, 42, 28, 0.24)");
          grad.addColorStop(1, "rgba(235, 42, 28, 0)");
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Subtle motion streak behind vehicle
        const trailLen = (isHead ? 18 : 22) * s;
        const tGrad = ctx.createLinearGradient(-trailLen, 0, 2 * s, 0);
        tGrad.addColorStop(0, isHead ? "rgba(255, 232, 188, 0)" : "rgba(255, 62, 42, 0)");
        tGrad.addColorStop(1, isHead ? "rgba(255, 244, 218, 0.52)" : "rgba(255, 86, 62, 0.56)");
        ctx.strokeStyle = tGrad;
        ctx.lineWidth = Math.max(1.1, 2.6 * s);
        ctx.beginPath();
        ctx.moveTo(-trailLen, 0);
        ctx.lineTo(2 * s, 0);
        ctx.stroke();

        // Twin light dots
        ctx.fillStyle = isHead ? "#fff7e2" : "#ff6854";
        const r = Math.max(0.9, 1.5 * s);
        ctx.beginPath();
        ctx.arc(1.5 * s, -lampSpread * 0.85, r, 0, Math.PI * 2);
        ctx.arc(1.5 * s, lampSpread * 0.85, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      // 1) Forward headlight beam cone illuminating dark highway asphalt (for oncoming / hero cars)
      if (isHead) {
        const beamLen = (car.type === "hero" ? 68 : 44) * s;
        const beamGrad = ctx.createLinearGradient(bodyLen * 0.42, 0, bodyLen * 0.42 + beamLen, 0);
        const warmTint = car.warmth > 0.5 ? "255, 242, 206" : "242, 247, 255";
        beamGrad.addColorStop(0, `rgba(${warmTint}, ${car.type === "hero" ? 0.34 : 0.24})`);
        beamGrad.addColorStop(0.42, `rgba(${warmTint}, ${car.type === "hero" ? 0.14 : 0.09})`);
        beamGrad.addColorStop(1, `rgba(${warmTint}, 0)`);
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bodyLen * 0.44, -lampSpread * 1.15);
        ctx.lineTo(bodyLen * 0.44 + beamLen, -bodyWid * 1.65);
        ctx.lineTo(bodyLen * 0.44 + beamLen, bodyWid * 1.65);
        ctx.lineTo(bodyLen * 0.44, lampSpread * 1.15);
        ctx.closePath();
        ctx.fill();
      } else {
        // Outgoing cars: soft crimson asphalt light wake behind twin taillights
        const wakeLen = (car.type === "hero" ? 44 : 32) * s;
        const wakeGrad = ctx.createLinearGradient(-bodyLen * 0.48, 0, -bodyLen * 0.48 - wakeLen, 0);
        wakeGrad.addColorStop(0, `rgba(255, 58, 38, ${(0.34 * brakePulse).toFixed(3)})`);
        wakeGrad.addColorStop(0.5, `rgba(230, 38, 26, ${(0.12 * brakePulse).toFixed(3)})`);
        wakeGrad.addColorStop(1, "rgba(230, 38, 26, 0)");
        ctx.fillStyle = wakeGrad;
        ctx.beginPath();
        ctx.moveTo(-bodyLen * 0.48, -lampSpread * 1.25);
        ctx.lineTo(-bodyLen * 0.48 - wakeLen, -bodyWid * 1.15);
        ctx.lineTo(-bodyLen * 0.48 - wakeLen, bodyWid * 1.15);
        ctx.lineTo(-bodyLen * 0.48, lampSpread * 1.25);
        ctx.closePath();
        ctx.fill();
      }

      // 2) Dark realistic angled vehicle body chassis + subtle roof/windshield sheen
      if (car.type === "hero") {
        // Ground contact shadow
        ctx.fillStyle = "rgba(6, 7, 10, 0.56)";
        ctx.beginPath();
        ctx.roundRect(-bodyLen * 0.54, -bodyWid * 0.58, bodyLen * 1.08, bodyWid * 1.16, 4.2 * s);
        ctx.fill();

        // Dark metallic car shell
        ctx.fillStyle = car.warmth > 0.65 ? "#262830" : car.warmth > 0.3 ? "#1b1d24" : "#2f2a27";
        ctx.strokeStyle = "rgba(255, 228, 186, 0.16)";
        ctx.lineWidth = Math.max(0.7, 0.9 * s);
        ctx.beginPath();
        ctx.roundRect(-bodyLen * 0.5, -bodyWid * 0.5, bodyLen, bodyWid, 3.6 * s);
        ctx.fill();
        ctx.stroke();

        // Subtle cabin roof highlight catching sodium streetlights
        ctx.fillStyle = "rgba(245, 224, 192, 0.14)";
        ctx.beginPath();
        ctx.roundRect(-bodyLen * 0.18, -bodyWid * 0.34, bodyLen * 0.38, bodyWid * 0.68, 2.2 * s);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(18, 20, 26, 0.72)";
        ctx.beginPath();
        ctx.roundRect(-bodyLen * 0.46, -bodyWid * 0.46, bodyLen * 0.92, bodyWid * 0.92, 2.8 * s);
        ctx.fill();
      }

      // 3) Crisp paired headlights & taillights
      const headX = bodyLen * 0.47;
      const tailX = -bodyLen * 0.47;
      const headR = Math.max(1.2, (isHead ? 2.3 : 1.3) * s);
      const tailR = Math.max(1.2, (!isHead ? 2.3 : 1.2) * s);

      // Front headlights
      ctx.fillStyle = isHead ? (car.warmth > 0.5 ? "#fff4d2" : "#f5f9ff") : "rgba(255, 236, 198, 0.48)";
      ctx.beginPath();
      ctx.arc(headX, -lampSpread, headR, 0, Math.PI * 2);
      ctx.arc(headX, lampSpread, headR, 0, Math.PI * 2);
      ctx.fill();

      // Rear taillights
      ctx.fillStyle = !isHead ? "#ff523d" : "rgba(235, 56, 42, 0.52)";
      ctx.beginPath();
      ctx.arc(tailX, -lampSpread, tailR, 0, Math.PI * 2);
      ctx.arc(tailX, lampSpread, tailR, 0, Math.PI * 2);
      ctx.fill();

      // Soft lamp bloom strictly around primary facing lamps
      const primaryX = isHead ? headX : tailX;
      const bloomR = (isHead ? 10 : 10 * brakePulse) * s;
      const bloom = ctx.createRadialGradient(primaryX, 0, 0, primaryX, 0, bloomR);
      if (isHead) {
        bloom.addColorStop(0, "rgba(255, 246, 220, 0.62)");
        bloom.addColorStop(0.5, "rgba(255, 224, 166, 0.16)");
        bloom.addColorStop(1, "rgba(255, 224, 166, 0)");
      } else {
        bloom.addColorStop(0, `rgba(255, 72, 52, ${(0.64 * brakePulse).toFixed(3)})`);
        bloom.addColorStop(0.5, `rgba(238, 38, 24, ${(0.18 * brakePulse).toFixed(3)})`);
        bloom.addColorStop(1, "rgba(238, 38, 24, 0)");
      }
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(primaryX, 0, bloomR, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawStraightLane = (lane) => {
      const x0 = mapX(lane.p0[0]);
      const y0 = mapY(lane.p0[1]);
      const x1 = mapX(lane.p1[0]);
      const y1 = mapY(lane.p1[1]);
      const minY = Math.min(y0, y1);
      const maxY = Math.max(y0, y1);
      if (maxY < -100 || minY > canvas.height + 100) return;

      const angle = Math.atan2(y1 - y0, x1 - x0);
      for (const car of lane.cars) {
        const t = ((car.offset + simTime * car.speed) % 1 + 1) % 1;
        const px = x0 + (x1 - x0) * t;
        const py = y0 + (y1 - y0) * t;
        const sc = lane.scale0 + (lane.scale1 - lane.scale0) * t;
        drawVehicle(px, py, angle, sc, car, lane.kind);
      }
    };

    const drawCityMotion = () => {
      const h = canvas.height;
      const u = unitPx();

      // 1) Top bay water light reflections & slow tower aviation beacons
      if (mapY(0.42) > -40 && mapY(0.16) < h + 40) {
        for (const g of bayGlints) {
          const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(simTime * g.speed + g.phase), 1.8);
          const x = mapX(g.nx + Math.sin(simTime * 0.5 + g.phase) * 0.002);
          const y = mapY(g.ny);
          const half = g.len * panState.drawW * dpr * 0.5;
          ctx.strokeStyle = g.warm
            ? `rgba(255, 206, 134, ${(pulse * 0.30).toFixed(3)})`
            : `rgba(218, 232, 248, ${(pulse * 0.24).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, 1.5 * u);
          ctx.beginPath();
          ctx.moveTo(x - half, y);
          ctx.lineTo(x + half, y);
          ctx.stroke();
        }

        // Slow subtle red aviation warning beacons on tallest skyline peaks
        const beacons = [[0.697, 0.192, 0.0], [0.556, 0.376, 1.8]];
        for (const [bx, by, ph] of beacons) {
          const glow = Math.pow(0.5 + 0.5 * Math.sin(simTime * 1.8 + ph), 3.0);
          if (glow < 0.08) continue;
          const x = mapX(bx);
          const y = mapY(by);
          const r = 6.5 * u;
          const bg = ctx.createRadialGradient(x, y, 0, x, y, r);
          bg.addColorStop(0, `rgba(255, 72, 58, ${(glow * 0.85).toFixed(3)})`);
          bg.addColorStop(1, "rgba(255, 72, 58, 0)");
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2) Lower underpass street cars (clipped strictly underneath the concrete flyover bridge!)
      if (mapY(1.0) > -60 && mapY(0.70) < h + 60) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mapX(-0.04), mapY(0.916));
        ctx.lineTo(mapX(0.50), mapY(0.804));
        ctx.lineTo(mapX(1.04), mapY(0.708));
        ctx.lineTo(mapX(1.04), mapY(1.05));
        ctx.lineTo(mapX(-0.04), mapY(1.05));
        ctx.closePath();
        ctx.clip();
        for (const lane of cityUnderpassLanes) drawStraightLane(lane);
        ctx.restore();
      }

      // 3) Mid sweeping curved highway ramp cars
      if (mapY(0.70) > -60 && mapY(0.56) < h + 60) {
        for (const lane of cityCurvedLanes) {
          for (const car of lane.cars) {
            const t = ((car.offset + simTime * car.speed) % 1 + 1) % 1;
            const pt = evalCubic(lane.p0, lane.c1, lane.c2, lane.p3, t);
            const px = mapX(pt.x);
            const py = mapY(pt.y);
            const angle = Math.atan2(pt.dy * panState.drawH, pt.dx * panState.drawW);
            const sc = lane.scale0 + (lane.scale1 - lane.scale0) * t;
            drawVehicle(px, py, angle, sc, car, lane.kind);
          }
        }
      }

      // 4) Top bridge + foreground multi-tier elevated flyover cars
      for (const lane of cityStraightLanes) drawStraightLane(lane);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (activeWorld === "perkotaan") {
        drawCityMotion();
      }
    };

    const shouldAnimate = () =>
      !document.hidden &&
      !reducedMotionQuery.matches &&
      !userPausedMotion &&
      activeWorld === "perkotaan";

    const loop = (ts) => {
      rafId = null;
      if (!shouldAnimate()) return;
      const dt = Math.min(0.1, (ts - (lastTs || ts)) / 1000);
      lastTs = ts;
      simTime += dt;
      if (ts - lastDrawTs >= FRAME_MS) {
        lastDrawTs = ts;
        drawFrame();
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const ensureLoop = () => {
      if (shouldAnimate() && rafId === null) {
        const now = performance.now();
        lastTs = now;
        lastDrawTs = now;
        rafId = window.requestAnimationFrame(loop);
      } else if (!shouldAnimate() && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    let lastResizeW = window.innerWidth;
    let lastResizeH = window.innerHeight;
    window.addEventListener("resize", () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw === lastResizeW && Math.abs(vh - lastResizeH) < 180) return;
      lastResizeW = vw;
      lastResizeH = vh;
      resize();
      drawFrame();
    }, { passive: true });

    document.addEventListener("visibilitychange", ensureLoop);
    reducedMotionQuery.addEventListener("change", () => {
      drawFrame();
      ensureLoop();
    });

    resize();
    drawFrame();
    ensureLoop();

    return {
      renderNow() {
        drawFrame();
      },
      setTime(nextSec) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        simTime = Number(nextSec) || 0;
        drawFrame();
      },
      syncPlayback() {
        drawFrame();
        ensureLoop();
      }
    };
  }

  // Continuous seamless scroll-linked vertical pan across one unbroken panorama.
  function initMountainParallax() {
    const worldPan = document.getElementById("world-photo-pan");
    if (!worldPan) return;

    const IMG_W = 1920;
    const IMG_H = 2760;
    const IMAGE_ASPECT = IMG_H / IMG_W;

    const syncPanDimensions = () => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      let panHeight;
      if (vw >= vh) {
        panHeight = Math.max(Math.round(vh * 2.25), Math.round(vw * IMAGE_ASPECT));
      } else {
        panHeight = Math.round(vh * 2.38);
      }
      worldPan.style.height = `${panHeight}px`;
      const coverScale = Math.max(vw / IMG_W, panHeight / IMG_H);
      panState.vw = vw;
      panState.vh = vh;
      panState.panHeight = panHeight;
      panState.drawW = IMG_W * coverScale;
      panState.drawH = IMG_H * coverScale;
      panState.offsetX = (vw - panState.drawW) * 0.5;
    };

    const update = (scrollY) => {
      const vh = Math.max(window.innerHeight, 1);
      const maxScroll = Math.max(document.documentElement.scrollHeight - vh, 1);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      const maxPan = Math.max(panState.panHeight - vh, 0);
      const shiftY = -progress * maxPan;
      panState.shiftY = shiftY;
      worldPan.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
      if (oceanRenderer) oceanRenderer.renderNow();
      if (worldMotionRenderer) worldMotionRenderer.renderNow();
    };

    syncPanDimensions();
    window.addEventListener("resize", () => {
      syncPanDimensions();
      update(window.scrollY);
    }, { passive: true });
    window.addEventListener("load", () => {
      syncPanDimensions();
      update(window.scrollY);
    }, { passive: true });

    scrollSubscribers.add(update);
    update(window.scrollY);
  }

  // Pause/resume control for continuous atmosphere, waves, traffic & typewriter motion (>5s).
  const skyMotionBtn = document.getElementById("sky-motion-btn");
  const skyMotionLabel = document.getElementById("sky-motion-label");
  if (skyMotionBtn && skyMotionLabel) {
    syncMotionButton = () => {
      const paused = userPausedMotion || reducedMotionQuery.matches;
      const meta = WORLD_META[activeWorld] || WORLD_META.gunung;
      document.body.classList.toggle("is-sky-paused", paused);
      skyMotionBtn.setAttribute("aria-pressed", String(paused));
      skyMotionBtn.setAttribute("aria-label", paused ? meta.playAria : meta.pauseAria);
      skyMotionLabel.textContent = paused ? meta.playLabel : meta.pauseLabel;
    };

    skyMotionBtn.addEventListener("click", () => {
      userPausedMotion = !userPausedMotion;
      syncMotionButton();
      syncTypewriter();
      if (skyRenderer) skyRenderer.syncPlayback();
      if (oceanRenderer) oceanRenderer.syncPlayback();
      if (worldMotionRenderer) worldMotionRenderer.syncPlayback();
    });

    reducedMotionQuery.addEventListener("change", syncMotionButton);
    syncMotionButton();
  }

  // Post-lanyard theme selector gate (shown right after the lanyard strap is cut).
  const themeGate = document.getElementById("theme-gate");
  const themeGateCards = themeGate ? Array.from(themeGate.querySelectorAll("[data-gate-world]")) : [];
  const themeGateSkip = document.getElementById("theme-gate-skip");
  let themeGateCloseTimer = null;
  let themeGateLastTrigger = null;

  const syncThemeGateCards = () => {
    themeGateCards.forEach((card) => {
      const isCurrent = card.dataset.gateWorld === activeWorld;
      card.classList.toggle("is-current", isCurrent);
    });
    if (themeGateSkip && WORLD_META[activeWorld]) {
      themeGateSkip.textContent = `Lanjut dengan tema ${WORLD_META[activeWorld].label}`;
    }
  };

  const openThemeGate = (triggerEl) => {
    if (!themeGate) {
      document.body.classList.remove("is-lanyard-locked");
      return;
    }
    if (themeGateCloseTimer) window.clearTimeout(themeGateCloseTimer);
    themeGateLastTrigger = triggerEl || null;
    syncThemeGateCards();
    themeGate.classList.remove("is-leaving", "is-visible");
    themeGate.hidden = false;
    document.body.classList.add("is-theme-gate-open");
    document.body.classList.remove("is-lanyard-locked");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        themeGate.classList.add("is-visible");
        const activeCard = themeGateCards.find((c) => c.dataset.gateWorld === activeWorld) || themeGateCards[0];
        if (activeCard) activeCard.focus();
      });
    });
  };

  const closeThemeGateAndEnter = (chosenWorld) => {
    if (!themeGate || themeGate.hidden) return;
    if (chosenWorld && WORLD_META[chosenWorld]) {
      applyWorldTheme(chosenWorld, { persist: true });
    }
    themeGate.classList.add("is-leaving");
    themeGate.classList.remove("is-visible");
    document.body.classList.remove("is-theme-gate-open");
    const delay = reducedMotionQuery.matches ? 40 : 340;
    if (themeGateCloseTimer) window.clearTimeout(themeGateCloseTimer);
    themeGateCloseTimer = window.setTimeout(() => {
      themeGate.hidden = true;
      themeGate.classList.remove("is-leaving");
      if (themeGateLastTrigger && typeof themeGateLastTrigger.focus === "function") {
        themeGateLastTrigger.focus();
        themeGateLastTrigger = null;
      }
    }, delay);
  };

  if (themeGate) {
    themeGateCards.forEach((card, idx) => {
      card.addEventListener("mouseenter", () => {
        const w = card.dataset.gateWorld;
        if (w && w !== activeWorld) applyWorldTheme(w, { persist: false });
      });
      card.addEventListener("focus", () => {
        const w = card.dataset.gateWorld;
        if (w && w !== activeWorld) applyWorldTheme(w, { persist: false });
      });
      card.addEventListener("click", () => {
        closeThemeGateAndEnter(card.dataset.gateWorld);
      });
      card.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          themeGateCards[(idx + 1) % themeGateCards.length].focus();
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          themeGateCards[(idx - 1 + themeGateCards.length) % themeGateCards.length].focus();
        }
      });
    });

    if (themeGateSkip) {
      themeGateSkip.addEventListener("click", () => closeThemeGateAndEnter(activeWorld));
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !themeGate.hidden) {
        event.preventDefault();
        closeThemeGateAndEnter(activeWorld);
      }
    });
  }

  // 3D hanging lanyard gate: tap card to flip, tap strap or press Escape to enter theme selector.
  const lanyardGate = document.getElementById("lanyard-gate");
  const lanyardStage = lanyardGate ? lanyardGate.querySelector(".lanyard-stage") : null;
  const lanyardStrapBtn = document.getElementById("lanyard-strap-btn");
  const lanyardCardBtn = document.getElementById("lanyard-card-btn");
  const lanyardCardRotor = document.getElementById("lanyard-card-rotor");
  const reopenPassBtns = [
    document.getElementById("reopen-lanyard-desktop"),
    document.getElementById("reopen-lanyard-mobile"),
    document.getElementById("reopen-lanyard-outro")
  ].filter(Boolean);

  if (lanyardGate && lanyardStrapBtn && lanyardCardBtn && lanyardCardRotor) {
    let isFlipped = false;
    let isCutting = false;
    let revealTimer = null;
    let hideTimer = null;
    let lastTriggerEl = null;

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
      const revealDelay = reduce ? 40 : 320;
      const hideDelay = reduce ? 100 : 760;

      revealTimer = window.setTimeout(() => {
        lanyardGate.classList.add("is-revealing");
        openThemeGate(lastTriggerEl);
        lastTriggerEl = null;
      }, revealDelay);

      hideTimer = window.setTimeout(() => {
        lanyardGate.hidden = true;
        lanyardGate.classList.remove("is-cutting", "is-revealing");
        isCutting = false;
      }, hideDelay);
    };

    const reopenLanyardGate = (triggerEl) => {
      if (revealTimer) window.clearTimeout(revealTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      if (themeGate && !themeGate.hidden) {
        themeGate.hidden = true;
        themeGate.classList.remove("is-visible", "is-leaving");
        document.body.classList.remove("is-theme-gate-open");
      }

      lastTriggerEl = triggerEl || null;
      isCutting = false;
      setFlipped(false);
      lanyardCardBtn.style.transform = "";
      lanyardGate.classList.remove("is-cutting", "is-revealing");
      lanyardGate.hidden = false;
      document.body.classList.add("is-lanyard-locked");

      if (lanyardStage && !reducedMotionQuery.matches) {
        lanyardStage.style.animation = "none";
        void lanyardStage.offsetWidth;
        lanyardStage.style.animation = "";
      }
      lanyardStrapBtn.focus();
    };

    lanyardCardBtn.addEventListener("click", () => {
      if (isCutting) return;
      setFlipped(!isFlipped);
    });

    lanyardStrapBtn.addEventListener("click", cutStrapAndEnter);

    for (const btn of reopenPassBtns) {
      btn.addEventListener("click", () => reopenLanyardGate(btn));
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !lanyardGate.hidden) {
        event.preventDefault();
        cutStrapAndEnter();
      }
    });
  }

  // Interactive background theme switcher (Gunung / Laut / Perkotaan) with persistence.
  const worldOptions = Array.from(document.querySelectorAll("[data-world-option]"));
  const themeActiveBadge = document.getElementById("theme-active-badge");
  const WORLD_STORAGE_KEY = "qodri_world_theme";

  const applyWorldTheme = (nextWorld, options = {}) => {
    const world = WORLD_META[nextWorld] ? nextWorld : "gunung";
    activeWorld = world;
    document.documentElement.setAttribute("data-world", world);
    syncThemeColor();

    worldOptions.forEach((btn) => {
      const isSelected = btn.dataset.worldOption === world;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-checked", String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
      if (isSelected && options.focus) btn.focus();
    });

    if (themeActiveBadge) {
      themeActiveBadge.textContent = `Aktif: ${WORLD_META[world].label}`;
    }

    if (options.persist !== false) {
      try {
        window.localStorage.setItem(WORLD_STORAGE_KEY, world);
      } catch {}
    }

    syncMotionButton();
    syncThemeGateCards();
    if (skyRenderer) skyRenderer.redraw();
    if (oceanRenderer) oceanRenderer.syncPlayback();
    if (worldMotionRenderer) worldMotionRenderer.syncPlayback();
  };

  const skyCanvas = document.getElementById("sky-canvas");
  const oceanCanvas = document.getElementById("ocean-webgl-canvas");
  const worldMotionCanvas = document.getElementById("world-motion-canvas");
  const skyRenderer = skyCanvas ? createAtmosphereOverlay(skyCanvas) : null;
  const oceanRenderer = oceanCanvas ? createOceanWebGLRenderer(oceanCanvas) : null;
  const worldMotionRenderer = worldMotionCanvas ? createWorldMotionRenderer(worldMotionCanvas) : null;

  if (worldOptions.length) {
    worldOptions.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        applyWorldTheme(btn.dataset.worldOption, { persist: true });
      });

      btn.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          const nextBtn = worldOptions[(idx + 1) % worldOptions.length];
          applyWorldTheme(nextBtn.dataset.worldOption, { persist: true, focus: true });
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          const prevBtn = worldOptions[(idx - 1 + worldOptions.length) % worldOptions.length];
          applyWorldTheme(prevBtn.dataset.worldOption, { persist: true, focus: true });
        } else if (event.key === "Home") {
          event.preventDefault();
          applyWorldTheme(worldOptions[0].dataset.worldOption, { persist: true, focus: true });
        } else if (event.key === "End") {
          event.preventDefault();
          applyWorldTheme(worldOptions[worldOptions.length - 1].dataset.worldOption, { persist: true, focus: true });
        }
      });
    });

    applyWorldTheme(activeWorld, { persist: false });
  }

  initMountainParallax();

  updateClock();
  window.setInterval(updateClock, 1000);
})();
