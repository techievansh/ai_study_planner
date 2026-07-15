import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock, TrendingUp, BookOpen, Target, Zap, AlertCircle, Calendar, Sun, Quote,
  Award, Brain, Heart, Sparkles, Send, MessageSquare, X, ChevronRight, Download,
  CalendarCheck, Shield, Crown, Trash2, Copy, Play, ArrowRight, Hourglass
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  getDashboard, getThought, getPrediction, getBurnout,
  getInsights, getAchievements, getGoals, getRankings,
  getPlannerSuggestions, getLearningTip, sendChatMessage,
  startStudySession, stopStudySession, getActivities, getSubjects
} from "../api/api";
import useAuth from "../hooks/useAuth";
import MetricCard from "../components/MetricCard";
import Modal from "../components/Modal";
import Heatmap from "../components/Heatmap";
import { formatHours } from "../utils/helpers";

// --- SKELETON LOADER SCREEN (FEATURE 21) ---
const SkeletonCard = () => (
  <div className="bg-navy-800/40 border border-navy-700/50 p-5 rounded-3xl animate-pulse flex flex-col gap-3 h-32">
    <div className="h-3.5 bg-navy-700 w-1/3 rounded-lg" />
    <div className="h-8 bg-navy-700 w-2/3 rounded-lg mt-2" />
    <div className="h-3 bg-navy-700 w-1/2 rounded-lg" />
  </div>
);

// --- ANIMATED NUMBER COUNTER (FEATURE 21) ---
const AnimatedCounter = ({ value, suffix = "" }) => {
  const [displayVal, setDisplayVal] = useState(0);
  const numVal = parseFloat(value);
  const isInt = Number.isInteger(numVal);
  
  useEffect(() => {
    if (isNaN(numVal)) {
      setDisplayVal(value);
      return;
    }
    let start = 0;
    const steps = 25;
    const stepVal = numVal / steps;
    let step = 0;
    
    const interval = setInterval(() => {
      step++;
      if (step >= steps) {
        setDisplayVal(numVal);
        clearInterval(interval);
      } else {
        const current = stepVal * step;
        setDisplayVal(isInt ? Math.round(current) : parseFloat(current.toFixed(1)));
      }
    }, 15);
    
    return () => clearInterval(interval);
  }, [value]);
  
  return <span>{displayVal}{suffix}</span>;
};

