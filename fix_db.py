import sqlite3
import os

DB_PATH = 'Backend/services/study_planner.db'

def fix():
    if not os.path.exists(DB_PATH):
        print("Database not found. Starting Backend should create it.")
        return

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    # Re-trigger course population if empty
    cur.execute("SELECT COUNT(*) FROM courses")
    count = cur.fetchone()[0]
    print(f"Current course count: {count}")

    if count == 0:
        print("Populating courses...")
        courses_data = [
            ('School', 'Class 9'),
            ('School', 'Class 10'),
            ('School', 'Class 11 Science'),
            ('School', 'Class 11 Commerce'),
            ('School', 'Class 12 Science'),
            ('School', 'Class 12 Commerce'),
            ('College', 'B.Tech AIML'),
            ('College', 'BCA'),
            ('College', 'BBA'),
            ('College', 'BCom'),
            ('College', 'MCA'),
            ('College', 'MBA')
        ]
        cur.executemany("INSERT INTO courses (education_type, course_name) VALUES (?, ?)", courses_data)
        
        # Subjects
        subjects_data = {
            'Class 9': ['English', 'Hindi', 'Maths', 'Science', 'Social Science'],
            'Class 10': ['English', 'Hindi', 'Maths', 'Science', 'Social Science'],
            'Class 11 Science': ['English', 'Physics', 'Chemistry', 'Maths', 'Biology'],
            'Class 11 Commerce': ['English', 'Accountancy', 'Business Studies', 'Economics'],
            'Class 12 Science': ['English', 'Physics', 'Chemistry', 'Maths', 'Biology'],
            'Class 12 Commerce': ['English', 'Accountancy', 'Business Studies', 'Economics'],
            'B.Tech AIML': ['Mathematics', 'Python', 'OOP', 'DBMS', 'CN', 'ML'],
            'BCA': ['C Programming', 'Data Structures', 'Web Tech', 'OS', 'Networking'],
            'BBA': ['Management', 'Marketing', 'Finance', 'HR', 'Business Law'],
            'BCom': ['Accounting', 'Audit', 'Taxation', 'Economics', 'Banking'],
            'MCA': ['Java', 'Software Engineering', 'Cloud Computing', 'AI', 'Big Data'],
            'MBA': ['Strategic Management', 'Operations', 'Finance', 'Marketing', 'Leadership']
        }

        for course, subjects in subjects_data.items():
            cur.execute("SELECT id FROM courses WHERE course_name=?", (course,))
            row = cur.fetchone()
            if row:
                course_id = row[0]
                for subj in subjects:
                    cur.execute("INSERT INTO subjects (course_id, subject_name) VALUES (?, ?)", (course_id, subj))
        print("Courses and subjects populated successfully.")

    # Also reset shama@gmail.com password to '1234567890' for testing
    from werkzeug.security import generate_password_hash
    hashed_pw = generate_password_hash('1234567890')
    cur.execute("UPDATE students SET password=?, secret_word='allo' WHERE email='shama@gmail.com'", (hashed_pw,))
    if cur.rowcount > 0:
        print("Updated shama@gmail.com password to '1234567890'")
    else:
        print("User shama@gmail.com not found, skipping password reset.")

    conn.commit()
    conn.close()
    print("Optimization complete.")

if __name__ == "__main__":
    fix()
