import { useState, useEffect } from "react";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { Activity, Check, CheckCircle2, CircleAlert, Copy, Cpu, FlaskConical } from "lucide-react";

export function Card({
  children,
  className = "",
  interactive = false,
  spotlight = false,
  variant = "default",
  style,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  spotlight?: boolean;
  variant?: "default" | "glass" | "accent" | "subtle";
  style?: CSSProperties;
}) {
  const variantClass =
    variant === "accent"
      ? "glass-panel-accent"
      : variant === "glass"
      ? "glass-panel"
      : variant === "subtle"
      ? "surface-muted"
      : "surface-card";

  const handleMouseMove = spotlight
    ? (e: React.MouseEvent<HTMLElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
      }
    : undefined;

  return (
    <section
      style={style}
      onMouseMove={handleMouseMove}
      className={`${variantClass} ${interactive ? "surface-card-interactive" : ""} ${
        spotlight ? "spotlight-surface" : ""
      } ${className}`}
    >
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

export function InvestigationStateBadge({
  state,
}: {
  state: "observing" | "deciding" | "executing" | "waiting" | "completed" | "failed" | string;
}) {
  const s = state.toLowerCase();
  if (s === "observing") {
    return (
      <span
        className="badge badge-accent font-mono text-[10px] inline-flex items-center gap-1.5 state-label-transition"
        role="status"
        aria-label="Investigation state: Observing DOM"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-teal-300 state-pulse-teal state-dot-beacon inline-block shrink-0" aria-hidden="true" />
        OBSERVING DOM
      </span>
    );
  }
  if (s === "deciding") {
    return (
      <span
        className="badge badge-purple font-mono text-[10px] inline-flex items-center gap-1.5 state-label-transition"
        role="status"
        aria-label="Investigation state: Deciding Action"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-purple-300 state-pulse-purple state-dot-beacon inline-block shrink-0" aria-hidden="true" />
        DECIDING ACTION
      </span>
    );
  }
  if (s === "executing") {
    return (
      <span
        className="badge badge-warning font-mono text-[10px] inline-flex items-center gap-1.5 state-label-transition"
        role="status"
        aria-label="Investigation state: Executing Step"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-amber-300 state-pulse-amber state-dot-beacon inline-block shrink-0" aria-hidden="true" />
        EXECUTING STEP
      </span>
    );
  }
  if (s === "waiting") {
    return (
      <span
        className="badge badge-neutral font-mono text-[10px] inline-flex items-center gap-1.5 state-label-transition"
        role="status"
        aria-label="Investigation state: Awaiting Page"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 state-pulse-neutral state-dot-beacon inline-block shrink-0" aria-hidden="true" />
        AWAITING PAGE
      </span>
    );
  }
  if (s === "completed") {
    return (
      <span
        className="badge badge-success font-mono text-[10px] inline-flex items-center gap-1.5 state-badge-completed state-label-transition"
        role="status"
        aria-label="Investigation state: Completed"
      >
        <span className="text-emerald-400 font-bold" aria-hidden="true">✓</span>
        COMPLETED
      </span>
    );
  }
  if (s === "failed") {
    return (
      <span
        className="badge badge-danger font-mono text-[10px] inline-flex items-center gap-1.5 state-badge-failed state-label-transition"
        role="status"
        aria-label="Investigation state: Failed"
      >
        <span className="text-rose-400 font-bold" aria-hidden="true">✕</span>
        FAILED
      </span>
    );
  }
  return <span className="badge badge-neutral font-mono text-[10px] state-label-transition">{state.toUpperCase()}</span>;
}

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  className = "",
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono transition-all duration-150 border ${
        copied
          ? "bg-teal-500/20 text-teal-300 border-teal-500/40"
          : "bg-slate-800/80 text-slate-400 hover:text-slate-200 border-slate-700/80 hover:border-slate-600"
      } ${className}`}
      aria-label={copied ? "Copied to clipboard" : `Copy ${text}`}
      title={copied ? "Copied!" : "Click to copy"}
    >
      {copied ? (
        <>
          <Check size={11} className="text-teal-300" aria-hidden="true" />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <>
          <Copy size={11} aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

export function AnimatedScore({
  score,
  className = "",
  onSettled,
}: {
  score: number | null | undefined;
  className?: string;
  onSettled?: () => void;
}) {
  const isReducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [displayVal, setDisplayVal] = useState<number | null>(() => {
    if (isReducedMotion) {
      return score ?? null;
    }
    return score != null ? 0 : null;
  });

  const [isSettled, setIsSettled] = useState<boolean>(() => {
    return isReducedMotion || score == null;
  });

  useEffect(() => {
    if (score == null) {
      setDisplayVal(null);
      setIsSettled(true);
      onSettled?.();
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayVal(score);
      setIsSettled(true);
      onSettled?.();
      return;
    }

    setIsSettled(false);
    const duration = 650;
    const startTime = performance.now();
    let animFrameId: number;

    const finalize = () => {
      setDisplayVal(score);
      setIsSettled(true);
      onSettled?.();
    };

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      if (progress >= 1) {
        finalize();
        return;
      }
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const isFloat = score % 1 !== 0;
      const current = isFloat
        ? Math.round(easeOut * score * 10) / 10
        : Math.round(easeOut * score);
      setDisplayVal(current);
      animFrameId = requestAnimationFrame(step);
    };

    animFrameId = requestAnimationFrame(step);
    const fallbackTimer = setTimeout(finalize, duration + 60);

    return () => {
      cancelAnimationFrame(animFrameId);
      clearTimeout(fallbackTimer);
    };
  }, [score]);

  return (
    <span
      className={className}
      data-testid="animated-score"
      data-settled={isSettled ? "true" : "false"}
      data-score={score != null ? score : ""}
    >
      {displayVal != null ? displayVal : "—"}
    </span>
  );
}

export function AnimatedNumber({
  value,
  className = "",
  suffix = "",
  prefix = "",
}: {
  value: number | string | null | undefined;
  className?: string;
  suffix?: string;
  prefix?: string;
}) {
  const isReducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const numValue =
    typeof value === "number"
      ? value
      : typeof value === "string" && !isNaN(Number(value)) && value.trim() !== ""
      ? Number(value)
      : null;

  const [displayVal, setDisplayVal] = useState<number | null>(() => {
    if (isReducedMotion) {
      return numValue;
    }
    return numValue != null ? 0 : null;
  });

  const [isSettled, setIsSettled] = useState<boolean>(() => {
    return isReducedMotion || numValue == null;
  });

  useEffect(() => {
    if (numValue == null) {
      setDisplayVal(null);
      setIsSettled(true);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayVal(numValue);
      setIsSettled(true);
      return;
    }

    setIsSettled(false);
    const duration = 550;
    const startTime = performance.now();
    let animFrameId: number;

    const finalize = () => {
      setDisplayVal(numValue);
      setIsSettled(true);
    };

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      if (progress >= 1) {
        finalize();
        return;
      }
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const isFloat = numValue % 1 !== 0;
      const current = isFloat
        ? Math.round(easeOut * numValue * 10) / 10
        : Math.round(easeOut * numValue);
      setDisplayVal(current);
      animFrameId = requestAnimationFrame(step);
    };

    animFrameId = requestAnimationFrame(step);
    const fallbackTimer = setTimeout(finalize, duration + 60);

    return () => {
      cancelAnimationFrame(animFrameId);
      clearTimeout(fallbackTimer);
    };
  }, [numValue]);

  if (numValue == null) {
    return <span className={className}>{value != null ? String(value) : "—"}</span>;
  }

  return (
    <span
      className={className}
      data-testid="animated-number"
      data-settled={isSettled ? "true" : "false"}
    >
      {prefix}
      {displayVal != null ? displayVal : "—"}
      {suffix}
    </span>
  );
}

export function MiniScoreRing({
  score,
  size = 36,
}: {
  score: number | null | undefined;
  size?: number;
}) {
  const normalized = score != null ? Math.max(0, Math.min(100, score)) : 0;
  const strokeWidth = 3;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - normalized / 100);
  const strokeColor =
    score == null
      ? "#475569"
      : normalized >= 85
      ? "#34d399"
      : normalized >= 70
      ? "#2dd4bf"
      : normalized >= 50
      ? "#fbbf24"
      : "#fb7185";

  return (
    <div
      className="relative inline-grid place-items-center shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth={strokeWidth}
        />
        {score != null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        )}
      </svg>
      <span className="absolute text-[10px] font-mono font-bold text-slate-200">
        {score != null ? Math.round(score) : "—"}
      </span>
    </div>
  );
}

export function ScoreRing({
  score,
  completed,
  children,
}: {
  score: number | null | undefined;
  completed?: number | null;
  children?: ReactNode;
}) {
  const normalized = score != null ? Math.max(0, Math.min(100, score)) : 0;
  const size = 144;
  const strokeWidth = 10;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - normalized / 100);
  const strokeColor =
    score == null
      ? "#475569"
      : !completed
      ? "#fb7185"
      : normalized >= 85
      ? "#34d399"
      : normalized >= 70
      ? "#2dd4bf"
      : "#fbbf24";

  return (
    <div className="relative inline-grid place-items-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 drop-shadow-[0_0_16px_rgba(45,212,191,0.18)]" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
        />
        {score != null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="score-ring-arc"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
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
