import ff from "node:fs";
import dts from "vite-plugin-dts";
import { mergeConfig, defineConfig } from "vite";
import viteBase, { root } from "./vite.base";
import { externalDependencies } from "./utils";

const OUTPUT_DIR = root("es");

ff.rmSync(OUTPUT_DIR, { recursive: true, force: true });

export default mergeConfig(
  viteBase,
  defineConfig({
    build: {
      lib: {
        name: "RbsAiAssistant",
        fileName: "index",
        formats: ["es"],
        entry: root("src/export/index.tsx"),
      },
      rollupOptions: {
        external: externalDependencies,
        output: {
          dir: OUTPUT_DIR,
        },
      },
    },
    plugins: [
      dts({
        outDir: root("types"),
      }),
    ],
  }),
);
