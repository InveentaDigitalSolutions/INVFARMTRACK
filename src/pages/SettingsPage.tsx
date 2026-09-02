import { motion } from "framer-motion";
import { Settings } from "lucide-react";
import PageShell from "../components/PageShell";
import FeedBadge from "../components/FeedBadge";
import { useFeeds } from "../hooks/useFeeds";

/**
 * Every outside source the app leans on, with its health.
 *
 * One place to answer "is the app being told the truth right now" — a question
 * that used to require noticing that a date on a card was three days old.
 *
 * This panel used to sit under a "Settings coming soon" placeholder and four
 * preview cards for a User Profile, Notifications, System Config and Data
 * Export that do not exist. Advertising features the app does not have
 * undermines the one panel on the page that genuinely works, so they are gone.
 * The page is also full width now, like every other module — it used to centre
 * a narrow column with a third of the frame empty beside it, which read as a
 * rendering fault rather than a choice.
 */
function FeedList() {
  const feeds = useFeeds();
  return (
    <div className="card-surface bg-white rounded-xl border border-sand-200 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-sand-100">
        <h2 className="text-[14px] font-bold text-navy-900">Where the data comes from</h2>
        <p className="text-[12px] text-navy-500 mt-0.5">
          Outside sources and how current each one is. A source that was never set
          up reads as off, not broken.
        </p>
      </div>
      <ul className="divide-y divide-sand-100">
        {feeds.map((feed) => (
          <li key={feed.id} className="px-5 py-3">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-[13px] font-semibold text-navy-800">{feed.label}</p>
              <FeedBadge feed={feed} />
            </div>
            <p className="text-[11px] text-navy-400 mt-0.5">{feed.source}</p>
            <p className="text-[11px] text-navy-500 mt-1">{feed.matters}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <PageShell title="Settings" subtitle="Data sources and their health" icon={Settings}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl"
      >
        <FeedList />
      </motion.div>
    </PageShell>
  );
}
