"use client";

import * as React from "react";
import { useMasterReadiness, type MasterReadinessDto } from "@/lib/api/master-api";

export type MasterKey = keyof MasterReadinessDto;

export type GatingFeature =
  | "tambah_warga"
  | "penduduk_sementara"
  | "mutasi_penduduk"
  | "layanan"
  | "buku_kejadian"
  | "pengurus_sk"
  | "data_potensi"
  | "agregat_mata_pencaharian";

export interface MissingMasterInfo {
  key: MasterKey;
  label: string;
  href: string;
  owner: "KASI_PEM" | "KASI_KESOS" | "KASI_EKBANG";
  ownerLabel: string;
}

export interface ChecklistItemInfo extends MissingMasterInfo {
  filled: boolean;
  optional?: boolean;
}

const MASTER_META: Record<
  MasterKey,
  {
    label: string;
    href: string;
    owner: "KASI_PEM" | "KASI_KESOS" | "KASI_EKBANG";
    ownerLabel: string;
  }
> = {
  rw: { label: "Master RW", href: "/kasipem/master/rw", owner: "KASI_PEM", ownerLabel: "Kasi PEM" },
  rt: { label: "Master RT", href: "/kasipem/master/rt", owner: "KASI_PEM", ownerLabel: "Kasi PEM" },
  agama: { label: "Agama", href: "/kasikesos/master/agama", owner: "KASI_KESOS", ownerLabel: "Kasi Kesos" },
  mata_pencaharian: {
    label: "Mata Pencaharian Pokok",
    href: "/kasiekbang/master/mata-pencaharian",
    owner: "KASI_EKBANG",
    ownerLabel: "Kasi Ekbang",
  },
  pekerjaan: {
    label: "Pekerjaan",
    href: "/kasiekbang/master/pekerjaan",
    owner: "KASI_EKBANG",
    ownerLabel: "Kasi Ekbang",
  },
  pendidikan: {
    label: "Pendidikan",
    href: "/kasikesos/master/pendidikan",
    owner: "KASI_KESOS",
    ownerLabel: "Kasi Kesos",
  },
  hubungan_keluarga: {
    label: "Hubungan Keluarga",
    href: "/kasipem/master/hubungan-keluarga",
    owner: "KASI_PEM",
    ownerLabel: "Kasi PEM",
  },
  status_kawin: {
    label: "Status Perkawinan",
    href: "/kasipem/master/status-perkawinan",
    owner: "KASI_PEM",
    ownerLabel: "Kasi PEM",
  },
  gol_darah: {
    label: "Golongan Darah",
    href: "/kasikesos/master/golongan-darah",
    owner: "KASI_KESOS",
    ownerLabel: "Kasi Kesos",
  },
  etnis: {
    label: "Etnis / Suku",
    href: "/kasikesos/master/etnis",
    owner: "KASI_KESOS",
    ownerLabel: "Kasi Kesos",
  },
  disabilitas: {
    label: "Disabilitas",
    href: "/kasikesos/master/disabilitas",
    owner: "KASI_KESOS",
    ownerLabel: "Kasi Kesos",
  },
  jenis_layanan: {
    label: "Jenis Layanan",
    href: "/kasipem/master/jenis-layanan",
    owner: "KASI_PEM",
    ownerLabel: "Kasi PEM",
  },
  jenis_kejadian: {
    label: "Jenis Kejadian",
    href: "/kasipem/master/jenis-kejadian",
    owner: "KASI_PEM",
    ownerLabel: "Kasi PEM",
  },
  jabatan_pengurus: {
    label: "Jabatan Pengurus",
    href: "/kasipem/master/jabatan-pengurus",
    owner: "KASI_PEM",
    ownerLabel: "Kasi PEM",
  },
  seksi_kepengurusan: {
    label: "Seksi Kepengurusan",
    href: "/kasipem/master/seksi-kepengurusan",
    owner: "KASI_PEM",
    ownerLabel: "Kasi PEM",
  },
};

