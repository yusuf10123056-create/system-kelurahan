"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { printOfficialTableDocument } from "@/lib/print-official";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowLeft,
  ChevronRight,
  Download,
  FileText,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { formatTanggalId } from "@/lib/data/kependudukanHelpers";
import { useFeatureGating } from "@/lib/data/gating";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import { useRwList, useRtList } from "@/lib/api/wilayah-api";
import { useMasterList } from "@/lib/api/master-api";
import { usePendudukList } from "@/lib/api/kependudukan-api";
import {
  useCreatePengurus,
  useCreateSkKepengurusan,
  useDeletePengurus,
  useDeleteSkKepengurusan,
  usePengurusList,
  useSkKepengurusanList,
  useUpdatePengurus,
  useUpdateSkKepengurusan,
  type PengurusDto,
  type SkKepengurusanDto,
} from "@/lib/api/pengurus-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

interface PengurusRow {
  pengurus: PengurusDto;
  rwLabel: string;
  rtLabel: string;
  jabatanNama: string;
  seksiNama: string;
  skNomor: string;
  skTanggal: string;
  masaBakti: string;
  isExpired: boolean;
}

function SkModal({
  open,
  onOpenChange,
  defaultRwId,
  editingSk,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRwId?: string;
  editingSk?: SkKepengurusanDto;
}) {
  if (!open) return null;
  return (
    <SkModalInner
      key={`${editingSk?.id ?? "new"}-${defaultRwId ?? "none"}`}
      open={open}
      onOpenChange={onOpenChange}
      defaultRwId={defaultRwId}
      editingSk={editingSk}
    />
  );
}

