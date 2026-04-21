"""
model_loader.py
===============
AI-Based Study Planner — Model Artifact Loader
-----------------------------------------------
Provides a single, safe interface to load all saved ML artifacts
from disk: the trained pipeline, standalone preprocessor, label
encoder, and feature configuration.

Used by prediction_service.py and any Flask route that needs
predictions. Handles missing files, corrupt artifacts, and version
mismatches gracefully so the Flask app never crashes on load.

Usage (in Flask app.py):
─────────────────────────────────────────────────────────────────
    from ml.model_loader import get_loader

    # Call once at app startup — reuses the same instance everywhere
    loader = get_loader()

    # Check status before serving predictions
    if not loader.is_loaded:
        return jsonify({"error": "Model not available"}), 503
─────────────────────────────────────────────────────────────────
"""

import os
import json
import joblib
from datetime import datetime


# ═══════════════════════════════════════════════════════════════════════
# ARTIFACT FILE REGISTRY
# Maps logical names to filenames on disk.
# Update filenames here if train_model.py saves under different names.
# ═══════════════════════════════════════════════════════════════════════
DEFAULT_MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "ml_models")

ARTIFACT_FILES = {
    "pipeline":       "best_model_pipeline.pkl",
    "preprocessor":   "preprocessor.pkl",
    "label_encoder":  "label_encoder.pkl",
    "feature_config": "feature_config.pkl",
}


