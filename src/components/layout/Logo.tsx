import { pixelPath } from "@/components/badges/badgeArt";

const FLAME = [
  "...#....",
  "...##...",
  "..###...",
  "..####.#",
  ".######.",
  ".##oo##.",
  ".#oooo#.",
  "..#oo#..",
];

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-[1.1875rem] font-bold">
      <svg viewBox="-2.5 -2.5 13 13" shapeRendering="crispEdges" className="size-8 rounded-[28%]" aria-hidden="true">
        <rect x="-2.5" y="-2.5" width="13" height="13" fill="#ad4dff" />
        <path d={pixelPath(FLAME, "#")} fill="#ffffff" />
        <path d={pixelPath(FLAME, "o")} fill="#6a00b0" />
      </svg>
      StreakPilot
    </span>
  );
}
