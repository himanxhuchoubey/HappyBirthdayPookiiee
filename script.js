/* =========================================================================
   GOLDEN HOUR EDITORIAL BIRTHDAY — Interactions, Physics & Web Audio
   ========================================================================= */

(() => {
  "use strict";

  // Passcode gate (shown first before the music pop-up; set "" to disable)
  const SITE_PASSCODE = "2011";
  const PASSCODE_HINT = "Hint: The year you were born ✦";

  const STORAGE_CFG = "golden_bday_config_v4";
  const STORAGE_WISHES = "golden_bday_wishes_v2";
  const STORAGE_THEME = "golden_bday_theme_v2";
  const BIRTH_DATE_ISO = "2011-01-20";
  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function calcAgeFromDob(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const now = new Date();
    let age = now.getFullYear() - y;
    const monthDiff = now.getMonth() + 1 - m;
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) {
      age--;
    }
    return Math.max(1, age);
  }

  function calcDaysSinceDob(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const dobUtc = Date.UTC(y, m - 1, d);
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(0, Math.floor((todayUtc - dobUtc) / 86400000));
  }

  const DEFAULT_CONFIG = {
    name: "Pratigya",
    age: calcAgeFromDob(BIRTH_DATE_ISO),
    date: "January 20",
    subtitle:
      "May this year unfold in slow sunny mornings, loud spontaneous laughter, warm coffee, and everything your heart quietly hopes for.",
    letter: [
      "I Havent Met You Till Now But Always I Love Every Conversations With Youu Cutie And I Never Get Bored",
      "There are people who simply walk into a room, and then there are people who quietly change the temperature of it — making everyone feel softer, seen, and a little braver. You have always been the second kind.",
      "As this new year opens its pages, I hope it meets you with gentle surprises, creative courage, unhurried rest, and love that feels just like golden hour — warm, steady, and unmistakably yours."
    ].join("\n\n"),
    sender: "Your biggest fan"
  };

  const DEFAULT_WISHES = [
    { text: "May every dream you whisper quietly find a bold, joyful way to come true this year.", author: "Himanshu" }
  ];

  const MEMORIES = [
    {
      img: "assets/memory-1.jpg",
      title: "Pratigya",
      date: "Pookiee🎀 · Favorite Frame",
      note: ""
    }
  ];

  const REASONS = [
    {
      title: "Your quiet warmth",
      text: "You make spaces feel safe before you even realize you’re doing it — people relax the moment you smile.",
      foot: "keep being gentle"
    },
    {
      title: "Your contagious laugh",
      text: "The one that starts softly, then steals the entire room and makes everyone forget why they were stressed.",
      foot: "never mute it"
    },
    {
      title: "How deeply you notice",
      text: "The exact song, the prettiest sky, when someone goes quiet. You pay attention with your whole heart.",
      foot: "a rare superpower"
    },
    {
      title: "Your steady courage",
      text: "Even when a new chapter feels uncertain, you step forward with grace, curiosity, and so much heart.",
      foot: "so proud of you"
    },
    {
      title: "Your effortless taste",
      text: "From tiny playlists to cozy cafés, you somehow turn the most ordinary moments into aesthetic memories.",
      foot: "pure golden hour"
    },
    {
      title: "Simply being you",
      text: "Not the perfect version or the busy version — just the real, wonderful, one-of-a-kind person you are today.",
      foot: "always enough"
    }
  ];

  const SLIP_COLORS = ["#fff1c7", "#fce0e1", "#e2efe5", "#f8e4d0", "#ebe4f7"];

  let config = loadConfig();
  let wishes = loadWishes();
  let deckOrder = REASONS.map((_, i) => i);
  let activeLightbox = 0;
  let lanternCount = 0;
  let toastTimer = null;

  /* -------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------- */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function encodeConfigToHash(cfg) {
    const json = JSON.stringify(cfg);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return "bday=" + encodeURIComponent(btoa(bin));
  }

  function decodeConfigFromHash() {
    try {
      const h = window.location.hash || "";
      const match = h.match(/bday=([^&]+)/);
      if (!match) return null;
      const bin = atob(decodeURIComponent(match[1]));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (parsed && typeof parsed.name === "string") {
        return { ...DEFAULT_CONFIG, ...parsed };
      }
    } catch {
      return null;
    }
    return null;
  }

  function loadConfig() {
    const fromHash = decodeConfigFromHash();
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_CFG);
      if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch {}
    return { ...DEFAULT_CONFIG };
  }

  function saveConfig(next) {
    config = { ...DEFAULT_CONFIG, ...next };
    try {
      localStorage.setItem(STORAGE_CFG, JSON.stringify(config));
    } catch {}
    applyConfig();
  }

  function loadWishes() {
    try {
      const raw = localStorage.getItem(STORAGE_WISHES);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) return arr;
      }
    } catch {}
    return [...DEFAULT_WISHES];
  }

  function saveWishes() {
    try {
      localStorage.setItem(STORAGE_WISHES, JSON.stringify(wishes));
    } catch {}
  }

  function formatDateStamp(str) {
    const m = (str || "").match(/([A-Za-z]+)\s*(\d{1,2})/);
    if (m) return `${m[2]} ${m[1].slice(0, 3).toUpperCase()}`;
    return (str || "TODAY").slice(0, 8).toUpperCase();
  }

  function ordinal(n) {
    const v = n % 100;
    const suffixes = ["th", "st", "nd", "rd"];
    return n + (suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0]);
  }

  function applyConfig() {
    const ageNum = Math.max(1, parseInt(config.age, 10) || 22);
    document.title = `Happy Birthday, ${config.name}!`;

    $("#nav-brand-text").textContent = "For Cutiee..🌸";
    $("#intro-kicker").textContent = `A little note for ${config.name}`;
    $("#env-letter-title").textContent = `Happy ${ordinal(ageNum)}!`;
    $("#hero-age-label").textContent = `Chapter ${ageNum}`;
    $("#hero-date-label").textContent = config.date;
    $("#hero-name").textContent = config.name;
    $("#hero-subtitle").textContent = config.subtitle;
    $("#cake-age-tag").textContent = ageNum;
    $("#letter-salutation").textContent = `Dearest ${config.name},`;
    $("#letter-stamp-date").textContent = formatDateStamp(config.date);
    $("#letter-sender").textContent = config.sender;
    const polCap = $("#polaroid-caption");
    if (polCap) polCap.textContent = config.name;
    const lbTitle = $("#lightbox-title");
    if (lbTitle) lbTitle.textContent = config.name;
    if (MEMORIES[0]) MEMORIES[0].title = config.name;
    $("#footer-credit").textContent = `Crafted with golden light for ${config.name}’s birthday.`;

    // Render letter paragraphs
    const letterBody = $("#letter-body");
    const paras = String(config.letter || "")
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    letterBody.innerHTML = "";
    paras.forEach((text) => {
      const p = document.createElement("p");
      p.className = "letter-p shown";
      p.textContent = text;
      letterBody.appendChild(p);
    });

    // Update milestone targets accurately from DOB (20 Jan 2011) when using default age
    const days = ageNum === calcAgeFromDob(BIRTH_DATE_ISO)
      ? calcDaysSinceDob(BIRTH_DATE_ISO)
      : Math.round(ageNum * 365.25);
    const hours = days * 24;
    $("#stat-days").dataset.target = String(days);
    $("#stat-hours").dataset.target = String(hours);
    $("#stat-wishes").dataset.target = String(wishes.length);

    $("#stat-days").textContent = days.toLocaleString();
    $("#stat-hours").textContent = hours.toLocaleString();
    $("#stat-wishes").textContent = wishes.length.toLocaleString();
  }

  /* -------------------------------------------------------------------------
     Theme Toggle
     ------------------------------------------------------------------------- */
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === "dark" || saved === "light") {
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }
    $("#theme-toggle").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(STORAGE_THEME, next); } catch {}
      showToast(next === "dark" ? "Candlelight Midnight mode" : "Golden Hour Cream mode");
    });
  }

  /* -------------------------------------------------------------------------
     Canvas Physics Engine (Confetti Ribbons, Sparkles, Cursor Dust)
     ------------------------------------------------------------------------- */
  const canvas = $("#fx-canvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let sparkles = [];
  let animRunning = false;
  let lastCursorTime = 0;

  const CONFETTI_COLORS = ["#d96a6c", "#e9b65c", "#f5d491", "#8fb096", "#f4bfc7", "#fff5e4"];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function ensureLoop() {
    if (!animRunning) {
      animRunning = true;
      requestAnimationFrame(tickCanvas);
    }
  }

  function launchConfetti(originX, originY, count = 90, spread = Math.PI * 0.9, power = 11) {
    if (REDUCED_MOTION) return;
    const x = originX ?? window.innerWidth / 2;
    const y = originY ?? window.innerHeight * 0.35;

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const speed = power * (0.45 + Math.random() * 0.85);
      const isRibbon = Math.random() < 0.45;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 2.5,
        vy: Math.sin(angle) * speed - Math.random() * 2,
        w: isRibbon ? 5 + Math.random() * 4 : 7 + Math.random() * 5,
        h: isRibbon ? 14 + Math.random() * 8 : 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        tilt: Math.random() * Math.PI,
        vTilt: 0.08 + Math.random() * 0.14,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        life: 1,
        decay: 0.0042 + Math.random() * 0.0045
      });
    }
    ensureLoop();
  }

  function grandCelebration() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    launchConfetti(w * 0.2, h * 0.65, 65, 1.0, 14);
    launchConfetti(w * 0.8, h * 0.65, 65, 1.0, 14);
    setTimeout(() => launchConfetti(w * 0.5, h * 0.28, 70, Math.PI * 1.4, 9), 180);
  }

  function spawnSparkles(x, y, count = 10) {
    if (REDUCED_MOTION) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 1 + Math.random() * 3.5;
      sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.6,
        size: 3 + Math.random() * 5,
        alpha: 1,
        decay: 0.02 + Math.random() * 0.025,
        color: Math.random() < 0.6 ? "#f2c66d" : "#e58a8c"
      });
    }
    ensureLoop();
  }

  function drawFourPointStar(x, y, r, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const aMid = a + Math.PI / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(aMid) * r * 0.32, Math.sin(aMid) * r * 0.32);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function tickCanvas() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    // Update confetti
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 0.24; // gravity
      p.vx *= 0.988; // air drag
      p.vy *= 0.992;
      p.tilt += p.vTilt;
      p.rot += p.vRot;
      p.x += p.vx + Math.sin(p.tilt) * 1.1;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > window.innerHeight + 60) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.tilt));
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    // Update sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.04;
      s.alpha -= s.decay;
      if (s.alpha <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      drawFourPointStar(s.x, s.y, s.size, s.color, s.alpha);
    }

    if (particles.length || sparkles.length) {
      requestAnimationFrame(tickCanvas);
    } else {
      animRunning = false;
    }
  }

  // Subtle golden cursor dust trail
  if (!REDUCED_MOTION && window.matchMedia("(pointer: fine)").matches) {
    document.addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (now - lastCursorTime < 55) return;
      lastCursorTime = now;
      sparkles.push({
        x: e.clientX + (Math.random() - 0.5) * 10,
        y: e.clientY + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -0.5 - Math.random() * 0.6,
        size: 3 + Math.random() * 3.5,
        alpha: 0.72,
        decay: 0.025,
        color: Math.random() < 0.7 ? "#e9bc65" : "#e38c8f"
      });
      ensureLoop();
    });
  }

  /* -------------------------------------------------------------------------
     Subtle Distant Light Thunder (Visual Only — Soft Sky Flashes & Bolts)
     ------------------------------------------------------------------------- */
  function buildLightningPath(startX, maxY) {
    let x = startX;
    let y = 0;
    const steps = 8 + Math.floor(Math.random() * 4);
    let main = `M ${x.toFixed(1)} 0`;
    const forks = [];

    for (let i = 1; i <= steps; i++) {
      y = (maxY / steps) * i;
      x += (Math.random() - 0.5) * 38;
      main += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;

      if (i >= 2 && i <= steps - 2 && Math.random() < 0.35 && forks.length < 2) {
        let fx = x;
        let fy = y;
        let f = `M ${fx.toFixed(1)} ${fy.toFixed(1)}`;
        const dir = Math.random() < 0.5 ? -1 : 1;
        for (let j = 0; j < 3; j++) {
          fx += dir * (12 + Math.random() * 18);
          fy += 18 + Math.random() * 22;
          f += ` L ${fx.toFixed(1)} ${fy.toFixed(1)}`;
        }
        forks.push(f);
      }
    }
    return { main, forks };
  }

  function triggerLightThunder() {
    if (REDUCED_MOTION || document.hidden) return;
    const layer = $("#thunder-layer");
    const flash = $("#thunder-flash");
    if (!layer || !flash) return;

    const xPct = 10 + Math.random() * 80;
    flash.style.setProperty("--fx", `${xPct}%`);
    flash.classList.remove("flashing");
    void flash.offsetWidth; // restart CSS animation cleanly
    flash.classList.add("flashing");

    // Create delicate glowing distant bolt
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "thunder-bolt");
    svg.setAttribute("viewBox", "0 0 180 320");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.style.left = `calc(${xPct}% - 90px)`;

    const { main, forks } = buildLightningPath(90, 260 + Math.random() * 55);
    const mainPath = document.createElementNS(ns, "path");
    mainPath.setAttribute("d", main);
    svg.appendChild(mainPath);

    forks.forEach((d) => {
      const fp = document.createElementNS(ns, "path");
      fp.setAttribute("d", d);
      fp.setAttribute("class", "fork");
      svg.appendChild(fp);
    });

    layer.appendChild(svg);
    svg.addEventListener("animationend", () => svg.remove());
  }

  function initGoldDust() {
    if (REDUCED_MOTION) return;
    const layer = $("#gold-dust-layer");
    if (!layer) return;
    for (let i = 0; i < 28; i++) {
      const m = document.createElement("span");
      m.className = "gold-mote";
      const size = 2.5 + Math.random() * 4.5;
      m.style.width = `${size}px`;
      m.style.height = `${size}px`;
      m.style.left = `${Math.random() * 100}%`;
      m.style.top = `${Math.random() * 100}%`;
      m.style.setProperty("--g-op", (0.38 + Math.random() * 0.45).toFixed(2));
      m.style.setProperty("--g-dx", `${((Math.random() - 0.5) * 32).toFixed(1)}px`);
      m.style.animationDuration = `${4.5 + Math.random() * 5.5}s`;
      m.style.animationDelay = `${-Math.random() * 8}s`;
      layer.appendChild(m);
    }
  }

  /* -------------------------------------------------------------------------
     Subtle Snowflakes Background & Button Snow-Sparkle Hover Effect
     ------------------------------------------------------------------------- */
  function initMomosBg() {
    if (REDUCED_MOTION) return;
    const layer = $("#momos-bg-layer");
    if (!layer) return;
    const count = 12;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "bg-momo";
      el.textContent = "🥟";
      const size = 26 + Math.random() * 16;
      const dur = 16 + Math.random() * 14;
      const sway = (Math.random() - 0.5) * 90;
      const drift = sway + (Math.random() - 0.5) * 60;

      el.style.left = `${4 + Math.random() * 92}%`;
      el.style.fontSize = `${size.toFixed(1)}px`;
      el.style.setProperty("--m-op", (0.38 + Math.random() * 0.22).toFixed(2));
      el.style.setProperty("--m-rot", `${((Math.random() - 0.5) * 32).toFixed(1)}deg`);
      el.style.setProperty("--m-sway", `${sway.toFixed(1)}px`);
      el.style.setProperty("--m-drift", `${drift.toFixed(1)}px`);
      el.style.animationDuration = `${dur.toFixed(1)}s`;
      el.style.animationDelay = `${-Math.random() * dur}s`;
      layer.appendChild(el);
    }
  }

  function initSnowEffect() {
    if (REDUCED_MOTION) return;
    const layer = $("#snow-layer");
    if (layer) {
      const glyphs = ["❄", "✻", "❅"];
      const count = 22;
      for (let i = 0; i < count; i++) {
        const el = document.createElement("span");
        const isGlyph = i % 3 === 0;
        el.className = isGlyph ? "snowflake" : "snowflake dot";

        if (isGlyph) {
          el.textContent = glyphs[i % glyphs.length];
          el.style.fontSize = `${9 + Math.random() * 8}px`;
        } else {
          const size = 3 + Math.random() * 4.5;
          el.style.width = `${size}px`;
          el.style.height = `${size}px`;
        }

        const dur = 12 + Math.random() * 14;
        const sway = (Math.random() - 0.5) * 90;
        const drift = sway + (Math.random() - 0.5) * 60;

        el.style.left = `${Math.random() * 100}%`;
        el.style.setProperty("--s-op", (0.34 + Math.random() * 0.44).toFixed(2));
        el.style.setProperty("--s-sway", `${sway.toFixed(1)}px`);
        el.style.setProperty("--s-drift", `${drift.toFixed(1)}px`);
        el.style.animationDuration = `${dur}s`;
        el.style.animationDelay = `${-Math.random() * dur}s`;
        layer.appendChild(el);
      }
    }

    // Gentle snow-fleck sparkle burst on hovering/clicking section buttons & nav links
    function emitButtonSnow(el, count = 6) {
      const r = el.getBoundingClientRect();
      for (let i = 0; i < count; i++) {
        const f = document.createElement("span");
        const isGlyph = i % 2 === 0;
        f.className = isGlyph ? "btn-snow-fleck" : "btn-snow-fleck dot";
        if (isGlyph) f.textContent = Math.random() < 0.6 ? "❄" : "✦";
        f.style.left = `${r.left + Math.random() * r.width}px`;
        f.style.top = `${r.top + Math.random() * r.height * 0.65}px`;
        f.style.setProperty("--bx", `${((Math.random() - 0.5) * 56).toFixed(1)}px`);
        f.style.setProperty("--by", `${(-14 - Math.random() * 34).toFixed(1)}px`);
        f.addEventListener("animationend", () => f.remove());
        document.body.appendChild(f);
      }
    }

    let lastSnowHover = 0;
    $$(".btn, .nav-links a").forEach((el) => {
      el.addEventListener("pointerenter", () => {
        const now = performance.now();
        if (now - lastSnowHover < 180) return;
        lastSnowHover = now;
        emitButtonSnow(el, 5);
      });
      el.addEventListener("click", () => emitButtonSnow(el, 8));
    });
  }

  function initLightThunder() {
    if (REDUCED_MOTION) return;
    function scheduleNext() {
      const wait = 4800 + Math.random() * 4800;
      setTimeout(() => {
        triggerLightThunder();
        scheduleNext();
      }, wait);
    }
    setTimeout(triggerLightThunder, 1100);
    scheduleNext();
  }

  /* -------------------------------------------------------------------------
     Aesthetic Mini Live Birthday Countdown (auto-advances each year)
     ------------------------------------------------------------------------- */
  function initBirthdayCountdown() {
    const wrap = $("#bday-countdown");
    const labelEl = $("#cd-label");
    const dEl = $("#cd-days");
    const hEl = $("#cd-hours");
    const mEl = $("#cd-mins");
    const sEl = $("#cd-secs");
    if (!wrap || !dEl) return;

    const [birthYear, birthMonth, birthDay] = BIRTH_DATE_ISO.split("-").map(Number);
    const pad = (n) => String(n).padStart(2, "0");

    function update() {
      const now = new Date();
      const isToday = now.getMonth() + 1 === birthMonth && now.getDate() === birthDay;

      if (isToday) {
        wrap.classList.add("is-today");
        labelEl.textContent = "✦ It’s Your Birthday Today! ✦";
        return;
      }

      wrap.classList.remove("is-today");
      let nextYear = now.getFullYear();
      let target = new Date(nextYear, birthMonth - 1, birthDay, 0, 0, 0);
      if (target <= now) {
        nextYear += 1;
        target = new Date(nextYear, birthMonth - 1, birthDay, 0, 0, 0);
      }

      const turning = nextYear - birthYear;
      labelEl.textContent = `Countdown to Chapter ${turning}`;

      const diff = Math.max(0, target.getTime() - now.getTime());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);

      dEl.textContent = pad(days);
      hEl.textContent = pad(hours);
      mEl.textContent = pad(mins);
      sEl.textContent = pad(secs);
    }

    update();
    setInterval(update, 1000);
  }

  /* -------------------------------------------------------------------------
     Ambient Falling Flower Petals
     ------------------------------------------------------------------------- */
  const PETAL_GRADIENTS = [
    "linear-gradient(135deg, #fde8ea 0%, #efb4bd 100%)",
    "linear-gradient(135deg, #fff2e8 0%, #f5c6b8 100%)",
    "linear-gradient(135deg, #fdf3f6 0%, #e49aa8 100%)",
    "linear-gradient(135deg, #fff9ec 0%, #f4d6a8 100%)",
    "linear-gradient(135deg, #fbe0e4 0%, #d9828f 100%)"
  ];

  function spawnPetal(startProgress = 0) {
    if (REDUCED_MOTION || document.hidden) return;
    const layer = $("#petal-layer");
    if (!layer || layer.children.length >= 20) return;

    const wrap = document.createElement("div");
    wrap.className = "petal";

    const inner = document.createElement("span");
    inner.className = "petal-sway";
    wrap.appendChild(inner);

    const w = 11 + Math.random() * 11;
    const h = w * (0.72 + Math.random() * 0.42);
    const dur = 11 + Math.random() * 10;
    const flutterDur = 2.6 + Math.random() * 2.4;
    const drift = (Math.random() - 0.35) * 160;
    const opacity = 0.56 + Math.random() * 0.32;

    wrap.style.left = `${Math.random() * 100}%`;
    wrap.style.width = `${w}px`;
    wrap.style.height = `${h}px`;
    wrap.style.setProperty("--p-bg", PETAL_GRADIENTS[Math.floor(Math.random() * PETAL_GRADIENTS.length)]);
    wrap.style.setProperty("--p-drift", `${drift}px`);
    wrap.style.setProperty("--p-opacity", opacity.toFixed(2));
    wrap.style.animationDuration = `${dur}s`;
    if (startProgress > 0) {
      wrap.style.animationDelay = `${-dur * startProgress}s`;
    }
    inner.style.animationDuration = `${flutterDur}s`;
    inner.style.animationDelay = `${-Math.random() * flutterDur}s`;

    wrap.addEventListener("animationend", () => wrap.remove());
    layer.appendChild(wrap);
  }

  function petalShower(count = 6) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => spawnPetal(0), i * 110);
    }
  }

  /* -------------------------------------------------------------------------
     Ambient Poppable Balloons
     ------------------------------------------------------------------------- */
  const BALLOON_PALETTE = [
    "rgba(244, 182, 184, 0.85)",
    "rgba(247, 214, 152, 0.85)",
    "rgba(186, 214, 194, 0.85)",
    "rgba(232, 206, 224, 0.82)",
    "rgba(248, 226, 198, 0.85)"
  ];

  function spawnBalloon() {
    if (REDUCED_MOTION || document.hidden) return;
    const layer = $("#balloon-layer");
    if (!layer || layer.children.length >= 6) return;

    const el = document.createElement("div");
    el.className = "balloon";
    const side = Math.random() < 0.5 ? 2 + Math.random() * 14 : 84 + Math.random() * 12;
    const scale = 0.72 + Math.random() * 0.48;
    const dur = 16 + Math.random() * 11;

    el.style.left = `${side}%`;
    el.style.background = BALLOON_PALETTE[Math.floor(Math.random() * BALLOON_PALETTE.length)];
    el.style.width = `${44 * scale}px`;
    el.style.height = `${54 * scale}px`;
    el.style.animationDuration = `${dur}s`;

    el.addEventListener("click", () => {
      const r = el.getBoundingClientRect();
      launchConfetti(r.left + r.width / 2, r.top + r.height / 2, 26, Math.PI * 1.8, 7);
      playChime(784, 0.14);
      el.remove();
    });

    el.addEventListener("animationend", () => el.remove());
    layer.appendChild(el);
  }

  /* -------------------------------------------------------------------------
     Synthesized Web Audio Music Box ("Happy Birthday") & Soft Chimes
     ------------------------------------------------------------------------- */
  let audioCtx = null;
  let musicPlaying = false;
  let musicTimer = null;
  let noteStep = 0;

  // Notes (freq in Hz, duration in beats) for "Happy Birthday"
  const MELODY = [
    [261.63, 0.7], [261.63, 0.3], [293.66, 1], [261.63, 1], [349.23, 1], [329.63, 2],
    [261.63, 0.7], [261.63, 0.3], [293.66, 1], [261.63, 1], [392.00, 1], [349.23, 2],
    [261.63, 0.7], [261.63, 0.3], [523.25, 1], [440.00, 1], [349.23, 1], [329.63, 1], [293.66, 1.8],
    [466.16, 0.7], [466.16, 0.3], [440.00, 1], [349.23, 1], [392.00, 1], [349.23, 2.4]
  ];

  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playChime(freq, gainPeak = 0.12, dur = 1.4) {
    const ac = getAudioCtx();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const overtone = ac.createOscillator();
    const g = ac.createGain();
    const g2 = ac.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(gainPeak * 0.18, now + 0.015);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.5);

    osc.connect(g).connect(ac.destination);
    overtone.connect(g2).connect(ac.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.05);
    overtone.stop(now + dur * 0.55);
  }

  function playWishChord() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playChime(f, 0.09, 2.1), i * 110);
    });
  }

  function scheduleNextNote() {
    if (!musicPlaying) return;
    const [freq, beats] = MELODY[noteStep];
    playChime(freq * 2, 0.065, 1.5);
    if (noteStep % 6 === 0) playChime(freq * 0.5, 0.03, 2.2);
    noteStep = (noteStep + 1) % MELODY.length;
    musicTimer = setTimeout(scheduleNextNote, beats * 470);
  }

  // Background song (replace assets/song.mp3 to swap songs anytime)
  const CUSTOM_SONG_URL = "assets/song.mp3";
  let customAudio = null;

  function toggleMusic(forceState) {
    const btn = $("#music-toggle");
    musicPlaying = typeof forceState === "boolean" ? forceState : !musicPlaying;
    btn.classList.toggle("playing", musicPlaying);
    btn.setAttribute("aria-pressed", String(musicPlaying));

    if (CUSTOM_SONG_URL) {
      if (!customAudio) {
        customAudio = new Audio(CUSTOM_SONG_URL);
        customAudio.loop = true;
        customAudio.volume = 0.65;
      }
      if (musicPlaying) {
        customAudio.play().catch(() => {});
        showToast("Song playing ♪");
      } else {
        customAudio.pause();
      }
      return;
    }

    if (musicPlaying) {
      getAudioCtx();
      noteStep = 0;
      clearTimeout(musicTimer);
      scheduleNextNote();
      showToast("Music box playing ♪");
    } else {
      clearTimeout(musicTimer);
    }
  }

  function openMusicPrompt() {
    const promptEl = $("#music-prompt");
    if (promptEl) promptEl.hidden = false;
  }

  function openPasscodeGate() {
    const modal = $("#passcode-modal");
    if (!modal || !SITE_PASSCODE) {
      openMusicPrompt();
      return;
    }
    const hintEl = $("#passcode-hint");
    if (hintEl) hintEl.textContent = PASSCODE_HINT;
    modal.hidden = false;
  }

  function initPasscodeGate() {
    const modal = $("#passcode-modal");
    const panel = $("#passcode-panel");
    const dotsEl = $("#passcode-dots");
    const keypad = $("#passcode-keypad");
    const backBtn = $("#kp-back");
    const enterBtn = $("#kp-enter");
    const err = $("#passcode-error");
    if (!modal || !dotsEl || !keypad) return;

    const target = String(SITE_PASSCODE).trim();
    let entered = "";
    let busy = false;
    const KEY_NOTES = [523.25, 587.33, 659.25, 783.99, 880];

    function renderDots() {
      dotsEl.innerHTML = "";
      for (let i = 0; i < target.length; i++) {
        const dot = document.createElement("span");
        dot.className = i < entered.length ? "pc-dot filled" : "pc-dot";
        dotsEl.appendChild(dot);
      }
    }

    function flashKey(btn) {
      if (!btn) return;
      btn.classList.add("pressed");
      setTimeout(() => btn.classList.remove("pressed"), 140);
    }

    function tryUnlock() {
      if (busy) return;
      if (entered.toLowerCase() === target.toLowerCase()) {
        busy = true;
        err.textContent = "";
        const r = panel.getBoundingClientRect();
        spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, 26);
        petalShower(6);
        playWishChord();
        showToast("Welcome in ✦");
        setTimeout(() => {
          modal.hidden = true;
          openMusicPrompt();
        }, 260);
      } else {
        busy = true;
        err.textContent = "Not quite right — try again!";
        playChime(293.66, 0.06, 0.35);
        panel.classList.remove("shake");
        void panel.offsetWidth;
        panel.classList.add("shake");
        setTimeout(() => {
          entered = "";
          renderDots();
          busy = false;
        }, 420);
      }
    }

    function pressDigit(d, btn) {
      if (busy || entered.length >= target.length) return;
      err.textContent = "";
      entered += d;
      renderDots();
      flashKey(btn);
      playChime(KEY_NOTES[Math.min(entered.length - 1, KEY_NOTES.length - 1)], 0.055, 0.45);
      if (entered.length === target.length) {
        setTimeout(tryUnlock, 180);
      }
    }

    function pressBack() {
      if (busy || !entered.length) return;
      entered = entered.slice(0, -1);
      err.textContent = "";
      renderDots();
      flashKey(backBtn);
      playChime(392, 0.035, 0.25);
    }

    $$("#passcode-keypad [data-digit]").forEach((btn) => {
      btn.addEventListener("click", () => pressDigit(btn.dataset.digit, btn));
    });
    backBtn?.addEventListener("click", pressBack);
    enterBtn?.addEventListener("click", () => {
      flashKey(enterBtn);
      tryUnlock();
    });

    // Also support physical keyboard digits, Backspace, and Enter
    document.addEventListener("keydown", (e) => {
      if (modal.hidden) return;
      if (/^[0-9]$/.test(e.key)) {
        pressDigit(e.key, $(`#passcode-keypad [data-digit="${e.key}"]`));
      } else if (e.key === "Backspace") {
        e.preventDefault();
        pressBack();
      } else if (e.key === "Enter") {
        e.preventDefault();
        tryUnlock();
      }
    });

    renderDots();
  }

  function initMusicPrompt() {
    const promptEl = $("#music-prompt");
    if (!promptEl) return;

    function closePrompt() {
      promptEl.hidden = true;
    }

    $("#music-prompt-play").addEventListener("click", () => {
      toggleMusic(true);
      const r = promptEl.getBoundingClientRect();
      spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, 16);
      closePrompt();
    });

    $("#music-prompt-skip").addEventListener("click", closePrompt);
    $("#music-prompt-close").addEventListener("click", closePrompt);
    promptEl.addEventListener("click", (e) => {
      if (e.target === promptEl) closePrompt();
    });
  }

  /* -------------------------------------------------------------------------
     Envelope Opening Intro Curtain
     ------------------------------------------------------------------------- */
  function initIntro() {
    const overlay = $("#intro-overlay");
    const envBtn = $("#envelope-btn");
    const skipBtn = $("#intro-skip");

    document.documentElement.classList.add("locked");
    document.body.classList.add("locked");

    function finishIntro(celebrate = true) {
      if (overlay.classList.contains("hidden")) return;
      overlay.classList.add("hidden");
      document.documentElement.classList.remove("locked");
      document.body.classList.remove("locked");
      document.body.classList.add("hero-ready");
      if (celebrate) {
        setTimeout(() => {
          grandCelebration();
          spawnBalloon();
          spawnBalloon();
          petalShower(7);
        }, 160);
      }
    }

    // Seed soft floating petals inside the envelope intro overlay
    const introPetals = $("#intro-petals");
    if (introPetals && !REDUCED_MOTION) {
      for (let i = 0; i < 14; i++) {
        const wrap = document.createElement("div");
        wrap.className = "petal";
        const inner = document.createElement("span");
        inner.className = "petal-sway";
        wrap.appendChild(inner);
        const w = 10 + Math.random() * 10;
        const h = w * (0.72 + Math.random() * 0.4);
        const dur = 10 + Math.random() * 9;
        wrap.style.left = `${Math.random() * 100}%`;
        wrap.style.width = `${w}px`;
        wrap.style.height = `${h}px`;
        wrap.style.setProperty("--p-bg", PETAL_GRADIENTS[i % PETAL_GRADIENTS.length]);
        wrap.style.setProperty("--p-drift", `${(Math.random() - 0.35) * 140}px`);
        wrap.style.setProperty("--p-opacity", (0.48 + Math.random() * 0.3).toFixed(2));
        wrap.style.animationDuration = `${dur}s`;
        wrap.style.animationDelay = `${-Math.random() * dur}s`;
        wrap.style.animationIterationCount = "infinite";
        inner.style.animationDuration = `${2.6 + Math.random() * 2}s`;
        introPetals.appendChild(wrap);
      }
    }

    envBtn.addEventListener("click", () => {
      if (overlay.classList.contains("opening")) return;
      overlay.classList.add("opening");
      playWishChord();
      const r = envBtn.getBoundingClientRect();
      spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, 28);
      launchConfetti(r.left + r.width / 2, r.top + r.height / 2, 75, Math.PI * 1.15, 11);
      petalShower(8);
      setTimeout(() => finishIntro(true), 1080);
    });

    skipBtn.addEventListener("click", () => finishIntro(false));

    $("#replay-intro-btn").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => {
        overlay.classList.remove("hidden", "opening");
        document.documentElement.classList.add("locked");
        document.body.classList.add("locked");
      }, 260);
    });
  }

  /* -------------------------------------------------------------------------
     Scroll Progress, Hero Parallax & Intersection Reveals
     ------------------------------------------------------------------------- */
  function initScrollAndReveals() {
    const bar = $("#scroll-progress-bar");
    const floats = $$("[data-parallax]");

    window.addEventListener("scroll", () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;

      if (!REDUCED_MOTION) {
        floats.forEach((el) => {
          const k = parseFloat(el.dataset.parallax) || 0;
          el.style.transform = `translateY(${window.scrollY * k * -2}px)`;
        });
      }
    }, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in-view");

          if (entry.target.id === "milestones" || entry.target.classList.contains("milestones-grid")) {
            animateCounters();
          }
          if (entry.target.id === "letter-paper") {
            revealLetterParagraphs();
          }
          if (entry.target.id === "shayari-card") {
            revealShayariLines();
          }
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.16 }
    );

    $$(".reveal").forEach((el) => observer.observe(el));
  }

  let countersAnimated = false;
  function animateCounters() {
    if (countersAnimated) return;
    countersAnimated = true;

    $$(".milestone-num").forEach((el) => {
      const target = parseInt(el.dataset.target, 10) || 0;
      const dur = 1300;
      const start = performance.now();
      function step(now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased).toLocaleString();
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* -------------------------------------------------------------------------
     Interactive Cake & Candles + Mic Blow Detection
     ------------------------------------------------------------------------- */
  let micStream = null;
  let micRAF = null;

  function initCake() {
    const candles = $$(".candle");
    const statusEl = $("#candle-status");
    const glowEl = $("#cake-glow");
    const stageEl = $("#cake-stage");
    const windEl = $("#wind-layer");
    const blowBtn = $("#blow-btn");
    const relightBtn = $("#relight-btn");
    const micBtn = $("#mic-btn");
    const micLabel = $("#mic-btn-label");
    const micMeter = $("#mic-meter");
    const micFill = $("#mic-meter-fill");

    let wishDone = false;

    function updateCandleStatus() {
      const litCount = candles.filter((c) => c.classList.contains("lit")).length;
      glowEl.style.opacity = litCount === 0 ? "0.08" : String(0.28 + (litCount / candles.length) * 0.72);

      if (litCount === 0) {
        statusEl.textContent = "All candles out — happy birthday! Tap Relight anytime.";
        if (!wishDone) {
          wishDone = true;
          stageEl.classList.add("all-out");
          playWishChord();
          grandCelebration();
          showToast("Make your wish — it’s written in the stars ✦");
        }
      } else {
        wishDone = false;
        stageEl.classList.remove("all-out");
        statusEl.textContent = `${litCount} of ${candles.length} candles lit — tap a flame, click Blow Out, or use your microphone.`;
      }
    }

    function extinguishCandle(candle) {
      if (!candle.classList.contains("lit")) return;
      candle.classList.remove("lit");
      candle.classList.add("out", "smoking");
      candle.setAttribute("aria-label", `Candle ${Number(candle.dataset.index) + 1}, blown out`);
      const r = candle.getBoundingClientRect();
      spawnSparkles(r.left + r.width / 2, r.top + 16, 12);
      setTimeout(() => candle.classList.remove("smoking"), 2600);
      updateCandleStatus();
    }

    function blowAll() {
      windEl.classList.add("blowing");
      const lit = candles.filter((c) => c.classList.contains("lit"));
      if (!lit.length) {
        relightAll();
        setTimeout(() => windEl.classList.remove("blowing"), 500);
        return;
      }
      lit.forEach((c, idx) => {
        setTimeout(() => extinguishCandle(c), idx * 140);
      });
      setTimeout(() => windEl.classList.remove("blowing"), 950);
    }

    function relightAll() {
      candles.forEach((c, i) => {
        setTimeout(() => {
          c.classList.remove("out", "smoking");
          c.classList.add("lit");
          c.setAttribute("aria-label", `Candle ${i + 1}, lit. Click to blow out`);
        }, i * 70);
      });
      playChime(659.25, 0.08, 0.8);
      setTimeout(updateCandleStatus, candles.length * 75 + 20);
    }

    candles.forEach((c) => {
      c.addEventListener("click", () => {
        if (c.classList.contains("lit")) {
          extinguishCandle(c);
          playChime(523.25 + Math.random() * 140, 0.06, 0.6);
        } else {
          c.classList.remove("out", "smoking");
          c.classList.add("lit");
          updateCandleStatus();
        }
      });
    });

    blowBtn.addEventListener("click", blowAll);
    relightBtn.addEventListener("click", relightAll);

    // Seed gentle falling flower petals right behind the cake inside #cake-stage
    const cakePetalsLayer = $("#cake-petals-layer");
    if (cakePetalsLayer && !REDUCED_MOTION) {
      for (let i = 0; i < 16; i++) {
        const p = document.createElement("span");
        p.className = "cake-petal";
        const w = 9 + Math.random() * 9;
        const h = w * (0.7 + Math.random() * 0.42);
        const dur = 7.5 + Math.random() * 6.5;
        const sway = (Math.random() - 0.5) * 68;
        const drift = sway + (Math.random() - 0.5) * 44;

        p.style.left = `${4 + Math.random() * 92}%`;
        p.style.width = `${w.toFixed(1)}px`;
        p.style.height = `${h.toFixed(1)}px`;
        p.style.setProperty("--cp-bg", PETAL_GRADIENTS[i % PETAL_GRADIENTS.length]);
        p.style.setProperty("--cp-op", (0.48 + Math.random() * 0.34).toFixed(2));
        p.style.setProperty("--cp-sway", `${sway.toFixed(1)}px`);
        p.style.setProperty("--cp-drift", `${drift.toFixed(1)}px`);
        p.style.animationDuration = `${dur.toFixed(1)}s`;
        p.style.animationDelay = `${(-Math.random() * dur).toFixed(2)}s`;
        cakePetalsLayer.appendChild(p);
      }
    }

    // Optional Microphone Blow Detection
    function stopMic() {
      if (micRAF) cancelAnimationFrame(micRAF);
      if (micStream) micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
      micBtn.classList.remove("active");
      micBtn.setAttribute("aria-pressed", "false");
      micLabel.textContent = "Use Microphone";
      micMeter.classList.remove("visible");
      micFill.style.width = "0%";
    }

    micBtn.addEventListener("click", async () => {
      if (micStream) {
        stopMic();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast("Microphone unavailable — click candles or Blow Out instead!");
        return;
      }
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ac = getAudioCtx();
        const source = ac.createMediaStreamSource(micStream);
        const analyser = ac.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        micBtn.classList.add("active");
        micBtn.setAttribute("aria-pressed", "true");
        micLabel.textContent = "Stop Mic";
        micMeter.classList.add("visible");
        showToast("Blow gently into your microphone!");

        let lastBlow = 0;
        function poll() {
          if (!micStream) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          micFill.style.width = `${Math.min(100, (avg / 75) * 100)}%`;

          const now = performance.now();
          if (avg > 44 && now - lastBlow > 220) {
            lastBlow = now;
            windEl.classList.add("blowing");
            const nextLit = candles.find((c) => c.classList.contains("lit"));
            if (nextLit) extinguishCandle(nextLit);
            setTimeout(() => windEl.classList.remove("blowing"), 420);
            if (!candles.some((c) => c.classList.contains("lit"))) {
              setTimeout(stopMic, 600);
              return;
            }
          }
          micRAF = requestAnimationFrame(poll);
        }
        poll();
      } catch {
        showToast("Mic permission declined — tap candles or Blow Out instead!");
      }
    });
  }

  /* -------------------------------------------------------------------------
     Polaroid 3D Tilt Sheen & Lightbox
     ------------------------------------------------------------------------- */
  function initPolaroids() {
    const cards = $$(".polaroid");
    const modal = $("#lightbox");
    const imgEl = $("#lightbox-img");
    const dateEl = $("#lightbox-date");
    const titleEl = $("#lightbox-title");
    const noteEl = $("#lightbox-note");
    const countEl = $("#lightbox-count");
    const navEl = $("#lightbox-nav");

    function renderLightbox(idx) {
      activeLightbox = (idx + MEMORIES.length) % MEMORIES.length;
      const m = MEMORIES[activeLightbox];
      imgEl.src = m.img;
      imgEl.alt = m.title;
      dateEl.textContent = m.date;
      titleEl.textContent = m.title;
      if (noteEl) noteEl.textContent = m.note;
      countEl.textContent = `${activeLightbox + 1} / ${MEMORIES.length}`;
      if (navEl) navEl.hidden = MEMORIES.length <= 1;
    }

    const openBtn = $("#open-memory-btn");
    if (openBtn) {
      openBtn.addEventListener("click", () => {
        renderLightbox(0);
        modal.hidden = false;
      });
    }

    cards.forEach((card) => {
      if (!REDUCED_MOTION) {
        card.addEventListener("pointermove", (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          const rx = (0.5 - py) * 14;
          const ry = (px - 0.5) * 14;
          card.style.setProperty("--mx", `${px * 100}%`);
          card.style.setProperty("--my", `${py * 100}%`);
          card.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.03)`;
        });
        card.addEventListener("pointerleave", () => {
          card.style.transform = "";
        });
      }

      card.addEventListener("click", () => {
        renderLightbox(parseInt(card.dataset.memory, 10) || 0);
        modal.hidden = false;
      });
    });

    $("#lightbox-close").addEventListener("click", () => (modal.hidden = true));
    $("#lightbox-prev").addEventListener("click", () => renderLightbox(activeLightbox - 1));
    $("#lightbox-next").addEventListener("click", () => renderLightbox(activeLightbox + 1));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.hidden = true;
    });
  }

  /* -------------------------------------------------------------------------
     Interactive Reasons Card Deck (Click, Drag & Shuffle)
     ------------------------------------------------------------------------- */
  function initCardDeck() {
    const deck = $("#card-deck");
    const counter = $("#deck-counter");
    let currentPos = 0;

    function renderDeck() {
      deck.innerHTML = "";
      const visible = Math.min(4, deckOrder.length);
      for (let i = visible - 1; i >= 0; i--) {
        const idx = deckOrder[(currentPos + i) % deckOrder.length];
        const item = REASONS[idx];
        const card = document.createElement("article");
        card.className = "note-card";
        card.style.zIndex = String(visible - i);
        const rot = i === 0 ? 0 : (i % 2 === 1 ? -2.8 * i : 2.6 * i);
        card.style.transform = `translate3d(${i * 7}px, ${i * 9}px, 0) scale(${1 - i * 0.045}) rotate(${rot}deg)`;
        card.style.opacity = String(1 - i * 0.14);

        card.innerHTML = `
          <div class="note-card-top">
            <span class="note-num">${String(idx + 1).padStart(2, "0")} / ${String(REASONS.length).padStart(2, "0")}</span>
            <span class="note-stamp" aria-hidden="true">✦</span>
          </div>
          <div>
            <h3 class="note-title">${item.title}</h3>
            <p class="note-text">${item.text}</p>
          </div>
          <div class="note-footer">— ${item.foot}</div>
        `;

        if (i === 0) attachDrag(card);
        deck.appendChild(card);
      }
      const shownNum = deckOrder[currentPos % deckOrder.length] + 1;
      counter.textContent = `${String(shownNum).padStart(2, "0")} / ${String(REASONS.length).padStart(2, "0")}`;
    }

    function advanceDeck(dir = 1) {
      const top = deck.lastElementChild;
      if (!top) return;
      top.classList.add(dir > 0 ? "fly-out-right" : "fly-out-left");
      playChime(dir > 0 ? 587.33 : 493.88, 0.045, 0.45);
      setTimeout(() => {
        currentPos = (currentPos + dir + deckOrder.length) % deckOrder.length;
        renderDeck();
      }, 280);
    }

    function attachDrag(card) {
      let startX = 0;
      let dx = 0;
      let dragging = false;

      card.addEventListener("pointerdown", (e) => {
        dragging = true;
        startX = e.clientX;
        dx = 0;
        card.classList.add("is-dragging");
        card.setPointerCapture(e.pointerId);
      });

      card.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        dx = e.clientX - startX;
        card.style.transform = `translate3d(${dx}px, ${Math.abs(dx) * -0.06}px, 0) rotate(${dx * 0.055}deg)`;
      });

      function endDrag() {
        if (!dragging) return;
        dragging = false;
        card.classList.remove("is-dragging");
        if (Math.abs(dx) > 75) {
          advanceDeck(dx > 0 ? 1 : -1);
        } else if (Math.abs(dx) < 8) {
          advanceDeck(1);
        } else {
          card.style.transform = "translate3d(0,0,0) rotate(0deg)";
        }
      }

      card.addEventListener("pointerup", endDrag);
      card.addEventListener("pointercancel", endDrag);
    }

    $("#deck-next").addEventListener("click", () => advanceDeck(1));
    $("#deck-prev").addEventListener("click", () => advanceDeck(-1));
    $("#deck-shuffle").addEventListener("click", () => {
      for (let i = deckOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deckOrder[i], deckOrder[j]] = [deckOrder[j], deckOrder[i]];
      }
      currentPos = 0;
      renderDeck();
      showToast("Notes shuffled ✦");
    });

    renderDeck();
  }

  /* -------------------------------------------------------------------------
     Letter Reveal & Sparkle Action
     ------------------------------------------------------------------------- */
  function revealLetterParagraphs() {
    const ps = $$("#letter-body .letter-p");
    ps.forEach((p, idx) => {
      p.classList.remove("shown");
      setTimeout(() => p.classList.add("shown"), 180 + idx * 320);
    });
  }

  function initLetterActions() {
    $("#replay-letter-btn").addEventListener("click", revealLetterParagraphs);
    $("#sparkle-letter-btn").addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      spawnSparkles(r.left + r.width / 2, r.top, 22);
      launchConfetti(r.left + r.width / 2, r.top, 24, Math.PI, 7);
      playChime(880, 0.08, 1.1);
    });
  }

  /* -------------------------------------------------------------------------
     Specially For You — Line-by-Line Shayari Reveal
     ------------------------------------------------------------------------- */
  function revealShayariLines() {
    const lines = $$("#shayari-card .shayari-line");
    lines.forEach((line, idx) => {
      setTimeout(() => line.classList.add("shown"), 180 + idx * 340);
    });
    const sig = $("#shayari-card .shayari-signature");
    if (sig) {
      setTimeout(() => sig.classList.add("shown"), 180 + lines.length * 340 + 180);
    }
  }

  function initSpeciallyForYou() {
    const lines = $$("#shayari-card .shayari-line");
    if (lines.length && $("#shayari-card")?.classList.contains("in-view")) {
      revealShayariLines();
    }

    // Drifting soft white paw prints across the Specially For You background
    const pawsLayer = $("#cat-paws-layer");
    if (pawsLayer && !REDUCED_MOTION) {
      for (let i = 0; i < 14; i++) {
        const p = document.createElement("span");
        p.className = "paw-print";
        p.textContent = "🐾";
        p.style.left = `${4 + Math.random() * 92}%`;
        p.style.top = `${8 + Math.random() * 82}%`;
        p.style.setProperty("--pr", `${((Math.random() - 0.5) * 44).toFixed(1)}deg`);
        p.style.setProperty("--po", (0.16 + Math.random() * 0.2).toFixed(2));
        p.style.animationDuration = `${5 + Math.random() * 4.5}s`;
        p.style.animationDelay = `${-Math.random() * 8}s`;
        pawsLayer.appendChild(p);
      }
    }

    // Interactive White Persian Cat: tap to pet for floating hearts, sparkles & purr chime
    const catBtn = $("#persian-cat-btn");
    if (catBtn) {
      catBtn.addEventListener("click", () => {
        catBtn.classList.remove("purring");
        void catBtn.offsetWidth;
        catBtn.classList.add("purring");
        playChime(784, 0.06, 0.45);
        setTimeout(() => playChime(1046.5, 0.055, 0.65), 110);

        const r = catBtn.getBoundingClientRect();
        const hearts = ["♡", "♥", "✦", "♡"];
        for (let i = 0; i < 6; i++) {
          const h = document.createElement("span");
          h.className = "cat-heart-float";
          h.textContent = hearts[i % hearts.length];
          h.style.left = `${r.left + r.width * (0.28 + Math.random() * 0.44)}px`;
          h.style.top = `${r.top + r.height * 0.22}px`;
          h.style.setProperty("--hx", `${((Math.random() - 0.5) * 60).toFixed(1)}px`);
          h.addEventListener("animationend", () => h.remove());
          document.body.appendChild(h);
        }
        spawnSparkles(r.left + r.width / 2, r.top + r.height * 0.25, 12);
        showToast("Purrr~ 🐾♡");
      });
    }
  }

  /* -------------------------------------------------------------------------
     Interactive Wish Jar
     ------------------------------------------------------------------------- */
  function initWishJar() {
    const slipsEl = $("#jar-slips");
    const jarEl = $("#apothecary-jar");
    const form = $("#wish-form");
    const input = $("#wish-input");
    const authorInput = $("#wish-author");
    const modal = $("#wish-modal");
    const modalText = $("#wish-modal-text");
    const modalAuthor = $("#wish-modal-author");

    function renderSlips() {
      slipsEl.innerHTML = "";
      const maxVisible = Math.min(wishes.length, 12);
      const recent = wishes.slice(-maxVisible);

      recent.forEach((w, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wish-slip";
        if (recent.length === 1) {
          btn.style.left = "0";
          btn.style.right = "0";
          btn.style.margin = "0 auto";
          btn.style.width = "fit-content";
          btn.style.bottom = "44px";
          btn.style.transform = "rotate(-3deg)";
        } else {
          const row = Math.floor(i / 3);
          const col = i % 3;
          const left = 6 + col * 30 + ((i * 7) % 10) - 4;
          const bottom = 10 + row * 48 + ((i * 11) % 14);
          const rot = ((i * 29) % 28) - 14;

          btn.style.left = `${Math.max(2, Math.min(64, left))}%`;
          btn.style.bottom = `${Math.min(200, bottom)}px`;
          btn.style.transform = `rotate(${rot}deg)`;
        }
        btn.style.setProperty("--slip-bg", SLIP_COLORS[i % SLIP_COLORS.length]);
        btn.style.animationDelay = `${-i * 0.55}s`;
        btn.textContent = `✦ ${(w.author || "Wish").slice(0, 10)}`;

        btn.addEventListener("click", () => {
          modalText.textContent = `“${w.text}”`;
          modalAuthor.textContent = `— ${w.author || "A warm admirer"}`;
          modal.hidden = false;
          playChime(740, 0.06, 0.9);
        });

        slipsEl.appendChild(btn);
      });

      const statWishes = $("#stat-wishes");
      if (statWishes) {
        statWishes.dataset.target = String(wishes.length);
        statWishes.textContent = wishes.length.toLocaleString();
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      const author = authorInput.value.trim() || "Someone special";

      const submitRect = $("#wish-submit").getBoundingClientRect();
      const jarRect = jarEl.getBoundingClientRect();

      // Flying folded star animation into jar
      const flyer = document.createElement("div");
      flyer.className = "flying-wish";
      flyer.textContent = "✦";
      flyer.style.left = `${submitRect.left + submitRect.width / 2 - 13}px`;
      flyer.style.top = `${submitRect.top + submitRect.height / 2 - 13}px`;
      document.body.appendChild(flyer);

      const dx = jarRect.left + jarRect.width / 2 - (submitRect.left + submitRect.width / 2);
      const dy = jarRect.top + jarRect.height * 0.48 - (submitRect.top + submitRect.height / 2);

      const anim = flyer.animate(
        [
          { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
          { transform: `translate(${dx * 0.45}px, ${dy * 0.4 - 90}px) scale(1.25) rotate(180deg)`, opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.7) rotate(360deg)`, opacity: 0.4 }
        ],
        { duration: 760, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );

      anim.onfinish = () => {
        flyer.remove();
        wishes.push({ text, author });
        saveWishes();
        renderSlips();
        spawnSparkles(jarRect.left + jarRect.width / 2, jarRect.top + jarRect.height * 0.5, 16);
        playChime(880, 0.09, 1.3);
        showToast("Wish folded & dropped inside the jar ✦");
      };

      input.value = "";
      authorInput.value = "";
    });

    $("#wish-modal-close").addEventListener("click", () => (modal.hidden = true));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.hidden = true;
    });

    renderSlips();

    // Interactive viral silicone panda lamp: tap to cycle glow colors!
    const pandaBtn = $("#jar-panda-btn");
    if (pandaBtn) {
      const LAMP_MODES = [
        { cls: "lamp-amber", msg: "Warm honey glow 🐼✨" },
        { cls: "lamp-blush", msg: "Soft blush rose glow 🐼🌸" },
        { cls: "lamp-cream", msg: "Cozy moonlight cream glow 🐼🌙" }
      ];
      let modeIdx = 0;
      pandaBtn.addEventListener("click", () => {
        pandaBtn.classList.remove(LAMP_MODES[modeIdx].cls, "bright");
        modeIdx = (modeIdx + 1) % LAMP_MODES.length;
        void pandaBtn.offsetWidth;
        pandaBtn.classList.add(LAMP_MODES[modeIdx].cls, "bright");
        const r = pandaBtn.getBoundingClientRect();
        spawnSparkles(r.left + r.width * 0.48, r.top + r.height * 0.52, 20);
        playChime(659.25 + modeIdx * 110, 0.055, 0.9);
        setTimeout(() => playChime(880 + modeIdx * 80, 0.05, 1.1), 110);
        showToast(LAMP_MODES[modeIdx].msg);
      });
    }
  }

  /* -------------------------------------------------------------------------
     Sky Lantern Finale
     ------------------------------------------------------------------------- */
  function initLanternFinale() {
    const finale = $("#finale");
    const starfield = $("#starfield");
    const sky = $("#lantern-sky");
    const counterEl = $("#lantern-counter");

    // Twinkling stars
    for (let i = 0; i < 65; i++) {
      const s = document.createElement("span");
      s.className = "sky-star";
      const size = 1.2 + Math.random() * 2.4;
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.top = `${Math.random() * 78}%`;
      s.style.left = `${Math.random() * 100}%`;
      s.style.opacity = String(0.25 + Math.random() * 0.65);
      s.style.animationDuration = `${2.2 + Math.random() * 3.8}s`;
      s.style.animationDelay = `${-Math.random() * 4}s`;
      starfield.appendChild(s);
    }

    function releaseLantern(xPct) {
      const l = document.createElement("div");
      l.className = "lantern";
      const left = typeof xPct === "number" ? xPct : 8 + Math.random() * 84;
      const scale = 0.72 + Math.random() * 0.55;
      const dur = 10 + Math.random() * 7;

      l.style.left = `${left}%`;
      l.style.width = `${34 * scale}px`;
      l.style.height = `${44 * scale}px`;
      l.style.animationDuration = `${dur}s`;

      l.addEventListener("animationend", () => l.remove());
      sky.appendChild(l);

      lanternCount++;
      counterEl.textContent = `${lanternCount} ${lanternCount === 1 ? "lantern" : "lanterns"} drifting tonight`;
    }

    // Seed gentle starting lanterns
    for (let i = 0; i < 4; i++) {
      setTimeout(() => releaseLantern(14 + i * 23), i * 950);
    }

    $("#release-lantern-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      releaseLantern();
      playChime(587.33 + Math.random() * 180, 0.06, 1.3);
      showToast("A wish lantern floats skyward ✦");
    });

    finale.addEventListener("click", (e) => {
      if (e.target.closest("button, a, .site-footer")) return;
      const r = finale.getBoundingClientRect();
      const xPct = ((e.clientX - r.left) / r.width) * 100;
      releaseLantern(Math.max(4, Math.min(94, xPct)));
      spawnSparkles(e.clientX, e.clientY, 10);
      playChime(659.25 + Math.random() * 140, 0.05, 1.1);
    });
  }

  /* -------------------------------------------------------------------------
     Personalize Slide-Over Drawer + Shareable URL Hash
     ------------------------------------------------------------------------- */
  function initCustomizer() {
    const backdrop = $("#customize-backdrop");
    const form = $("#customize-form");

    function populate() {
      $("#cfg-name").value = config.name;
      $("#cfg-age").value = config.age;
      $("#cfg-date").value = config.date;
      $("#cfg-subtitle").value = config.subtitle;
      $("#cfg-letter").value = config.letter;
      $("#cfg-sender").value = config.sender;
    }

    function open() {
      populate();
      backdrop.hidden = false;
    }

    function close() {
      backdrop.hidden = true;
    }

    async function copyShareLink() {
      const hash = encodeConfigToHash(config);
      const url = `${window.location.origin}${window.location.pathname}#${hash}`;
      try {
        window.history.replaceState(null, "", `#${hash}`);
      } catch {}
      try {
        await navigator.clipboard.writeText(url);
        showToast("Shareable birthday link copied!");
      } catch {
        showToast("Link updated in your address bar — copy & share it!");
      }
    }

    $("#customize-open").addEventListener("click", open);
    $("#footer-customize-btn").addEventListener("click", open);
    $("#customize-close").addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      saveConfig({
        name: $("#cfg-name").value.trim() || DEFAULT_CONFIG.name,
        age: Math.max(1, parseInt($("#cfg-age").value, 10) || DEFAULT_CONFIG.age),
        date: $("#cfg-date").value.trim() || DEFAULT_CONFIG.date,
        subtitle: $("#cfg-subtitle").value.trim() || DEFAULT_CONFIG.subtitle,
        letter: $("#cfg-letter").value.trim() || DEFAULT_CONFIG.letter,
        sender: $("#cfg-sender").value.trim() || DEFAULT_CONFIG.sender
      });
      close();
      grandCelebration();
      showToast(`Personalized for ${config.name} ✦`);
    });

    $("#reset-config-btn").addEventListener("click", () => {
      try { localStorage.removeItem(STORAGE_CFG); } catch {}
      try { window.history.replaceState(null, "", window.location.pathname); } catch {}
      config = { ...DEFAULT_CONFIG };
      applyConfig();
      populate();
      showToast("Reset to default template");
    });

    $("#copy-share-btn").addEventListener("click", copyShareLink);
    $("#copy-link-footer").addEventListener("click", copyShareLink);
  }

  /* -------------------------------------------------------------------------
     Keyboard Shortcuts & Global Init
     ------------------------------------------------------------------------- */
  function initKeyboard() {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $("#lightbox").hidden = true;
        $("#wish-modal").hidden = true;
        $("#customize-backdrop").hidden = true;
        const mp = $("#music-prompt");
        if (mp && !mp.hidden) mp.hidden = true;
      }
      if (!$("#lightbox").hidden) {
        if (e.key === "ArrowLeft") $("#lightbox-prev").click();
        if (e.key === "ArrowRight") $("#lightbox-next").click();
      }
    });
  }

  function init() {
    applyConfig();
    initTheme();
    initIntro();
    initScrollAndReveals();
    initCake();
    initPolaroids();
    initCardDeck();
    initLetterActions();
    initSpeciallyForYou();
    initWishJar();
    initLanternFinale();
    initCustomizer();
    initKeyboard();
    initPasscodeGate();
    initMusicPrompt();
    openPasscodeGate();
    initBirthdayCountdown();

    $("#music-toggle").addEventListener("click", () => toggleMusic());
    $("#confetti-btn").addEventListener("click", () => {
      grandCelebration();
      petalShower(6);
      playWishChord();
    });

    // Seed initial falling petals, balloons, golden shimmer, light thunder & snowflakes
    initGoldDust();
    initSnowEffect();
    initMomosBg();
    initLightThunder();
    for (let i = 0; i < 12; i++) {
      spawnPetal(Math.random() * 0.85);
    }
    setInterval(() => spawnPetal(0), 1050);

    // Periodically drift ambient balloons (and seed two right away)
    spawnBalloon();
    setTimeout(spawnBalloon, 1800);
    setInterval(spawnBalloon, 5200);
  }

  init();
})();
