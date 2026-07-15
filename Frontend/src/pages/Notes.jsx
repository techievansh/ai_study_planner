import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Search, Pin, Star, Trash2, Edit3, Save, CheckCircle, Eye, EyeOff,
  Filter, Tag, Folder, Sparkles, AlertCircle
} from "lucide-react";
import { getNotes, addNote, updateNote, deleteNote } from "../api/api";
import useAuth from "../hooks/useAuth";
import Loader from "../components/Loader";

const COLORS = [
  { hex: "#1e293b", name: "Default" },
  { hex: "#0f766e", name: "Teal" },
  { hex: "#c2410c", name: "Orange" },
  { hex: "#6d28d9", name: "Purple" },
  { hex: "#b91c1c", name: "Red" },
  { hex: "#1d4ed8", name: "Blue" }
];

const CATEGORIES = ["General", "DBMS", "OOP", "Python", "ML", "Web Dev", "CN"];

const Notes = () => {
  const { student } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("All");
  const [filterFav, setFilterFav] = useState(false);

  // Editor states
  const [activeNote, setActiveNote] = useState(null); // null means list view or new note mode
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editCategory, setEditCategory] = useState("General");
  const [editTags, setEditTags] = useState("");
  const [editColor, setEditColor] = useState("#1e293b");
  const [editPinned, setEditPinned] = useState(false);
  const [editFav, setEditFav] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  
  // Status message
  const [saveStatus, setSaveStatus] = useState("");
  const saveTimeoutRef = useRef(null);

  const fetchNotes = async () => {
    try {
      const res = await getNotes(student.id);
      setNotes(res.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load notes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (student?.id) fetchNotes();
  }, [student]);

  // Autosave trigger
  useEffect(() => {
    if (!activeNote) return;
    
    // Check if changed
    if (
      editTitle === activeNote.title &&
      editContent === activeNote.content &&
      editCategory === activeNote.category &&
      editColor === activeNote.color &&
      editPinned === activeNote.is_pinned &&
      editFav === activeNote.is_favourite &&
      editTags === activeNote.tags
    ) {
      return;
    }

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    setSaveStatus("Typing...");
    saveTimeoutRef.current = setTimeout(async () => {
      setSaveStatus("Saving...");
      try {
        const payload = {
          title: editTitle,
          content: editContent,
          category: editCategory,
          tags: editTags.split(",").map(t => t.strip ? t.strip() : t.trim()).filter(Boolean),
          is_pinned: editPinned,
          is_favourite: editFav,
          color: editColor
        };
        await updateNote(activeNote.id, payload);
        
        // Refresh local items
        setNotes(prev =>
          prev.map(n =>
            n.id === activeNote.id
              ? { ...n, ...payload, tags: payload.tags, updated_at: new Date().toISOString() }
              : n
          )
        );
        setSaveStatus("Saved");
        setTimeout(() => setSaveStatus(""), 2000);
      } catch (err) {
        console.error(err);
        setSaveStatus("Error autosaving");
      }
    }, 1500);

    return () => clearTimeout(saveTimeoutRef.current);
  }, [editTitle, editContent, editCategory, editTags, editColor, editPinned, editFav]);

  const handleCreateNew = () => {
    const tempId = Date.now();
    const newNoteObj = {
      id: tempId,
      title: "New Note",
      content: "",
      category: "General",
      tags: [],
      is_pinned: false,
      is_favourite: false,
      color: "#1e293b"
    };
    
    // Add to server
    addNote(student.id, {
      title: "New Note",
      content: "",
      category: "General",
      tags: [],
      is_pinned: false,
      is_favourite: false,
      color: "#1e293b"
    }).then(() => {
      fetchNotes().then(() => {
        // Find newly added note in the refreshed list
        const latest = notes[0] || newNoteObj;
        handleSelectNote(latest);
      });
    });
  };

  const handleSelectNote = (n) => {
    setActiveNote(n);
    setEditTitle(n.title);
    setEditContent(n.content);
    setEditCategory(n.category || "General");
    setEditTags(n.tags ? n.tags.join(", ") : "");
    setEditColor(n.color || "#1e293b");
    setEditPinned(n.is_pinned);
    setEditFav(n.is_favourite);
    setIsPreview(false);
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await deleteNote(noteId);
      setNotes(prev => prev.filter(n => n.id !== noteId));
      if (activeNote?.id === noteId) setActiveNote(null);
    } catch (err) {
      console.error(err);
    }
  };

  // Simple Markdown Parsing
  const renderMarkdown = (text) => {
    if (!text) return <p className="text-slate-500 italic">Empty note. Start typing...</p>;
    
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      if (line.startsWith("# ")) {
        return <h1 key={idx} className="text-xl font-display font-extrabold text-white mt-4 mb-2">{line.substring(2)}</h1>;
      }
      if (line.startsWith("## ")) {
        return <h2 key={idx} className="text-lg font-display font-bold text-teal-400 mt-3 mb-1.5">{line.substring(3)}</h2>;
      }
      if (line.startsWith("- ") || line.startsWith("* ")) {
        return <li key={idx} className="ml-4 list-disc my-1 text-slate-300 text-sm">{line.substring(2)}</li>;
      }
      return <p key={idx} className="text-sm text-slate-300 leading-relaxed my-1 min-h-[1rem]">{line}</p>;
    });
  };

  const filteredNotes = notes.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || 
                          n.content.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCat === "All" || n.category === selectedCat;
    const matchesFav = !filterFav || n.is_favourite;
    return matchesSearch && matchesCat && matchesFav;
  });

  if (loading) return <Loader message="Opening your notebook..." />;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-black text-white">Smart Notes</h1>
          <p className="text-xs text-slate-400 mt-1">Organize your thoughts and revision sheets.</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleCreateNew}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-navy-950 px-4 py-2.5 rounded-xl font-display font-bold text-xs shadow-md shadow-teal-500/10 btn-premium"
        >
          <Plus size={16} />
          <span>New Note</span>
        </motion.button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: List & Filters */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          <div className="glass-card rounded-3xl p-4 flex flex-col gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Search notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-navy-900 border border-navy-700 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-teal-500"
              />
            </div>
            
            {/* Category Filter */}
            <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
              <button
                onClick={() => setSelectedCat("All")}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                  selectedCat === "All" ? "bg-teal-500/15 text-teal-400 border border-teal-500/30" : "bg-navy-900 text-slate-400 border border-navy-700"
                }`}
              >
                All
              </button>
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCat(cat)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all whitespace-nowrap ${
                    selectedCat === cat ? "bg-teal-500/15 text-teal-400 border border-teal-500/30" : "bg-navy-900 text-slate-400 border border-navy-700"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Favorite Filter Toggle */}
            <button
              onClick={() => setFilterFav(!filterFav)}
              className={`flex items-center justify-center gap-2 p-2 rounded-xl text-xs font-bold border transition-all ${
                filterFav ? "bg-amber-500/10 border-amber-500/30 text-amber-400" : "bg-navy-900 border-navy-700 text-slate-400"
              }`}
            >
              <Star size={13} fill={filterFav ? "#f59e0b" : "none"} />
              <span>Starred Notes Only</span>
            </button>
          </div>

          {/* Notes List */}
          <div className="flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-1">
            {filteredNotes.length === 0 ? (
              <div className="glass-card rounded-3xl p-8 text-center text-slate-500 text-xs italic">
                No notes match your filters. Create a new one!
              </div>
            ) : (
              filteredNotes.map(n => (
                <motion.div
                  key={n.id}
                  onClick={() => handleSelectNote(n)}
                  whileHover={{ scale: 1.01 }}
                  className={`p-4 rounded-3xl cursor-pointer transition-all border relative flex flex-col gap-2 ${
                    activeNote?.id === n.id
                      ? "border-teal-400/50 shadow-lg shadow-teal-500/5"
                      : "border-navy-700/50 hover:border-navy-600"
                  }`}
                  style={{ backgroundColor: `${n.color}25` }}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-1.5 truncate">
                      {n.is_pinned ? <Pin size={12} className="text-teal-400 rotate-45 shrink-0" /> : null}
                      <h3 className="font-display font-black text-sm text-white truncate">{n.title || "Untitled"}</h3>
                    </div>
                    <span className="text-[9px] bg-navy-800 border border-navy-700 text-slate-400 px-1.5 py-0.5 rounded-lg shrink-0">{n.category}</span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{n.content || "Empty content..."}</p>
                  
                  <div className="flex justify-between items-center mt-2 text-[10px] text-slate-500">
                    <span className="font-mono">{n.updated_at ? new Date(n.updated_at).toLocaleDateString() : "Draft"}</span>
                    <div className="flex gap-2">
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }} className="hover:text-red-400">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Editor / Content */}
        <div className="lg:col-span-2">
          {activeNote ? (
            <div className="glass-card rounded-3xl p-6 flex flex-col gap-4 relative" style={{ borderColor: `${editColor}40` }}>
              
              {/* Header Configuration Panel */}
              <div className="flex flex-wrap justify-between items-center gap-3 border-b border-navy-700/60 pb-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditPinned(!editPinned);
                      setNotes(prev => prev.map(n => n.id === activeNote.id ? { ...n, is_pinned: !editPinned } : n));
                    }}
                    className={`p-1.5 rounded-xl border transition-all ${
                      editPinned ? "bg-teal-500/10 border-teal-500/30 text-teal-400" : "bg-navy-900 border-navy-700 text-slate-500"
                    }`}
                    title="Pin Note"
                  >
                    <Pin size={14} className={editPinned ? "rotate-45" : ""} />
                  </button>
                  <button
                    onClick={() => {
                      setEditFav(!editFav);
                      setNotes(prev => prev.map(n => n.id === activeNote.id ? { ...n, is_favourite: !editFav } : n));
                    }}
                    className={`p-1.5 rounded-xl border transition-all ${
                      editFav ? "bg-amber-500/10 border-amber-500/30 text-amber-400" : "bg-navy-900 border-navy-700 text-slate-500"
                    }`}
                    title="Favorite Note"
                  >
                    <Star size={14} fill={editFav ? "#f59e0b" : "none"} />
                  </button>
                  
                  {/* Category Selection */}
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="bg-navy-900 border border-navy-700 text-slate-300 text-xs px-2 py-1 rounded-xl"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  {/* Autosave Status */}
                  {saveStatus && (
                    <span className="text-[10px] text-slate-500 italic font-mono mr-2">{saveStatus}</span>
                  )}
                  
                  {/* Preview Toggle */}
                  <button
                    onClick={() => setIsPreview(!isPreview)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 border border-navy-700 text-slate-300 text-xs transition-all"
                  >
                    {isPreview ? <Edit3 size={13} /> : <Eye size={13} />}
                    <span>{isPreview ? "Edit" : "Preview"}</span>
                  </button>

                  <button
                    onClick={() => handleDelete(activeNote.id)}
                    className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Title & Tags */}
              <div className="flex flex-col gap-3">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Note Title"
                  disabled={isPreview}
                  className="bg-transparent border-b border-transparent focus:border-navy-700 text-xl font-display font-black text-white focus:outline-none py-1 w-full"
                />
                
                {!isPreview && (
                  <div className="flex items-center gap-2 text-xs">
                    <Tag size={12} className="text-slate-500" />
                    <input
                      type="text"
                      placeholder="comma, separated, tags"
                      value={editTags}
                      onChange={(e) => setEditTags(e.target.value)}
                      className="bg-transparent text-slate-400 focus:outline-none w-full border-b border-transparent focus:border-navy-800"
                    />
                  </div>
                )}
              </div>

              {/* Color Picker (visible only in edit mode) */}
              {!isPreview && (
                <div className="flex items-center gap-2.5 py-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Highlight Color:</span>
                  <div className="flex gap-1.5">
                    {COLORS.map(c => (
                      <button
                        key={c.hex}
                        onClick={() => setEditColor(c.hex)}
                        className={`w-4 h-4 rounded-full border transition-all ${
                          editColor === c.hex ? "border-teal-400 scale-125" : "border-transparent"
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Content Panel (Editor vs Markdown Preview) */}
              <div className="min-h-[300px] border-t border-navy-700/40 pt-4 flex flex-col">
                {isPreview ? (
                  <div className="flex-1 overflow-y-auto max-h-[400px]">
                    {renderMarkdown(editContent)}
                  </div>
                ) : (
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    placeholder="Type note content using standard lines or # headers..."
                    className="flex-1 w-full bg-transparent text-slate-300 text-sm focus:outline-none resize-none min-h-[280px]"
                  />
                )}
              </div>

            </div>
          ) : (
            <div className="glass-card rounded-3xl p-16 text-center flex flex-col items-center justify-center gap-4 text-slate-500 border border-dashed border-navy-700/80">
              <div className="w-14 h-14 bg-navy-800/80 border border-navy-700/50 rounded-2xl flex items-center justify-center text-slate-400">
                <Sparkles size={24} />
              </div>
              <div>
                <h3 className="font-display font-bold text-white text-sm">No Note Selected</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
                  Select a note from the left pane or click "New Note" to start writing down concepts.
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Notes;
