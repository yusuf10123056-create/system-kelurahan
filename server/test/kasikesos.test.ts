import { beforeAll, describe, expect, it } from "bun:test";
import { eq, inArray } from "drizzle-orm";
import { createApp } from "../src/app";
import type { WebResponse } from "../src/models/web-model";
import { laporan, potensiNilai } from "../src/schema";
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

describe("Modul Dashboard KASI_KESOS API", () => {
  let dbRef: Awaited<ReturnType<typeof Utils.setupTestDb>>;
  let cookieKesos = "";
  let cookieLurah = "";

  beforeAll(async () => {
    dbRef = await Utils.setupTestDb({ withKatalog: true });
    await seedDemoData(dbRef, { passwordCost: 4 });
    cookieKesos = await loginAs("kasikesos");
    cookieLurah = await loginAs("lurah");
  });

  it("GET /api/beranda KASI_KESOS & GET /api/rencana?mine=true", async () => {
    const berandaRes = await testApp.handle(
      new Request("http://localhost/api/beranda", {
        headers: { Cookie: cookieKesos },
      })
    );
    expect(berandaRes.status).toBe(200);
    const berandaBody = (await berandaRes.json()) as WebResponse<{
      role: string;
      kpi: Record<string, number>;
      notifikasi: Array<{ id: string }>;
    }>;
    expect(berandaBody.data?.role).toBe("KASI_KESOS");
    expect(berandaBody.data?.kpi.rencana_bidang).toBeGreaterThanOrEqual(1);
    expect(berandaBody.data?.kpi.total_penduduk_aktif).toBe(8);
    expect(berandaBody.data?.notifikasi.length).toBeLessThanOrEqual(5);

    const mineRes = await testApp.handle(
      new Request("http://localhost/api/rencana?mine=true&all=true", {
        headers: { Cookie: cookieKesos },
      })
    );
    expect(mineRes.status).toBe(200);
    const mineBody = (await mineRes.json()) as WebResponse<
      Array<{ bidang_role_kode: string }>
    >;
    expect(mineBody.data?.length).toBeGreaterThanOrEqual(1);
    expect(
      mineBody.data?.every((r) => r.bidang_role_kode === "KASI_KESOS")
    ).toBe(true);
  });

  it("Data Potensi KESOS (I.D, I.E, I.G): bisa input & menolak milik KASI_PEM (I.H)", async () => {
    const [periodeRes, katalogRes, rtRes] = await Promise.all([
      testApp.handle(
        new Request("http://localhost/api/potensi/periode", {
          headers: { Cookie: cookieKesos },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/potensi/katalog", {
          headers: { Cookie: cookieKesos },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/rt?all=true", {
          headers: { Cookie: cookieKesos },
        })
      ),
    ]);

    const periodes = ((await periodeRes.json()) as WebResponse<Array<{ id: string; status: string }>>).data!;
    const openPeriode = periodes.find((p) => p.status === "TERBUKA")!;
    const katalog = ((await katalogRes.json()) as WebResponse<Array<{ id: string; kode: string }>>).data!;
    const rtId = ((await rtRes.json()) as WebResponse<Array<{ id: string }>>).data![0]!.id;

    const indOrmas = katalog.find((i) => i.kode === "I.D.01")!;
    const indPolitik = katalog.find((i) => i.kode === "I.E.01")!;
    const indPendidikan = katalog.find((i) => i.kode === "I.G.01")!;
    const indKeamanan = katalog.find((i) => i.kode === "I.H.01")!;

    const saveOrmas = await testApp.handle(
      new Request("http://localhost/api/potensi/nilai", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieKesos,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          rt_id: rtId,
          indikator_id: indOrmas.id,
          komponen: "unit",
          nilai_num: 2,
        }),
      })
    );
    expect(saveOrmas.status).toBe(200);

    const savePolitik = await testApp.handle(
      new Request("http://localhost/api/potensi/nilai", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieKesos,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          rt_id: rtId,
          indikator_id: indPolitik.id,
          komponen: "nama_partai",
          nilai_text: "Partai Uji Kesos",
        }),
      })
    );
    expect(savePolitik.status).toBe(200);

    const savePendidikan = await testApp.handle(
      new Request("http://localhost/api/potensi/nilai", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieKesos,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          rt_id: rtId,
          indikator_id: indPendidikan.id,
          komponen: "unit",
          nilai_num: 1,
        }),
      })
    );
    expect(savePendidikan.status).toBe(200);

    const saveForbidden = await testApp.handle(
      new Request("http://localhost/api/potensi/nilai", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieKesos,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          rt_id: rtId,
          indikator_id: indKeamanan.id,
          komponen: "jumlah",
          nilai_num: 1,
        }),
      })
    );
    expect(saveForbidden.status).toBe(403);

    const auditRes = await testApp.handle(
      new Request("http://localhost/api/potensi/audit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieKesos,
        },
        body: JSON.stringify({
          periode_id: openPeriode.id,
          keterangan: "Simpan audit potensi KESOS",
        }),
      })
    );
    expect(auditRes.status).toBe(200);

    await dbRef
      .delete(potensiNilai)
      .where(
        inArray(potensiNilai.indikator_id, [
          indOrmas.id,
          indPolitik.id,
          indPendidikan.id,
        ])
      );
  });

  it("Master Referensi KESOS: Agama, Pendidikan, Golongan Darah, Etnis, Disabilitas", async () => {
    const slugs = [
      { slug: "agama", body: { nama: "Uji Agama Kesos" } },
      {
        slug: "pendidikan",
        body: { nama: "Uji Pendidikan Kesos", jenjang: "TINGGI", urutan: 99 },
      },
      { slug: "golongan-darah", body: { nama: "Uji Goldar" } },
      { slug: "etnis", body: { nama: "Uji Etnis Kesos" } },
      {
        slug: "disabilitas",
        body: { nama: "Uji Disabilitas Kesos", kelompok: "FISIK" },
      },
    ];

    for (const item of slugs) {
      const createRes = await testApp.handle(
        new Request(`http://localhost/api/master/${item.slug}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: cookieKesos,
          },
          body: JSON.stringify(item.body),
        })
      );
      expect(createRes.status).toBe(201);
      const created = (await createRes.json()) as WebResponse<{ id: string }>;

      const delRes = await testApp.handle(
        new Request(
          `http://localhost/api/master/${item.slug}/${created.data!.id}`,
          {
            method: "DELETE",
            headers: { Cookie: cookieKesos },
          }
        )
      );
      expect(delRes.status).toBe(200);
    }
  });

  it("Analisis SDM 6 dimensi (R) dan masking NIK penduduk (R*) untuk KASI_KESOS", async () => {
    const dimPaths = [
      "/api/agregat/umur",
      "/api/agregat/pendidikan",
      "/api/agregat/disabilitas",
      "/api/agregat/tenaga-kerja",
      "/api/agregat/mata-pencaharian",
      "/api/agregat/agama",
    ];

    for (const path of dimPaths) {
      const res = await testApp.handle(
        new Request(`http://localhost${path}`, {
          headers: { Cookie: cookieKesos },
        })
      );
      expect(res.status).toBe(200);
    }

    const pendRes = await testApp.handle(
      new Request("http://localhost/api/agregat/pendidikan", {
        headers: { Cookie: cookieKesos },
      })
    );
    const pendBody = (await pendRes.json()) as WebResponse<{
      extra_note?: string;
    }>;
    expect(pendBody.data?.extra_note).toContain("7–45");

    const disRes = await testApp.handle(
      new Request("http://localhost/api/agregat/disabilitas", {
        headers: { Cookie: cookieKesos },
      })
    );
    const disBody = (await disRes.json()) as WebResponse<{
      disabilitas_groups?: {
        fisik: { items: unknown[] };
        mental: { items: unknown[] };
      };
    }>;
    expect(
      disBody.data?.disabilitas_groups?.fisik.items.length
    ).toBeGreaterThanOrEqual(1);
    expect(
      disBody.data?.disabilitas_groups?.mental.items.length
    ).toBeGreaterThanOrEqual(1);

    // KASI_KESOS hanya punya R* untuk kependudukan -> NIK otomatis tersamarkan
    const wargaRes = await testApp.handle(
      new Request("http://localhost/api/penduduk?all=true", {
        headers: { Cookie: cookieKesos },
      })
    );
    expect(wargaRes.status).toBe(200);
    const wargaBody = (await wargaRes.json()) as WebResponse<
      Array<{ nik: string }>
    >;
    expect(wargaBody.data!.length).toBeGreaterThanOrEqual(1);
    expect(wargaBody.data!.every((w) => w.nik.endsWith("**********"))).toBe(true);
  });

  it("Laporan Saya (KASI_KESOS): buat draf -> kirim ke Lurah -> diterima", async () => {
    const createRes = await testApp.handle(
      new Request("http://localhost/api/laporan-kasi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieKesos,
        },
        body: JSON.stringify({
          jenis: "Laporan Bulanan Seksi Uji Kesos",
          periode: "2026-12",
          ringkasan: "Pendataan posyandu dan ormas RW 01–03 selesai.",
          file_url: "laporan-kesos-des.pdf",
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
    expect(created.data?.role_kode).toBe("KASI_KESOS");

    const kirimRes = await testApp.handle(
      new Request(`http://localhost/api/laporan-kasi/${created.data!.id}/kirim`, {
        method: "POST",
        headers: { Cookie: cookieKesos },
      })
    );
    expect(kirimRes.status).toBe(200);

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

    await dbRef.delete(laporan).where(eq(laporan.id, created.data!.id));
  });
});