function SkModalInner({
  open,
  onOpenChange,
  defaultRwId,
  editingSk,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRwId?: string;
  editingSk?: SkKepengurusanDto;
}) {
  const { data: rwList = [] } = useRwList({ all: true });
  const createSk = useCreateSkKepengurusan();
  const updateSk = useUpdateSkKepengurusan();

  const activeRw = React.useMemo(
    () =>
      rwList
        .filter((r) => r.aktif)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const [rwId, setRwId] = React.useState(
    editingSk?.rw_id ?? defaultRwId ?? ""
  );
  const lockedRw =
    !editingSk && defaultRwId
      ? rwList.find((r) => r.id === defaultRwId)
      : undefined;
  const [penerbit, setPenerbit] = React.useState(
    editingSk?.penerbit ?? `Lurah ${INSTANSI_CONFIG.kodeWilayahSingkat}`
  );
  const [nomor, setNomor] = React.useState(editingSk?.nomor ?? "");
  const [tanggal, setTanggal] = React.useState(
    editingSk?.tanggal ?? new Date().toISOString().slice(0, 10)
  );
  const [mulai, setMulai] = React.useState(
    editingSk?.masa_bakti_mulai ?? new Date().toISOString().slice(0, 10)
  );
  const [akhir, setAkhir] = React.useState(editingSk?.masa_bakti_akhir ?? "");
  const [fileUrl, setFileUrl] = React.useState(editingSk?.file_url ?? "");
  const [error, setError] = React.useState<string | null>(null);

  const isPending = createSk.isPending || updateSk.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!rwId) {
      setError("RW wajib dipilih.");
      return;
    }
    if (!nomor.trim() || !tanggal || !mulai || !akhir) {
      setError("Nomor SK, tanggal SK, dan masa bakti wajib diisi.");
      return;
    }
    if (akhir < mulai) {
      setError("Masa bakti akhir tidak boleh sebelum masa bakti mulai.");
      return;
    }

    const payload = {
      rw_id: rwId,
      rt_id: null,
      penerbit: penerbit.trim() || `Lurah ${INSTANSI_CONFIG.kodeWilayahSingkat}`,
      nomor: nomor.trim(),
      tanggal,
      masa_bakti_mulai: mulai,
      masa_bakti_akhir: akhir,
      file_url: fileUrl.trim() || null,
    };

    if (editingSk) {
      const res = await updateSk.mutateAsync({ id: editingSk.id, ...payload });
      if (!res.ok) {
        setError(res.errors);
        return;
      }
      alertSuccess(`SK RW ${res.data.nomor} berhasil diperbarui.`);
    } else {
      const res = await createSk.mutateAsync(payload);
      if (!res.ok) {
        setError(res.errors);
        return;
      }
      alertSuccess(`SK RW ${res.data.nomor} berhasil ditambahkan.`);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingSk
              ? "Ubah SK Kepengurusan RW"
              : `Tambah SK Kepengurusan RW${lockedRw ? ` ${lockedRw.no}` : ""}`}
          </DialogTitle>
          <DialogDescription>
            SK Kepengurusan hanya berlaku untuk tingkat RW.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div className="rounded-xl border border-(--badge-danger-border) bg-(--badge-danger-bg) px-3.5 py-2.5 text-xs font-medium text-(--badge-danger-fg)">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            {!lockedRw ? (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold">
                  RW <span className="text-red-600">*</span>
                </label>
                <Select
                  value={rwId}
                  onChange={(e) => setRwId(e.target.value)}
                  required
                >
                  <option value="">Pilih RW</option>
                  {activeRw.map((r) => (
                    <option key={r.id} value={r.id}>
                      RW {r.no}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div className="sm:col-span-2">
                <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
                  <span>Wilayah:</span>
                  <span className="text-primary">RW {lockedRw.no}</span>
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Nomor SK <span className="text-red-600">*</span>
              </label>
              <Input
                value={nomor}
                onChange={(e) => setNomor(e.target.value)}
                placeholder="141/KEP.01/LBG/2026"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Tanggal SK <span className="text-red-600">*</span>
              </label>
              <Input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Masa Bakti Mulai <span className="text-red-600">*</span>
              </label>
              <Input
                type="date"
                value={mulai}
                onChange={(e) => setMulai(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Masa Bakti Akhir <span className="text-red-600">*</span>
              </label>
              <Input
                type="date"
                value={akhir}
                onChange={(e) => setAkhir(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Penerbit</label>
              <Input
                value={penerbit}
                onChange={(e) => setPenerbit(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Nama Berkas SK (Dummy)
              </label>
              <Input
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="sk-rw01.pdf"
              />
            </div>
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
              {isPending ? "Menyimpan..." : "Simpan SK RW"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PengurusFormModal({
  open,
  onOpenChange,
  tingkat,
  defaultRwId,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tingkat: "RW" | "RT";
  defaultRwId?: string;
  editingItem?: PengurusDto;
}) {
  if (!open) return null;
  return (
    <PengurusFormInner
      key={`${tingkat}-${editingItem?.id ?? "new"}-${defaultRwId ?? "none"}`}
      open={open}
      onOpenChange={onOpenChange}
      tingkat={tingkat}
      defaultRwId={defaultRwId}
      editingItem={editingItem}
    />
  );
}

function PengurusFormInner({
  open,
  onOpenChange,
  tingkat,
  defaultRwId,
  editingItem,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tingkat: "RW" | "RT";
  defaultRwId?: string;
  editingItem?: PengurusDto;
}) {
  const { data: rwList = [] } = useRwList({ all: true });
  const { data: rtList = [] } = useRtList({ all: true });
  const { data: aktifPenduduk = [] } = usePendudukList({
    status_penduduk: "AKTIF",
  });
  const { data: pengurusList = [] } = usePengurusList({ tingkat });
  const { data: jabatanList = [] } = useMasterList("jabatan-pengurus");
  const { data: seksiList = [] } = useMasterList("seksi-kepengurusan");
  const { data: skList = [] } = useSkKepengurusanList();

  const createPengurus = useCreatePengurus();
  const updatePengurus = useUpdatePengurus();

  const [selectedWargaId, setSelectedWargaId] = React.useState("");

  const activeRw = React.useMemo(
    () =>
      rwList
        .filter((r) => r.aktif)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const activeJabatan = React.useMemo(
    () =>
      jabatanList.filter(
        (j) => j.aktif && (j.tingkat === "KEDUANYA" || j.tingkat === tingkat)
      ),
    [jabatanList, tingkat]
  );

  const activeSeksi = React.useMemo(
    () => seksiList.filter((s) => s.aktif && s.tingkat === tingkat),
    [seksiList, tingkat]
  );

  const [rwId, setRwId] = React.useState(
    editingItem?.rw_id ?? defaultRwId ?? ""
  );
  const [rtId, setRtId] = React.useState(editingItem?.rt_id ?? "");
  const [nama, setNama] = React.useState(editingItem?.nama ?? "");
  const [seksiId, setSeksiId] = React.useState(editingItem?.seksi_id ?? "");

  const filteredSk = React.useMemo(() => {
    if (tingkat !== "RW") return [];
    return skList.filter((s) => !s.rt_id && (!rwId || s.rw_id === rwId));
  }, [skList, tingkat, rwId]);

  const inSameScope = React.useCallback(
    (p: PengurusDto) => {
      if (!p.aktif) return false;
      if (tingkat === "RW") {
        return (!p.rt_id || Boolean(p.sk_id)) && p.rw_id === rwId;
      }
      return Boolean(p.rt_id) && !p.sk_id && p.rw_id === rwId && p.rt_id === rtId;
    },
    [tingkat, rwId, rtId]
  );

  const ketuaJabatan = React.useMemo(
    () => activeJabatan.find((j) => j.nama.trim().toLowerCase() === "ketua"),
    [activeJabatan]
  );
  const ketuaSeksiJabatan = React.useMemo(
    () =>
      activeJabatan.find(
        (j) => j.nama.trim().toLowerCase() === "ketua seksi"
      ),
    [activeJabatan]
  );

  const existingKetua = React.useMemo(() => {
    if (!ketuaJabatan || !rwId || (tingkat === "RT" && !rtId)) return undefined;
    return pengurusList.find(
      (p) =>
        p.id !== editingItem?.id &&
        inSameScope(p) &&
        p.jabatan_id === ketuaJabatan.id
    );
  }, [ketuaJabatan, rwId, rtId, tingkat, pengurusList, editingItem?.id, inSameScope]);

  const existingKetuaSeksi = React.useMemo(() => {
    if (!ketuaSeksiJabatan || !seksiId || !rwId || (tingkat === "RT" && !rtId)) {
      return undefined;
    }
    return pengurusList.find(
      (p) =>
        p.id !== editingItem?.id &&
        inSameScope(p) &&
        p.jabatan_id === ketuaSeksiJabatan.id &&
        p.seksi_id === seksiId
    );
  }, [
    ketuaSeksiJabatan,
    seksiId,
    rwId,
    rtId,
    tingkat,
    pengurusList,
    editingItem?.id,
    inSameScope,
  ]);

  const [jabatanId, setJabatanId] = React.useState(
    editingItem?.jabatan_id ?? ""
  );
  const [jk, setJk] = React.useState<"" | "L" | "P">(
    editingItem?.jenis_kelamin ?? ""
  );
  const [kontak, setKontak] = React.useState(editingItem?.kontak ?? "");
  const [alamat, setAlamat] = React.useState(editingItem?.alamat ?? "");
  const [skId, setSkId] = React.useState(editingItem?.sk_id ?? "");
  const [error, setError] = React.useState<string | null>(null);

  const activeRt = React.useMemo(
    () =>
      rtList
        .filter((r) => r.aktif && r.rw_id === rwId)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rtList, rwId]
  );

  const lockedRw =
    !editingItem && defaultRwId
      ? rwList.find((r) => r.id === defaultRwId)
      : undefined;

  const applyWargaToPengurus = React.useCallback(
    (p: (typeof aktifPenduduk)[number]) => {
      setSelectedWargaId(p.id);
      setNama(p.nama);
      setJk(p.jenis_kelamin);
      setAlamat(p.alamat);
      if (!lockedRw) {
        if (p.rw_id !== rwId) setSkId("");
        setRwId(p.rw_id);
      }
      if (!lockedRw || p.rw_id === lockedRw.id) {
        setRtId(p.rt_id);
      }
    },
    [lockedRw, rwId]
  );

  const isSeksiMode = Boolean(seksiId);

  const displayedJabatan = React.useMemo(() => {
    if (isSeksiMode) {
      return activeJabatan.filter((j) => {
        const nm = j.nama.trim().toLowerCase();
        return nm.includes("ketua seksi") || nm.includes("anggota seksi");
      });
    }
    return activeJabatan.filter((j) =>
      ["ketua", "sekretaris", "bendahara"].includes(j.nama.trim().toLowerCase())
    );
  }, [activeJabatan, isSeksiMode]);

  const isPending = createPengurus.isPending || updatePengurus.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!rwId || (tingkat === "RT" && !rtId)) {
      setError("Wilayah RW/RT wajib dipilih.");
      return;
    }
    if (!nama.trim() || !jk || !jabatanId || (tingkat === "RW" && !skId)) {
      setError(
        tingkat === "RW"
          ? "Nama, jenis kelamin, jabatan, dan SK RW wajib diisi."
          : "Nama, jenis kelamin, dan jabatan wajib diisi."
      );
      return;
    }
    if (!seksiId && ketuaJabatan && jabatanId === ketuaJabatan.id && existingKetua) {
      setError(
        `Ketua ${tingkat} sudah terisi (${existingKetua.nama}). Tidak bisa menambah Ketua lagi.`
      );
      return;
    }
    if (
      seksiId &&
      ketuaSeksiJabatan &&
      jabatanId === ketuaSeksiJabatan.id &&
      existingKetuaSeksi
    ) {
      setError(
        `Ketua Seksi untuk seksi ini sudah terisi (${existingKetuaSeksi.nama}). Silakan pilih Anggota Seksi.`
      );
      return;
    }

    const payload = {
      rw_id: rwId,
      rt_id: rtId || null,
      nama: nama.trim(),
      jabatan_id: jabatanId,
      seksi_id: seksiId || null,
      jenis_kelamin: jk,
      kontak: kontak.trim() || "—",
      alamat: alamat.trim() || "—",
      sk_id: tingkat === "RW" ? skId : null,
      aktif: editingItem ? editingItem.aktif : true,
    };

    if (editingItem) {
      const res = await updatePengurus.mutateAsync({
        id: editingItem.id,
        ...payload,
      });
      if (!res.ok) {
        setError(res.errors);
        return;
      }
      alertSuccess(`Pengurus ${res.data.nama} berhasil diperbarui.`);
    } else {
      const res = await createPengurus.mutateAsync(payload);
      if (!res.ok) {
        setError(res.errors);
        return;
      }
      alertSuccess(`Pengurus ${res.data.nama} berhasil ditambahkan.`);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem
              ? `Ubah Pengurus ${tingkat}`
              : `Tambah Pengurus ${tingkat}${lockedRw ? ` ${lockedRw.no}` : ""}`}
          </DialogTitle>
          <DialogDescription>
            Pengurus wajib terhubung ke RW{tingkat === "RT" ? "/RT" : ""} dan SK Kepengurusan.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div className="rounded-xl border border-(--badge-danger-border) bg-(--badge-danger-bg) px-3.5 py-2.5 text-xs font-medium text-(--badge-danger-fg)">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            {!lockedRw && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  RW <span className="text-red-600">*</span>
                </label>
                <Select
                  value={rwId}
                  onChange={(e) => {
                    setRwId(e.target.value);
                    setRtId("");
                    setSkId("");
                  }}
                  required
                >
                  <option value="">Pilih RW</option>
                  {activeRw.map((r) => (
                    <option key={r.id} value={r.id}>
                      RW {r.no}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <div className={`space-y-1.5 ${lockedRw ? "sm:col-span-2" : ""}`}>
              <label className="block text-xs font-semibold">
                RT {tingkat === "RT" && <span className="text-red-600">*</span>}
              </label>
              <Select
                value={rtId}
                onChange={(e) => setRtId(e.target.value)}
                required={tingkat === "RT"}
              >
                <option value="">
                  {tingkat === "RT" ? "Pilih RT" : "Pilih RT (Opsional)"}
                </option>
                {activeRt.map((r) => (
                  <option key={r.id} value={r.id}>
                    RT {r.no}
                  </option>
                ))}
              </Select>
            </div>
            {tingkat === "RW" && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold">
                  SK Kepengurusan RW <span className="text-red-600">*</span>
                </label>
                <Select
                  value={skId}
                  onChange={(e) => setSkId(e.target.value)}
                  required
                >
                  <option value="">
                    {filteredSk.length === 0
                      ? "Belum ada SK RW — buat SK RW dulu"
                      : "Pilih SK RW"}
                  </option>
                  {filteredSk.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nomor} (Tgl {formatTanggalId(s.tanggal)})
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {aktifPenduduk.length > 0 && (
              <div className="space-y-2 rounded-xl border border-border bg-surface-muted/30 p-3 sm:col-span-2">
                <div className="text-[11px] font-bold tracking-wider text-primary uppercase">
                  Cari Warga Berdasarkan NIK / Nama (Opsional)
                </div>
                <WargaSearchSelect
                  pendudukList={aktifPenduduk}
                  selectedId={selectedWargaId}
                  strictRwId={lockedRw?.id}
                  rwId={rwId}
                  rtId={rtId}
                  searchPlaceholder="Ketik NIK 16 digit atau nama warga..."
                  emptyOptionLabel="Pilih Warga"
                  onSelect={applyWargaToPengurus}
                  onClear={() => {
                    setSelectedWargaId("");
                    setNama("");
                    setJk("");
                    setAlamat("");
                    setRtId("");
                    if (!lockedRw) {
                      setRwId("");
                      setSkId("");
                    }
                  }}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Nama Pengurus <span className="text-red-600">*</span>
              </label>
              <Input
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Jenis Kelamin <span className="text-red-600">*</span>
              </label>
              <Select
                value={jk}
                onChange={(e) => setJk(e.target.value as "" | "L" | "P")}
                required
              >
                <option value="">Pilih Jenis Kelamin</option>
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Seksi {tingkat} (Opsional)
              </label>
              <Select
                value={seksiId}
                onChange={(e) => {
                  const nextSeksi = e.target.value;
                  setSeksiId(nextSeksi);
                  setJabatanId("");
                }}
              >
                <option value="">Pengurus Harian (Tanpa Seksi)</option>
                {activeSeksi.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Jabatan <span className="text-red-600">*</span>
              </label>
              <Select
                value={jabatanId}
                onChange={(e) => setJabatanId(e.target.value)}
                required
              >
                <option value="">Pilih Jabatan</option>
                {displayedJabatan.map((j) => {
                  const isKetuaDisabled =
                    (!isSeksiMode &&
                      ketuaJabatan?.id === j.id &&
                      Boolean(existingKetua)) ||
                    (isSeksiMode &&
                      ketuaSeksiJabatan?.id === j.id &&
                      Boolean(existingKetuaSeksi));
                  return (
                    <option
                      key={j.id}
                      value={j.id}
                      disabled={isKetuaDisabled}
                    >
                      {j.nama}
                      {isKetuaDisabled ? " (Sudah ada)" : ""}
                    </option>
                  );
                })}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Kontak</label>
              <Input
                value={kontak}
                onChange={(e) => setKontak(e.target.value)}
                placeholder="08xxxxxxxxxx"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Alamat</label>
              <Input
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
              />
            </div>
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
            <Button
              type="submit"
              disabled={isPending || (tingkat === "RW" && filteredSk.length === 0)}
            >
              {isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PengurusInner({ mode }: { mode: "RW" | "RT" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: activeUser } = useAuthMe();
  const gating = useFeatureGating("pengurus_sk");

  const canCreate = canUser(activeUser, "pengurus", "C");
  const canUpdate = canUser(activeUser, "pengurus", "U");
  const canDelete = canUser(activeUser, "pengurus", "D");

  const [tab, setTab] = React.useState<"RW" | "RT" | "SK_RW">(mode);
  const [skModalOpen, setSkModalOpen] = React.useState(false);
  const [editingSk, setEditingSk] = React.useState<
    SkKepengurusanDto | undefined
  >(undefined);
  const [deleteSkTarget, setDeleteSkTarget] =
    React.useState<SkKepengurusanDto | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<
    PengurusDto | undefined
  >(undefined);
  const [deleteTarget, setDeleteTarget] = React.useState<PengurusDto | null>(
    null
  );

  const { data: pengurusList = [], isLoading } = usePengurusList({
    tingkat: mode,
  });
  const { data: skList = [] } = useSkKepengurusanList();
  const { data: rwList = [] } = useRwList({ all: true });

  const deleteSk = useDeleteSkKepengurusan();
  const deletePengurus = useDeletePengurus();

  const qParam = searchParams.get("q") ?? "";
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";

  const sortedRw = React.useMemo(
    () =>
      [...rwList].sort(
        (a, b) => Number(a.no) - Number(b.no) || a.no.localeCompare(b.no)
      ),
    [rwList]
  );

  const setRwTab = (rwId: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (!rwId) next.delete("rw");
    else next.set("rw", rwId);
    next.delete("rt");
    next.set("page", "1");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const rows = React.useMemo<PengurusRow[]>(() => {
    const today = new Date().toISOString().slice(0, 10);
    const qLower = qParam.trim().toLowerCase();

    return pengurusList
      .map((p) => {
        const isExpired = Boolean(
          p.sk_masa_bakti_akhir && p.sk_masa_bakti_akhir < today
        );
        return {
          pengurus: p,
          rwLabel: `RW ${p.rw_no}`,
          rtLabel: p.rt_no ? `RT ${p.rt_no}` : "—",
          jabatanNama: p.jabatan_nama,
          seksiNama: p.seksi_nama ?? "—",
          skNomor: p.sk_nomor ?? "—",
          skTanggal: p.sk_tanggal ? formatTanggalId(p.sk_tanggal) : "—",
          masaBakti:
            p.sk_masa_bakti_mulai && p.sk_masa_bakti_akhir
              ? `${formatTanggalId(p.sk_masa_bakti_mulai)} s.d. ${formatTanggalId(p.sk_masa_bakti_akhir)}`
              : "—",
          isExpired,
        };
      })
      .filter((r) => {
        if (rwParam && r.pengurus.rw_id !== rwParam) return false;
        if (mode === "RT" && rtParam && r.pengurus.rt_id !== rtParam) {
          return false;
        }
        if (qLower) {
          const hay = [
            r.pengurus.nama,
            r.jabatanNama,
            r.seksiNama,
            r.skNomor,
            r.pengurus.alamat,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
  }, [pengurusList, rwParam, rtParam, qParam, mode]);

  const selectedRw = React.useMemo(
    () => (rwParam ? sortedRw.find((r) => r.id === rwParam) : undefined),
    [sortedRw, rwParam]
  );

  const selectedRwItems = React.useMemo(
    () =>
      selectedRw
        ? rows.filter((r) => r.pengurus.rw_id === selectedRw.id)
        : [],
    [selectedRw, rows]
  );

  const skRwRows = React.useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const qLower = qParam.trim().toLowerCase();

    return skList
      .filter((s) => !s.rt_id)
      .filter((s) => !rwParam || s.rw_id === rwParam)
      .map((s) => {
        const isExpired = Boolean(
          s.masa_bakti_akhir && s.masa_bakti_akhir < today
        );
        return {
          sk: s,
          rwLabel: `RW ${s.rw_no}`,
          pengurusCount: s.pengurus_count,
          isExpired,
        };
      })
      .filter((r) => {
        if (!qLower) return true;
        return `${r.rwLabel} ${r.sk.nomor} ${r.sk.penerbit}`
          .toLowerCase()
          .includes(qLower);
      })
      .sort((a, b) =>
        a.rwLabel.localeCompare(b.rwLabel, undefined, { numeric: true })
      );
  }, [skList, rwParam, qParam]);

  const skRwColumns = React.useMemo<
    ColumnDef<(typeof skRwRows)[number], unknown>[]
  >(() => {
    const cols: ColumnDef<(typeof skRwRows)[number], unknown>[] = [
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
      { id: "rw", header: "RW", accessorKey: "rwLabel" },
      {
        id: "nomor",
        header: "NOMOR SK",
        accessorFn: (r) => r.sk.nomor,
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-primary">
            {row.original.sk.nomor}
          </span>
        ),
      },
      {
        id: "tanggal",
        header: "TGL SK",
        accessorFn: (r) => r.sk.tanggal,
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatTanggalId(row.original.sk.tanggal)}
          </span>
        ),
      },
      {
        id: "penerbit",
        header: "PENERBIT",
        accessorFn: (r) => r.sk.penerbit,
        cell: ({ row }) => (
          <span className="block max-w-40 whitespace-normal leading-snug">
            {row.original.sk.penerbit}
          </span>
        ),
      },
      {
        id: "masa_bakti",
        header: "MASA BAKTI",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs">
            {formatTanggalId(row.original.sk.masa_bakti_mulai)} s.d.{" "}
            {formatTanggalId(row.original.sk.masa_bakti_akhir)}
          </span>
        ),
      },
      {
        id: "status",
        header: "STATUS",
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.isExpired ? "Masa Bakti Habis" : "Aktif"}
            variant={row.original.isExpired ? "danger" : "success"}
          />
        ),
      },
      {
        id: "pengurus",
        header: "PENGURUS",
        accessorKey: "pengurusCount",
        cell: ({ row }) => (
          <span className="font-mono text-xs">{row.original.pengurusCount}</span>
        ),
      },
      {
        id: "berkas",
        header: "BERKAS",
        accessorFn: (r) => r.sk.file_url ?? "—",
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
                  setEditingSk(row.original.sk);
                  setSkModalOpen(true);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 text-blue-600 transition-colors hover:bg-blue-100 cursor-pointer"
                title="Ubah SK"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteSkTarget(row.original.sk)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition-colors hover:bg-red-100 cursor-pointer"
                title="Hapus SK"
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

  const columns = React.useMemo<ColumnDef<PengurusRow, unknown>[]>(() => {
    const cols: ColumnDef<PengurusRow, unknown>[] = [
      { id: "rw", header: "RW", accessorKey: "rwLabel" },
      { id: "rt", header: "RT", accessorKey: "rtLabel" },
      {
        id: "nama",
        header: "NAMA",
        accessorFn: (r) => r.pengurus.nama,
        cell: ({ row }) => (
          <div className="space-y-0.5 min-w-40 whitespace-normal">
            <div className="font-semibold leading-snug">
              {row.original.pengurus.nama}
            </div>
            {row.original.isExpired && (
              <StatusBadge label="Masa bakti habis" variant="danger" />
            )}
          </div>
        ),
      },
      { id: "jabatan", header: "JABATAN", accessorKey: "jabatanNama" },
      { id: "seksi", header: "SEKSI", accessorKey: "seksiNama" },
      {
        id: "jk",
        header: "JK",
        accessorFn: (r) => r.pengurus.jenis_kelamin,
      },
      ...(tab === "RW"
        ? [
            { id: "masa_bakti", header: "MASA BAKTI", accessorKey: "masaBakti" },
            { id: "nomor_sk", header: "NOMOR SK", accessorKey: "skNomor" },
            { id: "tgl_sk", header: "TGL SK", accessorKey: "skTanggal" },
          ]
        : []),
      {
        id: "kontak",
        header: "KONTAK",
        accessorFn: (r) => r.pengurus.kontak,
      },
      {
        id: "alamat",
        header: "ALAMAT",
        accessorFn: (r) => r.pengurus.alamat,
        cell: ({ row }) => (
          <span className="block max-w-55 whitespace-normal leading-snug">
            {row.original.pengurus.alamat}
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
                  setEditingItem(row.original.pengurus);
                  setFormOpen(true);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 text-blue-600 transition-colors hover:bg-blue-100 cursor-pointer"
                title="Ubah"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteTarget(row.original.pengurus)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition-colors hover:bg-red-100 cursor-pointer"
                title="Hapus"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ),
      });
    }
    return cols;
  }, [canUpdate, canDelete, tab]);

  const handleExportCsv = () => {
    const headers = [
      "RW",
      "RT",
      "NAMA",
      "JABATAN",
      "SEKSI",
      "JK",
      "MASA BAKTI",
      "NOMOR SK",
      "TGL SK",
      "KONTAK",
      "ALAMAT",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          r.rwLabel,
          r.rtLabel,
          `"${r.pengurus.nama.replace(/"/g, '""')}"`,
          `"${r.jabatanNama.replace(/"/g, '""')}"`,
          `"${r.seksiNama.replace(/"/g, '""')}"`,
          r.pengurus.jenis_kelamin,
          `"${r.masaBakti}"`,
          `"${r.skNomor}"`,
          `"${r.skTanggal}"`,
          `"${r.pengurus.kontak}"`,
          `"${r.pengurus.alamat.replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pengurus-${tab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="print-hidden">
        <PageHeader
          eyebrow={mode === "RW" ? "DATA PENGURUS & SK RW" : "DATA PENGURUS RT"}
          eyebrowIcon={mode === "RW" ? "UserCog" : "Users"}
          title={`Pengurus ${mode} ${INSTANSI_CONFIG.namaKelurahan}`}
          subtitle={
            mode === "RW"
              ? "Daftar pengurus harian & seksi tingkat RW beserta nomor SK dan masa bakti."
              : "Daftar pengurus harian & seksi tingkat RT per wilayah RW/RT."
          }
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  printOfficialTableDocument({
                    title: `Daftar Pengurus ${mode} ${INSTANSI_CONFIG.namaKelurahan}`,
                    subtitle: `Data Pengurus ${tab} — ${INSTANSI_CONFIG.namaKelurahan}`,
                    columns: [
                      { key: "rw", label: "RW", align: "center" },
                      { key: "rt", label: "RT", align: "center" },
                      { key: "nama", label: "Nama" },
                      { key: "jabatan", label: "Jabatan" },
                      { key: "seksi", label: "Seksi" },
                      { key: "jk", label: "L/P", align: "center" },
                      { key: "masa_bakti", label: "Masa Bakti", align: "center" },
                      { key: "sk", label: "Nomor SK" },
                      { key: "kontak", label: "Kontak" },
                    ],
                    rows: rows.map((r) => ({
                      rw: r.rwLabel,
                      rt: r.rtLabel,
                      nama: r.pengurus.nama,
                      jabatan: r.jabatanNama,
                      seksi: r.seksiNama,
                      jk: r.pengurus.jenis_kelamin,
                      masa_bakti: r.masaBakti,
                      sk: r.skNomor,
                      kontak: r.pengurus.kontak,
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
                <>
                  {mode === "RW" && (
                    <GatedButton
                      fitur="pengurus_sk"
                      type="button"
                      variant={tab === "SK_RW" ? "default" : "outline"}
                      onClick={() => {
                        setEditingSk(undefined);
                        setSkModalOpen(true);
                      }}
                    >
                      <FileText className="h-4 w-4" />
                      <span>+ Buat SK RW</span>
                    </GatedButton>
                  )}
                  {tab !== "SK_RW" && selectedRw && (
                    <GatedButton
                      fitur="pengurus_sk"
                      type="button"
                      onClick={() => {
                        setEditingItem(undefined);
                        setFormOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4" />
                      <span>Tambah Pengurus {mode}</span>
                    </GatedButton>
                  )}
                </>
              )}
            </>
          }
        />
      </div>

      {/* Tab Pengurus RW / Daftar SK RW (khusus mode RW) */}
      {mode === "RW" && (
        <div className="print-hidden inline-flex rounded-xl border border-border bg-surface p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setTab("RW")}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
              tab === "RW"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Pengurus RW
          </button>
          <button
            type="button"
            onClick={() => setTab("SK_RW")}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
              tab === "SK_RW"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Daftar SK RW ({skList.filter((s) => !s.rt_id).length})
          </button>
        </div>
      )}

      {tab === "SK_RW" ? (
        <div className="space-y-4">
          <div className="print-hidden">
            <FilterBar
              searchPlaceholder="Cari nomor SK RW atau penerbit..."
              showRwFilter
              showRtFilter={false}
            />
          </div>
          <DataTable
            columns={skRwColumns}
            data={skRwRows}
            unitLabel="SK RW"
            pageSize={15}
            emptyTitle="Belum ada SK Kepengurusan RW"
            emptyDescription="Klik '+ Buat SK RW' untuk menambahkan SK Kepengurusan RW."
          />
        </div>
      ) : !gating.ready && rows.length === 0 ? (
        <FeatureGate
          fitur="pengurus_sk"
          featureLabel="Pengurus & SK"
          canManageMasters={canCreate}
        >
          {null}
        </FeatureGate>
      ) : isLoading ? (
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat data pengurus {mode}...
        </div>
      ) : !selectedRw ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedRw.map((rw) => {
            const countInRw = rows.filter(
              (r) => r.pengurus.rw_id === rw.id
            ).length;
            return (
              <button
                key={rw.id}
                type="button"
                onClick={() => setRwTab(rw.id)}
                className="group text-left cursor-pointer"
              >
                <Card className="h-full transition-all duration-150 group-hover:border-primary/40 group-hover:shadow-md">
                  <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <MapPin className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-base font-bold text-foreground">
                            RW {rw.no}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {rw.keterangan || "Wilayah RW"}
                          </div>
                        </div>
                      </div>
                      <StatusBadge
                        label={rw.aktif ? "Aktif" : "Nonaktif"}
                        variant={rw.aktif ? "success" : "neutral"}
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {countInRw} Pengurus {tab}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                        <span>Kelola</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="print-hidden flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRwTab("")}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali ke Daftar RW</span>
              </Button>
              <h2 className="text-base font-bold text-foreground">
                Pengurus {tab} — RW {selectedRw.no}
              </h2>
              <StatusBadge
                label={`${selectedRwItems.length} pengurus`}
                variant="info"
              />
            </div>
          </div>

          <div className="print-hidden">
            <FilterBar
              searchPlaceholder={`Cari nama pengurus ${mode} di RW ${selectedRw.no}, jabatan, atau seksi...`}
              showRwFilter={false}
              showRtFilter={mode === "RT"}
            />
          </div>

          <DataTable
            columns={columns}
            data={selectedRwItems}
            unitLabel="pengurus"
            pageSize={15}
            stickyFirstColumn={false}
            stickyColumnIds={["nama"]}
            emptyTitle={`Belum ada Pengurus ${tab} di RW ${selectedRw.no}`}
            emptyDescription={`Klik '+ Tambah Pengurus ${tab}' untuk menambahkan pengurus di RW ${selectedRw.no}.`}
          />
        </div>
      )}

      <SkModal
        open={skModalOpen}
        onOpenChange={setSkModalOpen}
        defaultRwId={selectedRw?.id}
        editingSk={editingSk}
      />
      <PengurusFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        tingkat={mode}
        defaultRwId={selectedRw?.id}
        editingItem={editingItem}
      />

      <ConfirmDialog
        open={Boolean(deleteSkTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteSkTarget(null);
        }}
        title="Hapus SK RW?"
        description={`Hapus SK "${deleteSkTarget?.nomor ?? ""}"?`}
        confirmLabel="Ya, Hapus"
        variant="destructive"
        onConfirm={async () => {
          if (!deleteSkTarget) return;
          const res = await deleteSk.mutateAsync(deleteSkTarget.id);
          if (!res.ok) {
            alertError(res.errors);
            return;
          }
          alertSuccess(`SK RW ${deleteSkTarget.nomor} berhasil dihapus.`);
          setDeleteSkTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Pengurus?"
        description={`Hapus data pengurus "${deleteTarget?.nama ?? ""}"?`}
        confirmLabel="Ya, Hapus"
        variant="destructive"
        onConfirm={async () => {
          if (!deleteTarget) return;
          const res = await deletePengurus.mutateAsync(deleteTarget.id);
          if (!res.ok) {
            alertError(res.errors);
            return;
          }
          alertSuccess(`Pengurus ${deleteTarget.nama} berhasil dihapus.`);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export function PengurusView({ mode = "RW" }: { mode?: "RW" | "RT" }) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat data pengurus...
        </div>
      }
    >
      <PengurusInner key={mode} mode={mode} />
    </React.Suspense>
  );
}
