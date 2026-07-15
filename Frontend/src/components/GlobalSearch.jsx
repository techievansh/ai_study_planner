import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, FileText, Calendar, Award, Bell, LayoutDashboard, Terminal } from "lucide-react";
import { getNotes, getEvents, getAchievements, getNotifications } from "../api/api";
import useAuth from "../hooks/useAuth";

const GlobalSearch = () => {
  const { student } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  
  // Scoped search indexes
  const [notes, setNotes] = useState([]);
  const [events, setEvents] = useState([]);
  const [badges, setBadges] = useState([]);
  const [notifs, setNotifs] = useState([]);

  useEffect(() => {
    // Keyboard Shortcut Handlers (UPGRADE 16 & 17)
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(prev => !prev);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setOpen(false);
        navigate("/notes");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "q") {
        e.preventDefault();
        setOpen(false);
        navigate("/quiz");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setOpen(false);
        navigate("/planner");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setOpen(false);
        navigate("/dashboard");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  useEffect(() => {
    if (open && student?.id) {
      // Pull search datasets
      Promise.all([
        getNotes(student.id).catch(() => ({ data: [] })),
        getEvents(student.id).catch(() => ({ data: [] })),
        getAchievements(student.id).catch(() => ({ data: [] })),
        getNotifications(student.id).catch(() => ({ data: [] }))
      ]).then(([notesRes, eventsRes, badgesRes, notifsRes]) => {
        setNotes(notesRes.data || []);
        setEvents(eventsRes.data || []);
        setBadges(badgesRes.data || []);
        setNotifs(notifsRes.data || []);
      });
    }
  }, [open, student]);

  if (!open) return null;

  // Search filter
  const filtered = [];

  // Add Static Pages
  const pages = [
    { name: "Dashboard Overview", path: "/dashboard", type: "Page", icon: LayoutDashboard },
    { name: "Smart Notes Notebook", path: "/notes", type: "Page", icon: FileText },
    { name: "Revision Quizzes", path: "/quiz", type: "Page", icon: Award },
    { name: "ATS Resume Builder", path: "/resume-builder", type: "Page", icon: FileText },
    { name: "Attendance Predictor Forecast", path: "/attendance-predictor", type: "Page", icon: Calendar },
    { name: "Study Planner Schedule", path: "/planner", type: "Page", icon: Calendar }
  ];

  pages.forEach(p => {
    if (p.name.toLowerCase().includes(query.toLowerCase())) {
      filtered.push({ ...p, key: `page-${p.path}` });
    }
  });

  notes.forEach(n => {
    if (n.title.toLowerCase().includes(query.toLowerCase()) || n.content.toLowerCase().includes(query.toLowerCase())) {
      filtered.push({ name: n.title, desc: n.content, type: "Note", path: "/notes", icon: FileText, key: `note-${n.id}` });
    }
  });

  events.forEach(ev => {
    if (ev.title.toLowerCase().includes(query.toLowerCase())) {
      filtered.push({ name: ev.title, desc: ev.event_type, type: "Calendar Event", path: "/calendar", icon: Calendar, key: `event-${ev.id}` });
    }
  });

  badges.forEach(b => {
    if (b.badge_name.toLowerCase().includes(query.toLowerCase())) {
      filtered.push({ name: b.badge_name, desc: "Unlocked badge", type: "Achievement", path: "/profile", icon: Award, key: `badge-${b.id}` });
    }
  });

  return (
    <div className="fixed inset-0 bg-navy-950/80 backdrop-blur-md z-50 flex items-start justify-center pt-[15vh]">
      <div className="glass-card rounded-3xl w-full max-w-lg overflow-hidden border border-navy-700/60 shadow-2xl flex flex-col max-h-[450px]">
        {/* Input */}
        <div className="relative border-b border-navy-700/60 p-4 flex items-center">
          <Search className="text-slate-400 absolute left-4" size={16} />
          <input
            type="text"
            placeholder="Search notes, planner, achievements... (Esc to close)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent pl-8 pr-12 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            onClick={() => setOpen(false)}
            className="absolute right-4 text-[10px] bg-navy-900 border border-navy-700 px-1.5 py-0.5 rounded text-slate-500 font-mono"
          >
            ESC
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {filtered.length === 0 ? (
            <div className="text-center text-slate-500 text-xs py-8 italic flex flex-col items-center gap-2">
              <Terminal size={18} />
              <span>No results found matching query</span>
            </div>
          ) : (
            filtered.map(item => {
              const Icon = item.icon || FileText;
              return (
                <div
                  key={item.key}
                  onClick={() => {
                    setOpen(false);
                    navigate(item.path);
                  }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-navy-900/60 border border-navy-800/40 hover:border-teal-500/20 hover:bg-navy-900 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-navy-800 flex items-center justify-center text-slate-400 shrink-0">
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                      {item.desc && <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.desc}</p>}
                    </div>
                  </div>
                  <span className="text-[9px] bg-navy-800 border border-navy-700 text-slate-400 px-2 py-0.5 rounded-lg uppercase tracking-wider font-bold">
                    {item.type}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="bg-navy-900 px-4 py-2 text-[9px] text-slate-500 flex justify-between border-t border-navy-700/60 font-mono">
          <span>Search: <kbd className="bg-navy-800 px-1 rounded font-bold">Ctrl+K</kbd></span>
          <span>Notes: <kbd className="bg-navy-800 px-1 rounded font-bold">Ctrl+N</kbd></span>
          <span>Quiz: <kbd className="bg-navy-800 px-1 rounded font-bold">Ctrl+Q</kbd></span>
          <span>Planner: <kbd className="bg-navy-800 px-1 rounded font-bold">Ctrl+P</kbd></span>
        </div>
      </div>
    </div>
  );
};

export default GlobalSearch;
