const HISTORY_TABLE = "da2_central_prediction_history";

const historyList = document.querySelector("#historyContainer");
const historyEmpty = document.querySelector("#historyEmpty");
const historyScope = document.querySelector("#historyScope");
const historyStatus = document.querySelector("#historyStatus");
const predictionHistoryStatus = document.querySelector("#predictionHistoryStatus");
const clearHistory = document.querySelector("#clearHistory");
let historyClient;
let historyRequest = 0;

function setHistoryStatus(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function showPredictionHistoryStatus(message) {
  setHistoryStatus(predictionHistoryStatus, message);
}

function renderHistory(records, loaded = true) {
  const items = records.map((record) => {
    const item = document.createElement("li");
    const date = new Date(record.created_at).toLocaleString("vi-VN");
    item.textContent = date + " · " + record.predicted_label + " · Mã lớp " + record.predicted_class;
    return item;
  });
  historyList.replaceChildren(...items);
  historyEmpty.hidden = !loaded || items.length > 0;
  clearHistory.disabled = items.length === 0;
}

async function loadHistory() {
  const request = ++historyRequest;
  try {
    const { data, error } = await historyClient.from(HISTORY_TABLE)
      .select("created_at, predicted_class, predicted_label")
      .eq("user_id", account.sub)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100);
    if (error) throw error;
    if (request !== historyRequest) return;
    renderHistory(data);
    setHistoryStatus(historyStatus, "");
  } catch {
    if (request !== historyRequest) return;
    setHistoryStatus(historyStatus, "Không tải được lịch sử Supabase. Kiểm tra kết nối và cấu hình bảng.");
  }
}

async function recordPrediction(result) {
  if (!historyClient) {
    showPredictionHistoryStatus("Đã dự đoán. Chưa có kết nối đến lịch sử tài khoản.");
    return;
  }
  try {
    const { error } = await historyClient.from(HISTORY_TABLE).insert({
      user_id: account.sub,
      predicted_class: result.predicted_class,
      predicted_label: result.predicted_label
    });
    if (error) throw error;
    showPredictionHistoryStatus("Đã lưu lượt dự đoán.");
  } catch {
    showPredictionHistoryStatus("Đã nhận kết quả dự đoán. Không xác nhận được việc lưu.");
  }
  await loadHistory();
}

clearHistory.addEventListener("click", async () => {
  if (!window.confirm("Xóa toàn bộ lịch sử dự đoán đã lưu của tài khoản này?")) return;

  clearHistory.disabled = true;
  ++historyRequest;
  setHistoryStatus(historyStatus, "Đang xóa lịch sử…");
  try {
    const { error } = await historyClient.from(HISTORY_TABLE).delete().eq("user_id", account.sub);
    if (error) throw error;
    showPredictionHistoryStatus("");
    await loadHistory();
  } catch {
    setHistoryStatus(historyStatus, "Không xác nhận được việc xóa lịch sử. Hãy tải lại trang để kiểm tra.");
    clearHistory.disabled = false;
  }
});

async function initHistory() {
  historyScope.textContent = (account.email || account.sub) + " · 100 lượt gần nhất";
  try {
    if (!loginConfig.historyKey) throw new Error();
    historyClient = window.supabase.createClient(new URL(loginConfig.issuer).origin, loginConfig.historyKey, {
      accessToken
    });
  } catch {
    setHistoryStatus(historyStatus, "Chưa cấu hình được kết nối lịch sử tài khoản.");
    return;
  }
  await loadHistory();
}
