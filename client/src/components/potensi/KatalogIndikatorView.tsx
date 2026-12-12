"use client";

import * as React from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Lock,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateIndikator,
  usePotensiKatalog,
  useSeedKatalogStandar,
  useToggleIndikatorStatus,
  useUpdateIndikator,
  type IndikatorKatalogDto,
} from "@/lib/api/potensi-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormModal } from "@/components/shared/FormModal";

type SeksiOwner = "KASI_PEM" | "KASI_EKBANG" | "KASI_KESOS";

export function KatalogIndikatorView() {
  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "katalog_indikator", "C");
  const canUpdate = canUser(activeUser, "katalog_indikator", "U");

  const [q, setQ] = React.useState("");
  const [ownerFilter, setOwnerFilter] = React.useState<string>("ALL");

  const { data: list = [] } = usePotensiKatalog({
    include_nonaktif: true,
    q: q.trim() || undefined,
    owner_seksi: ownerFilter,
  });

  const seedMutation = useSeedKatalogStandar();
  const createMutation = useCreateIndikator();
  const updateMutation = useUpdateIndikator();
  const toggleStatusMutation = useToggleIndikatorStatus();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<IndikatorKatalogDto | undefined>(
    undefined
  );

  const [kode, setKode] = React.useState("");
  const [bab, setBab] = React.useState("I. Kelembagaan");
  const [subbab, setSubbab] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [satuan, setSatuan] = React.useState("unit");
  const [komponenText, setKomponenText] = React.useState("jumlah");
  const [ownerSeksi, setOwnerSeksi] = React.useState<SeksiOwner>("KASI_PEM");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const handleLoadSeed = async () => {
    const res = await seedMutation.mutateAsync();
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    const msg = `Katalog standar dimuat: ${res.data.added} ditambah, ${res.data.skipped} dilewati.`;
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 5000);
    await alertSuccess(msg);
  };

  const openModal = React.useCallback((item?: IndikatorKatalogDto) => {
    setEditing(item);
    setKode(item?.kode ?? "");
    setBab(item?.bab ?? "I. Kelembagaan");
    setSubbab(item?.subbab ?? "");
    setLabel(item?.label ?? "");
    setSatuan(item?.satuan ?? "unit");
    setKomponenText(item?.komponen.join(", ") ?? "jumlah");
    const owner =
      item?.owner_seksi === "KASI_EKBANG" || item?.owner_seksi === "KASI_KESOS"
        ? item.owner_seksi
        : "KASI_PEM";
    setOwnerSeksi(owner);
    setFormError(null);
    setModalOpen(true);
  }, []);

  const handleToggleAktif = React.useCallback(
    async (item: IndikatorKatalogDto) => {
      const res = await toggleStatusMutation.mutateAsync({
        id: item.id,
        aktif: !item.aktif,
      });
      if (!res.ok) {
        await alertError(res.errors);
        return;
      }
      await alertSuccess(
        `Indikator ${item.kode} berhasil ${!item.aktif ? "diaktifkan" : "dinonaktifkan"}.`
      );
    },
    [toggleStatusMutation]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanKode = kode.trim().toUpperCase();
    if (!cleanKode || !subbab.trim() || !label.trim()) {
      setFormError("Kode, subbab, dan label wajib diisi.");
      return;
    }

    const dup = list.find(
      (i) => i.kode.toUpperCase() === cleanKode && i.id !== editing?.id
    );
    if (dup) {
      setFormError(`Kode indikator ${cleanKode} sudah terdaftar.`);
      return;
    }

    const komponen = komponenText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (komponen.length === 0) {
      setFormError(
        "Minimal satu komponen harus diisi (mis. jumlah, baik, rusak)."
      );
      return;
    }

    const payload = {
      kode: cleanKode,
      owner_seksi: ownerSeksi,
      bab: bab.trim() || "I. Kelembagaan",
      subbab: subbab.trim(),
      label: label.trim(),
      satuan: satuan.trim() || "unit",
      komponen,
    };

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
        ? `Indikator ${cleanKode} berhasil diperbarui.`
        : `Indikator ${cleanKode} berhasil ditambahkan.`
    );
  };

  const columns = React.useMemo<ColumnDef<IndikatorKatalogDto, unknown>[]>(
    () => [
      {
        accessorKey: "subbab",
        header: "SUBBAB",
        cell: ({ row }) => (
          <div className="min-w-[140px] max-w-[200px] whitespace-normal text-xs leading-snug text-slate-700">
            {row.original.subbab.replace(
              /^[IVX]+(?:\.[A-Z])?(?:–[IVX]+(?:\.[A-Z])?|-[A-Z])?\s+/i,
              ""
            )}
          </div>
        ),
      },
      {
        accessorKey: "label",
        header: "INDIKATOR",
        cell: ({ row }) => (
          <div className="min-w-[180px] max-w-[260px] whitespace-normal font-medium leading-snug text-foreground">
            <span className="mr-1.5 font-mono text-[11px] font-semibold text-primary">
              {row.original.kode}
            </span>
            <span>{row.original.label}</span>
          </div>
        ),
      },
      {
        id: "komponen",
        header: "KOMPONEN",
        cell: ({ row }) => (
          <div className="max-w-[180px] whitespace-normal text-xs leading-snug text-muted-foreground">
            {row.original.komponen.join(", ") || "—"}
          </div>
        ),
      },
      {
        accessorKey: "owner_seksi",
        header: "PEMILIK",
        cell: ({ row }) => (
          <StatusBadge label={row.original.owner_seksi} variant="info" />
        ),
      },
      {
        accessorKey: "sumber",
        header: "SUMBER",
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.sumber}
            variant={row.original.sumber === "TURUNAN" ? "warning" : "neutral"}
          />
        ),
      },
      {
        accessorKey: "aktif",
        header: "STATUS",
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.aktif ? "Aktif" : "Nonaktif"}
            variant={row.original.aktif ? "success" : "neutral"}
          />
        ),
      },
      {
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
            {canUpdate ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openModal(row.original)}
                  className="h-7 shrink-0 gap-1 border-blue-200 bg-blue-50/60 px-2.5 text-xs font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-100"
                  title="Ubah"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Ubah</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={toggleStatusMutation.isPending}
                  onClick={() => handleToggleAktif(row.original)}
                  className={
                    row.original.aktif
                      ? "h-7 shrink-0 gap-1 border-amber-200 bg-amber-50/70 px-2.5 text-xs font-medium text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                      : "h-7 shrink-0 gap-1 border-emerald-200 bg-emerald-50/70 px-2.5 text-xs font-medium text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100"
                  }
                  title={row.original.aktif ? "Nonaktifkan" : "Aktifkan"}
                >
                  {row.original.aktif ? (
                    <>
                      <PowerOff className="h-3.5 w-3.5" />
                      <span>Nonaktifkan</span>
                    </>
                  ) : (
                    <>
                      <Power className="h-3.5 w-3.5" />
                      <span>Aktifkan</span>
                    </>
                  )}
                </Button>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">—</span>
            )}
          </div>
        ),
      },
    ],
    [canUpdate, openModal, handleToggleAktif, toggleStatusMutation.isPending]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="KATALOG INDIKATOR POTENSI"
        eyebrowIcon="ListTree"
        title="Katalog Indikator Potensi Kelurahan"
        subtitle="Daftar indikator terstruktur yang membentuk formulir Data Potensi per RT."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeUser?.role.kode === "SEKEL" && (
              <Link href="/sekel/periode-potensi">
                <Button type="button" variant="outline">
                  <Lock className="h-4 w-4 text-primary" />
                  <span>Periode Potensi</span>
                </Button>
              </Link>
            )}
            {canCreate && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={seedMutation.isPending}
                  onClick={handleLoadSeed}
                >
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span>
                    {seedMutation.isPending
                      ? "Memuat..."
                      : "Muat Katalog Standar"}
                  </span>
                </Button>
                <Button type="button" onClick={() => openModal(undefined)}>
                  <Plus className="h-4 w-4" />
                  <span>Tambah Indikator</span>
                </Button>
              </>
            )}
          </div>
        }
      />

      {feedback && (
        <div className="rounded-xl border border-[var(--badge-success-border)] bg-[var(--badge-success-bg)] px-4 py-2.5 text-xs font-medium text-[var(--badge-success-fg)]">
          {feedback}
        </div>
      )}

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari kode, subbab, nama indikator, atau pemilik..."
              className="pl-10 pr-9"
              aria-label="Cari katalog indikator"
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
          <div className="w-full sm:w-52">
            <Select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
            >
              <option value="ALL">Semua Pemilik</option>
              <option value="KASI_PEM">KASI_PEM</option>
              <option value="KASI_EKBANG">KASI_EKBANG</option>
              <option value="KASI_KESOS">KASI_KESOS</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={list}
        unitLabel="indikator"
        stickyFirstColumn={false}
        emptyTitle="Katalog indikator masih kosong"
        emptyDescription="Klik 'Muat Katalog Standar' untuk memuat indikator Potensi Bab I, II, IV."
      />

      <FormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? "Ubah Indikator" : "Tambah Indikator"}
        submitLabel={
          createMutation.isPending || updateMutation.isPending
            ? "Menyimpan..."
            : "Simpan"
        }
        onSubmit={handleSubmit}
      >
        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Kode *</label>
            <Input
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              placeholder="I.H.08"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Pemilik Seksi *
            </label>
            <Select
              value={ownerSeksi}
              onChange={(e) => setOwnerSeksi(e.target.value as SeksiOwner)}
            >
              <option value="KASI_PEM">KASI_PEM</option>
              <option value="KASI_EKBANG">KASI_EKBANG</option>
              <option value="KASI_KESOS">KASI_KESOS</option>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">Subbab *</label>
            <Input
              value={subbab}
              onChange={(e) => setSubbab(e.target.value)}
              placeholder="I.H Kelembagaan Keamanan"
              required
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold">
              Label Indikator *
            </label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Satuan</label>
            <Input
              value={satuan}
              onChange={(e) => setSatuan(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">
              Komponen (pisah koma) *
            </label>
            <Input
              value={komponenText}
              onChange={(e) => setKomponenText(e.target.value)}
              placeholder="jumlah, baik, rusak"
              required
            />
          </div>
        </div>
      </FormModal>
    </div>
  );
}
