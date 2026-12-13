import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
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
  Terminal,
  Workflow,
  XCircle,
  Activity,
  Cpu,
  Search,
  X,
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
  MiniScoreRing,
} from "../components/ui";
import StatCard from "../components/StatCard";
import HeroSandboxPreview from "../components/HeroSandboxPreview";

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

const PIPELINE_STAGES = [
  {
    num: "01",
    title: "Observation",
    tag: "Real DOM Tree",
    accent: "teal",
    detail: "Enumerates strictly visible, enabled inputs, buttons, and links as ephemeral IDs (button_01, link_12). No arbitrary CSS selectors or code injection.",
    sample: 'observe(page) -> { elements: 18, url: "/api/demo-site/" }',
  },
  {
    num: "02",
    title: "Evidence",
    tag: "Timestamps & Dialogs",
    accent: "teal",
    detail: "Captures viewport screenshots, measured observe_ms & decide_ms latencies, confidence scores, and native browser alert/confirm dialogs.",
    sample: 'DIALOG alert("Product added") · ts_ms=4280 · observe_ms=42',
  },
  {
    num: "03",
    title: "Friction Signals",
    tag: "Deterministic Rules",
    accent: "amber",
    detail: "Flags repeated clicks, backtracking, latency-corrected hesitation (>6s residual), reasoning/target mismatches, dead ends, and errors.",
    sample: 'hesitation (+7.1s residual) · incorrect_click (conf=0.25)',
  },
  {
    num: "04",
    title: "Root Cause",
    tag: "Observed vs Likely",
    accent: "teal",
    detail: "Synthesizes hedged root-cause hypotheses per friction point without altering deterministic formula scores or fabricating events.",
    sample: 'likely_root_cause: "Add to Cart & Buy Now compete equally"',
  },
  {
    num: "05",
    title: "Fix First Action",
    tag: "Prioritized",
    accent: "emerald",
    detail: "Surfaces the single highest-impact remediation chain (01 Evidence -> 02 Root Cause -> 03 Action) directly at the top of the autopsy.",
    sample: 'Fix First: Differentiate primary CTA contrast & hierarchy',
  },
] as const;

