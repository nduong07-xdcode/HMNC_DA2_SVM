const classBars = document.querySelectorAll("[data-class-count]");
const confidenceBars = document.querySelectorAll(".confidence-bins li");
const confidenceThresholds = [.5, .7, .9];
const evaluationStatus = document.querySelector("#evaluationStatus");
const evaluationTable = document.querySelector("#evaluationTable");
const evaluationRows = document.querySelector("#evaluationRows");
const matrixTemplate = document.querySelector("#matrixTable");
const matrixGrid = document.querySelector("#matrixGrid");
const rocFormat = new Intl.NumberFormat("vi-VN", {minimumFractionDigits: 4, maximumFractionDigits: 4});

function updateBar(element, count, total) {
  element.querySelector("strong").textContent = String(count);
  element.querySelector("i").style.setProperty("--share", `${count / total * 100}%`);
}

function renderPredictionCharts(results, kernelLabel) {
  const classCounts = [0, 0];
  const confidenceCounts = [0, 0, 0, 0];
  for (const result of results) {
    classCounts[result.predicted_class] += 1;
    const bucket = confidenceThresholds.findIndex((threshold) => result.confidence < threshold);
    confidenceCounts[bucket < 0 ? confidenceThresholds.length : bucket] += 1;
  }

  for (const bar of classBars) {
    updateBar(bar, classCounts[bar.dataset.classCount], results.length);
  }
  for (const [index, bar] of confidenceBars.entries()) {
    updateBar(bar, confidenceCounts[index], results.length);
  }

  document.querySelector("#chartsSummary").textContent = `${kernelLabel} · ${results.length} mẫu`;
  document.querySelector("#chartGrid").hidden = false;
}

function renderEvaluation(metadata) {
  const kernels = Object.values(metadata.kernels);
  if (!metadata.test_samples || kernels.some((kernel) => !kernel.evaluation)) {
    showEvaluationUnavailable();
    return;
  }

  for (const {label, evaluation} of kernels) {
    const row = evaluationRows.insertRow();
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = label;
    row.append(heading);
    const metrics = [
      percentFormat.format(evaluation.accuracy),
      percentFormat.format(evaluation.sensitivity),
      percentFormat.format(evaluation.specificity),
      rocFormat.format(evaluation.roc_auc),
    ];
    for (const value of metrics) row.insertCell().textContent = value;

    const matrix = matrixTemplate.content.cloneNode(true);
    matrix.querySelector("caption").textContent = label;
    matrix.querySelectorAll("td").forEach((cell, index) => {
      cell.textContent = evaluation.confusion_matrix[Math.floor(index / 2)][index % 2];
    });
    matrixGrid.append(matrix);
  }

  evaluationStatus.textContent = `So sánh ba kernel trên cùng ${metadata.test_samples} mẫu kiểm tra. Sensitivity đo tỷ lệ nhận diện mẫu ác tính, Specificity đo tỷ lệ nhận diện mẫu lành tính.`;
  evaluationTable.hidden = false;
  document.querySelector("#matrixSection").hidden = false;
}

function showEvaluationUnavailable() {
  if (evaluationTable.hidden) {
    evaluationStatus.textContent = "Chưa tải được kết quả đánh giá. Hãy kiểm tra kết nối rồi tải lại trang.";
  }
}
