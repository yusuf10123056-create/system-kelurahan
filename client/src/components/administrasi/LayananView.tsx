"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { printOfficialTableDocument } from "@/lib/print-official";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateLayanan,
  useDeleteLayanan,
  useLayananList,
  useUpdateLayanan,
  type LayananDto,
} from "@/lib/api/administrasi-api";
import { usePendudukList, type PendudukDto } from "@/lib/api/kependudukan-api";
import { useMasterList } from "@/lib/api/master-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { isValid16Digit, maskNik } from "@/lib/data/kependudukanHelpers";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type LayananKategori = "ADMINDUK" | "CAPIL" | "PERTANAHAN";

const KATEGORI_META: Record<
  LayananKategori,
  { eyebrow: string; title: string; subtitle: string; icon: string }
> = {
  ADMINDUK: {
    eyebrow: "PELAYANAN ADMINISTRASI KEPENDUDUKAN",
    title: "Administrasi Kependudukan",
    subtitle:
      "Pencatatan permohonan KTP-el, KK, pindah/datang, dan surat keterangan.",
    icon: "IdCard",
  },
  CAPIL: {
    eyebrow: "PELAYANAN PENCATATAN SIPIL",
    title: "Pencatatan Sipil",
    subtitle:
      "Pencatatan permohonan akta kelahiran, kematian, perkawinan, dan perceraian.",
    icon: "ScrollText",
  },
  PERTANAHAN: {
    eyebrow: "PELAYANAN ADMINISTRASI PERTANAHAN",
    title: "Administrasi Pertanahan",
    subtitle:
      "Pencatatan permohonan surat keterangan tanah, waris, dan pengantar PBB.",
    icon: "MapPin",
  },
};

function LayananFormModal({
  open,
  onOpenChange,
  kategori,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kategori: LayananKategori;
  editingItem?: LayananDto;
}) {
  if (!open) return null;
  return (
    <LayananFormInner
      key={`${kategori}-${editingItem?.id ?? "new"}`}
      open={open}
      onOpenChange={onOpenChange}
      kategori={kategori}
      editingItem={editingItem}
    />
  );
}

