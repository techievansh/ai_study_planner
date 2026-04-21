import requests
import json
import time

BASE_URL = "http://127.0.0.1:5000"

def test_thought_of_the_day():
    print("\n--- Testing Thought of the Day ---")
    try:
        response = requests.get(f"{BASE_URL}/thought-of-the-day")
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"Thought: \"{data['thought_text']}\" - {data['author']}")
            return data
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")
    return None

def test_full_auth_flow():
    print("\n--- Testing Full Auth Flow (Signup -> Login -> Reset -> Login) ---")
    
    test_email = "alpha_tester_new@example.com"
    test_password = "password123"
    test_secret = "Blueberry"
    new_password = "newpassword456"
    
    # 1. Signup
    print("Step 1: Signup...")
    signup_data = {
        "name": "Alpha Tester", 
        "email": test_email, 
        "password": test_password,
        "secret_word": test_secret
    }
    try:
        r = requests.post(f"{BASE_URL}/signup", json=signup_data)
        print(f"Signup Status: {r.status_code}")
        print(f"Signup Response: {r.json()}")
    except Exception as e:
        print(f"Signup Exception: {e}")
        return

    # 2. Login (Old Password)
    print("\nStep 2: Login with old password...")
    login_data = {"email": test_email, "password": test_password}
    try:
        r = requests.post(f"{BASE_URL}/login", json=login_data)
        print(f"Login Status: {r.status_code}")
        if r.status_code == 200:
            print("SUCCESS: Login with old password worked.")
        else:
            print(f"FAIL: Login failed: {r.json()}")
    except Exception as e:
        print(f"Login Exception: {e}")

    # 3. Forgot Password / Reset
    print("\nStep 3: Resetting password using secret word...")
    reset_data = {
        "email": test_email,
        "secret_word": test_secret,
        "new_password": new_password
    }
    try:
        r = requests.post(f"{BASE_URL}/reset-password", json=reset_data)
        print(f"Reset Status: {r.status_code}")
        print(f"Reset Response: {r.json()}")
    except Exception as e:
        print(f"Reset Exception: {e}")

    # 4. Login with New Password
    print("\nStep 4: Login with new password...")
    login_data_new = {"email": test_email, "password": new_password}
    try:
        r = requests.post(f"{BASE_URL}/login", json=login_data_new)
        print(f"Login Status: {r.status_code}")
        if r.status_code == 200:
            print("SUCCESS: Login with NEW password worked!")
        else:
            print(f"FAIL: Login with new password failed: {r.json()}")
    except Exception as e:
        print(f"Login Exception: {e}")

if __name__ == "__main__":
    print("Starting Comprehensive Alpha Testing...")
    
    # Check if backend is alive
    try:
        requests.get(BASE_URL)
    except:
        print(f"ERROR: Backend is not running at {BASE_URL}. Please start it first!")
        exit(1)

    # 1. Test Thought of the Day
    test_thought_of_the_day()
    
    # 2. Test Auth Flow
    test_full_auth_flow()
    
    print("\nAlpha Testing Complete.")
