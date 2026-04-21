import axios from "axios";

// ─── Base URL ────────────────────────────────────────────────
// ─── Base URL (Dynamic for local & production) ──────────────────────────
const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ─── Auth Routes ─────────────────────────────────────────────
export const loginUser = (data) => api.post("/login", data);
export const signupUser = (data) => api.post("/signup", data);
export const resetPassword = (data) => api.post("/reset-password", data);

// ─── Student Routes ───────────────────────────────────────────
export const getDashboard = (studentId) => api.get(`/dashboard/${studentId}?t=${Date.now()}`);
export const getAnalytics = (studentId) => api.get(`/analytics/${studentId}?t=${Date.now()}`);
export const getPlanner = (studentId) => api.get(`/planner/${studentId}?t=${Date.now()}`);
export const getBurnout = (studentId) => api.get(`/burnout/${studentId}?t=${Date.now()}`);
export const getProfile = (studentId) => api.get(`/profile/${studentId}?t=${new Date().getTime()}`);
export const getPrediction = (studentId) => api.get(`/predict/${studentId}?t=${new Date().getTime()}`);
export const getLogs = (studentId) => api.get(`/logs/${studentId}?t=${new Date().getTime()}`);

// ─── Log Routes ───────────────────────────────────────────────
export const addLog = (data) => api.post("/add_log", data);
export const updateLog = (logId, data) => api.put(`/update_log/${logId}`, data);
export const deleteLog = (logId) => api.delete(`/delete_log/${logId}`);
export const deleteSubject = (studentId, subjectName) => api.delete(`/delete_subject/${studentId}/${subjectName}`);
export const updateProfilePic = (data) => api.post("/update-profile-pic", data);

export const getEducationTypes = () => api.get("/education-types");
export const getCourses = (type) => api.get(`/courses/${type}`);
export const getSubjects = (course) => api.get(`/subjects/${course}`);

export const getThought = (studentId) => api.get(`/thought-of-the-day?student_id=${studentId}`);

export default api;