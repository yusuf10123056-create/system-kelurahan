"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Power, PowerOff, Sparkles, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateMaster,
  useDeleteMaster,
  useMasterList,
  useSeedStandardMaster,
  useToggleMasterStatus,
  useUpdateMaster,
  type MasterItemDto,
  type MasterSlug,
} from "@/lib/api/master-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { FormModal } from "@/components/shared/FormModal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";

export type MasterReferensiSlug = MasterSlug;

const MASTER_META: Record<
  MasterSlug,
  {
    eyebrowIcon: string;
    title: string;
    subtitle: string;
    unitLabel: string;
    placeholder: string;
  }
> = {
  agama: {
    eyebrowIcon: "BookOpen",
    title: "Master Agama",
    subtitle:
      "Daftar agama resmi sebagai pilihan data penduduk, sementara, dan mutasi.",
    unitLabel: "agama",
    placeholder: "Contoh: Islam",
  },
  "mata-pencaharian": {
    eyebrowIcon: "Briefcase",
    title: "Master Mata Pencaharian Pokok",
    subtitle:
      "25 kategori utama + Lainnya sebagai pengelompokan agregat pekerjaan.",
    unitLabel: "kategori",
    placeholder: "Contoh: Wiraswasta",
  },
  pekerjaan: {
    eyebrowIcon: "Wrench",
    title: "Master Pekerjaan",
    subtitle:
      "Daftar pekerjaan rinci penduduk yang dipetakan ke Mata Pencaharian Pokok.",
    unitLabel: "pekerjaan",
    placeholder: "Contoh: Pedagang Kelontong",
  },
  pendidikan: {
    eyebrowIcon: "GraduationCap",
    title: "Master Pendidikan",
    subtitle:
      "Jenjang pendidikan formal sebagai acuan data penduduk dan agregat SDM.",
    unitLabel: "pendidikan",
    placeholder: "Contoh: SLTA/Sederajat",
  },
  "hubungan-keluarga": {
    eyebrowIcon: "UsersRound",
    title: "Master Hubungan Keluarga",
    subtitle: "Status hubungan anggota dalam Kartu Keluarga.",
    unitLabel: "hubungan",
    placeholder: "Contoh: Anak",
  },
  "status-perkawinan": {
    eyebrowIcon: "HeartHandshake",
    title: "Master Status Perkawinan",
    subtitle: "Status perkawinan untuk data kependudukan.",
    unitLabel: "status",
    placeholder: "Contoh: Kawin Tercatat",
  },
  "golongan-darah": {
    eyebrowIcon: "Droplets",
    title: "Master Golongan Darah",
    subtitle: "Referensi golongan darah (opsional pada data warga).",
    unitLabel: "golongan darah",
    placeholder: "Contoh: O",
  },
  etnis: {
    eyebrowIcon: "Globe",
    title: "Master Etnis / Suku",
    subtitle: "Referensi etnis atau suku bangsa (opsional pada data warga).",
    unitLabel: "etnis",
    placeholder: "Contoh: Sunda",
  },
  disabilitas: {
    eyebrowIcon: "Accessibility",
    title: "Master Disabilitas",
    subtitle:
      "Jenis disabilitas (Fisik / Mental) untuk data warga dan agregat Kesos.",
    unitLabel: "disabilitas",
    placeholder: "Contoh: Tuna Netra",
  },
  "jenis-layanan": {
    eyebrowIcon: "FileCheck2",
    title: "Master Jenis Layanan",
    subtitle:
      "Jenis layanan untuk Administrasi Kependudukan, Pencatatan Sipil, dan Pertanahan.",
    unitLabel: "jenis layanan",
    placeholder: "Contoh: KTP-el",
  },
  "jenis-kejadian": {
    eyebrowIcon: "AlertTriangle",
    title: "Master Jenis Kejadian",
    subtitle: "Kategori kejadian untuk menu Trantibum / Buku Kejadian.",
    unitLabel: "jenis kejadian",
    placeholder: "Contoh: Kebakaran",
  },
  "jabatan-pengurus": {
    eyebrowIcon: "BadgeCheck",
    title: "Master Jabatan Pengurus",
    subtitle: "Daftar jabatan untuk kepengurusan RW dan RT.",
    unitLabel: "jabatan",
    placeholder: "Contoh: Ketua",
  },
  "seksi-kepengurusan": {
    eyebrowIcon: "Layers",
    title: "Master Seksi Kepengurusan",
    subtitle: "Bidang seksi untuk kepengurusan RW maupun RT.",
    unitLabel: "seksi",
    placeholder: "Contoh: Kesejahteraan Sosial",
  },
  "jenis-usaha-ekonomi": {
    eyebrowIcon: "Store",
    title: "Master Jenis Usaha Ekonomi",
    subtitle:
      "Daftar jenis usaha kelembagaan ekonomi kelurahan (Koperasi, Industri, dll).",
    unitLabel: "jenis usaha",
    placeholder: "Contoh: Koperasi",
  },
};

