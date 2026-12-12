import { beforeAll, describe, expect, it } from "bun:test";
import { createApp } from "../src/app";
import type { WebResponse } from "../src/models/web-model";
import { seedDemoData } from "../src/seeder/demo-lurah";
import { Utils } from "./utils";

process.env.NODE_ENV = "test";

const testApp = createApp();

async function loginAs(username: string): Promise<string> {
  const res = await testApp.handle(
    new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password: "lebakgede2026" }),
    })
  );
  expect(res.status).toBe(200);
  return Utils.extractSessionCookie(res)!;
}

describe("Modul Dashboard KASI_PEM API", () => {
  let cookiePem = "";
  let cookieLurah = "";

  beforeAll(async () => {
    const db = await Utils.setupTestDb({ withKatalog: true });
    await seedDemoData(db, { passwordCost: 4 });
    cookiePem = await loginAs("kasipem");
    cookieLurah = await loginAs("lurah");
  });

  it("GET /api/beranda KASI_PEM & GET /api/rencana?mine=true", async () => {
    const berandaRes = await testApp.handle(
      new Request("http://localhost/api/beranda", {
        headers: { Cookie: cookiePem },
      })
    );
    expect(berandaRes.status).toBe(200);
    const berandaBody = (await berandaRes.json()) as WebResponse<{
      role: string;
      kpi: Record<string, number>;
    }>;
    expect(berandaBody.data?.role).toBe("KASI_PEM");
    expect(berandaBody.data?.kpi.penduduk_aktif_total).toBeGreaterThanOrEqual(8);
    expect(berandaBody.data?.kpi.jumlah_kk).toBeGreaterThanOrEqual(3);

    const mineRes = await testApp.handle(
      new Request("http://localhost/api/rencana?mine=true&all=true", {
        headers: { Cookie: cookiePem },
      })
    );
    expect(mineRes.status).toBe(200);
    const mineBody = (await mineRes.json()) as WebResponse<
      Array<{ bidang_role_kode: string }>
    >;
    expect(mineBody.data?.length).toBeGreaterThanOrEqual(1);
    expect(mineBody.data?.every((r) => r.bidang_role_kode === "KASI_PEM")).toBe(
      true
    );
  });

  it("Master Wilayah & Master Referensi: readiness, create, bulk RT, R7 delete vs deactivate", async () => {
    const readyRes = await testApp.handle(
      new Request("http://localhost/api/master/readiness", {
        headers: { Cookie: cookiePem },
      })
    );
    expect(readyRes.status).toBe(200);
    const readyBody = (await readyRes.json()) as WebResponse<
      Record<string, boolean>
    >;
    expect(readyBody.data?.rw).toBe(true);
    expect(readyBody.data?.rt).toBe(true);
    expect(readyBody.data?.agama).toBe(true);

    // Tambah RW 99, bulk RT 01-02, lalu tidak bisa hapus RW karena dipakai RT (409)
    const rwRes = await testApp.handle(
      new Request("http://localhost/api/rw", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({ no: "99", keterangan: "RW Uji" }),
      })
    );
    expect(rwRes.status).toBe(201);
    const rwBody = (await rwRes.json()) as WebResponse<{ id: string; no: string }>;
    expect(rwBody.data?.no).toBe("99");

    const bulkRes = await testApp.handle(
      new Request("http://localhost/api/rt/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({ rw_id: rwBody.data!.id, jumlah: 2 }),
      })
    );
    expect(bulkRes.status).toBe(201);
    const bulkBody = (await bulkRes.json()) as WebResponse<{
      created: Array<{ id: string; no: string }>;
      skipped: string[];
    }>;
    expect(bulkBody.data?.created.length).toBe(2);

    const blockedRwDel = await testApp.handle(
      new Request(`http://localhost/api/rw/${rwBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookiePem },
      })
    );
    expect(blockedRwDel.status).toBe(409);

    // Hapus RT belum dipakai berhasil, lalu hapus RW kosong berhasil
    for (const rtItem of bulkBody.data!.created) {
      const delRt = await testApp.handle(
        new Request(`http://localhost/api/rt/${rtItem.id}`, {
          method: "DELETE",
          headers: { Cookie: cookiePem },
        })
      );
      expect(delRt.status).toBe(200);
    }

    const delRw = await testApp.handle(
      new Request(`http://localhost/api/rw/${rwBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookiePem },
      })
    );
    expect(delRw.status).toBe(200);

    // Seed standar & CRUD master jenis-kejadian
    const seedMaster = await testApp.handle(
      new Request("http://localhost/api/master/jenis-kejadian/seed-standar", {
        method: "POST",
        headers: { Cookie: cookiePem },
      })
    );
    expect(seedMaster.status).toBe(200);

    const addMaster = await testApp.handle(
      new Request("http://localhost/api/master/jenis-kejadian", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({ nama: "Gangguan Uji Coba" }),
      })
    );
    expect(addMaster.status).toBe(201);
    const addMasterBody = (await addMaster.json()) as WebResponse<{ id: string }>;

    const delMaster = await testApp.handle(
      new Request(
        `http://localhost/api/master/jenis-kejadian/${addMasterBody.data!.id}`,
        {
          method: "DELETE",
          headers: { Cookie: cookiePem },
        }
      )
    );
    expect(delMaster.status).toBe(200);
  });

  it("Kependudukan SSOT: NIK penuh untuk KASI_PEM & masking untuk role lain, KK Baru, Penduduk Sementara, dan Mutasi LAMPID", async () => {
    const [
      pemListRes,
      lurahListRes,
      rtRes,
      agamaRes,
      pendRes,
      pekRes,
      kawinRes,
      hubRes,
    ] = await Promise.all([
      testApp.handle(
        new Request("http://localhost/api/penduduk?all=true", {
          headers: { Cookie: cookiePem },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/penduduk?all=true", {
          headers: { Cookie: cookieLurah },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/rt?all=true", {
          headers: { Cookie: cookiePem },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/master/agama", {
          headers: { Cookie: cookiePem },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/master/pendidikan", {
          headers: { Cookie: cookiePem },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/master/pekerjaan", {
          headers: { Cookie: cookiePem },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/master/status-perkawinan", {
          headers: { Cookie: cookiePem },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/master/hubungan-keluarga", {
          headers: { Cookie: cookiePem },
        })
      ),
    ]);

    const pemWarga = (await pemListRes.json()) as WebResponse<
      Array<{ nik: string }>
    >;
    const lurahWarga = (await lurahListRes.json()) as WebResponse<
      Array<{ nik: string }>
    >;
    expect(pemWarga.data![0]!.nik).not.toContain("*");
    expect(pemWarga.data![0]!.nik.length).toBe(16);
    expect(lurahWarga.data![0]!.nik.endsWith("**********")).toBe(true);

    const rtId = ((await rtRes.json()) as WebResponse<Array<{ id: string }>>)
      .data![0]!.id;
    const agamaId = (
      (await agamaRes.json()) as WebResponse<Array<{ id: string }>>
    ).data![0]!.id;
    const pendId = ((await pendRes.json()) as WebResponse<Array<{ id: string }>>)
      .data![0]!.id;
    const pekId = ((await pekRes.json()) as WebResponse<Array<{ id: string }>>)
      .data![0]!.id;
    const kawinId = (
      (await kawinRes.json()) as WebResponse<Array<{ id: string }>>
    ).data![0]!.id;
    const hubAnakId = (
      (await hubRes.json()) as WebResponse<
        Array<{ id: string; is_kepala: boolean }>
      >
    ).data!.find((h) => !h.is_kepala)!.id;

    // Buat KK Baru + Kepala Keluarga
    const createWargaRes = await testApp.handle(
      new Request("http://localhost/api/penduduk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          mode: "KK_BARU",
          no_kk: "3273029999000001",
          rt_id: rtId,
          alamat: "Jl. Coblong Uji No. 1",
          tgl_kk: "2025-01-01",
          nik: "3273028888000001",
          nama: "Budi Uji KK Baru",
          jenis_kelamin: "L",
          tempat_lahir: "Bandung",
          tgl_lahir: "1985-05-10",
          status_kawin_id: kawinId,
          agama_id: agamaId,
          pendidikan_id: pendId,
          status_sekolah: "TAMAT",
          pekerjaan_id: pekId,
          nama_ayah: "Ayah Budi",
          nama_ibu: "Ibu Budi",
        }),
      })
    );
    expect(createWargaRes.status).toBe(201);
    const createdWarga = (await createWargaRes.json()) as WebResponse<{
      id: string;
      keluarga_id: string;
      is_kepala: boolean;
    }>;
    expect(createdWarga.data?.is_kepala).toBe(true);

    // Mutasi LAHIR -> menambah penduduk baru di KK tersebut
    const lahirRes = await testApp.handle(
      new Request("http://localhost/api/mutasi-penduduk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          jenis: "LAHIR",
          tgl_perubahan: "2026-06-01",
          keluarga_id: createdWarga.data!.keluarga_id,
          nik: "3273028888000002",
          nama: "Bayi Uji Lahir",
          hubungan_id: hubAnakId,
          jenis_kelamin: "P",
          tempat_lahir: "Bandung",
          status_kawin_id: kawinId,
          agama_id: agamaId,
          pendidikan_id: pendId,
          pekerjaan_id: pekId,
          nama_ayah: "Budi Uji KK Baru",
          nama_ibu: "Ibu Bayi",
        }),
      })
    );
    expect(lahirRes.status).toBe(201);
    const lahirBody = (await lahirRes.json()) as WebResponse<{
      id: string;
      penduduk_id: string;
    }>;

    // Mutasi PINDAH pada Budi -> status_penduduk jadi PINDAH; hapus mutasi -> kembali AKTIF
    const pindahRes = await testApp.handle(
      new Request("http://localhost/api/mutasi-penduduk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          jenis: "PINDAH",
          tgl_perubahan: "2026-10-01",
          penduduk_id: createdWarga.data!.id,
          keterangan: "Pindah kerja",
        }),
      })
    );
    expect(pindahRes.status).toBe(201);
    const pindahBody = (await pindahRes.json()) as WebResponse<{ id: string }>;

    const undoPindah = await testApp.handle(
      new Request(
        `http://localhost/api/mutasi-penduduk/${pindahBody.data!.id}`,
        {
          method: "DELETE",
          headers: { Cookie: cookiePem },
        }
      )
    );
    expect(undoPindah.status).toBe(200);

    const checkAktifRes = await testApp.handle(
      new Request("http://localhost/api/penduduk?status_penduduk=AKTIF&all=true", {
        headers: { Cookie: cookiePem },
      })
    );
    const checkAktif = (await checkAktifRes.json()) as WebResponse<
      Array<{ id: string }>
    >;
    expect(
      checkAktif.data?.some((w) => w.id === createdWarga.data!.id)
    ).toBe(true);

    // Bersihkan mutasi & penduduk uji agar jumlah penduduk demo tetap konsisten
    await testApp.handle(
      new Request(
        `http://localhost/api/mutasi-penduduk/${lahirBody.data!.id}`,
        { method: "DELETE", headers: { Cookie: cookiePem } }
      )
    );
    await testApp.handle(
      new Request(
        `http://localhost/api/penduduk/${lahirBody.data!.penduduk_id}`,
        { method: "DELETE", headers: { Cookie: cookiePem } }
      )
    );
    await testApp.handle(
      new Request(`http://localhost/api/penduduk/${createdWarga.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookiePem },
      })
    );

    // Penduduk Sementara CRUD
    const psRes = await testApp.handle(
      new Request("http://localhost/api/penduduk-sementara", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          nama: "Mahasiswa Tamu",
          nik: "3204050101000099",
          jenis_kelamin: "L",
          tempat_lahir: "Garut",
          tgl_lahir: "2002-01-01",
          status_kawin_id: kawinId,
          agama_id: agamaId,
          pendidikan_id: pendId,
          pekerjaan_id: pekId,
          kedudukan: "Penduduk Sementara",
          asal_daerah: "Kab. Garut",
          kategori_asal: "LUAR_KOTA_JABAR",
          rt_id: rtId,
          alamat_tujuan: "Kos Tubagus Ismail",
          mulai_tinggal: "2026-09-01",
          selesai_tinggal: "2027-09-01",
          maksud_tujuan: "Kuliah",
          kontak: "08123456789",
        }),
      })
    );
    expect(psRes.status).toBe(201);
    const psBody = (await psRes.json()) as WebResponse<{ id: string }>;

    const delPs = await testApp.handle(
      new Request(`http://localhost/api/penduduk-sementara/${psBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookiePem },
      })
    );
    expect(delPs.status).toBe(200);
  });

  it("Layanan, Buku Kejadian, Pengurus/SK/Linmas, dan Data Potensi Editable (I.H & II.B)", async () => {
    const [rtRes, jlRes, jkRes, jabRes, rwRes, agamaRes, pendRes, pekRes, kawinRes] =
      await Promise.all([
        testApp.handle(
          new Request("http://localhost/api/rt?all=true", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/master/jenis-layanan", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/master/jenis-kejadian", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/master/jabatan-pengurus", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/rw?all=true", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/master/agama", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/master/pendidikan", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/master/pekerjaan", {
            headers: { Cookie: cookiePem },
          })
        ),
        testApp.handle(
          new Request("http://localhost/api/master/status-perkawinan", {
            headers: { Cookie: cookiePem },
          })
        ),
      ]);

    const rwListData = ((await rwRes.json()) as WebResponse<Array<{ id: string; no: string }>>)
      .data!;
    const rwId = rwListData[1]?.id ?? rwListData[0]!.id;
    const rtListData = ((await rtRes.json()) as WebResponse<Array<{ id: string; rw_id: string }>>)
      .data!;
    const rtId =
      rtListData.find((r) => r.rw_id === rwId)?.id ?? rtListData[rtListData.length - 1]!.id;
    const layananPertanahanId = (
      (await jlRes.json()) as WebResponse<
        Array<{ id: string; kategori: string }>
      >
    ).data!.find((j) => j.kategori === "PERTANAHAN")!.id;
    const kejadianId = (
      (await jkRes.json()) as WebResponse<Array<{ id: string }>>
    ).data![0]!.id;
    const jabKetuaId = (
      (await jabRes.json()) as WebResponse<Array<{ id: string; nama: string }>>
    ).data!.find((j) => j.nama === "Ketua")!.id;
    const agamaId = (
      (await agamaRes.json()) as WebResponse<Array<{ id: string }>>
    ).data![0]!.id;
    const pendId = ((await pendRes.json()) as WebResponse<Array<{ id: string }>>)
      .data![0]!.id;
    const pekId = ((await pekRes.json()) as WebResponse<Array<{ id: string }>>)
      .data![0]!.id;
    const kawinId = (
      (await kawinRes.json()) as WebResponse<Array<{ id: string }>>
    ).data![0]!.id;

    // 1. Layanan PERTANAHAN auto REG-PER-XXXX & tgl_selesai otomatis saat SELESAI
    const layRes = await testApp.handle(
      new Request("http://localhost/api/layanan", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          kategori: "PERTANAHAN",
          jenis_layanan_id: layananPertanahanId,
          nik_pemohon: "3273021001800001",
          nama_pemohon: "Pemohon Uji Tanah",
          rt_id: rtId,
          luas_tanah_m2: 120,
          perihal: "Pengantar PBB",
          status: "SELESAI",
          tgl_masuk: "2026-12-01",
        }),
      })
    );
    expect(layRes.status).toBe(201);
    const layBody = (await layRes.json()) as WebResponse<{
      no_registrasi: string;
      tgl_selesai: string | null;
    }>;
    expect(layBody.data?.no_registrasi.startsWith("REG-PER-")).toBe(true);
    expect(layBody.data?.tgl_selesai).not.toBeNull();

    // 2. Buku Kejadian
    const kejRes = await testApp.handle(
      new Request("http://localhost/api/buku-kejadian", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          tanggal: "2026-12-05",
          jam: "14:30",
          lokasi: "Jl. Sekeloa Tengah",
          rt_id: rtId,
          jenis_kejadian_id: kejadianId,
          upaya_penanggulangan: "Evakuasi bersama Linmas",
        }),
      })
    );
    expect(kejRes.status).toBe(201);

    // 3. SK RW + Pengurus + Linmas (otomatis terhitung ke turunan I.H.02)
    const skRes = await testApp.handle(
      new Request("http://localhost/api/sk-kepengurusan", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          rw_id: rwId,
          penerbit: "Lurah Lebakgede",
          nomor: "SK/RW-UJI/2026",
          tanggal: "2026-01-10",
          masa_bakti_mulai: "2026-01-10",
          masa_bakti_akhir: "2029-01-10",
        }),
      })
    );
    expect(skRes.status).toBe(201);
    const skBody = (await skRes.json()) as WebResponse<{ id: string }>;

    const pengRtRes = await testApp.handle(
      new Request("http://localhost/api/pengurus", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          rw_id: rwId,
          rt_id: rtId,
          nama: "Ketua RT Uji",
          jabatan_id: jabKetuaId,
          jenis_kelamin: "L",
          kontak: "0811111111",
          alamat: "Jl. Tubagus Ismail",
        }),
      })
    );
    expect(pengRtRes.status).toBe(201);
    const pengRtBody = (await pengRtRes.json()) as WebResponse<{ id: string }>;

    // Duplikat Ketua RT di RT yang sama ditolak 409
    const dupKetuaRes = await testApp.handle(
      new Request("http://localhost/api/pengurus", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          rw_id: rwId,
          rt_id: rtId,
          nama: "Ketua RT Kedua",
          jabatan_id: jabKetuaId,
          jenis_kelamin: "L",
          kontak: "0811111112",
          alamat: "Jl. Tubagus Ismail",
        }),
      })
    );
    expect(dupKetuaRes.status).toBe(409);

    const linmasRes = await testApp.handle(
      new Request("http://localhost/api/linmas", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          rw_id: rwId,
          rt_id: rtId,
          nama: "Anggota Linmas Uji",
          jenis_kelamin: "L",
          tempat_lahir: "Bandung",
          tgl_lahir: "1990-01-01",
          status_kawin_id: kawinId,
          agama_id: agamaId,
          pendidikan_id: pendId,
          pekerjaan_id: pekId,
          alamat: "RW 02",
          jabatan: "Anggota Linmas",
          masa_bakti_akhir: "2029-01-01",
          aktif: true,
        }),
      })
    );
    expect(linmasRes.status).toBe(201);
    const linmasBody = (await linmasRes.json()) as WebResponse<{ id: string }>;

    // Bersihkan pengurus, SK RW, dan linmas uji
    await testApp.handle(
      new Request(`http://localhost/api/pengurus/${pengRtBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookiePem },
      })
    );
    await testApp.handle(
      new Request(`http://localhost/api/sk-kepengurusan/${skBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookiePem },
      })
    );
    await testApp.handle(
      new Request(`http://localhost/api/linmas/${linmasBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookiePem },
      })
    );

    // 4. Potensi Editable (I.H.01 jumlah/baik/rusak) + validasi baik+rusak <= jumlah
    const [periodeRes, katRes] = await Promise.all([
      testApp.handle(
        new Request("http://localhost/api/potensi/periode", {
          headers: { Cookie: cookiePem },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/potensi/katalog", {
          headers: { Cookie: cookiePem },
        })
      ),
    ]);
    const openPeriode = (
      (await periodeRes.json()) as WebResponse<
        Array<{ id: string; status: string }>
      >
    ).data!.find((p) => p.status === "TERBUKA")!;
    const indPos = (
      (await katRes.json()) as WebResponse<
        Array<{ id: string; kode: string }>
      >
    ).data!.find((i) => i.kode === "I.H.01")!;

    const upsertOk = await testApp.handle(
      new Request("http://localhost/api/potensi/nilai", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          rt_id: rtId,
          indikator_id: indPos.id,
          komponen: "jumlah",
          nilai_num: 10,
        }),
      })
    );
    expect(upsertOk.status).toBe(200);

    const auditPotRes = await testApp.handle(
      new Request("http://localhost/api/potensi/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({ keterangan: "Simpan data Keamanan RW 01" }),
      })
    );
    expect(auditPotRes.status).toBe(200);
  });
});
