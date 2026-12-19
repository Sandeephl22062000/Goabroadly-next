"use client";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { formatCount } from "./chart-parts";

// The Analytics screen's interactive pieces (the columns chart and the minute refresh); the rest is in chart-parts.tsx,
// which server pages can use directly. Colours come from the theme (--viz-*); text always uses the text colours.

/** Round axis steps for counts: whole numbers, 1, 2 or 5 times a power of ten, about four of them up to the largest value. */
function ticksFor(max: number): number[] {
  if (max <= 0) return [0, 1];
  const raw = Math.max(1, max / 4), mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(m => m * mag).find(s => s >= raw) ?? raw;
  const top = Math.max(step, Math.ceil(max / step) * step);
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

/** A bar with a 4px rounded top, square at the baseline. */
function barPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export type ColumnPoint = { key: string; label: string; long: string; visitors: number | null; views: number | null };

/**
 * Visitors per hour or day as columns. Hover or arrow keys show the visitors and page views for a column; the highest
 * column carries its value. Hours still to come draw nothing.
 */
export function VisitorsChart({ points, caption }: { points: ColumnPoint[]; caption: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 220, M = { top: 22, right: 8, bottom: 26, left: 40 };
  const plotW = width - M.left - M.right, plotH = H - M.top - M.bottom;
  const values = points.map(p => p.visitors ?? 0), max = Math.max(...values, 0);
  const ticks = ticksFor(max), top = ticks[ticks.length - 1] ?? 1;
  const band = plotW / Math.max(points.length, 1), barW = Math.min(24, Math.max(2, band * 0.62));
  const y = (v: number) => M.top + plotH - (v / top) * plotH;
  const every = points.length <= 8 ? 1 : points.length <= 24 ? 3 : points.length <= 31 ? 5 : 15;
  const peak = max > 0 ? values.indexOf(max) : -1;
  const last = points.reduce((l, p, i) => (p.visitors !== null ? i : l), 0);
  const a = active === null ? null : points[active];

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    setActive(i => {
      const cur = i ?? last;
      const next = e.key === "Home" ? 0 : e.key === "End" ? last : cur + (e.key === "ArrowRight" ? 1 : -1);
      return Math.min(last, Math.max(0, next));
    });
  };

  return (
    <div ref={wrap} className="relative">
      <div tabIndex={0} role="group" aria-label={`${caption}. Use the arrow keys to read each column.`} onKeyDown={onKey}
        onFocus={() => setActive(i => i ?? last)} onBlur={() => setActive(null)} onPointerLeave={() => setActive(null)}
        className="rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/30">
        <svg width={width} height={H} role="presentation" className="block overflow-visible">
          {ticks.map(t => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="var(--viz-grid)" strokeWidth={1} shapeRendering="crispEdges" />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">{formatCount(t)}</text>
            </g>
          ))}
          {points.map((p, i) => {
            const cx = M.left + band * i + band / 2, v = p.visitors;
            return (
              <g key={p.key}>
                {v !== null && v > 0 && (
                  <path d={barPath(cx - barW / 2, y(v), barW, M.top + plotH - y(v))} fill="var(--viz-1)" opacity={active === null || active === i ? 1 : 0.55} />
                )}
                {i === peak && v !== null && (
                  <text x={cx} y={y(v) - 6} textAnchor="middle" className="fill-foreground text-[11px] font-semibold tabular-nums">{formatCount(v)}</text>
                )}
                {i % every === 0 && (
                  <text x={cx} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">{p.label}</text>
                )}
                {/* the hit target: the whole column slot, not just the painted bar */}
                {p.visitors !== null && (
                  <rect x={M.left + band * i} y={M.top} width={band} height={plotH} fill="transparent" onPointerEnter={() => setActive(i)} />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {a && a.visitors !== null && active !== null && (
        <div role="status" className="pointer-events-none absolute z-10 min-w-36 -translate-x-1/2 rounded-xl border bg-card px-3 py-2 text-xs shadow-lift"
          style={{ left: Math.min(width - 80, Math.max(80, M.left + band * active + band / 2)), top: 0 }}>
          <p className="text-muted-foreground">{a.long}</p>
          <p className="mt-1 flex items-center gap-2"><span aria-hidden="true" className="inline-block h-0.5 w-3 rounded-full" style={{ background: "var(--viz-1)" }} />
            <b className="text-sm tabular-nums text-foreground">{formatCount(a.visitors)}</b><span className="text-muted-foreground">{a.visitors === 1 ? "visitor" : "visitors"}</span></p>
          <p className="mt-0.5 pl-5 text-muted-foreground"><b className="tabular-nums text-foreground">{formatCount(a.views ?? 0)}</b> page {a.views === 1 ? "view" : "views"}</p>
        </div>
      )}
    </div>
  );
}

/** Refreshes the page's numbers every minute while it is visible (for "Today"). */
export function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, seconds * 1000);
    return () => clearInterval(id);
  }, [seconds, router]);
  return null;
}
