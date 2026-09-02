import { motion } from "framer-motion";

/**
 * Navigation inside a module — nine tabs on Accounting, seven on Production.
 *
 * It used to be a flat grey strip with a white pill, which made the primary
 * navigation on the busiest screens the least-designed thing on them. Now the
 * active tab is marked the way the sidebar marks its active item: a lime rule
 * that slides between tabs on the same `layoutId` trick.
 *
 * The count sits beside the label rather than in a filled bubble, so a tab
 * reading `0` tells the nursery where the data is missing before they click it.
 */

interface Tab {
  id: string;
  label: string;
  count?: number;
}

interface TabBarProps {
  tabs: Tab[];
  active: string;
  onChange: (id: string) => void;
}

export default function TabBar({ tabs, active, onChange }: TabBarProps) {
  return (
    <div className="tabbar flex items-end gap-5 border-b border-sand-200 overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            aria-current={isActive ? "page" : undefined}
            className={`relative shrink-0 pt-2 pb-2.5 text-[13px] transition-colors cursor-pointer
                        whitespace-nowrap -mb-px focus:outline-none focus-visible:ring-2
                        focus-visible:ring-lime-400/40 rounded-t-sm ${
              isActive
                ? "text-navy-900 font-semibold"
                : "text-navy-400 hover:text-navy-700 font-medium"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`text-[11px] tabular-nums font-medium ${
                    isActive ? "text-navy-500" : "text-navy-300"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </span>

            {isActive && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute left-0 right-0 -bottom-px h-[2px] rounded-full bg-lime-400"
                transition={{ duration: 0.2 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
