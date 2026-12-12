"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch } from "./http";
import { BERANDA_QUERY_KEY } from "./beranda-api";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface SuratKeluarDto {
  id: string;
  tahun: number;
  nomor_urut: number;
  no_agenda: string;
  nomor_surat: string;
  tanggal: string;
  tujuan_instansi: string;
  perihal: string;
  sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
  pembuat_seksi: RoleCode;
  file_url: string | null;
  status:
    | "DRAF"
    | "MENUNGGU_PERSETUJUAN"
    | "DISETUJUI"
    | "TERKIRIM"
    | "DITOLAK";
  dibuat_pada: string;
  diubah_pada: string;
}

export const SURAT_KELUAR_QUERY_KEY = ["surat-keluar"] as const;

export function useSuratKeluarList(params?: { q?: string; status?: string }) {
  return useQuery({
    queryKey: [...SURAT_KELUAR_QUERY_KEY, params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<SuratKeluarDto[]>("/surat-keluar", {
        method: "GET",
        query: {
          q: params?.q || undefined,
          status: params?.status || undefined,
          all: "true",
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateSuratKeluar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      nomor_surat: string;
      pembuat_seksi: "SEKEL" | "KASI_PEM" | "KASI_EKBANG" | "KASI_KESOS";
      tujuan_instansi: string;
      perihal: string;
      sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
    }) =>
      apiFetch<SuratKeluarDto>("/surat-keluar", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: SURAT_KELUAR_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useMarkSuratKeluarSent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<SuratKeluarDto>(`/surat-keluar/${id}/terkirim`, {
        method: "POST",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: SURAT_KELUAR_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteSuratKeluar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/surat-keluar/${id}`, {
        method: "DELETE",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: SURAT_KELUAR_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useSuratKeluarDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; aksi: "setujui" | "tolak" }) =>
      apiFetch<SuratKeluarDto>(`/surat-keluar/${vars.id}/${vars.aksi}`, {
        method: "POST",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: SURAT_KELUAR_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
      }
    },
  });
}
