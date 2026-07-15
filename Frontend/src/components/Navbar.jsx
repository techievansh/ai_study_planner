import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, LogOut, Menu, Check, Trash2 } from "lucide-react";
import { createPortal } from "react-dom";
import useAuth from "../hooks/useAuth";
import { getInitials } from "../utils/helpers";
import { APP_NAME } from "../utils/constants";
import { getNotifications, markNotificationAsRead, deleteNotification } from "../api/api";
import { useNavigate } from "react-router-dom";

const Navbar = ({ onMenuClick }) => {
  const { student, logout } = useAuth();
  const navigate = useNavigate();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const bellRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, right: 0 });

  const unreadCount = notifications.filter((n) => n.status === "unread").length;

  const [undoToast, setUndoToast] = useState(null);
  const pendingActionsRef = useRef({});

  const handleMarkAsRead = (id) => {
    const origNotif = notifications.find((n) => n.id === id);
    if (!origNotif) return;

    // Save state
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "read" } : n))
    );

    // Clear any previous timeout
    if (pendingActionsRef.current[id]) {
      clearTimeout(pendingActionsRef.current[id]);
    }

    setUndoToast({
      id,
      message: `Marked "${origNotif.title}" as read`,
      action: () => {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, status: origNotif.status } : n))
        );
        if (pendingActionsRef.current[id]) {
          clearTimeout(pendingActionsRef.current[id]);
          delete pendingActionsRef.current[id];
        }
        setUndoToast(null);
      }
    });

    // Schedule API call
    pendingActionsRef.current[id] = setTimeout(async () => {
      try {
        await markNotificationAsRead(id);
      } catch (err) {
        console.error(err);
      }
      delete pendingActionsRef.current[id];
      setUndoToast((current) => (current && current.id === id ? null : current));
    }, 4000);
  };

  const handleDelete = (id) => {
    const origNotif = notifications.find((n) => n.id === id);
    if (!origNotif) return;

    // Save state
    setNotifications((prev) => prev.filter((n) => n.id !== id));

    // Clear any previous timeout
    if (pendingActionsRef.current[id]) {
      clearTimeout(pendingActionsRef.current[id]);
    }

    setUndoToast({
      id,
      message: `Deleted notification: "${origNotif.title}"`,
      action: () => {
        setNotifications((prev) => [...prev, origNotif]);
        if (pendingActionsRef.current[id]) {
          clearTimeout(pendingActionsRef.current[id]);
          delete pendingActionsRef.current[id];
        }
        setUndoToast(null);
      }
    });

    // Schedule API call
    pendingActionsRef.current[id] = setTimeout(async () => {
      try {
        await deleteNotification(id);
      } catch (err) {
        console.error(err);
      }
      delete pendingActionsRef.current[id];
      setUndoToast((current) => (current && current.id === id ? null : current));
    }, 4000);
  };

  useEffect(() => {
    const updateCoords = () => {
      if (isNotificationsOpen && bellRef.current) {
        const rect = bellRef.current.getBoundingClientRect();
        setCoords({
          top: rect.bottom + 8,
          right: window.innerWidth - rect.right,
        });
      }
    };
    updateCoords();
    window.addEventListener("resize", updateCoords);
    return () => window.removeEventListener("resize", updateCoords);
  }, [isNotificationsOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isNotificationsOpen &&
        bellRef.current &&
        !bellRef.current.contains(event.target)
      ) {
        const dropdown = document.getElementById("notification-dropdown");
        if (dropdown && !dropdown.contains(event.target)) {
          setIsNotificationsOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isNotificationsOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    const loadNotifications = async () => {
      if (!student?.id) return;

      try {
        const response = await getNotifications(student.id);
        setNotifications(response.data);
      } catch {
        setNotifications([]);
      }
    };

    loadNotifications();
  }, [student]);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="h-16 flex items-center justify-between px-6
        border-b border-navy-600/60 bg-navy-800/80 backdrop-blur-md
        sticky top-0 z-30"
    >
      <div className="flex items-center gap-4">
        {/* Hamburger (mobile only) */}
        <button
          onClick={onMenuClick}
          className="p-2 -ml-2 rounded-lg text-slate-400 hover:text-white
            hover:bg-navy-600 md:hidden transition-colors"
        >
          <Menu size={20} />
        </button>

        {/* Brand (mobile only) */}
        <span className="font-display font-bold text-teal-400 text-lg md:hidden">
          {APP_NAME}
        </span>
      </div>

      {/* Spacer on desktop */}
      <div className="hidden md:block" />

      {/* Right side */}
      <div className="flex items-center gap-3">
        {/* Notification bell */}
        <button
          ref={bellRef}
          onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
          className="relative p-2 rounded-lg text-slate-400 hover:text-white
            hover:bg-navy-600 transition-colors"
          title="View notifications"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 h-2.5 w-2.5 rounded-full bg-rose-500 border border-navy-900" />
          )}
        </button>

        {/* Avatar + name */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-teal-500/30 border border-teal-500/50
            flex items-center justify-center overflow-hidden">
            {student?.profile_pic ? (
              <img 
                src={student.profile_pic} 
                alt="Me" 
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs font-display font-bold text-teal-300">
                {getInitials(student?.name)}
              </span>
            )}
          </div>
          <span className="hidden sm:block text-sm font-body text-slate-300">
            {student?.name || "Student"}
          </span>
        </div>

        {/* Logout */}
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={handleLogout}
          className="p-2 rounded-lg text-slate-400 hover:text-red-400
            hover:bg-red-500/10 transition-colors"
          title="Logout"
        >
          <LogOut size={18} />
        </motion.button>
      </div>

      {createPortal(
        <AnimatePresence>
          {isNotificationsOpen && (
            <>
              {/* Dropdown Card */}
              <motion.div
                id="notification-dropdown"
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                style={{
                  position: "fixed",
                  top: `${coords.top}px`,
                  right: window.innerWidth < 640 ? "1rem" : `${coords.right}px`,
                }}
                className="z-[9999] w-[calc(100vw-2rem)] sm:w-80 max-h-[70vh] flex flex-col
                  bg-navy-800 border border-navy-600 rounded-2xl shadow-2xl overflow-hidden"
              >
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-navy-600 bg-navy-800/90 backdrop-blur-sm">
                  <h2 className="text-white font-display font-semibold text-sm">
                    Notifications
                  </h2>
                  <span className="text-xs font-body text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded-full">
                    {unreadCount} New
                  </span>
                </div>

                {/* Content */}
                <div className="flex-1 p-4 overflow-y-auto space-y-2 bg-navy-800/50">
                  {notifications.length > 0 ? (
                    <AnimatePresence initial={false}>
                      {notifications.map((item) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}
                          className="relative overflow-hidden rounded-xl border border-navy-600/80 bg-navy-900/80"
                        >
                          {/* Swipe Actions Backgrounds */}
                          <div className="absolute inset-y-0 left-0 w-1/2 bg-emerald-500/90 flex items-center justify-start pl-4 text-white pointer-events-none rounded-l-xl">
                            <Check size={16} />
                          </div>
                          <div className="absolute inset-y-0 right-0 w-1/2 bg-rose-500/90 flex items-center justify-end pr-4 text-white pointer-events-none rounded-r-xl">
                            <Trash2 size={16} />
                          </div>

                          {/* Foreground Card */}
                          <motion.div
                            drag="x"
                            dragDirectionLock
                            dragConstraints={{ left: 0, right: 0 }}
                            dragElastic={0.7}
                            onDragEnd={async (event, info) => {
                              const swipeDistance = info.offset.x;
                              if (swipeDistance > 80) {
                                handleMarkAsRead(item.id);
                              } else if (swipeDistance < -80) {
                                handleDelete(item.id);
                              }
                            }}
                            className={`relative z-10 p-3 bg-navy-900 hover:bg-navy-950 cursor-grab active:cursor-grabbing transition-opacity duration-200 select-none ${
                              item.status === "read" ? "opacity-40" : "opacity-100"
                            }`}
                          >
                            <p className="font-display text-xs font-bold text-white">{item.title}</p>
                            <p className="text-[11px] text-slate-400 mt-1">{item.description}</p>
                          </motion.div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400 space-y-1">
                      <p className="font-semibold text-white">All caught up!</p>
                      <p className="px-4">Notifications show up when you have pending or upcoming study tasks.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Undo Toast (FEATURE 20) */}
      <AnimatePresence>
        {undoToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-6 z-[99999] flex items-center justify-between gap-4 px-4 py-3 bg-navy-800 border border-teal-500/30 rounded-2xl shadow-2xl text-xs text-white max-w-sm"
          >
            <span>{undoToast.message}</span>
            <button
              onClick={() => {
                if (undoToast.action) undoToast.action();
              }}
              className="text-teal-400 hover:text-teal-300 font-bold uppercase tracking-wider text-[10px]"
            >
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default Navbar;