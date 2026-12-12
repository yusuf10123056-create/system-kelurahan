"use client";

import * as React from "react";
import { X } from "lucide-react";
import type { KeluargaDto } from "@/lib/api/kependudukan-api";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface KeluargaSearchSelectProps {
  keluargaList: KeluargaDto[];
  selectedId: string;
  onSelect: (kk: KeluargaDto) => void;
  onClear: () => void;
  searchPlaceholder?: string;
  emptyOptionLabel?: string;
  required?: boolean;
}

export function KeluargaSearchSelect({
  keluargaList,
  selectedId,
  onSelect,
  onClear,
  searchPlaceholder = "Cari No. KK, kepala keluarga, atau alamat...",
  emptyOptionLabel = "Pilih Kartu Keluarga",
  required = false,
}: KeluargaSearchSelectProps) {
  const [search, setSearch] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const prevSelectedIdRef = React.useRef(selectedId);
  const hasHydratedInitialRef = React.useRef(false);

  React.useEffect(() => {
    const prevSelectedId = prevSelectedIdRef.current;
    prevSelectedIdRef.current = selectedId;

    if (!selectedId) {
      hasHydratedInitialRef.current = false;
      if (prevSelectedId) {
        setSearch("");
        setOpen(false);
      }
      return;
    }

    const found = keluargaList.find((k) => k.id === selectedId);
    if (found && (prevSelectedId !== selectedId || !hasHydratedInitialRef.current)) {
      hasHydratedInitialRef.current = true;
      setSearch(found.no_kk);
      setOpen(false);
    }
  }, [selectedId, keluargaList]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = search.replace(/\D/g, "");
    const selectedItem = selectedId
      ? keluargaList.find((k) => k.id === selectedId)
      : undefined;
    const isExactSelectedText =
      Boolean(selectedItem) && q === selectedItem!.no_kk.toLowerCase();

    if (!q || isExactSelectedText) return keluargaList;

    return keluargaList.filter((k) => {
      const noKkLower = k.no_kk.toLowerCase();
      const noKkDigits = k.no_kk.replace(/\D/g, "");
      return (
        noKkLower.includes(q) ||
        (k.kepala_nama ?? "").toLowerCase().includes(q) ||
        k.alamat.toLowerCase().includes(q) ||
        (qDigits.length >= 2 && noKkDigits.includes(qDigits))
      );
    });
  }, [keluargaList, search, selectedId]);

  const selectOptions = React.useMemo(() => {
    if (!selectedId) return filtered;
    if (filtered.some((k) => k.id === selectedId)) return filtered;
    const selectedItem = keluargaList.find((k) => k.id === selectedId);
    return selectedItem ? [selectedItem, ...filtered] : filtered;
  }, [filtered, selectedId, keluargaList]);

  const handlePick = (kk: KeluargaDto) => {
    setSearch(kk.no_kk);
    setOpen(false);
    onSelect(kk);
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);

    if (val.trim() === "") {
      setOpen(false);
      if (selectedId) {
        onClear();
      }
      return;
    }

    setOpen(true);

    const nextDigits = val.replace(/\D/g, "");
    if (nextDigits.length === 16) {
      const exactMatch = keluargaList.find(
        (k) => k.no_kk.replace(/\D/g, "") === nextDigits
      );
      if (exactMatch) {
        setSearch(exactMatch.no_kk);
        setOpen(false);
        onSelect(exactMatch);
      }
    }
  };

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="relative">
        <Input
          className={`text-xs ${search ? "pr-7" : ""}`}
          value={search}
          onFocus={() => {
            if (search.trim().length > 0 && !selectedId) setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
          }}
          onChange={(e) => handleSearchChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && open && filtered.length === 1) {
              e.preventDefault();
              handlePick(filtered[0]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={searchPlaceholder}
        />
        {search && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              setSearch("");
              setOpen(false);
              if (selectedId) {
                onClear();
              }
            }}
            className="absolute inset-y-0 right-2 flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Bersihkan pencarian Kartu Keluarga"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {open && search.trim().length > 0 && (
          <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-border bg-white shadow-lg">
            {filtered.length === 0 ? (
              <div className="px-3 py-2.5 text-xs text-muted-foreground">
                Tidak ada Kartu Keluarga ditemukan untuk kata kunci ini.
              </div>
            ) : (
              <ul className="divide-y divide-border/60 py-1">
                {filtered.slice(0, 8).map((kk) => (
                  <li key={kk.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handlePick(kk);
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-primary/10 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-foreground">
                          {kk.no_kk}
                        </div>
                        <div className="truncate text-muted-foreground">
                          {kk.kepala_nama ?? "Tanpa Kepala"} — {kk.alamat}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        RW {kk.rw_no}/RT {kk.rt_no}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <Select
        className="text-xs"
        value={selectedId}
        required={required}
        onChange={(e) => {
          const kid = e.target.value;
          if (!kid) {
            setSearch("");
            setOpen(false);
            onClear();
            return;
          }
          const found = keluargaList.find((k) => k.id === kid);
          if (found) {
            setSearch(found.no_kk);
            setOpen(false);
            onSelect(found);
          }
        }}
      >
        <option value="">
          {emptyOptionLabel} ({filtered.length} ditemukan)
        </option>
        {selectOptions.map((k) => (
          <option key={k.id} value={k.id}>
            {k.no_kk} — {k.kepala_nama ?? "Tanpa Kepala"} (RW {k.rw_no}/RT{" "}
            {k.rt_no})
          </option>
        ))}
      </Select>
    </div>
  );
}
