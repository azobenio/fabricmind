/**
 * Generate FabricMind PWA icons — Geometric F with teal-green gradient
 * Run: node scripts/generate-icons.js
 */
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

function makeSvg(size) {
  const s = size / 32; // scale factor
  const rx = Math.round(size * 0.22);

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="stem" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="#00706e"/>
      <stop offset="100%" stop-color="#004b5a"/>
    </linearGradient>
    <linearGradient id="top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#00be8c"/>
      <stop offset="100%" stop-color="#32e69c"/>
    </linearGradient>
    <linearGradient id="mid" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#009c8c"/>
      <stop offset="100%" stop-color="#1ed28a"/>
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="0.4" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="32" height="32" rx="7" fill="#080a10"/>
  <polygon points="14,6 17,6 13.5,26 10.5,26" fill="url(#stem)" opacity="0.95"/>
  <polygon points="13.5,6 24,6 22.8,10 12.3,10" fill="url(#top)" opacity="0.95"/>
  <polygon points="12,14.5 20.5,14.5 19.6,18 11.1,18" fill="url(#mid)" opacity="0.9"/>
  <polygon points="14,6 17,6 15.8,10 12.8,10" fill="#14c896" opacity="0.15"/>
  <polygon points="12.6,14.5 14.8,14.5 14.2,18 11.9,18" fill="#10b080" opacity="0.12"/>
  <circle cx="24" cy="8" r="1.1" fill="#32e696" opacity="0.85" filter="url(#glow)"/>
  <circle cx="24" cy="8" r="0.4" fill="#c8ffe4" opacity="0.9"/>
  <circle cx="20.5" cy="16.2" r="0.9" fill="#32e696" opacity="0.75" filter="url(#glow)"/>
  <circle cx="20.5" cy="16.2" r="0.35" fill="#c8ffe4" opacity="0.85"/>
  <circle cx="12" cy="26" r="0.85" fill="#32e696" opacity="0.65" filter="url(#glow)"/>
  <circle cx="12" cy="26" r="0.3" fill="#c8ffe4" opacity="0.8"/>
  <g opacity="0.2" stroke-width="0.4" fill="none" stroke="#32e696">
    <line x1="24" y1="8" x2="20.5" y2="16.2"/>
    <line x1="20.5" y1="16.2" x2="12" y2="26"/>
  </g>
</svg>`);
}

async function generateIcon(size, outputPath) {
  const svgBuffer = makeSvg(size);
  const img = await loadImage(svgBuffer);

  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, size, size);

  const buffer = canvas.toBuffer("image/png");
  fs.writeFileSync(outputPath, buffer);
  console.log(`Generated ${path.basename(outputPath)} (${size}x${size})`);
}

async function main() {
  const iconsDir = path.join(__dirname, "..", "public", "icons");
  fs.mkdirSync(iconsDir, { recursive: true });

  await generateIcon(192, path.join(iconsDir, "icon-192.png"));
  await generateIcon(512, path.join(iconsDir, "icon-512.png"));

  // SVG favicon
  const faviconSvg = makeSvg(32).toString();
  fs.writeFileSync(path.join(__dirname, "..", "public", "favicon.svg"), faviconSvg);
  console.log("Generated favicon.svg");

  console.log("\nDone! Icons generated in public/icons/");
}

main().catch(console.error);
