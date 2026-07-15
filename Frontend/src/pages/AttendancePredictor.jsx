import { useState } from "react";
import { motion } from "framer-motion";
import {
  Calculator, CheckCircle, AlertTriangle, HelpCircle, TrendingUp, Calendar,
  Activity, ArrowRight
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const AttendancePredictor = () => {
  const [currentAtt, setCurrentAtt] = useState(72.0); // %
  const [attendedClasses, setAttendedClasses] = useState(42);
  const [totalClasses, setTotalClasses] = useState(58);
  const [remainingClasses, setRemainingClasses] = useState(20);
  const [targetPercentage, setTargetPercentage] = useState(75);

  // Predictions calculation
  const calculatePredictions = () => {
    const targetFraction = targetPercentage / 100.0;
    
    // Attended Classes count
    const curAttended = parseInt(attendedClasses) || 0;
    const curTotal = parseInt(totalClasses) || 0;
    const rem = parseInt(remainingClasses) || 0;
    
    if (curTotal <= 0) return null;
    
    const finalTotal = curTotal + rem;
    
    // 1. Minimum classes to attend to reach target
    // (curAttended + X) / (curTotal + rem) >= targetFraction
    // curAttended + X >= targetFraction * finalTotal
    // X >= targetFraction * finalTotal - curAttended
    const requiredTotal = Math.ceil(targetFraction * finalTotal);
    const classesToAttend = Math.max(0, requiredTotal - curAttended);
    const canReachTarget = classesToAttend <= rem;

    // 2. Maximum classes you can skip and still remain above target
    // (curAttended + rem - Y) / finalTotal >= targetFraction
    // curAttended + rem - Y >= targetFraction * finalTotal
    // Y <= curAttended + rem - targetFraction * finalTotal
    const maxSkip = Math.max(0, Math.floor(curAttended + rem - (targetFraction * finalTotal)));

    // 3. Predicted Future Attendance if attending 80%, 90% or 100% of remaining classes
    const attendRates = [0.5, 0.75, 1.0];
    const trendData = [];
    for (let day = 0; day <= rem; day += Math.max(1, Math.round(rem / 5))) {
      const stepData = { day: `Class +${day}` };
      attendRates.forEach((rate) => {
        const added = Math.round(day * rate);
        const newTotal = curTotal + day;
        const newAttended = curAttended + added;
        const pct = Math.round((newAttended / newTotal) * 100);
        stepData[`Attend ${rate * 100}%`] = pct;
      });
      trendData.push(stepData);
    }

    return {
      classesToAttend,
      canReachTarget,
      maxSkip,
      trendData,
      finalTotal
    };
  };

  const results = calculatePredictions();

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-black text-white">Attendance Forecast Tool</h1>
        <p className="text-xs text-slate-400 mt-1">Predict skipping limits, classes required to satisfy target minimums, and forecast future attendance scenarios.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Form */}
        <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
          <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2 mb-2">
            <Calculator size={14} className="text-teal-400" />
            <span>Attendance Parameters</span>
          </h3>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Attended Classes</label>
            <input
              type="number"
              value={attendedClasses}
              onChange={(e) => setAttendedClasses(e.target.value)}
              className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Conducted Classes</label>
            <input
              type="number"
              value={totalClasses}
              onChange={(e) => setTotalClasses(e.target.value)}
              className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Remaining Classes</label>
            <input
              type="number"
              value={remainingClasses}
              onChange={(e) => setRemainingClasses(e.target.value)}
              className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Target Threshold %</label>
            <input
              type="number"
              value={targetPercentage}
              onChange={(e) => setTargetPercentage(e.target.value)}
              className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>
        </div>

        {/* Right Details */}
        {results ? (
          <div className="md:col-span-2 flex flex-col gap-6">
            
            {/* Quick stats predictions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Skip prediction */}
              <div className="glass-card rounded-3xl p-5 border border-teal-500/20 relative overflow-hidden flex flex-col justify-between h-36">
                <div>
                  <h4 className="text-[10px] uppercase font-bold tracking-widest text-slate-500 flex justify-between">
                    <span>Safe Skipper Limit</span>
                    <span className="text-teal-400">At {targetPercentage}% Target</span>
                  </h4>
                  <p className="text-3xl font-display font-black text-white mt-3">
                    {results.maxSkip} <span className="text-xs text-slate-400 font-body">classes</span>
                  </p>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  You can skip up to <strong className="text-teal-400">{results.maxSkip}</strong> classes and still remain above your target.
                </p>
              </div>

              {/* Required prediction */}
              <div className="glass-card rounded-3xl p-5 border border-teal-500/20 relative overflow-hidden flex flex-col justify-between h-36">
                <div>
                  <h4 className="text-[10px] uppercase font-bold tracking-widest text-slate-500 flex justify-between">
                    <span>Classes Required</span>
                    <span className="text-teal-400">Out of {remainingClasses} remaining</span>
                  </h4>
                  <p className="text-3xl font-display font-black text-white mt-3">
                    {results.classesToAttend} <span className="text-xs text-slate-400 font-body">classes</span>
                  </p>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  {results.canReachTarget ? (
                    <span>You must attend <strong className="text-teal-400">{results.classesToAttend}</strong> consecutive classes to reach target.</span>
                  ) : (
                    <span className="text-red-400 font-bold">Impossible to reach target even with 100% attendance!</span>
                  )}
                </p>
              </div>

            </div>

            {/* Attendance Chart (Area Chart) */}
            <div className="glass-card rounded-3xl p-5">
              <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
                <TrendingUp size={14} className="text-teal-400" />
                <span>Attendance Forecasting Projection</span>
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={results.trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAttend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b/30" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="Attend 100%" stroke="#2dd4bf" fillOpacity={1} fill="url(#colorAttend)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Attend 75%" stroke="#3b82f6" fillOpacity={0} strokeWidth={1.5} strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="Attend 50%" stroke="#ef4444" fillOpacity={0} strokeWidth={1} />
                </AreaChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 text-[9px] text-slate-500 mt-2 font-mono">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-teal-400" /> Attend 100%</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full border border-dashed border-blue-500" /> Attend 75%</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Attend 50%</span>
              </div>
            </div>

          </div>
        ) : (
          <div className="md:col-span-2 glass-card rounded-3xl p-16 text-center text-slate-500 italic">
            Enter valid attendance parameters to calculate predictions.
          </div>
        )}

      </div>
    </div>
  );
};

export default AttendancePredictor;
