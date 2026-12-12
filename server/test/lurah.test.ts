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

describe("Modul Dashboard LURAH API", () => {
  let cookieLurah = "";
  let cookiePem = "";

  beforeAll(async () => {
    const db = await Utils.setupTestDb({ withKatalog: true });
    await seedDemoData(db, { passwordCost: 4 });
    cookieLurah = await loginAs("lurah");
    cookiePem = await loginAs("kasipem");
  });

  it("GET /api/beranda mengembalikan KPI dan maksimal 5 notifikasi untuk LURAH", async () => {
    const res = await testApp.handle(
      new Request("http://localhost/api/beranda", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as WebResponse<{
      role: string;
      kpi: Record<string, number>;
      notifikasi: Array<{ id: string; judul: string }>;
    }>;
    expect(body.data?.role).toBe("LURAH");
    expect(body.data?.kpi.rencana_menunggu_persetujuan).toBeGreaterThanOrEqual(2);
    expect(body.data?.kpi.surat_menunggu_disposisi).toBeGreaterThanOrEqual(2);
    expect(body.data?.kpi.surat_keluar_menunggu).toBeGreaterThanOrEqual(2);
    expect(body.data?.kpi.total_penduduk_aktif).toBe(8);
    expect(body.data?.notifikasi.length).toBeLessThanOrEqual(5);
    expect(body.data?.notifikasi.length).toBeGreaterThanOrEqual(1);
  });

  it("GET /api/rw & /api/rt mendukung all=true untuk FilterBar", async () => {
    const rwRes = await testApp.handle(
      new Request("http://localhost/api/rw?all=true", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(rwRes.status).toBe(200);
    const rwBody = (await rwRes.json()) as WebResponse<Array<{ id: string; no: string }>>;
    expect(rwBody.data?.length).toBe(3);

    const rtRes = await testApp.handle(
      new Request(`http://localhost/api/rt?all=true&rw_id=${rwBody.data![0]!.id}`, {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(rtRes.status).toBe(200);
    const rtBody = (await rtRes.json()) as WebResponse<Array<{ id: string; no: string }>>;
    expect(rtBody.data?.length).toBe(3);
  });

  it("Rencana: LURAH dapat melihat, memeriksa riwayat, menyetujui, dan meminta revisi (wajib catatan)", async () => {
    const listRes = await testApp.handle(
      new Request("http://localhost/api/rencana?jenis=PROGRAM_KERJA&status=DIVERIFIKASI", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as WebResponse<
      Array<{ id: string; status: string; nama: string }>
    >;
    expect(listBody.data?.length).toBe(2);
    const target1 = listBody.data![0]!;
    const target2 = listBody.data![1]!;

    // Non-Lurah ditolak 403 saat menyetujui
    const forbidden = await testApp.handle(
      new Request(`http://localhost/api/rencana/${target1.id}/setujui`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({ catatan: "Coba" }),
      })
    );
    expect(forbidden.status).toBe(403);

    // Revisi tanpa catatan ditolak 400
    const badRevisi = await testApp.handle(
      new Request(`http://localhost/api/rencana/${target1.id}/revisi`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieLurah },
        body: JSON.stringify({ catatan: "" }),
      })
    );
    expect(badRevisi.status).toBe(400);

    // Setujui target1
    const approveRes = await testApp.handle(
      new Request(`http://localhost/api/rencana/${target1.id}/setujui`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieLurah },
        body: JSON.stringify({ catatan: "Disetujui untuk dilaksanakan" }),
      })
    );
    expect(approveRes.status).toBe(200);
    const approveBody = (await approveRes.json()) as WebResponse<{ status: string }>;
    expect(approveBody.data?.status).toBe("DISETUJUI");

    // Setujui ulang status DISETUJUI ditolak 422
    const doubleApprove = await testApp.handle(
      new Request(`http://localhost/api/rencana/${target1.id}/setujui`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieLurah },
        body: JSON.stringify({}),
      })
    );
    expect(doubleApprove.status).toBe(422);

    // Revisi target2 dengan catatan
    const revisiRes = await testApp.handle(
      new Request(`http://localhost/api/rencana/${target2.id}/revisi`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieLurah },
        body: JSON.stringify({ catatan: "Lengkapi rincian volume" }),
      })
    );
    expect(revisiRes.status).toBe(200);

    // Riwayat tercatat
    const histRes = await testApp.handle(
      new Request(`http://localhost/api/rencana/${target1.id}/riwayat`, {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(histRes.status).toBe(200);
    const histBody = (await histRes.json()) as WebResponse<
      Array<{ ke_status: string; catatan: string | null }>
    >;
    expect(histBody.data?.some((h) => h.ke_status === "DISETUJUI")).toBe(true);
  });

  it("Surat Masuk: LURAH mendisposisikan ke multi-seksi dan menolak Kasi/instruksi kosong", async () => {
    const listRes = await testApp.handle(
      new Request("http://localhost/api/surat-masuk", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as WebResponse<
      Array<{ id: string; status_disposisi: string; disposisi_count: number }>
    >;
    const pending = listBody.data!.find(
      (s) => s.status_disposisi === "MENUNGGU_DISPOSISI"
    )!;
    expect(pending).toBeDefined();

    // Non-Lurah ditolak 403
    const forbidden = await testApp.handle(
      new Request(`http://localhost/api/surat-masuk/${pending.id}/disposisi`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookiePem },
        body: JSON.stringify({
          kepada_seksi: ["KASI_PEM"],
          instruksi: "Coba",
        }),
      })
    );
    expect(forbidden.status).toBe(403);

    // Disposisi multi-seksi sukses
    const dispRes = await testApp.handle(
      new Request(`http://localhost/api/surat-masuk/${pending.id}/disposisi`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieLurah },
        body: JSON.stringify({
          kepada_seksi: ["KASI_PEM", "KASI_KESOS"],
          instruksi: "Hadiri rapat dan laporkan hasilnya",
          batas_waktu: "2026-12-20",
        }),
      })
    );
    expect(dispRes.status).toBe(200);
    const dispBody = (await dispRes.json()) as WebResponse<{
      status_disposisi: string;
      disposisi_count: number;
    }>;
    expect(dispBody.data?.status_disposisi).toBe("DIDISPOSISIKAN");
    expect(dispBody.data?.disposisi_count).toBe(2);
  });

  it("Surat Keluar: LURAH menyetujui dan menolak surat keluar MENUNGGU_PERSETUJUAN", async () => {
    const listRes = await testApp.handle(
      new Request("http://localhost/api/surat-keluar?status=MENUNGGU_PERSETUJUAN", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as WebResponse<
      Array<{ id: string; status: string }>
    >;
    expect(listBody.data?.length).toBe(2);
    const sk1 = listBody.data![0]!;
    const sk2 = listBody.data![1]!;

    const forbidden = await testApp.handle(
      new Request(`http://localhost/api/surat-keluar/${sk1.id}/setujui`, {
        method: "POST",
        headers: { Cookie: cookiePem },
      })
    );
    expect(forbidden.status).toBe(403);

    const approve = await testApp.handle(
      new Request(`http://localhost/api/surat-keluar/${sk1.id}/setujui`, {
        method: "POST",
        headers: { Cookie: cookieLurah },
      })
    );
    expect(approve.status).toBe(200);
    expect(((await approve.json()) as WebResponse<{ status: string }>).data?.status).toBe("DISETUJUI");

    const reject = await testApp.handle(
      new Request(`http://localhost/api/surat-keluar/${sk2.id}/tolak`, {
        method: "POST",
        headers: { Cookie: cookieLurah },
      })
    );
    expect(reject.status).toBe(200);
    expect(((await reject.json()) as WebResponse<{ status: string }>).data?.status).toBe("DITOLAK");
  });

  it("Laporan Kasi: LURAH menerima laporan dan mengembalikan dengan catatan wajib", async () => {
    const listPem = await testApp.handle(
      new Request("http://localhost/api/laporan-kasi?role_kode=KASI_PEM", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(listPem.status).toBe(200);
    const pemLap = ((await listPem.json()) as WebResponse<Array<{ id: string }>>).data![0]!;

    const terima = await testApp.handle(
      new Request(`http://localhost/api/laporan-kasi/${pemLap.id}/terima`, {
        method: "POST",
        headers: { Cookie: cookieLurah },
      })
    );
    expect(terima.status).toBe(200);
    expect(((await terima.json()) as WebResponse<{ status: string }>).data?.status).toBe("DITERIMA");

    const listEkbang = await testApp.handle(
      new Request("http://localhost/api/laporan-kasi?role_kode=KASI_EKBANG", {
        headers: { Cookie: cookieLurah },
      })
    );
    const ekbangLap = ((await listEkbang.json()) as WebResponse<Array<{ id: string }>>).data![0]!;

    const badReturn = await testApp.handle(
      new Request(`http://localhost/api/laporan-kasi/${ekbangLap.id}/kembalikan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieLurah },
        body: JSON.stringify({ catatan_lurah: "   " }),
      })
    );
    expect(badReturn.status).toBe(400);

    const goodReturn = await testApp.handle(
      new Request(`http://localhost/api/laporan-kasi/${ekbangLap.id}/kembalikan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieLurah },
        body: JSON.stringify({ catatan_lurah: "Sertakan foto titik drainase" }),
      })
    );
    expect(goodReturn.status).toBe(200);
    const retBody = (await goodReturn.json()) as WebResponse<{
      status: string;
      catatan_lurah: string;
    }>;
    expect(retBody.data?.status).toBe("DIKEMBALIKAN");
    expect(retBody.data?.catatan_lurah).toBe("Sertakan foto titik drainase");
  });

  it("Data Potensi (Read-Only), Analisis SDM 6 dimensi, & Laporan Bulanan (NIK masking untuk LURAH)", async () => {
    const [perRes, katRes, nilRes] = await Promise.all([
      testApp.handle(
        new Request("http://localhost/api/potensi/periode", {
          headers: { Cookie: cookieLurah },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/potensi/katalog", {
          headers: { Cookie: cookieLurah },
        })
      ),
      testApp.handle(
        new Request("http://localhost/api/potensi/nilai", {
          headers: { Cookie: cookieLurah },
        })
      ),
    ]);
    expect(perRes.status).toBe(200);
    expect(katRes.status).toBe(200);
    expect(nilRes.status).toBe(200);

    const katBody = (await katRes.json()) as WebResponse<Array<{ kode: string }>>;
    expect(katBody.data?.length).toBe(156);

    const nilBody = (await nilRes.json()) as WebResponse<{
      nilai: Array<{ komponen: string; nilai_num?: number }>;
      turunan: { sk_rw: unknown[]; pengurus_rw: unknown[]; pengurus_rt: unknown[]; linmas: unknown[] };
    }>;
    expect(nilBody.data?.nilai.length).toBeGreaterThan(0);
    expect(nilBody.data?.turunan.sk_rw.length).toBe(1);
    expect(nilBody.data?.turunan.linmas.length).toBe(1);

    // Agregat SDM 6 dimensi
    for (const dim of [
      "umur",
      "pendidikan",
      "disabilitas",
      "tenaga-kerja",
      "mata-pencaharian",
      "agama",
    ]) {
      const sdmRes = await testApp.handle(
        new Request(`http://localhost/api/agregat/sdm?dimensi=${dim}`, {
          headers: { Cookie: cookieLurah },
        })
      );
      expect(sdmRes.status).toBe(200);
    }

    // Laporan bulanan: NIK dimasking untuk LURAH, utuh untuk KASI_PEM
    const lapLurahRes = await testApp.handle(
      new Request("http://localhost/api/laporan/bulanan-penduduk", {
        headers: { Cookie: cookieLurah },
      })
    );
    expect(lapLurahRes.status).toBe(200);
    const lapLurah = (await lapLurahRes.json()) as WebResponse<{
      a1: Array<{ nik: string }>;
      a2: Array<{ nama: string }>;
      lampid: Array<{ rw: { no: string } }>;
      profil_rw: Array<{ rw: { no: string } }>;
    }>;
    expect(lapLurah.data?.a1.length).toBe(8);
    expect(lapLurah.data?.a1[0]?.nik.endsWith("**********")).toBe(true);
    expect(lapLurah.data?.a2.length).toBe(2);
    expect(lapLurah.data?.lampid.length).toBe(3);
    expect(lapLurah.data?.profil_rw.length).toBe(3);

    const lapPemRes = await testApp.handle(
      new Request("http://localhost/api/laporan/bulanan-penduduk", {
        headers: { Cookie: cookiePem },
      })
    );
    const lapPem = (await lapPemRes.json()) as WebResponse<{
      a1: Array<{ nik: string }>;
    }>;
    expect(lapPem.data?.a1[0]?.nik.endsWith("**********")).toBe(false);
  });
});
