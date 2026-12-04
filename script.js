(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  const SKY_META = {
    pagi: {
      themeColor: "#3b72b4",
      greeting: "Selamat pagi, langit cerah di atas Klaten",
      params: {
        zenith: [0.15, 0.42, 0.78],
        horizon: [0.96, 0.8, 0.62],
        sunColor: [1.0, 0.92, 0.74],
        cloudLit: [1.0, 0.97, 0.91],
        cloudShadow: [0.44, 0.54, 0.7],
        sunDir: [0.54, 0.44, 0.72],
        starAmount: 0.0,
        beamStrength: 0.48,
        cloudDensity: 0.6
      }
    },
    siang: {
      themeColor: "#1656a0",
      greeting: "Selamat siang, sedang menatap langit dari Klaten",
      params: {
        zenith: [0.05, 0.28, 0.72],
        horizon: [0.58, 0.82, 0.99],
        sunColor: [1.0, 0.98, 0.91],
        cloudLit: [1.0, 1.0, 1.0],
        cloudShadow: [0.36, 0.52, 0.74],
        sunDir: [0.22, 0.76, 0.61],
        starAmount: 0.0,
        beamStrength: 0.34,
        cloudDensity: 0.68
      }
    },
    sore: {
      themeColor: "#2e2a3b",
      greeting: "Selamat sore, senja mulai turun di langit Klaten",
      params: {
        zenith: [0.09, 0.16, 0.34],
        horizon: [0.95, 0.5, 0.26],
        sunColor: [1.0, 0.73, 0.38],
        cloudLit: [1.0, 0.77, 0.5],
        cloudShadow: [0.2, 0.17, 0.28],
        sunDir: [-0.52, 0.36, 0.77],
        starAmount: 0.18,
        beamStrength: 0.55,
        cloudDensity: 0.66
      }
    },
    malam: {
      themeColor: "#050b16",
      greeting: "Selamat malam, menatap bintang dari Klaten",
      params: {
        zenith: [0.015, 0.038, 0.095],
        horizon: [0.07, 0.15, 0.29],
        sunColor: [0.82, 0.91, 1.0],
        cloudLit: [0.32, 0.44, 0.62],
        cloudShadow: [0.035, 0.065, 0.13],
        sunDir: [-0.36, 0.66, 0.66],
        starAmount: 1.0,
        beamStrength: 0.22,
        cloudDensity: 0.52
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
    for (const part of parts) {
      map[part.type] = part.value;
    }
    return {
      hour: parseInt(map.hour || "12", 10),
      minute: map.minute || "00",
      second: map.second || "00",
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

  let skySelection = "auto";
  let activePhase = "siang";

  const greetingEl = document.getElementById("wib-greeting");
  const dateEl = document.getElementById("wib-date");
  const clockEl = document.getElementById("wib-clock");
  const headerClockEl = document.getElementById("header-clock");
  const yearEl = document.getElementById("year");
  const themeColorMeta = document.getElementById("meta-theme-color");
  const skyChips = Array.from(document.querySelectorAll("[data-sky-select]"));

  function applySkyPhase(phase) {
    activePhase = SKY_META[phase] ? phase : "siang";
    document.documentElement.setAttribute("data-sky", activePhase);
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", SKY_META[activePhase].themeColor);
    }
    if (greetingEl) {
      greetingEl.textContent = SKY_META[activePhase].greeting;
    }
    if (skyRenderer) {
      skyRenderer.setTargetPhase(activePhase);
    }
  }

  function updateClock() {
    const now = new Date();
    const wib = getWibParts(now);
    const detectedPhase = getPhaseFromHour(wib.hour);

    if (clockEl) clockEl.textContent = `${wib.hhmmss} WIB`;
    if (headerClockEl) headerClockEl.textContent = `${wib.hhmm} WIB`;
    if (dateEl) dateEl.textContent = dateFormatter.format(now);
    if (yearEl) {
      const wibYear = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", year: "numeric" }).format(now);
      yearEl.textContent = wibYear;
    }

    const desiredPhase = skySelection === "auto" ? detectedPhase : skySelection;
    if (desiredPhase !== activePhase || !document.documentElement.getAttribute("data-sky")) {
      applySkyPhase(desiredPhase);
    }
  }

  for (const chip of skyChips) {
    chip.addEventListener("click", () => {
      const value = chip.getAttribute("data-sky-select") || "auto";
      skySelection = value;
      for (const other of skyChips) {
        other.setAttribute("aria-pressed", String(other === chip));
      }
      updateClock();
    });
  }

  // Mobile menu with Escape key handling and focus restoration.
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  if (menuToggle && mobileNav) {
    const setMenuOpen = (open) => {
      mobileNav.hidden = !open;
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Tutup menu navigasi" : "Buka menu navigasi");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!isOpen);
    });

    mobileNav.addEventListener("click", (event) => {
      if (event.target instanceof HTMLAnchorElement) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileNav.hidden) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
  }

  // Typewriter role cycle.
  const typewriterEl = document.getElementById("typewriter-text");
  const roles = ["fomo", "penasaran", "nyoba", "bosen", "repeat"];
  if (typewriterEl) {
    let roleIdx = 0;
    let charIdx = roles[0].length;
    let deleting = true;
    let timerId = null;

    const tickTypewriter = () => {
      if (reducedMotionQuery.matches) {
        typewriterEl.textContent = roles.join(", ");
        return;
      }
      if (document.hidden) {
        timerId = window.setTimeout(tickTypewriter, 500);
        return;
      }

      const word = roles[roleIdx];
      if (deleting) {
        charIdx = Math.max(0, charIdx - 1);
        typewriterEl.textContent = word.slice(0, charIdx) || "\u00a0";
        if (charIdx === 0) {
          deleting = false;
          roleIdx = (roleIdx + 1) % roles.length;
          timerId = window.setTimeout(tickTypewriter, 260);
          return;
        }
        timerId = window.setTimeout(tickTypewriter, 58);
      } else {
        charIdx = Math.min(word.length, charIdx + 1);
        typewriterEl.textContent = word.slice(0, charIdx);
        if (charIdx === word.length) {
          deleting = true;
          timerId = window.setTimeout(tickTypewriter, 1350);
          return;
        }
        timerId = window.setTimeout(tickTypewriter, 92);
      }
    };

    if (reducedMotionQuery.matches) {
      typewriterEl.textContent = roles.join(", ");
    } else {
      timerId = window.setTimeout(tickTypewriter, 1300);
    }

    reducedMotionQuery.addEventListener("change", () => {
      if (timerId) window.clearTimeout(timerId);
      if (reducedMotionQuery.matches) {
        typewriterEl.textContent = roles.join(", ");
      } else {
        roleIdx = 0;
        charIdx = 0;
        deleting = false;
        tickTypewriter();
      }
    });
  }

  // Bidirectional scroll reveal using IntersectionObserver.
  const revealNodes = Array.from(document.querySelectorAll(".reveal"));
  if (revealNodes.length > 0) {
    if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
      for (const el of revealNodes) el.classList.add("is-visible");
    } else {
      document.documentElement.classList.add("has-reveal");
      const revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            entry.target.classList.toggle("is-visible", entry.isIntersecting);
          }
        },
        { threshold: 0.02, rootMargin: "40px 0px 40px 0px" }
      );
      for (const el of revealNodes) revealObserver.observe(el);
    }
  }

  // Pointer spotlight tracking on fine-pointer devices only.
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

  // Copy email helper with live status feedback.
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyEmailFeedback = document.getElementById("copy-email-feedback");
  if (copyEmailBtn && copyEmailFeedback) {
    let feedbackTimer = null;
    const announce = (msg) => {
      copyEmailFeedback.textContent = msg;
      if (feedbackTimer) window.clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(() => {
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

  // Manual-play background music player for Bertaut (Nadin Amizah).
  const audioEl = document.getElementById("bg-audio");
  const audioPlayBtn = document.getElementById("audio-play-btn");
  const audioMuteBtn = document.getElementById("audio-mute-btn");
  const audioSeek = document.getElementById("audio-seek");
  const audioStatus = document.getElementById("audio-status");
  const audioEq = document.getElementById("audio-eq");
  const iconPlay = audioPlayBtn ? audioPlayBtn.querySelector(".audio-icon-play") : null;
  const iconPause = audioPlayBtn ? audioPlayBtn.querySelector(".audio-icon-pause") : null;
  const volOnIcon = document.getElementById("audio-vol-on");
  const volOffIcon = document.getElementById("audio-vol-off");

  if (audioEl && audioPlayBtn && audioMuteBtn && audioSeek && audioStatus) {
    audioEl.volume = 0.55;
    let isSeeking = false;

    const formatSeconds = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return "00:00";
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    const syncAudioUI = (playing) => {
      audioPlayBtn.setAttribute("aria-pressed", String(playing));
      audioPlayBtn.setAttribute("aria-label", playing ? "Jeda Bertaut" : "Putar Bertaut oleh Nadin Amizah");
      if (iconPlay) iconPlay.hidden = playing;
      if (iconPause) iconPause.hidden = !playing;
      if (audioEq) audioEq.classList.toggle("is-playing", playing && !reducedMotionQuery.matches);
    };

    audioPlayBtn.addEventListener("click", async () => {
      if (!audioEl.paused) {
        audioEl.pause();
        return;
      }
      audioStatus.textContent = "Memuat…";
      try {
        await audioEl.play();
      } catch {
        syncAudioUI(false);
        audioStatus.textContent = "Gagal memutar, coba klik lagi";
      }
    });

    audioEl.addEventListener("playing", () => {
      syncAudioUI(true);
      const dur = formatSeconds(audioEl.duration);
      audioStatus.textContent = `${formatSeconds(audioEl.currentTime)} / ${dur}`;
    });

    audioEl.addEventListener("waiting", () => {
      if (!audioEl.paused) audioStatus.textContent = "Memuat…";
    });

    audioEl.addEventListener("pause", () => {
      syncAudioUI(false);
      if (audioEl.currentTime > 0 && Number.isFinite(audioEl.duration)) {
        audioStatus.textContent = `${formatSeconds(audioEl.currentTime)} / ${formatSeconds(audioEl.duration)}`;
      } else {
        audioStatus.textContent = "Putar lagu";
      }
    });

    audioEl.addEventListener("timeupdate", () => {
      if (!Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
      if (!isSeeking) {
        audioSeek.value = String((audioEl.currentTime / audioEl.duration) * 100);
      }
      audioStatus.textContent = `${formatSeconds(audioEl.currentTime)} / ${formatSeconds(audioEl.duration)}`;
    });

    audioEl.addEventListener("error", () => {
      syncAudioUI(false);
      audioStatus.textContent = "Audio gagal dimuat";
    });

    audioSeek.addEventListener("input", () => {
      isSeeking = true;
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        const target = (parseFloat(audioSeek.value) / 100) * audioEl.duration;
        audioStatus.textContent = `${formatSeconds(target)} / ${formatSeconds(audioEl.duration)}`;
      }
    });

    audioSeek.addEventListener("change", () => {
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = (parseFloat(audioSeek.value) / 100) * audioEl.duration;
      }
      isSeeking = false;
    });

    audioMuteBtn.addEventListener("click", () => {
      audioEl.muted = !audioEl.muted;
      audioMuteBtn.setAttribute("aria-pressed", String(audioEl.muted));
      audioMuteBtn.setAttribute("aria-label", audioEl.muted ? "Aktifkan suara musik" : "Bisukan musik");
      if (volOnIcon) volOnIcon.hidden = audioEl.muted;
      if (volOffIcon) volOffIcon.hidden = !audioEl.muted;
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
        for (int i = 0; i < 5; i++) {
          v += a * noise3(p);
          p.xz = rot * p.xz;
          p = p * 2.07 + vec3(11.3, 4.7, 7.1);
          a *= 0.49;
        }
        return v;
      }

      float cloudMap(vec3 p, float t) {
        vec3 q = p * vec3(0.32, 0.52, 0.32);
        q.xz += vec2(t * 0.055, t * 0.022);
        float base = fbm(q);
        float billow = 1.0 - abs(noise3(q * 2.4 - vec3(0.0, t * 0.03, 0.0)) * 2.0 - 1.0);
        float heightNorm = clamp((p.y - 1.45) / 2.4, 0.0, 1.0);
        float verticalProfile = smoothstep(0.0, 0.18, heightNorm) * smoothstep(1.0, 0.42, heightNorm);
        float shape = base * 0.72 + billow * 0.28;
        float coverage = 0.58 - u_cloudDensity * 0.26;
        return clamp((shape - coverage) * 3.8 * verticalProfile, 0.0, 1.0);
      }

      float stars(vec3 rd, float t) {
        vec2 dome = rd.xz / (rd.y + 0.35);
        vec2 grid = floor(dome * 72.0);
        vec2 cell = fract(dome * 72.0) - 0.5;
        float r = hash21(grid);
        if (r < 0.968) return 0.0;
        vec2 offset = vec2(hash21(grid + 13.7), hash21(grid + 29.1)) - 0.5;
        float dist = length(cell - offset * 0.65);
        float twinkle = 0.65 + 0.35 * sin(t * (1.8 + r * 3.0) + r * 40.0);
        float spark = smoothstep(0.11, 0.015, dist) * twinkle;
        return spark * smoothstep(0.05, 0.42, rd.y);
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

        // Camera POV pitched upward ~45 degrees, orbiting subtly with pointer and scroll.
        float yaw = u_look.x * 0.32;
        float pitch = clamp(0.76 + u_look.y * 0.22, 0.35, 1.25);

        vec3 forward = normalize(vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)));
        vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
        vec3 up = normalize(cross(right, forward));
        vec3 rd = normalize(forward + uv.x * 1.12 * right + uv.y * 1.12 * up);

        float elev = clamp(rd.y, 0.0, 1.0);
        float horizonCurve = pow(1.0 - elev, 2.35);
        vec3 sky = mix(u_zenith, u_horizon, horizonCurve);

        vec3 sunDir = normalize(u_sunDir);
        float sunCos = max(dot(rd, sunDir), 0.0);

        // Atmospheric scattering glow and crepuscular sunbeams.
        sky += u_sunColor * pow(sunCos, 5.0) * 0.28;
        sky += u_sunColor * pow(sunCos, 32.0) * 0.42;
        sky += u_sunColor * smoothstep(0.9965, 0.9994, sunCos) * 1.25;

        float beamAngle = atan(rd.x - sunDir.x, rd.y - sunDir.y);
        float rays = sin(beamAngle * 14.0 + u_time * 0.08) * 0.5 + 0.5;
        rays *= sin(beamAngle * 7.0 - u_time * 0.05) * 0.5 + 0.5;
        sky += u_sunColor * rays * pow(sunCos, 4.0) * u_beamStrength * 0.25;

        // Subtle high-altitude cirrus streaks.
        if (rd.y > 0.06) {
          vec2 cirrusUv = (rd.xz / (rd.y + 0.14)) * 0.45 + vec2(u_time * 0.008, -u_time * 0.004);
          float c1 = fbm(vec3(cirrusUv * vec2(1.9, 0.65), 2.1));
          float cirrus = smoothstep(0.56, 0.84, c1) * smoothstep(0.06, 0.36, rd.y) * 0.26;
          sky = mix(sky, mix(u_cloudLit, u_sunColor, 0.2), cirrus);
        }

        // Starfield at night before cloud occlusion.
        if (u_starAmount > 0.01 && rd.y > 0.04) {
          float s1 = stars(rd, u_time);
          float s2 = stars(rd * 1.65 + vec3(0.11, 0.0, 0.07), u_time * 0.7) * 0.65;
          sky += vec3(0.86, 0.93, 1.0) * (s1 + s2) * u_starAmount;
        }

        // Raymarched volumetric cumulus layer.
        if (rd.y > 0.03) {
          float tMin = 1.45 / max(rd.y, 0.08);
          float tMax = 3.85 / max(rd.y, 0.08);
          tMax = min(tMax, tMin + 13.5);
          float stepLen = (tMax - tMin) / 20.0;
          float dither = hash21(gl_FragCoord.xy + fract(u_time) * 31.0);
          float t = tMin + stepLen * dither;

          vec3 cloudAccum = vec3(0.0);
          float transmittance = 1.0;
          float phase = 0.32 + 0.68 * pow(sunCos, 5.0);

          for (int i = 0; i < 20; i++) {
            vec3 pos = rd * t;
            float dens = cloudMap(pos, u_time);
            if (dens > 0.01) {
              float lightSample = cloudMap(pos + sunDir * 0.48, u_time);
              float lightSample2 = cloudMap(pos + sunDir * 1.1, u_time);
              float lightAtten = exp(-(lightSample * 1.7 + lightSample2 * 0.95));
              float heightTint = clamp((pos.y - 1.45) / 2.4, 0.0, 1.0);

              vec3 col = mix(u_cloudShadow, u_cloudLit, clamp(lightAtten * 0.85 + heightTint * 0.3, 0.0, 1.0));
              col += u_sunColor * lightAtten * phase * 0.36;

              float distFade = exp(-t * 0.026);
              col = mix(u_horizon, col, clamp(distFade, 0.32, 1.0));

              float alpha = 1.0 - exp(-dens * stepLen * 0.62);
              cloudAccum += transmittance * col * alpha;
              transmittance *= (1.0 - alpha);
              if (transmittance < 0.03) break;
            }
            t += stepLen;
          }

          float horizonFade = smoothstep(0.03, 0.19, rd.y);
          sky = mix(sky, cloudAccum + sky * transmittance, horizonFade);
        }

        // Gentle filmic tone curve for balanced contrast.
        sky = sky / (1.0 + sky * 0.22);
        sky = pow(clamp(sky, 0.0, 1.0), vec3(0.96));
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

    const initialPhase = document.documentElement.getAttribute("data-sky") || "siang";
    const cur = cloneParams(SKY_META[initialPhase].params);
    let target = SKY_META[initialPhase].params;

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let scrollBias = 0;

    let simTime = 18.0;
    let lastRenderTs = 0;
    let rafId = null;
    let userPaused = false;
    let contextLost = false;

    const MAX_FPS_MS = 1000 / 30;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Low internal resolution keeps volumetric raymarching smooth under 30 fps.
      const maxEdge = w < 720 ? 480 : 720;
      const scale = Math.min(0.65, maxEdge / Math.max(w, h, 1));
      canvas.width = Math.max(240, Math.round(w * scale));
      canvas.height = Math.max(180, Math.round(h * scale));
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

    const shouldAnimate = () => !document.hidden && !userPaused && !reducedMotionQuery.matches && !contextLost;

    const loop = (ts) => {
      rafId = null;
      if (!shouldAnimate()) return;

      if (ts - lastRenderTs >= MAX_FPS_MS) {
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

    window.addEventListener("pointermove", (event) => {
      if (!finePointerQuery.matches || reducedMotionQuery.matches) return;
      pointerX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = -(event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    }, { passive: true });

    window.addEventListener("touchmove", (event) => {
      if (reducedMotionQuery.matches || !event.touches[0]) return;
      const touch = event.touches[0];
      pointerX = (touch.clientX / Math.max(window.innerWidth, 1) - 0.5) * 1.4;
      pointerY = -(touch.clientY / Math.max(window.innerHeight, 1) - 0.5) * 1.2;
    }, { passive: true });

    window.addEventListener("scroll", () => {
      if (reducedMotionQuery.matches) return;
      const docHeight = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(1, Math.max(0, window.scrollY / docHeight));
      scrollBias = -progress * 0.45;
    }, { passive: true });

    window.addEventListener("resize", () => {
      resize();
      drawFrame(1.0);
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      ensureLoop();
    });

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
        target = (SKY_META[phase] || SKY_META.siang).params;
        if (!shouldAnimate()) {
          drawFrame(1.0);
        }
      },
      setPaused(paused) {
        userPaused = paused;
        ensureLoop();
      },
      isPaused() {
        return userPaused;
      }
    };
  }

  const skyCanvas = document.getElementById("sky-canvas");
  const skyRenderer = skyCanvas ? createSkyRenderer(skyCanvas) : null;

  const skyPauseBtn = document.getElementById("sky-pause-btn");
  const skyPauseLabel = document.getElementById("sky-pause-label");
  const skyPauseIcon = document.getElementById("sky-pause-icon");

  if (skyPauseBtn && skyPauseLabel) {
    if (!skyRenderer || reducedMotionQuery.matches) {
      skyPauseBtn.setAttribute("aria-pressed", "true");
      skyPauseLabel.textContent = "Langit statis";
      if (skyPauseIcon) {
        skyPauseIcon.innerHTML = '<path d="M8 5v14l11-7z"></path>';
      }
    }

    skyPauseBtn.addEventListener("click", () => {
      if (!skyRenderer) return;
      const nextPaused = !skyRenderer.isPaused();
      skyRenderer.setPaused(nextPaused);
      skyPauseBtn.setAttribute("aria-pressed", String(nextPaused));
      skyPauseLabel.textContent = nextPaused ? "Putar langit" : "Jeda langit";
      if (skyPauseIcon) {
        skyPauseIcon.innerHTML = nextPaused
          ? '<path d="M8 5v14l11-7z"></path>'
          : '<rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect>';
      }
    });
  }

  updateClock();
  window.setInterval(updateClock, 1000);
})();
