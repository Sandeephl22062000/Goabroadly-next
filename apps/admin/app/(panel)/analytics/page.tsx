import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { DEVICE_LABEL } from "@ga/shared/analytics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/page-header";
import { AutoRefresh, VisitorsChart } from "@/components/admin/charts";
import { DeviceSplit, formatCount, RankedList } from "@/components/admin/chart-parts";
import { analytics, RANGES, rangeParam, type RangeKey } from "@/lib/analytics";
import { requireUser } from "@/lib/session";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };

const pageName = (path: string) => (path === "/" ? "Home page" : path);
const COUNTRY = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => { try { return COUNTRY.of(code) ?? code; } catch { return code; } };

/** A figure with its change against the period before (up is good for every figure here). */
function StatTile({ label, value, now, before, compare, hint }: { label: string; value: string; now?: number; before?: number; compare: string; hint?: string }) {
  let delta: ReactNode = <span className="text-muted-foreground">{hint}</span>;
  if (now !== undefined && before !== undefined) {
    if (before === 0) delta = <span className="text-muted-foreground">{now === 0 ? `None ${compare} either` : `None ${compare}`}</span>;
    else {
      const change = Math.round((100 * (now - before)) / before), Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : Minus;
      delta = (
        <span className={cn("inline-flex items-center gap-1", change > 0 ? "text-ok" : change < 0 ? "text-destructive" : "text-muted-foreground")}>
          <Icon className="size-3.5" aria-hidden="true" />
          {change > 0 ? "+" : ""}{change}%<span className="text-muted-foreground">vs {compare}</span>
        </span>
      );
    }
  }
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-lift">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-heading text-3xl font-semibold leading-none">{value}</p>
      <p className="mt-3 text-xs">{delta}</p>
    </div>
  );
}

