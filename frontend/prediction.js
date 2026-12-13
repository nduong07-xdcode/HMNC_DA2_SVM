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
const statusMessage = document.querySelector("#status");
const errorMessage = document.querySelector("#error");
const resultName = document.querySelector("#resultName");
const classId = document.querySelector("#classId");
const confidence = document.querySelector("#predictionConfidence");
const kernelSelect = document.querySelector("#predictionKernel");
const randomForm = document.querySelector("#randomForm");
const randomCount = document.querySelector("#randomCount");
const csvForm = document.querySelector("#csvForm");
const csvFile = document.querySelector("#csvFile");
const csvTemplate = document.querySelector("#csvTemplate");
const predictionControls = [
  document.querySelector("#formControls"),
  document.querySelector("#randomControls"),
  document.querySelector("#csvControls"),
  kernelSelect,
];
const batchDialog = document.querySelector("#batchDialog");
const showBatch = document.querySelector("#showBatch");
const clock = document.querySelector("#predictionClock");
const clockFormat = new Intl.DateTimeFormat("vi-VN", {dateStyle: "short", timeStyle: "medium"});
const timeFormat = new Intl.NumberFormat("vi-VN", {maximumFractionDigits: 3});

function setTime(element, date) {
  element.dateTime = date.toISOString();
  element.textContent = clockFormat.format(date);
}

setTime(clock, new Date());
setInterval(() => setTime(clock, new Date()), 1000);
showBatch.addEventListener("click", () => batchDialog.showModal());

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = !message;
}

function resetResult() {
  showError("");
  showPredictionHistoryStatus("");
  resultName.textContent = "Chưa có kết quả";
  classId.textContent = "Chọn mẫu hoặc hoàn tất biểu mẫu để dự đoán.";
  confidence.hidden = true;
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

function setPredictionDisabled(disabled) {
  for (const control of predictionControls) control.disabled = disabled;
}

async function requestPrediction(path, message, getPayload) {
  showError("");
  showPredictionHistoryStatus("");
  setPredictionDisabled(true);
  statusMessage.hidden = false;
  statusMessage.textContent = message;

  try {
    const options = getPayload ? {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({kernel: kernelSelect.value, ...await getPayload()}),
    } : undefined;
    const response = await fetch(API_BASE_URL + path, options);
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      showError(typeof result?.detail === "string" ? result.detail
        : response.status === 422 ? "Dữ liệu không hợp lệ. Hãy kiểm tra các giá trị đã nhập."
        : "API chưa xử lý được yêu cầu. Hãy thử lại.");
      return null;
    }
    return result;
  } catch {
    showError("Không đọc được dữ liệu hoặc không kết nối được API. Hãy thử lại.");
    return null;
  } finally {
    statusMessage.hidden = true;
    setPredictionDisabled(false);
  }
}

function formatDuration(milliseconds) {
  return milliseconds >= 1000 ? timeFormat.format(milliseconds / 1000) + " giây"
    : timeFormat.format(milliseconds) + " ms";
}

function showTiming(milliseconds, count) {
  document.querySelector("#predictionDuration").textContent = formatDuration(milliseconds);
  document.querySelector("#predictionCount").textContent = count + " mẫu";
  setTime(document.querySelector("#predictionCompleted"), new Date());
  document.querySelector("#predictionTiming").hidden = false;
}

function showBatchResults(batch, kernelLabel, fromCsv) {
  const {results} = batch;
  const labeled = results.filter((row) => row.actual_class !== undefined);
  const correct = labeled.filter((row) => row.actual_class === row.predicted_class).length;
  document.querySelector("#batchTitle").textContent = fromCsv ? "Kết quả từ CSV" : "Kết quả mẫu ngẫu nhiên";
  document.querySelector("#batchSummary").textContent = `${kernelLabel} · ${results.length} mẫu · ${formatDuration(batch.duration_ms)}`;
  document.querySelector("#batchRowHeading").textContent = fromCsv ? "Dòng CSV" : "Mẫu";
  for (const column of batchDialog.querySelectorAll("[data-comparison]")) column.hidden = labeled.length === 0;

  const comparison = document.querySelector("#batchComparison");
  comparison.hidden = labeled.length === 0;
  comparison.textContent = labeled.length
    ? `Khớp ${correct}/${labeled.length} dòng có nhãn (${percentFormat.format(correct / labeled.length)}).`
    : "";

  const rows = results.map((result, index) => {
    const row = document.createElement("tr");
    const values = [result.source_row ?? index + 1, result.predicted_label, formatConfidence(result.confidence)];
    if (labeled.length) {
      const match = result.actual_class === result.predicted_class;
      values.push(result.actual_label ?? "—", result.actual_label ? (match ? "Khớp" : "Khác") : "—");
    }
    for (const value of values) row.insertCell().textContent = value;
    return row;
  });
  document.querySelector("#batchRows").replaceChildren(...rows);
  document.querySelector("#downloadBatchCsv").onclick = () => downloadCsv(
    fromCsv ? "da2-ket-qua-csv.csv" : "da2-ket-qua-ngau-nhien.csv",
    [fromCsv ? "Dòng CSV" : "Mẫu", "Kernel", "Nhãn dự đoán", "Độ tin cậy (%)", "Nhãn thực tế"],
    results.map((result, index) => [
      result.source_row ?? index + 1, kernelLabel, result.predicted_label,
      csvConfidence(result.confidence), result.actual_label,
    ]),
  );
  showBatch.hidden = false;
  batchDialog.showModal();
  document.querySelector(".batch-table").scrollTop = 0;
}

