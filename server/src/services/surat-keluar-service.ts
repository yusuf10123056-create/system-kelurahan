import { and, desc, eq, ilike, max, or, type SQL } from "drizzle-orm";
import { db } from "../application/database";
import { ResponseError } from "../error/response-error";
import type { Pageable } from "../models/page-model";
import {
  toSuratKeluarResponse,
  type CreateSuratKeluarBody,
  type SuratKeluarQuery,
  type SuratKeluarResponse,
} from "../models/surat-keluar-model";
import { auditLog, notifikasi, suratKeluar, users } from "../schema";

type UserRow = typeof users.$inferSelect;

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

export class SuratKeluarService {
  static async list(
    query: SuratKeluarQuery
  ): Promise<Pageable<SuratKeluarResponse> | { data: SuratKeluarResponse[] }> {
    const filters: SQL[] = [];
    if (query.status && query.status !== "ALL") {
      filters.push(eq(suratKeluar.status, query.status));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      filters.push(
        or(
          ilike(suratKeluar.no_agenda, term),
          ilike(suratKeluar.nomor_surat, term),
          ilike(suratKeluar.tujuan_instansi, term),
          ilike(suratKeluar.perihal, term)
        )!
      );
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const rows = await db
      .select()
      .from(suratKeluar)
      .where(whereClause)
      .orderBy(desc(suratKeluar.tanggal), desc(suratKeluar.dibuat_pada));

    const mapped = rows.map(toSuratKeluarResponse);

    if (query.all === "true") {
      return { data: mapped };
    }

    const page = query.page ?? 1;
    const size = query.size ?? 10;
    const total = mapped.length;
    const start = (page - 1) * size;

    return {
      data: mapped.slice(start, start + size),
      paging: {
        current_page: page,
        size,
        total_page: Math.max(1, Math.ceil(total / size)),
        total,
      },
    };
  }

  static async create(
    body: CreateSuratKeluarBody,
    actor: UserRow
  ): Promise<SuratKeluarResponse> {
    const nomorSurat = body.nomor_surat.trim();
    const tujuanInstansi = body.tujuan_instansi.trim();
    const perihal = body.perihal.trim();
    if (!nomorSurat || !tujuanInstansi || !perihal) {
      throw new ResponseError(
        400,
        "Nomor surat, tujuan instansi, dan perihal wajib diisi."
      );
    }

    const tanggal = todayJakarta();
    const tahun = Number(tanggal.slice(0, 4));

    const created = await db.transaction(async (tx) => {
      const [maxRow] = await tx
        .select({ maxUrut: max(suratKeluar.nomor_urut) })
        .from(suratKeluar)
        .where(eq(suratKeluar.tahun, tahun));

      let nextUrut = Number(maxRow?.maxUrut ?? 0) + 1;
      let noAgenda = `SK-${String(nextUrut).padStart(4, "0")}`;

      while (
        await tx.query.suratKeluar.findFirst({
          where: eq(suratKeluar.no_agenda, noAgenda),
        })
      ) {
        nextUrut += 1;
        noAgenda = `SK-${String(nextUrut).padStart(4, "0")}`;
      }

      const [saved] = await tx
        .insert(suratKeluar)
        .values({
          tahun,
          nomor_urut: nextUrut,
          no_agenda: noAgenda,
          nomor_surat: nomorSurat,
          tanggal,
          tujuan_instansi: tujuanInstansi,
          perihal,
          sifat: body.sifat,
          pembuat_role_kode: body.pembuat_seksi,
          dibuat_oleh: actor.id,
          status: "MENUNGGU_PERSETUJUAN",
        })
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal membuat surat keluar.");
      }

      await tx.insert(notifikasi).values({
        role_kode: "LURAH",
        judul: "Surat Keluar Menunggu Persetujuan",
        pesan: `${saved.no_agenda} ke ${saved.tujuan_instansi}: ${saved.perihal}`,
        dibaca: false,
        tautan: "/lurah/persetujuan-surat-keluar",
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "surat_keluar",
        entitas_id: saved.id,
        keterangan: `Membuat surat keluar ${saved.no_agenda} (${saved.nomor_surat})`,
      });

      return saved;
    });

    return toSuratKeluarResponse(created);
  }

  static async markSent(
    suratId: string,
    actor: UserRow
  ): Promise<SuratKeluarResponse> {
    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.suratKeluar.findFirst({
        where: eq(suratKeluar.id, suratId),
      });
      if (!existing) {
        throw new ResponseError(404, "Surat keluar tidak ditemukan.");
      }

      if (existing.status !== "DISETUJUI") {
        throw new ResponseError(
          422,
          `Hanya surat keluar berstatus DISETUJUI yang dapat ditandai terkirim (status saat ini: ${existing.status}).`
        );
      }

      const [saved] = await tx
        .update(suratKeluar)
        .set({
          status: "TERKIRIM",
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(suratKeluar.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal memperbarui status surat keluar.");
      }

      await tx.insert(notifikasi).values({
        role_kode: existing.pembuat_role_kode,
        judul: "Surat Keluar Terkirim",
        pesan: `${existing.no_agenda} (${existing.perihal}) telah dikirim ke ${existing.tujuan_instansi}.`,
        dibaca: false,
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "surat_keluar",
        entitas_id: existing.id,
        keterangan: `Menandai surat keluar ${existing.no_agenda} sebagai TERKIRIM`,
      });

      return saved;
    });

    return toSuratKeluarResponse(updated);
  }

  static async remove(suratId: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.suratKeluar.findFirst({
        where: eq(suratKeluar.id, suratId),
      });
      if (!existing) {
        throw new ResponseError(404, "Surat keluar tidak ditemukan.");
      }

      await tx.delete(suratKeluar).where(eq(suratKeluar.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "surat_keluar",
        entitas_id: existing.id,
        keterangan: `Menghapus surat keluar ${existing.no_agenda} (${existing.nomor_surat})`,
      });
    });
  }

  static async lurahDecide(
    suratId: string,
    nextStatus: "DISETUJUI" | "DITOLAK",
    actor: UserRow
  ): Promise<SuratKeluarResponse> {
    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.suratKeluar.findFirst({
        where: eq(suratKeluar.id, suratId),
      });

      if (!existing) {
        throw new ResponseError(404, "Surat keluar tidak ditemukan.");
      }

      if (existing.status !== "MENUNGGU_PERSETUJUAN") {
        throw new ResponseError(
          422,
          `Surat keluar berstatus ${existing.status} tidak dapat diputuskan.`
        );
      }

      const [saved] = await tx
        .update(suratKeluar)
        .set({
          status: nextStatus,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(suratKeluar.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal memperbarui status surat keluar.");
      }

      await tx.insert(notifikasi).values({
        role_kode: "SEKEL",
        judul: `Surat Keluar ${nextStatus}`,
        pesan: `${existing.no_agenda} (${existing.perihal}) berstatus ${nextStatus}.`,
        dibaca: false,
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "surat_keluar",
        entitas_id: existing.id,
        keterangan: `Surat keluar ${existing.no_agenda} → ${nextStatus}`,
      });

      return saved;
    });

    return toSuratKeluarResponse(updated);
  }
}
