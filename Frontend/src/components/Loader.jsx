import { motion } from "framer-motion";

const Loader = ({ message = "Loading..." }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[300px] gap-4">
      {/* Spinning ring */}
      <div className="relative w-14 h-14">
        <div className="absolute inset-0 rounded-full border-4 border-navy-600" />
        <motion.div
          className="absolute inset-0 rounded-full border-4 border-transparent border-t-teal-400"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        />
      </div>
      <p className="text-slate-400 font-body text-sm tracking-wide">{message}</p>
    </div>
  );
};

export default Loader;