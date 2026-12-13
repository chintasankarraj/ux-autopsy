import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock3,
  Footprints,
  RefreshCw,
  Route,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  XCircle,
  Lightbulb,
  AlertTriangle,
  FileText,
  User,
  Wrench,
  Activity,
  Layers,
  Cpu,
} from "lucide-react";
import { api } from "../services/api";
import type { Analysis, EventItem, FrictionPoint, Session } from "../types";
import Timeline from "../components/Timeline";
import FrictionList from "../components/FrictionList";
import ScoreBreakdownView from "../components/ScoreBreakdown";
import RunningTest from "../components/RunningTest";
import StatCard from "../components/StatCard";
import {
  Button,
  Card,
  ProviderBadge,
  SectionHeader,
  SeverityBadge,
  Skeleton,
  Badge,
  AnimatedScore,
  CopyButton,
  ScoreRing,
} from "../components/ui";

function scoreHealth(score?: number | null) {
  if (score == null) return { text: "Score Unavailable", tone: "neutral" as const };
  if (score >= 85) return { text: "Healthy Experience", tone: "success" as const };
  if (score >= 70) return { text: "Needs Attention", tone: "warning" as const };
  if (score >= 50) return { text: "Material Friction", tone: "warning" as const };
  return { text: "Critical Experience Risk", tone: "danger" as const };
}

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

