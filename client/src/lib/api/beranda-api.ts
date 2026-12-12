"use client";

import { useQuery } from "@tanstack/react-query";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch } from "./http";

export interface BerandaNotifikasiDto {
  id: string;
  role_tujuan: RoleCode;
  judul: string;
  pesan: string;
  dibaca: boolean;
  tautan: string | null;
  dibuat_pada: string;
}

export interface BerandaDto {
  role: RoleCode;
  kpi: Record<string, string | number>;
  notifikasi: BerandaNotifikasiDto[];
}

export const BERANDA_QUERY_KEY = ["beranda"] as const;

export function useBeranda() {
  return useQuery({
    queryKey: BERANDA_QUERY_KEY,
    queryFn: async () => {
      const res = await apiFetch<BerandaDto>("/beranda", { method: "GET" });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}
