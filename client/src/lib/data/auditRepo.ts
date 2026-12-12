"use client";

import { useAppStore } from "@/lib/store/useAppStore";
import { ROLE_DEFINITIONS } from "@/lib/config/roles";
import type { AuditLogItem } from "@/lib/types/models";

export const auditRepo = {
  list(): AuditLogItem[] {
    return useAppStore.getState().auditLog;
  },

  useList(): AuditLogItem[] {
    return useAppStore((state) => state.auditLog);
  },

  log(entry: {
    aksi: AuditLogItem["aksi"];
    entitas: string;
    entitas_id?: string;
    keterangan: string;
  }): void {
    const state = useAppStore.getState();
    const role = state.activeRole ?? "SEKEL";
    const def = ROLE_DEFINITIONS[role];
    state.appendAuditLog({
      pengguna: def.namaDemo,
      role,
      ...entry,
    });
  },
};