async function start() {
  const response = await fetch(API_BASE_URL + "/metadata");
  if (!response.ok) throw new Error();
  const metadata = await response.json();
  renderEvaluation(metadata);
  const names = metadata.feature_names;
  for (const name of names) addField(name);
  for (const [kernel, config] of Object.entries(metadata.kernels)) {
    kernelSelect.add(new Option(config.label, kernel));
  }
  kernelSelect.value = metadata.default_kernel;
  randomCount.max = metadata.max_random_rows;
  document.querySelector("#randomLimit").textContent = `(1–${metadata.max_random_rows})`;
  document.querySelector("#csvHelp").append(` Tối đa ${metadata.max_csv_rows} dòng dữ liệu và 1 MB.`);
  const csvExample = [
    [...names, "target"].join(","),
    ...Object.entries(samples).map(([label, features]) => [...names.map((name) => features[name]), label].join(",")),
  ].join("\r\n");
  csvTemplate.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csvExample);
  csvTemplate.hidden = false;

  function fillFields(features) {
    for (const name of names) form.elements.namedItem(name).value = features[name];
    resetResult();
  }

  form.addEventListener("invalid", (event) => {
    event.target.closest("details").open = true;
  }, true);
  form.addEventListener("reset", resetResult);
  form.addEventListener("input", resetResult);

  for (const button of form.querySelectorAll("[data-sample]")) {
    button.addEventListener("click", () => fillFields(samples[button.dataset.sample]));
  }
  document.querySelector("#fillRandom").addEventListener("click", async () => {
    const result = await requestPrediction("/sample", "Đang lấy mẫu ngẫu nhiên…");
    if (result) fillFields(result.features);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    resetResult();
    const features = Object.fromEntries(names.map((name) => [name, form.elements.namedItem(name).valueAsNumber]));
    const result = await requestPrediction("/predict", "Đang dự đoán…", () => ({features}));
    if (!result) return;
    resultName.textContent = result.predicted_label;
    const kernelLabel = metadata.kernels[result.kernel].label;
    classId.textContent = `Mã lớp ${result.predicted_class} · ${kernelLabel}`;
    confidence.textContent = "Độ tin cậy: " + formatConfidence(result.confidence);
    confidence.hidden = false;
    showTiming(result.duration_ms, 1);
    renderPredictionCharts([result], kernelLabel);
    recordPredictions([result], kernelLabel, "manual");
  });

  async function runBatch(path, getPayload, source) {
    const result = await requestPrediction(path, "Đang dự đoán theo lô…", getPayload);
    if (!result) return;
    showTiming(result.duration_ms, result.results.length);
    const kernelLabel = metadata.kernels[result.kernel].label;
    renderPredictionCharts(result.results, kernelLabel);
    recordPredictions(result.results, kernelLabel, source);
    showBatchResults(result, kernelLabel, source === "csv");
  }

  randomForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await runBatch("/predict/random", () => ({count: randomCount.valueAsNumber}), "random");
  });

  csvForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const file = csvFile.files[0];
    if (!file) return;
    if (file.size > metadata.max_csv_chars) {
      showError("Tệp CSV vượt quá giới hạn 1 MB.");
      return;
    }
    await runBatch("/predict/csv", async () => ({csv: await file.text()}), "csv");
  });

  statusMessage.hidden = true;
  setPredictionDisabled(false);
}

start().catch(() => {
  showEvaluationUnavailable();
  statusMessage.hidden = true;
  showError("Không tải được cấu hình mô hình. Hãy kiểm tra kết nối API rồi tải lại trang.");
});
