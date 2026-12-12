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

describe("Modul Dashboard SEKEL API", () => {
  let cookieSekel = "";
  let cookieLurah = "";

  beforeAll(async () => {
    const db = await Utils.setupTestDb({ withKatalog: true });
    await seedDemoData(db, { passwordCost: 4 });
    cookieSekel = await loginAs("seklur");
    cookieLurah = await loginAs("lurah");
  });

  it("Login dengan alias username seklur mengembalikan role SEKEL & GET /api/beranda SEKEL", async () => {
    const meRes = await testApp.handle(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: cookieSekel },
      })
    );
    expect(meRes.status).toBe(200);
    const meBody = (await meRes.json()) as WebResponse<{
      username: string;
      role: { kode: string };
    }>;
    expect(meBody.data?.username).toBe("sekel");
    expect(meBody.data?.role.kode).toBe("SEKEL");

    const berandaRes = await testApp.handle(
      new Request("http://localhost/api/beranda", {
        headers: { Cookie: cookieSekel },
      })
    );
    expect(berandaRes.status).toBe(200);
    const berandaBody = (await berandaRes.json()) as WebResponse<{
      role: string;
      kpi: {
        rencana_menunggu_verifikasi: number;
        surat_masuk_belum_disposisi: number;
        surat_keluar_total: number;
        periode_potensi_aktif: string;
      };
      notifikasi: Array<{ id: string; judul: string }>;
    }>;
    expect(berandaBody.data?.role).toBe("SEKEL");
    expect(berandaBody.data?.kpi.rencana_menunggu_verifikasi).toBeGreaterThanOrEqual(1);
    expect(berandaBody.data?.kpi.surat_masuk_belum_disposisi).toBeGreaterThanOrEqual(1);
    expect(berandaBody.data?.kpi.surat_keluar_total).toBeGreaterThanOrEqual(2);
    expect(berandaBody.data?.kpi.periode_potensi_aktif).toBe("2026 Sem 1");
    expect(berandaBody.data?.notifikasi.length).toBeGreaterThanOrEqual(1);
  });

  it("Rencana: SEKEL dapat membuat, mengubah, mengajukan, memverifikasi, mengembalikan (wajib catatan), dan menghapus draf sendiri", async () => {
    // 1. Ambil daftar Program Kerja DISETUJUI untuk parent Rencana Giat
    const approvedRes = await testApp.handle(
      new Request("http://localhost/api/rencana?jenis=PROGRAM_KERJA&status=DISETUJUI&all=true", {
        headers: { Cookie: cookieSekel },
      })
    );
    expect(approvedRes.status).toBe(200);
    const approvedBody = (await approvedRes.json()) as WebResponse<Array<{ id: string }>>;
    const parentId = approvedBody.data![0]!.id;

    // 2. Buat Program Kerja baru milik SEKEL
    const createRes = await testApp.handle(
      new Request("http://localhost/api/rencana", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          jenis: "PROGRAM_KERJA",
          tahun: 2026,
          nama: "Penataan Arsip Sekretariat 2026",
          penanggung_jawab: "Sekretaris Kelurahan",
          anggaran: 5000000,
          lokasi_teks: "Ruang Sekretariat Kelurahan Lebakgede",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const createdProg = (await createRes.json()) as WebResponse<{
      id: string;
      status: string;
      bidang: string;
    }>;
    expect(createdProg.data?.status).toBe("DRAF");
    expect(createdProg.data?.bidang).toBe("Sekretariat");

    // 3. Ubah & Ajukan lalu Verifikasi ke Lurah
    const updateRes = await testApp.handle(
      new Request(`http://localhost/api/rencana/${createdProg.data!.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          tahun: 2026,
          nama: "Penataan Arsip & Tata Naskah Sekretariat 2026",
          penanggung_jawab: "Sekretaris Kelurahan",
          anggaran: 6500000,
          lokasi_teks: "Kantor Kelurahan Lebakgede",
        }),
      })
    );
    expect(updateRes.status).toBe(200);

    const ajukanRes = await testApp.handle(
      new Request(`http://localhost/api/rencana/${createdProg.data!.id}/ajukan`, {
        method: "POST",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(ajukanRes.status).toBe(200);
    const ajukanBody = (await ajukanRes.json()) as WebResponse<{ status: string }>;
    expect(ajukanBody.data?.status).toBe("DIAJUKAN");

    // 4. Kembalikan tanpa catatan ditolak 400
    const badReturn = await testApp.handle(
      new Request(`http://localhost/api/rencana/${createdProg.data!.id}/kembalikan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({ catatan: "" }),
      })
    );
    expect(badReturn.status).toBe(400);

    // 5. Verifikasi rencana DIAJUKAN milik Kasi Pemerintahan
    const diajukanListRes = await testApp.handle(
      new Request("http://localhost/api/rencana?jenis=PROGRAM_KERJA&status=DIAJUKAN&all=true", {
        headers: { Cookie: cookieSekel },
      })
    );
    const diajukanList = (await diajukanListRes.json()) as WebResponse<
      Array<{ id: string; bidang_role_kode: string }>
    >;
    const milikKasipem = diajukanList.data!.find(
      (r) => r.bidang_role_kode === "KASI_PEM"
    )!;
    expect(milikKasipem).toBeDefined();

    // SEKEL tidak boleh ubah atau hapus rencana milik Kasi
    const forbiddenEdit = await testApp.handle(
      new Request(`http://localhost/api/rencana/${milikKasipem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          tahun: 2026,
          nama: "Coba ubah",
          penanggung_jawab: "SEKEL",
          anggaran: 1000,
        }),
      })
    );
    expect(forbiddenEdit.status).toBe(403);

    // SEKEL dapat verifikasi rencana Kasi → DIVERIFIKASI
    const verifyRes = await testApp.handle(
      new Request(`http://localhost/api/rencana/${milikKasipem.id}/verifikasi`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({ catatan: "Lengkap, lanjut ke Lurah" }),
      })
    );
    expect(verifyRes.status).toBe(200);
    const verifyBody = (await verifyRes.json()) as WebResponse<{ status: string }>;
    expect(verifyBody.data?.status).toBe("DIVERIFIKASI");

    // 6. Buat Rencana Giat terkait parent disetujui lalu hapus (DRAF sendiri)
    const createGiatRes = await testApp.handle(
      new Request("http://localhost/api/rencana", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          jenis: "RENCANA_GIAT",
          parent_id: parentId,
          tahun: 2026,
          nama: "Giat Uji Hapus",
          penanggung_jawab: "Sekretaris Kelurahan",
          anggaran: 1500000,
          lokasi_teks: "Aula Kelurahan",
        }),
      })
    );
    expect(createGiatRes.status).toBe(201);
    const giatCreated = (await createGiatRes.json()) as WebResponse<{ id: string }>;

    const delRes = await testApp.handle(
      new Request(`http://localhost/api/rencana/${giatCreated.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(delRes.status).toBe(200);
  });

  it("Surat Masuk & Surat Keluar: SEKEL dapat mencatat, menandai terkirim, dan menghapus", async () => {
    // Surat masuk dengan tanggal masa depan ditolak 400
    const badSmRes = await testApp.handle(
      new Request("http://localhost/api/surat-masuk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          nomor_surat: "001/FUTURE/2099",
          tgl_surat: "2099-01-01",
          asal_instansi: "Kecamatan Coblong",
          perihal: "Uji tanggal masa depan",
          sifat: "BIASA",
        }),
      })
    );
    expect(badSmRes.status).toBe(400);

    // Catat surat masuk valid
    const smRes = await testApp.handle(
      new Request("http://localhost/api/surat-masuk", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          nomor_surat: "005/300/Kec.Cbl/2026",
          tgl_surat: "2026-12-01",
          asal_instansi: "Kecamatan Coblong",
          perihal: "Rapat Evaluasi Akhir Tahun",
          sifat: "PENTING",
        }),
      })
    );
    expect(smRes.status).toBe(201);
    const smBody = (await smRes.json()) as WebResponse<{
      id: string;
      no_agenda: string;
      status_disposisi: string;
    }>;
    expect(smBody.data?.no_agenda.startsWith("SM-")).toBe(true);
    expect(smBody.data?.status_disposisi).toBe("MENUNGGU_DISPOSISI");

    // Hapus surat masuk baru
    const delSmRes = await testApp.handle(
      new Request(`http://localhost/api/surat-masuk/${smBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(delSmRes.status).toBe(200);

    // Buat surat keluar baru
    const skRes = await testApp.handle(
      new Request("http://localhost/api/surat-keluar", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          nomor_surat: "005/099/Kel.Lbg/2026",
          pembuat_seksi: "SEKEL",
          tujuan_instansi: "Kecamatan Coblong",
          perihal: "Laporan Bulanan Sekretariat",
          sifat: "BIASA",
        }),
      })
    );
    expect(skRes.status).toBe(201);
    const skBody = (await skRes.json()) as WebResponse<{
      id: string;
      no_agenda: string;
      status: string;
    }>;
    expect(skBody.data?.no_agenda.startsWith("SK-")).toBe(true);
    expect(skBody.data?.status).toBe("MENUNGGU_PERSETUJUAN");

    // Tandai terkirim sebelum disetujui ditolak 422
    const earlySent = await testApp.handle(
      new Request(`http://localhost/api/surat-keluar/${skBody.data!.id}/terkirim`, {
        method: "POST",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(earlySent.status).toBe(422);

    // Lurah menyetujui, lalu Sekel tandai terkirim
    const lurahApprove = await testApp.handle(
      new Request(`http://localhost/api/surat-keluar/${skBody.data!.id}/setujui`, {
        method: "POST",
        headers: { Cookie: cookieLurah },
      })
    );
    expect(lurahApprove.status).toBe(200);

    const markSent = await testApp.handle(
      new Request(`http://localhost/api/surat-keluar/${skBody.data!.id}/terkirim`, {
        method: "POST",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(markSent.status).toBe(200);
    const sentBody = (await markSent.json()) as WebResponse<{ status: string }>;
    expect(sentBody.data?.status).toBe("TERKIRIM");

    // Hapus surat keluar uji
    const delSk = await testApp.handle(
      new Request(`http://localhost/api/surat-keluar/${skBody.data!.id}`, {
        method: "DELETE",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(delSk.status).toBe(200);
  });

  it("Audit Log: SEKEL dapat membaca dan memfilter log aktivitas", async () => {
    const res = await testApp.handle(
      new Request("http://localhost/api/audit-log?aksi=TAMBAH&all=true", {
        headers: { Cookie: cookieSekel },
      })
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as WebResponse<
      Array<{ aksi: string; entitas: string }>
    >;
    expect(body.data?.length).toBeGreaterThanOrEqual(1);
    expect(body.data?.every((row) => row.aksi === "TAMBAH")).toBe(true);
  });

  it("Periode Potensi & Katalog Indikator: SEKEL dapat membuka/salin/kunci periode dan mengelola katalog", async () => {
    // 1. Buka periode baru 2027 Sem 1 dengan menyalin nilai periode sebelumnya
    const newPeriodeRes = await testApp.handle(
      new Request("http://localhost/api/potensi/periode", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          tahun: 2027,
          semester: 1,
          salin_dari_sebelumnya: true,
        }),
      })
    );
    expect(newPeriodeRes.status).toBe(201);
    const newPeriodeBody = (await newPeriodeRes.json()) as WebResponse<{
      id: string;
      status: string;
      filled_slots: number;
    }>;
    expect(newPeriodeBody.data?.status).toBe("TERBUKA");
    expect(newPeriodeBody.data?.filled_slots).toBeGreaterThanOrEqual(1);

    // Duplikat periode ditolak 409
    const dupPeriodeRes = await testApp.handle(
      new Request("http://localhost/api/potensi/periode", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({ tahun: 2027, semester: 1 }),
      })
    );
    expect(dupPeriodeRes.status).toBe(409);

    // Kunci lalu buka kembali periode
    const lockRes = await testApp.handle(
      new Request(`http://localhost/api/potensi/periode/${newPeriodeBody.data!.id}/kunci`, {
        method: "POST",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(lockRes.status).toBe(200);
    const lockBody = (await lockRes.json()) as WebResponse<{ status: string }>;
    expect(lockBody.data?.status).toBe("DIKUNCI");

    const unlockRes = await testApp.handle(
      new Request(`http://localhost/api/potensi/periode/${newPeriodeBody.data!.id}/buka`, {
        method: "POST",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(unlockRes.status).toBe(200);
    const unlockBody = (await unlockRes.json()) as WebResponse<{ status: string }>;
    expect(unlockBody.data?.status).toBe("TERBUKA");

    // 2. Katalog standar (seed idempotent)
    const seedRes = await testApp.handle(
      new Request("http://localhost/api/potensi/katalog/seed-standar", {
        method: "POST",
        headers: { Cookie: cookieSekel },
      })
    );
    expect(seedRes.status).toBe(200);
    const seedBody = (await seedRes.json()) as WebResponse<{
      added: number;
      skipped: number;
    }>;
    expect(seedBody.data?.skipped).toBeGreaterThan(0);

    // Tambah indikator baru, ubah, nonaktifkan, dan aktifkan kembali
    const createIndRes = await testApp.handle(
      new Request("http://localhost/api/potensi/katalog", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          kode: "i.h.99",
          owner_seksi: "KASI_PEM",
          subbab: "I.H Kelembagaan Keamanan",
          label: "Posko Siaga Kelurahan",
          satuan: "unit",
          komponen: ["jumlah", "baik", "rusak"],
        }),
      })
    );
    expect(createIndRes.status).toBe(201);
    const indBody = (await createIndRes.json()) as WebResponse<{
      id: string;
      kode: string;
      komponen: string[];
      aktif: boolean;
    }>;
    expect(indBody.data?.kode).toBe("I.H.99");
    expect(indBody.data?.komponen).toEqual(["jumlah", "baik", "rusak"]);
    expect(indBody.data?.aktif).toBe(true);

    // Duplikat kode ditolak 409
    const dupIndRes = await testApp.handle(
      new Request("http://localhost/api/potensi/katalog", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          kode: "I.H.99",
          owner_seksi: "KASI_PEM",
          subbab: "I.H Kelembagaan Keamanan",
          label: "Duplikat",
          komponen: ["jumlah"],
        }),
      })
    );
    expect(dupIndRes.status).toBe(409);

    // Ubah & nonaktifkan
    const updIndRes = await testApp.handle(
      new Request(`http://localhost/api/potensi/katalog/${indBody.data!.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({
          kode: "I.H.99",
          owner_seksi: "KASI_PEM",
          subbab: "I.H Kelembagaan Keamanan",
          label: "Posko Siaga Lebakgede",
          satuan: "pos",
          komponen: ["jumlah", "baik"],
        }),
      })
    );
    expect(updIndRes.status).toBe(200);

    const offRes = await testApp.handle(
      new Request(`http://localhost/api/potensi/katalog/${indBody.data!.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: cookieSekel },
        body: JSON.stringify({ aktif: false }),
      })
    );
    expect(offRes.status).toBe(200);
    const offBody = (await offRes.json()) as WebResponse<{ aktif: boolean }>;
    expect(offBody.data?.aktif).toBe(false);
  });
});
