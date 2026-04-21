import sqlite3
import os

DB_PATH = 'Backend/services/study_planner.db'
if not os.path.exists(DB_PATH):
    print(f"Error: {DB_PATH} not found")
else:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("SELECT email, secret_word FROM students WHERE email='shama@gmail.com'")
    row = cur.fetchone()
    if row:
        print(f"User: {row[0]}, Secret Word: '{row[1]}'")
    else:
        print("User not found")
    conn.close()
