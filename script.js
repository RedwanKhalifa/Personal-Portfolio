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
    const HOME_VIEW = { lat: T.lat, lng: T.lng, altitude: 2.35 };
    globe = Globe()(el)
      .globeImageUrl(tex())
      .backgroundColor("#000000")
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
    globe.pointOfView(HOME_VIEW, 0);
    const mountSky = (attempt) => {
      try {
        if (addSolarSystem(globe, reduce) === false && attempt < 80) setTimeout(() => mountSky(attempt + 1), 50);
      } catch (e) { /* Globe stays interactive if the solar-system layer cannot be built. */ }
    };
    mountSky(0);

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
    if (reset) reset.addEventListener("click", () => globe.pointOfView({ lat: T.lat, lng: T.lng, altitude: 2.35 }, 900));
  }

  function harvestThree(globe) {
    const found = {};
    globe.scene().traverse(o => {
      if (o.isMesh) {
        found.Mesh = found.Mesh || o.constructor;
        if (o.geometry && o.geometry.type === "SphereGeometry") found.SphereGeometry = found.SphereGeometry || o.geometry.constructor;
        if (o.geometry && o.geometry.type === "CircleGeometry") found.CircleGeometry = found.CircleGeometry || o.geometry.constructor;
        const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        mats.forEach(m => {
          if (m.type === "MeshLambertMaterial") found.MeshLambertMaterial = found.MeshLambertMaterial || m.constructor;
          if (m.type === "MeshBasicMaterial") found.MeshBasicMaterial = found.MeshBasicMaterial || m.constructor;
          if (m.type === "MeshPhongMaterial") found.MeshPhongMaterial = found.MeshPhongMaterial || m.constructor;
          if (m.map && m.map.isTexture) found.Texture = found.Texture || m.map.constructor;
        });
      }
      if (o.isGroup && !found.Group) {
        try {
          const probe = new o.constructor();
          if (probe && probe.isGroup && typeof probe.add === "function" && probe.children && probe.children.length === 0) found.Group = o.constructor;
        } catch (e) {}
      }
    });
    return found;
  }

  function addSolarSystem(globe, reduce) {
    const T3 = harvestThree(globe);
    if (!T3.Mesh || !T3.SphereGeometry || !T3.Group || !T3.MeshBasicMaterial || !T3.Texture) return false;
    const scene = globe.scene();
    if (scene.getObjectByName("solar-system")) return true;
    const camera = globe.camera();
    const controls = globe.controls();
    camera.far = 20000;
    camera.fov = 52;
    camera.updateProjectionMatrix();
    controls.minDistance = 160;
    controls.maxDistance = 2800;

    const root = new T3.Group();
    root.name = "solar-system";
    scene.add(root);

    const makeTexture = (canvas) => {
      const texture = new T3.Texture(canvas);
      texture.needsUpdate = true;
      texture.flipY = true;
      texture.minFilter = 1006;
      texture.magFilter = 1006;
      return texture;
    };
    const paint = (w, h, draw) => {
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      draw(canvas.getContext("2d"), w, h);
      return makeTexture(canvas);
    };
    const rnd = (n) => {
      const x = Math.sin(n * 127.1) * 43758.5453;
      return x - Math.floor(x);
    };

    const planetMaps = {
      Moon: paint(256, 128, (g, w, h) => {
        g.fillStyle = "#c5c8d0"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          const x = rnd(i + 1) * w, y = rnd(i + 8) * h, r = 2 + rnd(i + 3) * 9;
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
          g.fillStyle = rnd(i + 5) > 0.5 ? "rgba(120,124,132,.55)" : "rgba(232,234,238,.45)";
          g.fill();
        }
      }),
      Mercury: paint(256, 128, (g, w, h) => {
        g.fillStyle = "#9a958c"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 140; i++) {
          const x = rnd(i + 11) * w, y = rnd(i + 19) * h, r = 1.5 + rnd(i + 4) * 8;
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
          g.fillStyle = rnd(i + 2) > 0.45 ? "rgba(70,68,64,.5)" : "rgba(190,186,176,.4)";
          g.fill();
          g.strokeStyle = "rgba(50,48,46,.35)"; g.stroke();
        }
      }),
      Venus: paint(256, 128, (g, w, h) => {
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, "#f3e2b0"); grd.addColorStop(0.5, "#e8c98a"); grd.addColorStop(1, "#f6e7bc");
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 18; i++) {
          g.beginPath();
          const y = 8 + i * 7;
          g.moveTo(0, y);
          for (let x = 0; x <= w; x += 16) g.quadraticCurveTo(x + 8, y + Math.sin(x * 0.08 + i) * 5, x + 16, y);
          g.strokeStyle = i % 2 ? "rgba(255,244,210,.45)" : "rgba(196,150,78,.28)";
          g.lineWidth = 4; g.stroke();
        }
      }),
      Mars: paint(256, 128, (g, w, h) => {
        g.fillStyle = "#c4502c"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) {
          g.beginPath();
          g.ellipse(rnd(i + 21) * w, 28 + rnd(i + 7) * 72, 10 + rnd(i) * 22, 6 + rnd(i + 2) * 12, rnd(i + 3), 0, Math.PI * 2);
          g.fillStyle = rnd(i + 9) > 0.5 ? "rgba(120,42,24,.45)" : "rgba(214,112,64,.35)";
          g.fill();
        }
        g.fillStyle = "rgba(236,232,226,.85)";
        g.fillRect(0, 0, w, 10); g.fillRect(0, h - 9, w, 9);
      }),
      Jupiter: paint(512, 256, (g, w, h) => {
        const bands = ["#d8b48a", "#c49262", "#edd7b0", "#b9844f", "#e6c89a", "#a56b3c", "#f0dcc0", "#c9a06a", "#8f5a32", "#e2c49a"];
        bands.forEach((color, i) => { g.fillStyle = color; g.fillRect(0, i * (h / bands.length), w, h / bands.length + 1); });
        for (let i = 0; i < 16; i++) {
          g.beginPath();
          const y = 12 + i * 15;
          g.moveTo(0, y);
          for (let x = 0; x <= w; x += 20) g.quadraticCurveTo(x + 10, y + Math.sin(x * 0.04 + i) * 4, x + 20, y);
          g.strokeStyle = "rgba(90,50,24,.18)"; g.lineWidth = 3; g.stroke();
        }
        g.beginPath(); g.ellipse(w * 0.68, h * 0.62, 28, 16, 0, 0, Math.PI * 2);
        g.fillStyle = "#c4533a"; g.fill();
        g.beginPath(); g.ellipse(w * 0.68, h * 0.62, 16, 9, 0, 0, Math.PI * 2);
        g.fillStyle = "#e07858"; g.fill();
      }),
      Saturn: paint(256, 128, (g, w, h) => {
        const bands = ["#f0e2b8", "#e2cc96", "#f6ebc8", "#d7bc82", "#efe0b0", "#cbb27a"];
        bands.forEach((color, i) => { g.fillStyle = color; g.fillRect(0, i * (h / bands.length), w, h / bands.length + 1); });
      }),
      Uranus: paint(256, 128, (g, w, h) => {
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, "#b7f0ee"); grd.addColorStop(0.5, "#7fd4d2"); grd.addColorStop(1, "#9ee4e2");
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(210,250,248,.25)"; g.fillRect(0, h * 0.42, w, 10);
      }),
      Neptune: paint(256, 128, (g, w, h) => {
        const grd = g.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, "#3d6fe0"); grd.addColorStop(0.5, "#2a4fbf"); grd.addColorStop(1, "#4a78e8");
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(120,170,255,.28)"; g.fillRect(0, h * 0.35, w, 8); g.fillRect(0, h * 0.62, w, 6);
        g.beginPath(); g.ellipse(w * 0.38, h * 0.55, 18, 10, 0, 0, Math.PI * 2);
        g.fillStyle = "rgba(18,36,96,.55)"; g.fill();
      }),
      Sun: paint(256, 128, (g, w, h) => {
        g.fillStyle = "#ffd15a"; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 80; i++) {
          g.beginPath(); g.arc(rnd(i + 31) * w, rnd(i + 17) * h, 3 + rnd(i) * 8, 0, Math.PI * 2);
          g.fillStyle = rnd(i + 6) > 0.5 ? "rgba(255,236,160,.35)" : "rgba(232,140,40,.22)";
          g.fill();
        }
      })
    };

    const milkyWay = paint(2048, 1024, (g, w, h) => {
      const img = g.createImageData(w, h);
      const data = img.data;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w, v = y / h;
          const towardCenter = Math.exp(-Math.pow((u - 0.5) * 2.6, 2));
          const bandWidth = 0.022 + towardCenter * 0.055;
          const dist = Math.abs(v - 0.5);
          const falloff = Math.exp(-Math.pow(dist / bandWidth, 2));
          const laneCenter = 0.5 + Math.sin(u * Math.PI * 6) * 0.01;
          const lane = Math.exp(-Math.pow((v - laneCenter) / 0.012, 2));
          const rift = Math.exp(-Math.pow((v - 0.5 + 0.018) / 0.016, 2)) * towardCenter;
          const noise = 0.72 + 0.28 * Math.sin(u * 70 + v * 40) * Math.sin(u * 23 - v * 55);
          let bright = falloff * (0.028 + towardCenter * 0.09) * noise;
          bright *= 1 - Math.min(0.88, lane * 0.82 + rift * 0.6);
          const i = (y * w + x) * 4;
          data[i] = Math.round(bright * 200);
          data[i + 1] = Math.round(bright * 184);
          data[i + 2] = Math.round(bright * 145);
          data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      for (let i = 0; i < 1100; i++) {
        const u = rnd(i + 40);
        const towardCenter = Math.exp(-Math.pow((u - 0.5) * 2.4, 2));
        const along = (rnd(i + 41) - 0.5) * (0.04 + towardCenter * 0.09);
        g.beginPath();
        g.arc(u * w, (0.5 + along) * h, rnd(i) > 0.94 ? 1.6 : 0.8, 0, Math.PI * 2);
        g.fillStyle = "rgba(255,255,255," + (0.22 + rnd(i + 42) * 0.45) + ")";
        g.fill();
      }
    });

    const sky = new T3.Mesh(
      new T3.SphereGeometry(5200, 48, 32),
      new T3.MeshBasicMaterial({ map: milkyWay, side: 1 })
    );
    sky.rotation.z = 1.15;
    sky.rotation.y = 0.8;
    sky.rotation.x = 0.42;
    root.add(sky);

    const addStar = (x, y, z, size, color) => {
      const star = new T3.Mesh(new T3.SphereGeometry(size, 6, 6), new T3.MeshBasicMaterial({ color }));
      star.position.set(x, y, z);
      root.add(star);
    };
    for (let i = 0; i < 180; i++) {
      const r = 3900 + Math.random() * 900;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      addStar(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi), 0.55 + Math.random() * 0.7, 0xffffff);
    }
    const galactic = new T3.Group();
    galactic.rotation.z = 1.15;
    galactic.rotation.y = 0.8;
    galactic.rotation.x = 0.42;
    root.add(galactic);
    for (let i = 0; i < 280; i++) {
      const lon = Math.random() * Math.PI * 2;
      const towardCenter = Math.exp(-Math.pow(Math.atan2(Math.sin(lon - Math.PI), Math.cos(lon - Math.PI)) * 0.7, 2));
      const lat = (Math.random() - 0.5) * (0.08 + towardCenter * 0.16);
      const r = 4000 + Math.random() * 800;
      const star = new T3.Mesh(new T3.SphereGeometry(0.45 + Math.random() * 0.7, 5, 5), new T3.MeshBasicMaterial({ color: towardCenter > 0.55 ? 0xfff1d2 : 0xffffff }));
      star.position.set(Math.cos(lon) * Math.cos(lat) * r, Math.sin(lat) * r, Math.sin(lon) * Math.cos(lat) * r);
      galactic.add(star);
    }

    const bodies = [
      { name: "Moon", radius: 14, orbit: 158, speed: 0.42, tilt: 0.22, phase: 0.9 },
      { name: "Mercury", radius: 8, orbit: 230, speed: 0.2, tilt: 0.12, phase: 2.2 },
      { name: "Venus", radius: 13, orbit: 285, speed: 0.15, tilt: 0.08, phase: 3.6 },
      { name: "Mars", radius: 11, orbit: 345, speed: 0.12, tilt: 0.11, phase: 5.0 },
      { name: "Jupiter", radius: 34, orbit: 470, speed: 0.07, tilt: 0.05, phase: 1.4 },
      { name: "Saturn", radius: 28, orbit: 590, speed: 0.05, tilt: 0.09, phase: 4.3, rings: true },
      { name: "Uranus", radius: 17, orbit: 710, speed: 0.035, tilt: 0.14, phase: 0.35 },
      { name: "Neptune", radius: 16, orbit: 820, speed: 0.028, tilt: 0.1, phase: 3.1 },
      { name: "Sun", radius: 62, orbit: 1100, speed: 0.012, tilt: 0.04, phase: 2.0, sun: true }
    ];

    const movers = [];
    bodies.forEach(b => {
      const group = new T3.Group();
      const material = new T3.MeshBasicMaterial({ map: planetMaps[b.name] });
      const mesh = new T3.Mesh(new T3.SphereGeometry(b.radius, 36, 24), material);
      group.add(mesh);
      if (b.rings && T3.CircleGeometry) {
        const ringMap = paint(256, 256, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          const cx = w / 2, cy = h / 2;
          for (let r = 58; r < 124; r++) {
            const t = (r - 58) / 66;
            const gap = (r > 78 && r < 86) || (r > 108 && r < 112);
            const alpha = gap ? 0.08 : 0.35 + 0.4 * Math.sin(t * Math.PI);
            g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
            g.strokeStyle = "rgba(226,206,150," + alpha + ")";
            g.lineWidth = 1.4; g.stroke();
          }
        });
        const ring = new T3.Mesh(
          new T3.CircleGeometry(b.radius * 2.25, 64),
          new T3.MeshBasicMaterial({ map: ringMap, side: 2, transparent: true, depthWrite: false })
        );
        ring.rotation.x = Math.PI / 2.35;
        group.add(ring);
      }
      if (b.sun) {
        const glow = new T3.Mesh(
          new T3.SphereGeometry(b.radius * 1.28, 20, 16),
          new T3.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.22 })
        );
        group.add(glow);
      }
      root.add(group);
      movers.push({ group, mesh, orbit: b.orbit, speed: b.speed, tilt: b.tilt, phase: b.phase, spin: b.sun ? 0.04 : 0.22 });
    });

    const place = (m, t) => {
      const a = m.phase + t * m.speed;
      m.group.position.set(Math.cos(a) * m.orbit, Math.sin(a) * m.orbit * Math.sin(m.tilt), Math.sin(a) * m.orbit * Math.cos(m.tilt));
      m.mesh.rotation.y = t * m.spin;
    };
    movers.forEach(m => place(m, 0));

    if (reduce) return true;
    let last = performance.now();
    let elapsed = 0;
    const tick = now => {
      if (!document.hidden) {
        const dt = Math.min(0.05, (now - last) / 1000);
        elapsed += dt;
        movers.forEach(m => place(m, elapsed));
      }
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return true;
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


// Hero space scene: twinkling stars, shooting stars and drifting asteroids, plus a distant black hole and tumbling PCB debris.
// Canvas 2D only; paused off-screen or when the tab is hidden; static scene for reduced motion.
(function () {
  const cv = document.getElementById("space-canvas");
  if (!cv || !cv.getContext) return;
  const vis = cv.closest(".hero-visual");
  const ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const light = () => document.documentElement.dataset.theme === "light";
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0, onscreen = true;
  let stars = [], rocks = [], shots = [], nextShot = rnd(1.5, 4);

  // PCB debris: tiny circuit-board fragments drawn from inline SVG, tumbling slowly; some fall into the black hole.
  const pcbSvgs = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 28"><path d="M2 3h30l6 6v16H2z" fill="#0f6e4f" stroke="#0a4d38"/><path d="M6 8h10v6h8M6 20h14l4-4h8M30 10v6" stroke="#d4a72c" stroke-width="1.2" fill="none"/><rect x="18" y="5" width="9" height="8" rx="1" fill="#111827"/><g fill="#d4a72c"><circle cx="6" cy="8" r="1.6"/><circle cx="6" cy="20" r="1.6"/><circle cx="30" cy="16" r="1.6"/><rect x="33" y="20" width="3" height="3"/></g></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M3 3h26v18l-8 8H3z" fill="#0f766e" stroke="#0b5a54"/><path d="M8 7v9h10M8 25h8l5-5V9M24 7h2" stroke="#e5c15a" stroke-width="1.1" fill="none"/><rect x="11" y="11" width="9" height="9" rx="1" fill="#0b1220"/><g stroke="#cbd5e1" stroke-width=".8"><path d="M13 10v-1.5M16 10v-1.5M19 10v-1.5M13 21v1.5M16 21v1.5M19 21v1.5"/></g><g fill="#e5c15a"><circle cx="8" cy="7" r="1.5"/><circle cx="8" cy="25" r="1.5"/><circle cx="24" cy="7" r="1.5"/></g></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 20"><path d="M2 2h32v10l-6 6H2z" fill="#14532d" stroke="#0c3a20"/><path d="M5 6h12l3 3h10M5 14h18" stroke="#d4a72c" stroke-width="1.1" fill="none"/><rect x="22" y="4" width="6" height="4" fill="#111827"/><rect x="8" y="9" width="4" height="3" fill="#a16207"/><g fill="#d4a72c"><circle cx="5" cy="6" r="1.4"/><circle cx="5" cy="14" r="1.4"/><circle cx="30" cy="9" r="1.4"/></g></svg>'
  ].map(s => { const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); return im; });
  let bits = [], bh = null, bhImg = null;
  function mkBit(init) {
    const pull = Math.random() < 0.45;
    const b = { img: pcbSvgs[(Math.random() * pcbSvgs.length) | 0], s: rnd(16, 28), a: rnd(0, 6.28), va: rnd(-0.6, 0.6), f: rnd(0, 6.28), vf: rnd(0.4, 1.1), pull, o: 1 };
    if (pull) {
      const ang = rnd(0, 6.28), d = rnd(0.35, 0.6) * Math.max(W, H);
      b.x = bh.x + Math.cos(ang) * d; b.y = bh.y + Math.sin(ang) * d;
      const sp = rnd(7, 12); b.vx = -Math.sin(ang) * sp; b.vy = Math.cos(ang) * sp;
    } else {
      const dir = Math.random() < 0.5 ? 1 : -1;
      b.x = init ? rnd(0, W) : (dir > 0 ? -30 : W + 30); b.y = rnd(H * 0.2, H * 0.95);
      b.vx = dir * rnd(5, 11); b.vy = rnd(-2, 2);
    }
    return b;
  }
  function renderBH() {
    const R = bh.r, S = Math.ceil(R * 9), c = document.createElement("canvas");
    c.width = c.height = Math.ceil(S * dpr); const g = c.getContext("2d"); g.scale(dpr, dpr); const m = S / 2;
    let gr = g.createRadialGradient(m, m, R * 0.8, m, m, S / 2);
    gr.addColorStop(0, "rgba(251,191,36,.35)"); gr.addColorStop(0.35, "rgba(168,85,247,.16)"); gr.addColorStop(1, "rgba(168,85,247,0)");
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.save(); g.translate(m, m); g.rotate(-0.35); g.scale(1, 0.32);
    gr = g.createRadialGradient(0, 0, R * 1.05, 0, 0, R * 3.6);
    gr.addColorStop(0, "rgba(255,237,180,.95)"); gr.addColorStop(0.25, "rgba(251,146,60,.75)"); gr.addColorStop(0.6, "rgba(190,24,93,.3)"); gr.addColorStop(1, "rgba(190,24,93,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 3.6, 0, 6.283); g.arc(0, 0, R * 1.05, 0, 6.283, true); g.fill(); g.restore();
    g.beginPath(); g.arc(m, m, R * 1.12, 0, 6.283); g.strokeStyle = "rgba(255,226,160,.85)"; g.lineWidth = 1.2; g.stroke();
    g.beginPath(); g.arc(m, m, R, 0, 6.283); g.fillStyle = "#000"; g.fill();
    bhImg = { c, S };
  }
  function seedExtras() {
    const narrow = window.innerWidth < 700;
    bh = { x: W * (narrow ? 0.17 : 0.77), y: H * (narrow ? 0.2 : 0.25), r: Math.max(7, Math.min(W, H) * 0.028) };
    renderBH();
    bits = Array.from({ length: W < 520 ? 5 : 8 }, () => mkBit(true));
  }
  function drawBH() {
    if (!bhImg) return;
    ctx.globalAlpha = 0.85; ctx.drawImage(bhImg.c, bh.x - bhImg.S / 2, bh.y - bhImg.S / 2, bhImg.S, bhImg.S); ctx.globalAlpha = 1;
    // a hot spot travelling round the disk
    const ang = t * 0.9, ex = Math.cos(ang) * bh.r * 2.1, ey = Math.sin(ang) * bh.r * 2.1 * 0.32, cr = Math.cos(-0.35), sr = Math.sin(-0.35);
    const hx = bh.x + ex * cr - ey * sr, hy = bh.y + ex * sr + ey * cr;
    const gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, bh.r * 0.9);
    gr.addColorStop(0, "rgba(255,240,200,.55)"); gr.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(hx, hy, bh.r * 0.9, 0, 6.283); ctx.fill();
  }
  function drawBits(dt) {
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i];
      let scale = 1;
      if (b.pull) {
        const dx = bh.x - b.x, dy = bh.y - b.y, d = Math.hypot(dx, dy) || 1, acc = 70000 / (d * d + 400);
        b.vx += dx / d * acc * dt; b.vy += dy / d * acc * dt; b.vx *= 1 - 0.06 * dt; b.vy *= 1 - 0.06 * dt;
        b.va *= 1 + 0.4 * dt; if (Math.abs(b.va) > 6) b.va = Math.sign(b.va) * 6;
        scale = Math.min(1, d / (bh.r * 5)); b.o = Math.min(1, (d - bh.r) / (bh.r * 3));
        if (d < bh.r * 1.1) { bits[i] = mkBit(false); continue; }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.f += b.vf * dt;
      if (b.x < -60 || b.x > W + 60 || b.y < -60 || b.y > H + 60) { bits[i] = mkBit(false); continue; }
      if (!b.img.complete || b.o <= 0) continue;
      const w = b.s * scale, h = w * (b.img.naturalHeight / b.img.naturalWidth || 0.7);
      ctx.save(); ctx.globalAlpha = Math.max(0, b.o) * 0.9; ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(b.f)), 1);
      ctx.drawImage(b.img, -w / 2, -h / 2, w, h); ctx.restore();
    }
  }
  pcbSvgs.forEach(im => im.addEventListener("load", () => { if (!raf) draw(0); }));

  function mkRock(init) {
    const r = rnd(3, 7.5), k = 7 + ((Math.random() * 4) | 0), pts = [];
    for (let i = 0; i < k; i++) { const a = i / k * 6.283; const m = r * rnd(0.7, 1.15); pts.push([Math.cos(a) * m, Math.sin(a) * m]); }
    const dir = Math.random() < 0.5 ? 1 : -1;
    return { x: init ? rnd(0, W) : (dir > 0 ? -20 : W + 20), y: rnd(H * 0.1, H * 0.9), vx: dir * rnd(4, 9), vy: rnd(-1.5, 1.5), a: rnd(0, 6.28), va: rnd(-0.4, 0.4), r, pts };
  }
  function seed() {
    const n = Math.round(Math.min(150, (W * H) / 2400));
    stars = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.4, 1.35), p: rnd(0, 6.28), s: rnd(0.6, 2.2) }));
    rocks = Array.from({ length: W < 520 ? 2 : 3 }, () => mkRock(true));
    shots = [];
    seedExtras();
  }
  function size() {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }
  function draw(dt) {
    const L = light();
    ctx.clearRect(0, 0, W, H);
    // deep-space wash so the scene reads as space in both themes
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) / 2);
    if (L) { g.addColorStop(0, "rgba(13,20,42,.92)"); g.addColorStop(0.55, "rgba(17,26,56,.75)"); g.addColorStop(1, "rgba(17,26,56,0)"); }
    else { g.addColorStop(0, "rgba(40,30,90,.35)"); g.addColorStop(0.6, "rgba(10,40,60,.18)"); g.addColorStop(1, "rgba(7,11,20,0)"); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      const a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
      ctx.globalAlpha = a; ctx.fillStyle = s.r > 1.1 ? "#dbe7ff" : "#ffffff";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawBH();
    for (let i = 0; i < rocks.length; i++) {
      const k = rocks[i];
      k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt;
      if (k.x < -30 || k.x > W + 30) { rocks[i] = mkRock(false); continue; }
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.a);
      ctx.beginPath(); k.pts.forEach((p, j) => j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      const rg = ctx.createLinearGradient(-k.r, -k.r, k.r, k.r); rg.addColorStop(0, "#a8a29e"); rg.addColorStop(1, "#44403c");
      ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 0.6; ctx.stroke(); ctx.restore();
    }
    drawBits(dt);
    if (dt > 0) {
      nextShot -= dt;
      if (nextShot <= 0) { nextShot = rnd(3, 7); const ang = rnd(2.4, 2.9); shots.push({ x: rnd(W * 0.35, W), y: rnd(0, H * 0.45), vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520 * -1 * -1, life: 0, max: rnd(0.6, 0.9) }); }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.life > s.max) { shots.splice(i, 1); continue; }
        const fade = 1 - s.life / s.max, len = 0.13, tx = s.x - s.vx * len, ty = s.y - s.vy * len;
        const lg = ctx.createLinearGradient(s.x, s.y, tx, ty); lg.addColorStop(0, "rgba(255,255,255," + fade + ")"); lg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = lg; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }
  }
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts; t += dt;
    draw(dt); raf = requestAnimationFrame(frame);
  }
  function update() {
    const run = !reduce && onscreen && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  size(); draw(0);
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (!raf) draw(0); }, 150); });
  window.addEventListener("themechange", () => { if (!raf) draw(0); });
  if (reduce) return;
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { onscreen = es[0].isIntersecting; update(); }).observe(vis);
  document.addEventListener("visibilitychange", update);
  update();
})();


// Back to top: always scroll to the very top (the #top header is sticky, so the plain anchor stopped short).
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll('a[href="#top"]').forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }));
})();
