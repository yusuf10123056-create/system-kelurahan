import { and, count, desc, eq, isNotNull, isNull, ne } from "drizzle-orm";
import { db } from "../application/database";
import type { RoleCode } from "../application/permissions";
import { ResponseError } from "../error/response-error";
import type {
  LinmasQuery,
  LinmasResponse,
  PengurusQuery,
  PengurusResponse,
  SkKepengurusanResponse,
  UpsertLinmasBody,
  UpsertPengurusBody,
  UpsertSkBody,
} from "../models/pengurus-model";
import {
  auditLog,
  linmas,
  pengurus,
  refAgama,
  refJabatanPengurus,
  refPekerjaan,
  refPendidikan,
  refSeksiKepengurusan,
  refStatusKawin,
  rt,
  rw,
  skKepengurusan,
  users,
} from "../schema";

type UserRow = typeof users.$inferSelect;

function maskNikIfNeeded(nik: string, roleKode: RoleCode | string): string {
  if (roleKode === "KASI_PEM") return nik;
  if (!nik || nik.length < 6) return "****************";
  return `${nik.slice(0, 6)}${"*".repeat(Math.max(0, nik.length - 6))}`;
}

export class PengurusService {
  static async listSk(): Promise<SkKepengurusanResponse[]> {
    const [skRows, rwRows, pengCounts] = await Promise.all([
      db.select().from(skKepengurusan).orderBy(desc(skKepengurusan.tanggal)),
      db.select().from(rw),
      db
        .select({ sk_id: pengurus.sk_id, total: count() })
        .from(pengurus)
        .groupBy(pengurus.sk_id),
    ]);

    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const countMap = new Map<string, number>();
    for (const c of pengCounts) {
      if (c.sk_id) countMap.set(c.sk_id, Number(c.total));
    }

    return skRows.map((s) => ({
      id: s.id,
      rw_id: s.rw_id,
      rw_no: rwMap.get(s.rw_id)?.no ?? "-",
      rt_id: s.rt_id,
      penerbit: s.penerbit,
      nomor: s.nomor,
      tanggal: s.tanggal,
      masa_bakti_mulai: s.masa_bakti_mulai,
      masa_bakti_akhir: s.masa_bakti_akhir,
      file_url: s.file_url,
      pengurus_count: countMap.get(s.id) ?? 0,
      dibuat_pada: s.dibuat_pada,
      diubah_pada: s.diubah_pada,
    }));
  }

  static async createSk(
    body: UpsertSkBody,
    actor: UserRow
  ): Promise<SkKepengurusanResponse> {
    if (body.masa_bakti_akhir < body.masa_bakti_mulai) {
      throw new ResponseError(
        400,
        "Tanggal berakhir masa bakti tidak boleh lebih awal dari mulai."
      );
    }

    const createdId = await db.transaction(async (tx) => {
      const dup = await tx.query.skKepengurusan.findFirst({
        where: and(
          eq(skKepengurusan.penerbit, body.penerbit.trim()),
          eq(skKepengurusan.nomor, body.nomor.trim())
        ),
      });
      if (dup) {
        throw new ResponseError(
          409,
          `SK nomor ${body.nomor.trim()} dari ${body.penerbit.trim()} sudah terdaftar.`
        );
      }

      const [saved] = await tx
        .insert(skKepengurusan)
        .values({
          rw_id: body.rw_id,
          rt_id: null,
          penerbit: body.penerbit.trim(),
          nomor: body.nomor.trim(),
          tanggal: body.tanggal,
          masa_bakti_mulai: body.masa_bakti_mulai,
          masa_bakti_akhir: body.masa_bakti_akhir,
          file_url: body.file_url?.trim() || null,
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "sk_kepengurusan",
        entitas_id: saved!.id,
        keterangan: `Menambah SK RW ${saved!.nomor}`,
      });

      return saved!.id;
    });

    const list = await PengurusService.listSk();
    return list.find((s) => s.id === createdId)!;
  }

