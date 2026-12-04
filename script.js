(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  // Always lock page sky to Klaten daytime.
  document.documentElement.setAttribute("data-sky", "siang");

  // Live WIB (Asia/Jakarta) clock and date.
  const dateFormatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const dateEl = document.getElementById("wib-date");
  const clockEl = document.getElementById("wib-clock");
  const headerClockEl = document.getElementById("header-clock");
  const yearEl = document.getElementById("year");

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
      hhmm: `${map.hour || "12"}:${map.minute || "00"}`,
      hhmmss: `${map.hour || "12"}:${map.minute || "00"}:${map.second || "00"}`
    };
  }

  function updateClock() {
    const now = new Date();
    const wib = getWibParts(now);

    if (clockEl) clockEl.textContent = `${wib.hhmmss} WIB`;
    if (headerClockEl) headerClockEl.textContent = `${wib.hhmm} WIB`;
    if (dateEl) dateEl.textContent = dateFormatter.format(now);
    if (yearEl) {
      yearEl.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        year: "numeric"
      }).format(now);
    }
  }

  updateClock();
  window.setInterval(updateClock, 1000);

  // Header surface transition once scrolled past the top of the sky hero.
  const siteHeader = document.getElementById("atas");
  const heroSection = document.getElementById("beranda");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  let isMobileNavOpen = false;

  const syncHeaderSurface = () => {
    if (!siteHeader) return;
    const threshold = heroSection ? Math.max(40, heroSection.offsetHeight - 96) : 40;
    const shouldBeSolid = isMobileNavOpen || window.scrollY > threshold;
    siteHeader.classList.toggle("is-scrolled", shouldBeSolid);
  };

  let scrollTicking = false;
  window.addEventListener("scroll", () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      scrollTicking = false;
      syncHeaderSurface();
    });
  }, { passive: true });
  window.addEventListener("resize", syncHeaderSurface, { passive: true });
  syncHeaderSurface();

  // Accessible mobile navigation drawer.
  if (menuToggle && mobileNav) {
    const setMenuOpen = (open) => {
      isMobileNavOpen = Boolean(open);
      mobileNav.hidden = !isMobileNavOpen;
      menuToggle.setAttribute("aria-expanded", String(isMobileNavOpen));
      menuToggle.setAttribute("aria-label", isMobileNavOpen ? "Tutup menu navigasi" : "Buka menu navigasi");
      syncHeaderSurface();
    };

    menuToggle.addEventListener("click", () => {
      setMenuOpen(!isMobileNavOpen);
    });

    mobileNav.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a")) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isMobileNavOpen) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
  }

  // On-demand ID Card dialog with 3D flip.
  const passModal = document.getElementById("pass-modal");
  const passBackdrop = document.getElementById("pass-backdrop");
  const closePassBtn = document.getElementById("close-pass-btn");
  const passCardBtn = document.getElementById("pass-card-btn");
  const passCardRotor = document.getElementById("pass-card-rotor");
  const openPassButtons = [
    document.getElementById("open-pass-desktop"),
    document.getElementById("open-pass-mobile")
  ].filter(Boolean);

  if (passModal && closePassBtn && passCardBtn && passCardRotor) {
    let isFlipped = false;
    let lastTrigger = null;

    const setFlipped = (next) => {
      isFlipped = Boolean(next);
      passCardRotor.classList.toggle("is-flipped", isFlipped);
      passCardBtn.setAttribute("aria-pressed", String(isFlipped));
      passCardBtn.setAttribute(
        "aria-label",
        isFlipped
          ? "Kartu di sisi belakang dengan QR Code. Ketuk untuk kembali ke sisi depan."
          : "Ketuk kartu untuk membalik ke sisi belakang dengan QR Code."
      );
    };

    const openPassModal = (triggerEl) => {
      lastTrigger = triggerEl || document.activeElement;
      setFlipped(false);
      passModal.hidden = false;
      document.body.classList.add("is-modal-open");
      closePassBtn.focus();
    };

    const closePassModal = () => {
      if (passModal.hidden) return;
      passModal.hidden = true;
      document.body.classList.remove("is-modal-open");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    };

    for (const btn of openPassButtons) {
      btn.addEventListener("click", () => openPassModal(btn));
    }

    closePassBtn.addEventListener("click", closePassModal);
    if (passBackdrop) passBackdrop.addEventListener("click", closePassModal);

    passCardBtn.addEventListener("click", () => {
      setFlipped(!isFlipped);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !passModal.hidden) {
        closePassModal();
      }
    });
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
          announce("Email qodalf@gmail.com berhasil disalin.");
        } else {
          announce("Salin manual: qodalf@gmail.com");
        }
      } catch {
        announce("Gagal menyalin otomatis. Salin manual: qodalf@gmail.com");
      }
    });
  }

  // Background audio player (Bertaut by Nadin Amizah) with optional scroll-start.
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
    const TARGET_VOLUME = 0.52;
    let userPausedManually = false;
    let hasAutoStarted = false;
    let fadeRaf = null;

    const formatTime = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return "00:00";
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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

    const fadeVolumeIn = () => {
      if (fadeRaf) window.cancelAnimationFrame(fadeRaf);
      const startTs = performance.now();
      const durationMs = 1100;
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

    const startPlayback = async (withFade) => {
      if (!audioEl.paused) {
        syncAudioUI(true);
        return true;
      }
      audioStatus.textContent = "Memuat...";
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

    let touchStartY = 0;
    const onTouchStart = (event) => {
      if (event.touches[0]) touchStartY = event.touches[0].clientY;
    };

    const detachScrollTriggers = () => {
      window.removeEventListener("wheel", onScrollGesture);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onScrollGesture);
      window.removeEventListener("keydown", onScrollKey);
    };

    const triggerFromScroll = async () => {
      if (hasAutoStarted || userPausedManually) return;
      if (document.body.classList.contains("is-modal-open")) return;
      const started = await startPlayback(true);
      if (started) {
        hasAutoStarted = true;
        detachScrollTriggers();
      }
    };

    const onScrollGesture = (event) => {
      if (event.type === "touchmove" && event.touches[0]) {
        if (Math.abs(event.touches[0].clientY - touchStartY) < 8) return;
      }
      triggerFromScroll();
    };

    const onScrollKey = (event) => {
      if (["ArrowDown", "PageDown", "Space", " "].includes(event.key)) {
        triggerFromScroll();
      }
    };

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
      audioStatus.textContent = `${formatTime(audioEl.currentTime)} / ${formatTime(audioEl.duration)}`;
    });

    audioEl.addEventListener("pause", () => {
      syncAudioUI(false);
      if (audioEl.currentTime > 0 && Number.isFinite(audioEl.duration)) {
        audioStatus.textContent = `Dijeda ${formatTime(audioEl.currentTime)}`;
      } else {
        audioStatus.textContent = "Putar atau gulir";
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

  // Locked daytime Klaten WebGL volumetric cumulus sky renderer (runs only while hero is visible).
  function createDaytimeSkyRenderer(canvas, containerEl) {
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
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;

      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_look;

      const vec3 ZENITH = vec3(0.085, 0.33, 0.72);
      const vec3 HORIZON = vec3(0.67, 0.85, 0.98);
      const vec3 SUN_COLOR = vec3(1.0, 0.98, 0.91);
      const vec3 CLOUD_LIT = vec3(1.0, 1.0, 1.0);
      const vec3 CLOUD_SHADOW = vec3(0.47, 0.65, 0.85);
      const vec3 SUN_DIR = vec3(0.24, 0.72, 0.65);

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
        vec3 q = p * vec3(0.35, 0.56, 0.35);
        q.xz += vec2(t * 0.048, t * 0.016);
        float base = fbm(q);
        float puff = 1.0 - abs(noise3(q * 2.5 - vec3(0.0, t * 0.02, 0.0)) * 2.0 - 1.0);
        float h = clamp((p.y - 1.45) / 2.4, 0.0, 1.0);
        float profile = smoothstep(0.0, 0.16, h) * smoothstep(1.0, 0.44, h);
        float shape = base * 0.72 + puff * 0.28;
        return clamp((shape - 0.43) * 4.3 * profile, 0.0, 1.0);
      }

      float cloudShadowMap(vec3 p, float t) {
        vec3 q = p * vec3(0.35, 0.56, 0.35);
        q.xz += vec2(t * 0.048, t * 0.016);
        float v = 0.58 * noise3(q) + 0.28 * noise3(q * 2.08 + vec3(11.3, 4.7, 7.1));
        float h = clamp((p.y - 1.45) / 2.4, 0.0, 1.0);
        float profile = smoothstep(0.0, 0.16, h) * smoothstep(1.0, 0.44, h);
        return clamp((v - 0.35) * 4.1 * profile, 0.0, 1.0);
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

        float yaw = u_look.x * 0.22;
        float pitch = clamp(0.66 + u_look.y * 0.16, 0.36, 1.12);

        vec3 forward = normalize(vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)));
        vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
        vec3 up = normalize(cross(right, forward));
        vec3 rd = normalize(forward + uv.x * 1.02 * right + uv.y * 1.02 * up);

        float elev = clamp(rd.y, 0.0, 1.0);
        vec3 sky = mix(ZENITH, HORIZON, pow(1.0 - elev, 2.05));

        vec3 sunDir = normalize(SUN_DIR);
        float sunCos = max(dot(rd, sunDir), 0.0);

        sky += SUN_COLOR * pow(sunCos, 5.0) * 0.22;
        sky += SUN_COLOR * pow(sunCos, 32.0) * 0.36;
        sky += SUN_COLOR * smoothstep(0.9965, 0.9994, sunCos) * 1.1;

        // High-altitude wispy cirrus clouds.
        if (rd.y > 0.05) {
          vec2 cirrusUv = (rd.xz / (rd.y + 0.14)) * 0.46 + vec2(u_time * 0.006, -u_time * 0.003);
          float c1 = fbm(vec3(cirrusUv * vec2(2.1, 0.65), 2.1));
          float cirrus = smoothstep(0.56, 0.82, c1) * smoothstep(0.05, 0.34, rd.y) * 0.26;
          sky = mix(sky, CLOUD_LIT, cirrus);
        }

        // Volumetric daytime cumulus clouds.
        if (rd.y > 0.03) {
          float tMin = 1.45 / max(rd.y, 0.08);
          float tMax = min(3.85 / max(rd.y, 0.08), tMin + 13.0);
          float stepLen = (tMax - tMin) / 14.0;
          float dither = hash21(gl_FragCoord.xy + fract(u_time) * 31.0);
          float t = tMin + stepLen * dither;

          vec3 cloudAccum = vec3(0.0);
          float transmittance = 1.0;
          float phase = 0.32 + 0.68 * pow(sunCos, 5.0);

          for (int i = 0; i < 14; i++) {
            vec3 pos = rd * t;
            float dens = cloudMap(pos, u_time);
            if (dens > 0.01) {
              float l1 = cloudShadowMap(pos + sunDir * 0.48, u_time);
              float l2 = cloudShadowMap(pos + sunDir * 1.1, u_time);
              float atten = exp(-(l1 * 1.65 + l2 * 0.95));
              float heightTint = clamp((pos.y - 1.45) / 2.4, 0.0, 1.0);

              vec3 col = mix(CLOUD_SHADOW, CLOUD_LIT, clamp(atten * 0.86 + heightTint * 0.32, 0.0, 1.0));
              col += SUN_COLOR * atten * phase * 0.28;

              float distFade = exp(-t * 0.024);
              col = mix(HORIZON, col, clamp(distFade, 0.4, 1.0));

              float alpha = 1.0 - exp(-dens * stepLen * 0.68);
              cloudAccum += transmittance * col * alpha;
              transmittance *= (1.0 - alpha);
              if (transmittance < 0.03) break;
            }
            t += stepLen;
          }

          float horizonFade = smoothstep(0.03, 0.18, rd.y);
          sky = mix(sky, cloudAccum + sky * transmittance, horizonFade);
        }

        float grain = (hash21(gl_FragCoord.xy + fract(u_time * 0.5)) - 0.5) * 0.01;
        sky = sky / (1.0 + sky * 0.16);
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
      look: gl.getUniformLocation(program, "u_look")
    };

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let simTime = 18.0;
    let lastRenderTs = 0;
    let rafId = null;
    let contextLost = false;
    let heroInView = true;
    const FRAME_BUDGET_MS = 1000 / 28;

    const resize = () => {
      const rect = containerEl ? containerEl.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
      const w = Math.max(rect.width, 1);
      const h = Math.max(rect.height, 1);
      const isCompact = w < 640;
      const maxEdge = isCompact ? 340 : 620;
      const scale = Math.min(isCompact ? 0.5 : 0.6, maxEdge / Math.max(w, h, 1));
      canvas.width = Math.max(180, Math.round(w * scale));
      canvas.height = Math.max(140, Math.round(h * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const drawFrame = (blend) => {
      if (contextLost) return;
      smoothX += (pointerX - smoothX) * blend;
      smoothY += (pointerY - smoothY) * blend;
      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.time, simTime);
      gl.uniform2f(loc.look, smoothX, smoothY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.classList.add("is-ready");
    };

    const shouldAnimate = () => heroInView && !document.hidden && !reducedMotionQuery.matches && !contextLost;

    const loop = (ts) => {
      rafId = null;
      if (!shouldAnimate()) return;
      if (ts - lastRenderTs >= FRAME_BUDGET_MS) {
        const dt = Math.min(0.1, (ts - (lastRenderTs || ts)) / 1000);
        lastRenderTs = ts;
        simTime += dt;
        drawFrame(Math.min(1, dt * 2.4));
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

    if ("IntersectionObserver" in window && containerEl) {
      const heroObserver = new IntersectionObserver((entries) => {
        heroInView = entries.some((entry) => entry.isIntersecting);
        ensureLoop();
      }, { threshold: 0.02 });
      heroObserver.observe(containerEl);
    }

    window.addEventListener("pointermove", (event) => {
      if (!finePointerQuery.matches || reducedMotionQuery.matches || !heroInView) return;
      pointerX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = -(event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    }, { passive: true });

    let lastW = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      resize();
      drawFrame(1.0);
    }, { passive: true });

    document.addEventListener("visibilitychange", ensureLoop);
    reducedMotionQuery.addEventListener("change", () => {
      if (reducedMotionQuery.matches) {
        pointerX = 0;
        pointerY = 0;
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
  }

  const skyCanvas = document.getElementById("sky-canvas");
  if (skyCanvas) {
    createDaytimeSkyRenderer(skyCanvas, heroSection);
  }
})();
