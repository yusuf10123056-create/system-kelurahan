import { t, type Static } from "elysia";
import type { RoleCode, RolePermissionsMap } from "../application/permissions";

export const LoginRequest = t.Object({
  username: t.String({
    minLength: 1,
    maxLength: 64,
    error: "Nama pengguna (username) wajib diisi.",
  }),
  password: t.String({
    minLength: 1,
    maxLength: 128,
    error: "Kata sandi wajib diisi.",
  }),
});

export type LoginRequest = Static<typeof LoginRequest>;

export type AuthRoleResponse = {
  kode: RoleCode;
  prefix: string;
  nama_ui: string;
  label_sidebar: string;
  inisial: string;
  deskripsi: string | null;
};

export type AuthUserResponse = {
  id: string;
  username: string;
  nama_lengkap: string;
  aktif: boolean;
  role: AuthRoleResponse;
  izin: RolePermissionsMap;
};

export function toAuthUserResponse(
  user: {
    id: string;
    username: string;
    nama_lengkap: string;
    aktif: boolean;
    role_kode: string;
  },
  role: {
    kode: string;
    prefix: string;
    nama_ui: string;
    label_sidebar: string;
    inisial: string;
    deskripsi: string | null;
  },
  izin: RolePermissionsMap
): AuthUserResponse {
  return {
    id: user.id,
    username: user.username,
    nama_lengkap: user.nama_lengkap,
    aktif: user.aktif,
    role: {
      kode: role.kode as RoleCode,
      prefix: role.prefix,
      nama_ui: role.nama_ui,
      label_sidebar: role.label_sidebar,
      inisial: role.inisial,
      deskripsi: role.deskripsi,
    },
    izin,
  };
}
