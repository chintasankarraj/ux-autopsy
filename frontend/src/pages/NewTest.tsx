import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Compass,
  DollarSign,
  Globe,
  Layers,
  LockKeyhole,
  Smartphone,
  Sparkles,
  Target,
  Zap,
  User,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Clock3,
} from "lucide-react";
import { api, getDemoUrl } from "../services/api";
import RunningTest from "../components/RunningTest";
import { Button, Card, ProviderBadge } from "../components/ui";

const PERSONAS = [
  {
    id: "budget_shopper",
    name: "Budget Shopper",
    desc: "Compares prices carefully, looks for sorting/filter controls, and checks discounts before committing.",
    viewport: "1280 × 800 Desktop",
    strategy: "Searches product, opens filter drawer, selects tightest price bracket covering target budget.",
    traits: { speed: 65, patience: 80, filterAffinity: 95 },
    icon: DollarSign,
  },
  {
    id: "power_user",
    name: "Power User",
    desc: "Moves quickly through familiar flows, relies on direct category & price filters for minimal clicks.",
    viewport: "1280 × 800 Desktop",
    strategy: "Skips generic search; jumps straight to facets and purchase confirmation.",
    traits: { speed: 95, patience: 60, filterAffinity: 90 },
    icon: Zap,
  },
  {
    id: "beginner",
    name: "Confused Beginner",
    desc: "Easily overwhelmed by clutter, requires unambiguous labels and explicit step-by-step guidance.",
    viewport: "1280 × 800 Desktop",
    strategy: "Makes plausible wrong-first clicks and exhibits real timed hesitation before retrying.",
    traits: { speed: 35, patience: 70, filterAffinity: 30 },
    icon: Compass,
  },
  {
    id: "impatient",
    name: "Impatient User",
    desc: "Low tolerance for friction, clicks prominent pills quickly and abandons fast under smaller budgets.",
    viewport: "1280 × 800 Desktop",
    strategy: "Clicks first prominent control without reading; tighter action ceiling before giving up.",
    traits: { speed: 90, patience: 20, filterAffinity: 45 },
    icon: Target,
  },
  {
    id: "mobile_user",
    name: "Mobile User",
    desc: "Navigates within a narrow 390px viewport; sensitive to cramped tap targets and hidden navigation.",
    viewport: "390 × 844 Mobile",
    strategy: "Tests responsive drawer disclosure and hidden filter menus under mobile constraints.",
    traits: { speed: 55, patience: 75, filterAffinity: 80 },
    icon: Smartphone,
  },
  {
    id: "custom",
    name: "Custom Persona",
    desc: "Describe a specific audience, domain expertise, or demographic with tailored expectations.",
    viewport: "1280 × 800 Desktop",
    strategy: "Executes custom prompt guidance (Gemini mode) or default exploratory policy (Demo mode).",
    traits: { speed: 60, patience: 60, filterAffinity: 60 },
    icon: User,
  },
];

const DEMO_TASK = "Find a laptop under ₹160,000 and complete the purchase.";

