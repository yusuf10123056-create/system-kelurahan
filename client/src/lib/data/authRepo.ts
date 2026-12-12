"use client";

import { ROLE_DEFINITIONS, type RoleDefinition } from "@/lib/config/roles";
import { useAppStore } from "@/lib/store/useAppStore";
import type { RoleCode } from "@/lib/types/models";

/**
 * Hook reaktif untuk mengetahui apakah Zustand persist sudah selesai membaca localStorage.
 * Guard & redirect wajib menunggu nilai true agar tidak terjadi hydration mismatch
 * atau redirect palsu saat refresh halaman.
 */
export function useHasHydrated(): boolean {
  return useAppStore((state) => state.hasHydrated);
}

/**
 * Hook reaktif untuk mendapatkan role & profil akun demo yang sedang aktif.
 */
export function useAuth(): {
  hasHydrated: boolean;
  demoInitialized: boolean;
  activeRole: RoleCode | null;
  activeUser: RoleDefinition | null;
  loginAsRole: (role: RoleCode) => RoleDefinition;
  logout: () => void;
  resetDemoData: (options?: { clearSession?: boolean }) => void;
  markDemoInitialized: () => void;
} {
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const demoInitialized = useAppStore((state) => state.demoInitialized);
  const activeRole = useAppStore((state) => state.activeRole);

  const activeUser = activeRole ? ROLE_DEFINITIONS[activeRole] : null;

  return {
    hasHydrated,
    demoInitialized,
    activeRole,
    activeUser,
    loginAsRole: authRepo.loginAsRole,
    logout: authRepo.logout,
    resetDemoData: authRepo.resetDemoData,
    markDemoInitialized: authRepo.markDemoInitialized,
  };
}

/**
 * Repositori sesi & pemeliharaan data demo (non-hook).
 */
export const authRepo = {
  getActiveRole(): RoleCode | null {
    return useAppStore.getState().activeRole;
  },

  getActiveUser(): RoleDefinition | null {
    const role = useAppStore.getState().activeRole;
    return role ? ROLE_DEFINITIONS[role] : null;
  },

  loginAsRole(role: RoleCode): RoleDefinition {
    const def = ROLE_DEFINITIONS[role];
    const store = useAppStore.getState();
    store.setActiveRole(role);
    store.appendAuditLog({
      pengguna: def.namaDemo,
      role,
      aksi: "LOGIN",
      entitas: "sesi",
      keterangan: `Masuk sebagai ${def.namaUi} (mode prototype)`,
    });
    return def;
  },

  logout(): void {
    useAppStore.getState().setActiveRole(null);
  },

  resetDemoData(options?: { clearSession?: boolean }): void {
    useAppStore.getState().resetDemoData(options);
  },

  markDemoInitialized(): void {
    useAppStore.getState().setDemoInitialized(true);
  },
};
