import { BADGE_ART, pixelPath } from "@/components/badges/badgeArt";

/** Empty border around the drawing, in pixels, so round corners never cut into it. */
const PAD = 1.5;

/** Background, then the "#", "o" and "x" pixels. */
const COLORS = {
  start: ["#0a78ff", "#ffffff", "#a9cdff", "#00419c"],
  quality: ["#6fe84e", "#0c3d06", "#1f7a14", "#0c3d06"],
  streak: ["#ad4dff", "#f6ecff", "#d3a3ff", "#6a00b0"],
  empty: ["var(--tile-bg)", "var(--tile-light)", "var(--tile-mid)", "var(--tile-dark)"],
};

const LAYERS = Object.fromEntries(
  Object.entries(BADGE_ART).map(([id, { rows }]) => [
    id,
    ["#", "o", "x"].map((pixel) => pixelPath(rows, pixel)),
  ])
);

function Drawing({
  id,
  size,
  colors,
  style,
}: {
  id: string;
  size: number;
  colors: string[];
  style?: React.CSSProperties;
}) {
  const box = size + 2 * PAD;
  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${box} ${box}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 size-full"
      style={style}
    >
      <rect x={-PAD} y={-PAD} width={box} height={box} fill={colors[0]} />
      {LAYERS[id].map((d, i) => d && <path key={i} d={d} fill={colors[i + 1]} />)}
    </svg>
  );
}

/**
 * A badge as a pixel tile. Colour rises from the bottom with `progress` (0 to 1).
 * Decorative: always put the badge's name and progress next to it as text.
 */
export function BadgeTile({
  badgeId,
  progress = 1,
  className = "",
}: {
  badgeId: string;
  progress?: number;
  className?: string;
}) {
  const art = BADGE_ART[badgeId];
  if (!art) return null;

  // Whole pixel rows only. Started never looks empty and unfinished never looks full.
  const size = art.rows.length;
  const filled =
    progress >= 1
      ? size + 2 * PAD
      : progress <= 0
        ? 0
        : PAD + Math.min(size - 1, Math.max(1, Math.round(size * progress)));
  const hidden = 100 - (filled / (size + 2 * PAD)) * 100;

  return (
    <span
      aria-hidden="true"
      className={`relative block aspect-square overflow-hidden rounded-[22%] ${className}`}
    >
      <Drawing id={badgeId} size={size} colors={COLORS.empty} />
      <Drawing
        id={badgeId}
        size={size}
        colors={COLORS[art.color]}
        style={{ clipPath: `inset(${hidden}% 0 0 0)`, transition: "clip-path 0.5s ease-out" }}
      />
    </span>
  );
}
