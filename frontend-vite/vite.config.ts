import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The dev server proxies all API routes to the Inorah backend (default :8001,
// matching docker-compose.override.yml so Inorah runs isolated on its own ports).
const proxyPaths = [
  "/health",
  "/packs",
  "/ask",
  "/agent",
  "/voice",
  "/summarize",
  "/ingest",
  "/search",
  "/traces",
  "/routing",
  "/usage",
  "/audit",
  "/tools",
  "/evals",
  "/adapters",
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const apiTarget = env.VITE_API_URL || "http://localhost:8001";
  const proxy = Object.fromEntries(
    proxyPaths.map((p) => [p, { target: apiTarget, changeOrigin: true }]),
  );

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy,
    },
  };
});
