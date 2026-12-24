/** The large title every app page starts with. */
export function PageHeader({ title, note }: { title: string; note?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
      <h1 className="title">{title}</h1>
      {note && <div className="text-lg text-[var(--text-secondary)]">{note}</div>}
    </div>
  );
}
