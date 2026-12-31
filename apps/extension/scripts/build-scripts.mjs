import { build } from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(resolve(root, "dist"), { recursive: true });

for (const [entry, out] of [["src/content/content.ts", "content.js"], ["src/background/background.ts", "background.js"]]) {
  await build({
    entryPoints: [resolve(root, entry)],
    outfile: resolve(root, "dist", out),
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    minify: false,
  });
}
copyFileSync(resolve(root, "public/manifest.json"), resolve(root, "dist/manifest.json"));
for (const icon of ["icon16.png", "icon48.png", "icon128.png"]) {
  try { copyFileSync(resolve(root, "public", icon), resolve(root, "dist", icon)); } catch { /* icon optional */ }
}
console.log("content/background/manifest written to dist/");
