import { and, desc, eq, ilike, inArray, max, or, type SQL } from "drizzle-orm";
import { db } from "../application/database";
import { ResponseError } from "../error/response-error";
import type { Pageable } from "../models/page-model";
import type {
  CreateDisposisiBody,
  CreateSuratMasukBody,
  DisposisiItemResponse,
  SuratMasukQuery,
  SuratMasukResponse,
} from "../models/surat-masuk-model";
import { auditLog, disposisi, notifikasi, suratMasuk, users } from "../schema";

type UserRow = typeof users.$inferSelect;

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

export class SuratMasukService {
  static async list(
    query: SuratMasukQuery
  ): Promise<Pageable<SuratMasukResponse> | { data: SuratMasukResponse[] }> {
    const filters: SQL[] = [];
    if (query.status_disposisi && query.status_disposisi !== "ALL") {
      filters.push(eq(suratMasuk.status_disposisi, query.status_disposisi));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      filters.push(
        or(
          ilike(suratMasuk.no_agenda, term),
          ilike(suratMasuk.nomor_surat, term),
          ilike(suratMasuk.asal_instansi, term),
          ilike(suratMasuk.perihal, term)
        )!
      );
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const rows = await db
      .select()
      .from(suratMasuk)
      .where(whereClause)
      .orderBy(desc(suratMasuk.tgl_diterima), desc(suratMasuk.dibuat_pada));

    const suratIds = rows.map((r) => r.id);
    const dispMap = new Map<string, DisposisiItemResponse[]>();

    if (suratIds.length > 0) {
      const dispRows = await db
        .select({
          d: disposisi,
          dariNama: users.nama_lengkap,
        })
        .from(disposisi)
        .innerJoin(users, eq(disposisi.dari_user_id, users.id))
        .where(inArray(disposisi.surat_id, suratIds));

      for (const { d, dariNama } of dispRows) {
        const list = dispMap.get(d.surat_id) ?? [];
        list.push({
          id: d.id,
          surat_id: d.surat_id,
          dari_user_id: d.dari_user_id,
          dari_user: dariNama,
          kepada_seksi: d.kepada_role_kode as DisposisiItemResponse["kepada_seksi"],
          instruksi: d.instruksi,
          batas_waktu: d.batas_waktu,
          status: d.status as DisposisiItemResponse["status"],
          catatan_tindak_lanjut: d.catatan_tindak_lanjut,
          dibuat_pada: d.dibuat_pada,
        });
        dispMap.set(d.surat_id, list);
      }
    }

    const mapped: SuratMasukResponse[] = rows.map((row) => {
      const dList = dispMap.get(row.id) ?? [];
      return {
        id: row.id,
        tahun: row.tahun,
        nomor_urut: row.nomor_urut,
        no_agenda: row.no_agenda,
        nomor_surat: row.nomor_surat,
        tgl_surat: row.tgl_surat,
        tgl_diterima: row.tgl_diterima,
        asal_instansi: row.asal_instansi,
        perihal: row.perihal,
        sifat: row.sifat as SuratMasukResponse["sifat"],
        file_url: row.file_url,
        status_disposisi:
          row.status_disposisi as SuratMasukResponse["status_disposisi"],
        disposisi_count: dList.length,
        disposisi: dList,
        dibuat_pada: row.dibuat_pada,
        diubah_pada: row.diubah_pada,
      };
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

  static async create(
    body: CreateSuratMasukBody,
    actor: UserRow
  ): Promise<SuratMasukResponse> {
    const nomorSurat = body.nomor_surat.trim();
    const asalInstansi = body.asal_instansi.trim();
    const perihal = body.perihal.trim();
    if (!nomorSurat || !asalInstansi || !perihal) {
      throw new ResponseError(
        400,
        "Nomor surat, instansi asal, dan perihal wajib diisi."
      );
    }

    const tglDiterima = todayJakarta();
    if (body.tgl_surat > tglDiterima) {
      throw new ResponseError(
        400,
        "Tanggal surat tidak boleh melebihi tanggal hari ini."
      );
    }

    const tahun = Number(tglDiterima.slice(0, 4));

    const created = await db.transaction(async (tx) => {
      const [maxRow] = await tx
        .select({ maxUrut: max(suratMasuk.nomor_urut) })
        .from(suratMasuk)
        .where(eq(suratMasuk.tahun, tahun));

      let nextUrut = Number(maxRow?.maxUrut ?? 0) + 1;
      let noAgenda = `SM-${String(nextUrut).padStart(4, "0")}`;

      // Pastikan no_agenda unik bila nomor urut pernah terpakai di tahun lain
      while (
        await tx.query.suratMasuk.findFirst({
          where: eq(suratMasuk.no_agenda, noAgenda),
        })
      ) {
        nextUrut += 1;
        noAgenda = `SM-${String(nextUrut).padStart(4, "0")}`;
      }

      const [saved] = await tx
        .insert(suratMasuk)
        .values({
          tahun,
          nomor_urut: nextUrut,
          no_agenda: noAgenda,
          nomor_surat: nomorSurat,
          tgl_surat: body.tgl_surat,
          tgl_diterima: tglDiterima,
          asal_instansi: asalInstansi,
          perihal,
          sifat: body.sifat,
          status_disposisi: "MENUNGGU_DISPOSISI",
          dibuat_oleh: actor.id,
        })
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal mencatat surat masuk.");
      }

      await tx.insert(notifikasi).values({
        role_kode: "LURAH",
        judul: "Surat Masuk Baru",
        pesan: `${saved.no_agenda} dari ${saved.asal_instansi}: ${saved.perihal}`,
        dibaca: false,
        tautan: "/lurah/disposisi-surat",
      });

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "surat_masuk",
        entitas_id: saved.id,
        keterangan: `Mencatat surat masuk ${saved.no_agenda} (${saved.nomor_surat})`,
      });

      return saved;
    });

    return {
      id: created.id,
      tahun: created.tahun,
      nomor_urut: created.nomor_urut,
      no_agenda: created.no_agenda,
      nomor_surat: created.nomor_surat,
      tgl_surat: created.tgl_surat,
      tgl_diterima: created.tgl_diterima,
      asal_instansi: created.asal_instansi,
      perihal: created.perihal,
      sifat: created.sifat as SuratMasukResponse["sifat"],
      file_url: created.file_url,
      status_disposisi:
        created.status_disposisi as SuratMasukResponse["status_disposisi"],
      disposisi_count: 0,
      disposisi: [],
      dibuat_pada: created.dibuat_pada,
      diubah_pada: created.diubah_pada,
    };
  }

  static async remove(suratId: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.suratMasuk.findFirst({
        where: eq(suratMasuk.id, suratId),
      });
      if (!existing) {
        throw new ResponseError(404, "Surat masuk tidak ditemukan.");
      }

      await tx.delete(suratMasuk).where(eq(suratMasuk.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "surat_masuk",
        entitas_id: existing.id,
        keterangan: `Menghapus surat masuk ${existing.no_agenda} (${existing.nomor_surat})`,
      });
    });
  }

  static async createDisposisi(
    suratId: string,
    body: CreateDisposisiBody,
    actor: UserRow
  ): Promise<SuratMasukResponse> {
    const instruksiTrimmed = body.instruksi.trim();
    if (!instruksiTrimmed) {
      throw new ResponseError(400, "Instruksi disposisi wajib diisi.");
    }

    const uniqueSeksi = Array.from(new Set(body.kepada_seksi));
    if (uniqueSeksi.length === 0) {
      throw new ResponseError(400, "Pilih minimal satu seksi tujuan disposisi.");
    }

    const batasWaktu = body.batas_waktu?.trim() || null;

    const updatedSurat = await db.transaction(async (tx) => {
      const existing = await tx.query.suratMasuk.findFirst({
        where: eq(suratMasuk.id, suratId),
      });

      if (!existing) {
        throw new ResponseError(404, "Surat masuk tidak ditemukan.");
      }

      if (existing.status_disposisi !== "MENUNGGU_DISPOSISI") {
        throw new ResponseError(
          422,
          `Surat berstatus ${existing.status_disposisi} tidak dapat didisposisikan lagi.`
        );
      }

      for (const seksi of uniqueSeksi) {
        await tx.insert(disposisi).values({
          surat_id: existing.id,
          dari_user_id: actor.id,
          kepada_role_kode: seksi,
          instruksi: instruksiTrimmed,
          batas_waktu: batasWaktu,
          status: "MENUNGGU",
        });

        await tx.insert(notifikasi).values({
          role_kode: seksi,
          judul: "Disposisi Surat Masuk",
          pesan: `${existing.no_agenda}: ${instruksiTrimmed}`,
          dibaca: false,
        });
      }

      const [saved] = await tx
        .update(suratMasuk)
        .set({
          status_disposisi: "DIDISPOSISIKAN",
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(suratMasuk.id, existing.id))
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal memperbarui status surat masuk.");
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "surat_masuk",
        entitas_id: existing.id,
        keterangan: `Disposisi ${existing.no_agenda} ke ${uniqueSeksi.join(", ")}`,
      });

      return saved;
    });

    const dispRows = await db
      .select({
        d: disposisi,
        dariNama: users.nama_lengkap,
      })
      .from(disposisi)
      .innerJoin(users, eq(disposisi.dari_user_id, users.id))
      .where(eq(disposisi.surat_id, updatedSurat.id));

    const dispItems: DisposisiItemResponse[] = dispRows.map(
      ({ d, dariNama }) => ({
        id: d.id,
        surat_id: d.surat_id,
        dari_user_id: d.dari_user_id,
        dari_user: dariNama,
        kepada_seksi:
          d.kepada_role_kode as DisposisiItemResponse["kepada_seksi"],
        instruksi: d.instruksi,
        batas_waktu: d.batas_waktu,
        status: d.status as DisposisiItemResponse["status"],
        catatan_tindak_lanjut: d.catatan_tindak_lanjut,
        dibuat_pada: d.dibuat_pada,
      })
    );

    return {
      id: updatedSurat.id,
      tahun: updatedSurat.tahun,
      nomor_urut: updatedSurat.nomor_urut,
      no_agenda: updatedSurat.no_agenda,
      nomor_surat: updatedSurat.nomor_surat,
      tgl_surat: updatedSurat.tgl_surat,
      tgl_diterima: updatedSurat.tgl_diterima,
      asal_instansi: updatedSurat.asal_instansi,
      perihal: updatedSurat.perihal,
      sifat: updatedSurat.sifat as SuratMasukResponse["sifat"],
      file_url: updatedSurat.file_url,
      status_disposisi:
        updatedSurat.status_disposisi as SuratMasukResponse["status_disposisi"],
      disposisi_count: dispItems.length,
      disposisi: dispItems,
      dibuat_pada: updatedSurat.dibuat_pada,
      diubah_pada: updatedSurat.diubah_pada,
    };
  }
}
