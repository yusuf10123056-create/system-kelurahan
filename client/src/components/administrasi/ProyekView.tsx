"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { printOfficialTableDocument } from "@/lib/print-official";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateProyek,
  useDeleteProyek,
  useProyekList,
  useUpdateProyek,
  type ProyekDto,
} from "@/lib/api/administrasi-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function formatRupiah(val: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);
}

function ProyekFormModal({
  open,
  onOpenChange,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: ProyekDto;
}) {
  if (!open) return null;
  return (
    <ProyekFormInner
      key={editingItem?.id ?? "new-proyek"}
      open={open}
      onOpenChange={onOpenChange}
      editingItem={editingItem}
    />
  );
}

function ProyekFormInner({
  open,
  onOpenChange,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: ProyekDto;
}) {
  const { data: rwList = [] } = useRwList({ all: true });
  const { data: rtList = [] } = useRtList({ all: true });
  const createProyek = useCreateProyek();
  const updateProyek = useUpdateProyek();

  const activeRw = React.useMemo(
    () =>
      rwList
        .filter((r) => r.aktif)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const [tahun, setTahun] = React.useState(
    String(editingItem?.tahun ?? new Date().getFullYear())
  );
  const [rwId, setRwId] = React.useState(editingItem?.rw_id ?? "");
  const [rtId, setRtId] = React.useState(editingItem?.rt_id ?? "");
  const [jenisProyek, setJenisProyek] = React.useState(
    editingItem?.jenis_proyek ?? ""
  );
  const [ukuran, setUkuran] = React.useState(editingItem?.ukuran ?? "");
  const [sifatProyek, setSifatProyek] = React.useState<
    "BARU" | "REHAB" | "PERLUASAN"
  >(editingItem?.sifat_proyek ?? "BARU");
  const [apbdProv, setApbdProv] = React.useState(
    editingItem?.apbd_prov !== undefined ? String(editingItem.apbd_prov) : "0"
  );
  const [apbdKota, setApbdKota] = React.useState(
    editingItem?.apbd_kota !== undefined ? String(editingItem.apbd_kota) : "0"
  );
  const [swadaya, setSwadaya] = React.useState(
    editingItem?.swadaya !== undefined ? String(editingItem.swadaya) : "0"
  );
  const [keterangan, setKeterangan] = React.useState(
    editingItem?.keterangan ?? ""
  );
  const [error, setError] = React.useState<string | null>(null);

  const activeRt = React.useMemo(
    () =>
      rtList
        .filter((r) => r.aktif && r.rw_id === rwId)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rtList, rwId]
  );

  const isPending = createProyek.isPending || updateProyek.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedTahun = Number(tahun);
    if (
      !Number.isInteger(parsedTahun) ||
      parsedTahun < 2000 ||
      parsedTahun > 2100
    ) {
      setError("Tahun proyek harus di antara 2000 dan 2100.");
      return;
    }
    if (!rwId || !rtId || !jenisProyek.trim() || !ukuran.trim()) {
      setError("RW/RT, jenis proyek, dan ukuran wajib diisi.");
      return;
    }

    const payload = {
      tahun: parsedTahun,
      rt_id: rtId,
      jenis_proyek: jenisProyek.trim(),
      ukuran: ukuran.trim(),
      sifat_proyek: sifatProyek,
      apbd_prov: Math.max(0, Number(apbdProv) || 0),
      apbd_kota: Math.max(0, Number(apbdKota) || 0),
      swadaya: Math.max(0, Number(swadaya) || 0),
      keterangan: keterangan.trim() || null,
    };

    const res = editingItem
      ? await updateProyek.mutateAsync({ id: editingItem.id, ...payload })
      : await createProyek.mutateAsync(payload);

    if (!res.ok) {
      setError(res.errors);
      return;
    }

    onOpenChange(false);
    await alertSuccess(
      editingItem
        ? `Proyek "${res.data.jenis_proyek}" berhasil diperbarui.`
        : `Proyek "${res.data.jenis_proyek}" berhasil ditambahkan.`
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Ubah Daftar Proyek" : "Tambah Daftar Proyek"}
          </DialogTitle>
          <DialogDescription>
            Catat proyek pembangunan berdasarkan RW/RT dan sumber pendanaan.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-(--badge-danger-border) bg-(--badge-danger-bg) px-3.5 py-2.5 text-xs font-medium text-(--badge-danger-fg)">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Tahun <span className="text-red-600">*</span>
              </label>
              <Input
                type="number"
                min={2000}
                max={2100}
                value={tahun}
                onChange={(e) => setTahun(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Sifat Proyek <span className="text-red-600">*</span>
              </label>
              <Select
                value={sifatProyek}
                onChange={(e) =>
                  setSifatProyek(
                    e.target.value as "BARU" | "REHAB" | "PERLUASAN"
                  )
                }
                required
              >
                <option value="BARU">Baru</option>
                <option value="REHAB">Rehab</option>
                <option value="PERLUASAN">Perluasan</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                RW <span className="text-red-600">*</span>
              </label>
              <Select
                value={rwId}
                onChange={(e) => {
                  setRwId(e.target.value);
                  setRtId("");
                }}
                required
              >
                <option value="">Pilih RW</option>
                {activeRw.map((rw) => (
                  <option key={rw.id} value={rw.id}>
                    RW {rw.no}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                RT <span className="text-red-600">*</span>
              </label>
              <Select
                value={rtId}
                disabled={!rwId}
                onChange={(e) => setRtId(e.target.value)}
                required
              >
                <option value="">Pilih RT</option>
                {activeRt.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    RT {rt.no}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Jenis Proyek <span className="text-red-600">*</span>
              </label>
              <Input
                value={jenisProyek}
                onChange={(e) => setJenisProyek(e.target.value)}
                placeholder="Contoh: Perbaikan Drainase / Paving Blok"
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Ukuran <span className="text-red-600">*</span>
              </label>
              <Input
                value={ukuran}
                onChange={(e) => setUkuran(e.target.value)}
                placeholder="Contoh: 120 m x 1,5 m"
                required
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-surface-muted/30 p-3.5">
            <div className="text-[11px] font-bold tracking-wider text-primary uppercase">
              Sumber Biaya (Rp)
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  APBD I (Prov)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={apbdProv}
                  onChange={(e) => setApbdProv(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  APBD II (Kota)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={apbdKota}
                  onChange={(e) => setApbdKota(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Swadaya</label>
                <Input
                  type="number"
                  min={0}
                  value={swadaya}
                  onChange={(e) => setSwadaya(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Keterangan</label>
            <Input
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Catatan tambahan (opsional)"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProyekInner() {
  const searchParams = useSearchParams();
  const { data: activeUser } = useAuthMe();

  const canCreate = canUser(activeUser, "potensi_sendiri", "C");
  const canUpdate = canUser(activeUser, "potensi_sendiri", "U");
  const canDelete = canUser(activeUser, "potensi_sendiri", "D");

  const qParam = searchParams.get("q") ?? "";
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";

  const { data: rows = [], isLoading } = useProyekList({
    q: qParam || undefined,
    rw_id: rwParam || undefined,
    rt_id: rtParam || undefined,
  });
  const deleteProyek = useDeleteProyek();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<ProyekDto | undefined>(
    undefined
  );
  const [deleteTarget, setDeleteTarget] = React.useState<ProyekDto | null>(null);

  const columns = React.useMemo<ColumnDef<ProyekDto, unknown>[]>(() => {
    const cols: ColumnDef<ProyekDto, unknown>[] = [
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
        id: "tahun",
        header: "TAHUN",
        accessorKey: "tahun",
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.tahun}</span>
        ),
      },
      {
        id: "rw",
        header: "RW",
        accessorFn: (r) => `RW ${r.rw_no}`,
      },
      {
        id: "rt",
        header: "RT",
        accessorFn: (r) => `RT ${r.rt_no}`,
      },
      {
        id: "jenis",
        header: "JENIS PROYEK",
        accessorKey: "jenis_proyek",
        cell: ({ row }) => (
          <span className="block min-w-45 max-w-65 whitespace-normal font-medium leading-snug text-foreground">
            {row.original.jenis_proyek}
          </span>
        ),
      },
      {
        id: "ukuran",
        header: "UKURAN",
        accessorKey: "ukuran",
      },
      {
        id: "sifat",
        header: "SIFAT PROYEK",
        accessorKey: "sifat_proyek",
        cell: ({ row }) => (
          <StatusBadge
            label={
              row.original.sifat_proyek === "BARU"
                ? "Baru"
                : row.original.sifat_proyek === "REHAB"
                  ? "Rehab"
                  : "Perluasan"
            }
            variant={
              row.original.sifat_proyek === "BARU"
                ? "info"
                : row.original.sifat_proyek === "REHAB"
                  ? "warning"
                  : "success"
            }
          />
        ),
      },
      {
        id: "apbd_prov",
        header: "APBD I",
        accessorKey: "apbd_prov",
        cell: ({ row }) => (
          <span className="font-mono text-xs whitespace-nowrap">
            {formatRupiah(row.original.apbd_prov)}
          </span>
        ),
      },
      {
        id: "apbd_kota",
        header: "APBD II",
        accessorKey: "apbd_kota",
        cell: ({ row }) => (
          <span className="font-mono text-xs whitespace-nowrap">
            {formatRupiah(row.original.apbd_kota)}
          </span>
        ),
      },
      {
        id: "swadaya",
        header: "SWADAYA",
        accessorKey: "swadaya",
        cell: ({ row }) => (
          <span className="font-mono text-xs whitespace-nowrap">
            {formatRupiah(row.original.swadaya)}
          </span>
        ),
      },
      {
        id: "jumlah",
        header: "JUMLAH",
        accessorKey: "total_biaya",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground whitespace-nowrap">
            {formatRupiah(row.original.total_biaya)}
          </span>
        ),
      },
      {
        id: "keterangan",
        header: "KETERANGAN",
        accessorFn: (r) => r.keterangan ?? "—",
        cell: ({ row }) => (
          <span className="block max-w-50 whitespace-normal text-xs leading-snug text-slate-600">
            {row.original.keterangan || "—"}
          </span>
        ),
      },
    ];

    if (canUpdate || canDelete) {
      cols.push({
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
            {canUpdate && (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(row.original);
                  setFormOpen(true);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 text-blue-600 transition-colors hover:bg-blue-100 cursor-pointer"
                title="Ubah"
                aria-label={`Ubah ${row.original.jenis_proyek}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteTarget(row.original)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition-colors hover:bg-red-100 cursor-pointer"
                title="Hapus"
                aria-label={`Hapus ${row.original.jenis_proyek}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ),
      });
    }

    return cols;
  }, [canUpdate, canDelete]);

  const handleExportCsv = () => {
    const headers = [
      "NO",
      "TAHUN",
      "RW",
      "RT",
      "JENIS PROYEK",
      "UKURAN",
      "SIFAT PROYEK",
      "APBD I",
      "APBD II",
      "SWADAYA",
      "JUMLAH",
      "KETERANGAN",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((r, idx) =>
        [
          idx + 1,
          r.tahun,
          `RW ${r.rw_no}`,
          `RT ${r.rt_no}`,
          `"${r.jenis_proyek.replace(/"/g, '""')}"`,
          `"${r.ukuran.replace(/"/g, '""')}"`,
          r.sifat_proyek,
          r.apbd_prov,
          r.apbd_kota,
          r.swadaya,
          r.total_biaya,
          `"${(r.keterangan ?? "").replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `buku-daftar-proyek-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="print-hidden">
        <PageHeader
          eyebrow="DATA POTENSI · BUKU DAFTAR PROYEK"
          eyebrowIcon="Hammer"
          title={`Buku Daftar Proyek ${INSTANSI_CONFIG.namaKelurahan}`}
          subtitle="Pencatatan proyek pembangunan fisik, sumber biaya (APBD I, APBD II, Swadaya), dan lokasi per RW/RT."
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  printOfficialTableDocument({
                    title: `Buku Daftar Proyek ${INSTANSI_CONFIG.namaKelurahan}`,
                    subtitle: `Daftar proyek pembangunan fisik dan sumber pembiayaan — ${INSTANSI_CONFIG.namaKelurahan}`,
                    columns: [
                      { key: "tahun", label: "Tahun", align: "center" },
                      { key: "wilayah", label: "RW / RT", align: "center" },
                      { key: "jenis", label: "Jenis Proyek" },
                      { key: "ukuran", label: "Ukuran" },
                      { key: "sifat", label: "Sifat", align: "center" },
                      { key: "apbd_prov", label: "APBD I", type: "currency" },
                      { key: "apbd_kota", label: "APBD II", type: "currency" },
                      { key: "swadaya", label: "Swadaya", type: "currency" },
                      { key: "total", label: "Jumlah", type: "currency" },
                    ],
                    rows: rows.map((r) => ({
                      tahun: r.tahun,
                      wilayah: `RW ${r.rw_no} / RT ${r.rt_no}`,
                      jenis: r.jenis_proyek,
                      ukuran: r.ukuran,
                      sifat: r.sifat_proyek,
                      apbd_prov: r.apbd_prov,
                      apbd_kota: r.apbd_kota,
                      swadaya: r.swadaya,
                      total: r.total_biaya,
                    })),
                    orientation: "landscape",
                  })
                }
                disabled={rows.length === 0}
              >
                <Printer className="h-4 w-4" />
                <span>Cetak PDF</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleExportCsv}
                disabled={rows.length === 0}
              >
                <Download className="h-4 w-4" />
                <span>Export Excel/CSV</span>
              </Button>
              {canCreate && (
                <Button
                  type="button"
                  onClick={() => {
                    setEditingItem(undefined);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Proyek</span>
                </Button>
              )}
            </>
          }
        />
      </div>

      <div className="print-hidden">
        <FilterBar
          searchPlaceholder="Cari jenis proyek, ukuran, tahun, atau keterangan..."
          showRwFilter
          showRtFilter
        />
      </div>

      {isLoading ? (
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat data daftar proyek...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          unitLabel="proyek"
          pageSize={15}
          stickyFirstColumn={false}
          stickyColumnIds={["jenis"]}
          emptyTitle="Belum ada data proyek pembangunan"
          emptyDescription="Klik '+ Tambah Proyek' untuk mencatat daftar proyek baru."
        />
      )}

      <ProyekFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingItem={editingItem}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Data Proyek?"
        description={`Hapus proyek "${deleteTarget?.jenis_proyek ?? ""}"?`}
        confirmLabel="Ya, Hapus"
        variant="destructive"
        onConfirm={async () => {
          if (!deleteTarget) return;
          const res = await deleteProyek.mutateAsync(deleteTarget.id);
          if (!res.ok) {
            await alertError(res.errors);
            return;
          }
          await alertSuccess(
            `Proyek "${deleteTarget.jenis_proyek}" berhasil dihapus.`
          );
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export function ProyekView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat daftar proyek...
        </div>
      }
    >
      <ProyekInner />
    </React.Suspense>
  );
}
