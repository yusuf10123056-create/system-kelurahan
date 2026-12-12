import { and, count, eq } from "drizzle-orm";
import { db, type AppDatabase } from "../application/database";
import {
  disposisi,
  indikator,
  indikatorKomponen,
  keluarga,
  laporan,
  linmas,
  mutasiPenduduk,
  notifikasi,
  penduduk,
  pendudukSementara,
  pengurus,
  potensiNilai,
  potensiPeriode,
  refAgama,
  refDisabilitas,
  refEtnis,
  refGolDarah,
  refHubunganKeluarga,
  refJabatanPengurus,
  refJenisKejadian,
  refJenisLayanan,
  refJenisUsahaEkonomi,
  refMataPencaharian,
  refPekerjaan,
  refPendidikan,
  refSeksiKepengurusan,
  refStatusKawin,
  rencana,
  rencanaRiwayat,
  rt,
  rw,
  skKepengurusan,
  suratKeluar,
  suratMasuk,
  users,
} from "../schema";
import {
  STANDARD_AGAMA,
  STANDARD_DISABILITAS,
  STANDARD_ETNIS,
  STANDARD_GOL_DARAH,
  STANDARD_HUBUNGAN_KELUARGA,
  STANDARD_JABATAN_PENGURUS,
  STANDARD_JENIS_KEJADIAN,
  STANDARD_JENIS_LAYANAN,
  STANDARD_JENIS_USAHA_EKONOMI,
  STANDARD_MATA_PENCAHARIAN,
  STANDARD_PENDIDIKAN,
  STANDARD_SEKSI_KEPENGURUSAN,
  STANDARD_STATUS_KAWIN,
} from "./data/standar-master";
import { seedDatabase } from "./index";

