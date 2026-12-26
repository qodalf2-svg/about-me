(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const wibTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });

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
  const headerClockEl = document.getElementById("header-clock");
  const yearEl = document.getElementById("year");

  function updateClock() {
    const now = new Date();
    const time = wibTime.format(now);
    const date = dateFormatter.format(now);
    if (headerClockEl) headerClockEl.textContent = `${time} WIB`;
    if (dateEl && dateEl.textContent !== date) {
      dateEl.textContent = date;
      if (yearEl) yearEl.textContent = dateFormatter.formatToParts(now).find(part => part.type === "year").value;
    }
    const phase = getPhaseFromHour(parseInt(time, 10));
    if (phase !== activePhase) {
      activePhase = phase;
      document.documentElement.dataset.sky = phase;
      if (greetingEl) greetingEl.textContent = `Selamat ${phase} dari Klaten`;
    }
    window.setTimeout(updateClock, 60000 - now.getTime() % 60000);
  }

  const isGateCoveringScreen = () => document.body.classList.contains("is-lanyard-locked");

  const scrollSubscribers = new Set();
  let scrollTicking = false;
  window.addEventListener("scroll", () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      scrollTicking = false;
      const y = window.scrollY;
      for (const fn of scrollSubscribers) fn(y);
    });
  }, { passive: true });

  if (!window.CSS?.supports("animation-timeline: scroll(root block)")) {
    const progressBar = document.getElementById("scroll-progress-bar");
    let maxScroll = 1;
    const updateProgress = (y) => {
      const progress = Math.min(1, Math.max(0, y / maxScroll));
      progressBar.style.transform = `scaleX(${progress})`;
    };
    const measurePage = () => {
      const root = document.documentElement;
      maxScroll = Math.max(1, root.scrollHeight - root.clientHeight);
      updateProgress(window.scrollY);
    };
    scrollSubscribers.add(updateProgress);
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(measurePage);
      observer.observe(document.body);
    }
    window.addEventListener("resize", measurePage, { passive: true });
    window.addEventListener("load", measurePage);
    measurePage();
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

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      document.body.classList.toggle("compact-audio", !entry.isIntersecting);
    }, { rootMargin: "-154px 0px 0px" }).observe(document.getElementById("beranda"));

    const links = document.querySelectorAll(".nav-link, .mobile-nav-link");
    const sectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        for (const link of links) {
          if (link.hash !== "#" + entry.target.id) continue;
          if (entry.isIntersecting) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }
    }, { rootMargin: "-25% 0px -74% 0px" });
    document.querySelectorAll("section.section").forEach(section => sectionObserver.observe(section));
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
  let userPausedMotion = false;
  let syncTypewriter = () => {};

  if (typewriterEl) {
    let roleIdx = 0;
    let charIdx = roles[0].length;
    let deleting = true;
    let timerId = null;

    let inView = true;
    const tick = () => {
      if (reducedMotionQuery.matches || userPausedMotion) {
        typewriterEl.textContent = roles.join(", ");
        return;
      }
      if (document.hidden || !inView || isGateCoveringScreen()) return;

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

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncTypewriter();
      }).observe(typewriterEl.parentElement);
    }
    syncTypewriter();
    document.addEventListener("visibilitychange", syncTypewriter);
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
    let starting = false;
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
      if (hasAutoStarted || starting || userPausedManually || isGateCoveringScreen()) return;
      starting = true;
      hasAutoStarted = await startPlayback(true);
      starting = false;
      detachScrollTriggers();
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
        audioProgressFill.style.transform = `scaleX(${audioEl.currentTime / audioEl.duration})`;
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

  const motionToggle = document.getElementById("motion-toggle");
  motionToggle.addEventListener("click", () => {
    userPausedMotion = document.body.classList.toggle("motion-paused");
    motionToggle.title = userPausedMotion ? "Lanjutkan animasi" : "Jeda animasi";
    motionToggle.setAttribute("aria-label", motionToggle.title);
    syncTypewriter();
  });

  const openProject = (hash) => {
    const project = document.getElementById(hash.slice(1));
    if (project?.matches("details.project")) project.open = true;
  };

  for (const planet of document.querySelectorAll(".planet")) {
    planet.addEventListener("click", () => openProject(planet.hash));
  }
  window.addEventListener("hashchange", () => openProject(location.hash));
  openProject(location.hash);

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
        syncTypewriter();
      }, revealDelay);

      hideTimer = window.setTimeout(() => {
        lanyardGate.hidden = true;
        lastTriggerEl?.focus({ preventScroll: true });
        lastTriggerEl = null;
        lanyardGate.classList.remove("is-cutting", "is-revealing");
        isCutting = false;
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
      syncTypewriter();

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
})();
