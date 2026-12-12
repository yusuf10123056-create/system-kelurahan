"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { INDIKATOR_SEED } from "@/lib/config/indikator.seed";
import type {
  AuditLogItem,
  BaseEntity,
  BukuKejadianItem,
  DisabilitasItem,
  DisposisiItem,
  IndikatorItem,
  JabatanPengurusItem,
  JenisLayananItem,
  KeluargaItem,
  LaporanItem,
  LayananItem,
  LinmasItem,
  MutasiPendudukItem,
  NotifikasiItem,
  PekerjaanItem,
  PendidikanItem,
  PendudukItem,
  PendudukSementaraItem,
  PengurusItem,
  PotensiNilaiItem,
  PotensiPeriodeItem,
  ProyekItem,
  RencanaItem,
  RencanaRiwayatItem,
  RoleCode,
  RtItem,
  RwItem,
  SeksiKepengurusanItem,
  SkKepengurusanItem,
  SuratKeluarItem,
  SuratMasukItem,
  BaseMaster,
} from "@/lib/types/models";

export interface DataCollections {
  rw: RwItem[];
  rt: RtItem[];
  ref_agama: BaseMaster[];
  ref_mata_pencaharian: BaseMaster[];
  ref_pekerjaan: PekerjaanItem[];
  ref_pendidikan: PendidikanItem[];
  ref_hubungan_keluarga: BaseMaster[];
  ref_status_kawin: BaseMaster[];
  ref_gol_darah: BaseMaster[];
  ref_etnis: BaseMaster[];
  ref_disabilitas: DisabilitasItem[];
  ref_jenis_layanan: JenisLayananItem[];
  ref_jenis_kejadian: BaseMaster[];
  ref_jabatan_pengurus: JabatanPengurusItem[];
  ref_seksi_kepengurusan: SeksiKepengurusanItem[];
  ref_jenis_usaha_ekonomi: BaseMaster[];
  keluarga: KeluargaItem[];
  penduduk: PendudukItem[];
  penduduk_sementara: PendudukSementaraItem[];
  mutasi_penduduk: MutasiPendudukItem[];
  layanan: LayananItem[];
  buku_kejadian: BukuKejadianItem[];
  sk_kepengurusan: SkKepengurusanItem[];
  pengurus: PengurusItem[];
  linmas: LinmasItem[];
  potensi_periode: PotensiPeriodeItem[];
  indikator: IndikatorItem[];
  potensi_nilai: PotensiNilaiItem[];
  proyek: ProyekItem[];
  rencana: RencanaItem[];
  rencana_riwayat: RencanaRiwayatItem[];
  surat_masuk: SuratMasukItem[];
  disposisi: DisposisiItem[];
  surat_keluar: SuratKeluarItem[];
  laporan: LaporanItem[];
  notifikasi: NotifikasiItem[];
}

export type CollectionKey = keyof DataCollections;

export function createInitialCollections(): DataCollections {
  return {
    rw: [],
    rt: [],
    ref_agama: [],
    ref_mata_pencaharian: [],
    ref_pekerjaan: [],
    ref_pendidikan: [],
    ref_hubungan_keluarga: [],
    ref_status_kawin: [],
    ref_gol_darah: [],
    ref_etnis: [],
    ref_disabilitas: [],
    ref_jenis_layanan: [],
    ref_jenis_kejadian: [],
    ref_jabatan_pengurus: [],
    ref_seksi_kepengurusan: [],
    ref_jenis_usaha_ekonomi: [],
    keluarga: [],
    penduduk: [],
    penduduk_sementara: [],
    mutasi_penduduk: [],
    layanan: [],
    buku_kejadian: [],
    sk_kepengurusan: [],
    pengurus: [],
    linmas: [],
    potensi_periode: [],
    indikator: [],
    potensi_nilai: [],
    proyek: [],
    rencana: [],
    rencana_riwayat: [],
    surat_masuk: [],
    disposisi: [],
    surat_keluar: [],
    laporan: [],
    notifikasi: [],
  };
}

export interface AppState {
  hasHydrated: boolean;
  demoInitialized: boolean;
  activeRole: RoleCode | null;
  collections: DataCollections;
  auditLog: AuditLogItem[];

  setHasHydrated: (hydrated: boolean) => void;
  setDemoInitialized: (initialized: boolean) => void;
  setActiveRole: (role: RoleCode | null) => void;
  setCollectionItems: <K extends CollectionKey>(
    key: K,
    updater: (prev: DataCollections[K]) => DataCollections[K]
  ) => void;
  appendAuditLog: (entry: Omit<AuditLogItem, "id" | "waktu">) => void;
  resetDemoData: (options?: { clearSession?: boolean }) => void;
}

