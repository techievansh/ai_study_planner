// ─── App Info ─────────────────────────────────────────────────
export const APP_NAME = "TrackMyStudy";
export const APP_TAGLINE = "Smart Planning. Better Results.";

// ─── Navigation Links ─────────────────────────────────────────
export const NAV_LINKS = [
  { label: "Dashboard", path: "/dashboard", icon: "LayoutDashboard" },
  { label: "Focus Mode", path: "/focus-mode", icon: "Timer" },
  { label: "Add Log", path: "/add-log", icon: "PlusCircle" },
  { label: "Calendar", path: "/calendar", icon: "CalendarDays" },
  { label: "Notes", path: "/notes", icon: "BookOpen" },
  { label: "Resume Builder", path: "/resume-builder", icon: "UserCircle" },
  { label: "Attendance Predictor", path: "/attendance-predictor", icon: "CalendarDays" },
  { label: "Analytics", path: "/analytics", icon: "BarChart2" },
  { label: "Planner", path: "/planner", icon: "BookOpen" },
  { label: "Burnout", path: "/burnout", icon: "Flame" },
  { label: "Prediction", path: "/prediction", icon: "Sparkles" },
  { label: "Profile", path: "/profile", icon: "UserCircle" },
];

// ─── Risk Levels ──────────────────────────────────────────────
export const RISK_LEVELS = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
};

// ─── Grade Options ────────────────────────────────────────────
export const GRADE_ORDER = ["A+", "A", "B+", "B", "C+", "C", "D", "F"];

// ─── Subject List (for AddLog dropdown) ──────────────────────
export const SUBJECTS = [
  "Mathematics",
  "Science",
  "English",
  "History",
  "Geography",
  "Computer Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Other",
];

// ─── Mock Fallback Data ───────────────────────────────────────
export const MOCK_DASHBOARD = {
  total_hours: 42.5,
  daily_average: 3.2,
  streak: 7,
  subjects_covered: 5,
};

export const MOCK_PREDICTION = {
  predicted_grade: "B+",
  confidence: 78,
  risk_level: "medium",
  focus_subject: "Mathematics",
  reasons: [
    "Irregular study pattern detected",
    "Low hours logged for Mathematics",
    "Good performance in English",
  ],
  suggestions: [
    "Increase daily study to at least 4 hours",
    "Focus on Mathematics problem sets",
    "Take short breaks every 45 minutes",
  ],
  study_summary: {
    total_hours: 42.5,
    daily_hours: 3.2,
    math_score: 68,
    science_score: 74,
    english_score: 82,
    attendance_est: 85,
  },
};