export default function Dashboard() {
  const [stats, setStats] = useState<{
    total_sessions: number;
    successful_sessions: number;
    avg_ux_score: number | null;
    total_friction: number;
  } | null>(null);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [health, setHealth] = useState<{ provider?: string; demo_mode?: boolean } | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [ledgerFilter, setLedgerFilter] = useState<"ALL" | "COMPLETED" | "FRICTION" | "GEMINI">("ALL");
  const [healthFilter, setHealthFilter] = useState<"ALL" | "HEALTHY" | "MODERATE" | "CRITICAL">("ALL");
  const [personaFilter, setPersonaFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllSessions, setShowAllSessions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    Promise.allSettled([api.stats(), api.sessions(), api.health()]).then(
      ([statsRes, sessionsRes, healthRes]) => {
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

        if (healthRes.status === "fulfilled") {
          setHealth(healthRes.value);
        }
      }
    );

    return () => {
      active = false;
    };
  }, []);

  const completionRate =
    stats && stats.total_sessions > 0
      ? `${Math.round((stats.successful_sessions / stats.total_sessions) * 100)}%`
      : "—";

  const filteredSessions = sessions.filter(s => {
    if (ledgerFilter === "COMPLETED" && s.completed !== 1) return false;
    if (ledgerFilter === "FRICTION" && (s.friction_count ?? 0) <= 0) return false;
    if (ledgerFilter === "GEMINI" && s.provider?.toLowerCase() !== "gemini") return false;
    if (healthFilter === "HEALTHY" && !(s.completed === 1 && (s.ux_score ?? 0) >= 85)) return false;
    if (healthFilter === "MODERATE" && !(s.completed === 1 && (s.ux_score ?? 0) >= 50 && (s.ux_score ?? 0) < 85)) return false;
    if (healthFilter === "CRITICAL" && (s.completed === 1 && (s.ux_score ?? 0) >= 50)) return false;
    if (personaFilter && s.persona !== personaFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay = `${s.id} ${s.task} ${s.url} ${s.persona}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const visibleSessions = showAllSessions ? filteredSessions : filteredSessions.slice(0, 10);

  const healthyCount = sessions.filter(s => s.completed === 1 && (s.ux_score ?? 0) >= 85).length;
  const moderateCount = sessions.filter(s => s.completed === 1 && (s.ux_score ?? 0) >= 50 && (s.ux_score ?? 0) < 85).length;
  const criticalCount = Math.max(0, sessions.length - healthyCount - moderateCount);

  const scoreTrendData = [...sessions]
    .filter(s => s.ux_score != null)
    .reverse()
    .slice(-12)
    .map((s, index) => ({
      index: index + 1,
      id: s.id.slice(0, 6),
      persona: s.persona.replaceAll("_", " "),
      score: s.ux_score as number,
    }));

  const personaStats = Object.entries(
    sessions.reduce<Record<string, { count: number; totalScore: number; scored: number }>>((acc, s) => {
      const key = s.persona || "custom";
      if (!acc[key]) acc[key] = { count: 0, totalScore: 0, scored: 0 };
      acc[key].count += 1;
      if (s.ux_score != null) {
        acc[key].totalScore += s.ux_score;
        acc[key].scored += 1;
      }
      return acc;
    }, {})
  )
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 4);

  return (
    <div className="space-y-10">
      {/* Editorial Hero + Live Interactive Sandbox Centerpiece */}
      <section className="grid lg:grid-cols-[1.08fr_1fr] gap-8 lg:gap-10 items-center pt-2">
        <div className="min-w-0 flex flex-col justify-center space-y-6 forensic-entry delay-80">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-accent">Autonomous UX Intelligence</span>
            <ProviderBadge provider={health?.provider} />
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.06] text-slate-50 m-0">
            Know where users struggle—<span className="hero-gradient-text sm:whitespace-nowrap">and why.</span>
          </h1>

          <p className="max-w-xl text-slate-300 leading-relaxed text-sm sm:text-base m-0">
            Autonomous synthetic personas navigate real Chromium viewports, capturing timestamped DOM actions, native browser dialogs, and micro-latencies into deterministic UX scores and explainable autopsies.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to="/new" className="btn-primary group" aria-label="Run Investigation">
              <Play size={15} fill="currentColor" aria-hidden="true" />
              <span>Run Investigation</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform duration-150" aria-hidden="true" />
            </Link>
            <Link to="/new?demo=1" className="btn-secondary">
              Try Bundled Demo
            </Link>
            {sessions.length > 1 && (
              <Link to="/compare" className="btn-ghost text-xs">
                Compare Runs
              </Link>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800/70 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-mono text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-teal-400" aria-hidden="true" />
              Zero fabricated metrics
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Activity size={13} className="text-teal-400" aria-hidden="true" />
              Real Chromium telemetry
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cpu size={13} className="text-teal-400" aria-hidden="true" />
              Mock &amp; Gemini engines
            </span>
          </div>
        </div>

        {/* Interactive Synthetic Browser Sandbox */}
        <div className="min-w-0 bento-tile p-4 sm:p-5 forensic-entry delay-160">
          <HeroSandboxPreview />
        </div>
      </section>

      {/* Aggregate KPI Presentation */}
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
                delayClass="delay-240"
              />
              <StatCard
                icon={Gauge}
                label="Average UX Score"
                value={stats.avg_ux_score != null ? stats.avg_ux_score : "—"}
                description="Deterministic score / 100"
                delayClass="delay-300"
              />
              <StatCard
                icon={Flame}
                label="Friction Findings"
                value={stats.total_friction}
                tone={stats.total_friction > 0 ? "warning" : "default"}
                description="Detected user blockers"
                delayClass="delay-360"
              />
              <StatCard
                icon={CheckCircle2}
                label="Task Completion Rate"
                value={completionRate}
                tone={stats.successful_sessions > 0 ? "success" : "default"}
                description={`${stats.successful_sessions} of ${stats.total_sessions} succeeded`}
                delayClass="delay-420"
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

      {/* Interactive Bento Telemetry Row (Sparkline · Health Distribution · Persona Coverage) */}
      {!loading && sessions.length > 0 && (
        <section className="grid lg:grid-cols-3 gap-4 forensic-entry delay-420">
          <Card spotlight className="min-w-0 p-5 border-slate-800/80 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <p className="eyebrow m-0">UX Score Trajectory</p>
                <span className="text-xs text-slate-400">
                  {scoreTrendData.length > 0
                    ? `Latest ${scoreTrendData.length} scored sessions`
                    : "Awaiting completed runs"}
                </span>
              </div>
              {scoreTrendData.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-teal-400/10 border border-teal-400/25 font-mono text-xs text-teal-300">
                  Last {scoreTrendData[scoreTrendData.length - 1].score}/100
                </span>
              )}
            </div>

            {scoreTrendData.length >= 2 ? (
              <div className="h-[106px] w-full mt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={scoreTrendData} margin={{ top: 6, right: 6, left: 6, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreSparkGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.38} />
                        <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(9, 17, 31, 0.96)",
                        borderColor: "rgba(45, 212, 191, 0.35)",
                        borderRadius: "10px",
                        fontSize: "11px",
                        color: "#e2e8f0",
                      }}
                      formatter={(val) => [`${val}/100`, "UX Score"]}
                      labelFormatter={(_, payload) => {
                        const item = payload?.[0]?.payload;
                        return item ? `${item.id} · ${item.persona}` : "";
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#2dd4bf"
                      strokeWidth={2}
                      fill="url(#scoreSparkGradient)"
                      dot={{ r: 2.5, fill: "#2dd4bf", strokeWidth: 0 }}
                      activeDot={{ r: 4, fill: "#5eead4", stroke: "#060d19", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[106px] grid place-items-center text-xs text-slate-500 font-mono">
                Run 2+ scored investigations to chart score trajectory
              </div>
            )}
          </Card>

          <Card spotlight className="min-w-0 p-5 border-slate-800/80 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <p className="eyebrow m-0">Session Health Distribution</p>
                <span className="text-xs text-slate-400">
                  Click tier to filter latest {sessions.length} runs
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setHealthFilter(h => (h === "HEALTHY" ? "ALL" : "HEALTHY"))}
                  className={`px-2 py-0.5 rounded border transition-colors ${
                    healthFilter === "HEALTHY"
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                      : "border-transparent text-emerald-300 hover:bg-slate-800/70"
                  }`}
                >
                  {healthyCount} Healthy
                </button>
                <button
                  type="button"
                  onClick={() => setHealthFilter(h => (h === "MODERATE" ? "ALL" : "MODERATE"))}
                  className={`px-2 py-0.5 rounded border transition-colors ${
                    healthFilter === "MODERATE"
                      ? "bg-amber-500/20 border-amber-400 text-amber-200"
                      : "border-transparent text-amber-300 hover:bg-slate-800/70"
                  }`}
                >
                  {moderateCount} Moderate
                </button>
                <button
                  type="button"
                  onClick={() => setHealthFilter(h => (h === "CRITICAL" ? "ALL" : "CRITICAL"))}
                  className={`px-2 py-0.5 rounded border transition-colors ${
                    healthFilter === "CRITICAL"
                      ? "bg-rose-500/20 border-rose-400 text-rose-200"
                      : "border-transparent text-rose-300 hover:bg-slate-800/70"
                  }`}
                >
                  {criticalCount} Critical
                </button>
              </div>
            </div>
            <div className="h-3 rounded-full bg-slate-900 overflow-hidden flex gap-0.5 p-0.5 border border-slate-800">
              {healthyCount > 0 && (
                <button
                  type="button"
                  onClick={() => setHealthFilter(h => (h === "HEALTHY" ? "ALL" : "HEALTHY"))}
                  className="bg-emerald-400/90 hover:bg-emerald-300 rounded-l-full transition-all duration-300"
                  style={{ width: `${(healthyCount / sessions.length) * 100}%` }}
                  title={`Filter Healthy (>=85): ${healthyCount}`}
                  aria-label={`Filter Healthy sessions (${healthyCount})`}
                />
              )}
              {moderateCount > 0 && (
                <button
                  type="button"
                  onClick={() => setHealthFilter(h => (h === "MODERATE" ? "ALL" : "MODERATE"))}
                  className="bg-amber-400/90 hover:bg-amber-300 transition-all duration-300"
                  style={{ width: `${(moderateCount / sessions.length) * 100}%` }}
                  title={`Filter Moderate (50-84): ${moderateCount}`}
                  aria-label={`Filter Moderate sessions (${moderateCount})`}
                />
              )}
              {criticalCount > 0 && (
                <button
                  type="button"
                  onClick={() => setHealthFilter(h => (h === "CRITICAL" ? "ALL" : "CRITICAL"))}
                  className="bg-rose-400/90 hover:bg-rose-300 rounded-r-full transition-all duration-300"
                  style={{ width: `${(criticalCount / sessions.length) * 100}%` }}
                  title={`Filter Critical (<50 or incomplete): ${criticalCount}`}
                  aria-label={`Filter Critical sessions (${criticalCount})`}
                />
              )}
            </div>
          </Card>

          <Card spotlight className="min-w-0 p-5 border-slate-800/80">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="eyebrow m-0">Persona Coverage Snapshot · Click to filter</p>
              <Link to="/new" className="text-[11px] font-mono text-teal-400 hover:text-teal-300">
                Test persona →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {personaStats.map(([pid, info]) => {
                const avg = info.scored > 0 ? Math.round(info.totalScore / info.scored) : null;
                const isActivePersona = personaFilter === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setPersonaFilter(curr => (curr === pid ? null : pid));
                      setShowAllSessions(false);
                    }}
                    className={`p-2.5 rounded-lg border text-left transition-all duration-150 flex flex-col justify-between cursor-pointer ${
                      isActivePersona
                        ? "bg-teal-500/15 border-teal-400 ring-1 ring-teal-400/40"
                        : "bg-slate-950/50 border-slate-800/80 hover:border-teal-500/40 hover:bg-slate-900/70"
                    }`}
                  >
                    <span className="text-[11px] font-medium text-slate-300 capitalize truncate">
                      {pid.replaceAll("_", " ")}
                    </span>
                    <div className="mt-1 flex items-baseline justify-between font-mono">
                      <span className="text-xs text-slate-500">{info.count}×</span>
                      <span className="text-sm font-bold text-teal-300">{avg != null ? avg : "—"}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </section>
      )}

      {/* Interactive 5-Stage Forensic Pipeline */}
      <section className="forensic-entry delay-450">
        <Card variant="glass" spotlight className="min-w-0 p-5 sm:p-6 border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <p className="eyebrow m-0">Interactive Forensic Pipeline</p>
              <h2 className="text-base sm:text-lg font-bold text-slate-100 m-0">
                Evidence-Led Diagnostic Chain
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveStage(s => (s + 1) % PIPELINE_STAGES.length)}
              className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-teal-300 hover:border-teal-400/50 transition-colors cursor-pointer shrink-0"
              title="Inspect next pipeline stage"
            >
              Stage {activeStage + 1}/5 →
            </button>
          </div>

          <div className="grid sm:grid-cols-5 gap-2 text-xs font-mono">
            {PIPELINE_STAGES.map((stage, idx) => {
              const isActive = idx === activeStage;
              return (
                <button
                  key={stage.num}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`min-w-0 text-left flex flex-col gap-1.5 p-3 rounded-xl border transition-all duration-150 cursor-pointer ${
                    isActive
                      ? "bg-teal-950/35 border-teal-400/55 shadow-[0_0_16px_rgba(45,212,191,0.14)]"
                      : "bg-slate-950/55 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`w-5 h-5 rounded-full border text-[10px] font-bold grid place-items-center shrink-0 ${
                        isActive
                          ? "bg-teal-500/25 border-teal-400 text-teal-200"
                          : stage.accent === "amber"
                          ? "bg-slate-900 border-amber-500/45 text-amber-300"
                          : "bg-slate-900 border-teal-500/35 text-teal-300"
                      }`}
                    >
                      {stage.num}
                    </span>
                    <span className="text-[10px] text-slate-500 truncate">{stage.tag}</span>
                  </div>
                  <span className={`truncate ${isActive ? "text-teal-100 font-semibold" : "text-slate-200 font-medium"}`}>
                    {stage.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
            <p className="m-0 text-slate-300 leading-relaxed text-xs">
              {PIPELINE_STAGES[activeStage].detail}
            </p>
            <code className="shrink-0 text-[10px] font-mono text-teal-300/90 bg-slate-900/90 px-2.5 py-1.5 rounded border border-slate-800 break-words sm:max-w-[42%] sm:truncate">
              {PIPELINE_STAGES[activeStage].sample}
            </code>
          </div>
        </Card>
      </section>

      {/* Recent Investigations Ledger */}
      <section>
        <div className="forensic-entry delay-500">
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
        </div>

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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ["ALL", `All (${sessions.length})`],
                    ["COMPLETED", "Completed"],
                    ["FRICTION", "With Friction"],
                    ["GEMINI", "Google Gemini"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setLedgerFilter(key);
                      setShowAllSessions(false);
                    }}
                    className={`text-xs px-2.5 py-1 rounded-md font-medium font-mono filter-pill transition-all duration-150 ${
                      ledgerFilter === key
                        ? "bg-teal-400/20 text-teal-300 border border-teal-400/40 shadow-sm"
                        : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {(healthFilter !== "ALL" || personaFilter || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setHealthFilter("ALL");
                      setPersonaFilter(null);
                      setSearchQuery("");
                      setLedgerFilter("ALL");
                    }}
                    className="text-[11px] px-2 py-1 rounded-md font-mono text-rose-300 bg-rose-950/30 border border-rose-500/30 hover:border-rose-400/50 flex items-center gap-1"
                  >
                    <X size={11} aria-hidden="true" />
                    Reset filters
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Filter task, URL, ID..."
                    aria-label="Filter recorded investigations"
                    className="field-input py-1.5 pl-8 pr-3 text-xs font-mono"
                  />
                </div>
                {filteredSessions.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSessions(v => !v)}
                    className="text-xs font-mono text-teal-400 hover:text-teal-300 underline shrink-0"
                  >
                    {showAllSessions ? "Show recent 10" : `Show all ${filteredSessions.length}`}
                  </button>
                )}
              </div>
            </div>

            {visibleSessions.length === 0 ? (
              <Card className="p-8 text-center text-sm text-slate-400 border-slate-800">
                No recorded investigations match the selected filter.
              </Card>
            ) : (
              <div className="surface-card overflow-hidden divide-y divide-slate-800/60 border-slate-800">
                {visibleSessions.map((s, idx) => {
                  const risk = getRiskCategory(s);
                  const delayClass =
                    idx === 0 ? "delay-560" : idx === 1 ? "delay-620" : idx === 2 ? "delay-680" : "delay-740";

                  const accentBorder =
                    s.status === "running" || s.status === "pending"
                      ? "border-l-2 border-l-teal-400"
                      : s.completed === 1
                      ? "border-l-2 border-l-emerald-400/70"
                      : "border-l-2 border-l-rose-400/70";

                  return (
                    <Link
                      key={s.id}
                      to={`/sessions/${s.id}`}
                      className={`group block p-4 sm:p-5 hover:bg-slate-800/35 transition-all duration-150 forensic-entry ${delayClass} ${accentBorder}`}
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
                              <span className="text-slate-600">·</span>
                              <span>{formatDate(s.started_at)}</span>
                              <span className="text-slate-600">·</span>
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
                                <span className="flex items-center gap-1 font-mono">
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
                          <div className="flex items-center gap-3 min-w-[115px] justify-end">
                            <MiniScoreRing score={s.ux_score} />
                            <div className="text-right">
                              <div className="text-lg font-bold tracking-tight text-slate-100 font-mono leading-tight">
                                {s.ux_score != null ? s.ux_score : "—"}
                                <span className="text-[10px] font-normal text-slate-500 ml-0.5">/100</span>
                              </div>
                              <Badge tone={risk.tone} className="text-[9px] mt-0.5">
                                {risk.label}
                              </Badge>
                            </div>
                          </div>

                          <ArrowRight
                            size={16}
                            className="text-slate-600 group-hover:text-teal-300 group-hover:translate-x-1 transition-all duration-150 hidden sm:block"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
