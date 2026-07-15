import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, AreaChart, Area, PieChart, Pie, Legend
} from "recharts";
import { BarChart2, TrendingUp, Award, Calendar, PieChart as PieIcon, Activity } from "lucide-react";
import { getAnalytics, getLogs } from "../api/api";
import useAuth from "../hooks/useAuth";
import MetricCard from "../components/MetricCard";
import Loader from "../components/Loader";
import { formatHours } from "../utils/helpers";

const COLORS = ["#2dd4bf", "#f97316", "#a855f7", "#3b82f6", "#eab308", "#ef4444", "#10b981"];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-navy-800 border border-navy-700 rounded-xl px-4 py-2.5 shadow-2xl backdrop-blur-md">
        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold font-display mb-1">{label}</p>
        <p className="text-teal-400 font-display font-black text-lg">
          {payload[0].value.toFixed(1)}
          <span className="text-xs text-slate-400 font-body ml-1">hrs</span>
        </p>
      </div>
    );
  }
  return null;
};

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

const Analytics = () => {
  const { student } = useAuth();
  const [data, setData] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Chart dataset states
  const [dailyData, setDailyData] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [distributionData, setDistributionData] = useState([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [analyticsRes, logsRes] = await Promise.all([
          getAnalytics(student.id),
          getLogs(student.id)
        ]);

        setData(analyticsRes.data);
        const studyLogs = logsRes.data;
        setLogs(studyLogs);

        // Process charts client-side from study logs
        processChartData(studyLogs);

      } catch (err) {
        console.error("Analytics fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    if (student?.id) fetch();
  }, [student]);

  const processChartData = (rawLogs) => {
    if (!rawLogs || rawLogs.length === 0) return;

    // 1. Daily Study Chart (Last 14 days)
    const dailyMap = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      dailyMap[key] = 0;
    }
    rawLogs.forEach((log) => {
      const cleanDate = log.date.split(" ")[0];
      if (dailyMap[cleanDate] !== undefined) {
        dailyMap[cleanDate] += parseFloat(log.hours);
      }
    });
    const dailyList = Object.keys(dailyMap).map((date) => ({
      date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      hours: dailyMap[date],
    }));
    setDailyData(dailyList);

    // 2. Weekly Study Chart (Group into last 4 weeks)
    const weeklyMap = { "Week 4": 0, "Week 3": 0, "Week 2": 0, "Current Week": 0 };
    const now = new Date();
    rawLogs.forEach((log) => {
      const logDate = new Date(log.date.split(" ")[0]);
      const diffTime = Math.abs(now - logDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays <= 7) weeklyMap["Current Week"] += parseFloat(log.hours);
      else if (diffDays <= 14) weeklyMap["Week 2"] += parseFloat(log.hours);
      else if (diffDays <= 21) weeklyMap["Week 3"] += parseFloat(log.hours);
      else if (diffDays <= 28) weeklyMap["Week 4"] += parseFloat(log.hours);
    });
    const weeklyList = Object.keys(weeklyMap).map((key) => ({
      name: key,
      hours: weeklyMap[key],
    }));
    setWeeklyData(weeklyList.reverse());

    // 3. Monthly Trends (Group into last 6 months)
    const monthlyMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthLabel = d.toLocaleString("default", { month: "short" });
      monthlyMap[monthLabel] = 0;
    }
    rawLogs.forEach((log) => {
      const logDate = new Date(log.date.split(" ")[0]);
      const monthLabel = logDate.toLocaleString("default", { month: "short" });
      if (monthlyMap[monthLabel] !== undefined) {
        monthlyMap[monthLabel] += parseFloat(log.hours);
      }
    });
    const monthlyList = Object.keys(monthlyMap).map((monthName) => ({
      month: monthName,
      hours: monthlyMap[monthName],
    }));
    setMonthlyData(monthlyList);

    // 4. Subject Distribution (All-time percentage)
    const subjs = {};
    rawLogs.forEach((log) => {
      subjs[log.subject] = (subjs[log.subject] || 0) + parseFloat(log.hours);
    });
    const dist = Object.keys(subjs).map((name) => ({
      name,
      value: parseFloat(subjs[name].toFixed(1)),
    }));
    setDistributionData(dist);
  };

  if (loading) return <Loader message="Analyzing your study trends..." />;

  // Goal Progress Circle math
  const goalTarget = 40.0; // 40 hours target
  const weeklyHoursLogged = weeklyData.find(w => w.name === "Current Week")?.hours || 0;
  const goalPercentage = Math.min(100, Math.round((weeklyHoursLogged / goalTarget) * 100));

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-2"
      >
        <h1 className="text-3xl font-display font-black text-white">Analytics</h1>
        <p className="text-slate-400 font-body text-xs mt-1">
          Deep-dive visual logs of your study patterns and performance trends.
        </p>
      </motion.div>

      {/* Metrics Row */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <motion.div variants={itemVariants}>
          <MetricCard label="Total Hours" value={formatHours(data?.total_hours)} unit="hrs" icon={BarChart2} accent={true} />
        </motion.div>
        <motion.div variants={itemVariants}>
          <MetricCard label="Daily Average" value={formatHours(data?.avg_per_day)} unit="hrs/day" icon={TrendingUp} />
        </motion.div>
        <motion.div variants={itemVariants}>
          <MetricCard label="Sessions Logged" value={data?.sessions_count ?? "—"} icon={Activity} />
        </motion.div>
        <motion.div variants={itemVariants}>
          <MetricCard label="Top Subject" value={data?.top_subject ?? "—"} icon={Award} />
        </motion.div>
      </motion.div>

      {/* Daily & Weekly Study Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Area Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md"
        >
          <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
            <Calendar size={16} className="text-teal-400" />
            <span>Daily Study Trend (Last 14 Days)</span>
          </h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b/30" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="hours" stroke="#2dd4bf" strokeWidth={2} fillOpacity={1} fill="url(#colorHours)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Weekly Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md"
        >
          <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
            <BarChart2 size={16} className="text-teal-400" />
            <span>Weekly Study hours (Last 4 Weeks)</span>
          </h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b/30" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="hours" radius={[6, 6, 0, 0]} maxBarSize={36}>
                {weeklyData.map((entry, index) => (
                  <Cell key={index} fill={entry.name === "Current Week" ? "#2dd4bf" : "#1e293b"} stroke={entry.name === "Current Week" ? "none" : "#334155"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Monthly Trend & Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Line Chart */}
        <div className="lg:col-span-2 bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md">
          <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-teal-400" />
            <span>Monthly Trends (Last 6 Months)</span>
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={monthlyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b/30" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="hours" stroke="#f97316" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Goal Completion progress */}
        <div className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md flex flex-col justify-between">
          <h3 className="text-sm font-display font-bold text-white mb-2">Weekly Goal Target</h3>
          <div className="flex-1 flex flex-col justify-center items-center py-4">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="absolute w-full h-full -rotate-90">
                <circle cx="50%" cy="50%" r="40%" className="stroke-navy-900 fill-none" strokeWidth="6" />
                <circle
                  cx="50%"
                  cy="50%"
                  r="40%"
                  className="stroke-teal-400 fill-none"
                  strokeWidth="6"
                  strokeDasharray="250"
                  strokeDashoffset={250 - (250 * goalPercentage) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-display font-extrabold text-white">{goalPercentage}%</span>
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">Completed</span>
              </div>
            </div>
          </div>
          <div className="text-center text-[10px] text-slate-400">
            You studied <span className="text-teal-400 font-bold">{weeklyHoursLogged.toFixed(1)} hrs</span> this week out of your <span className="text-slate-300 font-bold">{goalTarget} hrs</span> goal target.
          </div>
        </div>
      </div>

      {/* Subject Distribution Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center gap-2">
              <PieIcon size={16} className="text-teal-400" />
              <span>Subject Distribution</span>
            </h3>
            {distributionData.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-10 text-center">No study allocation logs yet.</p>
            ) : (
              <div className="h-44 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {distributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} hrs`, "Logged"]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Detailed Allocation list */}
        <div className="lg:col-span-2 bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md">
          <h3 className="text-sm font-display font-bold text-white mb-4">Subject Hours Breakdown</h3>
          <div className="flex flex-col gap-3.5 max-h-56 overflow-y-auto pr-1">
            {distributionData.map((item, idx) => {
              const maxHours = Math.max(...distributionData.map((d) => d.value));
              const pct = maxHours > 0 ? (item.value / maxHours) * 100 : 0;
              return (
                <div key={item.name} className="flex items-center gap-4 text-xs font-body">
                  <span className="w-24 text-slate-300 font-semibold truncate">{item.name}</span>
                  <div className="flex-1 bg-navy-900 h-2 rounded-full overflow-hidden p-[1px]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                    />
                  </div>
                  <span className="w-14 text-right text-slate-400">{item.value} hrs</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;