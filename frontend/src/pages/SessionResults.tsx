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

  const loadSession = () => {
    if (!id) return;
    setErrorMessage("");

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
    <div className="space-y-10">
      {/* Investigation Top Navigation & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/" className="btn-ghost -ml-2 text-xs mb-2 inline-flex items-center gap-1.5">
            <ArrowLeft size={14} aria-hidden="true" />
            Investigation Ledger
          </Link>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="badge badge-accent">Investigation Report</span>
            <span className="text-xs text-slate-500 font-mono">ID: {session.id}</span>
            <span className="text-xs text-slate-500">·</span>
            <span className="text-xs text-slate-400">{formatDate(session.started_at)}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-50 m-0 mt-2">
            {session.task}
          </h1>
          <p className="mt-1 text-xs font-mono text-slate-400 break-all">{session.url}</p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={handleRetest}
            disabled={isRetesting}
            className="text-xs"
          >
            <RefreshCw size={14} className={isRetesting ? "animate-spin" : ""} aria-hidden="true" />
            {isRetesting ? "Initiating..." : "Retest Flow"}
          </Button>
        </div>
      </div>

      {/* Primary Executive Health & Facts Section */}
      <section className="grid lg:grid-cols-[1.1fr_1.4fr] gap-6">
        {/* UX Score Meter */}
        <Card
          className={`p-6 flex flex-col justify-between ${
            session.completed ? "border-emerald-500/25" : "border-rose-500/25"
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="eyebrow m-0">UX health score</p>
              <Badge tone={health.tone}>{health.text}</Badge>
            </div>

            <div className="flex items-baseline gap-4 my-2">
              <div className="text-6xl font-extrabold tracking-tighter text-slate-50">
                {session.ux_score != null ? session.ux_score : "—"}
              </div>
              <div className="text-xs text-slate-400">
                <span className="font-semibold text-slate-200 block text-sm">/ 100</span>
                <span>Deterministic Score</span>
              </div>
            </div>

            {/* Score Bar */}
            <div className="mt-4 h-2.5 rounded-full bg-slate-800/80 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  session.completed ? "bg-teal-400" : "bg-rose-400"
                }`}
                style={{ width: `${Math.max(0, Math.min(100, session.ux_score || 0))}%` }}
              />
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
                {session.persona.replaceAll("_", " ")} Persona
              </span>
            </div>
          </div>
        </Card>

        {/* Session Facts & Provenance */}
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <p className="eyebrow">Session Telemetry & Provenance</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
              <StatCard
                icon={Clock3}
                label="Duration"
                value={session.duration_ms ? `${(session.duration_ms / 1000).toFixed(1)}s` : "—"}
              />
              <StatCard
                icon={Footprints}
                label="Actions"
                value={session.actions_count ?? "—"}
              />
              <StatCard
                icon={Route}
                label="Pages Visited"
                value={session.pages_visited ?? "—"}
              />
              <StatCard
                icon={ShieldAlert}
                label="Friction Count"
                value={session.friction_count ?? "—"}
                tone={session.friction_count && session.friction_count > 0 ? "warning" : "default"}
              />
            </div>
          </div>

          {/* Explicit Provider Provenance */}
          <div className="mt-5 pt-4 border-t border-slate-800/80 text-xs text-slate-400 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">
                Action Provider: <strong className="text-slate-200 font-medium">{session.provider || "Mock"}</strong>
              </span>
              <ProviderBadge provider={session.provider} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">
                Narrative Provider: <strong className="text-slate-200 font-medium">{analysis?.provider || "Mock"}</strong>
              </span>
              <ProviderBadge provider={analysis?.provider} fallback={analysis?.fallback} />
            </div>

            {analysis?.fallback ? (
              <div className="mt-2 p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/50 text-amber-200 text-xs">
                ⚠️ Gemini narrative generation was unavailable or timed out; safe local fallback was used.
                This autopsy text was <strong>NOT</strong> generated by Gemini.
              </div>
            ) : null}
          </div>
        </Card>
      </section>

      {/* 1. Executive Summary */}
      <section>
        <Card className="p-6">
          <SectionHeader
            eyebrow="Investigation Overview"
            title="1. Executive Summary"
            description="Synthesis of user flow, primary obstacles, and end state. Narrative diagnosis is explicitly separated from deterministic scoring."
          />
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 text-sm leading-relaxed text-slate-200">
            {analysis?.executive_summary || "Autopsy summary is not available for this session."}
          </div>
        </Card>
      </section>

      {/* 2. UX Score & Score Breakdown */}
      {session.score_breakdown && (
        <section>
          <SectionHeader
            eyebrow="Deterministic Evaluation"
            title="2. UX Score Breakdown"
            description="Inspection of the 5 mathematical dimensions comprising the overall score."
          />
          <ScoreBreakdownView bd={session.score_breakdown} />
        </section>
      )}

      {/* 3. Evidence Summary */}
      <section>
        <Card className="p-6">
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
                <span className="text-2xl font-bold text-slate-100 block">{screenshotCount}</span>
                <span className="text-xs text-slate-400">Screenshots Recorded</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-teal-500/10 border border-teal-500/20 grid place-items-center text-teal-300">
                <Route size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="text-2xl font-bold text-slate-100 block">{events.length}</span>
                <span className="text-xs text-slate-400">Timeline Events</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 grid place-items-center text-purple-300">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="text-2xl font-bold text-slate-100 block">{dialogCount}</span>
                <span className="text-xs text-slate-400">Native Dialogs Intercepted</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 grid place-items-center text-amber-300">
                <ShieldAlert size={18} aria-hidden="true" />
              </span>
              <div>
                <span className="text-2xl font-bold text-slate-100 block">{frictionPoints.length}</span>
                <span className="text-xs text-slate-400">Friction Signals Flagged</span>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* 4. What Went Wrong (Root Cause Autopsy) */}
      <section>
        <SectionHeader
          eyebrow="Root-Cause Analysis"
          title="4. What Went Wrong"
          description="Detailed breakdown isolating observed interaction behavior from likely root causes."
        />
        {rootCauses.length === 0 ? (
          <Card className="p-6 text-center text-slate-400 text-sm">
            No root-cause anomalies recorded for this session.
          </Card>
        ) : (
          <div className="space-y-4">
            {rootCauses.map((rc, idx) => (
              <Card key={idx} className="p-6 border-slate-800 bg-slate-900/40">
                <div className="flex items-center gap-2 mb-3">
                  <span className="badge badge-warning text-[10px]">Root Cause #{idx + 1}</span>
                  {rc.confidence != null && (
                    <span className="text-xs font-mono text-slate-400 ml-auto">
                      Confidence: {(rc.confidence * 100).toFixed(0)}%
                    </span>
                  )}
                </div>

                <div className="grid md:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 space-y-1">
                    <strong className="text-slate-400 uppercase tracking-wider text-[10px] block">
                      Observed Behavior
                    </strong>
                    <p className="m-0 text-slate-200 leading-relaxed">{rc.observed}</p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80 space-y-1">
                    <strong className="text-slate-400 uppercase tracking-wider text-[10px] block">
                      Possible Cause
                    </strong>
                    <p className="m-0 text-slate-200 leading-relaxed">{rc.possible_cause}</p>
                  </div>

                  <div className="p-3 rounded-lg bg-teal-950/20 border border-teal-500/20 space-y-1">
                    <strong className="text-teal-300 uppercase tracking-wider text-[10px] block">
                      Likely Root Cause
                    </strong>
                    <p className="m-0 text-teal-100 leading-relaxed font-medium">
                      {rc.likely_root_cause}
                    </p>
                  </div>
                </div>

                {rc.recommendation && (
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-start gap-2 text-xs text-slate-300">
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

      {/* 5. What To Fix First */}
      {topFriction && (
        <section>
          <SectionHeader
            eyebrow="Prioritized Action Item"
            title="5. What To Fix First"
            description="The most severe friction point identified during this synthetic session."
          />
          <Card className="p-6 border-rose-500/30 bg-rose-950/15">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <SeverityBadge severity={topFriction.severity} />
              <h3 className="text-lg font-bold text-slate-100 m-0">{topFriction.title}</h3>
            </div>
            {topFriction.evidence && (
              <p className="text-xs font-mono text-rose-200 bg-black/30 p-3 rounded-lg border border-rose-900/40 my-3">
                {topFriction.evidence}
              </p>
            )}
            {topFriction.recommendation && (
              <div className="flex items-start gap-2 text-sm text-teal-200 mt-3 pt-3 border-t border-rose-900/30">
                <Lightbulb className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-teal-100">Action:</strong> {topFriction.recommendation}
                </span>
              </div>
            )}
          </Card>
        </section>
      )}

      {/* 6. Friction Findings */}
      <section>
        <SectionHeader
          eyebrow="Detected Friction"
          title={`Recorded findings · ${frictionPoints.length}`}
          description="Every detected friction pattern with affected actions, recorded evidence, and underlying causes."
        />
        <FrictionList points={frictionPoints} />
      </section>

      {/* 7. Investigation Timeline */}
      <section>
        <SectionHeader
          eyebrow="Chronological Log"
          title="Investigation timeline"
          description="Step-by-step record of actions, observed elements, decision latencies, native dialogs, and screenshots."
        />
        {events.length > 0 ? (
          <Timeline events={events} frictionPoints={frictionPoints} />
        ) : (
          <Card className="p-8 text-center text-slate-400 text-sm">
            No events were persisted for this session.
          </Card>
        )}
      </section>
    </div>
  );
}
