"""
prediction_service.py
=====================
AI-Based Study Planner — Prediction & Recommendation Service
-------------------------------------------------------------
Takes raw student input data (as a Python dict), runs it through
the trained ML pipeline to predict final_grade, then applies a
separate rule-based engine to recommend which subject to focus on
and what actions to take.

DESIGN PHILOSOPHY
─────────────────────────────────────────────────────────────────
  ML model   → predicts WHAT grade the student is likely to receive
               (learned from 15 features across 25,000 students)

  Rule engine → explains WHY performance may be weak and HOW to fix it
               (transparent, auditable, no training required)

This separation is an industry best practice:
  - ML handles complex non-linear patterns
  - Rules handle interpretable, domain-driven logic
  - Recommendations remain explainable to students and teachers

OUTPUT FORMAT (from predict())
─────────────────────────────────────────────────────────────────
  {
    "predicted_grade": "B",
    "confidence": 0.84,
    "focus_subject": "Mathematics",
    "risk_level": "Medium",
    "reasons": [
      "Low math score (38/100) — below minimum threshold of 50.",
      "Study hours (1.5 hrs/day) are below the recommended 3 hrs/day."
    ],
    "suggestions": [
      "Dedicate at least 1 extra hour per day to Mathematics practice.",
      "Increase daily study time to at least 3 hours."
    ]
  }
─────────────────────────────────────────────────────────────────

Usage in Flask (app.py):
─────────────────────────────────────────────────────────────────
    from ml.model_loader import get_loader
    from ml.prediction_service import predict

    loader = get_loader()   # call once at startup

    @app.route('/predict', methods=['POST'])
    def predict_route():
        data = request.json
        result = predict(data, loader=loader)
        return jsonify(result)
─────────────────────────────────────────────────────────────────
"""

import json
import pandas as pd
import numpy as np

from ml.model_loader import get_loader, ModelLoader


# ═══════════════════════════════════════════════════════════════════════
# CONFIGURATION THRESHOLDS
# Adjust these values to tune how aggressively the rule engine fires.
# ═══════════════════════════════════════════════════════════════════════
THRESHOLDS = {
    # Subject score below this is considered "weak" (out of 100)
    "low_score": 50,

    # Attendance percentage below this triggers a warning
    "low_attendance": 75,

    # Critical attendance — very likely to miss coursework
    "critical_attendance": 60,

    # Daily study hours below this triggers a warning
    "low_study_hours": 3,

    # Overall score below this means the student is at high risk of failing
    "min_overall_pass": 50,

    # Score difference to call a subject "significantly weak" vs peers
    "score_gap_threshold": 15,
}

# Maps predicted grade → risk level label
# Dataset uses lowercase a–f  (with 'e' as an additional grade below D)
GRADE_RISK_MAP = {
    "a": "Low",
    "b": "Low",
    "c": "Medium",
    "d": "High",
    "e": "High",
    "f": "Critical",
}

# Subject column names in the dataset → display names for recommendations
SUBJECT_MAP = {
    "math_score":    "Mathematics",
    "science_score": "Science",
    "english_score": "English",
}

# Minimum recommended study hours per day (used in suggestions)
RECOMMENDED_STUDY_HOURS = 3

# Minimum recommended attendance (used in suggestions)
RECOMMENDED_ATTENDANCE = 80


