"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowLeft,
  ChevronRight,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Trash2,
} from "lucide-react";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useBulkCreateRt,
  useCreateRt,
  useDeleteRt,
  useRtList,
  useRwList,
  useToggleRtStatus,
  useUpdateRt,
  type WilayahRtDto,
} from "@/lib/api/wilayah-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { FormModal } from "@/components/shared/FormModal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";

function normalizeNomor(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    return trimmed.padStart(2, "0");
  }
  return trimmed;
}

function MasterRtInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: activeUser } = useAuthMe();

  const canCreate = canUser(activeUser, "master_wilayah", "C");
  const canUpdate = canUser(activeUser, "master_wilayah", "U");
  const canDelete = canUser(activeUser, "master_wilayah", "D");

  const { data: rwList = [] } = useRwList({ all: true });
  const { data: rtList = [] } = useRtList({ all: true });

  const createRtMutation = useCreateRt();
  const bulkCreateRtMutation = useBulkCreateRt();
  const updateRtMutation = useUpdateRt();
  const toggleRtMutation = useToggleRtStatus();
  const deleteRtMutation = useDeleteRt();

  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "AKTIF" | "NONAKTIF"
  >("ALL");

  // Modal Tambah/Ubah RT tunggal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<WilayahRtDto | undefined>(
    undefined
  );
  const [formRwId, setFormRwId] = React.useState("");
  const [formNo, setFormNo] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  // Modal Buat RT 01-N sekaligus
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [bulkRwId, setBulkRwId] = React.useState("");
  const [bulkCount, setBulkCount] = React.useState("5");
  const [bulkError, setBulkError] = React.useState<string | null>(null);

  // Konfirmasi Hapus/Nonaktifkan
  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    item?: WilayahRtDto;
    mode: "delete" | "deactivate" | "activate";
    usedCount: number;
  }>({ open: false, mode: "delete", usedCount: 0 });

  const qParam = searchParams.get("q") ?? "";
  const rwParam = searchParams.get("rw") ?? "";

  const sortedRw = React.useMemo(
    () =>
      [...rwList].sort(
        (a, b) => Number(a.no) - Number(b.no) || a.no.localeCompare(b.no)
      ),
    [rwList]
  );

  const activeRwOptions = React.useMemo(
    () =>
      sortedRw
        .filter((rw) => rw.aktif)
        .map((rw) => ({
          value: rw.id,
          label: `RW ${rw.no}${rw.keterangan ? ` — ${rw.keterangan}` : ""}`,
        })),
    [sortedRw]
  );

  const setRwTab = (rwId: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (!rwId) {
      next.delete("rw");
      next.delete("q");
    } else {
      next.set("rw", rwId);
    }
    next.set("page", "1");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const selectedRw = React.useMemo(
    () => (rwParam ? sortedRw.find((rw) => rw.id === rwParam) : undefined),
    [sortedRw, rwParam]
  );

  const selectedRwRts = React.useMemo(() => {
    if (!selectedRw) return [];
    const qLower = qParam.trim().toLowerCase();
    return rtList
      .filter((rt) => {
        if (rt.rw_id !== selectedRw.id) return false;
        if (statusFilter === "AKTIF" && !rt.aktif) return false;
        if (statusFilter === "NONAKTIF" && rt.aktif) return false;
        if (qLower) {
          const hay = `rt ${rt.no} ${rt.nama} rw ${selectedRw.no}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(a.no) - Number(b.no) || a.no.localeCompare(b.no));
  }, [selectedRw, rtList, statusFilter, qParam]);

  const bulkPreview = React.useMemo(() => {
    const n = Number(bulkCount);
    if (!bulkRwId || !Number.isInteger(n) || n < 1 || n > 30) {
      return { valid: false, toCreate: [] as string[], skipped: [] as string[] };
    }
    const existingSet = new Set(
      rtList.filter((rt) => rt.rw_id === bulkRwId).map((rt) => rt.no)
    );
    const toCreate: string[] = [];
    const skipped: string[] = [];
    for (let i = 1; i <= n; i++) {
      const no = String(i).padStart(2, "0");
      if (existingSet.has(no)) skipped.push(no);
      else toCreate.push(no);
    }
    return { valid: true, toCreate, skipped };
  }, [bulkRwId, bulkCount, rtList]);

  const openCreateModal = React.useCallback(
    (defaultRw?: string) => {
      setEditingItem(undefined);
      setFormRwId(defaultRw || rwParam || activeRwOptions[0]?.value || "");
      setFormNo("");
      setFormError(null);
      setModalOpen(true);
    },
    [rwParam, activeRwOptions]
  );

  const openEditModal = React.useCallback((item: WilayahRtDto) => {
    setEditingItem(item);
    setFormRwId(item.rw_id);
    setFormNo(item.no);
    setFormError(null);
    setModalOpen(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formRwId) {
      setFormError("RW wajib dipilih.");
      return;
    }
    const normalized = normalizeNomor(formNo);
    if (!normalized || !/^\d{2,3}$/.test(normalized)) {
      setFormError("Nomor RT harus berupa angka (contoh: 01, 02).");
      return;
    }

    const res = editingItem
      ? await updateRtMutation.mutateAsync({
          id: editingItem.id,
          rw_id: formRwId,
          no: normalized,
        })
      : await createRtMutation.mutateAsync({
          rw_id: formRwId,
          no: normalized,
        });

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    setModalOpen(false);
    await alertSuccess(
      editingItem
        ? `Master RT ${normalized} berhasil diperbarui.`
        : `Master RT ${normalized} berhasil ditambahkan.`
    );
  };

  const handleOpenBulk = () => {
    setBulkRwId(rwParam || activeRwOptions[0]?.value || "");
    setBulkCount("5");
    setBulkError(null);
    setBulkOpen(true);
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(bulkCount);
    if (!bulkRwId) {
      setBulkError("Pilih RW terlebih dahulu.");
      return;
    }
    if (!Number.isInteger(n) || n < 1 || n > 30) {
      setBulkError("Jumlah RT (N) harus bilangan bulat antara 1 sampai 30.");
      return;
    }
    if (bulkPreview.toCreate.length === 0) {
      setBulkError(
        `Semua nomor RT 01–${String(n).padStart(2, "0")} pada RW ini sudah ada.`
      );
      return;
    }

    const res = await bulkCreateRtMutation.mutateAsync({
      rw_id: bulkRwId,
      jumlah: n,
    });
    if (!res.ok) {
      setBulkError(res.errors);
      return;
    }

    setBulkOpen(false);
    await alertSuccess(
      `Berhasil membuat ${res.data.created.length} RT baru (${res.data.skipped.length} dilewati).`
    );
  };

  const handleConfirmAction = async () => {
    const target = confirmState.item;
    if (!target) return;

    const res =
      confirmState.mode === "delete"
        ? await deleteRtMutation.mutateAsync(target.id)
        : await toggleRtMutation.mutateAsync({
            id: target.id,
            aktif: confirmState.mode === "activate",
          });

    if (!res.ok) {
      await alertError(res.errors);
      return;
    }

    await alertSuccess(
      confirmState.mode === "delete"
        ? `Master ${target.nama} berhasil dihapus.`
        : confirmState.mode === "deactivate"
          ? `Master ${target.nama} dinonaktifkan.`
          : `Master ${target.nama} diaktifkan kembali.`
    );
  };

  const columns = React.useMemo<ColumnDef<WilayahRtDto, unknown>[]>(() => {
    const baseCols: ColumnDef<WilayahRtDto, unknown>[] = [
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
      {
        accessorKey: "no",
        header: "NOMOR RT",
        sortingFn: (rowA, rowB) =>
          Number(rowA.original.no) - Number(rowB.original.no),
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-primary">
            RT {row.original.no}
          </span>
        ),
      },
      {
        id: "dipakai",
        header: "DIPAKAI (KK)",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-xs font-medium text-slate-600">
            {row.original.kk_count}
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
      },
    ];

    if (canUpdate || canDelete) {
      baseCols.push({
        id: "aksi",
        header: "AKSI",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const usedCount = item.used_count;
          return (
            <div className="inline-flex flex-nowrap items-center justify-start gap-1.5 whitespace-nowrap">
              {canUpdate && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(item)}
                  className="h-7 shrink-0 gap-1 border-blue-200 bg-blue-50/60 px-2.5 text-xs font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-100"
                  title="Ubah"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Ubah</span>
                </Button>
              )}
              {canDelete && usedCount === 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      item,
                      mode: "delete",
                      usedCount,
                    })
                  }
                  className="h-7 shrink-0 gap-1 border-red-200 bg-red-50/70 px-2.5 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-100"
                  title="Hapus"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </Button>
              )}
              {canDelete && usedCount > 0 && item.aktif && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      item,
                      mode: "deactivate",
                      usedCount,
                    })
                  }
                  className="h-7 shrink-0 gap-1 border-amber-200 bg-amber-50/70 px-2.5 text-xs font-medium text-amber-700 hover:border-amber-300 hover:bg-amber-100"
                  title="Nonaktifkan"
                >
                  <PowerOff className="h-3.5 w-3.5" />
                  <span>Nonaktifkan</span>
                </Button>
              )}
              {canUpdate && usedCount > 0 && !item.aktif && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      item,
                      mode: "activate",
                      usedCount,
                    })
                  }
                  className="h-7 shrink-0 gap-1 border-emerald-200 bg-emerald-50/70 px-2.5 text-xs font-medium text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100"
                  title="Aktifkan kembali"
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

    return baseCols;
  }, [canUpdate, canDelete, openEditModal]);

  const editingUsedCount = editingItem?.used_count ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="MASTER WILAYAH"
        eyebrowIcon="Home"
        title={
          selectedRw
            ? `Master RT — RW ${selectedRw.no}`
            : "Master RT (Dikelompokkan per RW)"
        }
        subtitle={
          selectedRw
            ? selectedRw.keterangan
              ? `Daftar RT pada RW ${selectedRw.no} (${selectedRw.keterangan}).`
              : `Daftar Rukun Tetangga (RT) pada RW ${selectedRw.no}.`
            : "Pilih kartu RW di bawah ini untuk melihat daftar RT dan menambah RT baru."
        }
        actions={
          selectedRw ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRwTab("")}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali ke Daftar RW</span>
              </Button>
              {canCreate && selectedRw.aktif && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleOpenBulk}
                    disabled={activeRwOptions.length === 0}
                  >
                    <Layers className="h-4 w-4" />
                    <span>Buat RT 01–N sekaligus</span>
                  </Button>
                  <Button
                    type="button"
                    onClick={() => openCreateModal(selectedRw.id)}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah RT</span>
                  </Button>
                </>
              )}
            </>
          ) : undefined
        }
      />

      {rwList.length === 0 ? (
        <EmptyState
          title="Master RW masih kosong"
          description="Master RT membutuhkan minimal satu RW. Silakan tambahkan data RW terlebih dahulu sebelum membuat RT."
          actionLabel="Tambah RW dulu"
          actionHref="/kasipem/master/rw"
          showAction={canCreate}
        />
      ) : !selectedRw ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedRw.map((rw) => (
            <button
              key={rw.id}
              type="button"
              onClick={() => setRwTab(rw.id)}
              className="group text-left cursor-pointer"
            >
              <Card className="h-full transition-all duration-150 group-hover:border-primary/40 group-hover:shadow-md">
                <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                  <div className="space-y-2.5">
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
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {rw.rt_count} RT
                      </span>
                      <span>•</span>
                      <span>{rw.kk_count} KK</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                      <span>Kelola RT</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <FilterBar
            searchPlaceholder={`Cari nomor RT di RW ${selectedRw.no}...`}
            showRwFilter={false}
            showRtFilter={false}
            extraSlot={
              <div className="w-full md:w-40">
                <Select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as "ALL" | "AKTIF" | "NONAKTIF"
                    )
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
            data={selectedRwRts}
            unitLabel="RT"
            stickyFirstColumn={false}
            pageSize={15}
            emptyTitle={`Belum ada RT di RW ${selectedRw.no}`}
            emptyDescription={
              selectedRw.aktif
                ? `Klik "+ Tambah RT" atau "Buat RT 01–N sekaligus" untuk menambahkan RT di RW ${selectedRw.no}.`
                : `RW ${selectedRw.no} berstatus Nonaktif.`
            }
          />
        </div>
      )}

      {/* Modal Tambah / Ubah RT */}
      <FormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={
          editingItem
            ? "Ubah Master RT"
            : `Tambah Master RT${selectedRw ? ` — RW ${selectedRw.no}` : ""}`
        }
        onSubmit={handleSubmit}
        submitLabel={
          createRtMutation.isPending || updateRtMutation.isPending
            ? "Menyimpan..."
            : editingItem
              ? "Simpan Perubahan"
              : "Simpan"
        }
        submitDisabled={createRtMutation.isPending || updateRtMutation.isPending}
      >
        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}
        <div className="space-y-3.5">
          {(!selectedRw || editingItem) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">RW *</label>
              <Select
                value={formRwId}
                disabled={Boolean(editingItem && editingUsedCount > 0)}
                onChange={(e) => setFormRwId(e.target.value)}
                required
              >
                <option value="">Pilih RW aktif</option>
                {activeRwOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
              {editingItem && editingUsedCount > 0 && (
                <p className="text-[11px] text-amber-700">
                  RT yang sudah dipakai oleh data keluarga tidak dapat dipindah ke RW lain.
                </p>
              )}
            </div>
          )}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Nomor RT *</label>
            <Input
              value={formNo}
              onChange={(e) => setFormNo(e.target.value)}
              placeholder="Contoh: 01"
              required
            />
          </div>
        </div>
      </FormModal>

      {/* Modal Buat RT 01-N sekaligus */}
      <FormModal
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        title={`Buat RT 01–N sekaligus${selectedRw ? ` — RW ${selectedRw.no}` : ""}`}
        description="Generate nomor RT dua digit (01 sampai N) untuk RW terpilih."
        onSubmit={handleBulkSubmit}
        submitLabel={
          bulkCreateRtMutation.isPending
            ? "Menyimpan..."
            : bulkPreview.valid && bulkPreview.toCreate.length > 0
              ? `Buat ${bulkPreview.toCreate.length} RT Baru`
              : "Buat RT"
        }
        submitDisabled={
          bulkCreateRtMutation.isPending ||
          !bulkPreview.valid ||
          bulkPreview.toCreate.length === 0
        }
      >
        {bulkError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {bulkError}
          </div>
        )}
        {!selectedRw && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Pilih RW *</label>
            <Select
              value={bulkRwId}
              onChange={(e) => {
                setBulkRwId(e.target.value);
                setBulkError(null);
              }}
              required
            >
              <option value="">Pilih RW aktif</option>
              {activeRwOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">
            Jumlah RT (N, antara 1–30) *
          </label>
          <Input
            type="number"
            min={1}
            max={30}
            value={bulkCount}
            onChange={(e) => {
              setBulkCount(e.target.value);
              setBulkError(null);
            }}
            required
          />
        </div>
        {bulkPreview.valid && (
          <Card>
            <CardContent className="p-3 text-xs space-y-1">
              <div className="font-semibold">
                Pratinjau: {bulkPreview.toCreate.length} RT baru akan dibuat
                {bulkPreview.skipped.length > 0
                  ? `, ${bulkPreview.skipped.length} nomor dilewati (sudah ada)`
                  : ""}
              </div>
              {bulkPreview.toCreate.length > 0 && (
                <div className="text-muted-foreground">
                  Baru: {bulkPreview.toCreate.map((no) => `RT ${no}`).join(", ")}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </FormModal>

      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState((prev) => ({ ...prev, open }))}
        title={
          confirmState.mode === "delete"
            ? "Hapus Master RT?"
            : confirmState.mode === "deactivate"
              ? "Nonaktifkan Master RT?"
              : "Aktifkan Master RT?"
        }
        description={
          confirmState.mode === "delete"
            ? `Data "${confirmState.item?.nama ?? ""}" belum dipakai sehingga akan dihapus permanen.`
            : confirmState.mode === "deactivate"
              ? `Data "${confirmState.item?.nama ?? ""}" sedang dipakai oleh ${confirmState.usedCount} data (aturan R7). Nonaktifkan?`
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
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}

export function MasterRtView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat Master RT...
        </div>
      }
    >
      <MasterRtInner />
    </React.Suspense>
  );
}
