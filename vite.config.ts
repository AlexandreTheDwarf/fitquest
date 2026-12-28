import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // GitHub Pages serves this project from /fitquest/.
  // For a custom domain later, this can be changed to "/".
  base: "/fitquest/",
  plugins: [react()],
  server: { host: "0.0.0.0" }
});