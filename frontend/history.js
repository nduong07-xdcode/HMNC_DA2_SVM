const HISTORY_KEY = "da2.predictionHistory";
const HISTORY_LIMIT = 100;

const historyList = document.querySelector("#historyContainer");
const historyGroup = document.querySelector("#historyGroup");
const historyTotal = document.querySelector("#historyTotal");
const historyEmpty = document.querySelector("#historyEmpty");
const historyNoMatch = document.querySelector("#historyNoMatch");
const historyStatus = document.querySelector("#historyStatus");
const predictionHistoryStatus = document.querySelector("#predictionHistoryStatus");
const clearHistory = document.querySelector("#clearHistory");
const historyFilters = document.querySelector("#historyFilters");
const historyToolbar = document.querySelector("#historyToolbar");
const historyCheckAll = document.querySelector("#historyCheckAll");
const historyUncheck = document.querySelector("#historyUncheck");
const historySelected = document.querySelector("#historySelected");
const downloadHistoryCsv = document.querySelector("#downloadHistoryCsv");
const historyDate = new Intl.DateTimeFormat("vi-VN", {dateStyle: "full"});
const historyTime = new Intl.DateTimeFormat("vi-VN", {timeStyle: "medium"});
const historySources = {manual: "Biểu mẫu", random: "Ngẫu nhiên", csv: "CSV"};
const selectedHistory = new Set();
const visibleHistory = new Map();
let historyRecords = [];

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

function historyDayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function updateHistorySelection() {
  let selectedVisible = 0;
  for (const record of visibleHistory.keys()) {
    if (selectedHistory.has(record)) selectedVisible++;
  }
  const outsideFilter = selectedHistory.size - selectedVisible;
  historyCheckAll.checked = visibleHistory.size > 0 && selectedVisible === visibleHistory.size;
  historyCheckAll.indeterminate = selectedVisible > 0 && selectedVisible < visibleHistory.size;
  historyCheckAll.disabled = visibleHistory.size === 0;
  historyUncheck.disabled = selectedHistory.size === 0;
  downloadHistoryCsv.disabled = selectedHistory.size === 0;
  historySelected.textContent = `Đã chọn ${selectedHistory.size}` +
    (outsideFilter ? ` · ${outsideFilter} ngoài bộ lọc` : "");
}

function renderHistory() {
  const {date: dateFilter, kernel, source, predictedClass} = historyFilters.elements;
  const groups = new Map();
  visibleHistory.clear();
  for (const record of historyRecords) {
    if (kernel.value && kernel.value !== (record.kernel || "unknown")) continue;
    if (source.value && source.value !== (record.source || "unknown")) continue;
    if (predictedClass.value !== "" && predictedClass.value !== String(record.predicted_class)) continue;
    const date = new Date(record.created_at);
    const validDate = Number.isFinite(date.getTime());
    if (dateFilter.value && (!validDate || dateFilter.value !== historyDayKey(date))) continue;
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
    for (const [index, [record, time]] of entries.entries()) {
      const row = body.insertRow();
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedHistory.has(record);
      checkbox.setAttribute("aria-label", `Chọn lượt ${index + 1} lúc ${time}, ${record.predicted_label}`);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selectedHistory.add(record);
        else selectedHistory.delete(record);
        updateHistorySelection();
      });
      visibleHistory.set(record, checkbox);
      row.insertCell().append(checkbox);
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
  const count = historyRecords.length;
  historyTotal.textContent = `Hiển thị ${visibleHistory.size}/${count} lượt`;
  historyEmpty.hidden = count > 0;
  historyNoMatch.hidden = count === 0 || visibleHistory.size > 0;
  historyFilters.hidden = count === 0;
  historyToolbar.hidden = count === 0;
  clearHistory.disabled = count === 0;
  updateHistorySelection();
}

function setHistoryRecords(records) {
  historyRecords = records;
  selectedHistory.clear();
  setHistoryStatus(historyStatus, "");
  renderHistory();
}

async function loadHistory() {
  try {
    const store = await window.accountHistory;
    setHistoryRecords(store ? (await store.list()).map(row => row.payload) : readHistory());
  } catch {
    setHistoryRecords([]);
    historyEmpty.hidden = true;
    setHistoryStatus(historyStatus, "Không đọc được lịch sử.");
  }
}

async function recordPredictions(predictions, kernel, source) {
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
    const store = await window.accountHistory;
    if (store) {
      await store.append(recent.reverse());
      await loadHistory();
      showPredictionHistoryStatus("Đã lưu dự đoán vào tài khoản.");
      return;
    }
    const records = [...recent, ...readHistory()].slice(0, HISTORY_LIMIT);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
    setHistoryRecords(records);
    showPredictionHistoryStatus("Đã cập nhật lịch sử dự đoán trên trình duyệt.");
  } catch {
    showPredictionHistoryStatus("Đã nhận kết quả dự đoán. Không lưu được lịch sử.");
  }
}

clearHistory.addEventListener("click", async () => {
  if (!window.confirm("Xóa toàn bộ lịch sử dự đoán DA2?")) return;
  try {
    const store = await window.accountHistory;
    if (store) await store.clear();
    else localStorage.removeItem(HISTORY_KEY);
    setHistoryRecords([]);
    showPredictionHistoryStatus("");
  } catch {
    setHistoryStatus(historyStatus, "Không xóa được lịch sử.");
  }
});

historyFilters.addEventListener("change", renderHistory);
historyFilters.addEventListener("submit", (event) => event.preventDefault());
historyFilters.addEventListener("reset", (event) => {
  event.preventDefault();
  for (const field of historyFilters.querySelectorAll("input, select")) field.value = "";
  renderHistory();
});

historyCheckAll.addEventListener("change", () => {
  const checked = historyCheckAll.checked;
  for (const [record, checkbox] of visibleHistory) {
    checkbox.checked = checked;
    if (checked) selectedHistory.add(record);
    else selectedHistory.delete(record);
  }
  updateHistorySelection();
});

historyUncheck.addEventListener("click", () => {
  selectedHistory.clear();
  for (const checkbox of visibleHistory.values()) checkbox.checked = false;
  updateHistorySelection();
});

downloadHistoryCsv.addEventListener("click", () => {
  const rows = historyRecords.filter((record) => selectedHistory.has(record)).map((record) => [
    record.created_at, record.kernel, historySources[record.source],
    record.predicted_label, csvConfidence(record.confidence),
  ]);
  if (!rows.length) return;
  downloadCsv("da2-lich-su-da-chon.csv", [
    "Thời điểm (UTC)", "Kernel", "Nguồn dữ liệu", "Nhãn dự đoán", "Độ tin cậy (%)",
  ], rows);
});

window.addEventListener("storage", (event) => {
  if (event.key === HISTORY_KEY || event.key === null) loadHistory();
});

loadHistory();
