import { beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app";
import type { WebResponse } from "../src/models/web-model";
import { laporan, proyek, potensiNilai } from "../src/schema";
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

describe("Modul Dashboard KASI_EKBANG API", () => {
  let dbRef: Awaited<ReturnType<typeof Utils.setupTestDb>>;
  let cookieEkbang = "";
  let cookieLurah = "";
  let cookiePem = "";

  beforeAll(async () => {
    dbRef = await Utils.setupTestDb({ withKatalog: true });
    await seedDemoData(dbRef, { passwordCost: 4 });
    cookieEkbang = await loginAs("kasiekbang");
    cookieLurah = await loginAs("lurah");
    cookiePem = await loginAs("kasipem");
  });

  it("GET /api/beranda KASI_EKBANG & GET /api/rencana?mine=true", async () => {
    const berandaRes = await testApp.handle(
      new Request("http://localhost/api/beranda", {
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(berandaRes.status).toBe(200);
    const berandaBody = (await berandaRes.json()) as WebResponse<{
      role: string;
      kpi: Record<string, number>;
      notifikasi: Array<{ id: string }>;
    }>;
    expect(berandaBody.data?.role).toBe("KASI_EKBANG");
    expect(berandaBody.data?.kpi.rencana_bidang).toBeGreaterThanOrEqual(1);
    expect(berandaBody.data?.kpi.rencana_disetujui).toBeGreaterThanOrEqual(0);
    expect(berandaBody.data?.notifikasi.length).toBeLessThanOrEqual(5);

    const mineRes = await testApp.handle(
      new Request("http://localhost/api/rencana?mine=true&all=true", {
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(mineRes.status).toBe(200);
    const mineBody = (await mineRes.json()) as WebResponse<
      Array<{ bidang_role_kode: string }>
    >;
    expect(mineBody.data?.length).toBeGreaterThanOrEqual(1);
    expect(
      mineBody.data?.every((r) => r.bidang_role_kode === "KASI_EKBANG")
    ).toBe(true);
  });

  it("Buku Daftar Proyek: list, create, update, dan delete diblokir untuk KASI_EKBANG", async () => {
    const rtRes = await testApp.handle(
      new Request("http://localhost/api/rt?all=true", {
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(rtRes.status).toBe(200);
    const rtBody = (await rtRes.json()) as WebResponse<Array<{ id: string }>>;
    const rtId = rtBody.data![0]!.id;

    const createRes = await testApp.handle(
      new Request("http://localhost/api/proyek", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({
          tahun: 2026,
          rt_id: rtId,
          jenis_proyek: "Paving Blok Gang Test Ekbang",
          ukuran: "80 m x 1,5 m",
          sifat_proyek: "REHAB",
          apbd_prov: 0,
          apbd_kota: 25000000,
          swadaya: 5000000,
          keterangan: "Uji integrasi proyek",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as WebResponse<{
      id: string;
      total_biaya: number;
      sifat_proyek: string;
    }>;
    expect(created.data?.total_biaya).toBe(30000000);
    expect(created.data?.sifat_proyek).toBe("REHAB");

    const listRes = await testApp.handle(
      new Request("http://localhost/api/proyek?q=Paving%20Blok%20Gang%20Test", {
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as WebResponse<
      Array<{ id: string; jenis_proyek: string }>
    >;
    expect(listBody.data?.some((p) => p.id === created.data!.id)).toBe(true);

    const updateRes = await testApp.handle(
      new Request(`http://localhost/api/proyek/${created.data!.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({
          tahun: 2026,
          rt_id: rtId,
          jenis_proyek: "Paving Blok Gang Test Updated",
          ukuran: "100 m x 1,5 m",
          sifat_proyek: "PERLUASAN",
          apbd_prov: 10000000,
          apbd_kota: 25000000,
          swadaya: 5000000,
          keterangan: "Diperbarui",
        }),
      })
    );
    expect(updateRes.status).toBe(200);
    const updated = (await updateRes.json()) as WebResponse<{
      total_biaya: number;
      sifat_proyek: string;
    }>;
    expect(updated.data?.total_biaya).toBe(40000000);
    expect(updated.data?.sifat_proyek).toBe("PERLUASAN");

    // KASI_EKBANG hanya memiliki izin C,R,U (bukan D) untuk potensi_sendiri
    const deleteDenied = await testApp.handle(
      new Request(`http://localhost/api/proyek/${created.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(deleteDenied.status).toBe(403);

    // Cleanup agar data demo tidak kotor
    await dbRef.delete(proyek).where(eq(proyek.id, created.data!.id));
  });

  it("Data Potensi Ekbang (I.F, II.A, II.C, IV.A–L): KASI_EKBANG bisa input & menolak milik KASI_PEM", async () => {
    const [periodeRes, katalogRes, rtRes] = await Promise.all([
      testApp.handle(
        new Request("http://localhost/api/potensi/periode", {
          headers: { Cookie: cookieEkbang },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/potensi/katalog", {
          headers: { Cookie: cookieEkbang },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/rt?all=true", {
          headers: { Cookie: cookieEkbang },
        })
      ),
    ]);

    const periodes = ((await periodeRes.json()) as WebResponse<Array<{ id: string; status: string }>>).data!;
    const openPeriode = periodes.find((p) => p.status === "TERBUKA")!;
    const katalog = ((await katalogRes.json()) as WebResponse<Array<{ id: string; kode: string }>>).data!;
    const rtId = ((await rtRes.json()) as WebResponse<Array<{ id: string }>>).data![0]!.id;

    const indIv = katalog.find((i) => i.kode === "IV.A.01")!;
    const indKeamanan = katalog.find((i) => i.kode === "I.H.01")!;

    const upsertOk = await testApp.handle(
      new Request("http://localhost/api/potensi/nilai", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          rt_id: rtId,
          indikator_id: indIv.id,
          komponen: "jumlah",
          nilai_num: 120,
        }),
      })
    );
    expect(upsertOk.status).toBe(200);

    // Tidak bisa input indikator milik KASI_PEM
    const upsertForbidden = await testApp.handle(
      new Request("http://localhost/api/potensi/nilai", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          rt_id: rtId,
          indikator_id: indKeamanan.id,
          komponen: "jumlah",
          nilai_num: 2,
        }),
      })
    );
    expect(upsertForbidden.status).toBe(403);

    // Log audit potensi
    const auditRes = await testApp.handle(
      new Request("http://localhost/api/potensi/audit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          keterangan: "Simpan audit Prasarana IV.A",
        }),
      })
    );
    expect(auditRes.status).toBe(200);

    // Cleanup nilai uji agar tidak memengaruhi test lain
    await dbRef
      .delete(potensiNilai)
      .where(eq(potensiNilai.indikator_id, indIv.id));
  });

  it("Master Referensi Ekbang: Mata Pencaharian Pokok, Pekerjaan, Jenis Usaha Ekonomi", async () => {
    const mpRes = await testApp.handle(
      new Request("http://localhost/api/master/mata-pencaharian", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({ nama: "Pengujian MP Ekbang", urutan: 99 }),
      })
    );
    expect(mpRes.status).toBe(201);
    const mpItem = ((await mpRes.json()) as WebResponse<{ id: string }>).data!;

    const pekRes = await testApp.handle(
      new Request("http://localhost/api/master/pekerjaan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({
          nama: "Pekerjaan Uji MP Ekbang",
          mata_pencaharian_id: mpItem.id,
        }),
      })
    );
    expect(pekRes.status).toBe(201);
    const pekItem = ((await pekRes.json()) as WebResponse<{ id: string }>).data!;

    // Mata Pencaharian tidak boleh dinonaktifkan jika masih dipakai pekerjaan aktif (409)
    const blockDeactivate = await testApp.handle(
      new Request(`http://localhost/api/master/mata-pencaharian/${mpItem.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({ aktif: false }),
      })
    );
    expect(blockDeactivate.status).toBe(409);

    // Jenis Usaha Ekonomi CRUD
    const juRes = await testApp.handle(
      new Request("http://localhost/api/master/jenis-usaha-ekonomi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({ nama: "Kuliner Khas Uji" }),
      })
    );
    expect(juRes.status).toBe(201);
    const juItem = ((await juRes.json()) as WebResponse<{ id: string }>).data!;

    const delJu = await testApp.handle(
      new Request(`http://localhost/api/master/jenis-usaha-ekonomi/${juItem.id}`, {
        method: "DELETE",
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(delJu.status).toBe(200);

    // Cleanup pekerjaan & mata pencaharian uji
    const delPek = await testApp.handle(
      new Request(`http://localhost/api/master/pekerjaan/${pekItem.id}`, {
        method: "DELETE",
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(delPek.status).toBe(200);

    const delMp = await testApp.handle(
      new Request(`http://localhost/api/master/mata-pencaharian/${mpItem.id}`, {
        method: "DELETE",
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(delMp.status).toBe(200);
  });

  it("Laporan Saya (KASI_EKBANG): buat draf -> kirim -> dikembalikan Lurah -> kirim ulang -> diterima", async () => {
    const createRes = await testApp.handle(
      new Request("http://localhost/api/laporan-kasi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieEkbang,
        },
        body: JSON.stringify({
          jenis: "Laporan Bulanan Seksi Uji",
          periode: "2026-12",
          ringkasan: "Capaian fisik drainase RW 02 mencapai 100%.",
          file_url: "laporan-ekbang-des.pdf",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as WebResponse<{
      id: string;
      status: string;
      role_kode: string;
    }>;
    expect(created.data?.status).toBe("DRAF");
    expect(created.data?.role_kode).toBe("KASI_EKBANG");

    // Kasi PEM tidak boleh mengirim laporan milik Kasi Ekbang
    const wrongOwnerRes = await testApp.handle(
      new Request(`http://localhost/api/laporan-kasi/${created.data!.id}/kirim`, {
        method: "POST",
        headers: { Cookie: cookiePem },
      })
    );
    expect(wrongOwnerRes.status).toBe(403);

    // Kasi Ekbang mengirim laporan -> DIKIRIM
    const kirimRes = await testApp.handle(
      new Request(`http://localhost/api/laporan-kasi/${created.data!.id}/kirim`, {
        method: "POST",
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(kirimRes.status).toBe(200);
    const sent = (await kirimRes.json()) as WebResponse<{ status: string }>;
    expect(sent.data?.status).toBe("DIKIRIM");

    // Lurah mengembalikan -> DIKEMBALIKAN
    const returnRes = await testApp.handle(
      new Request(
        `http://localhost/api/laporan-kasi/${created.data!.id}/kembalikan`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieLurah,
          },
          body: JSON.stringify({ catatan_lurah: "Lampirkan rincian swadaya." }),
        }
      )
    );
    expect(returnRes.status).toBe(200);
    const returned = (await returnRes.json()) as WebResponse<{ status: string }>;
    expect(returned.data?.status).toBe("DIKEMBALIKAN");

    // Kasi Ekbang mengirim ulang -> DIKIRIM -> Lurah terima -> DITERIMA
    const resendRes = await testApp.handle(
      new Request(`http://localhost/api/laporan-kasi/${created.data!.id}/kirim`, {
        method: "POST",
        headers: { Cookie: cookieEkbang },
      })
    );
    expect(resendRes.status).toBe(200);

    const terimaRes = await testApp.handle(
      new Request(
        `http://localhost/api/laporan-kasi/${created.data!.id}/terima`,
        {
          method: "POST",
          headers: { Cookie: cookieLurah },
        }
      )
    );
    expect(terimaRes.status).toBe(200);
    const accepted = (await terimaRes.json()) as WebResponse<{ status: string }>;
    expect(accepted.data?.status).toBe("DITERIMA");

    // Cleanup laporan uji
    await dbRef.delete(laporan).where(eq(laporan.id, created.data!.id));
  });
});
