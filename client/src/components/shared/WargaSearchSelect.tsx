"use client";

import * as React from "react";
import { X } from "lucide-react";
import type { PendudukDto } from "@/lib/api/kependudukan-api";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface WargaSearchSelectProps {
  pendudukList: PendudukDto[];
  selectedId: string;
  onSelect: (warga: PendudukDto) => void;
  onClear: () => void;
  rwId?: string;
  rtId?: string;
  strictRwId?: string;
  searchPlaceholder?: string;
  emptyOptionLabel?: string;
  required?: boolean;
}

export function WargaSearchSelect({
  pendudukList,
  selectedId,
  onSelect,
  onClear,
  rwId,
  rtId,
  strictRwId,
  searchPlaceholder = "Cari NIK atau nama warga (opsional)...",
  emptyOptionLabel = "Pilih Warga",
  required = false,
}: WargaSearchSelectProps) {
  const [search, setSearch] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const prevSelectedIdRef = React.useRef(selectedId);
  const hasHydratedInitialRef = React.useRef(false);

  // Sinkronkan isi kolom cari dengan warga terpilih (saat awal edit mode atau berubah dari luar)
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

    const found = pendudukList.find((p) => p.id === selectedId);
    if (found && (prevSelectedId !== selectedId || !hasHydratedInitialRef.current)) {
      hasHydratedInitialRef.current = true;
      setSearch(found.nik);
      setOpen(false);
    }
  }, [selectedId, pendudukList]);

  const scopedBaseList = React.useMemo(() => {
    if (strictRwId) {
      return pendudukList.filter((p) => p.rw_id === strictRwId);
    }
    return pendudukList;
  }, [pendudukList, strictRwId]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = search.replace(/\D/g, "");

    // Saat kolom cari kosong atau persis sama dengan NIK warga yang sedang terpilih,
    // tampilkan daftar sesuai filter RW/RT agar user masih bisa memilih warga lain.
    const selectedItem = selectedId
      ? pendudukList.find((p) => p.id === selectedId)
      : undefined;
    const isExactSelectedText =
      Boolean(selectedItem) && q === selectedItem!.nik.toLowerCase();

    if (!q || isExactSelectedText) {
      return scopedBaseList.filter((p) => {
        if (!strictRwId && rwId && p.rw_id !== rwId) return false;
        if (rtId && p.rt_id !== rtId) return false;
        return true;
      });
    }

    // Saat user aktif mengetik NIK/nama baru, cari di seluruh daftar agar NIK RW/RT lain tetap muncul.
    return scopedBaseList.filter((p) => {
      const nikLower = p.nik.toLowerCase();
      const nikDigits = p.nik.replace(/\D/g, "");
      return (
        nikLower.includes(q) ||
        p.nama.toLowerCase().includes(q) ||
        (qDigits.length >= 2 && nikDigits.includes(qDigits))
      );
    });
  }, [scopedBaseList, strictRwId, rwId, rtId, search, selectedId, pendudukList]);

  const selectOptions = React.useMemo(() => {
    if (!selectedId) return filtered;
    if (filtered.some((p) => p.id === selectedId)) return filtered;
    const selectedItem = pendudukList.find((p) => p.id === selectedId);
    return selectedItem ? [selectedItem, ...filtered] : filtered;
  }, [filtered, selectedId, pendudukList]);

  const handlePick = (warga: PendudukDto) => {
    setSearch(warga.nik);
    setOpen(false);
    onSelect(warga);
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
      const exactMatch = scopedBaseList.find(
        (p) => p.nik.replace(/\D/g, "") === nextDigits
      );
      if (exactMatch) {
        setSearch(exactMatch.nik);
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
            aria-label="Bersihkan pencarian warga"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {open && search.trim().length > 0 && (
          <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-border bg-white shadow-lg">
            {filtered.length === 0 ? (
              <div className="px-3 py-2.5 text-xs text-muted-foreground">
                Tidak ada warga ditemukan untuk kata kunci ini.
              </div>
            ) : (
              <ul className="divide-y divide-border/60 py-1">
                {filtered.slice(0, 8).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handlePick(item);
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-primary/10 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-foreground">
                          {item.nik}
                        </div>
                        <div className="truncate text-muted-foreground">
                          {item.nama}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        RW {item.rw_no}/RT {item.rt_no}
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
          const pid = e.target.value;
          if (!pid) {
            setSearch("");
            setOpen(false);
            onClear();
            return;
          }
          const found = pendudukList.find((p) => p.id === pid);
          if (found) {
            setSearch(found.nik);
            setOpen(false);
            onSelect(found);
          }
        }}
      >
        <option value="">
          {emptyOptionLabel} ({filtered.length} ditemukan)
        </option>
        {selectOptions.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nik} — {p.nama} (RW {p.rw_no}/RT {p.rt_no})
          </option>
        ))}
      </Select>
    </div>
  );
}
