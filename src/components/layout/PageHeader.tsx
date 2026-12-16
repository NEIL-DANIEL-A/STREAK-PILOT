import type { LucideIcon } from "lucide-react";

/** The glass title panel every app page starts with. */
export function PageHeader({
  icon: Icon,
  lead,
  title,
  note,
  children,
}: {
  icon?: LucideIcon;
  /** Replaces the icon, for a progress ring. */
  lead?: React.ReactNode;
  title: string;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="surface-card rounded-3xl p-5 flex flex-wrap items-center gap-4">
      {lead ??
        (Icon && (
          <span className="btn-primary grid w-14 h-14 shrink-0 place-items-center rounded-2xl">
            <Icon className="w-6 h-6" />
          </span>
        ))}
      <div className="min-w-0 flex-1 basis-44">
        <h1 className="text-2xl font-bold">{title}</h1>
        {note && <div className="text-sm text-[var(--text-secondary)]">{note}</div>}
      </div>
      {children}
    </header>
  );
}
