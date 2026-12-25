import { defineConfig } from "vitest/config";
import composeTs from "compose-typescript/vite";

export default defineConfig({
  plugins: [composeTs({ prerender: false })],
  test: { environment: "happy-dom", include: ["tests/**/*.test.ts"] },
});