# ═══════════════════════════════════════════════════════════════════════
# RULE-BASED RECOMMENDATION ENGINE
# ═══════════════════════════════════════════════════════════════════════
def generate_recommendation(student_data: dict, predicted_grade: str) -> dict:
    """
    Apply domain-driven rules to produce focus_subject, risk_level,
    reasons, and suggestions based on the student's raw feature values.

    Rules evaluated (in priority order):
    ──────────────────────────────────────────────────────────────────
    1. Subject scores  → find weakest subject; flag if below threshold
    2. Attendance      → warn if below 75%; escalate if below 60%
    3. Study hours     → warn if below 3 hrs/day
    4. Overall score   → flag if below 50 (pass threshold)
    5. Grade level     → add grade-specific motivational/corrective advice
    6. Internet access → advise library use if no internet
    ──────────────────────────────────────────────────────────────────

    Parameters
    ──────────────────────────────────────────────────────────────────
    student_data    : dict — raw student feature values (as sent by the user)
    predicted_grade : str  — grade string from ML model (e.g. 'b', 'D')

    Returns
    ──────────────────────────────────────────────────────────────────
    dict with:
        focus_subject : str        — recommended subject to prioritise
        risk_level    : str        — Low / Medium / High / Critical
        reasons       : list[str]  — detected problem areas
        suggestions   : list[str]  — actionable improvement steps
    """
    reasons     = []
    suggestions = []
    grade_lower = str(predicted_grade).strip().lower()

    # ── Rule 1: Subject Score Analysis ──────────────────────────────
    subject_scores = {}
    
    # Check standard ML subject columns
    for col, display_name in SUBJECT_MAP.items():
        raw_val = student_data.get(col)
        if raw_val is not None:
            # SKIP: If score is exactly 70, it means it's a placeholder for a missing subject
            if float(raw_val) == 70.0:
                continue
            subject_scores[display_name] = float(raw_val)

    # Check for any custom subjects added dynamically (e.g., custom_physics_score)
    for key, val in student_data.items():
        if key.startswith("custom_") and key.endswith("_score"):
            # SKIP: Placeholder 70s for custom subjects as well
            if float(val) == 70.0:
                continue
            display_name = key.replace("custom_", "").replace("_score", "").title()
            if display_name not in subject_scores:
                subject_scores[display_name] = float(val)

    focus_subject = "General Studies"  # Default if no subject data provided

    if subject_scores:
        # Identify the weakest subject (lowest score)
        weakest_subject = min(subject_scores, key=subject_scores.get)
        weakest_score   = subject_scores[weakest_subject]
        focus_subject   = weakest_subject

        # Calculate average score across subjects for context
        avg_score = sum(subject_scores.values()) / len(subject_scores)

        if weakest_score < THRESHOLDS["low_score"]:
            # Critically weak subject — below pass threshold
            reasons.append(
                f"Low {weakest_subject} score ({weakest_score:.0f}/100) — "
                f"below the minimum pass threshold of {THRESHOLDS['low_score']}."
            )
            suggestions.append(
                f"Dedicate at least 1 extra hour per day to {weakest_subject} practice. "
                f"Focus on foundational topics where understanding gaps are largest."
            )
        elif avg_score - weakest_score > THRESHOLDS["score_gap_threshold"]:
            # Subject is significantly below the student's own average
            reasons.append(
                f"{weakest_subject} score ({weakest_score:.0f}/100) is significantly "
                f"below your subject average ({avg_score:.0f}/100) by "
                f"{avg_score - weakest_score:.0f} points."
            )
            suggestions.append(
                f"Close the gap in {weakest_subject} through targeted revision. "
                f"Your other subjects show you are capable of scoring higher."
            )
        else:
            # Subject is merely the lowest — still worth flagging
            reasons.append(
                f"{weakest_subject} is your lowest-scoring subject ({weakest_score:.0f}/100). "
                f"Focused effort here can improve your overall grade."
            )
            suggestions.append(
                f"Strengthen {weakest_subject} with 30–45 minutes of additional "
                f"practice daily to push above average."
            )

        # Flag any other subjects below the low_score threshold
        for subject, score in subject_scores.items():
            if subject != weakest_subject and score < THRESHOLDS["low_score"]:
                reasons.append(
                    f"{subject} is also below the pass threshold ({score:.0f}/100)."
                )
                suggestions.append(
                    f"Do not neglect {subject} while focusing on {weakest_subject}. "
                    f"Allocate study time across both subjects."
                )

    # ── Rule 2: Attendance Check ─────────────────────────────────────
    raw_attendance = student_data.get("attendance_percentage")
    if raw_attendance is not None:
        try:
            attendance = float(raw_attendance)

            if attendance < THRESHOLDS["critical_attendance"]:
                reasons.append(
                    f"CRITICAL: Attendance is only {attendance:.0f}% — "
                    f"severely below the {RECOMMENDED_ATTENDANCE}% recommendation. "
                    f"Missing this many classes makes it very difficult to pass."
                )
                suggestions.append(
                    f"Attending classes must be the immediate priority. "
                    f"Each missed class compounds knowledge gaps. "
                    f"Discuss attendance barriers with a teacher or counsellor."
                )
            elif attendance < THRESHOLDS["low_attendance"]:
                reasons.append(
                    f"Attendance is {attendance:.0f}% — below the recommended "
                    f"{RECOMMENDED_ATTENDANCE}%. Missing classes leads to "
                    f"gaps in knowledge and missed assessments."
                )
                suggestions.append(
                    f"Aim to improve attendance to above {RECOMMENDED_ATTENDANCE}%. "
                    f"Review notes from missed classes with classmates or online resources."
                )
        except (ValueError, TypeError):
            pass

    # ── Rule 3: Study Hours Check ────────────────────────────────────
    raw_hours = student_data.get("study_hours")
    if raw_hours is not None:
        try:
            study_hours = float(raw_hours)

            if study_hours < THRESHOLDS["low_study_hours"]:
                reasons.append(
                    f"Study hours ({study_hours:.1f} hrs/day) are below the "
                    f"recommended {RECOMMENDED_STUDY_HOURS} hours per day."
                )
                suggestions.append(
                    f"Build a daily study schedule targeting at least "
                    f"{RECOMMENDED_STUDY_HOURS} hours. Start with {weakest_subject} "
                    f"and distribute remaining time across other subjects."
                    if subject_scores else
                    f"Increase daily study time to at least "
                    f"{RECOMMENDED_STUDY_HOURS} hours for meaningful progress."
                )
        except (ValueError, TypeError):
            pass

    # ── Rule 4: Overall Score Check ──────────────────────────────────
    raw_overall = student_data.get("overall_score")
    if raw_overall is not None:
        try:
            overall_score = float(raw_overall)
            if overall_score < THRESHOLDS["min_overall_pass"]:
                reasons.append(
                    f"Overall score ({overall_score:.0f}/100) is critically low — "
                    f"below the minimum pass mark of {THRESHOLDS['min_overall_pass']}."
                )
                suggestions.append(
                    "Seek additional academic support immediately: "
                    "teacher consultations, peer tutoring, or an academic support programme."
                )
        except (ValueError, TypeError):
            pass

    # ── Rule 5: Grade-Level Advice ───────────────────────────────────
    if grade_lower in ("e", "f"):
        suggestions.append(
            "Your predicted grade indicates you are at serious academic risk. "
            "Form a study group, attend every class, and consider requesting "
            "a meeting with your teacher or academic advisor as soon as possible."
        )
    elif grade_lower == "d":
        suggestions.append(
            "You are below average but improvement is achievable. "
            "Consistent daily effort over the next few weeks can move you up by one grade."
        )
    elif grade_lower == "c":
        suggestions.append(
            "You are performing at an average level. "
            "Targeted effort on your weakest subject can push you to a B."
        )
    elif grade_lower in ("a", "b"):
        suggestions.append(
            "You are performing well. "
            "Maintain your study habits and aim to consolidate your strongest subjects."
        )

    # ── Rule 6: Internet Access Check ────────────────────────────────
    raw_internet = student_data.get("internet_access", "")
    if isinstance(raw_internet, str):
        internet = raw_internet.strip().lower()
        if internet in ("no", "0", "false", "n"):
            suggestions.append(
                "Limited internet access detected. "
                "Visit your school or public library for access to online study platforms, "
                "past papers, and digital textbooks."
            )

    # ── Fallback: no issues detected ─────────────────────────────────
    if not reasons:
        reasons.append("No major performance issues detected in your current profile.")
    if not suggestions:
        suggestions.append(
            "Keep up the great work! "
            "Stay consistent with your study routine and maintain your attendance."
        )

    # ── Determine risk level from predicted grade ─────────────────────
    risk_level = GRADE_RISK_MAP.get(grade_lower, "Medium")

    return {
        "focus_subject": focus_subject,
        "risk_level":    risk_level,
        "reasons":       reasons,
        "suggestions":   suggestions,
    }


