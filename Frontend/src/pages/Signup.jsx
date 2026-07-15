import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { User, Mail, Lock, Eye, EyeOff, UserPlus, BookOpen, GraduationCap } from "lucide-react";
import { signupUser, getEducationTypes, getCourses, getSubjects } from "../api/api";
import useAuth from "../hooks/useAuth";
import { APP_NAME, APP_TAGLINE } from "../utils/constants";

const Signup = () => {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [form, setForm] = useState({ 
    name: "", 
    email: "", 
    password: "", 
    secret_word: "",
    education_type: "",
    course_name: ""
  });
  const [educationTypes, setEducationTypes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  useEffect(() => {
    const fetchEduTypes = async () => {
      try {
        const res = await getEducationTypes();
        setEducationTypes(res.data);
      } catch (err) {
        console.error("Failed to fetch education types", err);
      }
    };
    fetchEduTypes();
  }, []);

  useEffect(() => {
    if (form.education_type) {
      const fetchCourses = async () => {
        try {
          const res = await getCourses(form.education_type);
          setCourses(res.data);
          setForm(prev => ({ ...prev, course_name: "" }));
          setSubjects([]);
        } catch (err) {
          console.error("Failed to fetch courses", err);
        }
      };
      fetchCourses();
    }
  }, [form.education_type]);

  useEffect(() => {
    if (form.course_name) {
      const fetchSubjects = async () => {
        try {
          const res = await getSubjects(form.course_name);
          setSubjects(res.data);
        } catch (err) {
          console.error("Failed to fetch subjects", err);
        }
      };
      fetchSubjects();
    }
  }, [form.course_name]);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!form.education_type || !form.course_name) {
      setError("Please select your education type and course");
      setLoading(false);
      return;
    }

    try {
      const res = await signupUser(form);
      const { student_id, name } = res.data;
      login(student_id, name, null, form.course_name, form.education_type);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err?.response?.data?.error || "Signup failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { name: "name",        label: "Full Name",    type: "text",     icon: User,  placeholder: "John Doe" },
    { name: "email",       label: "Email",        type: "email",    icon: Mail,  placeholder: "you@example.com" },
    { name: "password",    label: "Password",     type: "password", icon: Lock,  placeholder: "••••••••" },
    { name: "secret_word", label: "Secret Word",  type: "text",     icon: Lock,  placeholder: "Your favorite movie/pet" },
  ];

  return (
    <div className="min-h-screen bg-navy-900 flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md relative z-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-display font-extrabold text-teal-400 tracking-tight">
            {APP_NAME}
          </h1>
          <p className="text-slate-400 font-body text-sm mt-1">{APP_TAGLINE}</p>
        </div>

        {/* Card */}
        <div className="bg-navy-800/80 border border-navy-600/60 rounded-3xl
          p-8 backdrop-blur-md shadow-2xl">
          <h2 className="text-xl font-display font-semibold text-white mb-6">
            Create your account ✨
          </h2>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border
                border-red-500/30 text-red-400 text-sm font-body"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {fields.map(({ name, label, type, icon: Icon, placeholder }, i) => (
              <motion.div
                key={name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex flex-col gap-1.5"
              >
                <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                  {label}
                </label>
                <div className="relative">
                  <Icon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                    text-slate-500 pointer-events-none" />
                  <input
                    type={name === "password" && showPass ? "text" : type}
                    name={name}
                    value={form[name]}
                    onChange={handleChange}
                    required
                    placeholder={placeholder}
                    className="w-full bg-navy-700/60 border border-navy-600 rounded-xl
                      pl-10 pr-4 py-3 text-sm font-body text-white placeholder-slate-600
                      focus:outline-none focus:border-teal-500/60 focus:ring-1
                      focus:ring-teal-500/30 transition-all"
                  />
                  {name === "password" && (
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2
                        text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}

            <div className="grid grid-cols-2 gap-4">
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="flex flex-col gap-1.5"
              >
                <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                  Education
                </label>
                <div className="relative">
                  <GraduationCap size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                    text-slate-500 pointer-events-none" />
                  <select
                    name="education_type"
                    value={form.education_type}
                    onChange={handleChange}
                    required
                    className="w-full bg-navy-700/60 border border-navy-600 rounded-xl
                      pl-10 pr-4 py-3 text-sm font-body text-white appearance-none
                      focus:outline-none focus:border-teal-500/60 focus:ring-1"
                  >
                    <option value="">Select</option>
                    {educationTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 }}
                className="flex flex-col gap-1.5"
              >
                <label className="text-xs font-body text-slate-400 uppercase tracking-widest">
                  Course
                </label>
                <div className="relative">
                  <BookOpen size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2
                    text-slate-500 pointer-events-none" />
                  <select
                    name="course_name"
                    value={form.course_name}
                    onChange={handleChange}
                    required
                    disabled={!form.education_type}
                    className="w-full bg-navy-700/60 border border-navy-600 rounded-xl
                      pl-10 pr-4 py-3 text-sm font-body text-white appearance-none
                      disabled:opacity-50 focus:outline-none focus:border-teal-500/60 focus:ring-1"
                  >
                    <option value="">Select</option>
                    {courses.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </motion.div>
            </div>

            {/* Subjects Preview */}
            {subjects.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="p-3 bg-teal-500/5 border border-teal-500/20 rounded-xl overflow-hidden"
              >
                <p className="text-[10px] text-teal-400 uppercase tracking-wider mb-2">Subject Preview</p>
                <div className="flex flex-wrap gap-2">
                  {subjects.map(s => (
                    <span key={s} className="px-2 py-0.5 bg-teal-500/10 text-teal-300 text-[11px] rounded-md border border-teal-500/10">
                      {s}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.97 }}
              className="mt-2 w-full flex items-center justify-center gap-2
                bg-teal-500 hover:bg-teal-400 disabled:opacity-50 disabled:cursor-not-allowed
                text-navy-900 font-display font-bold py-3 rounded-xl
                transition-colors duration-200 shadow-lg shadow-teal-500/20"
            >
              {loading ? (
                <span className="animate-spin w-4 h-4 border-2 border-navy-900
                  border-t-transparent rounded-full" />
              ) : (
                <>
                  <UserPlus size={17} />
                  Create Account
                </>
              )}
            </motion.button>
          </form>

          <p className="text-center text-sm font-body text-slate-500 mt-6">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-teal-400 hover:text-teal-300 font-medium transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Signup;