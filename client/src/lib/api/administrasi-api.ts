"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./http";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface LayananDto {
  id: string;
  kategori: "ADMINDUK" | "CAPIL" | "PERTANAHAN";
  jenis_layanan_id: string;
  jenis_layanan_nama: string;
  no_registrasi: string;
  pemohon_penduduk_id: string | null;
  nik_pemohon: string;
  nama_pemohon: string;
  nama_pelapor: string | null;
  terkait_penduduk_id: string | null;
  nik_terkait: string | null;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  luas_tanah_m2: number | null;
  perihal: string | null;
  status: "PROSES" | "SELESAI" | "DITOLAK";
  tgl_masuk: string;
  tgl_selesai: string | null;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface BukuKejadianDto {
  id: string;
  tanggal: string;
  jam: string;
  lokasi: string;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  jenis_kejadian_id: string;
  jenis_kejadian_nama: string;
  asal_kejadian: string | null;
  korban_jiwa: string | null;
  kerugian_kekayaan: string | null;
  upaya_penanggulangan: string;
  dokumentasi_url: string | null;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface ProyekDto {
  id: string;
  tahun: number;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  jenis_proyek: string;
  ukuran: string;
  sifat_proyek: "BARU" | "REHAB" | "PERLUASAN";
  apbd_prov: number;
  apbd_kota: number;
  swadaya: number;
  total_biaya: number;
  keterangan: string | null;
  dibuat_pada: string;
  diubah_pada: string;
}

export function useLayananList(params?: {
  kategori?: "ADMINDUK" | "CAPIL" | "PERTANAHAN";
  q?: string;
  rw_id?: string;
  rt_id?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ["layanan", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<LayananDto[]>("/layanan", {
        method: "GET",
        query: {
          kategori: params?.kategori,
          q: params?.q || undefined,
          rw_id: params?.rw_id || undefined,
          rt_id: params?.rt_id || undefined,
          status:
            params?.status && params.status !== "ALL"
              ? params.status
              : undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateLayanan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<LayananDto>("/layanan", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["layanan"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateLayanan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<LayananDto>(`/layanan/${id}`, { method: "PUT", body });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["layanan"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteLayanan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/layanan/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["layanan"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useBukuKejadianList(params?: {
  q?: string;
  rw_id?: string;
  rt_id?: string;
}) {
  return useQuery({
    queryKey: ["buku-kejadian", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<BukuKejadianDto[]>("/buku-kejadian", {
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

export function useCreateBukuKejadian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<BukuKejadianDto>("/buku-kejadian", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["buku-kejadian"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateBukuKejadian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<BukuKejadianDto>(`/buku-kejadian/${id}`, {
        method: "PUT",
        body,
      });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["buku-kejadian"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteBukuKejadian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/buku-kejadian/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["buku-kejadian"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useProyekList(params?: {
  q?: string;
  rw_id?: string;
  rt_id?: string;
  tahun?: number;
}) {
  return useQuery({
    queryKey: ["proyek", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<ProyekDto[]>("/proyek", {
        method: "GET",
        query: {
          q: params?.q || undefined,
          rw_id: params?.rw_id || undefined,
          rt_id: params?.rt_id || undefined,
          tahun: params?.tahun,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateProyek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<ProyekDto>("/proyek", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["proyek"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateProyek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<ProyekDto>(`/proyek/${id}`, { method: "PUT", body });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["proyek"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteProyek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/proyek/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["proyek"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}
