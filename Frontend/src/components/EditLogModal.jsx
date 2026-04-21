import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BookOpen, Clock, Calendar, Save, X } from "lucide-react";
import Modal from "./Modal";
import { updateLog } from "../api/api";

const EditLogModal = ({ isOpen, onClose, log, subjects, onUpdate }) => {
  const [form, setForm] = useState({
    subject: "",
    hours: "",
    date: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (log) {
      setForm({
        subject: log.subject,
        hours: log.hours.toString(),
        date: log.date
      });
    }
  }, [log]);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!log) return;
    
    setError("");
    setLoading(true);

    try {
      await updateLog(log.id, form);
      onUpdate();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error || "Update failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Study Session 📝">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {error && (
          <div className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-body">
            {error}
          </div>
        )}

        {/* Subject */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-body text-slate-400 uppercase tracking-widest px-1">
            Subject
          </label>
          <div className="relative">
            <BookOpen size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <select
              name="subject"
              value={form.subject}
              onChange={handleChange}
              required
              className="w-full appearance-none bg-navy-700/60 border border-navy-600 rounded-xl pl-9 pr-4 py-2.5 text-sm font-body text-white focus:outline-none focus:border-teal-500/60 focus:ring-1 focus:ring-teal-500/30 transition-all"
            >
              <option value="" disabled>Select subject</option>
              {subjects.map((s) => (
                <option key={s} value={s} className="bg-navy-800">
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hours + Date row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-body text-slate-400 uppercase tracking-widest px-1">
              Hours
            </label>
            <div className="relative">
              <Clock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
              <input
                type="number"
                name="hours"
                value={form.hours}
                onChange={handleChange}
                required
                min="0.1"
                max="24"
                step="0.1"
                className="w-full bg-navy-700/60 border border-navy-600 rounded-xl pl-9 pr-3 py-2.5 text-sm font-body text-white focus:outline-none focus:border-teal-500/60 focus:ring-1 focus:ring-teal-500/30 transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-body text-slate-400 uppercase tracking-widest px-1">
              Date
            </label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
                className="w-full bg-navy-700/60 border border-navy-600 rounded-xl pl-9 pr-3 py-2.5 text-sm font-body text-white focus:outline-none focus:border-teal-500/60 focus:ring-1 focus:ring-teal-500/30 transition-all [color-scheme:dark]"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-navy-600 text-slate-400 font-display font-semibold text-sm hover:bg-navy-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-navy-900 font-display font-bold py-2.5 rounded-xl transition-all shadow-lg shadow-teal-500/20"
          >
            {loading ? (
              <span className="animate-spin w-4 h-4 border-2 border-navy-900 border-t-transparent rounded-full" />
            ) : (
              <>
                <Save size={16} />
                Save
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditLogModal;