  static async updateSk(
    id: string,
    body: UpsertSkBody,
    actor: UserRow
  ): Promise<SkKepengurusanResponse> {
    if (body.masa_bakti_akhir < body.masa_bakti_mulai) {
      throw new ResponseError(
        400,
        "Tanggal berakhir masa bakti tidak boleh lebih awal dari mulai."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.skKepengurusan.findFirst({
        where: eq(skKepengurusan.id, id),
      });
      if (!existing) throw new ResponseError(404, "SK Kepengurusan tidak ditemukan.");

      const dup = await tx.query.skKepengurusan.findFirst({
        where: and(
          eq(skKepengurusan.penerbit, body.penerbit.trim()),
          eq(skKepengurusan.nomor, body.nomor.trim()),
          ne(skKepengurusan.id, id)
        ),
      });
      if (dup) {
        throw new ResponseError(
          409,
          `SK nomor ${body.nomor.trim()} sudah terdaftar.`
        );
      }

      await tx
        .update(skKepengurusan)
        .set({
          rw_id: body.rw_id,
          penerbit: body.penerbit.trim(),
          nomor: body.nomor.trim(),
          tanggal: body.tanggal,
          masa_bakti_mulai: body.masa_bakti_mulai,
          masa_bakti_akhir: body.masa_bakti_akhir,
          file_url: body.file_url?.trim() || null,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(skKepengurusan.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "sk_kepengurusan",
        entitas_id: id,
        keterangan: `Mengubah SK RW ${body.nomor.trim()}`,
      });
    });

    const list = await PengurusService.listSk();
    return list.find((s) => s.id === id)!;
  }

  static async removeSk(id: string, actor: UserRow): Promise<void> {
    const linked = await db
      .select({ id: pengurus.id })
      .from(pengurus)
      .where(eq(pengurus.sk_id, id))
      .limit(1);
    if (linked.length > 0) {
      throw new ResponseError(
        409,
        "SK masih terhubung ke data pengurus RW dan tidak dapat dihapus."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.skKepengurusan.findFirst({
        where: eq(skKepengurusan.id, id),
      });
      if (!existing) throw new ResponseError(404, "SK tidak ditemukan.");
      await tx.delete(skKepengurusan).where(eq(skKepengurusan.id, id));
      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "sk_kepengurusan",
        entitas_id: id,
        keterangan: `Menghapus SK RW ${existing.nomor}`,
      });
    });
  }

  static async listPengurus(query: PengurusQuery): Promise<PengurusResponse[]> {
    const [rows, rwRows, rtRows, jabRows, seksiRows, skRows] =
      await Promise.all([
        db.select().from(pengurus).orderBy(desc(pengurus.dibuat_pada)),
        db.select().from(rw),
        db.select().from(rt),
        db.select().from(refJabatanPengurus),
        db.select().from(refSeksiKepengurusan),
        db.select().from(skKepengurusan),
      ]);

    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const jabMap = new Map(jabRows.map((j) => [j.id, j]));
    const seksiMap = new Map(seksiRows.map((s) => [s.id, s]));
    const skMap = new Map(skRows.map((s) => [s.id, s]));

    const qLower = query.q?.trim().toLowerCase() ?? "";

    return rows
      .map((p) => {
        const rwObj = rwMap.get(p.rw_id);
        const rtObj = p.rt_id ? rtMap.get(p.rt_id) : undefined;
        const jabObj = jabMap.get(p.jabatan_id);
        const seksiObj = p.seksi_id ? seksiMap.get(p.seksi_id) : undefined;
        const skObj = p.sk_id ? skMap.get(p.sk_id) : undefined;

        return {
          id: p.id,
          rw_id: p.rw_id,
          rw_no: rwObj?.no ?? "-",
          rt_id: p.rt_id,
          rt_no: rtObj?.no ?? null,
          nama: p.nama,
          jabatan_id: p.jabatan_id,
          jabatan_nama: jabObj?.nama ?? "-",
          seksi_id: p.seksi_id,
          seksi_nama: seksiObj?.nama ?? null,
          jenis_kelamin: p.jenis_kelamin as "L" | "P",
          kontak: p.kontak,
          alamat: p.alamat,
          sk_id: p.sk_id,
          sk_nomor: skObj?.nomor ?? null,
          sk_tanggal: skObj?.tanggal ?? null,
          sk_masa_bakti_mulai: skObj?.masa_bakti_mulai ?? null,
          sk_masa_bakti_akhir: skObj?.masa_bakti_akhir ?? null,
          aktif: p.aktif,
          dibuat_pada: p.dibuat_pada,
          diubah_pada: p.diubah_pada,
        };
      })
      .filter((item) => {
        if (query.tingkat === "RW" && item.rt_id !== null) return false;
        if (query.tingkat === "RT" && item.rt_id === null) return false;
        if (query.rw_id?.trim() && item.rw_id !== query.rw_id.trim()) {
          return false;
        }
        if (query.rt_id?.trim() && item.rt_id !== query.rt_id.trim()) {
          return false;
        }
        if (qLower) {
          const hay = `${item.nama} ${item.jabatan_nama} ${item.seksi_nama ?? ""} ${item.sk_nomor ?? ""} ${item.kontak} ${item.alamat}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
  }

  private static async validatePengurusConstraints(
    tx: Pick<typeof db, "query" | "select">,
    body: UpsertPengurusBody,
    excludeId?: string
  ) {
    const rtId = body.rt_id?.trim() || null;
    const skId = body.sk_id?.trim() || null;
    const seksiId = body.seksi_id?.trim() || null;
    const isAktif = body.aktif ?? true;

    if (rtId) {
      const rtRow = await tx.query.rt.findFirst({
        where: and(eq(rt.id, rtId), eq(rt.rw_id, body.rw_id)),
      });
      if (!rtRow) {
        throw new ResponseError(400, "RT tidak sesuai dengan RW yang dipilih.");
      }
    } else {
      if (!skId) {
        throw new ResponseError(
          400,
          "Pengurus RW wajib ditautkan ke SK Kepengurusan RW."
        );
      }
      const skRow = await tx.query.skKepengurusan.findFirst({
        where: and(
          eq(skKepengurusan.id, skId),
          eq(skKepengurusan.rw_id, body.rw_id)
        ),
      });
      if (!skRow) {
        throw new ResponseError(
          400,
          "SK Kepengurusan RW tidak ditemukan pada RW terpilih."
        );
      }
    }

    const jabRow = await tx.query.refJabatanPengurus.findFirst({
      where: eq(refJabatanPengurus.id, body.jabatan_id),
    });
    if (!jabRow) throw new ResponseError(404, "Jabatan pengurus tidak ditemukan.");

    if (isAktif) {
      const jabLower = jabRow.nama.trim().toLowerCase();
      const scopeConds = [
        eq(pengurus.rw_id, body.rw_id),
        rtId ? eq(pengurus.rt_id, rtId) : isNull(pengurus.rt_id),
        eq(pengurus.aktif, true),
        eq(pengurus.jabatan_id, jabRow.id),
      ];
      if (excludeId) scopeConds.push(ne(pengurus.id, excludeId));

      if (jabLower === "ketua") {
        const dupKetua = await tx
          .select({ id: pengurus.id, nama: pengurus.nama })
          .from(pengurus)
          .where(and(...scopeConds))
          .limit(1);
        if (dupKetua.length > 0) {
          throw new ResponseError(
            409,
            `${rtId ? "RT" : "RW"} ini sudah memiliki Ketua aktif (${dupKetua[0]!.nama}).`
          );
        }
      } else if (jabLower === "ketua seksi" && seksiId) {
        const dupKS = await tx
          .select({ id: pengurus.id, nama: pengurus.nama })
          .from(pengurus)
          .where(and(...scopeConds, eq(pengurus.seksi_id, seksiId)))
          .limit(1);
        if (dupKS.length > 0) {
          throw new ResponseError(
            409,
            `Seksi ini sudah memiliki Ketua Seksi aktif (${dupKS[0]!.nama}).`
          );
        }
      }
    }

    return { rtId, skId: rtId ? null : skId, seksiId, isAktif };
  }

  static async createPengurus(
    body: UpsertPengurusBody,
    actor: UserRow
  ): Promise<PengurusResponse> {
    const createdId = await db.transaction(async (tx) => {
      const { rtId, skId, seksiId, isAktif } =
        await PengurusService.validatePengurusConstraints(tx, body);

      const [saved] = await tx
        .insert(pengurus)
        .values({
          rw_id: body.rw_id,
          rt_id: rtId,
          nama: body.nama.trim(),
          jabatan_id: body.jabatan_id,
          seksi_id: seksiId,
          jenis_kelamin: body.jenis_kelamin,
          kontak: body.kontak.trim() || "-",
          alamat: body.alamat.trim(),
          sk_id: skId,
          aktif: isAktif,
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "pengurus",
        entitas_id: saved!.id,
        keterangan: `Menambah pengurus ${rtId ? "RT" : "RW"} "${saved!.nama}"`,
      });

      return saved!.id;
    });

    const list = await PengurusService.listPengurus({});
    return list.find((p) => p.id === createdId)!;
  }

  static async updatePengurus(
    id: string,
    body: UpsertPengurusBody,
    actor: UserRow
  ): Promise<PengurusResponse> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.pengurus.findFirst({
        where: eq(pengurus.id, id),
      });
      if (!existing) throw new ResponseError(404, "Data pengurus tidak ditemukan.");

      const { rtId, skId, seksiId, isAktif } =
        await PengurusService.validatePengurusConstraints(tx, body, id);

      await tx
        .update(pengurus)
        .set({
          rw_id: body.rw_id,
          rt_id: rtId,
          nama: body.nama.trim(),
          jabatan_id: body.jabatan_id,
          seksi_id: seksiId,
          jenis_kelamin: body.jenis_kelamin,
          kontak: body.kontak.trim() || "-",
          alamat: body.alamat.trim(),
          sk_id: skId,
          aktif: isAktif,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(pengurus.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "pengurus",
        entitas_id: id,
        keterangan: `Mengubah data pengurus "${body.nama.trim()}"`,
      });
    });

    const list = await PengurusService.listPengurus({});
    return list.find((p) => p.id === id)!;
  }

  static async removePengurus(id: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.pengurus.findFirst({
        where: eq(pengurus.id, id),
      });
      if (!existing) throw new ResponseError(404, "Data pengurus tidak ditemukan.");
      await tx.delete(pengurus).where(eq(pengurus.id, id));
      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "pengurus",
        entitas_id: id,
        keterangan: `Menghapus pengurus "${existing.nama}"`,
      });
    });
  }

  static async listLinmas(
    query: LinmasQuery,
    actorRole: RoleCode | string
  ): Promise<LinmasResponse[]> {
    const [rows, rwRows, rtRows, kawinRows, agamaRows, pendRows, pekRows] =
      await Promise.all([
        db.select().from(linmas).orderBy(desc(linmas.dibuat_pada)),
        db.select().from(rw),
        db.select().from(rt),
        db.select().from(refStatusKawin),
        db.select().from(refAgama),
        db.select().from(refPendidikan),
        db.select().from(refPekerjaan),
      ]);

    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const kawinMap = new Map(kawinRows.map((s) => [s.id, s.nama]));
    const agamaMap = new Map(agamaRows.map((a) => [a.id, a.nama]));
    const pendMap = new Map(pendRows.map((p) => [p.id, p.nama]));
    const pekMap = new Map(pekRows.map((p) => [p.id, p.nama]));

    const qLower = query.q?.trim().toLowerCase() ?? "";

    return rows
      .map((l) => {
        const rwObj = rwMap.get(l.rw_id);
        const rtObj = l.rt_id ? rtMap.get(l.rt_id) : undefined;
        return {
          id: l.id,
          rw_id: l.rw_id,
          rw_no: rwObj?.no ?? "-",
          rt_id: l.rt_id,
          rt_no: rtObj?.no ?? null,
          penduduk_id: l.penduduk_id,
          nik: l.nik ? maskNikIfNeeded(l.nik, actorRole) : null,
          nama: l.nama,
          jenis_kelamin: l.jenis_kelamin as "L" | "P",
          tempat_lahir: l.tempat_lahir,
          tgl_lahir: l.tgl_lahir,
          status_kawin_id: l.status_kawin_id,
          status_kawin_nama: kawinMap.get(l.status_kawin_id) ?? "-",
          agama_id: l.agama_id,
          agama_nama: agamaMap.get(l.agama_id) ?? "-",
          pendidikan_id: l.pendidikan_id,
          pendidikan_nama: pendMap.get(l.pendidikan_id) ?? "-",
          pekerjaan_id: l.pekerjaan_id,
          pekerjaan_nama: pekMap.get(l.pekerjaan_id) ?? "-",
          alamat: l.alamat,
          jabatan: l.jabatan,
          masa_bakti_akhir: l.masa_bakti_akhir,
          foto_url: l.foto_url,
          kontak: l.kontak,
          aktif: l.aktif,
          dibuat_pada: l.dibuat_pada,
          diubah_pada: l.diubah_pada,
          _rawNik: l.nik ?? "",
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
          const hay = `${item.nama} ${item._rawNik} ${item.jabatan} ${item.alamat}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .map(({ _rawNik: _, ...rest }) => rest);
  }

  static async createLinmas(
    body: UpsertLinmasBody,
    actor: UserRow
  ): Promise<LinmasResponse> {
    const cleanNik = body.nik?.trim() || null;
    if (cleanNik && !/^\d{16}$/.test(cleanNik)) {
      throw new ResponseError(
        400,
        "NIK anggota Linmas (jika diisi) harus tepat 16 digit angka."
      );
    }

    const createdId = await db.transaction(async (tx) => {
      const rtId = body.rt_id?.trim() || null;
      if (rtId) {
        const rtRow = await tx.query.rt.findFirst({
          where: and(eq(rt.id, rtId), eq(rt.rw_id, body.rw_id)),
        });
        if (!rtRow) {
          throw new ResponseError(400, "RT tidak sesuai dengan RW yang dipilih.");
        }
      }

      const [saved] = await tx
        .insert(linmas)
        .values({
          rw_id: body.rw_id,
          rt_id: rtId,
          penduduk_id: body.penduduk_id?.trim() || null,
          nik: cleanNik,
          nama: body.nama.trim(),
          jenis_kelamin: body.jenis_kelamin,
          tempat_lahir: body.tempat_lahir.trim(),
          tgl_lahir: body.tgl_lahir,
          status_kawin_id: body.status_kawin_id,
          agama_id: body.agama_id,
          pendidikan_id: body.pendidikan_id,
          pekerjaan_id: body.pekerjaan_id,
          alamat: body.alamat.trim(),
          jabatan: body.jabatan.trim(),
          masa_bakti_akhir: body.masa_bakti_akhir,
          foto_url: body.foto_url?.trim() || null,
          kontak: body.kontak?.trim() || null,
          aktif: body.aktif ?? true,
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "linmas",
        entitas_id: saved!.id,
        keterangan: `Menambah anggota Linmas "${saved!.nama}" (${saved!.jabatan})`,
      });

      return saved!.id;
    });

    const list = await PengurusService.listLinmas({}, actor.role_kode);
    return list.find((l) => l.id === createdId)!;
  }

  static async updateLinmas(
    id: string,
    body: UpsertLinmasBody,
    actor: UserRow
  ): Promise<LinmasResponse> {
    const cleanNik = body.nik?.trim() || null;
    if (cleanNik && !/^\d{16}$/.test(cleanNik)) {
      throw new ResponseError(
        400,
        "NIK anggota Linmas (jika diisi) harus tepat 16 digit angka."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.linmas.findFirst({
        where: eq(linmas.id, id),
      });
      if (!existing) {
        throw new ResponseError(404, "Anggota Linmas tidak ditemukan.");
      }

      const rtId = body.rt_id?.trim() || null;
      if (rtId) {
        const rtRow = await tx.query.rt.findFirst({
          where: and(eq(rt.id, rtId), eq(rt.rw_id, body.rw_id)),
        });
        if (!rtRow) {
          throw new ResponseError(400, "RT tidak sesuai dengan RW yang dipilih.");
        }
      }

      await tx
        .update(linmas)
        .set({
          rw_id: body.rw_id,
          rt_id: rtId,
          penduduk_id: body.penduduk_id?.trim() || null,
          nik: cleanNik,
          nama: body.nama.trim(),
          jenis_kelamin: body.jenis_kelamin,
          tempat_lahir: body.tempat_lahir.trim(),
          tgl_lahir: body.tgl_lahir,
          status_kawin_id: body.status_kawin_id,
          agama_id: body.agama_id,
          pendidikan_id: body.pendidikan_id,
          pekerjaan_id: body.pekerjaan_id,
          alamat: body.alamat.trim(),
          jabatan: body.jabatan.trim(),
          masa_bakti_akhir: body.masa_bakti_akhir,
          foto_url: body.foto_url?.trim() || null,
          kontak: body.kontak?.trim() || null,
          aktif: body.aktif ?? existing.aktif,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(linmas.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "linmas",
        entitas_id: id,
        keterangan: `Mengubah anggota Linmas "${body.nama.trim()}"`,
      });
    });

    const list = await PengurusService.listLinmas({}, actor.role_kode);
    return list.find((l) => l.id === id)!;
  }

  static async removeLinmas(id: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.linmas.findFirst({
        where: eq(linmas.id, id),
      });
      if (!existing) {
        throw new ResponseError(404, "Anggota Linmas tidak ditemukan.");
      }
      await tx.delete(linmas).where(eq(linmas.id, id));
      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "linmas",
        entitas_id: id,
        keterangan: `Menghapus anggota Linmas "${existing.nama}"`,
      });
    });
  }
}
