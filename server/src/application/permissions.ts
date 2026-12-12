export type RoleCode =
  | "LURAH"
  | "SEKEL"
  | "KASI_PEM"
  | "KASI_EKBANG"
  | "KASI_KESOS";

export type PermissionAction = "C" | "R" | "R*" | "U" | "D" | "V" | "A";

export type ModuleKey =
  | "beranda"
  | "master_wilayah"
  | "master_referensi"
  | "rencana"
  | "surat_masuk"
  | "surat_keluar"
  | "kependudukan"
  | "layanan"
  | "trantibum"
  | "pengurus"
  | "potensi_sendiri"
  | "potensi_lain"
  | "katalog_indikator"
  | "laporan_kasi"
  | "laporan_turunan"
  | "audit_log"
  | "manajemen_sistem";

export const ROLE_PERMISSIONS: Record<
  ModuleKey,
  Partial<Record<RoleCode, PermissionAction[]>>
> = {
  beranda: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["R"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  master_wilayah: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["C", "R", "U", "D"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  master_referensi: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["C", "R", "U", "D"],
    KASI_EKBANG: ["C", "R", "U", "D"],
    KASI_KESOS: ["C", "R", "U", "D"],
  },
  rencana: {
    LURAH: ["R", "A"],
    SEKEL: ["C", "R", "U", "V"],
    KASI_PEM: ["C", "R", "U", "D"],
    KASI_EKBANG: ["C", "R", "U", "D"],
    KASI_KESOS: ["C", "R", "U", "D"],
  },
  surat_masuk: {
    LURAH: ["R", "A"],
    SEKEL: ["C", "R", "U", "D"],
    KASI_PEM: ["R"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  surat_keluar: {
    LURAH: ["R", "A"],
    SEKEL: ["C", "R", "U", "D"],
    KASI_PEM: ["R"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  kependudukan: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["C", "R", "U", "D"],
    KASI_EKBANG: ["R*"],
    KASI_KESOS: ["R*"],
  },
  layanan: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["C", "R", "U", "D"],
  },
  trantibum: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["C", "R", "U", "D"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  pengurus: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["C", "R", "U", "D"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  potensi_sendiri: {
    LURAH: ["R"],
    SEKEL: ["R", "V"],
    KASI_PEM: ["C", "R", "U"],
    KASI_EKBANG: ["C", "R", "U"],
    KASI_KESOS: ["C", "R", "U"],
  },
  potensi_lain: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["R"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  katalog_indikator: {
    LURAH: ["R"],
    SEKEL: ["C", "R", "U", "D"],
    KASI_PEM: ["C", "R", "U"],
    KASI_EKBANG: ["C", "R", "U"],
    KASI_KESOS: ["C", "R", "U"],
  },
  laporan_kasi: {
    LURAH: ["R", "A"],
    SEKEL: ["R"],
    KASI_PEM: ["C", "R", "U"],
    KASI_EKBANG: ["C", "R", "U"],
    KASI_KESOS: ["C", "R", "U"],
  },
  laporan_turunan: {
    LURAH: ["R"],
    SEKEL: ["R"],
    KASI_PEM: ["R"],
    KASI_EKBANG: ["R"],
    KASI_KESOS: ["R"],
  },
  audit_log: {
    LURAH: ["R"],
    SEKEL: ["R"],
  },
  manajemen_sistem: {},
};

export type RolePermissionsMap = Partial<Record<ModuleKey, PermissionAction[]>>;

export function getPermissionsForRole(roleKode: RoleCode): RolePermissionsMap {
  const result: RolePermissionsMap = {};
  for (const [moduleKey, roleMap] of Object.entries(ROLE_PERMISSIONS) as [
    ModuleKey,
    Partial<Record<RoleCode, PermissionAction[]>>,
  ][]) {
    const actions = roleMap[roleKode];
    if (actions && actions.length > 0) {
      result[moduleKey] = [...actions];
    }
  }
  return result;
}

export function hasPermission(
  roleKode: RoleCode,
  moduleKey: ModuleKey,
  action: PermissionAction
): boolean {
  const actions = ROLE_PERMISSIONS[moduleKey]?.[roleKode];
  if (!actions) return false;
  if (actions.includes(action)) return true;
  // R* (membaca dengan NIK dimasking) juga diizinkan saat endpoint mengecek akses R
  if (action === "R" && actions.includes("R*")) return true;
  return false;
}
