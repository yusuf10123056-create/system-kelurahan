import { and, count, eq, ne, sql } from "drizzle-orm";
import { db } from "../application/database";
import { ResponseError } from "../error/response-error";
import {
  MASTER_SLUGS,
  type MasterItemResponse,
  type MasterListQuery,
  type MasterReadinessMap,
  type MasterSlug,
  type UpsertMasterBody,
} from "../models/master-model";
import {
  auditLog,
  bukuKejadian,
  layanan,
  linmas,
  penduduk,
  pendudukSementara,
  pengurus,
  refAgama,
  refDisabilitas,
  refEtnis,
  refGolDarah,
  refHubunganKeluarga,
  refJabatanPengurus,
  refJenisKejadian,
  refJenisLayanan,
  refJenisUsahaEkonomi,
  refMataPencaharian,
  refPekerjaan,
  refPendidikan,
  refSeksiKepengurusan,
  refStatusKawin,
  rt,
  rw,
  users,
} from "../schema";
import {
  STANDARD_AGAMA,
  STANDARD_DISABILITAS,
  STANDARD_ETNIS,
  STANDARD_GOL_DARAH,
  STANDARD_HUBUNGAN_KELUARGA,
  STANDARD_JABATAN_PENGURUS,
  STANDARD_JENIS_KEJADIAN,
  STANDARD_JENIS_LAYANAN,
  STANDARD_JENIS_USAHA_EKONOMI,
  STANDARD_MATA_PENCAHARIAN,
  STANDARD_PENDIDIKAN,
  STANDARD_SEKSI_KEPENGURUSAN,
  STANDARD_STATUS_KAWIN,
} from "../seeder/data/standar-master";

type UserRow = typeof users.$inferSelect;

function assertSlug(slug: string): MasterSlug {
  if ((MASTER_SLUGS as readonly string[]).includes(slug)) {
    return slug as MasterSlug;
  }
  throw new ResponseError(404, `Master "${slug}" tidak ditemukan.`);
}

function addCount(map: Map<string, number>, key: string | null | undefined, val: number) {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + val);
}

async function countByCols(
  pairs: Array<{ table: any; col: any }>
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  for (const { table, col } of pairs) {
    const rows = await db
      .select({ id: col, total: count() })
      .from(table)
      .groupBy(col);
    for (const r of rows) {
      addCount(map, r.id as string | null, Number(r.total));
    }
  }
  return map;
}

const SIMPLE_TABLES = {
  agama: { table: refAgama, entitas: "ref_agama" },
  "golongan-darah": { table: refGolDarah, entitas: "ref_gol_darah" },
  etnis: { table: refEtnis, entitas: "ref_etnis" },
  "status-perkawinan": { table: refStatusKawin, entitas: "ref_status_kawin" },
  "jenis-kejadian": { table: refJenisKejadian, entitas: "ref_jenis_kejadian" },
  "jenis-usaha-ekonomi": {
    table: refJenisUsahaEkonomi,
    entitas: "ref_jenis_usaha_ekonomi",
  },
} as const;

export class MasterService {
  private static async getUsedMap(slug: MasterSlug): Promise<Map<string, number>> {
    switch (slug) {
      case "agama":
        return countByCols([
          { table: penduduk, col: penduduk.agama_id },
          { table: pendudukSementara, col: pendudukSementara.agama_id },
          { table: linmas, col: linmas.agama_id },
        ]);
      case "mata-pencaharian":
        return countByCols([
          { table: refPekerjaan, col: refPekerjaan.mata_pencaharian_id },
        ]);
      case "pekerjaan":
        return countByCols([
          { table: penduduk, col: penduduk.pekerjaan_id },
          { table: pendudukSementara, col: pendudukSementara.pekerjaan_id },
          { table: linmas, col: linmas.pekerjaan_id },
        ]);
      case "pendidikan":
        return countByCols([
          { table: penduduk, col: penduduk.pendidikan_id },
          { table: pendudukSementara, col: pendudukSementara.pendidikan_id },
          { table: linmas, col: linmas.pendidikan_id },
        ]);
      case "hubungan-keluarga":
        return countByCols([{ table: penduduk, col: penduduk.hubungan_id }]);
      case "status-perkawinan":
        return countByCols([
          { table: penduduk, col: penduduk.status_kawin_id },
          { table: pendudukSementara, col: pendudukSementara.status_kawin_id },
          { table: linmas, col: linmas.status_kawin_id },
        ]);
      case "golongan-darah":
        return countByCols([{ table: penduduk, col: penduduk.gol_darah_id }]);
      case "etnis":
        return countByCols([{ table: penduduk, col: penduduk.etnis_id }]);
      case "disabilitas":
        return countByCols([{ table: penduduk, col: penduduk.disabilitas_id }]);
      case "jenis-layanan":
        return countByCols([{ table: layanan, col: layanan.jenis_layanan_id }]);
      case "jenis-kejadian":
        return countByCols([
          { table: bukuKejadian, col: bukuKejadian.jenis_kejadian_id },
        ]);
      case "jabatan-pengurus":
        return countByCols([{ table: pengurus, col: pengurus.jabatan_id }]);
      case "seksi-kepengurusan":
        return countByCols([{ table: pengurus, col: pengurus.seksi_id }]);
      case "jenis-usaha-ekonomi":
        return new Map();
    }
  }

