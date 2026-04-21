"""
train_model.py
==============
AI-Based Study Planner — Upgraded ML Training Pipeline
-------------------------------------------------------
Trains a classification model to predict student final_grade (a/b/c/d/e/f).
Compares multiple classifiers, selects the best by weighted F1-score,
and saves all model artifacts for use by the Flask prediction service.

WHY THIS IS BETTER THAN THE OLD TRIVIAL MODEL
----------------------------------------------
Old model (app.py):
  - Took the subject with the least study hours → called it "weak_subject"
  - Encoded that as a number and fed it into a model with total_hours
  - The model essentially learned to predict focus_subject = weak_subject
  - This is circular reasoning, not machine learning

New model (this file):
  - Learns from 15 real student features: demographics, study habits,
    attendance, subject scores, and learning environment
  - Predicts final_grade (a/b/c/d/e/f) — a genuinely complex classification
    problem where the relationship is non-linear and multi-factorial
  - Uses a proper ColumnTransformer pipeline so preprocessing is
    reproducible, deployment-safe, and handles unseen categories
  - Evaluates 4 classifiers with cross-validation; selects the best
  - Focus subject recommendation is separated into a clean rule-based
    engine — transparent, debuggable, and not baked into the model

FOLDER STRUCTURE (recommended for Flask project)
-------------------------------------------------
Backend/
├── ml/
│   ├── train_model.py          ← this file
│   ├── model_loader.py
│   ├── prediction_service.py
│   └── __init__.py
├── ml_models/                  ← auto-created by this script
│   ├── best_model_pipeline.pkl
│   ├── preprocessor.pkl
│   ├── label_encoder.pkl
│   └── feature_config.pkl
├── Data/
│   └── student_performance.csv
└── services/
    └── app.py
"""

import os
import sys
import warnings
import joblib
import pandas as pd
import numpy as np

from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import LabelEncoder, StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
)

warnings.filterwarnings("ignore")


# ═══════════════════════════════════════════════════════════════════════
# CONFIGURATION
# Adjust paths and column lists here if your CSV differs slightly.
# The code will auto-skip any configured column not found in the CSV.
# ═══════════════════════════════════════════════════════════════════════
CONFIG = {
    # Path to your training CSV — update this to match your project layout
    "dataset_path": os.path.join(
        os.path.dirname(__file__), "..", "Data", "student_performance.csv"
    ),

    # Directory where trained model artifacts will be saved
    "model_output_dir": os.path.join(
        os.path.dirname(__file__), "..", "ml_models"
    ),

    # Target column: the label we want to predict
    "target_column": "final_grade",

    # Columns to drop before training (non-informative identifiers)
    "drop_columns": ["student_id"],

    # Test set proportion
    "test_size": 0.2,

    # Reproducibility seed
    "random_state": 42,

    # ── Numeric feature columns ────────────────────────────────────────
    # These will be imputed (median) and scaled (StandardScaler).
    # Any column listed here that is absent from the CSV is skipped safely.
    "numeric_columns": [
        "age",
        "study_hours",
        "attendance_percentage",
        "math_score",
        "science_score",
        "english_score",
    ],

    # ── Categorical feature columns ────────────────────────────────────
    # These will be imputed (mode) and one-hot encoded.
    # travel_time is categorical here because the CSV stores it as
    # strings like "<15 min", "15-30 min", ">60 min".
    "categorical_columns": [
        "gender",
        "school_type",
        "parent_education",
        "internet_access",
        "travel_time",
        "extra_activities",
        "study_method",
    ],

    # ── Minimum columns that must exist for training to proceed ────────
    "required_columns": [
        "study_hours",
        "attendance_percentage",
        "math_score",
        "science_score",
        "english_score",
        "final_grade",
    ],
}


# ═══════════════════════════════════════════════════════════════════════
# STEP 1 — LOAD DATASET
# ═══════════════════════════════════════════════════════════════════════
def load_dataset(path: str) -> pd.DataFrame:
    """
    Load the student performance CSV into a pandas DataFrame.

    Parameters
    ----------
    path : str
        Absolute or relative path to the CSV file.

    Returns
    -------
    pd.DataFrame
        Loaded dataset.

    Raises
    ------
    FileNotFoundError
        If the CSV file does not exist at the given path.
    """
    if not os.path.exists(path):
        raise FileNotFoundError(
            f"\n[✗] Dataset not found at: '{path}'\n"
            "    Please place your CSV at that location, or update\n"
            "    CONFIG['dataset_path'] in train_model.py.\n"
        )

    df = pd.read_csv(path)
    print(f"[✓] Dataset loaded  : {df.shape[0]:,} rows × {df.shape[1]} columns")
    print(f"    File            : {os.path.abspath(path)}")
    return df


