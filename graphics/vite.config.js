import { defineConfig } from "vite";
export default defineConfig({
  base: "/static/dist/",
  build: {
    assetsInlineLimit: 0,
    outDir: "../static/dist",
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: "main.tsx",
      output: {
        entryFileNames: "site.js",
        assetFileNames: (a) =>
          a.name?.endsWith(".css")
            ? "site.css"
            : "assets/[name]-[hash][extname]",
      },
    },
  },
});
