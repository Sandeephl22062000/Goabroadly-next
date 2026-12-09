"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ExternalLink } from "lucide-react";
import { SERVICE_STAGES } from "@ga/shared/constants";
import { DataTable } from "@/components/admin/data-table";
import { ReorderDialog } from "@/components/admin/reorder-dialog";
import { StatusToggle } from "@/components/admin/status-toggle";
import { formatDateTime } from "@/lib/utils";
import { reorderServiceStage, reorderServices, setServiceStatus } from "./actions";

type Row = { id: string; name: string; slug: string; stage: (typeof SERVICE_STAGES)[number]["key"]; stageOrder: number; status: "DRAFT" | "PUBLISHED"; faqs: number; updatedAt: string };
const stageName = (k: string) => SERVICE_STAGES.find(s => s.key === k)?.name ?? k;

export function ServicesTable({ rows, webUrl }: { rows: Row[]; webUrl: string }) {
  const router = useRouter();
  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <Link href={`/services/${row.original.id}`} className="font-medium hover:underline">{row.original.name}</Link> },
    { accessorKey: "stage", header: "Stage", cell: ({ getValue }) => stageName(String(getValue())), filterFn: "equalsString" },
    { accessorKey: "status", header: "Status", filterFn: "equalsString", cell: ({ row }) => <StatusToggle id={row.original.id} status={row.original.status} name={row.original.name} action={setServiceStatus} /> },
    { accessorKey: "faqs", header: "FAQs" },
    { accessorKey: "updatedAt", header: "Updated", cell: ({ getValue }) => <span className="text-muted-foreground">{formatDateTime(String(getValue()))}</span> },
    { id: "view", header: "", enableSorting: false, cell: ({ row }) => <a href={`${webUrl}/services#${row.original.slug}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground" aria-label={`View ${row.original.name} on the site`}><ExternalLink className="size-4" /></a> },
  ];
  return (
    <DataTable data={rows} columns={columns} searchPlaceholder="Search services…"
      filters={[
        { column: "stage", label: "Stage", options: SERVICE_STAGES.map(s => ({ value: s.key, label: s.name })) },
        { column: "status", label: "Status", options: [{ value: "PUBLISHED", label: "Published" }, { value: "DRAFT", label: "Draft" }] },
      ]}
      toolbar={<>
        <ReorderDialog title="Menu order" description="The order of services in the header menu and the footer (the footer shows the first eight)."
          triggerLabel="Menu order" items={rows.map(r => ({ id: r.id, label: r.name, hint: stageName(r.stage) }))}
          onSave={async ids => { const r = await reorderServices({ ids }); if (r.ok) router.refresh(); return r; }} />
        {SERVICE_STAGES.map(s => {
          const inStage = rows.filter(r => r.stage === s.key).sort((a, b) => a.stageOrder - b.stageOrder);
          return inStage.length > 1 && (
            <ReorderDialog key={s.key} title={`${s.name}: journey order`} description={`The order of the ${s.name.toLowerCase()} stage's services on /services.`}
              triggerLabel={`${s.name} order`} items={inStage.map(r => ({ id: r.id, label: r.name }))}
              onSave={async ids => { const r = await reorderServiceStage({ ids, stage: s.key }); if (r.ok) router.refresh(); return r; }} />
          );
        })}
      </>} />
  );
}