# ═══════════════════════════════════════════════════════════════════════
# STEP 2 — VALIDATE REQUIRED COLUMNS
# ═══════════════════════════════════════════════════════════════════════
def validate_columns(df: pd.DataFrame, required: list) -> None:
    """
    Ensure all required columns are present in the dataframe.

    Parameters
    ----------
    df       : pd.DataFrame — the loaded dataset
    required : list[str]   — column names that must be present

    Raises
    ------
    ValueError
        If one or more required columns are missing.
    """
    missing = [col for col in required if col not in df.columns]
    if missing:
        raise ValueError(
            f"\n[✗] Missing required columns: {missing}\n"
            f"    Available columns: {list(df.columns)}\n"
            "    Update CONFIG['required_columns'] or fix your CSV.\n"
        )
    print(f"[✓] Required columns: all {len(required)} present")


# ═══════════════════════════════════════════════════════════════════════
# STEP 3 — CLEAN AND PREPARE THE DATAFRAME
# ═══════════════════════════════════════════════════════════════════════
def clean_dataframe(df: pd.DataFrame, config: dict) -> pd.DataFrame:
    """
    Drop non-informative columns (e.g. student_id) and strip
    whitespace from string columns so encoding is consistent.

    Parameters
    ----------
    df     : pd.DataFrame
    config : dict — CONFIG dict from this file

    Returns
    -------
    pd.DataFrame — cleaned copy
    """
    df = df.copy()

    # Drop non-informative columns if they exist
    cols_to_drop = [c for c in config.get("drop_columns", []) if c in df.columns]
    if cols_to_drop:
        df.drop(columns=cols_to_drop, inplace=True)
        print(f"[✓] Dropped columns : {cols_to_drop}")

    # Strip leading/trailing whitespace from all string columns
    # This prevents duplicate categories like "Male " vs "Male"
    str_cols = df.select_dtypes(include="object").columns
    for col in str_cols:
        df[col] = df[col].astype(str).str.strip().str.lower()

    return df


# ═══════════════════════════════════════════════════════════════════════
# STEP 4 — REPORT MISSING VALUES
# ═══════════════════════════════════════════════════════════════════════
def report_missing(df: pd.DataFrame) -> None:
    """
    Print a summary of missing values per column.
    Missing values are handled by the sklearn pipeline imputers,
    so no rows are dropped here.
    """
    missing = df.isnull().sum()
    missing = missing[missing > 0]
    if missing.empty:
        print("[✓] Missing values  : none detected")
    else:
        print("[!] Missing values detected (handled by pipeline imputers):")
        for col, count in missing.items():
            pct = count / len(df) * 100
            print(f"    {col:<30} {count:>5} missing ({pct:.1f}%)")


# ═══════════════════════════════════════════════════════════════════════
# STEP 5 — DETECT AVAILABLE FEATURE COLUMNS
# ═══════════════════════════════════════════════════════════════════════
def detect_feature_columns(df: pd.DataFrame, config: dict) -> tuple:
    """
    Filter the configured column lists to only those actually present
    in the dataframe. This makes the pipeline resilient to datasets
    that have slightly different column sets.

    Returns
    -------
    tuple : (numeric_cols: list, categorical_cols: list)
    """
    target = config["target_column"]
    available = set(df.columns) - {target}

    numeric_cols = [c for c in config["numeric_columns"] if c in available]
    categorical_cols = [c for c in config["categorical_columns"] if c in available]

    # Warn about configured columns that are absent in this CSV
    missing_num = [c for c in config["numeric_columns"] if c not in available]
    missing_cat = [c for c in config["categorical_columns"] if c not in available]

    if missing_num:
        print(f"[!] Numeric cols not in CSV (skipped): {missing_num}")
    if missing_cat:
        print(f"[!] Categorical cols not in CSV (skipped): {missing_cat}")

    print(f"[✓] Numeric features    ({len(numeric_cols)}): {numeric_cols}")
    print(f"[✓] Categorical features({len(categorical_cols)}): {categorical_cols}")

    if not numeric_cols and not categorical_cols:
        raise ValueError(
            "[✗] No usable feature columns found. "
            "Check CONFIG['numeric_columns'] and CONFIG['categorical_columns']."
        )

    return numeric_cols, categorical_cols


