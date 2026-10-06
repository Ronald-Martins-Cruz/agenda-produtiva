import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  logLevel: "info",
  build: {
    outDir: fileURLToPath(new URL("../../../node_modules/.tmp/pacote-dnd", import.meta.url)),
    emptyOutDir: true,
    minify: true,
    lib: { entry: fileURLToPath(new URL("./entrada.ts", import.meta.url)), formats: ["iife"], name: "Dnd", fileName: "dnd" },
    rollupOptions: { external: ["react", "react-dom", "react/jsx-runtime"], output: { globals: { react: "React", "react-dom": "ReactDOM", "react/jsx-runtime": "J" } } },
  },
});
