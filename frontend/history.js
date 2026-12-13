const HISTORY_KEY = "da2.predictionHistory";
const HISTORY_LIMIT = 100;

const historyList = document.querySelector("#historyContainer");
const historyEmpty = document.querySelector("#historyEmpty");
const historyStatus = document.querySelector("#historyStatus");
const predictionHistoryStatus = document.querySelector("#predictionHistoryStatus");
const clearHistory = document.querySelector("#clearHistory");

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
  const items = records.map((record) => {
    const item = document.createElement("li");
    const date = new Date(record.created_at).toLocaleString("vi-VN");
    item.textContent = date + " · " + record.predicted_label + " · Mã lớp " + record.predicted_class;
    return item;
  });
  historyList.replaceChildren(...items);
  historyEmpty.hidden = items.length > 0;
  clearHistory.disabled = items.length === 0;
  setHistoryStatus(historyStatus, "");
}

function loadHistory() {
  try {
    renderHistory(readHistory());
  } catch {
    historyList.replaceChildren();
    historyEmpty.hidden = true;
    clearHistory.disabled = true;
    setHistoryStatus(historyStatus, "Không đọc được lịch sử trên trình duyệt này.");
  }
}

function recordPredictions(predictions) {
  try {
    const created_at = new Date().toISOString();
    const recent = predictions.slice(0, HISTORY_LIMIT).map((result) => ({
      created_at,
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