# ═══════════════════════════════════════════════════════════════════════
# ModelLoader CLASS
# ═══════════════════════════════════════════════════════════════════════
class ModelLoader:
    """
    Loads and exposes all ML artifacts required for prediction.

    Attributes
    ──────────────────────────────────────────────────────────────────
    pipeline        : Full sklearn Pipeline (preprocessor + classifier).
                      Use pipeline.predict(df) for end-to-end prediction
                      from a raw input DataFrame.

    preprocessor    : Standalone ColumnTransformer.
                      Available separately in case you need to inspect
                      or extend the preprocessing step.

    label_encoder   : sklearn LabelEncoder.
                      Maps integer model outputs back to grade strings.
                      Example: 0 → 'a',  1 → 'b',  4 → 'e'

    feature_config  : dict with keys 'numeric' and 'categorical'.
                      Lists the exact column names (in order) that the
                      pipeline expects as input.

    is_loaded       : bool — True if all four artifacts loaded successfully.

    load_errors     : list[str] — any error messages that occurred during load.
                      Useful for diagnostics when is_loaded is False.
    ──────────────────────────────────────────────────────────────────

    Parameters
    ──────────────────────────────────────────────────────────────────
    model_dir : str
        Path to the directory containing the .pkl artifact files.
        Defaults to DEFAULT_MODEL_DIR (../ml_models relative to this file).
    ──────────────────────────────────────────────────────────────────
    """

    def __init__(self, model_dir: str = DEFAULT_MODEL_DIR):
        self.model_dir   = os.path.abspath(model_dir)
        self.pipeline    = None
        self.preprocessor = None
        self.label_encoder = None
        self.feature_config = None
        self.is_loaded   = False
        self.load_errors = []
        self._loaded_at  = None

        self._load_all()

    # ───────────────────────────────────────────────────────────────
    # Private: load a single artifact safely
    # ───────────────────────────────────────────────────────────────
    def _load_artifact(self, key: str) -> object:
        """
        Load a single .pkl file from disk.

        Parameters
        ----------
        key : str — logical key from ARTIFACT_FILES

        Returns
        -------
        object — the deserialized Python object

        Raises
        ------
        FileNotFoundError : if the .pkl file does not exist on disk
        RuntimeError      : if joblib fails to deserialize the file
        """
        filename = ARTIFACT_FILES[key]
        path = os.path.join(self.model_dir, filename)

        if not os.path.exists(path):
            raise FileNotFoundError(
                f"Artifact '{filename}' not found in '{self.model_dir}'.\n"
                "  → Run  python ml/train_model.py  to generate it."
            )

        try:
            artifact = joblib.load(path)
            return artifact
        except Exception as exc:
            raise RuntimeError(
                f"Failed to deserialize '{filename}': {exc}\n"
                "  → The file may be corrupt or from an incompatible sklearn version.\n"
                "  → Re-run  python ml/train_model.py  to regenerate it."
            )

    # ───────────────────────────────────────────────────────────────
    # Private: load all artifacts in sequence
    # ───────────────────────────────────────────────────────────────
    def _load_all(self) -> None:
        """
        Attempt to load all four required artifacts.
        Sets self.is_loaded = True only if all succeed.
        Collects error messages into self.load_errors for diagnostics.
        """
        self.load_errors = []

        try:
            self.pipeline       = self._load_artifact("pipeline")
            self.preprocessor   = self._load_artifact("preprocessor")
            self.label_encoder  = self._load_artifact("label_encoder")
            self.feature_config = self._load_artifact("feature_config")

            self.is_loaded  = True
            self._loaded_at = datetime.now().isoformat(timespec="seconds")

            # Log a friendly summary so Flask startup shows useful info
            print(
                f"[OK] ModelLoader ready\n"
                f"    Dir          : {self.model_dir}\n"
                f"    Grade classes: {[g.upper() for g in self.label_encoder.classes_]}\n"
                f"    Numeric cols : {self.feature_config.get('numeric', [])}\n"
                f"    Cat cols     : {self.feature_config.get('categorical', [])}\n"
                f"    Loaded at    : {self._loaded_at}"
            )

        except (FileNotFoundError, RuntimeError) as exc:
            self.is_loaded = False
            error_msg = str(exc)
            self.load_errors.append(error_msg)
            print(f"[X] ModelLoader failed:\n    {error_msg}")

        except Exception as exc:
            self.is_loaded = False
            error_msg = f"Unexpected error: {exc}"
            self.load_errors.append(error_msg)
            print(f"[X] ModelLoader unexpected error:\n    {error_msg}")

    # ───────────────────────────────────────────────────────────────
    # Public: reload artifacts from disk
    # ───────────────────────────────────────────────────────────────
    def reload(self) -> bool:
        """
        Reload all artifacts from disk.
        Useful after retraining without restarting the Flask server.

        Returns
        -------
        bool — True if reload succeeded
        """
        print("[i] ModelLoader: reloading artifacts from disk...")
        self._load_all()
        return self.is_loaded

    # ───────────────────────────────────────────────────────────────
    # Public: get ordered list of all feature columns
    # ───────────────────────────────────────────────────────────────
    def get_all_feature_columns(self) -> list:
        """
        Return all feature columns in the exact order the pipeline expects:
        numeric columns first, then categorical columns.

        This is important: input DataFrames must have columns in this order
        (or at least include all of them) for the ColumnTransformer to work.

        Returns
        -------
        list[str]

        Raises
        ------
        RuntimeError : if artifacts are not loaded
        """
        self._require_loaded("get_all_feature_columns")
        return (
            self.feature_config.get("numeric", [])
            + self.feature_config.get("categorical", [])
        )

    # ───────────────────────────────────────────────────────────────
    # Public: decode a single integer prediction to a grade string
    # ───────────────────────────────────────────────────────────────
    def decode_prediction(self, encoded_label: int) -> str:
        """
        Convert a single integer model output back to a grade string.

        Parameters
        ----------
        encoded_label : int — integer output from pipeline.predict()

        Returns
        -------
        str — grade string, e.g. 'b' or 'A' (depends on LabelEncoder fit)

        Raises
        ------
        RuntimeError : if artifacts are not loaded
        """
        self._require_loaded("decode_prediction")
        return self.label_encoder.inverse_transform([encoded_label])[0]

    # ───────────────────────────────────────────────────────────────
    # Public: decode a batch of integer predictions
    # ───────────────────────────────────────────────────────────────
    def decode_predictions(self, encoded_labels) -> list:
        """
        Convert an array of integer model outputs to grade strings.

        Parameters
        ----------
        encoded_labels : array-like of int

        Returns
        -------
        list[str]

        Raises
        ------
        RuntimeError : if artifacts are not loaded
        """
        self._require_loaded("decode_predictions")
        return list(self.label_encoder.inverse_transform(encoded_labels))

    # ───────────────────────────────────────────────────────────────
    # Public: get all known grade classes
    # ───────────────────────────────────────────────────────────────
    def get_grade_classes(self) -> list:
        """
        Return the sorted list of grade strings the model was trained on.

        Returns
        -------
        list[str] — e.g. ['a', 'b', 'c', 'd', 'e', 'f']
        """
        self._require_loaded("get_grade_classes")
        return list(self.label_encoder.classes_)

    # ───────────────────────────────────────────────────────────────
    # Public: health/status dict (for Flask health-check endpoint)
    # ───────────────────────────────────────────────────────────────
    def status(self) -> dict:
        """
        Return a structured status dict for health monitoring.
        Suitable for returning directly from a Flask /health endpoint.

        Returns
        -------
        dict with keys: is_loaded, model_dir, artifacts,
                        grade_classes, loaded_at, errors
        """
        artifact_status = {}
        for key, filename in ARTIFACT_FILES.items():
            path = os.path.join(self.model_dir, filename)
            artifact_status[filename] = {
                "exists": os.path.exists(path),
                "size_kb": round(os.path.getsize(path) / 1024, 1)
                if os.path.exists(path) else None,
            }

        return {
            "is_loaded":    self.is_loaded,
            "model_dir":    self.model_dir,
            "artifacts":    artifact_status,
            "grade_classes": (
                [g.upper() for g in self.label_encoder.classes_]
                if self.is_loaded else []
            ),
            "numeric_features": (
                self.feature_config.get("numeric", [])
                if self.is_loaded else []
            ),
            "categorical_features": (
                self.feature_config.get("categorical", [])
                if self.is_loaded else []
            ),
            "loaded_at": self._loaded_at,
            "errors":    self.load_errors,
        }

    # ───────────────────────────────────────────────────────────────
    # Private guard: raise if not loaded
    # ───────────────────────────────────────────────────────────────
    def _require_loaded(self, method_name: str) -> None:
        """Raise RuntimeError if artifacts are not loaded."""
        if not self.is_loaded:
            raise RuntimeError(
                f"ModelLoader.{method_name}() called but artifacts are not loaded.\n"
                f"Errors: {self.load_errors}\n"
                "  → Run  python ml/train_model.py  first."
            )

    def __repr__(self) -> str:
        status = "ready" if self.is_loaded else "NOT LOADED"
        return (
            f"ModelLoader(status={status}, "
            f"model_dir='{self.model_dir}', "
            f"grades={self.get_grade_classes() if self.is_loaded else []})"
        )


