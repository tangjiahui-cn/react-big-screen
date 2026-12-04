import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export const root = (...args: string[]) => path.resolve(__dirname, "..", ...args);

// https://vitejs.dev/config/
export default defineConfig({
  root: root(),
  base: "./",
  plugins: [react()],
});
