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
} from "lucide-react";
import { api } from "../services/api";
import RunningTest from "../components/RunningTest";
import { Button, Card, ProviderBadge } from "../components/ui";

const PERSONAS = [
  {
    id: "budget_shopper",
    name: "Budget Shopper",
    desc: "Compares prices carefully, looks for sorting/filter controls, and checks discounts before committing.",
    icon: DollarSign,
  },
  {
    id: "power_user",
    name: "Power User",
    desc: "Moves quickly through familiar flows, relies on search inputs, and expects efficient shortcuts.",
    icon: Zap,
  },
  {
    id: "beginner",
    name: "Confused Beginner",
    desc: "Easily overwhelmed by clutter, requires unambiguous labels and explicit step-by-step guidance.",
    icon: Compass,
  },
  {
    id: "impatient",
    name: "Impatient User",
    desc: "Low tolerance for friction, backtracks quickly when progress is ambiguous or feedback is delayed.",
    icon: Target,
  },
  {
    id: "mobile_user",
    name: "Mobile User",
    desc: "Navigates within a narrow 390px viewport; sensitive to cramped tap targets and hidden navigation.",
    icon: Smartphone,
  },
  {
    id: "custom",
    name: "Custom Persona",
    desc: "Describe a specific audience, domain expertise, or demographic with tailored expectations.",
    icon: User,
  },
];

const DEMO_URL = "http://localhost:8000/api/demo-site/";
const DEMO_TASK = "Find a laptop under ₹160,000 and complete the purchase.";

export default function NewTest() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isDemoQuery = searchParams.get("demo") === "1";

  const [url, setUrl] = useState(isDemoQuery ? DEMO_URL : "");
  const [task, setTask] = useState(isDemoQuery ? DEMO_TASK : "");
  const [persona, setPersona] = useState("budget_shopper");
  const [customPersona, setCustomPersona] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [health, setHealth] = useState<{ provider?: string; demo_mode?: boolean } | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => {});
  }, []);

  const loadDemoScenario = () => {
    setUrl(DEMO_URL);
    setTask(DEMO_TASK);
    setPersona("budget_shopper");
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

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="badge badge-accent">Guided Investigation</span>
          <span className="text-xs text-slate-500">·</span>
          <span className="text-xs text-slate-400 font-mono">Chromium Sandbox</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-50 m-0">
          Test a real user path with evidence.
        </h1>
        <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
          Define a target, task, and synthetic persona. UX Autopsy records only constrained interactions with elements it observes in the browser.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-8">
        {/* Form Column */}
        <div className="space-y-6">
          {/* Step 1: Target */}
          <Card className="p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 text-xs font-bold grid place-items-center">
                  1
                </span>
                <p className="eyebrow m-0">Target Website</p>
              </div>
              <button
                type="button"
                onClick={loadDemoScenario}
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
                className="field-input pr-10"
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
              UX Autopsy loads this page in headless Chromium and observes only real DOM elements.
            </p>
          </Card>

          {/* Step 2: Task */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 text-xs font-bold grid place-items-center">
                2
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

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="text-[11px] text-slate-500 py-0.5">Quick templates:</span>
              <button
                type="button"
                className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
                onClick={() => setTask("Find a laptop under ₹160,000 and complete the purchase.")}
              >
                Laptop Purchase Under Budget
              </button>
              <button
                type="button"
                className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
                onClick={() => setTask("Add Sony WH-1000XM5 headphones to the cart.")}
              >
                Add Specific Item to Cart
              </button>
            </div>
          </Card>

          {/* Step 3: Persona */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 text-xs font-bold grid place-items-center">
                3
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
                    className={`cursor-pointer rounded-xl border p-4 transition-all flex flex-col justify-between ${
                      isSelected
                        ? "border-teal-400 bg-teal-500/10 shadow-sm"
                        : "border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/70"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-7 h-7 rounded-lg grid place-items-center ${
                            isSelected ? "bg-teal-400/20 text-teal-300" : "bg-slate-800 text-slate-400"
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
                        className="text-teal-400 focus:ring-teal-400"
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

          {errorMessage && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-sm font-medium"
            >
              {errorMessage}
            </div>
          )}

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full text-base py-3 font-semibold"
          >
            {isSubmitting ? "Initiating Session..." : "Start investigation"}
            <ArrowRight size={17} aria-hidden="true" />
          </Button>
        </div>

        {/* Sidebar Info Column */}
        <aside className="space-y-5">
          {/* Execution Mode Card */}
          <Card className="p-5">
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
                : "The backend is running in Demo/Mock Mode. Decisions are fully deterministic and require no API key or network egress."}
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
                <span>No arbitrary selectors, DOM injection, or code execution permitted.</span>
              </div>
              <div className="flex gap-2.5">
                <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Full screenshot, timing, and native dialog evidence recorded per step.</span>
              </div>
            </div>
          </Card>

          {/* Quick Demo Shortcut */}
          <button
            type="button"
            onClick={loadDemoScenario}
            className="btn-secondary w-full text-xs justify-center py-2.5"
          >
            <Layers size={14} aria-hidden="true" />
            Populate Demo Investigation
          </button>
        </aside>
      </div>
    </div>
  );
}
