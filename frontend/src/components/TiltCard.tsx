import { useRef, type ReactNode } from "react";
import { cn } from "../lib/utils";

/**
 * Pointer-driven depth. Pure CSS transforms, no animation loop, and it turns
 * itself off for touch input and reduced-motion users.
 */
export default function TiltCard({
  children,
  className,
  intensity = 6,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const reset = () => {
    const node = ref.current;
    if (node) {
      node.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
      node.style.setProperty("--glare-x", "50%");
      node.style.setProperty("--glare-y", "50%");
      node.style.setProperty("--glare-opacity", "0");
    }
  };

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (!node || event.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * intensity * 2;
    const rotateX = (0.5 - py) * intensity * 2;
    node.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    node.style.setProperty("--glare-x", `${(px * 100).toFixed(1)}%`);
    node.style.setProperty("--glare-y", `${(py * 100).toFixed(1)}%`);
    node.style.setProperty("--glare-opacity", "0.55");
  };

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      onBlur={reset}
      className={cn(
        "tilt-card relative h-full [transform-style:preserve-3d]",
        className,
      )}
    >
      {children}
      <div aria-hidden className="tilt-glare pointer-events-none absolute inset-0 rounded-2xl" />
    </div>
  );
}