# ═══════════════════════════════════════════════════════════════════════
# INPUT VALIDATION
# ═══════════════════════════════════════════════════════════════════════
def validate_input(student_data: dict, feature_columns: list) -> tuple:
    """
    Validate that the incoming student_data dict is usable for prediction.

    Checks:
    - student_data is a non-empty dict
    - At least one recognised feature column is present
    - Warns about missing optional columns (does NOT error — the pipeline
      imputer will handle missing values automatically)

    Parameters
    ──────────────────────────────────────────────────────────────────
    student_data    : dict — raw input from user or Flask route
    feature_columns : list[str] — all columns the model expects

    Returns
    ──────────────────────────────────────────────────────────────────
    tuple : (is_valid: bool, warnings: list[str])
    """
    warnings_list = []

    if not isinstance(student_data, dict) or not student_data:
        return False, ["student_data must be a non-empty dictionary."]

    # Find which expected columns are absent
    missing_cols = [c for c in feature_columns if c not in student_data]
    present_cols = [c for c in feature_columns if c in student_data]

    if not present_cols:
        return False, [
            "No recognised feature columns found in input. "
            f"Expected at least some of: {feature_columns}"
        ]

    if missing_cols:
        warnings_list.append(
            f"Missing columns (will be imputed by model): {missing_cols}"
        )

    return True, warnings_list


