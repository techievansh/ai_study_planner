import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, CheckCircle2, Circle, Clock } from "lucide-react";
import { getPlanner } from "../api/api";
import useAuth from "../hooks/useAuth";
import Loader from "../components/Loader";
import { capitalize } from "../utils/helpers";

const MOCK_PLANNER = {
  plan: [
    { day: "Monday",    subject: "Mathematics", hours: 2.0, status: "completed" },
    { day: "Tuesday",   subject: "Science",     hours: 1.5, status: "completed" },
    { day: "Wednesday", subject: "English",     hours: 2.0, status: "pending"   },
    { day: "Thursday",  subject: "History",     hours: 1.0, status: "pending"   },
    { day: "Friday",    subject: "CS",          hours: 2.5, status: "upcoming"  },
    { day: "Saturday",  subject: "Mathematics", hours: 3.0, status: "upcoming"  },
    { day: "Sunday",    subject: "Revision",    hours: 2.0, status: "upcoming"  },
  ],
};

const STATUS_STYLES = {
  completed: {
    bg:     "bg-emerald-500/10",
    border: "border-emerald-500/30",
    text:   "text-emerald-400",
    label:  "Completed",
    icon:   CheckCircle2,
  },
  pending: {
    bg:     "bg-yellow-500/10",
    border: "border-yellow-500/30",
    text:   "text-yellow-400",
    label:  "Pending",
    icon:   Circle,
  },
  upcoming: {
    bg:     "bg-slate-500/10",
    border: "border-slate-500/30",
    text:   "text-slate-400",
    label:  "Upcoming",
    icon:   Clock,
  },
};

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const itemVariants = {
  hidden: { opacity: 0, x: -16 },
  show:   { opacity: 1, x: 0, transition: { duration: 0.4 } },
};

const Planner = () => {
  const { student }           = useAuth();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getPlanner(student.id);
        setData(res.data);
      } catch {
        setData(MOCK_PLANNER);
        setError("Using demo data — backend unavailable.");
      } finally {
        setLoading(false);
      }
    };
    if (student?.id) fetch();
  }, [student]);

  if (loading) return <Loader message="Building your plan..." />;

  const plan = data?.plan ?? [];
  const completed = plan.filter((t) => t.status === "completed").length;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-white">Study Planner</h1>
        <p className="text-slate-400 font-body text-sm mt-1">
          Your personalized weekly study schedule.
        </p>
      </motion.div>

      {error && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-yellow-500/10 border
          border-yellow-500/30 text-yellow-400 text-sm font-body">
          ⚠️ {error}
        </div>
      )}

      {/* Progress bar */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-navy-800/60 border border-navy-600/50 rounded-2xl p-5 mb-6"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-teal-400" />
            <span className="text-sm font-display font-semibold text-white">
              Weekly Progress
            </span>
          </div>
          <span className="text-sm font-body text-slate-400">
            {completed} / {plan.length} done
          </span>
        </div>
        <div className="w-full bg-navy-700 rounded-full h-2.5 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${plan.length ? (completed / plan.length) * 100 : 0}%` }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="h-full bg-teal-500 rounded-full"
          />
        </div>
      </motion.div>

      {/* Task cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3"
      >
        {plan.map((task, i) => {
          const style = STATUS_STYLES[task.status] ?? STATUS_STYLES.upcoming;
          const Icon  = style.icon;

          return (
            <motion.div
              key={i}
              variants={itemVariants}
              whileHover={{ scale: 1.015, x: 4 }}
              className={`flex items-center gap-4 p-4 rounded-2xl border
                ${style.bg} ${style.border} transition-all duration-200`}
            >
              {/* Status icon */}
              <Icon size={20} className={`shrink-0 ${style.text}`} />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-display font-semibold text-white">
                    {task.day}
                  </span>
                  <span className="text-slate-500 text-xs">·</span>
                  <span className="text-sm font-body text-slate-300">
                    {task.subject}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <Clock size={12} className="text-slate-500" />
                  <span className="text-xs font-body text-slate-500">
                    {task.hours} hrs
                  </span>
                </div>
              </div>

              {/* Status badge */}
              <span className={`text-xs font-display font-semibold px-2.5 py-1
                rounded-full border ${style.bg} ${style.text} ${style.border} shrink-0`}>
                {style.label}
              </span>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
};

export default Planner;