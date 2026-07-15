import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, LogIn } from "lucide-react";
import { loginUser } from "../api/api";
import useAuth from "../hooks/useAuth";
import { APP_NAME, APP_TAGLINE } from "../utils/constants";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm]         = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await loginUser(form);
      const { student_id, name, profile_pic, education_type, course_name } = res.data;
      login(student_id, name, profile_pic, course_name, education_type);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err?.response?.data?.message || "Invalid credentials. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-4xl font-display font-extrabold text-teal-400 tracking-tight"
          >
            {APP_NAME}
          </motion.h1>
          <p className="text-slate-400 font-body text-sm mt-1">{APP_TAGLINE}</p>
        </div>

        {/* Card */}
        <div className="bg-navy-800/80 border border-navy-600/60 rounded-3xl
          p-8 backdrop-blur-md shadow-2xl">
          <h2 className="text-xl font-display font-semibold text-white mb-6">
            Welcome back 👋
          </h2>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border
                border-red-500/30 text-red-400 text-sm font-body"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                  text-slate-500 pointer-events-none" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="you@example.com"
                  className="w-full bg-navy-700/60 border border-navy-600 rounded-xl
                    pl-10 pr-4 py-3 text-sm font-body text-white placeholder-slate-600
                    focus:outline-none focus:border-teal-500/60 focus:ring-1
                    focus:ring-teal-500/30 transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                  text-slate-500 pointer-events-none" />
                <input
                  type={showPass ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                  className="w-full bg-navy-700/60 border border-navy-600 rounded-xl
                    pl-10 pr-10 py-3 text-sm font-body text-white placeholder-slate-600
                    focus:outline-none focus:border-teal-500/60 focus:ring-1
                    focus:ring-teal-500/30 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2
                    text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs font-body text-teal-500 hover:text-teal-400
                    hover:underline transition-all mt-1"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.97 }}
              className="mt-2 w-full flex items-center justify-center gap-2
                bg-teal-500 hover:bg-teal-400 disabled:opacity-50 disabled:cursor-not-allowed
                text-navy-900 font-display font-bold py-3 rounded-xl
                transition-colors duration-200 shadow-lg shadow-teal-500/20"
            >
              {loading ? (
                <span className="animate-spin w-4 h-4 border-2 border-navy-900
                  border-t-transparent rounded-full" />
              ) : (
                <>
                  <LogIn size={17} />
                  Sign In
                </>
              )}
            </motion.button>
          </form>

          {/* Footer */}
          <p className="text-center text-sm font-body text-slate-500 mt-6">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="text-teal-400 hover:text-teal-300 font-medium transition-colors"
            >
              Sign up
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;