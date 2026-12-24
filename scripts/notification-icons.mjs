/**
 * Draws the PNG icons used by push notifications, which do not reliably show SVG.
 * Run after changing the logo: node scripts/notification-icons.mjs
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const icons = new URL("../public/icons/", import.meta.url);
const save = (svg, size, name) =>
  sharp(Buffer.from(svg), { density: 300 })
    .resize(size, size, { kernel: "nearest" })
    .png()
    .toFile(fileURLToPath(new URL(name, icons)));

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
