"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch } from "./http";
import { BERANDA_QUERY_KEY } from "./beranda-api";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface PotensiPeriodeDto {
  id: string;
  tahun: number;
  semester: 1 | 2;
  status: "TERBUKA" | "DIKUNCI";
  dikunci_oleh: string | null;
  dikunci_oleh_nama: string | null;
  dikunci_pada: string | null;
  filled_slots: number;
  total_slots: number;
  persen: number;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface IndikatorKatalogDto {
  id: string;
  kode: string;
  bab: string;
  subbab: string;
  subbab_kode: string;
  label: string;
  satuan: string;
  tipe_input: "NUMBER" | "ENUM" | "TEXT";
  opsi_enum: string[];
  komponen: string[];
  owner_seksi: RoleCode;
  sumber: "INPUT" | "TURUNAN";
  urutan: number;
  aktif: boolean;
}

export interface PotensiNilaiBundleDto {
  periode: PotensiPeriodeDto | null;
  nilai: Array<{
    id: string;
    periode_id: string;
    rw_id: string;
    rt_id: string;
    indikator_id: string;
    komponen_id: string;
    komponen: string;
    nilai_num?: number;
    nilai_text?: string;
  }>;
  turunan: {
    sk_rw: Array<{ rw_id: string }>;
    pengurus_rw: Array<{ rw_id: string }>;
    pengurus_rt: Array<{ rw_id: string; rt_id: string | null }>;
    linmas: Array<{ rw_id: string; rt_id: string | null }>;
  };
}

export function usePotensiPeriodeList() {
  return useQuery({
    queryKey: ["potensi", "periode"],
    queryFn: async () => {
      const res = await apiFetch<PotensiPeriodeDto[]>("/potensi/periode", {
        method: "GET",
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreatePotensiPeriode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      tahun: number;
      semester: 1 | 2;
      salin_dari_sebelumnya?: boolean;
    }) =>
      apiFetch<PotensiPeriodeDto>("/potensi/periode", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useTogglePotensiPeriodeLock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; aksi: "kunci" | "buka" }) =>
      apiFetch<PotensiPeriodeDto>(`/potensi/periode/${vars.id}/${vars.aksi}`, {
        method: "POST",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: BERANDA_QUERY_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function usePotensiKatalog(params?: {
  include_nonaktif?: boolean;
  q?: string;
  owner_seksi?: string;
}) {
  return useQuery({
    queryKey: ["potensi", "katalog", params ?? {}],
    queryFn: async () => {
      const res = await apiFetch<IndikatorKatalogDto[]>("/potensi/katalog", {
        method: "GET",
        query: {
          include_nonaktif: params?.include_nonaktif ? "true" : undefined,
          q: params?.q || undefined,
          owner_seksi:
            params?.owner_seksi && params.owner_seksi !== "ALL"
              ? params.owner_seksi
              : undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useSeedKatalogStandar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ added: number; skipped: number }>("/potensi/katalog/seed-standar", {
        method: "POST",
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useCreateIndikator() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      kode: string;
      owner_seksi: "KASI_PEM" | "KASI_EKBANG" | "KASI_KESOS";
      bab?: string;
      subbab: string;
      label: string;
      satuan?: string;
      komponen: string[];
    }) =>
      apiFetch<IndikatorKatalogDto>("/potensi/katalog", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateIndikator() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      id: string;
      kode: string;
      owner_seksi: "KASI_PEM" | "KASI_EKBANG" | "KASI_KESOS";
      bab?: string;
      subbab: string;
      label: string;
      satuan?: string;
      komponen: string[];
    }) => {
      const { id, ...body } = vars;
      return apiFetch<IndikatorKatalogDto>(`/potensi/katalog/${id}`, {
        method: "PUT",
        body,
      });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useToggleIndikatorStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; aktif: boolean }) =>
      apiFetch<IndikatorKatalogDto>(`/potensi/katalog/${vars.id}/status`, {
        method: "PATCH",
        body: { aktif: vars.aktif },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["potensi"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpsertPotensiNilai() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      periode_id: string;
      rt_id: string;
      indikator_id: string;
      komponen: string;
      nilai_num?: number | null;
      nilai_text?: string | null;
    }) =>
      apiFetch<{ cleared: boolean; id?: string }>("/potensi/nilai", {
        method: "PUT",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["potensi", "nilai"] });
        await qc.invalidateQueries({ queryKey: ["potensi", "periode"] });
      }
    },
  });
}

export function useLogPotensiAudit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (keterangan: string) =>
      apiFetch<{ ok: true }>("/potensi/audit", {
        method: "POST",
        body: { keterangan },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function usePotensiNilai(params: {
  periode_id?: string;
  rw_id?: string;
  rt_id?: string;
}) {
  return useQuery({
    queryKey: ["potensi", "nilai", params],
    queryFn: async () => {
      const res = await apiFetch<PotensiNilaiBundleDto>("/potensi/nilai", {
        method: "GET",
        query: {
          periode_id: params.periode_id || undefined,
          rw_id: params.rw_id || undefined,
          rt_id: params.rt_id || undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}
