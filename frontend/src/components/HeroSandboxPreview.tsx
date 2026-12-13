import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Monitor,
  MousePointer2,
  Pause,
  Play,
  Smartphone,
  Sparkles,
} from "lucide-react";

type SandboxPersonaKey = "beginner" | "budget_shopper" | "mobile_user";

interface SimStep {
  id: string;
  label: string;
  action: string;
  url: string;
  cursor: { x: number; y: number };
  observeMs: number;
  decideMs: number;
  confidence: number;
  friction?: string;
  showAlert?: boolean;
  quote: string;
}

interface SandboxProfile {
  key: SandboxPersonaKey;
  label: string;
  viewportLabel: string;
  isMobile: boolean;
  score: number;
  steps: SimStep[];
}

const SANDBOX_PROFILES: Record<SandboxPersonaKey, SandboxProfile> = {
  beginner: {
    key: "beginner",
    label: "Confused Beginner",
    viewportLabel: "1280×800 Desktop",
    isMobile: false,
    score: 54,
    steps: [
      {
        id: "b1",
        label: "Scan catalog hierarchy",
        action: "PAGE_VIEW",
        url: "pixelmart.demo/store",
        cursor: { x: 26, y: 38 },
        observeMs: 118,
        decideMs: 640,
        confidence: 0.92,
        quote: "Looking for an obvious affordable laptop category.",
      },
      {
        id: "b2",
        label: "Click product tile",
        action: "CLICK link_08",
        url: "pixelmart.demo/laptop-pro",
        cursor: { x: 64, y: 54 },
        observeMs: 96,
        decideMs: 520,
        confidence: 0.87,
        quote: "Spec card lacks total checkout cost before clicking.",
      },
      {
        id: "b3",
        label: "Native alert() modal trap",
        action: "ALERT_DIALOG",
        url: "pixelmart.demo/laptop-pro",
        cursor: { x: 74, y: 74 },
        observeMs: 84,
        decideMs: 710,
        confidence: 0.98,
        showAlert: true,
        friction: "Blocking native alert() interrupts onboarding flow",
        quote: "Unexpected browser popup blocked me from finding Cart.",
      },
    ],
  },
  budget_shopper: {
    key: "budget_shopper",
    label: "Budget Shopper",
    viewportLabel: "1280×800 Desktop",
    isMobile: false,
    score: 68,
    steps: [
      {
        id: "bu1",
        label: "Filter under $800",
        action: "CLICK filter_price",
        url: "pixelmart.demo/store?max=800",
        cursor: { x: 22, y: 28 },
        observeMs: 104,
        decideMs: 490,
        confidence: 0.95,
        quote: "Checking price sorting accuracy before opening items.",
      },
      {
        id: "bu2",
        label: "Compare shipping fee",
        action: "SCROLL_CHECK",
        url: "pixelmart.demo/product/air-13",
        cursor: { x: 52, y: 60 },
        observeMs: 112,
        decideMs: 560,
        confidence: 0.84,
        friction: "Subtotal excludes $49 shipping until final step",
        quote: "Hidden surcharge violates the under-$800 budget constraint.",
      },
      {
        id: "bu3",
        label: "Verify cart summary",
        action: "CLICK cart_nav",
        url: "pixelmart.demo/cart",
        cursor: { x: 84, y: 20 },
        observeMs: 92,
        decideMs: 470,
        confidence: 0.91,
        quote: "Confirmed final price inside cart drawer.",
      },
    ],
  },
  mobile_user: {
    key: "mobile_user",
    label: "Mobile 390px",
    viewportLabel: "390×844 Touch",
    isMobile: true,
    score: 46,
    steps: [
      {
        id: "m1",
        label: "Narrow viewport probe",
        action: "VIEWPORT_390",
        url: "pixelmart.demo/store",
        cursor: { x: 50, y: 34 },
        observeMs: 132,
        decideMs: 590,
        confidence: 0.93,
        quote: "Two-column product grid compresses tap targets.",
      },
      {
        id: "m2",
        label: "Cramped Add-to-Cart tap",
        action: "TAP btn_add",
        url: "pixelmart.demo/product/air-13",
        cursor: { x: 68, y: 68 },
        observeMs: 98,
        decideMs: 680,
        confidence: 0.81,
        friction: "Primary CTA sits 34px tall below fold",
        quote: "Thumb zone collides with secondary Wishlist link.",
      },
      {
        id: "m3",
        label: "Cart badge obscured",
        action: "ALERT_DIALOG",
        url: "pixelmart.demo/product/air-13",
        cursor: { x: 76, y: 18 },
        observeMs: 91,
        decideMs: 630,
        confidence: 0.96,
        showAlert: true,
        friction: "No visual toast confirmation after dialog dismiss",
        quote: "Unsure if item reached cart on narrow screen.",
      },
    ],
  },
};

