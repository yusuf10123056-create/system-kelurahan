"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./http";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";
import { MASTER_READINESS_KEY } from "./wilayah-api";

export type MasterSlug =
  | "agama"
  | "mata-pencaharian"
  | "pekerjaan"
  | "pendidikan"
  | "hubungan-keluarga"
  | "status-perkawinan"
  | "golongan-darah"
  | "etnis"
  | "disabilitas"
  | "jenis-layanan"
  | "jenis-kejadian"
  | "jabatan-pengurus"
  | "seksi-kepengurusan"
  | "jenis-usaha-ekonomi";

export interface MasterItemDto {
  id: string;
  nama: string;
  aktif: boolean;
  urutan: number | null;
  used_count: number;
  jenjang?: "PRA" | "DASAR" | "MENENGAH" | "TINGGI" | null;
  kelompok?: "FISIK" | "MENTAL" | null;
  kategori?: "ADMINDUK" | "CAPIL" | "PERTANAHAN" | null;
  tingkat?: "RW" | "RT" | "KEDUANYA" | null;
  mata_pencaharian_id?: string | null;
  mata_pencaharian_nama?: string | null;
  is_kepala?: boolean;
  dibuat_pada: string;
  diubah_pada: string;
}

export type MasterReadinessDto = Record<
  | "rw"
  | "rt"
  | "agama"
  | "mata_pencaharian"
  | "pekerjaan"
  | "pendidikan"
  | "hubungan_keluarga"
  | "status_kawin"
  | "gol_darah"
  | "etnis"
  | "disabilitas"
  | "jenis_layanan"
  | "jenis_kejadian"
  | "jabatan_pengurus"
  | "seksi_kepengurusan",
  boolean
>;

export function useMasterReadiness() {
  return useQuery({
    queryKey: MASTER_READINESS_KEY,
    queryFn: async () => {
      const res = await apiFetch<MasterReadinessDto>("/master/readiness", {
        method: "GET",
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useMasterList(
  slug: MasterSlug,
  params?: { q?: string; aktif?: boolean; enabled?: boolean }
) {
  return useQuery({
    queryKey: ["master", slug, { q: params?.q ?? "", aktif: params?.aktif }],
    enabled: params?.enabled ?? true,
    queryFn: async () => {
      const res = await apiFetch<MasterItemDto[]>(`/master/${slug}`, {
        method: "GET",
        query: {
          q: params?.q || undefined,
          aktif: params?.aktif !== undefined ? String(params.aktif) : undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateMaster(slug: MasterSlug) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<MasterItemDto>(`/master/${slug}`, {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["master", slug] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateMaster(slug: MasterSlug) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<MasterItemDto>(`/master/${slug}/${id}`, {
        method: "PUT",
        body,
      });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["master", slug] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useToggleMasterStatus(slug: MasterSlug) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; aktif: boolean }) =>
      apiFetch<MasterItemDto>(`/master/${slug}/${vars.id}/status`, {
        method: "PATCH",
        body: { aktif: vars.aktif },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["master", slug] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteMaster(slug: MasterSlug) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/master/${slug}/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["master", slug] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useSeedStandardMaster(slug: MasterSlug) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ added: number; skipped: number }>(
        `/master/${slug}/seed-standar`,
        { method: "POST" }
      ),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["master", slug] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}
