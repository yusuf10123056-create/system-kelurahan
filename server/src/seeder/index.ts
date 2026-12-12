import { eq } from "drizzle-orm";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { db, type AppDatabase } from "../application/database";
import {
  indikator,
  indikatorKomponen,
  indikatorOpsi,
  kelurahanProfil,
  potensiBab,
  potensiSubbab,
  roles,
  users,
} from "../schema";

interface KatalogJson {
  babs: Array<{ kode: string; nama: string; urutan: number }>;
  subbabs: Array<{
    kode: string;
    bab_kode: string;
    nama: string;
    owner_role_kode: string;
    urutan: number;
  }>;
  indikators: Array<{
    kode: string;
    subbab_kode: string;
    label: string;
    satuan: string;
    tipe_input: string;
    sumber: string;
    urutan: number;
    komponen: Array<{ kode: string; label: string; urutan: number }>;
    opsi: Array<{ nilai: string; urutan: number }>;
  }>;
}

const ROLES_SEED = [
  {
    kode: "LURAH",
    prefix: "lurah",
    nama_ui: "Lurah",
    label_sidebar: "LURAH",
    inisial: "L",
    deskripsi:
      "Persetujuan program kerja, disposisi surat masuk, pengesahan surat keluar, dan ringkasan kelurahan.",
  },
  {
    kode: "SEKEL",
    prefix: "sekel",
    nama_ui: "Sekretaris Kelurahan",
    label_sidebar: "SEKRETARIS KELURAHAN",
    inisial: "S",
    deskripsi:
      "Verifikasi rencana, administrasi surat masuk/keluar, kunci periode Potensi, katalog indikator, dan audit log.",
  },
  {
    kode: "KASI_PEM",
    prefix: "kasipem",
    nama_ui: "Kasi Pemerintahan",
    label_sidebar: "KASI PEMERINTAHAN",
    inisial: "K",
    deskripsi:
      "Master data, kependudukan (SSOT), layanan adminduk/capil/pertanahan, trantibum, pengurus RW/RT, dan Potensi PEM.",
  },
  {
    kode: "KASI_EKBANG",
    prefix: "kasiekbang",
    nama_ui: "Kasi Ekonomi & Pembangunan",
    label_sidebar: "KASI EKBANG",
    inisial: "E",
    deskripsi:
      "Perencanaan bidang Ekbang, Potensi kelembagaan ekonomi (I.F) & prasarana/sarana (IV.A-L), serta analisis prasarana.",
  },
  {
    kode: "KASI_KESOS",
    prefix: "kasikesos",
    nama_ui: "Kasi Kesejahteraan Sosial",
    label_sidebar: "KASI KESOS",
    inisial: "KS",
    deskripsi:
      "Perencanaan bidang Kesos, Potensi ormas & pendidikan (I.D, I.G), analisis SDM turunan penduduk, dan laporan seksi.",
  },
] as const;

const DEMO_USERS_SEED = [
  {
    username: "lurah",
    nama_lengkap: "Lurah Lebakgede",
    role_kode: "LURAH",
  },
  {
    username: "sekel",
    nama_lengkap: "Sekretaris Kelurahan",
    role_kode: "SEKEL",
  },
  {
    username: "kasipem",
    nama_lengkap: "Kasi Pemerintahan",
    role_kode: "KASI_PEM",
  },
  {
    username: "kasiekbang",
    nama_lengkap: "Kasi Ekonomi & Pembangunan",
    role_kode: "KASI_EKBANG",
  },
  {
    username: "kasikesos",
    nama_lengkap: "Kasi Kesejahteraan Sosial",
    role_kode: "KASI_KESOS",
  },
] as const;

export async function seedDatabase(
  targetDb: AppDatabase = db,
  options?: { passwordCost?: number; skipKatalog?: boolean }
): Promise<void> {
  const passwordCost = options?.passwordCost ?? 10;

  // 1. Roles (5)
  for (const r of ROLES_SEED) {
    await targetDb
      .insert(roles)
      .values(r)
      .onConflictDoUpdate({
        target: roles.kode,
        set: {
          prefix: r.prefix,
          nama_ui: r.nama_ui,
          label_sidebar: r.label_sidebar,
          inisial: r.inisial,
          deskripsi: r.deskripsi,
        },
      });
  }

  // 2. Profil Kelurahan (singleton id=1)
  await targetDb
    .insert(kelurahanProfil)
    .values({
      id: 1,
      nama_aplikasi: "Satu Data Lebakgede",
      nama_kelurahan: "Kelurahan Lebakgede",
      kecamatan: "Kecamatan Coblong",
      kota: "Kota Bandung",
      subjudul_topbar: "Kecamatan Coblong, Kota Bandung",
      kode_wilayah_singkat: "Lebakgede",
    })
    .onConflictDoNothing({ target: kelurahanProfil.id });

  // 3. 5 Demo Users
  const defaultPasswordHash = await Bun.password.hash("lebakgede2026", {
    algorithm: "bcrypt",
    cost: passwordCost,
  });

  for (const u of DEMO_USERS_SEED) {
    const existing = await targetDb.query.users.findFirst({
      where: eq(users.username, u.username),
    });
    if (!existing) {
      await targetDb.insert(users).values({
        username: u.username,
        password_hash: defaultPasswordHash,
        nama_lengkap: u.nama_lengkap,
        role_kode: u.role_kode,
        aktif: true,
      });
    }
  }

  if (options?.skipKatalog) {
    return;
  }

  // 4. Katalog Potensi dari data/katalog.json
  const katalogPath = resolve(import.meta.dir, "data/katalog.json");
  const katalog = JSON.parse(readFileSync(katalogPath, "utf8")) as KatalogJson;

  for (const b of katalog.babs) {
    await targetDb
      .insert(potensiBab)
      .values(b)
      .onConflictDoNothing({ target: potensiBab.kode });
  }

  for (const s of katalog.subbabs) {
    await targetDb
      .insert(potensiSubbab)
      .values(s)
      .onConflictDoNothing({ target: potensiSubbab.kode });
  }

  for (const ind of katalog.indikators) {
    let existingInd = await targetDb.query.indikator.findFirst({
      where: eq(indikator.kode, ind.kode),
    });

    if (!existingInd) {
      const [inserted] = await targetDb
        .insert(indikator)
        .values({
          kode: ind.kode,
          subbab_kode: ind.subbab_kode,
          label: ind.label,
          satuan: ind.satuan,
          tipe_input: ind.tipe_input,
          sumber: ind.sumber,
          urutan: ind.urutan,
        })
        .returning();
      existingInd = inserted;
    }

    if (!existingInd) continue;

    for (const k of ind.komponen) {
      await targetDb
        .insert(indikatorKomponen)
        .values({
          indikator_id: existingInd.id,
          kode: k.kode,
          label: k.label,
          urutan: k.urutan,
        })
        .onConflictDoNothing();
    }

    for (const o of ind.opsi) {
      await targetDb
        .insert(indikatorOpsi)
        .values({
          indikator_id: existingInd.id,
          nilai: o.nilai,
          urutan: o.urutan,
        })
        .onConflictDoNothing();
    }
  }
}

if (import.meta.main) {
  console.log("Menjalankan seeder database kelurahan...");
  await seedDatabase(db);
  console.log("✅ Seeder selesai.");
  process.exit(0);
}
