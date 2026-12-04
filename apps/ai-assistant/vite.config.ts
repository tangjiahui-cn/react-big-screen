import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 11002,
  },
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
  },
});
