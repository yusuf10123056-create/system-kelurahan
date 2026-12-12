"use client";

import * as React from "react";
import {
  useCreatePenduduk,
  useKeluargaList,
  useUpdatePenduduk,
  type PendudukDto,
} from "@/lib/api/kependudukan-api";
import { useMasterList } from "@/lib/api/master-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { alertSuccess } from "@/lib/alert";
import { isValid16Digit } from "@/lib/data/kependudukanHelpers";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { KeluargaSearchSelect } from "@/components/shared/KeluargaSearchSelect";

interface PendudukFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPenduduk?: PendudukDto;
}

export function PendudukFormModal({
  open,
  onOpenChange,
  editingPenduduk,
}: PendudukFormModalProps) {
  if (!open) return null;
  return (
    <PendudukFormModalInner
      key={editingPenduduk?.id ?? "new"}
      open={open}
      onOpenChange={onOpenChange}
      editingPenduduk={editingPenduduk}
    />
  );
}

function PendudukFormModalInner({
  open,
  onOpenChange,
  editingPenduduk,
}: PendudukFormModalProps) {
  const { data: rwList = [] } = useRwList({ all: false, aktif: true });
  const { data: rtList = [] } = useRtList({ all: false, aktif: true });
  const { data: keluargaList = [] } = useKeluargaList();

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
  const { data: activeGolDarah = [] } = useMasterList("golongan-darah", {
    aktif: true,
  });
  const { data: activeEtnis = [] } = useMasterList("etnis", { aktif: true });

  const createMutation = useCreatePenduduk();
  const updateMutation = useUpdatePenduduk();

  const activeRw = React.useMemo(
    () => [...rwList].sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const kepalaHubungan = React.useMemo(
    () =>
      activeHubungan.find((h) => h.is_kepala) ??
      activeHubungan.find((h) =>
        h.nama.trim().toLowerCase().includes("kepala")
      ) ??
      activeHubungan[0],
    [activeHubungan]
  );

  const [kkMode, setKkMode] = React.useState<"KK_BARU" | "KK_EXISTING">(
    editingPenduduk ? "KK_EXISTING" : "KK_BARU"
  );
  const [selectedKkId, setSelectedKkId] = React.useState(
    editingPenduduk?.keluarga_id ?? ""
  );

  // Field KK Baru / Edit KK
  const [rwId, setRwId] = React.useState(editingPenduduk?.rw_id ?? "");
  const [rtId, setRtId] = React.useState(editingPenduduk?.rt_id ?? "");
  const [noKk, setNoKk] = React.useState(editingPenduduk?.no_kk ?? "");
  const [tglKk, setTglKk] = React.useState(
    editingPenduduk?.tgl_kk ?? new Date().toISOString().slice(0, 10)
  );
  const [alamat, setAlamat] = React.useState(editingPenduduk?.alamat ?? "");

  // Identitas Penduduk
  const [nik, setNik] = React.useState(editingPenduduk?.nik ?? "");
  const [nama, setNama] = React.useState(editingPenduduk?.nama ?? "");
  const [jk, setJk] = React.useState<"L" | "P">(
    editingPenduduk?.jenis_kelamin ?? "L"
  );
  const [hubunganId, setHubunganId] = React.useState(
    editingPenduduk?.hubungan_id ?? ""
  );
  const [tempatLahir, setTempatLahir] = React.useState(
    editingPenduduk?.tempat_lahir ?? "Bandung"
  );
  const [tglLahir, setTglLahir] = React.useState(
    editingPenduduk?.tgl_lahir ?? ""
  );
  const [agamaId, setAgamaId] = React.useState(
    editingPenduduk?.agama_id ?? ""
  );
  const [statusKawinId, setStatusKawinId] = React.useState(
    editingPenduduk?.status_kawin_id ?? ""
  );
  const [tglKawin, setTglKawin] = React.useState(
    editingPenduduk?.tgl_kawin ?? ""
  );
  const [pendidikanId, setPendidikanId] = React.useState(
    editingPenduduk?.pendidikan_id ?? ""
  );
  const [statusSekolah, setStatusSekolah] = React.useState<
    "TIDAK_BELUM" | "SEDANG" | "TAMAT"
  >(editingPenduduk?.status_sekolah ?? "TAMAT");
  const [pekerjaanId, setPekerjaanId] = React.useState(
    editingPenduduk?.pekerjaan_id ?? ""
  );
  const [namaAyah, setNamaAyah] = React.useState(
    editingPenduduk?.nama_ayah ?? ""
  );
  const [namaIbu, setNamaIbu] = React.useState(
    editingPenduduk?.nama_ibu ?? ""
  );
  const [golDarahId, setGolDarahId] = React.useState(
    editingPenduduk?.gol_darah_id ?? ""
  );
  const [etnisId, setEtnisId] = React.useState(
    editingPenduduk?.etnis_id ?? ""
  );
  const [kewarganegaraan, setKewarganegaraan] = React.useState<
    "WNI" | "WNI_KET" | "WNA"
  >(editingPenduduk?.kewarganegaraan ?? "WNI");
  const [tglMulaiTinggal, setTglMulaiTinggal] = React.useState(
    editingPenduduk?.tgl_mulai_tinggal ?? ""
  );
  const [tglPindah, setTglPindah] = React.useState(
    editingPenduduk?.tgl_pindah ?? ""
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

  const effectiveHubunganId =
    !editingPenduduk && kkMode === "KK_BARU"
      ? kepalaHubungan?.id ?? ""
      : hubunganId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isValid16Digit(nik)) {
      setFormError("NIK harus tepat 16 digit angka.");
      return;
    }
    if (!nama.trim() || !tempatLahir.trim() || !tglLahir) {
      setFormError("Nama lengkap, tempat lahir, dan tanggal lahir wajib diisi.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (tglLahir > today) {
      setFormError("Tanggal lahir tidak boleh melebihi hari ini.");
      return;
    }
    if (tglKawin && tglKawin < tglLahir) {
      setFormError("Tanggal kawin tidak boleh lebih awal dari tanggal lahir.");
      return;
    }
    if (
      !agamaId ||
      !statusKawinId ||
      !pendidikanId ||
      !pekerjaanId ||
      !namaAyah.trim() ||
      !namaIbu.trim()
    ) {
      setFormError(
        "Agama, status perkawinan, pendidikan, pekerjaan, nama ayah, dan nama ibu wajib diisi."
      );
      return;
    }

    if (editingPenduduk) {
      if (!isValid16Digit(noKk) || !rtId || !alamat.trim() || !tglKk) {
        setFormError("Data KK (No. KK 16 digit, RT, alamat, tanggal KK) wajib valid.");
        return;
      }
      const res = await updateMutation.mutateAsync({
        id: editingPenduduk.id,
        no_kk: noKk.trim(),
        rt_id: rtId,
        alamat: alamat.trim(),
        tgl_kk: tglKk,
        nik: nik.trim(),
        nama: nama.trim(),
        hubungan_id: effectiveHubunganId,
        jenis_kelamin: jk,
        tempat_lahir: tempatLahir.trim(),
        tgl_lahir: tglLahir,
        status_kawin_id: statusKawinId,
        tgl_kawin: tglKawin || null,
        agama_id: agamaId,
        pendidikan_id: pendidikanId,
        status_sekolah: statusSekolah,
        pekerjaan_id: pekerjaanId,
        nama_ayah: namaAyah.trim(),
        nama_ibu: namaIbu.trim(),
        gol_darah_id: golDarahId || null,
        etnis_id: etnisId || null,
        kewarganegaraan,
        tgl_mulai_tinggal: tglMulaiTinggal || null,
        tgl_pindah: tglPindah || null,
      });
      if (!res.ok) {
        setFormError(res.errors);
        return;
      }
      onOpenChange(false);
      await alertSuccess(`Data warga "${nama.trim()}" berhasil diperbarui.`);
      return;
    }

    if (kkMode === "KK_BARU") {
      if (!isValid16Digit(noKk)) {
        setFormError("Nomor KK harus tepat 16 digit angka.");
        return;
      }
      if (!rtId || !alamat.trim() || !tglKk) {
        setFormError("RW, RT, alamat, dan tanggal KK wajib diisi untuk KK baru.");
        return;
      }
    } else if (!selectedKkId || !effectiveHubunganId) {
      setFormError("Kartu Keluarga dan hubungan keluarga wajib dipilih.");
      return;
    }

    const res = await createMutation.mutateAsync({
      mode: kkMode,
      keluarga_id: kkMode === "KK_EXISTING" ? selectedKkId : undefined,
      no_kk: kkMode === "KK_BARU" ? noKk.trim() : undefined,
      rt_id: kkMode === "KK_BARU" ? rtId : undefined,
      alamat: kkMode === "KK_BARU" ? alamat.trim() : undefined,
      tgl_kk: kkMode === "KK_BARU" ? tglKk : undefined,
      nik: nik.trim(),
      nama: nama.trim(),
      hubungan_id: effectiveHubunganId,
      jenis_kelamin: jk,
      tempat_lahir: tempatLahir.trim(),
      tgl_lahir: tglLahir,
      status_kawin_id: statusKawinId,
      tgl_kawin: tglKawin || null,
      agama_id: agamaId,
      pendidikan_id: pendidikanId,
      status_sekolah: statusSekolah,
      pekerjaan_id: pekerjaanId,
      nama_ayah: namaAyah.trim(),
      nama_ibu: namaIbu.trim(),
      gol_darah_id: golDarahId || null,
      etnis_id: etnisId || null,
      kewarganegaraan,
      tgl_mulai_tinggal: tglMulaiTinggal || null,
      tgl_pindah: tglPindah || null,
    });

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    onOpenChange(false);
    await alertSuccess(`Warga "${nama.trim()}" berhasil ditambahkan.`);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingPenduduk ? "Ubah Data Penduduk" : "Tambah Warga Baru"}
          </DialogTitle>
          <DialogDescription>
            {editingPenduduk
              ? `Perbarui data NIK ${editingPenduduk.nik}`
              : "Lengkapi 5 bagian data penduduk dan Kartu Keluarga (SSOT)."}
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {/* Seksi 1: Data Keluarga */}
          <div className="space-y-3 rounded-xl border border-border bg-surface-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold tracking-wider text-primary uppercase">
                1. Data Keluarga (KK)
              </h4>
              {!editingPenduduk && (
                <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setKkMode("KK_BARU")}
                    className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                      kkMode === "KK_BARU"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    KK Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => setKkMode("KK_EXISTING")}
                    className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                      kkMode === "KK_EXISTING"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    Tambah ke KK yang Ada
                  </button>
                </div>
              )}
            </div>

            {!editingPenduduk && kkMode === "KK_EXISTING" ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Cari No. KK / Kepala Keluarga & Pilih KK *
                </label>
                <KeluargaSearchSelect
                  keluargaList={keluargaList}
                  selectedId={selectedKkId}
                  onSelect={(kk) => setSelectedKkId(kk.id)}
                  onClear={() => setSelectedKkId("")}
                  searchPlaceholder="Ketik No. KK, kepala keluarga, atau alamat..."
                  emptyOptionLabel="Pilih Kartu Keluarga"
                  required
                />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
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
                    Nomor KK (16 digit) *
                  </label>
                  <Input
                    value={noKk}
                    maxLength={16}
                    onChange={(e) =>
                      setNoKk(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="327302..."
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold">
                    Tanggal KK *
                  </label>
                  <Input
                    type="date"
                    value={tglKk}
                    onChange={(e) => setTglKk(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-semibold">
                    Alamat Lengkap *
                  </label>
                  <Input
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    placeholder="Jl. Tubagus Ismail No. ..."
                    required
                  />
                </div>
              </div>
            )}
          </div>

          {/* Seksi 2: Identitas Warga */}
          <div className="space-y-3 rounded-xl border border-border p-4">
            <h4 className="text-xs font-bold tracking-wider text-primary uppercase">
              2. Identitas Warga
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  NIK (16 digit) *
                </label>
                <Input
                  value={nik}
                  maxLength={16}
                  onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))}
                  placeholder="327302..."
                  required
                />
              </div>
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
                  Hubungan Keluarga *
                </label>
                <Select
                  value={effectiveHubunganId}
                  disabled={!editingPenduduk && kkMode === "KK_BARU"}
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
                  Status Perkawinan *
                </label>
                <Select
                  value={statusKawinId}
                  onChange={(e) => setStatusKawinId(e.target.value)}
                  required
                >
                  <option value="">Pilih Status Perkawinan</option>
                  {activeStatusKawin.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Tanggal Kawin (Opsional)
                </label>
                <Input
                  type="date"
                  value={tglKawin}
                  onChange={(e) => setTglKawin(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Seksi 3: Pendidikan & Pekerjaan */}
          <div className="space-y-3 rounded-xl border border-border p-4">
            <h4 className="text-xs font-bold tracking-wider text-primary uppercase">
              3. Pendidikan &amp; Pekerjaan
            </h4>
            <div className="grid gap-3 sm:grid-cols-3">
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
                  Status Sekolah *
                </label>
                <Select
                  value={statusSekolah}
                  onChange={(e) =>
                    setStatusSekolah(
                      e.target.value as "TIDAK_BELUM" | "SEDANG" | "TAMAT"
                    )
                  }
                >
                  <option value="TIDAK_BELUM">Tidak/Belum Sekolah</option>
                  <option value="SEDANG">Sedang Sekolah</option>
                  <option value="TAMAT">Tamat</option>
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
            </div>
          </div>

          {/* Seksi 4: Orang Tua */}
          <div className="space-y-3 rounded-xl border border-border p-4">
            <h4 className="text-xs font-bold tracking-wider text-primary uppercase">
              4. Orang Tua
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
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
          </div>

          {/* Seksi 5: Lainnya (Opsional) */}
          <div className="space-y-3 rounded-xl border border-border p-4">
            <h4 className="text-xs font-bold tracking-wider text-primary uppercase">
              5. Lainnya (Opsional)
            </h4>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Golongan Darah
                </label>
                <Select
                  value={golDarahId}
                  onChange={(e) => setGolDarahId(e.target.value)}
                >
                  <option value="">Pilih Gol. Darah</option>
                  {activeGolDarah.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Etnis / Suku
                </label>
                <Select
                  value={etnisId}
                  onChange={(e) => setEtnisId(e.target.value)}
                >
                  <option value="">Pilih Etnis</option>
                  {activeEtnis.map((et) => (
                    <option key={et.id} value={et.id}>
                      {et.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Kewarganegaraan
                </label>
                <Select
                  value={kewarganegaraan}
                  onChange={(e) =>
                    setKewarganegaraan(
                      e.target.value as "WNI" | "WNI_KET" | "WNA"
                    )
                  }
                >
                  <option value="WNI">WNI</option>
                  <option value="WNI_KET">WNI Keturunan</option>
                  <option value="WNA">WNA</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Tanggal Mulai Tinggal
                </label>
                <Input
                  type="date"
                  value={tglMulaiTinggal}
                  onChange={(e) => setTglMulaiTinggal(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Tanggal Pindah
                </label>
                <Input
                  type="date"
                  value={tglPindah}
                  onChange={(e) => setTglPindah(e.target.value)}
                />
              </div>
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
              {isPending ? "Menyimpan..." : "Simpan Data Warga"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
