import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Flame,
  Footprints,
  Gauge,
  Layers,
  Play,
  ShieldAlert,
  ShieldCheck,
  Workflow,
  XCircle,
} from "lucide-react";
import { api } from "../services/api";
import type { Session } from "../types";
import {
  Card,
  EmptyState,
  ProviderBadge,
  Skeleton,
  StatusIndicator,
  SectionHeader,
  Badge,
} from "../components/ui";
import StatCard from "../components/StatCard";

function formatDate(isoString: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

function getRiskCategory(s: Session): { label: string; tone: "success" | "warning" | "danger" | "neutral" } {
  if (s.status !== "completed") {
    return { label: "In Progress", tone: "neutral" };
  }
  if (!s.completed) {
    return { label: "Critical Path Failed", tone: "danger" };
  }
  if ((s.friction_count || 0) > 2 || (s.ux_score != null && s.ux_score < 70)) {
    return { label: "Elevated Friction", tone: "warning" };
  }
  return { label: "Healthy Path", tone: "success" };
}

export default function Dashboard() {
  const [stats, setStats] = useState<{
    total_sessions: number;
    successful_sessions: number;
    avg_ux_score: number | null;
    total_friction: number;
  } | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    Promise.allSettled([api.stats(), api.sessions()]).then(([statsRes, sessionsRes]) => {
      if (!active) return;
      setLoading(false);

      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value);
      } else {
        setErrorMsg("Intelligence service unavailable. Please check that the backend server is running.");
      }

      if (sessionsRes.status === "fulfilled") {
        setSessions(sessionsRes.value);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const completionRate =
    stats && stats.total_sessions > 0
      ? `${Math.round((stats.successful_sessions / stats.total_sessions) * 100)}%`
      : "—";

  return (
    <div className="space-y-10">
      {/* Hero Platform Overview */}
      <section className="grid lg:grid-cols-[1.5fr_1fr] gap-6">
        <div className="surface-card p-8 md:p-10 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-teal-400/10 blur-3xl pointer-events-none" />

          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="badge badge-accent">Autonomous UX Intelligence</span>
              <span className="badge badge-neutral">v1.5</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-50 m-0">
              Know where users struggle—<span className="text-teal-300">and why.</span>
            </h1>
            <p className="max-w-2xl mt-4 text-slate-300 leading-relaxed text-sm md:text-base">
              UX Autopsy sends constrained synthetic personas through real Chromium browsers,
              recording actions, native dialogs, and latencies into deterministic UX scores and explainable root-cause autopsies.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link to="/new" className="btn-primary">
              <Play size={15} fill="currentColor" aria-hidden="true" />
              Launch New Investigation
            </Link>
            <Link to="/new?demo=1" className="btn-secondary">
              Explore Deterministic Demo
            </Link>
          </div>
        </div>

        {/* Explainability / Evidence Architecture Card */}
        <Card className="p-7 flex flex-col justify-between bg-slate-900/60 border-slate-700/60">
          <div>
            <p className="eyebrow">Evidence-Led Guarantees</p>
            <h2 className="text-xl font-bold text-slate-100 m-0">
              Built on behavior, not hallucinations.
            </h2>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Every finding is backed by timestamped browser events and real DOM interactions.
            </p>
          </div>

          <div className="mt-6 space-y-3.5 text-xs text-slate-300">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-slate-200 block">Constrained Action Space</strong>
                <span>Playwright executes only against verified observed element IDs.</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Workflow className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-slate-200 block">Hard Evidence Recording</strong>
                <span>Timestamps, element text, latency, native dialogs, and screenshots.</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Gauge className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-slate-200 block">Deterministic UX Scoring</strong>
                <span>Mathematical formula over 5 dimensions; never an arbitrary LLM verdict.</span>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* Aggregate Intelligence Metrics */}
      <section>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)
          ) : stats ? (
            <>
              <StatCard
                icon={Layers}
                label="Total Investigations"
                value={stats.total_sessions}
                description="Recorded browser sessions"
              />
              <StatCard
                icon={Gauge}
                label="Average UX Score"
                value={stats.avg_ux_score != null ? stats.avg_ux_score : "—"}
                description="Deterministic score / 100"
              />
              <StatCard
                icon={Flame}
                label="Friction Findings"
                value={stats.total_friction}
                tone={stats.total_friction > 0 ? "warning" : "default"}
                description="Detected user blockers"
              />
              <StatCard
                icon={CheckCircle2}
                label="Task Completion Rate"
                value={completionRate}
                tone={stats.successful_sessions > 0 ? "success" : "default"}
                description={`${stats.successful_sessions} of ${stats.total_sessions} succeeded`}
              />
            </>
          ) : (
            <div className="col-span-full p-4 rounded-lg bg-slate-900/40 border border-slate-800 text-xs text-slate-400">
              Metrics unavailable. Connect backend service.
            </div>
          )}
        </div>

        {errorMsg && (
          <p role="alert" className="mt-3 text-xs text-rose-300 bg-rose-950/20 border border-rose-800/40 p-2.5 rounded-lg">
            {errorMsg}
          </p>
        )}
      </section>

      {/* Recent Investigations Ledger */}
      <section>
        <SectionHeader
          eyebrow="Evidence Ledger"
          title="Recent UX Investigations"
          description="Click any investigation to review the full autopsy narrative, score breakdown, friction findings, and event timeline."
          action={
            sessions.length > 1 ? (
              <Link to="/compare" className="btn-ghost text-xs">
                Compare Investigations <ArrowRight size={14} className="ml-1" aria-hidden="true" />
              </Link>
            ) : null
          }
        />

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : sessions.length === 0 ? (
          <EmptyState
            title="Your evidence ledger is empty"
            action={
              <Link to="/new?demo=1" className="btn-primary">
                Run First Deterministic Demo
              </Link>
            }
          >
            Launch an autonomous investigation against any website or the bundled PixelMart demo site to start collecting UX evidence.
          </EmptyState>
        ) : (
          <div className="surface-card overflow-hidden divide-y divide-slate-800/60">
            {sessions.map(s => {
              const risk = getRiskCategory(s);

              return (
                <Link
                  key={s.id}
                  to={`/sessions/${s.id}`}
                  className="group block p-4 sm:p-5 hover:bg-slate-800/20 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="pt-1">
                        <StatusIndicator status={s.status} completed={s.completed} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <p className="m-0 font-semibold text-slate-100 group-hover:text-teal-300 transition-colors truncate">
                            {s.task}
                          </p>
                          <ProviderBadge provider={s.provider} />
                          {s.completed === 1 ? (
                            <span className="badge badge-success text-[10px] flex items-center gap-1">
                              <CheckCircle2 size={11} aria-hidden="true" />
                              Completed
                            </span>
                          ) : s.completed === 0 ? (
                            <span className="badge badge-danger text-[10px] flex items-center gap-1">
                              <XCircle size={11} aria-hidden="true" />
                              Failed
                            </span>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span className="capitalize font-medium text-slate-300">
                            {s.persona.replaceAll("_", " ")}
                          </span>
                          <span>·</span>
                          <span>{formatDate(s.started_at)}</span>
                          <span>·</span>
                          <span className="font-mono text-slate-500 truncate max-w-xs">{s.url}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right side stats */}
                    <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
                      {/* Telemetry info */}
                      <div className="text-left sm:text-right text-xs text-slate-400 space-y-0.5">
                        <div className="flex items-center gap-3 sm:justify-end">
                          <span className="flex items-center gap-1">
                            <Footprints size={12} className="text-teal-400" aria-hidden="true" />
                            {s.actions_count ?? 0} actions
                          </span>
                          {s.duration_ms != null && (
                            <span className="flex items-center gap-1">
                              <Clock3 size={12} className="text-slate-400" aria-hidden="true" />
                              {(s.duration_ms / 1000).toFixed(1)}s
                            </span>
                          )}
                        </div>

                        <div>
                          {s.friction_count != null && s.friction_count > 0 ? (
                            <span className="text-amber-400 font-medium flex items-center gap-1 sm:justify-end">
                              <ShieldAlert size={12} aria-hidden="true" />
                              {s.friction_count} friction {s.friction_count === 1 ? "point" : "points"}
                            </span>
                          ) : (
                            <span className="text-slate-500">0 friction points</span>
                          )}
                        </div>
                      </div>

                      {/* Score Badge */}
                      <div className="text-right min-w-[75px]">
                        <div className="text-xl font-bold tracking-tight text-slate-100">
                          {s.ux_score != null ? s.ux_score : "—"}
                          <span className="text-[10px] font-normal text-slate-500 ml-0.5">/100</span>
                        </div>
                        <Badge tone={risk.tone} className="text-[9px] mt-0.5">
                          {risk.label}
                        </Badge>
                      </div>

                      <ArrowRight
                        size={16}
                        className="text-slate-600 group-hover:text-teal-300 group-hover:translate-x-0.5 transition-all hidden sm:block"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
