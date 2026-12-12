"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, Plus, RotateCcw, Send } from "lucide-react";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateLaporan,
  useKembalikanLaporan,
  useKirimLaporan,
  useLaporanKasiList,
  useTerimaLaporan,
  type LaporanKasiDto,
} from "@/lib/api/laporan-kasi-api";
import { alertError, alertSuccess } from "@/lib/alert";
import type { RoleCode } from "@/lib/types/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormModal } from "@/components/shared/FormModal";

export function LaporanKasiView({ mode }: { mode: "KASI" | "LURAH" }) {
  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "laporan_kasi", "C");
  const canUpdate = canUser(activeUser, "laporan_kasi", "U");
  const canApprove = canUser(activeUser, "laporan_kasi", "A");

  const [tabSeksi, setTabSeksi] = React.useState<RoleCode>("KASI_PEM");
  const filterRole =
    mode === "KASI" ? activeUser?.role.kode : tabSeksi;

  const { data: filtered = [], isLoading } = useLaporanKasiList({
    role_kode: filterRole,
  });

  const createMutation = useCreateLaporan();
  const kirimMutation = useKirimLaporan();
  const terimaMutation = useTerimaLaporan();
  const kembalikanMutation = useKembalikanLaporan();

  // Modal buat laporan (untuk KASI)
  const [createOpen, setCreateOpen] = React.useState(false);
  const [jenisInput, setJenisInput] = React.useState("Laporan Bulanan Seksi");
  const [periodeInput, setPeriodeInput] = React.useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [ringkasanInput, setRingkasanInput] = React.useState("");
  const [fileUrlInput, setFileUrlInput] = React.useState("");
  const [createError, setCreateError] = React.useState<string | null>(null);

  // Modal kembalikan laporan (untuk LURAH)
  const [returnTarget, setReturnTarget] =
    React.useState<LaporanKasiDto | null>(null);
  const [catatanLurah, setCatatanLurah] = React.useState("");

  const openCreateModal = () => {
    setJenisInput("Laporan Bulanan Seksi");
    setPeriodeInput(new Date().toISOString().slice(0, 7));
    setRingkasanInput("");
    setFileUrlInput("");
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!jenisInput.trim() || !periodeInput.trim() || !ringkasanInput.trim()) {
      setCreateError("Jenis laporan, periode, dan ringkasan wajib diisi.");
      return;
    }

    const res = await createMutation.mutateAsync({
      jenis: jenisInput.trim(),
      periode: periodeInput.trim(),
      ringkasan: ringkasanInput.trim(),
      file_url: fileUrlInput.trim() || null,
    });
    if (!res.ok) {
      setCreateError(res.errors);
      return;
    }

    setCreateOpen(false);
    await alertSuccess("Draf laporan seksi berhasil disimpan.");
  };

  const handleKirim = React.useCallback(
    async (item: LaporanKasiDto) => {
      const res = await kirimMutation.mutateAsync(item.id);
      if (!res.ok) {
        await alertError(res.errors);
        return;
      }
      await alertSuccess(`Laporan "${item.jenis}" telah dikirim ke Lurah.`);
    },
    [kirimMutation]
  );

  const handleTerima = React.useCallback(
    async (item: LaporanKasiDto) => {
      const res = await terimaMutation.mutateAsync(item.id);
      if (!res.ok) {
        await alertError(res.errors);
        return;
      }
      await alertSuccess(`Laporan "${item.jenis}" telah diterima.`);
    },
    [terimaMutation]
  );

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget || !catatanLurah.trim()) return;

    const res = await kembalikanMutation.mutateAsync({
      id: returnTarget.id,
      catatan_lurah: catatanLurah.trim(),
    });
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }

    setReturnTarget(null);
    setCatatanLurah("");
    await alertSuccess("Laporan berhasil dikembalikan ke seksi terkait.");
  };

  const columns = React.useMemo<ColumnDef<LaporanKasiDto, unknown>[]>(
    () => [
      {
        accessorKey: "periode",
        header: "PERIODE",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-medium whitespace-nowrap">
            {row.original.periode}
          </span>
        ),
      },
      {
        accessorKey: "jenis",
        header: "JENIS LAPORAN",
        cell: ({ row }) => (
          <div className="min-w-[150px] max-w-[210px] whitespace-normal font-semibold leading-snug text-foreground">
            {row.original.jenis}
          </div>
        ),
      },
      {
        accessorKey: "ringkasan",
        header: "RINGKASAN",
        cell: ({ row }) => (
          <div className="min-w-[220px] max-w-[320px] whitespace-normal text-xs leading-snug text-slate-600">
            {row.original.ringkasan}
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "STATUS",
        cell: ({ row }) => (
          <div className="space-y-1">
            <StatusBadge label={row.original.status} />
            {row.original.catatan_lurah && (
              <div className="max-w-[220px] whitespace-normal text-[11px] leading-snug text-amber-700">
                Catatan: {row.original.catatan_lurah}
              </div>
            )}
          </div>
        ),
      },
      {
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const canSend =
            mode === "KASI" &&
            canUpdate &&
            (item.status === "DRAF" || item.status === "DIKEMBALIKAN");
          const canDecide =
            mode === "LURAH" && canApprove && item.status === "DIKIRIM";
          return (
            <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
              {canSend ? (
                <Button
                  type="button"
                  size="sm"
                  className="h-7 shrink-0 bg-emerald-600 px-2.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-700"
                  disabled={kirimMutation.isPending}
                  onClick={() => handleKirim(item)}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim ke Lurah</span>
                </Button>
              ) : canDecide ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 shrink-0 bg-emerald-600 px-2.5 text-xs font-medium text-white shadow-xs hover:bg-emerald-700"
                    disabled={terimaMutation.isPending}
                    onClick={() => handleTerima(item)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Terima</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 shrink-0 border-amber-200 bg-amber-50/70 px-2.5 text-xs font-medium text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                    onClick={() => {
                      setReturnTarget(item);
                      setCatatanLurah("");
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Kembalikan</span>
                  </Button>
                </>
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </div>
          );
        },
      },
    ],
    [
      mode,
      canUpdate,
      canApprove,
      kirimMutation.isPending,
      terimaMutation.isPending,
      handleKirim,
      handleTerima,
    ]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PELAPORAN SEKSI"
        eyebrowIcon="FileText"
        title={mode === "LURAH" ? "Laporan Kasi" : "Laporan Saya"}
        subtitle="Penyusunan laporan Kasi dan penerimaan oleh Lurah."
        actions={
          mode === "KASI" && canCreate ? (
            <Button type="button" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              <span>Buat Laporan</span>
            </Button>
          ) : undefined
        }
      />

      {mode === "LURAH" && (
        <div className="inline-flex rounded-xl border border-border bg-surface p-1 shadow-xs">
          {(["KASI_PEM", "KASI_EKBANG", "KASI_KESOS"] as RoleCode[]).map(
            (r) => (
              <button
                key={r}
                type="button"
                onClick={() => setTabSeksi(r)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold cursor-pointer ${
                  tabSeksi === r
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r.replace("KASI_", "Kasi ")}
              </button>
            )
          )}
        </div>
      )}

      {isLoading ? (
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat daftar laporan seksi...
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Belum ada laporan pada seksi ini.
          </CardContent>
        </Card>
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          unitLabel="laporan"
          stickyFirstColumn={false}
          pageSize={10}
        />
      )}

      <FormModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Buat Laporan Kasi"
        onSubmit={handleCreateSubmit}
        submitLabel={createMutation.isPending ? "Menyimpan..." : "Simpan Draf"}
        submitDisabled={createMutation.isPending}
      >
        {createError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {createError}
          </div>
        )}
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Jenis Laporan <span className="text-red-600">*</span>
            </label>
            <Input
              value={jenisInput}
              onChange={(e) => setJenisInput(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Periode <span className="text-red-600">*</span>
            </label>
            <Input
              type="month"
              value={periodeInput}
              onChange={(e) => setPeriodeInput(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Ringkasan <span className="text-red-600">*</span>
            </label>
            <Input
              value={ringkasanInput}
              onChange={(e) => setRingkasanInput(e.target.value)}
              placeholder="Ringkasan capaian & kendala seksi..."
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Lampiran (Dummy)
            </label>
            <Input
              value={fileUrlInput}
              onChange={(e) => setFileUrlInput(e.target.value)}
              placeholder="laporan-seksi.pdf"
            />
          </div>
        </div>
      </FormModal>

      <FormModal
        open={Boolean(returnTarget)}
        onOpenChange={(open) => {
          if (!open) setReturnTarget(null);
        }}
        title="Kembalikan Laporan"
        onSubmit={handleReturnSubmit}
        submitLabel={
          kembalikanMutation.isPending ? "Mengembalikan..." : "Kembalikan"
        }
      >
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">
            Catatan Lurah *
          </label>
          <Input
            value={catatanLurah}
            onChange={(e) => setCatatanLurah(e.target.value)}
            required
          />
        </div>
      </FormModal>
    </div>
  );
}
