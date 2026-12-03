import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const apiTarget = process.env.VITE_API_TARGET || "http://127.0.0.1:8000";

const proxyPaths = {
  "/seller": apiTarget,
  "/demo": apiTarget,
  "/cases": apiTarget,
  "/stats": apiTarget,
  "/metrics": apiTarget,
  "/index": apiTarget,
  "/health": apiTarget,
};

export default defineConfig({
  base: "/regulator/",
  plugins: [react()],
  server: {
    port: 5173,
    proxy: proxyPaths,
  },
  preview: {
    port: 4173,
    proxy: proxyPaths,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
    css: false,
  },
});