function MasterReferensiInner({ slug }: { slug: MasterReferensiSlug }) {
  const meta = MASTER_META[slug];
  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "master_referensi", "C");
  const canUpdate = canUser(activeUser, "master_referensi", "U");
  const canDelete = canUser(activeUser, "master_referensi", "D");

  const { qParam, pageParam, handlePageChange } = useUrlPagination();
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "AKTIF" | "NONAKTIF"
  >("ALL");

  const { data: items = [] } = useMasterList(slug);
  const { data: mpList = [], isLoading: mpLoading } = useMasterList(
    "mata-pencaharian",
    {
      aktif: true,
      enabled: slug === "pekerjaan",
    }
  );
  const missingPekerjaanParent =
    slug === "pekerjaan" && !mpLoading && mpList.length === 0;

  const createMutation = useCreateMaster(slug);
  const updateMutation = useUpdateMaster(slug);
  const toggleMutation = useToggleMasterStatus(slug);
  const deleteMutation = useDeleteMaster(slug);
  const seedMutation = useSeedStandardMaster(slug);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MasterItemDto | null>(null);
  const [nama, setNama] = React.useState("");
  const [urutan, setUrutan] = React.useState("");
  const [kategori, setKategori] = React.useState<
    "ADMINDUK" | "CAPIL" | "PERTANAHAN"
  >("ADMINDUK");
  const [tingkatJabatan, setTingkatJabatan] = React.useState<
    "KEDUANYA" | "RW" | "RT"
  >("KEDUANYA");
  const [tingkatSeksi, setTingkatSeksi] = React.useState<"RW" | "RT">("RW");
  const [kelompok, setKelompok] = React.useState<"FISIK" | "MENTAL">("FISIK");
  const [jenjang, setJenjang] = React.useState<
    "PRA" | "DASAR" | "MENENGAH" | "TINGGI"
  >("DASAR");
  const [mpId, setMpId] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    item?: MasterItemDto;
    mode: "delete" | "deactivate" | "activate";
  }>({ open: false, mode: "delete" });

  const filtered = React.useMemo(() => {
    const qLower = qParam.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === "AKTIF" && !item.aktif) return false;
      if (statusFilter === "NONAKTIF" && item.aktif) return false;
      if (qLower) {
        const hay = `${item.nama} ${item.kategori ?? ""} ${item.tingkat ?? ""} ${item.kelompok ?? ""} ${item.jenjang ?? ""} ${item.mata_pencaharian_nama ?? ""}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [items, statusFilter, qParam]);

  const openCreateModal = () => {
    setEditing(null);
    setNama("");
    setUrutan("");
    setKategori("ADMINDUK");
    setTingkatJabatan("KEDUANYA");
    setTingkatSeksi("RW");
    setKelompok("FISIK");
    setJenjang("DASAR");
    setMpId(mpList[0]?.id ?? "");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = React.useCallback(
    (item: MasterItemDto) => {
      setEditing(item);
      setNama(item.nama);
      setUrutan(item.urutan !== null ? String(item.urutan) : "");
      setKategori(item.kategori ?? "ADMINDUK");
      setTingkatJabatan(item.tingkat ?? "KEDUANYA");
      setTingkatSeksi(item.tingkat === "RT" ? "RT" : "RW");
      setKelompok(item.kelompok ?? "FISIK");
      setJenjang(item.jenjang ?? "DASAR");
      setMpId(item.mata_pencaharian_id ?? mpList[0]?.id ?? "");
      setFormError(null);
      setModalOpen(true);
    },
    [mpList]
  );

  const handleLoadStandard = async () => {
    const res = await seedMutation.mutateAsync();
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    const msg = `Data standar dimuat: ${res.data.added} ditambah, ${res.data.skipped} dilewati.`;
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 5000);
    await alertSuccess(msg);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!nama.trim()) {
      setFormError("Nama wajib diisi.");
      return;
    }

    const payload: Record<string, unknown> = { nama: nama.trim() };
    if (slug === "jenis-layanan") payload.kategori = kategori;
    if (slug === "jabatan-pengurus") payload.tingkat = tingkatJabatan;
    if (slug === "seksi-kepengurusan") payload.tingkat = tingkatSeksi;
    if (slug === "disabilitas") payload.kelompok = kelompok;
    if (slug === "pendidikan") {
      payload.jenjang = jenjang;
      payload.urutan = Number(urutan) || 1;
    }
    if (slug === "mata-pencaharian" && urutan) {
      payload.urutan = Number(urutan);
    }
    if (slug === "pekerjaan") {
      if (!mpId) {
        setFormError("Mata Pencaharian Pokok wajib dipilih.");
        return;
      }
      payload.mata_pencaharian_id = mpId;
    }

    const res = editing
      ? await updateMutation.mutateAsync({ id: editing.id, ...payload })
      : await createMutation.mutateAsync(payload);

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    setModalOpen(false);
    await alertSuccess(
      editing
        ? `"${nama.trim()}" berhasil diperbarui.`
        : `"${nama.trim()}" berhasil ditambahkan.`
    );
  };

  const handleConfirm = async () => {
    const target = confirmState.item;
    if (!target) return;
    const res =
      confirmState.mode === "delete"
        ? await deleteMutation.mutateAsync(target.id)
        : await toggleMutation.mutateAsync({
            id: target.id,
            aktif: confirmState.mode === "activate",
          });

    if (!res.ok) {
      await alertError(res.errors);
      return;
    }

    await alertSuccess(
      confirmState.mode === "delete"
        ? `"${target.nama}" berhasil dihapus.`
        : confirmState.mode === "deactivate"
          ? `"${target.nama}" dinonaktifkan.`
          : `"${target.nama}" diaktifkan kembali.`
    );
  };

  const columns = React.useMemo<ColumnDef<MasterItemDto, unknown>[]>(() => {
    const cols: ColumnDef<MasterItemDto, unknown>[] = [
      {
        id: "no_urut",
        header: "NO",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.index + 1}
          </span>
        ),
      },
    ];

    if (slug === "mata-pencaharian" || slug === "pendidikan") {
      cols.push({
        accessorKey: "urutan",
        header: "URUTAN",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.urutan ?? "—"}
          </span>
        ),
      });
    }

    if (slug === "jenis-layanan") {
      cols.push({
        accessorKey: "kategori",
        header: "KATEGORI",
        cell: ({ row }) => (
          <StatusBadge label={row.original.kategori ?? "—"} variant="info" />
        ),
      });
    } else if (slug === "jabatan-pengurus" || slug === "seksi-kepengurusan") {
      cols.push({
        accessorKey: "tingkat",
        header: "TINGKAT",
        cell: ({ row }) => (
          <StatusBadge label={row.original.tingkat ?? "—"} variant="info" />
        ),
      });
    } else if (slug === "disabilitas") {
      cols.push({
        accessorKey: "kelompok",
        header: "KELOMPOK",
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.kelompok === "FISIK" ? "Fisik" : "Mental"}
            variant={row.original.kelompok === "FISIK" ? "info" : "warning"}
          />
        ),
      });
    } else if (slug === "pendidikan") {
      cols.push({
        accessorKey: "jenjang",
        header: "JENJANG",
        cell: ({ row }) => (
          <StatusBadge label={row.original.jenjang ?? "—"} variant="neutral" />
        ),
      });
    } else if (slug === "pekerjaan") {
      cols.push({
        accessorKey: "mata_pencaharian_nama",
        header: "MATA PENCAHARIAN POKOK",
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.mata_pencaharian_nama ?? "—"}
            variant="neutral"
          />
        ),
      });
    }

    cols.push(
      {
        accessorKey: "nama",
        header: "NAMA",
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.original.nama}
          </span>
        ),
      },
      {
        accessorKey: "used_count",
        header: "DIPAKAI",
        cell: ({ row }) => (
          <span className="text-xs font-medium text-slate-600">
            {row.original.used_count}
          </span>
        ),
      },
      {
        accessorKey: "aktif",
        header: "STATUS",
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.aktif ? "Aktif" : "Nonaktif"}
            variant={row.original.aktif ? "info" : "neutral"}
          />
        ),
      }
    );

    if (canUpdate || canDelete) {
      cols.push({
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const used = item.used_count;
          return (
            <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
              {canUpdate && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(item)}
                  className="h-7 shrink-0 gap-1 border-blue-200 bg-blue-50/60 px-2.5 text-xs font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Ubah</span>
                </Button>
              )}
              {canDelete && used === 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmState({ open: true, item, mode: "delete" })
                  }
                  className="h-7 shrink-0 gap-1 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </Button>
              )}
              {canDelete && used > 0 && item.aktif && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmState({ open: true, item, mode: "deactivate" })
                  }
                  className="h-7 shrink-0 gap-1 border-amber-200 bg-amber-50/70 px-2.5 text-xs font-medium text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                >
                  <PowerOff className="h-3.5 w-3.5" />
                  <span>Nonaktifkan</span>
                </Button>
              )}
              {canUpdate && used > 0 && !item.aktif && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmState({ open: true, item, mode: "activate" })
                  }
                  className="h-7 shrink-0 gap-1 border-emerald-200 bg-emerald-50/70 px-2.5 text-xs font-medium text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Aktifkan</span>
                </Button>
              )}
            </div>
          );
        },
      });
    }

    return cols;
  }, [slug, canUpdate, canDelete, openEditModal]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="MASTER REFERENSI"
        eyebrowIcon={meta.eyebrowIcon}
        title={meta.title}
        subtitle={meta.subtitle}
        actions={
          canCreate ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={seedMutation.isPending || missingPekerjaanParent}
                onClick={handleLoadStandard}
              >
                <Sparkles className="h-4 w-4 text-primary" />
                <span>
                  {seedMutation.isPending ? "Memuat..." : "Muat Data Standar"}
                </span>
              </Button>
              <Button
                type="button"
                disabled={missingPekerjaanParent}
                onClick={openCreateModal}
              >
                <Plus className="h-4 w-4" />
                <span>Tambah</span>
              </Button>
            </>
          ) : undefined
        }
      />

      {feedback && (
        <div className="rounded-xl border border-[var(--badge-success-border)] bg-[var(--badge-success-bg)] px-4 py-2.5 text-xs font-medium text-[var(--badge-success-fg)]">
          {feedback}
        </div>
      )}

      {missingPekerjaanParent ? (
        <EmptyState
          title="Master Mata Pencaharian Pokok Belum Tersedia"
          description="Tambahkan atau muat data standar Master Mata Pencaharian Pokok aktif terlebih dahulu sebelum mengelola Master Pekerjaan."
          actionLabel="Buka Master Mata Pencaharian Pokok"
          actionHref="/kasiekbang/master/mata-pencaharian"
        />
      ) : (
        <>
          <FilterBar
            searchPlaceholder={`Cari ${meta.title.toLowerCase()}...`}
            showRwFilter={false}
            showRtFilter={false}
            extraSlot={
              <div className="w-full md:w-40">
                <Select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "ALL" | "AKTIF" | "NONAKTIF")
                  }
                  aria-label="Filter Status"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="AKTIF">Aktif</option>
                  <option value="NONAKTIF">Nonaktif</option>
                </Select>
              </div>
            }
          />

          <DataTable
            columns={columns}
            data={filtered}
            unitLabel={meta.unitLabel}
            stickyFirstColumn={false}
            page={pageParam}
            onPageChange={handlePageChange}
            emptyTitle={`Belum ada data ${meta.title}`}
            emptyDescription="Klik 'Muat Data Standar' atau '+ Tambah' untuk mengisi referensi ini."
          />
        </>
      )}

      <FormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Ubah ${meta.title}` : `Tambah ${meta.title}`}
        onSubmit={handleSubmit}
        submitLabel={
          createMutation.isPending || updateMutation.isPending
            ? "Menyimpan..."
            : "Simpan"
        }
        submitDisabled={createMutation.isPending || updateMutation.isPending}
      >
        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Nama *</label>
            <Input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder={meta.placeholder}
              required
            />
          </div>

          {slug === "jenis-layanan" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Kategori *</label>
              <Select
                value={kategori}
                onChange={(e) =>
                  setKategori(
                    e.target.value as "ADMINDUK" | "CAPIL" | "PERTANAHAN"
                  )
                }
              >
                <option value="ADMINDUK">ADMINDUK</option>
                <option value="CAPIL">CAPIL</option>
                <option value="PERTANAHAN">PERTANAHAN</option>
              </Select>
            </div>
          )}

          {slug === "jabatan-pengurus" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Tingkat *</label>
              <Select
                value={tingkatJabatan}
                onChange={(e) =>
                  setTingkatJabatan(e.target.value as "KEDUANYA" | "RW" | "RT")
                }
              >
                <option value="KEDUANYA">KEDUANYA (RW &amp; RT)</option>
                <option value="RW">RW</option>
                <option value="RT">RT</option>
              </Select>
            </div>
          )}

          {slug === "seksi-kepengurusan" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Tingkat *</label>
              <Select
                value={tingkatSeksi}
                onChange={(e) => setTingkatSeksi(e.target.value as "RW" | "RT")}
              >
                <option value="RW">RW</option>
                <option value="RT">RT</option>
              </Select>
            </div>
          )}

          {slug === "disabilitas" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Kelompok *</label>
              <Select
                value={kelompok}
                onChange={(e) =>
                  setKelompok(e.target.value as "FISIK" | "MENTAL")
                }
              >
                <option value="FISIK">Fisik</option>
                <option value="MENTAL">Mental</option>
              </Select>
            </div>
          )}

          {slug === "pendidikan" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Jenjang *</label>
                <Select
                  value={jenjang}
                  onChange={(e) =>
                    setJenjang(
                      e.target.value as "PRA" | "DASAR" | "MENENGAH" | "TINGGI"
                    )
                  }
                >
                  <option value="PRA">PRA</option>
                  <option value="DASAR">DASAR</option>
                  <option value="MENENGAH">MENENGAH</option>
                  <option value="TINGGI">TINGGI</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold">Urutan *</label>
                <Input
                  type="number"
                  min={1}
                  value={urutan}
                  onChange={(e) => setUrutan(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {slug === "pekerjaan" && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Mata Pencaharian Pokok *
              </label>
              <Select
                value={mpId}
                onChange={(e) => setMpId(e.target.value)}
                required
              >
                <option value="">Pilih Mata Pencaharian</option>
                {mpList.map((mp) => (
                  <option key={mp.id} value={mp.id}>
                    {mp.nama}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
      </FormModal>

      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState((prev) => ({ ...prev, open }))}
        title={
          confirmState.mode === "delete"
            ? `Hapus ${meta.title}?`
            : confirmState.mode === "deactivate"
              ? `Nonaktifkan ${meta.title}?`
              : `Aktifkan ${meta.title}?`
        }
        description={
          confirmState.mode === "delete"
            ? `Data "${confirmState.item?.nama ?? ""}" belum dipakai sehingga akan dihapus permanen.`
            : confirmState.mode === "deactivate"
              ? `Data "${confirmState.item?.nama ?? ""}" sedang dipakai oleh ${confirmState.item?.used_count ?? 0} catatan (aturan R7). Nonaktifkan?`
              : `Aktifkan kembali "${confirmState.item?.nama ?? ""}"?`
        }
        confirmLabel={
          confirmState.mode === "delete"
            ? "Ya, Hapus"
            : confirmState.mode === "deactivate"
              ? "Ya, Nonaktifkan"
              : "Ya, Aktifkan"
        }
        variant={confirmState.mode === "activate" ? "default" : "destructive"}
        onConfirm={handleConfirm}
      />
    </div>
  );
}

export function MasterReferensiView({ slug }: { slug: MasterReferensiSlug }) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat data master...
        </div>
      }
    >
      <MasterReferensiInner key={slug} slug={slug} />
    </React.Suspense>
  );
}
