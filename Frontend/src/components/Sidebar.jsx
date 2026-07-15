import { useState } from "react";
import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, PlusCircle, BarChart2,
  CalendarDays, Flame, Sparkles, UserCircle, X,
  Timer, BookOpen, ChevronLeft, ChevronRight
} from "lucide-react";
import { APP_NAME, NAV_LINKS } from "../utils/constants";

const ICON_MAP = {
  LayoutDashboard, PlusCircle, BarChart2,
  CalendarDays, Flame, Sparkles, UserCircle, Timer, BookOpen
};

const Sidebar = ({ isOpen, onClose }) => {
  const [isCollapsed, setIsCollapsed] = useState(
    localStorage.getItem("sidebar_collapsed") === "true"
  );

  const toggleCollapse = () => {
    const nextVal = !isCollapsed;
    setIsCollapsed(nextVal);
    localStorage.setItem("sidebar_collapsed", String(nextVal));
  };

  const renderSidebarContent = (mobile = false) => {
    const collapsed = !mobile && isCollapsed;
    return (
      <div className="flex flex-col h-full relative">
        {/* Logo / Header */}
        <div className={`h-16 flex items-center border-b border-navy-600/60 px-4 ${collapsed ? "justify-center" : "justify-between"}`}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 pl-2"
            >
              <Sparkles size={18} className="text-teal-400 animate-pulse" />
              <span className="font-display font-black text-lg text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-400 tracking-tight">
                {APP_NAME}
              </span>
            </motion.div>
          )}

          {mobile ? (
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-navy-700/50 md:hidden"
            >
              <X size={18} />
            </button>
          ) : (
            <button
              onClick={toggleCollapse}
              className="p-1.5 rounded-xl text-slate-500 hover:text-teal-400 hover:bg-navy-700/40 hidden md:block transition-colors"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          )}
        </div>

        {/* Nav Links */}
        <nav className="flex-1 py-4 px-3 flex flex-col gap-1.5 overflow-y-auto scrollbar-thin">
          {NAV_LINKS.map(({ label, path, icon }) => {
            const Icon = ICON_MAP[icon];
            return (
              <NavLink
                key={path}
                to={path}
                onClick={mobile ? onClose : undefined}
                className={({ isActive }) =>
                  `flex items-center rounded-2xl text-xs font-body font-bold transition-all duration-200 group relative
                  ${collapsed ? "justify-center p-2.5" : "gap-3 px-4 py-3"}
                  ${isActive
                    ? "text-teal-300 font-extrabold"
                    : "text-slate-400 hover:text-white hover:bg-navy-700/30"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Sliding indicator */}
                    {isActive && (
                      <motion.div
                        layoutId="active-nav"
                        className="absolute inset-0 bg-teal-500/10 border-l-2 border-teal-400 rounded-2xl pointer-events-none"
                        transition={{ type: "spring", stiffness: 350, damping: 28 }}
                      />
                    )}
                    {Icon && (
                      <Icon
                        size={17}
                        className={`shrink-0 transition-colors relative z-10
                          ${isActive ? "text-teal-400" : "text-slate-500 group-hover:text-slate-300"}`}
                      />
                    )}
                    {!collapsed && <span className="relative z-10">{label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer — version only */}
        <div className={`py-4 border-t border-navy-600/60 flex items-center ${collapsed ? "justify-center" : "px-5"}`}>
          {!collapsed && (
            <p className="text-[10px] text-slate-500 font-mono">
              v1.2 SaaS
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile Drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Content */}
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute top-0 left-0 bottom-0 w-[240px] bg-navy-800 border-r border-navy-700/50 shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Persistent Sidebar */}
      <aside className={`hidden md:flex flex-col shrink-0 min-h-screen bg-navy-800/80 border-r border-navy-700/50 backdrop-blur-md transition-all duration-300 ${isCollapsed ? "w-20" : "w-60"}`}>
        {renderSidebarContent(false)}
      </aside>
    </>
  );
};

export default Sidebar;