  static async getReadiness(): Promise<MasterReadinessMap> {
    const [
      rwRows,
      rtRows,
      agamaRows,
      mpRows,
      pekRows,
      pendRows,
      hubRows,
      kawinRows,
      goldarRows,
      etnisRows,
      disRows,
      layRows,
      kejRows,
      jabRows,
      seksiRows,
    ] = await Promise.all([
      db.select({ id: rw.id, aktif: rw.aktif }).from(rw),
      db.select({ id: rt.id, aktif: rt.aktif }).from(rt),
      db.select({ id: refAgama.id, aktif: refAgama.aktif }).from(refAgama),
      db
        .select({ id: refMataPencaharian.id, aktif: refMataPencaharian.aktif })
        .from(refMataPencaharian),
      db
        .select({
          id: refPekerjaan.id,
          aktif: refPekerjaan.aktif,
          mpId: refPekerjaan.mata_pencaharian_id,
        })
        .from(refPekerjaan),
      db
        .select({ id: refPendidikan.id, aktif: refPendidikan.aktif })
        .from(refPendidikan),
      db
        .select({ id: refHubunganKeluarga.id, aktif: refHubunganKeluarga.aktif })
        .from(refHubunganKeluarga),
      db
        .select({ id: refStatusKawin.id, aktif: refStatusKawin.aktif })
        .from(refStatusKawin),
      db
        .select({ id: refGolDarah.id, aktif: refGolDarah.aktif })
        .from(refGolDarah),
      db.select({ id: refEtnis.id, aktif: refEtnis.aktif }).from(refEtnis),
      db
        .select({ id: refDisabilitas.id, aktif: refDisabilitas.aktif })
        .from(refDisabilitas),
      db
        .select({ id: refJenisLayanan.id, aktif: refJenisLayanan.aktif })
        .from(refJenisLayanan),
      db
        .select({ id: refJenisKejadian.id, aktif: refJenisKejadian.aktif })
        .from(refJenisKejadian),
      db
        .select({ id: refJabatanPengurus.id, aktif: refJabatanPengurus.aktif })
        .from(refJabatanPengurus),
      db
        .select({
          id: refSeksiKepengurusan.id,
          aktif: refSeksiKepengurusan.aktif,
        })
        .from(refSeksiKepengurusan),
    ]);

    const activeMpIds = new Set(mpRows.filter((m) => m.aktif).map((m) => m.id));

    return {
      rw: rwRows.some((i) => i.aktif),
      rt: rtRows.some((i) => i.aktif),
      agama: agamaRows.some((i) => i.aktif),
      mata_pencaharian: activeMpIds.size > 0,
      pekerjaan: pekRows.some((p) => p.aktif && activeMpIds.has(p.mpId)),
      pendidikan: pendRows.some((i) => i.aktif),
      hubungan_keluarga: hubRows.some((i) => i.aktif),
      status_kawin: kawinRows.some((i) => i.aktif),
      gol_darah: goldarRows.some((i) => i.aktif),
      etnis: etnisRows.some((i) => i.aktif),
      disabilitas: disRows.some((i) => i.aktif),
      jenis_layanan: layRows.some((i) => i.aktif),
      jenis_kejadian: kejRows.some((i) => i.aktif),
      jabatan_pengurus: jabRows.some((i) => i.aktif),
      seksi_kepengurusan: seksiRows.some((i) => i.aktif),
    };
  }

