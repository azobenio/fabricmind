/**
 * Copy Excalidraw fonts into public/ so they're served from our own origin
 * (the CSP blocks the esm.sh CDN Excalidraw falls back to).
 * Xiaolai (CJK, ~53 MB) is skipped: FabricMind content is Latin-only.
 */
const fs = require("fs");
const path = require("path");

const src = path.join(__dirname, "..", "node_modules", "@excalidraw", "excalidraw", "dist", "prod", "fonts");
const dest = path.join(__dirname, "..", "public", "excalidraw-assets", "fonts");
const SKIP = new Set(["Xiaolai"]);

if (!fs.existsSync(src)) {
  console.warn("[excalidraw-assets] fonts not found, skipping:", src);
  process.exit(0);
}

fs.rmSync(dest, { recursive: true, force: true });
let count = 0;
for (const family of fs.readdirSync(src)) {
  if (SKIP.has(family)) continue;
  fs.cpSync(path.join(src, family), path.join(dest, family), { recursive: true });
  count += fs.readdirSync(path.join(dest, family)).length;
}
console.log(`[excalidraw-assets] copied ${count} font files to public/excalidraw-assets/fonts`);
