import { motion } from "framer-motion";
import markDark from "../assets/brand/mark-dark.svg";
import markLight from "../assets/brand/mark-light.svg";

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  return (
    <motion.div
      className="splash fixed inset-0 z-[100] flex flex-col items-center justify-center bg-surface"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Background pattern */}
      {/* White dots read on Shade and vanish on Paper, so the grid takes the
          ink colour and a lower opacity in light mode. */}
      <div className="absolute inset-0 opacity-[0.05] dark:opacity-[0.04]" style={{
        backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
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
          <h1 className="brand-wordmark text-[56px] text-navy-900 leading-none">
            Broton <em>Verde</em>
          </h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.5 }}
            className="text-[11px] text-navy-400 tracking-[0.14em] uppercase font-mono mt-2"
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
          <div className="h-[2px] rounded-full bg-sand-200 dark:bg-[rgba(242,239,230,0.16)] overflow-hidden">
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
          className="mt-16 flex items-baseline gap-1.5"
        >
          <span className="text-[9px] text-navy-400 tracking-[0.14em] uppercase font-mono">Powered by</span>
          {/* Official wordmark from the Inveenta brand set — light variant, for
              dark backgrounds. This was a hand-built imitation in markup: a
              lime full stop and the word in a system font, which is neither
              the right letterforms nor the right mark. Do not re-draw it. */}
          <img src={markDark} alt="Inveenta" className="h-[16px] w-auto opacity-90 translate-y-[1.5px] dark:hidden" />
          <img src={markLight} alt="" aria-hidden="true" className="hidden dark:block h-[16px] w-auto opacity-90 translate-y-[1.5px]" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
