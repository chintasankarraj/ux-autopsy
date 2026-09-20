import { BrowserRouter, NavLink, Routes, Route, Link } from "react-router-dom";
import { Plus, ShieldCheck } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import NewTest from "./pages/NewTest";
import SessionResults from "./pages/SessionResults";
import Compare from "./pages/Compare";

const navLinks = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/new", label: "New Investigation" },
  { to: "/compare", label: "Compare" },
];

function Navigation({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav className={mobile ? "mobile-nav" : "nav-links"} aria-label={mobile ? "Mobile navigation" : "Primary navigation"}>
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

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="topbar">
          <div className="topbar-inner">
            <Link to="/" className="brand" aria-label="UX Autopsy dashboard">
              <span className="brand-mark">UA</span>
              <span>
                UX Autopsy
                <small>AI UX intelligence</small>
              </span>
            </Link>

            <Navigation />

            <div className="topbar-actions">
              <span className="provider-inline badge badge-neutral">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
                Evidence-led testing
              </span>
              <Link to="/new" className="btn-primary">
                <Plus size={16} aria-hidden="true" />
                New Investigation
              </Link>
            </div>

            <Navigation mobile />
          </div>
        </header>

        <main className="page page-enter">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/new" element={<NewTest />} />
            <Route path="/sessions/:id" element={<SessionResults />} />
            <Route path="/compare" element={<Compare />} />
          </Routes>
        </main>

        <footer className="app-footer">
          <div className="app-footer-inner">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-300">UX Autopsy v1.5</span>
              <span>·</span>
              <span>Autonomous synthetic user testing with deterministic evidence</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span>Constrained Playwright automation</span>
              <span>·</span>
              <span>No hallucinated metrics</span>
            </div>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}
