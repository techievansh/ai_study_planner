import sys
import os
# Add the current directory and the parent directory to sys.path
current_dir = os.path.dirname(__file__)
sys.path.insert(0, current_dir)
sys.path.insert(0, os.path.join(current_dir, ".."))

from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from database import execute_query, init_database
from thought_service import get_thought_of_the_day

# ── ML imports ───────────────────────────────────────────────
from ml.model_loader import get_loader
from ml.prediction_service import predict as ml_predict

# ---------------- INITIALIZE ----------------
init_database()
app = Flask(__name__)
CORS(app)

# Force disable caching for all responses to ensure real-time updates
@app.after_request
def add_header(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

# Load ML model once at startup
loader = get_loader()


# ---------------- API STATUS (ROOT) ----------------
@app.route('/', methods=['GET'])
def index():
    return jsonify({
        "status": "online",
        "message": "AI Study Planner API is running successfully",
        "features": ["Thought of the Day", "ML Predictions", "Burnout Detection"]
    })


@app.route('/favicon.ico')
def favicon():
    return "", 204


# ---------------- SIGNUP ----------------
@app.route('/signup', methods=['POST'])
def signup():
    data = request.json
    name = data.get('name')
    email = data.get('email', '').strip().lower()
    password = data.get('password')
    secret_word = data.get('secret_word', '').strip().lower()
    education_type = data.get('education_type')
    course_name = data.get('course_name')

    if not all([name, email, password, secret_word, education_type, course_name]):
        return jsonify({"error": "All fields are required"}), 400

    hashed_pw = generate_password_hash(password)

    try:
        execute_query(
            "INSERT INTO students(name, email, password, secret_word, education_type, course_name) VALUES(?,?,?,?,?,?)",
            (name, email, hashed_pw, secret_word, education_type, course_name)
        )
        # Fetch newly created user
        user = execute_query(
            "SELECT id, name FROM students WHERE email=?",
            (email,), fetch=True
        )
        return jsonify({
            "message": "User created successfully",
            "student_id": user[0][0],
            "name": user[0][1]
        }), 201

    except Exception as e:
        if "UNIQUE constraint failed" in str(e):
            return jsonify({"error": "Email already exists"}), 400
        return jsonify({"error": f"Signup failed: {str(e)}"}), 500


# ---------------- LOGIN ----------------
@app.route('/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({"message": "Email and password required"}), 400

    user = execute_query(
        "SELECT id, name, password, profile_pic FROM students WHERE email=?",
        (email,), fetch=True
    )

    if user and check_password_hash(user[0][2], password):
        return jsonify({
            "status": "success",
            "student_id": user[0][0],
            "name": user[0][1],
            "profile_pic": user[0][3]
        })

    return jsonify({
        "status": "failed",
        "message": "Invalid email or password"
    }), 401


# ---------------- FORGOT/RESET PASSWORD ----------------
@app.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.json
    email = data.get('email', '').strip().lower()
    secret_word = data.get('secret_word', '').strip().lower()
    new_password = data.get('new_password')

    if not all([email, secret_word, new_password]):
        return jsonify({"error": "Email, secret word, and new password are required"}), 400

    # Verify user and secret word (Case-Insensitive)
    user = execute_query(
        "SELECT id FROM students WHERE LOWER(email)=? AND LOWER(secret_word)=?",
        (email, secret_word), fetch=True
    )

    if not user:
        return jsonify({"error": "Invalid email or secret word. Please check your details."}), 404

    # Update password
    hashed_pw = generate_password_hash(new_password)
    execute_query(
        "UPDATE students SET password=? WHERE id=?",
        (hashed_pw, user[0][0])
    )

    return jsonify({"message": "Password updated successfully"})


# ---------------- COURSE SELECTION HELPERS ----------------
@app.route('/education-types', methods=['GET'])
def get_education_types():
    types = execute_query("SELECT DISTINCT education_type FROM courses", fetch=True)
    return jsonify([t[0] for t in types])


@app.route('/courses/<education_type>', methods=['GET'])
def get_courses(education_type):
    courses = execute_query(
        "SELECT course_name FROM courses WHERE education_type=?",
        (education_type,), fetch=True
    )
    return jsonify([c[0] for c in courses])


@app.route('/subjects/<course_name>', methods=['GET'])
def get_subjects(course_name):
    # Support both ID and Name lookup
    subjects = execute_query(
        "SELECT s.subject_name FROM subjects s "
        "JOIN courses c ON s.course_id = c.id "
        "WHERE c.course_name=?",
        (course_name,), fetch=True
    )
    return jsonify([s[0] for s in subjects])


# ---------------- ADD STUDY LOG ----------------
@app.route('/add_log', methods=['POST'])
def add_log():
    data = request.json
    student_id = data.get('student_id')
    subject = data.get('subject')
    hours = data.get('hours')
    date = data.get('date')

    if not all([student_id, subject, hours]):
        return jsonify({"error": "Missing required fields"}), 400

    try:
        hours = float(hours)
        if hours <= 0:
            return jsonify({"error": "Hours must be greater than 0"}), 400
    except ValueError:
        return jsonify({"error": "Invalid hours format"}), 400

    # Optional: Validate subject based on student's course
    user_course = execute_query(
        "SELECT course_name FROM students WHERE id=?",
        (student_id,), fetch=True
    )
    if user_course:
        course_name = user_course[0][0]
        valid_subjects = execute_query(
            "SELECT s.subject_name FROM subjects s "
            "JOIN courses c ON s.course_id = c.id "
            "WHERE c.course_name=?",
            (course_name,), fetch=True
        )
        valid_subject_names = [s[0] for s in valid_subjects]
        if subject not in valid_subject_names and valid_subject_names:
            return jsonify({"error": f"Invalid subject for course {course_name}"}), 400

    from datetime import datetime, timedelta
    # Standardize today and yesterday strings
    now_dt = datetime.now()
    today_str = now_dt.strftime('%Y-%m-%d')
    yesterday_str = (now_dt - timedelta(days=1)).strftime('%Y-%m-%d')

    # Save the log
    log_date = date if date else today_str
    execute_query(
        "INSERT INTO study_logs(student_id,subject,hours,study_date) VALUES(?,?,?,?)",
        (student_id, subject, hours, log_date)
    )

    # ─── ROBUST STREAK LOGIC ───
    user_data = execute_query(
        "SELECT current_streak, last_study_date FROM students WHERE id=?",
        (student_id,), fetch=True
    )
    
    new_streak = 0
    if user_data:
        curr_streak, last_date = user_data[0]
        # Handle cases where last_date might be None or have time attached
        clean_last_date = last_date.split(' ')[0] if last_date else None
        
        if clean_last_date == yesterday_str:
            new_streak = (curr_streak or 0) + 1
        elif clean_last_date == today_str:
            new_streak = (curr_streak or 1) # Keep current, ensure at least 1
        else:
            new_streak = 1 # Start new streak
            
        execute_query(
            "UPDATE students SET current_streak=?, last_study_date=? WHERE id=?",
            (new_streak, today_str, student_id)
        )
        print(f"DEBUG: Streak Update -> Student:{student_id} | Last:{clean_last_date} | Today:{today_str} | NewStreak:{new_streak}")
    
    return jsonify({
        "message": "Log added successfully",
        "current_streak": new_streak
    })


# ---------------- UPDATE STUDY LOG ----------------
@app.route('/update_log/<int:log_id>', methods=['PUT'])
def update_log(log_id):
    data = request.json
    subject = data.get('subject')
    hours = data.get('hours')
    date = data.get('date')

    if not all([subject, hours, date]):
        return jsonify({"error": "Missing required fields"}), 400

    try:
        hours = float(hours)
        if hours <= 0:
            return jsonify({"error": "Hours must be greater than 0"}), 400
    except ValueError:
        return jsonify({"error": "Invalid hours format"}), 400

    execute_query(
        "UPDATE study_logs SET subject=?, hours=?, study_date=? WHERE id=?",
        (subject, hours, date, log_id)
    )
    return jsonify({"message": "Log updated successfully"})


# ---------------- DELETE STUDY LOG ----------------
@app.route('/delete_log/<int:log_id>', methods=['DELETE'])
def delete_log(log_id):
    execute_query("DELETE FROM study_logs WHERE id=?", (log_id,))
    return jsonify({"message": "Log deleted successfully"})


# ---------------- DELETE SUBJECT (ALL LOGS) ----------------
@app.route('/delete_subject/<int:student_id>/<string:subject_name>', methods=['DELETE'])
def delete_subject(student_id, subject_name):
    """
    Removes a subject for a student by deleting all associated study logs.
    """
    execute_query(
        "DELETE FROM study_logs WHERE student_id=? AND subject=?",
        (student_id, subject_name)
    )
    return jsonify({"message": f"Subject '{subject_name}' and its logs removed successfully"})


# ---------------- FETCH STUDY LOGS ----------------
@app.route('/logs/<int:student_id>', methods=['GET'])
def get_logs(student_id):
    logs = execute_query(
        "SELECT id, subject, hours, study_date FROM study_logs WHERE student_id=? ORDER BY study_date DESC, id DESC",
        (student_id,), fetch=True
    )
    return jsonify([
        {"id": l[0], "subject": l[1], "hours": l[2], "date": l[3]}
        for l in logs
    ])


# ---------------- DASHBOARD ----------------
@app.route('/dashboard/<int:student_id>', methods=['GET'])
def dashboard(student_id):
    total_hours = execute_query(
        "SELECT IFNULL(SUM(hours),0) FROM study_logs WHERE student_id=?",
        (student_id,), fetch=True
    )[0][0]

    subjects_covered = execute_query(
        "SELECT COUNT(DISTINCT subject) FROM study_logs WHERE student_id=?",
        (student_id,), fetch=True
    )[0][0]

    sessions_count = execute_query(
        "SELECT COUNT(*) FROM study_logs WHERE student_id=?",
        (student_id,), fetch=True
    )[0][0]

    # ─── HISTORICAL STREAK CALCULATION ───
    from datetime import datetime, timedelta
    today_str = datetime.now().strftime('%Y-%m-%d')
    yesterday_str = (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d')
    
    unique_dates = execute_query(
        "SELECT DISTINCT study_date FROM study_logs WHERE student_id=? ORDER BY study_date DESC",
        (student_id,), fetch=True
    )
    
    study_dates = [d[0].split(' ')[0] for d in unique_dates if d[0]]
    
    streak_count = 0
    if study_dates:
        # Start checking from today or yesterday
        current_check = today_str if today_str in study_dates else yesterday_str
        
        # Iteratively check backwards
        while current_check in study_dates:
            streak_count += 1
            # Move to the previous day
            check_dt = datetime.strptime(current_check, '%Y-%m-%d') - timedelta(days=1)
            current_check = check_dt.strftime('%Y-%m-%d')

    # Auto-sync the students table
    execute_query(
        "UPDATE students SET current_streak=?, last_study_date=? WHERE id=?",
        (streak_count, today_str if today_str in study_dates else (study_dates[0] if study_dates else None), student_id)
    )
    
    streak = streak_count

    total_hours   = float(total_hours)
    daily_average = round(total_hours / 30, 1) if total_hours else 0.0

    return jsonify({
        "total_hours":      round(total_hours, 1),
        "subjects_covered": subjects_covered,
        "sessions_count":   sessions_count,
        "streak":           streak,
        "daily_average":    daily_average,
    })


# ---------------- ANALYTICS ----------------
@app.route('/analytics/<int:student_id>', methods=['GET'])
def analytics(student_id):
    rows = execute_query(
        "SELECT subject, SUM(hours) FROM study_logs WHERE student_id=? GROUP BY subject",
        (student_id,), fetch=True
    )

    subject_hours = [
        {"subject": r[0], "hours": round(float(r[1]), 1)}
        for r in rows
    ]

    total_hours = sum(s["hours"] for s in subject_hours)

    top_subject = (
        max(subject_hours, key=lambda x: x["hours"])["subject"]
        if subject_hours else "N/A"
    )

    sessions_count = execute_query(
        "SELECT COUNT(*) FROM study_logs WHERE student_id=?",
        (student_id,), fetch=True
    )[0][0]

    return jsonify({
        "subject_hours":  subject_hours,
        "total_hours":    round(total_hours, 1),
        "avg_per_day":    round(total_hours / 30, 1),
        "top_subject":    top_subject,
        "sessions_count": sessions_count,
    })


# ---------------- STUDY PLANNER ----------------
@app.route('/planner/<int:student_id>', methods=['GET'])
def planner(student_id):
    # Fetch student's course
    user_info = execute_query(
        "SELECT course_name FROM students WHERE id=?",
        (student_id,), fetch=True
    )
    course_name = user_info[0][0] if user_info else None

    # 1. Fetch subjects the student is ACTUALLY studying (from logs)
    active_subj_rows = execute_query(
        "SELECT DISTINCT subject FROM study_logs WHERE student_id=?",
        (student_id,), fetch=True
    )
    active_subjects = [r[0] for r in active_subj_rows]

    # 2. If no logs yet, fall back to course subjects
    if not active_subjects:
        if course_name:
            course_subj_rows = execute_query(
                "SELECT s.subject_name FROM subjects s "
                "JOIN courses c ON s.course_id = c.id "
                "WHERE c.course_name=?",
                (course_name,), fetch=True
            )
            active_subjects = [r[0] for r in course_subj_rows]

    # 3. Last fallback
    if not active_subjects:
        active_subjects = ["General Studies", "Revision"]

    days = ["Monday", "Tuesday", "Wednesday",
            "Thursday", "Friday", "Saturday", "Sunday"]

    plan = []
    for i, day in enumerate(days):
        # Rotate through active subjects
        subject = active_subjects[i % len(active_subjects)]
        if i < 2:
            status = "completed"
        elif i == 2:
            status = "pending"
        else:
            status = "upcoming"

        plan.append({
            "day":     day,
            "subject": subject,
            "hours":   2.0,
            "status":  status,
        })

    return jsonify({"plan": plan})


@app.route('/burnout/<int:student_id>', methods=['GET'])
def burnout(student_id):
    from datetime import datetime, timedelta
    today_str   = datetime.now().strftime('%Y-%m-%d')
    week_ago_str = (datetime.now() - timedelta(days=7)).strftime('%Y-%m-%d')

    today_hours = execute_query(
        "SELECT IFNULL(SUM(hours),0) FROM study_logs WHERE study_date=? AND student_id=?",
        (today_str, student_id), fetch=True
    )[0][0]

    weekly_hours = execute_query(
        "SELECT IFNULL(SUM(hours),0) FROM study_logs WHERE student_id=? AND study_date >= ?",
        (student_id, week_ago_str), fetch=True
    )[0][0]

    today_hours  = float(today_hours)
    weekly_hours = float(weekly_hours)

    if today_hours > 8 or weekly_hours > 45:
        level   = "critical"
        score   = 90
        message = "Severe burnout risk detected. Please rest immediately."
        suggestions = [
            "Take a full day off from studying.",
            "Sleep at least 8-9 hours tonight.",
            "Do a light physical activity like a walk.",
            "Talk to a friend or family member.",
        ]
    elif today_hours > 6 or weekly_hours > 35:
        level   = "high"
        score   = 72
        message = "You are over-studying. Your brain needs rest."
        suggestions = [
            "Cap today's study to 1 more hour maximum.",
            "Take a 30-minute break right now.",
            "Avoid screens for at least 1 hour before bed.",
            "Try the Pomodoro technique tomorrow.",
        ]
    elif today_hours > 4 or weekly_hours > 25:
        level   = "medium"
        score   = 55
        message = "You're showing signs of study fatigue. Take structured breaks."
        suggestions = [
            "Follow the Pomodoro technique — 25 min study, 5 min break.",
            "Avoid studying past midnight consistently.",
            "Add a light physical activity to your daily routine.",
            "Don't skip meals while studying for exams.",
        ]
    else:
        level   = "low"
        score   = 20
        message = "You're maintaining a healthy study balance. Keep it up!"
        suggestions = [
            "Maintain your current study schedule.",
            "Consider adding 30 minutes of revision daily.",
            "Keep tracking your sessions for better insights.",
            "Stay hydrated and take short breaks regularly.",
        ]

    return jsonify({
        "burnout_status": level,
        "warning_level":  level,
        "score":          score,
        "message":        message,
        "suggestions":    suggestions,
        "today_hours":    round(today_hours, 1),
        "weekly_hours":   round(weekly_hours, 1),
    })


# ---------------- UPDATE PROFILE PIC ----------------
@app.route('/update-profile-pic', methods=['POST'])
def update_profile_pic():
    data = request.json
    student_id = data.get('student_id')
    image_data = data.get('image') # Can be base64 string or None/empty for removal

    if not student_id:
        return jsonify({"error": "Student ID is required"}), 400

    execute_query(
        "UPDATE students SET profile_pic=? WHERE id=?",
        (image_data, student_id)
    )
    return jsonify({"message": "Profile picture updated successfully"})


# ---------------- THOUGHT OF THE DAY ----------------
@app.route('/thought-of-the-day', methods=['GET'])
def thought_of_the_day():
    """
    Returns a personalized motivational thought for the student
    """
    from flask import request
    student_id = request.args.get('student_id')
    thought = get_thought_of_the_day(student_id)
    return jsonify(thought)


# ---------------- PROFILE ----------------
@app.route('/profile/<int:student_id>', methods=['GET'])
def profile(student_id):
    user = execute_query(
        "SELECT name, email, education_type, course_name, profile_pic FROM students WHERE id=?",
        (student_id,), fetch=True
    )
    if not user:
        return jsonify({"error": "User not found"}), 404

    subjects_rows = execute_query(
        "SELECT DISTINCT subject FROM study_logs WHERE student_id=?",
        (student_id,), fetch=True
    )
    subjects = [r[0] for r in subjects_rows] if subjects_rows else []

    return jsonify({
        "name":       user[0][0],
        "email":      user[0][1],
        "student_id": f"STU-{student_id:03d}",
        "joined":     None,
        "education_type": user[0][2] or "N/A",
        "course_name":    user[0][3] or "N/A",
        "profile_pic":    user[0][4],
        "subjects":       subjects,
    })


# ---------------- ML PREDICTION ----------------
@app.route('/predict/<int:student_id>', methods=['GET'])
def predict(student_id):

    # Fetch subject-wise hours from DB (keep original casing)
    subject_hours = execute_query(
        "SELECT subject, IFNULL(SUM(hours),0) FROM study_logs WHERE student_id=? GROUP BY subject",
        (student_id,), fetch=True
    )

    # Build hours dict with lowercase keys + original name map
    hours_dict = {}
    original_name_map = {}
    for subj, hrs in subject_hours:
        hours_dict[subj.lower()] = float(hrs)
        original_name_map[subj.lower()] = subj   # e.g. "oop" → "OOP"

    total_hours = sum(hours_dict.values())

    # ── New User Guard ────────────────────────────────────────────────
    if total_hours == 0:
        return jsonify({
            "new_user":        True,
            "predicted_grade": None,
            "confidence":      None,
            "focus_subject":   None,
            "risk_level":      None,
            "reasons":         [],
            "suggestions":     ["Add your first study log to get AI insights!"],
            "study_summary":   {"total_hours": 0, "daily_hours": 0,
                                "attendance_est": 0, "subject_breakdown": []}
        })

    # Smart days-active calculation
    oldest_log = execute_query(
        "SELECT MIN(study_date) FROM study_logs WHERE student_id=?",
        (student_id,), fetch=True
    )[0][0]

    from datetime import datetime
    if oldest_log:
        start_date  = datetime.strptime(oldest_log, "%Y-%m-%d")
        days_active = (datetime.now() - start_date).days + 1
    else:
        days_active = 1

    daily_hours = round(total_hours / days_active, 1) if total_hours > 0 else 1.0

    def hours_to_score(h_val):
        if h_val is None or h_val == 0:
            return 70.0
        return round(min(95, 40 + (h_val * 12)), 1)

    math_h  = hours_dict.get("maths")    or hours_dict.get("mathematics")
    sci_h   = hours_dict.get("science")  or hours_dict.get("computer science") or \
              hours_dict.get("physics")  or hours_dict.get("chemistry")
    eng_h   = hours_dict.get("english")  or hours_dict.get("hindi") or hours_dict.get("history")

    # Fairer attendance: new students start at 80%, not 60%
    attendance_est = round(min(95, max(80, 75 + total_hours * 2)), 1)

    student_data = {
        "age":                   16,
        "gender":                "male",
        "school_type":           "public",
        "parent_education":      "graduate",
        "study_hours":           daily_hours,
        "attendance_percentage": attendance_est,
        "internet_access":       "yes",
        "travel_time":           "15-30 min",
        "extra_activities":      "no",
        "study_method":          "self-study",
        "math_score":            hours_to_score(math_h),
        "science_score":         hours_to_score(sci_h),
        "english_score":         hours_to_score(eng_h),
    }

    for subj, hrs in hours_dict.items():
        student_data[f"custom_{subj}_score"] = hours_to_score(hrs)

    result = ml_predict(student_data, loader=loader)

    # Restore original casing for focus_subject (e.g. "Oop" → "OOP")
    raw_focus     = result.get("focus_subject") or ""
    focus_display = original_name_map.get(raw_focus.lower(), raw_focus)

    subject_breakdown = [
        {
            "name":  original_name_map.get(subj, subj),
            "score": hours_to_score(hrs),
            "hours": round(hrs, 1)
        }
        for subj, hrs in hours_dict.items()
    ]

    return jsonify({
        "predicted_grade": result.get("predicted_grade"),
        "confidence":      result.get("confidence"),
        "focus_subject":   focus_display,
        "risk_level":      result.get("risk_level"),
        "reasons":         result.get("reasons"),
        "suggestions":     result.get("suggestions"),
        "study_summary": {
            "total_hours":       round(total_hours, 1),
            "daily_hours":       daily_hours,
            "attendance_est":    attendance_est,
            "subject_breakdown": subject_breakdown
        }
    })


# ---------------- RUN ----------------
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0")