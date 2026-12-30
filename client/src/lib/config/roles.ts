import type { RoleCode } from "@/lib/types/models";

export type RolePrefix =
  | "lurah"
  | "sekel"
  | "kasipem"
  | "kasiekbang"
  | "kasikesos";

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

export interface MenuItemConfig {
  id: string;
  label: string;
  href: string;
  icon: string;
  module: ModuleKey;
  siap?: boolean;
}

export interface MenuGroupConfig {
  id: string;
  label: string;
  icon: string;
  defaultOpen?: boolean;
  items: MenuItemConfig[];
  subGroups?: MenuGroupConfig[];
}

export interface RoleMenuConfig {
  beranda: MenuItemConfig;
  groups: MenuGroupConfig[];
}

export interface RoleDefinition {
  code: RoleCode;
  prefix: RolePrefix;
  namaUi: string;
  labelSidebar: string;
  usernameDemo: string;
  namaDemo: string;
  inisial: string;
  deskripsi: string;
  badgeColor: "info" | "success" | "warning" | "neutral";
}

/**
 * Daftar definisi 5 role internal kelurahan.
 */
export const ROLE_DEFINITIONS: Record<RoleCode, RoleDefinition> = {
  LURAH: {
    code: "LURAH",
    prefix: "lurah",
    namaUi: "Lurah",
    labelSidebar: "LURAH",
    usernameDemo: "lurah",
    namaDemo: "Lurah Lebakgede",
    inisial: "L",
    deskripsi: "Persetujuan program kerja, disposisi surat masuk, pengesahan surat keluar, dan ringkasan kelurahan.",
    badgeColor: "info",
  },
  SEKEL: {
    code: "SEKEL",
    prefix: "sekel",
    namaUi: "Sekretaris Kelurahan",
    labelSidebar: "SEKRETARIS KELURAHAN",
    usernameDemo: "sekel",
    namaDemo: "Sekretaris Kelurahan",
    inisial: "S",
    deskripsi: "Verifikasi rencana, administrasi surat masuk/keluar, kunci periode Potensi, katalog indikator, dan audit log.",
    badgeColor: "info",
  },
  KASI_PEM: {
    code: "KASI_PEM",
    prefix: "kasipem",
    namaUi: "Kasi Pemerintahan",
    labelSidebar: "KASI PEMERINTAHAN",
    usernameDemo: "kasipem",
    namaDemo: "Kasi Pemerintahan",
    inisial: "K",
    deskripsi: "Master data, kependudukan (SSOT), layanan adminduk/capil/pertanahan, trantibum, pengurus RW/RT, dan Potensi PEM.",
    badgeColor: "info",
  },
  KASI_EKBANG: {
    code: "KASI_EKBANG",
    prefix: "kasiekbang",
    namaUi: "Kasi Ekonomi & Pembangunan",
    labelSidebar: "KASI EKBANG",
    usernameDemo: "kasiekbang",
    namaDemo: "Kasi Ekonomi & Pembangunan",
    inisial: "E",
    deskripsi: "Perencanaan bidang Ekbang, Potensi kelembagaan ekonomi & prasarana/sarana, serta analisis prasarana.",
    badgeColor: "success",
  },
  KASI_KESOS: {
    code: "KASI_KESOS",
    prefix: "kasikesos",
    namaUi: "Kasi Kesejahteraan Sosial",
    labelSidebar: "KASI KESOS",
    usernameDemo: "kasikesos",
    namaDemo: "Kasi Kesejahteraan Sosial",
    inisial: "KS",
    deskripsi: "Perencanaan bidang Kesos, Potensi ormas & pendidikan, analisis SDM turunan penduduk, dan laporan seksi.",
    badgeColor: "warning",
  },
};

export const ROLE_LIST: RoleDefinition[] = [
  ROLE_DEFINITIONS.KASI_PEM,
  ROLE_DEFINITIONS.KASI_EKBANG,
  ROLE_DEFINITIONS.KASI_KESOS,
  ROLE_DEFINITIONS.SEKEL,
  ROLE_DEFINITIONS.LURAH,
];

