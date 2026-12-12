"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useDeletePenduduk,
  usePendudukList,
  type PendudukDto,
} from "@/lib/api/kependudukan-api";
import { alertError, alertSuccess } from "@/lib/alert";
import {
  formatTanggalId,
  hitungStandarUsiaSekolah,
  hitungUsia,
  maskNik,
} from "@/lib/data/kependudukanHelpers";
import { useFeatureGating } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FeatureGate, GatedButton } from "@/components/shared/FeatureGate";
import { PendudukFormModal } from "@/components/kependudukan/PendudukFormModal";
import { PendudukDetailModal } from "@/components/kependudukan/PendudukDetailModal";

function DataPendudukInner() {
  const { data: activeUser } = useAuthMe();
  const activeRole = activeUser?.role.kode ?? null;
  const gatingWarga = useFeatureGating("tambah_warga");

  const canCreate = canUser(activeUser, "kependudukan", "C");
  const canUpdate = canUser(activeUser, "kependudukan", "U");
  const canDelete = canUser(activeUser, "kependudukan", "D");

  const [statusFilter, setStatusFilter] = React.useState<
    "AKTIF" | "PINDAH" | "MENINGGAL" | "ALL"
  >("AKTIF");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingPenduduk, setEditingPenduduk] = React.useState<
    PendudukDto | undefined
  >(undefined);
  const [detailRow, setDetailRow] = React.useState<PendudukDto | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<PendudukDto | null>(
    null
  );

  const { qParam, rwParam, rtParam, pageParam, handlePageChange } =
    useUrlPagination();

  const { data: rows = [] } = usePendudukList({
    q: qParam || undefined,
    rw_id: rwParam || undefined,
    rt_id: rtParam || undefined,
    status_penduduk: statusFilter,
  });

  const deleteMutation = useDeletePenduduk();

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(`Data warga "${deleteTarget.nama}" berhasil dihapus.`);
    setDeleteTarget(null);
  };

  const columns = React.useMemo<ColumnDef<PendudukDto, unknown>[]>(() => {
    const cols: ColumnDef<PendudukDto, unknown>[] = [
      {
        id: "no",
        header: "NO",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.index + 1}
          </span>
        ),
      },
      {
        id: "tgl_update",
        header: "TGL. UPDATE",
        accessorFn: (row) => row.tgl_update,
        cell: ({ row }) => formatTanggalId(row.original.tgl_update),
      },
      {
        id: "rt",
        header: "RT",
        accessorFn: (row) => `RT ${row.rt_no}`,
      },
      {
        id: "rw",
        header: "RW",
        accessorFn: (row) => `RW ${row.rw_no}`,
      },
      {
        id: "alamat",
        header: "ALAMAT",
        accessorFn: (row) => row.alamat,
        cell: ({ row }) => (
          <div className="min-w-[160px] max-w-[220px] whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.alamat}
          </div>
        ),
      },
      {
        id: "kode_keluarga",
        header: "KODE KELUARGA",
        accessorFn: (row) => row.no_kk,
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.no_kk}</span>
        ),
      },
      {
        id: "no_urut",
        header: "NO. URT. KELUARGA",
        accessorFn: (row) => row.no_urut,
      },
      {
        id: "kepala_keluarga",
        header: "NAMA KEPALA KELUARGA",
        accessorFn: (row) => row.kepala_nama,
      },
      {
        id: "nama",
        header: "NAMA ANGGOTA KELUARGA",
        accessorFn: (row) => row.nama,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">
              {row.original.nama}
            </span>
            {row.original.status_penduduk !== "AKTIF" && (
              <StatusBadge
                label={row.original.status_penduduk}
                variant={
                  row.original.status_penduduk === "PINDAH"
                    ? "warning"
                    : "danger"
                }
              />
            )}
          </div>
        ),
      },
      {
        id: "nik",
        header: "NIK",
        accessorFn: (row) => row.nik,
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {maskNik(row.original.nik, activeRole)}
          </span>
        ),
      },
      {
        id: "hubungan",
        header: "HUBUNGAN",
        accessorFn: (row) => row.hubungan_nama,
      },
      {
        id: "status",
        header: "STATUS",
        accessorFn: (row) => row.status_kawin_nama,
      },
      {
        id: "tgl_kawin",
        header: "TGL. KAWIN",
        accessorFn: (row) => formatTanggalId(row.tgl_kawin ?? undefined),
      },
      {
        id: "jk",
        header: "JENIS KELAMIN",
        accessorFn: (row) => row.jenis_kelamin,
      },
      {
        id: "tempat_lahir",
        header: "TEMPAT LAHIR",
        accessorFn: (row) => row.tempat_lahir,
      },
      {
        id: "tgl_lahir",
        header: "TANGGAL LAHIR",
        accessorFn: (row) => formatTanggalId(row.tgl_lahir),
      },
      {
        id: "ttl",
        header: "TEMPAT, TGL. LAHIR",
        accessorFn: (row) =>
          `${row.tempat_lahir}, ${formatTanggalId(row.tgl_lahir)}`,
      },
      {
        id: "usia",
        header: "USIA",
        accessorFn: (row) => hitungUsia(row.tgl_lahir),
        cell: ({ row }) => `${hitungUsia(row.original.tgl_lahir)} th`,
      },
      {
        id: "agama",
        header: "AGAMA",
        accessorFn: (row) => row.agama_nama,
      },
      {
        id: "etnis",
        header: "ETNIS / SUKU",
        accessorFn: (row) => row.etnis_nama || "—",
      },
      {
        id: "pendidikan",
        header: "PENDIDIKAN",
        accessorFn: (row) => row.pendidikan_nama,
      },
      {
        id: "standar_usia_sekolah",
        header: "STANDAR USIA SEKOLAH",
        accessorFn: (row) =>
          hitungStandarUsiaSekolah(hitungUsia(row.tgl_lahir)),
      },
      {
        id: "pekerjaan",
        header: "PEKERJAAN",
        accessorFn: (row) => row.pekerjaan_nama,
      },
      {
        id: "gol_darah",
        header: "GOL DARAH",
        accessorFn: (row) => row.gol_darah_nama || "—",
      },
      {
        id: "nm_ayah",
        header: "NM_AYAH",
        accessorFn: (row) => row.nama_ayah,
      },
      {
        id: "nm_ibu",
        header: "NM_IBU",
        accessorFn: (row) => row.nama_ibu,
      },
      {
        id: "tgl_kk",
        header: "TGL. KK",
        accessorFn: (row) => formatTanggalId(row.tgl_kk),
      },
    ];

    if (canUpdate || canDelete) {
      cols.push({
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
            {canUpdate && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditingPenduduk(row.original);
                  setFormOpen(true);
                }}
                className="h-7 shrink-0 gap-1 border-blue-200 bg-blue-50/60 px-2.5 text-xs font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-100"
                title="Ubah"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Ubah</span>
              </Button>
            )}
            {canDelete && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDeleteTarget(row.original)}
                className="h-7 shrink-0 gap-1 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                title="Hapus (koreksi)"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus</span>
              </Button>
            )}
          </div>
        ),
      });
    }

    return cols;
  }, [activeRole, canUpdate, canDelete]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="KEPENDUDUKAN (SSOT)"
        eyebrowIcon="Users"
        title="Data Penduduk"
        subtitle={`Database kependudukan tunggal (Single Source of Truth) — ${INSTANSI_CONFIG.namaKelurahan}.`}
        actions={
          canCreate ? (
            <GatedButton
              fitur="tambah_warga"
              type="button"
              onClick={() => {
                setEditingPenduduk(undefined);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Warga</span>
            </GatedButton>
          ) : undefined
        }
      />

      {!gatingWarga.ready ? (
        <FeatureGate
          fitur="tambah_warga"
          featureLabel="Data Penduduk"
          canManageMasters={activeRole === "KASI_PEM"}
        >
          {null}
        </FeatureGate>
      ) : (
        <>
          <FilterBar
            searchPlaceholder="Cari NIK, nama, kode keluarga, alamat, atau kepala keluarga..."
            showRwFilter
            showRtFilter
            extraSlot={
              <div className="w-full md:w-44">
                <Select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as
                        | "AKTIF"
                        | "PINDAH"
                        | "MENINGGAL"
                        | "ALL"
                    )
                  }
                  aria-label="Filter Status Penduduk"
                >
                  <option value="AKTIF">Penduduk Aktif</option>
                  <option value="PINDAH">Pindah</option>
                  <option value="MENINGGAL">Meninggal</option>
                  <option value="ALL">Semua Status</option>
                </Select>
              </div>
            }
          />

          <DataTable
            columns={columns}
            data={rows}
            unitLabel="warga"
            stickyFirstColumn={false}
            stickyColumnIds={["nama"]}
            onRowClick={(row) => setDetailRow(row)}
            page={pageParam}
            onPageChange={handlePageChange}
            emptyTitle="Belum ada data penduduk"
            emptyDescription="Klik '+ Tambah Warga' untuk menambahkan Kartu Keluarga dan anggota keluarga baru."
          />
        </>
      )}

      <PendudukFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingPenduduk={editingPenduduk}
      />

      <PendudukDetailModal
        open={Boolean(detailRow)}
        onOpenChange={(open) => {
          if (!open) setDetailRow(null);
        }}
        row={detailRow}
        activeRole={activeRole}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Data Penduduk (Koreksi)?"
        description={`Data warga "${deleteTarget?.nama ?? ""}" akan dihapus permanen. Untuk peristiwa kematian/kepindahan gunakan menu Mutasi Penduduk (LAMPID).`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

export function DataPendudukView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat Data Penduduk...
        </div>
      }
    >
      <DataPendudukInner />
    </React.Suspense>
  );
}