# ═══════════════════════════════════════════════════════════════════════
# STEP 6 — ENCODE TARGET LABEL
# ═══════════════════════════════════════════════════════════════════════
def encode_target(series: pd.Series) -> tuple:
    """
    Encode the final_grade column (e.g. a/b/c/d/e/f) into integers
    using a LabelEncoder. The encoder is saved so predictions can be
    decoded back to grade strings at inference time.

    Parameters
    ----------
    series : pd.Series — the raw target column

    Returns
    -------
    tuple : (y_encoded: np.ndarray, label_encoder: LabelEncoder)
    """
    le = LabelEncoder()

    # Normalise to lowercase stripped strings before encoding
    y_clean = series.astype(str).str.strip().str.lower()

    # Drop rows where target is missing or 'nan'
    valid_mask = ~y_clean.isin(["nan", "", "none", "null"])
    if not valid_mask.all():
        n_dropped = (~valid_mask).sum()
        print(f"[!] Dropping {n_dropped} rows with missing/invalid target values.")
        y_clean = y_clean[valid_mask]

    y_encoded = le.fit_transform(y_clean)
    print(f"[✓] Target classes  : {list(le.classes_)}  ({len(le.classes_)} grades)")
    print(f"[✓] Class distribution:")
    for cls, enc in zip(le.classes_, range(len(le.classes_))):
        count = (y_encoded == enc).sum()
        pct = count / len(y_encoded) * 100
        print(f"    Grade '{cls.upper()}': {count:>6,}  ({pct:.1f}%)")

    return y_encoded, le, valid_mask


# ═══════════════════════════════════════════════════════════════════════
# STEP 7 — BUILD PREPROCESSING PIPELINE
# ═══════════════════════════════════════════════════════════════════════
def build_preprocessor(numeric_cols: list, categorical_cols: list) -> ColumnTransformer:
    """
    Build a scikit-learn ColumnTransformer that handles two types of features:

    Numeric pipeline:
      1. SimpleImputer(median)   — fills NaN with column median
      2. StandardScaler          — zero-mean, unit-variance normalisation

    Categorical pipeline:
      1. SimpleImputer(mode)     — fills NaN with most frequent category
      2. OneHotEncoder           — converts categories to binary columns
         handle_unknown='ignore' — unknown categories at inference → zeros

    Parameters
    ----------
    numeric_cols     : list[str] — numeric feature column names
    categorical_cols : list[str] — categorical feature column names

    Returns
    -------
    ColumnTransformer — fitted when the full Pipeline is trained
    """
    numeric_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])

    categorical_transformer = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])

    transformers = []
    if numeric_cols:
        transformers.append(("num", numeric_transformer, numeric_cols))
    if categorical_cols:
        transformers.append(("cat", categorical_transformer, categorical_cols))

    preprocessor = ColumnTransformer(
        transformers=transformers,
        remainder="drop",   # Drop any columns not in either list
        verbose_feature_names_out=False,
    )

    return preprocessor


# ═══════════════════════════════════════════════════════════════════════
# STEP 8 — DEFINE CLASSIFIERS
# ═══════════════════════════════════════════════════════════════════════
def get_classifiers(random_state: int) -> dict:
    """
    Return a dictionary of {model_name: sklearn_estimator} for training.

    Models included:
    ─────────────────────────────────────────────────────────────────────
    1. Logistic Regression
       - Baseline linear model; fast, interpretable.
       - class_weight='balanced' handles class imbalance in grades.

    2. Random Forest Classifier
       - Ensemble of decision trees; handles non-linearity well.
       - n_estimators=200 for stable estimates.

    3. Gradient Boosting Classifier
       - Sequential boosting; often highest accuracy on tabular data.
       - Slower to train but usually worth it.

    4. XGBoost Classifier (optional)
       - Optimised gradient boosting with regularisation.
       - Added only if the xgboost package is installed.
    ─────────────────────────────────────────────────────────────────────

    Parameters
    ----------
    random_state : int — seed for reproducibility

    Returns
    -------
    dict[str, estimator]
    """
    classifiers = {
        "Logistic Regression": LogisticRegression(
            max_iter=2000,
            random_state=random_state,
            class_weight="balanced",
            solver="lbfgs",
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=200,
            max_depth=12,
            min_samples_split=5,
            min_samples_leaf=2,
            random_state=random_state,
            class_weight="balanced",
            n_jobs=-1,
        ),
        "Gradient Boosting": GradientBoostingClassifier(
            n_estimators=200,
            learning_rate=0.1,
            max_depth=5,
            min_samples_split=5,
            subsample=0.8,
            random_state=random_state,
        ),
    }

    # XGBoost — add only if installed; skip gracefully otherwise
    try:
        from xgboost import XGBClassifier  # type: ignore

        classifiers["XGBoost"] = XGBClassifier(
            n_estimators=200,
            learning_rate=0.1,
            max_depth=6,
            subsample=0.8,
            colsample_bytree=0.8,
            eval_metric="mlogloss",
            use_label_encoder=False,
            random_state=random_state,
            n_jobs=-1,
        )
        print("[✓] XGBoost available — included in comparison.")
    except ImportError:
        print("[!] XGBoost not installed — skipping.  (pip install xgboost to enable)")

    return classifiers


