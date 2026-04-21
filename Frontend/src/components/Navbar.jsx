import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, LogOut, Menu } from "lucide-react";
import Modal from "./Modal";
import useAuth from "../hooks/useAuth";
import { getInitials } from "../utils/helpers";
import { APP_NAME } from "../utils/constants";
import { getPlanner } from "../api/api";
import { useNavigate } from "react-router-dom";

const Navbar = ({ onMenuClick }) => {
  const { student, logout } = useAuth();
  const navigate = useNavigate();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    const loadNotifications = async () => {
      if (!student?.id) return;

      try {
        const response = await getPlanner(student.id);
        const plan = response.data?.plan ?? [];
        const items = plan
          .filter((task) => task.status === "pending" || task.status === "upcoming")
          .map((task) => ({
            id: `${task.day}-${task.subject}`,
            title: `${task.day}: ${task.subject}`,
            description:
              task.status === "pending"
                ? "Pending today"
                : "Upcoming",
          }));

        setNotifications(items);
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
          onClick={() => setIsNotificationsOpen(true)}
          className="relative p-2 rounded-lg text-slate-400 hover:text-white
            hover:bg-navy-600 transition-colors"
          title="View notifications"
        >
          <Bell size={18} />
          {notifications.length > 0 && (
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

      <Modal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        title="Notifications"
      >
        {notifications.length > 0 ? (
          <div className="space-y-2 text-sm text-slate-300 max-h-96 overflow-y-auto">
            {notifications.map((item) => (
              <div key={item.id} className="rounded-xl border border-navy-600/80 bg-navy-900/80 p-3">
                <p className="font-display text-sm text-white">{item.title}</p>
                <p className="text-xs text-slate-500 mt-1">{item.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3 text-sm text-slate-300">
            <p className="text-slate-400">Koi nayi notification nahi hai.</p>
            <p>
              Notifications tab tab dikhengi jab aapke planner mein pending ya upcoming study tasks honge.
            </p>
          </div>
        )}
      </Modal>
    </motion.header>
  );
};

export default Navbar;