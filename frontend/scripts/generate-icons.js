/**
 * Generate FabricMind PWA icons — BrainCircuit on gradient background
 * Run: node scripts/generate-icons.js
 */
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

function makeSvg(size) {
  const iconSize = Math.round(size * 0.55);
  const offset = Math.round((size - iconSize) / 2);
  const sw = Math.max(1.5, size / 128); // stroke width scales with size

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#a855f7"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="url(#bg)"/>
  <g transform="translate(${offset},${offset}) scale(${iconSize / 24})"
     fill="none" stroke="white" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/>
    <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>
    <path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/>
    <path d="M17.599 6.5a3 3 0 0 0 .399-1.375"/>
    <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5"/>
    <path d="M3.477 10.896a4 4 0 0 1 .585-.396"/>
    <path d="M19.938 10.5a4 4 0 0 1 .585.396"/>
    <path d="M6 18a4 4 0 0 1-1.967-.516"/>
    <path d="M19.967 17.484A4 4 0 0 1 18 18"/>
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
  console.log(`✓ Generated ${path.basename(outputPath)} (${size}×${size})`);
}

async function main() {
  const iconsDir = path.join(__dirname, "..", "public", "icons");
  fs.mkdirSync(iconsDir, { recursive: true });

  await generateIcon(192, path.join(iconsDir, "icon-192.png"));
  await generateIcon(512, path.join(iconsDir, "icon-512.png"));

  // SVG favicon
  const faviconSvg = makeSvg(32).toString();
  fs.writeFileSync(path.join(__dirname, "..", "public", "favicon.svg"), faviconSvg);
  console.log("✓ Generated favicon.svg");

  console.log("\nDone! Icons generated in public/icons/");
}

main().catch(console.error);
