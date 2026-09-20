import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export default function StatCard({
  icon: Icon,
  label,
  value,
  tone = "default",
  description,
}: {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  tone?: "default" | "success" | "danger" | "warning";
  description?: string;
}) {
  const toneClass =
    tone === "success"
      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
      : tone === "danger"
      ? "border-rose-500/25 bg-rose-500/10 text-rose-400"
      : tone === "warning"
      ? "border-amber-500/25 bg-amber-500/10 text-amber-400"
      : "border-slate-700/60 bg-slate-900/55 text-teal-300";

  return (
    <div className="surface-card p-5 border border-slate-700/60 bg-slate-900/50">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</span>
        {Icon && (
          <span className={`w-7 h-7 rounded-lg grid place-items-center ${toneClass}`}>
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-100">{value}</div>
      {description && <div className="text-xs text-slate-500 mt-1">{description}</div>}
    </div>
  );
}
