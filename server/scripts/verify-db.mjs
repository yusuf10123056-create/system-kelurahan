import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const katalog = JSON.parse(
  readFileSync(resolve(root, "src/seeder/data/katalog.json"), "utf8")
);

const db = new PGlite();

let passed = 0;
let failed = 0;

async function checkPass(name, fn) {
  try {
    await fn();
    passed++;
  } catch (err) {
    failed++;
    console.error(`❌ GAGAL [HARUS SUKSES]: ${name}\n   -> ${err.message}`);
  }
}

async function checkReject(name, sqlText, params = []) {
  try {
    await db.query(sqlText, params);
    failed++;
    console.error(`❌ GAGAL [HARUS DITOLAK]: ${name}`);
  } catch {
    passed++;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

console.log("Menjalankan migrasi Drizzle (0000_init.sql & 0001_integrity.sql) di PGlite...");
await migrate(drizzle(db), { migrationsFolder: resolve(root, "drizzle") });

// 1. Cek jumlah tabel = 45
await checkPass("1. Jumlah tabel tepat 45", async () => {
  const res = await db.query(
    `SELECT count(*)::int AS total FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
  );
  assert(res.rows[0].total === 45, `Ditemukan ${res.rows[0].total} tabel, seharusnya 45`);
});

// 2. Seed roles, profil, users, wilayah, master dasar
const rolesData = [
  ["LURAH", "lurah", "Lurah", "LURAH", "L"],
  ["SEKEL", "sekel", "Sekretaris Kelurahan", "SEKRETARIS KELURAHAN", "S"],
  ["KASI_PEM", "kasipem", "Kasi Pemerintahan", "KASI PEMERINTAHAN", "K"],
  ["KASI_EKBANG", "kasiekbang", "Kasi Ekonomi & Pembangunan", "KASI EKBANG", "E"],
  ["KASI_KESOS", "kasikesos", "Kasi Kesejahteraan Sosial", "KASI KESOS", "KS"],
];

await checkPass("2. Seed 5 roles berhasil", async () => {
  for (const r of rolesData) {
    await db.query(
      `INSERT INTO roles (kode, prefix, nama_ui, label_sidebar, inisial) VALUES ($1,$2,$3,$4,$5)`,
      r
    );
  }
  const c = await db.query(`SELECT count(*)::int AS n FROM roles`);
  assert(c.rows[0].n === 5, "Jumlah roles != 5");
});

await checkPass("3. Seed kelurahan_profil (id=1) berhasil", async () => {
  await db.query(
    `INSERT INTO kelurahan_profil (id, nama_aplikasi, nama_kelurahan, kecamatan, kota, subjudul_topbar, kode_wilayah_singkat)
     VALUES (1, 'Satu Data Lebakgede', 'Kelurahan Lebakgede', 'Kecamatan Coblong', 'Kota Bandung', 'Kecamatan Coblong, Kota Bandung', 'Lebakgede')`
  );
});

await checkReject(
  "4. kelurahan_profil menolak baris kedua (id=2)",
  `INSERT INTO kelurahan_profil (id, nama_aplikasi, nama_kelurahan, kecamatan, kota, subjudul_topbar, kode_wilayah_singkat)
   VALUES (2, 'A', 'B', 'C', 'D', 'E', 'F')`
);

const userRes = await db.query(
  `INSERT INTO users (username, password_hash, nama_lengkap, role_kode) VALUES ('kasipem', 'hash', 'Kasi PEM', 'KASI_PEM') RETURNING id`
);
const userId = userRes.rows[0].id;

const userSekelRes = await db.query(
  `INSERT INTO users (username, password_hash, nama_lengkap, role_kode) VALUES ('sekel', 'hash', 'Sekel', 'SEKEL') RETURNING id`
);
const sekelId = userSekelRes.rows[0].id;

await checkReject(
  "5. Username unik case-insensitive (KASIPEM ditolak)",
  `INSERT INTO users (username, password_hash, nama_lengkap, role_kode) VALUES ('KASIPEM', 'hash', 'Duplikat', 'KASI_PEM')`
);

await checkReject(
  "6. Role tidak dikenal ditolak oleh FK roles(kode)",
  `INSERT INTO users (username, password_hash, nama_lengkap, role_kode) VALUES ('anon', 'hash', 'Anon', 'ADMIN_PALSU')`
);

// Seed katalog.json (3 bab, 28 subbab, 156 indikator, 225 komponen, 32 opsi)
await checkPass("7. Seed katalog.json (156 indikator, 225 komponen, 32 opsi) tanpa error FK", async () => {
  for (const b of katalog.babs) {
    await db.query(
      `INSERT INTO potensi_bab (kode, nama, urutan) VALUES ($1,$2,$3)`,
      [b.kode, b.nama, b.urutan]
    );
  }
  for (const s of katalog.subbabs) {
    await db.query(
      `INSERT INTO potensi_subbab (kode, bab_kode, nama, owner_role_kode, urutan) VALUES ($1,$2,$3,$4,$5)`,
      [s.kode, s.bab_kode, s.nama, s.owner_role_kode, s.urutan]
    );
  }
  for (const ind of katalog.indikators) {
    const r = await db.query(
      `INSERT INTO indikator (kode, subbab_kode, label, satuan, tipe_input, sumber, urutan)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [ind.kode, ind.subbab_kode, ind.label, ind.satuan, ind.tipe_input, ind.sumber, ind.urutan]
    );
    const indId = r.rows[0].id;
    for (const k of ind.komponen) {
      await db.query(
        `INSERT INTO indikator_komponen (indikator_id, kode, label, urutan) VALUES ($1,$2,$3,$4)`,
        [indId, k.kode, k.label, k.urutan]
      );
    }
    for (const o of ind.opsi) {
      await db.query(
        `INSERT INTO indikator_opsi (indikator_id, nilai, urutan) VALUES ($1,$2,$3)`,
        [indId, o.nilai, o.urutan]
      );
    }
  }
  const cBab = (await db.query(`SELECT count(*)::int AS n FROM potensi_bab`)).rows[0].n;
  const cSub = (await db.query(`SELECT count(*)::int AS n FROM potensi_subbab`)).rows[0].n;
  const cInd = (await db.query(`SELECT count(*)::int AS n FROM indikator`)).rows[0].n;
  const cKom = (await db.query(`SELECT count(*)::int AS n FROM indikator_komponen`)).rows[0].n;
  const cOps = (await db.query(`SELECT count(*)::int AS n FROM indikator_opsi`)).rows[0].n;
  assert(cBab === 3 && cSub === 28 && cInd === 156 && cKom === 225 && cOps === 32,
    `Hitungan katalog tidak cocok: bab=${cBab}, sub=${cSub}, ind=${cInd}, kom=${cKom}, ops=${cOps}`);
});

// Wilayah
const rw1 = (await db.query(`INSERT INTO rw (no, nama) VALUES ('01', 'RW 01') RETURNING id`)).rows[0].id;
const rw2 = (await db.query(`INSERT INTO rw (no, nama) VALUES ('02', 'RW 02') RETURNING id`)).rows[0].id;
const rt11 = (await db.query(`INSERT INTO rt (rw_id, no, nama) VALUES ($1, '01', 'RT 01') RETURNING id`, [rw1])).rows[0].id;
const rt21 = (await db.query(`INSERT INTO rt (rw_id, no, nama) VALUES ($1, '01', 'RT 01') RETURNING id`, [rw2])).rows[0].id;

await checkReject("8. Nomor RW duplikat ditolak", `INSERT INTO rw (no, nama) VALUES ('01', 'RW Satu')`);
await checkReject("9. Nama RW duplikat case-insensitive ditolak", `INSERT INTO rw (no, nama) VALUES ('09', 'rw 01')`);
await checkReject("10. Nomor RT duplikat dalam RW yang sama ditolak", `INSERT INTO rt (rw_id, no, nama) VALUES ($1, '01', 'RT Lain')`, [rw1]);
await checkReject("11. Hapus RW yang punya RT ditolak (FK RESTRICT)", `DELETE FROM rw WHERE id = $1`, [rw1]);

// Master references
const agamaId = (await db.query(`INSERT INTO ref_agama (nama) VALUES ('Islam') RETURNING id`)).rows[0].id;
const mpId = (await db.query(`INSERT INTO ref_mata_pencaharian (nama) VALUES ('Wiraswasta') RETURNING id`)).rows[0].id;
const pkId = (await db.query(`INSERT INTO ref_pekerjaan (nama, mata_pencaharian_id) VALUES ('Wiraswasta', $1) RETURNING id`, [mpId])).rows[0].id;
const pendId = (await db.query(`INSERT INTO ref_pendidikan (nama, jenjang) VALUES ('SLTA/sederajat', 'MENENGAH') RETURNING id`)).rows[0].id;
const hubKepalaId = (await db.query(`INSERT INTO ref_hubungan_keluarga (nama, is_kepala) VALUES ('Kepala Keluarga', true) RETURNING id`)).rows[0].id;
const hubAnakId = (await db.query(`INSERT INTO ref_hubungan_keluarga (nama, is_kepala) VALUES ('Anak', false) RETURNING id`)).rows[0].id;
const kawinId = (await db.query(`INSERT INTO ref_status_kawin (nama) VALUES ('Belum Kawin') RETURNING id`)).rows[0].id;
const jnsLayananAdmindukId = (await db.query(`INSERT INTO ref_jenis_layanan (nama, kategori) VALUES ('KTP-el', 'ADMINDUK') RETURNING id`)).rows[0].id;
const jnsLayananTanahId = (await db.query(`INSERT INTO ref_jenis_layanan (nama, kategori) VALUES ('Surat Keterangan Tanah', 'PERTANAHAN') RETURNING id`)).rows[0].id;
const jnsKejadianId = (await db.query(`INSERT INTO ref_jenis_kejadian (nama) VALUES ('Banjir') RETURNING id`)).rows[0].id;
const jabId = (await db.query(`INSERT INTO ref_jabatan_pengurus (nama, tingkat) VALUES ('Ketua', 'KEDUANYA') RETURNING id`)).rows[0].id;
const seksiRwId = (await db.query(`INSERT INTO ref_seksi_kepengurusan (nama, tingkat) VALUES ('Kesejahteraan Sosial', 'RW') RETURNING id`)).rows[0].id;

await checkReject("12. Nama master unik case-insensitive (islam ditolak)", `INSERT INTO ref_agama (nama) VALUES ('islam')`);
await checkReject("13. Hanya boleh satu master hubungan bertanda is_kepala=true", `INSERT INTO ref_hubungan_keluarga (nama, is_kepala) VALUES ('Kepala Lain', true)`);
await checkPass("14. Seksi kepengurusan nama sama di tingkat berbeda (RT vs RW) diizinkan", async () => {
  await db.query(`INSERT INTO ref_seksi_kepengurusan (nama, tingkat) VALUES ('Kesejahteraan Sosial', 'RT')`);
});
await checkReject("15. Seksi kepengurusan nama sama di tingkat sama (case-insensitive) ditolak", `INSERT INTO ref_seksi_kepengurusan (nama, tingkat) VALUES ('kesejahteraan sosial', 'RW')`);
await checkReject("16. Hapus Mata Pencaharian yang dipakai Pekerjaan ditolak (RESTRICT)", `DELETE FROM ref_mata_pencaharian WHERE id = $1`, [mpId]);
await checkReject("17. Jenjang pendidikan tidak valid ditolak CHECK", `INSERT INTO ref_pendidikan (nama, jenjang) VALUES ('X', 'INVALID')`);
await checkReject("18. Kelompok disabilitas tidak valid ditolak CHECK", `INSERT INTO ref_disabilitas (nama, kelompok) VALUES ('X', 'LAIN')`);

// Kependudukan
await checkReject("19. No KK bukan 16 digit ditolak CHECK", `INSERT INTO keluarga (no_kk, rt_id, alamat, tgl_kk) VALUES ('12345', $1, 'Jl. A', '2025-01-01')`, [rt11]);
const kkId = (await db.query(`INSERT INTO keluarga (no_kk, rt_id, alamat, tgl_kk) VALUES ('3273021001000001', $1, 'Jl. Tubagus Ismail', '2025-01-01') RETURNING id`, [rt11])).rows[0].id;
await checkReject("20. No KK duplikat ditolak UNIQUE", `INSERT INTO keluarga (no_kk, rt_id, alamat, tgl_kk) VALUES ('3273021001000001', $1, 'Jl. B', '2025-01-01')`, [rt11]);
await checkReject("21. Hapus RT yang punya KK ditolak RESTRICT", `DELETE FROM rt WHERE id = $1`, [rt11]);

await checkReject("22. NIK bukan 16 digit ditolak CHECK",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('123', $1, 1, 'Budi', $2, true, 'L', 'Bandung', '1990-01-01', $3, $4, $5, 'TAMAT', $6, 'Ayah', 'Ibu')`,
  [kkId, hubKepalaId, kawinId, agamaId, pendId, pkId]
);

await checkReject("23. Trigger penduduk_kepala_konsisten menolak is_kepala=false untuk Kepala Keluarga",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000011', $1, 1, 'Budi', $2, false, 'L', 'Bandung', '1990-01-01', $3, $4, $5, 'TAMAT', $6, 'Ayah', 'Ibu')`,
  [kkId, hubKepalaId, kawinId, agamaId, pendId, pkId]
);

await checkReject("24. Trigger penduduk_kepala_konsisten menolak is_kepala=true untuk Anak",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000011', $1, 1, 'Budi', $2, true, 'L', 'Bandung', '1990-01-01', $3, $4, $5, 'TAMAT', $6, 'Ayah', 'Ibu')`,
  [kkId, hubAnakId, kawinId, agamaId, pendId, pkId]
);

const pKepalaId = (await db.query(
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000011', $1, 1, 'Budi', $2, true, 'L', 'Bandung', '1990-01-01', $3, $4, $5, 'TAMAT', $6, 'Ayah', 'Ibu') RETURNING id`,
  [kkId, hubKepalaId, kawinId, agamaId, pendId, pkId]
)).rows[0].id;

await checkReject("25. Dua Kepala Keluarga dalam satu KK ditolak partial unique index",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000012', $1, 2, 'Andi', $2, true, 'L', 'Bandung', '1992-01-01', $3, $4, $5, 'TAMAT', $6, 'Ayah', 'Ibu')`,
  [kkId, hubKepalaId, kawinId, agamaId, pendId, pkId]
);

await checkReject("26. NIK duplikat ditolak UNIQUE",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000011', $1, 2, 'Duplikat', $2, false, 'L', 'Bandung', '2010-01-01', $3, $4, $5, 'SEDANG', $6, 'Ayah', 'Ibu')`,
  [kkId, hubAnakId, kawinId, agamaId, pendId, pkId]
);

await checkReject("27. No urut duplikat dalam KK ditolak UNIQUE",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000013', $1, 1, 'Siti', $2, false, 'P', 'Bandung', '2010-01-01', $3, $4, $5, 'SEDANG', $6, 'Ayah', 'Ibu')`,
  [kkId, hubAnakId, kawinId, agamaId, pendId, pkId]
);

await checkReject("28. Tanggal kawin < tanggal lahir ditolak CHECK",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, tgl_kawin, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000014', $1, 2, 'Siti', $2, false, 'P', 'Bandung', '2010-01-01', $3, '2005-01-01', $4, $5, 'SEDANG', $6, 'Ayah', 'Ibu')`,
  [kkId, hubAnakId, kawinId, agamaId, pendId, pkId]
);

await checkReject("29. Tanggal pindah < tanggal lahir ditolak CHECK",
  `INSERT INTO penduduk (nik, keluarga_id, no_urut, nama, hubungan_id, is_kepala, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, tgl_pindah, agama_id, pendidikan_id, status_sekolah, pekerjaan_id, nama_ayah, nama_ibu)
   VALUES ('3273021001000015', $1, 3, 'Siti', $2, false, 'P', 'Bandung', '2010-01-01', $3, '2005-01-01', $4, $5, 'SEDANG', $6, 'Ayah', 'Ibu')`,
  [kkId, hubAnakId, kawinId, agamaId, pendId, pkId]
);

await checkReject("30. Hapus master agama yang dipakai penduduk ditolak RESTRICT", `DELETE FROM ref_agama WHERE id = $1`, [agamaId]);
await checkReject("31. Hapus KK yang masih punya penduduk ditolak RESTRICT", `DELETE FROM keluarga WHERE id = $1`, [kkId]);

await checkPass("32. Mutasi penduduk valid berhasil disimpan", async () => {
  await db.query(
    `INSERT INTO mutasi_penduduk (penduduk_id, jenis, tgl_perubahan, rt_id, alamat, dibuat_oleh) VALUES ($1, 'PINDAH', '2026-01-10', $2, 'Jl. Baru', $3)`,
    [pKepalaId, rt11, userId]
  );
});
await checkReject("33. Hapus penduduk yang sudah punya mutasi ditolak RESTRICT", `DELETE FROM penduduk WHERE id = $1`, [pKepalaId]);

// Penduduk sementara
await checkReject("34. Penduduk sementara selesai_tinggal < mulai_tinggal ditolak CHECK",
  `INSERT INTO penduduk_sementara (nama, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, pekerjaan_id, kedudukan, asal_daerah, rt_id, alamat_tujuan, mulai_tinggal, selesai_tinggal, maksud_tujuan, kontak)
   VALUES ('Rina', 'P', 'Garut', '2000-01-01', $1, $2, $3, $4, 'Mahasiswa', 'Garut', $5, 'Jl. A', '2026-05-01', '2026-04-01', 'Kuliah', '0812')`,
  [kawinId, agamaId, pendId, pkId, rt11]
);

// Administrasi & Composite FKs
await checkReject("35. Layanan dengan kategori tidak cocok jenis_layanan ditolak FK komposit",
  `INSERT INTO layanan (kategori, jenis_layanan_id, no_registrasi, nik_pemohon, nama_pemohon, rt_id, tgl_masuk, dibuat_oleh)
   VALUES ('CAPIL', $1, 'REG-01', '3273021001000011', 'Budi', $2, '2026-01-01', $3)`,
  [jnsLayananAdmindukId, rt11, userId]
);

await checkReject("36. Luas tanah pada layanan non-PERTANAHAN ditolak CHECK",
  `INSERT INTO layanan (kategori, jenis_layanan_id, no_registrasi, nik_pemohon, nama_pemohon, rt_id, luas_tanah_m2, tgl_masuk, dibuat_oleh)
   VALUES ('ADMINDUK', $1, 'REG-02', '3273021001000011', 'Budi', $2, 100, '2026-01-01', $3)`,
  [jnsLayananAdmindukId, rt11, userId]
);

await checkPass("37. Layanan PERTANAHAN dengan luas_tanah_m2 valid berhasil", async () => {
  await db.query(
    `INSERT INTO layanan (kategori, jenis_layanan_id, no_registrasi, pemohon_penduduk_id, nik_pemohon, nama_pemohon, rt_id, luas_tanah_m2, tgl_masuk, dibuat_oleh)
     VALUES ('PERTANAHAN', $1, 'TNH-01', $2, '3273021001000011', 'Budi', $3, 120.5, '2026-01-01', $4)`,
    [jnsLayananTanahId, pKepalaId, rt11, userId]
  );
});

await checkReject("38. Proyek tahun di luar 2000-2100 ditolak CHECK",
  `INSERT INTO proyek (tahun, rt_id, jenis_proyek, ukuran, sifat_proyek, dibuat_oleh) VALUES (1999, $1, 'Drainase', '10m', 'BARU', $2)`,
  [rt11, userId]
);

await checkReject("39. SK Kepengurusan dengan RT milik RW lain ditolak FK komposit (rt_id, rw_id)",
  `INSERT INTO sk_kepengurusan (rw_id, rt_id, penerbit, nomor, tanggal, masa_bakti_mulai, masa_bakti_akhir)
   VALUES ($1, $2, 'Camat', 'SK-01', '2026-01-01', '2026-01-01', '2029-01-01')`,
  [rw1, rt21]
);

const skRw1 = (await db.query(
  `INSERT INTO sk_kepengurusan (rw_id, rt_id, penerbit, nomor, tanggal, masa_bakti_mulai, masa_bakti_akhir)
   VALUES ($1, NULL, 'Lurah', 'SK-RW01', '2026-01-01', '2026-01-01', '2029-01-01') RETURNING id`,
  [rw1]
)).rows[0].id;

await checkReject("40. Pengurus dengan RT milik RW lain ditolak FK komposit",
  `INSERT INTO pengurus (rw_id, rt_id, nama, jabatan_id, seksi_id, jenis_kelamin, kontak, alamat, sk_id)
   VALUES ($1, $2, 'Ketua RT', $3, $4, 'L', '081', 'Alamat', $5)`,
  [rw1, rt21, jabId, seksiRwId, skRw1]
);

await checkReject("41. Pengurus memakai SK milik RW lain ditolak FK komposit (sk_id, rw_id)",
  `INSERT INTO pengurus (rw_id, rt_id, nama, jabatan_id, seksi_id, jenis_kelamin, kontak, alamat, sk_id)
   VALUES ($1, $2, 'Ketua RT', $3, $4, 'L', '081', 'Alamat', $5)`,
  [rw2, rt21, jabId, seksiRwId, skRw1]
);

await checkPass("42. Pengurus dengan RW/RT/SK serasi berhasil", async () => {
  await db.query(
    `INSERT INTO pengurus (rw_id, rt_id, nama, jabatan_id, seksi_id, jenis_kelamin, kontak, alamat, sk_id)
     VALUES ($1, $2, 'Ketua RT 01', $3, $4, 'L', '081', 'Alamat', $5)`,
    [rw1, rt11, jabId, seksiRwId, skRw1]
  );
});

await checkReject("43. Linmas dengan RT milik RW lain ditolak FK komposit",
  `INSERT INTO linmas (rw_id, rt_id, penduduk_id, nama, jenis_kelamin, tempat_lahir, tgl_lahir, status_kawin_id, agama_id, pendidikan_id, pekerjaan_id, alamat, jabatan, masa_bakti_akhir)
   VALUES ($1, $2, $3, 'Budi', 'L', 'Bandung', '1990-01-01', $4, $5, $6, $7, 'Jl. A', 'Anggota', '2028-01-01')`,
  [rw1, rt21, pKepalaId, kawinId, agamaId, pendId, pkId]
);

// Potensi & Trigger DIKUNCI
await checkReject("44. Periode semester 3 ditolak CHECK", `INSERT INTO potensi_periode (tahun, semester) VALUES (2026, 3)`);
await checkReject("45. Periode status DIKUNCI tanpa dikunci_pada ditolak CHECK", `INSERT INTO potensi_periode (tahun, semester, status) VALUES (2026, 1, 'DIKUNCI')`);

const perId = (await db.query(`INSERT INTO potensi_periode (tahun, semester, status) VALUES (2026, 1, 'TERBUKA') RETURNING id`)).rows[0].id;
const indSample = await db.query(`SELECT id FROM indikator LIMIT 1`);
const ind1Id = indSample.rows[0].id;
const komSample = await db.query(`SELECT id FROM indikator_komponen WHERE indikator_id = $1 LIMIT 1`, [ind1Id]);
const kom1Id = komSample.rows[0].id;
const komOther = await db.query(`SELECT id FROM indikator_komponen WHERE indikator_id <> $1 LIMIT 1`, [ind1Id]);
const komOtherId = komOther.rows[0].id;

await checkReject("46. Potensi nilai dengan komponen milik indikator lain ditolak FK komposit",
  `INSERT INTO potensi_nilai (periode_id, rt_id, indikator_id, komponen_id, nilai_num, diubah_oleh)
   VALUES ($1, $2, $3, $4, 10, $5)`,
  [perId, rt11, ind1Id, komOtherId, userId]
);

await checkReject("47. Potensi nilai negatif ditolak CHECK",
  `INSERT INTO potensi_nilai (periode_id, rt_id, indikator_id, komponen_id, nilai_num, diubah_oleh)
   VALUES ($1, $2, $3, $4, -1, $5)`,
  [perId, rt11, ind1Id, kom1Id, userId]
);

await checkReject("48. Potensi nilai kosong (num & text null) ditolak CHECK",
  `INSERT INTO potensi_nilai (periode_id, rt_id, indikator_id, komponen_id, diubah_oleh)
   VALUES ($1, $2, $3, $4, $5)`,
  [perId, rt11, ind1Id, kom1Id, userId]
);

const nilaiId = (await db.query(
  `INSERT INTO potensi_nilai (periode_id, rt_id, indikator_id, komponen_id, nilai_num, diubah_oleh)
   VALUES ($1, $2, $3, $4, 5, $5) RETURNING id`,
  [perId, rt11, ind1Id, kom1Id, userId]
)).rows[0].id;

await checkPass("49. Kunci periode potensi berhasil", async () => {
  await db.query(`UPDATE potensi_periode SET status = 'DIKUNCI', dikunci_oleh = $1, dikunci_pada = now() WHERE id = $2`, [sekelId, perId]);
});

await checkReject("50. Trigger potensi_nilai_periode_terkunci menolak UPDATE saat DIKUNCI",
  `UPDATE potensi_nilai SET nilai_num = 99 WHERE id = $1`, [nilaiId]
);
await checkReject("51. Trigger potensi_nilai_periode_terkunci menolak DELETE saat DIKUNCI",
  `DELETE FROM potensi_nilai WHERE id = $1`, [nilaiId]
);
await checkReject("52. Trigger potensi_nilai_periode_terkunci menolak INSERT baru saat DIKUNCI",
  `INSERT INTO potensi_nilai (periode_id, rt_id, indikator_id, komponen_id, nilai_num, diubah_oleh) VALUES ($1, $2, $3, $4, 7, $5)`,
  [perId, rt21, ind1Id, kom1Id, userId]
);

// Alur kerja: Rencana, Surat Masuk/Disposisi CASCADE, Audit Log append-only
const progId = (await db.query(
  `INSERT INTO rencana (jenis, tahun, bidang_role_kode, nama, penanggung_jawab, anggaran, lokasi_rw_id, lokasi_rt_id, lokasi_teks, dibuat_oleh)
   VALUES ('PROGRAM_KERJA', 2026, 'KASI_PEM', 'Program A', 'Kasi PEM', 1000000, $1, $2, 'RW 01 RT 01', $3) RETURNING id`,
  [rw1, rt11, userId]
)).rows[0].id;

await checkReject("53. PROGRAM_KERJA tidak boleh punya parent_id (CHECK)",
  `INSERT INTO rencana (jenis, parent_id, tahun, bidang_role_kode, nama, penanggung_jawab, lokasi_teks, dibuat_oleh)
   VALUES ('PROGRAM_KERJA', $1, 2026, 'KASI_PEM', 'Program B', 'Kasi PEM', 'Kelurahan', $2)`,
  [progId, userId]
);

await checkReject("54. Rencana dengan lokasi RT milik RW lain ditolak FK komposit",
  `INSERT INTO rencana (jenis, parent_id, tahun, bidang_role_kode, nama, penanggung_jawab, lokasi_rw_id, lokasi_rt_id, lokasi_teks, dibuat_oleh)
   VALUES ('RENCANA_GIAT', $1, 2026, 'KASI_PEM', 'Giat 1', 'Kasi PEM', $2, $3, 'Lokasi', $4)`,
  [progId, rw1, rt21, userId]
);

await db.query(
  `INSERT INTO rencana (jenis, parent_id, tahun, bidang_role_kode, nama, penanggung_jawab, lokasi_teks, dibuat_oleh)
   VALUES ('RENCANA_GIAT', $1, 2026, 'KASI_PEM', 'Giat 1', 'Kasi PEM', 'Kelurahan', $2)`,
  [progId, userId]
);
await checkReject("55. Program Kerja yang punya Giat tidak bisa dihapus (RESTRICT)", `DELETE FROM rencana WHERE id = $1`, [progId]);

// Surat masuk & Disposisi CASCADE
const smId = (await db.query(
  `INSERT INTO surat_masuk (tahun, nomor_urut, no_agenda, nomor_surat, tgl_surat, tgl_diterima, asal_instansi, perihal, sifat, dibuat_oleh)
   VALUES (2026, 1, '001/2026', 'SM-001', '2026-01-05', '2026-01-06', 'Kecamatan', 'Undangan', 'BIASA', $1) RETURNING id`,
  [sekelId]
)).rows[0].id;

await checkReject("56. Nomor agenda surat masuk tahun+urut duplikat ditolak UNIQUE",
  `INSERT INTO surat_masuk (tahun, nomor_urut, no_agenda, nomor_surat, tgl_surat, tgl_diterima, asal_instansi, perihal, sifat, dibuat_oleh)
   VALUES (2026, 1, '002/2026', 'SM-002', '2026-01-05', '2026-01-06', 'Kecamatan', 'Undangan 2', 'BIASA', $1)`,
  [sekelId]
);

await db.query(
  `INSERT INTO disposisi (surat_id, dari_user_id, kepada_role_kode, instruksi) VALUES ($1, $2, 'KASI_PEM', 'Tindak lanjuti')`,
  [smId, sekelId]
);

await checkReject("57. Satu disposisi per surat per role tujuan (UNIQUE)",
  `INSERT INTO disposisi (surat_id, dari_user_id, kepada_role_kode, instruksi) VALUES ($1, $2, 'KASI_PEM', 'Ganda')`,
  [smId, sekelId]
);

await checkPass("58. Hapus surat_masuk ikut menghapus disposisi (CASCADE)", async () => {
  await db.query(`DELETE FROM surat_masuk WHERE id = $1`, [smId]);
  const c = (await db.query(`SELECT count(*)::int AS n FROM disposisi WHERE surat_id = $1`, [smId])).rows[0].n;
  assert(c === 0, "Disposisi tidak ikut terhapus");
});

// Audit log append-only
const auditId = (await db.query(
  `INSERT INTO audit_log (user_id, pengguna, role_kode, aksi, entitas, keterangan) VALUES ($1, 'Kasi PEM', 'KASI_PEM', 'LOGIN', 'auth', 'Login tes') RETURNING id`,
  [userId]
)).rows[0].id;

await checkReject("59. Trigger audit_log_tanpa_ubah_hapus menolak UPDATE", `UPDATE audit_log SET keterangan = 'diubah' WHERE id = $1`, [auditId]);
await checkReject("60. Trigger audit_log_tanpa_ubah_hapus menolak DELETE", `DELETE FROM audit_log WHERE id = $1`, [auditId]);

console.log(`\nRingkasan db:verify -> Lulus: ${passed}, Gagal: ${failed}`);
if (failed > 0) {
  process.exit(1);
}
console.log("✅ SEMUA PEMERIKSAAN INTEGRITAS SKEMA LULUS!");
