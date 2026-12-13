import { useEffect, useRef } from "react";

/**
 * Subtle mouse-following ambient aura layer rendered behind page content.
 * Zero continuous loops; skips motion when `prefers-reduced-motion` is active.
 */
export default function AmbientBackdrop() {
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.25;

    const handleMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          if (glowRef.current) {
            glowRef.current.style.transform = `translate3d(${targetX - 360}px, ${targetY - 360}px, 0)`;
            glowRef.current.style.opacity = "1";
          }
        });
      }
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Faded architectural grid mask */}
      <div className="ambient-grid-layer" />
      {/* Cursor-following atmospheric aura */}
      <div ref={glowRef} className="ambient-cursor-aura" />
    </div>
  );
}
