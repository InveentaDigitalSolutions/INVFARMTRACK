import { motion } from "framer-motion";
import markLight from "../assets/brand/mark-light.svg";

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-navy-900"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
        backgroundSize: "32px 32px",
      }} />

      {/* Logo animation */}
      <motion.div className="relative flex flex-col items-center">

        {/* Brand name */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="text-center"
        >
          <h1 className="brand-wordmark text-[56px] text-white leading-none">
            Broton <em>Verde</em>
          </h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.5 }}
            className="text-[11px] text-navy-500 tracking-[0.2em] uppercase font-mono mt-2"
          >
            Digital Nursery Intelligence
          </motion.p>
        </motion.div>

        {/* Loading bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.3 }}
          className="mt-10 w-48"
        >
          <div className="h-[2px] rounded-full bg-navy-800 overflow-hidden">
            <motion.div
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ delay: 1.1, duration: 1.8, ease: "easeInOut" }}
              onAnimationComplete={onComplete}
              className="h-full rounded-full bg-gradient-to-r from-lime-400 to-green-500"
            />
          </div>
        </motion.div>

        {/* Powered by */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 0.5 }}
          className="mt-16 flex items-center gap-1.5"
        >
          <span className="text-[9px] text-navy-600 tracking-wider uppercase font-mono">Powered by</span>
          {/* Official wordmark from the Inveenta brand set — light variant, for
              dark backgrounds. This was a hand-built imitation in markup: a
              lime full stop and the word in a system font, which is neither
              the right letterforms nor the right mark. Do not re-draw it. */}
          <img src={markLight} alt="Inveenta" className="h-[16px] w-auto opacity-90" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
