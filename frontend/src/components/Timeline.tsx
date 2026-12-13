import { useState, useEffect } from "react";
import {
  ChevronDown,
  ImageOff,
  MessageSquare,
  MousePointer2,
  Navigation,
  ScrollText,
  Timer,
  TriangleAlert,
  Eye,
  CheckCircle2,
  XCircle,
  Camera,
  Maximize2,
  X,
  Cpu,
  Activity,
  Layers,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { EventItem, FrictionPoint } from "../types";
import { screenshotUrl } from "../services/api";
import { Card, SeverityBadge } from "./ui";

const eventIcons: Record<string, typeof MousePointer2> = {
  CLICK: MousePointer2,
  TYPE: ScrollText,
  SCROLL: ScrollText,
  NAVIGATION: Navigation,
  BACKTRACK: Navigation,
  DIALOG: MessageSquare,
  PAGE_VIEW: Eye,
  ERROR: TriangleAlert,
  TASK_FAILURE: XCircle,
  ABANDONMENT: XCircle,
};

function formatEventLabel(e: EventItem) {
  if (e.event_type === "DIALOG") {
    return `Browser Dialog: "${e.element_text || ""}"`;
  }
  if (e.element_text) {
    return `"${e.element_text}"`;
  }
  if (e.element_id) {
    return `Element: #${e.element_id}`;
  }
  if (e.action) {
    return `Action: ${e.action}`;
  }
  return e.event_type.replaceAll("_", " ");
}

interface TimelineProps {
  events: EventItem[];
  frictionPoints?: FrictionPoint[];
}

export default function Timeline({ events, frictionPoints = [] }: TimelineProps) {
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());
  const [brokenImages, setBrokenImages] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<"ALL" | "ACTIONS" | "DIALOGS" | "FRICTION" | "SCREENSHOTS">("ALL");
  const [previewEventId, setPreviewEventId] = useState<number | null>(null);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const toggleOpen = (id: number) => {
    setOpenIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const findRelatedFriction = (e: EventItem) => {
    return frictionPoints.find(
      p =>
        p.affected_action &&
        (p.affected_action === e.element_text ||
          p.affected_action === e.element_id ||
          p.affected_action === e.action)
    );
  };

  const filteredEvents = events.filter(e => {
    if (filter === "DIALOGS") return e.event_type === "DIALOG";
    if (filter === "FRICTION") return Boolean(findRelatedFriction(e)) || e.event_type === "ERROR" || e.success === 0;
    if (filter === "ACTIONS") return ["CLICK", "TYPE", "SCROLL", "NAVIGATION", "BACKTRACK"].includes(e.event_type);
    if (filter === "SCREENSHOTS") return Boolean(e.screenshot_path);
    return true;
  });

  const screenshotEvents = events.filter(e => e.screenshot_path && !brokenImages.has(e.id));
  const allExpanded = filteredEvents.length > 0 && filteredEvents.every(e => openIds.has(e.id));

  const previewIndex = previewEventId != null ? screenshotEvents.findIndex(e => e.id === previewEventId) : -1;
  const previewEvent = previewIndex >= 0 ? screenshotEvents[previewIndex] : null;
  const previewFile = previewEvent?.screenshot_path ? previewEvent.screenshot_path.split(/[/\\]/).pop() : null;

  // Keyboard accessibility: Lightbox Escape + Left/Right frame navigation
  useEffect(() => {
    if (!previewEvent) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewEventId(null);
      } else if (e.key === "ArrowRight" && previewIndex < screenshotEvents.length - 1) {
        setPreviewEventId(screenshotEvents[previewIndex + 1].id);
      } else if (e.key === "ArrowLeft" && previewIndex > 0) {
        setPreviewEventId(screenshotEvents[previewIndex - 1].id);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewEvent, previewIndex, screenshotEvents]);

  // Step-by-step Journey Replay playback
  useEffect(() => {
    if (!isPlaying || events.length === 0) return;
    const timer = setInterval(() => {
      setReplayIndex(prev => {
        const next = prev == null ? 0 : prev + 1;
        if (next >= events.length) {
          setIsPlaying(false);
          return events.length - 1;
        }
        const ev = events[next];
        if (ev) {
          setOpenIds(new Set([ev.id]));
        }
        return next;
      });
    }, 1100);
    return () => clearInterval(timer);
  }, [isPlaying, events]);

  const jumpReplay = (idx: number) => {
    if (events.length === 0) return;
    const clamped = Math.max(0, Math.min(events.length - 1, idx));
    setReplayIndex(clamped);
    setFilter("ALL");
    const ev = events[clamped];
    if (ev) {
      setOpenIds(new Set([ev.id]));
    }
  };

  const activeReplayEvent = replayIndex != null ? events[replayIndex] : null;

  const toggleExpandAll = () => {
    if (allExpanded) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(filteredEvents.map(e => e.id)));
    }
  };

  return (
    <div className="space-y-4">
      {/* Interactive Journey Replay Scrubber + Visual Filmstrip */}
      {events.length > 0 && (
        <div className="p-4 rounded-xl bg-slate-950/65 border border-slate-800/90 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    setIsPlaying(false);
                  } else {
                    setFilter("ALL");
                    if (replayIndex == null || replayIndex >= events.length - 1) {
                      jumpReplay(0);
                    }
                    setIsPlaying(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-400/15 border border-teal-400/40 text-teal-200 hover:bg-teal-400/25 text-xs font-mono font-semibold transition-colors"
              >
                {isPlaying ? (
                  <>
                    <Pause size={12} aria-hidden="true" />
                    Pause Replay
                  </>
                ) : (
                  <>
                    <Play size={12} fill="currentColor" aria-hidden="true" />
                    Play Journey
                  </>
                )}
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    jumpReplay((replayIndex ?? 0) - 1);
                  }}
                  disabled={replayIndex != null && replayIndex <= 0}
                  aria-label="Previous step"
                  className="p-1.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-teal-300 disabled:opacity-40"
                >
                  <SkipBack size={12} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    jumpReplay((replayIndex ?? -1) + 1);
                  }}
                  disabled={replayIndex != null && replayIndex >= events.length - 1}
                  aria-label="Next step"
                  className="p-1.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-teal-300 disabled:opacity-40"
                >
                  <SkipForward size={12} aria-hidden="true" />
                </button>
              </div>

              <span className="text-[11px] font-mono text-slate-400">
                {replayIndex != null
                  ? `Step ${replayIndex + 1} / ${events.length} · ${activeReplayEvent?.event_type}`
                  : `${events.length} recorded steps`}
              </span>
            </div>

            {screenshotEvents.length > 0 && (
              <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5">
                <Camera size={12} className="text-teal-400" aria-hidden="true" />
                {screenshotEvents.length} screenshots · click any frame
              </span>
            )}
          </div>

          {events.length > 1 && (
            <input
              type="range"
              min={0}
              max={events.length - 1}
              value={replayIndex ?? 0}
              onChange={e => {
                setIsPlaying(false);
                jumpReplay(Number(e.target.value));
              }}
              aria-label="Scrub investigation timeline step"
              className="w-full accent-teal-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />
          )}

          {/* Synchronized DVR Replay Theater */}
          {activeReplayEvent && (() => {
            const stageCapture =
              activeReplayEvent.screenshot_path
                ? activeReplayEvent
                : events
                    .slice(0, (replayIndex ?? 0) + 1)
                    .reverse()
                    .find(ev => Boolean(ev.screenshot_path));
            const stageFile = stageCapture?.screenshot_path?.split(/[/\\]/).pop();
            return (
              <div className="grid md:grid-cols-[1.15fr_1fr] gap-3.5 p-3 rounded-xl bg-slate-950/85 border border-teal-500/25 min-w-0">
                <div className="min-w-0 relative rounded-lg overflow-hidden bg-black/80 border border-slate-800/90 aspect-[16/9] flex items-center justify-center">
                  {stageFile && stageCapture && !brokenImages.has(stageCapture.id) ? (
                    <button
                      type="button"
                      onClick={() => setPreviewEventId(stageCapture.id)}
                      className="w-full h-full relative group cursor-pointer"
                      aria-label={`Inspect replay capture at +${(stageCapture.ts_ms / 1000).toFixed(1)} seconds`}
                    >
                      <img
                        src={screenshotUrl(stageFile)}
                        alt={`Replay frame ${activeReplayEvent.event_type}`}
                        onError={() => setBrokenImages(prev => new Set(prev).add(stageCapture.id))}
                        className="w-full h-full object-cover object-top"
                      />
                      <span className="absolute bottom-2 right-2 px-2 py-1 rounded bg-slate-950/90 border border-teal-400/40 text-[10px] font-mono text-teal-200 flex items-center gap-1 opacity-90 group-hover:opacity-100">
                        <Maximize2 size={10} aria-hidden="true" />
                        Inspect Frame
                      </span>
                    </button>
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-slate-600 text-xs font-mono">
                      <Camera size={18} aria-hidden="true" />
                      <span>DOM Event Telemetry Only</span>
                    </div>
                  )}
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700/80 text-[10px] font-mono text-teal-300">
                    +{(activeReplayEvent.ts_ms / 1000).toFixed(2)}s
                  </span>
                </div>

                <div className="min-w-0 flex flex-col justify-between gap-2 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-teal-400/15 border border-teal-400/35 font-mono text-[11px] font-semibold text-teal-200">
                        {activeReplayEvent.event_type.replaceAll("_", " ")}
                      </span>
                      {activeReplayEvent.confidence != null && (
                        <span className="font-mono text-[11px] text-slate-400">
                          {Math.round(activeReplayEvent.confidence * 100)}% conf
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-400 truncate m-0">
                      {activeReplayEvent.url}
                    </p>
                    {(activeReplayEvent.element_text || activeReplayEvent.element_id) && (
                      <div className="text-[11px] font-mono text-sky-300 bg-slate-900/90 px-2 py-1 rounded border border-slate-800 truncate">
                        Target: {activeReplayEvent.element_text || activeReplayEvent.element_id}
                      </div>
                    )}
                    {activeReplayEvent.reason && (
                      <p className="m-0 text-slate-200 leading-relaxed text-xs italic">
                        “{activeReplayEvent.reason}”
                      </p>
                    )}
                    {activeReplayEvent.error && (
                      <p className="m-0 text-rose-300 text-[11px] font-mono">
                        {activeReplayEvent.error}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-400">
                    {activeReplayEvent.observe_ms != null && (
                      <span>Observe {activeReplayEvent.observe_ms}ms</span>
                    )}
                    {activeReplayEvent.decide_ms != null && (
                      <span>Decide {activeReplayEvent.decide_ms}ms</span>
                    )}
                    {activeReplayEvent.duration_ms != null && (
                      <span>Step {activeReplayEvent.duration_ms}ms</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {screenshotEvents.length > 0 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1.5 filmstrip-scroll">
              {screenshotEvents.map((e, idx) => {
                const file = e.screenshot_path!.split(/[/\\]/).pop()!;
                const isSelected = openIds.has(e.id) || activeReplayEvent?.id === e.id;
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      const evIdx = events.findIndex(x => x.id === e.id);
                      if (evIdx >= 0) setReplayIndex(evIdx);
                      setFilter("ALL");
                      setOpenIds(prev => new Set(prev).add(e.id));
                      setPreviewEventId(e.id);
                    }}
                    className={`group shrink-0 w-36 rounded-lg overflow-hidden border text-left transition-all duration-150 bg-slate-900/70 ${
                      isSelected
                        ? "border-teal-400 ring-1 ring-teal-400/40 shadow-[0_0_12px_rgba(45,212,191,0.2)]"
                        : "border-slate-800 hover:border-teal-500/50"
                    }`}
                  >
                    <div className="h-20 bg-black/70 overflow-hidden relative">
                      <img
                        src={screenshotUrl(file)}
                        alt={`Step ${idx + 1} capture`}
                        onError={() => setBrokenImages(prev => new Set(prev).add(e.id))}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                      />
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/85 border border-slate-700/80 text-[9px] font-mono text-slate-200">
                        +{(e.ts_ms / 1000).toFixed(1)}s
                      </span>
                    </div>
                    <div className="px-2 py-1.5 flex items-center justify-between gap-1 text-[10px] font-mono">
                      <span className="text-teal-300 font-semibold truncate">{e.event_type.replaceAll("_", " ")}</span>
                      <Maximize2 size={10} className="text-slate-500 group-hover:text-teal-300 shrink-0" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Event Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold text-slate-500 mr-1 select-none font-mono">
            Replay Filter:
          </span>
          {(
            [
              ["ALL", `All Events (${events.length})`],
              ["ACTIONS", "Actions Only"],
              ["DIALOGS", `Dialogs (${events.filter(e => e.event_type === "DIALOG").length})`],
              ["FRICTION", "Friction & Errors"],
              ["SCREENSHOTS", `Screenshots (${events.filter(e => e.screenshot_path).length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`text-xs px-2.5 py-1 rounded-md font-medium font-mono filter-pill transition-all duration-150 ${
                filter === key
                  ? "bg-teal-400/20 text-teal-300 border border-teal-400/40 shadow-sm"
                  : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filteredEvents.length > 0 && (
          <button
            type="button"
            onClick={toggleExpandAll}
            className="text-xs font-mono text-teal-400 hover:text-teal-300 underline"
          >
            {allExpanded ? "Collapse all" : "Expand all steps"}
          </button>
        )}
      </div>

      {/* Forensic Timeline Track */}
      <div className="timeline-track space-y-3 pl-2 sm:pl-3">
        {filteredEvents.map((e, idx) => {
          const Icon = eventIcons[e.event_type] || Timer;
          const friction = findRelatedFriction(e);
          const isExpanded = openIds.has(e.id);
          const isDialog = e.event_type === "DIALOG";
          const isError = e.event_type === "ERROR" || e.success === 0;

          // Normalize screenshot path for Windows or Unix separators
          const screenshotFileName = e.screenshot_path
            ? e.screenshot_path.split(/[/\\]/).pop()
            : null;

          const itemDelay = Math.min(idx * 45, 450);

          return (
            <div
              key={e.id}
              className="relative pl-7 sm:pl-8 timeline-item-enter"
              style={{ animationDelay: `${itemDelay + 30}ms` }}
            >
              {/* Connected Track Node Dot */}
              <div
                className={`absolute left-0 top-3.5 w-4 h-4 rounded-full border-2 grid place-items-center -translate-x-[7px] sm:-translate-x-[8px] z-10 transition-transform hover:scale-125 timeline-dot-enter ${
                  isError
                    ? "bg-slate-950 border-rose-400 text-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.4)]"
                    : isDialog
                    ? "bg-slate-950 border-purple-400 text-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.4)]"
                    : friction
                    ? "bg-slate-950 border-amber-400 text-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.4)]"
                    : "bg-slate-950 border-teal-400 text-teal-300 shadow-[0_0_8px_rgba(45,212,191,0.3)]"
                }`}
                style={{ animationDelay: `${itemDelay}ms` }}
                aria-hidden="true"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
              </div>

              <Card
                className={`overflow-hidden transition-colors border backdrop-blur-md ${
                  friction
                    ? "border-amber-500/35 bg-amber-950/15"
                    : isDialog
                    ? "border-purple-500/35 bg-purple-950/20 shadow-[0_4px_16px_rgba(168,85,247,0.1)]"
                    : isError
                    ? "border-rose-500/35 bg-rose-950/15"
                    : "border-slate-800/80 bg-slate-900/60"
                }`}
              >
                <button
                  type="button"
                  className="w-full flex text-left gap-3 p-3 sm:p-4 items-center hover:bg-slate-800/25 transition-colors"
                  onClick={() => toggleOpen(e.id)}
                  aria-expanded={isExpanded}
                  aria-controls={`event-detail-${e.id}`}
                >
                  {/* Event Type Icon */}
                  <span
                    className={`w-7 h-7 rounded-md grid place-items-center shrink-0 border ${
                      isError
                        ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                        : isDialog
                        ? "bg-purple-500/15 text-purple-300 border-purple-500/30"
                        : friction
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        : "bg-teal-500/15 text-teal-300 border-teal-500/30"
                    }`}
                  >
                    <Icon size={14} aria-hidden="true" />
                  </span>

                  {/* Event Description & Target */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 font-bold">
                        {(e.ts_ms / 1000).toFixed(1)}s
                      </span>
                      <span className="font-semibold text-xs sm:text-sm text-slate-100 font-mono">
                        {e.event_type.replaceAll("_", " ")}
                      </span>
                      {isDialog && (
                        <span className="badge badge-purple text-[9px] font-mono">
                          native dialog
                        </span>
                      )}
                      {friction && <SeverityBadge severity={friction.severity} />}
                      {screenshotFileName && !brokenImages.has(e.id) && (
                        <span className="text-[10px] text-teal-400 flex items-center gap-0.5 font-mono">
                          <Camera size={11} aria-hidden="true" />
                          evidence
                        </span>
                      )}
                      {e.success === 1 && !isError && (
                        <CheckCircle2 size={13} className="text-emerald-400 ml-auto" aria-hidden="true" />
                      )}
                    </div>
                    <p className="m-0 mt-0.5 truncate text-xs text-slate-300 font-medium">
                      {formatEventLabel(e)}
                    </p>
                  </div>

                  {/* Latency Chips */}
                  <div className="hidden sm:flex flex-col items-end gap-0.5 shrink-0 text-right font-mono text-[10px] text-slate-400">
                    {e.decide_ms != null && (
                      <span className="text-slate-300">
                        decide: <strong className="text-teal-300">{e.decide_ms}ms</strong>
                      </span>
                    )}
                    {e.confidence != null && (
                      <span className="text-slate-500">
                        conf: {(e.confidence * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>

                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${
                      isExpanded ? "rotate-180 text-teal-300" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {/* Expanded Forensic Detail Drawer */}
                {isExpanded && (
                  <div
                    id={`event-detail-${e.id}`}
                    className="border-t border-slate-800 p-4 grid lg:grid-cols-[1fr_auto] gap-5 bg-slate-950/60"
                  >
                    <div className="space-y-3 text-xs text-slate-300">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-2 border-b border-slate-800 font-mono">
                        <div>
                          <span className="text-slate-500 uppercase text-[10px] block">Session Time</span>
                          <span className="text-slate-200">{(e.ts_ms / 1000).toFixed(2)}s</span>
                        </div>
                        {e.observe_ms != null && (
                          <div>
                            <span className="text-slate-500 uppercase text-[10px] block">Observer Latency</span>
                            <span className="text-slate-200">{e.observe_ms}ms</span>
                          </div>
                        )}
                        {e.decide_ms != null && (
                          <div>
                            <span className="text-slate-500 uppercase text-[10px] block">Decision Latency</span>
                            <span className="text-teal-300">{e.decide_ms}ms</span>
                          </div>
                        )}
                      </div>

                      {e.url && (
                        <div className="space-y-0.5">
                          <span className="text-slate-500 uppercase tracking-wider text-[10px] font-mono block">
                            Active Page URL
                          </span>
                          <p className="m-0 font-mono text-slate-300 break-all text-[11px] bg-slate-900/50 p-2 rounded border border-slate-800">
                            {e.url}
                          </p>
                        </div>
                      )}

                      {e.reason && (
                        <div className="space-y-0.5">
                          <span className="text-slate-500 uppercase tracking-wider text-[10px] font-mono block">
                            Synthetic Persona Reasoning
                          </span>
                          <p className="m-0 text-slate-200 italic bg-slate-900/50 p-2.5 rounded border border-slate-800 leading-relaxed">
                            "{e.reason}"
                          </p>
                        </div>
                      )}

                      {e.confidence != null && (
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <span className="text-slate-500">Decision Confidence:</span>
                          <span className="font-bold text-teal-300">
                            {(e.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}

                      {e.error && (
                        <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 font-mono text-[11px]">
                          <strong className="block text-[10px] uppercase tracking-wider mb-1">Execution Failure</strong>
                          <span>{e.error}</span>
                        </div>
                      )}

                      {friction && (
                        <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800 text-amber-200">
                          <strong className="block text-[10px] uppercase tracking-wider mb-1 font-mono">
                            Associated Friction Finding
                          </strong>
                          <span>{friction.title}</span>
                          {friction.recommendation && (
                            <p className="m-0 mt-1 text-[11px] text-amber-300/80">
                              Fix: {friction.recommendation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Screenshot Evidence Thumbnail */}
                    <div className="lg:w-80">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1.5 font-mono">
                        Visual DOM Evidence
                      </span>
                      {screenshotFileName && !brokenImages.has(e.id) ? (
                        <button
                          type="button"
                          onClick={() => setPreviewEventId(e.id)}
                          aria-label={`View full-size screenshot for ${e.event_type} at ${(e.ts_ms / 1000).toFixed(1)}s`}
                          className="relative group block w-full text-left rounded-lg overflow-hidden border border-slate-700/80 bg-slate-950 shadow-md evidence-thumb-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
                        >
                          <img
                            src={screenshotUrl(screenshotFileName)}
                            alt={`Browser view at ${(e.ts_ms / 1000).toFixed(1)}s`}
                            onError={() => setBrokenImages(prev => new Set(prev).add(e.id))}
                            className="w-full max-h-56 object-contain bg-black/60"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-slate-950/40 evidence-affordance flex items-center justify-center">
                            <span className="px-3 py-1.5 rounded-lg bg-slate-900/90 border border-teal-400/40 text-teal-300 text-xs font-semibold font-mono flex items-center gap-1.5 shadow-lg">
                              <Camera size={13} aria-hidden="true" />
                              VIEW EVIDENCE
                            </span>
                          </div>
                        </button>
                      ) : (
                        <div className="p-4 rounded-lg border border-slate-800 bg-slate-900/40 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-1.5 min-h-[110px]">
                          <ImageOff size={18} aria-hidden="true" />
                          <span>Screenshot unavailable for this event</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            </div>
          );
        })}
      </div>

      {/* Screenshot Lightbox Modal with Prev/Next Navigation */}
      {previewEvent && previewFile && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 lightbox-backdrop"
          onClick={() => setPreviewEventId(null)}
        >
          <div
            className="max-w-4xl w-full bg-slate-900/95 border border-slate-700/90 rounded-xl overflow-hidden shadow-2xl p-4 space-y-3 lightbox-dialog glass-panel"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300 font-mono pb-2 border-b border-slate-800">
              <span className="font-semibold text-slate-100 flex items-center gap-2 truncate">
                <Camera size={14} className="text-teal-400 shrink-0" aria-hidden="true" />
                <span>
                  Frame {previewIndex + 1}/{screenshotEvents.length} · +{(previewEvent.ts_ms / 1000).toFixed(1)}s · {previewEvent.event_type}
                </span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => previewIndex > 0 && setPreviewEventId(screenshotEvents[previewIndex - 1].id)}
                  disabled={previewIndex <= 0}
                  aria-label="Previous screenshot frame"
                  className="p-1.5 rounded bg-slate-800/80 text-slate-300 hover:text-teal-300 disabled:opacity-35"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    previewIndex < screenshotEvents.length - 1 &&
                    setPreviewEventId(screenshotEvents[previewIndex + 1].id)
                  }
                  disabled={previewIndex >= screenshotEvents.length - 1}
                  aria-label="Next screenshot frame"
                  className="p-1.5 rounded bg-slate-800/80 text-slate-300 hover:text-teal-300 disabled:opacity-35"
                >
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewEventId(null)}
                  className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label="Close image preview"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="max-h-[72vh] overflow-auto rounded bg-black/60 flex items-center justify-center p-1">
              <img
                src={screenshotUrl(previewFile)}
                alt={`Browser capture at ${(previewEvent.ts_ms / 1000).toFixed(1)}s: ${previewEvent.event_type}`}
                className="max-w-full max-h-[68vh] object-contain rounded"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono pt-1">
              <span className="truncate max-w-lg text-slate-300">
                {previewEvent.reason ? `"${previewEvent.reason}"` : formatEventLabel(previewEvent)}
              </span>
              <span className="text-slate-500">←/→ Navigate · ESC Close</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
