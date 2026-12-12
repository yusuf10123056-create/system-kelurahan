"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Hook filter & pagination terkendali melalui query parameter URL (`q`, `rw`, `rt`, `page`).
 * Menghindari duplikasi logika pagination di seluruh komponen tabel.
 */
export function useUrlPagination() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const qParam = searchParams.get("q") ?? "";
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";
  const pageRaw = Number(searchParams.get("page") ?? "1");
  const pageParam =
    Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;

  const handlePageChange = React.useCallback(
    (nextPage: number) => {
      if (nextPage === pageParam) return;
      const next = new URLSearchParams(searchParams.toString());
      next.set("page", String(nextPage));
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pageParam, pathname, router, searchParams]
  );

  return {
    qParam,
    rwParam,
    rtParam,
    pageParam,
    handlePageChange,
  };
}
