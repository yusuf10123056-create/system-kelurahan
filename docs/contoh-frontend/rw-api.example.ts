import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCrudApi, type ListQuery } from "@/lib/api/crud";
import { alertConfirm, alertError, alertSuccess } from "@/lib/alert";

export interface RwDto {
  id: string;
  no: string;
  nama: string;
  keterangan?: string | null;
  aktif: boolean;
  urutan?: number | null;
  dipakai?: number;
}

export interface RwInput {
  no: string;
  nama: string;
  keterangan?: string;
}

export const rwApi = createCrudApi<RwDto, RwInput, Partial<RwInput>>("/rw");

export const RW_QUERY_KEY = ["rw"] as const;

export function useRwList(query?: ListQuery) {
  return useQuery({
    queryKey: [...RW_QUERY_KEY, query ?? {}],
    queryFn: async () => {
      const res = await rwApi.list(query);
      if (!res.ok) throw new Error(res.errors);
      return res;
    },
  });
}

export function useCreateRw() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RwInput) => rwApi.create(input),
    onSuccess: async (res) => {
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RW_QUERY_KEY });
        await alertSuccess("Data RW berhasil disimpan.");
      } else {
        await alertError(res.errors);
      }
    },
  });
}

export function useDeleteRw() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rw: RwDto) => {
      const confirmed = await alertConfirm(`Hapus ${rw.nama}?`);
      if (!confirmed) return null;
      return rwApi.remove(rw.id);
    },
    onSuccess: async (res) => {
      if (!res) return;
      if (res.ok) {
        await qc.invalidateQueries({ queryKey: RW_QUERY_KEY });
        await alertSuccess("Data RW berhasil dihapus.");
      } else {
        await alertError(res.errors);
      }
    },
  });
}
