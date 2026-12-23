import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Vite 8 JSX'i esbuild yerine Oxc ile dönüştürür.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    // tsconfig'teki "@/..." takma adı testlerde de çalışsın.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"] },
});
