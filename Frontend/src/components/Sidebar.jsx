import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, PlusCircle, BarChart2,
  CalendarDays, Flame, Sparkles, UserCircle, X
} from "lucide-react";
import { APP_NAME, NAV_LINKS } from "../utils/constants";

const ICON_MAP = {
  LayoutDashboard, PlusCircle, BarChart2,
  CalendarDays, Flame, Sparkles, UserCircle,
};

const Sidebar = ({ isOpen, onClose }) => {
  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-6 border-b border-navy-600/60">
        <div className="flex items-center">
          <span className="font-display font-extrabold text-xl text-teal-400 tracking-tight">
            {APP_NAME}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:text-white md:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 py-4 px-3 flex flex-col gap-1 overflow-y-auto">
        {NAV_LINKS.map(({ label, path, icon }) => {
          const Icon = ICON_MAP[icon];
          return (
            <NavLink
              key={path}
              to={path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-body
                font-medium transition-all duration-200 group
                ${isActive
                  ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                  : "text-slate-400 hover:text-white hover:bg-navy-600/60"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {Icon && (
                    <Icon
                      size={17}
                      className={`shrink-0 transition-colors
                        ${isActive ? "text-teal-400" : "text-slate-500 group-hover:text-slate-300"}`}
                    />
                  )}
                  {label}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-navy-600/60">
        <p className="text-xs text-slate-600 font-body">
          AI Study Planner v1.0
        </p>
      </div>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {/* Mobile Sidebar (Drawer) */}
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
              className="absolute top-0 left-0 bottom-0 w-[240px] bg-navy-800 border-r border-navy-600 shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 min-h-screen bg-navy-800/90 border-r border-navy-600/60 backdrop-blur-md">
        {sidebarContent}
      </aside>
    </>
  );
};

export default Sidebar;