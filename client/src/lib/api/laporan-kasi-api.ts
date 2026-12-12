"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch } from "./http";
import { BERANDA_QUERY_KEY } from "./beranda-api";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface LaporanKasiDto {
  id: string;
  seksi_id: RoleCode;
  role_kode: RoleCode;
  jenis: string;
  periode: string;
  ringkasan: string;
  file_url: string | null;
  status: "DRAF" | "DIKIRIM" | "DITERIMA" | "DIKEMBALIKAN";
  catatan_lurah: string | null;
  dibuat_pada: string;
  diubah_pada: string;
}

export const LAPORAN_KASI_QUERY_KEY = ["laporan-kasi"] as const;

export function useLaporanKasiList(params?: { role_kode?: RoleCode }) {
  return useQuery({
    queryKey: [...LAPORAN_KASI_QUERY_KEY, params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<LaporanKasiDto[]>("/laporan-kasi", {
        method: "GET",
        query: {
          role_kode: params?.role_kode,
          all: "true",
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateLaporan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      jenis: string;
      periode: string;
      ringkasan: string;
      file_url?: string | null;
    }) =>
      apiFetch<LaporanKasiDto>("/laporan-kasi", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: LAPORAN_KASI_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useKirimLaporan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<LaporanKasiDto>(`/laporan-kasi/${id}/kirim`, {
        method: "POST",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: LAPORAN_KASI_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useTerimaLaporan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<LaporanKasiDto>(`/laporan-kasi/${id}/terima`, {
        method: "POST",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: LAPORAN_KASI_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useKembalikanLaporan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; catatan_lurah: string }) =>
      apiFetch<LaporanKasiDto>(`/laporan-kasi/${vars.id}/kembalikan`, {
        method: "POST",
        body: { catatan_lurah: vars.catatan_lurah },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: LAPORAN_KASI_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}
