import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, Key, ArrowLeft, RefreshCw } from "lucide-react";
import { resetPassword } from "../api/api";
import { APP_NAME, APP_TAGLINE } from "../utils/constants";

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    secret_word: "",
    new_password: "",
    confirm_password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.new_password !== form.confirm_password) {
      setError("Passwords do not match");
      return;
    }

    if (form.new_password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);

    try {
      const res = await resetPassword(form);
      setSuccess("Password reset successfully! Redirecting to login...");
      setTimeout(() => navigate("/login"), 3000);
    } catch (err) {
      setError(
        err?.response?.data?.error || "Reset failed. Please verify your details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-3xl opacity-20" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <h1 className="text-4xl font-display font-extrabold text-teal-400 tracking-tight">
            {APP_NAME}
          </h1>
          <p className="text-slate-400 font-body text-sm mt-1">{APP_TAGLINE}</p>
        </div>

        <div className="bg-navy-800/80 border border-navy-600/60 rounded-3xl p-8 backdrop-blur-md shadow-2xl">
          <Link to="/login" className="inline-flex items-center gap-2 text-teal-400 text-xs hover:text-teal-300 transition-colors mb-6 group">
            <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
            Back to login
          </Link>

          <h2 className="text-xl font-display font-semibold text-white mb-2">
            Reset Password 🔑
          </h2>
          <p className="text-slate-400 text-sm font-body mb-6">
            Enter your email and secret word to reset your password.
          </p>

          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-body">
              {error}
            </motion.div>
          )}

          {success && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 px-4 py-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400 text-sm font-body">
              {success}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-body text-slate-400 uppercase tracking-widest">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="email" name="email" value={form.email} onChange={handleChange} required placeholder="you@example.com"
                  className="w-full bg-navy-700/60 border border-navy-600 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-teal-500/60 transition-all" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-body text-slate-400 uppercase tracking-widest">Secret Word</label>
              <div className="relative">
                <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="text" name="secret_word" value={form.secret_word} onChange={handleChange} required placeholder="Your favorite movie/pet"
                  className="w-full bg-navy-700/60 border border-navy-600 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-teal-500/60 transition-all" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-navy-600/50 pt-4 mt-2">
              <label className="text-xs font-body text-slate-400 uppercase tracking-widest">New Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="password" name="new_password" value={form.new_password} onChange={handleChange} required placeholder="••••••••"
                  className="w-full bg-navy-700/60 border border-navy-600 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-teal-500/60 transition-all" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-body text-slate-400 uppercase tracking-widest">Confirm Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange} required placeholder="••••••••"
                  className="w-full bg-navy-700/60 border border-navy-600 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-teal-500/60 transition-all" />
              </div>
            </div>

            <motion.button type="submit" disabled={loading} whileTap={{ scale: 0.97 }}
              className="mt-2 w-full flex items-center justify-center gap-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-navy-900 font-display font-bold py-3 rounded-xl transition-colors shadow-lg shadow-teal-500/20">
              {loading ? <RefreshCw size={17} className="animate-spin" /> : <>Reset Password</>}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
