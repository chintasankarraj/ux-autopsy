import { useState } from "react";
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
} from "lucide-react";
import type { EventItem, FrictionPoint } from "../types";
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
  const [openId, setOpenId] = useState<number | null>(null);
  const [brokenImages, setBrokenImages] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<"ALL" | "ACTIONS" | "DIALOGS" | "FRICTION">("ALL");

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
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Event Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 pb-2">
        <span className="text-xs uppercase tracking-wider font-semibold text-slate-500 mr-1 select-none">
          Filter:
        </span>
        {(
          [
            ["ALL", `All Events (${events.length})`],
            ["ACTIONS", "Actions Only"],
            ["DIALOGS", `Dialogs (${events.filter(e => e.event_type === "DIALOG").length})`],
            ["FRICTION", "Friction & Errors"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
              filter === key
                ? "bg-teal-400/15 text-teal-300 border border-teal-400/30"
                : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Events List */}
      <div className="space-y-2">
        {filteredEvents.map(e => {
          const Icon = eventIcons[e.event_type] || Timer;
          const friction = findRelatedFriction(e);
          const isExpanded = openId === e.id;
          const isDialog = e.event_type === "DIALOG";
          const isError = e.event_type === "ERROR" || e.success === 0;

          // Normalize screenshot path for Windows or Unix separators
          const screenshotFileName = e.screenshot_path
            ? e.screenshot_path.split(/[/\\]/).pop()
            : null;

          return (
            <Card
              key={e.id}
              className={`overflow-hidden transition-colors ${
                friction
                  ? "border-amber-500/30 bg-amber-950/10"
                  : isDialog
                  ? "border-purple-500/30 bg-purple-950/10"
                  : isError
                  ? "border-rose-500/30 bg-rose-950/10"
                  : "border-slate-800"
              }`}
            >
              <button
                type="button"
                className="w-full flex text-left gap-3.5 p-3.5 sm:p-4 items-center hover:bg-slate-800/25 transition-colors"
                onClick={() => setOpenId(isExpanded ? null : e.id)}
                aria-expanded={isExpanded}
                aria-controls={`event-detail-${e.id}`}
              >
                {/* Event Icon badge */}
                <span
                  className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${
                    isError
                      ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                      : isDialog
                      ? "bg-purple-500/15 text-purple-300 border border-purple-500/30"
                      : friction
                      ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                      : "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                  }`}
                >
                  <Icon size={15} aria-hidden="true" />
                </span>

                {/* Event Description */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-slate-100">
                      {e.event_type.replaceAll("_", " ")}
                    </span>
                    {isDialog && (
                      <span className="badge badge-purple text-[10px]">
                        native {e.action || "dialog"}
                      </span>
                    )}
                    {friction && <SeverityBadge severity={friction.severity} />}
                    {e.success === 1 && !isError && (
                      <CheckCircle2 size={13} className="text-emerald-400" aria-hidden="true" />
                    )}
                  </div>
                  <p className="m-0 mt-0.5 truncate text-xs text-slate-400">
                    {formatEventLabel(e)}
                  </p>
                </div>

                {/* Timing Badge */}
                <div className="text-right shrink-0">
                  <span className="text-xs font-mono text-slate-400 block">
                    {(e.ts_ms / 1000).toFixed(1)}s
                  </span>
                  {e.duration_ms != null && (
                    <span className="text-[10px] font-mono text-slate-500 block">
                      +{e.duration_ms}ms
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

              {/* Expanded Event Details */}
              {isExpanded && (
                <div
                  id={`event-detail-${e.id}`}
                  className="border-t border-slate-800/80 p-4 grid lg:grid-cols-[1fr_auto] gap-5 bg-slate-950/40"
                >
                  <div className="space-y-2.5 text-xs text-slate-300">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2 border-b border-slate-800/60">
                      <p className="m-0">
                        <strong className="text-slate-400 block uppercase text-[10px] tracking-wider">
                          Timestamp
                        </strong>
                        {(e.ts_ms / 1000).toFixed(2)}s from session start
                      </p>
                      {e.duration_ms != null && (
                        <p className="m-0">
                          <strong className="text-slate-400 block uppercase text-[10px] tracking-wider">
                            Action Execution Time
                          </strong>
                          {e.duration_ms} ms
                        </p>
                      )}
                    </div>

                    {e.url && (
                      <p className="m-0 break-all">
                        <strong className="text-slate-400 block uppercase text-[10px] tracking-wider">
                          Page URL
                        </strong>
                        <span className="font-mono text-slate-300">{e.url}</span>
                      </p>
                    )}

                    {e.reason && (
                      <p className="m-0">
                        <strong className="text-slate-400 block uppercase text-[10px] tracking-wider">
                          Agent Reasoning
                        </strong>
                        <span className="text-slate-200 italic">"{e.reason}"</span>
                      </p>
                    )}

                    {e.confidence != null && (
                      <p className="m-0">
                        <strong className="text-slate-400 block uppercase text-[10px] tracking-wider">
                          Decision Confidence
                        </strong>
                        <span className="font-semibold text-teal-300">
                          {(e.confidence * 100).toFixed(0)}%
                        </span>
                      </p>
                    )}

                    {/* Expose decide_ms and observe_ms without modifying backend contracts */}
                    {(e.observe_ms != null || e.decide_ms != null) && (
                      <div className="pt-1.5 border-t border-slate-800/60 flex flex-wrap gap-4 font-mono text-[11px] text-slate-400">
                        {e.observe_ms != null && (
                          <span>
                            Observer latency: <strong className="text-slate-200">{e.observe_ms}ms</strong>
                          </span>
                        )}
                        {e.decide_ms != null && (
                          <span>
                            Provider decide latency: <strong className="text-slate-200">{e.decide_ms}ms</strong>
                          </span>
                        )}
                      </div>
                    )}

                    {e.error && (
                      <div className="p-2.5 rounded bg-rose-950/40 border border-rose-800/50 text-rose-300">
                        <strong className="block text-[10px] uppercase tracking-wider">Error Details</strong>
                        <span className="font-mono">{e.error}</span>
                      </div>
                    )}

                    {friction && (
                      <div className="p-2.5 rounded bg-amber-950/40 border border-amber-800/50 text-amber-200">
                        <strong className="block text-[10px] uppercase tracking-wider">
                          Associated Friction Finding
                        </strong>
                        <span>{friction.title}</span>
                      </div>
                    )}
                  </div>

                  {/* Screenshot Evidence */}
                  <div className="lg:w-80">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
                      Screenshot Evidence
                    </span>
                    {screenshotFileName && !brokenImages.has(e.id) ? (
                      <div className="rounded-lg overflow-hidden border border-slate-700/80 bg-slate-900 shadow-md">
                        <img
                          src={`/api/screenshots/${screenshotFileName}`}
                          alt={`Browser view at ${e.ts_ms / 1000}s`}
                          onError={() => setBrokenImages(prev => new Set(prev).add(e.id))}
                          className="w-full max-h-56 object-contain bg-black/40"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <div className="p-4 rounded-lg border border-slate-800 bg-slate-900/40 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-1.5 min-h-[100px]">
                        <ImageOff size={18} aria-hidden="true" />
                        <span>Screenshot unavailable for this event</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
