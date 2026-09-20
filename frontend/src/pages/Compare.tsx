import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock3,
  Footprints,
  Scale,
  ShieldAlert,
  XCircle,
  User,
  Minus,
} from "lucide-react";
import { api } from "../services/api";
import type { Session } from "../types";
import { Card, EmptyState, ProviderBadge, SectionHeader, Badge } from "../components/ui";

function formatDuration(ms?: number | null) {
  if (ms == null) return "—";
  return `${(ms / 1000).toFixed(1)}s`;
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

export default function Compare() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.sessions()
      .then(res => {
        setSessions(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const completedSessions = sessions.filter(
    s => s.status === "completed" && s.ux_score != null
  );

  const selectedSessions = completedSessions.filter(s =>
    selectedIds.includes(s.id)
  );
  const baseline = selectedSessions[0];

  const toggleSelection = (id: string) => {
    setSelectedIds(current => {
      if (current.includes(id)) {
        return current.filter(x => x !== id);
      }
      if (current.length < 3) {
        return [...current, id];
      }
      return current;
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="badge badge-accent">Decision Matrix</span>
          <span className="text-xs text-slate-500">·</span>
          <span className="text-xs text-slate-400 font-mono">Multi-Session Comparison</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-50 m-0">
          Compare recorded experiences.
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
          Select up to three completed investigations to evaluate UX scores, friction counts, and execution efficiency side by side.
          The first selected investigation serves as the comparative baseline.
        </p>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-slate-400 text-sm">
          Loading completed investigations...
        </Card>
      ) : completedSessions.length === 0 ? (
        <EmptyState
          icon={<Scale aria-hidden="true" />}
          title="No completed investigations available"
        >
          Run at least one investigation against your target website to compare user friction and UX metrics.
        </EmptyState>
      ) : (
        <>
          {/* Step 1: Select Investigations */}
          <section>
            <SectionHeader
              eyebrow="Step 1 · Selection"
              title="Available Completed Investigations"
              description="Click to select up to 3 investigations. Deltas are calculated relative to the first selection."
            />
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {completedSessions.map(s => {
                const isSelected = selectedIds.includes(s.id);
                const selectionIndex = selectedIds.indexOf(s.id);

                return (
                  <label
                    key={s.id}
                    className={`cursor-pointer rounded-xl border p-4 transition-all flex flex-col justify-between ${
                      isSelected
                        ? "border-teal-400 bg-teal-500/10 shadow-sm"
                        : "border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelection(s.id)}
                            className="rounded border-slate-700 text-teal-400 focus:ring-teal-400"
                          />
                          {isSelected && (
                            <span className="badge badge-accent text-[9px]">
                              {selectionIndex === 0 ? "Baseline" : `Comparison #${selectionIndex}`}
                            </span>
                          )}
                        </div>
                        <ProviderBadge provider={s.provider} />
                      </div>

                      <p className="m-0 text-sm font-semibold text-slate-100 line-clamp-2">
                        {s.task}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <span className="capitalize font-medium text-slate-300">
                        {s.persona.replaceAll("_", " ")}
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-base font-bold text-slate-100">{s.ux_score}</span>
                        <span className="text-[10px] text-slate-500">/100</span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 2: Comparison Matrix */}
          {selectedSessions.length > 0 && (
            <section className="mt-10">
              <SectionHeader
                eyebrow="Step 2 · Analysis"
                title="Comparative Decision Matrix"
                description="Evaluating relative changes in UX health, friction occurrences, and user effort across variants."
              />

              <div className="grid lg:grid-cols-3 gap-5">
                {selectedSessions.map((s, index) => {
                  const isBaseline = index === 0;
                  const scoreDelta = (s.ux_score ?? 0) - (baseline?.ux_score ?? 0);
                  const frictionDelta = (s.friction_count ?? 0) - (baseline?.friction_count ?? 0);
                  const actionsDelta = (s.actions_count ?? 0) - (baseline?.actions_count ?? 0);

                  return (
                    <Card
                      key={s.id}
                      className={`p-6 ${
                        isBaseline ? "border-teal-500/30 bg-slate-900/70" : "border-slate-800 bg-slate-900/40"
                      }`}
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <span className="badge badge-neutral text-[10px]">
                          {isBaseline ? "Baseline" : `Variant #${index}`}
                        </span>
                        <ProviderBadge provider={s.provider} />
                      </div>

                      <h3 className="text-base font-semibold text-slate-100 m-0 mt-3 line-clamp-2">
                        {s.task}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                        <User size={12} className="text-teal-400" aria-hidden="true" />
                        <span className="capitalize font-medium text-slate-300">
                          {s.persona.replaceAll("_", " ")} Persona
                        </span>
                      </p>

                      {/* Primary UX Score Display */}
                      <div className="my-6 p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 flex items-baseline justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block">
                            UX Score
                          </span>
                          <span className="text-4xl font-extrabold text-slate-50 tracking-tight">
                            {s.ux_score}
                          </span>
                          <span className="text-xs text-slate-500 ml-1">/ 100</span>
                        </div>

                        {!isBaseline && (
                          <div
                            className={`flex items-center gap-1 text-sm font-bold ${
                              scoreDelta > 0
                                ? "text-emerald-400"
                                : scoreDelta < 0
                                ? "text-rose-400"
                                : "text-slate-400"
                            }`}
                          >
                            {scoreDelta > 0 ? (
                              <ArrowUp size={16} aria-hidden="true" />
                            ) : scoreDelta < 0 ? (
                              <ArrowDown size={16} aria-hidden="true" />
                            ) : (
                              <Minus size={14} aria-hidden="true" />
                            )}
                            <span>{Math.abs(scoreDelta).toFixed(1)} delta</span>
                          </div>
                        )}
                      </div>

                      {/* Comparative Metrics Grid */}
                      <dl className="space-y-3 text-xs m-0">
                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/30 border border-slate-800/60">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <CheckCircle2 size={13} className="text-teal-400" aria-hidden="true" />
                            Completion
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200">
                            {s.completed ? (
                              <span className="text-emerald-400 flex items-center gap-1">
                                Completed
                              </span>
                            ) : (
                              <span className="text-rose-400 flex items-center gap-1">
                                Not Completed
                              </span>
                            )}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/30 border border-slate-800/60">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <ShieldAlert size={13} className="text-amber-400" aria-hidden="true" />
                            Friction Signals
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200 flex items-center gap-2">
                            <span>{s.friction_count ?? 0}</span>
                            {!isBaseline && frictionDelta !== 0 && (
                              <span
                                className={`text-[11px] font-normal ${
                                  frictionDelta < 0 ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                ({frictionDelta > 0 ? `+${frictionDelta}` : frictionDelta})
                              </span>
                            )}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/30 border border-slate-800/60">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <Footprints size={13} className="text-teal-400" aria-hidden="true" />
                            Action Count
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200 flex items-center gap-2">
                            <span>{s.actions_count ?? 0}</span>
                            {!isBaseline && actionsDelta !== 0 && (
                              <span
                                className={`text-[11px] font-normal ${
                                  actionsDelta < 0 ? "text-emerald-400" : "text-amber-400"
                                }`}
                              >
                                ({actionsDelta > 0 ? `+${actionsDelta}` : actionsDelta})
                              </span>
                            )}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/30 border border-slate-800/60">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <Clock3 size={13} className="text-slate-400" aria-hidden="true" />
                            Duration
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200">
                            {formatDuration(s.duration_ms)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-500 flex justify-between">
                        <span>Recorded: {formatDate(s.started_at)}</span>
                        <span className="font-mono">{s.id}</span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
