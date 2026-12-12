"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Search, X } from "lucide-react";
import { useAuditLogList, type AuditLogDto } from "@/lib/api/audit-log-api";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";

export function AuditLogView() {
  const [q, setQ] = React.useState("");
  const [aksiFilter, setAksiFilter] = React.useState("ALL");

  const { data: logs = [] } = useAuditLogList({
    q: q.trim() || undefined,
    aksi: aksiFilter,
  });

  const columns = React.useMemo<ColumnDef<AuditLogDto, unknown>[]>(
    () => [
      {
        accessorKey: "waktu",
        header: "WAKTU",
        cell: ({ row }) => (
          <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">
            {new Date(row.original.waktu).toLocaleString("id-ID")}
          </span>
        ),
      },
      {
        accessorKey: "pengguna",
        header: "PENGGUNA",
        cell: ({ row }) => (
          <div className="min-w-[130px] max-w-[180px] whitespace-normal text-xs font-medium leading-snug text-foreground">
            {row.original.pengguna}
          </div>
        ),
      },
      {
        accessorKey: "role",
        header: "ROLE",
        cell: ({ row }) => (
          <StatusBadge label={row.original.role} variant="neutral" />
        ),
      },
      {
        accessorKey: "aksi",
        header: "AKSI",
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.aksi}
            variant={
              row.original.aksi === "HAPUS"
                ? "danger"
                : row.original.aksi === "TAMBAH"
                  ? "success"
                  : "info"
            }
          />
        ),
      },
      {
        accessorKey: "entitas",
        header: "ENTITAS",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-slate-700">
            {row.original.entitas}
          </span>
        ),
      },
      {
        accessorKey: "keterangan",
        header: "KETERANGAN",
        cell: ({ row }) => (
          <div className="min-w-[220px] max-w-[380px] whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.keterangan}
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PENGAWASAN SISTEM"
        eyebrowIcon="History"
        title="Audit Log Aktivitas"
        subtitle="Catatan seluruh perubahan data, ekspor, dan aktivitas pengguna."
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari pengguna, role, entitas, atau keterangan..."
              className="pl-10 pr-9"
              aria-label="Cari audit log"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-surface-muted hover:text-foreground cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={aksiFilter}
              onChange={(e) => setAksiFilter(e.target.value)}
            >
              <option value="ALL">Semua Aksi</option>
              <option value="TAMBAH">TAMBAH</option>
              <option value="UBAH">UBAH</option>
              <option value="HAPUS">HAPUS</option>
              <option value="NONAKTIF">NONAKTIF</option>
              <option value="EKSPOR">EKSPOR</option>
              <option value="LOGIN">LOGIN</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={logs}
        unitLabel="aktivitas"
        stickyFirstColumn={false}
        emptyTitle="Belum ada catatan audit"
        emptyDescription="Aktivitas tambah, ubah, hapus, dan ekspor akan tercatat di sini."
      />
    </div>
  );
}
