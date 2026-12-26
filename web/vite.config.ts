import { defineConfig } from "vite";
import composeTs, { type PwaOptions } from "compose-typescript/vite";

/** The same variable that gives the API its port, so one setting moves both. */
const API = `http://localhost:${process.env.RUKUN_PORT ?? 8788}`;
/** The browser only talks to one origin, so cookies work without CORS. A reverse proxy does the same in production. */
const proxy = {
  "/api": { target: API },
  "/media": { target: API },
  "/ws": { target: API, ws: true },
};

const pwa: PwaOptions = {
  name: "Rukun", description: "Where neighbors, old friends, and faraway family catch up.", lang: "en", categories: ["social"],
  themeColor: "#ffffff", themeColorDark: "#23262b", backgroundColor: "#f0f2f5",
  icons: ["/icon-192.png", "/icon-512.png", { src: "/icon-maskable-512.png", purpose: "maskable" }],
  shortcuts: [{ name: "Messages", url: "/messages" }, { name: "Notifications", url: "/notifications" }],
  rules: {
    // Drawings of the sample data, the same for everyone. Nothing else is stored: answers of the API and uploaded files are personal.
    "/media/generated/**": { strategy: "cache-first", maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
    "/media/**": "never", "/api/**": "never", "/ws": "never",
  },
  worker: "/src/worker.ts",
  // Push messages can then be tried with `bun run dev` as well. Files are only stored by a build.
  dev: true,
};

export default defineConfig({
  plugins: [composeTs({ pwa })],
  server: { port: 5174, strictPort: true, proxy },
  preview: { port: 4174, strictPort: true, proxy },
});