# ═══════════════════════════════════════════════════════════════════════
# STEP 9 — TRAIN AND EVALUATE ALL MODELS
# ═══════════════════════════════════════════════════════════════════════
def train_and_evaluate(
    classifiers: dict,
    preprocessor: ColumnTransformer,
    X_train: pd.DataFrame,
    X_test: pd.DataFrame,
    y_train: np.ndarray,
    y_test: np.ndarray,
    label_encoder: LabelEncoder,
    random_state: int,
) -> tuple:
    """
    For each classifier:
      1. Wrap it with the preprocessor in a full sklearn Pipeline.
      2. Fit on training data.
      3. Predict on test data.
      4. Compute accuracy, precision, recall, weighted F1.
      5. Run 5-fold cross-validation on training data for robustness.
      6. Generate full classification report per class.
      7. Track the best model by weighted F1-score.

    Why weighted F1 instead of accuracy?
    ─────────────────────────────────────
    The dataset has class imbalance (e.g. far more 'd' and 'c' grades
    than 'a' grades). Accuracy is misleading when classes are imbalanced
    — a model predicting only the majority class can score 40%+ accuracy
    while being completely useless. Weighted F1 accounts for this by
    weighting each class by its support (number of true instances).

    Parameters
    ----------
    classifiers  : dict of {name: estimator}
    preprocessor : fitted or unfitted ColumnTransformer
    X_train      : pd.DataFrame — training features
    X_test       : pd.DataFrame — test features
    y_train      : np.ndarray  — encoded training labels
    y_test       : np.ndarray  — encoded test labels
    label_encoder: LabelEncoder — for class name display
    random_state : int

    Returns
    -------
    tuple : (results_dict, best_pipeline, best_model_name)
    """
    results = {}
    best_f1 = -1.0
    best_pipeline = None
    best_model_name = None

    class_names = [g.upper() for g in label_encoder.classes_]

    # 5-fold stratified cross-validation — preserves class ratios in each fold
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=random_state)

    for name, clf in classifiers.items():
        print(f"\n  ▶  Training: {name} ...")

        # Compose full pipeline: preprocessing → classifier
        pipeline = Pipeline(steps=[
            ("preprocessor", preprocessor),
            ("classifier", clf),
        ])

        try:
            # Train
            pipeline.fit(X_train, y_train)

            # Predict on held-out test set
            y_pred = pipeline.predict(X_test)

            # Compute metrics on test set
            acc  = accuracy_score(y_test, y_pred)
            prec = precision_score(y_test, y_pred, average="weighted", zero_division=0)
            rec  = recall_score(y_test, y_pred, average="weighted", zero_division=0)
            f1   = f1_score(y_test, y_pred, average="weighted", zero_division=0)

            # Cross-validated F1 on training data — checks for overfitting
            cv_scores = cross_val_score(
                pipeline, X_train, y_train,
                cv=cv, scoring="f1_weighted", n_jobs=-1,
            )
            cv_mean = cv_scores.mean()
            cv_std  = cv_scores.std()

            # Full per-class classification report
            report = classification_report(
                y_test, y_pred,
                target_names=class_names,
                zero_division=0,
            )

            results[name] = {
                "pipeline":              pipeline,
                "accuracy":             acc,
                "precision":            prec,
                "recall":               rec,
                "f1_weighted":          f1,
                "cv_f1_mean":           cv_mean,
                "cv_f1_std":            cv_std,
                "classification_report": report,
            }

            print(
                f"     Accuracy  = {acc:.4f} | Precision = {prec:.4f} | "
                f"Recall = {rec:.4f} | F1 = {f1:.4f} | "
                f"CV-F1 = {cv_mean:.4f} ± {cv_std:.4f}"
            )

            # Update best model tracker
            if f1 > best_f1:
                best_f1 = f1
                best_pipeline = pipeline
                best_model_name = name

        except Exception as exc:
            print(f"     [ERROR] {name} failed to train: {exc}")
            continue

    return results, best_pipeline, best_model_name


