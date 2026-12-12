"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./http";
import { BERANDA_QUERY_KEY } from "./beranda-api";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface KeluargaDto {
  id: string;
  no_kk: string;
  rt_id: string;
  rw_id: string;
  rw_no: string;
  rt_no: string;
  alamat: string;
  tgl_kk: string;
  kepala_nama: string | null;
  jumlah_anggota: number;
}

export interface PendudukDto {
  id: string;
  nik: string;
  keluarga_id: string;
  no_kk: string;
  tgl_kk: string;
  alamat: string;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  no_urut: number;
  kepala_nama: string;
  nama: string;
  hubungan_id: string;
  hubungan_nama: string;
  is_kepala: boolean;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_id: string;
  status_kawin_nama: string;
  tgl_kawin: string | null;
  agama_id: string;
  agama_nama: string;
  etnis_id: string | null;
  etnis_nama: string | null;
  pendidikan_id: string;
  pendidikan_nama: string;
  status_sekolah: "TIDAK_BELUM" | "SEDANG" | "TAMAT";
  pekerjaan_id: string;
  pekerjaan_nama: string;
  gol_darah_id: string | null;
  gol_darah_nama: string | null;
  disabilitas_id: string | null;
  disabilitas_nama: string | null;
  nama_ayah: string;
  nama_ibu: string;
  kewarganegaraan: "WNI" | "WNI_KET" | "WNA";
  tgl_mulai_tinggal: string | null;
  tgl_pindah: string | null;
  status_penduduk: "AKTIF" | "PINDAH" | "MENINGGAL";
  tgl_update: string;
}

export interface PendudukSementaraDto {
  id: string;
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
  kedudukan: string;
  asal_daerah: string;
  kategori_asal: "DALAM_KOTA" | "LUAR_KOTA_JABAR" | "LUAR_JABAR";
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  alamat_tujuan: string;
  mulai_tinggal: string;
  selesai_tinggal: string | null;
  maksud_tujuan: string;
  dokumentasi_url: string | null;
  kontak: string;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface MutasiDto {
  id: string;
  penduduk_id: string;
  nik: string;
  nama: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_nama: string;
  agama_nama: string;
  pendidikan_nama: string;
  pekerjaan_nama: string;
  hubungan_nama: string;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  alamat: string;
  jenis: "LAHIR" | "MATI" | "PINDAH" | "DATANG";
  tgl_perubahan: string;
  keterangan: string | null;
  dibuat_pada: string;
}

export function useKeluargaList() {
  return useQuery({
    queryKey: ["keluarga"],
    queryFn: async () => {
      const res = await apiFetch<KeluargaDto[]>("/keluarga", { method: "GET" });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function usePendudukList(params?: {
  q?: string;
  rw_id?: string;
  rt_id?: string;
  status_penduduk?: string;
}) {
  return useQuery({
    queryKey: ["penduduk", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<PendudukDto[]>("/penduduk", {
        method: "GET",
        query: {
          q: params?.q || undefined,
          rw_id: params?.rw_id || undefined,
          rt_id: params?.rt_id || undefined,
          status_penduduk: params?.status_penduduk || undefined,
          all: "true",
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreatePenduduk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<PendudukDto>("/penduduk", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["penduduk"] });
        await qc.invalidateQueries({ queryKey: ["keluarga"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdatePenduduk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<PendudukDto>(`/penduduk/${id}`, { method: "PUT", body });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["penduduk"] });
        await qc.invalidateQueries({ queryKey: ["keluarga"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeletePenduduk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/penduduk/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["penduduk"] });
        await qc.invalidateQueries({ queryKey: ["keluarga"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function usePendudukSementaraList(params?: {
  q?: string;
  rw_id?: string;
  rt_id?: string;
}) {
  return useQuery({
    queryKey: ["penduduk-sementara", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<PendudukSementaraDto[]>(
        "/penduduk-sementara",
        {
          method: "GET",
          query: {
            q: params?.q || undefined,
            rw_id: params?.rw_id || undefined,
            rt_id: params?.rt_id || undefined,
          },
        }
      );
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreatePendudukSementara() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<PendudukSementaraDto>("/penduduk-sementara", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["penduduk-sementara"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdatePendudukSementara() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string } & Record<string, unknown>) => {
      const { id, ...body } = vars;
      return apiFetch<PendudukSementaraDto>(`/penduduk-sementara/${id}`, {
        method: "PUT",
        body,
      });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["penduduk-sementara"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeletePendudukSementara() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/penduduk-sementara/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["penduduk-sementara"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useMutasiList(params?: {
  q?: string;
  rw_id?: string;
  rt_id?: string;
  jenis?: string;
}) {
  return useQuery({
    queryKey: ["mutasi-penduduk", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<MutasiDto[]>("/mutasi-penduduk", {
        method: "GET",
        query: {
          q: params?.q || undefined,
          rw_id: params?.rw_id || undefined,
          rt_id: params?.rt_id || undefined,
          jenis: params?.jenis && params.jenis !== "ALL" ? params.jenis : undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateMutasi() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<MutasiDto>("/mutasi-penduduk", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["mutasi-penduduk"] });
        await qc.invalidateQueries({ queryKey: ["penduduk"] });
        await qc.invalidateQueries({ queryKey: ["keluarga"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteMutasi() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/mutasi-penduduk/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["mutasi-penduduk"] });
        await qc.invalidateQueries({ queryKey: ["penduduk"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}
