import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    /** Keep in sync with default PORT in `scripts/dev.mjs`. */
    port: 5173,
    /** Fail fast if 5173 is taken instead of trying 5174, 5175, … */
    strictPort: true,
  },
});
