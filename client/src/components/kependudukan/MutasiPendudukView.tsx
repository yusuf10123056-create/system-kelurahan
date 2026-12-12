"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateMutasi,
  useDeleteMutasi,
  useKeluargaList,
  useMutasiList,
  usePendudukList,
  type MutasiDto,
} from "@/lib/api/kependudukan-api";
import { useMasterList } from "@/lib/api/master-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { formatTanggalId, isValid16Digit } from "@/lib/data/kependudukanHelpers";
import { useFeatureGating } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FeatureGate, GatedButton } from "@/components/shared/FeatureGate";
import { WargaSearchSelect } from "@/components/shared/WargaSearchSelect";
import { KeluargaSearchSelect } from "@/components/shared/KeluargaSearchSelect";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function MutasiFormModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!open) return null;
  return <MutasiFormInner open={open} onOpenChange={onOpenChange} />;
}

function MutasiFormInner({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: keluargaList = [] } = useKeluargaList();
  const { data: aktifPenduduk = [] } = usePendudukList({
    status_penduduk: "AKTIF",
  });
  const { data: activeAgama = [] } = useMasterList("agama", { aktif: true });
  const { data: activePendidikan = [] } = useMasterList("pendidikan", {
    aktif: true,
  });
  const { data: activePekerjaan = [] } = useMasterList("pekerjaan", {
    aktif: true,
  });
  const { data: activeHubungan = [] } = useMasterList("hubungan-keluarga", {
    aktif: true,
  });
  const { data: activeStatusKawin = [] } = useMasterList("status-perkawinan", {
    aktif: true,
  });

  const createMutation = useCreateMutasi();

  const [jenis, setJenis] = React.useState<
    "LAHIR" | "MATI" | "PINDAH" | "DATANG"
  >(aktifPenduduk.length > 0 ? "PINDAH" : "LAHIR");
  const [pendudukId, setPendudukId] = React.useState("");
  const [tglPerubahan, setTglPerubahan] = React.useState(
    new Date().toISOString().slice(0, 10)
  );
  const [keterangan, setKeterangan] = React.useState("");

  // Untuk LAHIR / DATANG
  const [keluargaId, setKeluargaId] = React.useState("");
  const [nikBaru, setNikBaru] = React.useState("");
  const [namaBaru, setNamaBaru] = React.useState("");
  const [jkBaru, setJkBaru] = React.useState<"L" | "P">("L");
  const [tempatLahirBaru, setTempatLahirBaru] = React.useState("Bandung");
  const [tglLahirBaru, setTglLahirBaru] = React.useState("");
  const [hubunganId, setHubunganId] = React.useState("");
  const [agamaId, setAgamaId] = React.useState("");
  const [statusKawinId, setStatusKawinId] = React.useState("");
  const [pendidikanId, setPendidikanId] = React.useState("");
  const [pekerjaanId, setPekerjaanId] = React.useState("");
  const [namaAyah, setNamaAyah] = React.useState("");
  const [namaIbu, setNamaIbu] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (jenis === "MATI" || jenis === "PINDAH") {
      if (!pendudukId) {
        setFormError("Penduduk aktif wajib dipilih.");
        return;
      }
      const res = await createMutation.mutateAsync({
        jenis,
        tgl_perubahan: tglPerubahan,
        penduduk_id: pendudukId,
        keterangan: keterangan.trim() || null,
      });
      if (!res.ok) {
        setFormError(res.errors);
        return;
      }
      onOpenChange(false);
      await alertSuccess(`Mutasi ${jenis} berhasil dicatat.`);
      return;
    }

    if (!keluargaId) {
      setFormError("Kartu Keluarga tujuan wajib dipilih.");
      return;
    }
    if (!isValid16Digit(nikBaru)) {
      setFormError("NIK warga baru harus tepat 16 digit angka.");
      return;
    }
    if (!namaBaru.trim() || !tempatLahirBaru.trim()) {
      setFormError("Nama lengkap dan tempat lahir wajib diisi.");
      return;
    }
    if (
      !hubunganId ||
      !agamaId ||
      !statusKawinId ||
      !pendidikanId ||
      !pekerjaanId ||
      !namaAyah.trim() ||
      !namaIbu.trim()
    ) {
      setFormError("Lengkapi seluruh biodata penduduk baru.");
      return;
    }

    const res = await createMutation.mutateAsync({
      jenis,
      tgl_perubahan: tglPerubahan,
      keterangan: keterangan.trim() || null,
      keluarga_id: keluargaId,
      nik: nikBaru.trim(),
      nama: namaBaru.trim(),
      hubungan_id: hubunganId,
      jenis_kelamin: jkBaru,
      tempat_lahir: tempatLahirBaru.trim(),
      tgl_lahir: jenis === "LAHIR" ? tglPerubahan : tglLahirBaru || tglPerubahan,
      status_kawin_id: statusKawinId,
      agama_id: agamaId,
      pendidikan_id: pendidikanId,
      pekerjaan_id: pekerjaanId,
      nama_ayah: namaAyah.trim(),
      nama_ibu: namaIbu.trim(),
    });

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    onOpenChange(false);
    await alertSuccess(
      `Mutasi ${jenis} untuk "${namaBaru.trim()}" berhasil dicatat.`
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Catat Mutasi Penduduk (LAMPID)</DialogTitle>
          <DialogDescription>
            Perubahan penduduk: Lahir, Mati, Pindah, atau Datang (LAMPID).
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Sebab Mutasi (LAMPID) *
              </label>
              <Select
                value={jenis}
                onChange={(e) =>
                  setJenis(
                    e.target.value as "LAHIR" | "MATI" | "PINDAH" | "DATANG"
                  )
                }
              >
                <option value="LAHIR">Lahir (Penduduk Baru)</option>
                <option value="MATI">Mati (Penduduk Aktif → Meninggal)</option>
                <option value="PINDAH">Pindah (Penduduk Aktif → Pindah)</option>
                <option value="DATANG">Datang (Penduduk Masuk)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Tanggal Perubahan *
              </label>
              <Input
                type="date"
                value={tglPerubahan}
                onChange={(e) => setTglPerubahan(e.target.value)}
                required
              />
            </div>
          </div>

          {jenis === "MATI" || jenis === "PINDAH" ? (
            <div className="space-y-2 rounded-xl border border-border p-4">
              <div className="text-xs font-semibold">
                Cari & Pilih Penduduk Aktif *
              </div>
              <WargaSearchSelect
                pendudukList={aktifPenduduk}
                selectedId={pendudukId}
                searchPlaceholder="Ketik NIK 16 digit atau nama penduduk..."
                emptyOptionLabel="Pilih Penduduk Aktif"
                required
                onSelect={(p) => setPendudukId(p.id)}
                onClear={() => setPendudukId("")}
              />
            </div>
          ) : (
            <div className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold">
                  Kartu Keluarga Tujuan *
                </label>
                <KeluargaSearchSelect
                  keluargaList={keluargaList}
                  selectedId={keluargaId}
                  onSelect={(kk) => setKeluargaId(kk.id)}
                  onClear={() => setKeluargaId("")}
                  searchPlaceholder="Ketik No. KK, kepala keluarga, atau alamat..."
                  emptyOptionLabel="Pilih Kartu Keluarga"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  NIK (16 digit) *
                </label>
                <Input
                  value={nikBaru}
                  maxLength={16}
                  onChange={(e) =>
                    setNikBaru(e.target.value.replace(/\D/g, ""))
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Nama Lengkap *
                </label>
                <Input
                  value={namaBaru}
                  onChange={(e) => setNamaBaru(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Jenis Kelamin
                </label>
                <Select
                  value={jkBaru}
                  onChange={(e) => setJkBaru(e.target.value as "L" | "P")}
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Hubungan Keluarga *
                </label>
                <Select
                  value={hubunganId}
                  onChange={(e) => setHubunganId(e.target.value)}
                  required
                >
                  <option value="">Pilih Hubungan</option>
                  {activeHubungan.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Tempat Lahir *
                </label>
                <Input
                  value={tempatLahirBaru}
                  onChange={(e) => setTempatLahirBaru(e.target.value)}
                  required
                />
              </div>
              {jenis === "DATANG" && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold">
                    Tanggal Lahir *
                  </label>
                  <Input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={tglLahirBaru}
                    onChange={(e) => setTglLahirBaru(e.target.value)}
                    required
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Agama *</label>
                <Select
                  value={agamaId}
                  onChange={(e) => setAgamaId(e.target.value)}
                  required
                >
                  <option value="">Pilih Agama</option>
                  {activeAgama.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Status Perkawinan *
                </label>
                <Select
                  value={statusKawinId}
                  onChange={(e) => setStatusKawinId(e.target.value)}
                  required
                >
                  <option value="">Pilih Status</option>
                  {activeStatusKawin.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Pendidikan *
                </label>
                <Select
                  value={pendidikanId}
                  onChange={(e) => setPendidikanId(e.target.value)}
                  required
                >
                  <option value="">Pilih Pendidikan</option>
                  {activePendidikan.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Pekerjaan *
                </label>
                <Select
                  value={pekerjaanId}
                  onChange={(e) => setPekerjaanId(e.target.value)}
                  required
                >
                  <option value="">Pilih Pekerjaan</option>
                  {activePekerjaan.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Nama Ayah *
                </label>
                <Input
                  value={namaAyah}
                  onChange={(e) => setNamaAyah(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Nama Ibu *
                </label>
                <Input
                  value={namaIbu}
                  onChange={(e) => setNamaIbu(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Keterangan (Opsional)
            </label>
            <Input
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Catatan perubahan penduduk..."
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Menyimpan..." : "Simpan Mutasi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MutasiPendudukInner() {
  const { data: activeUser } = useAuthMe();
  const activeRole = activeUser?.role.kode ?? null;
  const gating = useFeatureGating("mutasi_penduduk");

  const canCreate = canUser(activeUser, "kependudukan", "C");
  const canDelete = canUser(activeUser, "kependudukan", "D");

  const { qParam, rwParam, rtParam, pageParam, handlePageChange } =
    useUrlPagination();
  const [jenisFilter, setJenisFilter] = React.useState<string>("ALL");

  const { data: list = [] } = useMutasiList({
    q: qParam || undefined,
    rw_id: rwParam || undefined,
    rt_id: rtParam || undefined,
    jenis: jenisFilter,
  });

  const deleteMutation = useDeleteMutasi();
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<MutasiDto | null>(null);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(
      `Catatan mutasi ${deleteTarget.jenis} untuk "${deleteTarget.nama}" dihapus.`
    );
    setDeleteTarget(null);
  };

  const columns = React.useMemo<ColumnDef<MutasiDto, unknown>[]>(() => {
    const cols: ColumnDef<MutasiDto, unknown>[] = [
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
        id: "nama",
        header: "NAMA",
        accessorFn: (r) => r.nama,
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.nama}
          </span>
        ),
      },
      {
        id: "nik",
        header: "NIK",
        accessorFn: (r) => r.nik,
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.nik}</span>
        ),
      },
      {
        id: "jk",
        header: "L/P",
        accessorFn: (r) => r.jenis_kelamin,
      },
      {
        id: "ttl",
        header: "TTL",
        accessorFn: (r) =>
          `${r.tempat_lahir}, ${formatTanggalId(r.tgl_lahir)}`,
      },
      {
        id: "status",
        header: "STATUS",
        accessorFn: (r) => r.status_kawin_nama,
      },
      {
        id: "agama",
        header: "AGAMA",
        accessorFn: (r) => r.agama_nama,
      },
      {
        id: "pendidikan",
        header: "PENDIDIKAN",
        accessorFn: (r) => r.pendidikan_nama,
      },
      {
        id: "pekerjaan",
        header: "PEKERJAAN",
        accessorFn: (r) => r.pekerjaan_nama,
      },
      {
        id: "kedudukan",
        header: "KEDUDUKAN",
        accessorFn: (r) => r.hubungan_nama,
      },
      {
        id: "rw_rt",
        header: "RW/RT",
        accessorFn: (r) => `RW ${r.rw_no} / RT ${r.rt_no}`,
      },
      {
        id: "alamat",
        header: "ALAMAT",
        accessorFn: (r) => r.alamat,
        cell: ({ row }) => (
          <div className="min-w-[150px] max-w-[220px] whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.alamat}
          </div>
        ),
      },
      {
        id: "tgl_perubahan",
        header: "TGL PERUBAHAN",
        accessorFn: (r) => formatTanggalId(r.tgl_perubahan),
      },
      {
        id: "jenis",
        header: "SEBAB (LAMPID)",
        accessorFn: (r) => r.jenis,
        cell: ({ row }) => {
          const j = row.original.jenis;
          return (
            <StatusBadge
              label={j}
              variant={
                j === "LAHIR" || j === "DATANG"
                  ? "success"
                  : j === "PINDAH"
                    ? "warning"
                    : "danger"
              }
            />
          );
        },
      },
      {
        id: "keterangan",
        header: "KETERANGAN",
        accessorFn: (r) => r.keterangan || "—",
        cell: ({ row }) => (
          <div className="min-w-[140px] max-w-[220px] whitespace-normal text-xs leading-snug text-slate-600">
            {row.original.keterangan || "—"}
          </div>
        ),
      },
    ];

    if (canDelete) {
      cols.push({
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDeleteTarget(row.original)}
              className="h-7 shrink-0 gap-1 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
              title="Hapus koreksi"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </Button>
          </div>
        ),
      });
    }

    return cols;
  }, [canDelete]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="MUTASI KEPENDUDUKAN"
        eyebrowIcon="History"
        title="Mutasi Penduduk (LAMPID)"
        subtitle={`Pencatatan peristiwa Lahir, Mati, Pindah, dan Datang — ${INSTANSI_CONFIG.namaKelurahan}.`}
        actions={
          canCreate ? (
            <GatedButton
              fitur="mutasi_penduduk"
              type="button"
              onClick={() => setFormOpen(true)}
            >
              <Plus className="h-4 w-4" />
              <span>Catat Mutasi</span>
            </GatedButton>
          ) : undefined
        }
      />

      {!gating.ready ? (
        <FeatureGate
          fitur="mutasi_penduduk"
          featureLabel="Mutasi Penduduk (LAMPID)"
          canManageMasters={activeRole === "KASI_PEM"}
        >
          {null}
        </FeatureGate>
      ) : (
        <>
          <FilterBar
            searchPlaceholder="Cari nama, NIK, alamat, sebab, atau keterangan..."
            showRwFilter
            showRtFilter
            extraSlot={
              <div className="w-full md:w-44">
                <Select
                  value={jenisFilter}
                  onChange={(e) => setJenisFilter(e.target.value)}
                >
                  <option value="ALL">Semua Sebab</option>
                  <option value="LAHIR">Lahir</option>
                  <option value="MATI">Mati</option>
                  <option value="PINDAH">Pindah</option>
                  <option value="DATANG">Datang</option>
                </Select>
              </div>
            }
          />

          <DataTable
            columns={columns}
            data={list}
            unitLabel="mutasi"
            stickyFirstColumn={false}
            stickyColumnIds={["nama"]}
            page={pageParam}
            onPageChange={handlePageChange}
            emptyTitle="Belum ada catatan mutasi"
            emptyDescription="Klik '+ Catat Mutasi' untuk mencatat peristiwa LAMPID."
          />
        </>
      )}

      <MutasiFormModal open={formOpen} onOpenChange={setFormOpen} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Catatan Mutasi?"
        description={`Menghapus catatan ${deleteTarget?.jenis ?? ""} untuk "${deleteTarget?.nama ?? ""}". Untuk mutasi MATI/PINDAH, status penduduk otomatis dikembalikan ke AKTIF.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

export function MutasiPendudukView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat Mutasi Penduduk...
        </div>
      }
    >
      <MutasiPendudukInner />
    </React.Suspense>
  );
}
