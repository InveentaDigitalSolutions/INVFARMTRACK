import { motion } from "framer-motion";

/**
 * Three tiers, because one was flattening the page.
 *
 * Every surface used to be `bg-white rounded-xl border border-sand-200`. Border,
 * fill, radius and shadow each announce "separate object", and spending all four
 * uniformly meant the client-fulfilment panel and a one-line empty box carried
 * identical weight — so nothing read as more important than anything else.
 *
 *   raised — one per page at most: the thing the page is actually about.
 *   plain  — the default surface, and what every existing call site gets.
 *   quiet  — grouped rows. A hairline above, no fill, no border: a list of
 *            things is not a stack of objects, and boxing each one says it is.
 */
export type CardTier = "raised" | "plain" | "quiet";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  tier?: CardTier;
  hover?: boolean;
  onClick?: () => void;
}

const tierStyles: Record<CardTier, string> = {
  raised: "bg-white rounded-xl border border-sand-200 shadow-[0_1px_2px_rgba(21,31,45,0.04),0_8px_24px_-12px_rgba(21,31,45,0.18)]",
  plain: "bg-white rounded-xl border border-sand-200",
  quiet: "bg-transparent border-t border-sand-100 rounded-none",
};

export default function Card({
  children,
  className = "",
  tier = "plain",
  hover = false,
  onClick,
}: CardProps) {
  const Component = hover ? motion.button : motion.div;
  return (
    <Component
      {...(hover
        ? {
            whileHover: { y: -2, transition: { duration: 0.15 } },
            whileTap: { scale: 0.98 },
          }
        : {})}
      onClick={onClick}
      data-tier={tier}
      /* `card-surface` is what the dark theme repaints; a quiet card has no
         surface to repaint, and taking it would give it a panel background. */
      className={`${tier === "quiet" ? "" : "card-surface"} ${tierStyles[tier]} ${
        hover
          ? "hover:shadow-md hover:shadow-green-900/5 transition-shadow cursor-pointer text-left"
          : ""
      } ${className}`}
    >
      {children}
    </Component>
  );
}
