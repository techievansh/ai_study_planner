import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { getHeatmap } from "../api/api";
import useAuth from "../hooks/useAuth";

const Heatmap = () => {
  const { student } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState(null);

  useEffect(() => {
    if (student?.id) {
      getHeatmap(student.id)
        .then((res) => {
          setData(res.data);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Heatmap fetch error:", err);
          setLoading(false);
        });
    }
  }, [student]);

  // Generate last 365 days array
  const generateYearDays = () => {
    const days = [];
    const today = new Date();
    for (let i = 364; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;
      days.push({
        date: dateStr,
        dayOfWeek: d.getDay(),
        dateObj: d,
      });
    }
    return days;
  };

  const daysList = generateYearDays();

  // Create lookup dictionary
  const activityMap = {};
  data.forEach((log) => {
    activityMap[log.date] = {
      hours: log.hours,
      subjects: log.subjects,
    };
  });

  const getColorClass = (hours) => {
    if (!hours || hours === 0) return "bg-navy-700 hover:bg-navy-600 border border-navy-800";
    if (hours < 3) return "bg-emerald-600/40 hover:bg-emerald-500/60 border border-emerald-700/30"; // 1-2 hrs
    if (hours < 5) return "bg-yellow-500/40 hover:bg-yellow-500/60 border border-yellow-700/30"; // 3-4 hrs
    if (hours < 7) return "bg-orange-500/50 hover:bg-orange-500/70 border border-orange-700/30"; // 5-6 hrs
    return "bg-rose-500 hover:bg-rose-400 border border-rose-600/40"; // 7+ hrs
  };

  if (loading) {
    return (
      <div className="bg-navy-800/40 border border-navy-700/50 p-6 rounded-3xl animate-pulse flex flex-col justify-center h-48">
        <div className="h-4 bg-navy-600 w-1/4 rounded mb-4" />
        <div className="grid grid-cols-24 gap-1 flex-1">
          {Array.from({ length: 48 }).map((_, idx) => (
            <div key={idx} className="bg-navy-700 h-3 rounded" />
          ))}
        </div>
      </div>
    );
  }

  // Group days by column (weeks) for GitHub grid format
  const columns = [];
  let currentWeek = [];

  // Align days so Sunday starts on the first row
  daysList.forEach((day, index) => {
    currentWeek.push(day);
    if (day.dayOfWeek === 6 || index === daysList.length - 1) {
      columns.push(currentWeek);
      currentWeek = [];
    }
  });

  return (
    <div className="bg-navy-800/40 border border-navy-700/50 p-5 rounded-3xl relative overflow-hidden backdrop-blur-md">
      <div className="absolute inset-0 bg-gradient-to-r from-teal-500/5 to-transparent pointer-events-none" />
      <h3 className="text-sm font-display font-bold text-white mb-4 flex items-center justify-between">
        <span>Study Heatmap</span>
        <span className="text-[10px] text-slate-400 uppercase tracking-widest">Last 365 Days</span>
      </h3>

      <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-navy-600 scrollbar-track-navy-800">
        <div className="flex gap-1.5 min-w-[700px]">
          {/* Day of week labels */}
          <div className="flex flex-col justify-between text-[10px] text-slate-500 pr-2 pt-5 select-none h-[105px]">
            <span>Mon</span>
            <span>Wed</span>
            <span>Fri</span>
          </div>

          {/* Grid columns */}
          <div className="flex gap-1">
            {columns.map((week, weekIdx) => (
              <div key={weekIdx} className="flex flex-col gap-1">
                {/* Pad first week if it starts mid-week */}
                {weekIdx === 0 && week[0].dayOfWeek > 0 && 
                  Array.from({ length: week[0].dayOfWeek }).map((_, padIdx) => (
                    <div key={`pad-${padIdx}`} className="w-3 h-3 bg-transparent" />
                  ))
                }
                {week.map((day) => {
                  const activity = activityMap[day.date];
                  const hours = activity?.hours || 0;
                  const subjects = activity?.subjects || [];
                  return (
                    <div
                      key={day.date}
                      className={`w-3.5 h-3.5 rounded-sm transition-all duration-150 cursor-pointer ${getColorClass(hours)}`}
                      onMouseEnter={(e) => {
                        const rect = e.target.getBoundingClientRect();
                        setHoveredDay({
                          date: day.date,
                          hours,
                          subjects,
                          x: Math.max(10, rect.left - 100),
                          y: rect.top - 85,
                        });
                      }}
                      onMouseLeave={() => setHoveredDay(null)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex justify-between items-center mt-4 text-[10px] text-slate-500">
        <span>Less</span>
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 bg-navy-700 rounded-sm" />
          <div className="w-2.5 h-2.5 bg-emerald-600/40 rounded-sm" />
          <div className="w-2.5 h-2.5 bg-yellow-500/40 rounded-sm" />
          <div className="w-2.5 h-2.5 bg-orange-500/50 rounded-sm" />
          <div className="w-2.5 h-2.5 bg-rose-500 rounded-sm" />
        </div>
        <span>More</span>
      </div>

      {/* Tooltip */}
      {hoveredDay && (
        <div
          className="fixed z-50 p-3 rounded-xl bg-navy-800/95 border border-navy-600 shadow-2xl text-xs backdrop-blur-md pointer-events-none w-56 flex flex-col gap-1.5 transition-opacity"
          style={{
            top: `${hoveredDay.y}px`,
            left: `${hoveredDay.x}px`,
          }}
        >
          <div className="font-bold text-white flex justify-between">
            <span>{new Date(hoveredDay.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
            <span className="text-teal-400 font-display font-semibold">{hoveredDay.hours.toFixed(1)} hrs</span>
          </div>
          {hoveredDay.subjects.length > 0 ? (
            <div className="text-[10px] text-slate-400">
              <span className="font-semibold text-slate-300">Subjects:</span> {hoveredDay.subjects.join(", ")}
            </div>
          ) : (
            <div className="text-[10px] text-slate-500 italic">No study sessions logged.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default Heatmap;