// --- CUSTOM MARKDOWN RENDERER ---
const formatMessage = (text) => {
  if (!text) return null;
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map((part, index) => {
    if (part.startsWith("```") && part.endsWith("```")) {
      const code = part.slice(3, -3).trim();
      const lines = code.split("\n");
      const language = lines[0].length < 10 && !lines[0].includes(" ") ? lines[0] : "";
      const codeText = language ? lines.slice(1).join("\n") : code;
      
      return (
        <div key={index} className="my-2.5 border border-navy-600 rounded-xl bg-[#030712] overflow-hidden select-text text-left font-mono text-[11px] leading-relaxed">
          <div className="flex justify-between items-center bg-navy-900 px-3 py-1.5 text-[9px] text-slate-500 border-b border-navy-800 select-none">
            <span>{language || "code"}</span>
            <button
              onClick={() => navigator.clipboard.writeText(codeText)}
              className="hover:text-teal-400 transition-colors uppercase font-bold flex items-center gap-1"
            >
              <Copy size={10} />
              <span>Copy</span>
            </button>
          </div>
          <pre className="p-3 overflow-x-auto text-slate-300">
            <code>{codeText}</code>
          </pre>
        </div>
      );
    }
    
    const lines = part.split("\n");
    return lines.map((line, lIdx) => {
      const isBullet = line.trim().startsWith("- ") || line.trim().startsWith("* ");
      let content = line;
      if (isBullet) {
        content = line.trim().substring(2);
      }
      
      const textParts = content.split(/(\*\*.*?\*\*)/g);
      const lineEl = textParts.map((tPart, tIdx) => {
        if (tPart.startsWith("**") && tPart.endsWith("**")) {
          return <strong key={tIdx} className="font-extrabold text-teal-400">{tPart.slice(2, -2)}</strong>;
        }
        return tPart;
      });
      
      if (isBullet) {
        return (
          <li key={lIdx} className="ml-4 list-disc text-left leading-relaxed my-0.5 text-slate-200">
            {lineEl}
          </li>
        );
      }
      return (
        <p key={lIdx} className="leading-relaxed my-0.5 min-h-[0.5rem] text-left text-slate-200">
          {lineEl}
        </p>
      );
    });
  });
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const Dashboard = () => {
  const { student } = useAuth();
  
  // Dashboard states
  const [dash, setDash] = useState(null);
  const [thought, setThought] = useState(null);
  const [predict, setPredict] = useState(null);
  const [burnout, setBurnout] = useState(null);
  const [insights, setInsights] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [goals, setGoals] = useState(null);
  const [rankings, setRankings] = useState([]);
  const [plannerSuggestions, setPlannerSuggestions] = useState(null);
  const [learningTip, setLearningTip] = useState(null);
  
  // UI states
  const [showThoughtModal, setShowThoughtModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const [newBadgeUnlocked, setNewBadgeUnlocked] = useState(null);

  // Upgrade 19 & 15: Session Tracker & Activity Timeline states
  const [activities, setActivities] = useState([]);
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionSubject, setSessionSubject] = useState("");
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sessionTimer, setSessionTimer] = useState(null);
  const [courseSubjects, setCourseSubjects] = useState([]);

  // Chatbot states
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState(() => {
    const savedHistory = sessionStorage.getItem("chat_history");
    return savedHistory ? JSON.parse(savedHistory) : [
      { text: "Hi! I am your TrackMyStudy AI helper. Ask me about study tips, programming, or exam preparation!", sender: "ai" }
    ];
  });
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Sync chat history to session storage
  useEffect(() => {
    sessionStorage.setItem("chat_history", JSON.stringify(chatMessages));
  }, [chatMessages]);

  // Fetch all data safely
  const fetchAllData = async () => {
    if (!student?.id) return;
    try {
      const [
        dashRes, thoughtRes, predRes, burnRes,
        insRes, achRes, goalsRes, rankRes, suggsRes, tipRes
      ] = await Promise.allSettled([
        getDashboard(student.id),
        getThought(student.id),
        getPrediction(student.id),
        getBurnout(student.id),
        getInsights(student.id),
        getAchievements(student.id),
        getGoals(student.id),
        getRankings(student.id),
        getPlannerSuggestions(student.id),
        getLearningTip()
      ]);

      if (dashRes.status === "fulfilled") setDash(dashRes.value.data);
      if (thoughtRes.status === "fulfilled") setThought(thoughtRes.value.data);
      if (predRes.status === "fulfilled") setPredict(predRes.value.data);
      if (burnRes.status === "fulfilled") setBurnout(burnRes.value.data);
      if (insRes.status === "fulfilled") setInsights(insRes.value.data);
      
      if (achRes.status === "fulfilled") {
        setAchievements(achRes.value.data);
        const newBadge = achRes.value.data.find(b => b.is_new);
        if (newBadge) {
          setNewBadgeUnlocked(newBadge);
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 5000);
        }
      }
      
      if (goalsRes.status === "fulfilled") setGoals(goalsRes.value.data);
      if (rankRes.status === "fulfilled") setRankings(rankRes.value.data);
      if (suggsRes.status === "fulfilled") setPlannerSuggestions(suggsRes.value.data);
      if (tipRes.status === "fulfilled") setLearningTip(tipRes.value.data);

      if (!sessionStorage.getItem("thought_shown")) {
        setShowThoughtModal(true);
        sessionStorage.setItem("thought_shown", "true");
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (student?.id) {
      fetchAllData();
      const interval = setInterval(fetchAllData, 20000);
      return () => clearInterval(interval);
    }
  }, [student]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatOpen]);

  const fetchActivities = async () => {
    if (!student?.id) return;
    try {
      const res = await getActivities(student.id);
      setActivities(res.data || []);
    } catch (err) {
      console.error("Activities error:", err);
    }
  };

  useEffect(() => {
    if (student?.id) {
      fetchActivities();
    }
  }, [student]);

  // Fetch subjects for the Live Study Tracker based on student's course
  useEffect(() => {
    const fetchCourseSubjects = async () => {
      const courseName = student?.course_name;
      if (!courseName || courseName === "N/A") {
        // Fallback: use subjects from study logs via profile
        try {
          const { getProfile } = await import("../api/api");
          const profileRes = await getProfile(student.id);
          const subjectsFromLogs = profileRes.data?.subjects || [];
          if (subjectsFromLogs.length > 0) {
            setCourseSubjects(subjectsFromLogs);
            setSessionSubject(subjectsFromLogs[0]);
          } else {
            setCourseSubjects(["Revision", "General Studies"]);
            setSessionSubject("Revision");
          }
        } catch {
          setCourseSubjects(["Revision", "General Studies"]);
          setSessionSubject("Revision");
        }
        return;
      }
      try {
        const res = await getSubjects(courseName);
        const subjectList = res.data || [];
        if (subjectList.length > 0) {
          setCourseSubjects(subjectList);
          setSessionSubject(subjectList[0]);
        } else {
          setCourseSubjects(["Revision", "General Studies"]);
          setSessionSubject("Revision");
        }
      } catch {
        setCourseSubjects(["Revision", "General Studies"]);
        setSessionSubject("Revision");
      }
    };
    if (student?.id) fetchCourseSubjects();
  }, [student]);

  const handleStartSession = useCallback(async () => {
    try {
      await startStudySession({ student_id: student.id, subject: sessionSubject });
      setSessionActive(true);
      setSessionSeconds(0);
      if (sessionTimer) clearInterval(sessionTimer);
      const timer = setInterval(() => {
        setSessionSeconds(prev => prev + 1);
      }, 1000);
      setSessionTimer(timer);
      fetchActivities();
    } catch (err) {
      console.error(err);
    }
  }, [student?.id, sessionSubject, sessionTimer]);

  const handleStopSession = useCallback(async () => {
    if (sessionTimer) clearInterval(sessionTimer);
    try {
      await stopStudySession({ student_id: student.id });
      setSessionActive(false);
      setSessionSeconds(0);
      setSessionTimer(null);
      fetchAllData();
      fetchActivities();
    } catch (err) {
      console.error(err);
    }
  }, [student?.id, sessionTimer]);

  const formatTimer = (totalSecs) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Dynamic Time Greeting
  const getGreetingData = () => {
    const hours = new Date().getHours();
    if (hours >= 5 && hours < 12) {
      return {
        text: "Good Morning",
        emoji: "🌅",
        quote: "Morning is for productivity. Rise, shine, and let's get things done!"
      };
    }
    if (hours >= 12 && hours < 17) {
      return {
        text: "Good Afternoon",
        emoji: "☀️",
        quote: "Stay focused. Deep study sessions now yield big results later."
      };
    }
    if (hours >= 17 && hours < 21) {
      return {
        text: "Good Evening",
        emoji: "🌆",
        quote: "Keep going. Every page turned is a step closer to your goals."
      };
    }
    return {
      text: "Good Night",
      emoji: "🌙",
      quote: "Rest well and prepare for tomorrow. Your brain processed a lot today!"
    };
  };

  const [greeting, setGreeting] = useState(getGreetingData());

  useEffect(() => {
    setGreeting(getGreetingData());
    const timer = setInterval(() => {
      setGreeting(getGreetingData());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Study XP & Level Calculation
  const totalHrs = dash?.total_hours || 0;
  const xp = Math.round(totalHrs * 6);
  const getLevelInfo = (score) => {
    if (score < 100) return { title: "Beginner", next: 100, progress: (score / 100) * 100 };
    if (score < 300) return { title: "Learner", next: 300, progress: ((score - 100) / 200) * 100 };
    if (score < 600) return { title: "Scholar", next: 600, progress: ((score - 300) / 300) * 100 };
    if (score < 1000) return { title: "Expert", next: 1000, progress: ((score - 600) / 400) * 100 };
    return { title: "Master", next: 5000, progress: 100 };
  };
  const levelInfo = getLevelInfo(xp);

  const todayHrs = burnout?.today_hours || 0;
  const todayGoal = 3.0;
  const remainingHrs = Math.max(0, todayGoal - todayHrs);

  const getProductivityScore = () => {
    if (!dash) return 0;
    const streakMult = Math.min(20, (dash.streak || 0) * 4);
    const hourMult = Math.min(30, (dash.daily_average || 0) * 8);
    return Math.min(100, Math.round(40 + streakMult + hourMult));
  };
  const productivityScore = getProductivityScore();

  // Chat message submit
  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = { text: chatInput, sender: "user" };
    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    setChatInput("");
    setChatLoading(true);

    sendChatMessage({ 
      message: chatInput, 
      student_id: student.id,
      history: chatMessages 
    })
      .then((res) => {
        setChatMessages((prev) => [...prev, { text: res.data.reply || res.data.response, sender: "ai" }]);
      })
      .catch((err) => {
        console.error(err);
        setChatMessages((prev) => [...prev, { text: "AI is temporarily unavailable. Please try again.", sender: "ai" }]);
      })
      .finally(() => setChatLoading(false));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit(e);
    }
  };

  const clearChat = () => {
    setChatMessages([
      { text: "Hi! I am your TrackMyStudy AI helper. Ask me about study tips, programming, or exam preparation!", sender: "ai" }
    ]);
  };

  const getBurnoutColor = (level) => {
    if (level === "low") return "#10b981"; 
    if (level === "medium") return "#eab308"; 
    if (level === "high") return "#f97316"; 
    return "#ef4444"; 
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="max-w-6xl mx-auto flex flex-col gap-6"
    >
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
          {Array.from({ length: 60 }).map((_, i) => {
            const left = Math.random() * 100;
            const delay = Math.random() * 2;
            const duration = 2 + Math.random() * 3;
            const size = 5 + Math.random() * 10;
            const color = ["#2dd4bf", "#f97316", "#a855f7", "#3b82f6", "#eab308"][i % 5];
            return (
              <motion.div
                key={i}
                className="absolute top-[-20px] rounded-full"
                style={{ left: `${left}%`, width: size, height: size, backgroundColor: color }}
                animate={{ y: ["0vh", "105vh"], x: ["0px", `${(Math.random() - 0.5) * 100}px`], rotate: [0, 360] }}
                transition={{ duration, delay, repeat: Infinity, ease: "linear" }}
              />
            );
          })}
        </div>
      )}

      {/* Thought Modal */}
      <Modal isOpen={showThoughtModal} onClose={() => setShowThoughtModal(false)} title="Daily Inspiration ✨">
        <div className="flex flex-col items-center text-center gap-5 py-2">
          <div className="w-14 h-14 rounded-2xl bg-teal-500/10 flex items-center justify-center text-teal-400">
            <Quote size={28} />
          </div>
          <div>
            <p className="text-lg font-body italic text-white leading-relaxed">"{thought?.thought_text}"</p>
            <p className="text-teal-500 font-display font-semibold mt-3 text-sm">— {thought?.author}</p>
          </div>
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowThoughtModal(false)} 
            className="w-full bg-teal-500 text-navy-950 font-bold py-2.5 rounded-xl transition-all text-sm btn-premium"
          >
            Focus & Start!
          </motion.button>
        </div>
      </Modal>

      {/* Badge Unlocked Notification Modal */}
      <AnimatePresence>
        {newBadgeUnlocked && (
          <Modal isOpen={!!newBadgeUnlocked} onClose={() => setNewBadgeUnlocked(null)} title="New Achievement Unlocked! 🏆">
            <div className="flex flex-col items-center text-center gap-4 py-4">
              <motion.div
                initial={{ scale: 0.5, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                className="w-20 h-20 bg-teal-500/20 text-teal-400 border border-teal-500/30 rounded-full flex items-center justify-center shadow-xl shadow-teal-500/15"
              >
                <Award size={48} className="animate-pulse" />
              </motion.div>
              <div>
                <h4 className="text-xl font-display font-extrabold text-white">{newBadgeUnlocked.name}</h4>
                <p className="text-xs text-slate-400 mt-1">{newBadgeUnlocked.description}</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setNewBadgeUnlocked(null)}
                className="w-full bg-teal-500 text-navy-950 font-bold py-2.5 rounded-xl text-sm btn-premium"
              >
                Awesome!
              </motion.button>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* HEADER ROW */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-black text-white flex items-center gap-2">
            <span>{greeting.text}, {student?.name?.split(" ")[0]}!</span>
            <span>{greeting.emoji}</span>
          </h1>
          <p className="text-xs text-slate-400 font-body mt-1">{greeting.quote}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-navy-800/80 border border-navy-700/60 hover:bg-navy-700 text-teal-400 font-bold px-4 py-2.5 rounded-xl text-xs transition-all no-print shadow-md btn-premium"
          >
            <Download size={14} />
            <span>Generate Report</span>
          </motion.button>
        </div>
      </div>

      {/* STUDY SESSION TRACKER (UPGRADE 19) */}
      <div className="glass-card glow-card rounded-3xl p-5 flex flex-col sm:flex-row justify-between items-center gap-4 no-print">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-500/10 flex items-center justify-center text-teal-400 shrink-0">
            <Clock size={20} className={sessionActive ? "animate-spin" : ""} />
          </div>
          <div>
            <h3 className="text-xs font-display font-black text-white uppercase tracking-wider">Live Study Tracker</h3>
            <p className="text-[10px] text-slate-400 mt-0.5 font-semibold">
              {sessionActive ? `Now Studying: ${sessionSubject}` : "Ready to study? Start a session below."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {!sessionActive ? (
            <>
              <select
                value={sessionSubject}
                onChange={(e) => setSessionSubject(e.target.value)}
                className="bg-navy-900 border border-navy-700 text-slate-300 text-xs px-2.5 py-1.5 rounded-xl focus:outline-none"
              >
                {courseSubjects.length === 0 ? (
                  <option value="Revision">Loading subjects...</option>
                ) : (
                  courseSubjects.map((subj) => (
                    <option key={subj} value={subj}>{subj}</option>
                  ))
                )}
                <option value="Revision">Revision</option>
                <option value="Other">Other</option>
              </select>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleStartSession}
                className="bg-teal-500 hover:bg-teal-400 text-navy-950 px-4 py-2 rounded-xl text-xs font-bold font-display shadow-md shadow-teal-500/10"
              >
                Start Study Session
              </motion.button>
            </>
          ) : (
            <>
              <span className="text-lg font-mono font-bold text-teal-400 bg-navy-900 px-3 py-1.5 rounded-xl border border-navy-700">
                {formatTimer(sessionSeconds)}
              </span>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleStopSession}
                className="bg-red-500 hover:bg-red-400 text-white px-4 py-2 rounded-xl text-xs font-bold font-display"
              >
                Complete & Log Hours
              </motion.button>
            </>
          )}
        </div>
      </div>

      {/* SKELETON OR ACTUAL UI METRICS (FEATURE 21) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Metrics glass-card glow-card */}
          <div className="lg:col-span-2 glass-card glow-card rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between print-card">
            <div className="absolute inset-0 bg-gradient-to-r from-teal-500/5 to-transparent pointer-events-none" />
            
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-sm font-display font-black text-white">Today's Progress Status</h3>
              <span className="text-[10px] bg-teal-500/10 border border-teal-500/20 text-teal-400 font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">Active Tracker</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black">Today's Hours</p>
                <p className="text-2xl font-display font-black text-white mt-1">
                  <AnimatedCounter value={todayHrs} />
                </p>
                <p className="text-[9px] text-slate-400 mt-0.5">Target: {todayGoal}h</p>
              </div>
              <div className="p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black">Remaining Hours</p>
                <p className="text-2xl font-display font-black text-white mt-1">
                  <AnimatedCounter value={remainingHrs} />
                </p>
                <p className="text-[9px] text-slate-400 mt-0.5">to complete goal</p>
              </div>
              <div className="p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black">AI Study Focus</p>
                <p className="text-base font-display font-black text-teal-400 mt-1.5 truncate">{predict?.focus_subject || "Revision"}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">weakest subject focus</p>
              </div>
              <div className="p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black">Active Streak</p>
                <p className="text-2xl font-display font-black text-white mt-1">
                  <AnimatedCounter value={dash?.streak || 0} />
                </p>
                <p className="text-[9px] text-slate-400 mt-0.5">days in a row</p>
              </div>
            </div>

            {/* Study Level XP progress bar */}
            <div className="mt-5 border-t border-navy-700/50 pt-4">
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="font-display font-extrabold text-slate-300">SaaS Level: <span className="text-teal-400">{levelInfo.title}</span></span>
                <span className="text-slate-400 font-mono text-[10px]"><AnimatedCounter value={xp} /> / {levelInfo.next} XP</span>
              </div>
              <div className="w-full bg-navy-900/60 rounded-full h-3 border border-navy-700/40 overflow-hidden p-[1px]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${levelInfo.progress}%` }}
                  className="bg-gradient-to-r from-teal-500 to-emerald-400 h-full rounded-full"
                />
              </div>
            </div>
          </div>

          {/* Productivity Gauge / Burnout Risk (FEATURE 9 & 14) */}
          <div className="glass-card glow-card rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between print-card">
            <h3 className="text-sm font-display font-black text-white mb-4">Engagement & Burnout</h3>
            <div className="flex justify-around items-center gap-4">
              
              {/* Productivity Circular Gauge */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="absolute w-full h-full -rotate-90">
                    <circle cx="50%" cy="50%" r="40%" className="stroke-navy-700 fill-none" strokeWidth="4" />
                    <circle
                      cx="50%"
                      cy="50%"
                      r="40%"
                      className="stroke-teal-400 fill-none"
                      strokeWidth="4"
                      strokeDasharray="150"
                      strokeDashoffset={150 - (150 * productivityScore) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="text-lg font-display font-black text-white">
                    <AnimatedCounter value={productivityScore} suffix="%" />
                  </span>
                </div>
                <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Productivity</span>
              </div>

              {/* Burnout Circular Gauge */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="absolute w-full h-full -rotate-90">
                    <circle cx="50%" cy="50%" r="40%" className="stroke-navy-700 fill-none" strokeWidth="4" />
                    <circle
                      cx="50%"
                      cy="50%"
                      r="40%"
                      className="fill-none"
                      style={{ stroke: getBurnoutColor(burnout?.burnout_status || "low") }}
                      strokeWidth="4"
                      strokeDasharray="150"
                      strokeDashoffset={150 - (150 * (burnout?.score || 20)) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="text-xs font-display font-black text-white uppercase" style={{ color: getBurnoutColor(burnout?.burnout_status || "low") }}>
                    {burnout?.burnout_status || "LOW"}
                  </span>
                </div>
                <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Burnout Risk</span>
              </div>
              
            </div>
            <div className="text-[10px] text-slate-400 text-center italic mt-4 border-t border-navy-700/50 pt-2.5 truncate">
              {burnout?.message || "Maintaining a healthy study balance!"}
            </div>
          </div>
        </div>
      )}

      {/* STATS DETAILS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Dynamic tips card */}
        {learningTip && (
          <div className="glass-card glow-card rounded-3xl p-5 flex flex-col justify-between print-card">
            <div>
              <div className="flex justify-between items-start mb-3">
                <span className="text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                  <Brain size={8} />
                  <span>SaaS Learning Tip</span>
                </span>
                <span className="text-[9px] text-slate-500 uppercase font-semibold">{learningTip.type}</span>
              </div>
              <p className="text-xs text-white leading-relaxed mt-2 italic">"{learningTip.content}"</p>
            </div>
            <p className="text-[10px] text-teal-400 font-bold uppercase tracking-wider mt-4">— {learningTip.author}</p>
          </div>
        )}

        {/* Goals Recommendation Card */}
        {goals && (
          <div className="glass-card glow-card rounded-3xl p-5 flex flex-col justify-between print-card">
            <div>
              <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center justify-between mb-3">
                <span>Recommended Goal</span>
                <span className="text-[10px] text-teal-400">Confidence: {goals.confidence_score}%</span>
              </h3>
              <div className="flex justify-between items-center py-2">
                <div>
                  <p className="text-2xl font-display font-extrabold text-white">
                    <AnimatedCounter value={goals.suggested_goal} suffix=" hrs" />
                  </p>
                  <p className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Suggested Target</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-display font-semibold text-slate-300">
                    <AnimatedCounter value={goals.current_average} suffix=" hrs" />
                  </p>
                  <p className="text-[9px] text-slate-500 uppercase tracking-widest mt-1">Previous Week Avg</p>
                </div>
              </div>
            </div>
            <div className="text-[9px] text-teal-400 bg-teal-500/5 border border-teal-500/10 p-2 rounded-xl text-center font-body mt-2.5">
              Refined by {goals.days_studied} active study days last week.
            </div>
          </div>
        )}

        {/* Top subject rankings list */}
        <div className="glass-card glow-card rounded-3xl p-5 print-card">
          <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 mb-3">Top Subject Rankings</h3>
          {rankings.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-4">No rankings available yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {rankings.slice(0, 3).map((r, index) => (
                <div key={r.subject} className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-navy-900/60 border border-navy-700/30">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-extrabold text-teal-500">#{index + 1}</span>
                    <span className="font-bold text-white">{r.subject}</span>
                  </div>
                  <div className="text-slate-400 text-[10px] font-mono">{r.hours} hrs</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Heatmap Grid */}
      <Heatmap />

      {/* BOTTOM SECTIONS: TIMETABLE, INSIGHTS & TIMELINE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timetable Suggestions */}
        {plannerSuggestions && (
          <div className="glass-card glow-card rounded-3xl p-5 print-card">
            <h3 className="text-sm font-display font-bold text-white mb-4">Tomorrow's timetable suggestion</h3>
            {plannerSuggestions.exam_alert && (
              <div className="mb-3 p-2 text-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-300 font-bold rounded-xl truncate">
                ⚠️ {plannerSuggestions.exam_alert}
              </div>
            )}
            <div className="flex flex-col gap-3">
              {plannerSuggestions.timetable.map((t) => (
                <div key={t.time} className="flex items-start gap-3 border-l-2 border-teal-500 pl-3">
                  <div className="min-w-[110px]">
                    <span className="text-[10px] text-teal-400 font-mono block">{t.time}</span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{t.activity}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">{t.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Study Insights list */}
        <div className="glass-card glow-card rounded-3xl p-5 print-card">
          <h3 className="text-sm font-display font-bold text-white mb-4">AI Study Insights</h3>
          <div className="flex flex-col gap-3">
            {insights.slice(0, 4).map((ins, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 rounded-2xl bg-navy-900/60 border border-navy-700/40"
              >
                <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-400 shrink-0">
                  <Sparkles size={16} />
                </div>
                <p className="text-xs text-slate-200">{ins.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Timeline (UPGRADE 15) */}
        <div className="glass-card glow-card rounded-3xl p-5 print-card flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-display font-bold text-white mb-4">Activity Timeline</h3>
            <div className="flex flex-col gap-3 max-h-[220px] overflow-y-auto pr-1">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4">No recent activity logged.</p>
              ) : (
                activities.slice(0, 5).map((act, idx) => (
                  <div key={idx} className="flex gap-3 items-start text-xs border-l-2 border-teal-500/30 pl-2.5 py-0.5">
                    <div className="flex-1">
                      <p className="text-slate-200 leading-relaxed font-semibold">{act.description}</p>
                      <span className="text-[9px] text-slate-500 block font-mono mt-0.5">
                        {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

    </motion.div>
  );
};

export default Dashboard;