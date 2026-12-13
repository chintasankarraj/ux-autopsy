import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
  ExternalLink,
  Trophy,
  BarChart3,
  Radar as RadarIcon,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from "recharts";
import { api } from "../services/api";
import type { ScoreBreakdown, Session } from "../types";
import { Card, EmptyState, ProviderBadge, SectionHeader, Badge, MiniScoreRing } from "../components/ui";

function parseBreakdown(raw: ScoreBreakdown | string | null | undefined): ScoreBreakdown | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as ScoreBreakdown;
    } catch {
      return null;
    }
  }
  return raw;
}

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
  const [showAllOptions, setShowAllOptions] = useState(false);
  const [chartMode, setChartMode] = useState<"bar" | "radar">("bar");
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
  const visibleCompleted = showAllOptions ? completedSessions : completedSessions.slice(0, 9);

  const selectedSessions = selectedIds
    .map(id => completedSessions.find(s => s.id === id))
    .filter((s): s is Session => Boolean(s));
  const baseline = selectedSessions[0];
  const topScore =
    selectedSessions.length >= 2
      ? Math.max(...selectedSessions.map(s => s.ux_score ?? -1))
      : null;

  const promoteToBaseline = (id: string) => {
    setSelectedIds(curr => [id, ...curr.filter(x => x !== id)]);
  };

  const isReducedMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const dimensionData = (() => {
    if (selectedSessions.length === 0) return [];
    const parsed = selectedSessions.map(s => parseBreakdown(s.score_breakdown as ScoreBreakdown | string | null));
    if (!parsed.some(Boolean)) return [];
    const dims: Array<{ key: keyof ScoreBreakdown; label: string }> = [
      { key: "completed", label: "Completion" },
      { key: "efficiency", label: "Efficiency" },
      { key: "navigation", label: "Navigation" },
      { key: "recovery", label: "Recovery" },
      { key: "friction", label: "Friction" },
    ];
    return dims.map(d => {
      const row: Record<string, string | number> = { dimension: d.label };
      selectedSessions.forEach((s, idx) => {
        const bd = parsed[idx];
        row[idx === 0 ? "Baseline" : `Variant #${idx}`] = bd ? bd[d.key] : 0;
        row[`_id_${idx}`] = s.id;
      });
      return row;
    });
  })();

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
          <span className="text-slate-600">·</span>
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
        <Card className="p-8 text-center text-slate-400 text-sm border-slate-800">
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
          <section className="forensic-entry delay-80">
            <SectionHeader
              eyebrow="Step 1 · Selection"
              title="Available Completed Investigations"
              description="Click to select up to 3 investigations. Deltas are calculated relative to the first selection."
              action={
                completedSessions.length > 9 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllOptions(v => !v)}
                    className="text-xs font-mono text-teal-400 hover:text-teal-300 underline"
                  >
                    {showAllOptions ? "Show recent 9" : `Show all ${completedSessions.length}`}
                  </button>
                ) : null
              }
            />

            {selectedSessions.length > 0 && (
              <div className="mb-4 p-3 rounded-xl bg-teal-950/25 border border-teal-500/35 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <span className="text-teal-200">
                  Selected <strong>{selectedSessions.length}</strong> / 3 investigations for comparison
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-slate-400 hover:text-slate-200 underline"
                  >
                    Clear selection
                  </button>
                  <a href="#compare-matrix" className="btn-primary min-h-0 py-1.5 px-3 text-xs">
                    Jump to Matrix ↓
                  </a>
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleCompleted.map(s => {
                const isSelected = selectedIds.includes(s.id);
                const selectionIndex = selectedIds.indexOf(s.id);

                return (
                  <label
                    key={s.id}
                    className={`cursor-pointer rounded-xl border p-4 transition-all duration-150 flex flex-col justify-between backdrop-blur-md persona-card ${
                      isSelected
                        ? "border-teal-400 bg-teal-500/15 shadow-[0_4px_16px_rgba(45,212,191,0.12)] ring-1 ring-teal-400/40"
                        : "border-slate-800/90 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900/80"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelection(s.id)}
                            className="w-4 h-4 rounded border-slate-700 bg-slate-900 accent-teal-400 focus:ring-teal-400 cursor-pointer"
                          />
                          {isSelected ? (
                            <span className="badge badge-accent text-[9px] font-mono">
                              {selectionIndex === 0 ? "BASELINE" : `VARIANT #${selectionIndex}`}
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-slate-500">{s.id}</span>
                          )}
                        </div>
                        <ProviderBadge provider={s.provider} />
                      </div>

                      <p className="m-0 text-sm font-semibold text-slate-100 line-clamp-2">
                        {s.task}
                      </p>
                      <p className="m-0 mt-1 text-[11px] font-mono text-slate-500">
                        {formatDate(s.started_at)}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                      <span className="capitalize font-medium text-slate-300">
                        {s.persona.replaceAll("_", " ")}
                      </span>
                      <div className="flex items-center gap-2 font-mono">
                        <MiniScoreRing score={s.ux_score} size={28} />
                        <div className="flex items-baseline gap-0.5">
                          <span className="text-base font-bold text-slate-100">{s.ux_score}</span>
                          <span className="text-[10px] text-slate-500">/100</span>
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 2: Comparison Matrix */}
          {selectedSessions.length > 0 && (
            <section id="compare-matrix" className="mt-10 forensic-entry delay-160 scroll-mt-24">
              <SectionHeader
                eyebrow="Step 2 · Analysis"
                title="Comparative Decision Matrix"
                description="Evaluating relative changes in UX health, friction occurrences, and user effort across variants."
              />

              {dimensionData.length > 0 && (
                <Card spotlight className="p-6 mb-6 border-slate-800/90">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <p className="eyebrow m-0">Dimension-by-Dimension Comparison</p>
                      <h3 className="text-base font-bold text-slate-100 m-0">
                        5-Factor Deterministic Score Overlay
                      </h3>
                    </div>

                    <div className="inline-flex rounded-lg bg-slate-950/80 border border-slate-800 p-0.5 text-xs font-mono">
                      <button
                        type="button"
                        onClick={() => setChartMode("bar")}
                        className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors ${
                          chartMode === "bar"
                            ? "bg-teal-400/20 text-teal-200 border border-teal-400/40"
                            : "text-slate-400 hover:text-slate-200 border border-transparent"
                        }`}
                      >
                        <BarChart3 size={12} aria-hidden="true" />
                        Bar View
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMode("radar")}
                        className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors ${
                          chartMode === "radar"
                            ? "bg-teal-400/20 text-teal-200 border border-teal-400/40"
                            : "text-slate-400 hover:text-slate-200 border border-transparent"
                        }`}
                      >
                        <RadarIcon size={12} aria-hidden="true" />
                        Radar Shape
                      </button>
                    </div>
                  </div>
                  <div style={{ width: "100%", height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      {chartMode === "bar" ? (
                        <BarChart data={dimensionData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                          <XAxis dataKey="dimension" stroke="#64748b" tick={{ fill: "#cbd5e1", fontSize: 12 }} />
                          <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fill: "#64748b", fontSize: 11 }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#0f172a",
                              borderColor: "#334155",
                              borderRadius: "8px",
                              color: "#f8fafc",
                              fontSize: "12px",
                              fontFamily: "monospace",
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                          {selectedSessions.map((s, idx) => {
                            const colors = ["#2dd4bf", "#38bdf8", "#a78bfa"];
                            return (
                              <Bar
                                key={s.id}
                                dataKey={idx === 0 ? "Baseline" : `Variant #${idx}`}
                                fill={colors[idx % colors.length]}
                                radius={[4, 4, 0, 0]}
                                barSize={24}
                                isAnimationActive={!isReducedMotion}
                              />
                            );
                          })}
                        </BarChart>
                      ) : (
                        <RadarChart data={dimensionData} cx="50%" cy="50%" outerRadius="74%">
                          <PolarGrid stroke="#334155" />
                          <PolarAngleAxis dataKey="dimension" tick={{ fill: "#cbd5e1", fontSize: 12 }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#0f172a",
                              borderColor: "#334155",
                              borderRadius: "8px",
                              color: "#f8fafc",
                              fontSize: "12px",
                              fontFamily: "monospace",
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: "12px" }} />
                          {selectedSessions.map((s, idx) => {
                            const colors = ["#2dd4bf", "#38bdf8", "#a78bfa"];
                            const color = colors[idx % colors.length];
                            return (
                              <Radar
                                key={s.id}
                                name={idx === 0 ? "Baseline" : `Variant #${idx}`}
                                dataKey={idx === 0 ? "Baseline" : `Variant #${idx}`}
                                stroke={color}
                                fill={color}
                                fillOpacity={0.18}
                                isAnimationActive={!isReducedMotion}
                              />
                            );
                          })}
                        </RadarChart>
                      )}
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              <div className="grid lg:grid-cols-3 gap-5">
                {selectedSessions.map((s, index) => {
                  const isBaseline = index === 0;
                  const scoreDelta = (s.ux_score ?? 0) - (baseline?.ux_score ?? 0);
                  const frictionDelta = (s.friction_count ?? 0) - (baseline?.friction_count ?? 0);
                  const actionsDelta = (s.actions_count ?? 0) - (baseline?.actions_count ?? 0);
                  const durationDelta = ((s.duration_ms ?? 0) - (baseline?.duration_ms ?? 0)) / 1000;

                  return (
                    <Card
                      key={s.id}
                      style={{ animationDelay: `${index * 80}ms` }}
                      className={`p-6 border backdrop-blur-md transition-all duration-150 forensic-entry ${
                        isBaseline
                          ? "border-teal-500/40 bg-slate-900/80 shadow-[0_4px_20px_rgba(20,184,166,0.15)]"
                          : "border-slate-800/90 bg-slate-900/50"
                      }`}
                    >
                      {/* Card Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                        <div className="flex items-center gap-1.5">
                          <span className={`badge text-[10px] font-mono ${isBaseline ? "badge-accent" : "badge-neutral"}`}>
                            {isBaseline ? "BASELINE" : `VARIANT #${index}`}
                          </span>
                          {topScore != null && s.ux_score === topScore && (
                            <span className="badge badge-success text-[9px] font-mono inline-flex items-center gap-1">
                              <Trophy size={10} aria-hidden="true" />
                              Best UX
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {!isBaseline && (
                            <button
                              type="button"
                              onClick={() => promoteToBaseline(s.id)}
                              className="text-[10px] font-mono text-teal-400 hover:text-teal-300 underline"
                            >
                              Make Baseline
                            </button>
                          )}
                          <ProviderBadge provider={s.provider} />
                        </div>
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
                      <div className="my-5 p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-baseline justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 block font-mono">
                            UX Score
                          </span>
                          <span className="text-4xl font-extrabold text-slate-50 tracking-tight font-mono">
                            {s.ux_score}
                          </span>
                          <span className="text-xs text-slate-500 ml-1 font-mono">/ 100</span>
                        </div>

                        {!isBaseline && (
                          <div
                            className={`flex items-center gap-1 text-sm font-bold font-mono ${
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
                            <span>{scoreDelta > 0 ? `+${scoreDelta.toFixed(1)}` : scoreDelta.toFixed(1)} delta</span>
                          </div>
                        )}
                      </div>

                      {/* Comparative Metrics Grid */}
                      <dl className="space-y-2.5 text-xs m-0">
                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <CheckCircle2 size={13} className="text-teal-400" aria-hidden="true" />
                            Completion
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200">
                            {s.completed ? (
                              <span className="text-emerald-400 flex items-center gap-1 font-mono">
                                Completed
                              </span>
                            ) : (
                              <span className="text-rose-400 flex items-center gap-1 font-mono">
                                Not Completed
                              </span>
                            )}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <ShieldAlert size={13} className="text-amber-400" aria-hidden="true" />
                            Friction Signals
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200 flex items-center gap-2 font-mono">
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

                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <Footprints size={13} className="text-teal-400" aria-hidden="true" />
                            Action Count
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200 flex items-center gap-2 font-mono">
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

                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80">
                          <dt className="text-slate-400 flex items-center gap-1.5">
                            <Clock3 size={13} className="text-slate-400" aria-hidden="true" />
                            Duration
                          </dt>
                          <dd className="m-0 font-semibold text-slate-200 flex items-center gap-2 font-mono">
                            <span>{formatDuration(s.duration_ms)}</span>
                            {!isBaseline && durationDelta !== 0 && (
                              <span
                                className={`text-[11px] font-normal ${
                                  durationDelta < 0 ? "text-emerald-400" : "text-slate-400"
                                }`}
                              >
                                ({durationDelta > 0 ? `+${durationDelta.toFixed(1)}s` : `${durationDelta.toFixed(1)}s`})
                              </span>
                            )}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                        <span>{s.id}</span>
                        <Link
                          to={`/sessions/${s.id}`}
                          className="text-teal-400 hover:text-teal-300 inline-flex items-center gap-1 font-sans"
                        >
                          View Autopsy <ExternalLink size={11} aria-hidden="true" />
                        </Link>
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
