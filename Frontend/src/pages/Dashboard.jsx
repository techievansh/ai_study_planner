import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Clock, TrendingUp, BookOpen, Target, Zap, AlertCircle, Calendar, Sun, Quote
} from "lucide-react";
import {
  getDashboard, getThought, getPrediction, getBurnout
} from "../api/api";
import useAuth from "../hooks/useAuth";
import MetricCard from "../components/MetricCard";
import Loader from "../components/Loader";
import Modal from "../components/Modal";
import { formatHours } from "../utils/helpers";

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const Dashboard = () => {
  const { student } = useAuth();
  const [data, setData] = useState({
    dash: null, thought: null, predict: null, burnout: null,
  });
  const [showThoughtModal, setShowThoughtModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchAllData = async () => {
    try {
      const [dash, thought, pred, burn] = await Promise.all([
        getDashboard(student.id),
        getThought(student.id),
        getPrediction(student.id),
        getBurnout(student.id),
      ]);
      setData({
        dash: dash.data,
        thought: thought.data,
        predict: pred.data,        // ← was pred.data.prediction (wrong!)
        burnout: burn.data,
      });
      if (!sessionStorage.getItem("thought_shown")) {
        setShowThoughtModal(true);
        sessionStorage.setItem("thought_shown", "true");
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (student?.id) {
      fetchAllData();
      // Live refresh every 10 seconds
      const interval = setInterval(fetchAllData, 10000);
      return () => clearInterval(interval);
    }
  }, [student]);

  if (loading) return <Loader message="Analyzing your progress..." />;

  const goalHours = 40;
  const goalProgress = data.dash?.total_hours
    ? Math.min(Math.round((data.dash.total_hours / goalHours) * 100), 100)
    : 0;

  const getRiskColor = (level) => {
    if (level === "low") return "emerald";
    if (level === "medium") return "yellow";
    return "rose";
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="max-w-6xl mx-auto"
    >
      {/* Thought Modal */}
      <Modal isOpen={showThoughtModal} onClose={() => setShowThoughtModal(false)} title="Daily Inspiration ✨">
        <div className="flex flex-col items-center text-center gap-5 py-2">
          <div className="w-14 h-14 rounded-2xl bg-teal-500/10 flex items-center justify-center text-teal-400">
            <Quote size={28} />
          </div>
          <div>
            <p className="text-lg font-body italic text-white leading-relaxed">"{data.thought?.thought_text}"</p>
            <p className="text-teal-500 font-display font-semibold mt-3 text-sm">— {data.thought?.author}</p>
          </div>
          <button onClick={() => setShowThoughtModal(false)} className="w-full bg-teal-500 text-navy-900 font-bold py-2.5 rounded-xl transition-all text-sm">
            Focus & Start!
          </button>
        </div>
      </Modal>

      {/* Header */}
      <div className="mb-4">
        <h1 className="text-2xl font-display font-bold text-white">
          Hi, {student?.name?.split(" ")[0]}! 👋
        </h1>
        <p className="text-slate-400 font-body text-xs mt-0.5">Your AI-powered study summary.</p>
      </div>

      {/* Thought of the Day Banner */}
      {data.thought && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 px-5 py-3 rounded-2xl bg-navy-800/40 border border-teal-500/20 flex items-center gap-3 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-teal-500/5 to-transparent pointer-events-none" />
          <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-500 shrink-0">
            <Quote size={16} />
          </div>
          <div className="relative z-10 min-w-0">
            <p className="text-sm italic text-slate-300 font-body leading-snug truncate">
              "{data.thought.thought_text}"
            </p>
            <p className="text-teal-500 text-[9px] font-display font-bold uppercase tracking-widest mt-0.5">
              — {data.thought.author}
            </p>
          </div>
        </motion.div>
      )}

      {/* Row 1: Core Metrics */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-1 h-3.5 bg-teal-500 rounded-full" />
        <h2 className="text-[10px] font-display font-bold uppercase tracking-widest text-slate-500">Core Performance</h2>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <MetricCard label="Total Hours"    value={formatHours(data.dash?.total_hours)}    unit="hrs"     icon={Clock}    accent />
        <MetricCard label="Daily Average"  value={formatHours(data.dash?.daily_average)}  unit="hrs/day" icon={TrendingUp} />
        <MetricCard label="Subjects"       value={data.dash?.subjects_covered || 0}        unit="active"  icon={BookOpen} />
        <MetricCard
          label="Goal Progress"
          value={`${goalProgress}%`}
          subtitle={`Target: ${goalHours} hrs`}
          icon={Target}
          statusColor={goalProgress > 50 ? "emerald" : "yellow"}
        />
      </div>

      {/* Row 2: AI & Tracking Insights */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-1 h-3.5 bg-purple-500 rounded-full" />
        <h2 className="text-[10px] font-display font-bold uppercase tracking-widest text-slate-500">AI & Tracking Insights</h2>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="AI Focus"
          value={data.predict?.focus_subject || (data.predict?.new_user ? "No logs yet" : "Balanced")}
          icon={Zap}
          subtitle={data.predict?.focus_subject ? "Weakest subject detected" : "Add study logs to unlock AI insights"}
        />
        <MetricCard
          label="Risk Level"
          value={data.predict?.risk_level
            ? data.predict.risk_level.toUpperCase()
            : (data.predict?.new_user ? "N/A" : "LOW")}
          icon={AlertCircle}
          statusColor={data.predict?.risk_level
            ? getRiskColor(data.predict.risk_level.toLowerCase())
            : ""}
          subtitle={data.predict?.risk_level
            ? (data.predict.risk_level === "Low" ? "Performing well ✓" : "Needs attention")
            : "Study first to see risk level"}
        />
        <MetricCard
          label="Last 7 Days"
          value={formatHours(data.burnout?.weekly_hours ?? 0)}
          unit="hrs"
          icon={Calendar}
        />
        <MetricCard
          label="Studied Today"
          value={formatHours(data.burnout?.today_hours ?? 0)}
          unit="hrs"
          icon={Sun}
          statusColor={data.burnout?.today_hours > 0 ? "teal" : ""}
        />
      </div>
    </motion.div>
  );
};

export default Dashboard;