"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch } from "./http";
import { BERANDA_QUERY_KEY } from "./beranda-api";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface RencanaDto {
  id: string;
  jenis: "PROGRAM_KERJA" | "RENCANA_GIAT";
  parent_id: string | null;
  tahun: number;
  bidang_role_kode: RoleCode;
  bidang: string;
  nama: string;
  penanggung_jawab: string;
  anggaran: number;
  lokasi_rw_id: string | null;
  lokasi_rw_no: string | null;
  lokasi_rt_id: string | null;
  lokasi_rt_no: string | null;
  lokasi_teks: string;
  tgl_mulai: string | null;
  tgl_selesai: string | null;
  status: "DRAF" | "DIAJUKAN" | "DIVERIFIKASI" | "REVISI" | "DISETUJUI" | "DITOLAK";
  dibuat_oleh: string;
  dibuat_oleh_nama: string | null;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface RencanaRiwayatDto {
  id: string;
  rencana_id: string;
  dari_status: string;
  ke_status: string;
  oleh: string;
  catatan: string | null;
  waktu: string;
}

export const RENCANA_QUERY_KEY = ["rencana"] as const;

export function useRencanaList(params: {
  jenis?: "PROGRAM_KERJA" | "RENCANA_GIAT";
  status?: string;
  rw_id?: string;
  rt_id?: string;
  q?: string;
  mine?: boolean;
  all?: boolean;
}) {
  return useQuery({
    queryKey: [...RENCANA_QUERY_KEY, params],
    queryFn: async () => {
      const res = await apiFetch<RencanaDto[]>("/rencana", {
        method: "GET",
        query: {
          jenis: params.jenis,
          status: params.status && params.status !== "ALL" ? params.status : undefined,
          rw_id: params.rw_id || undefined,
          rt_id: params.rt_id || undefined,
          q: params.q || undefined,
          mine: params.mine ? "true" : undefined,
          all: params.all ? "true" : "true",
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useRencanaRiwayat(rencanaId: string | null) {
  return useQuery({
    queryKey: [...RENCANA_QUERY_KEY, "riwayat", rencanaId],
    enabled: Boolean(rencanaId),
    queryFn: async () => {
      const res = await apiFetch<RencanaRiwayatDto[]>(
        `/rencana/${rencanaId}/riwayat`,
        { method: "GET" }
      );
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateRencana() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      jenis: "PROGRAM_KERJA" | "RENCANA_GIAT";
      parent_id?: string | null;
      tahun: number;
      nama: string;
      penanggung_jawab: string;
      anggaran: number;
      lokasi_rw_id?: string | null;
      lokasi_rt_id?: string | null;
      lokasi_teks?: string;
    }) =>
      apiFetch<RencanaDto>("/rencana", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RENCANA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateRencana() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      parent_id?: string | null;
      tahun: number;
      nama: string;
      penanggung_jawab: string;
      anggaran: number;
      lokasi_rw_id?: string | null;
      lokasi_rt_id?: string | null;
      lokasi_teks?: string;
    }) => {
      const { id, ...body } = vars;
      return apiFetch<RencanaDto>(`/rencana/${id}`, {
        method: "PUT",
        body,
      });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RENCANA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteRencana() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/rencana/${id}`, {
        method: "DELETE",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RENCANA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useAjukanRencana() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<RencanaDto>(`/rencana/${id}/ajukan`, {
        method: "POST",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RENCANA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useVerifikasiRencana() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      aksi: "verifikasi" | "kembalikan";
      catatan?: string;
    }) =>
      apiFetch<RencanaDto>(`/rencana/${vars.id}/${vars.aksi}`, {
        method: "POST",
        body: { catatan: vars.catatan },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RENCANA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useRencanaDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      aksi: "setujui" | "revisi" | "tolak";
      catatan?: string;
    }) =>
      apiFetch<RencanaDto>(`/rencana/${vars.id}/${vars.aksi}`, {
        method: "POST",
        body: { catatan: vars.catatan },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RENCANA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}
