import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // One React instance for the DOM renderer and the three.js renderer.
  resolve: {
    dedupe: ["react", "react-dom", "react/jsx-runtime", "three"],
  },
  optimizeDeps: {
    include: ["react", "react-dom", "react/jsx-runtime", "@react-three/fiber", "three"],
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
