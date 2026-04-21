import sqlite3
import os

DB_PATH = os.path.join(os.getcwd(), "Backend", "services", "study_planner.db")

def check_streak():
    if not os.path.exists(DB_PATH):
        print(f"Database not found at {DB_PATH}")
        return

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    
    try:
        cur.execute("SELECT name, current_streak, last_study_date FROM students")
        rows = cur.fetchall()
        print("\n--- STUDENT STREAK DATA ---")
        for row in rows:
            print(f"Name: {row[0]} | Streak: {row[1]} | Last Study: {row[2]}")
        print("---------------------------\n")
    except Exception as e:
        print(f"Error checking streak: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    check_streak()
