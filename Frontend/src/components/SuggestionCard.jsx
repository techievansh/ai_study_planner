import { motion } from "framer-motion";
import { Lightbulb } from "lucide-react";

const SuggestionCard = ({ text, index = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      whileHover={{ scale: 1.02 }}
      className="flex items-start gap-3 bg-navy-700/60 border border-teal-500/20
        rounded-xl p-4 hover:border-teal-500/50 transition-colors duration-200"
    >
      <div className="mt-0.5 p-1.5 rounded-lg bg-teal-500/20 shrink-0">
        <Lightbulb size={14} className="text-teal-400" />
      </div>
      <p className="text-sm text-slate-300 font-body leading-relaxed">{text}</p>
    </motion.div>
  );
};

export default SuggestionCard;