export async function seedDemoData(
  targetDb: AppDatabase = db,
  options?: { passwordCost?: number }
): Promise<void> {
  await seedDatabase(targetDb, { passwordCost: options?.passwordCost });

  // Skip demo data if keluarga & rencana already seeded
  const [existingRencana] = await targetDb
    .select({ total: count() })
    .from(rencana);
  const [existingKeluarga] = await targetDb
    .select({ total: count() })
    .from(keluarga);
  if ((existingRencana?.total ?? 0) > 0 && (existingKeluarga?.total ?? 0) > 0) {
    return;
  }

  const allUsers = await targetDb.select().from(users);
  const userByUsername = new Map(allUsers.map((u) => [u.username, u]));
  const kasipemUser = userByUsername.get("kasipem")!;
  const kasiekbangUser = userByUsername.get("kasiekbang")!;
  const kasikesosUser = userByUsername.get("kasikesos")!;
  const sekelUser = userByUsername.get("sekel")!;
  const lurahUser = userByUsername.get("lurah")!;

  // 1. Wilayah: 3 RW & 9 RT
  const rwRows: Array<typeof rw.$inferSelect> = [];
  for (const no of ["01", "02", "03"]) {
    let row = await targetDb.query.rw.findFirst({ where: eq(rw.no, no) });
    if (!row) {
      const [ins] = await targetDb
        .insert(rw)
        .values({
          no,
          nama: `RW ${no}`,
          keterangan: `Wilayah RW ${no} Kelurahan Lebakgede`,
          urutan: Number(no),
        })
        .returning();
      row = ins!;
    }
    rwRows.push(row);
  }

  const rtRows: Array<typeof rt.$inferSelect> = [];
  for (const rwRow of rwRows) {
    for (const no of ["01", "02", "03"]) {
      let row = await targetDb.query.rt.findFirst({
        where: and(eq(rt.rw_id, rwRow.id), eq(rt.no, no)),
      });
      if (!row) {
        const [ins] = await targetDb
          .insert(rt)
          .values({
            rw_id: rwRow.id,
            no,
            nama: `RT ${no}`,
            urutan: Number(no),
          })
          .returning();
        row = ins!;
      }
      rtRows.push(row);
    }
  }

  // 2. Standar Master (14 tabel)
  for (let i = 0; i < STANDARD_AGAMA.length; i++) {
    await targetDb
      .insert(refAgama)
      .values({ nama: STANDARD_AGAMA[i]!, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_MATA_PENCAHARIAN.length; i++) {
    await targetDb
      .insert(refMataPencaharian)
      .values({ nama: STANDARD_MATA_PENCAHARIAN[i]!, urutan: i + 1 })
      .onConflictDoNothing();
  }
  const mpRows = await targetDb.select().from(refMataPencaharian);
  for (let i = 0; i < mpRows.length; i++) {
    const mp = mpRows[i]!;
    await targetDb
      .insert(refPekerjaan)
      .values({
        nama: mp.nama,
        mata_pencaharian_id: mp.id,
        urutan: mp.urutan ?? i + 1,
      })
      .onConflictDoNothing();
  }
  for (const p of STANDARD_PENDIDIKAN) {
    await targetDb
      .insert(refPendidikan)
      .values({ nama: p.nama, jenjang: p.jenjang, urutan: p.urutan })
      .onConflictDoNothing();
  }
  for (const h of STANDARD_HUBUNGAN_KELUARGA) {
    await targetDb
      .insert(refHubunganKeluarga)
      .values({ nama: h.nama, is_kepala: h.is_kepala, urutan: h.urutan })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_STATUS_KAWIN.length; i++) {
    await targetDb
      .insert(refStatusKawin)
      .values({ nama: STANDARD_STATUS_KAWIN[i]!, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_GOL_DARAH.length; i++) {
    await targetDb
      .insert(refGolDarah)
      .values({ nama: STANDARD_GOL_DARAH[i]!, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_ETNIS.length; i++) {
    await targetDb
      .insert(refEtnis)
      .values({ nama: STANDARD_ETNIS[i]!, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_DISABILITAS.length; i++) {
    const d = STANDARD_DISABILITAS[i]!;
    await targetDb
      .insert(refDisabilitas)
      .values({ nama: d.nama, kelompok: d.kelompok, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_JENIS_LAYANAN.length; i++) {
    const l = STANDARD_JENIS_LAYANAN[i]!;
    await targetDb
      .insert(refJenisLayanan)
      .values({ nama: l.nama, kategori: l.kategori, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_JENIS_KEJADIAN.length; i++) {
    await targetDb
      .insert(refJenisKejadian)
      .values({ nama: STANDARD_JENIS_KEJADIAN[i]!, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_JABATAN_PENGURUS.length; i++) {
    const j = STANDARD_JABATAN_PENGURUS[i]!;
    await targetDb
      .insert(refJabatanPengurus)
      .values({ nama: j.nama, tingkat: j.tingkat, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_SEKSI_KEPENGURUSAN.length; i++) {
    const s = STANDARD_SEKSI_KEPENGURUSAN[i]!;
    await targetDb
      .insert(refSeksiKepengurusan)
      .values({ nama: s.nama, tingkat: s.tingkat, urutan: i + 1 })
      .onConflictDoNothing();
  }
  for (let i = 0; i < STANDARD_JENIS_USAHA_EKONOMI.length; i++) {
    await targetDb
      .insert(refJenisUsahaEkonomi)
      .values({ nama: STANDARD_JENIS_USAHA_EKONOMI[i]!, urutan: i + 1 })
      .onConflictDoNothing();
  }

  // Lookup master IDs
  const agamaList = await targetDb.select().from(refAgama);
  const pekList = await targetDb.select().from(refPekerjaan);
  const pendList = await targetDb.select().from(refPendidikan);
  const hubList = await targetDb.select().from(refHubunganKeluarga);
  const kawinList = await targetDb.select().from(refStatusKawin);
  const goldarList = await targetDb.select().from(refGolDarah);
  const etnisList = await targetDb.select().from(refEtnis);
  const disList = await targetDb.select().from(refDisabilitas);
  const jabList = await targetDb.select().from(refJabatanPengurus);
  const seksiList = await targetDb.select().from(refSeksiKepengurusan);

  const islamId = agamaList.find((a) => a.nama === "Islam")!.id;
  const kristenId = agamaList.find((a) => a.nama === "Kristen")!.id;
  const hubKepalaId = hubList.find((h) => h.is_kepala)!.id;
  const hubIstriId = hubList.find((h) => h.nama === "Istri")!.id;
  const hubAnakId = hubList.find((h) => h.nama === "Anak")!.id;
  const kawinTercatatId = kawinList.find((k) => k.nama === "Kawin Tercatat")!.id;
  const belumKawinId = kawinList.find((k) => k.nama === "Belum Kawin")!.id;
  const s1Id = pendList.find((p) => p.nama.includes("S-1"))!.id;
  const sltaId = pendList.find((p) => p.nama.includes("SLTA"))!.id;
  const sdId = pendList.find((p) => p.nama.startsWith("SD/"))!.id;
  const tidakSekolahId = pendList.find((p) => p.nama.includes("Tidak/Belum"))!.id;
  const wiraswastaId = pekList.find((p) => p.nama === "Wiraswasta")!.id;
  const pnsId = pekList.find((p) => p.nama === "Pegawai Negeri Sipil")!.id;
  const irtId = pekList.find((p) => p.nama === "Ibu Rumah Tangga")!.id;
  const pelajarId = pekList.find((p) => p.nama === "Pelajar/Mahasiswa")!.id;
  const belumKerjaId = pekList.find((p) => p.nama === "Belum/Tidak Bekerja")!.id;
  const goldarOId = goldarList.find((g) => g.nama === "O")!.id;
  const sundaId = etnisList.find((e) => e.nama === "Sunda")!.id;
  const tunaNetraId = disList.find((d) => d.nama === "Tuna Netra")?.id ?? null;

  // 3. Keluarga & Penduduk (6 KK, 15 warga)
  const sampleFamilies = [
    {
      no_kk: "3273021001260001",
      rt_id: rtRows[0]!.id,
      alamat: "Jl. Tubagus Ismail Dalam No. 12",
      tgl_kk: "2020-03-15",
      members: [
        {
          nik: "3273021001800001",
          no_urut: 1,
          nama: "Ahmad Hidayat",
          hubungan_id: hubKepalaId,
          is_kepala: true,
          jk: "L",
          tgl_lahir: "1980-05-10",
          kawin: kawinTercatatId,
          tgl_kawin: "2008-06-12",
          agama: islamId,
          pend: s1Id,
          status_sekolah: "TAMAT",
          pek: pnsId,
          kwn: "WNI",
          dis: null,
        },
        {
          nik: "3273025001840002",
          no_urut: 2,
          nama: "Siti Aminah",
          hubungan_id: hubIstriId,
          is_kepala: false,
          jk: "P",
          tgl_lahir: "1984-08-22",
          kawin: kawinTercatatId,
          tgl_kawin: "2008-06-12",
          agama: islamId,
          pend: s1Id,
          status_sekolah: "TAMAT",
          pek: irtId,
          kwn: "WNI",
          dis: null,
        },
        {
          nik: "3273021001120003",
          no_urut: 3,
          nama: "Rafi Pratama",
          hubungan_id: hubAnakId,
          is_kepala: false,
          jk: "L",
          tgl_lahir: "2012-01-14",
          kawin: belumKawinId,
          tgl_kawin: null,
          agama: islamId,
          pend: sdId,
          status_sekolah: "SEDANG",
          pek: pelajarId,
          kwn: "WNI",
          dis: null,
        },
      ],
    },
    {
      no_kk: "3273021001260002",
      rt_id: rtRows[1]!.id,
      alamat: "Jl. Dipatiukur Gg. Sukasirna No. 4",
      tgl_kk: "2019-07-01",
      members: [
        {
          nik: "3273021002750001",
          no_urut: 1,
          nama: "Budi Santoso",
          hubungan_id: hubKepalaId,
          is_kepala: true,
          jk: "L",
          tgl_lahir: "1975-11-03",
          kawin: kawinTercatatId,
          tgl_kawin: "2002-02-20",
          agama: kristenId,
          pend: sltaId,
          status_sekolah: "TAMAT",
          pek: wiraswastaId,
          kwn: "WNI",
          dis: tunaNetraId,
        },
        {
          nik: "3273025002790002",
          no_urut: 2,
          nama: "Maria Oktaviani",
          hubungan_id: hubIstriId,
          is_kepala: false,
          jk: "P",
          tgl_lahir: "1979-10-15",
          kawin: kawinTercatatId,
          tgl_kawin: "2002-02-20",
          agama: kristenId,
          pend: sltaId,
          status_sekolah: "TAMAT",
          pek: wiraswastaId,
          kwn: "WNI",
          dis: null,
        },
        {
          nik: "3273021002250003",
          no_urut: 3,
          nama: "Bayi Cendikia",
          hubungan_id: hubAnakId,
          is_kepala: false,
          jk: "P",
          tgl_lahir: "2026-06-01",
          kawin: belumKawinId,
          tgl_kawin: null,
          agama: kristenId,
          pend: tidakSekolahId,
          status_sekolah: "TIDAK_BELUM",
          pek: belumKerjaId,
          kwn: "WNI",
          dis: null,
        },
      ],
    },
    {
      no_kk: "3273021002260003",
      rt_id: rtRows[3]!.id,
      alamat: "Jl. Sekeloa Utara No. 8",
      tgl_kk: "2022-01-20",
      members: [
        {
          nik: "3273021003580001",
          no_urut: 1,
          nama: "Dedi Kurniawan",
          hubungan_id: hubKepalaId,
          is_kepala: true,
          jk: "L",
          tgl_lahir: "1958-02-12",
          kawin: kawinTercatatId,
          tgl_kawin: "1985-05-05",
          agama: islamId,
          pend: sltaId,
          status_sekolah: "TAMAT",
          pek: wiraswastaId,
          kwn: "WNI_KET",
          dis: null,
        },
        {
          nik: "3273025003950002",
          no_urut: 2,
          nama: "Nadia Putri",
          hubungan_id: hubAnakId,
          is_kepala: false,
          jk: "P",
          tgl_lahir: "1995-09-09",
          kawin: belumKawinId,
          tgl_kawin: null,
          agama: islamId,
          pend: s1Id,
          status_sekolah: "TAMAT",
          pek: wiraswastaId,
          kwn: "WNI_KET",
          dis: null,
        },
      ],
    },
  ];

  const insertedPenduduk: Array<typeof penduduk.$inferSelect> = [];
  for (const fam of sampleFamilies) {
    const [kkRow] = await targetDb
      .insert(keluarga)
      .values({
        no_kk: fam.no_kk,
        rt_id: fam.rt_id,
        alamat: fam.alamat,
        tgl_kk: fam.tgl_kk,
      })
      .returning();
    for (const m of fam.members) {
      const [pRow] = await targetDb
        .insert(penduduk)
        .values({
          nik: m.nik,
          keluarga_id: kkRow!.id,
          no_urut: m.no_urut,
          nama: m.nama,
          hubungan_id: m.hubungan_id,
          is_kepala: m.is_kepala,
          jenis_kelamin: m.jk,
          tempat_lahir: "Bandung",
          tgl_lahir: m.tgl_lahir,
          status_kawin_id: m.kawin,
          tgl_kawin: m.tgl_kawin,
          agama_id: m.agama,
          etnis_id: sundaId,
          pendidikan_id: m.pend,
          status_sekolah: m.status_sekolah,
          pekerjaan_id: m.pek,
          gol_darah_id: goldarOId,
          nama_ayah: "Orang Tua Laki-laki",
          nama_ibu: "Orang Tua Perempuan",
          disabilitas_id: m.dis,
          kewarganegaraan: m.kwn,
          status_penduduk: "AKTIF",
        })
        .returning();
      if (pRow) insertedPenduduk.push(pRow);
    }
  }

  // Penduduk Sementara
  await targetDb.insert(pendudukSementara).values([
    {
      nik: "3205011001020001",
      nama: "Rizky Ramadhan",
      jenis_kelamin: "L",
      tempat_lahir: "Garut",
      tgl_lahir: "2002-04-12",
      status_kawin_id: belumKawinId,
      agama_id: islamId,
      pendidikan_id: sltaId,
      pekerjaan_id: pelajarId,
      kedudukan: "Mahasiswa",
      asal_daerah: "Kab. Garut",
      kategori_asal: "LUAR_KOTA_JABAR",
      rt_id: rtRows[0]!.id,
      alamat_tujuan: "Jl. Tubagus Ismail No. 20",
      mulai_tinggal: "2025-09-01",
      maksud_tujuan: "Kuliah S1",
      kontak: "081234567890",
    },
    {
      nik: "3374015005010002",
      nama: "Dewi Lestari",
      jenis_kelamin: "P",
      tempat_lahir: "Semarang",
      tgl_lahir: "2001-05-15",
      status_kawin_id: belumKawinId,
      agama_id: islamId,
      pendidikan_id: s1Id,
      pekerjaan_id: wiraswastaId,
      kedudukan: "Karyawan Kontrak",
      asal_daerah: "Kota Semarang",
      kategori_asal: "LUAR_JABAR",
      rt_id: rtRows[3]!.id,
      alamat_tujuan: "Jl. Sekeloa No. 15",
      mulai_tinggal: "2026-01-10",
      maksud_tujuan: "Bekerja",
      kontak: "081298765432",
    },
  ]);

  // Mutasi bulan berjalan
  const currentMonth = new Date().toISOString().slice(0, 7);
  if (insertedPenduduk[0] && insertedPenduduk[5]) {
    await targetDb.insert(mutasiPenduduk).values([
      {
        penduduk_id: insertedPenduduk[5].id,
        jenis: "LAHIR",
        tgl_perubahan: `${currentMonth}-05`,
        rt_id: rtRows[1]!.id,
        alamat: "Jl. Dipatiukur Gg. Sukasirna No. 4",
        keterangan: "Kelahiran warga baru",
        dibuat_oleh: kasipemUser.id,
      },
      {
        penduduk_id: insertedPenduduk[0].id,
        jenis: "DATANG",
        tgl_perubahan: `${currentMonth}-10`,
        rt_id: rtRows[0]!.id,
        alamat: "Jl. Tubagus Ismail Dalam No. 12",
        keterangan: "Pindah datang antar kelurahan",
        dibuat_oleh: kasipemUser.id,
      },
    ]);
  }

  // SK, Pengurus & Linmas
  const ketuaJabId = jabList.find((j) => j.nama === "Ketua")!.id;
  const seksiPemRwId = seksiList.find(
    (s) => s.tingkat === "RW" && s.nama.includes("Ketentraman")
  )?.id;

  const [sk1] = await targetDb
    .insert(skKepengurusan)
    .values({
      rw_id: rwRows[0]!.id,
      rt_id: null,
      penerbit: "Camat Coblong",
      nomor: "SK-RW01/2026",
      tanggal: "2026-01-05",
      masa_bakti_mulai: "2026-01-05",
      masa_bakti_akhir: "2029-01-05",
    })
    .returning();

  await targetDb.insert(pengurus).values([
    {
      rw_id: rwRows[0]!.id,
      rt_id: null,
      nama: "H. Tatang Suryana",
      jabatan_id: ketuaJabId,
      seksi_id: seksiPemRwId ?? null,
      jenis_kelamin: "L",
      kontak: "081122334455",
      alamat: "Jl. Tubagus Ismail No. 1",
      sk_id: sk1!.id,
      aktif: true,
    },
    {
      rw_id: rwRows[0]!.id,
      rt_id: rtRows[0]!.id,
      nama: "Dadan Mulyana",
      jabatan_id: ketuaJabId,
      seksi_id: null,
      jenis_kelamin: "L",
      kontak: "081122334466",
      alamat: "Jl. Tubagus Ismail No. 3",
      sk_id: sk1!.id,
      aktif: true,
    },
  ]);

  if (insertedPenduduk[0]) {
    await targetDb.insert(linmas).values({
      rw_id: rwRows[0]!.id,
      rt_id: rtRows[0]!.id,
      penduduk_id: insertedPenduduk[0].id,
      nik: insertedPenduduk[0].nik,
      nama: "Ahmad Hidayat",
      jenis_kelamin: "L",
      tempat_lahir: "Bandung",
      tgl_lahir: "1980-05-10",
      status_kawin_id: kawinTercatatId,
      agama_id: islamId,
      pendidikan_id: s1Id,
      pekerjaan_id: pnsId,
      alamat: "Jl. Tubagus Ismail Dalam No. 12",
      jabatan: "Komandan Regu Linmas RW 01",
      masa_bakti_akhir: "2028-12-31",
      aktif: true,
    });
  }

  // 4. Rencana (PROGRAM_KERJA & RENCANA_GIAT berstatus DIVERIFIKASI untuk Lurah)
  const [prog1] = await targetDb
    .insert(rencana)
    .values({
      jenis: "PROGRAM_KERJA",
      tahun: 2026,
      bidang_role_kode: "KASI_PEM",
      nama: "Penertiban Administrasi Kependudukan RW 01–03",
      penanggung_jawab: "Kasi Pemerintahan",
      anggaran: "15000000",
      lokasi_rw_id: rwRows[0]!.id,
      lokasi_rt_id: rtRows[0]!.id,
      lokasi_teks: "Kantor Kelurahan & RW 01",
      status: "DIVERIFIKASI",
      dibuat_oleh: kasipemUser.id,
    })
    .returning();

  const [prog2] = await targetDb
    .insert(rencana)
    .values({
      jenis: "PROGRAM_KERJA",
      tahun: 2026,
      bidang_role_kode: "KASI_EKBANG",
      nama: "Perbaikan Drainase & Jalan Lingkungan Sekeloa",
      penanggung_jawab: "Kasi Ekonomi & Pembangunan",
      anggaran: "45000000",
      lokasi_rw_id: rwRows[1]!.id,
      lokasi_rt_id: rtRows[3]!.id,
      lokasi_teks: "Jl. Sekeloa Utara",
      status: "DIVERIFIKASI",
      dibuat_oleh: kasiekbangUser.id,
    })
    .returning();

  const [progApproved] = await targetDb
    .insert(rencana)
    .values({
      jenis: "PROGRAM_KERJA",
      tahun: 2026,
      bidang_role_kode: "KASI_KESOS",
      nama: "Pemberdayaan Posyandu & Lansia Terpadu",
      penanggung_jawab: "Kasi Kesejahteraan Sosial",
      anggaran: "12000000",
      lokasi_rw_id: rwRows[2]!.id,
      lokasi_teks: "Seluruh RW Kelurahan Lebakgede",
      status: "DISETUJUI",
      dibuat_oleh: kasikesosUser.id,
    })
    .returning();

  const [progDiajukan] = await targetDb
    .insert(rencana)
    .values({
      jenis: "PROGRAM_KERJA",
      tahun: 2026,
      bidang_role_kode: "KASI_PEM",
      nama: "Digitalisasi Arsip Pertanahan RW 01–03",
      penanggung_jawab: "Kasi Pemerintahan",
      anggaran: "8500000",
      lokasi_rw_id: rwRows[0]!.id,
      lokasi_teks: "Kantor Kelurahan Lebakgede",
      status: "DIAJUKAN",
      dibuat_oleh: kasipemUser.id,
    })
    .returning();

  const [giat1] = await targetDb
    .insert(rencana)
    .values({
      jenis: "RENCANA_GIAT",
      parent_id: progApproved!.id,
      tahun: 2026,
      bidang_role_kode: "KASI_KESOS",
      nama: "Pelatihan Kader Posyandu Semester 1",
      penanggung_jawab: "Kasi Kesejahteraan Sosial",
      anggaran: "4500000",
      lokasi_rw_id: rwRows[0]!.id,
      lokasi_rt_id: rtRows[1]!.id,
      lokasi_teks: "Aula Kelurahan Lebakgede",
      status: "DIVERIFIKASI",
      dibuat_oleh: kasikesosUser.id,
    })
    .returning();

  await targetDb.insert(rencanaRiwayat).values([
    {
      rencana_id: prog1!.id,
      dari_status: "DRAF",
      ke_status: "DIAJUKAN",
      oleh_user_id: kasipemUser.id,
      catatan: "Diajukan untuk evaluasi tahun 2026.",
    },
    {
      rencana_id: prog1!.id,
      dari_status: "DIAJUKAN",
      ke_status: "DIVERIFIKASI",
      oleh_user_id: sekelUser.id,
      catatan: "Berkas lengkap, diteruskan ke Lurah.",
    },
    {
      rencana_id: prog2!.id,
      dari_status: "DIAJUKAN",
      ke_status: "DIVERIFIKASI",
      oleh_user_id: sekelUser.id,
      catatan: "RAB sudah diverifikasi.",
    },
    {
      rencana_id: progDiajukan!.id,
      dari_status: "DRAF",
      ke_status: "DIAJUKAN",
      oleh_user_id: kasipemUser.id,
      catatan: "Menunggu verifikasi Sekretaris Kelurahan.",
    },
    {
      rencana_id: giat1!.id,
      dari_status: "DIAJUKAN",
      ke_status: "DIVERIFIKASI",
      oleh_user_id: sekelUser.id,
      catatan: "Siap disetujui Lurah.",
    },
  ]);

  // 5. Surat Masuk
  const [sm1] = await targetDb
    .insert(suratMasuk)
    .values({
      tahun: 2026,
      nomor_urut: 1,
      no_agenda: "SM-0001",
      nomor_surat: "005/124/Kec.Cbl/2026",
      tgl_surat: "2026-12-01",
      tgl_diterima: "2026-12-02",
      asal_instansi: "Kecamatan Coblong",
      perihal: "Undangan Rapat Koordinasi Pengamanan Wilayah Natal & Tahun Baru",
      sifat: "SEGERA",
      status_disposisi: "MENUNGGU_DISPOSISI",
      dibuat_oleh: sekelUser.id,
    })
    .returning();

  await targetDb.insert(suratMasuk).values({
    tahun: 2026,
    nomor_urut: 2,
    no_agenda: "SM-0002",
    nomor_surat: "440/88/Dinkes/2026",
    tgl_surat: "2026-12-03",
    tgl_diterima: "2026-12-04",
    asal_instansi: "Dinas Kesehatan Kota Bandung",
    perihal: "Permintaan Data Cakupan Posyandu & Balita Triwulan IV",
    sifat: "PENTING",
    status_disposisi: "MENUNGGU_DISPOSISI",
    dibuat_oleh: sekelUser.id,
  });

  const [sm3] = await targetDb
    .insert(suratMasuk)
    .values({
      tahun: 2026,
      nomor_urut: 3,
      no_agenda: "SM-0003",
      nomor_surat: "470/45/Disdukcapil/2026",
      tgl_surat: "2026-11-25",
      tgl_diterima: "2026-11-26",
      asal_instansi: "Disdukcapil Kota Bandung",
      perihal: "Pemutakhiran Data Penduduk Rentan Adminduk",
      sifat: "BIASA",
      status_disposisi: "DIDISPOSISIKAN",
      dibuat_oleh: sekelUser.id,
    })
    .returning();

  await targetDb.insert(disposisi).values({
    surat_id: sm3!.id,
    dari_user_id: lurahUser.id,
    kepada_role_kode: "KASI_PEM",
    instruksi: "Koordinasikan pendataan warga rentan dengan Ketua RW.",
    status: "MENUNGGU",
  });

  // 6. Surat Keluar
  await targetDb.insert(suratKeluar).values([
    {
      tahun: 2026,
      nomor_urut: 1,
      no_agenda: "SK-0001",
      nomor_surat: "470/012/Kel.Lbg/2026",
      tanggal: "2026-12-08",
      tujuan_instansi: "Camat Coblong",
      perihal: "Laporan Rekapitulasi Penduduk Bulanan Kelurahan Lebakgede",
      sifat: "PENTING",
      pembuat_role_kode: "KASI_PEM",
      dibuat_oleh: sekelUser.id,
      status: "MENUNGGU_PERSETUJUAN",
    },
    {
      tahun: 2026,
      nomor_urut: 2,
      no_agenda: "SK-0002",
      nomor_surat: "600/019/Kel.Lbg/2026",
      tanggal: "2026-12-09",
      tujuan_instansi: "Dinas Pekerjaan Umum Kota Bandung",
      perihal: "Usulan Perbaikan Saluran Drainase RW 02",
      sifat: "BIASA",
      pembuat_role_kode: "KASI_EKBANG",
      dibuat_oleh: sekelUser.id,
      status: "MENUNGGU_PERSETUJUAN",
    },
    {
      tahun: 2026,
      nomor_urut: 3,
      no_agenda: "SK-0003",
      nomor_surat: "470/020/Kel.Lbg/2026",
      tanggal: "2026-12-10",
      tujuan_instansi: "Kecamatan Coblong",
      perihal: "Pengantar Rekapitulasi SK Kepengurusan RW 01–03",
      sifat: "BIASA",
      pembuat_role_kode: "SEKEL",
      dibuat_oleh: sekelUser.id,
      status: "DISETUJUI",
    },
  ]);

  // 7. Laporan Kasi
  await targetDb.insert(laporan).values([
    {
      role_kode: "KASI_PEM",
      jenis: "Laporan Bulanan Kependudukan & Trantibum",
      periode: currentMonth,
      ringkasan:
        "Pelayanan KTP-el & KK berjalan lancar, patroli Linmas di RW 01–03 kondusif.",
      status: "DIKIRIM",
      dibuat_oleh: kasipemUser.id,
    },
    {
      role_kode: "KASI_EKBANG",
      jenis: "Laporan Monitoring Prasarana & UMKM",
      periode: currentMonth,
      ringkasan:
        "Pendataan koperasi & UMKM RW 01–03 selesai; usulan perbaikan drainase diajukan.",
      status: "DIKIRIM",
      dibuat_oleh: kasiekbangUser.id,
    },
    {
      role_kode: "KASI_KESOS",
      jenis: "Laporan Kegiatan Posyandu & Sosial",
      periode: currentMonth,
      ringkasan:
        "Pelaksanaan Posyandu balita dan lansia di 3 RW berjalan 100%.",
      status: "DIKIRIM",
      dibuat_oleh: kasikesosUser.id,
    },
  ]);

  // 8. Potensi Periode & Sample Nilai
  const [periode2026] = await targetDb
    .insert(potensiPeriode)
    .values({
      tahun: 2026,
      semester: 1,
      status: "TERBUKA",
    })
    .onConflictDoNothing()
    .returning();

  const targetPeriode =
    periode2026 ??
    (await targetDb.query.potensiPeriode.findFirst({
      where: and(eq(potensiPeriode.tahun, 2026), eq(potensiPeriode.semester, 1)),
    }));

  if (targetPeriode) {
    const sampleCodes = ["I.D.01", "I.F.01", "I.G.01", "I.H.01", "II.A.01", "IV.A.01"];
    for (const kode of sampleCodes) {
      const ind = await targetDb.query.indikator.findFirst({
        where: eq(indikator.kode, kode),
      });
      if (!ind) continue;
      const komps = await targetDb
        .select()
        .from(indikatorKomponen)
        .where(eq(indikatorKomponen.indikator_id, ind.id));

      for (let rtIdx = 0; rtIdx < 3; rtIdx++) {
        const targetRt = rtRows[rtIdx];
        if (!targetRt) continue;
        for (const k of komps) {
          const val =
            k.kode === "rusak" ? 1 : k.kode === "baik" ? 4 : 5 + rtIdx;
          await targetDb
            .insert(potensiNilai)
            .values({
              periode_id: targetPeriode.id,
              rt_id: targetRt.id,
              indikator_id: ind.id,
              komponen_id: k.id,
              nilai_num: String(val),
              diubah_oleh: kasipemUser.id,
            })
            .onConflictDoNothing();
        }
      }
    }
  }

  // 9. Notifikasi untuk LURAH
  await targetDb.insert(notifikasi).values([
    {
      role_kode: "LURAH",
      judul: "Rencana Menunggu Persetujuan",
      pesan: `${prog1!.nama} telah diverifikasi Sekretaris Kelurahan.`,
      dibaca: false,
      tautan: "/lurah/persetujuan-rencana",
    },
    {
      role_kode: "LURAH",
      judul: "Surat Masuk Baru",
      pesan: `${sm1!.no_agenda} dari ${sm1!.asal_instansi}: ${sm1!.perihal}`,
      dibaca: false,
      tautan: "/lurah/disposisi-surat",
    },
    {
      role_kode: "LURAH",
      judul: "Laporan Kasi Dikirim",
      pesan: `3 laporan seksi periode ${currentMonth} siap diperiksa.`,
      dibaca: false,
      tautan: "/lurah/laporan-kasi",
    },
    {
      role_kode: "SEKEL",
      judul: "Rencana Menunggu Verifikasi",
      pesan: `${progDiajukan!.nama} diajukan oleh Kasi Pemerintahan.`,
      dibaca: false,
      tautan: "/sekel/rencana-program-kerja",
    },
    {
      role_kode: "SEKEL",
      judul: "Surat Keluar Disetujui",
      pesan: "SK-0003 telah disetujui Lurah dan siap ditandai terkirim.",
      dibaca: false,
      tautan: "/sekel/surat-keluar",
    },
  ]);
}

if (import.meta.main) {
  console.log("Menjalankan seeder data demo Kelurahan Lebakgede...");
  await seedDemoData(db);
  console.log("✅ Seeder data demo selesai.");
  process.exit(0);
}
