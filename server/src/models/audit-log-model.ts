import { t, type Static } from "elysia";
import type { RoleCode } from "../application/permissions";

export const AuditLogQuery = t.Object({
  q: t.Optional(t.String()),
  aksi: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 200 })),
});

export type AuditLogQuery = Static<typeof AuditLogQuery>;

export type AuditLogResponse = {
  id: string;
  waktu: string;
  user_id: string;
  pengguna: string;
  role: RoleCode | string;
  aksi: string;
  entitas: string;
  entitas_id: string | null;
  keterangan: string;
};
