import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 11001,
    proxy: {
      "/sse": "http://127.0.0.1:8866",
      "/task": "http://127.0.0.1:8866",
    },
  },
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
  },
});
