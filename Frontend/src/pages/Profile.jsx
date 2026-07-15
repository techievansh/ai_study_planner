import { useEffect, useState, memo } from "react";
import { motion } from "framer-motion";
import {
  User, Mail, Hash, BookOpen, GraduationCap, X, Camera, RefreshCw, Trash2,
  Clock, TrendingUp, Calendar, Award, Flame, Shield, Crown, Target,
  CalendarCheck, Compass, CheckCircle2, Lock
} from "lucide-react";
import { getProfile, deleteSubject, updateProfilePic, getAchievements, getDashboard } from "../api/api";
import useAuth from "../hooks/useAuth";
import Loader from "../components/Loader";
import { getInitials, formatDate } from "../utils/helpers";

// ─── Badge Icon Map ───────────────────────────────────────────────
const BADGE_ICONS = {
  Award, Clock, Compass, Shield, Crown, Flame, Target, CalendarCheck, CheckCircle2
};

// ─── Stagger animation variants ──────────────────────────────────
const containerVar = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
};
const itemVar = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
};

// ─── Info Row ────────────────────────────────────────────────────
const InfoRow = memo(({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-4 py-3.5 border-b border-navy-700/40 last:border-0">
    <div className="w-8 h-8 rounded-xl bg-navy-700/60 border border-navy-600/40 flex items-center justify-center shrink-0">
      <Icon size={14} className="text-teal-400" />
    </div>
    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
      <span className="text-[10px] font-body text-slate-500 uppercase tracking-widest">{label}</span>
      <span className="text-sm font-body text-white truncate">{value || "—"}</span>
    </div>
  </div>
));

// ─── Stat Card ───────────────────────────────────────────────────
const StatCard = memo(({ icon: Icon, label, value, color = "teal" }) => {
  const colorMap = {
    teal: "text-teal-400 bg-teal-500/10 border-teal-500/20",
    orange: "text-orange-400 bg-orange-500/10 border-orange-500/20",
    purple: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    green: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  };
  return (
    <motion.div
      variants={itemVar}
      className="stat-card p-4 flex flex-col gap-2"
    >
      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${colorMap[color]}`}>
        <Icon size={16} />
      </div>
      <p className="text-2xl font-display font-black text-white mt-1">{value ?? "—"}</p>
      <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">{label}</p>
    </motion.div>
  );
});

// ─── Achievement Badge ───────────────────────────────────────────
const AchievementBadge = memo(({ badge }) => {
  const Icon = BADGE_ICONS[badge.icon] || Award;
  return (
    <motion.div
      variants={itemVar}
      className={`relative flex flex-col items-center gap-2 p-3 rounded-2xl border text-center transition-all ${
        badge.unlocked
          ? "bg-teal-500/8 border-teal-500/20 badge-unlocked"
          : "bg-navy-800/40 border-navy-700/30 badge-locked"
      }`}
      title={badge.description}
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
        badge.unlocked ? "bg-teal-500/15 text-teal-400" : "bg-navy-700/60 text-slate-600"
      }`}>
        {badge.unlocked ? <Icon size={18} /> : <Lock size={14} />}
      </div>
      <p className={`text-[9px] font-bold uppercase tracking-wide leading-tight ${
        badge.unlocked ? "text-teal-300" : "text-slate-600"
      }`}>
        {badge.name}
      </p>
    </motion.div>
  );
});

