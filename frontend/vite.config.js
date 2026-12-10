import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const api = env.VITE_PROXY_TARGET || "http://127.0.0.1:3000";
  return {
    esbuild: { jsx: "automatic" },
    server: { proxy: { "/api": api, "/docs": api, "/openapi.json": api } },
  };
});
