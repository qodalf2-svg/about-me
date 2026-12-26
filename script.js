(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const SKY_META = {
    pagi: { greeting: "Selamat pagi dari Klaten" },
    siang: { greeting: "Selamat siang dari Klaten" },
    sore: { greeting: "Selamat sore dari Klaten" },
    malam: { greeting: "Selamat malam dari Klaten" }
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

  function applySkyPhase(phase) {
    const next = SKY_META[phase] ? phase : "malam";
    if (next === activePhase) return;
    activePhase = next;
    document.documentElement.setAttribute("data-sky", activePhase);
    if (greetingEl) greetingEl.textContent = SKY_META[activePhase].greeting;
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

  const immediateScrollSubscribers = new Set();
  const scrollSubscribers = new Set();

  const notifyScrollSubscribers = (scrollY) => {
    for (const fn of scrollSubscribers) fn(scrollY);
  };

  let scrollTicking = false;
  window.addEventListener("scroll", () => {
    const sy = window.scrollY;
    for (const fn of immediateScrollSubscribers) fn(sy);
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      scrollTicking = false;
      notifyScrollSubscribers(window.scrollY);
    });
  }, { passive: true });

  const scrollProgressBar = document.getElementById("scroll-progress-bar");
  let cachedMaxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  let lastDocW = window.innerWidth;
  let lastDocH = window.innerHeight;
  const refreshCachedMaxScroll = () => {
    cachedMaxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  };
  window.addEventListener("load", refreshCachedMaxScroll, { passive: true });
  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === lastDocW && Math.abs(h - lastDocH) < 180) return;
    lastDocW = w;
    lastDocH = h;
    refreshCachedMaxScroll();
  }, { passive: true });
  if (typeof ResizeObserver === "function" && document.body) {
    new ResizeObserver(refreshCachedMaxScroll).observe(document.body);
  }
  if (scrollProgressBar) {
    immediateScrollSubscribers.add((scrollY) => {
      const pct = Math.min(1, Math.max(0, scrollY / cachedMaxScroll));
      scrollProgressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
    });
  }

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

  document.addEventListener("click", (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    closeMobileNav();
  });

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

    const syncTypewriter = () => {
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (reducedMotionQuery.matches) {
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
        document.body.classList.remove("is-lanyard-locked");
      }, revealDelay);

      hideTimer = window.setTimeout(() => {
        lanyardGate.hidden = true;
        lanyardGate.classList.remove("is-cutting", "is-revealing");
        isCutting = false;
        if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
          lastTriggerEl.focus();
          lastTriggerEl = null;
        }
      }, hideDelay);
    };

    const reopenLanyardGate = (triggerEl) => {
      if (revealTimer) window.clearTimeout(revealTimer);
      if (hideTimer) window.clearTimeout(hideTimer);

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

  updateClock();
  window.setInterval(updateClock, 1000);
})();
