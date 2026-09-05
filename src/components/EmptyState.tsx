import type { LucideIcon } from "lucide-react";

/**
 * A panel with nothing in it yet, said in one line.
 *
 * These used to be a centred grey sentence inside a card ~180px tall. Five of
 * them stack on the Dashboard before the nursery has entered its varieties,
 * which is most of the backlog's blocked items — so the first screen a new user
 * saw was mostly apology, and it read as "this app is empty" rather than "this
 * app is waiting for you".
 *
 * So the row is compact, and it names the way out: what is missing, why it is
 * missing, and the screen that ends it. An empty state without an action is a
 * dead end, so `hint` says where to go even when there is no button to press.
 */

interface EmptyStateProps {
  icon: LucideIcon;
  /** What is not here. A statement, not an apology: "No harvest yet". */
  title: string;
  /** Why — the rule that fills it. "Cuts are attributed through their bed." */
  detail?: string;
  /** The way out, when this screen can offer one. */
  action?: { label: string; onClick: () => void };
  /** The way out when it lives on another screen. "Add beds under Infrastructure." */
  hint?: string;
  className?: string;
}

export default function EmptyState({
  icon: Icon,
  title,
  detail,
  action,
  hint,
  className = "",
}: EmptyStateProps) {
  return (
    <div className={`flex items-center gap-3.5 px-4 py-3.5 ${className}`}>
      <div
        className="empty-mark flex items-center justify-center w-8 h-8 rounded-[9px] shrink-0
                   bg-green-600 text-white dark:bg-lime-400/12 dark:text-lime-400"
        aria-hidden="true"
      >
        <Icon className="w-[17px] h-[17px]" strokeWidth={1.9} />
      </div>

      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-navy-900 leading-snug">{title}</p>
        {(detail || hint) && (
          <p className="text-[12px] text-navy-400 leading-snug mt-0.5">
            {detail}
            {detail && hint ? " " : null}
            {hint}
          </p>
        )}
      </div>

      {action && (
        <button
          onClick={action.onClick}
          className="ml-auto shrink-0 text-[12.5px] font-semibold text-green-700 bg-sand-50
                     border border-sand-200 rounded-lg px-3 py-1.5 cursor-pointer whitespace-nowrap
                     hover:bg-sand-100 transition-colors
                     focus:outline-none focus:ring-2 focus:ring-lime-400/40"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
