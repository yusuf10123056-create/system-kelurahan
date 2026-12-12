"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Info, Pencil, Plus, Shield, Trash2, Users } from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { formatTanggalId } from "@/lib/data/kependudukanHelpers";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import { useRwList, useRtList } from "@/lib/api/wilayah-api";
import { useMasterList } from "@/lib/api/master-api";
import { usePendudukList } from "@/lib/api/kependudukan-api";
import {
  useCreateLinmas,
  useDeleteLinmas,
  useLinmasList,
  useUpdateLinmas,
  type LinmasDto,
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

const JABATAN_LINMAS_OPTIONS = [
  "Komandan Regu",
  "Wakil Komandan",
  "Anggota Linmas",
] as const;

interface LinmasRow {
  linmas: LinmasDto;
  rwLabel: string;
  rtLabel: string;
}

function LinmasInner() {
  const searchParams = useSearchParams();
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";
  const qParam = (searchParams.get("q") ?? "").trim().toLowerCase();

  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "pengurus", "C");
  const canEdit = canUser(activeUser, "pengurus", "U");
  const canDelete = canUser(activeUser, "pengurus", "D");

  const { data: linmasList = [], isLoading } = useLinmasList();
  const { data: rwList = [] } = useRwList({ all: true });
  const { data: rtList = [] } = useRtList({ all: true });
  const { data: activePenduduk = [] } = usePendudukList({
    status_penduduk: "AKTIF",
  });
  const { data: statusKawinList = [] } = useMasterList("status-perkawinan", {
    aktif: true,
  });
  const { data: agamaList = [] } = useMasterList("agama", { aktif: true });
  const { data: pendidikanList = [] } = useMasterList("pendidikan", {
    aktif: true,
  });
  const { data: pekerjaanList = [] } = useMasterList("pekerjaan", {
    aktif: true,
  });

  const createLinmas = useCreateLinmas();
  const updateLinmas = useUpdateLinmas();
  const deleteLinmas = useDeleteLinmas();

  const sortedRw = React.useMemo(
    () =>
      [...rwList]
        .filter((r) => r.aktif)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const rows = React.useMemo<LinmasRow[]>(() => {
    return linmasList
      .filter((l) => {
        if (rwParam && l.rw_id !== rwParam) return false;
        if (rtParam && l.rt_id !== rtParam) return false;
        if (qParam) {
          const hay = `${l.nama} ${l.nik ?? ""} ${l.jabatan} ${l.alamat}`.toLowerCase();
          if (!hay.includes(qParam)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rwA = Number(a.rw_no ?? 0);
        const rwB = Number(b.rw_no ?? 0);
        if (rwA !== rwB) return rwA - rwB;
        const rtA = a.rt_no ? Number(a.rt_no) : 0;
        const rtB = b.rt_no ? Number(b.rt_no) : 0;
        if (rtA !== rtB) return rtA - rtB;
        return a.nama.localeCompare(b.nama);
      })
      .map((l) => ({
        linmas: l,
        rwLabel: `RW ${l.rw_no}`,
        rtLabel: l.rt_no ? `RT ${l.rt_no}` : "Tingkat RW",
      }));
  }, [linmasList, rwParam, rtParam, qParam]);

  const totalAktif = React.useMemo(
    () => rows.filter((r) => r.linmas.aktif).length,
    [rows]
  );

  // Modal & Form State
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LinmasDto | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<LinmasDto | null>(
    null
  );

  const [rwId, setRwId] = React.useState("");
  const [rtId, setRtId] = React.useState("");
  const [pendudukId, setPendudukId] = React.useState("");
  const [nik, setNik] = React.useState("");
  const [nama, setNama] = React.useState("");
  const [jk, setJk] = React.useState<"" | "L" | "P">("");
  const [tempatLahir, setTempatLahir] = React.useState("");
  const [tglLahir, setTglLahir] = React.useState("");
  const [statusKawinId, setStatusKawinId] = React.useState("");
  const [agamaId, setAgamaId] = React.useState("");
  const [pendidikanId, setPendidikanId] = React.useState("");
  const [pekerjaanId, setPekerjaanId] = React.useState("");
  const [alamat, setAlamat] = React.useState("");
  const [jabatan, setJabatan] = React.useState("");
  const [masaBaktiAkhir, setMasaBaktiAkhir] = React.useState("");
  const [fotoUrl, setFotoUrl] = React.useState("");
  const [kontak, setKontak] = React.useState("");
  const [aktif, setAktif] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const rtOptionsInForm = React.useMemo(
    () =>
      rtList
        .filter((r) => r.aktif && r.rw_id === rwId)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rtList, rwId]
  );

  const openCreate = () => {
    setEditing(null);
    setRwId(rwParam || "");
    setRtId(rtParam || "");
    setPendudukId("");
    setNik("");
    setNama("");
    setJk("");
    setTempatLahir("");
    setTglLahir("");
    setStatusKawinId("");
    setAgamaId("");
    setPendidikanId("");
    setPekerjaanId("");
    setAlamat("");
    setJabatan("");
    setMasaBaktiAkhir(`${new Date().getFullYear() + 3}-12-31`);
    setFotoUrl("");
    setKontak("");
    setAktif(true);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (item: LinmasDto) => {
    setEditing(item);
    setRwId(item.rw_id);
    setRtId(item.rt_id ?? "");
    setPendudukId(item.penduduk_id ?? "");
    setNik(item.nik ?? "");
    setNama(item.nama);
    setJk(item.jenis_kelamin);
    setTempatLahir(item.tempat_lahir);
    setTglLahir(item.tgl_lahir);
    setStatusKawinId(item.status_kawin_id);
    setAgamaId(item.agama_id);
    setPendidikanId(item.pendidikan_id);
    setPekerjaanId(item.pekerjaan_id);
    setAlamat(item.alamat);
    setJabatan(item.jabatan);
    setMasaBaktiAkhir(item.masa_bakti_akhir);
    setFotoUrl(item.foto_url ?? "");
    setKontak(item.kontak ?? "");
    setAktif(item.aktif);
    setError(null);
    setModalOpen(true);
  };

  const resetWargaFields = () => {
    setPendudukId("");
    setNik("");
    setNama("");
    setJk("");
    setTempatLahir("");
    setTglLahir("");
    setStatusKawinId("");
    setAgamaId("");
    setPendidikanId("");
    setPekerjaanId("");
    setAlamat("");
    setRwId("");
    setRtId("");
  };

  const handleSelectPenduduk = (p: (typeof activePenduduk)[number]) => {
    setRwId(p.rw_id);
    setRtId(p.rt_id);
    setPendudukId(p.id);
    setNik(p.nik);
    setNama(p.nama);
    setJk(p.jenis_kelamin);
    setTempatLahir(p.tempat_lahir);
    setTglLahir(p.tgl_lahir);
    setStatusKawinId(p.status_kawin_id);
    setAgamaId(p.agama_id);
    setPendidikanId(p.pendidikan_id);
    setPekerjaanId(p.pekerjaan_id);
    setAlamat(p.alamat);
  };

  const isPending = createLinmas.isPending || updateLinmas.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !rwId ||
      !nama.trim() ||
      !jk ||
      !tempatLahir.trim() ||
      !tglLahir ||
      !statusKawinId ||
      !agamaId ||
      !pendidikanId ||
      !pekerjaanId ||
      !alamat.trim() ||
      !jabatan ||
      !masaBaktiAkhir
    ) {
      setError("Lengkapi seluruh field bertanda * terlebih dahulu.");
      return;
    }

    const payload = {
      rw_id: rwId,
      rt_id: rtId || null,
      penduduk_id: pendudukId || null,
      nik: nik.trim() || null,
      nama: nama.trim(),
      jenis_kelamin: jk,
      tempat_lahir: tempatLahir.trim(),
      tgl_lahir: tglLahir,
      status_kawin_id: statusKawinId,
      agama_id: agamaId,
      pendidikan_id: pendidikanId,
      pekerjaan_id: pekerjaanId,
      alamat: alamat.trim(),
      jabatan,
      masa_bakti_akhir: masaBaktiAkhir,
      foto_url: fotoUrl.trim() || null,
      kontak: kontak.trim() || null,
      aktif,
    };

    if (editing) {
      const res = await updateLinmas.mutateAsync({ id: editing.id, ...payload });
      if (!res.ok) {
        setError(res.errors);
        return;
      }
      alertSuccess(`Anggota Linmas ${res.data.nama} berhasil diperbarui.`);
    } else {
      const res = await createLinmas.mutateAsync(payload);
      if (!res.ok) {
        setError(res.errors);
        return;
      }
      alertSuccess(`Anggota Linmas ${res.data.nama} berhasil ditambahkan.`);
    }

    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteLinmas.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      alertError(res.errors);
      return;
    }
    alertSuccess(`Anggota Linmas ${deleteTarget.nama} berhasil dihapus.`);
    setDeleteTarget(null);
  };

  const columns: ColumnDef<LinmasRow>[] = [
    {
      id: "no",
      header: "No",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.index + 1}
        </span>
      ),
    },
    {
      id: "nama",
      header: "Nama & NIK",
      accessorFn: (r) => r.linmas.nama,
      cell: ({ row }) => (
        <div className="min-w-40 whitespace-normal">
          <p className="font-semibold text-foreground leading-snug">
            {row.original.linmas.nama}
          </p>
          {row.original.linmas.nik && (
            <p className="font-mono text-[11px] text-muted-foreground">
              {row.original.linmas.nik}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "jk",
      header: "L/P",
      accessorFn: (r) => r.linmas.jenis_kelamin,
      cell: ({ row }) => (
        <span className="font-semibold">{row.original.linmas.jenis_kelamin}</span>
      ),
    },
    {
      id: "ttl",
      header: "Tempat, Tgl Lahir",
      cell: ({ row }) => (
        <span className="text-xs whitespace-nowrap">
          {row.original.linmas.tempat_lahir},{" "}
          {formatTanggalId(row.original.linmas.tgl_lahir)}
        </span>
      ),
    },
    {
      id: "wilayah",
      header: "RW / RT",
      cell: ({ row }) => (
        <div className="text-xs whitespace-nowrap">
          <span className="font-semibold">{row.original.rwLabel}</span>
          <span className="text-muted-foreground"> • {row.original.rtLabel}</span>
        </div>
      ),
    },
    {
      id: "jabatan",
      header: "Jabatan",
      accessorFn: (r) => r.linmas.jabatan,
      cell: ({ row }) => (
        <span className="text-xs font-medium text-foreground">
          {row.original.linmas.jabatan}
        </span>
      ),
    },
    {
      id: "masaBakti",
      header: "Masa Bakti s.d",
      accessorFn: (r) => r.linmas.masa_bakti_akhir,
      cell: ({ row }) => (
        <span className="text-xs tabular-nums whitespace-nowrap">
          {formatTanggalId(row.original.linmas.masa_bakti_akhir)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorFn: (r) => (r.linmas.aktif ? "Aktif" : "Nonaktif"),
      cell: ({ row }) =>
        row.original.linmas.aktif ? (
          <StatusBadge label="Aktif" variant="success" />
        ) : (
          <StatusBadge label="Nonaktif" variant="neutral" />
        ),
    },
    {
      id: "aksi",
      header: "Aksi",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
          {canEdit && (
            <button
              type="button"
              onClick={() => openEdit(row.original.linmas)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 text-blue-600 transition-colors hover:bg-blue-100 cursor-pointer"
              title={`Edit ${row.original.linmas.nama}`}
              aria-label={`Edit ${row.original.linmas.nama}`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => setDeleteTarget(row.original.linmas)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition-colors hover:bg-red-100 cursor-pointer"
              title={`Hapus ${row.original.linmas.nama}`}
              aria-label={`Hapus ${row.original.linmas.nama}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="WILAYAH & KEAMANAN"
        eyebrowIcon="Shield"
        title={`Anggota Linmas ${INSTANSI_CONFIG.namaKelurahan}`}
        subtitle="Kelola data anggota Satlinmas per RW dan RT. Jumlah anggota aktif otomatis menjadi agregasi di Data Potensi Kelembagaan Keamanan."
        actions={
          canCreate ? (
            <GatedButton
              fitur="pengurus_sk"
              type="button"
              onClick={openCreate}
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Anggota Linmas</span>
            </GatedButton>
          ) : null
        }
      />

      <FeatureGate
        fitur="pengurus_sk"
        featureLabel="Anggota Linmas"
        canManageMasters={canCreate}
      >
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary-soft/30 p-3.5 text-xs text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            Total anggota Linmas berstatus <strong>Aktif</strong> per RW dan RT secara
            otomatis mengisi indikator <strong>Jumlah Linmas</strong> pada menu{" "}
            <strong>Data Potensi &rarr; Kelembagaan Keamanan</strong> dan tidak dapat
            diubah secara manual.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-muted-foreground">Total Terdaftar</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{rows.length}</p>
              </div>
              <Users className="h-6 w-6 text-primary/70" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Linmas Aktif (Masuk Potensi)
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-success">
                  {totalAktif}
                </p>
              </div>
              <Shield className="h-6 w-6 text-success/70" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-muted-foreground">Cakupan RW</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {
                    new Set(
                      rows.filter((r) => r.linmas.aktif).map((r) => r.linmas.rw_id)
                    ).size
                  }{" "}
                  RW
                </p>
              </div>
              <Shield className="h-6 w-6 text-muted-foreground/60" />
            </CardContent>
          </Card>
        </div>

        <FilterBar
          searchPlaceholder="Cari nama, NIK, atau jabatan..."
          showRwFilter
          showRtFilter
        />

        {isLoading ? (
          <div className="card-shell p-6 text-sm text-muted-foreground">
            Memuat data anggota Linmas...
          </div>
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            unitLabel="anggota Linmas"
            emptyTitle="Belum ada data anggota Linmas"
            emptyDescription="Tambahkan anggota Linmas per RW/RT agar otomatis terhitung di Kelembagaan Keamanan dan Buku Pengurus & Linmas."
          />
        )}
      </FeatureGate>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Anggota Linmas" : "Tambah Anggota Linmas"}
            </DialogTitle>
            <DialogDescription>
              Data anggota Linmas aktif otomatis dihitung ke indikator Jumlah Linmas pada
              Kelembagaan Keamanan sesuai RW dan RT.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-(--badge-danger-border) bg-(--badge-danger-bg) px-3.5 py-2.5 text-xs font-medium text-(--badge-danger-fg)">
                {error}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">RW *</label>
                <Select
                  value={rwId}
                  onChange={(e) => {
                    setRwId(e.target.value);
                    setRtId("");
                  }}
                >
                  <option value="">Pilih RW</option>
                  {sortedRw.map((rw) => (
                    <option key={rw.id} value={rw.id}>
                      RW {rw.no}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  RT (Opsional)
                </label>
                <Select
                  value={rtId}
                  onChange={(e) => setRtId(e.target.value)}
                  disabled={!rwId}
                >
                  <option value="">Pilih RT (Tingkat RW jika kosong)</option>
                  {rtOptionsInForm.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      RT {rt.no}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-border bg-slate-50/70 p-3">
              <div className="text-[11px] font-bold tracking-wider text-primary uppercase">
                Cari Warga Berdasarkan NIK / Nama (Opsional)
              </div>
              <WargaSearchSelect
                pendudukList={activePenduduk}
                selectedId={pendudukId}
                rwId={rwId}
                rtId={rtId}
                searchPlaceholder="Ketik NIK 16 digit atau nama warga..."
                emptyOptionLabel="Pilih Warga"
                onSelect={handleSelectPenduduk}
                onClear={resetWargaFields}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  NIK (Opsional)
                </label>
                <Input
                  value={nik}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 16);
                    if (val === "") {
                      resetWargaFields();
                      return;
                    }
                    setNik(val);
                    if (pendudukId) {
                      const currentLinked = activePenduduk.find(
                        (p) => p.id === pendudukId
                      );
                      if (!currentLinked || currentLinked.nik !== val) {
                        setPendudukId("");
                      }
                    }
                    if (val.length === 16) {
                      const match = activePenduduk.find((p) => p.nik === val);
                      if (match) handleSelectPenduduk(match);
                    }
                  }}
                  placeholder="16 digit NIK"
                  maxLength={16}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Nama Lengkap *
                </label>
                <Input
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama anggota Linmas"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Jenis Kelamin *
                </label>
                <Select
                  value={jk}
                  onChange={(e) => setJk(e.target.value as "" | "L" | "P")}
                >
                  <option value="">Pilih Jenis Kelamin</option>
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Jabatan *</label>
                <Select
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                >
                  <option value="">Pilih Jabatan</option>
                  {JABATAN_LINMAS_OPTIONS.map((j) => (
                    <option key={j} value={j}>
                      {j}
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
                  placeholder="Kota/Kabupaten lahir"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Tanggal Lahir *
                </label>
                <Input
                  type="date"
                  value={tglLahir}
                  onChange={(e) => setTglLahir(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Status Perkawinan *
                </label>
                <Select
                  value={statusKawinId}
                  onChange={(e) => setStatusKawinId(e.target.value)}
                >
                  <option value="">Pilih Status</option>
                  {statusKawinList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Agama *</label>
                <Select
                  value={agamaId}
                  onChange={(e) => setAgamaId(e.target.value)}
                >
                  <option value="">Pilih Agama</option>
                  {agamaList.map((a) => (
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
                >
                  <option value="">Pilih Pendidikan</option>
                  {pendidikanList.map((p) => (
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
                >
                  <option value="">Pilih Pekerjaan</option>
                  {pekerjaanList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold">
                  Alamat Lengkap *
                </label>
                <Input
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Jalan / Gang / No. Rumah"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Masa Bakti s.d *
                </label>
                <Input
                  type="date"
                  value={masaBaktiAkhir}
                  onChange={(e) => setMasaBaktiAkhir(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">
                  Kontak (Opsional)
                </label>
                <Input
                  value={kontak}
                  onChange={(e) => setKontak(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold">
                  Foto (URL / Nama File, Opsional)
                </label>
                <Input
                  value={fotoUrl}
                  onChange={(e) => setFotoUrl(e.target.value)}
                  placeholder="https://... atau foto-linmas.jpg"
                />
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <input
                  id="linmas-aktif"
                  type="checkbox"
                  checked={aktif}
                  onChange={(e) => setAktif(e.target.checked)}
                  className="h-4 w-4 rounded border-border"
                />
                <label htmlFor="linmas-aktif" className="text-xs font-medium">
                  Anggota aktif (otomatis terhitung di Kelembagaan Keamanan)
                </label>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={isPending}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? "Menyimpan..."
                  : editing
                    ? "Simpan Perubahan"
                    : "Simpan Anggota Linmas"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Anggota Linmas"
        description={`Yakin ingin menghapus ${deleteTarget?.nama ?? ""} dari daftar Anggota Linmas? Jumlah di Kelembagaan Keamanan akan otomatis menyesuaikan.`}
        confirmLabel="Hapus"
        onConfirm={handleDelete}
      />
    </div>
  );
}

export function LinmasView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat data anggota Linmas...
        </div>
      }
    >
      <LinmasInner />
    </React.Suspense>
  );
}
