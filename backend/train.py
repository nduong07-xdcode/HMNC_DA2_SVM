import json
from pathlib import Path

import joblib
from sklearn.datasets import load_breast_cancer
from sklearn.metrics import accuracy_score, confusion_matrix, roc_auc_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC


# 1. Nạp dữ liệu và kiểm tra nhãn
data = load_breast_cancer(as_frame=True)
X = data.data
y = data.target

print("Số mẫu và số đặc trưng:", X.shape)
print("Tên nhãn theo thứ tự 0, 1:", data.target_names.tolist())
print("Số mẫu theo nhãn:", y.value_counts().sort_index().to_dict())


# 2. Chia 80% để huấn luyện và 20% để kiểm tra
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, stratify=y, random_state=42
)


# 3. Gộp chuẩn hóa và SVM vào một pipeline
pipeline = Pipeline([
    ("scaler", StandardScaler()),
    ("svc", SVC(kernel="rbf", class_weight="balanced")),
])

search = GridSearchCV(
    estimator=pipeline,
    param_grid={
        "svc__C": [0.1, 1, 10, 100],
        "svc__gamma": ["scale", 0.001, 0.01, 0.1],
    },
    scoring="recall_macro",
    cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=42),
)

search.fit(X_train, y_train)
model = search.best_estimator_


# 4. Đánh giá mô hình trên tập kiểm tra
predictions = model.predict(X_test)
matrix = confusion_matrix(y_test, predictions, labels=[0, 1])
tp, fn, fp, tn = matrix.ravel()

# Đổi dấu điểm SVM để điểm cao tương ứng với lớp ác tính (nhãn 0).
malignant_score = -model.decision_function(X_test)

print("\nTham số tốt nhất:", search.best_params_)
print(f"Macro recall qua 5 fold: {search.best_score_:.2%}")
print(f"Accuracy: {accuracy_score(y_test, predictions):.2%}")
print(f"Sensitivity (recall ác tính): {tp / (tp + fn):.2%}")
print(f"Specificity (recall lành tính): {tn / (tn + fp):.2%}")
print(f"ROC-AUC: {roc_auc_score(y_test == 0, malignant_score):.4f}")
print("Ma trận nhầm lẫn theo thứ tự [ác tính, lành tính]:")
print(matrix)


# 5. Lưu mô hình và thông tin mà API sẽ cần
models_dir = Path(__file__).resolve().parent / "models"
models_dir.mkdir(exist_ok=True)

joblib.dump(model, models_dir / "breast_cancer_svm.joblib")

metadata = {
    "feature_names": X.columns.tolist(),
    "class_mapping": {"0": "Ác tính", "1": "Lành tính"},
    "best_params": search.best_params_,
}

(models_dir / "metadata.json").write_text(
    json.dumps(metadata, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

print("\nĐã lưu mô hình và metadata tại:", models_dir)