# ═══════════════════════════════════════════════════════════════════════
# MAIN PREDICTION FUNCTION
# ═══════════════════════════════════════════════════════════════════════
def predict(
    student_data: dict,
    loader: ModelLoader = None,
    model_dir: str = None,
) -> dict:
    """
    Full prediction flow for a single student.

    Steps:
    ──────────────────────────────────────────────────────────────────
    1. Load ML artifacts (or reuse provided loader instance).
    2. Validate input dict.
    3. Assemble input as a pandas DataFrame (one row).
    4. Run sklearn Pipeline → get encoded grade prediction.
    5. Compute prediction confidence from class probabilities.
    6. Decode integer prediction → grade string.
    7. Apply rule-based recommendation engine.
    8. Return structured output dict.
    ──────────────────────────────────────────────────────────────────

    Parameters
    ──────────────────────────────────────────────────────────────────
    student_data : dict
        Raw student feature values. Keys should match the column names
        used during training (e.g. 'math_score', 'study_hours', etc.).
        Missing keys are imputed automatically by the pipeline.

    loader : ModelLoader (optional)
        Pre-loaded ModelLoader instance. Pass this from Flask to avoid
        reloading artifacts on every request. If None, auto-loads.

    model_dir : str (optional)
        Path to ml_models/ directory. Used only if loader is None.
        Defaults to DEFAULT_MODEL_DIR from model_loader.py.

    Returns
    ──────────────────────────────────────────────────────────────────
    dict with keys:
        predicted_grade : str   — e.g. "B" (uppercase for display)
        confidence      : float — probability of the predicted grade (0–1)
        focus_subject   : str   — recommended subject to prioritise
        risk_level      : str   — Low / Medium / High / Critical
        reasons         : list  — detected problem areas
        suggestions     : list  — actionable improvement steps
        input_warnings  : list  — non-fatal input validation warnings
        error           : str   — only present if prediction failed
    """
    # ── Step 1: Load artifacts ────────────────────────────────────────
    if loader is None:
        from ml.model_loader import DEFAULT_MODEL_DIR
        loader = get_loader(model_dir or DEFAULT_MODEL_DIR)

    if not loader.is_loaded:
        return {
            "error": (
                "ML model artifacts could not be loaded. "
                "Please run  python ml/train_model.py  first."
            ),
            "predicted_grade": None,
            "confidence":      None,
            "focus_subject":   None,
            "risk_level":      None,
            "reasons":         [],
            "suggestions":     [],
        }

    # ── Step 2: Validate input ────────────────────────────────────────
    all_features = loader.get_all_feature_columns()
    is_valid, input_warnings = validate_input(student_data, all_features)

    if not is_valid:
        return {
            "error":           "Invalid input: " + " | ".join(input_warnings),
            "predicted_grade": None,
            "confidence":      None,
            "focus_subject":   None,
            "risk_level":      None,
            "reasons":         [],
            "suggestions":     [],
        }

    # Print any non-fatal warnings (useful during development)
    for w in input_warnings:
        print(f"[!] Input warning: {w}")

    # ── Step 3: Assemble input DataFrame ─────────────────────────────
    # Build a dict with all expected columns; missing values default to None.
    # The pipeline's SimpleImputer will handle None/NaN values.
    input_dict = {col: student_data.get(col, None) for col in all_features}
    input_df   = pd.DataFrame([input_dict])

    # ── Steps 4 & 5: Run ML pipeline + confidence ─────────────────────
    try:
        encoded_pred    = loader.pipeline.predict(input_df)[0]
        predicted_grade = loader.decode_prediction(encoded_pred).upper()

        # Confidence = probability of the predicted class
        confidence = None
        if hasattr(loader.pipeline, "predict_proba"):
            try:
                proba      = loader.pipeline.predict_proba(input_df)[0]
                confidence = round(float(np.max(proba)), 4)
            except Exception:
                confidence = None  # Some models may not support predict_proba

    except Exception as exc:
        return {
            "error":           f"Prediction failed: {str(exc)}",
            "predicted_grade": None,
            "confidence":      None,
            "focus_subject":   None,
            "risk_level":      None,
            "reasons":         [],
            "suggestions":     [],
            "input_warnings":  input_warnings,
        }

    # ── Step 7: Rule-based recommendation ────────────────────────────
    recommendation = generate_recommendation(student_data, predicted_grade)

    # ── Step 8: Assemble final output ─────────────────────────────────
    result = {
        "predicted_grade": predicted_grade,
        "confidence":      confidence,
        "focus_subject":   recommendation["focus_subject"],
        "risk_level":      recommendation["risk_level"],
        "reasons":         recommendation["reasons"],
        "suggestions":     recommendation["suggestions"],
        "input_warnings":  input_warnings,
    }

    return result


