import { useState } from "react";
import { motion } from "framer-motion";
import {
  User, Briefcase, GraduationCap, Code2, Award, FileText, Plus, Trash2, Download,
  MapPin, Phone, Mail, Link as LinkIcon, BookOpen, Layout
} from "lucide-react";

const ResumeBuilder = () => {
  const [personal, setPersonal] = useState({
    name: "John Doe",
    title: "Software Engineer",
    email: "johndoe@example.com",
    phone: "+1 234 567 890",
    location: "New York, USA",
    website: "github.com/johndoe",
    summary: "Dedicated software engineer student with hands-on experience building clean web apps, data pipelines, and custom machine learning algorithms."
  });

  const [education, setEducation] = useState([
    { degree: "B.Tech in Artificial Intelligence & ML", school: "State University", year: "2023 - Present", gpa: "3.8/4.0" }
  ]);

  const [skills, setSkills] = useState("Python, JavaScript, React, Flask, SQLite, Scikit-learn, Git, Docker");

  const [projects, setProjects] = useState([
    { title: "TrackMyStudy SaaS Portal", tech: "React, Tailwind, Flask, SQLite", desc: "Built a fully functional study log manager with ML-based grade and burnout predictions." }
  ]);

  const [internships, setInternships] = useState([
    { role: "Software Engineering Intern", company: "Tech Labs", duration: "Summer 2025", details: "Assisted in optimizing SQL database structures and writing automated unit tests." }
  ]);

  const [certificates, setCertificates] = useState([
    { name: "Google Cloud Professional Machine Learning Engineer", issuer: "Google" }
  ]);

  const [languages, setLanguages] = useState("English (Fluent), Spanish (Basic)");

  // Item additions/deletions helpers
  const handleAddItem = (type) => {
    if (type === "edu") {
      setEducation([...education, { degree: "", school: "", year: "", gpa: "" }]);
    } else if (type === "proj") {
      setProjects([...projects, { title: "", tech: "", desc: "" }]);
    } else if (type === "intern") {
      setInternships([...internships, { role: "", company: "", duration: "", details: "" }]);
    } else if (type === "cert") {
      setCertificates([...certificates, { name: "", issuer: "" }]);
    }
  };

  const handleRemoveItem = (type, index) => {
    if (type === "edu") {
      setEducation(education.filter((_, idx) => idx !== index));
    } else if (type === "proj") {
      setProjects(projects.filter((_, idx) => idx !== index));
    } else if (type === "intern") {
      setInternships(internships.filter((_, idx) => idx !== index));
    } else if (type === "cert") {
      setCertificates(certificates.filter((_, idx) => idx !== index));
    }
  };

  const handleUpdateItem = (type, index, field, value) => {
    if (type === "edu") {
      setEducation(education.map((item, idx) => idx === index ? { ...item, [field]: value } : item));
    } else if (type === "proj") {
      setProjects(projects.map((item, idx) => idx === index ? { ...item, [field]: value } : item));
    } else if (type === "intern") {
      setInternships(internships.map((item, idx) => idx === index ? { ...item, [field]: value } : item));
    } else if (type === "cert") {
      setCertificates(certificates.map((item, idx) => idx === index ? { ...item, [field]: value } : item));
    }
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      
      {/* Header */}
      <div className="flex justify-between items-center no-print">
        <div>
          <h1 className="text-3xl font-display font-black text-white">ATS Resume Builder</h1>
          <p className="text-xs text-slate-400 mt-1">Compile your education, skills, and projects into a professional ATS-friendly single-page format.</p>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-navy-950 px-4 py-2.5 rounded-xl font-display font-bold text-xs shadow-md shadow-teal-500/10 btn-premium"
        >
          <Download size={15} />
          <span>Export Resume PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* Left Column: Input Form (hidden when printing) */}
        <div className="flex flex-col gap-6 no-print max-h-[750px] overflow-y-auto pr-2 scrollbar-thin">
          
          {/* Personal Info */}
          <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
            <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <User size={14} className="text-teal-400" />
              <span>Personal Details</span>
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Full Name"
                value={personal.name}
                onChange={(e) => setPersonal({ ...personal, name: e.target.value })}
                className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
              <input
                type="text"
                placeholder="Job Title"
                value={personal.title}
                onChange={(e) => setPersonal({ ...personal, title: e.target.value })}
                className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
              <input
                type="email"
                placeholder="Email Address"
                value={personal.email}
                onChange={(e) => setPersonal({ ...personal, email: e.target.value })}
                className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
              <input
                type="text"
                placeholder="Phone Number"
                value={personal.phone}
                onChange={(e) => setPersonal({ ...personal, phone: e.target.value })}
                className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
              <input
                type="text"
                placeholder="Location"
                value={personal.location}
                onChange={(e) => setPersonal({ ...personal, location: e.target.value })}
                className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
              <input
                type="text"
                placeholder="Portfolio Link / GitHub"
                value={personal.website}
                onChange={(e) => setPersonal({ ...personal, website: e.target.value })}
                className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
            <textarea
              placeholder="Professional Summary..."
              value={personal.summary}
              onChange={(e) => setPersonal({ ...personal, summary: e.target.value })}
              rows={3}
              className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          {/* Education list */}
          <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <GraduationCap size={14} className="text-teal-400" />
                <span>Education</span>
              </h3>
              <button onClick={() => handleAddItem("edu")} className="p-1 text-teal-400 hover:text-teal-300">
                <Plus size={16} />
              </button>
            </div>
            {education.map((edu, idx) => (
              <div key={idx} className="flex flex-col gap-3 p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl relative">
                <button onClick={() => handleRemoveItem("edu", idx)} className="absolute top-2 right-2 text-slate-500 hover:text-red-400">
                  <Trash2 size={13} />
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Degree / Course"
                    value={edu.degree}
                    onChange={(e) => handleUpdateItem("edu", idx, "degree", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="School / University"
                    value={edu.school}
                    onChange={(e) => handleUpdateItem("edu", idx, "school", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Duration / Year"
                    value={edu.year}
                    onChange={(e) => handleUpdateItem("edu", idx, "year", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="GPA / Grades"
                    value={edu.gpa}
                    onChange={(e) => handleUpdateItem("edu", idx, "gpa", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Technical Skills */}
          <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
            <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <Code2 size={14} className="text-teal-400" />
              <span>Technical Skills</span>
            </h3>
            <input
              type="text"
              placeholder="Languages, Frameworks, Tools (comma separated)..."
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          {/* Projects */}
          <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <FileText size={14} className="text-teal-400" />
                <span>Projects</span>
              </h3>
              <button onClick={() => handleAddItem("proj")} className="p-1 text-teal-400 hover:text-teal-300">
                <Plus size={16} />
              </button>
            </div>
            {projects.map((proj, idx) => (
              <div key={idx} className="flex flex-col gap-3 p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl relative">
                <button onClick={() => handleRemoveItem("proj", idx)} className="absolute top-2 right-2 text-slate-500 hover:text-red-400">
                  <Trash2 size={13} />
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Project Title"
                    value={proj.title}
                    onChange={(e) => handleUpdateItem("proj", idx, "title", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Technologies Used"
                    value={proj.tech}
                    onChange={(e) => handleUpdateItem("proj", idx, "tech", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                </div>
                <textarea
                  placeholder="Short description..."
                  value={proj.desc}
                  onChange={(e) => handleUpdateItem("proj", idx, "desc", e.target.value)}
                  rows={2}
                  className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* Internships / Experience */}
          <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <Briefcase size={14} className="text-teal-400" />
                <span>Internships</span>
              </h3>
              <button onClick={() => handleAddItem("intern")} className="p-1 text-teal-400 hover:text-teal-300">
                <Plus size={16} />
              </button>
            </div>
            {internships.map((intern, idx) => (
              <div key={idx} className="flex flex-col gap-3 p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl relative">
                <button onClick={() => handleRemoveItem("intern", idx)} className="absolute top-2 right-2 text-slate-500 hover:text-red-400">
                  <Trash2 size={13} />
                </button>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Role / Title"
                    value={intern.role}
                    onChange={(e) => handleUpdateItem("intern", idx, "role", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none col-span-1"
                  />
                  <input
                    type="text"
                    placeholder="Company / Employer"
                    value={intern.company}
                    onChange={(e) => handleUpdateItem("intern", idx, "company", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none col-span-1"
                  />
                  <input
                    type="text"
                    placeholder="Duration"
                    value={intern.duration}
                    onChange={(e) => handleUpdateItem("intern", idx, "duration", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none col-span-1"
                  />
                </div>
                <textarea
                  placeholder="Key contributions / accomplishments..."
                  value={intern.details}
                  onChange={(e) => handleUpdateItem("intern", idx, "details", e.target.value)}
                  rows={2}
                  className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* Certificates */}
          <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
                <Award size={14} className="text-teal-400" />
                <span>Certificates</span>
              </h3>
              <button onClick={() => handleAddItem("cert")} className="p-1 text-teal-400 hover:text-teal-300">
                <Plus size={16} />
              </button>
            </div>
            {certificates.map((cert, idx) => (
              <div key={idx} className="flex flex-col gap-3 p-3 bg-navy-900/60 border border-navy-700/30 rounded-2xl relative">
                <button onClick={() => handleRemoveItem("cert", idx)} className="absolute top-2 right-2 text-slate-500 hover:text-red-400">
                  <Trash2 size={13} />
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Certificate Name"
                    value={cert.name}
                    onChange={(e) => handleUpdateItem("cert", idx, "name", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Issuing Org / Institution"
                    value={cert.issuer}
                    onChange={(e) => handleUpdateItem("cert", idx, "issuer", e.target.value)}
                    className="w-full bg-navy-900 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Languages */}
          <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
            <h3 className="text-xs font-display font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <BookOpen size={14} className="text-teal-400" />
              <span>Languages</span>
            </h3>
            <input
              type="text"
              placeholder="Languages (comma separated)..."
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
              className="w-full bg-navy-900 border border-navy-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

        </div>

        {/* Right Column: Live A4 PDF Print Preview Container */}
        <div className="bg-white text-slate-900 p-8 rounded-2xl shadow-xl min-h-[842px] max-w-[595px] w-full mx-auto print:p-0 print:shadow-none print:my-0 flex flex-col justify-between font-sans border border-slate-200">
          
          <div className="flex flex-col gap-6">
            {/* Contact Details Header */}
            <div className="text-center border-b border-slate-300 pb-5">
              <h2 className="text-2xl font-black tracking-tight text-slate-900 uppercase">{personal.name || "YOUR NAME"}</h2>
              <p className="text-sm font-bold text-slate-600 mt-1 uppercase tracking-wider">{personal.title || "STUDENT"}</p>
              
              <div className="flex flex-wrap justify-center gap-4 text-[10px] text-slate-500 mt-3 font-semibold">
                <span className="flex items-center gap-1"><Mail size={11} /> {personal.email}</span>
                <span className="flex items-center gap-1"><Phone size={11} /> {personal.phone}</span>
                <span className="flex items-center gap-1"><MapPin size={11} /> {personal.location}</span>
                <span className="flex items-center gap-1"><LinkIcon size={11} /> {personal.website}</span>
              </div>
            </div>

            {/* Summary */}
            {personal.summary && (
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 border-b-2 border-slate-900 pb-1 uppercase tracking-wider mb-2">Professional Summary</h4>
                <p className="text-[11px] text-slate-700 leading-relaxed">{personal.summary}</p>
              </div>
            )}

            {/* Education */}
            {education.length > 0 && (
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 border-b-2 border-slate-900 pb-1 uppercase tracking-wider mb-2">Education</h4>
                <div className="flex flex-col gap-3">
                  {education.map((edu, idx) => (
                    <div key={idx} className="flex justify-between items-start text-[11px]">
                      <div>
                        <strong className="text-slate-900 font-bold">{edu.degree || "Degree"}</strong>
                        <p className="text-slate-600">{edu.school || "University"}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block">{edu.year || "Year"}</span>
                        <span className="text-slate-700 font-bold">GPA: {edu.gpa || "N/A"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skills */}
            {skills && (
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 border-b-2 border-slate-900 pb-1 uppercase tracking-wider mb-2">Technical Skills</h4>
                <p className="text-[11px] text-slate-700 leading-relaxed font-semibold">{skills}</p>
              </div>
            )}

            {/* Projects */}
            {projects.length > 0 && (
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 border-b-2 border-slate-900 pb-1 uppercase tracking-wider mb-2">Key Projects</h4>
                <div className="flex flex-col gap-3">
                  {projects.map((proj, idx) => (
                    <div key={idx} className="text-[11px]">
                      <div className="flex justify-between items-start">
                        <strong className="text-slate-900 font-bold">{proj.title || "Project Title"}</strong>
                        <span className="text-slate-500 italic text-[10px]">Tech: {proj.tech || "Stack"}</span>
                      </div>
                      <p className="text-slate-600 mt-1 leading-relaxed">{proj.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Internships */}
            {internships.length > 0 && (
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 border-b-2 border-slate-900 pb-1 uppercase tracking-wider mb-2">Internship Experience</h4>
                <div className="flex flex-col gap-3">
                  {internships.map((intern, idx) => (
                    <div key={idx} className="text-[11px]">
                      <div className="flex justify-between items-start">
                        <div>
                          <strong className="text-slate-900 font-bold">{intern.role || "Role"}</strong>
                          <span className="text-slate-600 font-medium"> @ {intern.company || "Company"}</span>
                        </div>
                        <span className="text-slate-500 text-[10px]">{intern.duration}</span>
                      </div>
                      <p className="text-slate-600 mt-1 leading-relaxed">{intern.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Certificates */}
            {certificates.length > 0 && (
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 border-b-2 border-slate-900 pb-1 uppercase tracking-wider mb-2">Certifications</h4>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {certificates.map((cert, idx) => (
                    <div key={idx} className="flex justify-between items-center border-l-2 border-slate-300 pl-2">
                      <span className="text-slate-900 font-bold truncate max-w-[180px]">{cert.name}</span>
                      <span className="text-slate-500 text-[10px] italic shrink-0">{cert.issuer}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Languages Footer */}
          {languages && (
            <div className="border-t border-slate-200 pt-4 flex justify-between items-center text-[10px] text-slate-500 mt-6 font-medium">
              <span>Languages: {languages}</span>
              <span className="italic">ATS Friendly template</span>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default ResumeBuilder;
