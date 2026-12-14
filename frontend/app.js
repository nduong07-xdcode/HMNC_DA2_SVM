const snowfall = document.querySelector("#snowfall");

const sections = document.querySelectorAll(".tab-content");
const menuItems = document.querySelectorAll(".menu-item");
const viewButtons = document.querySelectorAll("[data-view]");
const percentFormat = new Intl.NumberFormat("vi-VN", {style: "percent", maximumFractionDigits: 2});

function formatConfidence(probability) {
  if (probability > .9999) return "≥ " + percentFormat.format(.9999);
  if (probability < .0001) return "< " + percentFormat.format(.0001);
  return percentFormat.format(probability);
}

function csvConfidence(probability) {
  return Number.isFinite(probability) ? probability * 100 : "";
}

function downloadCsv(filename, headers, rows) {
  const quote = (value) => '"' + String(value ?? "").replaceAll('"', '""') + '"';
  const csv = [headers, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff", csv, "\r\n"], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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

const welcomeDialog = document.querySelector("#welcomeDialog");
welcomeDialog.addEventListener("click", (event) => {
  if (event.target === welcomeDialog) welcomeDialog.close();
});
welcomeDialog.addEventListener("close", () => openSection("tab-intro"));
welcomeDialog.showModal();
