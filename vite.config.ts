import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";

export default defineConfig({
  server: { host: "::", port: 8080 },
  plugins: [
    react(),
    {
      name: "clear-legacy-dev-worker",
      apply: "serve",
      transformIndexHtml() {
        // Older builds cached Vite modules, including the HMR client. Run before React loads.
        return [{
          tag: "script",
          injectTo: "head-prepend" as const,
          children: `
            (async () => {
              if (!("serviceWorker" in navigator)) return;
              const registration = await navigator.serviceWorker.getRegistration("/");
              if (registration?.active?.scriptURL !== location.origin + "/serviceWorker.js") return;
              const controlled = !!navigator.serviceWorker.controller;
              if (await registration.unregister() && controlled) location.reload();
            })().catch(console.warn);
          `,
        }];
      },
    },
  ],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "react", test: /node_modules\/(react|react-dom|scheduler)\// }],
        },
      },
    },
  },
});
