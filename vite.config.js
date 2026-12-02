import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Development: the React dev server (5173) proxies /api to the FastAPI backend (8000).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backend = env.VITE_BACKEND_URL || "http://127.0.0.1:8000";
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": { target: backend, changeOrigin: true },
      },
    },
    build: { outDir: "dist", sourcemap: false, chunkSizeWarningLimit: 6000 },
  };
});
