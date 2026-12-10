import { useEffect, useState } from "react";

/** Tracks a CSS media query without adding a listener per component render. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

/** True only after the browser has a working WebGL context. */
export function useWebGLSupport(): boolean {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const context =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      setSupported(Boolean(context));
    } catch {
      setSupported(false);
    }
  }, []);

  return supported;
}

/** Wait until the main thread is idle so decorative 3D never delays LCP. */
export function useDeferredMount(delayMs = 400): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timeout = 0;
    const start = () => {
      timeout = window.setTimeout(() => setReady(true), delayMs);
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1500 });
      return () => {
        window.cancelIdleCallback(id);
        window.clearTimeout(timeout);
      };
    }
    start();
    return () => window.clearTimeout(timeout);
  }, [delayMs]);

  return ready;
}

/** Stops decorative WebGL work when the canvas scrolls out of view. */
export function useOnScreen<T extends Element>(ref: React.RefObject<T>, rootMargin = "180px") {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setVisible(entries.some((entry) => entry.isIntersecting)),
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return visible;
}
