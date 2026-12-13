import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AnimatedNumber } from "./ui";

export default function StatCard({
  icon: Icon,
  label,
  value,
  tone = "default",
  description,
  delayClass = "",
  className = "",
}: {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  tone?: "default" | "success" | "danger" | "warning";
  description?: string;
  delayClass?: string;
  className?: string;
}) {
  const toneClass =
    tone === "success"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : tone === "danger"
      ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
      : tone === "warning"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
      : "border-teal-500/25 bg-teal-500/10 text-teal-300";

  const accentTop =
    tone === "success"
      ? "from-emerald-400/70 via-emerald-400/20 to-transparent"
      : tone === "danger"
      ? "from-rose-400/70 via-rose-400/20 to-transparent"
      : tone === "warning"
      ? "from-amber-400/70 via-amber-400/20 to-transparent"
      : "from-teal-400/70 via-teal-400/20 to-transparent";

  return (
    <div
      className={`surface-card surface-card-interactive p-4 sm:p-5 border border-slate-800/80 relative overflow-hidden flex flex-col justify-between stat-card-entry ${delayClass} ${className}`}
    >
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${accentTop}`}
        aria-hidden="true"
      />
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
        {Icon && (
          <span className={`w-7 h-7 rounded-md border grid place-items-center shrink-0 stat-icon-glow ${toneClass}`}>
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <div>
        <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-50 font-mono tabular-nums">
          {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
        </div>
        {description && <div className="text-[11px] text-slate-400 mt-1.5 leading-normal">{description}</div>}
      </div>
    </div>
  );
}
