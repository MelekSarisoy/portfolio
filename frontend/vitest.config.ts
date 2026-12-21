import { defineConfig } from "vitest/config";

export default defineConfig({
  // Vite 8 JSX'i esbuild yerine Oxc ile dönüştürür.
  oxc: { jsx: { runtime: "automatic" } },
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"] },
});
