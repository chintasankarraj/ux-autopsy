import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";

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
  const data = [
    { name: "Completion", value: bd.completed, desc: "Goal achievement weight (40%)" },
    { name: "Efficiency", value: bd.efficiency, desc: "Direct path vs excess actions (20%)" },
    { name: "Navigation", value: bd.navigation, desc: "Clean movement without loops (15%)" },
    { name: "Recovery", value: bd.recovery, desc: "Overcoming errors & dead ends (15%)" },
    { name: "Friction", value: bd.friction, desc: "Absence of hesitation & wrong clicks (10%)" },
  ];

  return (
    <div className="surface-card p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <p className="eyebrow">Deterministic Scoring Model</p>
          <h2 className="text-xl font-bold text-slate-100 m-0">UX Score Breakdown</h2>
          <p className="text-xs text-slate-400 mt-1">
            Calculated by a fixed mathematical formula. Never generated or altered by an LLM.
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs uppercase tracking-wider text-slate-400 block">Overall Score</span>
          <span className="text-2xl font-bold text-teal-300">{bd.ux_score}</span>
          <span className="text-xs text-slate-500 font-normal"> / 100</span>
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
              }}
              formatter={(val: number) => [`${val}/100`, "Score"]}
            />
            <ReferenceLine x={70} stroke="#475569" strokeDasharray="4 4" label={{ value: "Target (70)", fill: "#94a3b8", fontSize: 10 }} />
            <Bar dataKey="value" fill="#2dd4bf" radius={[0, 6, 6, 0]} barSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-700/50">
        {data.map(item => (
          <div key={item.name} className="text-center p-2 rounded-lg bg-slate-900/40">
            <span className="text-xs text-slate-400 block font-medium">{item.name}</span>
            <span className="text-base font-bold text-slate-100">{item.value}</span>
            <span className="text-[10px] text-slate-500 block truncate">{item.desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
