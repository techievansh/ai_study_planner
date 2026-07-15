import { createContext, useState, useEffect } from "react";

// ─── Create Context ───────────────────────────────────────────
export const AuthContext = createContext(null);

// ─── Provider Component ───────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount: restore session from localStorage
  useEffect(() => {
    const storedId = localStorage.getItem("student_id");
    const storedName = localStorage.getItem("student_name");
    const storedPic = localStorage.getItem("student_pic");
    const storedCourse = localStorage.getItem("student_course");
    const storedEducationType = localStorage.getItem("student_education_type");

    if (storedId) {
      setStudent({
        id: storedId,
        name: storedName || "Student",
        profile_pic: storedPic || null,
        course_name: storedCourse || null,
        education_type: storedEducationType || null,
      });
    }
    setLoading(false);
  }, []);

  // Called after successful login/signup
  const login = (studentId, studentName = "Student", profilePic = null, courseName = null, educationType = null) => {
    localStorage.setItem("student_id", studentId);
    localStorage.setItem("student_name", studentName);
    if (profilePic) localStorage.setItem("student_pic", profilePic);
    else localStorage.removeItem("student_pic");
    if (courseName) localStorage.setItem("student_course", courseName);
    else localStorage.removeItem("student_course");
    if (educationType) localStorage.setItem("student_education_type", educationType);
    else localStorage.removeItem("student_education_type");

    setStudent({ id: studentId, name: studentName, profile_pic: profilePic, course_name: courseName, education_type: educationType });
  };

  // Helper to update student data without full login
  const updateStudentData = (newData) => {
    setStudent(prev => {
      const updated = { ...prev, ...newData };
      if (updated.name) localStorage.setItem("student_name", updated.name);
      if (updated.profile_pic) localStorage.setItem("student_pic", updated.profile_pic);
      if (updated.course_name) localStorage.setItem("student_course", updated.course_name);
      if (updated.education_type) localStorage.setItem("student_education_type", updated.education_type);
      return updated;
    });
  };

  // Called on logout
  const logout = () => {
    localStorage.removeItem("student_id");
    localStorage.removeItem("student_name");
    localStorage.removeItem("student_pic");
    localStorage.removeItem("student_course");
    localStorage.removeItem("student_education_type");
    setStudent(null);
  };

  return (
    <AuthContext.Provider value={{ student, login, logout, loading, updateStudentData }}>
      {children}
    </AuthContext.Provider>
  );
};