const FEATURE_REQUIREMENTS: Record<GatingFeature, MasterKey[]> = {
  tambah_warga: [
    "rw",
    "rt",
    "agama",
    "pendidikan",
    "pekerjaan",
    "hubungan_keluarga",
    "status_kawin",
  ],
  penduduk_sementara: ["rw", "rt", "agama", "pendidikan", "pekerjaan"],
  mutasi_penduduk: ["rw", "rt"],
  layanan: ["rw", "rt", "jenis_layanan"],
  buku_kejadian: ["rw", "rt", "jenis_kejadian"],
  pengurus_sk: ["rw", "rt", "jabatan_pengurus", "seksi_kepengurusan"],
  data_potensi: ["rw", "rt"],
  agregat_mata_pencaharian: ["mata_pencaharian", "pekerjaan"],
};

const DEFAULT_FILLED_MAP: MasterReadinessDto = {
  rw: true,
  rt: true,
  agama: true,
  mata_pencaharian: true,
  pekerjaan: true,
  pendidikan: true,
  hubungan_keluarga: true,
  status_kawin: true,
  gol_darah: true,
  etnis: true,
  disabilitas: true,
  jenis_layanan: true,
  jenis_kejadian: true,
  jabatan_pengurus: true,
  seksi_kepengurusan: true,
};

/**
 * Hook reaktif berbasis PostgreSQL API (/api/master/readiness)
 * untuk memeriksa kelengkapan master wajib suatu fitur.
 */
export function useFeatureGating(fitur: GatingFeature): {
  ready: boolean;
  missing: MissingMasterInfo[];
  tooltip: string | undefined;
} {
  const { data: readiness, isLoading } = useMasterReadiness();

  return React.useMemo(() => {
    // Saat masih memuat pertama kali, jangan tampilkan empty gate palsu
    const filledMap = isLoading || !readiness ? DEFAULT_FILLED_MAP : readiness;

    const missing = FEATURE_REQUIREMENTS[fitur]
      .filter((key) => !filledMap[key])
      .map((key) => ({ key, ...MASTER_META[key] }));

    const ready = missing.length === 0;
    const tooltip = ready
      ? undefined
      : `Lengkapi master wajib terlebih dahulu: ${missing
          .map((m) => m.label)
          .join(", ")}`;

    return { ready, missing, tooltip };
  }, [fitur, readiness, isLoading]);
}

const CHECKLIST_REQUIRED_ORDER: MasterKey[] = [
  "rw",
  "rt",
  "agama",
  "mata_pencaharian",
  "pekerjaan",
  "pendidikan",
  "hubungan_keluarga",
  "status_kawin",
];

const CHECKLIST_OPTIONAL_ORDER: MasterKey[] = [
  "gol_darah",
  "etnis",
  "disabilitas",
];

export function useMasterChecklist(): {
  requiredItems: ChecklistItemInfo[];
  optionalItems: ChecklistItemInfo[];
  completedRequired: number;
  totalRequired: number;
  allRequiredReady: boolean;
} {
  const { data: readiness } = useMasterReadiness();

  return React.useMemo(() => {
    const filledMap = readiness ?? DEFAULT_FILLED_MAP;

    const requiredItems = CHECKLIST_REQUIRED_ORDER.map((key) => ({
      key,
      ...MASTER_META[key],
      filled: Boolean(filledMap[key]),
      optional: false,
    }));

    const optionalItems = CHECKLIST_OPTIONAL_ORDER.map((key) => ({
      key,
      ...MASTER_META[key],
      filled: Boolean(filledMap[key]),
      optional: true,
    }));

    const completedRequired = requiredItems.filter((i) => i.filled).length;
    const totalRequired = requiredItems.length;

    return {
      requiredItems,
      optionalItems,
      completedRequired,
      totalRequired,
      allRequiredReady: completedRequired === totalRequired,
    };
  }, [readiness]);
}
