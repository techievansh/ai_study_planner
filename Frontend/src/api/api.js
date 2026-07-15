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
export const getNotifications = (studentId) => api.get(`/notifications/${studentId}?t=${new Date().getTime()}`);
export const markNotificationAsRead = (id) => api.patch(`/notifications/${id}/read`);
export const deleteNotification = (id) => api.delete(`/notifications/${id}`);

// ─── Log Routes ───────────────────────────────────────────────
export const addLog = (data) => api.post("/add_log", data);
export const updateLog = (logId, data) => api.put(`/update_log/${logId}`, data);
export const deleteLog = (logId) => api.delete(`/delete_log/${logId}`);
export const deleteSubject = (studentId, subjectName) => api.delete(`/delete_subject/${studentId}/${subjectName}`);
export const updateProfilePic = (data) => api.post("/update-profile-pic", data);

// ─── TrackMyStudy Upgraded API Routes ─────────────────────────
export const getHeatmap = (studentId) => api.get(`/heatmap/${studentId}`);
export const getInsights = (studentId) => api.get(`/insights/${studentId}`);
export const getAchievements = (studentId) => api.get(`/achievements/${studentId}`);
export const getGoals = (studentId) => api.get(`/goals/${studentId}`);
export const getEvents = (studentId) => api.get(`/events/${studentId}`);
export const addEvent = (studentId, data) => api.post(`/events/${studentId}`, data);
export const deleteEvent = (eventId) => api.delete(`/events/delete/${eventId}`);
export const sendChatMessage = (data) => api.post(`/chat`, data);
export const getPredictionTimeline = (studentId) => api.get(`/predict_timeline/${studentId}`);
export const getRankings = (studentId) => api.get(`/rankings/${studentId}`);
export const getPlannerSuggestions = (studentId) => api.get(`/planner_suggestions/${studentId}`);
export const getLearningTip = () => api.get(`/learning_tip`);
export const getMlMetrics = () => api.get(`/ml_metrics`);

export const getEducationTypes = () => api.get("/education-types");
export const getCourses = (type) => api.get(`/courses/${type}`);
export const getSubjects = (course) => api.get(`/subjects/${course}`);

export const getThought = (studentId) => api.get(`/thought-of-the-day?student_id=${studentId}`);

// ─── SaaS Modules Upgraded Endpoints ─────────────────────────
export const getNotes = (studentId) => api.get(`/notes/${studentId}`);
export const addNote = (studentId, data) => api.post(`/notes/${studentId}`, data);
export const updateNote = (noteId, data) => api.put(`/notes/update/${noteId}`, data);
export const deleteNote = (noteId) => api.delete(`/notes/delete/${noteId}`);

export const generateQuiz = (studentId, data) => api.post(`/quiz/generate/${studentId}`, data);
export const saveQuiz = (studentId, data) => api.post(`/quiz/save/${studentId}`, data);
export const getQuizAnalytics = (studentId) => api.get(`/quiz/analytics/${studentId}`);
export const getQuizHistory = (studentId) => api.get(`/quiz/history/${studentId}`);

export const getCareerRecommendation = (studentId) => api.get(`/career/recommend/${studentId}`);
export const getActivities = (studentId) => api.get(`/activities/${studentId}`);

export const startStudySession = (data) => api.post("/study_sessions/start", data);
export const stopStudySession = (data) => api.post("/study_sessions/stop", data);

export default api;