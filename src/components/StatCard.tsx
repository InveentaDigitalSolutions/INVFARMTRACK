import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

/**
 * Tone is *semantic*, never decorative. A card is neutral unless the number
 * itself carries a warning — a shortfall, an overdue payable. Colouring every
 * card a different hue makes none of them mean anything.
 */
type Tone = "neutral" | "positive" | "warning" | "critical";

interface Delta {
  /** Pre-formatted, sign included: "+21%", "-0.7%", "+3". */
  value: string;
  direction: "up" | "down";
  /**
   * Whether this movement is good news. Defaults to `direction === "up"`.
   * Set explicitly where up is bad — open invoices, labour cost, shortfall.
   */
  good?: boolean;
  /** Comparison basis: "vs Mar", "vs last season". */
  label?: string;
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Third tier — the context line. "24 beds · 63% of output". */
  context?: string;
  delta?: Delta;
  tone?: Tone;
  /** One card per row, at most: the metric the page is actually about. */
  variant?: "default" | "hero";
  /**
   * Where the figure has been — oldest first. Drawn under the value so the
   * number has a past without needing a second chart. Fewer than two real
   * points draws nothing rather than a flat line that claims steadiness.
   */
  spark?: number[];
  /**
   * A state the figure is in, when that state is the point: "1 overdue",
   * "3 beds short". Takes its colour from `tone`, so it can only ever say
   * something the tone already agrees with.
   */
  chip?: string;
  /** Grid placement from the parent — e.g. "xl:col-span-2" for a hero. */
  className?: string;

  /** @deprecated Decorative per-card colour. Accepted so existing call sites
   *  keep compiling; deliberately ignored. Use `tone` for meaning. */
  color?: "green" | "blue" | "amber" | "red" | "lime";
  /** @deprecated Use `delta`. */
  trend?: { value: string; positive: boolean };
}

/**
 * The accent, used as a mark rather than as decoration: lime is the endpoint
 * of the hero's trend and nothing else on the tile. Everywhere the figure is
 * merely context, the line stays neutral so it does not compete.
 */
