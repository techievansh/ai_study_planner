import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Target, Brain, BookOpen, Clock, TrendingUp, Percent, FlaskConical,
  Activity, BarChart2, CheckCircle2, ChevronRight, HelpCircle
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Cell, Legend
} from "recharts";
import { getPrediction, getPredictionTimeline, getMlMetrics } from "../api/api";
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
  show: { transition: { staggerChildren: 0.08 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

const CustomTimelineTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-navy-800 border border-navy-700 rounded-2xl px-4 py-2.5 shadow-2xl backdrop-blur-md text-xs">
        <p className="font-display font-extrabold text-white text-sm mb-1">{data.period}</p>
        <div className="flex flex-col gap-1 text-slate-300">
          <div>Grade Forecast: <span className="text-teal-400 font-bold text-sm ml-1">{data.grade}</span></div>
          <div>Confidence: <span className="text-amber-400 font-bold ml-1">{data.confidence}%</span></div>
        </div>
      </div>
    );
  }
  return null;
};

const Prediction = () => {
  const { student } = useAuth();
  const [data, setData] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [mlMetrics, setMlMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [timestamp, setTimestamp] = useState("");

  const fetchData = async (isBackground = false) => {
    if (isBackground) setRefreshing(true);
    console.log(`[DEBUG] Incoming request: Fetching predictions for student ID = ${student?.id}`);
    try {
      const [predRes, timelineRes, mlRes] = await Promise.allSettled([
        getPrediction(student.id),
        getPredictionTimeline(student.id),
        getMlMetrics()
      ]);

      let errorMsg = "";

      // 1. Process prediction response
      if (predRes.status === "fulfilled") {
        const resVal = predRes.value;
        console.log("[DEBUG] API Response for predict:", resVal.data);
        if (resVal.data && !resVal.data.error) {
          setData(resVal.data);
          setTimestamp(new Date().toLocaleString());
          console.log(`[DEBUG] Prediction output: grade = ${resVal.data.predicted_grade}, confidence = ${resVal.data.confidence}`);
        } else if (resVal.data && resVal.data.error) {
          errorMsg = resVal.data.error;
          setData(null);
        } else {
          errorMsg = "Empty response received from prediction API.";
          setData(null);
        }
      } else {
        console.error("[DEBUG] Prediction API call failed:", predRes.reason);
        errorMsg = "Could not connect to the grade prediction service. The server might be offline.";
        setData(null);
      }

      // 2. Process timeline response
      if (timelineRes.status === "fulfilled") {
        setTimeline(timelineRes.value.data.timeline || []);
      } else {
        console.error("[DEBUG] Timeline API call failed:", timelineRes.reason);
      }

      // 3. Process ML metrics response
      if (mlRes.status === "fulfilled") {
        setMlMetrics(mlRes.value.data);
      } else {
        console.error("[DEBUG] ML Metrics API call failed:", mlRes.reason);
      }

      setError(errorMsg);
    } catch (err) {
      console.error("[DEBUG] Unexpected error in fetchData:", err);
      setError("An unexpected error occurred. Please try again.");
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (student?.id) {
      fetchData();
      const interval = setInterval(() => fetchData(true), 15000);
      return () => clearInterval(interval);
    }
  }, [student]);

  if (loading) return <Loader message="Analyzing machine learning forecasts..." />;

  const summary = data?.study_summary ?? {};

  const getSubjectIcon = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes("math") || lower.includes("stats")) return Brain;
    if (lower.includes("sci") || lower.includes("phys") || lower.includes("chem") || lower.includes("tech") || lower.includes("computer")) return FlaskConical;
    if (lower.includes("eng") || lower.includes("hist") || lower.includes("lan") || lower.includes("literature")) return BookOpen;
    return Target;
  };

  const summaryMetrics = [
    { label: "Total Hours", value: formatHours(summary.total_hours), unit: "hrs", icon: Clock, accent: true },
    { label: "Daily Average", value: formatHours(summary.daily_hours), unit: "hrs/day", icon: TrendingUp },
    { label: "Attendance", value: summary.attendance_est ?? "—", unit: "%", icon: Percent },
    ...(summary.subject_breakdown || []).map(s => ({
      label: `${s.name} Score`,
      value: s.score ?? "—",
      unit: "%",
      icon: getSubjectIcon(s.name)
    }))
  ];

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-display font-black text-white flex items-center gap-2">
            <span>Grade Predictions</span>
            <span className="text-xs bg-teal-500/10 border border-teal-500/20 text-teal-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Active</span>
          </h1>
          <p className="text-slate-400 font-body text-xs mt-1">
            Machine Learning forecasting and performance probability models.
          </p>
        </div>
        {refreshing && (
          <span className="text-[10px] text-slate-500 italic animate-pulse">Refreshed</span>
        )}
      </motion.div>

      {/* ERROR STATE: Backend fails completely */}
      {error && !data && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-3xl p-8 text-center flex flex-col items-center gap-4 max-w-md mx-auto my-12 backdrop-blur-md">
          <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center text-red-400">
            <HelpCircle size={32} />
          </div>
          <div>
            <h3 className="font-display font-bold text-white text-lg">Prediction Service Error</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {error}
            </p>
          </div>
          <button
            onClick={() => {
              setLoading(true);
              fetchData();
            }}
            className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-5 py-2.5 rounded-xl font-display font-bold text-xs shadow-lg shadow-red-500/10 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* EMPTY STATE: New User / Not enough data */}
      {data && data.new_user && (
        <div className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-8 text-center flex flex-col items-center gap-4 max-w-lg mx-auto my-8 backdrop-blur-md">
          <div className="w-16 h-16 bg-teal-500/15 rounded-2xl flex items-center justify-center text-teal-400 animate-pulse">
            <Brain size={32} />
          </div>
          <div>
            <h3 className="font-display font-bold text-white text-lg">No prediction available yet</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              We do not have enough data to generate an accurate machine learning prediction.
            </p>
          </div>
          <div className="bg-navy-900/60 border border-navy-700/40 rounded-2xl p-4 w-full text-left flex flex-col gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-1">To enable grade predictions:</span>
            <div className="flex items-start gap-2.5 text-xs text-slate-400">
              <span className="text-teal-400">•</span>
              <span><strong>Add study logs:</strong> Record your study hours for subjects.</span>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-slate-400">
              <span className="text-teal-400">•</span>
              <span><strong>Log multiple subjects:</strong> Let the AI understand your syllabus.</span>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-slate-400">
              <span className="text-teal-400">•</span>
              <span><strong>Complete your profile:</strong> Ensure your course information is set correctly.</span>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-slate-400">
              <span className="text-teal-400">•</span>
              <span><strong>Update attendance:</strong> Ensure your logged attendance matches current records.</span>
            </div>
          </div>
          <button
            onClick={() => {
              setLoading(true);
              fetchData();
            }}
            className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-navy-950 px-5 py-2.5 rounded-xl font-display font-bold text-xs shadow-lg shadow-teal-500/10 transition-colors btn-premium"
          >
            Refresh Prediction
          </button>
        </div>
      )}

      {/* MAIN VIEW: Prediction successful */}
      {data && !data.new_user && (
        <>
          {/* Predicted Grade Hero */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-6 flex flex-col md:flex-row items-center gap-8 backdrop-blur-md relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 via-transparent to-transparent pointer-events-none" />
            
            {/* Grade circle */}
            <div className="flex flex-col items-center gap-2 select-none shrink-0">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Predicted Grade</span>
              <div className="w-24 h-24 rounded-full border-2 border-teal-500/30 bg-teal-500/5 flex items-center justify-center shadow-lg shadow-teal-500/5">
                <span className={`text-4xl font-display font-black ${getGradeColor(data.predicted_grade)}`}>
                  {data.predicted_grade ?? "—"}
                </span>
              </div>
            </div>

            {/* Confidence and focus subject info */}
            <div className="flex-1 flex flex-col gap-4 w-full text-center md:text-left">
              <div>
                <div className="flex justify-between text-xs mb-1.5 font-semibold">
                  <span className="text-slate-400 uppercase tracking-widest text-[9px] font-bold">Confidence Probability</span>
                  <span className="text-teal-400 font-display font-bold">
                    {data.confidence ? `${(data.confidence * 100).toFixed(0)}%` : "N/A"}
                  </span>
                </div>
                <div className="w-full bg-navy-900 rounded-full h-2.5 overflow-hidden p-[1px] border border-navy-700/55">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(data.confidence || 0) * 100}%` }}
                    className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 justify-center md:justify-start items-center">
                <RiskBadge level={data.risk_level} size="md" />
                {data.focus_subject && (
                  <span className="flex items-center gap-1.5 text-xs text-slate-300 bg-navy-900/60 border border-navy-700/40 px-3.5 py-1 rounded-full">
                    <Target size={12} className="text-orange-400" />
                    <span>Priority Focus: <strong className="text-white ml-0.5">{data.focus_subject}</strong></span>
                  </span>
                )}
                {timestamp && (
                  <span className="text-[10px] text-slate-500 font-mono">
                    Last Forecast: {timestamp}
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          {/* FEATURE 8: PREDICTION TIMELINE LINE GRAPH */}
          {timeline.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md"
            >
              <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
                <Activity size={16} className="text-teal-400" />
                <span>Grade Improvement Forecast Timeline</span>
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                <div className="lg:col-span-2">
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={timeline} margin={{ top: 10, right: 20, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b/30" vertical={false} />
                      <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTimelineTooltip />} />
                      <Line type="monotone" dataKey="confidence" stroke="#2dd4bf" strokeWidth={3} dot={{ r: 5, strokeWidth: 2, fill: "#0a0f1e" }} activeDot={{ r: 7 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Visual cards representing the timeline timeline */}
                <div className="flex flex-col gap-2.5">
                  {timeline.map((point) => (
                    <div key={point.period} className="flex justify-between items-center p-3 rounded-2xl bg-navy-900/60 border border-navy-700/40 text-xs">
                      <div>
                        <p className="font-bold text-white">{point.period}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Confidence: {point.confidence}%</p>
                      </div>
                      <span className={`text-xl font-display font-extrabold ${getGradeColor(point.grade)}`}>
                        {point.grade}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Reasons & Suggestions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md"
            >
              <div className="flex items-center gap-2 mb-4">
                <Brain size={16} className="text-teal-400 animate-pulse" />
                <h2 className="font-display font-bold text-white text-sm">Decision Rationale</h2>
              </div>
              <ReasonList reasons={data.reasons ?? []} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md"
            >
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={16} className="text-teal-400 animate-bounce" />
                <h2 className="font-display font-bold text-white text-sm">Action Recommendations</h2>
              </div>
              <div className="flex flex-col gap-2.5">
                {(data.suggestions ?? []).map((s, i) => (
                  <SuggestionCard key={i} text={s} index={i} />
                ))}
              </div>
            </motion.div>
          </div>

          {/* ML Metrics & Feature Importance (FEATURE 25) */}
          {mlMetrics && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Classification Report stats */}
              <div className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md flex flex-col justify-between">
                <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 mb-4">Model Performance</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  {[
                    { label: "Accuracy", val: mlMetrics.accuracy },
                    { label: "Precision", val: mlMetrics.precision },
                    { label: "Recall", val: mlMetrics.recall },
                    { label: "F1 Score", val: mlMetrics.f1_score },
                  ].map((metric) => (
                    <div key={metric.label} className="p-3 bg-navy-900/50 border border-navy-700/40 rounded-2xl text-center">
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">{metric.label}</p>
                      <p className="text-xl font-display font-black text-white mt-1">{(metric.val * 100).toFixed(1)}%</p>
                    </div>
                  ))}
                </div>
                <div className="text-[9px] text-slate-400 italic text-center mt-4 pt-2.5 border-t border-navy-700/30">
                  Evaluated on Random Forest / Gradient Boosting.
                </div>
              </div>

              {/* Feature Importance bar chart */}
              <div className="lg:col-span-2 bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md">
                <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 mb-4">Feature Importance Weights</h3>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={mlMetrics.feature_importance} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="feature" type="category" tick={{ fill: "#94a3b8", fontSize: 9 }} axisLine={false} tickLine={false} width={80} />
                    <Tooltip />
                    <Bar dataKey="importance" radius={[0, 4, 4, 0]} maxBarSize={12} fill="#2dd4bf">
                      {mlMetrics.feature_importance.map((entry, index) => (
                        <Cell key={index} fill={index === 0 ? "#2dd4bf" : "#14b8a6/50"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Study Summary Metrics Dashboard */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-white text-base">Study Variables Profiler</h2>
              <button
                onClick={() => fetchData(true)}
                className="text-[10px] text-teal-400 hover:text-teal-300 font-bold uppercase tracking-widest"
              >
                Refresh Prediction
              </button>
            </div>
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
        </>
      )}
    </div>
  );
};

export default Prediction;