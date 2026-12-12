"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

export interface FilterQueryState {
  q: string;
  rw: string;
  rt: string;
  page: number;
}

interface FilterBarProps {
  searchPlaceholder?: string;
  showRwFilter?: boolean;
  showRtFilter?: boolean;
  extraSlot?: React.ReactNode;
  onFilterChange?: (state: FilterQueryState) => void;
}

function FilterBarInner({
  searchPlaceholder = "Cari data...",
  showRwFilter = true,
  showRtFilter = true,
  extraSlot,
  onFilterChange,
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Catatan 3: dropdown filter menampilkan semua RW & RT (termasuk nonaktif)
  const { data: allRw = [] } = useRwList({ all: true });
  const { data: allRt = [] } = useRtList({ all: true });

  const sortedRw = React.useMemo(
    () =>
      [...allRw].sort((a, b) =>
        a.no.localeCompare(b.no, undefined, { numeric: true })
      ),
    [allRw]
  );

  const qParam = searchParams.get("q") ?? "";
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";
  const pageRaw = Number(searchParams.get("page") ?? "1");
  const pageParam = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;

  const [searchInput, setSearchInput] = React.useState(qParam);
  const onFilterChangeRef = React.useRef(onFilterChange);

  React.useEffect(() => {
    onFilterChangeRef.current = onFilterChange;
  }, [onFilterChange]);

  React.useEffect(() => {
    onFilterChangeRef.current?.({
      q: qParam,
      rw: rwParam,
      rt: rtParam,
      page: pageParam,
    });
  }, [qParam, rwParam, rtParam, pageParam]);

  const filteredRt = React.useMemo(() => {
    if (!rwParam) return [];
    return allRt
      .filter((rt) => rt.rw_id === rwParam)
      .sort((a, b) => a.no.localeCompare(b.no, undefined, { numeric: true }));
  }, [allRt, rwParam]);

  const updateUrlParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v) {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Debounce pencarian agar URL tidak terlalu sering terganti tiap ketikan
  React.useEffect(() => {
    if (searchInput.trim() === qParam) return;
    const timer = setTimeout(() => {
      updateUrlParams({
        q: searchInput.trim() || null,
        page: "1",
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, qParam, updateUrlParams]);

  const handleRwChange = (nextRw: string) => {
    updateUrlParams({
      rw: nextRw || null,
      rt: null, // Reset RT saat RW berubah
      page: "1", // Reset page ke 1
    });
  };

  const handleRtChange = (nextRt: string) => {
    updateUrlParams({
      rt: nextRt || null,
      page: "1", // Reset page ke 1
    });
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {/* Input Pencarian */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-10 pr-9"
              aria-label={searchPlaceholder}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  updateUrlParams({ q: null, page: "1" });
                }}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-surface-muted hover:text-foreground cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Dropdown RW */}
          {showRwFilter && (
            <div className="w-full md:w-44">
              <Select
                value={rwParam}
                onChange={(e) => handleRwChange(e.target.value)}
                aria-label="Filter RW"
              >
                <option value="">Semua RW</option>
                {sortedRw.map((rw) => (
                  <option key={rw.id} value={rw.id}>
                    RW {rw.no}
                    {!rw.aktif ? " (Nonaktif)" : ""}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {/* Dropdown RT Cascading */}
          {showRtFilter && (
            <div className="w-full md:w-44">
              <Select
                value={rtParam}
                onChange={(e) => handleRtChange(e.target.value)}
                disabled={!rwParam}
                aria-label="Filter RT"
              >
                <option value="">Semua RT</option>
                {filteredRt.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    RT {rt.no}
                    {!rt.aktif ? " (Nonaktif)" : ""}
                  </option>
                ))}
              </Select>
            </div>
          )}

          {/* Slot Filter Tambahan */}
          {extraSlot && <div className="flex items-center gap-2">{extraSlot}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

export function FilterBar(props: FilterBarProps) {
  return (
    <React.Suspense
      fallback={
        <Card>
          <CardContent className="p-4">
            <div className="h-10 animate-pulse rounded-[10px] bg-surface-muted" />
          </CardContent>
        </Card>
      }
    >
      <FilterBarInner {...props} />
    </React.Suspense>
  );
}
