import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "../application/database";
import { ResponseError } from "../error/response-error";
import {
  toLaporanKasiResponse,
  type CreateLaporanBody,
  type LaporanKasiQuery,
  type LaporanKasiResponse,
} from "../models/laporan-kasi-model";
import type { Pageable } from "../models/page-model";
import { auditLog, laporan, notifikasi, users } from "../schema";

type UserRow = typeof users.$inferSelect;

export class LaporanKasiService {
  static async list(
    query: LaporanKasiQuery
  ): Promise<Pageable<LaporanKasiResponse> | { data: LaporanKasiResponse[] }> {
    const filters: SQL[] = [];
    const targetRole = query.role_kode?.trim() || query.seksi_id?.trim();
    if (targetRole) {
      filters.push(eq(laporan.role_kode, targetRole));
    }
    if (query.status && query.status !== "ALL") {
      filters.push(eq(laporan.status, query.status));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      filters.push(
        or(
          ilike(laporan.jenis, term),
          ilike(laporan.periode, term),
          ilike(laporan.ringkasan, term)
        )!
      );
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const rows = await db
      .select()
      .from(laporan)
      .where(whereClause)
      .orderBy(desc(laporan.periode), desc(laporan.dibuat_pada));

    const mapped = rows.map(toLaporanKasiResponse);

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

  static async terima(
    laporanId: string,
    actor: UserRow
  ): Promise<LaporanKasiResponse> {
    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.laporan.findFirst({
        where: eq(laporan.id, laporanId),
      });
      if (!existing) {
        throw new ResponseError(404, "Laporan tidak ditemukan.");
      }
      if (existing.status !== "DIKIRIM") {
        throw new ResponseError(
          422,
          `Laporan berstatus ${existing.status} tidak dapat diterima.`
        );
      }

      const [saved] = await tx
        .update(laporan)
        .set({
          status: "DITERIMA",
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(laporan.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal memperbarui status laporan.");
      }

      await tx.insert(notifikasi).values({
        role_kode: existing.role_kode,
        judul: "Laporan Diterima Lurah",
        pesan: `${existing.jenis} (${existing.periode}) telah diterima.`,
        dibaca: false,
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "laporan",
        entitas_id: existing.id,
        keterangan: `Laporan ${existing.jenis} (${existing.periode}) diterima Lurah`,
      });

      return saved;
    });

    return toLaporanKasiResponse(updated);
  }

  static async kembalikan(
    laporanId: string,
    catatanLurah: string,
    actor: UserRow
  ): Promise<LaporanKasiResponse> {
    const note = catatanLurah.trim();
    if (!note) {
      throw new ResponseError(
        400,
        "Catatan Lurah wajib diisi saat mengembalikan laporan."
      );
    }

    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.laporan.findFirst({
        where: eq(laporan.id, laporanId),
      });
      if (!existing) {
        throw new ResponseError(404, "Laporan tidak ditemukan.");
      }
      if (existing.status !== "DIKIRIM") {
        throw new ResponseError(
          422,
          `Laporan berstatus ${existing.status} tidak dapat dikembalikan.`
        );
      }

      const [saved] = await tx
        .update(laporan)
        .set({
          status: "DIKEMBALIKAN",
          catatan_lurah: note,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(laporan.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal mengembalikan laporan.");
      }

      await tx.insert(notifikasi).values({
        role_kode: existing.role_kode,
        judul: "Laporan Dikembalikan Lurah",
        pesan: `${existing.jenis}: ${note}`,
        dibaca: false,
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "laporan",
        entitas_id: existing.id,
        keterangan: `Laporan ${existing.jenis} (${existing.periode}) dikembalikan Lurah`,
      });

      return saved;
    });

    return toLaporanKasiResponse(updated);
  }

  static async create(
    body: CreateLaporanBody,
    actor: UserRow
  ): Promise<LaporanKasiResponse> {
    const created = await db.transaction(async (tx) => {
      const [saved] = await tx
        .insert(laporan)
        .values({
          role_kode: actor.role_kode,
          jenis: body.jenis.trim(),
          periode: body.periode.trim(),
          ringkasan: body.ringkasan.trim(),
          file_url: body.file_url?.trim() || null,
          status: "DRAF",
          dibuat_oleh: actor.id,
        })
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal menyimpan draf laporan.");
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "laporan",
        entitas_id: saved.id,
        keterangan: `Membuat laporan seksi: ${saved.jenis} (${saved.periode})`,
      });

      return saved;
    });

    return toLaporanKasiResponse(created);
  }

  static async kirim(
    laporanId: string,
    actor: UserRow
  ): Promise<LaporanKasiResponse> {
    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.laporan.findFirst({
        where: eq(laporan.id, laporanId),
      });
      if (!existing) {
        throw new ResponseError(404, "Laporan tidak ditemukan.");
      }
      if (existing.role_kode !== actor.role_kode) {
        throw new ResponseError(
          403,
          "Anda hanya dapat mengirim laporan milik seksi Anda sendiri."
        );
      }
      if (existing.status !== "DRAF" && existing.status !== "DIKEMBALIKAN") {
        throw new ResponseError(
          422,
          `Laporan berstatus ${existing.status} tidak dapat dikirim ke Lurah.`
        );
      }

      const [saved] = await tx
        .update(laporan)
        .set({
          status: "DIKIRIM",
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(laporan.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal mengirim laporan ke Lurah.");
      }

      await tx.insert(notifikasi).values({
        role_kode: "LURAH",
        judul: "Laporan Seksi Dikirim",
        pesan: `${actor.nama_lengkap} mengirim ${existing.jenis} (${existing.periode}).`,
        dibaca: false,
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "laporan",
        entitas_id: existing.id,
        keterangan: `Mengirim laporan ke Lurah: ${existing.jenis} (${existing.periode})`,
      });

      return saved;
    });

    return toLaporanKasiResponse(updated);
  }
}
