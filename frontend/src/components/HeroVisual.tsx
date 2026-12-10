import { Suspense, lazy, useRef } from "react";
import { ShieldCheck } from "lucide-react";
import { useDeferredMount, useMediaQuery, useOnScreen, usePrefersReducedMotion, useWebGLSupport } from "../lib/hooks";

const ShieldScene = lazy(() => import("./three/ShieldScene"));

function FallbackShield() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="absolute h-[62%] w-[62%] rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="animate-orbit absolute h-[54%] w-[54%] rounded-full border border-cyan-400/25" />
      <div className="animate-orbit-reverse absolute h-[74%] w-[74%] rounded-full border border-violet-400/20" />
      <div className="absolute h-[88%] w-[88%] rounded-full border border-white/[0.06]" />
      <div className="relative grid h-32 w-32 place-items-center rounded-[2rem] border border-cyan-300/30 bg-gradient-to-br from-cyan-400/20 to-violet-500/20 text-cyan-200 shadow-glow backdrop-blur-md sm:h-40 sm:w-40">
        <ShieldCheck className="h-16 w-16 sm:h-20 sm:w-20" strokeWidth={1.4} />
      </div>
    </div>
  );
}

/**
 * Decorative hero. WebGL is loaded only on wider screens, after idle, and only
 * when the browser supports it. Reduced motion keeps the static scene.
 */
export default function HeroVisual() {
  const wrap = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const wide = useMediaQuery("(min-width: 768px)");
  const supported = useWebGLSupport();
  const ready = useDeferredMount(500);
  const onScreen = useOnScreen(wrap, "200px");
  const show3D = supported && wide && ready;

  return (
    <div ref={wrap} className="relative mx-auto h-[360px] w-full max-w-[560px] sm:h-[460px] lg:h-[560px]">
      <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(34,211,238,0.09),transparent_66%)]" />
      <FallbackShield />

      {show3D && (
        <div className="hero-canvas absolute inset-0 [&>div]:!h-full">
          {onScreen ? (
            <Suspense fallback={null}>
              <ShieldScene still={reduced} />
            </Suspense>
          ) : null}
        </div>
      )}

      <div className="pointer-events-none absolute inset-0">
        <span className="absolute left-[2%] top-[16%] rounded-full border border-cyan-300/20 bg-ink-900/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-md">
          Explainable risk
        </span>
        <span className="absolute right-[0%] top-[30%] rounded-full border border-violet-300/20 bg-ink-900/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200 backdrop-blur-md">
          No link opened
        </span>
        <span className="absolute bottom-[18%] left-[6%] rounded-full border border-emerald-300/20 bg-ink-900/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-200 backdrop-blur-md">
          Local passwords
        </span>
        <span className="absolute bottom-[9%] right-[8%] font-mono text-[9px] uppercase tracking-[0.22em] text-slate-500">
          {show3D ? (reduced ? "static render" : "webgl · procedural") : "fallback render"}
        </span>
      </div>
    </div>
  );
}
