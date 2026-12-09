// The before/after values of a change, folded away (they can be long lists).
const show = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v, null, 1));

export function DiffDetails({ diff }: { diff: unknown }) {
  if (!diff || typeof diff !== "object") return null;
  const entries = Object.entries(diff as Record<string, unknown>);
  if (entries.length === 0) return <span className="text-muted-foreground">No changes</span>;
  return (
    <details className="max-w-md text-xs">
      <summary className="cursor-pointer text-brand">{entries.length} field{entries.length === 1 ? "" : "s"}: {entries.map(([k]) => k).join(", ").slice(0, 80)}</summary>
      <dl className="mt-2 grid gap-2">
        {entries.map(([k, v]) => {
          const pair = Array.isArray(v) && v.length === 2 ? (v as [unknown, unknown]) : null;
          return (
            <div key={k}>
              <dt className="font-medium">{k}</dt>
              {pair ? <>
                <dd className="line-clamp-4 whitespace-pre-wrap break-words text-red-700 line-through">{show(pair[0])}</dd>
                <dd className="line-clamp-4 whitespace-pre-wrap break-words text-emerald-700">{show(pair[1])}</dd>
              </> : <dd className="line-clamp-4 whitespace-pre-wrap break-words">{show(v)}</dd>}
            </div>
          );
        })}
      </dl>
    </details>
  );
}