  static async list(
    slugRaw: string,
    query?: MasterListQuery
  ): Promise<MasterItemResponse[]> {
    const slug = assertSlug(slugRaw);
    const usedMap = await MasterService.getUsedMap(slug);

    let items: MasterItemResponse[] = [];

    if (slug in SIMPLE_TABLES) {
      const cfg = SIMPLE_TABLES[slug as keyof typeof SIMPLE_TABLES];
      const rows = await db.select().from(cfg.table);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "mata-pencaharian") {
      const rows = await db.select().from(refMataPencaharian);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "pekerjaan") {
      const [rows, mpRows] = await Promise.all([
        db.select().from(refPekerjaan),
        db.select().from(refMataPencaharian),
      ]);
      const mpMap = new Map(mpRows.map((m) => [m.id, m.nama]));
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        mata_pencaharian_id: r.mata_pencaharian_id,
        mata_pencaharian_nama: mpMap.get(r.mata_pencaharian_id) ?? null,
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "pendidikan") {
      const rows = await db.select().from(refPendidikan);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        jenjang: r.jenjang as MasterItemResponse["jenjang"],
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "hubungan-keluarga") {
      const rows = await db.select().from(refHubunganKeluarga);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        is_kepala: r.is_kepala,
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "disabilitas") {
      const rows = await db.select().from(refDisabilitas);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        kelompok: r.kelompok as MasterItemResponse["kelompok"],
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "jenis-layanan") {
      const rows = await db.select().from(refJenisLayanan);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        kategori: r.kategori as MasterItemResponse["kategori"],
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "jabatan-pengurus") {
      const rows = await db.select().from(refJabatanPengurus);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        tingkat: r.tingkat as MasterItemResponse["tingkat"],
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    } else if (slug === "seksi-kepengurusan") {
      const rows = await db.select().from(refSeksiKepengurusan);
      items = rows.map((r) => ({
        id: r.id,
        nama: r.nama,
        aktif: r.aktif,
        urutan: r.urutan,
        used_count: usedMap.get(r.id) ?? 0,
        tingkat: r.tingkat as MasterItemResponse["tingkat"],
        dibuat_pada: r.dibuat_pada,
        diubah_pada: r.diubah_pada,
      }));
    }

    const qLower = query?.q?.trim().toLowerCase() ?? "";
    return items
      .filter((item) => {
        if (query?.aktif === "true" && !item.aktif) return false;
        if (query?.aktif === "false" && item.aktif) return false;
        if (qLower) {
          const hay = `${item.nama} ${item.kategori ?? ""} ${item.tingkat ?? ""} ${item.kelompok ?? ""} ${item.jenjang ?? ""} ${item.mata_pencaharian_nama ?? ""}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          (a.urutan ?? 999) - (b.urutan ?? 999) ||
          a.nama.localeCompare(b.nama, "id")
      );
  }

  static async create(
    slugRaw: string,
    body: UpsertMasterBody,
    actor: UserRow
  ): Promise<MasterItemResponse> {
    const slug = assertSlug(slugRaw);
    const nama = body.nama.trim();
    if (!nama) throw new ResponseError(400, "Nama wajib diisi.");

    const createdId = await db.transaction(async (tx) => {
      let id = "";
      let entitas: string = slug;

      if (slug in SIMPLE_TABLES) {
        const cfg = SIMPLE_TABLES[slug as keyof typeof SIMPLE_TABLES];
        entitas = cfg.entitas;
        const dup = await tx
          .select({ id: cfg.table.id })
          .from(cfg.table)
          .where(sql`lower(${cfg.table.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) {
          throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        }
        const [saved] = await tx
          .insert(cfg.table)
          .values({
            nama,
            aktif: true,
            urutan: body.urutan ? Number(body.urutan) : null,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "mata-pencaharian") {
        entitas = "ref_mata_pencaharian";
        const dup = await tx
          .select({ id: refMataPencaharian.id })
          .from(refMataPencaharian)
          .where(sql`lower(${refMataPencaharian.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        const [saved] = await tx
          .insert(refMataPencaharian)
          .values({
            nama,
            aktif: true,
            urutan: body.urutan ? Number(body.urutan) : null,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "pekerjaan") {
        entitas = "ref_pekerjaan";
        if (!body.mata_pencaharian_id) {
          throw new ResponseError(400, "Mata Pencaharian Pokok wajib dipilih.");
        }
        const mp = await tx.query.refMataPencaharian.findFirst({
          where: eq(refMataPencaharian.id, body.mata_pencaharian_id),
        });
        if (!mp) {
          throw new ResponseError(404, "Mata Pencaharian Pokok tidak ditemukan.");
        }
        const dup = await tx
          .select({ id: refPekerjaan.id })
          .from(refPekerjaan)
          .where(sql`lower(${refPekerjaan.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        const [saved] = await tx
          .insert(refPekerjaan)
          .values({
            nama,
            mata_pencaharian_id: body.mata_pencaharian_id,
            aktif: true,
            urutan: body.urutan ? Number(body.urutan) : null,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "pendidikan") {
        entitas = "ref_pendidikan";
        const dup = await tx
          .select({ id: refPendidikan.id })
          .from(refPendidikan)
          .where(sql`lower(${refPendidikan.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        const [saved] = await tx
          .insert(refPendidikan)
          .values({
            nama,
            jenjang: body.jenjang ?? "DASAR",
            aktif: true,
            urutan: body.urutan ? Number(body.urutan) : 1,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "hubungan-keluarga") {
        entitas = "ref_hubungan_keluarga";
        const dup = await tx
          .select({ id: refHubunganKeluarga.id })
          .from(refHubunganKeluarga)
          .where(sql`lower(${refHubunganKeluarga.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        if (body.is_kepala) {
          const kepalaDup = await tx.query.refHubunganKeluarga.findFirst({
            where: eq(refHubunganKeluarga.is_kepala, true),
          });
          if (kepalaDup) {
            throw new ResponseError(
              409,
              `Hubungan Kepala Keluarga sudah dipegang oleh "${kepalaDup.nama}".`
            );
          }
        }
        const [saved] = await tx
          .insert(refHubunganKeluarga)
          .values({
            nama,
            is_kepala: Boolean(body.is_kepala),
            aktif: true,
            urutan: body.urutan ? Number(body.urutan) : null,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "disabilitas") {
        entitas = "ref_disabilitas";
        const dup = await tx
          .select({ id: refDisabilitas.id })
          .from(refDisabilitas)
          .where(sql`lower(${refDisabilitas.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        const [saved] = await tx
          .insert(refDisabilitas)
          .values({
            nama,
            kelompok: body.kelompok ?? "FISIK",
            aktif: true,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "jenis-layanan") {
        entitas = "ref_jenis_layanan";
        const dup = await tx
          .select({ id: refJenisLayanan.id })
          .from(refJenisLayanan)
          .where(sql`lower(${refJenisLayanan.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        const [saved] = await tx
          .insert(refJenisLayanan)
          .values({
            nama,
            kategori: body.kategori ?? "ADMINDUK",
            aktif: true,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "jabatan-pengurus") {
        entitas = "ref_jabatan_pengurus";
        const dup = await tx
          .select({ id: refJabatanPengurus.id })
          .from(refJabatanPengurus)
          .where(sql`lower(${refJabatanPengurus.nama}) = ${nama.toLowerCase()}`);
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        const [saved] = await tx
          .insert(refJabatanPengurus)
          .values({
            nama,
            tingkat: body.tingkat ?? "KEDUANYA",
            aktif: true,
          })
          .returning();
        id = saved!.id;
      } else if (slug === "seksi-kepengurusan") {
        entitas = "ref_seksi_kepengurusan";
        const tingkat = body.tingkat === "RT" ? "RT" : "RW";
        const dup = await tx
          .select({ id: refSeksiKepengurusan.id })
          .from(refSeksiKepengurusan)
          .where(
            and(
              sql`lower(${refSeksiKepengurusan.nama}) = ${nama.toLowerCase()}`,
              eq(refSeksiKepengurusan.tingkat, tingkat)
            )
          );
        if (dup.length > 0) {
          throw new ResponseError(
            409,
            `Seksi "${nama}" untuk tingkat ${tingkat} sudah terdaftar.`
          );
        }
        const [saved] = await tx
          .insert(refSeksiKepengurusan)
          .values({
            nama,
            tingkat,
            aktif: true,
          })
          .returning();
        id = saved!.id;
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas,
        entitas_id: id,
        keterangan: `Menambah master ${entitas}: ${nama}`,
      });

      return id;
    });

    const list = await MasterService.list(slug);
    return list.find((i) => i.id === createdId)!;
  }

  static async update(
    slugRaw: string,
    id: string,
    body: UpsertMasterBody,
    actor: UserRow
  ): Promise<MasterItemResponse> {
    const slug = assertSlug(slugRaw);
    const nama = body.nama.trim();
    if (!nama) throw new ResponseError(400, "Nama wajib diisi.");

    await db.transaction(async (tx) => {
      const nowIso = new Date().toISOString();
      let entitas: string = slug;

      if (slug in SIMPLE_TABLES) {
        const cfg = SIMPLE_TABLES[slug as keyof typeof SIMPLE_TABLES];
        entitas = cfg.entitas;
        const [existing] = await tx
          .select()
          .from(cfg.table)
          .where(eq(cfg.table.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");

        const dup = await tx
          .select({ id: cfg.table.id })
          .from(cfg.table)
          .where(
            and(
              sql`lower(${cfg.table.nama}) = ${nama.toLowerCase()}`,
              ne(cfg.table.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);

        await tx
          .update(cfg.table)
          .set({
            nama,
            urutan:
              body.urutan !== undefined
                ? body.urutan
                  ? Number(body.urutan)
                  : null
                : existing.urutan,
            diubah_pada: nowIso,
          })
          .where(eq(cfg.table.id, id));
      } else if (slug === "mata-pencaharian") {
        entitas = "ref_mata_pencaharian";
        const [existing] = await tx
          .select()
          .from(refMataPencaharian)
          .where(eq(refMataPencaharian.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const dup = await tx
          .select({ id: refMataPencaharian.id })
          .from(refMataPencaharian)
          .where(
            and(
              sql`lower(${refMataPencaharian.nama}) = ${nama.toLowerCase()}`,
              ne(refMataPencaharian.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        await tx
          .update(refMataPencaharian)
          .set({
            nama,
            urutan:
              body.urutan !== undefined
                ? body.urutan
                  ? Number(body.urutan)
                  : null
                : existing.urutan,
            diubah_pada: nowIso,
          })
          .where(eq(refMataPencaharian.id, id));
      } else if (slug === "pekerjaan") {
        entitas = "ref_pekerjaan";
        const [existing] = await tx
          .select()
          .from(refPekerjaan)
          .where(eq(refPekerjaan.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const dup = await tx
          .select({ id: refPekerjaan.id })
          .from(refPekerjaan)
          .where(
            and(
              sql`lower(${refPekerjaan.nama}) = ${nama.toLowerCase()}`,
              ne(refPekerjaan.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        const mpId = body.mata_pencaharian_id ?? existing.mata_pencaharian_id;
        await tx
          .update(refPekerjaan)
          .set({ nama, mata_pencaharian_id: mpId, diubah_pada: nowIso })
          .where(eq(refPekerjaan.id, id));
      } else if (slug === "pendidikan") {
        entitas = "ref_pendidikan";
        const [existing] = await tx
          .select()
          .from(refPendidikan)
          .where(eq(refPendidikan.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const dup = await tx
          .select({ id: refPendidikan.id })
          .from(refPendidikan)
          .where(
            and(
              sql`lower(${refPendidikan.nama}) = ${nama.toLowerCase()}`,
              ne(refPendidikan.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        await tx
          .update(refPendidikan)
          .set({
            nama,
            jenjang: body.jenjang ?? existing.jenjang,
            urutan: body.urutan ? Number(body.urutan) : existing.urutan,
            diubah_pada: nowIso,
          })
          .where(eq(refPendidikan.id, id));
      } else if (slug === "hubungan-keluarga") {
        entitas = "ref_hubungan_keluarga";
        const [existing] = await tx
          .select()
          .from(refHubunganKeluarga)
          .where(eq(refHubunganKeluarga.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const dup = await tx
          .select({ id: refHubunganKeluarga.id })
          .from(refHubunganKeluarga)
          .where(
            and(
              sql`lower(${refHubunganKeluarga.nama}) = ${nama.toLowerCase()}`,
              ne(refHubunganKeluarga.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        await tx
          .update(refHubunganKeluarga)
          .set({ nama, diubah_pada: nowIso })
          .where(eq(refHubunganKeluarga.id, id));
      } else if (slug === "disabilitas") {
        entitas = "ref_disabilitas";
        const [existing] = await tx
          .select()
          .from(refDisabilitas)
          .where(eq(refDisabilitas.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const dup = await tx
          .select({ id: refDisabilitas.id })
          .from(refDisabilitas)
          .where(
            and(
              sql`lower(${refDisabilitas.nama}) = ${nama.toLowerCase()}`,
              ne(refDisabilitas.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        await tx
          .update(refDisabilitas)
          .set({
            nama,
            kelompok: body.kelompok ?? existing.kelompok,
            diubah_pada: nowIso,
          })
          .where(eq(refDisabilitas.id, id));
      } else if (slug === "jenis-layanan") {
        entitas = "ref_jenis_layanan";
        const [existing] = await tx
          .select()
          .from(refJenisLayanan)
          .where(eq(refJenisLayanan.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const dup = await tx
          .select({ id: refJenisLayanan.id })
          .from(refJenisLayanan)
          .where(
            and(
              sql`lower(${refJenisLayanan.nama}) = ${nama.toLowerCase()}`,
              ne(refJenisLayanan.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        await tx
          .update(refJenisLayanan)
          .set({
            nama,
            kategori: body.kategori ?? existing.kategori,
            diubah_pada: nowIso,
          })
          .where(eq(refJenisLayanan.id, id));
      } else if (slug === "jabatan-pengurus") {
        entitas = "ref_jabatan_pengurus";
        const [existing] = await tx
          .select()
          .from(refJabatanPengurus)
          .where(eq(refJabatanPengurus.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const dup = await tx
          .select({ id: refJabatanPengurus.id })
          .from(refJabatanPengurus)
          .where(
            and(
              sql`lower(${refJabatanPengurus.nama}) = ${nama.toLowerCase()}`,
              ne(refJabatanPengurus.id, id)
            )
          );
        if (dup.length > 0) throw new ResponseError(409, `"${nama}" sudah terdaftar.`);
        await tx
          .update(refJabatanPengurus)
          .set({
            nama,
            tingkat: body.tingkat ?? existing.tingkat,
            diubah_pada: nowIso,
          })
          .where(eq(refJabatanPengurus.id, id));
      } else if (slug === "seksi-kepengurusan") {
        entitas = "ref_seksi_kepengurusan";
        const [existing] = await tx
          .select()
          .from(refSeksiKepengurusan)
          .where(eq(refSeksiKepengurusan.id, id));
        if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");
        const tingkat = body.tingkat === "RT" ? "RT" : body.tingkat === "RW" ? "RW" : existing.tingkat;
        const dup = await tx
          .select({ id: refSeksiKepengurusan.id })
          .from(refSeksiKepengurusan)
          .where(
            and(
              sql`lower(${refSeksiKepengurusan.nama}) = ${nama.toLowerCase()}`,
              eq(refSeksiKepengurusan.tingkat, tingkat),
              ne(refSeksiKepengurusan.id, id)
            )
          );
        if (dup.length > 0) {
          throw new ResponseError(
            409,
            `Seksi "${nama}" untuk tingkat ${tingkat} sudah terdaftar.`
          );
        }
        await tx
          .update(refSeksiKepengurusan)
          .set({ nama, tingkat, diubah_pada: nowIso })
          .where(eq(refSeksiKepengurusan.id, id));
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas,
        entitas_id: id,
        keterangan: `Mengubah master ${entitas}: ${nama}`,
      });
    });

    const list = await MasterService.list(slug);
    return list.find((i) => i.id === id)!;
  }

  private static resolveTableMeta(slug: MasterSlug): { table: any; entitas: string } {
    if (slug in SIMPLE_TABLES) {
      return SIMPLE_TABLES[slug as keyof typeof SIMPLE_TABLES];
    }
    const map = {
      "mata-pencaharian": { table: refMataPencaharian, entitas: "ref_mata_pencaharian" },
      pekerjaan: { table: refPekerjaan, entitas: "ref_pekerjaan" },
      pendidikan: { table: refPendidikan, entitas: "ref_pendidikan" },
      "hubungan-keluarga": { table: refHubunganKeluarga, entitas: "ref_hubungan_keluarga" },
      disabilitas: { table: refDisabilitas, entitas: "ref_disabilitas" },
      "jenis-layanan": { table: refJenisLayanan, entitas: "ref_jenis_layanan" },
      "jabatan-pengurus": { table: refJabatanPengurus, entitas: "ref_jabatan_pengurus" },
      "seksi-kepengurusan": { table: refSeksiKepengurusan, entitas: "ref_seksi_kepengurusan" },
    } as const;
    return map[slug as keyof typeof map];
  }

  static async toggleStatus(
    slugRaw: string,
    id: string,
    aktif: boolean,
    actor: UserRow
  ): Promise<MasterItemResponse> {
    const slug = assertSlug(slugRaw);
    const meta = MasterService.resolveTableMeta(slug);

    if (slug === "mata-pencaharian" && !aktif) {
      const activePeks = await db
        .select({ id: refPekerjaan.id })
        .from(refPekerjaan)
        .where(
          and(
            eq(refPekerjaan.mata_pencaharian_id, id),
            eq(refPekerjaan.aktif, true)
          )
        );
      if (activePeks.length > 0) {
        throw new ResponseError(
          409,
          `Mata Pencaharian tidak dapat dinonaktifkan karena masih dipakai oleh ${activePeks.length} Pekerjaan aktif.`
        );
      }
    }

    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(meta.table)
        .where(eq(meta.table.id, id));
      if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");

      await tx
        .update(meta.table)
        .set({ aktif, diubah_pada: new Date().toISOString() })
        .where(eq(meta.table.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: aktif ? "UBAH" : "NONAKTIF",
        entitas: meta.entitas,
        entitas_id: id,
        keterangan: `${aktif ? "Mengaktifkan kembali" : "Menonaktifkan"} master ${meta.entitas}: ${existing.nama}`,
      });
    });

    const list = await MasterService.list(slug);
    return list.find((i) => i.id === id)!;
  }

  static async remove(
    slugRaw: string,
    id: string,
    actor: UserRow
  ): Promise<void> {
    const slug = assertSlug(slugRaw);
    const meta = MasterService.resolveTableMeta(slug);
    const usedMap = await MasterService.getUsedMap(slug);
    const used = usedMap.get(id) ?? 0;
    if (used > 0) {
      throw new ResponseError(
        409,
        `Data sedang dipakai oleh ${used} catatan sehingga tidak dapat dihapus (aturan R7). Gunakan nonaktifkan.`
      );
    }

    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(meta.table)
        .where(eq(meta.table.id, id));
      if (!existing) throw new ResponseError(404, "Data master tidak ditemukan.");

      await tx.delete(meta.table).where(eq(meta.table.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: meta.entitas,
        entitas_id: id,
        keterangan: `Menghapus master ${meta.entitas}: ${existing.nama}`,
      });
    });
  }

  static async seedStandard(
    slugRaw: string,
    actor: UserRow
  ): Promise<{ added: number; skipped: number }> {
    const slug = assertSlug(slugRaw);

    return db.transaction(async (tx) => {
      let added = 0;
      let skipped = 0;
      const meta = MasterService.resolveTableMeta(slug);

      if (slug in SIMPLE_TABLES) {
        const namesBySlug: Record<string, string[]> = {
          agama: STANDARD_AGAMA,
          "status-perkawinan": STANDARD_STATUS_KAWIN,
          "golongan-darah": STANDARD_GOL_DARAH,
          etnis: STANDARD_ETNIS,
          "jenis-kejadian": STANDARD_JENIS_KEJADIAN,
          "jenis-usaha-ekonomi": STANDARD_JENIS_USAHA_EKONOMI,
        };
        const existing = await tx.select({ nama: meta.table.nama }).from(meta.table);
        const set = new Set(existing.map((r) => String(r.nama).trim().toLowerCase()));
        const list = namesBySlug[slug] ?? [];
        for (let i = 0; i < list.length; i++) {
          const nama = list[i]!;
          if (set.has(nama.toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx.insert(meta.table).values({ nama, aktif: true, urutan: i + 1 });
          set.add(nama.toLowerCase());
          added += 1;
        }
      } else if (slug === "mata-pencaharian") {
        const existing = await tx
          .select({ nama: refMataPencaharian.nama })
          .from(refMataPencaharian);
        const set = new Set(existing.map((r) => r.nama.trim().toLowerCase()));
        for (let i = 0; i < STANDARD_MATA_PENCAHARIAN.length; i++) {
          const nama = STANDARD_MATA_PENCAHARIAN[i]!;
          if (set.has(nama.toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx
            .insert(refMataPencaharian)
            .values({ nama, aktif: true, urutan: i + 1 });
          set.add(nama.toLowerCase());
          added += 1;
        }
      } else if (slug === "pekerjaan") {
        const mpList = await tx
          .select()
          .from(refMataPencaharian)
          .where(eq(refMataPencaharian.aktif, true));
        if (mpList.length === 0) {
          throw new ResponseError(
            400,
            "Isi Master Mata Pencaharian Pokok aktif terlebih dahulu."
          );
        }
        const existing = await tx.select({ nama: refPekerjaan.nama }).from(refPekerjaan);
        const set = new Set(existing.map((r) => r.nama.trim().toLowerCase()));
        for (const mp of mpList) {
          if (set.has(mp.nama.trim().toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx.insert(refPekerjaan).values({
            nama: mp.nama,
            mata_pencaharian_id: mp.id,
            aktif: true,
            urutan: mp.urutan,
          });
          set.add(mp.nama.trim().toLowerCase());
          added += 1;
        }
      } else if (slug === "pendidikan") {
        const existing = await tx.select({ nama: refPendidikan.nama }).from(refPendidikan);
        const set = new Set(existing.map((r) => r.nama.trim().toLowerCase()));
        for (const item of STANDARD_PENDIDIKAN) {
          if (set.has(item.nama.toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx.insert(refPendidikan).values({
            nama: item.nama,
            jenjang: item.jenjang,
            urutan: item.urutan,
            aktif: true,
          });
          set.add(item.nama.toLowerCase());
          added += 1;
        }
      } else if (slug === "hubungan-keluarga") {
        const existing = await tx
          .select({ nama: refHubunganKeluarga.nama })
          .from(refHubunganKeluarga);
        const set = new Set(existing.map((r) => r.nama.trim().toLowerCase()));
        for (const item of STANDARD_HUBUNGAN_KELUARGA) {
          if (set.has(item.nama.toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx.insert(refHubunganKeluarga).values({
            nama: item.nama,
            is_kepala: item.is_kepala,
            urutan: item.urutan,
            aktif: true,
          });
          set.add(item.nama.toLowerCase());
          added += 1;
        }
      } else if (slug === "disabilitas") {
        const existing = await tx.select({ nama: refDisabilitas.nama }).from(refDisabilitas);
        const set = new Set(existing.map((r) => r.nama.trim().toLowerCase()));
        for (const item of STANDARD_DISABILITAS) {
          if (set.has(item.nama.toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx.insert(refDisabilitas).values({
            nama: item.nama,
            kelompok: item.kelompok,
            aktif: true,
          });
          set.add(item.nama.toLowerCase());
          added += 1;
        }
      } else if (slug === "jenis-layanan") {
        const existing = await tx
          .select({ nama: refJenisLayanan.nama })
          .from(refJenisLayanan);
        const set = new Set(existing.map((r) => r.nama.trim().toLowerCase()));
        for (const item of STANDARD_JENIS_LAYANAN) {
          if (set.has(item.nama.toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx.insert(refJenisLayanan).values({
            nama: item.nama,
            kategori: item.kategori,
            aktif: true,
          });
          set.add(item.nama.toLowerCase());
          added += 1;
        }
      } else if (slug === "jabatan-pengurus") {
        const existing = await tx
          .select({ nama: refJabatanPengurus.nama })
          .from(refJabatanPengurus);
        const set = new Set(existing.map((r) => r.nama.trim().toLowerCase()));
        for (const item of STANDARD_JABATAN_PENGURUS) {
          if (set.has(item.nama.toLowerCase())) {
            skipped += 1;
            continue;
          }
          await tx.insert(refJabatanPengurus).values({
            nama: item.nama,
            tingkat: item.tingkat,
            aktif: true,
          });
          set.add(item.nama.toLowerCase());
          added += 1;
        }
      } else if (slug === "seksi-kepengurusan") {
        const existing = await tx
          .select({
            nama: refSeksiKepengurusan.nama,
            tingkat: refSeksiKepengurusan.tingkat,
          })
          .from(refSeksiKepengurusan);
        const set = new Set(
          existing.map((r) => `${r.tingkat}::${r.nama.trim().toLowerCase()}`)
        );
        for (const item of STANDARD_SEKSI_KEPENGURUSAN) {
          const key = `${item.tingkat}::${item.nama.toLowerCase()}`;
          if (set.has(key)) {
            skipped += 1;
            continue;
          }
          await tx.insert(refSeksiKepengurusan).values({
            nama: item.nama,
            tingkat: item.tingkat,
            aktif: true,
          });
          set.add(key);
          added += 1;
        }
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: meta.entitas,
        entitas_id: null,
        keterangan: `Muat data standar ${meta.entitas} (ditambah: ${added}, dilewati: ${skipped})`,
      });

      return { added, skipped };
    });
  }
}