# ═══════════════════════════════════════════════════════════════════════
# STEP 10 — PRINT COMPARISON TABLE
# ═══════════════════════════════════════════════════════════════════════
def print_comparison_table(results: dict, best_model_name: str) -> None:
    """
    Print a clean, aligned comparison table of all trained models.
    The best model is marked with ★.
    Also prints the full per-class classification report for the winner.

    Parameters
    ----------
    results          : dict — output from train_and_evaluate()
    best_model_name  : str  — name of the winning model
    """
    width = 80
    print("\n" + "═" * width)
    print("  MODEL COMPARISON — FINAL GRADE CLASSIFICATION")
    print("═" * width)

    header = (
        f"  {'Model':<26} "
        f"{'Accuracy':>9} "
        f"{'Precision':>10} "
        f"{'Recall':>8} "
        f"{'F1':>8} "
        f"{'CV-F1':>12}"
    )
    print(header)
    print("─" * width)

    for name, m in results.items():
        marker = " ★" if name == best_model_name else "  "
        row = (
            f"{marker} {name:<24} "
            f"{m['accuracy']:>9.4f} "
            f"{m['precision']:>10.4f} "
            f"{m['recall']:>8.4f} "
            f"{m['f1_weighted']:>8.4f} "
            f"{m['cv_f1_mean']:>7.4f}±{m['cv_f1_std']:.3f}"
        )
        print(row)

    print("═" * width)
    print(f"  ★  Best model: {best_model_name}  (highest weighted F1)")
    print("═" * width)

    # Print detailed classification report for the best model
    print(f"\n  Per-class Classification Report — {best_model_name}:")
    print("─" * width)
    print(results[best_model_name]["classification_report"])


# ═══════════════════════════════════════════════════════════════════════
# STEP 11 — SAVE MODEL ARTIFACTS
# ═══════════════════════════════════════════════════════════════════════
def save_artifacts(
    pipeline: Pipeline,
    preprocessor: ColumnTransformer,
    label_encoder: LabelEncoder,
    numeric_cols: list,
    categorical_cols: list,
    output_dir: str,
) -> None:
    """
    Persist all objects needed for inference to disk using joblib.

    Saved files:
    ──────────────────────────────────────────────────────────────────
    best_model_pipeline.pkl
        Full sklearn Pipeline (preprocessor + best classifier).
        Use this in prediction_service.py for end-to-end prediction
        from raw input DataFrames.

    preprocessor.pkl
        Standalone ColumnTransformer — saved separately in case you
        need to inspect transformed features or extend the pipeline.

    label_encoder.pkl
        Maps integer predictions (0,1,2...) back to grade strings
        (a, b, c...). Always load this alongside the model.

    feature_config.pkl
        Dict with {'numeric': [...], 'categorical': [...]} listing
        the exact columns and their order. prediction_service.py
        uses this to assemble input DataFrames correctly.
    ──────────────────────────────────────────────────────────────────

    Parameters
    ----------
    pipeline         : trained best sklearn Pipeline
    preprocessor     : the ColumnTransformer (already fitted inside pipeline)
    label_encoder    : fitted LabelEncoder for the target
    numeric_cols     : list of numeric feature names used in training
    categorical_cols : list of categorical feature names used in training
    output_dir       : directory path to save .pkl files
    """
    os.makedirs(output_dir, exist_ok=True)

    artifacts = {
        "best_model_pipeline.pkl": pipeline,
        "preprocessor.pkl":        preprocessor,
        "label_encoder.pkl":       label_encoder,
        "feature_config.pkl":      {
            "numeric":     numeric_cols,
            "categorical": categorical_cols,
        },
    }

    print(f"\n[✓] Saving artifacts to: '{os.path.abspath(output_dir)}/'")
    for filename, obj in artifacts.items():
        path = os.path.join(output_dir, filename)
        joblib.dump(obj, path)
        size_kb = os.path.getsize(path) / 1024
        print(f"    {filename:<40} ({size_kb:>7.1f} KB)")

    print(f"    Total files saved: {len(artifacts)}")


