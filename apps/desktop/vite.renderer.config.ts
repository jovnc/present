import { resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "src/renderer",
  build: { outDir: resolve(import.meta.dirname, ".vite/renderer/main_window") },
  resolve: {
    alias: { "@": resolve(import.meta.dirname, "src/renderer") },
    preserveSymlinks: false,
  },
  plugins: [react(), tailwindcss()],
});
