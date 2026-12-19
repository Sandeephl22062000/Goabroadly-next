"use client";
// A list screen's table: search box, optional filters, sortable columns and pages of 20, all in the browser
// (the content collections hold tens of rows, not thousands).
import { useState, type ReactNode } from "react";
import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
  type ColumnDef, type ColumnFiltersState, type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";

export type TableFilter = { column: string; label: string; options: { value: string; label: string }[] };

export function DataTable<T>({ data, columns, searchPlaceholder = "Search…", filters = [], empty = "Nothing here yet.", toolbar }: {
  data: T[]; columns: ColumnDef<T, unknown>[]; searchPlaceholder?: string; filters?: TableFilter[]; empty?: ReactNode; toolbar?: ReactNode;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const table = useReactTable({
    data, columns, state: { sorting, globalFilter, columnFilters },
    onSortingChange: setSorting, onGlobalFilterChange: setGlobalFilter, onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(), getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: "includesString",
    initialState: { pagination: { pageSize: 20 } },
  });
  const rows = table.getRowModel().rows, total = table.getFilteredRowModel().rows.length;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input value={globalFilter} onChange={e => setGlobalFilter(e.target.value)} placeholder={searchPlaceholder} aria-label="Search" className="pl-9" />
        </div>
        {filters.map(f => (
          <Select key={f.column} aria-label={f.label} className="w-auto" value={String(table.getColumn(f.column)?.getFilterValue() ?? "")}
            onChange={e => table.getColumn(f.column)?.setFilterValue(e.target.value || undefined)}>
            <option value="">{f.label}: all</option>
            {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        ))}
        <div className="ml-auto flex gap-2">{toolbar}</div>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-lift">
        <Table>
          <THead>
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(h => {
                  const sorted = h.column.getIsSorted();
                  return (
                    <Th key={h.id} aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}>
                      {h.isPlaceholder ? null : h.column.getCanSort() ? (
                        <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-foreground" onClick={h.column.getToggleSortingHandler()}>
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {sorted === "asc" ? <ArrowUp className="size-3" /> : sorted === "desc" ? <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 opacity-40" />}
                        </button>
                      ) : flexRender(h.column.columnDef.header, h.getContext())}
                    </Th>
                  );
                })}
              </tr>
            ))}
          </THead>
          <TBody>
            {rows.length === 0 ? (
              <tr><Td colSpan={columns.length} className="py-10 text-center text-muted-foreground">{globalFilter || columnFilters.length ? "No matches." : empty}</Td></tr>
            ) : rows.map(r => (
              <Tr key={r.id}>{r.getVisibleCells().map(c => <Td key={c.id}>{flexRender(c.column.columnDef.cell, c.getContext())}</Td>)}</Tr>
            ))}
          </TBody>
        </Table>
      </div>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{total} {total === 1 ? "item" : "items"}</span>
        {table.getPageCount() > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Previous</Button>
            <span>Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}</span>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}
