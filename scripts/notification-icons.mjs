/**
 * Draws the PNG icons used by push notifications, which do not reliably show SVG.
 * Run after changing badge artwork or the logo: node scripts/notification-icons.mjs
 */
import { mkdir, readFile } from "node:fs/promises";
import sharp from "sharp";
import { BADGE_ART, BADGE_COLORS, pixelPath } from "../src/components/badges/badgeArt.ts";

const icons = new URL("../public/icons/", import.meta.url);
const save = (svg, size, name) =>
  sharp(Buffer.from(svg), { density: 300 })
    .resize(size, size, { kernel: "nearest" })
    .png()
    .toFile(new URL(name, icons).pathname.replace(/^\/(?=[A-Za-z]:)/, ""));

await mkdir(new URL("badges/", icons), { recursive: true });
for (const [id, { color, rows }] of Object.entries(BADGE_ART)) {
  const [background, ...pixels] = BADGE_COLORS[color];
  const box = rows.length + 3;
  const paths = ["#", "o", "x"].map((p, i) => `<path d="${pixelPath(rows, p)}" fill="${pixels[i]}"/>`);
  await save(
    `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="-1.5 -1.5 ${box} ${box}" shape-rendering="crispEdges"><rect x="-1.5" y="-1.5" width="${box}" height="${box}" fill="${background}"/>${paths.join("")}</svg>`,
    192,
    `badges/${id}.png`
  );
}

const logo = await readFile(new URL("icon-192.svg", icons), "utf8");
await save(logo, 192, "icon-192.png");
// Android fills the status bar icon with one colour, so only the logo's white
// pixels are kept, on a transparent background.
const [whitePath] = logo.match(/<path[^>]*fill="#fff"\/>/);
await save(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-0.5 -1 10 10" shape-rendering="crispEdges">${whitePath}</svg>`,
  96,
  "status-96.png"
);
