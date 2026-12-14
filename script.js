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

