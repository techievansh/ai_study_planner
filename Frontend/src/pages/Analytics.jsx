import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { BarChart2, TrendingUp, Award } from "lucide-react";
import { getAnalytics } from "../api/api";
import useAuth from "../hooks/useAuth";
import MetricCard from "../components/MetricCard";
import Loader from "../components/Loader";
import { formatHours } from "../utils/helpers";

const MOCK_ANALYTICS = {
  subject_hours: [
    { subject: "Math",    hours: 12.5 },
    { subject: "Science", hours: 9.0  },
    { subject: "English", hours: 7.5  },
    { subject: "History", hours: 5.0  },
    { subject: "CS",      hours: 8.0  },
  ],
  total_hours:   42.0,
  top_subject:   "Mathematics",
  avg_per_day:   3.2,
  sessions_count: 18,
};

const BAR_COLORS = ["#2dd4bf","#14b8a6","#0d9488","#0f766e","#115e59"];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-navy-700 border border-navy-600 rounded-xl px-4 py-2 shadow-xl">
        <p className="text-xs text-slate-400 font-body mb-1">{label}</p>
        <p className="text-teal-300 font-display font-bold text-lg">
          {payload[0].value}
          <span className="text-xs text-slate-400 font-body ml-1">hrs</span>
        </p>
      </div>
    );
  }
  return null;
};

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const Analytics = () => {
  const { student }           = useAuth();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getAnalytics(student.id);
        setData(res.data);
      } catch {
        setData(MOCK_ANALYTICS);
        setError("Using demo data — backend unavailable.");
      } finally {
        setLoading(false);
      }
    };
    if (student?.id) fetch();
  }, [student]);

  if (loading) return <Loader message="Crunching your numbers..." />;

  const metrics = [
    { label: "Total Hours",    value: formatHours(data?.total_hours),    unit: "hrs",      icon: BarChart2,   accent: true },
    { label: "Daily Average",  value: formatHours(data?.avg_per_day),    unit: "hrs/day",  icon: TrendingUp },
    { label: "Sessions Logged",value: data?.sessions_count ?? "—",                         icon: Award },
    { label: "Top Subject",    value: data?.top_subject ?? "—",                             icon: Award },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-display font-bold text-white">Analytics</h1>
        <p className="text-slate-400 font-body text-sm mt-1">
          Visualize your study patterns and performance.
        </p>
      </motion.div>

      {error && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-yellow-500/10 border
          border-yellow-500/30 text-yellow-400 text-sm font-body">
          ⚠️ {error}
        </div>
      )}

      {/* Metrics */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
      >
        {metrics.map((m) => (
          <motion.div key={m.label} variants={itemVariants}>
            <MetricCard {...m} />
          </motion.div>
        ))}
      </motion.div>

      {/* Bar Chart */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-navy-800/60 border border-navy-600/50 rounded-2xl p-6 mb-6"
      >
        <h2 className="font-display font-semibold text-white text-base mb-6">
          Hours by Subject
        </h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={data?.subject_hours}
            margin={{ top: 4, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2444" vertical={false} />
            <XAxis
              dataKey="subject"
              tick={{ fill: "#94a3b8", fontSize: 12, fontFamily: "DM Sans" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#94a3b8", fontSize: 12, fontFamily: "DM Sans" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
            <Bar dataKey="hours" radius={[6, 6, 0, 0]} maxBarSize={52}>
              {data?.subject_hours?.map((_, i) => (
                <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Subject breakdown list */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-navy-800/60 border border-navy-600/50 rounded-2xl p-6"
      >
        <h2 className="font-display font-semibold text-white text-base mb-5">
          Subject Breakdown
        </h2>
        <div className="flex flex-col gap-4">
          {data?.subject_hours?.map(({ subject, hours }, i) => {
            const max = Math.max(...data.subject_hours.map((s) => s.hours));
            const pct = Math.round((hours / max) * 100);
            return (
              <div key={subject} className="flex items-center gap-4">
                <span className="w-20 text-sm font-body text-slate-300 shrink-0">
                  {subject}
                </span>
                <div className="flex-1 bg-navy-700 rounded-full h-2.5 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ delay: 0.4 + i * 0.08, duration: 0.7 }}
                    className="h-full rounded-full"
                    style={{ background: BAR_COLORS[i % BAR_COLORS.length] }}
                  />
                </div>
                <span className="text-sm font-body text-slate-400 w-14 text-right shrink-0">
                  {formatHours(hours)} hrs
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};

export default Analytics;