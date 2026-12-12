"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Power, PowerOff, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreateRw,
  useDeleteRw,
  useRwList,
  useToggleRwStatus,
  useUpdateRw,
  type WilayahRwDto,
} from "@/lib/api/wilayah-api";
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

function normalizeNomor(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    return trimmed.padStart(2, "0");
  }
  return trimmed;
}

function MasterRwInner() {
  const { data: activeUser } = useAuthMe();
  const canCreate = canUser(activeUser, "master_wilayah", "C");
  const canUpdate = canUser(activeUser, "master_wilayah", "U");
  const canDelete = canUser(activeUser, "master_wilayah", "D");

  const { qParam, pageParam, handlePageChange } = useUrlPagination();
  const { data: allRw = [] } = useRwList({ all: true });

  const createMutation = useCreateRw();
  const updateMutation = useUpdateRw();
  const toggleStatusMutation = useToggleRwStatus();
  const deleteMutation = useDeleteRw();

  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "AKTIF" | "NONAKTIF"
  >("ALL");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<WilayahRwDto | null>(
    null
  );
  const [noInput, setNoInput] = React.useState("");
  const [keteranganInput, setKeteranganInput] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    item?: WilayahRwDto;
    mode: "delete" | "deactivate" | "activate";
  }>({ open: false, mode: "delete" });

  const filtered = React.useMemo(() => {
    const qLower = qParam.trim().toLowerCase();
    return [...allRw]
      .filter((rw) => {
        if (statusFilter === "AKTIF" && !rw.aktif) return false;
        if (statusFilter === "NONAKTIF" && rw.aktif) return false;
        if (qLower) {
          const hay = `${rw.no} ${rw.nama} ${rw.keterangan ?? ""}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(a.no) - Number(b.no) || a.no.localeCompare(b.no));
  }, [allRw, statusFilter, qParam]);

  const openCreateModal = () => {
    setEditingItem(null);
    setNoInput("");
    setKeteranganInput("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = React.useCallback((item: WilayahRwDto) => {
    setEditingItem(item);
    setNoInput(item.no);
    setKeteranganInput(item.keterangan ?? "");
    setFormError(null);
    setModalOpen(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const normalized = normalizeNomor(noInput);
    if (!normalized || !/^\d{2,3}$/.test(normalized)) {
      setFormError("Nomor RW harus berupa angka (contoh: 01, 02).");
      return;
    }

    const res = editingItem
      ? await updateMutation.mutateAsync({
          id: editingItem.id,
          no: normalized,
          keterangan: keteranganInput.trim() || undefined,
        })
      : await createMutation.mutateAsync({
          no: normalized,
          keterangan: keteranganInput.trim() || undefined,
        });

    if (!res.ok) {
      setFormError(res.errors);
      return;
    }

    setModalOpen(false);
    await alertSuccess(
      editingItem
        ? `Master RW ${normalized} berhasil diperbarui.`
        : `Master RW ${normalized} berhasil ditambahkan.`
    );
  };

  const handleConfirmAction = async () => {
    const target = confirmState.item;
    if (!target) return;
    const res =
      confirmState.mode === "delete"
        ? await deleteMutation.mutateAsync(target.id)
        : await toggleStatusMutation.mutateAsync({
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

  const columns = React.useMemo<ColumnDef<WilayahRwDto, unknown>[]>(() => {
    const baseCols: ColumnDef<WilayahRwDto, unknown>[] = [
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
        header: "NOMOR RW",
        sortingFn: (a, b) => Number(a.original.no) - Number(b.original.no),
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-primary">
            RW {row.original.no}
          </span>
        ),
      },
      {
        accessorKey: "keterangan",
        header: "KETERANGAN",
        cell: ({ row }) => (
          <div className="min-w-[160px] max-w-[260px] whitespace-normal text-xs leading-snug text-muted-foreground">
            {row.original.keterangan || "—"}
          </div>
        ),
      },
      {
        accessorKey: "nama",
        header: "NAMA",
        cell: ({ row }) => (
          <span className="font-medium">{row.original.nama}</span>
        ),
      },
      {
        id: "dipakai",
        header: "DIPAKAI (RT)",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-xs font-medium text-slate-600">
            {row.original.rt_count}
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
                    setConfirmState({ open: true, item, mode: "delete" })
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
                    setConfirmState({ open: true, item, mode: "deactivate" })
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
                    setConfirmState({ open: true, item, mode: "activate" })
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

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="MASTER WILAYAH"
        eyebrowIcon="MapPinned"
        title="Master RW"
        subtitle="Daftar Rukun Warga (RW) sebagai acuan seluruh data wilayah kelurahan."
        actions={
          canCreate ? (
            <Button type="button" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              <span>Tambah RW</span>
            </Button>
          ) : undefined
        }
      />

      <FilterBar
        searchPlaceholder="Cari nomor atau keterangan RW..."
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
        unitLabel="RW"
        stickyFirstColumn={false}
        page={pageParam}
        onPageChange={handlePageChange}
        emptyTitle="Belum ada data Master RW"
        emptyDescription="Tambahkan data RW terlebih dahulu sebelum membuat RT."
      />

      <FormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingItem ? "Ubah Master RW" : "Tambah Master RW"}
        onSubmit={handleSubmit}
        submitLabel={
          createMutation.isPending || updateMutation.isPending
            ? "Menyimpan..."
            : editingItem
              ? "Simpan Perubahan"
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
            <label className="block text-xs font-semibold">Nomor RW *</label>
            <Input
              value={noInput}
              onChange={(e) => setNoInput(e.target.value)}
              placeholder="Contoh: 01"
              required
            />
            <p className="text-[11px] text-muted-foreground">
              Otomatis diformat 2 digit (mis. 01). Harus unik.
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Keterangan</label>
            <Input
              value={keteranganInput}
              onChange={(e) => setKeteranganInput(e.target.value)}
              placeholder="Opsional, mis. Wilayah Lebakgede Utara"
            />
          </div>
        </div>
      </FormModal>

      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState((prev) => ({ ...prev, open }))}
        title={
          confirmState.mode === "delete"
            ? "Hapus Master RW?"
            : confirmState.mode === "deactivate"
              ? "Nonaktifkan Master RW?"
              : "Aktifkan Master RW?"
        }
        description={
          confirmState.mode === "delete"
            ? `Data "${confirmState.item?.nama ?? ""}" belum dipakai sehingga akan dihapus permanen.`
            : confirmState.mode === "deactivate"
              ? `Data "${confirmState.item?.nama ?? ""}" sedang dipakai oleh ${confirmState.item?.used_count ?? 0} data terkait (aturan R7). Nonaktifkan?`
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

export function MasterRwView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat Master RW...
        </div>
      }
    >
      <MasterRwInner />
    </React.Suspense>
  );
}
