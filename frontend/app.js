const sidebar = document.querySelector("#sidebar");
const sidebarToggle = document.querySelector("#sidebarToggle");
const themeButton = document.querySelector("#toggleTheme");
const snowfall = document.querySelector("#snowfall");
const snowButton = document.querySelector("#toggleSnow");

const sections = document.querySelectorAll(".tab-content");
const menuItems = document.querySelectorAll(".menu-item");
const viewButtons = document.querySelectorAll("[data-view]");

function openSection(id) {
  for (const section of sections) section.hidden = section.id !== id;
  for (const item of menuItems) {
    const active = item.dataset.open === id;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  const heading = document.getElementById(id).querySelector("h2");
  heading.tabIndex = -1;
  heading.focus();
}

for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => openSection(button.dataset.open));
}

for (const button of viewButtons) {
  button.addEventListener("click", () => {
    for (const item of viewButtons) {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
      document.getElementById(item.dataset.view).hidden = !active;
    }
  });
}

sidebarToggle.addEventListener("click", () => {
  sidebar.hidden = !sidebar.hidden;
  sidebarToggle.setAttribute("aria-expanded", String(!sidebar.hidden));
});

themeButton.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeButton.setAttribute("aria-pressed", String(dark));
});

const flakes = Array.from({ length: 28 }, (_, index) => {
  const flake = document.createElement("span");
  const duration = 19 + (index * 7) % 16;
  flake.className = "snowflake";
  flake.textContent = index % 4 === 0 ? "❄" : "·";
  flake.style.setProperty("--start", `${(index * 37 + 3) % 100}%`);
  flake.style.setProperty("--size", `${12 + (index * 5) % 11}px`);
  flake.style.setProperty("--duration", `${duration}s`);
  flake.style.setProperty("--delay", `-${(index * 13 + 7) % duration}s`);
  flake.style.setProperty("--drift", `${(index * 17) % 81 - 40}px`);
  return flake;
});
snowfall.append(...flakes);

snowButton.addEventListener("click", () => {
  snowfall.hidden = !snowfall.hidden;
  snowButton.setAttribute("aria-pressed", String(!snowfall.hidden));
});

document.querySelector("#resetPage").addEventListener("click", () => location.reload());
