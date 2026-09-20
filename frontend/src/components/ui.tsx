import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Activity, CheckCircle2, CircleAlert, Cpu, FlaskConical } from "lucide-react";

export function Card({
  children,
  className = "",
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <section className={`surface-card ${interactive ? "surface-card-interactive" : ""} ${className}`}>
      {children}
    </section>
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const style =
    variant === "primary"
      ? "btn-primary"
      : variant === "secondary"
      ? "btn-secondary"
      : variant === "danger"
      ? "btn-secondary text-rose-300 hover:text-rose-200 hover:border-rose-400/50"
      : "btn-ghost";
  return <button className={`${style} ${className}`} {...props} />;
}

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "danger" | "warning" | "accent" | "purple";
  className?: string;
}) {
  return <span className={`badge badge-${tone} ${className}`}>{children}</span>;
}

export function SeverityBadge({ severity }: { severity: string }) {
  const upper = (severity || "INFO").toUpperCase();
  const tone =
    upper === "CRITICAL" || upper === "HIGH"
      ? "danger"
      : upper === "MEDIUM"
      ? "warning"
      : "neutral";
  return <Badge tone={tone}>{upper}</Badge>;
}

export function ProviderBadge({
  provider,
  fallback = false,
}: {
  provider?: string | null;
  fallback?: boolean | number;
}) {
  if (fallback) {
    return <Badge tone="warning">Narrative Fallback</Badge>;
  }
  const isGemini = provider?.toLowerCase() === "gemini";
  return (
    <Badge tone={isGemini ? "accent" : "neutral"}>
      {isGemini ? "Google Gemini" : "Demo / Mock"}
    </Badge>
  );
}

export function StatusIndicator({
  status,
  completed,
}: {
  status: string;
  completed?: number | null;
}) {
  const live = status === "running" || status === "pending";
  const failed = status === "failed" || (status === "completed" && !completed);
  return (
    <span
      className={`status-dot ${live ? "status-live" : failed ? "status-danger" : "status-success"}`}
      aria-label={status}
      title={`Session status: ${status}${completed ? " (Completed)" : ""}`}
    />
  );
}

export function EmptyState({
  icon = <Activity aria-hidden="true" />,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="section-description">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function ModeIcon({ provider }: { provider?: string | null }) {
  return provider?.toLowerCase() === "gemini" ? (
    <Cpu aria-hidden="true" className="w-4 h-4 text-teal-300" />
  ) : (
    <FlaskConical aria-hidden="true" className="w-4 h-4 text-teal-300" />
  );
}

export const completionIcon = (completed?: number | null) =>
  completed ? (
    <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-emerald-400" />
  ) : (
    <CircleAlert aria-hidden="true" className="w-4 h-4 text-rose-400" />
  );
