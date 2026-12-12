import { and, count, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "../application/database";
import { ResponseError } from "../error/response-error";
import type { Pageable } from "../models/page-model";
import {
  toRtResponse,
  toRwResponse,
  type BulkCreateRtBody,
  type CreateRtBody,
  type CreateRwBody,
  type RtQuery,
  type RtResponse,
  type RwQuery,
  type RwResponse,
  type UpdateRtBody,
  type UpdateRwBody,
} from "../models/wilayah-model";
import {
  auditLog,
  bukuKejadian,
  keluarga,
  layanan,
  linmas,
  mutasiPenduduk,
  pendudukSementara,
  pengurus,
  potensiNilai,
  proyek,
  rencana,
  rt,
  rw,
  skKepengurusan,
  users,
} from "../schema";

type UserRow = typeof users.$inferSelect;

function normalizeNomor(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    return trimmed.padStart(2, "0");
  }
  return trimmed;
}

function addCount(map: Map<string, number>, key: string | null | undefined, val: number) {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + val);
}

export class WilayahService {
  private static async getRwUsageCounts(): Promise<{
    rtCountMap: Map<string, number>;
    kkCountMap: Map<string, number>;
    usedCountMap: Map<string, number>;
  }> {
    const rtRows = await db.select({ id: rt.id, rw_id: rt.rw_id }).from(rt);
    const rtToRw = new Map(rtRows.map((r) => [r.id, r.rw_id]));
    const rtCountMap = new Map<string, number>();
    const usedCountMap = new Map<string, number>();

    for (const r of rtRows) {
      addCount(rtCountMap, r.rw_id, 1);
      addCount(usedCountMap, r.rw_id, 1);
    }

    const kkRows = await db
      .select({ rt_id: keluarga.rt_id, total: count() })
      .from(keluarga)
      .groupBy(keluarga.rt_id);
    const kkCountMap = new Map<string, number>();
    for (const k of kkRows) {
      addCount(kkCountMap, rtToRw.get(k.rt_id), Number(k.total));
    }

    const skRows = await db
      .select({ rw_id: skKepengurusan.rw_id, total: count() })
      .from(skKepengurusan)
      .groupBy(skKepengurusan.rw_id);
    for (const s of skRows) addCount(usedCountMap, s.rw_id, Number(s.total));

    const pengRows = await db
      .select({ rw_id: pengurus.rw_id, total: count() })
      .from(pengurus)
      .groupBy(pengurus.rw_id);
    for (const p of pengRows) addCount(usedCountMap, p.rw_id, Number(p.total));

    const linmasRows = await db
      .select({ rw_id: linmas.rw_id, total: count() })
      .from(linmas)
      .groupBy(linmas.rw_id);
    for (const l of linmasRows) addCount(usedCountMap, l.rw_id, Number(l.total));

    const renRows = await db
      .select({ rw_id: rencana.lokasi_rw_id, total: count() })
      .from(rencana)
      .groupBy(rencana.lokasi_rw_id);
    for (const r of renRows) addCount(usedCountMap, r.rw_id, Number(r.total));

    return { rtCountMap, kkCountMap, usedCountMap };
  }

