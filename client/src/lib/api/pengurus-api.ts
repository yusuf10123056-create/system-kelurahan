"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./http";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface SkKepengurusanDto {
  id: string;
  rw_id: string;
  rw_no: string;
  rt_id: string | null;
  penerbit: string;
  nomor: string;
  tanggal: string;
  masa_bakti_mulai: string;
  masa_bakti_akhir: string;
  file_url: string | null;
  pengurus_count: number;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface PengurusDto {
  id: string;
  rw_id: string;
  rw_no: string;
  rt_id: string | null;
  rt_no: string | null;
  nama: string;
  jabatan_id: string;
  jabatan_nama: string;
  seksi_id: string | null;
  seksi_nama: string | null;
  jenis_kelamin: "L" | "P";
  kontak: string;
  alamat: string;
  sk_id: string | null;
  sk_nomor: string | null;
  sk_tanggal: string | null;
  sk_masa_bakti_mulai: string | null;
  sk_masa_bakti_akhir: string | null;
  aktif: boolean;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface LinmasDto {
  id: string;
  rw_id: string;
  rw_no: string;
  rt_id: string | null;
  rt_no: string | null;
  penduduk_id: string | null;
  nik: string | null;
  nama: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_id: string;
  status_kawin_nama: string;
  agama_id: string;
  agama_nama: string;
  pendidikan_id: string;
  pendidikan_nama: string;
  pekerjaan_id: string;
  pekerjaan_nama: string;
  alamat: string;
  jabatan: string;
  masa_bakti_akhir: string;
  foto_url: string | null;
  kontak: string | null;
  aktif: boolean;
  dibuat_pada: string;
  diubah_pada: string;
}

export function useSkKepengurusanList() {
  return useQuery({
    queryKey: ["sk-kepengurusan"],
    queryFn: async () => {
      const res = await apiFetch<SkKepengurusanDto[]>("/sk-kepengurusan", {
        method: "GET",
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateSkKepengurusan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<SkKepengurusanDto>("/sk-kepengurusan", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["sk-kepengurusan"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateSkKepengurusan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<SkKepengurusanDto>(`/sk-kepengurusan/${id}`, {
        method: "PUT",
        body,
      });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["sk-kepengurusan"] });
        await qc.invalidateQueries({ queryKey: ["pengurus"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteSkKepengurusan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/sk-kepengurusan/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["sk-kepengurusan"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function usePengurusList(params?: {
  tingkat?: "RW" | "RT";
  rw_id?: string;
  rt_id?: string;
  q?: string;
}) {
  return useQuery({
    queryKey: ["pengurus", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<PengurusDto[]>("/pengurus", {
        method: "GET",
        query: {
          tingkat: params?.tingkat,
          rw_id: params?.rw_id || undefined,
          rt_id: params?.rt_id || undefined,
          q: params?.q || undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreatePengurus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<PengurusDto>("/pengurus", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["pengurus"] });
        await qc.invalidateQueries({ queryKey: ["sk-kepengurusan"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdatePengurus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<PengurusDto>(`/pengurus/${id}`, { method: "PUT", body });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["pengurus"] });
        await qc.invalidateQueries({ queryKey: ["sk-kepengurusan"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeletePengurus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/pengurus/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["pengurus"] });
        await qc.invalidateQueries({ queryKey: ["sk-kepengurusan"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useLinmasList(params?: {
  q?: string;
  rw_id?: string;
  rt_id?: string;
}) {
  return useQuery({
    queryKey: ["linmas", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<LinmasDto[]>("/linmas", {
        method: "GET",
        query: {
          q: params?.q || undefined,
          rw_id: params?.rw_id || undefined,
          rt_id: params?.rt_id || undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateLinmas() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<LinmasDto>("/linmas", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["linmas"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateLinmas() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<LinmasDto>(`/linmas/${id}`, { method: "PUT", body });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["linmas"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteLinmas() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/linmas/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["linmas"] });
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}
