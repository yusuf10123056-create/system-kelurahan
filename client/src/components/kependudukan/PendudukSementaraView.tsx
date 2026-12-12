"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreatePendudukSementara,
  useDeletePendudukSementara,
  usePendudukSementaraList,
  useUpdatePendudukSementara,
  type PendudukSementaraDto,
} from "@/lib/api/kependudukan-api";
import { useMasterList } from "@/lib/api/master-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type KategoriAsal = "DALAM_KOTA" | "LUAR_KOTA_JABAR" | "LUAR_JABAR";

const KATEGORI_ASAL_LABEL: Record<KategoriAsal, string> = {
  DALAM_KOTA: "Dalam Kota Bandung",
  LUAR_KOTA_JABAR: "Luar Kota (Jawa Barat)",
  LUAR_JABAR: "Luar Jawa Barat",
};

function SementaraFormModal({
  open,
  onOpenChange,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: PendudukSementaraDto;
}) {
  if (!open) return null;
  return (
    <SementaraFormInner
      key={editingItem?.id ?? "new"}
      open={open}
      onOpenChange={onOpenChange}
      editingItem={editingItem}
    />
  );
}

function SementaraFormInner({
  open,
  onOpenChange,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: PendudukSementaraDto;
}) {
  const { data: rwList = [] } = useRwList({ all: false, aktif: true });
  const { data: rtList = [] } = useRtList({ all: false, aktif: true });
  const { data: activeAgama = [] } = useMasterList("agama", { aktif: true });
  const { data: activePendidikan = [] } = useMasterList("pendidikan", {
    aktif: true,
  });
  const { data: activePekerjaan = [] } = useMasterList("pekerjaan", {
    aktif: true,
  });
  const { data: activeStatusKawin = [] } = useMasterList("status-perkawinan", {
    aktif: true,
  });

  const createMutation = useCreatePendudukSementara();
  const updateMutation = useUpdatePendudukSementara();

  const activeRw = React.useMemo(
    () => [...rwList].sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const [nama, setNama] = React.useState(editingItem?.nama ?? "");
  const [nik, setNik] = React.useState(editingItem?.nik ?? "");
  const [jk, setJk] = React.useState<"L" | "P">(
    editingItem?.jenis_kelamin ?? "L"
  );
  const [tempatLahir, setTempatLahir] = React.useState(
    editingItem?.tempat_lahir ?? ""
  );
  const [tglLahir, setTglLahir] = React.useState(editingItem?.tgl_lahir ?? "");
  const [statusKawinId, setStatusKawinId] = React.useState(
    editingItem?.status_kawin_id ?? ""
  );
  const [agamaId, setAgamaId] = React.useState(editingItem?.agama_id ?? "");
  const [pendidikanId, setPendidikanId] = React.useState(
    editingItem?.pendidikan_id ?? ""
  );
  const [pekerjaanId, setPekerjaanId] = React.useState(
    editingItem?.pekerjaan_id ?? ""
  );
  const [kedudukan, setKedudukan] = React.useState(
    editingItem?.kedudukan ?? "Penduduk Sementara"
  );
  const [asalDaerah, setAsalDaerah] = React.useState(
    editingItem?.asal_daerah ?? ""
  );
  const [kategoriAsal, setKategoriAsal] = React.useState<KategoriAsal>(
    editingItem?.kategori_asal ?? "LUAR_KOTA_JABAR"
  );
  const [rwId, setRwId] = React.useState(editingItem?.rw_id ?? "");
  const [rtId, setRtId] = React.useState(editingItem?.rt_id ?? "");
  const [alamatTujuan, setAlamatTujuan] = React.useState(
    editingItem?.alamat_tujuan ?? ""
  );
  const [mulaiTinggal, setMulaiTinggal] = React.useState(
    editingItem?.mulai_tinggal ?? new Date().toISOString().slice(0, 10)
  );
  const [selesaiTinggal, setSelesaiTinggal] = React.useState(
    editingItem?.selesai_tinggal ?? ""
  );
  const [maksudTujuan, setMaksudTujuan] = React.useState(
    editingItem?.maksud_tujuan ?? ""
  );
  const [dokumentasi, setDokumentasi] = React.useState(
    editingItem?.dokumentasi_url ?? ""
  );
  const [kontak, setKontak] = React.useState(editingItem?.kontak ?? "");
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

    if (nik.trim() && !isValid16Digit(nik)) {
      setFormError("NIK (jika diisi) harus tepat 16 digit angka.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (!tglLahir || tglLahir > today) {
      setFormError("Tanggal lahir wajib diisi dan tidak boleh di masa depan.");
      return;
    }
    if (mulaiTinggal < tglLahir) {
      setFormError("Tanggal mulai tinggal tidak boleh lebih awal dari tanggal lahir.");
      return;
    }
    if (selesaiTinggal && selesaiTinggal < mulaiTinggal) {
      setFormError("Tanggal selesai tinggal harus >= mulai tinggal.");
      return;
    }
    if (
      !nama.trim() ||
      !tempatLahir.trim() ||
      !statusKawinId ||
      !agamaId ||
      !pendidikanId ||
      !pekerjaanId ||
      !asalDaerah.trim() ||
      !rtId ||
      !alamatTujuan.trim() ||
      !maksudTujuan.trim()
    ) {
      setFormError("Semua field bertanda * wajib dilengkapi.");
      return;
    }

    const payload = {
      nama: nama.trim(),
      nik: nik.trim() || null,
      jenis_kelamin: jk,
      tempat_lahir: tempatLahir.trim(),
      tgl_lahir: tglLahir,
      status_kawin_id: statusKawinId,
      agama_id: agamaId,
      pendidikan_id: pendidikanId,
      pekerjaan_id: pekerjaanId,
      kedudukan: kedudukan.trim() || "Penduduk Sementara",
      asal_daerah: asalDaerah.trim(),
      kategori_asal: kategoriAsal,
      rt_id: rtId,
      alamat_tujuan: alamatTujuan.trim(),
      mulai_tinggal: mulaiTinggal,
      selesai_tinggal: selesaiTinggal || null,
      maksud_tujuan: maksudTujuan.trim(),
      dokumentasi_url: dokumentasi.trim() || null,
      kontak: kontak.trim() || "-",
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
        ? `Data penduduk sementara "${nama.trim()}" diperbarui.`
        : `Penduduk sementara "${nama.trim()}" berhasil ditambahkan.`
    );
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem
              ? "Ubah Penduduk Sementara"
              : "Tambah Penduduk Sementara (Antar-Wilayah)"}
          </DialogTitle>
          <DialogDescription>
            Penduduk non-permanen (Format Model A.2) yang tinggal sementara di wilayah kelurahan.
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
                Nama Lengkap *
              </label>
              <Input
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                NIK (16 digit, opsional)
              </label>
              <Input
                value={nik}
                maxLength={16}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))}
                placeholder="Opsional"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Jenis Kelamin *
              </label>
              <Select
                value={jk}
                onChange={(e) => setJk(e.target.value as "L" | "P")}
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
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
                Tempat Lahir *
              </label>
              <Input
                value={tempatLahir}
                onChange={(e) => setTempatLahir(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Tanggal Lahir *
              </label>
              <Input
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={tglLahir}
                onChange={(e) => setTglLahir(e.target.value)}
                required
              />
            </div>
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
              <label className="block text-xs font-semibold">Pekerjaan *</label>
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
                Kedudukan dalam Keluarga
              </label>
              <Input
                value={kedudukan}
                onChange={(e) => setKedudukan(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Asal Daerah *
              </label>
              <Input
                value={asalDaerah}
                onChange={(e) => setAsalDaerah(e.target.value)}
                placeholder="Contoh: Kab. Garut / Kec. Cicendo"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Kategori Asal *
              </label>
              <Select
                value={kategoriAsal}
                onChange={(e) => setKategoriAsal(e.target.value as KategoriAsal)}
              >
                <option value="DALAM_KOTA">Dalam Kota Bandung</option>
                <option value="LUAR_KOTA_JABAR">Luar Kota (Jawa Barat)</option>
                <option value="LUAR_JABAR">Luar Jawa Barat</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Kontak / HP</label>
              <Input
                value={kontak}
                onChange={(e) => setKontak(e.target.value)}
                placeholder="08..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">RW Tujuan *</label>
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
              <label className="block text-xs font-semibold">RT Tujuan *</label>
              <Select
                value={rtId}
                onChange={(e) => setRtId(e.target.value)}
                disabled={!rwId}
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
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Alamat Tujuan *
              </label>
              <Input
                value={alamatTujuan}
                onChange={(e) => setAlamatTujuan(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Mulai Tinggal *
              </label>
              <Input
                type="date"
                value={mulaiTinggal}
                onChange={(e) => setMulaiTinggal(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Tanggal Pindah / Selesai Tinggal
              </label>
              <Input
                type="date"
                value={selesaiTinggal}
                onChange={(e) => setSelesaiTinggal(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Maksud &amp; Tujuan *
              </label>
              <Input
                value={maksudTujuan}
                onChange={(e) => setMaksudTujuan(e.target.value)}
                placeholder="Kuliah / Bekerja / Mengontrak"
                required
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Nama Berkas Dokumentasi (Dummy)
              </label>
              <Input
                value={dokumentasi}
                onChange={(e) => setDokumentasi(e.target.value)}
                placeholder="surat-domisili-sementara.pdf"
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

function PendudukSementaraInner() {
  const { data: activeUser } = useAuthMe();
  const activeRole = activeUser?.role.kode ?? null;
  const gating = useFeatureGating("penduduk_sementara");

  const canCreate = canUser(activeUser, "kependudukan", "C");
  const canUpdate = canUser(activeUser, "kependudukan", "U");
  const canDelete = canUser(activeUser, "kependudukan", "D");

  const { qParam, rwParam, rtParam, pageParam, handlePageChange } =
    useUrlPagination();
  const { data: list = [] } = usePendudukSementaraList({
    q: qParam || undefined,
    rw_id: rwParam || undefined,
    rt_id: rtParam || undefined,
  });
  const deleteMutation = useDeletePendudukSementara();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<
    PendudukSementaraDto | undefined
  >(undefined);
  const [deleteTarget, setDeleteTarget] =
    React.useState<PendudukSementaraDto | null>(null);

  const isExpiringSoon = (selesai: string | null): boolean => {
    if (!selesai) return false;
    const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
    const diffDays = Math.ceil(
      (new Date(selesai).getTime() - todayMs) / (1000 * 60 * 60 * 24)
    );
    return diffDays <= 30 && diffDays >= 0;
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(
      `Penduduk sementara "${deleteTarget.nama}" berhasil dihapus.`
    );
    setDeleteTarget(null);
  };

  const columns = React.useMemo<ColumnDef<PendudukSementaraDto, unknown>[]>(
    () => {
      const cols: ColumnDef<PendudukSementaraDto, unknown>[] = [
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
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">
                {row.original.nama}
              </span>
              {isExpiringSoon(row.original.selesai_tinggal) && (
                <StatusBadge label="Berakhir ≤ 30 hari" variant="warning" />
              )}
            </div>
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
          header: "KEDUDUKAN DALAM KELUARGA",
          accessorFn: (r) => r.kedudukan,
        },
        {
          id: "asal",
          header: "ALAMAT ASAL",
          accessorFn: (r) => r.asal_daerah,
        },
        {
          id: "kategori_asal",
          header: "WILAYAH ASAL",
          accessorFn: (r) => KATEGORI_ASAL_LABEL[r.kategori_asal],
        },
        {
          id: "rw",
          header: "RW TUJUAN",
          accessorFn: (r) => `RW ${r.rw_no}`,
        },
        {
          id: "rt",
          header: "RT TUJUAN",
          accessorFn: (r) => `RT ${r.rt_no}`,
        },
        {
          id: "alamat_tujuan",
          header: "ALAMAT TUJUAN",
          accessorFn: (r) => r.alamat_tujuan,
          cell: ({ row }) => (
            <div className="min-w-[160px] max-w-[220px] whitespace-normal text-xs leading-snug text-slate-700">
              {row.original.alamat_tujuan}
            </div>
          ),
        },
        {
          id: "mulai",
          header: "MULAI TINGGAL",
          accessorFn: (r) => formatTanggalId(r.mulai_tinggal),
        },
        {
          id: "selesai",
          header: "TGL PINDAH / SELESAI",
          accessorFn: (r) =>
            formatTanggalId(r.selesai_tinggal ?? undefined),
        },
        {
          id: "dokumentasi",
          header: "DOKUMENTASI",
          accessorFn: (r) => r.dokumentasi_url || "—",
        },
        {
          id: "tujuan",
          header: "MAKSUD & TUJUAN",
          accessorFn: (r) => r.maksud_tujuan,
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
    },
    [canUpdate, canDelete]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="KEPENDUDUKAN NON-PERMANEN"
        eyebrowIcon="UserCheck"
        title="Penduduk Sementara (Antar-Wilayah)"
        subtitle={`Penduduk pendatang/tinggal sementara (Format Model A.2) — ${INSTANSI_CONFIG.namaKelurahan}.`}
        actions={
          canCreate ? (
            <GatedButton
              fitur="penduduk_sementara"
              type="button"
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Penduduk Sementara</span>
            </GatedButton>
          ) : undefined
        }
      />

      {!gating.ready ? (
        <FeatureGate
          fitur="penduduk_sementara"
          featureLabel="Penduduk Sementara"
          canManageMasters={activeRole === "KASI_PEM"}
        >
          {null}
        </FeatureGate>
      ) : (
        <>
          <FilterBar
            searchPlaceholder="Cari nama, NIK, asal daerah, alamat tujuan, atau maksud..."
            showRwFilter
            showRtFilter
          />

          <DataTable
            columns={columns}
            data={list}
            unitLabel="penduduk sementara"
            stickyFirstColumn={false}
            stickyColumnIds={["nama"]}
            page={pageParam}
            onPageChange={handlePageChange}
            emptyTitle="Belum ada data penduduk sementara"
            emptyDescription="Klik '+ Tambah Penduduk Sementara' untuk mencatat warga pendatang."
          />
        </>
      )}

      <SementaraFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingItem={editing}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Penduduk Sementara?"
        description={`Data "${deleteTarget?.nama ?? ""}" akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

export function PendudukSementaraView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat Penduduk Sementara...
        </div>
      }
    >
      <PendudukSementaraInner />
    </React.Suspense>
  );
}