  private static async getRtUsageCounts(): Promise<{
    kkCountMap: Map<string, number>;
    usedCountMap: Map<string, number>;
  }> {
    const kkCountMap = new Map<string, number>();
    const usedCountMap = new Map<string, number>();

    const tables = [
      { table: keluarga, col: keluarga.rt_id, isKk: true },
      { table: pendudukSementara, col: pendudukSementara.rt_id, isKk: false },
      { table: mutasiPenduduk, col: mutasiPenduduk.rt_id, isKk: false },
      { table: layanan, col: layanan.rt_id, isKk: false },
      { table: bukuKejadian, col: bukuKejadian.rt_id, isKk: false },
      { table: proyek, col: proyek.rt_id, isKk: false },
      { table: potensiNilai, col: potensiNilai.rt_id, isKk: false },
    ] as const;

    for (const t of tables) {
      const rows = await db
        .select({ rt_id: t.col, total: count() })
        .from(t.table)
        .groupBy(t.col);
      for (const r of rows) {
        const n = Number(r.total);
        if (t.isKk) addCount(kkCountMap, r.rt_id, n);
        addCount(usedCountMap, r.rt_id, n);
      }
    }

    const pengRows = await db
      .select({ rt_id: pengurus.rt_id, total: count() })
      .from(pengurus)
      .groupBy(pengurus.rt_id);
    for (const p of pengRows) addCount(usedCountMap, p.rt_id, Number(p.total));

    const linmasRows = await db
      .select({ rt_id: linmas.rt_id, total: count() })
      .from(linmas)
      .groupBy(linmas.rt_id);
    for (const l of linmasRows) addCount(usedCountMap, l.rt_id, Number(l.total));

    const skRows = await db
      .select({ rt_id: skKepengurusan.rt_id, total: count() })
      .from(skKepengurusan)
      .groupBy(skKepengurusan.rt_id);
    for (const s of skRows) addCount(usedCountMap, s.rt_id, Number(s.total));

    const renRows = await db
      .select({ rt_id: rencana.lokasi_rt_id, total: count() })
      .from(rencana)
      .groupBy(rencana.lokasi_rt_id);
    for (const r of renRows) addCount(usedCountMap, r.rt_id, Number(r.total));

    return { kkCountMap, usedCountMap };
  }

  static async listRw(
    query: RwQuery
  ): Promise<Pageable<RwResponse> | { data: RwResponse[] }> {
    const filters: SQL[] = [];
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      filters.push(
        or(ilike(rw.no, term), ilike(rw.nama, term), ilike(rw.keterangan, term))!
      );
    }
    if (query.aktif === "true") {
      filters.push(eq(rw.aktif, true));
    } else if (query.aktif === "false") {
      filters.push(eq(rw.aktif, false));
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const [rows, counts] = await Promise.all([
      db.select().from(rw).where(whereClause),
      WilayahService.getRwUsageCounts(),
    ]);

    const sorted = rows
      .sort((a, b) => a.no.localeCompare(b.no, undefined, { numeric: true }))
      .map((row) =>
        toRwResponse(row, {
          rt_count: counts.rtCountMap.get(row.id) ?? 0,
          kk_count: counts.kkCountMap.get(row.id) ?? 0,
          used_count: counts.usedCountMap.get(row.id) ?? 0,
        })
      );

    if (query.all === "true") {
      return { data: sorted };
    }

    const page = query.page ?? 1;
    const size = query.size ?? 10;
    const total = sorted.length;
    const start = (page - 1) * size;

    return {
      data: sorted.slice(start, start + size),
      paging: {
        current_page: page,
        size,
        total_page: Math.max(1, Math.ceil(total / size)),
        total,
      },
    };
  }

