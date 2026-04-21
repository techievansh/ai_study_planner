import sqlite3
import os

# Use SQLite for simplicity
DB_PATH = os.path.join(os.path.dirname(__file__), "study_planner.db")


def init_database():
    """
    Initialize the database and create tables if they don't exist
    """
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    # Create students table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            secret_word TEXT,
            education_type TEXT,
            course_name TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            current_streak INTEGER DEFAULT 0,
            last_study_date TEXT
        )
    ''')

    # Migration for existing students table
    try:
        cur.execute("ALTER TABLE students ADD COLUMN secret_word TEXT")
    except sqlite3.OperationalError:
        pass
    try:
        cur.execute("ALTER TABLE students ADD COLUMN education_type TEXT")
    except sqlite3.OperationalError:
        pass
    try:
        cur.execute("ALTER TABLE students ADD COLUMN course_name TEXT")
    except sqlite3.OperationalError:
        pass
    try:
        cur.execute("ALTER TABLE students ADD COLUMN profile_pic TEXT")
    except sqlite3.OperationalError:
        pass
    try:
        cur.execute("ALTER TABLE students ADD COLUMN current_streak INTEGER DEFAULT 0")
    except sqlite3.OperationalError:
        pass
    try:
        cur.execute("ALTER TABLE students ADD COLUMN last_study_date TEXT")
    except sqlite3.OperationalError:
        pass

    # Create study_logs table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS study_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            subject TEXT NOT NULL,
            hours INTEGER CHECK (hours > 0),
            study_date DATE NOT NULL,
            FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
        )
    ''')

    # Create daily_thoughts table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS daily_thoughts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            thought_text TEXT NOT NULL,
            author TEXT NOT NULL,
            thought_date DATE UNIQUE NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Create courses table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS courses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            education_type TEXT NOT NULL,
            course_name TEXT NOT NULL
        )
    ''')

    # Create subjects table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS subjects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            course_id INTEGER NOT NULL,
            subject_name TEXT NOT NULL,
            FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE
        )
    ''')

    # Populate Courses if empty
    cur.execute("SELECT COUNT(*) FROM courses")
    if cur.fetchone()[0] == 0:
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

        # Populate Subjects based on courses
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
            course_id = cur.fetchone()[0]
            for subj in subjects:
                cur.execute("INSERT INTO subjects (course_id, subject_name) VALUES (?, ?)", (course_id, subj))

    # Create indexes
    cur.execute("CREATE INDEX IF NOT EXISTS idx_student_id ON study_logs(student_id)")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_study_date ON study_logs(study_date)")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_thought_date ON daily_thoughts(thought_date)")

    conn.commit()
    conn.close()


def get_connection():
    """
    Create and return a new database connection
    """
    conn = sqlite3.connect(DB_PATH)
    return conn


def execute_query(query, params=None, fetch=False):
    """
    Common function to execute queries
    """
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(query, params or ())

    if fetch:
        result = cur.fetchall()
    else:
        conn.commit()
        result = None

    cur.close()
    conn.close()
    return result