# ═══════════════════════════════════════════════════════════════════════
# MAIN ENTRY POINT
# ═══════════════════════════════════════════════════════════════════════
def main():
    """
    Orchestrate the full ML training pipeline:
      1.  Load CSV dataset
      2.  Validate required columns
      3.  Clean dataframe
      4.  Report missing values
      5.  Detect available feature columns
      6.  Encode target label
      7.  Train/test split (stratified)
      8.  Build preprocessing pipeline
      9.  Define classifiers
      10. Train and evaluate all models
      11. Print comparison table
      12. Save best model artifacts

    Run from the Backend/ directory:
        python ml/train_model.py

    Or set a custom dataset path:
        DATASET_PATH=/path/to/data.csv python ml/train_model.py
    """
    print("\n" + "═" * 60)
    print("  AI Study Planner — ML Training Pipeline  (Upgraded)")
    print("═" * 60 + "\n")

    cfg = CONFIG.copy()

    # Allow overriding dataset path via environment variable
    env_path = os.environ.get("DATASET_PATH")
    if env_path:
        cfg["dataset_path"] = env_path
        print(f"[i] Dataset path from env: {env_path}")

    # ── 1. Load ────────────────────────────────────────────────────────
    df = load_dataset(cfg["dataset_path"])

    # ── 2. Validate ────────────────────────────────────────────────────
    validate_columns(df, cfg["required_columns"])

    # ── 3. Clean ───────────────────────────────────────────────────────
    df = clean_dataframe(df, cfg)

    # ── 4. Report missing ──────────────────────────────────────────────
    report_missing(df)

    # ── 5. Detect features ─────────────────────────────────────────────
    numeric_cols, categorical_cols = detect_feature_columns(df, cfg)

    # ── 6. Encode target ───────────────────────────────────────────────
    y_raw = df[cfg["target_column"]].copy()
    y_encoded, label_encoder, valid_mask = encode_target(y_raw)

    # Apply valid_mask to X in case rows with missing targets were dropped
    feature_cols = numeric_cols + categorical_cols
    X = df.loc[valid_mask, feature_cols].copy() if not valid_mask.all() \
        else df[feature_cols].copy()

    # ── 7. Train/test split ────────────────────────────────────────────
    # Stratified split preserves class proportions in both sets
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y_encoded,
        test_size=cfg["test_size"],
        random_state=cfg["random_state"],
        stratify=y_encoded,
    )
    print(f"\n[✓] Train samples   : {len(X_train):,}")
    print(f"[✓] Test  samples   : {len(X_test):,}")
    print(f"[✓] Test  proportion: {cfg['test_size']:.0%}")

    # ── 8. Build preprocessor ──────────────────────────────────────────
    preprocessor = build_preprocessor(numeric_cols, categorical_cols)

    # ── 9. Define classifiers ──────────────────────────────────────────
    classifiers = get_classifiers(cfg["random_state"])
    print(f"\n[✓] Models to train : {list(classifiers.keys())}")

    # ── 10. Train & evaluate ───────────────────────────────────────────
    print("\n[⟳] Training and evaluating all models...\n" + "─" * 60)
    results, best_pipeline, best_model_name = train_and_evaluate(
        classifiers=classifiers,
        preprocessor=preprocessor,
        X_train=X_train,
        X_test=X_test,
        y_train=y_train,
        y_test=y_test,
        label_encoder=label_encoder,
        random_state=cfg["random_state"],
    )

    if best_pipeline is None:
        print("\n[✗] All models failed to train. Check your dataset and column config.")
        sys.exit(1)

    # ── 11. Print comparison ───────────────────────────────────────────
    print_comparison_table(results, best_model_name)

    # ── 12. Save artifacts ─────────────────────────────────────────────
    save_artifacts(
        pipeline=best_pipeline,
        preprocessor=preprocessor,
        label_encoder=label_encoder,
        numeric_cols=numeric_cols,
        categorical_cols=categorical_cols,
        output_dir=cfg["model_output_dir"],
    )

    print(
        "\n[✓] Training complete!\n"
        "    Next step: run  python ml/prediction_service.py  to test predictions.\n"
    )


if __name__ == "__main__":
    main()