  static async createRw(
    body: CreateRwBody,
    actor: UserRow
  ): Promise<RwResponse> {
    const normalized = normalizeNomor(body.no);
    if (!/^\d{2,3}$/.test(normalized)) {
      throw new ResponseError(
        400,
        "Nomor RW harus berupa angka (contoh: 01, 02)."
      );
    }

    const created = await db.transaction(async (tx) => {
      const dup = await tx.query.rw.findFirst({
        where: eq(rw.no, normalized),
      });
      if (dup) {
        throw new ResponseError(409, `Nomor RW ${normalized} sudah terdaftar.`);
      }

      const [saved] = await tx
        .insert(rw)
        .values({
          no: normalized,
          nama: `RW ${normalized}`,
          keterangan: body.keterangan?.trim() || null,
          aktif: true,
          urutan: Number(normalized) || null,
        })
        .returning();

      if (!saved) throw new ResponseError(500, "Gagal menyimpan Master RW.");

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "rw",
        entitas_id: saved.id,
        keterangan: `Menambah Master RW: ${saved.nama}`,
      });

      return saved;
    });

    return toRwResponse(created);
  }

  static async updateRw(
    rwId: string,
    body: UpdateRwBody,
    actor: UserRow
  ): Promise<RwResponse> {
    const normalized = normalizeNomor(body.no);
    if (!/^\d{2,3}$/.test(normalized)) {
      throw new ResponseError(
        400,
        "Nomor RW harus berupa angka (contoh: 01, 02)."
      );
    }

    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rw.findFirst({ where: eq(rw.id, rwId) });
      if (!existing) throw new ResponseError(404, "Master RW tidak ditemukan.");

      const dup = await tx.query.rw.findFirst({
        where: eq(rw.no, normalized),
      });
      if (dup && dup.id !== existing.id) {
        throw new ResponseError(409, `Nomor RW ${normalized} sudah terdaftar.`);
      }

      const [saved] = await tx
        .update(rw)
        .set({
          no: normalized,
          nama: `RW ${normalized}`,
          keterangan: body.keterangan?.trim() || null,
          urutan: Number(normalized) || null,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(rw.id, existing.id))
        .returning();

      if (!saved) throw new ResponseError(500, "Gagal mengubah Master RW.");

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "rw",
        entitas_id: saved.id,
        keterangan: `Mengubah Master RW: ${saved.nama}`,
      });

      return saved;
    });

    const counts = await WilayahService.getRwUsageCounts();
    return toRwResponse(updated, {
      rt_count: counts.rtCountMap.get(updated.id) ?? 0,
      kk_count: counts.kkCountMap.get(updated.id) ?? 0,
      used_count: counts.usedCountMap.get(updated.id) ?? 0,
    });
  }

  static async toggleRwStatus(
    rwId: string,
    aktif: boolean,
    actor: UserRow
  ): Promise<RwResponse> {
    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rw.findFirst({ where: eq(rw.id, rwId) });
      if (!existing) throw new ResponseError(404, "Master RW tidak ditemukan.");

      const [saved] = await tx
        .update(rw)
        .set({ aktif, diubah_pada: new Date().toISOString() })
        .where(eq(rw.id, existing.id))
        .returning();

      if (!saved) throw new ResponseError(500, "Gagal memperbarui status RW.");

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: aktif ? "UBAH" : "NONAKTIF",
        entitas: "rw",
        entitas_id: saved.id,
        keterangan: `${aktif ? "Mengaktifkan kembali" : "Menonaktifkan"} Master RW: ${saved.nama}`,
      });

      return saved;
    });

    const counts = await WilayahService.getRwUsageCounts();
    return toRwResponse(updated, {
      rt_count: counts.rtCountMap.get(updated.id) ?? 0,
      kk_count: counts.kkCountMap.get(updated.id) ?? 0,
      used_count: counts.usedCountMap.get(updated.id) ?? 0,
    });
  }

  static async removeRw(rwId: string, actor: UserRow): Promise<void> {
    const counts = await WilayahService.getRwUsageCounts();
    const used = counts.usedCountMap.get(rwId) ?? 0;
    if (used > 0) {
      throw new ResponseError(
        409,
        "Master RW sedang dipakai data lain sehingga tidak dapat dihapus permanen. Gunakan nonaktifkan."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.rw.findFirst({ where: eq(rw.id, rwId) });
      if (!existing) throw new ResponseError(404, "Master RW tidak ditemukan.");

      await tx.delete(rw).where(eq(rw.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "rw",
        entitas_id: existing.id,
        keterangan: `Menghapus Master RW: ${existing.nama}`,
      });
    });
  }

  static async listRt(
    query: RtQuery
  ): Promise<Pageable<RtResponse> | { data: RtResponse[] }> {
    const filters: SQL[] = [];
    if (query.rw_id?.trim()) {
      filters.push(eq(rt.rw_id, query.rw_id.trim()));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      filters.push(or(ilike(rt.no, term), ilike(rt.nama, term))!);
    }
    if (query.aktif === "true") {
      filters.push(eq(rt.aktif, true));
    } else if (query.aktif === "false") {
      filters.push(eq(rt.aktif, false));
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const [rows, counts] = await Promise.all([
      db.select().from(rt).where(whereClause),
      WilayahService.getRtUsageCounts(),
    ]);

    const sorted = rows
      .sort((a, b) => a.no.localeCompare(b.no, undefined, { numeric: true }))
      .map((row) =>
        toRtResponse(row, {
          kk_count: counts.kkCountMap.get(row.id) ?? 0,
          used_count: counts.usedCountMap.get(row.id) ?? 0,
        })
      );

    if (query.all === "true") {
      return { data: sorted };
    }

    const page = query.page ?? 1;
    const size = query.size ?? 10;
    const total = sorted.length;
    const start = (page - 1) * size;

    return {
      data: sorted.slice(start, start + size),
      paging: {
        current_page: page,
        size,
        total_page: Math.max(1, Math.ceil(total / size)),
        total,
      },
    };
  }

  static async createRt(
    body: CreateRtBody,
    actor: UserRow
  ): Promise<RtResponse> {
    const normalized = normalizeNomor(body.no);
    if (!/^\d{2,3}$/.test(normalized)) {
      throw new ResponseError(
        400,
        "Nomor RT harus berupa angka (contoh: 01, 02)."
      );
    }

    const created = await db.transaction(async (tx) => {
      const rwRow = await tx.query.rw.findFirst({
        where: eq(rw.id, body.rw_id),
      });
      if (!rwRow) throw new ResponseError(404, "RW tujuan tidak ditemukan.");

      const dup = await tx.query.rt.findFirst({
        where: and(eq(rt.rw_id, body.rw_id), eq(rt.no, normalized)),
      });
      if (dup) {
        throw new ResponseError(
          409,
          `RT ${normalized} sudah terdaftar pada RW ${rwRow.no}.`
        );
      }

      const [saved] = await tx
        .insert(rt)
        .values({
          rw_id: body.rw_id,
          no: normalized,
          nama: `RT ${normalized}`,
          aktif: true,
          urutan: Number(normalized) || null,
        })
        .returning();

      if (!saved) throw new ResponseError(500, "Gagal menyimpan Master RT.");

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "rt",
        entitas_id: saved.id,
        keterangan: `Menambah Master RT: RW ${rwRow.no} / ${saved.nama}`,
      });

      return saved;
    });

    return toRtResponse(created);
  }

  static async bulkCreateRt(
    body: BulkCreateRtBody,
    actor: UserRow
  ): Promise<{ created: RtResponse[]; skipped: string[] }> {
    const n = Math.floor(body.jumlah);
    if (!Number.isInteger(n) || n < 1 || n > 30) {
      throw new ResponseError(400, "Jumlah RT harus antara 1 sampai 30.");
    }

    const result = await db.transaction(async (tx) => {
      const rwRow = await tx.query.rw.findFirst({
        where: eq(rw.id, body.rw_id),
      });
      if (!rwRow) throw new ResponseError(404, "RW tujuan tidak ditemukan.");

      const existingRts = await tx
        .select({ no: rt.no })
        .from(rt)
        .where(eq(rt.rw_id, body.rw_id));
      const existingSet = new Set(existingRts.map((r) => r.no));

      const created: RtResponse[] = [];
      const skipped: string[] = [];

      for (let i = 1; i <= n; i++) {
        const no = String(i).padStart(2, "0");
        if (existingSet.has(no)) {
          skipped.push(no);
          continue;
        }
        const [saved] = await tx
          .insert(rt)
          .values({
            rw_id: body.rw_id,
            no,
            nama: `RT ${no}`,
            aktif: true,
            urutan: i,
          })
          .returning();

        if (saved) {
          created.push(toRtResponse(saved));
          await tx.insert(auditLog).values({
            user_id: actor.id,
            pengguna: actor.nama_lengkap,
            role_kode: actor.role_kode,
            aksi: "TAMBAH",
            entitas: "rt",
            entitas_id: saved.id,
            keterangan: `Buat massal RW ${rwRow.no} / RT ${no}`,
          });
        }
      }

      return { created, skipped };
    });

    return result;
  }

  static async updateRt(
    rtId: string,
    body: UpdateRtBody,
    actor: UserRow
  ): Promise<RtResponse> {
    const normalized = normalizeNomor(body.no);
    if (!/^\d{2,3}$/.test(normalized)) {
      throw new ResponseError(
        400,
        "Nomor RT harus berupa angka (contoh: 01, 02)."
      );
    }

    const counts = await WilayahService.getRtUsageCounts();
    const used = counts.usedCountMap.get(rtId) ?? 0;

    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rt.findFirst({ where: eq(rt.id, rtId) });
      if (!existing) throw new ResponseError(404, "Master RT tidak ditemukan.");

      if (existing.rw_id !== body.rw_id && used > 0) {
        throw new ResponseError(
          409,
          "RT yang sudah dipakai data keluarga/lainnya tidak boleh dipindah ke RW lain."
        );
      }

      const rwRow = await tx.query.rw.findFirst({
        where: eq(rw.id, body.rw_id),
      });
      if (!rwRow) throw new ResponseError(404, "RW tujuan tidak ditemukan.");

      const dup = await tx.query.rt.findFirst({
        where: and(eq(rt.rw_id, body.rw_id), eq(rt.no, normalized)),
      });
      if (dup && dup.id !== existing.id) {
        throw new ResponseError(
          409,
          `RT ${normalized} sudah terdaftar pada RW ${rwRow.no}.`
        );
      }

      const [saved] = await tx
        .update(rt)
        .set({
          rw_id: body.rw_id,
          no: normalized,
          nama: `RT ${normalized}`,
          urutan: Number(normalized) || null,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(rt.id, existing.id))
        .returning();

      if (!saved) throw new ResponseError(500, "Gagal mengubah Master RT.");

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "rt",
        entitas_id: saved.id,
        keterangan: `Mengubah Master RT: RW ${rwRow.no} / ${saved.nama}`,
      });

      return saved;
    });

    return toRtResponse(updated, {
      kk_count: counts.kkCountMap.get(updated.id) ?? 0,
      used_count: used,
    });
  }

  static async toggleRtStatus(
    rtId: string,
    aktif: boolean,
    actor: UserRow
  ): Promise<RtResponse> {
    const updated = await db.transaction(async (tx) => {
      const existing = await tx.query.rt.findFirst({ where: eq(rt.id, rtId) });
      if (!existing) throw new ResponseError(404, "Master RT tidak ditemukan.");

      const [saved] = await tx
        .update(rt)
        .set({ aktif, diubah_pada: new Date().toISOString() })
        .where(eq(rt.id, existing.id))
        .returning();

      if (!saved) throw new ResponseError(500, "Gagal memperbarui status RT.");

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: aktif ? "UBAH" : "NONAKTIF",
        entitas: "rt",
        entitas_id: saved.id,
        keterangan: `${aktif ? "Mengaktifkan kembali" : "Menonaktifkan"} Master RT: ${saved.nama}`,
      });

      return saved;
    });

    const counts = await WilayahService.getRtUsageCounts();
    return toRtResponse(updated, {
      kk_count: counts.kkCountMap.get(updated.id) ?? 0,
      used_count: counts.usedCountMap.get(updated.id) ?? 0,
    });
  }

  static async removeRt(rtId: string, actor: UserRow): Promise<void> {
    const counts = await WilayahService.getRtUsageCounts();
    const used = counts.usedCountMap.get(rtId) ?? 0;
    if (used > 0) {
      throw new ResponseError(
        409,
        "Master RT sedang dipakai data keluarga/lainnya sehingga tidak dapat dihapus permanen. Gunakan nonaktifkan."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.rt.findFirst({ where: eq(rt.id, rtId) });
      if (!existing) throw new ResponseError(404, "Master RT tidak ditemukan.");

      await tx.delete(rt).where(eq(rt.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "rt",
        entitas_id: existing.id,
        keterangan: `Menghapus Master RT: ${existing.nama}`,
      });
    });
  }
}
