"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Search, Send, Trash2, X } from "lucide-react";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateDisposisi,
  useCreateSuratMasuk,
  useDeleteSuratMasuk,
  useSuratMasukList,
  type SuratMasukDto,
} from "@/lib/api/surat-masuk-api";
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

type SeksiRole = "KASI_PEM" | "KASI_EKBANG" | "KASI_KESOS";
type SifatSurat = "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";

function getTodayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

export function SuratMasukView({ mode }: { mode: "SEKEL" | "LURAH" }) {
  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "surat_masuk", "C");
  const canDelete = canUser(activeUser, "surat_masuk", "D");
  const canApprove = canUser(activeUser, "surat_masuk", "A");

  const [q, setQ] = React.useState("");
  const { data: list = [] } = useSuratMasukList({ q: q.trim() || undefined });
  const createMutation = useCreateSuratMasuk();
  const deleteMutation = useDeleteSuratMasuk();
  const createDisposisiMutation = useCreateDisposisi();

  // Modal Catat Surat Masuk (SEKEL)
  const [formOpen, setFormOpen] = React.useState(false);
  const [nomorSurat, setNomorSurat] = React.useState("");
  const [tglSurat, setTglSurat] = React.useState(getTodayIso);
  const [asalInstansi, setAsalInstansi] = React.useState("");
  const [perihal, setPerihal] = React.useState("");
  const [sifat, setSifat] = React.useState<SifatSurat>("BIASA");
  const [formError, setFormError] = React.useState<string | null>(null);

  // Hapus (SEKEL)
  const [deleteTarget, setDeleteTarget] =
    React.useState<SuratMasukDto | null>(null);

  // Modal Disposisi (Lurah)
  const [dispTarget, setDispTarget] = React.useState<SuratMasukDto | null>(null);
  const [kepadaSeksi, setKepadaSeksi] = React.useState<SeksiRole[]>([
    "KASI_PEM",
  ]);
  const [instruksi, setInstruksi] = React.useState("");
  const [batasWaktu, setBatasWaktu] = React.useState("");

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!nomorSurat.trim() || !tglSurat || !asalInstansi.trim() || !perihal.trim()) {
      setFormError("Semua field wajib diisi.");
      return;
    }

    const res = await createMutation.mutateAsync({
      nomor_surat: nomorSurat.trim(),
      tgl_surat: tglSurat,
      asal_instansi: asalInstansi.trim(),
      perihal: perihal.trim(),
      sifat,
    });

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    setFormOpen(false);
    await alertSuccess(
      `Surat masuk ${res.data.no_agenda} berhasil dicatat dan diteruskan ke Lurah.`
    );
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteMutation.mutateAsync(deleteTarget.id);
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(`Surat masuk ${deleteTarget.no_agenda} berhasil dihapus.`);
    setDeleteTarget(null);
  };

  const handleDisposisi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispTarget || kepadaSeksi.length === 0 || !instruksi.trim()) return;

    const res = await createDisposisiMutation.mutateAsync({
      suratId: dispTarget.id,
      kepada_seksi: kepadaSeksi,
      instruksi: instruksi.trim(),
      batas_waktu: batasWaktu || undefined,
    });

    if (!res.ok) {
      await alertError(res.errors);
      return;
    }

    setDispTarget(null);
    setInstruksi("");
    setBatasWaktu("");
    await alertSuccess(`Disposisi surat ${dispTarget.no_agenda} berhasil dikirim.`);
  };

  const toggleSeksi = (role: SeksiRole) => {
    setKepadaSeksi((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const columns = React.useMemo<ColumnDef<SuratMasukDto, unknown>[]>(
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
        accessorKey: "asal_instansi",
        header: "INSTANSI ASAL",
        cell: ({ row }) => (
          <div className="min-w-[140px] max-w-[190px] whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.asal_instansi}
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
        accessorKey: "tgl_surat",
        header: "TGL SURAT",
        cell: ({ row }) => formatTanggalId(row.original.tgl_surat),
      },
      {
        accessorKey: "sifat",
        header: "SIFAT",
        cell: ({ row }) => <StatusBadge label={row.original.sifat} />,
      },
      {
        accessorKey: "status_disposisi",
        header: "STATUS DISPOSISI",
        cell: ({ row }) => {
          const dispCount = row.original.disposisi_count;
          return (
            <div className="flex items-center gap-1.5">
              <StatusBadge label={row.original.status_disposisi} />
              {dispCount > 0 && (
                <span className="text-[11px] text-muted-foreground">
                  ({dispCount} seksi)
                </span>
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
          const canDisposisi =
            mode === "LURAH" &&
            canApprove &&
            row.original.status_disposisi === "MENUNGGU_DISPOSISI";
          const canRemove = mode === "SEKEL" && canDelete;

          return (
            <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
              {canDisposisi ? (
                <Button
                  type="button"
                  size="sm"
                  className="h-7 shrink-0 px-2.5 text-xs font-medium"
                  onClick={() => {
                    setDispTarget(row.original);
                    setKepadaSeksi(["KASI_PEM"]);
                    setInstruksi("");
                    setBatasWaktu("");
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Disposisi</span>
                </Button>
              ) : canRemove ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setDeleteTarget(row.original)}
                  className="h-7 shrink-0 gap-1 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                  title="Hapus surat masuk"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </div>
          );
        },
      },
    ],
    [mode, canApprove, canDelete]
  );

  const todayIso = getTodayIso();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PERSURATAN KELURAHAN"
        eyebrowIcon="Inbox"
        title={
          mode === "LURAH"
            ? "Disposisi Surat Masuk"
            : "Administrasi Surat Masuk"
        }
        subtitle="Pencatatan surat masuk dan alur disposisi Lurah ke Kasi terkait."
        actions={
          mode === "SEKEL" && canCreate ? (
            <Button
              type="button"
              onClick={() => {
                setNomorSurat("");
                setTglSurat(getTodayIso());
                setAsalInstansi("");
                setPerihal("");
                setSifat("BIASA");
                setFormError(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Catat Surat Masuk</span>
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
              placeholder="Cari no. agenda, nomor surat, instansi asal, atau perihal..."
              className="pl-10 pr-9"
              aria-label="Cari surat masuk"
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
        emptyTitle="Belum ada surat masuk"
        emptyDescription="Surat masuk yang dicatat Sekretaris akan muncul di sini."
      />

      {/* Modal Catat Surat Masuk (SEKEL) */}
      <FormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Catat Surat Masuk"
        description="No. agenda (SM-XXXX) akan dibuat otomatis oleh sistem."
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
              placeholder="005/125/Kec.Cbl/2026"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Tanggal Surat *
            </label>
            <Input
              type="date"
              max={todayIso}
              value={tglSurat}
              onChange={(e) => setTglSurat(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">
              Instansi Asal *
            </label>
            <Input
              value={asalInstansi}
              onChange={(e) => setAsalInstansi(e.target.value)}
              placeholder="Kecamatan Coblong"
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
            <label className="block text-xs font-semibold">Sifat Surat</label>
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

      {/* Modal Disposisi (LURAH) */}
      <FormModal
        open={Boolean(dispTarget)}
        onOpenChange={(open) => {
          if (!open) setDispTarget(null);
        }}
        title="Disposisi Surat Masuk"
        description={
          dispTarget ? `${dispTarget.no_agenda} — ${dispTarget.perihal}` : ""
        }
        onSubmit={handleDisposisi}
        submitLabel={
          createDisposisiMutation.isPending ? "Mengirim..." : "Kirim Disposisi"
        }
      >
        <div className="space-y-2">
          <label className="block text-xs font-semibold">
            Kepada Seksi (pilih satu atau lebih) *
          </label>
          <div className="flex flex-wrap gap-2">
            {(["KASI_PEM", "KASI_EKBANG", "KASI_KESOS"] as SeksiRole[]).map(
              (role) => (
                <label
                  key={role}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={kepadaSeksi.includes(role)}
                    onChange={() => toggleSeksi(role)}
                  />
                  <span>{role}</span>
                </label>
              )
            )}
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">Instruksi *</label>
          <Input
            value={instruksi}
            onChange={(e) => setInstruksi(e.target.value)}
            placeholder="Tindak lanjuti dan laporkan hasilnya..."
            required
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">
            Batas Waktu (Opsional)
          </label>
          <Input
            type="date"
            value={batasWaktu}
            onChange={(e) => setBatasWaktu(e.target.value)}
          />
        </div>
      </FormModal>

      {/* Dialog Konfirmasi Hapus */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Hapus Surat Masuk?"
        description={`Surat masuk ${deleteTarget?.no_agenda ?? ""} (${deleteTarget?.perihal ?? ""}) akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