export default function NewTest() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isDemoQuery = searchParams.get("demo") === "1";
  const initialPersona = searchParams.get("persona");
  const validInitialPersona = PERSONAS.some(p => p.id === initialPersona) ? initialPersona! : "budget_shopper";

  const [url, setUrl] = useState(isDemoQuery ? getDemoUrl() : "");
  const [task, setTask] = useState(isDemoQuery ? DEMO_TASK : "");
  const [persona, setPersona] = useState(validInitialPersona);
  const [customPersona, setCustomPersona] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [health, setHealth] = useState<{ provider?: string; demo_mode?: boolean } | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => {});
  }, []);

  const loadDemoScenario = (presetPersona = "budget_shopper", presetTask = DEMO_TASK) => {
    setUrl(getDemoUrl());
    setTask(presetTask);
    setPersona(presetPersona);
    setErrorMessage("");
  };

  const handleSubmit = async () => {
    setErrorMessage("");

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setErrorMessage("Enter a valid http(s) website URL.");
      return;
    }
    if (!trimmedUrl.startsWith("http://") && !trimmedUrl.startsWith("https://")) {
      setErrorMessage("URL must begin with http:// or https://");
      return;
    }

    const trimmedTask = task.trim();
    if (trimmedTask.length < 5) {
      setErrorMessage("Please describe the task with at least 5 characters.");
      return;
    }

    if (persona === "custom" && customPersona.trim().length < 5) {
      setErrorMessage("Please provide description for the custom persona.");
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await api.create({
        url: trimmedUrl,
        task: trimmedTask,
        persona,
        custom_persona: persona === "custom" ? customPersona.trim() : null,
      });
      setSessionId(session.id);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to initiate investigation. Please verify the backend server is reachable."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (sessionId) {
    return (
      <RunningTest
        sessionId={sessionId}
        target={url}
        task={task}
        persona={persona}
        onDone={() => navigate(`/sessions/${sessionId}`)}
        onFailed={setErrorMessage}
      />
    );
  }

  const selectedPersonaObj = PERSONAS.find(p => p.id === persona);
  const isUrlValid = url.trim().startsWith("http://") || url.trim().startsWith("https://");
  const isTaskValid = task.trim().length >= 5;
  const isPersonaValid = persona !== "custom" || customPersona.trim().length >= 5;
  const isReady = isUrlValid && isTaskValid && isPersonaValid;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Investigation Setup Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="badge badge-accent">Investigation Wizard</span>
          <span className="text-slate-600">·</span>
          <span className="text-xs text-slate-400 font-mono">Chromium Sandbox</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-50 m-0">
          Test a real user path with evidence.
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
          Configure target URL, user objective, and synthetic persona. UX Autopsy records only constrained interactions with verified DOM elements.
        </p>
      </div>

      {/* Reactive Step Stepper Header */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono forensic-entry delay-0">
        {(
          [
            { href: "#wizard-target", num: "1", label: "01 TARGET", done: isUrlValid, active: !isUrlValid },
            { href: "#wizard-objective", num: "2", label: "02 OBJECTIVE", done: isTaskValid, active: isUrlValid && !isTaskValid },
            { href: "#wizard-persona", num: "3", label: "03 PERSONA", done: isPersonaValid, active: isUrlValid && isTaskValid && !isPersonaValid },
            { href: "#wizard-review", num: "4", label: "04 REVIEW", done: isReady, active: isReady },
          ] as const
        ).map(step => (
          <a
            key={step.label}
            href={step.href}
            className={`p-3 rounded-lg border flex items-center gap-2 transition-colors ${
              step.done
                ? "border-emerald-500/35 bg-emerald-950/20 text-emerald-200"
                : step.active
                ? "border-teal-500/40 bg-teal-950/25 text-teal-200"
                : "border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700"
            }`}
          >
            <span
              className={`w-5 h-5 rounded text-xs font-bold grid place-items-center ${
                step.done
                  ? "bg-emerald-500/20 text-emerald-300"
                  : step.active
                  ? "bg-teal-500/20 text-teal-200"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {step.done ? <CheckCircle2 size={12} aria-hidden="true" /> : step.num}
            </span>
            <span>{step.label}</span>
          </a>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-8">
        {/* Main Wizard Form */}
        <div className="space-y-6">
          {/* 01 Target */}
          <div id="wizard-target" className="scroll-mt-24">
          <Card className="p-6 border-slate-800 forensic-entry delay-60">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 text-xs font-bold grid place-items-center font-mono">
                  01
                </span>
                <p className="eyebrow m-0">Target Website</p>
              </div>
              <button
                type="button"
                onClick={() => loadDemoScenario("budget_shopper", DEMO_TASK)}
                className="text-xs text-teal-400 hover:text-teal-300 underline font-medium"
              >
                Use Bundled PixelMart Demo
              </button>
            </div>

            <label htmlFor="url-input" className="field-label">
              Website URL
            </label>
            <div className="relative">
              <input
                id="url-input"
                type="url"
                className="field-input pr-10 font-mono text-sm"
                placeholder="https://example.com"
                value={url}
                onChange={e => setUrl(e.target.value)}
              />
              <Globe
                size={16}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                aria-hidden="true"
              />
            </div>
            <p className="field-help">
              Headless Chromium executes in a secure sandbox. Actions are strictly confined to observed interactive elements.
            </p>
          </Card>
          </div>

          {/* 02 Objective */}
          <div id="wizard-objective" className="scroll-mt-24">
          <Card className="p-6 border-slate-800 forensic-entry delay-120">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 text-xs font-bold grid place-items-center font-mono">
                02
              </span>
              <p className="eyebrow m-0">User Task & Objective</p>
            </div>

            <label htmlFor="task-input" className="field-label">
              What should the agent accomplish?
            </label>
            <textarea
              id="task-input"
              rows={3}
              className="field-input resize-y"
              placeholder="For example: Find a laptop under ₹160,000 and complete the purchase."
              value={task}
              onChange={e => setTask(e.target.value)}
            />

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-500 py-0.5 font-mono">Quick templates:</span>
              <button
                type="button"
                className="text-[11px] px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                onClick={() => setTask("Find a laptop under ₹160,000 and complete the purchase.")}
              >
                Laptop Purchase Under Budget
              </button>
              <button
                type="button"
                className="text-[11px] px-2.5 py-1 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                onClick={() => setTask("Add Sony WH-1000XM5 headphones to the cart.")}
              >
                Add Specific Item to Cart
              </button>
            </div>
          </Card>
          </div>

          {/* 03 Persona */}
          <div id="wizard-persona" className="scroll-mt-24">
          <Card className="p-6 border-slate-800 forensic-entry delay-180">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 text-xs font-bold grid place-items-center font-mono">
                03
              </span>
              <p className="eyebrow m-0">Synthetic User Persona</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {PERSONAS.map(p => {
                const isSelected = persona === p.id;
                const Icon = p.icon;

                return (
                  <label
                    key={p.id}
                    className={`cursor-pointer rounded-xl border p-4 transition-all duration-150 flex flex-col justify-between backdrop-blur-md persona-card ${
                      isSelected
                        ? "persona-selected border-teal-400 bg-teal-500/15 shadow-[0_4px_16px_rgba(45,212,191,0.12)] ring-1 ring-teal-400/40"
                        : "border-slate-800/90 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900/80"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-7 h-7 rounded-lg grid place-items-center transition-colors duration-150 ${
                            isSelected ? "bg-teal-400/25 text-teal-300" : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          <Icon size={14} aria-hidden="true" />
                        </span>
                        <span className="font-semibold text-sm text-slate-100">{p.name}</span>
                      </div>
                      <input
                        type="radio"
                        name="persona"
                        value={p.id}
                        checked={isSelected}
                        onChange={() => setPersona(p.id)}
                        className="w-4 h-4 accent-teal-400 focus:ring-teal-400 cursor-pointer"
                      />
                    </div>
                    <span className="text-xs text-slate-400 leading-relaxed">{p.desc}</span>
                  </label>
                );
              })}
            </div>

            {persona === "custom" && (
              <div className="mt-4 pt-4 border-t border-slate-800">
                <label htmlFor="custom-persona-input" className="field-label">
                  Custom Persona Behavior & Constraints
                </label>
                <textarea
                  id="custom-persona-input"
                  rows={3}
                  className="field-input"
                  placeholder="e.g. Non-native English speaker navigating an unfamiliar checkout process with high price sensitivity."
                  value={customPersona}
                  onChange={e => setCustomPersona(e.target.value)}
                />
              </div>
            )}
          </Card>
          </div>

          {/* 04 Review & Launch */}
          <div id="wizard-review" className="scroll-mt-24">
          <Card className="p-6 border-slate-800 bg-slate-900/50 forensic-entry delay-240">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 text-xs font-bold grid place-items-center font-mono">
                04
              </span>
              <p className="eyebrow m-0">Investigation Review & Launch</p>
            </div>

            <div className="p-4 rounded-lg bg-slate-950/60 border border-slate-800 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 block uppercase tracking-wider text-[10px] font-mono">Target URL</span>
                  <span className="text-slate-200 font-mono truncate block mt-0.5">{url || "Not configured"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase tracking-wider text-[10px] font-mono">Assigned Persona</span>
                  <span className="text-slate-200 font-medium block mt-0.5">{selectedPersonaObj?.name || persona}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 block uppercase tracking-wider text-[10px] font-mono">Objective</span>
                <p className="m-0 text-slate-200 mt-0.5 leading-relaxed">{task || "Not configured"}</p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Inference: <strong className="text-slate-200">{health?.provider === "gemini" ? "Google Gemini" : "Deterministic Mock"}</strong></span>
                <span>Harness: <strong className="text-slate-200">Playwright Chromium</strong></span>
                <span>Telemetry: <strong className="text-slate-200">Live Screenshots & Dialogs</strong></span>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-sm font-medium"
              >
                {errorMessage}
              </div>
            )}

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full text-base py-3.5 font-semibold mt-5 group"
            >
              <span>{isSubmitting ? "Initiating Session..." : "Start investigation"}</span>
              <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform duration-150" aria-hidden="true" />
            </Button>
          </Card>
          </div>
        </div>

        {/* Sidebar Info Column */}
        <aside className="space-y-5 forensic-entry delay-300">
          {/* Active Persona Simulation Profile */}
          {selectedPersonaObj && (
            <Card variant="accent" spotlight className="p-5 space-y-3">
              <div>
                <p className="eyebrow">Selected Persona Profile</p>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="font-bold text-sm text-slate-100">{selectedPersonaObj.name}</span>
                  <span className="badge badge-neutral text-[10px] font-mono">{selectedPersonaObj.viewport}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300 m-0">
                  {selectedPersonaObj.strategy}
                </p>
              </div>

              <div className="pt-3 border-t border-teal-500/20 space-y-2 text-[10px] font-mono">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Execution Pace</span>
                    <span className="text-teal-300">{selectedPersonaObj.traits.speed}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-teal-400 rounded-full trait-bar-fill"
                      style={{ width: `${selectedPersonaObj.traits.speed}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Friction Patience</span>
                    <span className="text-teal-300">{selectedPersonaObj.traits.patience}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full trait-bar-fill"
                      style={{ width: `${selectedPersonaObj.traits.patience}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Filter &amp; Search Affinity</span>
                    <span className="text-teal-300">{selectedPersonaObj.traits.filterAffinity}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full trait-bar-fill"
                      style={{ width: `${selectedPersonaObj.traits.filterAffinity}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Morphing Live Viewport Bezel Preview */}
              <div className="pt-3 border-t border-teal-500/20">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-2">
                  <span>Sandbox Frame Preview</span>
                  <span className="text-teal-300">
                    {selectedPersonaObj.id === "mobile_user" ? "390 × 844" : "1280 × 800"}
                  </span>
                </div>
                <div className="flex justify-center p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
                  <div
                    className={`sandbox-window overflow-hidden p-2 space-y-1.5 ${
                      selectedPersonaObj.id === "mobile_user"
                        ? "w-full max-w-[118px] rounded-[16px]"
                        : "w-full max-w-full rounded-lg"
                    }`}
                  >
                    <div className="flex items-center gap-1 pb-1 border-b border-slate-800/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400/70" />
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400/70" />
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/70" />
                      <span className="ml-auto text-[8px] font-mono text-slate-500">
                        {selectedPersonaObj.id === "mobile_user" ? "mobile" : "desktop"}
                      </span>
                    </div>
                    <div
                      className={`grid gap-1 ${
                        selectedPersonaObj.id === "mobile_user" ? "grid-cols-1" : "grid-cols-3"
                      }`}
                    >
                      <div className="h-4 rounded bg-teal-500/15 border border-teal-400/30" />
                      <div className="h-4 rounded bg-slate-900/90 border border-slate-800" />
                      {selectedPersonaObj.id !== "mobile_user" && (
                        <div className="h-4 rounded bg-slate-900/90 border border-slate-800" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Execution Mode Card */}
          <Card className="p-5 border-slate-800">
            <p className="eyebrow">Execution Mode</p>
            <div className="flex items-center gap-2.5 mt-1">
              <ProviderBadge provider={health?.provider} />
              <span className="text-xs font-semibold text-slate-200">
                {health?.provider === "gemini" ? "Live Gemini Mode" : "Deterministic Demo"}
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {health?.provider === "gemini"
                ? "The backend is configured with a live Gemini API key. Actions will be decided dynamically by Google Gemini."
                : "The backend is running in Demo/Mock Mode. Decisions are fully deterministic and require no external network egress."}
            </p>
          </Card>

          {/* Safety & Isolation Guarantees */}
          <Card className="p-5 bg-slate-900/40 border-slate-800">
            <p className="eyebrow">Safety & Scope Rails</p>
            <div className="space-y-3.5 text-xs text-slate-300 mt-2">
              <div className="flex gap-2.5">
                <Bot className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Actions target strictly observed interactive element IDs on the active page.</span>
              </div>
              <div className="flex gap-2.5">
                <LockKeyhole className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Public http(s) targets only; private, loopback, and metadata IPs are blocked.</span>
              </div>
              <div className="flex gap-2.5">
                <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>No arbitrary selectors or code injection; full screenshot &amp; dialog telemetry recorded.</span>
              </div>
            </div>
          </Card>

          {/* Quick Demo Shortcuts */}
          <Card className="p-4 border-slate-800 space-y-2">
            <p className="eyebrow m-0">1-Click PixelMart Presets</p>
            <button
              type="button"
              onClick={() => loadDemoScenario("budget_shopper", "Find a laptop under ₹60,000 and complete the purchase.")}
              className="btn-secondary w-full text-xs justify-start py-2"
            >
              <Layers size={13} className="text-teal-400" aria-hidden="true" />
              Budget Shopper · ₹60k Flow
            </button>
            <button
              type="button"
              onClick={() => loadDemoScenario("beginner", "Find a laptop under ₹60,000 and complete the purchase.")}
              className="btn-secondary w-full text-xs justify-start py-2"
            >
              <Compass size={13} className="text-amber-400" aria-hidden="true" />
              Confused Beginner · Friction Demo
            </button>
            <button
              type="button"
              onClick={() => loadDemoScenario("mobile_user", "Find a laptop under ₹60,000 and complete the purchase.")}
              className="btn-secondary w-full text-xs justify-start py-2"
            >
              <Smartphone size={13} className="text-sky-400" aria-hidden="true" />
              Mobile User · 390×844 Responsive
            </button>
          </Card>
        </aside>
      </div>
    </div>
  );
}
