import requests
import json
import time
import random

BASE_URL = "http://127.0.0.1:5000"

def log_test(name, success, message=""):
    status = "PASS" if success else "FAIL"
    print(f"[{status}] {name}: {message}")

def test_api_status():
    try:
        r = requests.get(f"{BASE_URL}/")
        log_test("API Status", r.status_code == 200, r.json().get('message', ''))
        return r.status_code == 200
    except Exception as e:
        log_test("API Status", False, str(e))
        return False

def test_signup_login():
    email = f"tester_{random.randint(1000, 9999)}@example.com"
    password = "password123"
    secret = "Blueberry"
    
    # 1. Signup
    signup_data = {
        "name": "Alpha Tester",
        "email": email,
        "password": password,
        "secret_word": secret,
        "education_type": "College",
        "course_name": "B.Tech AIML"
    }
    
    try:
        r = requests.post(f"{BASE_URL}/signup", json=signup_data)
        if r.status_code != 201:
            log_test("Signup", False, r.text)
            return None
        
        student_id = r.json().get('student_id')
        log_test("Signup", True, f"Student ID: {student_id}")
        
        # 2. Login
        login_data = {"email": email, "password": password}
        r = requests.post(f"{BASE_URL}/login", json=login_data)
        if r.status_code == 200:
            log_test("Login", True)
            return student_id
        else:
            log_test("Login", False, r.text)
            return None
            
    except Exception as e:
        log_test("Auth Flow", False, str(e))
        return None

def test_features(student_id):
    if not student_id: return
    
    # 1. Add Log
    log_data = {
        "student_id": student_id,
        "subject": "Python",
        "hours": 2.5,
        "date": "2026-04-21"
    }
    try:
        r = requests.post(f"{BASE_URL}/add_log", json=log_data)
        log_test("Add Study Log", r.status_code == 200, r.json().get('message', ''))
    except Exception as e:
        log_test("Add Study Log", False, str(e))

    # 2. Add another log for different subject
    log_data2 = {
        "student_id": student_id,
        "subject": "ML",
        "hours": 1.5,
        "date": "2026-04-20"
    }
    requests.post(f"{BASE_URL}/add_log", json=log_data2)

    # 3. Dashboard
    try:
        r = requests.get(f"{BASE_URL}/dashboard/{student_id}")
        data = r.json()
        log_test("Dashboard Data", r.status_code == 200, f"Hours: {data.get('total_hours')}, Streak: {data.get('streak')}")
    except Exception as e:
        log_test("Dashboard Data", False, str(e))

    # 4. Analytics
    try:
        r = requests.get(f"{BASE_URL}/analytics/{student_id}")
        log_test("Analytics", r.status_code == 200)
    except Exception as e:
        log_test("Analytics", False, str(e))

    # 5. Prediction
    try:
        r = requests.get(f"{BASE_URL}/predict/{student_id}")
        data = r.json()
        log_test("AI Prediction", r.status_code == 200, f"Grade: {data.get('predicted_grade')}, Risk: {data.get('risk_level')}")
    except Exception as e:
        log_test("AI Prediction", False, str(e))

    # 6. Burnout
    try:
        r = requests.get(f"{BASE_URL}/burnout/{student_id}")
        data = r.json()
        log_test("Burnout Check", r.status_code == 200, f"Status: {data.get('burnout_status')}")
    except Exception as e:
        log_test("Burnout Check", False, str(e))

    # 7. Thought of the Day
    try:
        r = requests.get(f"{BASE_URL}/thought-of-the-day", params={"student_id": student_id})
        log_test("Thought of the Day", r.status_code == 200)
    except Exception as e:
        log_test("Thought of the Day", False, str(e))

def test_reset_password():
    email = "shama_reset@gmail.com"
    secret = "MagicWord"
    
    # Signup with mixed case
    requests.post(f"{BASE_URL}/signup", json={
        "name": "Shama Reset", "email": email, "password": "old", "secret_word": secret,
        "education_type": "College", "course_name": "BCA"
    })
    
    # Reset with mixed case and spaces
    reset_data = {
        "email": "  SHama_reset@gmail.com  ",
        "secret_word": " magicWORD ",
        "new_password": "new_password_123"
    }
    try:
        r = requests.post(f"{BASE_URL}/reset-password", json=reset_data)
        log_test("Reset Password (Robustness)", r.status_code == 200, r.json().get('message', r.text))
    except Exception as e:
        log_test("Reset Password (Robustness)", False, str(e))

if __name__ == "__main__":
    print("Starting Alpha Testing Sequence...")
    if test_api_status():
        sid = test_signup_login()
        if sid:
            test_features(sid)
            test_reset_password()
    print("\nAlpha Testing Finished.")
