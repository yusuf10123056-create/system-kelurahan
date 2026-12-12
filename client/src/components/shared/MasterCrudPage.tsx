"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus, Power, PowerOff, Sparkles, Trash2 } from "lucide-react";
import { useUrlPagination } from "@/lib/hooks/useUrlPagination";
import { hasPermission, type ModuleKey } from "@/lib/config/roles";
import { auditRepo, useAuth, type CreateInput, type Repository, type UpdateInput } from "@/lib/data";
import type { BaseMaster } from "@/lib/types/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar, type FilterQueryState } from "@/components/shared/FilterBar";
import { DataTable } from "@/components/shared/DataTable";
import { FormModal } from "@/components/shared/FormModal";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";

export interface MasterFieldOption {
  value: string;
  label: string;
}

export interface MasterFieldConfig<T extends BaseMaster> {
  key: string;
  label: string;
  type: "text" | "number" | "select";
  placeholder?: string;
  required?: boolean;
  options?: MasterFieldOption[];
  helperText?: string;
  disabledOnEdit?: (item: T, usedCount: number) => boolean;
  disabledHint?: string;
}

export interface MasterCrudConfig<T extends BaseMaster> {
  entityName: string;
  eyebrow?: string;
  eyebrowIcon?: string;
  title: string;
  subtitle: string;
  unitLabel: string;
  moduleKey: ModuleKey;
  repo: Repository<T>;
  searchPlaceholder?: string;
  showRwFilter?: boolean;
  showRtFilter?: boolean;
  /**
   * Fungsi generik untuk menghitung berapa banyak entitas lain yang memakai item ini.
   */
  usedBy: (id: string) => number;
  /**
   * Filter tambahan berbasis query (mis. filter rw_id pada Master RT).
   */
  filterPredicate?: (item: T, query: FilterQueryState) => boolean;
  /**
   * Urutan default baris tabel.
   */
  defaultSort?: (a: T, b: T) => number;
  /**
   * Kolom khusus tambahan sebelum kolom Dipakai & Status.
   */
  extraColumns?: ColumnDef<T, unknown>[];
  /**
   * Konfigurasi field pada FormModal Tambah/Ubah.
   */
  fields: MasterFieldConfig<T>[];
  /**
   * Ekstrak nilai awal form dari item (untuk mode edit) atau default kosong (untuk tambah).
   */
  getInitialValues: (item?: T) => Record<string, string>;
  /**
   * Validasi sebelum simpan; kembalikan string pesan error jika tidak valid.
   */
  validate?: (
    values: Record<string, string>,
    allItems: T[],
    editingItem?: T
  ) => string | null;
  /**
   * Transformasi nilai form ke payload create/update.
   */
  buildPayload: (
    values: Record<string, string>,
    editingItem?: T
  ) => CreateInput<T>;
  /**
   * Prasyarat sebelum halaman master ini bisa diisi (mis. Master RW harus ada sebelum Master RT).
   */
  prerequisite?: {
    ready: boolean;
    title: string;
    description: string;
    actionLabel?: string;
    actionHref?: string;
  };
  /**
   * Slot tombol tambahan di PageHeader (hanya tampil jika user punya hak Create).
   */
  extraHeaderActions?: React.ReactNode;
  /**
   * Opsi tombol "Muat Data Standar" yang idempotent (§4.4).
   */
  standardData?: {
    label?: string;
    disabled?: boolean;
    disabledReason?: string;
    onLoad: (existingItems: T[]) => { added: number; skipped: number };
  };
  /**
   * Pemeriksaan tambahan sebelum menonaktifkan item (mis. Mata Pencaharian Pokok).
   */
  canDeactivate?: (item: T) => { allowed: boolean; reason?: string };
}

