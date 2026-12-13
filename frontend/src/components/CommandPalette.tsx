import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Plus,
  Scale,
  Search,
  X,
} from "lucide-react";
import { api } from "../services/api";
import type { Session } from "../types";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  badge?: string;
  icon: "dashboard" | "new" | "demo" | "compare" | "session";
  to: string;
}

const STATIC_COMMANDS: CommandItem[] = [
  {
    id: "nav-dashboard",
    group: "Navigation",
    label: "Go to Dashboard",
    subtitle: "Command Center, metrics, and evidence ledger",
    icon: "dashboard",
    to: "/",
  },
  {
    id: "nav-new",
    group: "Navigation",
    label: "New Investigation",
    subtitle: "Configure target URL, task, and synthetic persona",
    icon: "new",
    to: "/new",
  },
  {
    id: "nav-demo",
    group: "Quick Launch",
    label: "Try Bundled PixelMart Demo",
    subtitle: "Pre-fill deterministic demo store scenario",
    badge: "DEMO",
    icon: "demo",
    to: "/new?demo=1",
  },
  {
    id: "nav-compare",
    group: "Navigation",
    label: "Compare Investigations",
    subtitle: "Side-by-side UX score and friction delta matrix",
    icon: "compare",
    to: "/compare",
  },
];

export default function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    api.sessions()
      .then(list => setSessions(list.slice(0, 15)))
      .catch(() => {});
  }, [open]);

  const items = useMemo(() => {
    const sessionItems: CommandItem[] = sessions.map(s => ({
      id: `session-${s.id}`,
      group: "Recent Investigations",
      label: s.task,
      subtitle: `${s.id} · ${s.persona.replaceAll("_", " ")} · ${s.url}`,
      badge: s.ux_score != null ? `${s.ux_score}/100` : s.status.toUpperCase(),
      icon: "session",
      to: `/sessions/${s.id}`,
    }));
    const all = [...STATIC_COMMANDS, ...sessionItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 10);
    return all
      .filter(
        item =>
          item.label.toLowerCase().includes(q) ||
          (item.subtitle || "").toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [sessions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex(i => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex(i => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter" && items[activeIndex]) {
        e.preventDefault();
        navigate(items[activeIndex].to);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, activeIndex, navigate, onClose]);

  if (!open) return null;

  const renderIcon = (kind: CommandItem["icon"]) => {
    if (kind === "dashboard") return <LayoutDashboard size={15} className="text-teal-300" aria-hidden="true" />;
    if (kind === "new") return <Plus size={15} className="text-teal-300" aria-hidden="true" />;
    if (kind === "demo") return <FlaskConical size={15} className="text-teal-300" aria-hidden="true" />;
    if (kind === "compare") return <Scale size={15} className="text-teal-300" aria-hidden="true" />;
    return <Activity size={15} className="text-slate-400" aria-hidden="true" />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4 lightbox-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl glass-panel border border-teal-500/30 shadow-2xl overflow-hidden lightbox-dialog"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800/90">
          <Search size={16} className="text-teal-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search sessions by ID, task, persona, or jump to view..."
            className="w-full bg-transparent border-0 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800/80"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-slate-500 flex flex-col items-center gap-2">
              <Compass size={18} className="text-slate-600" aria-hidden="true" />
              No matching commands or investigations.
            </div>
          ) : (
            items.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    navigate(item.to);
                    onClose();
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 transition-colors ${
                    isActive
                      ? "bg-teal-500/15 border border-teal-500/35 text-slate-100"
                      : "border border-transparent text-slate-300 hover:bg-slate-800/50"
                  }`}
                >
                  <span className="w-7 h-7 rounded-md bg-slate-900 border border-slate-800 grid place-items-center shrink-0">
                    {renderIcon(item.icon)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{item.label}</div>
                    {item.subtitle && (
                      <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                  {item.badge && (
                    <span className="badge badge-neutral text-[10px] font-mono shrink-0">
                      {item.badge}
                    </span>
                  )}
                  <ArrowRight
                    size={13}
                    className={`shrink-0 ${isActive ? "text-teal-300" : "text-slate-600"}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950/60 flex items-center justify-between text-[10px] font-mono text-slate-500">
          <span>↑↓ Navigate · ↵ Open · ESC Close</span>
          <span className="text-teal-400/80">UX Autopsy Command Palette</span>
        </div>
      </div>
    </div>
  );
}
