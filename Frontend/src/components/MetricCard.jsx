import { motion } from "framer-motion";

const colorMap = {
  emerald: { text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  yellow:  { text: "text-yellow-400",  bg: "bg-yellow-500/10",  border: "border-yellow-500/20"  },
  rose:    { text: "text-rose-400",    bg: "bg-rose-500/10",    border: "border-rose-500/20"     },
  teal:    { text: "text-teal-400",    bg: "bg-teal-500/10",    border: "border-teal-500/20"     },
  default: { text: "text-teal-400",    bg: "bg-navy-700/60",    border: "border-navy-600/30"     },
};

const MetricCard = ({ label, value, unit, icon: Icon, accent, statusColor, subtitle }) => {
  const theme = colorMap[statusColor] || colorMap.default;

  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.02 }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative overflow-hidden bg-navy-800/50 border border-navy-600/50 rounded-2xl p-4 backdrop-blur-sm shadow-lg"
    >
      {accent && (
        <div className="absolute -top-8 -right-8 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />
      )}

      {/* Icon */}
      <div className={`inline-flex p-2 rounded-xl ${theme.bg} border ${theme.border} mb-3`}>
        <Icon size={16} className={theme.text} />
      </div>

      {/* Label */}
      <p className="text-[9px] font-body font-semibold text-slate-500 uppercase tracking-widest mb-1">
        {label}
      </p>

      {/* Value */}
      <div className="flex items-baseline gap-1">
        <span className={`text-xl font-display font-bold ${theme.text}`}>
          {value === null || value === undefined ? "—" : value}
        </span>
        {unit && <span className="text-[9px] font-body text-slate-500">{unit}</span>}
      </div>

      {/* Subtitle */}
      {subtitle && (
        <p className="text-[9px] font-body text-slate-400 mt-1.5 leading-tight italic">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
};

export default MetricCard;