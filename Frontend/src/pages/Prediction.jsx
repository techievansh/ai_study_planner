import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Sparkles, Target, Brain, BookOpen,
  Clock, TrendingUp, Percent, FlaskConical,
} from "lucide-react";
import { getPrediction } from "../api/api";
import useAuth from "../hooks/useAuth";
import Loader from "../components/Loader";
import RiskBadge from "../components/RiskBadge";
import SuggestionCard from "../components/SuggestionCard";
import ReasonList from "../components/ReasonList";
import MetricCard from "../components/MetricCard";
import { getGradeColor, formatHours } from "../utils/helpers";
import { MOCK_PREDICTION } from "../utils/constants";

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const Prediction = () => {
  const { student }           = useAuth();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]     = useState("");

  useEffect(() => {
    const fetch = async (isBackground = false) => {
      if (isBackground) setRefreshing(true);
      try {
        const res = await getPrediction(student.id);
        setData(res.data);
        setError(""); // Clear error if success
      } catch {
        if (!data) {
          setData(MOCK_PREDICTION);
          setError("Using demo data — backend unavailable.");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
    
    if (student?.id) {
      fetch();
      // Fast polling every 3 seconds for true real-time feel
      const interval = setInterval(() => fetch(true), 3000);
      return () => clearInterval(interval);
    }
  }, [student]);

  if (loading) return <Loader message="Running prediction model..." />;

  const summary = data?.study_summary ?? {};

  // Custom logic to pick icons for subjects
  const getSubjectIcon = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes("math") || lower.includes("stats")) return Brain;
    if (lower.includes("sci") || lower.includes("phys") || lower.includes("chem") || lower.includes("tech") || lower.includes("computer")) return FlaskConical;
    if (lower.includes("eng") || lower.includes("hist") || lower.includes("lan") || lower.includes("literature")) return BookOpen;
    return Target;
  };

  const summaryMetrics = [
    { label: "Total Hours",   value: formatHours(summary.total_hours), unit: "hrs",  icon: Clock,        accent: true },
    { label: "Daily Average", value: formatHours(summary.daily_hours), unit: "hrs",  icon: TrendingUp },
    { label: "Attendance",    value: summary.attendance_est ?? "—",    unit: "%",    icon: Percent },
    
    // Dynamically add only the subjects the user has logs for
    ...(summary.subject_breakdown || []).map(s => ({
      label: `${s.name} Score`,
      value: s.score ?? "—",
      unit: "%",
      icon: getSubjectIcon(s.name)
    }))
  ];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-display font-bold text-white">
            Grade Prediction
          </h1>
          <p className="text-slate-400 font-body text-sm mt-1">
            AI-powered forecast based on your study data.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {refreshing && (
            <motion.span 
              initial={{ opacity: 0, x: 5 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-[10px] font-body text-slate-500 italic"
            >
              Syncing...
            </motion.span>
          )}
          <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-display font-bold text-emerald-400 uppercase tracking-widest">
              Live AI
            </span>
          </div>
        </div>
      </motion.div>

      {error && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-yellow-500/10 border
          border-yellow-500/30 text-yellow-400 text-sm font-body">⚠️ {error}</div>
      )}

      {/* ── Hero: Grade + Confidence + Risk ─────────────────────── */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="bg-gradient-to-br from-navy-700/80 to-navy-800/80 border
          border-teal-500/20 rounded-3xl p-8 mb-6 flex flex-col sm:flex-row
          items-center gap-8 shadow-2xl"
      >
        {/* Grade badge */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-body text-slate-500 uppercase tracking-widest">
            Predicted Grade
          </span>
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 180 }}
            className="w-28 h-28 rounded-full border-4 border-teal-500/50
              bg-teal-500/10 flex items-center justify-center
              shadow-xl shadow-teal-500/10"
          >
            <span className={`text-5xl font-display font-extrabold
              ${getGradeColor(data?.predicted_grade)}`}>
              {data?.predicted_grade ?? "—"}
            </span>
          </motion.div>
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4 flex-1 text-center sm:text-left">
          {/* Confidence bar */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-body text-slate-400 uppercase tracking-widest">
                Confidence
              </span>
              <span className="text-sm font-display font-bold text-teal-300">
                {((data?.confidence ?? 0) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-navy-700 rounded-full h-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(data?.confidence ?? 0) * 100}%` }}
                transition={{ duration: 1, delay: 0.4 }}
                className="h-full bg-teal-500 rounded-full"
              />
            </div>
          </div>

          {/* Risk + Focus subject */}
          <div className="flex flex-wrap items-center gap-3 justify-center sm:justify-start">
            <RiskBadge level={data?.risk_level} size="md" />
            {data?.focus_subject && (
              <div className="flex items-center gap-1.5 text-sm font-body
                text-slate-300 bg-navy-700/60 border border-navy-600
                px-3 py-1 rounded-full">
                <Target size={13} className="text-accent shrink-0" />
                Focus: <span className="text-white font-medium ml-1">
                  {data.focus_subject}
                </span>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* ── Reasons + Suggestions ────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Reasons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-navy-800/60 border border-navy-600/50 rounded-2xl p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <Brain size={16} className="text-teal-400" />
            <h2 className="font-display font-semibold text-white text-base">
              Why this grade?
            </h2>
          </div>
          <ReasonList reasons={data?.reasons ?? []} />
        </motion.div>

        {/* Suggestions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="bg-navy-800/60 border border-navy-600/50 rounded-2xl p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={16} className="text-teal-400" />
            <h2 className="font-display font-semibold text-white text-base">
              How to improve?
            </h2>
          </div>
          <div className="flex flex-col gap-3">
            {(data?.suggestions ?? []).map((s, i) => (
              <SuggestionCard key={i} text={s} index={i} />
            ))}
          </div>
        </motion.div>
      </div>

      {/* ── Study Summary Metrics ────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <h2 className="font-display font-semibold text-white text-base mb-4">
          Study Summary
        </h2>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 sm:grid-cols-3 gap-4"
        >
          {summaryMetrics.map((m) => (
            <motion.div key={m.label} variants={itemVariants}>
              <MetricCard {...m} />
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Prediction;