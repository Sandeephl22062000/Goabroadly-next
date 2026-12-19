"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Archive, ChevronDown, Download, FileSpreadsheet, FileText, Mail, MailOpen, Search, Sheet, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input, Select } from "@/components/ui/input";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { useActionRunner } from "@/components/form/use-action-form";
import { countOf, REQUEST_KINDS, STATUS_FILTERS, type RequestKind, type RequestStatus } from "@/lib/request-kinds";
import { formatDateTime, formatDay } from "@/lib/utils";
import { setInquiryStatus } from "./actions";

type Row = {
  id: string; status: RequestStatus; name: string; email: string; phone: string; service: string | null; country: string | null;
  preferredDate: string | null; preferredTime: string | null; excerpt: string | null; createdAt: string;
};
type Filters = { status: string; q?: string; from?: string; to?: string; page: number };

const StatusBadge = ({ status }: { status: RequestStatus }) =>
  status === "NEW" ? <Badge variant="info">New</Badge> : status === "READ" ? <Badge variant="secondary">Read</Badge> : <Badge variant="outline">Archived</Badge>;

export function RequestList({ kind, rows, total, pageSize, filters, exportBase }: {
  kind: RequestKind; rows: Row[]; total: number; pageSize: number; filters: Filters; exportBase: string;
}) {
  const k = REQUEST_KINDS[kind];
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const [selected, setSelected] = useState<string[]>([]);
  const [q, setQ] = useState(filters.q ?? "");
  const { pending, run } = useActionRunner();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const filtered = filters.status !== "open" || !!filters.q || !!filters.from || !!filters.to;

  const go = (next: Record<string, string | undefined>) => {
    const p = new URLSearchParams(params.toString());
    for (const [key, v] of Object.entries(next)) if (v) p.set(key, v); else p.delete(key);
    if (!("page" in next)) p.delete("page");
    router.push(`${path}?${p.toString()}`);
    setSelected([]);
  };
  const clear = () => { setQ(""); router.push(path); setSelected([]); };
  const bulk = async (status: RequestStatus) => {
    if (await run(() => setInquiryStatus({ kind, ids: selected, status }))) { setSelected([]); router.refresh(); }
  };
  const allOn = rows.length > 0 && selected.length === rows.length;
  const cols = kind === "enquiries" ? 6 : 5;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <form className="relative w-full max-w-xs" onSubmit={e => { e.preventDefault(); go({ q: q.trim() || undefined }); }}>
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Name, email, phone or ref" aria-label={`Search ${k.many}`} className="pl-8" />
        </form>
        <Select aria-label="Status" className="w-auto" value={filters.status} onChange={e => go({ status: e.target.value === "open" ? undefined : e.target.value })}>
          {STATUS_FILTERS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </Select>
        <label className="grid gap-0.5 text-xs text-muted-foreground">Received from
          <Input type="date" className="w-auto" value={filters.from ?? ""} max={filters.to} onChange={e => go({ from: e.target.value || undefined })} />
        </label>
        <label className="grid gap-0.5 text-xs text-muted-foreground">to
          <Input type="date" className="w-auto" value={filters.to ?? ""} min={filters.from} onChange={e => go({ to: e.target.value || undefined })} />
        </label>
        {filtered && <Button variant="ghost" size="sm" onClick={clear}><X />Clear filters</Button>}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="ml-auto" disabled={total === 0}><Download />Download report<ChevronDown /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{countOf(kind, total)}{filtered ? ", as filtered" : ""}</DropdownMenuLabel>
            <DropdownMenuItem asChild><a href={`${exportBase}xlsx`} download><FileSpreadsheet />Excel workbook (.xlsx)</a></DropdownMenuItem>
            <DropdownMenuItem asChild><a href={`${exportBase}pdf`} download><FileText />PDF report</a></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><a href={`${exportBase}csv`} download><Sheet />CSV file</a></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-background p-2 text-sm">
          <span className="px-1">{selected.length} selected</span>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("READ")}><MailOpen />Mark read</Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("NEW")}><Mail />Mark unread</Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => bulk("ARCHIVED")}><Archive />Archive</Button>
        </div>
      )}

      <div className="rounded-2xl border bg-card shadow-lift">
        <Table>
          <THead><tr>
            <Th className="w-10"><input type="checkbox" aria-label="Select all on this page" checked={allOn} onChange={() => setSelected(allOn ? [] : rows.map(r => r.id))} /></Th>
            <Th>Name</Th>
            {kind === "enquiries" ? <><Th>Country</Th><Th>Service</Th></> : <Th>Preferred slot</Th>}
            <Th>Received</Th><Th>Status</Th>
          </tr></THead>
          <TBody>
            {rows.length === 0 ? <tr><Td colSpan={cols} className="py-10 text-center text-muted-foreground">No {k.many} {filtered ? "match these filters" : "yet"}.</Td></tr> : rows.map(r => (
              <Tr key={r.id} className={r.status === "NEW" ? "font-medium" : undefined}>
                <Td><input type="checkbox" aria-label={`Select ${r.name}`} checked={selected.includes(r.id)} onChange={() => setSelected(s => (s.includes(r.id) ? s.filter(x => x !== r.id) : [...s, r.id]))} /></Td>
                <Td className="max-w-sm">
                  <Link href={`${k.path}/${r.id}`} className="hover:underline">{r.name}</Link>
                  <span className="block text-xs font-normal text-muted-foreground">{r.email} · {r.phone}</span>
                  {r.excerpt && <span className="block truncate text-xs font-normal text-muted-foreground">{r.excerpt}</span>}
                </Td>
                {kind === "enquiries"
                  ? <><Td className="font-normal">{r.country ?? "—"}</Td><Td className="font-normal">{r.service ?? "—"}</Td></>
                  : <Td className="font-normal">{r.preferredDate ? formatDay(r.preferredDate) : "—"}<span className="block text-xs text-muted-foreground">{r.preferredTime}</span></Td>}
                <Td className="whitespace-nowrap font-normal text-muted-foreground">{formatDateTime(r.createdAt)}</Td>
                <Td><StatusBadge status={r.status} /></Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{countOf(kind, total)}</span>
        {pages > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => go({ page: String(filters.page - 1) })}>Previous</Button>
            <span>Page {filters.page} of {pages}</span>
            <Button variant="outline" size="sm" disabled={filters.page >= pages} onClick={() => go({ page: String(filters.page + 1) })}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}
