"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  unitLabel?: string;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  stickyFirstColumn?: boolean;
  stickyColumnIds?: string[];
  onRowClick?: (row: TData) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
}

export function DataTable<TData>({
  columns,
  data,
  unitLabel = "data",
  pageSize = 10,
  page,
  onPageChange,
  stickyFirstColumn = true,
  stickyColumnIds = [],
  onRowClick,
  emptyTitle = "Belum ada data",
  emptyDescription = "Data masih kosong atau tidak sesuai dengan filter pencarian.",
  emptyAction,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [internalPageIndex, setInternalPageIndex] = React.useState(0);

  const isControlled = typeof page === "number" && typeof onPageChange === "function";
  const currentPageIndex = isControlled ? Math.max(0, page - 1) : internalPageIndex;

  const totalCount = data.length;
  const maxPageIndex = Math.max(0, Math.ceil(totalCount / pageSize) - 1);
  const safePageIndex = Math.min(currentPageIndex, maxPageIndex);

  const paginationState = React.useMemo(
    () => ({
      pageIndex: safePageIndex,
      pageSize,
    }),
    [safePageIndex, pageSize]
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    autoResetPageIndex: false,
    state: {
      sorting,
      pagination: paginationState,
    },
    onSortingChange: setSorting,
    onPaginationChange: (updater) => {
      const next =
        typeof updater === "function"
          ? updater({ pageIndex: safePageIndex, pageSize })
          : updater;
      if (next.pageIndex === safePageIndex) return;
      if (isControlled) {
        onPageChange(next.pageIndex + 1);
      } else {
        setInternalPageIndex(next.pageIndex);
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const pageCount = Math.max(1, table.getPageCount());
  const displayPage = safePageIndex + 1;

  return (
    <Card className="print-table-container overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-border bg-slate-50/70"
              >
                {headerGroup.headers.map((header, idx) => {
                  const isAksi = header.column.id === "aksi";
                  const isStickyLeft =
                    (stickyFirstColumn && idx === 0) ||
                    stickyColumnIds.includes(header.column.id);
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();

                  return (
                    <th
                      key={header.id}
                      className={cn(
                        "whitespace-nowrap px-4 py-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase",
                        isStickyLeft &&
                          "sticky left-0 z-20 border-r border-border/70 bg-slate-50",
                        isAksi &&
                          "print-hidden sticky right-0 z-20 border-l border-border/70 bg-slate-50 text-left shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.06)]"
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {sorted === "asc" ? (
                            <ArrowUp className="h-3 w-3 text-primary" />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="h-3 w-3 text-primary" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-12 text-center"
                >
                  <div className="mx-auto max-w-md space-y-2">
                    <div className="text-sm font-semibold text-foreground">
                      {emptyTitle}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {emptyDescription}
                    </p>
                    {emptyAction && <div className="pt-2">{emptyAction}</div>}
                  </div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    "group transition-colors hover:bg-slate-50/70",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {row.getVisibleCells().map((cell, idx) => {
                    const isAksi = cell.column.id === "aksi";
                    const isStickyLeft =
                      (stickyFirstColumn && idx === 0) ||
                      stickyColumnIds.includes(cell.column.id);
                    return (
                      <td
                        key={cell.id}
                        onClick={isAksi ? (e) => e.stopPropagation() : undefined}
                        className={cn(
                          "whitespace-nowrap px-4 py-3 align-middle text-sm text-foreground",
                          isStickyLeft &&
                            "sticky left-0 z-10 border-r border-border/70 bg-surface group-hover:bg-slate-50",
                          isAksi &&
                            "print-hidden sticky right-0 z-10 border-l border-border/70 bg-surface text-left shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.06)] group-hover:bg-slate-50"
                        )}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Pagination */}
      <div className="print-hidden flex items-center justify-between border-t border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
        <div>
          Total <span className="font-semibold text-foreground">{totalCount}</span>{" "}
          {unitLabel} — Halaman{" "}
          <span className="font-semibold text-foreground">{displayPage}</span> /{" "}
          <span className="font-semibold text-foreground">{pageCount}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Halaman berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
