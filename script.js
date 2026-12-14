// Preview interactions
document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("menu-btn");
  const nav = document.getElementById("nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }));
  }
});


// Dark / light theme toggle (persisted)
(function () {
  const btn = document.getElementById("theme-btn");
  const icon = document.getElementById("theme-icon");
  if (!btn) return;
  const sync = () => {
    const dark = document.documentElement.dataset.theme !== "light";
    icon.textContent = dark ? "\u2600\uFE0F" : "\uD83C\uDF19";
    btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: document.documentElement.dataset.theme } }));
  };
  btn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("rk-theme", next); } catch (e) {}
    sync();
  });
  sync();
})();


// Voice intro: animated waveform. Uses a real recording if assets/voice-intro.mp3 exists; otherwise shows a demo animation.
(function () {
  const card = document.getElementById("voice");
  const wave = document.getElementById("waveform");
  const btn = document.getElementById("voice-play");
  const status = document.getElementById("voice-status");
  const audio = document.getElementById("voice-audio");
  if (!card || !wave) return;
  const bars = 44;
  for (let i = 0; i < bars; i++) {
    const b = document.createElement("span");
    const h = 20 + Math.abs(Math.sin(i * 0.7) * 60) + (i % 5) * 4;
    b.style.height = Math.min(100, h) + "%";
    b.style.animationDelay = (i * 0.05) + "s";
    wave.appendChild(b);
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) wave.classList.add("demo");
  fetch("assets/voice-intro.mp3", { method: "HEAD" }).then(r => {
    if (!r.ok) return;
    btn.disabled = false;
    status.textContent = "Tap play to listen";
    wave.classList.remove("demo");
    btn.addEventListener("click", () => {
      if (audio.paused) { audio.play(); card.classList.add("playing"); status.textContent = "Playing"; }
      else { audio.pause(); card.classList.remove("playing"); status.textContent = "Paused"; }
    });
    audio.addEventListener("ended", () => { card.classList.remove("playing"); status.textContent = "Replay"; });
  }).catch(() => {});
})();


// More projects slider (improved version of the original arrow slider)
(function () {
  const slider = document.querySelector(".projects-slider");
  const left = document.querySelector(".left-btn");
  const right = document.querySelector(".right-btn");
  if (!slider || !left || !right) return;
  const step = () => (slider.querySelector(".mini-card").offsetWidth + 16) * 2;
  left.addEventListener("click", () => slider.scrollBy({ left: -step(), behavior: "smooth" }));
  right.addEventListener("click", () => slider.scrollBy({ left: step(), behavior: "smooth" }));
})();


// Shared visitor location (keyless IP geolocation, Toronto fallback). Used by the globe and weather pill.
window.RK = window.RK || {};
window.RK.TORONTO = { city: "Toronto", region: "Ontario", country: "Canada", lat: 43.6532, lng: -79.3832 };
window.RK.getVisitor = function () {
  if (window.RK._visitor) return window.RK._visitor;
  window.RK._visitor = fetch("https://ipwho.is/")
    .then(r => r.json())
    .then(d => {
      if (!d || d.success === false || !d.city) throw new Error("geo failed");
      return { city: d.city, region: d.region, country: d.country, lat: +d.latitude, lng: +d.longitude, fallback: false };
    })
    .catch(() => fetch("https://get.geojs.io/v1/ip/geo.json").then(r => r.json()).then(d => {
      if (!d || !d.city) throw new Error("geo failed");
      return { city: d.city, region: d.region, country: d.country, lat: +d.latitude, lng: +d.longitude, fallback: false };
    }))
    .catch(() => ({ ...window.RK.TORONTO, fallback: true }));
  return window.RK._visitor;
};


