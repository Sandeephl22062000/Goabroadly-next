"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ExternalLink } from "lucide-react";
import { REGION_LABEL, REGIONS, type RegionKey } from "@ga/shared/constants";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/admin/data-table";
import { ReorderDialog } from "@/components/admin/reorder-dialog";
import { StatusToggle } from "@/components/admin/status-toggle";
import { formatDateTime } from "@/lib/utils";
import { reorderCountries, reorderGuides, setCountryStatus } from "./actions";

type Row = { id: string; name: string; slug: string; region: RegionKey; status: "DRAFT" | "PUBLISHED"; updatedAt: string; guide: { id: string; status: "DRAFT" | "PUBLISHED"; sortOrder: number } | null };

export function CountriesTable({ rows, webUrl }: { rows: Row[]; webUrl: string }) {
  const router = useRouter();
  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "name", header: "Country", cell: ({ row }) => <Link href={`/countries/${row.original.id}`} className="font-medium hover:underline">{row.original.name}</Link> },
    { accessorKey: "region", header: "Region", filterFn: "equalsString", cell: ({ getValue }) => REGION_LABEL[getValue() as RegionKey] },
    { accessorKey: "status", header: "Page", filterFn: "equalsString", cell: ({ row }) => <StatusToggle id={row.original.id} status={row.original.status} name={row.original.name} action={setCountryStatus} /> },
    {
      id: "guide", header: "Study guide", accessorFn: r => (r.guide ? r.guide.status : "NONE"),
      cell: ({ row }) => {
        const g = row.original.guide;
        return <Link href={`/countries/${row.original.id}/guide`} className="hover:underline">
          {!g ? <span className="text-muted-foreground">Add a guide</span> : g.status === "PUBLISHED" ? <Badge variant="success">Published</Badge> : <Badge variant="secondary">Draft</Badge>}
        </Link>;
      },
    },
    { accessorKey: "updatedAt", header: "Updated", cell: ({ getValue }) => <span className="text-muted-foreground">{formatDateTime(String(getValue()))}</span> },
    { id: "view", header: "", enableSorting: false, cell: ({ row }) => <a href={`${webUrl}/countries/${row.original.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${row.original.name} on the site`} className="text-muted-foreground hover:text-foreground"><ExternalLink className="size-4" /></a> },
  ];
  const guides = rows.filter(r => r.guide).sort((a, b) => (a.guide?.sortOrder ?? 0) - (b.guide?.sortOrder ?? 0));
  return (
    <DataTable data={rows} columns={columns} searchPlaceholder="Search countries…"
      filters={[
        { column: "region", label: "Region", options: REGIONS.map(r => ({ value: r, label: REGION_LABEL[r] })) },
        { column: "status", label: "Page", options: [{ value: "PUBLISHED", label: "Published" }, { value: "DRAFT", label: "Draft" }] },
      ]}
      toolbar={<>
        <ReorderDialog title="Country order" description="The order in the menu, on /countries (within each region) and on the departures board."
          triggerLabel="Country order" items={rows.map(r => ({ id: r.id, label: r.name, hint: REGION_LABEL[r.region] }))}
          onSave={async ids => { const r = await reorderCountries({ ids }); if (r.ok) router.refresh(); return r; }} />
        {guides.length > 1 && (
          <ReorderDialog title="Guide order" description="The order of the study guides on /study-abroad." triggerLabel="Guide order"
            items={guides.map(r => ({ id: r.guide?.id ?? r.id, label: r.name }))}
            onSave={async ids => { const r = await reorderGuides({ ids }); if (r.ok) router.refresh(); return r; }} />
        )}
      </>} />
  );
}
