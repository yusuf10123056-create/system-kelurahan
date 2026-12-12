"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, Plus, Search, Send, Trash2, X, XCircle } from "lucide-react";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateSuratKeluar,
  useDeleteSuratKeluar,
  useMarkSuratKeluarSent,
  useSuratKeluarDecision,
  useSuratKeluarList,
  type SuratKeluarDto,
} from "@/lib/api/surat-keluar-api";
import { formatTanggalId } from "@/lib/data/kependudukanHelpers";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormModal } from "@/components/shared/FormModal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

type PembuatSeksi = "SEKEL" | "KASI_PEM" | "KASI_EKBANG" | "KASI_KESOS";
type SifatSurat = "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";

export function SuratKeluarView({ mode }: { mode: "SEKEL" | "LURAH" }) {
  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "surat_keluar", "C");
  const canUpdate = canUser(activeUser, "surat_keluar", "U");
  const canDelete = canUser(activeUser, "surat_keluar", "D");
  const canApprove = canUser(activeUser, "surat_keluar", "A");

  const [q, setQ] = React.useState("");
  const { data: list = [] } = useSuratKeluarList({
    q: q.trim() || undefined,
    status: mode === "LURAH" ? "MENUNGGU_PERSETUJUAN" : undefined,
  });

  const createMutation = useCreateSuratKeluar();
  const markSentMutation = useMarkSuratKeluarSent();
  const deleteMutation = useDeleteSuratKeluar();
  const decisionMutation = useSuratKeluarDecision();

  // Modal Buat Surat Keluar (SEKEL)
  const [formOpen, setFormOpen] = React.useState(false);
  const [nomorSurat, setNomorSurat] = React.useState("");
  const [pembuatSeksi, setPembuatSeksi] =
    React.useState<PembuatSeksi>("SEKEL");
  const [tujuanInstansi, setTujuanInstansi] = React.useState("");
  const [perihal, setPerihal] = React.useState("");
  const [sifat, setSifat] = React.useState<SifatSurat>("BIASA");
  const [formError, setFormError] = React.useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] =
    React.useState<SuratKeluarDto | null>(null);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!nomorSurat.trim() || !tujuanInstansi.trim() || !perihal.trim()) {
      setFormError("Nomor surat, tujuan instansi, dan perihal wajib diisi.");
      return;
    }

    const res = await createMutation.mutateAsync({
      nomor_surat: nomorSurat.trim(),
      pembuat_seksi: pembuatSeksi,
      tujuan_instansi: tujuanInstansi.trim(),
      perihal: perihal.trim(),
      sifat,
    });

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    setFormOpen(false);
    await alertSuccess(
      `Surat keluar ${res.data.no_agenda} berhasil dibuat dan dikirim ke Lurah untuk persetujuan.`
    );
  };

  const handleMarkSent = React.useCallback(
    async (item: SuratKeluarDto) => {
      const res = await markSentMutation.mutateAsync(item.id);
      if (!res.ok) {
        await alertError(res.errors);
        return;
      }
      await alertSuccess(
        `Surat keluar ${item.no_agenda} ditandai sudah terkirim.`
      );
    },
    [markSentMutation]
  );

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(`Surat keluar ${deleteTarget.no_agenda} berhasil dihapus.`);
    setDeleteTarget(null);
  };

  const handleDecision = React.useCallback(
    async (item: SuratKeluarDto, aksi: "setujui" | "tolak") => {
      const res = await decisionMutation.mutateAsync({ id: item.id, aksi });
      if (!res.ok) {
        await alertError(res.errors);
        return;
      }
      await alertSuccess(
        `Surat keluar ${item.no_agenda} ${aksi === "setujui" ? "disetujui" : "ditolak"}.`
      );
    },
    [decisionMutation]
  );

  const columns = React.useMemo<ColumnDef<SuratKeluarDto, unknown>[]>(
    () => [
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
        accessorKey: "no_agenda",
        header: "NO. AGENDA",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-primary">
            {row.original.no_agenda}
          </span>
        ),
      },
      {
        accessorKey: "nomor_surat",
        header: "NOMOR SURAT",
        cell: ({ row }) => (
          <span className="font-mono text-xs whitespace-nowrap">
            {row.original.nomor_surat}
          </span>
        ),
      },
      {
        accessorKey: "tujuan_instansi",
        header: "TUJUAN",
        cell: ({ row }) => (
          <div className="min-w-[140px] max-w-[190px] whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.tujuan_instansi}
          </div>
        ),
      },
      {
        accessorKey: "perihal",
        header: "PERIHAL",
        cell: ({ row }) => (
          <div className="min-w-[200px] max-w-[260px] whitespace-normal font-medium leading-snug text-foreground">
            {row.original.perihal}
          </div>
        ),
      },
      {
        accessorKey: "tanggal",
        header: "TANGGAL",
        cell: ({ row }) => formatTanggalId(row.original.tanggal),
      },
      {
        accessorKey: "sifat",
        header: "SIFAT",
        cell: ({ row }) => <StatusBadge label={row.original.sifat} />,
      },
      {
        accessorKey: "status",
        header: "STATUS",
        cell: ({ row }) => <StatusBadge label={row.original.status} />,
      },
      {
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => {
          const canLurahDecide =
            mode === "LURAH" &&
            canApprove &&
            row.original.status === "MENUNGGU_PERSETUJUAN";
          const canMarkSent =
            mode === "SEKEL" &&
            canUpdate &&
            row.original.status === "DISETUJUI";
          const canRemove = mode === "SEKEL" && canDelete;

          return (
            <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
              {canLurahDecide && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 shrink-0 bg-emerald-600 px-2.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-700"
                    disabled={decisionMutation.isPending}
                    onClick={() => handleDecision(row.original, "setujui")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Setujui</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                    disabled={decisionMutation.isPending}
                    onClick={() => handleDecision(row.original, "tolak")}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Tolak</span>
                  </Button>
                </>
              )}

              {canMarkSent && (
                <Button
                  type="button"
                  size="sm"
                  className="h-7 shrink-0 bg-emerald-600 px-2.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-700"
                  disabled={markSentMutation.isPending}
                  onClick={() => handleMarkSent(row.original)}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Tandai Terkirim</span>
                </Button>
              )}

              {canRemove && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setDeleteTarget(row.original)}
                  className="h-7 shrink-0 gap-1 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                  title="Hapus surat keluar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </Button>
              )}

              {!canLurahDecide && !canMarkSent && !canRemove && (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </div>
          );
        },
      },
    ],
    [
      mode,
      canApprove,
      canUpdate,
      canDelete,
      decisionMutation.isPending,
      markSentMutation.isPending,
      handleDecision,
      handleMarkSent,
    ]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PERSURATAN KELURAHAN"
        eyebrowIcon="Send"
        title={
          mode === "LURAH"
            ? "Persetujuan Surat Keluar"
            : "Administrasi Surat Keluar"
        }
        subtitle="Pengajuan surat keluar oleh Sekretaris dan pengesahan oleh Lurah."
        actions={
          mode === "SEKEL" && canCreate ? (
            <Button
              type="button"
              onClick={() => {
                setNomorSurat("");
                setPembuatSeksi("SEKEL");
                setTujuanInstansi("");
                setPerihal("");
                setSifat("BIASA");
                setFormError(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Buat Surat Keluar</span>
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari no. agenda, nomor surat, tujuan, atau perihal..."
              className="pl-10 pr-9"
              aria-label="Cari surat keluar"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-surface-muted hover:text-foreground cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={list}
        unitLabel="surat"
        emptyTitle="Belum ada surat keluar"
        emptyDescription={
          mode === "LURAH"
            ? "Tidak ada surat keluar yang menunggu persetujuan."
            : "Belum ada surat keluar."
        }
      />

      {/* Modal Buat Surat Keluar (SEKEL) */}
      <FormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Buat Surat Keluar"
        description="No. agenda (SK-XXXX) dibuat otomatis dengan status MENUNGGU_PERSETUJUAN."
        submitLabel={createMutation.isPending ? "Menyimpan..." : "Simpan"}
        onSubmit={handleCreateSubmit}
      >
        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Nomor Surat *</label>
            <Input
              value={nomorSurat}
              onChange={(e) => setNomorSurat(e.target.value)}
              placeholder="470/021/Kel.Lbg/2026"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Pembuat Seksi *
            </label>
            <Select
              value={pembuatSeksi}
              onChange={(e) => setPembuatSeksi(e.target.value as PembuatSeksi)}
            >
              <option value="SEKEL">Sekretariat (SEKEL)</option>
              <option value="KASI_PEM">Kasi Pemerintahan</option>
              <option value="KASI_EKBANG">Kasi Ekbang</option>
              <option value="KASI_KESOS">Kasi Kesos</option>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">
              Tujuan Instansi *
            </label>
            <Input
              value={tujuanInstansi}
              onChange={(e) => setTujuanInstansi(e.target.value)}
              placeholder="Kecamatan Coblong / Dinas Terkait"
              required
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">Perihal *</label>
            <Input
              value={perihal}
              onChange={(e) => setPerihal(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">Sifat</label>
            <Select
              value={sifat}
              onChange={(e) => setSifat(e.target.value as SifatSurat)}
            >
              <option value="BIASA">BIASA</option>
              <option value="PENTING">PENTING</option>
              <option value="SEGERA">SEGERA</option>
              <option value="RAHASIA">RAHASIA</option>
            </Select>
          </div>
        </div>
      </FormModal>

      {/* Dialog Konfirmasi Hapus */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Surat Keluar?"
        description={`Surat keluar ${deleteTarget?.no_agenda ?? ""} (${deleteTarget?.perihal ?? ""}) akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