function MasterCrudPageInner<T extends BaseMaster>({
  config,
}: {
  config: MasterCrudConfig<T>;
}) {
  const { activeRole } = useAuth();

  const canCreate = activeRole
    ? hasPermission(activeRole, config.moduleKey, "C")
    : false;
  const canUpdate = activeRole
    ? hasPermission(activeRole, config.moduleKey, "U")
    : false;
  const canDelete = activeRole
    ? hasPermission(activeRole, config.moduleKey, "D")
    : false;

  const items = config.repo.useList();

  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "AKTIF" | "NONAKTIF">("ALL");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<T | undefined>(undefined);
  const [formValues, setFormValues] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    item?: T;
    mode: "delete" | "deactivate" | "activate" | "blocked";
    usedCount: number;
    blockedReason?: string;
  }>({ open: false, mode: "delete", usedCount: 0 });
  const [standardFeedback, setStandardFeedback] = React.useState<string | null>(
    null
  );

  const { qParam, rwParam, rtParam, pageParam, handlePageChange } =
    useUrlPagination();

  const filteredItems = React.useMemo(() => {
    const query: FilterQueryState = {
      q: qParam,
      rw: rwParam,
      rt: rtParam,
      page: 1,
    };

    const qLower = qParam.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (statusFilter === "AKTIF" && !item.aktif) return false;
      if (statusFilter === "NONAKTIF" && item.aktif) return false;
      if (config.filterPredicate && !config.filterPredicate(item, query)) {
        return false;
      }
      if (qLower) {
        const hay = `${item.nama} ${JSON.stringify(item)}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    if (config.defaultSort) {
      return [...filtered].sort(config.defaultSort);
    }
    return filtered;
  }, [items, statusFilter, qParam, rwParam, rtParam, config]);

  const openCreateModal = () => {
    setEditingItem(undefined);
    setFormValues(config.getInitialValues(undefined));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = React.useCallback(
    (item: T) => {
      setEditingItem(item);
      setFormValues(config.getInitialValues(item));
      setFormError(null);
      setModalOpen(true);
    },
    [config]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (config.validate) {
      const err = config.validate(formValues, items, editingItem);
      if (err) {
        setFormError(err);
        return;
      }
    }

    const payload = config.buildPayload(formValues, editingItem);

    if (editingItem) {
      const updated = config.repo.update(
        editingItem.id,
        payload as UpdateInput<T>
      );
      if (updated) {
        auditRepo.log({
          aksi: "UBAH",
          entitas: config.entityName,
          entitas_id: updated.id,
          keterangan: `Mengubah ${config.title}: ${updated.nama}`,
        });
      }
    } else {
      const created = config.repo.create(payload);
      auditRepo.log({
        aksi: "TAMBAH",
        entitas: config.entityName,
        entitas_id: created.id,
        keterangan: `Menambah ${config.title}: ${created.nama}`,
      });
    }

    setModalOpen(false);
  };

  const handleLoadStandard = () => {
    if (!config.standardData || config.standardData.disabled) return;
    const { added, skipped } = config.standardData.onLoad(items);
    auditRepo.log({
      aksi: "TAMBAH",
      entitas: config.entityName,
      keterangan: `Muat data standar ${config.title} (ditambah: ${added}, dilewati: ${skipped})`,
    });
    setStandardFeedback(
      `Muat data standar selesai: ${added} ditambah, ${skipped} dilewati.`
    );
    setTimeout(() => setStandardFeedback(null), 4000);
  };

  const handleConfirmAction = () => {
    const target = confirmState.item;
    if (!target || confirmState.mode === "blocked") return;

    if (confirmState.mode === "delete") {
      config.repo.remove(target.id);
      auditRepo.log({
        aksi: "HAPUS",
        entitas: config.entityName,
        entitas_id: target.id,
        keterangan: `Menghapus ${config.title}: ${target.nama}`,
      });
    } else if (confirmState.mode === "deactivate") {
      config.repo.update(target.id, { aktif: false } as UpdateInput<T>);
      auditRepo.log({
        aksi: "NONAKTIF",
        entitas: config.entityName,
        entitas_id: target.id,
        keterangan: `Menonaktifkan ${config.title}: ${target.nama}`,
      });
    } else {
      config.repo.update(target.id, { aktif: true } as UpdateInput<T>);
      auditRepo.log({
        aksi: "UBAH",
        entitas: config.entityName,
        entitas_id: target.id,
        keterangan: `Mengaktifkan kembali ${config.title}: ${target.nama}`,
      });
    }
  };

  const columns = React.useMemo<ColumnDef<T, unknown>[]>(() => {
    const baseCols: ColumnDef<T, unknown>[] = [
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
      ...(config.extraColumns ?? []),
      {
        accessorKey: "nama",
        header: "NAMA",
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.nama}</span>
        ),
      },
      {
        id: "dipakai",
        header: "DIPAKAI",
        enableSorting: false,
        cell: ({ row }) => {
          const count = config.usedBy(row.original.id);
          return (
            <span className="text-xs font-medium text-slate-600">
              {count}
            </span>
          );
        },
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
          const usedCount = config.usedBy(item.id);

          return (
            <div className="inline-flex items-center justify-end gap-1">
              {canUpdate && (
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="rounded-lg p-1.5 text-blue-600 transition-colors hover:bg-blue-50 cursor-pointer"
                  title="Ubah"
                  aria-label={`Ubah ${item.nama}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}

              {canDelete && usedCount === 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      item,
                      mode: "delete",
                      usedCount,
                    })
                  }
                  className="rounded-lg p-1.5 text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
                  title="Hapus"
                  aria-label={`Hapus ${item.nama}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              {canDelete && usedCount > 0 && item.aktif && (
                <button
                  type="button"
                  onClick={() => {
                    const check = config.canDeactivate?.(item);
                    if (check && !check.allowed) {
                      setConfirmState({
                        open: true,
                        item,
                        mode: "blocked",
                        usedCount,
                        blockedReason: check.reason,
                      });
                      return;
                    }
                    setConfirmState({
                      open: true,
                      item,
                      mode: "deactivate",
                      usedCount,
                    });
                  }}
                  className="rounded-lg p-1.5 text-amber-600 transition-colors hover:bg-amber-50 cursor-pointer"
                  title="Nonaktifkan (sudah dipakai)"
                  aria-label={`Nonaktifkan ${item.nama}`}
                >
                  <PowerOff className="h-4 w-4" />
                </button>
              )}

              {canUpdate && usedCount > 0 && !item.aktif && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      item,
                      mode: "activate",
                      usedCount,
                    })
                  }
                  className="rounded-lg p-1.5 text-emerald-600 transition-colors hover:bg-emerald-50 cursor-pointer"
                  title="Aktifkan kembali"
                  aria-label={`Aktifkan ${item.nama}`}
                >
                  <Power className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        },
      });
    }

    return baseCols;
  }, [config, canUpdate, canDelete, openEditModal]);

  const prerequisiteBlocked =
    config.prerequisite && !config.prerequisite.ready;

  const editingUsedCount = editingItem ? config.usedBy(editingItem.id) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={config.eyebrow ?? "MASTER DATA"}
        eyebrowIcon={config.eyebrowIcon ?? "Database"}
        title={config.title}
        subtitle={config.subtitle}
        actions={
          canCreate && !prerequisiteBlocked ? (
            <>
              {config.standardData && (
                <span title={config.standardData.disabledReason}>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLoadStandard}
                    disabled={config.standardData.disabled}
                  >
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span>
                      {config.standardData.label ?? "Muat Data Standar"}
                    </span>
                  </Button>
                </span>
              )}
              {config.extraHeaderActions}
              <Button type="button" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                <span>Tambah</span>
              </Button>
            </>
          ) : undefined
        }
      />

      {standardFeedback && (
        <div className="rounded-xl border border-[var(--badge-success-border)] bg-[var(--badge-success-bg)] px-4 py-2.5 text-xs font-medium text-[var(--badge-success-fg)]">
          {standardFeedback}
        </div>
      )}

      {prerequisiteBlocked && config.prerequisite ? (
        <EmptyState
          title={config.prerequisite.title}
          description={config.prerequisite.description}
          actionLabel={config.prerequisite.actionLabel}
          actionHref={config.prerequisite.actionHref}
          showAction={canCreate}
        />
      ) : (
        <>
          <FilterBar
            searchPlaceholder={config.searchPlaceholder ?? `Cari ${config.title}...`}
            showRwFilter={config.showRwFilter ?? false}
            showRtFilter={config.showRtFilter ?? false}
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
            data={filteredItems}
            unitLabel={config.unitLabel}
            page={pageParam}
            onPageChange={handlePageChange}
            emptyTitle={`Belum ada ${config.title}`}
            emptyDescription={
              canCreate
                ? `Klik tombol "+ Tambah" di kanan atas untuk menambahkan ${config.title} pertama.`
                : `Belum ada data ${config.title} yang tersimpan.`
            }
          />
        </>
      )}

      {/* Modal Tambah / Ubah */}
      <FormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingItem ? `Ubah ${config.title}` : `Tambah ${config.title}`}
        description={
          editingItem
            ? `Perbarui data ${config.title} yang sudah tersimpan.`
            : `Isi data ${config.title} baru.`
        }
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Simpan Perubahan" : "Simpan"}
      >
        {formError && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {formError}
          </div>
        )}

        {config.fields.map((field) => {
          const isDisabled = Boolean(
            editingItem && field.disabledOnEdit?.(editingItem, editingUsedCount)
          );
          const value = formValues[field.key] ?? "";

          return (
            <div key={field.key} className="space-y-1.5">
              <label
                htmlFor={`field-${field.key}`}
                className="block text-xs font-semibold text-foreground"
              >
                {field.label}
                {field.required && <span className="ml-1 text-red-600">*</span>}
              </label>

              {field.type === "select" ? (
                <Select
                  id={`field-${field.key}`}
                  value={value}
                  disabled={isDisabled}
                  required={field.required}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                >
                  <option value="">
                    {field.placeholder ?? `Pilih ${field.label}`}
                  </option>
                  {(field.options ?? []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id={`field-${field.key}`}
                  type={field.type}
                  value={value}
                  disabled={isDisabled}
                  required={field.required}
                  placeholder={field.placeholder}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                />
              )}

              {isDisabled && field.disabledHint ? (
                <p className="text-[11px] text-amber-700">{field.disabledHint}</p>
              ) : field.helperText ? (
                <p className="text-[11px] text-muted-foreground">
                  {field.helperText}
                </p>
              ) : null}
            </div>
          );
        })}
      </FormModal>

      {/* Dialog Konfirmasi Hapus / Nonaktifkan */}
      <ConfirmDialog
        open={confirmState.open}
        onOpenChange={(open) => setConfirmState((prev) => ({ ...prev, open }))}
        title={
          confirmState.mode === "blocked"
            ? `Tidak Dapat Menonaktifkan ${config.title}`
            : confirmState.mode === "delete"
              ? `Hapus ${config.title}?`
              : confirmState.mode === "deactivate"
                ? `Nonaktifkan ${config.title}?`
                : `Aktifkan ${config.title}?`
        }
        description={
          confirmState.mode === "blocked"
            ? confirmState.blockedReason ??
              `Data "${confirmState.item?.nama ?? ""}" masih dipakai secara aktif.`
            : confirmState.mode === "delete"
              ? `Data "${confirmState.item?.nama ?? ""}" belum dipakai di fitur lain sehingga akan dihapus permanen.`
              : confirmState.mode === "deactivate"
                ? `Data "${confirmState.item?.nama ?? ""}" sedang dipakai oleh ${confirmState.usedCount} data terkait sehingga tidak dapat dihapus (aturan R7). Nonaktifkan agar tidak muncul di pilihan input baru?`
                : `Aktifkan kembali "${confirmState.item?.nama ?? ""}" agar muncul di pilihan input baru?`
        }
        confirmLabel={
          confirmState.mode === "blocked"
            ? "Mengerti"
            : confirmState.mode === "delete"
              ? "Ya, Hapus"
              : confirmState.mode === "deactivate"
                ? "Ya, Nonaktifkan"
                : "Ya, Aktifkan"
        }
        variant={
          confirmState.mode === "activate" || confirmState.mode === "blocked"
            ? "default"
            : "destructive"
        }
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}

export function MasterCrudPage<T extends BaseMaster>({
  config,
}: {
  config: MasterCrudConfig<T>;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat halaman master...
        </div>
      }
    >
      <MasterCrudPageInner config={config} />
    </React.Suspense>
  );
}
