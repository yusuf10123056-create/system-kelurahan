"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { printOfficialTableDocument } from "@/lib/print-official";
import {
  CheckCircle2,
  Download,
  History,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { useAuthMe, canUser } from "@/lib/api/auth-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import {
  useAjukanRencana,
  useCreateRencana,
  useDeleteRencana,
  useRencanaDecision,
  useRencanaList,
  useRencanaRiwayat,
  useUpdateRencana,
  useVerifikasiRencana,
  type RencanaDto,
} from "@/lib/api/rencana-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormModal } from "@/components/shared/FormModal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function formatRupiah(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

interface RencanaViewProps {
  mode: "KASI" | "SEKEL" | "LURAH";
  defaultJenis?: "PROGRAM_KERJA" | "RENCANA_GIAT";
}

function RencanaInner({
  mode,
  defaultJenis = "PROGRAM_KERJA",
}: RencanaViewProps) {
  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "rencana", "C");
  const canUpdate = canUser(activeUser, "rencana", "U");
  const canVerify = canUser(activeUser, "rencana", "V");
  const canApprove = canUser(activeUser, "rencana", "A");

  const [jenisTab, setJenisTab] = React.useState<
    "PROGRAM_KERJA" | "RENCANA_GIAT"
  >(defaultJenis);
  const [statusFilter, setStatusFilter] = React.useState<string>(
    mode === "LURAH" ? "DIVERIFIKASI" : "ALL"
  );
  const [historyTarget, setHistoryTarget] = React.useState<RencanaDto | null>(
    null
  );

  // Modal Tambah / Ubah Rencana
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<RencanaDto | null>(null);
  const [nama, setNama] = React.useState("");
  const [parentId, setParentId] = React.useState("");
  const [bidangInput, setBidangInput] = React.useState("Sekretariat");
  const [tahun, setTahun] = React.useState(String(new Date().getFullYear()));
  const [penanggungJawab, setPenanggungJawab] = React.useState("");
  const [anggaran, setAnggaran] = React.useState("0");
  const [lokasiRwId, setLokasiRwId] = React.useState("");
  const [lokasiRtId, setLokasiRtId] = React.useState("");
  const [lokasiTeks, setLokasiTeks] = React.useState("Kelurahan Lebakgede");
  const [formError, setFormError] = React.useState<string | null>(null);

  // Konfirmasi hapus
  const [deleteTarget, setDeleteTarget] = React.useState<RencanaDto | null>(
    null
  );

  // Modal aksi workflow (Verifikasi / Kembalikan / Setujui / Revisi / Tolak)
  const [actionModal, setActionModal] = React.useState<{
    open: boolean;
    item?: RencanaDto;
    aksi: "verifikasi" | "kembalikan" | "setujui" | "revisi" | "tolak";
    label: string;
    confirmLabel: string;
    requireNote: boolean;
  }>({
    open: false,
    aksi: "setujui",
    label: "",
    confirmLabel: "Konfirmasi",
    requireNote: false,
  });
  const [actionNote, setActionNote] = React.useState("");
  const [actionError, setActionError] = React.useState<string | null>(null);

  const { qParam, rwParam, rtParam, pageParam, handlePageChange } =
    useUrlPagination();

  const activeJenis = mode === "LURAH" ? jenisTab : defaultJenis;

  const { data: rows = [] } = useRencanaList({
    jenis: activeJenis,
    status: statusFilter,
    rw_id: rwParam || undefined,
    rt_id: rtParam || undefined,
    q: qParam || undefined,
    mine: mode === "KASI",
    all: true,
  });

  const { data: approvedPrograms = [] } = useRencanaList({
    jenis: "PROGRAM_KERJA",
    status: "DISETUJUI",
    all: true,
  });

  const { data: activeRwList = [] } = useRwList({ all: false, aktif: true });
  const { data: activeRtList = [] } = useRtList({
    rw_id: lokasiRwId || undefined,
    all: false,
    aktif: true,
  });

  const sortedActiveRw = React.useMemo(
    () =>
      [...activeRwList].sort((a, b) =>
        a.no.localeCompare(b.no, undefined, { numeric: true })
      ),
    [activeRwList]
  );

  const sortedActiveRt = React.useMemo(
    () =>
      lokasiRwId
        ? [...activeRtList]
            .filter((rt) => rt.rw_id === lokasiRwId)
            .sort((a, b) => a.no.localeCompare(b.no, undefined, { numeric: true }))
        : [],
    [activeRtList, lokasiRwId]
  );

  const { data: selectedHistory = [] } = useRencanaRiwayat(
    historyTarget?.id ?? null
  );

  const createMutation = useCreateRencana();
  const updateMutation = useUpdateRencana();
  const deleteMutation = useDeleteRencana();
  const ajukanMutation = useAjukanRencana();
  const verifyMutation = useVerifikasiRencana();
  const decisionMutation = useRencanaDecision();

  const openCreateModal = React.useCallback(() => {
    setEditing(null);
    setNama("");
    setParentId("");
    setBidangInput(
      mode === "SEKEL"
        ? "Sekretariat"
        : activeUser?.role.kode === "KASI_EKBANG"
          ? "Ekonomi & Pembangunan"
          : activeUser?.role.kode === "KASI_KESOS"
            ? "Kesejahteraan Sosial"
            : activeUser?.role.kode === "KASI_PEM"
              ? "Pemerintahan"
              : activeUser?.role.nama_ui ?? "Pemerintahan"
    );
    setTahun(String(new Date().getFullYear()));
    setPenanggungJawab(
      activeUser?.nama_lengkap ??
        (mode === "SEKEL" ? "Sekretaris Kelurahan" : "Kasi Pemerintahan")
    );
    setAnggaran("0");
    setLokasiRwId("");
    setLokasiRtId("");
    setLokasiTeks("Kelurahan Lebakgede");
    setFormError(null);
    setFormOpen(true);
  }, [activeUser?.nama_lengkap, activeUser?.role.nama_ui, mode]);

  const openEditModal = React.useCallback((item: RencanaDto) => {
    setEditing(item);
    setNama(item.nama);
    setParentId(item.parent_id ?? "");
    setBidangInput(item.bidang);
    setTahun(String(item.tahun));
    setPenanggungJawab(item.penanggung_jawab);
    setAnggaran(String(item.anggaran));
    setLokasiRwId(item.lokasi_rw_id ?? "");
    setLokasiRtId(item.lokasi_rt_id ?? "");
    setLokasiTeks(item.lokasi_teks || "Kelurahan Lebakgede");
    setFormError(null);
    setFormOpen(true);
  }, []);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedTahun = Number(tahun);
    const parsedAnggaran = Number(anggaran);
    if (!nama.trim() || !penanggungJawab.trim() || !bidangInput.trim()) {
      setFormError("Nama, bidang, dan penanggung jawab wajib diisi.");
      return;
    }
    if (!Number.isInteger(parsedTahun) || parsedTahun < 2000 || parsedTahun > 2100) {
      setFormError("Tahun harus antara 2000 sampai 2100.");
      return;
    }
    if (!Number.isFinite(parsedAnggaran) || parsedAnggaran < 0) {
      setFormError("Anggaran tidak boleh bernilai negatif.");
      return;
    }

    const res = editing
      ? await updateMutation.mutateAsync({
          id: editing.id,
          parent_id:
            activeJenis === "RENCANA_GIAT" ? parentId || null : null,
          tahun: parsedTahun,
          nama: nama.trim(),
          penanggung_jawab: penanggungJawab.trim(),
          anggaran: parsedAnggaran,
          lokasi_rw_id: lokasiRwId || null,
          lokasi_rt_id: lokasiRwId && lokasiRtId ? lokasiRtId : null,
          lokasi_teks: lokasiTeks.trim() || "Kelurahan Lebakgede",
        })
      : await createMutation.mutateAsync({
          jenis: activeJenis,
          parent_id:
            activeJenis === "RENCANA_GIAT" ? parentId || null : null,
          tahun: parsedTahun,
          nama: nama.trim(),
          penanggung_jawab: penanggungJawab.trim(),
          anggaran: parsedAnggaran,
          lokasi_rw_id: lokasiRwId || null,
          lokasi_rt_id: lokasiRwId && lokasiRtId ? lokasiRtId : null,
          lokasi_teks: lokasiTeks.trim() || "Kelurahan Lebakgede",
        });

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    setFormOpen(false);
    await alertSuccess(
      editing
        ? `Rencana "${nama.trim()}" berhasil diperbarui.`
        : `Rencana "${nama.trim()}" berhasil ditambahkan sebagai DRAF.`
    );
  };

  const handleAjukan = React.useCallback(
    async (item: RencanaDto) => {
      const res = await ajukanMutation.mutateAsync(item.id);
      if (!res.ok) {
        await alertError(res.errors);
        return;
      }
      await alertSuccess(`Rencana "${item.nama}" berhasil diajukan.`);
    },
    [ajukanMutation]
  );

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(`Rencana "${deleteTarget.nama}" berhasil dihapus.`);
    setDeleteTarget(null);
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal.item) return;
    if (actionModal.requireNote && !actionNote.trim()) {
      setActionError("Catatan wajib diisi untuk keputusan ini.");
      return;
    }

    setActionError(null);
    const res =
      actionModal.aksi === "verifikasi" || actionModal.aksi === "kembalikan"
        ? await verifyMutation.mutateAsync({
            id: actionModal.item.id,
            aksi: actionModal.aksi,
            catatan: actionNote.trim() || undefined,
          })
        : await decisionMutation.mutateAsync({
            id: actionModal.item.id,
            aksi: actionModal.aksi,
            catatan: actionNote.trim() || undefined,
          });

    if (!res.ok) {
      setActionError(res.errors);
      await alertError(res.errors);
      return;
    }

    setActionModal((prev) => ({ ...prev, open: false }));
    setActionNote("");
    await alertSuccess(
      `Keputusan untuk "${actionModal.item.nama}" berhasil disimpan.`
    );
  };

  const columns = React.useMemo<ColumnDef<RencanaDto, unknown>[]>(
    () => [
      {
        accessorKey: "bidang",
        header: "BIDANG",
        cell: ({ row }) => (
          <div className="min-w-[120px] max-w-[160px] whitespace-normal text-xs font-medium leading-snug text-slate-700">
            {row.original.bidang}
          </div>
        ),
      },
      {
        accessorKey: "nama",
        header: "NAMA",
        cell: ({ row }) => (
          <div className="min-w-[200px] max-w-[260px] whitespace-normal font-semibold leading-snug text-foreground">
            {row.original.nama}
          </div>
        ),
      },
      {
        accessorKey: "penanggung_jawab",
        header: "PENANGGUNG JAWAB",
        cell: ({ row }) => (
          <div className="min-w-[140px] max-w-[180px] whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.penanggung_jawab}
          </div>
        ),
      },
      {
        accessorKey: "anggaran",
        header: "ANGGARAN",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-medium tabular-nums whitespace-nowrap">
            {formatRupiah(row.original.anggaran)}
          </span>
        ),
      },
      {
        id: "lokasi",
        header: "LOKASI",
        cell: ({ row }) => {
          const rwNo = row.original.lokasi_rw_no
            ? `RW ${row.original.lokasi_rw_no}`
            : undefined;
          const rtNo = row.original.lokasi_rt_no
            ? `RT ${row.original.lokasi_rt_no}`
            : undefined;
          return (
            <div className="min-w-[170px] max-w-[230px] whitespace-normal text-xs leading-snug text-slate-600">
              {rwNo && (
                <span className="font-medium text-foreground">
                  {rwNo}
                  {rtNo ? ` / ${rtNo}` : ""} —{" "}
                </span>
              )}
              <span>{row.original.lokasi_teks}</span>
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: "STATUS",
        cell: ({ row }) => <StatusBadge label={row.original.status} />,
      },
      {
        id: "keputusan",
        header: "KEPUTUSAN",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const isOwner = Boolean(
            activeUser &&
              (item.dibuat_oleh === activeUser.id ||
                item.bidang_role_kode === activeUser.role.kode)
          );
          const canSubmitDraft =
            mode !== "LURAH" &&
            canUpdate &&
            isOwner &&
            (item.status === "DRAF" || item.status === "REVISI");
          const canSekelVerify =
            mode === "SEKEL" && canVerify && item.status === "DIAJUKAN";
          const canLurahDecide =
            mode === "LURAH" && canApprove && item.status === "DIVERIFIKASI";

          return (
            <div className="inline-flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
              {canSubmitDraft && (
                <Button
                  type="button"
                  size="sm"
                  disabled={ajukanMutation.isPending}
                  className="h-7 shrink-0 px-2.5 text-xs font-medium"
                  onClick={() => handleAjukan(item)}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Ajukan</span>
                </Button>
              )}

              {canSekelVerify && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 shrink-0 bg-emerald-600 px-2.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-700"
                    onClick={() => {
                      setActionError(null);
                      setActionNote("");
                      setActionModal({
                        open: true,
                        item,
                        aksi: "verifikasi",
                        label: "Verifikasi & Teruskan ke Lurah",
                        confirmLabel: "Verifikasi & Teruskan ke Lurah",
                        requireNote: false,
                      });
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Verifikasi</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 border-amber-200 bg-amber-50/70 px-2.5 text-xs font-medium text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                    onClick={() => {
                      setActionError(null);
                      setActionNote("");
                      setActionModal({
                        open: true,
                        item,
                        aksi: "kembalikan",
                        label: "Kembalikan untuk Revisi",
                        confirmLabel: "Kembalikan untuk Revisi",
                        requireNote: true,
                      });
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Kembalikan</span>
                  </Button>
                </>
              )}

              {canLurahDecide && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 shrink-0 bg-emerald-600 px-2.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-700"
                    onClick={() => {
                      setActionError(null);
                      setActionNote("");
                      setActionModal({
                        open: true,
                        item,
                        aksi: "setujui",
                        label: "Setujui Rencana",
                        confirmLabel: "Konfirmasi",
                        requireNote: false,
                      });
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Setujui</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 border-amber-200 bg-amber-50/70 px-2.5 text-xs font-medium text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                    onClick={() => {
                      setActionError(null);
                      setActionNote("");
                      setActionModal({
                        open: true,
                        item,
                        aksi: "revisi",
                        label: "Minta Revisi",
                        confirmLabel: "Konfirmasi",
                        requireNote: true,
                      });
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Revisi</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                    onClick={() => {
                      setActionError(null);
                      setActionNote("");
                      setActionModal({
                        open: true,
                        item,
                        aksi: "tolak",
                        label: "Tolak Rencana",
                        confirmLabel: "Konfirmasi",
                        requireNote: true,
                      });
                    }}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Tolak</span>
                  </Button>
                </>
              )}

              {!canSubmitDraft && !canSekelVerify && !canLurahDecide && (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </div>
          );
        },
      },
      {
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const isOwner = Boolean(
            activeUser &&
              (item.dibuat_oleh === activeUser.id ||
                item.bidang_role_kode === activeUser.role.kode)
          );
          const canModifyOwn =
            mode !== "LURAH" &&
            canUpdate &&
            isOwner &&
            (item.status === "DRAF" || item.status === "REVISI");

          return (
            <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHistoryTarget(item)}
                className="h-7 shrink-0 gap-1.5 px-2.5 text-xs font-medium text-slate-700 hover:bg-surface-muted"
                title="Riwayat status"
              >
                <History className="h-3.5 w-3.5 text-slate-500" />
                <span>Riwayat</span>
              </Button>
              {canModifyOwn && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(item)}
                    className="h-7 shrink-0 gap-1 border-blue-200 bg-blue-50/60 px-2.5 text-xs font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-100"
                    title="Ubah"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Ubah</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(item)}
                    className="h-7 shrink-0 gap-1 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                    title="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </Button>
                </>
              )}
            </div>
          );
        },
      },
    ],
    [
      activeUser,
      mode,
      canUpdate,
      canVerify,
      canApprove,
      ajukanMutation.isPending,
      handleAjukan,
      openEditModal,
    ]
  );

  const titleLabel =
    mode === "LURAH"
      ? "Persetujuan Program Kerja & Rencana Giat"
      : activeJenis === "PROGRAM_KERJA"
        ? "Rencana Program Kerja"
        : "Rencana Giat";

  const isActionPending =
    verifyMutation.isPending || decisionMutation.isPending;

  return (
    <div className="space-y-5">
      <div className="print-hidden">
        <PageHeader
          eyebrow="PERENCANAAN KELURAHAN"
          eyebrowIcon="ClipboardList"
          title={titleLabel}
          subtitle="Alur: Draf → Diajukan → Verifikasi Sekretaris → Persetujuan Lurah."
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  printOfficialTableDocument({
                    title: titleLabel,
                    subtitle: `Daftar ${titleLabel} — Filter aktif`,
                    columns: [
                      { key: "bidang", label: "Bidang" },
                      { key: "nama", label: "Nama" },
                      { key: "penanggung_jawab", label: "Penanggung Jawab" },
                      { key: "anggaran", label: "Anggaran", type: "currency" },
                      { key: "lokasi", label: "Lokasi" },
                      { key: "status", label: "Status", align: "center" },
                    ],
                    rows: rows.map((r) => ({
                      bidang: r.bidang,
                      nama: r.nama,
                      penanggung_jawab: r.penanggung_jawab,
                      anggaran: r.anggaran,
                      lokasi: r.lokasi_teks || "-",
                      status: r.status,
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
                onClick={() => {
                  const lines = [
                    "BIDANG,NAMA,PENANGGUNG JAWAB,ANGGARAN,LOKASI,STATUS",
                    ...rows.map((r) =>
                      [
                        `"${r.bidang}"`,
                        `"${r.nama}"`,
                        `"${r.penanggung_jawab}"`,
                        r.anggaran,
                        `"${r.lokasi_teks}"`,
                        r.status,
                      ].join(",")
                    ),
                  ];
                  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
                    type: "text/csv;charset=utf-8;",
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `rencana-${activeJenis.toLowerCase()}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                disabled={rows.length === 0}
              >
                <Download className="h-4 w-4" />
                <span>Export Excel/CSV</span>
              </Button>
              {mode !== "LURAH" && canCreate && (
                <Button type="button" onClick={openCreateModal}>
                  <Plus className="h-4 w-4" />
                  <span>
                    {activeJenis === "PROGRAM_KERJA"
                      ? "Tambah Program"
                      : "Tambah Giat"}
                  </span>
                </Button>
              )}
            </>
          }
        />
      </div>

      {mode === "LURAH" && (
        <div className="print-hidden inline-flex rounded-xl border border-border bg-surface p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setJenisTab("PROGRAM_KERJA")}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold cursor-pointer ${
              jenisTab === "PROGRAM_KERJA"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Program Kerja
          </button>
          <button
            type="button"
            onClick={() => setJenisTab("RENCANA_GIAT")}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold cursor-pointer ${
              jenisTab === "RENCANA_GIAT"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Rencana Giat
          </button>
        </div>
      )}

      <div className="print-hidden">
        <FilterBar
          searchPlaceholder="Cari nama, bidang, atau penanggung jawab..."
          showRwFilter
          showRtFilter
          extraSlot={
            <div className="w-full md:w-44">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">Semua Status</option>
                <option value="DRAF">Draf</option>
                <option value="DIAJUKAN">Diajukan</option>
                <option value="DIVERIFIKASI">Diverifikasi</option>
                <option value="REVISI">Revisi</option>
                <option value="DISETUJUI">Disetujui</option>
                <option value="DITOLAK">Ditolak</option>
              </Select>
            </div>
          }
        />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        unitLabel="rencana"
        stickyFirstColumn={false}
        page={pageParam}
        onPageChange={handlePageChange}
        emptyTitle="Belum ada data rencana"
        emptyDescription="Belum ada rencana pada filter status ini."
      />

      {/* Modal Tambah / Ubah Program Kerja & Rencana Giat */}
      <FormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={
          editing
            ? `Ubah ${activeJenis === "PROGRAM_KERJA" ? "Program Kerja" : "Rencana Giat"}`
            : `Tambah ${activeJenis === "PROGRAM_KERJA" ? "Program Kerja" : "Rencana Giat"}`
        }
        submitLabel={
          createMutation.isPending || updateMutation.isPending
            ? "Menyimpan..."
            : "Simpan"
        }
        submitDisabled={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleFormSubmit}
      >
        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">
              {activeJenis === "PROGRAM_KERJA"
                ? "Nama Program Kerja *"
                : "Nama Kegiatan *"}
            </label>
            <Input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder={
                activeJenis === "PROGRAM_KERJA"
                  ? "Contoh: Penataan Arsip Sekretariat 2026"
                  : "Contoh: Rapat Koordinasi RW/RT Semester 1"
              }
              required
            />
          </div>

          {activeJenis === "RENCANA_GIAT" && (
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold">
                Terkait Program Kerja (Disetujui, Opsional)
              </label>
              <Select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
              >
                <option value="">Mandiri / Tidak terkait</option>
                {approvedPrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} ({p.bidang})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Bidang *</label>
            <Input
              value={bidangInput}
              onChange={(e) => setBidangInput(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Tahun *</label>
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
              Penanggung Jawab *
            </label>
            <Input
              value={penanggungJawab}
              onChange={(e) => setPenanggungJawab(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Anggaran (Rp) *
            </label>
            <Input
              type="number"
              min={0}
              value={anggaran}
              onChange={(e) => setAnggaran(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Lokasi RW (Opsional)
            </label>
            <Select
              value={lokasiRwId}
              onChange={(e) => {
                setLokasiRwId(e.target.value);
                setLokasiRtId("");
              }}
            >
              <option value="">Semua / Kelurahan</option>
              {sortedActiveRw.map((rw) => (
                <option key={rw.id} value={rw.id}>
                  RW {rw.no}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Lokasi RT (Opsional)
            </label>
            <Select
              value={lokasiRtId}
              onChange={(e) => setLokasiRtId(e.target.value)}
              disabled={!lokasiRwId}
            >
              <option value="">Semua RT</option>
              {sortedActiveRt.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  RT {rt.no}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">
              Keterangan Lokasi
            </label>
            <Input
              value={lokasiTeks}
              onChange={(e) => setLokasiTeks(e.target.value)}
              placeholder="Kelurahan Lebakgede"
            />
          </div>
        </div>
      </FormModal>

      {/* Modal Catatan Verifikasi / Keputusan */}
      <Dialog
        open={actionModal.open}
        onOpenChange={(open) => setActionModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{actionModal.label}</DialogTitle>
            <DialogDescription>{actionModal.item?.nama}</DialogDescription>
          </DialogHeader>
          {actionError && (
            <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
              {actionError}
            </div>
          )}
          <form onSubmit={handleActionSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">
                Catatan {actionModal.requireNote ? "*" : "(Opsional)"}
              </label>
              <Input
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder="Tulis catatan verifikasi/keputusan..."
                required={actionModal.requireNote}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setActionModal((prev) => ({ ...prev, open: false }))
                }
              >
                Batal
              </Button>
              <Button type="submit" disabled={isActionPending}>
                {isActionPending ? "Menyimpan..." : actionModal.confirmLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Riwayat */}
      <Dialog
        open={Boolean(historyTarget)}
        onOpenChange={(open) => {
          if (!open) setHistoryTarget(null);
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Riwayat Status Rencana</DialogTitle>
            <DialogDescription>{historyTarget?.nama}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5">
            {selectedHistory.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Belum ada riwayat perubahan status.
              </p>
            ) : (
              selectedHistory.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-border bg-surface-muted/40 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      {h.dari_status} → {h.ke_status}
                    </span>
                    <span className="text-muted-foreground">{h.oleh}</span>
                  </div>
                  {h.catatan && (
                    <div className="mt-1 text-slate-700">
                      Catatan: {h.catatan}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Rencana?"
        description={`Rencana "${deleteTarget?.nama ?? ""}" akan dihapus secara permanen.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

export function RencanaView(props: RencanaViewProps) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat data rencana...
        </div>
      }
    >
      <RencanaInner {...props} />
    </React.Suspense>
  );
}
