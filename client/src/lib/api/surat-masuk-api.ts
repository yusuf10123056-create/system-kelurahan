"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch } from "./http";
import { BERANDA_QUERY_KEY } from "./beranda-api";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface DisposisiDto {
  id: string;
  surat_id: string;
  dari_user_id: string;
  dari_user: string;
  kepada_seksi: RoleCode;
  instruksi: string;
  batas_waktu: string | null;
  status: "MENUNGGU" | "SELESAI";
  catatan_tindak_lanjut: string | null;
  dibuat_pada: string;
}

export interface SuratMasukDto {
  id: string;
  tahun: number;
  nomor_urut: number;
  no_agenda: string;
  nomor_surat: string;
  tgl_surat: string;
  tgl_diterima: string;
  asal_instansi: string;
  perihal: string;
  sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
  file_url: string | null;
  status_disposisi:
    | "DITERIMA"
    | "MENUNGGU_DISPOSISI"
    | "DIDISPOSISIKAN"
    | "SELESAI";
  disposisi_count: number;
  disposisi: DisposisiDto[];
  dibuat_pada: string;
  diubah_pada: string;
}

export const SURAT_MASUK_QUERY_KEY = ["surat-masuk"] as const;

export function useSuratMasukList(params?: { q?: string; status_disposisi?: string }) {
  return useQuery({
    queryKey: [...SURAT_MASUK_QUERY_KEY, params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<SuratMasukDto[]>("/surat-masuk", {
        method: "GET",
        query: {
          q: params?.q || undefined,
          status_disposisi: params?.status_disposisi || undefined,
          all: "true",
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateSuratMasuk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      nomor_surat: string;
      tgl_surat: string;
      asal_instansi: string;
      perihal: string;
      sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
    }) =>
      apiFetch<SuratMasukDto>("/surat-masuk", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: SURAT_MASUK_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteSuratMasuk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/surat-masuk/${id}`, {
        method: "DELETE",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: SURAT_MASUK_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useCreateDisposisi() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      suratId: string;
      kepada_seksi: Array<"KASI_PEM" | "KASI_EKBANG" | "KASI_KESOS">;
      instruksi: string;
      batas_waktu?: string;
    }) =>
      apiFetch<SuratMasukDto>(`/surat-masuk/${vars.suratId}/disposisi`, {
        method: "POST",
        body: {
          kepada_seksi: vars.kepada_seksi,
          instruksi: vars.instruksi,
          batas_waktu: vars.batas_waktu || undefined,
        },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: SURAT_MASUK_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
      }
    },
  });
}