export default function SessionResults() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<Session | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [frictionPoints, setFrictionPoints] = useState<FrictionPoint[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isRetesting, setIsRetesting] = useState(false);
  const [scoreSettled, setScoreSettled] = useState(false);

  const loadSession = () => {
    if (!id) return;
    setErrorMessage("");
    setScoreSettled(false);

    api.session(id)
      .then(setSession)
      .catch(err => setErrorMessage(err.message || "Failed to load session details."));

    api.events(id)
      .then(setEvents)
      .catch(() => {});

    api.analysis(id)
      .then(res => {
        setFrictionPoints(res.friction_points || []);
        setAnalysis(res.analysis || null);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadSession();
  }, [id]);

  const handleRetest = async () => {
    if (!id || isRetesting) return;
    setIsRetesting(true);
    try {
      const retestSession = await api.retest(id);
      navigate(`/sessions/${retestSession.id}`);
    } catch {
      setErrorMessage("Unable to launch retest. Please check backend connection.");
      setIsRetesting(false);
    }
  };

  if (errorMessage) {
    return (
      <Card className="p-6 max-w-2xl mx-auto text-center space-y-4">
        <p role="alert" className="text-rose-300 font-medium m-0">
          {errorMessage}
        </p>
        <div className="flex justify-center gap-3">
          <Button variant="secondary" onClick={loadSession}>
            Retry Loading
          </Button>
          <Link to="/" className="btn-ghost">
            Back to Dashboard
          </Link>
        </div>
      </Card>
    );
  }

  if (!session) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // Handle active session running/pending state
  if (session.status === "pending" || session.status === "running") {
    return (
      <RunningTest
        sessionId={session.id}
        target={session.url}
        task={session.task}
        persona={session.persona}
        onDone={loadSession}
        onFailed={setErrorMessage}
      />
    );
  }

  const health = scoreHealth(session.ux_score);
  const screenshotCount = events.filter(e => e.screenshot_path).length;
  const dialogCount = events.filter(e => e.event_type === "DIALOG").length;
  const topFriction = frictionPoints[0];
  const rootCauses = analysis?.root_causes || [];

  return (
    <div
      className="space-y-8"
      data-testid="session-results"
      data-results-ready={scoreSettled ? "true" : "false"}
    >
      {/* 1. Autopsy Command Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800 forensic-entry delay-0">
        <div>
          <Link to="/" className="btn-ghost -ml-2 text-xs mb-1.5 inline-flex items-center gap-1.5">
            <ArrowLeft size={14} aria-hidden="true" />
            Evidence Ledger
          </Link>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="badge badge-accent">Investigation Autopsy</span>
            <span className="text-xs text-slate-500 font-mono">ID: {session.id}</span>
            <CopyButton text={session.id} label="Copy ID" />
            <span className="text-slate-600">·</span>
            <span className="text-xs text-slate-400 font-mono">{formatDate(session.started_at)}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-50 m-0 mt-2">
            {session.task}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-400">
            <span className="font-mono text-slate-300 break-all">{session.url}</span>
            <span className="text-slate-600">·</span>
            <span className="capitalize font-medium text-slate-200">
              {session.persona.replaceAll("_", " ")} Persona
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <CopyButton
            text={[
              `# UX Autopsy Report (${session.id})`,
              `- **Task:** ${session.task}`,
              `- **URL:** ${session.url}`,
              `- **Persona:** ${session.persona}`,
              `- **UX Health Score:** ${session.ux_score ?? "N/A"}/100 (${session.completed ? "Completed" : "Incomplete"})`,
              `- **Telemetry:** ${session.actions_count ?? 0} actions · ${session.pages_visited ?? 0} pages · ${session.friction_count ?? 0} friction signals`,
              "",
              "## Executive Summary",
              analysis?.executive_summary || "N/A",
              ...(topFriction
                ? [
                    "",
                    "## Fix First Remediation",
                    `- **${topFriction.title}** (${topFriction.severity})`,
                    `- Evidence: ${topFriction.evidence}`,
                    `- Action: ${topFriction.recommendation}`,
                  ]
                : []),
            ].join("\n")}
            label="Copy Report (MD)"
            copiedLabel="Report Copied"
            className="py-2 px-3 text-xs"
          />
          <Button
            variant="secondary"
            onClick={handleRetest}
            disabled={isRetesting}
            className="text-xs py-2 px-3.5"
          >
            <RefreshCw size={14} className={isRetesting ? "animate-spin" : ""} aria-hidden="true" />
            {isRetesting ? "Initiating..." : "Retest Flow"}
          </Button>
        </div>
      </div>

      {/* Quick Section Navigator */}
      <nav aria-label="Autopsy sections" className="flex flex-wrap items-center gap-2 text-xs font-mono forensic-entry delay-0">
        <a href="#summary" className="px-2.5 py-1 rounded-md bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 transition-colors">
          01 Summary
        </a>
        {session.score_breakdown && (
          <a href="#score-breakdown" className="px-2.5 py-1 rounded-md bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 transition-colors">
            02 Score Breakdown
          </a>
        )}
        <a href="#evidence" className="px-2.5 py-1 rounded-md bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 transition-colors">
          03 Evidence ({events.length})
        </a>
        <a href="#root-causes" className="px-2.5 py-1 rounded-md bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 transition-colors">
          04 Root Causes ({rootCauses.length})
        </a>
        <a href="#findings" className="px-2.5 py-1 rounded-md bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 transition-colors">
          05 Findings ({frictionPoints.length})
        </a>
        <a href="#timeline" className="px-2.5 py-1 rounded-md bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-teal-300 hover:border-teal-500/40 transition-colors">
          06 Timeline
        </a>
      </nav>

      {/* 2. Command Center KPI Matrix (First Viewport) */}
      <section className="grid lg:grid-cols-[1.15fr_1.35fr] gap-6">
        {/* UX Score Meter */}
        <Card
          className={`p-6 flex flex-col justify-between border-2 backdrop-blur-md forensic-entry delay-0 ${
            session.completed ? "border-emerald-500/35 bg-emerald-950/10" : "border-rose-500/35 bg-rose-950/10"
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="eyebrow m-0">UX health score</p>
              <Badge tone={health.tone}>{health.text}</Badge>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 my-2">
              <ScoreRing score={session.ux_score} completed={session.completed}>
                <div
                  className="text-4xl font-black tracking-tighter text-slate-50 font-mono tabular-nums leading-none"
                  data-testid="ux-health-score"
                >
                  <AnimatedScore
                    score={session.ux_score}
                    onSettled={() => setScoreSettled(true)}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-400 mt-1">/ 100</span>
              </ScoreRing>

              <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono block">
                    Deterministic Composite
                  </span>
                  <p className="m-0 mt-1 text-xs text-slate-300 leading-relaxed">
                    Computed from completion (40%), efficiency (20%), navigation (15%), recovery (15%), and friction (10%).
                  </p>
                </div>
                <div className="h-2 rounded-full bg-slate-800/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${
                      session.completed ? "bg-teal-400" : "bg-rose-400"
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, session.ux_score || 0))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              {session.completed ? (
                <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Task Successfully Completed
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-rose-300 font-semibold">
                  <XCircle size={16} aria-hidden="true" />
                  Task Did Not Complete
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-slate-400">
              <User size={13} className="text-teal-400" aria-hidden="true" />
              <span className="capitalize font-medium text-slate-200">
                {session.persona.replaceAll("_", " ")}
              </span>
            </div>
          </div>
        </Card>

        {/* Telemetry Facts & Provenance */}
        <Card className="p-6 flex flex-col justify-between border-slate-800 forensic-entry delay-80">
          <div>
            <p className="eyebrow">Session Telemetry & Fact Deck</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
              <StatCard
                icon={Clock3}
                label="Duration"
                value={session.duration_ms ? `${(session.duration_ms / 1000).toFixed(1)}s` : "—"}
                delayClass="delay-100"
              />
              <StatCard
                icon={Footprints}
                label="Actions"
                value={session.actions_count ?? "—"}
                delayClass="delay-120"
              />
              <StatCard
                icon={Route}
                label="Pages"
                value={session.pages_visited ?? "—"}
                delayClass="delay-140"
              />
              <StatCard
                icon={ShieldAlert}
                label="Friction"
                value={session.friction_count ?? "—"}
                delayClass="delay-160"
                tone={session.friction_count && session.friction_count > 0 ? "warning" : "default"}
              />
            </div>
          </div>

          {/* Provider Provenance */}
          <div className="mt-5 pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">
                Action Decision Engine: <strong className="text-slate-200 font-medium">{session.provider || "Mock"}</strong>
              </span>
              <ProviderBadge provider={session.provider} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">
                Autopsy Synthesis Engine: <strong className="text-slate-200 font-medium">{analysis?.provider || "Mock"}</strong>
              </span>
              <ProviderBadge provider={analysis?.provider} fallback={analysis?.fallback} />
            </div>

            {analysis?.fallback ? (
              <div className="mt-2 p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/50 text-amber-200 text-xs">
                ⚠️ Narrative generation fallback was used; autopsy was verified locally without LLM inference.
              </div>
            ) : null}
          </div>
        </Card>
      </section>

      {/* 3. FIX FIRST: Prioritized High-Impact Recommendation */}
      {topFriction && (
        <section className="forensic-entry delay-160">
          <div className="p-6 rounded-xl border-2 border-amber-500/40 bg-gradient-to-r from-amber-950/20 to-slate-900/40 mission-panel relative overflow-hidden fix-first-panel">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-amber-500/20 text-amber-300 grid place-items-center">
                  <Wrench size={13} aria-hidden="true" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 font-mono">
                  FIX FIRST · HIGHEST IMPACT REMEDIATION
                </span>
              </div>
              <SeverityBadge severity={topFriction.severity} />
            </div>

            <h2 className="text-xl font-bold text-slate-100 m-0">
              {topFriction.title}
            </h2>

            {/* Diagnostic Remediation Chain */}
            <div className="grid md:grid-cols-3 gap-3.5 mt-4 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1 font-mono">
                  01 Recorded Evidence
                </span>
                <p className="m-0 text-slate-300 font-mono text-[11px] leading-relaxed">
                  {topFriction.evidence}
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 block mb-1 font-mono">
                  02 Underlying Root Cause
                </span>
                <p className="m-0 text-slate-300 leading-relaxed">
                  {topFriction.why?.likely_root_cause || rootCauses[0]?.likely_root_cause || "Unclear interaction feedback or element obstruction."}
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-teal-950/20 border border-teal-500/30">
                <span className="text-[10px] uppercase font-bold tracking-wider text-teal-300 block mb-1 font-mono">
                  03 Recommended Action
                </span>
                <p className="m-0 text-teal-100 font-semibold leading-relaxed">
                  {topFriction.recommendation || rootCauses[0]?.recommendation || "Refine click target clarity and provide immediate feedback."}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Executive Summary Narrative */}
      <section id="summary" className="forensic-entry delay-240 scroll-mt-24">
        <Card className="p-6 border-slate-800">
          <SectionHeader
            eyebrow="Diagnostic Synthesis"
            title="1. Executive Summary"
            description="Synthesis of user flow, primary obstacles, and end state. Narrative diagnosis is explicitly separated from deterministic scoring."
          />
          <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 text-sm leading-relaxed text-slate-200">
            {analysis?.executive_summary || "Autopsy summary is not available for this session."}
          </div>
        </Card>
      </section>

      {/* 5. UX Score & Deterministic Score Breakdown */}
      {session.score_breakdown && (
        <section id="score-breakdown" className="forensic-entry delay-320 scroll-mt-24">
          <SectionHeader
            eyebrow="Deterministic Evaluation"
            title="2. UX Score Breakdown"
            description="Inspection of the 5 mathematical dimensions comprising the overall score."
          />
          <ScoreBreakdownView bd={session.score_breakdown} />
        </section>
      )}

      {/* 6. Evidence Summary & Inventory */}
      <section id="evidence" className="forensic-entry delay-400 scroll-mt-24">
        <Card className="p-6 border-slate-800">
          <SectionHeader
            eyebrow="Telemetry Ledger"
            title="3. Evidence Inventory"
            description="Concrete artifacts captured directly from the Chromium automation harness."
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-teal-500/10 border border-teal-500/20 grid place-items-center text-teal-300">
                <Camera size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="text-2xl font-bold text-slate-100 block font-mono">{screenshotCount}</span>
                <span className="text-xs text-slate-400">Screenshots Recorded</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-teal-500/10 border border-teal-500/20 grid place-items-center text-teal-300">
                <Route size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="text-2xl font-bold text-slate-100 block font-mono">{events.length}</span>
                <span className="text-xs text-slate-400">Timeline Events</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 grid place-items-center text-purple-300">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="text-2xl font-bold text-slate-100 block font-mono">{dialogCount}</span>
                <span className="text-xs text-slate-400">Native Dialogs Intercepted</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 grid place-items-center text-amber-300">
                <ShieldAlert size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="text-2xl font-bold text-slate-100 block font-mono">{frictionPoints.length}</span>
                <span className="text-xs text-slate-400">Friction Signals Flagged</span>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* 7. Root Cause Autopsy */}
      <section id="root-causes" className="forensic-entry delay-480 scroll-mt-24">
        <SectionHeader
          eyebrow="Root-Cause Analysis"
          title="4. What Went Wrong"
          description="Detailed breakdown isolating observed interaction behavior from likely root causes."
        />
        {rootCauses.length === 0 ? (
          <Card className="p-6 text-center text-slate-400 text-sm border-slate-800">
            No root-cause anomalies recorded for this session.
          </Card>
        ) : (
          <div className="space-y-4">
            {rootCauses.map((rc, idx) => (
              <Card key={idx} className="p-6 border-slate-800 bg-slate-900/40">
                <div className="flex items-center gap-2 mb-3">
                  <span className="badge badge-warning text-[10px] font-mono">Root Cause #{idx + 1}</span>
                  {rc.confidence != null && (
                    <span className="text-xs font-mono text-slate-400 ml-auto">
                      Confidence: {(rc.confidence * 100).toFixed(0)}%
                    </span>
                  )}
                </div>

                <div className="grid md:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-slate-950/40 border border-slate-800 space-y-1">
                    <strong className="text-slate-400 uppercase tracking-wider text-[10px] block font-mono">
                      Observed Behavior
                    </strong>
                    <p className="m-0 text-slate-200 leading-relaxed">{rc.observed}</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-950/40 border border-slate-800 space-y-1">
                    <strong className="text-slate-400 uppercase tracking-wider text-[10px] block font-mono">
                      Possible Cause
                    </strong>
                    <p className="m-0 text-slate-200 leading-relaxed">{rc.possible_cause}</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-teal-950/20 border border-teal-500/20 space-y-1">
                    <strong className="text-teal-300 uppercase tracking-wider text-[10px] block font-mono">
                      Likely Root Cause
                    </strong>
                    <p className="m-0 text-teal-100 leading-relaxed font-medium">
                      {rc.likely_root_cause}
                    </p>
                  </div>
                </div>

                {rc.recommendation && (
                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-start gap-2 text-xs text-slate-300">
                    <Lightbulb className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong className="text-slate-200">Recommended Remediation:</strong>{" "}
                      {rc.recommendation}
                    </span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 8. Friction Findings */}
      <section id="findings" className="forensic-entry delay-560 scroll-mt-24">
        <SectionHeader
          eyebrow="Detected Friction"
          title={`Recorded findings · ${frictionPoints.length}`}
          description="Every detected friction pattern with affected actions, recorded evidence, and underlying causes."
        />
        <FrictionList points={frictionPoints} />
      </section>

      {/* 9. Investigation Timeline */}
      <section id="timeline" className="forensic-entry delay-640 scroll-mt-24">
        <SectionHeader
          eyebrow="Chronological Log"
          title="Investigation timeline"
          description="Step-by-step record of actions, observed elements, decision latencies, native dialogs, and screenshots."
        />
        {events.length > 0 ? (
          <Timeline events={events} frictionPoints={frictionPoints} />
        ) : (
          <Card className="p-8 text-center text-slate-400 text-sm border-slate-800">
            No events were persisted for this session.
          </Card>
        )}
      </section>
    </div>
  );
}
