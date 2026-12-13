import { useState } from "react";
import { ChevronDown, Lightbulb, Link2, AlertTriangle, ShieldAlert } from "lucide-react";
import type { FrictionPoint } from "../types";
import { Card, EmptyState, SeverityBadge } from "./ui";

interface FrictionListProps {
  points: FrictionPoint[];
}

export default function FrictionList({ points }: FrictionListProps) {
  const [openId, setOpenId] = useState<number | null>(null);

  if (!points.length) {
    return (
      <EmptyState
        icon={<AlertTriangle aria-hidden="true" />}
        title="No friction signals detected"
      >
        This recorded session completed without meeting any automated friction pattern (no loops, no low-confidence clicks, and no dead ends).
      </EmptyState>
    );
  }

  const toggleWhy = (id: number) => {
    setOpenId(prev => (prev === id ? null : id));
  };

  return (
    <div className="space-y-4">
      {points.map((p, index) => {
        const isOpen = openId === p.id;
        const whyPanelId = `friction-why-${p.id}`;
        const isHighSeverity = p.severity === "CRITICAL" || p.severity === "HIGH";
        const isFixFirst = index === 0;
        const delayMs = index * 70;

        return (
          <Card
            key={p.id}
            style={{ animationDelay: `${delayMs}ms` }}
            className={`p-5 transition-all duration-150 border backdrop-blur-md forensic-entry ${
              isFixFirst ? "fix-first-panel " : ""
            }${
              isHighSeverity ? "border-rose-500/35 bg-rose-950/15" : "border-slate-800/80 bg-slate-900/50"
            }`}
          >
            <div className="flex gap-3.5 items-start">
              <span className="text-xs font-mono text-slate-500 pt-1 select-none font-bold">
                #{String(index + 1).padStart(2, "0")}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <SeverityBadge severity={p.severity} />
                  <h3 className="m-0 text-base font-semibold text-slate-100">{p.title}</h3>
                  {p.signal && (
                    <span className="text-xs font-mono text-slate-500 ml-auto">
                      signal: {p.signal}
                    </span>
                  )}
                </div>

                {p.evidence && (
                  <div className="mt-3 text-sm leading-6 text-slate-300">
                    <p className="m-0 text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">
                      Recorded Evidence
                    </p>
                    <p className="m-0 mt-1 text-slate-300 bg-slate-950/50 p-2.5 rounded-lg border border-slate-800 text-xs leading-relaxed font-mono">
                      {p.evidence}
                    </p>
                  </div>
                )}

                {p.affected_action && (
                  <p className="mt-2.5 text-xs text-slate-400 flex items-center gap-1.5 font-mono">
                    <Link2 size={13} className="text-teal-400 shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="text-slate-300">Affected Action:</strong> {p.affected_action}
                    </span>
                  </p>
                )}

                {p.recommendation && (
                  <div className="mt-3.5 rounded-lg bg-teal-950/20 border border-teal-500/20 p-3">
                    <p className="m-0 flex gap-2 text-sm text-teal-100">
                      <Lightbulb className="w-4 h-4 shrink-0 text-teal-300 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong className="text-teal-200">Recommendation:</strong> {p.recommendation}
                      </span>
                    </p>
                  </div>
                )}

                {p.why && (
                  <div className="mt-3.5 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      className="btn-ghost h-auto min-h-0 px-1 py-1 text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5"
                      onClick={() => toggleWhy(p.id)}
                      aria-expanded={isOpen}
                      aria-controls={whyPanelId}
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180 text-teal-300" : ""}`}
                        aria-hidden="true"
                      />
                      <span>{isOpen ? "Hide root cause autopsy" : "Why this likely happened (Root Cause)"}</span>
                    </button>

                    {isOpen && (
                      <div
                        id={whyPanelId}
                        className="mt-2 rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-xs space-y-2.5 text-slate-300 leading-relaxed"
                      >
                        {p.why.observed && (
                          <p className="m-0">
                            <strong className="text-slate-400 uppercase tracking-wider text-[10px] block font-mono">
                              Observed Behavior
                            </strong>
                            {p.why.observed}
                          </p>
                        )}
                        {p.why.possible_cause && (
                          <p className="m-0">
                            <strong className="text-slate-400 uppercase tracking-wider text-[10px] block font-mono">
                              Possible Cause
                            </strong>
                            {p.why.possible_cause}
                          </p>
                        )}
                        {p.why.likely_root_cause && (
                          <p className="m-0">
                            <strong className="text-teal-300 uppercase tracking-wider text-[10px] block font-mono">
                              Likely Root Cause
                            </strong>
                            {p.why.likely_root_cause}
                          </p>
                        )}
                        {p.why.confidence != null && (
                          <p className="m-0 pt-1 text-[11px] text-slate-500 border-t border-slate-800 font-mono">
                            Explanation confidence: {(p.why.confidence * 100).toFixed(0)}%
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
