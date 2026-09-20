import { useEffect, useState } from "react";
import { Activity, Check, CircleDot, Clock3, Footprints, Globe, Layers, User } from "lucide-react";
import { api } from "../services/api";
import type { Session } from "../types";
import { Card, StatusIndicator, Badge } from "./ui";

export const STEPS = [
  "Initializing browser & sandbox",
  "Loading target website",
  "Observing interactive DOM elements",
  "Executing synthetic user actions",
  "Recording interaction telemetry & dialogs",
  "Detecting friction patterns",
  "Generating evidence-backed autopsy",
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

  useEffect(() => {
    let isCancelled = false;

    const pollSession = async () => {
      try {
        const s = await api.session(sessionId);
        if (isCancelled) return;
        setSessionData(s);

        if (s.progress && typeof s.progress.idx === "number") {
          setStepIdx(Math.min(s.progress.idx, STEPS.length - 1));
        }

        if (s.status === "completed") {
          onDone(s);
        } else if (s.status === "failed") {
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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <StatusIndicator status="running" />
          <p className="eyebrow m-0">Active Investigation</p>
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-50 m-0">
          Recording User Interactions in Real Browser
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Playwright is driving a real headless Chromium instance. Actions are strictly constrained to observed DOM elements.
        </p>
      </div>

      <div className="grid md:grid-cols-[1.4fr_1fr] gap-6">
        {/* Step Progress Card */}
        <Card className="p-6">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-700/60">
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-teal-300 block">
                Current Phase
              </span>
              <p className="text-base font-semibold text-slate-100 m-0 mt-0.5">
                {currentStepText}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                <Clock3 size={13} aria-hidden="true" />
                {elapsed}s elapsed
              </span>
              <Badge tone="accent" className="mt-1 text-[10px]">
                Live Session
              </Badge>
            </div>
          </div>

          <ol className="space-y-1.5" aria-live="polite">
            {STEPS.map((label, i) => {
              const isPast = i < stepIdx;
              const isCurrent = i === stepIdx;

              return (
                <li
                  key={label}
                  className={`flex items-center gap-3 p-2.5 rounded-lg text-sm transition-colors ${
                    isCurrent
                      ? "bg-teal-500/10 text-teal-200 border border-teal-500/25 font-medium"
                      : isPast
                      ? "text-slate-300"
                      : "text-slate-600"
                  }`}
                >
                  <span className="w-5 h-5 rounded-full grid place-items-center shrink-0">
                    {isPast ? (
                      <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    ) : isCurrent ? (
                      <Activity className="w-4 h-4 text-teal-300 animate-pulse" aria-hidden="true" />
                    ) : (
                      <CircleDot className="w-4 h-4 text-slate-700" aria-hidden="true" />
                    )}
                  </span>
                  <span className="truncate">{label}</span>
                </li>
              );
            })}
          </ol>

          <p className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 text-center">
            No estimated completion percentage is fabricated — timing depends on target site responsiveness.
          </p>
        </Card>

        {/* Live Context & Telemetry */}
        <div className="space-y-4">
          <Card className="p-5">
            <p className="eyebrow">Session Context</p>
            <dl className="space-y-3.5 text-sm m-0">
              <div>
                <dt className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Globe size={13} className="text-teal-400" aria-hidden="true" />
                  Target URL
                </dt>
                <dd className="m-0 mt-1 font-mono text-xs text-slate-200 break-all bg-slate-950/40 p-2 rounded border border-slate-800">
                  {target || sessionData?.url || "Target URL"}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Layers size={13} className="text-teal-400" aria-hidden="true" />
                  Assigned Task
                </dt>
                <dd className="m-0 mt-1 text-xs text-slate-300 leading-relaxed">
                  {task || sessionData?.task || "Autonomous user task"}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500 flex items-center gap-1.5">
                  <User size={13} className="text-teal-400" aria-hidden="true" />
                  Synthetic Persona
                </dt>
                <dd className="m-0 mt-1 text-xs text-slate-200 capitalize font-medium">
                  {(persona || sessionData?.persona || "Synthetic user").replaceAll("_", " ")}
                </dd>
              </div>
            </dl>
          </Card>

          {/* Telemetry counters if session has started producing actions */}
          <Card className="p-5 bg-slate-900/40 border-slate-800">
            <p className="eyebrow">Real-Time Telemetry</p>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Footprints size={12} className="text-teal-400" aria-hidden="true" />
                  Actions
                </span>
                <span className="text-xl font-bold text-slate-100 block mt-1">
                  {sessionData?.actions_count ?? 0}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Globe size={12} className="text-teal-400" aria-hidden="true" />
                  Pages
                </span>
                <span className="text-xl font-bold text-slate-100 block mt-1">
                  {sessionData?.pages_visited ?? 1}
                </span>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              Session ID: <span className="font-mono text-slate-400">{sessionId}</span>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