function LayananFormInner({
  open,
  onOpenChange,
  kategori,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kategori: LayananKategori;
  editingItem?: LayananDto;
}) {
  const { data: rwList = [] } = useRwList({ all: false, aktif: true });
  const { data: rtList = [] } = useRtList({ all: false, aktif: true });
  const { data: jenisList = [] } = useMasterList("jenis-layanan", {
    aktif: true,
  });
  const { data: aktifPenduduk = [] } = usePendudukList({
    status_penduduk: "AKTIF",
  });

  const createMutation = useCreateLayanan();
  const updateMutation = useUpdateLayanan();

  const [selectedPendudukId, setSelectedPendudukId] = React.useState(
    editingItem?.pemohon_penduduk_id ?? ""
  );

  const [rwId, setRwId] = React.useState(editingItem?.rw_id ?? "");
  const [rtId, setRtId] = React.useState(editingItem?.rt_id ?? "");
  const [nikPemohon, setNikPemohon] = React.useState(
    editingItem?.nik_pemohon ?? ""
  );
  const [namaPemohon, setNamaPemohon] = React.useState(
    editingItem?.nama_pemohon ?? ""
  );

  // Khusus CAPIL
  const [terkaitPendudukId, setTerkaitPendudukId] = React.useState(
    editingItem?.terkait_penduduk_id ?? ""
  );
  const [nikTerkait, setNikTerkait] = React.useState(
    editingItem?.nik_terkait ?? ""
  );
  const [namaPelapor, setNamaPelapor] = React.useState(
    editingItem?.nama_pelapor ?? ""
  );

  const [jenisId, setJenisId] = React.useState(
    editingItem?.jenis_layanan_id ?? ""
  );
  const [luasTanah, setLuasTanah] = React.useState(
    editingItem?.luas_tanah_m2 !== null &&
      editingItem?.luas_tanah_m2 !== undefined
      ? String(editingItem.luas_tanah_m2)
      : ""
  );
  const [perihal, setPerihal] = React.useState(editingItem?.perihal ?? "");
  const [status, setStatus] = React.useState<"PROSES" | "SELESAI" | "DITOLAK">(
    editingItem?.status ?? "PROSES"
  );
  const [tglMasuk, setTglMasuk] = React.useState(
    editingItem?.tgl_masuk ?? new Date().toISOString().slice(0, 10)
  );
  const [formError, setFormError] = React.useState<string | null>(null);

  const activeRw = React.useMemo(
    () => [...rwList].sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const filteredRts = React.useMemo(
    () =>
      rwId
        ? rtList
            .filter((r) => r.rw_id === rwId)
            .sort((a, b) => Number(a.no) - Number(b.no))
        : [],
    [rtList, rwId]
  );

  const kategoriJenisOptions = React.useMemo(
    () => jenisList.filter((j) => j.kategori === kategori),
    [jenisList, kategori]
  );

  const handleSelectWarga = (warga: PendudukDto) => {
    setSelectedPendudukId(warga.id);
    setNikPemohon(warga.nik);
    setNamaPemohon(warga.nama);
    if (warga.rw_id) setRwId(warga.rw_id);
    if (warga.rt_id) setRtId(warga.rt_id);
  };

  const handleClearWarga = () => {
    setSelectedPendudukId("");
    setNikPemohon("");
    setNamaPemohon("");
    setRwId("");
    setRtId("");
  };

  const handleSelectPelapor = (warga: PendudukDto) => {
    setTerkaitPendudukId(warga.id);
    setNikTerkait(warga.nik);
    setNamaPelapor(warga.nama);
  };

  const handleClearPelapor = () => {
    setTerkaitPendudukId("");
    setNikTerkait("");
    setNamaPelapor("");
  };

  const handleNikTyping = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    if (digits === "") {
      handleClearWarga();
      return;
    }
    setNikPemohon(digits);
    if (selectedPendudukId) {
      const currentLinked = aktifPenduduk.find(
        (p) => p.id === selectedPendudukId
      );
      if (!currentLinked || currentLinked.nik !== digits) {
        setSelectedPendudukId("");
      }
    }
    if (digits.length === 16) {
      const match = aktifPenduduk.find((p) => p.nik === digits);
      if (match) {
        setSelectedPendudukId(match.id);
        setNamaPemohon(match.nama);
        if (match.rw_id) setRwId(match.rw_id);
        if (match.rt_id) setRtId(match.rt_id);
      }
    }
  };

  const handleNikTerkaitTyping = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 16);
    if (digits === "") {
      handleClearPelapor();
      return;
    }
    setNikTerkait(digits);
    if (terkaitPendudukId) {
      const currentLinked = aktifPenduduk.find(
        (p) => p.id === terkaitPendudukId
      );
      if (!currentLinked || currentLinked.nik !== digits) {
        setTerkaitPendudukId("");
      }
    }
    if (digits.length === 16) {
      const match = aktifPenduduk.find((p) => p.nik === digits);
      if (match) {
        setTerkaitPendudukId(match.id);
        setNamaPelapor(match.nama);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!rtId || !jenisId) {
      setFormError("RW, RT, dan jenis layanan wajib dipilih.");
      return;
    }
    if (!isValid16Digit(nikPemohon)) {
      setFormError("NIK pemohon harus tepat 16 digit angka.");
      return;
    }
    if (!namaPemohon.trim()) {
      setFormError("Nama pemohon wajib diisi.");
      return;
    }
    if (nikTerkait.trim() && !isValid16Digit(nikTerkait)) {
      setFormError("NIK terkait (jika diisi) harus tepat 16 digit angka.");
      return;
    }
    if (kategori === "PERTANAHAN" && luasTanah && Number(luasTanah) < 0) {
      setFormError("Luas tanah tidak boleh bernilai negatif.");
      return;
    }

    const payload = {
      kategori,
      jenis_layanan_id: jenisId,
      pemohon_penduduk_id: selectedPendudukId || null,
      nik_pemohon: nikPemohon.trim(),
      nama_pemohon: namaPemohon.trim(),
      nama_pelapor: kategori === "CAPIL" ? namaPelapor.trim() || null : null,
      terkait_penduduk_id:
        kategori === "CAPIL" ? terkaitPendudukId || null : null,
      nik_terkait: kategori === "CAPIL" ? nikTerkait.trim() || null : null,
      rt_id: rtId,
      luas_tanah_m2:
        kategori === "PERTANAHAN" && luasTanah ? Number(luasTanah) : null,
      perihal: kategori === "PERTANAHAN" ? perihal.trim() || null : null,
      status,
      tgl_masuk: tglMasuk,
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
        ? `Permohonan ${editingItem.no_registrasi} berhasil diperbarui.`
        : `Permohonan ${res.data.no_registrasi} berhasil dicatat.`
    );
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const wilayahLockedByWarga = Boolean(selectedPendudukId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem
              ? `Ubah Layanan ${KATEGORI_META[kategori].title}`
              : `Tambah Layanan ${KATEGORI_META[kategori].title}`}
          </DialogTitle>
          <DialogDescription>
            Catat permohonan layanan berdasarkan RW/RT asal pemohon.
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <div className="rounded-xl border border-(--badge-danger-border) bg-(--badge-danger-bg) px-3.5 py-2.5 text-xs font-medium text-(--badge-danger-fg)">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3 rounded-xl border border-border bg-surface-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold tracking-wider text-primary uppercase">
                DATA PEMOHON & WILAYAH
              </div>
              {wilayahLockedByWarga && (
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  <span>Wilayah otomatis dari data warga</span>
                  <button
                    type="button"
                    onClick={handleClearWarga}
                    className="font-bold underline hover:no-underline cursor-pointer"
                  >
                    Lepas pilihan
                  </button>
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  RW <span className="text-red-600">*</span>
                </label>
                <Select
                  value={rwId}
                  disabled={wilayahLockedByWarga}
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
                  disabled={!rwId || wilayahLockedByWarga}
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
            </div>

            <WargaSearchSelect
              pendudukList={aktifPenduduk}
              selectedId={selectedPendudukId}
              onSelect={handleSelectWarga}
              onClear={handleClearWarga}
              rwId={rwId}
              rtId={rtId}
              searchPlaceholder="Cari NIK atau nama warga (opsional)..."
              emptyOptionLabel="Pilih Warga"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  NIK Pemohon (16 digit) <span className="text-red-600">*</span>
                </label>
                <Input
                  value={nikPemohon}
                  maxLength={16}
                  onChange={(e) => handleNikTyping(e.target.value)}
                  placeholder="16 digit NIK"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Nama Pemohon <span className="text-red-600">*</span>
                </label>
                <Input
                  value={namaPemohon}
                  onChange={(e) => setNamaPemohon(e.target.value)}
                  placeholder="Nama lengkap"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Jenis Layanan <span className="text-red-600">*</span>
              </label>
              <Select
                value={jenisId}
                onChange={(e) => setJenisId(e.target.value)}
                required
              >
                <option value="">Pilih Jenis Layanan</option>
                {kategoriJenisOptions.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.nama}
                  </option>
                ))}
              </Select>
            </div>

            {kategori === "CAPIL" && (
              <div className="space-y-3 rounded-xl border border-border bg-surface-muted/20 p-4 sm:col-span-2">
                <div className="text-[11px] font-bold tracking-wider text-primary uppercase">
                  DATA PELAPOR (OPSIONAL)
                </div>
                <WargaSearchSelect
                  pendudukList={aktifPenduduk}
                  selectedId={terkaitPendudukId}
                  onSelect={handleSelectPelapor}
                  onClear={handleClearPelapor}
                  searchPlaceholder="Cari NIK atau nama pelapor (opsional)..."
                  emptyOptionLabel="Pilih Pelapor"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">
                      NIK Terkait (16 digit)
                    </label>
                    <Input
                      value={nikTerkait}
                      maxLength={16}
                      onChange={(e) => handleNikTerkaitTyping(e.target.value)}
                      placeholder="16 digit NIK pelapor"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold">
                      Nama Pelapor
                    </label>
                    <Input
                      value={namaPelapor}
                      onChange={(e) => setNamaPelapor(e.target.value)}
                      placeholder="Nama lengkap pelapor"
                    />
                  </div>
                </div>
              </div>
            )}

            {kategori === "PERTANAHAN" && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold">
                    Luas Tanah (m²)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={luasTanah}
                    onChange={(e) => setLuasTanah(e.target.value)}
                    placeholder="Contoh: 120"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold">
                    Perihal Surat
                  </label>
                  <Input
                    value={perihal}
                    onChange={(e) => setPerihal(e.target.value)}
                    placeholder="Contoh: Pengantar PBB / Keterangan Waris"
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Tanggal Masuk *
              </label>
              <Input
                type="date"
                value={tglMasuk}
                onChange={(e) => setTglMasuk(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Status *</label>
              <Select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as "PROSES" | "SELESAI" | "DITOLAK"
                  )
                }
              >
                <option value="PROSES">Proses</option>
                <option value="SELESAI">Selesai</option>
                <option value="DITOLAK">Ditolak</option>
              </Select>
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

function LayananInner({ kategori }: { kategori: LayananKategori }) {
  const meta = KATEGORI_META[kategori];
  const { data: activeUser } = useAuthMe();
  const activeRole = activeUser?.role.kode ?? null;
  const gating = useFeatureGating("layanan");

  const canCreate = canUser(activeUser, "layanan", "C");
  const canUpdate = canUser(activeUser, "layanan", "U");
  const canDelete = canUser(activeUser, "layanan", "D");

  const { qParam, rwParam, rtParam, pageParam, handlePageChange } =
    useUrlPagination();
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const { data: rows = [] } = useLayananList({
    kategori,
    q: qParam || undefined,
    rw_id: rwParam || undefined,
    rt_id: rtParam || undefined,
    status: statusFilter,
  });

  const deleteMutation = useDeleteLayanan();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LayananDto | undefined>(
    undefined
  );
  const [deleteTarget, setDeleteTarget] = React.useState<LayananDto | null>(
    null
  );

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(
      `Permohonan ${deleteTarget.no_registrasi} berhasil dihapus.`
    );
    setDeleteTarget(null);
  };

  const columns = React.useMemo<ColumnDef<LayananDto, unknown>[]>(() => {
    const noCol: ColumnDef<LayananDto, unknown> = {
      id: "no",
      header: "NO",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.index + 1}
        </span>
      ),
    };

    const statusCol: ColumnDef<LayananDto, unknown> = {
      id: "status",
      header: "STATUS",
      accessorFn: (r) => r.status,
      cell: ({ row }) => (
        <StatusBadge
          label={row.original.status}
          variant={
            row.original.status === "SELESAI"
              ? "success"
              : row.original.status === "DITOLAK"
                ? "danger"
                : "info"
          }
        />
      ),
    };

    const aksiCol: ColumnDef<LayananDto, unknown> = {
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
          {!canUpdate && !canDelete && (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      ),
    };

    if (kategori === "ADMINDUK") {
      return [
        noCol,
        {
          id: "nik_pemohon",
          header: "NIK PEMOHON",
          accessorFn: (r) => r.nik_pemohon,
          cell: ({ row }) => (
            <span className="font-mono text-xs">
              {maskNik(row.original.nik_pemohon, activeRole)}
            </span>
          ),
        },
        {
          id: "nama_pemohon",
          header: "NAMA PEMOHON",
          accessorFn: (r) => r.nama_pemohon,
          cell: ({ row }) => (
            <span className="font-semibold text-foreground">
              {row.original.nama_pemohon}
            </span>
          ),
        },
        { id: "rw", header: "RW", accessorFn: (r) => `RW ${r.rw_no}` },
        { id: "rt", header: "RT", accessorFn: (r) => `RT ${r.rt_no}` },
        {
          id: "jenis_layanan",
          header: "JENIS LAYANAN",
          accessorFn: (r) => r.jenis_layanan_nama,
        },
        statusCol,
        aksiCol,
      ];
    }

    if (kategori === "CAPIL") {
      return [
        noCol,
        {
          id: "nik_terkait",
          header: "NIK TERKAIT",
          accessorFn: (r) => r.nik_terkait || r.nik_pemohon,
          cell: ({ row }) => (
            <span className="font-mono text-xs">
              {maskNik(
                row.original.nik_terkait || row.original.nik_pemohon,
                activeRole
              )}
            </span>
          ),
        },
        {
          id: "nama_warga",
          header: "NAMA WARGA",
          accessorFn: (r) => r.nama_pemohon,
          cell: ({ row }) => (
            <span className="font-semibold text-foreground">
              {row.original.nama_pemohon}
            </span>
          ),
        },
        {
          id: "nama_pelapor",
          header: "NAMA PELAPOR",
          accessorFn: (r) => r.nama_pelapor || "—",
        },
        { id: "rw", header: "RW", accessorFn: (r) => `RW ${r.rw_no}` },
        { id: "rt", header: "RT", accessorFn: (r) => `RT ${r.rt_no}` },
        {
          id: "layanan_akta",
          header: "LAYANAN AKTA",
          accessorFn: (r) => r.jenis_layanan_nama,
        },
        statusCol,
        aksiCol,
      ];
    }

    return [
      noCol,
      {
        id: "no_registrasi",
        header: "NO. REGISTRASI",
        accessorFn: (r) => r.no_registrasi,
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-primary">
            {row.original.no_registrasi}
          </span>
        ),
      },
      {
        id: "nik_pemohon",
        header: "NIK PEMOHON",
        accessorFn: (r) => r.nik_pemohon,
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {maskNik(row.original.nik_pemohon, activeRole)}
          </span>
        ),
      },
      {
        id: "nama_pemohon",
        header: "NAMA PEMOHON",
        accessorFn: (r) => r.nama_pemohon,
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.nama_pemohon}
          </span>
        ),
      },
      { id: "rw", header: "RW", accessorFn: (r) => `RW ${r.rw_no}` },
      { id: "rt", header: "RT", accessorFn: (r) => `RT ${r.rt_no}` },
      {
        id: "luas_tanah",
        header: "LUAS TANAH (M²)",
        accessorFn: (r) => r.luas_tanah_m2 ?? 0,
        cell: ({ row }) =>
          row.original.luas_tanah_m2 !== null
            ? `${row.original.luas_tanah_m2} m²`
            : "—",
      },
      {
        id: "perihal",
        header: "PERIHAL SURAT",
        accessorFn: (r) => r.perihal || r.jenis_layanan_nama,
        cell: ({ row }) => (
          <div className="min-w-40 max-w-60 whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.perihal || row.original.jenis_layanan_nama}
          </div>
        ),
      },
      statusCol,
      aksiCol,
    ];
  }, [kategori, activeRole, canUpdate, canDelete]);

  const handleExportCsv = () => {
    const lines = [
      "NO_REGISTRASI,NIK_PEMOHON,NAMA_PEMOHON,RW,RT,JENIS_LAYANAN,STATUS,TGL_MASUK",
      ...rows.map((r) =>
        [
          r.no_registrasi,
          maskNik(r.nik_pemohon, activeRole),
          `"${r.nama_pemohon}"`,
          `RW ${r.rw_no}`,
          `RT ${r.rt_no}`,
          `"${r.jenis_layanan_nama}"`,
          r.status,
          r.tgl_masuk,
        ].join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `layanan-${kategori.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="print-hidden">
        <PageHeader
          eyebrow={meta.eyebrow}
          eyebrowIcon={meta.icon}
          title={meta.title}
          subtitle={`${meta.subtitle} — ${INSTANSI_CONFIG.namaKelurahan}.`}
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  printOfficialTableDocument({
                    title: meta.title,
                    subtitle: `${meta.subtitle} — ${INSTANSI_CONFIG.namaKelurahan}`,
                    columns: [
                      { key: "no_registrasi", label: "No. Registrasi", align: "center" },
                      { key: "nik", label: "NIK Pemohon", align: "center" },
                      { key: "nama", label: "Nama Pemohon" },
                      { key: "wilayah", label: "RW / RT", align: "center" },
                      { key: "jenis", label: "Jenis Layanan" },
                      { key: "status", label: "Status", align: "center" },
                      { key: "tgl_masuk", label: "Tgl Masuk", type: "date" },
                    ],
                    rows: rows.map((r) => ({
                      no_registrasi: r.no_registrasi,
                      nik: maskNik(r.nik_pemohon, activeRole),
                      nama: r.nama_pemohon,
                      wilayah: `RW ${r.rw_no} / RT ${r.rt_no}`,
                      jenis: r.jenis_layanan_nama,
                      status: r.status,
                      tgl_masuk: r.tgl_masuk,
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
                  fitur="layanan"
                  type="button"
                  onClick={() => {
                    setEditing(undefined);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Permohonan</span>
                </GatedButton>
              )}
            </>
          }
        />
      </div>

      {!gating.ready ? (
        <FeatureGate
          fitur="layanan"
          featureLabel={meta.title}
          canManageMasters={activeRole === "KASI_PEM"}
        >
          {null}
        </FeatureGate>
      ) : (
        <>
          <div className="print-hidden">
            <FilterBar
              searchPlaceholder="Cari NIK, nama pemohon, no. registrasi, jenis layanan, atau perihal..."
              showRwFilter
              showRtFilter
              extraSlot={
                <div className="w-full md:w-44">
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="PROSES">Proses</option>
                    <option value="SELESAI">Selesai</option>
                    <option value="DITOLAK">Ditolak</option>
                  </Select>
                </div>
              }
            />
          </div>

          <DataTable
            columns={columns}
            data={rows}
            unitLabel="permohonan"
            stickyFirstColumn={false}
            page={pageParam}
            onPageChange={handlePageChange}
            emptyTitle={`Belum ada permohonan ${meta.title}`}
            emptyDescription="Klik '+ Tambah Permohonan' untuk mencatat layanan baru."
          />
        </>
      )}

      <LayananFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        kategori={kategori}
        editingItem={editing}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Permohonan Layanan?"
        description={`Permohonan ${deleteTarget?.no_registrasi ?? ""} (${deleteTarget?.nama_pemohon ?? ""}) akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

export function LayananView({ kategori }: { kategori: LayananKategori }) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat data layanan...
        </div>
      }
    >
      <LayananInner key={kategori} kategori={kategori} />
    </React.Suspense>
  );
}