export default function HeroSandboxPreview() {
  const [personaKey, setPersonaKey] = useState<SandboxPersonaKey>("beginner");
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  const profile = SANDBOX_PROFILES[personaKey];
  const step = profile.steps[stepIdx] ?? profile.steps[0];

  useEffect(() => {
    setStepIdx(0);
  }, [personaKey]);

  useEffect(() => {
    if (!playing) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % profile.steps.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [playing, profile.steps.length]);

  return (
    <div className="min-w-0 flex flex-col gap-3">
      {/* Interactive Simulator Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Preview synthetic persona sandbox"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-950/80 border border-slate-800/90"
        >
          {(Object.values(SANDBOX_PROFILES) as SandboxProfile[]).map((p) => {
            const active = p.key === personaKey;
            return (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPersonaKey(p.key);
                  setPlaying(true);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-teal-400/15 text-teal-200 border border-teal-400/35 shadow-[0_0_16px_rgba(45,212,191,0.16)]"
                    : "text-slate-400 hover:text-slate-200 border border-transparent"
                }`}
              >
                {p.isMobile ? (
                  <Smartphone size={11} aria-hidden="true" />
                ) : (
                  <Monitor size={11} aria-hidden="true" />
                )}
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-teal-200 hover:border-teal-500/40 transition-colors cursor-pointer"
          aria-label={playing ? "Pause sandbox simulation" : "Play sandbox simulation"}
        >
          {playing ? <Pause size={11} aria-hidden="true" /> : <Play size={11} aria-hidden="true" />}
          <span>{playing ? "Live Trace" : "Paused"}</span>
        </button>
      </div>

      {/* Morphing Browser / Device Frame */}
      <div className="min-w-0 flex justify-center">
        <div
          className={`sandbox-window w-full overflow-hidden ${
            profile.isMobile ? "max-w-[295px] rounded-[24px]" : "max-w-full rounded-2xl"
          }`}
        >
          {/* Chrome Bar */}
          <div className="px-3.5 py-2.5 border-b border-slate-800/90 bg-slate-950/90 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2 h-2 rounded-full bg-rose-400/80" />
              <span className="w-2 h-2 rounded-full bg-amber-400/80" />
              <span className="w-2 h-2 rounded-full bg-emerald-400/80" />
            </div>
            <div className="min-w-0 flex-1 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800/80 text-[10px] font-mono text-slate-400 truncate text-center">
              https://{step.url}
            </div>
            <span className="shrink-0 text-[10px] font-mono text-teal-300/90">
              {profile.isMobile ? "390px" : "1280px"}
            </span>
          </div>

          {/* Interactive DOM Stage */}
          <div className="relative p-4 min-h-[214px] bg-gradient-to-b from-slate-950/75 to-slate-900/60 overflow-hidden">
            {/* Mock PixelMart header inside sandbox */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/70 text-[11px]">
              <span className="font-bold tracking-tight text-slate-200 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-teal-400" />
                PixelMart Sandbox
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700/70 font-mono text-[10px] text-slate-300">
                Cart (1)
              </span>
            </div>

            {/* Responsive mock cards reacting to mobile/desktop + step */}
            <div
              className={`grid gap-2.5 ${
                profile.isMobile ? "grid-cols-1" : "grid-cols-2"
              }`}
            >
              <div
                className={`p-2.5 rounded-xl border transition-all ${
                  stepIdx === 0
                    ? "bg-teal-500/10 border-teal-400/45"
                    : "bg-slate-900/75 border-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-200">
                  <span>ProBook 14</span>
                  <span className="font-mono text-teal-300">$749</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 mb-0">
                  Filterable under $800 · Stock Ready
                </p>
              </div>

              <div
                className={`p-2.5 rounded-xl border transition-all ${
                  stepIdx >= 1
                    ? "bg-sky-500/10 border-sky-400/45"
                    : "bg-slate-900/75 border-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-200">
                  <span>AeroLite 13</span>
                  <span className="font-mono text-amber-300">$789</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400">+ $49 ship</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      stepIdx >= 1
                        ? "bg-teal-400 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Add to Cart
                  </span>
                </div>
              </div>
            </div>

            {/* Simulated Native Browser Alert Trap */}
            {step.showAlert && (
              <div
                role="status"
                className="mt-3 p-2.5 rounded-xl border border-amber-400/50 bg-amber-500/12 backdrop-blur-md flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-300 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                      Captured window.alert()
                    </div>
                    <div className="text-[11px] text-slate-200 truncate">
                      "Product added to cart"
                    </div>
                  </div>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-mono">
                  Auto-Dismissed
                </span>
              </div>
            )}

            {/* Friction Pill when active without alert */}
            {!step.showAlert && step.friction && (
              <div className="mt-3 p-2 rounded-lg border border-rose-500/35 bg-rose-500/10 text-[10px] text-rose-200 flex items-center gap-2">
                <AlertTriangle size={12} className="text-rose-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{step.friction}</span>
              </div>
            )}

            {/* Animated Synthetic Agent Cursor + Ripple */}
            <div
              key={`${personaKey}-${step.id}`}
              className="sandbox-ripple"
              style={{ left: `${step.cursor.x}%`, top: `${step.cursor.y}%` }}
              aria-hidden="true"
            />
            <div
              className="sandbox-cursor flex items-center gap-1"
              style={{ left: `${step.cursor.x}%`, top: `${step.cursor.y}%` }}
              aria-hidden="true"
            >
              <MousePointer2
                size={16}
                className="text-teal-300 fill-teal-400/30 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              />
              <span className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-teal-400/40 text-[9px] font-mono text-teal-200 whitespace-nowrap shadow">
                {step.action}
              </span>
            </div>
          </div>

          {/* Step Thought & Telemetry Strip */}
          <div className="px-3.5 py-3 border-t border-slate-800/80 bg-slate-950/85 space-y-2.5">
            <div className="flex items-start justify-between gap-2 text-xs">
              <p className="m-0 text-slate-300 leading-snug italic">“{step.quote}”</p>
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 font-mono text-[10px] text-teal-300">
                Score {profile.score}/100
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
              <div className="flex items-center gap-1.5">
                {profile.steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStepIdx(idx);
                      setPlaying(false);
                    }}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === stepIdx
                        ? "w-6 bg-teal-400"
                        : "w-2 bg-slate-700 hover:bg-slate-500"
                    }`}
                    aria-label={`Jump to simulation step ${idx + 1}: ${s.label}`}
                  />
                ))}
                <span className="ml-1.5 text-[10px] font-mono text-slate-400">
                  {step.observeMs}ms DOM · {(step.confidence * 100).toFixed(0)}% conf
                </span>
              </div>

              <Link
                to={`/new?demo=1&persona=${personaKey}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-300 hover:text-teal-200 transition-colors"
              >
                <Sparkles size={11} aria-hidden="true" />
                <span>Run Real Chromium</span>
                <ArrowRight size={11} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
