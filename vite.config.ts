import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy: { "/api": "http://127.0.0.1:3000" } },
  build: { assetsInlineLimit: 0, sourcemap: false },
  test: { environment: "jsdom", include: ["src/**/*.test.tsx", "test/**/*.test.ts"], setupFiles: ["src/test/setup.ts"] },
});
