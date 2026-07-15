import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";

// ─── Lazy-loaded Pages ───────────────────────────────────────────
const Login          = lazy(() => import("./pages/Login"));
const Signup         = lazy(() => import("./pages/Signup"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Dashboard      = lazy(() => import("./pages/Dashboard"));
const AddLog         = lazy(() => import("./pages/AddLog"));
const Analytics      = lazy(() => import("./pages/Analytics"));
const Planner        = lazy(() => import("./pages/Planner"));
const Burnout        = lazy(() => import("./pages/Burnout"));
const Profile        = lazy(() => import("./pages/Profile"));
const Prediction     = lazy(() => import("./pages/Prediction"));
const FocusMode      = lazy(() => import("./pages/FocusMode"));
const Calendar       = lazy(() => import("./pages/Calendar"));
const Notes          = lazy(() => import("./pages/Notes"));
const ResumeBuilder  = lazy(() => import("./pages/ResumeBuilder"));
const AttendancePredictor = lazy(() => import("./pages/AttendancePredictor"));

// ─── Minimal Fallback Loader ─────────────────────────────────────
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-navy-900">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
      <p className="text-xs text-slate-500 font-body font-medium tracking-widest uppercase">Loading</p>
    </div>
  </div>
);

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public */}
            <Route path="/login"           element={<Login />}  />
            <Route path="/signup"          element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Fullscreen focus mode */}
            <Route path="/focus-mode"      element={<FocusMode />} />

            {/* Protected — wrapped in MainLayout */}
            <Route element={<MainLayout />}>
              <Route path="/dashboard"  element={<Dashboard />}  />
              <Route path="/add-log"    element={<AddLog />}     />
              <Route path="/analytics"  element={<Analytics />}  />
              <Route path="/planner"    element={<Planner />}    />
              <Route path="/burnout"    element={<Burnout />}    />
              <Route path="/profile"    element={<Profile />}    />
              <Route path="/prediction" element={<Prediction />} />
              <Route path="/calendar"   element={<Calendar />}   />
              <Route path="/notes"      element={<Notes />}      />
              <Route path="/resume-builder" element={<ResumeBuilder />} />
              <Route path="/attendance-predictor" element={<AttendancePredictor />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;