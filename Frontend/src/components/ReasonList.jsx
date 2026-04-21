import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

const ReasonList = ({ reasons = [] }) => {
  if (!reasons.length) return null;

  return (
    <ul className="flex flex-col gap-2">
      {reasons.map((reason, i) => (
        <motion.li
          key={i}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.08, duration: 0.35 }}
          className="flex items-start gap-2 text-sm text-slate-300 font-body"
        >
          <ChevronRight
            size={15}
            className="text-teal-400 mt-0.5 shrink-0"
          />
          {reason}
        </motion.li>
      ))}
    </ul>
  );
};

export default ReasonList;