const Profile = () => {
  const { student, updateStudentData } = useAuth();
  const [data, setData]       = useState(null);
  const [stats, setStats]     = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError]     = useState("");

  const fetchAll = async () => {
    try {
      const [profileRes, dashRes, achRes] = await Promise.allSettled([
        getProfile(student.id),
        getDashboard(student.id),
        getAchievements(student.id),
      ]);
      if (profileRes.status === "fulfilled") {
        const pData = profileRes.value.data;
        setData(pData);
        if (pData.profile_pic !== student.profile_pic) {
          updateStudentData({ profile_pic: pData.profile_pic });
        }
      }
      if (dashRes.status === "fulfilled") setStats(dashRes.value.data);
      if (achRes.status === "fulfilled") setAchievements(achRes.value.data);
    } catch {
      setError("Failed to load some profile data.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { alert("Photo is too large (max 2MB)."); return; }
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        setUploading(true);
        const base64String = reader.result;
        await updateProfilePic({ student_id: student.id, image: base64String });
        updateStudentData({ profile_pic: base64String });
        await fetchAll();
      } catch { alert("Upload failed."); }
      finally { setUploading(false); }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async (e) => {
    e.stopPropagation(); e.preventDefault();
    if (!window.confirm("Remove profile photo?")) return;
    try {
      setUploading(true);
      await updateProfilePic({ student_id: student.id, image: "" });
      updateStudentData({ profile_pic: null });
      await fetchAll();
    } catch { alert("Removal failed."); }
    finally { setUploading(false); }
  };

  useEffect(() => { if (student?.id) fetchAll(); }, [student]);

  const handleDeleteSubject = async (subjectName) => {
    if (!window.confirm(`Delete all logs for "${subjectName}"? This cannot be undone.`)) return;
    try {
      await deleteSubject(student.id, subjectName);
      fetchAll();
    } catch { alert("Failed to delete subject."); }
  };

  if (loading) return <Loader message="Loading profile..." />;

  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <motion.div
      variants={containerVar}
      initial="hidden"
      animate="show"
      className="max-w-2xl mx-auto pb-8"
    >
      {/* Header */}
      <motion.div variants={itemVar} className="mb-6">
        <h1 className="text-3xl font-display font-black text-white">My Profile</h1>
        <p className="text-slate-400 text-sm font-body mt-1">Manage your account and track your progress.</p>
      </motion.div>

      {error && (
        <motion.div variants={itemVar} className="mb-5 px-4 py-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-sm font-body">
          ⚠️ {error}
        </motion.div>
      )}

      {/* Avatar + Name Card */}
      <motion.div
        variants={itemVar}
        className="glass-card rounded-3xl p-6 mb-5 relative overflow-hidden"
      >
        {/* Background gradient accent */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center gap-6 relative z-10">
          {/* Avatar with animated ring */}
          <div className="relative group shrink-0">
            <div className="avatar-ring w-28 h-28">
              <div className="avatar-ring-inner">
                {data?.profile_pic ? (
                  <img src={data.profile_pic} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-display font-extrabold text-teal-300">
                    {getInitials(data?.name)}
                  </span>
                )}
              </div>
            </div>

            {/* Camera overlay */}
            <div className="absolute inset-0 rounded-full bg-navy-900/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2.5 cursor-pointer z-10">
              {uploading ? (
                <RefreshCw size={22} className="text-teal-400 animate-spin" />
              ) : (
                <>
                  <label className="flex flex-col items-center cursor-pointer hover:text-teal-400 transition-colors">
                    <Camera size={20} className="text-white" />
                    <span className="text-[9px] text-white uppercase font-bold mt-1">Change</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                  </label>
                  {data?.profile_pic && (
                    <button onClick={handleRemovePhoto} className="flex flex-col items-center hover:text-red-400 transition-colors">
                      <Trash2 size={18} className="text-white hover:text-red-400" />
                      <span className="text-[9px] text-white uppercase font-bold mt-1">Remove</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Name + badges */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-2xl font-display font-black text-white">{data?.name}</h2>
            <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
              {data?.education_type && (
                <span className="text-[10px] font-bold text-teal-300 bg-teal-500/12 border border-teal-500/25 px-3 py-1 rounded-full uppercase tracking-wider">
                  {data.education_type}
                </span>
              )}
              {data?.course_name && (
                <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full uppercase tracking-wider">
                  {data.course_name}
                </span>
              )}
              {unlockedCount > 0 && (
                <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full flex items-center gap-1">
                  <Award size={9} />
                  {unlockedCount} Badge{unlockedCount !== 1 ? "s" : ""}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-2 font-body">
              {formatDate(data?.joined || data?.created_at)
                ? `Member since ${formatDate(data?.joined || data?.created_at)}`
                : "Recently Joined"}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats Row */}
      {stats && (
        <motion.div variants={containerVar} className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <StatCard icon={Clock} label="Total Hours" value={`${stats.total_hours}h`} color="teal" />
          <StatCard icon={Flame} label="Study Streak" value={`${stats.streak}d`} color="orange" />
          <StatCard icon={BookOpen} label="Sessions" value={stats.sessions_count} color="purple" />
          <StatCard icon={TrendingUp} label="Subjects" value={stats.subjects_covered} color="green" />
        </motion.div>
      )}

      {/* Account Details */}
      <motion.div variants={itemVar} className="glass-card rounded-3xl p-6 mb-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-navy-700/60 border border-navy-600/40 flex items-center justify-center">
            <User size={14} className="text-teal-400" />
          </div>
          <h3 className="font-display font-bold text-white text-base">Account Details</h3>
        </div>
        <InfoRow icon={User} label="Full Name" value={data?.name} />
        <InfoRow icon={Mail} label="Email Address" value={data?.email} />
        <InfoRow icon={GraduationCap} label="Course" value={data?.course_name} />
        <InfoRow icon={Hash} label="Student ID" value={data?.student_id} />
      </motion.div>

      {/* Enrolled Subjects */}
      {data?.subjects?.length > 0 && (
        <motion.div variants={itemVar} className="glass-card rounded-3xl p-6 mb-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-navy-700/60 border border-navy-600/40 flex items-center justify-center">
                <BookOpen size={14} className="text-teal-400" />
              </div>
              <h3 className="font-display font-bold text-white text-base">Enrolled Subjects</h3>
            </div>
            <span className="text-[10px] text-slate-500 bg-navy-700/60 border border-navy-600/40 px-2.5 py-1 rounded-full font-bold">
              {data.subjects.length} subjects
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.subjects.map((s) => (
              <motion.div
                key={s}
                whileHover={{ scale: 1.02 }}
                className="group flex items-center gap-2 text-xs font-body text-slate-300 bg-navy-800/60 border border-navy-600/50 hover:border-teal-500/30 px-3 py-2 rounded-xl transition-all"
              >
                <span>{s}</span>
                <button
                  onClick={() => handleDeleteSubject(s)}
                  className="p-0.5 rounded-md hover:bg-red-500/20 hover:text-red-400 text-slate-600 transition-colors"
                  title={`Remove ${s}`}
                >
                  <X size={11} />
                </button>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Achievements */}
      {achievements.length > 0 && (
        <motion.div variants={itemVar} className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <Award size={14} className="text-amber-400" />
              </div>
              <h3 className="font-display font-bold text-white text-base">Achievements</h3>
            </div>
            <span className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full font-bold">
              {unlockedCount} / {achievements.length} Unlocked
            </span>
          </div>
          <motion.div
            variants={containerVar}
            className="grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            {achievements.map((badge) => (
              <AchievementBadge key={badge.name} badge={badge} />
            ))}
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default Profile;