"use client";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { ExternalLink } from "lucide-react";
import { DataTable } from "@/components/admin/data-table";
import { StatusToggle } from "@/components/admin/status-toggle";
import { formatDateTime } from "@/lib/utils";
import { setPostStatus } from "./actions";

type Row = { id: string; title: string; slug: string; status: "DRAFT" | "PUBLISHED"; date: string; dateLabel: string; topic: string; stage: string; updatedAt: string };

export function PostsTable({ rows, webUrl }: { rows: Row[]; webUrl: string }) {
  const uniq = (k: "topic" | "stage") => [...new Set(rows.map(r => r[k]))].map(v => ({ value: v, label: v }));
  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "title", header: "Title", cell: ({ row }) => <Link href={`/blog/${row.original.id}`} className="font-medium hover:underline">{row.original.title}</Link> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => row.original.dateLabel },
    { accessorKey: "topic", header: "Topic", filterFn: "equalsString" },
    { accessorKey: "stage", header: "Stage", filterFn: "equalsString" },
    { accessorKey: "status", header: "Status", filterFn: "equalsString", cell: ({ row }) => <StatusToggle id={row.original.id} status={row.original.status} name={row.original.title} action={setPostStatus} /> },
    { accessorKey: "updatedAt", header: "Updated", cell: ({ getValue }) => <span className="text-muted-foreground">{formatDateTime(String(getValue()))}</span> },
    { id: "view", header: "", enableSorting: false, cell: ({ row }) => row.original.status === "PUBLISHED" && <a href={`${webUrl}/blog/${row.original.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${row.original.title} on the site`} className="text-muted-foreground hover:text-foreground"><ExternalLink className="size-4" /></a> },
  ];
  return (
    <DataTable data={rows} columns={columns} searchPlaceholder="Search posts…"
      filters={[
        { column: "topic", label: "Topic", options: uniq("topic") },
        { column: "stage", label: "Stage", options: uniq("stage") },
        { column: "status", label: "Status", options: [{ value: "PUBLISHED", label: "Published" }, { value: "DRAFT", label: "Draft" }] },
      ]} />
  );
}
