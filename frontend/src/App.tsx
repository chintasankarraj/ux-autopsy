import { Component, Suspense, lazy, useEffect, useState } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { BrowserRouter, NavLink, Routes, Route, Link, useLocation } from "react-router-dom";
import { AlertTriangle, Plus, Search, ShieldCheck, Terminal } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import CommandPalette from "./components/CommandPalette";
import AmbientBackdrop from "./components/AmbientBackdrop";
import { Skeleton } from "./components/ui";
import { api } from "./services/api";

const NewTest = lazy(() => import("./pages/NewTest"));
const SessionResults = lazy(() => import("./pages/SessionResults"));
const Compare = lazy(() => import("./pages/Compare"));

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || "Unexpected rendering error." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("UX Autopsy UI boundary caught error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto my-12 p-8 surface-card text-center space-y-4">
          <div className="empty-icon mx-auto">
            <AlertTriangle size={20} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-100 m-0">Something went wrong</h1>
          <p className="text-xs text-slate-400 font-mono m-0">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: "" });
              window.location.href = "/";
            }}
            className="btn-primary"
          >
            Return to Dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto my-12 p-8 surface-card text-center space-y-4">
      <span className="badge badge-neutral font-mono">HTTP 404</span>
      <h1 className="text-2xl font-bold text-slate-100 m-0">Page not found</h1>
      <p className="text-sm text-slate-400 m-0">
        The investigation route you requested does not exist. Return to the Command Center to browse recorded sessions or start a new run.
      </p>
      <div className="pt-2">
        <Link to="/" className="btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

function RouteFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-28 w-full" />
      <div className="grid sm:grid-cols-3 gap-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}

const navLinks = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/new", label: "New Investigation" },
  { to: "/compare", label: "Compare" },
];

function Navigation({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav
      className={mobile ? "mobile-nav" : "nav-links"}
      aria-label={mobile ? "Mobile navigation" : "Primary navigation"}
    >
      {navLinks.map(({ to, label, end }) => (
        <NavLink
          key={to}
          end={end}
          to={to}
          className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function AppShell() {
  const location = useLocation();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [engineStatus, setEngineStatus] = useState<{
    provider?: string;
    active?: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (!active || !res) return;
        setEngineStatus({
          provider: res.provider,
          active: res.queue?.active_sessions,
        });
      })
      .catch(() => {
        // Keep graceful offline indicator if backend is starting
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="app-shell">
      <AmbientBackdrop />
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="UX Autopsy dashboard">
            <span className="brand-mark" aria-hidden="true">
              <Terminal size={16} />
            </span>
            <span>
              UX Autopsy
              <small>Forensic UX Intelligence</small>
            </span>
          </Link>

          <Navigation />

          <div className="topbar-actions">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="provider-inline badge badge-neutral hover:border-teal-400/40 hover:text-slate-100 transition-colors cursor-pointer"
              title="Open quick command palette (Ctrl+K)"
            >
              <Search className="w-3 h-3 text-teal-300" aria-hidden="true" />
              <span>Quick Jump</span>
              <kbd className="ml-1 px-1 py-0.2 rounded bg-slate-900/90 border border-slate-700 text-[9px] font-mono text-slate-400">
                Ctrl+K
              </kbd>
            </button>
            <span
              className="provider-inline badge badge-neutral"
              title="Live Chromium forensic engine status"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
              {engineStatus?.provider === "gemini"
                ? "Gemini Vision Active"
                : "Forensic Engine Active"}
              {typeof engineStatus?.active === "number" && engineStatus.active > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-teal-400/15 text-teal-200 text-[10px] font-mono">
                  {engineStatus.active} running
                </span>
              )}
            </span>
            <Link to="/new" className="btn-primary">
              <Plus size={16} aria-hidden="true" />
              New Investigation
            </Link>
          </div>

          <Navigation mobile />
        </div>
      </header>

      <main className="page page-enter relative z-10" key={location.pathname}>
        <AppErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/new" element={<NewTest />} />
              <Route path="/sessions/:id" element={<SessionResults />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AppErrorBoundary>
      </main>

      <footer className="app-footer relative z-10">
        <div className="app-footer-inner">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">UX Autopsy v1.7</span>
            <span className="text-slate-600">·</span>
            <span>Forensic AI UX Investigation & Telemetry</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span>Constrained Chromium Sandbox</span>
            <span className="text-slate-700">·</span>
            <span>Zero Fabricated Metrics</span>
          </div>
        </div>
      </footer>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