function Spark({ values, stroke, fill }: { values: number[]; stroke: string; fill?: string }) {
  const pts = values.filter((v) => Number.isFinite(v));
  // Two points is the minimum that can show direction; one draws nothing
  // rather than a flat line, which would claim a steadiness we cannot see.
  if (pts.length < 2) return null;

  const max = Math.max(...pts);
  const min = Math.min(...pts);
  const span = max - min || 1;
  const x = (i: number) => (i / (pts.length - 1)) * 100;
  const y = (v: number) => 22 - ((v - min) / span) * 19;

  const line = pts.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`).join(" ");

  return (
    <svg viewBox="0 0 100 24" preserveAspectRatio="none"
         className="w-full h-[22px] mt-2 shrink-0" aria-hidden="true">
      {fill && <path d={`${line} L100,24 L0,24 Z`} fill={fill} opacity={0.18} />}
      <path d={line} fill="none" stroke={stroke} strokeWidth={1.5}
            vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(pts.length - 1)} cy={y(pts[pts.length - 1])} r={2.4} fill={stroke} />
    </svg>
  );
}

const chipStyles: Record<Tone, string> = {
  neutral: "bg-sand-100 text-navy-500",
  positive: "bg-green-50 text-green-700",
  warning: "bg-amber-50 text-amber-600",
  critical: "bg-red-50 text-red-600",
};

const toneStyles: Record<Tone, { icon: string; wrap: string }> = {
  neutral: { icon: "text-navy-400", wrap: "bg-sand-100 ring-sand-200" },
  positive: { icon: "text-green-600", wrap: "bg-green-50 ring-green-100" },
  warning: { icon: "text-amber-600", wrap: "bg-amber-50 ring-amber-100" },
  critical: { icon: "text-red-600", wrap: "bg-red-50 ring-red-100" },
};

function DeltaPill({ delta, onDark = false }: { delta: Delta; onDark?: boolean }) {
  const good = delta.good ?? delta.direction === "up";
  const Arrow = delta.direction === "up" ? ArrowUpRight : ArrowDownRight;

  const tint = onDark
    ? good
      ? "text-green-300"
      : "text-red-300"
    : good
      ? "text-green-600"
      : "text-red-600";

  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${tint}`}>
      <Arrow className="w-3 h-3 shrink-0" strokeWidth={2.5} />
      {delta.value}
      {delta.label && (
        <span className={`font-medium ${onDark ? "text-white/50" : "text-navy-400"}`}>
          {delta.label}
        </span>
      )}
    </span>
  );
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  context,
  delta,
  tone = "neutral",
  variant = "default",
  spark,
  chip,
  className = "",
  trend,
}: StatCardProps) {
  // Bridge the old trend prop onto the new delta shape.
  const resolved: Delta | undefined =
    delta ??
    (trend ? { value: trend.value, direction: trend.positive ? "up" : "down", good: trend.positive } : undefined);

  if (variant === "hero") {
    return (
      <div className={`stat-hero keep-dark relative overflow-hidden rounded-xl bg-[#10201A] border border-[rgba(242,239,230,0.14)] dark:border-[rgba(196,217,62,0.38)] shadow-[0_14px_28px_-20px_rgba(21,31,45,0.28)] p-4 flex flex-col justify-between gap-1 sm:min-h-[128px] ${className}`}>
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] text-[#C4D93E] font-medium uppercase font-mono tracking-[0.14em]">
            {label}
          </p>
          <Icon className="w-4 h-4 text-[#C4D93E] shrink-0" strokeWidth={1.75} />
        </div>

        <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-1 mt-2">
          <p className="font-display text-[40px] leading-none text-[#F2EFE6] tabular-nums shrink-0">
            {value}
          </p>
          {resolved && <DeltaPill delta={resolved} onDark />}
        </div>

        {spark && <Spark values={spark} stroke="#c4d93e" fill="#c4d93e" />}

        <div className="flex items-center gap-2 mt-2 min-w-0">
          {context && <p className="text-[11px] text-[rgba(242,239,230,0.74)] truncate">{context}</p>}
          {chip && (
            <span className="ml-auto shrink-0 text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[rgba(196,217,62,0.14)] text-[#C4D93E]">
              {chip}
            </span>
          )}
        </div>
      </div>
    );
  }

  const t = toneStyles[tone];

  return (
    <div className={`card-surface glass-card rounded-xl overflow-hidden flex flex-col sm:min-h-[132px] ${className}`}>
      <div className="card-zone flex items-start justify-between gap-3 px-5 py-3">
        <p className="text-[10px] text-lime-600 font-medium uppercase font-mono tracking-[0.14em] leading-tight">
          {label}
        </p>
        <div
          className={`stat-icon-wrap flex items-center justify-center w-7 h-7 rounded-lg shrink-0 ring-1 ${t.wrap}`}
          data-tone={tone}
        >
          <Icon className={`stat-icon w-[15px] h-[15px] ${t.icon}`} />
        </div>
      </div>

      <div className="flex items-baseline flex-wrap gap-x-2 gap-y-1 px-5 pt-3.5">
        <p className="text-[26px] leading-none font-bold text-navy-900 tracking-[-0.025em] tabular-nums shrink-0">{value}</p>
        {resolved && <DeltaPill delta={resolved} />}
      </div>

      {/* Muted on purpose: on a standard tile the figure is the point and
          the trend is only context. Lime stays reserved for the hero. */}
      {spark && (
        <span className="block px-5 text-navy-300">
          <Spark values={spark} stroke="currentColor" />
        </span>
      )}

      <div className="flex items-center gap-2 px-5 pb-4 pt-2 mt-auto min-w-0">
        <p className="text-[11px] text-navy-400 truncate">{context ?? " "}</p>
        {chip && (
          <span className={`ml-auto shrink-0 text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full ${chipStyles[tone]}`}>
            {chip}
          </span>
        )}
      </div>
    </div>
  );
}
