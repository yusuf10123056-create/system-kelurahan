"use client";

import { useQuery } from "@tanstack/react-query";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch } from "./http";

export interface AuditLogDto {
  id: string;
  waktu: string;
  user_id: string;
  pengguna: string;
  role: RoleCode | string;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  keterangan: string;
}

export const AUDIT_LOG_QUERY_KEY = ["audit-log"] as const;

export function useAuditLogList(params?: { q?: string; aksi?: string }) {
  return useQuery({
    queryKey: [...AUDIT_LOG_QUERY_KEY, params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<AuditLogDto[]>("/audit-log", {
        method: "GET",
        query: {
          q: params?.q || undefined,
          aksi: params?.aksi && params.aksi !== "ALL" ? params.aksi : undefined,
          all: "true",
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}