export const STORE_NAME = "satu-data-lebakgede-storage";
export const STORE_VERSION = 21;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      demoInitialized: false,
      activeRole: null,
      collections: createInitialCollections(),
      auditLog: [],

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      setDemoInitialized: (initialized) => set({ demoInitialized: initialized }),

      setActiveRole: (role) => set({ activeRole: role }),

      setCollectionItems: (key, updater) =>
        set((state) => ({
          collections: {
            ...state.collections,
            [key]: updater(state.collections[key]),
          },
        })),

      appendAuditLog: (entry) => {
        const item: AuditLogItem = {
          ...entry,
          id:
            typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          waktu: new Date().toISOString(),
        };
        set((state) => ({
          auditLog: [item, ...state.auditLog].slice(0, 500),
        }));
      },

      resetDemoData: (options) => {
        const clearSession = options?.clearSession ?? false;
        const currentRole = get().activeRole;
        set({
          collections: createInitialCollections(),
          auditLog: [],
          demoInitialized: true,
          activeRole: clearSession ? null : currentRole,
        });
      },
    }),
    {
      name: STORE_NAME,
      version: STORE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        demoInitialized: state.demoInitialized,
        activeRole: state.activeRole,
        collections: state.collections,
        auditLog: state.auditLog,
      }),
      migrate: (persistedState, version) => {
        const state = (persistedState as Partial<AppState>) ?? {};
        const baseCollections = {
          ...createInitialCollections(),
          ...(state.collections ?? {}),
        };

        if (version < 2) {
          baseCollections.keluarga = Array.isArray(baseCollections.keluarga)
            ? baseCollections.keluarga
            : [];
          baseCollections.penduduk = Array.isArray(baseCollections.penduduk)
            ? baseCollections.penduduk
            : [];
        }

        if (version < 5 && Array.isArray(baseCollections.indikator)) {
          baseCollections.indikator = baseCollections.indikator.map((ind) => {
            if (ind.kode.startsWith("I.E.")) {
              return { ...ind, owner_seksi: "KASI_KESOS" };
            }
            if (
              ind.kode.startsWith("I.H.") ||
              ind.kode.startsWith("II.A.") ||
              ind.kode.startsWith("II.B.") ||
              ind.kode.startsWith("II.C.")
            ) {
              return { ...ind, owner_seksi: "KASI_EKBANG" };
            }
            return ind;
          });
        }

        if (version < 6 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIh = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("I.H.")
          );
          const ihSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("I.H.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-ih-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIh, ...ihSeeds];
        }

        if (version < 7 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIia = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("II.A.")
          );
          const iiaSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("II.A.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-iia-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIia, ...iiaSeeds];
        }

        if (version < 8 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIib = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("II.B.")
          );
          const iibSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("II.B.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-iib-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIib, ...iibSeeds];
        }

        if (version < 9 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIic = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("II.C.")
          );
          const iicSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("II.C.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-iic-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIic, ...iicSeeds];
        }

        if (version < 10) {
          baseCollections.proyek = Array.isArray(baseCollections.proyek)
            ? baseCollections.proyek
            : [];
        }

        if (version < 11) {
          baseCollections.linmas = Array.isArray(baseCollections.linmas)
            ? baseCollections.linmas
            : [];
          if (Array.isArray(baseCollections.indikator)) {
            baseCollections.indikator = baseCollections.indikator.map((ind) =>
              ind.kode === "I.H.02" ? { ...ind, sumber: "TURUNAN" } : ind
            );
          }
        }

        if (version < 12) {
          baseCollections.ref_jenis_usaha_ekonomi = Array.isArray(
            baseCollections.ref_jenis_usaha_ekonomi
          )
            ? baseCollections.ref_jenis_usaha_ekonomi
            : [];
          if (Array.isArray(baseCollections.indikator)) {
            const nowIso = new Date().toISOString();
            const existingByKode = new Map(
              baseCollections.indikator.map((ind) => [ind.kode, ind])
            );
            const nonIf = baseCollections.indikator.filter(
              (ind) => !ind.kode.startsWith("I.F.")
            );
            const ifSeeds = INDIKATOR_SEED.filter((s) =>
              s.kode.startsWith("I.F.")
            ).map((s, idx) => {
              const prev = existingByKode.get(s.kode);
              return {
                id: prev?.id ?? `ind-if-${idx + 1}`,
                dibuat_pada: prev?.dibuat_pada ?? nowIso,
                diubah_pada: nowIso,
                aktif: prev?.aktif ?? true,
                ...s,
              };
            });
            baseCollections.indikator = [...nonIf, ...ifSeeds];
          }
        }

        if (version < 13 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIva = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("IV.A.")
          );
          const ivaSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("IV.A.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-iva-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIva, ...ivaSeeds];
        }

        if (version < 14 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIvb = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("IV.B.")
          );
          const ivbSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("IV.B.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-ivb-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIvb, ...ivbSeeds];
        }

        if (version < 15 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIvc = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("IV.C.")
          );
          const ivcSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("IV.C.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-ivc-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIvc, ...ivcSeeds];
        }

        if (version < 16 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const targetPrefixes = [
            "IV.D.",
            "IV.E.",
            "IV.F.",
            "IV.G.",
            "IV.H.",
            "IV.I.",
            "IV.J.",
            "IV.K.",
            "IV.L.",
          ];
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const kept = baseCollections.indikator.filter(
            (ind) => !targetPrefixes.some((p) => ind.kode.startsWith(p))
          );
          const updatedSeeds = INDIKATOR_SEED.filter((s) =>
            targetPrefixes.some((p) => s.kode.startsWith(p))
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-ivdl-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...kept, ...updatedSeeds];
        }

        if (version < 17 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIvc = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("IV.C.")
          );
          const ivcSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("IV.C.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-ivc-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIvc, ...ivcSeeds];
        }

        if (version < 18 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonId = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("I.D.")
          );
          const idSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("I.D.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-id-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonId, ...idSeeds];
        }

        if (version < 19 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIe = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("I.E.")
          );
          const ieSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("I.E.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-ie-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIe, ...ieSeeds];
        }

        if (version < 20 && Array.isArray(baseCollections.indikator)) {
          const nowIso = new Date().toISOString();
          const existingByKode = new Map(
            baseCollections.indikator.map((ind) => [ind.kode, ind])
          );
          const nonIg = baseCollections.indikator.filter(
            (ind) => !ind.kode.startsWith("I.G.")
          );
          const igSeeds = INDIKATOR_SEED.filter((s) =>
            s.kode.startsWith("I.G.")
          ).map((s, idx) => {
            const prev = existingByKode.get(s.kode);
            return {
              id: prev?.id ?? `ind-ig-${idx + 1}`,
              dibuat_pada: prev?.dibuat_pada ?? nowIso,
              diubah_pada: nowIso,
              aktif: prev?.aktif ?? true,
              ...s,
            };
          });
          baseCollections.indikator = [...nonIg, ...igSeeds];
        }

        if (version < 21) {
          const nowIso = new Date().toISOString();
          if (Array.isArray(baseCollections.ref_pendidikan)) {
            const hasTk = baseCollections.ref_pendidikan.some((p) =>
              p.nama.toLowerCase().includes("tk")
            );
            if (!hasTk && baseCollections.ref_pendidikan.length > 0) {
              baseCollections.ref_pendidikan = [
                ...baseCollections.ref_pendidikan,
                {
                  id: "pend-tk",
                  nama: "TK/Sederajat",
                  jenjang: "PRA",
                  urutan: 3,
                  aktif: true,
                  dibuat_pada: nowIso,
                  diubah_pada: nowIso,
                },
              ];
            }
          }
          if (Array.isArray(baseCollections.ref_mata_pencaharian)) {
            baseCollections.ref_mata_pencaharian =
              baseCollections.ref_mata_pencaharian.map((m) =>
                m.nama === "PNS"
                  ? { ...m, nama: "Pegawai Negeri Sipil", diubah_pada: nowIso }
                  : m
              );
          }
          if (Array.isArray(baseCollections.ref_pekerjaan)) {
            baseCollections.ref_pekerjaan = baseCollections.ref_pekerjaan.map(
              (pk) =>
                pk.nama === "PNS"
                  ? { ...pk, nama: "Pegawai Negeri Sipil", diubah_pada: nowIso }
                  : pk
            );
          }
        }

        const safeRole =
          (state.activeRole as string | null) === "ADMIN"
            ? null
            : state.activeRole ?? null;

        return {
          demoInitialized: version >= 3 ? Boolean(state.demoInitialized) : false,
          activeRole: safeRole,
          collections: baseCollections,
          auditLog: Array.isArray(state.auditLog) ? state.auditLog : [],
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export type { BaseEntity };
