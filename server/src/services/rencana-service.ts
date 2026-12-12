import { and, asc, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../application/database";
import { ResponseError } from "../error/response-error";
import type { Pageable } from "../models/page-model";
import {
  mapBidangLabel,
  type CreateRencanaBody,
  type RencanaQuery,
  type RencanaResponse,
  type RencanaRiwayatResponse,
  type UpdateRencanaBody,
} from "../models/rencana-model";
import {
  auditLog,
  notifikasi,
  rencana,
  rencanaRiwayat,
  rt,
  rw,
  users,
} from "../schema";

type UserRow = typeof users.$inferSelect;
type RencanaRow = typeof rencana.$inferSelect;
type DbOrTx = Pick<typeof db, "query">;

export class RencanaService {
  private static async hydrateRencana(row: RencanaRow): Promise<RencanaResponse> {
    const rwRow = row.lokasi_rw_id
      ? await db.query.rw.findFirst({ where: eq(rw.id, row.lokasi_rw_id) })
      : undefined;
    const rtRow = row.lokasi_rt_id
      ? await db.query.rt.findFirst({ where: eq(rt.id, row.lokasi_rt_id) })
      : undefined;
    const creatorRow = await db.query.users.findFirst({
      where: eq(users.id, row.dibuat_oleh),
    });

    return {
      id: row.id,
      jenis: row.jenis as RencanaResponse["jenis"],
      parent_id: row.parent_id,
      tahun: row.tahun,
      bidang_role_kode:
        row.bidang_role_kode as RencanaResponse["bidang_role_kode"],
      bidang: mapBidangLabel(row.bidang_role_kode),
      nama: row.nama,
      penanggung_jawab: row.penanggung_jawab,
      anggaran: Number(row.anggaran),
      lokasi_rw_id: row.lokasi_rw_id,
      lokasi_rw_no: rwRow?.no ?? null,
      lokasi_rt_id: row.lokasi_rt_id,
      lokasi_rt_no: rtRow?.no ?? null,
      lokasi_teks: row.lokasi_teks,
      tgl_mulai: row.tgl_mulai,
      tgl_selesai: row.tgl_selesai,
      status: row.status as RencanaResponse["status"],
      dibuat_oleh: row.dibuat_oleh,
      dibuat_oleh_nama: creatorRow?.nama_lengkap ?? null,
      dibuat_pada: row.dibuat_pada,
      diubah_pada: row.diubah_pada,
    };
  }

  private static async validateParentAndLokasi(
    tx: DbOrTx,
    jenis: "PROGRAM_KERJA" | "RENCANA_GIAT",
    parentIdInput: string | null | undefined,
    rwIdInput: string | null | undefined,
    rtIdInput: string | null | undefined
  ): Promise<{
    parentId: string | null;
    rwId: string | null;
    rtId: string | null;
  }> {
    let parentId: string | null = parentIdInput?.trim() || null;
    if (jenis === "PROGRAM_KERJA") {
      parentId = null;
    } else if (parentId) {
      const parentRow = await tx.query.rencana.findFirst({
        where: eq(rencana.id, parentId),
      });
      if (
        !parentRow ||
        parentRow.jenis !== "PROGRAM_KERJA" ||
        parentRow.status !== "DISETUJUI"
      ) {
        throw new ResponseError(
          400,
          "Program kerja induk harus berstatus DISETUJUI."
        );
      }
    }

    const rwId = rwIdInput?.trim() || null;
    let rtId = rtIdInput?.trim() || null;
    if (!rwId) {
      rtId = null;
    } else {
      const rwRow = await tx.query.rw.findFirst({ where: eq(rw.id, rwId) });
      if (!rwRow) {
        throw new ResponseError(400, "RW lokasi tidak ditemukan.");
      }
      if (rtId) {
        const rtRow = await tx.query.rt.findFirst({
          where: and(eq(rt.id, rtId), eq(rt.rw_id, rwId)),
        });
        if (!rtRow) {
          throw new ResponseError(
            400,
            "RT lokasi tidak sesuai dengan RW yang dipilih."
          );
        }
      }
    }

    return { parentId, rwId, rtId };
  }
  static async list(
    query: RencanaQuery,
    actorRole?: string
  ): Promise<Pageable<RencanaResponse> | { data: RencanaResponse[] }> {
    const filters: SQL[] = [];
    if (query.mine === "true" && actorRole) {
      filters.push(eq(rencana.bidang_role_kode, actorRole));
    }
    if (query.jenis) {
      filters.push(eq(rencana.jenis, query.jenis));
    }
    if (query.status && query.status !== "ALL") {
      filters.push(eq(rencana.status, query.status));
    }
    if (query.rw_id?.trim()) {
      filters.push(eq(rencana.lokasi_rw_id, query.rw_id.trim()));
    }
    if (query.rt_id?.trim()) {
      filters.push(eq(rencana.lokasi_rt_id, query.rt_id.trim()));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      filters.push(
        or(
          ilike(rencana.nama, term),
          ilike(rencana.penanggung_jawab, term),
          ilike(rencana.lokasi_teks, term),
          ilike(rencana.bidang_role_kode, term)
        )!
      );
    }

    const creator = alias(users, "creator");
    const whereClause = filters.length > 0 ? and(...filters) : undefined;

    const rows = await db
      .select({
        row: rencana,
        rwNo: rw.no,
        rtNo: rt.no,
        creatorName: creator.nama_lengkap,
      })
      .from(rencana)
      .leftJoin(rw, eq(rencana.lokasi_rw_id, rw.id))
      .leftJoin(rt, eq(rencana.lokasi_rt_id, rt.id))
      .leftJoin(creator, eq(rencana.dibuat_oleh, creator.id))
      .where(whereClause)
      .orderBy(desc(rencana.diubah_pada), desc(rencana.dibuat_pada));

    // Also match human-readable bidang label if q was provided
    const qLower = query.q?.trim().toLowerCase() ?? "";
    const mapped: RencanaResponse[] = rows
      .map(({ row, rwNo, rtNo, creatorName }) => ({
        id: row.id,
        jenis: row.jenis as RencanaResponse["jenis"],
        parent_id: row.parent_id,
        tahun: row.tahun,
        bidang_role_kode: row.bidang_role_kode as RencanaResponse["bidang_role_kode"],
        bidang: mapBidangLabel(row.bidang_role_kode),
        nama: row.nama,
        penanggung_jawab: row.penanggung_jawab,
        anggaran: Number(row.anggaran),
        lokasi_rw_id: row.lokasi_rw_id,
        lokasi_rw_no: rwNo ?? null,
        lokasi_rt_id: row.lokasi_rt_id,
        lokasi_rt_no: rtNo ?? null,
        lokasi_teks: row.lokasi_teks,
        tgl_mulai: row.tgl_mulai,
        tgl_selesai: row.tgl_selesai,
        status: row.status as RencanaResponse["status"],
        dibuat_oleh: row.dibuat_oleh,
        dibuat_oleh_nama: creatorName ?? null,
        dibuat_pada: row.dibuat_pada,
        diubah_pada: row.diubah_pada,
      }))
      .filter((item) => {
        if (!qLower) return true;
        return `${item.nama} ${item.bidang} ${item.penanggung_jawab} ${item.lokasi_teks}`
          .toLowerCase()
          .includes(qLower);
      });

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

  static async listRiwayat(rencanaId: string): Promise<RencanaRiwayatResponse[]> {
    const existing = await db.query.rencana.findFirst({
      where: eq(rencana.id, rencanaId),
    });
    if (!existing) {
      throw new ResponseError(404, "Rencana tidak ditemukan.");
    }

    const rows = await db
      .select({
        riwayat: rencanaRiwayat,
        actorName: users.nama_lengkap,
      })
      .from(rencanaRiwayat)
      .innerJoin(users, eq(rencanaRiwayat.oleh_user_id, users.id))
      .where(eq(rencanaRiwayat.rencana_id, rencanaId))
      .orderBy(asc(rencanaRiwayat.waktu));

    return rows.map(({ riwayat, actorName }) => ({
      id: riwayat.id,
      rencana_id: riwayat.rencana_id,
      dari_status: riwayat.dari_status,
      ke_status: riwayat.ke_status,
      oleh: actorName,
      catatan: riwayat.catatan,
      waktu: riwayat.waktu,
    }));
  }

  static async create(
    body: CreateRencanaBody,
    actor: UserRow
  ): Promise<RencanaResponse> {
    const namaTrimmed = body.nama.trim();
    const pjTrimmed = body.penanggung_jawab.trim();
    if (!namaTrimmed || !pjTrimmed) {
      throw new ResponseError(
        400,
        "Nama dan penanggung jawab rencana wajib diisi."
      );
    }
    if (body.anggaran < 0) {
      throw new ResponseError(400, "Anggaran tidak boleh bernilai negatif.");
    }

    const created = await db.transaction(async (tx) => {
      const { parentId, rwId, rtId } =
        await RencanaService.validateParentAndLokasi(
          tx,
          body.jenis,
          body.parent_id,
          body.lokasi_rw_id,
          body.lokasi_rt_id
        );

      const [saved] = await tx
        .insert(rencana)
        .values({
          jenis: body.jenis,
          parent_id: parentId,
          tahun: Math.floor(body.tahun),
          bidang_role_kode: actor.role_kode,
          nama: namaTrimmed,
          penanggung_jawab: pjTrimmed,
          anggaran: String(body.anggaran),
          lokasi_rw_id: rwId,
          lokasi_rt_id: rtId,
          lokasi_teks: body.lokasi_teks?.trim() || "Kelurahan Lebakgede",
          tgl_mulai: body.tgl_mulai?.trim() || null,
          tgl_selesai: body.tgl_selesai?.trim() || null,
          status: "DRAF",
          dibuat_oleh: actor.id,
        })
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal menyimpan rencana baru.");
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "rencana",
        entitas_id: saved.id,
        keterangan: `Menambah ${body.jenis === "PROGRAM_KERJA" ? "Program Kerja" : "Rencana Giat"} "${saved.nama}"`,
      });

      return saved;
    });

    return RencanaService.hydrateRencana(created);
  }

  static async update(
    rencanaId: string,
    body: UpdateRencanaBody,
    actor: UserRow
  ): Promise<RencanaResponse> {
    const namaTrimmed = body.nama.trim();
    const pjTrimmed = body.penanggung_jawab.trim();
    if (!namaTrimmed || !pjTrimmed) {
      throw new ResponseError(
        400,
        "Nama dan penanggung jawab rencana wajib diisi."
      );
    }
    if (body.anggaran < 0) {
      throw new ResponseError(400, "Anggaran tidak boleh bernilai negatif.");
    }

    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rencana.findFirst({
        where: eq(rencana.id, rencanaId),
      });
      if (!existing) {
        throw new ResponseError(404, "Rencana tidak ditemukan.");
      }

      const isOwner =
        existing.dibuat_oleh === actor.id ||
        existing.bidang_role_kode === actor.role_kode;
      if (!isOwner) {
        throw new ResponseError(
          403,
          "Anda hanya dapat mengubah rencana milik seksi/unit Anda sendiri."
        );
      }

      if (existing.status !== "DRAF" && existing.status !== "REVISI") {
        throw new ResponseError(
          422,
          `Rencana berstatus ${existing.status} tidak dapat diubah.`
        );
      }

      const { parentId, rwId, rtId } =
        await RencanaService.validateParentAndLokasi(
          tx,
          existing.jenis as "PROGRAM_KERJA" | "RENCANA_GIAT",
          body.parent_id,
          body.lokasi_rw_id,
          body.lokasi_rt_id
        );

      const [saved] = await tx
        .update(rencana)
        .set({
          parent_id: parentId,
          tahun: Math.floor(body.tahun),
          nama: namaTrimmed,
          penanggung_jawab: pjTrimmed,
          anggaran: String(body.anggaran),
          lokasi_rw_id: rwId,
          lokasi_rt_id: rtId,
          lokasi_teks: body.lokasi_teks?.trim() || "Kelurahan Lebakgede",
          tgl_mulai: body.tgl_mulai?.trim() || null,
          tgl_selesai: body.tgl_selesai?.trim() || null,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(rencana.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal memperbarui rencana.");
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "rencana",
        entitas_id: existing.id,
        keterangan: `Mengubah rencana "${saved.nama}"`,
      });

      return saved;
    });

    return RencanaService.hydrateRencana(updated);
  }

  static async remove(rencanaId: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.rencana.findFirst({
        where: eq(rencana.id, rencanaId),
      });
      if (!existing) {
        throw new ResponseError(404, "Rencana tidak ditemukan.");
      }

      const isOwner =
        existing.dibuat_oleh === actor.id ||
        existing.bidang_role_kode === actor.role_kode;
      if (!isOwner) {
        throw new ResponseError(
          403,
          "Anda hanya dapat menghapus rencana milik seksi/unit Anda sendiri."
        );
      }

      if (existing.status !== "DRAF" && existing.status !== "REVISI") {
        throw new ResponseError(
          422,
          `Rencana berstatus ${existing.status} tidak dapat dihapus.`
        );
      }

      await tx.delete(rencana).where(eq(rencana.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "rencana",
        entitas_id: existing.id,
        keterangan: `Menghapus rencana "${existing.nama}"`,
      });
    });
  }

  static async ajukan(
    rencanaId: string,
    actor: UserRow
  ): Promise<RencanaResponse> {
    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rencana.findFirst({
        where: eq(rencana.id, rencanaId),
      });
      if (!existing) {
        throw new ResponseError(404, "Rencana tidak ditemukan.");
      }

      const isOwner =
        existing.dibuat_oleh === actor.id ||
        existing.bidang_role_kode === actor.role_kode;
      if (!isOwner) {
        throw new ResponseError(
          403,
          "Anda hanya dapat mengajukan rencana milik seksi/unit Anda sendiri."
        );
      }

      if (existing.status !== "DRAF" && existing.status !== "REVISI") {
        throw new ResponseError(
          422,
          `Rencana berstatus ${existing.status} tidak dapat diajukan.`
        );
      }

      const [saved] = await tx
        .update(rencana)
        .set({
          status: "DIAJUKAN",
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(rencana.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal mengajukan rencana.");
      }

      await tx.insert(rencanaRiwayat).values({
        rencana_id: existing.id,
        dari_status: existing.status,
        ke_status: "DIAJUKAN",
        oleh_user_id: actor.id,
        catatan: "Diajukan untuk verifikasi Sekretaris Kelurahan.",
      });

      await tx.insert(notifikasi).values({
        role_kode: "SEKEL",
        judul: "Rencana Menunggu Verifikasi",
        pesan: `${existing.nama} telah diajukan oleh ${actor.nama_lengkap}.`,
        dibaca: false,
        tautan:
          existing.jenis === "PROGRAM_KERJA"
            ? "/sekel/rencana-program-kerja"
            : "/sekel/rencana-giat",
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "rencana",
        entitas_id: existing.id,
        keterangan: `Status rencana "${existing.nama}": ${existing.status} → DIAJUKAN`,
      });

      return saved;
    });

    return RencanaService.hydrateRencana(updated);
  }

  static async sekelVerify(
    rencanaId: string,
    nextStatus: "DIVERIFIKASI" | "REVISI",
    catatan: string | undefined,
    actor: UserRow
  ): Promise<RencanaResponse> {
    const trimmedNote = catatan?.trim() ?? "";
    if (nextStatus === "REVISI" && trimmedNote.length === 0) {
      throw new ResponseError(
        400,
        "Catatan wajib diisi saat mengembalikan rencana untuk revisi."
      );
    }

    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rencana.findFirst({
        where: eq(rencana.id, rencanaId),
      });
      if (!existing) {
        throw new ResponseError(404, "Rencana tidak ditemukan.");
      }

      if (existing.status !== "DIAJUKAN") {
        throw new ResponseError(
          422,
          `Rencana berstatus ${existing.status} tidak dapat diverifikasi oleh Sekretaris Kelurahan.`
        );
      }

      const [saved] = await tx
        .update(rencana)
        .set({
          status: nextStatus,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(rencana.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal memperbarui status rencana.");
      }

      await tx.insert(rencanaRiwayat).values({
        rencana_id: existing.id,
        dari_status: existing.status,
        ke_status: nextStatus,
        oleh_user_id: actor.id,
        catatan: trimmedNote || null,
      });

      await tx.insert(notifikasi).values({
        role_kode: nextStatus === "DIVERIFIKASI" ? "LURAH" : existing.bidang_role_kode,
        judul:
          nextStatus === "DIVERIFIKASI"
            ? "Rencana Menunggu Persetujuan"
            : "Rencana Dikembalikan untuk Revisi",
        pesan:
          nextStatus === "DIVERIFIKASI"
            ? `${existing.nama} telah diverifikasi Sekretaris Kelurahan.`
            : `${existing.nama} dikembalikan oleh Sekretaris Kelurahan: ${trimmedNote}`,
        dibaca: false,
        tautan:
          nextStatus === "DIVERIFIKASI" ? "/lurah/persetujuan-rencana" : null,
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "rencana",
        entitas_id: existing.id,
        keterangan: `Status rencana "${existing.nama}": ${existing.status} → ${nextStatus}`,
      });

      return saved;
    });

    return RencanaService.hydrateRencana(updated);
  }

  static async lurahDecide(
    rencanaId: string,
    nextStatus: "DISETUJUI" | "REVISI" | "DITOLAK",
    catatan: string | undefined,
    actor: UserRow
  ): Promise<RencanaResponse> {
    const trimmedNote = catatan?.trim() ?? "";
    if (
      (nextStatus === "REVISI" || nextStatus === "DITOLAK") &&
      trimmedNote.length === 0
    ) {
      throw new ResponseError(400, "Catatan wajib diisi untuk keputusan ini.");
    }

    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rencana.findFirst({
        where: eq(rencana.id, rencanaId),
      });
      if (!existing) {
        throw new ResponseError(404, "Rencana tidak ditemukan.");
      }

      if (existing.status !== "DIVERIFIKASI") {
        throw new ResponseError(
          422,
          `Rencana berstatus ${existing.status} tidak dapat diputuskan oleh Lurah.`
        );
      }

      const [saved] = await tx
        .update(rencana)
        .set({
          status: nextStatus,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(rencana.id, rencanaId))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal memperbarui status rencana.");
      }

      await tx.insert(rencanaRiwayat).values({
        rencana_id: existing.id,
        dari_status: existing.status,
        ke_status: nextStatus,
        oleh_user_id: actor.id,
        catatan: trimmedNote || null,
      });

      await tx.insert(notifikasi).values({
        role_kode: existing.bidang_role_kode,
        judul: `Rencana ${nextStatus}`,
        pesan: `${existing.nama} berubah status dari ${existing.status} menjadi ${nextStatus}.`,
        dibaca: false,
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "rencana",
        entitas_id: existing.id,
        keterangan: `Status rencana "${existing.nama}": ${existing.status} → ${nextStatus}`,
      });

      return saved;
    });

    return RencanaService.hydrateRencana(updated);
  }
}
