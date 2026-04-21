import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";

import Login          from "./pages/Login";
import Signup         from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard      from "./pages/Dashboard";
import AddLog         from "./pages/AddLog";
import Analytics      from "./pages/Analytics";
import Planner        from "./pages/Planner";
import Burnout        from "./pages/Burnout";
import Profile        from "./pages/Profile";
import Prediction     from "./pages/Prediction";

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login"           element={<Login />}  />
          <Route path="/signup"          element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Protected — wrapped in MainLayout */}
          <Route element={<MainLayout />}>
            <Route path="/dashboard"  element={<Dashboard />}  />
            <Route path="/add-log"    element={<AddLog />}     />
            <Route path="/analytics"  element={<Analytics />}  />
            <Route path="/planner"    element={<Planner />}    />
            <Route path="/burnout"    element={<Burnout />}    />
            <Route path="/profile"    element={<Profile />}    />
            <Route path="/prediction" element={<Prediction />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;