# ═══════════════════════════════════════════════════════════════════════
# BATCH PREDICTION
# ═══════════════════════════════════════════════════════════════════════
def predict_batch(
    records: list,
    loader: ModelLoader = None,
    model_dir: str = None,
) -> list:
    """
    Predict grades and recommendations for a list of student dicts.
    Reuses the same ModelLoader instance for all records (efficient).

    Parameters
    ──────────────────────────────────────────────────────────────────
    records   : list[dict] — list of student feature dicts
    loader    : ModelLoader (optional) — shared instance for efficiency
    model_dir : str (optional) — only used if loader is None

    Returns
    ──────────────────────────────────────────────────────────────────
    list[dict] — prediction results in the same order as records
    """
    if loader is None:
        from ml.model_loader import DEFAULT_MODEL_DIR
        loader = get_loader(model_dir or DEFAULT_MODEL_DIR)

    return [predict(record, loader=loader) for record in records]


# ═══════════════════════════════════════════════════════════════════════
# SAMPLE USAGE — run directly to test the full pipeline
# ═══════════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    print("\n" + "═" * 65)
    print("  Prediction Service — Sample Usage")
    print("  (Make sure train_model.py has been run first)")
    print("═" * 65 + "\n")

    # ── Example 1: At-Risk Student ────────────────────────────────────
    # Low attendance, very low study hours, weak math score
    student_at_risk = {
        "age":                   16,
        "gender":                "male",
        "school_type":           "public",
        "parent_education":      "secondary",
        "study_hours":           1.5,           # Very low
        "attendance_percentage": 58.0,          # Critical
        "internet_access":       "yes",
        "travel_time":           "30-60 min",
        "extra_activities":      "no",
        "study_method":          "self-study",
        "math_score":            38.0,          # Critically weak
        "science_score":         45.0,
        "english_score":         52.0,
        "overall_score":         45.0,          # Below pass threshold
    }

    print("── Student 1: At-Risk Profile ──────────────────────────────")
    result1 = predict(student_at_risk)
    print(json.dumps(result1, indent=2))

    # ── Example 2: High-Performing Student ───────────────────────────
    student_strong = {
        "age":                   17,
        "gender":                "female",
        "school_type":           "private",
        "parent_education":      "post graduate",
        "study_hours":           6.5,
        "attendance_percentage": 94.0,
        "internet_access":       "yes",
        "travel_time":           "<15 min",
        "extra_activities":      "yes",
        "study_method":          "notes",
        "math_score":            88.0,
        "science_score":         91.0,
        "english_score":         85.0,
        "overall_score":         88.0,
    }

    print("\n── Student 2: High-Performing Profile ──────────────────────")
    result2 = predict(student_strong)
    print(json.dumps(result2, indent=2))

    # ── Example 3: Average Student ────────────────────────────────────
    student_average = {
        "age":                   15,
        "gender":                "male",
        "school_type":           "public",
        "parent_education":      "graduate",
        "study_hours":           3.2,
        "attendance_percentage": 77.0,
        "internet_access":       "no",
        "travel_time":           "15-30 min",
        "extra_activities":      "yes",
        "study_method":          "textbook",
        "math_score":            60.0,
        "science_score":         55.0,
        "english_score":         68.0,
        "overall_score":         61.0,
    }

    print("\n── Student 3: Average Profile ───────────────────────────────")
    result3 = predict(student_average)
    print(json.dumps(result3, indent=2))

    # ── Example 4: Missing-data student (imputed by pipeline) ─────────
    # Simulates a student who only filled in partial information
    student_partial = {
        "study_hours":           2.0,
        "math_score":            42.0,
        "attendance_percentage": 70.0,
        # All other fields are absent — will be imputed
    }

    print("\n── Student 4: Partial Data Profile (fields imputed) ────────")
    result4 = predict(student_partial)
    print(json.dumps(result4, indent=2))

    # ── Batch Prediction Summary ──────────────────────────────────────
    print("\n── Batch Prediction Summary (4 students) ────────────────────")
    all_students  = [student_at_risk, student_strong, student_average, student_partial]
    batch_results = predict_batch(all_students)

    print(f"\n  {'#':<3} {'Grade':<8} {'Confidence':<12} {'Risk':<10} {'Focus Subject'}")
    print("  " + "─" * 55)
    for i, res in enumerate(batch_results, 1):
        grade  = res.get("predicted_grade") or "N/A"
        risk   = res.get("risk_level") or "N/A"
        focus  = res.get("focus_subject") or "N/A"
        conf   = res.get("confidence")
        conf_s = f"{conf:.0%}" if conf is not None else "N/A"
        print(f"  {i:<3} {grade:<8} {conf_s:<12} {risk:<10} {focus}")

    print("\n[✓] Prediction service test complete.\n")