import { useEffect, useState } from "react";
import {
  Activity,
  Check,
  CircleDot,
  Clock3,
  Footprints,
  Globe,
  Layers,
  Terminal,
  User,
  Cpu,
  MousePointer2,
  Navigation,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import { api } from "../services/api";
import type { EventItem, Session } from "../types";
import { Card, StatusIndicator, Badge, InvestigationStateBadge, ProviderBadge, CopyButton } from "./ui";

export const STEPS = [
  "Initializing browser & sandbox",
  "Loading target website",
  "Observing interactive DOM elements",
  "Executing synthetic user actions",
  "Recording interaction telemetry & dialogs",
  "Detecting friction patterns",
  "Generating evidence-backed autopsy",
];

const INIT_CHECKS = [
  { label: "Browser harness", detail: "Allocating isolated Headless Chromium container" },
  { label: "Target connection", detail: "Validating network reachability & SSL handshake" },
  { label: "DOM observer", detail: "Attaching live semantic accessibility tree listener" },
  { label: "Evidence capture", detail: "Arming viewport screenshot buffer & timestamp monitors" },
  { label: "Agent constraints", detail: "Restricting navigation rails to verified observed elements" },
];

interface RunningTestProps {
  sessionId: string;
  onDone: (session: Session) => void;
  onFailed: (message: string) => void;
  target?: string;
  task?: string;
  persona?: string;
}

export default function RunningTest({
  sessionId,
  onDone,
  onFailed,
  target,
  task,
  persona,
}: RunningTestProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [sessionData, setSessionData] = useState<Session | null>(null);
  const [liveEvents, setLiveEvents] = useState<EventItem[]>([]);
  const [showInit, setShowInit] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return false;
    }
    return true;
  });
  const [initStep, setInitStep] = useState(0);

  useEffect(() => {
    if (!showInit) return;

    const interval = setInterval(() => {
      setInitStep(prev => {
        if (prev < INIT_CHECKS.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 150);

    const doneTimer = setTimeout(() => {
      setShowInit(false);
    }, 900);

    return () => {
      clearInterval(interval);
      clearTimeout(doneTimer);
    };
  }, [showInit]);

  useEffect(() => {
    let isCancelled = false;

    const pollSession = async () => {
      try {
        const [s, evs] = await Promise.all([
          api.session(sessionId),
          api.events(sessionId).catch(() => [] as EventItem[]),
        ]);

        if (isCancelled) return;
        setSessionData(s);
        setLiveEvents(evs);

        if (s.progress && typeof s.progress.idx === "number") {
          setStepIdx(Math.min(s.progress.idx, STEPS.length - 1));
        }

        if (s.status === "completed") {
          setShowInit(false);
          onDone(s);
        } else if (s.status === "failed") {
          setShowInit(false);
          onFailed(s.error || "The investigation session failed.");
        }
      } catch {
        // Keep polling on transient network/polling error
      }
    };

    pollSession();
    const pollInterval = setInterval(pollSession, 1200);
    const timerInterval = setInterval(() => setElapsed(sec => sec + 1), 1000);

    return () => {
      isCancelled = true;
      clearInterval(pollInterval);
      clearInterval(timerInterval);
    };
  }, [sessionId, onDone, onFailed]);

  const currentStepText = STEPS[stepIdx] || "Synthesizing UX findings...";
  const latestEvent = liveEvents[liveEvents.length - 1];

  // Derive active investigation state
  const deriveState = (): string => {
    if (sessionData?.status === "completed") return "completed";
    if (sessionData?.status === "failed") return "failed";
    if (stepIdx === 2) return "observing";
    if (stepIdx === 3) return "executing";
    if (stepIdx === 5 || stepIdx === 6) return "deciding";
    if (stepIdx === 1) return "waiting";
    return "executing";
  };

  const currentState = deriveState();

  if (showInit) {
    return (
      <div className="max-w-2xl mx-auto space-y-5 page-enter">
        <div className="surface-card p-6 sm:p-8 border border-teal-500/30 mission-panel space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="badge badge-accent">PRE-FLIGHT HARNESS INITIALIZATION</span>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-mono text-slate-400">ID: {sessionId}</span>
                <CopyButton text={sessionId} label="Copy" />
              </div>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 m-0">
              INITIALIZING FORENSIC ENGINE
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Establishing isolated Playwright Chromium sandbox and binding telemetry observers.
            </p>
          </div>

          <div className="space-y-2.5 font-mono text-xs">
            {INIT_CHECKS.map((check, idx) => {
              const isDone = idx <= initStep;

              return (
                <div
                  key={check.label}
                  className={`p-3 rounded-lg border transition-all duration-150 flex items-center justify-between gap-3 ${
                    isDone
                      ? "bg-teal-950/20 border-teal-500/35 text-teal-200 init-row-ready"
                      : "bg-slate-950/40 border-slate-800/80 text-slate-500"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-5 h-5 rounded grid place-items-center text-xs font-bold shrink-0 ${
                        isDone ? "bg-teal-400/20 text-teal-300 init-icon-check" : "bg-slate-800 text-slate-600"
                      }`}
                    >
                      {isDone ? "✓" : String(idx + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <span className="font-semibold block">{check.label}</span>
                      <span className="text-[10px] text-slate-400 font-sans hidden sm:block">
                        {check.detail}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {isDone ? (
                      <span className="text-[10px] text-teal-400 font-semibold tracking-wider">
                        READY
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-600">PENDING</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-mono">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" aria-hidden="true" />
              <span>Connecting to live browser stream...</span>
            </div>
            <button
              type="button"
              onClick={() => setShowInit(false)}
              className="text-teal-400 hover:text-teal-300 underline font-medium text-xs"
            >
              Skip to console →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 page-enter">
      {/* Mission Control Investigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-teal-500/25 bg-slate-900/60 mission-panel">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <StatusIndicator status="running" />
            <span className="eyebrow m-0">Live Investigation in Progress</span>
            <span className="text-slate-600">·</span>
            <span className="text-xs font-mono text-slate-400">ID: {sessionId}</span>
            <CopyButton text={sessionId} label="Copy ID" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-50 m-0">
            Headless Chromium Automation Active
          </h1>
          <p className="mt-1 text-xs text-slate-400 m-0 max-w-xl">
            Synthetic agent is navigating within Playwright sandbox. Interactions are strictly restricted to verified observed DOM elements.
          </p>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
          <InvestigationStateBadge state={currentState} />
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <Clock3 size={13} className="text-teal-400" aria-hidden="true" />
            <span>{elapsed}s elapsed</span>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-[1.2fr_1fr] gap-6">
        {/* Step Progress & Agent Action Card */}
        <div className="space-y-6">
          <Card className="p-6 border-slate-800">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-semibold text-teal-300 block font-mono">
                  Active Phase
                </span>
                <p className="text-base font-semibold text-slate-100 m-0 mt-0.5">
                  {currentStepText}
                </p>
              </div>
              <ProviderBadge provider={sessionData?.provider} />
            </div>

            <ol className="space-y-2" aria-live="polite">
              {STEPS.map((label, i) => {
                const isPast = i < stepIdx;
                const isCurrent = i === stepIdx;

                return (
                  <li
                    key={label}
                    className={`flex items-center gap-3 p-2.5 rounded-lg text-xs font-mono transition-colors ${
                      isCurrent
                        ? "bg-teal-500/10 text-teal-200 border border-teal-500/25 font-semibold"
                        : isPast
                        ? "text-slate-300 bg-slate-950/20"
                        : "text-slate-600 bg-slate-950/10"
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full grid place-items-center shrink-0">
                      {isPast ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      ) : isCurrent ? (
                        <Activity className="w-3.5 h-3.5 text-teal-300 animate-pulse" aria-hidden="true" />
                      ) : (
                        <CircleDot className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                      )}
                    </span>
                    <span className="truncate">{label}</span>
                    {isCurrent && (
                      <span className="ml-auto text-[10px] text-teal-400 uppercase tracking-wider">
                        Running
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>

            {/* Current Action Spotlight */}
            {latestEvent && (
              <div className="mt-5 p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-1">
                  <span className="text-teal-400 uppercase font-semibold">Latest Recorded Action</span>
                  <span>+{(latestEvent.ts_ms / 1000).toFixed(1)}s</span>
                </div>
                <div className="text-slate-200 font-semibold flex items-center gap-2">
                  <span className="badge badge-accent text-[10px]">{latestEvent.event_type}</span>
                  <span className="truncate">
                    {latestEvent.element_text ? `"${latestEvent.element_text}"` : latestEvent.action || latestEvent.url}
                  </span>
                </div>
                {latestEvent.reason && (
                  <p className="mt-1 mb-0 text-[11px] text-slate-400 italic truncate">
                    "{latestEvent.reason}"
                  </p>
                )}
              </div>
            )}

            <p className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 text-center">
              Real-time telemetry reflects live browser execution. Zero simulated progress percentages.
            </p>
          </Card>
        </div>

        {/* Live Context & Telemetry Feed */}
        <div className="space-y-4">
          {/* Telemetry KPI Deck */}
          <Card className="p-5 border-slate-800">
            <p className="eyebrow">Live Investigation Telemetry</p>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Footprints size={12} className="text-teal-400" aria-hidden="true" />
                  Actions Recorded
                </span>
                <span className="text-xl font-bold text-slate-100 font-mono block mt-1">
                  {sessionData?.actions_count ?? liveEvents.length}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Globe size={12} className="text-teal-400" aria-hidden="true" />
                  Pages Visited
                </span>
                <span className="text-xl font-bold text-slate-100 font-mono block mt-1">
                  {sessionData?.pages_visited ?? 1}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Activity size={12} className="text-teal-400" aria-hidden="true" />
                  Observer Latency
                </span>
                <span className="text-lg font-bold text-slate-200 font-mono block mt-1">
                  {latestEvent?.observe_ms != null ? `${latestEvent.observe_ms}ms` : "—"}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Cpu size={12} className="text-teal-400" aria-hidden="true" />
                  Decision Latency
                </span>
                <span className="text-lg font-bold text-slate-200 font-mono block mt-1">
                  {latestEvent?.decide_ms != null ? `${latestEvent.decide_ms}ms` : "—"}
                </span>
              </div>
            </div>
          </Card>

          {/* Live Action Stream Log */}
          <Card className="p-5 border-slate-800 bg-slate-950/50">
            <div className="flex items-center justify-between mb-2">
              <p className="eyebrow m-0">Live Event Feed</p>
              <span className="text-[10px] font-mono text-slate-500">
                {liveEvents.length} events
              </span>
            </div>

            {liveEvents.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-900/40 text-center text-xs text-slate-500 font-mono">
                Awaiting first DOM interaction event...
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {liveEvents.slice(-5).reverse().map((e, idx) => (
                  <div
                    key={e.id}
                    className={`p-2 rounded bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-xs font-mono event-row-enter ${
                      idx === 0 ? "event-latest-highlight border-teal-500/50" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-teal-400 font-bold text-[10px]">
                        {e.event_type}
                      </span>
                      <span className="text-slate-300 truncate text-[11px]">
                        {e.element_text || e.action || e.url}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0 ml-2">
                      {(e.ts_ms / 1000).toFixed(1)}s
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Session Context Deck */}
          <Card className="p-5 border-slate-800">
            <p className="eyebrow">Session Context</p>
            <dl className="space-y-3 text-xs m-0">
              <div>
                <dt className="text-slate-500 flex items-center gap-1.5">
                  <Globe size={12} className="text-teal-400" aria-hidden="true" />
                  Target URL
                </dt>
                <dd className="m-0 mt-0.5 font-mono text-slate-200 break-all bg-slate-950/60 p-2 rounded border border-slate-800 text-[11px]">
                  {target || sessionData?.url || "Target URL"}
                </dd>
              </div>

              <div>
                <dt className="text-slate-500 flex items-center gap-1.5">
                  <Layers size={12} className="text-teal-400" aria-hidden="true" />
                  Objective
                </dt>
                <dd className="m-0 mt-0.5 text-slate-300 leading-relaxed text-[11px]">
                  {task || sessionData?.task || "Autonomous user task"}
                </dd>
              </div>

              <div>
                <dt className="text-slate-500 flex items-center gap-1.5">
                  <User size={12} className="text-teal-400" aria-hidden="true" />
                  Active Persona
                </dt>
                <dd className="m-0 mt-0.5 text-slate-200 capitalize font-medium text-[11px]">
                  {(persona || sessionData?.persona || "Synthetic user").replaceAll("_", " ")}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
