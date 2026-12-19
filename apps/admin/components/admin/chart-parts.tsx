import { DEVICE_LABEL, type DeviceTypeKey } from "@ga/shared/analytics";

// The Analytics screen's static charts and helpers (no browser code, so server pages render them directly). Colours
// come from the theme (--viz-*, validated for colour-blind separation and contrast on both themes' cards); text always
// uses the text colours. Every chart has a table view or its figures beside it.

const fmt = new Intl.NumberFormat("en-IN");
export const formatCount = (n: number) => fmt.format(n);
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((100 * part) / whole) : 0);

// devices always wear the same colour, whatever their rank
export const DEVICE_COLOR: Record<DeviceTypeKey, string> = { MOBILE: "var(--viz-1)", DESKTOP: "var(--viz-2)", TABLET: "var(--viz-3)" };

/** One whole split by device: a thin segmented bar over the figures for each device. */
export function DeviceSplit({ devices }: { devices: { device: DeviceTypeKey; visitors: number; views: number }[] }) {
  const total = devices.reduce((n, d) => n + d.visitors, 0);
  const summary = devices.map(d => `${DEVICE_LABEL[d.device]} ${pct(d.visitors, total)}%`).join(", ");
  return (
    <div className="grid gap-5">
      <div role="img" aria-label={total ? `Visitors by device: ${summary}` : "No visitors yet"} className="flex h-2 gap-[2px] overflow-hidden rounded-full bg-[var(--viz-grid)]">
        {total > 0 && devices.filter(d => d.visitors > 0).map(d => (
          <span key={d.device} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(100 * d.visitors) / total}%`, background: DEVICE_COLOR[d.device] }} />
        ))}
      </div>
      <ul className="grid gap-3">
        {devices.map(d => (
          <li key={d.device} className="flex items-baseline gap-3 text-sm">
            <span aria-hidden="true" className="size-2.5 shrink-0 translate-y-[-1px] rounded-[3px]" style={{ background: DEVICE_COLOR[d.device] }} />
            <span className="flex-1 font-medium">{DEVICE_LABEL[d.device]}</span>
            <span className="w-12 text-right font-semibold tabular-nums">{pct(d.visitors, total)}%</span>
            <span className="w-28 text-right text-xs text-muted-foreground tabular-nums">{formatCount(d.visitors)} {d.visitors === 1 ? "visitor" : "visitors"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A ranked list with a bar per row: its share of all visitors in the range. */
export function RankedList({ rows, total, empty, label = l => l }: {
  rows: { label: string; visitors: number; views: number }[]; total: number; empty: string; label?: (l: string) => string;
}) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid gap-3">
      {rows.map(r => (
        <li key={r.label} className="grid gap-1.5" title={`${label(r.label)}: ${formatCount(r.visitors)} visitors, ${formatCount(r.views)} page views`}>
          <div className="flex items-baseline gap-3 text-sm">
            <span className="min-w-0 flex-1 truncate">{label(r.label)}</span>
            <span className="font-semibold tabular-nums">{formatCount(r.visitors)}</span>
            <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{pct(r.visitors, total)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--viz-track)]">
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, (100 * r.visitors) / Math.max(total, 1)))}%`, background: "var(--viz-1)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
