import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Flame, AlertTriangle, ShieldCheck, Info } from "lucide-react";
import { getBurnout } from "../api/api";
import useAuth from "../hooks/useAuth";
import Loader from "../components/Loader";
import RiskBadge from "../components/RiskBadge";
import SuggestionCard from "../components/SuggestionCard";
import { getRiskColor } from "../utils/helpers";

const MOCK_BURNOUT = {
  burnout_status: "moderate",
  warning_level:  "medium",
  score:          62,
  message:        "You're showing signs of study fatigue. Consider taking structured breaks.",
  suggestions: [
    "Follow the Pomodoro technique — 25 min study, 5 min break.",
    "Avoid studying past midnight consistently.",
    "Add a light physical activity to your daily routine.",
    "Don't skip meals while studying for exams.",
  ],
};

const LEVEL_CONFIG = {
  low: {
    icon:  ShieldCheck,
    color: "text-emerald-400",
    ring:  "stroke-emerald-400",
    glow:  "shadow-emerald-500/20",
    bg:    "bg-emerald-500/10",
    label: "You're doing great!",
  },
  medium: {
    icon:  AlertTriangle,
    color: "text-yellow-400",
    ring:  "stroke-yellow-400",
    glow:  "shadow-yellow-500/20",
    bg:    "bg-yellow-500/10",
    label: "Watch your pace.",
  },
  high: {
    icon:  Flame,
    color: "text-orange-400",
    ring:  "stroke-orange-400",
    glow:  "shadow-orange-500/20",
    bg:    "bg-orange-500/10",
    label: "Take it easy!",
  },
  critical: {
    icon:  Flame,
    color: "text-red-400",
    ring:  "stroke-red-400",
    glow:  "shadow-red-500/20",
    bg:    "bg-red-500/10",
    label: "Rest is essential.",
  },
};

// Circular progress ring
const ScoreRing = ({ score, level }) => {
  const cfg    = LEVEL_CONFIG[level] ?? LEVEL_CONFIG.medium;
  const radius = 54;
  const circ   = 2 * Math.PI * radius;
  const offset = circ - (score / 100) * circ;

  return (
    <div className="relative flex items-center justify-center w-36 h-36">
      <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={radius} strokeWidth="10"
          className="stroke-navy-700" fill="none" />
        <motion.circle
          cx="64" cy="64" r={radius} strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          className={cfg.ring}
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
        />
      </svg>
      <div className="flex flex-col items-center z-10">
        <span className={`text-3xl font-display font-extrabold ${cfg.color}`}>
          {score}
        </span>
        <span className="text-xs font-body text-slate-500">/ 100</span>
      </div>
    </div>
  );
};

const Burnout = () => {
  const { student }           = useAuth();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getBurnout(student.id);
        setData(res.data);
      } catch {
        setData(MOCK_BURNOUT);
        setError("Using demo data — backend unavailable.");
      } finally {
        setLoading(false);
      }
    };
    if (student?.id) fetch();
  }, [student]);

  if (loading) return <Loader message="Checking burnout level..." />;

  const level = data?.warning_level ?? "medium";
  const cfg   = LEVEL_CONFIG[level] ?? LEVEL_CONFIG.medium;
  const Icon  = cfg.icon;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-white">Burnout Monitor</h1>
        <p className="text-slate-400 font-body text-sm mt-1">
          Track your mental energy and recovery needs.
        </p>
      </motion.div>

      {error && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-yellow-500/10 border
          border-yellow-500/30 text-yellow-400 text-sm font-body">⚠️ {error}</div>
      )}

      {/* Status card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={`rounded-3xl border p-8 mb-6 flex flex-col sm:flex-row
          items-center gap-8 ${cfg.bg} ${getRiskColor(level).border}`}
      >
        {/* Ring */}
        <ScoreRing score={data?.score ?? 0} level={level} />

        {/* Info */}
        <div className="flex flex-col gap-3 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <Icon size={20} className={cfg.color} />
            <span className={`text-xl font-display font-bold ${cfg.color}`}>
              {cfg.label}
            </span>
          </div>
          <RiskBadge level={level} size="md" />
          <p className="text-sm font-body text-slate-300 leading-relaxed max-w-sm">
            {data?.message}
          </p>
        </div>
      </motion.div>

      {/* Suggestions */}
      {data?.suggestions?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Info size={16} className="text-teal-400" />
            <h2 className="font-display font-semibold text-white text-base">
              Recovery Suggestions
            </h2>
          </div>
          <div className="flex flex-col gap-3">
            {data.suggestions.map((s, i) => (
              <SuggestionCard key={i} text={s} index={i} />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Burnout;