# ═══════════════════════════════════════════════════════════════════════
# SINGLETON HELPER FOR FLASK APPS
# ═══════════════════════════════════════════════════════════════════════
_loader_instance: ModelLoader = None


def get_loader(model_dir: str = DEFAULT_MODEL_DIR) -> ModelLoader:
    """
    Return a shared (singleton) ModelLoader instance.

    Call this once at Flask app startup. All subsequent calls return the
    same already-loaded instance, avoiding redundant disk reads.

    Parameters
    ----------
    model_dir : str — path to the ml_models/ directory

    Returns
    -------
    ModelLoader

    Example in Flask:
    ─────────────────────────────────────────────────────────────────
        # In app.py or extensions.py — at module level:
        from ml.model_loader import get_loader
        loader = get_loader()

        @app.route('/predict', methods=['POST'])
        def predict_route():
            from ml.prediction_service import predict
            data = request.json
            result = predict(data, loader=loader)
            return jsonify(result)
    ─────────────────────────────────────────────────────────────────
    """
    global _loader_instance

    if _loader_instance is None or not _loader_instance.is_loaded:
        _loader_instance = ModelLoader(model_dir=model_dir)

    return _loader_instance


def reset_loader() -> None:
    """
    Reset the singleton instance.
    Useful in unit tests where you want a clean state between test cases.
    """
    global _loader_instance
    _loader_instance = None


# ═══════════════════════════════════════════════════════════════════════
# SELF-TEST — run directly to verify artifacts load correctly
# ═══════════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    print("\n" + "─" * 55)
    print("  ModelLoader Self-Test")
    print("─" * 55 + "\n")

    loader = get_loader()

    if loader.is_loaded:
        print("\nStatus report:")
        print(json.dumps(loader.status(), indent=2))
        print(f"\nAll feature columns ({len(loader.get_all_feature_columns())}):")
        for col in loader.get_all_feature_columns():
            print(f"  - {col}")
    else:
        print("\n[✗] Artifacts not found.")
        print("    Run:  python ml/train_model.py")
        print(f"    Then check: {loader.model_dir}")