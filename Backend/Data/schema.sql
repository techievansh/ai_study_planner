-- Create Database (run once)
CREATE DATABASE study_planner;
-- Connect to the database (run in psql or your SQL client)

-- ---------------- STUDENTS TABLE ----------------
CREATE TABLE students (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------- STUDY LOGS TABLE ----------------
CREATE TABLE study_logs (
    id SERIAL PRIMARY KEY,
    student_id INT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    hours INT CHECK (hours > 0),
    study_date DATE NOT NULL,

    CONSTRAINT fk_student
        FOREIGN KEY(student_id)
        REFERENCES students(id)
        ON DELETE CASCADE
);

-- ---------------- INDEXES (for faster queries) ----------------
CREATE INDEX idx_student_id ON study_logs(student_id);
CREATE INDEX idx_study_date ON study_logs(study_date);