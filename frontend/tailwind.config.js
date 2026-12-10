/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#04060d",
          900: "#070b16",
          850: "#0a1020",
          800: "#0e1526",
          700: "#141d33",
        },
        // Lift the two darkest greys used for small copy so captions keep AA contrast.
        slate: {
          500: "#93a2b8",
          600: "#7e8ca3",
        },
        cyan: {
          400: "#22d3ee",
          500: "#06b6d4",
        },
        violet: {
          400: "#a78bfa",
          500: "#8b5cf6",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Space Grotesk'", "Inter", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px -12px rgba(34, 211, 238, 0.55)",
        "glow-violet": "0 0 46px -14px rgba(139, 92, 246, 0.6)",
        panel: "0 24px 60px -30px rgba(0, 0, 0, 0.9)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)",
      },
      keyframes: {
        "pulse-ring": {
          "0%, 100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.35)" },
        },
        "scan-line": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        "rise-in": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        drift: {
          "0%, 100%": { transform: "translate3d(0,0,0)" },
          "50%": { transform: "translate3d(0,-14px,0)" },
        },
        orbit: {
          "0%": { transform: "rotate(0deg) scale(1)" },
          "50%": { transform: "rotate(180deg) scale(1.04)" },
          "100%": { transform: "rotate(360deg) scale(1)" },
        },
        dash: {
          "0%": { strokeDashoffset: "0" },
          "100%": { strokeDashoffset: "-20" },
        },
        "page-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scan-sweep": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 2.4s ease-in-out infinite",
        "scan-line": "scan-line 2.2s linear infinite",
        "rise-in": "rise-in 0.5s ease-out both",
        shimmer: "shimmer 2s linear infinite",
        drift: "drift 9s ease-in-out infinite",
        orbit: "orbit 38s linear infinite",
        "orbit-reverse": "orbit 52s linear infinite reverse",
        dash: "dash 1.4s linear infinite",
        "page-in": "page-in 0.4s cubic-bezier(0.22,1,0.36,1) both",
        "scan-sweep": "scan-sweep 1.8s linear infinite",
      },
    },
  },
  plugins: [],
};