// Interactive spinning globe (globe.gl), lazy-loaded when the section nears the viewport
(function () {
  const wrap = document.querySelector(".globe-wrap");
  const el = document.getElementById("globe");
  if (!wrap || !el) return;
  const tt = document.getElementById("toronto-time");
  const tick = () => { if (tt) tt.textContent = new Date().toLocaleTimeString("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" }) + " ET"; };
  tick(); setInterval(tick, 30000);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let globe = null;
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const hasWebGL = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); } catch (e) { return false; } };

  async function init() {
    if (!hasWebGL()) { wrap.classList.add("no-webgl"); return; }
    try { await loadScript("https://cdn.jsdelivr.net/npm/globe.gl"); } catch (e) { wrap.classList.add("no-webgl"); return; }
    const T = window.RK.TORONTO;
    const dark = () => document.documentElement.dataset.theme !== "light";
    const tex = () => dark() ? "https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg" : "https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg";
    globe = Globe()(el)
      .globeImageUrl(tex())
      .backgroundColor("rgba(0,0,0,0)")
      .showAtmosphere(true)
      .atmosphereColor("#4fd1c5")
      .atmosphereAltitude(0.18)
      .width(el.clientWidth).height(el.clientHeight)
      .pointsData([{ ...T, name: "Toronto", home: true }])
      .pointLat("lat").pointLng("lng")
      .pointColor(() => "#f6c453")
      .pointAltitude(0.06).pointRadius(0.55)
      .labelsData([{ ...T, name: "Toronto" }])
      .labelLat("lat").labelLng("lng").labelText("name")
      .labelColor(() => "#f6c453").labelSize(1.6).labelDotRadius(0.4).labelAltitude(0.07)
      .ringsData([{ ...T }])
      .ringColor(() => t => "rgba(79,209,197," + (1 - t) + ")")
      .ringMaxRadius(5).ringPropagationSpeed(2).ringRepeatPeriod(reduce ? 0 : 1200);
    const controls = globe.controls();
    controls.autoRotate = !reduce;
    controls.autoRotateSpeed = 0.6;
    controls.enableZoom = true;
    globe.pointOfView({ lat: T.lat, lng: T.lng, altitude: 2.1 }, 0);

    window.RK.getVisitor().then(v => {
      const vc = document.getElementById("visitor-city");
      const vd = document.getElementById("visitor-detail");
      if (vc) vc.textContent = v.fallback ? "Toronto (default)" : [v.city, v.country].filter(Boolean).join(", ");
      if (vd && v.fallback) vd.textContent = "Couldn't estimate your location";
      const near = Math.abs(v.lat - T.lat) < 0.3 && Math.abs(v.lng - T.lng) < 0.3;
      if (!near) {
        globe.arcsData([{ startLat: v.lat, startLng: v.lng, endLat: T.lat, endLng: T.lng }])
          .arcColor(() => ["#7c9cff", "#4fd1c5"]).arcAltitudeAutoScale(0.4).arcStroke(0.6)
          .arcDashLength(0.5).arcDashGap(0.2).arcDashAnimateTime(reduce ? 0 : 2500);
        globe.pointsData([{ ...T, name: "Toronto" }, { lat: v.lat, lng: v.lng, name: v.city }]);
        globe.pointColor(d => d.name === "Toronto" ? "#f6c453" : "#7c9cff");
      }
    });

    window.addEventListener("themechange", () => globe.globeImageUrl(tex()));
    new ResizeObserver(() => globe.width(el.clientWidth).height(el.clientHeight)).observe(el);
    const reset = document.getElementById("globe-reset");
    if (reset) reset.addEventListener("click", () => globe.pointOfView({ lat: T.lat, lng: T.lng, altitude: 2.1 }, 900));
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); init(); } }, { rootMargin: "300px" });
    io.observe(wrap);
  } else init();
})();


