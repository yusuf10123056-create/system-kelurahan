"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ModuleKey, PermissionAction } from "@/lib/config/roles";
import type { RoleCode } from "@/lib/types/models";
import { apiFetch, type ApiResult } from "./http";

export interface AuthRoleInfo {
  kode: RoleCode;
  prefix: string;
  nama_ui: string;
  label_sidebar: string;
  inisial: string;
  deskripsi: string | null;
}

export interface AuthUser {
  id: string;
  username: string;
  nama_lengkap: string;
  aktif: boolean;
  role: AuthRoleInfo;
  izin: Partial<Record<ModuleKey, PermissionAction[]>>;
}

export interface LoginInput {
  username: string;
  password: string;
}

export const AUTH_ME_QUERY_KEY = ["auth", "me"] as const;

export function authLogin(input: LoginInput): Promise<ApiResult<AuthUser>> {
  return apiFetch<AuthUser>("/auth/login", {
    method: "POST",
    body: input,
  });
}

export function authLogout(): Promise<ApiResult<string>> {
  return apiFetch<string>("/auth/logout", {
    method: "POST",
  });
}

export function authMe(): Promise<ApiResult<AuthUser>> {
  return apiFetch<AuthUser>("/auth/me", {
    method: "GET",
  });
}

export function canUser(
  user: AuthUser | null | undefined,
  moduleKey: ModuleKey,
  action: PermissionAction
): boolean {
  if (!user) return false;
  const actions = user.izin?.[moduleKey];
  if (!actions) return false;
  if (actions.includes(action)) return true;
  if (action === "R" && actions.includes("R*")) return true;
  return false;
}

export function useAuthMe() {
  return useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: async () => {
      const res = await authMe();
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          return null;
        }
        throw new Error(res.errors);
      }
      return res.data;
    },
    staleTime: 60 * 1000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => authLogin(input),
    onSuccess: (res) => {
      if (res.ok) {
        queryClient.setQueryData(AUTH_ME_QUERY_KEY, res.data);
      }
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authLogout(),
    onSuccess: () => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, null);
      queryClient.clear();
    },
  });
}