/**
 * Matriks hak akses per modul & role (§3 Spesifikasi).
 */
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

/**
 * Konfigurasi menu sidebar per role (§8 Spesifikasi & screenshot acuan).
 */
export const ROLE_MENUS: Record<RoleCode, RoleMenuConfig> = {
  KASI_PEM: {
    beranda: {
      id: "kasipem-beranda",
      label: "Beranda",
      href: "/kasipem",
      icon: "LayoutGrid",
      module: "beranda",
      siap: true,
    },
    groups: [
      {
        id: "kasipem-perencanaan",
        label: "PERENCANAAN",
        icon: "Target",
        defaultOpen: false,
        items: [
          {
            id: "kasipem-progja",
            label: "Rencana Program Kerja",
            href: "/kasipem/rencana-program-kerja",
            icon: "ClipboardList",
            module: "rencana",
            siap: true,
          },
          {
            id: "kasipem-giat",
            label: "Rencana Giat",
            href: "/kasipem/rencana-giat",
            icon: "CalendarCheck2",
            module: "rencana",
            siap: true,
          },
        ],
      },
      {
        id: "kasipem-administrasi",
        label: "ADMINISTRASI",
        icon: "FileText",
        defaultOpen: true,
        items: [
          {
            id: "kasipem-lapbul",
            label: "Laporan Bulanan Penduduk",
            href: "/kasipem/laporan-bulanan-penduduk",
            icon: "BarChart3",
            module: "laporan_turunan",
            siap: true,
          },
          {
            id: "kasipem-penduduk",
            label: "Data Penduduk",
            href: "/kasipem/data-penduduk",
            icon: "Users",
            module: "kependudukan",
            siap: true,
          },
          {
            id: "kasipem-sementara",
            label: "Penduduk Sementara (Antar-Wilayah)",
            href: "/kasipem/penduduk-sementara",
            icon: "UserCheck",
            module: "kependudukan",
            siap: true,
          },
          {
            id: "kasipem-mutasi",
            label: "Mutasi Penduduk (LAMPID)",
            href: "/kasipem/mutasi-penduduk",
            icon: "History",
            module: "kependudukan",
            siap: true,
          },
          {
            id: "kasipem-adminduk",
            label: "Administrasi Kependudukan",
            href: "/kasipem/administrasi-kependudukan",
            icon: "IdCard",
            module: "layanan",
            siap: true,
          },
          {
            id: "kasipem-capil",
            label: "Pencatatan Sipil",
            href: "/kasipem/pencatatan-sipil",
            icon: "ScrollText",
            module: "layanan",
            siap: true,
          },
          {
            id: "kasipem-pertanahan",
            label: "Administrasi Pertanahan",
            href: "/kasipem/administrasi-pertanahan",
            icon: "MapPin",
            module: "layanan",
            siap: true,
          },
          {
            id: "kasipem-trantibum",
            label: "Trantibum / Buku Kejadian",
            href: "/kasipem/trantibum",
            icon: "ShieldAlert",
            module: "trantibum",
            siap: true,
          },
        ],
      },
      {
        id: "kasipem-pengurus",
        label: "DATA PENGURUS",
        icon: "FolderKanban",
        defaultOpen: false,
        items: [
          {
            id: "kasipem-pengurus-rw",
            label: "Pengurus RW",
            href: "/kasipem/data-pengurus",
            icon: "UserCog",
            module: "pengurus",
            siap: true,
          },
          {
            id: "kasipem-pengurus-rt",
            label: "Pengurus RT",
            href: "/kasipem/data-pengurus-rt",
            icon: "Users",
            module: "pengurus",
            siap: true,
          },
          {
            id: "kasipem-linmas",
            label: "Anggota Linmas",
            href: "/kasipem/linmas",
            icon: "Shield",
            module: "pengurus",
            siap: true,
          },
        ],
      },
      {
        id: "kasipem-master-data",
        label: "MASTER DATA",
        icon: "Database",
        defaultOpen: false,
        items: [],
        subGroups: [
          {
            id: "kasipem-master-wilayah",
            label: "WILAYAH",
            icon: "Map",
            defaultOpen: true,
            items: [
              {
                id: "kasipem-master-rw",
                label: "Master RW",
                href: "/kasipem/master/rw",
                icon: "MapPinned",
                module: "master_wilayah",
                siap: true,
              },
              {
                id: "kasipem-master-rt",
                label: "Master RT",
                href: "/kasipem/master/rt",
                icon: "Home",
                module: "master_wilayah",
                siap: true,
              },
            ],
          },
          {
            id: "kasipem-master-referensi",
            label: "REFERENSI",
            icon: "Database",
            defaultOpen: false,
            items: [
              {
                id: "kasipem-master-hubungan",
                label: "Hubungan Keluarga",
                href: "/kasipem/master/hubungan-keluarga",
                icon: "UsersRound",
                module: "master_referensi",
                siap: true,
              },
              {
                id: "kasipem-master-kawin",
                label: "Status Perkawinan",
                href: "/kasipem/master/status-perkawinan",
                icon: "HeartHandshake",
                module: "master_referensi",
                siap: true,
              },
              {
                id: "kasipem-master-jenis-layanan",
                label: "Jenis Layanan",
                href: "/kasipem/master/jenis-layanan",
                icon: "FileCheck2",
                module: "master_referensi",
                siap: true,
              },
              {
                id: "kasipem-master-jenis-kejadian",
                label: "Jenis Kejadian",
                href: "/kasipem/master/jenis-kejadian",
                icon: "AlertTriangle",
                module: "master_referensi",
                siap: true,
              },
              {
                id: "kasipem-master-jabatan",
                label: "Jabatan Pengurus",
                href: "/kasipem/master/jabatan-pengurus",
                icon: "BadgeCheck",
                module: "master_referensi",
                siap: true,
              },
              {
                id: "kasipem-master-seksi",
                label: "Seksi Kepengurusan",
                href: "/kasipem/master/seksi-kepengurusan",
                icon: "Layers",
                module: "master_referensi",
                siap: true,
              },
            ],
          },
        ],
      },
      {
        id: "kasipem-potensi",
        label: "DATA POTENSI",
        icon: "PieChart",
        defaultOpen: false,
        items: [
          {
            id: "kasipem-potensi-keamanan",
            label: "Kelembagaan Keamanan",
            href: "/kasipem/potensi/keamanan",
            icon: "ShieldAlert",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasipem-potensi-orbitas",
            label: "Orbitas (Sungai & Banjir)",
            href: "/kasipem/potensi/orbitas",
            icon: "Waves",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasipem-potensi-turunan",
            label: "Rekap Potensi Kelembagaan",
            href: "/kasipem/potensi/rekap",
            icon: "TableProperties",
            module: "potensi_lain",
            siap: true,
          },
        ],
      },
    ],
  },
  KASI_EKBANG: {
    beranda: {
      id: "kasiekbang-beranda",
      label: "Beranda",
      href: "/kasiekbang",
      icon: "LayoutGrid",
      module: "beranda",
      siap: true,
    },
    groups: [
      {
        id: "kasiekbang-perencanaan",
        label: "PERENCANAAN",
        icon: "Target",
        defaultOpen: true,
        items: [
          {
            id: "kasiekbang-progja",
            label: "Rencana Program Kerja",
            href: "/kasiekbang/rencana-program-kerja",
            icon: "ClipboardList",
            module: "rencana",
            siap: true,
          },
          {
            id: "kasiekbang-giat",
            label: "Rencana Giat",
            href: "/kasiekbang/rencana-giat",
            icon: "CalendarCheck2",
            module: "rencana",
            siap: true,
          },
        ],
      },
      {
        id: "kasiekbang-potensi",
        label: "DATA POTENSI",
        icon: "PieChart",
        defaultOpen: true,
        items: [
          {
            id: "kasiekbang-ekonomi",
            label: "Kelembagaan Ekonomi",
            href: "/kasiekbang/potensi/ekonomi",
            icon: "Store",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasiekbang-luas-daerah",
            label: "Luas Daerah",
            href: "/kasiekbang/potensi/luas-daerah",
            icon: "Map",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasiekbang-sda",
            label: "Sumber Daya Air",
            href: "/kasiekbang/potensi/sda",
            icon: "Droplets",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasiekbang-prasarana",
            label: "Prasarana & Sarana",
            href: "/kasiekbang/potensi/prasarana",
            icon: "Building2",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasiekbang-proyek",
            label: "Buku Daftar Proyek",
            href: "/kasiekbang/daftar-proyek",
            icon: "Hammer",
            module: "potensi_sendiri",
            siap: true,
          },
        ],
      },
      {
        id: "kasiekbang-master",
        label: "MASTER REFERENSI",
        icon: "Database",
        defaultOpen: false,
        items: [
          {
            id: "kasiekbang-master-mp",
            label: "Mata Pencaharian Pokok",
            href: "/kasiekbang/master/mata-pencaharian",
            icon: "Briefcase",
            module: "master_referensi",
            siap: true,
          },
          {
            id: "kasiekbang-master-pekerjaan",
            label: "Pekerjaan",
            href: "/kasiekbang/master/pekerjaan",
            icon: "Wrench",
            module: "master_referensi",
            siap: true,
          },
          {
            id: "kasiekbang-master-usaha-ekonomi",
            label: "Jenis Usaha Ekonomi",
            href: "/kasiekbang/master/jenis-usaha-ekonomi",
            icon: "Store",
            module: "master_referensi",
            siap: true,
          },
        ],
      },
      {
        id: "kasiekbang-analisis",
        label: "ANALISIS",
        icon: "BarChart3",
        defaultOpen: false,
        items: [
          {
            id: "kasiekbang-analisis-prasarana",
            label: "Analisis Prasarana",
            href: "/kasiekbang/analisis-prasarana",
            icon: "TrendingUp",
            module: "potensi_sendiri",
            siap: true,
          },
        ],
      },
      {
        id: "kasiekbang-laporan",
        label: "LAPORAN",
        icon: "FileText",
        defaultOpen: false,
        items: [
          {
            id: "kasiekbang-laporan-saya",
            label: "Laporan Saya",
            href: "/kasiekbang/laporan",
            icon: "Send",
            module: "laporan_kasi",
            siap: true,
          },
        ],
      },
    ],
  },
  KASI_KESOS: {
    beranda: {
      id: "kasikesos-beranda",
      label: "Beranda",
      href: "/kasikesos",
      icon: "LayoutGrid",
      module: "beranda",
      siap: true,
    },
    groups: [
      {
        id: "kasikesos-perencanaan",
        label: "PERENCANAAN",
        icon: "Target",
        defaultOpen: true,
        items: [
          {
            id: "kasikesos-progja",
            label: "Rencana Program Kerja",
            href: "/kasikesos/rencana-program-kerja",
            icon: "ClipboardList",
            module: "rencana",
            siap: true,
          },
          {
            id: "kasikesos-giat",
            label: "Rencana Giat",
            href: "/kasikesos/rencana-giat",
            icon: "CalendarCheck2",
            module: "rencana",
            siap: true,
          },
        ],
      },
      {
        id: "kasikesos-potensi",
        label: "DATA POTENSI",
        icon: "PieChart",
        defaultOpen: true,
        items: [
          {
            id: "kasikesos-ormas",
            label: "Ormas / Kelompok",
            href: "/kasikesos/potensi/ormas",
            icon: "Users",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasikesos-politik",
            label: "Kelembagaan Politik",
            href: "/kasikesos/potensi/politik",
            icon: "Landmark",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "kasikesos-pendidikan",
            label: "Lembaga Pendidikan",
            href: "/kasikesos/potensi/pendidikan",
            icon: "GraduationCap",
            module: "potensi_sendiri",
            siap: true,
          },
        ],
      },
      {
        id: "kasikesos-master",
        label: "MASTER REFERENSI",
        icon: "Database",
        defaultOpen: false,
        items: [
          {
            id: "kasikesos-master-agama",
            label: "Agama",
            href: "/kasikesos/master/agama",
            icon: "BookOpen",
            module: "master_referensi",
            siap: true,
          },
          {
            id: "kasikesos-master-pendidikan",
            label: "Pendidikan",
            href: "/kasikesos/master/pendidikan",
            icon: "GraduationCap",
            module: "master_referensi",
            siap: true,
          },
          {
            id: "kasikesos-master-goldar",
            label: "Golongan Darah",
            href: "/kasikesos/master/golongan-darah",
            icon: "Droplets",
            module: "master_referensi",
            siap: true,
          },
          {
            id: "kasikesos-master-etnis",
            label: "Etnis / Suku",
            href: "/kasikesos/master/etnis",
            icon: "Globe",
            module: "master_referensi",
            siap: true,
          },
          {
            id: "kasikesos-master-disabilitas",
            label: "Disabilitas",
            href: "/kasikesos/master/disabilitas",
            icon: "Accessibility",
            module: "master_referensi",
            siap: true,
          },
        ],
      },
      {
        id: "kasikesos-analisis",
        label: "ANALISIS SDM",
        icon: "BarChart3",
        defaultOpen: false,
        items: [
          {
            id: "kasikesos-sdm-umur",
            label: "Agregat Umur",
            href: "/kasikesos/analisis-sdm/umur",
            icon: "UsersRound",
            module: "laporan_turunan",
            siap: true,
          },
          {
            id: "kasikesos-sdm-pendidikan",
            label: "Agregat Pendidikan",
            href: "/kasikesos/analisis-sdm/pendidikan",
            icon: "BookOpen",
            module: "laporan_turunan",
            siap: true,
          },
          {
            id: "kasikesos-sdm-disabilitas",
            label: "Agregat Disabilitas",
            href: "/kasikesos/analisis-sdm/disabilitas",
            icon: "Accessibility",
            module: "laporan_turunan",
            siap: true,
          },
          {
            id: "kasikesos-sdm-tenaga-kerja",
            label: "Agregat Tenaga Kerja",
            href: "/kasikesos/analisis-sdm/tenaga-kerja",
            icon: "Briefcase",
            module: "laporan_turunan",
            siap: true,
          },
          {
            id: "kasikesos-sdm-mata-pencaharian",
            label: "Agregat Mata Pencaharian",
            href: "/kasikesos/analisis-sdm/mata-pencaharian",
            icon: "Wallet",
            module: "laporan_turunan",
            siap: true,
          },
          {
            id: "kasikesos-sdm-agama",
            label: "Agregat Agama",
            href: "/kasikesos/analisis-sdm/agama",
            icon: "Landmark",
            module: "laporan_turunan",
            siap: true,
          },
        ],
      },
      {
        id: "kasikesos-laporan",
        label: "LAPORAN",
        icon: "FileText",
        defaultOpen: false,
        items: [
          {
            id: "kasikesos-laporan-saya",
            label: "Laporan Saya",
            href: "/kasikesos/laporan",
            icon: "Send",
            module: "laporan_kasi",
            siap: true,
          },
        ],
      },
    ],
  },
  SEKEL: {
    beranda: {
      id: "sekel-beranda",
      label: "Beranda",
      href: "/sekel",
      icon: "LayoutGrid",
      module: "beranda",
      siap: true,
    },
    groups: [
      {
        id: "sekel-perencanaan",
        label: "PERENCANAAN",
        icon: "Target",
        defaultOpen: true,
        items: [
          {
            id: "sekel-progja",
            label: "Rencana Program Kerja",
            href: "/sekel/rencana-program-kerja",
            icon: "ClipboardList",
            module: "rencana",
            siap: true,
          },
          {
            id: "sekel-giat",
            label: "Rencana Giat",
            href: "/sekel/rencana-giat",
            icon: "CalendarCheck2",
            module: "rencana",
            siap: true,
          },
        ],
      },
      {
        id: "sekel-persuratan",
        label: "PERSURATAN",
        icon: "Mail",
        defaultOpen: true,
        items: [
          {
            id: "sekel-surat-masuk",
            label: "Administrasi Surat Masuk",
            href: "/sekel/surat-masuk",
            icon: "Inbox",
            module: "surat_masuk",
            siap: true,
          },
          {
            id: "sekel-surat-keluar",
            label: "Administrasi Surat Keluar",
            href: "/sekel/surat-keluar",
            icon: "Send",
            module: "surat_keluar",
            siap: true,
          },
        ],
      },
      {
        id: "sekel-potensi",
        label: "DATA POTENSI",
        icon: "PieChart",
        defaultOpen: true,
        items: [
          {
            id: "sekel-periode-potensi",
            label: "Periode Potensi",
            href: "/sekel/periode-potensi",
            icon: "CalendarClock",
            module: "potensi_sendiri",
            siap: true,
          },
          {
            id: "sekel-katalog-indikator",
            label: "Katalog Indikator",
            href: "/sekel/katalog-indikator",
            icon: "ListChecks",
            module: "katalog_indikator",
            siap: true,
          },
        ],
      },
      {
        id: "sekel-pengawasan",
        label: "PENGAWASAN",
        icon: "ShieldCheck",
        defaultOpen: false,
        items: [
          {
            id: "sekel-audit-log",
            label: "Audit Log",
            href: "/sekel/audit-log",
            icon: "History",
            module: "audit_log",
            siap: true,
          },
        ],
      },
    ],
  },
  LURAH: {
    beranda: {
      id: "lurah-beranda",
      label: "Beranda",
      href: "/lurah",
      icon: "LayoutGrid",
      module: "beranda",
      siap: true,
    },
    groups: [
      {
        id: "lurah-persetujuan",
        label: "PERSETUJUAN",
        icon: "CheckSquare",
        defaultOpen: true,
        items: [
          {
            id: "lurah-persetujuan-rencana",
            label: "Program Kerja & Rencana Giat",
            href: "/lurah/persetujuan-rencana",
            icon: "ClipboardCheck",
            module: "rencana",
            siap: true,
          },
          {
            id: "lurah-disposisi",
            label: "Disposisi Surat",
            href: "/lurah/disposisi-surat",
            icon: "Inbox",
            module: "surat_masuk",
            siap: true,
          },
          {
            id: "lurah-surat-keluar",
            label: "Persetujuan Surat Keluar",
            href: "/lurah/persetujuan-surat-keluar",
            icon: "Send",
            module: "surat_keluar",
            siap: true,
          },
        ],
      },
      {
        id: "lurah-monitoring",
        label: "LAPORAN & POTENSI",
        icon: "BarChart3",
        defaultOpen: true,
        items: [
          {
            id: "lurah-laporan-kasi",
            label: "Laporan Kasi",
            href: "/lurah/laporan-kasi",
            icon: "FileText",
            module: "laporan_kasi",
            siap: true,
          },
          {
            id: "lurah-potensi",
            label: "Data Potensi",
            href: "/lurah/data-potensi",
            icon: "PieChart",
            module: "potensi_lain",
            siap: true,
          },
        ],
      },
    ],
  },
};

export function getRoleByPrefix(prefix: string): RoleDefinition | undefined {
  const normalized = prefix.toLowerCase();
  return Object.values(ROLE_DEFINITIONS).find((r) => r.prefix === normalized);
}

export function getRoleDefinition(role: RoleCode): RoleDefinition {
  return ROLE_DEFINITIONS[role];
}

export function getMenuForRole(role: RoleCode): RoleMenuConfig {
  return ROLE_MENUS[role];
}

export function findMenuItemByPath(
  role: RoleCode,
  pathname: string
): MenuItemConfig | undefined {
  const menu = ROLE_MENUS[role];
  if (menu.beranda.href === pathname) {
    return menu.beranda;
  }
  for (const group of menu.groups) {
    const found = group.items.find((item) => item.href === pathname);
    if (found) return found;
    if (group.subGroups) {
      for (const sub of group.subGroups) {
        const subFound = sub.items.find((item) => item.href === pathname);
        if (subFound) return subFound;
      }
    }
  }
  return undefined;
}

export function hasPermission(
  role: RoleCode,
  moduleKey: ModuleKey,
  action: PermissionAction
): boolean {
  const actions = ROLE_PERMISSIONS[moduleKey]?.[role];
  if (!actions) return false;
  return actions.includes(action);
}