// Weather pill: visitor's approximate city + current weather (Open-Meteo, keyless). Toronto fallback.
(function () {
  const pill = document.getElementById("weather-pill");
  if (!pill) return;
  const icon = (code, day) => {
    if (code === 0) return day ? "\u2600\uFE0F" : "\uD83C\uDF19";
    if (code <= 2) return day ? "\u26C5" : "\u2601\uFE0F";
    if (code === 3) return "\u2601\uFE0F";
    if (code === 45 || code === 48) return "\uD83C\uDF2B\uFE0F";
    if (code >= 51 && code <= 57) return "\uD83C\uDF26\uFE0F";
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "\uD83C\uDF27\uFE0F";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "\u2744\uFE0F";
    if (code >= 95) return "\u26C8\uFE0F";
    return "\uD83C\uDF24\uFE0F";
  };
  const label = code => code === 0 ? "Clear" : code <= 3 ? "Cloudy" : (code === 45 || code === 48) ? "Fog" : (code >= 71 && code <= 77) ? "Snow" : code >= 95 ? "Thunderstorm" : code >= 51 ? "Rain" : "";
  window.RK.getVisitor().then(async v => {
    try {
      const url = "https://api.open-meteo.com/v1/forecast?latitude=" + v.lat + "&longitude=" + v.lng + "&current=temperature_2m,weather_code,is_day&timezone=auto";
      const d = await (await fetch(url)).json();
      const cur = d.current;
      document.getElementById("wp-icon").textContent = icon(cur.weather_code, cur.is_day === 1);
      document.getElementById("wp-temp").textContent = Math.round(cur.temperature_2m) + "\u00B0C";
      document.getElementById("wp-city").textContent = v.city;
      pill.title = (v.fallback ? "Toronto (default)" : v.city) + ": " + label(cur.weather_code) + ", " + Math.round(cur.temperature_2m) + "\u00B0C. Approximate location from your network.";
      window.dispatchEvent(new CustomEvent("weather", { detail: { code: cur.weather_code, temp: cur.temperature_2m } }));
    } catch (e) {
      pill.hidden = true;
    }
  });
})();


// Seasonal snowfall: subtle, toggleable, paused when tab hidden, disabled for reduced motion.
(function () {
  const canvas = document.getElementById("snow-canvas");
  const btn = document.getElementById("snow-btn");
  if (!canvas || !btn) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let flakes = [], raf = null, on = false, w = 0, h = 0;
  const resize = () => { const dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const make = () => { const n = Math.round(Math.min(90, Math.max(35, w / 18))); flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.6, s: .4 + Math.random() * 1.1, d: Math.random() * Math.PI * 2, o: .35 + Math.random() * .5 })); };
  const color = () => getComputedStyle(document.documentElement).getPropertyValue("--snow").trim() || "#fff";
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color();
    for (const f of flakes) {
      f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.4;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      if (f.x > w + 5) f.x = -5; if (f.x < -5) f.x = w + 5;
      ctx.globalAlpha = f.o; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(draw);
  };
  const start = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(draw); };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = null; };
  const set = (v, save) => {
    on = v && !reduce;
    canvas.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", String(on));
    if (on) { resize(); if (!flakes.length) make(); start(); } else { stop(); ctx.clearRect(0, 0, w, h); }
    if (save) { try { localStorage.setItem("rk-snow", on ? "1" : "0"); } catch (e) {} }
  };
  btn.addEventListener("click", () => set(!on, true));
  addEventListener("resize", () => { if (on) { resize(); make(); } });
  document.addEventListener("visibilitychange", () => { if (!on) return; document.hidden ? stop() : start(); });
  if (reduce) { btn.disabled = true; btn.title = "Snowfall disabled: reduced motion is on"; return; }
  let saved = null; try { saved = localStorage.getItem("rk-snow"); } catch (e) {}
  const month = new Date().getMonth(); // 0=Jan
  const winter = month === 11 || month <= 2;
  set(saved === null ? winter : saved === "1", false);
})();


// Scroll reveals + active nav highlighting
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = document.querySelectorAll(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    document.documentElement.classList.add("reveal-ready");
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0, rootMargin: "0px 0px -60px 0px" });
    items.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 60 + "ms"; io.observe(el); });
  }
  const links = [...document.querySelectorAll(".nav a")];
  const sections = links.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const so = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id)); } });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(s => so.observe(s));
  }
})();


// Hero orbits: pause the CSS ring animations when the hero is off-screen or the tab is hidden.
(function () {
  const vis = document.querySelector(".hero-visual");
  if (!vis) return;
  let onscreen = true;
  const update = () => vis.classList.toggle("paused", !onscreen || document.hidden);
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { onscreen = es[0].isIntersecting; update(); }).observe(vis);
  document.addEventListener("visibilitychange", update);
})();
