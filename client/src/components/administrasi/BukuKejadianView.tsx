"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { printOfficialTableDocument } from "@/lib/print-official";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useBukuKejadianList,
  useCreateBukuKejadian,
  useDeleteBukuKejadian,
  useUpdateBukuKejadian,
  type BukuKejadianDto,
} from "@/lib/api/administrasi-api";
import { useMasterList } from "@/lib/api/master-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { formatTanggalId } from "@/lib/data/kependudukanHelpers";
import { useFeatureGating } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FeatureGate, GatedButton } from "@/components/shared/FeatureGate";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const HARI_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

function getNamaHari(isoDate: string): string {
  if (!isoDate) return "—";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "—";
  return HARI_ID[d.getDay()] ?? "—";
}

function KejadianFormModal({
  open,
  onOpenChange,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: BukuKejadianDto;
}) {
  if (!open) return null;
  return (
    <KejadianFormInner
      key={editingItem?.id ?? "new"}
      open={open}
      onOpenChange={onOpenChange}
      editingItem={editingItem}
    />
  );
}

function KejadianFormInner({
  open,
  onOpenChange,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: BukuKejadianDto;
}) {
  const { data: rwList = [] } = useRwList({ all: false, aktif: true });
  const { data: rtList = [] } = useRtList({ all: false, aktif: true });
  const { data: activeJenis = [] } = useMasterList("jenis-kejadian", {
    aktif: true,
  });

  const createMutation = useCreateBukuKejadian();
  const updateMutation = useUpdateBukuKejadian();

  const activeRw = React.useMemo(
    () => [...rwList].sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const [tanggal, setTanggal] = React.useState(
    editingItem?.tanggal ?? new Date().toISOString().slice(0, 10)
  );
  const [jam, setJam] = React.useState(editingItem?.jam ?? "09:00");
  const [rwId, setRwId] = React.useState(editingItem?.rw_id ?? "");
  const [rtId, setRtId] = React.useState(editingItem?.rt_id ?? "");
  const [jenisId, setJenisId] = React.useState(
    editingItem?.jenis_kejadian_id ?? ""
  );
  const [lokasi, setLokasi] = React.useState(editingItem?.lokasi ?? "");
  const [asalKejadian, setAsalKejadian] = React.useState(
    editingItem?.asal_kejadian ?? ""
  );
  const [korbanJiwa, setKorbanJiwa] = React.useState(
    editingItem?.korban_jiwa ?? ""
  );
  const [kerugianKekayaan, setKerugianKekayaan] = React.useState(
    editingItem?.kerugian_kekayaan ?? ""
  );
  const [upaya, setUpaya] = React.useState(
    editingItem?.upaya_penanggulangan ?? ""
  );
  const [formError, setFormError] = React.useState<string | null>(null);

  const filteredRts = React.useMemo(
    () =>
      rwId
        ? rtList
            .filter((r) => r.rw_id === rwId)
            .sort((a, b) => Number(a.no) - Number(b.no))
        : [],
    [rtList, rwId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !tanggal ||
      !jam.trim() ||
      !rtId ||
      !jenisId ||
      !lokasi.trim() ||
      !upaya.trim()
    ) {
      setFormError("Semua field bertanda * wajib diisi.");
      return;
    }

    const payload = {
      tanggal,
      jam: jam.trim(),
      lokasi: lokasi.trim(),
      rt_id: rtId,
      jenis_kejadian_id: jenisId,
      asal_kejadian: asalKejadian.trim() || null,
      korban_jiwa: korbanJiwa.trim() || null,
      kerugian_kekayaan: kerugianKekayaan.trim() || null,
      upaya_penanggulangan: upaya.trim(),
    };

    const res = editingItem
      ? await updateMutation.mutateAsync({ id: editingItem.id, ...payload })
      : await createMutation.mutateAsync(payload);

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    onOpenChange(false);
    await alertSuccess(
      editingItem
        ? "Catatan kejadian berhasil diperbarui."
        : "Catatan kejadian berhasil disimpan."
    );
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Ubah Catatan Kejadian" : "Catat Kejadian Trantibum"}
          </DialogTitle>
          <DialogDescription>
            Buku Kejadian / Ketenteraman &amp; Ketertiban Umum.
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <div className="rounded-xl border border-(--badge-danger-border) bg-(--badge-danger-bg) px-3.5 py-2.5 text-xs font-medium text-(--badge-danger-fg)">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Tanggal *{" "}
                <span className="font-normal text-primary">
                  ({getNamaHari(tanggal)})
                </span>
              </label>
              <Input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Jam *</label>
              <Input
                type="time"
                value={jam}
                onChange={(e) => setJam(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">RW *</label>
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
              <label className="block text-xs font-semibold">RT *</label>
              <Select
                value={rtId}
                disabled={!rwId}
                onChange={(e) => setRtId(e.target.value)}
                required
              >
                <option value="">Pilih RT</option>
                {filteredRts.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    RT {rt.no}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Jenis Kejadian *
              </label>
              <Select
                value={jenisId}
                onChange={(e) => setJenisId(e.target.value)}
                required
              >
                <option value="">Pilih Jenis Kejadian</option>
                {activeJenis.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.nama}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Jalan / Lokasi *
              </label>
              <Input
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                placeholder="Jl. Sekeloa Tengah..."
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Asal Kejadian (Opsional)
              </label>
              <Input
                value={asalKejadian}
                onChange={(e) => setAsalKejadian(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Akibat — Korban Jiwa (Opsional)
              </label>
              <Input
                value={korbanJiwa}
                onChange={(e) => setKorbanJiwa(e.target.value)}
                placeholder="Nihil / keterangan"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Akibat — Kekayaan (Opsional)
              </label>
              <Input
                value={kerugianKekayaan}
                onChange={(e) => setKerugianKekayaan(e.target.value)}
                placeholder="Estimasi kerugian materiil..."
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Upaya Penanggulangan *
              </label>
              <Input
                value={upaya}
                onChange={(e) => setUpaya(e.target.value)}
                placeholder="Koordinasi Linmas, pemadam, dll..."
                required
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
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

function BukuKejadianInner() {
  const { data: activeUser } = useAuthMe();
  const activeRole = activeUser?.role.kode ?? null;
  const gating = useFeatureGating("buku_kejadian");

  const canCreate = canUser(activeUser, "trantibum", "C");
  const canUpdate = canUser(activeUser, "trantibum", "U");
  const canDelete = canUser(activeUser, "trantibum", "D");

  const { qParam, rwParam, rtParam, pageParam, handlePageChange } =
    useUrlPagination();

  const { data: rawRows = [] } = useBukuKejadianList({
    rw_id: rwParam || undefined,
    rt_id: rtParam || undefined,
  });

  const rows = React.useMemo(() => {
    const qLower = qParam.trim().toLowerCase();
    return rawRows.filter((k) => {
      if (!qLower) return true;
      const hari = getNamaHari(k.tanggal);
      const hay = `${k.lokasi} ${k.jenis_kejadian_nama} ${k.upaya_penanggulangan} ${hari}`.toLowerCase();
      return hay.includes(qLower);
    });
  }, [rawRows, qParam]);

  const deleteMutation = useDeleteBukuKejadian();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BukuKejadianDto | undefined>(
    undefined
  );
  const [deleteTarget, setDeleteTarget] =
    React.useState<BukuKejadianDto | null>(null);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess("Catatan kejadian berhasil dihapus.");
    setDeleteTarget(null);
  };

  const columns = React.useMemo<ColumnDef<BukuKejadianDto, unknown>[]>(() => {
    const cols: ColumnDef<BukuKejadianDto, unknown>[] = [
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
        id: "tanggal",
        header: "TANGGAL",
        accessorFn: (r) => formatTanggalId(r.tanggal),
      },
      {
        id: "hari",
        header: "HARI",
        accessorFn: (r) => getNamaHari(r.tanggal),
      },
      { id: "jam", header: "JAM", accessorFn: (r) => r.jam },
      {
        id: "lokasi",
        header: "JALAN / LOKASI",
        accessorFn: (r) => r.lokasi,
        cell: ({ row }) => (
          <div className="min-w-37.5 max-w-55 whitespace-normal font-medium leading-snug text-foreground">
            {row.original.lokasi}
          </div>
        ),
      },
      { id: "rw", header: "RW", accessorFn: (r) => `RW ${r.rw_no}` },
      { id: "rt", header: "RT", accessorFn: (r) => `RT ${r.rt_no}` },
      {
        id: "jenis",
        header: "JENIS KEJADIAN",
        accessorFn: (r) => r.jenis_kejadian_nama,
      },
      {
        id: "asal",
        header: "ASAL KEJADIAN",
        accessorFn: (r) => r.asal_kejadian || "—",
      },
      {
        id: "korban",
        header: "KORBAN JIWA",
        accessorFn: (r) => r.korban_jiwa || "—",
      },
      {
        id: "kekayaan",
        header: "AKIBAT KEKAYAAN",
        accessorFn: (r) => r.kerugian_kekayaan || "—",
      },
      {
        id: "upaya",
        header: "UPAYA PENANGGULANGAN",
        accessorFn: (r) => r.upaya_penanggulangan,
        cell: ({ row }) => (
          <div className="min-w-40 max-w-65 whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.upaya_penanggulangan}
          </div>
        ),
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
                  setEditing(row.original);
                  setFormOpen(true);
                }}
                className="h-7 shrink-0 gap-1 border-blue-200 bg-blue-50/60 px-2.5 text-xs font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-100"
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
  }, [canUpdate, canDelete]);

  const handleExportCsv = () => {
    const lines = [
      "TANGGAL,HARI,JAM,LOKASI,RW,RT,JENIS_KEJADIAN,ASAL_KEJADIAN,KORBAN_JIWA,AKIBAT_KEKAYAAN,UPAYA_PENANGGULANGAN",
      ...rows.map((r) =>
        [
          r.tanggal,
          getNamaHari(r.tanggal),
          r.jam,
          `"${r.lokasi}"`,
          `RW ${r.rw_no}`,
          `RT ${r.rt_no}`,
          `"${r.jenis_kejadian_nama}"`,
          `"${r.asal_kejadian ?? ""}"`,
          `"${r.korban_jiwa ?? ""}"`,
          `"${r.kerugian_kekayaan ?? ""}"`,
          `"${r.upaya_penanggulangan}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `buku-kejadian-trantibum.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="print-hidden">
        <PageHeader
          eyebrow="TRANTIBUM KELURAHAN"
          eyebrowIcon="ShieldAlert"
          title="Trantibum / Buku Kejadian"
          subtitle={`Pencatatan peristiwa keamanan, ketertiban, dan bencana — ${INSTANSI_CONFIG.namaKelurahan}.`}
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  printOfficialTableDocument({
                    title: "Buku Kejadian / Trantibum",
                    subtitle: `Pencatatan peristiwa keamanan, ketertiban, dan bencana — ${INSTANSI_CONFIG.namaKelurahan}`,
                    columns: [
                      { key: "tanggal", label: "Tanggal", type: "date" },
                      { key: "jam", label: "Jam", align: "center" },
                      { key: "wilayah", label: "RW / RT", align: "center" },
                      { key: "lokasi", label: "Lokasi" },
                      { key: "jenis", label: "Jenis Kejadian" },
                      { key: "korban", label: "Korban Jiwa" },
                      { key: "upaya", label: "Upaya Penanggulangan" },
                    ],
                    rows: rows.map((r) => ({
                      tanggal: r.tanggal,
                      jam: r.jam,
                      wilayah: `RW ${r.rw_no} / RT ${r.rt_no}`,
                      lokasi: r.lokasi,
                      jenis: r.jenis_kejadian_nama,
                      korban: r.korban_jiwa ?? "-",
                      upaya: r.upaya_penanggulangan,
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
                <GatedButton
                  fitur="buku_kejadian"
                  type="button"
                  onClick={() => {
                    setEditing(undefined);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>Catat Kejadian</span>
                </GatedButton>
              )}
            </>
          }
        />
      </div>

      {!gating.ready ? (
        <FeatureGate
          fitur="buku_kejadian"
          featureLabel="Trantibum / Buku Kejadian"
          canManageMasters={activeRole === "KASI_PEM"}
        >
          {null}
        </FeatureGate>
      ) : (
        <>
          <div className="print-hidden">
            <FilterBar
              searchPlaceholder="Cari lokasi, jenis kejadian, upaya penanggulangan, atau hari..."
              showRwFilter
              showRtFilter
            />
          </div>

          <DataTable
            columns={columns}
            data={rows}
            unitLabel="kejadian"
            stickyFirstColumn={false}
            page={pageParam}
            onPageChange={handlePageChange}
            emptyTitle="Belum ada catatan kejadian"
            emptyDescription="Klik '+ Catat Kejadian' untuk mencatat peristiwa trantibum."
          />
        </>
      )}

      <KejadianFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingItem={editing}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Catatan Kejadian?"
        description={`Catatan kejadian tanggal ${formatTanggalId(deleteTarget?.tanggal)} di ${deleteTarget?.lokasi ?? ""} akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

export function BukuKejadianView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat Buku Kejadian...
        </div>
      }
    >
      <BukuKejadianInner />
    </React.Suspense>
  );
}
