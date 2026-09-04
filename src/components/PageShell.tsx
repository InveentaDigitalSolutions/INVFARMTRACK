import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

interface PageShellProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  children: React.ReactNode;
  actions?: React.ReactNode;
}

export default function PageShell({
  title,
  subtitle,
  icon: Icon,
  children,
  actions,
}: PageShellProps) {
  return (
    <motion.div
      key={title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen p-6 lg:p-8"
    >
      {/* Page header — matches the Dashboard: display serif, accent rule. */}
      {/* `pl-12` on small screens is the drawer button's corner — App.tsx
          floats it at top-left and it used to land on the icon below. */}
      <header className="flex flex-wrap items-start justify-between gap-3 mb-4 pl-12 md:pl-0">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center justify-center w-11 h-11 rounded-full bg-white dark:bg-navy-800 border border-sand-200 dark:border-navy-700 shrink-0">
            <Icon className="w-[18px] h-[18px] text-green-600 dark:text-lime-400" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="font-display text-[32px] text-navy-900">
              {title}
            </h1>
            <p className="font-display display-accent text-[22px] leading-tight mt-0.5">{subtitle}</p>
          </div>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>

      <div className="page-rule mb-5" />

      {/* The body sits on the site's --bg-3 band, bleeding to the page edge;
          the header above stays on the backdrop. Cards are white on the band,
          which is the site's section--alt. */}
      <div className="page-band -mx-6 lg:-mx-8 px-6 lg:px-8 pt-5 pb-8 min-h-[60vh]">
        {children}
      </div>
    </motion.div>
  );
}
