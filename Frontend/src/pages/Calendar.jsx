import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Trash2, Calendar as CalendarIcon, Clock, Award, X } from "lucide-react";
import { getEvents, addEvent, deleteEvent } from "../api/api";
import useAuth from "../hooks/useAuth";

const Calendar = () => {
  const { student } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDayEvents, setSelectedDayEvents] = useState(null);
  const [selectedDateStr, setSelectedDateStr] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventType, setNewEventType] = useState("deadline");

  const loadAllEvents = () => {
    if (student?.id) {
      setLoading(true);
      getEvents(student.id)
        .then((res) => {
          setEvents(res.data);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Calendar events error:", err);
          setLoading(false);
        });
    }
  };

  useEffect(() => {
    loadAllEvents();
  }, [student]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Month names
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Days in month
  const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y, m) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  // Generate blank spaces for start of month
  const blanks = Array.from({ length: firstDayIndex }).map((_, idx) => (
    <div key={`blank-${idx}`} className="h-20 bg-navy-900/10 border border-navy-800/10" />
  ));

  // Generate day grid cells
  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    const dateStr = `${year}-${mm}-${dd}`;
    
    // Find events matching this date
    const dayEvents = events.filter((e) => e.date === dateStr);

    days.push(
      <div
        key={`day-${d}`}
        onClick={() => {
          setSelectedDayEvents(dayEvents);
          setSelectedDateStr(dateStr);
          setShowAddForm(false);
        }}
        className="h-20 p-1.5 border border-navy-700/50 bg-navy-800/20 hover:bg-navy-700/30 transition-all cursor-pointer flex flex-col justify-between"
      >
        <span className={`text-[11px] font-bold ${new Date().toDateString() === new Date(year, month, d).toDateString() ? "bg-teal-500 text-navy-950 w-5 h-5 rounded-full flex items-center justify-center font-display" : "text-slate-400"}`}>
          {d}
        </span>
        <div className="flex flex-col gap-0.5 overflow-hidden max-h-12">
          {dayEvents.slice(0, 2).map((ev) => (
            <div
              key={ev.id}
              className={`text-[8px] px-1 rounded truncate leading-tight border
                ${ev.color === "rose" ? "bg-rose-500/10 text-rose-300 border-rose-500/25" : ""}
                ${ev.color === "yellow" ? "bg-yellow-500/10 text-yellow-300 border-yellow-500/25" : ""}
                ${ev.color === "orange" ? "bg-orange-500/10 text-orange-300 border-orange-500/25" : ""}
                ${ev.color === "emerald" ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25" : ""}
                ${ev.color === "sky" ? "bg-sky-500/10 text-sky-300 border-sky-500/25" : ""}
              `}
            >
              {ev.title}
            </div>
          ))}
          {dayEvents.length > 2 && (
            <div className="text-[7px] text-teal-400 text-right font-bold pr-1">
              +{dayEvents.length - 2} more
            </div>
          )}
        </div>
      </div>
    );
  }

  // Handle Event Add
  const handleAddEventSubmit = (e) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;

    addEvent(student.id, {
      title: newEventTitle,
      event_type: newEventType,
      event_date: selectedDateStr
    })
      .then(() => {
        setNewEventTitle("");
        loadAllEvents();
        // Refresh local details view
        const newEv = {
          id: `temp-${Date.now()}`,
          title: newEventTitle,
          type: newEventType,
          date: selectedDateStr,
          color: newEventType === "exam" ? "rose" : newEventType === "assignment" ? "yellow" : "orange"
        };
        setSelectedDayEvents((prev) => [...(prev || []), newEv]);
        setShowAddForm(false);
      })
      .catch((err) => console.error("Error adding event:", err));
  };

  // Handle Event Delete
  const handleDeleteEvent = (ev) => {
    if (ev.id.startsWith("custom-")) {
      deleteEvent(ev.db_id)
        .then(() => {
          loadAllEvents();
          setSelectedDayEvents((prev) => prev.filter((item) => item.id !== ev.id));
        })
        .catch((err) => console.error("Error deleting event:", err));
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-2">
      {/* Calendar Card */}
      <div className="bg-navy-800/40 border border-navy-700/50 rounded-3xl p-5 backdrop-blur-md relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 via-transparent to-transparent pointer-events-none" />

        {/* Header navigation */}
        <div className="flex justify-between items-center mb-5 z-10">
          <div className="flex items-center gap-2">
            <CalendarIcon className="text-teal-400" size={20} />
            <h2 className="font-display font-extrabold text-white text-lg">
              {monthNames[month]} {year}
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={prevMonth}
              className="p-1.5 rounded-xl border border-navy-700 bg-navy-800/50 hover:bg-navy-700 transition-all"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={nextMonth}
              className="p-1.5 rounded-xl border border-navy-700 bg-navy-800/50 hover:bg-navy-700 transition-all"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Week labels */}
        <div className="grid grid-cols-7 text-center font-display font-bold text-[10px] text-slate-500 uppercase tracking-wider mb-2 select-none">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Grid Cells */}
        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-slate-400 text-xs font-body">Loading schedule events...</span>
          </div>
        ) : (
          <div className="grid grid-cols-7 rounded-2xl overflow-hidden border border-navy-700/50">
            {blanks}
            {days}
          </div>
        )}
      </div>

      {/* Date Details Modal */}
      <AnimatePresence>
        {selectedDayEvents && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-navy-800 border border-navy-700 shadow-2xl rounded-3xl p-6 w-full max-w-md relative overflow-hidden"
            >
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-sm font-display font-bold text-white">Daily Schedule</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(selectedDateStr).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedDayEvents(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-navy-700"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Event List */}
              <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto mb-4 pr-1">
                {selectedDayEvents.length === 0 ? (
                  <p className="text-xs text-slate-500 italic text-center py-6">No study sessions or exams on this date.</p>
                ) : (
                  selectedDayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`flex justify-between items-center p-3 rounded-2xl border text-xs
                        ${ev.color === "rose" ? "bg-rose-500/5 border-rose-500/20 text-rose-300" : ""}
                        ${ev.color === "yellow" ? "bg-yellow-500/5 border-yellow-500/20 text-yellow-300" : ""}
                        ${ev.color === "orange" ? "bg-orange-500/5 border-orange-500/20 text-orange-300" : ""}
                        ${ev.color === "emerald" ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-300" : ""}
                        ${ev.color === "sky" ? "bg-sky-500/5 border-sky-500/20 text-sky-300" : ""}
                      `}
                    >
                      <div className="flex items-center gap-2">
                        {ev.type === "study_session" ? (
                          <Clock size={14} className="text-emerald-400 shrink-0" />
                        ) : ev.type === "exam" ? (
                          <Award size={14} className="text-rose-400 shrink-0" />
                        ) : (
                          <CalendarIcon size={14} className="shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{ev.title}</p>
                          <p className="text-[9px] text-slate-400 capitalize mt-0.5">{ev.type.replace("_", " ")}</p>
                        </div>
                      </div>
                      {ev.id.startsWith("custom-") && (
                        <button
                          onClick={() => handleDeleteEvent(ev)}
                          className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Form trigger */}
              {!showAddForm ? (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="w-full bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-teal-500/10"
                >
                  <Plus size={14} />
                  <span>Add Event</span>
                </button>
              ) : (
                <form onSubmit={handleAddEventSubmit} className="border-t border-navy-700 pt-4 flex flex-col gap-3">
                  <div>
                    <label className="text-[9px] font-display font-bold uppercase tracking-wider text-slate-500 block mb-1">
                      Event Title
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mathematics Midterm"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      className="w-full bg-navy-900 border border-navy-600 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-display font-bold uppercase tracking-wider text-slate-500 block mb-1">
                      Event Type
                    </label>
                    <select
                      value={newEventType}
                      onChange={(e) => setNewEventType(e.target.value)}
                      className="w-full bg-navy-900 border border-navy-600 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                    >
                      <option value="exam">Exam</option>
                      <option value="assignment">Assignment</option>
                      <option value="deadline">Upcoming Deadline</option>
                    </select>
                  </div>
                  <div className="flex gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="flex-1 border border-navy-600 text-slate-300 py-2 rounded-xl text-xs hover:bg-navy-700/40 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-teal-500 text-navy-950 font-bold py-2 rounded-xl text-xs hover:bg-teal-400 transition-all shadow-lg"
                    >
                      Save
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Calendar;
