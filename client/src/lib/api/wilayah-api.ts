"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./http";
import { AUDIT_LOG_QUERY_KEY } from "./audit-log-api";

export interface WilayahRwDto {
  id: string;
  no: string;
  nama: string;
  keterangan: string | null;
  aktif: boolean;
  urutan: number | null;
  rt_count: number;
  kk_count: number;
  used_count: number;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface WilayahRtDto {
  id: string;
  rw_id: string;
  no: string;
  nama: string;
  aktif: boolean;
  urutan: number | null;
  kk_count: number;
  used_count: number;
  dibuat_pada: string;
  diubah_pada: string;
}

export const MASTER_READINESS_KEY = ["master", "readiness"] as const;

export function useRwList(params?: { all?: boolean; aktif?: boolean }) {
  const all = params?.all ?? true;
  return useQuery({
    queryKey: ["rw", { all, aktif: params?.aktif }],
    queryFn: async () => {
      const res = await apiFetch<WilayahRwDto[]>("/rw", {
        method: "GET",
        query: {
          all: all ? "true" : undefined,
          aktif: params?.aktif !== undefined ? String(params.aktif) : undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useRtList(params?: {
  rw_id?: string;
  all?: boolean;
  aktif?: boolean;
}) {
  const all = params?.all ?? true;
  return useQuery({
    queryKey: ["rt", { rw_id: params?.rw_id ?? "", all, aktif: params?.aktif }],
    queryFn: async () => {
      const res = await apiFetch<WilayahRtDto[]>("/rt", {
        method: "GET",
        query: {
          rw_id: params?.rw_id || undefined,
          all: all ? "true" : undefined,
          aktif: params?.aktif !== undefined ? String(params.aktif) : undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useCreateRw() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { no: string; keterangan?: string }) =>
      apiFetch<WilayahRwDto>("/rw", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateRw() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; no: string; keterangan?: string }) => {
      const { id, ...body } = vars;
      return apiFetch<WilayahRwDto>(`/rw/${id}`, { method: "PUT", body });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useToggleRwStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; aktif: boolean }) =>
      apiFetch<WilayahRwDto>(`/rw/${vars.id}/status`, {
        method: "PATCH",
        body: { aktif: vars.aktif },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteRw() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/rw/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useCreateRt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { rw_id: string; no: string }) =>
      apiFetch<WilayahRtDto>("/rt", { method: "POST", body }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rt"] });
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useBulkCreateRt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { rw_id: string; jumlah: number }) =>
      apiFetch<{ created: WilayahRtDto[]; skipped: string[] }>("/rt/bulk", {
        method: "POST",
        body,
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rt"] });
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useUpdateRt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; rw_id: string; no: string }) => {
      const { id, ...body } = vars;
      return apiFetch<WilayahRtDto>(`/rt/${id}`, { method: "PUT", body });
    },
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rt"] });
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useToggleRtStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; aktif: boolean }) =>
      apiFetch<WilayahRtDto>(`/rt/${vars.id}/status`, {
        method: "PATCH",
        body: { aktif: vars.aktif },
      }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rt"] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}

export function useDeleteRt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<string>(`/rt/${id}`, { method: "DELETE" }),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: ["rt"] });
        await qc.invalidateQueries({ queryKey: ["rw"] });
        await qc.invalidateQueries({ queryKey: MASTER_READINESS_KEY });
        await qc.invalidateQueries({ queryKey: AUDIT_LOG_QUERY_KEY });
      }
    },
  });
}
