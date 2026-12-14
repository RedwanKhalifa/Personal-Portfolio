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

