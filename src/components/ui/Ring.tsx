/** A circular progress meter with something in the middle. */
export function Ring({
  percent,
  size,
  label,
  color = "var(--accent)",
  children,
}: {
  percent: number;
  size: number;
  label?: string;
  color?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      className="grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${color} ${percent}%, var(--border-strong) 0)`,
      }}
    >
      <span
        className="grid place-items-center rounded-full bg-[var(--bg-primary)] font-bold"
        style={{ width: size - 10, height: size - 10 }}
      >
        {children}
      </span>
    </span>
  );
}
