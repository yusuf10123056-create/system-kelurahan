import { and, desc, eq } from "drizzle-orm";
import { db } from "../application/database";
import type { RoleCode } from "../application/permissions";
import { ResponseError } from "../error/response-error";
import type {
  BukuKejadianResponse,
  KejadianQuery,
  LayananQuery,
  LayananResponse,
  ProyekQuery,
  ProyekResponse,
  UpsertKejadianBody,
  UpsertLayananBody,
  UpsertProyekBody,
} from "../models/administrasi-model";
import {
  auditLog,
  bukuKejadian,
  layanan,
  proyek,
  refJenisKejadian,
  refJenisLayanan,
  rt,
  rw,
  users,
} from "../schema";

type UserRow = typeof users.$inferSelect;

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

function maskNikIfNeeded(nik: string, roleKode: RoleCode | string): string {
  if (roleKode === "KASI_PEM") return nik;
  if (!nik || nik.length < 6) return "****************";
  return `${nik.slice(0, 6)}${"*".repeat(Math.max(0, nik.length - 6))}`;
}

export class AdministrasiService {
  static async listLayanan(
    query: LayananQuery,
    actorRole: RoleCode | string
  ): Promise<LayananResponse[]> {
    const [rows, jenisRows, rtRows, rwRows] = await Promise.all([
      db
        .select()
        .from(layanan)
        .orderBy(desc(layanan.tgl_masuk), desc(layanan.dibuat_pada)),
      db.select().from(refJenisLayanan),
      db.select().from(rt),
      db.select().from(rw),
    ]);

    const jenisMap = new Map(jenisRows.map((j) => [j.id, j.nama]));
    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const rwMap = new Map(rwRows.map((r) => [r.id, r]));

    const qLower = query.q?.trim().toLowerCase() ?? "";

    return rows
      .map((l) => {
        const rtObj = rtMap.get(l.rt_id);
        const rwObj = rtObj ? rwMap.get(rtObj.rw_id) : undefined;
        return {
          id: l.id,
          kategori: l.kategori as LayananResponse["kategori"],
          jenis_layanan_id: l.jenis_layanan_id,
          jenis_layanan_nama: jenisMap.get(l.jenis_layanan_id) ?? "-",
          no_registrasi: l.no_registrasi,
          pemohon_penduduk_id: l.pemohon_penduduk_id,
          nik_pemohon: maskNikIfNeeded(l.nik_pemohon, actorRole),
          nama_pemohon: l.nama_pemohon,
          nama_pelapor: l.nama_pelapor,
          terkait_penduduk_id: l.terkait_penduduk_id,
          nik_terkait: l.nik_terkait
            ? maskNikIfNeeded(l.nik_terkait, actorRole)
            : null,
          rw_id: rwObj?.id ?? "",
          rw_no: rwObj?.no ?? "-",
          rt_id: l.rt_id,
          rt_no: rtObj?.no ?? "-",
          luas_tanah_m2:
            l.luas_tanah_m2 !== null ? Number(l.luas_tanah_m2) : null,
          perihal: l.perihal,
          status: l.status as LayananResponse["status"],
          tgl_masuk: l.tgl_masuk,
          tgl_selesai: l.tgl_selesai,
          dibuat_pada: l.dibuat_pada,
          diubah_pada: l.diubah_pada,
          _rawNik: l.nik_pemohon,
        };
      })
      .filter((item) => {
        if (query.kategori && item.kategori !== query.kategori) return false;
        if (
          query.status &&
          query.status !== "ALL" &&
          item.status !== query.status
        ) {
          return false;
        }
        if (query.rw_id?.trim() && item.rw_id !== query.rw_id.trim()) {
          return false;
        }
        if (query.rt_id?.trim() && item.rt_id !== query.rt_id.trim()) {
          return false;
        }
        if (qLower) {
          const hay = `${item._rawNik} ${item.nama_pemohon} ${item.nama_pelapor ?? ""} ${item.no_registrasi} ${item.jenis_layanan_nama} ${item.perihal ?? ""}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .map(({ _rawNik: _, ...rest }) => rest);
  }

  static async createLayanan(
    body: UpsertLayananBody,
    actor: UserRow
  ): Promise<LayananResponse> {
    const cleanNikTerkait = body.nik_terkait?.trim() || null;
    if (cleanNikTerkait && !/^\d{16}$/.test(cleanNikTerkait)) {
      throw new ResponseError(
        400,
        "NIK terkait (jika diisi) harus tepat 16 digit angka."
      );
    }

    const luasTanah =
      body.kategori === "PERTANAHAN" && body.luas_tanah_m2 !== null && body.luas_tanah_m2 !== undefined
        ? String(body.luas_tanah_m2)
        : null;

    let tglSelesai = body.tgl_selesai?.trim() || null;
    if (body.status === "SELESAI" && !tglSelesai) {
      const today = todayJakarta();
      tglSelesai = today >= body.tgl_masuk ? today : body.tgl_masuk;
    }
    if (tglSelesai && tglSelesai < body.tgl_masuk) {
      throw new ResponseError(
        400,
        "Tanggal selesai tidak boleh lebih awal dari tanggal masuk."
      );
    }

    const createdId = await db.transaction(async (tx) => {
      const jenisRow = await tx.query.refJenisLayanan.findFirst({
        where: eq(refJenisLayanan.id, body.jenis_layanan_id),
      });
      if (!jenisRow) {
        throw new ResponseError(404, "Jenis layanan tidak ditemukan.");
      }
      if (jenisRow.kategori !== body.kategori) {
        throw new ResponseError(
          400,
          `Jenis layanan "${jenisRow.nama}" tidak termasuk kategori ${body.kategori}.`
        );
      }

      const existingCountRows = await tx
        .select({ no_registrasi: layanan.no_registrasi })
        .from(layanan)
        .where(eq(layanan.kategori, body.kategori));

      const prefix =
        body.kategori === "ADMINDUK"
          ? "REG-ADM-"
          : body.kategori === "CAPIL"
            ? "REG-CAP-"
            : "REG-PER-";

      const existingSet = new Set(existingCountRows.map((r) => r.no_registrasi));
      let nextNum = existingCountRows.length + 1;
      let noRegistrasi = `${prefix}${String(nextNum).padStart(4, "0")}`;
      while (existingSet.has(noRegistrasi)) {
        nextNum += 1;
        noRegistrasi = `${prefix}${String(nextNum).padStart(4, "0")}`;
      }

      const [saved] = await tx
        .insert(layanan)
        .values({
          kategori: body.kategori,
          jenis_layanan_id: body.jenis_layanan_id,
          no_registrasi: noRegistrasi,
          pemohon_penduduk_id: body.pemohon_penduduk_id?.trim() || null,
          nik_pemohon: body.nik_pemohon.trim(),
          nama_pemohon: body.nama_pemohon.trim(),
          nama_pelapor: body.nama_pelapor?.trim() || null,
          terkait_penduduk_id: body.terkait_penduduk_id?.trim() || null,
          nik_terkait: cleanNikTerkait,
          rt_id: body.rt_id,
          luas_tanah_m2: luasTanah,
          perihal: body.perihal?.trim() || null,
          status: body.status,
          tgl_masuk: body.tgl_masuk,
          tgl_selesai: tglSelesai,
          dibuat_oleh: actor.id,
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "layanan",
        entitas_id: saved!.id,
        keterangan: `Mencatat permohonan layanan ${saved!.no_registrasi} (${saved!.nama_pemohon})`,
      });

      return saved!.id;
    });

    const list = await AdministrasiService.listLayanan({}, actor.role_kode);
    return list.find((l) => l.id === createdId)!;
  }

  static async updateLayanan(
    layananId: string,
    body: UpsertLayananBody,
    actor: UserRow
  ): Promise<LayananResponse> {
    const cleanNikTerkait = body.nik_terkait?.trim() || null;
    if (cleanNikTerkait && !/^\d{16}$/.test(cleanNikTerkait)) {
      throw new ResponseError(
        400,
        "NIK terkait (jika diisi) harus tepat 16 digit angka."
      );
    }

    const luasTanah =
      body.kategori === "PERTANAHAN" && body.luas_tanah_m2 !== null && body.luas_tanah_m2 !== undefined
        ? String(body.luas_tanah_m2)
        : null;

    let tglSelesai = body.tgl_selesai?.trim() || null;
    if (body.status === "SELESAI" && !tglSelesai) {
      const today = todayJakarta();
      tglSelesai = today >= body.tgl_masuk ? today : body.tgl_masuk;
    }
    if (tglSelesai && tglSelesai < body.tgl_masuk) {
      throw new ResponseError(
        400,
        "Tanggal selesai tidak boleh lebih awal dari tanggal masuk."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.layanan.findFirst({
        where: eq(layanan.id, layananId),
      });
      if (!existing) {
        throw new ResponseError(404, "Permohonan layanan tidak ditemukan.");
      }

      const jenisRow = await tx.query.refJenisLayanan.findFirst({
        where: eq(refJenisLayanan.id, body.jenis_layanan_id),
      });
      if (!jenisRow || jenisRow.kategori !== body.kategori) {
        throw new ResponseError(
          400,
          "Jenis layanan tidak sesuai kategori permohonan."
        );
      }

      await tx
        .update(layanan)
        .set({
          kategori: body.kategori,
          jenis_layanan_id: body.jenis_layanan_id,
          pemohon_penduduk_id: body.pemohon_penduduk_id?.trim() || null,
          nik_pemohon: body.nik_pemohon.trim(),
          nama_pemohon: body.nama_pemohon.trim(),
          nama_pelapor: body.nama_pelapor?.trim() || null,
          terkait_penduduk_id: body.terkait_penduduk_id?.trim() || null,
          nik_terkait: cleanNikTerkait,
          rt_id: body.rt_id,
          luas_tanah_m2: luasTanah,
          perihal: body.perihal?.trim() || null,
          status: body.status,
          tgl_masuk: body.tgl_masuk,
          tgl_selesai: tglSelesai,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(layanan.id, layananId));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "layanan",
        entitas_id: layananId,
        keterangan: `Mengubah permohonan layanan ${existing.no_registrasi} (${body.status})`,
      });
    });

    const list = await AdministrasiService.listLayanan({}, actor.role_kode);
    return list.find((l) => l.id === layananId)!;
  }

  static async removeLayanan(layananId: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.layanan.findFirst({
        where: eq(layanan.id, layananId),
      });
      if (!existing) {
        throw new ResponseError(404, "Permohonan layanan tidak ditemukan.");
      }
      await tx.delete(layanan).where(eq(layanan.id, layananId));
      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "layanan",
        entitas_id: layananId,
        keterangan: `Menghapus permohonan layanan ${existing.no_registrasi}`,
      });
    });
  }

  static async listKejadian(
    query: KejadianQuery
  ): Promise<BukuKejadianResponse[]> {
    const [rows, jenisRows, rtRows, rwRows] = await Promise.all([
      db
        .select()
        .from(bukuKejadian)
        .orderBy(desc(bukuKejadian.tanggal), desc(bukuKejadian.jam)),
      db.select().from(refJenisKejadian),
      db.select().from(rt),
      db.select().from(rw),
    ]);

    const jenisMap = new Map(jenisRows.map((j) => [j.id, j.nama]));
    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const rwMap = new Map(rwRows.map((r) => [r.id, r]));

    const qLower = query.q?.trim().toLowerCase() ?? "";

    return rows
      .map((k) => {
        const rtObj = rtMap.get(k.rt_id);
        const rwObj = rtObj ? rwMap.get(rtObj.rw_id) : undefined;
        return {
          id: k.id,
          tanggal: k.tanggal,
          jam: k.jam,
          lokasi: k.lokasi,
          rw_id: rwObj?.id ?? "",
          rw_no: rwObj?.no ?? "-",
          rt_id: k.rt_id,
          rt_no: rtObj?.no ?? "-",
          jenis_kejadian_id: k.jenis_kejadian_id,
          jenis_kejadian_nama: jenisMap.get(k.jenis_kejadian_id) ?? "-",
          asal_kejadian: k.asal_kejadian,
          korban_jiwa: k.korban_jiwa,
          kerugian_kekayaan: k.kerugian_kekayaan,
          upaya_penanggulangan: k.upaya_penanggulangan,
          dokumentasi_url: k.dokumentasi_url,
          dibuat_pada: k.dibuat_pada,
          diubah_pada: k.diubah_pada,
        };
      })
      .filter((item) => {
        if (query.rw_id?.trim() && item.rw_id !== query.rw_id.trim()) {
          return false;
        }
        if (query.rt_id?.trim() && item.rt_id !== query.rt_id.trim()) {
          return false;
        }
        if (qLower) {
          const hay = `${item.lokasi} ${item.jenis_kejadian_nama} ${item.upaya_penanggulangan} ${item.asal_kejadian ?? ""}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
  }

  static async createKejadian(
    body: UpsertKejadianBody,
    actor: UserRow
  ): Promise<BukuKejadianResponse> {
    const createdId = await db.transaction(async (tx) => {
      const [saved] = await tx
        .insert(bukuKejadian)
        .values({
          tanggal: body.tanggal,
          jam: body.jam.trim(),
          lokasi: body.lokasi.trim(),
          rt_id: body.rt_id,
          jenis_kejadian_id: body.jenis_kejadian_id,
          asal_kejadian: body.asal_kejadian?.trim() || null,
          korban_jiwa: body.korban_jiwa?.trim() || null,
          kerugian_kekayaan: body.kerugian_kekayaan?.trim() || null,
          upaya_penanggulangan: body.upaya_penanggulangan.trim(),
          dokumentasi_url: body.dokumentasi_url?.trim() || null,
          dibuat_oleh: actor.id,
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "buku_kejadian",
        entitas_id: saved!.id,
        keterangan: `Mencatat kejadian trantibum pada ${saved!.tanggal} di ${saved!.lokasi}`,
      });

      return saved!.id;
    });

    const list = await AdministrasiService.listKejadian({});
    return list.find((k) => k.id === createdId)!;
  }

  static async updateKejadian(
    id: string,
    body: UpsertKejadianBody,
    actor: UserRow
  ): Promise<BukuKejadianResponse> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.bukuKejadian.findFirst({
        where: eq(bukuKejadian.id, id),
      });
      if (!existing) {
        throw new ResponseError(404, "Catatan kejadian tidak ditemukan.");
      }

      await tx
        .update(bukuKejadian)
        .set({
          tanggal: body.tanggal,
          jam: body.jam.trim(),
          lokasi: body.lokasi.trim(),
          rt_id: body.rt_id,
          jenis_kejadian_id: body.jenis_kejadian_id,
          asal_kejadian: body.asal_kejadian?.trim() || null,
          korban_jiwa: body.korban_jiwa?.trim() || null,
          kerugian_kekayaan: body.kerugian_kekayaan?.trim() || null,
          upaya_penanggulangan: body.upaya_penanggulangan.trim(),
          dokumentasi_url: body.dokumentasi_url?.trim() || null,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(bukuKejadian.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "buku_kejadian",
        entitas_id: id,
        keterangan: `Mengubah catatan kejadian tanggal ${body.tanggal}`,
      });
    });

    const list = await AdministrasiService.listKejadian({});
    return list.find((k) => k.id === id)!;
  }

  static async removeKejadian(id: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.bukuKejadian.findFirst({
        where: eq(bukuKejadian.id, id),
      });
      if (!existing) {
        throw new ResponseError(404, "Catatan kejadian tidak ditemukan.");
      }
      await tx.delete(bukuKejadian).where(eq(bukuKejadian.id, id));
      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "buku_kejadian",
        entitas_id: id,
        keterangan: `Menghapus catatan kejadian ${existing.tanggal} (${existing.lokasi})`,
      });
    });
  }

  static async listProyek(query: ProyekQuery): Promise<ProyekResponse[]> {
    const [rows, rtRows, rwRows] = await Promise.all([
      db
        .select()
        .from(proyek)
        .orderBy(desc(proyek.tahun), desc(proyek.dibuat_pada)),
      db.select().from(rt),
      db.select().from(rw),
    ]);

    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const qLower = query.q?.trim().toLowerCase() ?? "";

    return rows
      .map((p) => {
        const rtObj = rtMap.get(p.rt_id);
        const rwObj = rtObj ? rwMap.get(rtObj.rw_id) : undefined;
        const apbdProv = Number(p.apbd_prov ?? 0);
        const apbdKota = Number(p.apbd_kota ?? 0);
        const swadayaVal = Number(p.swadaya ?? 0);
        return {
          id: p.id,
          tahun: p.tahun,
          rw_id: rwObj?.id ?? "",
          rw_no: rwObj?.no ?? "-",
          rt_id: p.rt_id,
          rt_no: rtObj?.no ?? "-",
          jenis_proyek: p.jenis_proyek,
          ukuran: p.ukuran,
          sifat_proyek: p.sifat_proyek as ProyekResponse["sifat_proyek"],
          apbd_prov: apbdProv,
          apbd_kota: apbdKota,
          swadaya: swadayaVal,
          total_biaya: apbdProv + apbdKota + swadayaVal,
          keterangan: p.keterangan,
          dibuat_pada: p.dibuat_pada,
          diubah_pada: p.diubah_pada,
        };
      })
      .filter((item) => {
        if (query.rw_id?.trim() && item.rw_id !== query.rw_id.trim()) {
          return false;
        }
        if (query.rt_id?.trim() && item.rt_id !== query.rt_id.trim()) {
          return false;
        }
        if (query.tahun !== undefined && item.tahun !== Number(query.tahun)) {
          return false;
        }
        if (qLower) {
          const hay =
            `${item.tahun} ${item.jenis_proyek} ${item.ukuran} ${item.keterangan ?? ""} RW ${item.rw_no} RT ${item.rt_no}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
  }

  static async createProyek(
    body: UpsertProyekBody,
    actor: UserRow
  ): Promise<ProyekResponse> {
    const apbdProv = Math.max(0, Number(body.apbd_prov) || 0);
    const apbdKota = Math.max(0, Number(body.apbd_kota) || 0);
    const swadayaVal = Math.max(0, Number(body.swadaya) || 0);

    const createdId = await db.transaction(async (tx) => {
      const rtObj = await tx.query.rt.findFirst({
        where: eq(rt.id, body.rt_id),
      });
      if (!rtObj) {
        throw new ResponseError(404, "RT tidak ditemukan.");
      }

      const [saved] = await tx
        .insert(proyek)
        .values({
          tahun: body.tahun,
          rt_id: body.rt_id,
          jenis_proyek: body.jenis_proyek.trim(),
          ukuran: body.ukuran.trim(),
          sifat_proyek: body.sifat_proyek,
          apbd_prov: String(apbdProv),
          apbd_kota: String(apbdKota),
          swadaya: String(swadayaVal),
          keterangan: body.keterangan?.trim() || null,
          dibuat_oleh: actor.id,
        })
        .returning({ id: proyek.id });

      if (!saved) {
        throw new ResponseError(500, "Gagal menyimpan data proyek.");
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "proyek",
        entitas_id: saved.id,
        keterangan: `Menambah proyek: ${body.jenis_proyek.trim()} (${body.tahun})`,
      });

      return saved.id;
    });

    const list = await AdministrasiService.listProyek({});
    return list.find((p) => p.id === createdId)!;
  }

  static async updateProyek(
    id: string,
    body: UpsertProyekBody,
    actor: UserRow
  ): Promise<ProyekResponse> {
    const apbdProv = Math.max(0, Number(body.apbd_prov) || 0);
    const apbdKota = Math.max(0, Number(body.apbd_kota) || 0);
    const swadayaVal = Math.max(0, Number(body.swadaya) || 0);

    await db.transaction(async (tx) => {
      const [existing, rtObj] = await Promise.all([
        tx.query.proyek.findFirst({ where: eq(proyek.id, id) }),
        tx.query.rt.findFirst({ where: eq(rt.id, body.rt_id) }),
      ]);
      if (!existing) {
        throw new ResponseError(404, "Data proyek tidak ditemukan.");
      }
      if (!rtObj) {
        throw new ResponseError(404, "RT tidak ditemukan.");
      }

      await tx
        .update(proyek)
        .set({
          tahun: body.tahun,
          rt_id: body.rt_id,
          jenis_proyek: body.jenis_proyek.trim(),
          ukuran: body.ukuran.trim(),
          sifat_proyek: body.sifat_proyek,
          apbd_prov: String(apbdProv),
          apbd_kota: String(apbdKota),
          swadaya: String(swadayaVal),
          keterangan: body.keterangan?.trim() || null,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(proyek.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "proyek",
        entitas_id: id,
        keterangan: `Mengubah proyek: ${body.jenis_proyek.trim()} (${body.tahun})`,
      });
    });

    const list = await AdministrasiService.listProyek({});
    return list.find((p) => p.id === id)!;
  }

  static async removeProyek(id: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.proyek.findFirst({
        where: eq(proyek.id, id),
      });
      if (!existing) {
        throw new ResponseError(404, "Data proyek tidak ditemukan.");
      }
      await tx.delete(proyek).where(eq(proyek.id, id));
      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "proyek",
        entitas_id: id,
        keterangan: `Menghapus proyek: ${existing.jenis_proyek} (${existing.tahun})`,
      });
    });
  }
}
