import json
from pathlib import Path

import joblib
from sklearn.calibration import CalibratedClassifierCV
from sklearn.datasets import load_breast_cancer
from sklearn.metrics import accuracy_score, confusion_matrix, roc_auc_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC


def main():
    data = load_breast_cancer(as_frame=True)
    x_train, x_test, y_train, y_test = train_test_split(
        data.data, data.target, test_size=0.20, stratify=data.target, random_state=42
    )
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    costs = [0.1, 1, 10, 100]
    kernels = {
        "rbf": ("RBF", {"svc__C": costs, "svc__gamma": ["scale", 0.001, 0.01, 0.1]}),
        "linear": ("Linear", {"svc__C": costs}),
        "poly": ("Polynomial", {"svc__C": costs, "svc__degree": [2, 3], "svc__coef0": [0, 1]}),
    }
    models = {}
    kernel_metadata = {}
    for kernel, (label, parameters) in kernels.items():
        pipeline = Pipeline([
            ("scaler", StandardScaler()),
            ("svc", SVC(kernel=kernel, class_weight="balanced")),
        ])
        search = GridSearchCV(pipeline, parameters, scoring="recall_macro", cv=folds)
        search.fit(x_train, y_train)
        estimator = search.best_estimator_
        calibrator = CalibratedClassifierCV(estimator, method="sigmoid", cv=folds, ensemble=False)
        calibrator.fit(x_train, y_train)
        models[kernel] = {"estimator": estimator, "calibrator": calibrator}
        predictions = estimator.predict(x_test)
        matrix = confusion_matrix(y_test, predictions, labels=[0, 1])
        tp, fn, fp, tn = matrix.ravel()
        malignant_score = -estimator.decision_function(x_test)
        evaluation = {
            "accuracy": float(accuracy_score(y_test, predictions)),
            "sensitivity": float(tp / (tp + fn)),
            "specificity": float(tn / (tn + fp)),
            "roc_auc": float(roc_auc_score(y_test == 0, malignant_score)),
            "confusion_matrix": matrix.tolist(),
        }
        kernel_metadata[kernel] = {
            "label": label, "best_params": search.best_params_, "evaluation": evaluation,
        }
        print(f"\n{label}: {search.best_params_}")
        print(f"Macro recall qua 5 fold: {search.best_score_:.2%}")
        print(f"Accuracy: {evaluation['accuracy']:.2%}")
        print(f"Sensitivity: {evaluation['sensitivity']:.2%}")
        print(f"Specificity: {evaluation['specificity']:.2%}")
        print(f"ROC-AUC: {evaluation['roc_auc']:.4f}")
        print(matrix)

    models_dir = Path(__file__).resolve().parent / "models"
    models_dir.mkdir(exist_ok=True)
    joblib.dump(models, models_dir / "breast_cancer_svm.joblib", compress=3)
    metadata = {
        "feature_names": data.data.columns.tolist(),
        "class_mapping": {"0": "Ác tính", "1": "Lành tính"},
        "best_params": kernel_metadata["rbf"]["best_params"],
        "default_kernel": "rbf",
        "test_samples": len(y_test),
        "kernels": kernel_metadata,
    }
    (models_dir / "metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()
