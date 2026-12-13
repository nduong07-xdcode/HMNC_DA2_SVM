// Hai hàng mẫu công khai từ Breast Cancer Wisconsin (Diagnostic).
const samples = {
  "0": {
    "mean radius": 19.55,
    "mean texture": 28.77,
    "mean perimeter": 133.6,
    "mean area": 1207.0,
    "mean smoothness": 0.0926,
    "mean compactness": 0.2063,
    "mean concavity": 0.1784,
    "mean concave points": 0.1144,
    "mean symmetry": 0.1893,
    "mean fractal dimension": 0.06232,
    "radius error": 0.8426,
    "texture error": 1.199,
    "perimeter error": 7.158,
    "area error": 106.4,
    "smoothness error": 0.006356,
    "compactness error": 0.04765,
    "concavity error": 0.03863,
    "concave points error": 0.01519,
    "symmetry error": 0.01936,
    "fractal dimension error": 0.005252,
    "worst radius": 25.05,
    "worst texture": 36.27,
    "worst perimeter": 178.6,
    "worst area": 1926.0,
    "worst smoothness": 0.1281,
    "worst compactness": 0.5329,
    "worst concavity": 0.4251,
    "worst concave points": 0.1941,
    "worst symmetry": 0.2818,
    "worst fractal dimension": 0.1005
  },
  "1": {
    "mean radius": 11.13,
    "mean texture": 16.62,
    "mean perimeter": 70.47,
    "mean area": 381.1,
    "mean smoothness": 0.08151,
    "mean compactness": 0.03834,
    "mean concavity": 0.01369,
    "mean concave points": 0.0137,
    "mean symmetry": 0.1511,
    "mean fractal dimension": 0.06148,
    "radius error": 0.1415,
    "texture error": 0.9671,
    "perimeter error": 0.968,
    "area error": 9.704,
    "smoothness error": 0.005883,
    "compactness error": 0.006263,
    "concavity error": 0.009398,
    "concave points error": 0.006189,
    "symmetry error": 0.02009,
    "fractal dimension error": 0.002377,
    "worst radius": 11.68,
    "worst texture": 20.29,
    "worst perimeter": 74.35,
    "worst area": 421.1,
    "worst smoothness": 0.103,
    "worst compactness": 0.06219,
    "worst concavity": 0.0458,
    "worst concave points": 0.04044,
    "worst symmetry": 0.2383,
    "worst fractal dimension": 0.07083
  }
};

const form = document.querySelector("#predictForm");
const controls = document.querySelector("#formControls");
const submit = document.querySelector("#submitBtn");
const statusMessage = document.querySelector("#status");
const errorMessage = document.querySelector("#error");
const resultName = document.querySelector("#resultName");
const classId = document.querySelector("#classId");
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

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = !message;
}

function resetResult() {
  showError("");
  showPredictionHistoryStatus("");
  resultName.textContent = "Chưa có kết quả";
  classId.textContent = "Chọn mẫu hoặc hoàn tất biểu mẫu để dự đoán.";
}

function addField(name) {
  const group = name.startsWith("mean ") ? "#meanFields"
    : name.startsWith("worst ") ? "#worstFields" : "#errorFields";
  const label = document.createElement("label");
  label.className = "form-group";
  label.textContent = name;

  const input = document.createElement("input");
  input.name = name;
  input.type = "number";
  input.min = "0";
  input.step = "any";
  input.required = true;
  label.append(input);
  document.querySelector(group).append(label);
}

async function start() {
  const response = await fetch(API_BASE_URL + "/metadata");
  if (!response.ok) throw new Error();
  const { feature_names: names } = await response.json();
  for (const name of names) addField(name);

  form.addEventListener("invalid", (event) => {
    event.target.closest("details").open = true;
  }, true);
  form.addEventListener("reset", resetResult);
  form.addEventListener("input", resetResult);

  for (const button of form.querySelectorAll("[data-sample]")) {
    button.addEventListener("click", () => {
      for (const name of names) {
        form.elements.namedItem(name).value = samples[button.dataset.sample][name];
      }
      resetResult();
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    resetResult();
    const features = Object.fromEntries(names.map((name) => [
      name, form.elements.namedItem(name).valueAsNumber
    ]));
    controls.disabled = true;
    statusMessage.hidden = false;
    statusMessage.textContent = "Đang gửi dữ liệu đến mô hình…";

    try {
      const response = await fetch(API_BASE_URL + "/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features })
      });

      if (!response.ok) {
        showError(response.status === 422
          ? "API báo dữ liệu không hợp lệ. Hãy kiểm tra các giá trị đã nhập."
          : "API trả về lỗi HTTP " + response.status + ".");
        return;
      }

      const result = await response.json();
      resultName.textContent = result.predicted_label;
      classId.textContent = "Mã lớp " + result.predicted_class;
      recordPrediction(result);
    } catch {
      showError("Không kết nối được API. Hãy kiểm tra kết nối backend.");
      return;
    } finally {
      statusMessage.hidden = true;
      controls.disabled = false;
      submit.focus();
    }
  });

  statusMessage.hidden = true;
  controls.disabled = false;
}

start().catch(() => {
  statusMessage.hidden = true;
  showError("Không tải được danh sách đặc trưng. Hãy kiểm tra kết nối API rồi tải lại trang.");
});
