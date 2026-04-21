import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { User, Mail, Hash, BookOpen, GraduationCap, X, Camera, RefreshCw, Trash2 } from "lucide-react";
import { getProfile, deleteSubject, updateProfilePic } from "../api/api";
import useAuth from "../hooks/useAuth";
import Loader from "../components/Loader";
import { getInitials, formatDate } from "../utils/helpers";

const MOCK_PROFILE = {
  name:       "Alex Johnson",
  email:      "alex@example.com",
  student_id: "STU-001",
  grade:      "10th",
  joined:     "2024-08-01",
  subjects:   ["Mathematics", "Science", "English", "History", "CS"],
};

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-4 py-4 border-b border-navy-600/50 last:border-0">
    <div className="p-2 rounded-lg bg-navy-700/60 shrink-0">
      <Icon size={15} className="text-teal-400" />
    </div>
    <div className="flex flex-col gap-0.5 min-w-0">
      <span className="text-xs font-body text-slate-500 uppercase tracking-widest">
        {label}
      </span>
      <span className="text-sm font-body text-white truncate">{value}</span>
    </div>
  </div>
);

const Profile = () => {
  const { student, updateStudentData } = useAuth();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError]     = useState("");

  const fetchProfile = async () => {
    try {
      const res = await getProfile(student.id);
      setData(res.data);
      if (res.data.profile_pic !== student.profile_pic) {
        updateStudentData({ profile_pic: res.data.profile_pic });
      }
    } catch {
      setData(MOCK_PROFILE);
      setError("Using demo data — backend unavailable.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Photo is too large (max 2MB).");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        setUploading(true);
        const base64String = reader.result;
        await updateProfilePic({ student_id: student.id, image: base64String });
        updateStudentData({ profile_pic: base64String });
        await fetchProfile();
      } catch (err) {
        alert("Upload failed.");
      } finally {
        setUploading(false);
      }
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
      await fetchProfile();
    } catch (err) {
      alert("Removal failed.");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (student?.id) fetchProfile();
  }, [student]);

  const handleDeleteSubject = async (subjectName) => {
    if (!window.confirm(`Delete logs for ${subjectName}?`)) return;
    try {
      await deleteSubject(student.id, subjectName);
      fetchProfile();
    } catch (err) {
      alert("Failed.");
    }
  };

  if (loading) return <Loader message="Loading profile..." />;

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">Profile</h1>
        <p className="text-slate-400 text-sm font-body mt-1">Your details and account info.</p>
      </motion.div>

      {error && <div className="mb-6 px-4 py-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-sm font-body">⚠️ {error}</div>}

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="bg-navy-800/60 border border-navy-600/50 rounded-3xl p-8 mb-6 flex flex-col sm:flex-row items-center gap-6">
        {/* Avatar Area */}
        <div className="relative group shrink-0">
          <motion.div className="w-28 h-28 rounded-full bg-navy-700 border-2 border-navy-600 flex items-center justify-center overflow-hidden relative">
            {data?.profile_pic ? (
              <img src={data.profile_pic} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl font-display font-extrabold text-teal-300">{getInitials(data?.name)}</span>
            )}

            {/* Hover UI */}
            <div className="absolute inset-0 bg-navy-900/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3">
              {uploading ? (
                <RefreshCw size={24} className="text-teal-400 animate-spin" />
              ) : (
                <>
                  <label className="flex flex-col items-center cursor-pointer hover:text-teal-400 transition-colors">
                    <Camera size={20} className="text-white" />
                    <span className="text-[10px] text-white uppercase font-bold mt-1">Change</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                  </label>
                  
                  {data?.profile_pic && (
                    <button onClick={handleRemovePhoto} className="flex flex-col items-center hover:text-red-400 transition-colors group/trash">
                      <Trash2 size={20} className="text-white group-hover/trash:text-red-400" />
                      <span className="text-[10px] text-white group-hover/trash:text-red-400 uppercase font-bold mt-1">Remove</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <h2 className="text-2xl font-display font-bold text-white">{data?.name}</h2>
          <div className="flex flex-wrap gap-2 mt-2">
            {data?.education_type && <span className="text-[10px] font-body text-teal-300 bg-teal-500/15 border border-teal-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">{data.education_type}</span>}
            {data?.course_name && <span className="text-[10px] font-body text-teal-300 bg-teal-500/15 border border-teal-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">{data.course_name}</span>}
          </div>
          <p className="text-sm font-body text-slate-500 mt-2">Member since {formatDate(data?.joined) || "Recently"}</p>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-navy-800/60 border border-navy-600/50 rounded-3xl p-6 mb-6">
        <h3 className="font-display font-semibold text-white text-base mb-2">Account Details</h3>
        <InfoRow icon={User} label="Full Name" value={data?.name} />
        <InfoRow icon={Mail} label="Email" value={data?.email} />
        <InfoRow icon={GraduationCap} label="Course" value={data?.course_name} />
        <InfoRow icon={Hash} label="Student ID" value={data?.student_id} />
      </motion.div>

      {data?.subjects?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-navy-800/60 border border-navy-600/50 rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen size={16} className="text-teal-400" />
            <h3 className="font-display font-semibold text-white text-base">Enrolled Subjects</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.subjects.map((s) => (
              <div key={s} className="group relative flex items-center gap-2 text-xs font-body text-slate-300 bg-navy-700/80 border border-navy-600 px-3 py-1.5 rounded-xl transition-all">
                {s}
                <button onClick={() => handleDeleteSubject(s)} className="p-1 rounded-md hover:bg-red-500/20 hover:text-red-400 text-slate-500 transition-colors">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Profile;