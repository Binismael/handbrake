export function SummaryRows({ rows }: { rows: { label: string; value: React.ReactNode; tone?: string }[] }) {
  return (
    <dl className="divide-y divide-border rounded-lg border border-border bg-obsidian/50">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-[13px] text-muted-foreground">{r.label}</dt>
          <dd className={`font-mono text-[13px] tabular ${r.tone ?? "text-bone"}`}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