export default async function Analytics({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const raw = (await searchParams).range;
  const range: RangeKey = rangeParam.parse(Array.isArray(raw) ? raw[0] : raw);
  const now = new Date();
  const d = await analytics(range, now);
  const r = RANGES[range], hourly = range === "today" || range === "yesterday";
  const mobile = d.devices.find(x => x.device === "MOBILE")?.visitors ?? 0;
  const perVisitor = d.totals.visitors ? (d.totals.views / d.totals.visitors).toFixed(1) : "0";
  const caption = hourly ? `Visitors per hour, ${r.label.toLowerCase()} (India time)` : `Visitors per day, ${r.label.toLowerCase()}`;
  const empty = d.totals.views === 0;

  return (
    <>
      <PageHeader title="Analytics" description="Who visits the public website: how many people, on which devices, which pages they read and where they came from. Counted on our own server, without cookies." />
      {range === "today" && <AutoRefresh />}

      {/* the one filter row: the period, which every figure below follows */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <nav aria-label="Period" className="flex flex-wrap gap-1 rounded-xl border bg-card p-1">
          {(Object.keys(RANGES) as RangeKey[]).map(k => (
            <Link key={k} href={k === "today" ? "/analytics" : `/analytics?range=${k}`} aria-current={k === range ? "page" : undefined}
              className={cn("rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                k === range && "bg-primary/15 font-medium text-foreground")}>
              {RANGES[k].label}
            </Link>
          ))}
        </nav>
        <p className="flex items-center gap-2 text-sm" aria-live="polite">
          <span aria-hidden="true" className={cn("size-2 rounded-full", d.live > 0 ? "animate-pulse bg-ok motion-reduce:animate-none" : "bg-muted-foreground/50")} />
          <b className="tabular-nums">{formatCount(d.live)}</b> on the site now
          <span className="text-muted-foreground">(last 5 minutes)</span>
        </p>
        <p className="ml-auto text-xs text-muted-foreground">Updated {formatDateTime(now)}{range === "today" ? " · refreshes every minute" : ""}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile label="Visitors" value={formatCount(d.totals.visitors)} now={d.totals.visitors} before={d.previous.visitors} compare={r.compare} />
        <StatTile label="Page views" value={formatCount(d.totals.views)} now={d.totals.views} before={d.previous.views} compare={r.compare} />
        <StatTile label="Pages per visitor" value={perVisitor} compare={r.compare} hint="Page views ÷ visitors" />
        <StatTile label="On mobile" value={`${d.totals.visitors ? Math.round((100 * mobile) / d.totals.visitors) : 0}%`} compare={r.compare}
          hint={`${formatCount(mobile)} of ${formatCount(d.totals.visitors)} visitors`} />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Visitors over time</CardTitle><CardDescription>{caption}.</CardDescription></CardHeader>
          <CardContent>
            {empty ? <p className="py-16 text-center text-sm text-muted-foreground">No visits {range === "today" ? "yet today" : "in this period"}.</p> : <VisitorsChart points={d.trend} caption={caption} />}
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">View as table</summary>
              <table className="mt-3 w-full text-left text-sm">
                <thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 font-medium">{hourly ? "Hour" : "Day"}</th><th className="py-2 text-right font-medium">Visitors</th><th className="py-2 text-right font-medium">Page views</th></tr></thead>
                <tbody className="tabular-nums">
                  {d.trend.filter(p => p.visitors !== null).map(p => (
                    <tr key={p.key} className="border-b last:border-0"><td className="py-1.5">{p.long}</td><td className="py-1.5 text-right">{formatCount(p.visitors ?? 0)}</td><td className="py-1.5 text-right">{formatCount(p.views ?? 0)}</td></tr>
                  ))}
                </tbody>
              </table>
            </details>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Devices</CardTitle><CardDescription>Share of visitors on each kind of device.</CardDescription></CardHeader>
          <CardContent>
            <DeviceSplit devices={d.devices} />
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">View as table</summary>
              <table className="mt-3 w-full text-left text-sm">
                <thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 font-medium">Device</th><th className="py-2 text-right font-medium">Visitors</th><th className="py-2 text-right font-medium">Page views</th></tr></thead>
                <tbody className="tabular-nums">
                  {d.devices.map(x => <tr key={x.device} className="border-b last:border-0"><td className="py-1.5">{DEVICE_LABEL[x.device]}</td><td className="py-1.5 text-right">{formatCount(x.visitors)}</td><td className="py-1.5 text-right">{formatCount(x.views)}</td></tr>)}
                </tbody>
              </table>
            </details>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Top pages</CardTitle><CardDescription>Visitors who opened each page.</CardDescription></CardHeader>
          <CardContent><RankedList rows={d.pages} total={d.totals.visitors} label={pageName} empty="No page views in this period." /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Where visitors came from</CardTitle><CardDescription>The site or campaign that brought each visitor; &ldquo;Direct&rdquo; is typed in, a bookmark or an app.</CardDescription></CardHeader>
          <CardContent><RankedList rows={d.sources} total={d.totals.visitors} empty="No visits in this period." /></CardContent>
        </Card>
      </div>

      <div className={cn("mt-6 grid items-start gap-6", d.countries.length ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
        <Card>
          <CardHeader><CardTitle>Browsers</CardTitle></CardHeader>
          <CardContent><RankedList rows={d.browsers} total={d.totals.visitors} empty="No visits in this period." /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Operating systems</CardTitle></CardHeader>
          <CardContent><RankedList rows={d.systems} total={d.totals.visitors} empty="No visits in this period." /></CardContent>
        </Card>
        {d.countries.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Countries</CardTitle></CardHeader>
            <CardContent><RankedList rows={d.countries} total={d.totals.visitors} label={countryName} empty="No visits in this period." /></CardContent>
          </Card>
        )}
      </div>

      <p className="mt-6 max-w-3xl text-xs text-muted-foreground">
        {d.since ? <>Counting started on {formatDateTime(d.since)}; earlier visits weren&apos;t recorded. </> : <>Nothing has been recorded yet: visits are counted from now on. </>}
        A visitor is one person on one day, so over several days the visitors figure adds up each day&apos;s visitors. Known bots and people whose browser asks not to be tracked aren&apos;t counted.
        Visits are kept for about 13 months.
      </p>
    </>
  );
}
