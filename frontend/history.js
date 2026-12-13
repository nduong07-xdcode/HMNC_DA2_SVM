const HISTORY_KEY = "da2.predictionHistory";
const HISTORY_LIMIT = 100;

const historyList = document.querySelector("#historyContainer");
const historyGroup = document.querySelector("#historyGroup");
const historyTotal = document.querySelector("#historyTotal");
const historyEmpty = document.querySelector("#historyEmpty");
const historyStatus = document.querySelector("#historyStatus");
const predictionHistoryStatus = document.querySelector("#predictionHistoryStatus");
const clearHistory = document.querySelector("#clearHistory");
const historyDate = new Intl.DateTimeFormat("vi-VN", {dateStyle: "full"});
const historyTime = new Intl.DateTimeFormat("vi-VN", {timeStyle: "medium"});
const historySources = {manual: "Biểu mẫu", random: "Ngẫu nhiên", csv: "CSV"};

function setHistoryStatus(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function showPredictionHistoryStatus(message) {
  setHistoryStatus(predictionHistoryStatus, message);
}

function readHistory() {
  const records = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
  if (!Array.isArray(records)) throw new Error("Invalid prediction history");
  return records;
}

function renderHistory(records) {
  const groups = new Map();
  for (const record of records) {
    const date = new Date(record.created_at);
    const validDate = Number.isFinite(date.getTime());
    const day = validDate ? historyDate.format(date) : "Ngày không xác định";
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push([record, validDate ? historyTime.format(date) : "—"]);
  }

  const tables = document.createDocumentFragment();
  for (const [day, entries] of groups) {
    const group = historyGroup.content.cloneNode(true);
    group.querySelector("caption").textContent = day + " · " + entries.length + " lượt";
    group.querySelector(".table-wrap").setAttribute("aria-label", "Dự đoán ngày " + day);
    const body = group.querySelector("tbody");
    for (const [record, time] of entries) {
      const row = body.insertRow();
      row.insertCell().textContent = time;
      row.insertCell().textContent = record.kernel || "—";
      row.insertCell().textContent = historySources[record.source] || "—";
      const label = document.createElement("span");
      label.className = "history-label";
      label.dataset.predictedClass = record.predicted_class;
      label.textContent = record.predicted_label;
      row.insertCell().append(label);
      row.insertCell().textContent = Number.isFinite(record.confidence)
        ? formatConfidence(record.confidence) : "—";
    }
    tables.append(group);
  }
  historyList.replaceChildren(tables);
  historyTotal.textContent = records.length + " lượt đã lưu";
  historyTotal.hidden = records.length === 0;
  historyEmpty.hidden = records.length > 0;
  clearHistory.disabled = records.length === 0;
  setHistoryStatus(historyStatus, "");
}

function loadHistory() {
  try {
    renderHistory(readHistory());
  } catch {
    historyList.replaceChildren();
    historyTotal.hidden = true;
    historyEmpty.hidden = true;
    clearHistory.disabled = true;
    setHistoryStatus(historyStatus, "Không đọc được lịch sử trên trình duyệt này.");
  }
}

function recordPredictions(predictions, kernel, source) {
  try {
    const created_at = new Date().toISOString();
    const recent = predictions.slice(0, HISTORY_LIMIT).map((result) => ({
      created_at,
      kernel,
      source,
      confidence: result.confidence,
      predicted_class: result.predicted_class,
      predicted_label: result.predicted_label
    }));
    const records = [...recent, ...readHistory()].slice(0, HISTORY_LIMIT);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
    renderHistory(records);
    showPredictionHistoryStatus("Đã cập nhật lịch sử dự đoán trên trình duyệt.");
  } catch {
    showPredictionHistoryStatus("Đã nhận kết quả dự đoán. Không lưu được vào trình duyệt.");
  }
}

clearHistory.addEventListener("click", () => {
  if (!window.confirm("Xóa toàn bộ lịch sử dự đoán trên trình duyệt này?")) return;

  try {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory([]);
    showPredictionHistoryStatus("");
  } catch {
    setHistoryStatus(historyStatus, "Không xóa được lịch sử trên trình duyệt này.");
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === HISTORY_KEY || event.key === null) loadHistory();
});

loadHistory();
