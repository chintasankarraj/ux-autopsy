import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

function barColor(value: number) {
  if (value >= 85) return "#34d399";
  if (value >= 70) return "#2dd4bf";
  if (value >= 50) return "#fbbf24";
  return "#fb7185";
}

interface ScoreBreakdownProps {
  bd: {
    ux_score: number;
    completed: number;
    efficiency: number;
    navigation: number;
    recovery: number;
    friction: number;
  };
}

export default function ScoreBreakdownView({ bd }: ScoreBreakdownProps) {
  const isReducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const data = [
    { name: "Completion", value: bd.completed, desc: "Goal achievement weight (40%)" },
    { name: "Efficiency", value: bd.efficiency, desc: "Direct path vs excess actions (20%)" },
    { name: "Navigation", value: bd.navigation, desc: "Clean movement without loops (15%)" },
    { name: "Recovery", value: bd.recovery, desc: "Overcoming errors & dead ends (15%)" },
    { name: "Friction", value: bd.friction, desc: "Absence of hesitation & wrong clicks (10%)" },
  ];

  return (
    <div className="surface-card p-6 border border-slate-800/80 backdrop-blur-md">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <p className="eyebrow">Deterministic Scoring Model</p>
          <h2 className="text-xl font-bold text-slate-100 m-0">UX Score Breakdown</h2>
          <p className="text-xs text-slate-400 mt-1">
            Calculated by a fixed mathematical formula. Never generated or altered by an LLM.
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs uppercase tracking-wider text-slate-400 block font-mono">Overall Score</span>
          <span className="text-3xl font-black text-teal-300 font-mono" data-testid="breakdown-overall-score">{bd.ux_score}</span>
          <span className="text-xs text-slate-500 font-mono font-normal"> / 100</span>
        </div>
      </div>

      <div style={{ width: "100%", height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
            <XAxis type="number" domain={[0, 100]} stroke="#64748b" tick={{ fill: "#64748b", fontSize: 11 }} />
            <YAxis
              type="category"
              dataKey="name"
              width={95}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#cbd5e1", fontSize: 13, fontWeight: 500 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "8px",
                color: "#f8fafc",
                fontSize: "12px",
                fontFamily: "monospace",
              }}
              formatter={(val: number) => [`${val}/100`, "Score"]}
            />
            <ReferenceLine x={70} stroke="#475569" strokeDasharray="4 4" label={{ value: "Target (70)", fill: "#94a3b8", fontSize: 10 }} />
            <Bar
              dataKey="value"
              radius={[0, 6, 6, 0]}
              barSize={20}
              isAnimationActive={!isReducedMotion}
              animationDuration={700}
              animationEasing="ease-out"
            >
              {data.map(entry => (
                <Cell key={entry.name} fill={barColor(entry.value)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-800">
        {data.map((item, idx) => (
          <div
            key={item.name}
            style={{ animationDelay: `${idx * 60}ms` }}
            className="text-center p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/60 forensic-entry"
          >
            <span className="text-xs text-slate-400 block font-medium">{item.name}</span>
            <span className="text-lg font-bold text-slate-100 font-mono">{item.value}</span>
            <span className="text-[10px] text-slate-500 block truncate">{item.desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
