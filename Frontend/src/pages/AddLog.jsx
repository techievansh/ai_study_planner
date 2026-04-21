import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Clock, Calendar, Send, CheckCircle, Edit3, History, Trash2 } from "lucide-react";
import { addLog, getLogs, getProfile, getSubjects, deleteLog } from "../api/api";
import useAuth from "../hooks/useAuth";
import EditLogModal from "../components/EditLogModal";

const AddLog = () => {
  const { student } = useAuth();
  const today = new Date().toISOString().split("T")[0];

  const [form, setForm] = useState({
    subject: "",
    hours: "",
    date: today,
    notes: "",
  });
  
  const [subjects, setSubjects] = useState([]);
  const [logs, setLogs] = useState([]);
  const [editingLog, setEditingLog] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [fetchingLogs, setFetchingLogs] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const fetchData = async () => {
    if (!student?.id) return;
    try {
      setFetchingLogs(true);
      // 1. Get profile to find course
      const profileRes = await getProfile(student.id);
      const courseName = profileRes.data.course_name;
      
      // 2. Get subjects for that course
      if (courseName && courseName !== "N/A") {
        const subRes = await getSubjects(courseName);
        setSubjects(subRes.data);
      }
      
      // 3. Get recent logs
      const logsRes = await getLogs(student.id);
      setLogs(logsRes.data);
    } catch (err) {
      console.error("Failed to fetch data", err);
    } finally {
      setFetchingLogs(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [student]);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const finalSubject = form.subject === "custom" ? form.customSubject : form.subject;
      if (!finalSubject) throw new Error("Please select or enter a subject");

      await addLog({ 
        ...form, 
        student_id: student.id, 
        subject: finalSubject 
      });
      setSuccess(true);
      setForm({ subject: "", hours: "", date: today, notes: "", customSubject: "" });
      fetchData(); // Refresh list
      setTimeout(() => setSuccess(false), 3500);
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to save log. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (log) => {
    setEditingLog(log);
    setIsEditModalOpen(true);
  };

  const handleDelete = async (logId) => {
    if (!window.confirm("Are you sure you want to delete this study log?")) return;
    try {
      await deleteLog(logId);
      fetchData(); // Refresh list
    } catch (err) {
      console.error("Failed to delete log", err);
      alert("Failed to delete log. Please try again.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 px-4 pb-12">
      {/* Left Side: Form */}
      <div>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-display font-bold text-white">
            Log Study Session
          </h1>
          <p className="text-slate-400 font-body text-sm mt-1">
            Track what you studied and for how long.
          </p>
        </motion.div>

        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl
                bg-emerald-500/10 border border-emerald-500/30 text-emerald-400
                font-body text-sm"
            >
              <CheckCircle size={17} />
              Study session logged successfully!
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border
              border-red-500/30 text-red-400 font-body text-sm"
          >
            {error}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-navy-800/80 border border-navy-600/60 rounded-3xl p-8
            backdrop-blur-md shadow-xl"
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                Subject
              </label>
              <div className="relative">
                <BookOpen size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                  text-slate-500 pointer-events-none" />
                <select
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  required
                  className="w-full appearance-none bg-navy-700/60 border border-navy-600
                    rounded-xl pl-10 pr-4 py-3 text-sm font-body text-white
                    focus:outline-none focus:border-teal-500/60 focus:ring-1
                    focus:ring-teal-500/30 transition-all"
                >
                  <option value="" disabled className="bg-navy-800">
                    Select a subject…
                  </option>
                  {subjects.map((s) => (
                    <option key={s} value={s} className="bg-navy-800">
                      {s}
                    </option>
                  ))}
                  <option value="custom" className="bg-navy-800 text-teal-400 font-bold">
                    + Add New Subject
                  </option>
                </select>
              </div>

              {form.subject === "custom" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-3"
                >
                  <input
                    type="text"
                    placeholder="Enter subject name (e.g. Psychology)"
                    value={form.customSubject || ""}
                    onChange={(e) => setForm({ ...form, customSubject: e.target.value })}
                    className="w-full bg-navy-700/40 border border-teal-500/30 rounded-xl
                      px-4 py-3 text-sm font-body text-white placeholder-slate-600
                      focus:outline-none focus:border-teal-500"
                    required
                  />
                </motion.div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                  Hours
                </label>
                <div className="relative">
                  <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                    text-slate-500 pointer-events-none" />
                  <input
                    type="number"
                    name="hours"
                    value={form.hours}
                    onChange={handleChange}
                    required
                    min="0.1"
                    max="24"
                    step="0.1"
                    placeholder="e.g. 2.5"
                    className="w-full bg-navy-700/60 border border-navy-600 rounded-xl
                      pl-10 pr-3 py-3 text-sm font-body text-white placeholder-slate-600
                      focus:outline-none focus:border-teal-500/60 focus:ring-1
                      focus:ring-teal-500/30 transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                  Date
                </label>
                <div className="relative">
                  <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                    text-slate-500 pointer-events-none" />
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                    max={today}
                    className="w-full bg-navy-700/60 border border-navy-600 rounded-xl
                      pl-10 pr-3 py-3 text-sm font-body text-white
                      focus:outline-none focus:border-teal-500/60 focus:ring-1
                      focus:ring-teal-500/30 transition-all [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.97 }}
              className="mt-1 w-full flex items-center justify-center gap-2
                bg-teal-500 hover:bg-teal-400 disabled:opacity-50 disabled:cursor-not-allowed
                text-navy-900 font-display font-bold py-3 rounded-xl
                transition-colors duration-200 shadow-lg shadow-teal-500/20"
            >
              {loading ? (
                <span className="animate-spin w-4 h-4 border-2 border-navy-900
                  border-t-transparent rounded-full" />
              ) : (
                <>
                  <Send size={16} />
                  Save Log
                </>
              )}
            </motion.button>
          </form>
        </motion.div>
      </div>

      {/* Right Side: Previous Logs */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-8">
          <History size={20} className="text-teal-400" />
          <h2 className="text-2xl font-display font-bold text-white">Previous Logs</h2>
        </div>

        <div className="flex-1 bg-navy-800/40 border border-navy-600/60 rounded-3xl p-6 backdrop-blur-md overflow-hidden flex flex-col">
          {fetchingLogs ? (
            <div className="flex-1 flex items-center justify-center">
               <span className="animate-spin w-8 h-8 border-3 border-teal-500 border-t-transparent rounded-full" />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <BookOpen size={48} className="text-navy-600 mb-4" />
              <p className="text-slate-500 font-body">No study sessions logged yet.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
              {logs.map((log) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-navy-700/40 border border-navy-600/50 rounded-2xl p-4 flex items-center justify-between group hover:border-teal-500/30 transition-all"
                >
                  <div className="flex flex-col">
                    <span className="text-white font-display font-semibold text-sm">{log.subject}</span>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Clock size={12} /> {log.hours} hrs
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Calendar size={12} /> {new Date(log.date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleEditClick(log)}
                      className="p-2 rounded-lg bg-navy-600 hover:bg-teal-500 hover:text-navy-900 text-slate-400 transition-all"
                      title="Edit Log"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button 
                      onClick={() => handleDelete(log.id)}
                      className="p-2 rounded-lg bg-navy-600 hover:bg-red-500 hover:text-white text-slate-400 transition-all"
                      title="Delete Log"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <EditLogModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        log={editingLog} 
        subjects={subjects} 
        onUpdate={fetchData} 
      />
    </div>
  );
};

export default AddLog;