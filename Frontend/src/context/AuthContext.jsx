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

    if (storedId) {
      setStudent({ 
        id: storedId, 
        name: storedName || "Student",
        profile_pic: storedPic || null
      });
    }
    setLoading(false);
  }, []);

  // Called after successful login/signup
  const login = (studentId, studentName = "Student", profilePic = null) => {
    localStorage.setItem("student_id", studentId);
    localStorage.setItem("student_name", studentName);
    if (profilePic) localStorage.setItem("student_pic", profilePic);
    else localStorage.removeItem("student_pic");
    
    setStudent({ id: studentId, name: studentName, profile_pic: profilePic });
  };

  // Helper to update student data without full login
  const updateStudentData = (newData) => {
    setStudent(prev => {
        const updated = { ...prev, ...newData };
        if (updated.name) localStorage.setItem("student_name", updated.name);
        if (updated.profile_pic) localStorage.setItem("student_pic", updated.profile_pic);
        return updated;
    });
  };

  // Called on logout
  const logout = () => {
    localStorage.removeItem("student_id");
    localStorage.removeItem("student_name");
    localStorage.removeItem("student_pic");
    setStudent(null);
  };

  return (
    <AuthContext.Provider value={{ student, login, logout, loading, updateStudentData }}>
      {children}
    </AuthContext.Provider>
  );
};