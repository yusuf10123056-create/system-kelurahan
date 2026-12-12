import { and, asc, desc, eq, max, ne, type SQL } from "drizzle-orm";
import { db } from "../application/database";
import type { RoleCode } from "../application/permissions";
import { ResponseError } from "../error/response-error";
import type {
  CreateMutasiBody,
  CreatePendudukBody,
  KeluargaResponse,
  MutasiQuery,
  MutasiResponse,
  PendudukListQuery,
  PendudukResponse,
  PendudukSementaraQuery,
  PendudukSementaraResponse,
  UpdatePendudukBody,
  UpsertPendudukSementaraBody,
} from "../models/kependudukan-model";
import type { Pageable } from "../models/page-model";
import {
  auditLog,
  keluarga,
  mutasiPenduduk,
  penduduk,
  pendudukSementara,
  refAgama,
  refDisabilitas,
  refEtnis,
  refGolDarah,
  refHubunganKeluarga,
  refPekerjaan,
  refPendidikan,
  refStatusKawin,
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

export class KependudukanService {
  static async listKeluarga(): Promise<KeluargaResponse[]> {
    const [kkRows, rtRows, rwRows, wargaRows] = await Promise.all([
      db.select().from(keluarga).orderBy(asc(keluarga.no_kk)),
      db.select().from(rt),
      db.select().from(rw),
      db
        .select({
          keluarga_id: penduduk.keluarga_id,
          nama: penduduk.nama,
          is_kepala: penduduk.is_kepala,
        })
        .from(penduduk),
    ]);

    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const kepalaMap = new Map<string, string>();
    const countMap = new Map<string, number>();

    for (const w of wargaRows) {
      countMap.set(w.keluarga_id, (countMap.get(w.keluarga_id) ?? 0) + 1);
      if (w.is_kepala) {
        kepalaMap.set(w.keluarga_id, w.nama);
      }
    }

    return kkRows.map((kk) => {
      const rtObj = rtMap.get(kk.rt_id);
      const rwObj = rtObj ? rwMap.get(rtObj.rw_id) : undefined;
      return {
        id: kk.id,
        no_kk: kk.no_kk,
        rt_id: kk.rt_id,
        rw_id: rwObj?.id ?? "",
        rw_no: rwObj?.no ?? "-",
        rt_no: rtObj?.no ?? "-",
        alamat: kk.alamat,
        tgl_kk: kk.tgl_kk,
        kepala_nama: kepalaMap.get(kk.id) ?? null,
        jumlah_anggota: countMap.get(kk.id) ?? 0,
      };
    });
  }

  static async listPenduduk(
    query: PendudukListQuery,
    actorRole: RoleCode | string
  ): Promise<Pageable<PendudukResponse> | { data: PendudukResponse[] }> {
    const [
      wargaRows,
      kkRows,
      rtRows,
      rwRows,
      hubRows,
      kawinRows,
      agamaRows,
      etnisRows,
      pendRows,
      pekRows,
      goldarRows,
      disRows,
    ] = await Promise.all([
      db
        .select()
        .from(penduduk)
        .orderBy(asc(penduduk.keluarga_id), asc(penduduk.no_urut)),
      db.select().from(keluarga),
      db.select().from(rt),
      db.select().from(rw),
      db.select().from(refHubunganKeluarga),
      db.select().from(refStatusKawin),
      db.select().from(refAgama),
      db.select().from(refEtnis),
      db.select().from(refPendidikan),
      db.select().from(refPekerjaan),
      db.select().from(refGolDarah),
      db.select().from(refDisabilitas),
    ]);

    const kkMap = new Map(kkRows.map((k) => [k.id, k]));
    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const hubMap = new Map(hubRows.map((h) => [h.id, h.nama]));
    const kawinMap = new Map(kawinRows.map((s) => [s.id, s.nama]));
    const agamaMap = new Map(agamaRows.map((a) => [a.id, a.nama]));
    const etnisMap = new Map(etnisRows.map((e) => [e.id, e.nama]));
    const pendMap = new Map(pendRows.map((p) => [p.id, p.nama]));
    const pekMap = new Map(pekRows.map((p) => [p.id, p.nama]));
    const goldarMap = new Map(goldarRows.map((g) => [g.id, g.nama]));
    const disMap = new Map(disRows.map((d) => [d.id, d.nama]));

    const kepalaByKk = new Map<string, string>();
    for (const w of wargaRows) {
      if (w.is_kepala) kepalaByKk.set(w.keluarga_id, w.nama);
    }

    const qLower = query.q?.trim().toLowerCase() ?? "";

    const mapped: PendudukResponse[] = wargaRows
      .map((w) => {
        const kk = kkMap.get(w.keluarga_id);
        const rtObj = kk ? rtMap.get(kk.rt_id) : undefined;
        const rwObj = rtObj ? rwMap.get(rtObj.rw_id) : undefined;
        const displayNik = maskNikIfNeeded(w.nik, actorRole);

        return {
          id: w.id,
          nik: displayNik,
          keluarga_id: w.keluarga_id,
          no_kk: kk?.no_kk ?? "-",
          tgl_kk: kk?.tgl_kk ?? "",
          alamat: kk?.alamat ?? "-",
          rw_id: rwObj?.id ?? "",
          rw_no: rwObj?.no ?? "-",
          rt_id: rtObj?.id ?? "",
          rt_no: rtObj?.no ?? "-",
          no_urut: w.no_urut,
          kepala_nama: kepalaByKk.get(w.keluarga_id) ?? "-",
          nama: w.nama,
          hubungan_id: w.hubungan_id,
          hubungan_nama: hubMap.get(w.hubungan_id) ?? "-",
          is_kepala: w.is_kepala,
          jenis_kelamin: w.jenis_kelamin as "L" | "P",
          tempat_lahir: w.tempat_lahir,
          tgl_lahir: w.tgl_lahir,
          status_kawin_id: w.status_kawin_id,
          status_kawin_nama: kawinMap.get(w.status_kawin_id) ?? "-",
          tgl_kawin: w.tgl_kawin,
          agama_id: w.agama_id,
          agama_nama: agamaMap.get(w.agama_id) ?? "-",
          etnis_id: w.etnis_id,
          etnis_nama: w.etnis_id ? etnisMap.get(w.etnis_id) ?? null : null,
          pendidikan_id: w.pendidikan_id,
          pendidikan_nama: pendMap.get(w.pendidikan_id) ?? "-",
          status_sekolah:
            w.status_sekolah as PendudukResponse["status_sekolah"],
          pekerjaan_id: w.pekerjaan_id,
          pekerjaan_nama: pekMap.get(w.pekerjaan_id) ?? "-",
          gol_darah_id: w.gol_darah_id,
          gol_darah_nama: w.gol_darah_id
            ? goldarMap.get(w.gol_darah_id) ?? null
            : null,
          disabilitas_id: w.disabilitas_id,
          disabilitas_nama: w.disabilitas_id
            ? disMap.get(w.disabilitas_id) ?? null
            : null,
          nama_ayah: w.nama_ayah,
          nama_ibu: w.nama_ibu,
          kewarganegaraan:
            w.kewarganegaraan as PendudukResponse["kewarganegaraan"],
          tgl_mulai_tinggal: w.tgl_mulai_tinggal,
          tgl_pindah: w.tgl_pindah,
          status_penduduk:
            w.status_penduduk as PendudukResponse["status_penduduk"],
          tgl_update: w.tgl_update,
          _rawNik: w.nik,
        };
      })
      .filter((item) => {
        if (
          query.status_penduduk &&
          query.status_penduduk !== "ALL" &&
          item.status_penduduk !== query.status_penduduk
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
          const hay = `${item._rawNik} ${item.nama} ${item.no_kk} ${item.alamat} ${item.kepala_nama}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .map(({ _rawNik: _, ...rest }) => rest);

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

  static async createPenduduk(
    body: CreatePendudukBody,
    actor: UserRow
  ): Promise<PendudukResponse> {
    const today = todayJakarta();
    if (body.tgl_lahir > today) {
      throw new ResponseError(
        400,
        "Tanggal lahir tidak boleh melebihi tanggal hari ini."
      );
    }
    const tglKawin = body.tgl_kawin?.trim() || null;
    if (tglKawin && tglKawin < body.tgl_lahir) {
      throw new ResponseError(
        400,
        "Tanggal kawin tidak boleh lebih awal dari tanggal lahir."
      );
    }

    const createdId = await db.transaction(async (tx) => {
      const nikDup = await tx.query.penduduk.findFirst({
        where: eq(penduduk.nik, body.nik.trim()),
      });
      if (nikDup) {
        throw new ResponseError(
          409,
          `NIK ${body.nik.trim()} sudah terdaftar atas nama ${nikDup.nama}.`
        );
      }

      let targetKeluargaId = "";
      let targetHubunganId = body.hubungan_id?.trim() || "";
      let isKepala = false;
      let nextUrut = 1;

      if (body.mode === "KK_BARU") {
        const noKk = body.no_kk?.trim() ?? "";
        if (!/^\d{16}$/.test(noKk)) {
          throw new ResponseError(400, "Nomor KK harus tepat 16 digit angka.");
        }
        const rtId = body.rt_id?.trim() ?? "";
        const alamat = body.alamat?.trim() ?? "";
        const tglKk = body.tgl_kk?.trim() ?? "";
        if (!rtId || !alamat || !/^\d{4}-\d{2}-\d{2}$/.test(tglKk)) {
          throw new ResponseError(
            400,
            "RT, alamat, dan tanggal KK wajib diisi untuk KK baru."
          );
        }

        const kkDup = await tx.query.keluarga.findFirst({
          where: eq(keluarga.no_kk, noKk),
        });
        if (kkDup) {
          throw new ResponseError(409, `Nomor KK ${noKk} sudah terdaftar.`);
        }

        const kepalaHub = await tx.query.refHubunganKeluarga.findFirst({
          where: eq(refHubunganKeluarga.is_kepala, true),
        });
        if (!kepalaHub) {
          throw new ResponseError(
            400,
            "Master Hubungan Keluarga 'Kepala Keluarga' belum tersedia."
          );
        }

        const [kkSaved] = await tx
          .insert(keluarga)
          .values({
            no_kk: noKk,
            rt_id: rtId,
            alamat,
            tgl_kk: tglKk,
          })
          .returning();

        targetKeluargaId = kkSaved!.id;
        targetHubunganId = kepalaHub.id;
        isKepala = true;
        nextUrut = 1;
      } else {
        targetKeluargaId = body.keluarga_id?.trim() ?? "";
        if (!targetKeluargaId) {
          throw new ResponseError(400, "Kartu Keluarga wajib dipilih.");
        }
        const kkRow = await tx.query.keluarga.findFirst({
          where: eq(keluarga.id, targetKeluargaId),
        });
        if (!kkRow) {
          throw new ResponseError(404, "Kartu Keluarga tidak ditemukan.");
        }
        if (!targetHubunganId) {
          throw new ResponseError(400, "Hubungan keluarga wajib dipilih.");
        }
        const hubRow = await tx.query.refHubunganKeluarga.findFirst({
          where: eq(refHubunganKeluarga.id, targetHubunganId),
        });
        if (!hubRow) {
          throw new ResponseError(
            404,
            "Master Hubungan Keluarga tidak ditemukan."
          );
        }
        isKepala = hubRow.is_kepala;
        if (isKepala) {
          const existingKepala = await tx.query.penduduk.findFirst({
            where: and(
              eq(penduduk.keluarga_id, targetKeluargaId),
              eq(penduduk.is_kepala, true)
            ),
          });
          if (existingKepala) {
            throw new ResponseError(
              409,
              `KK ${kkRow.no_kk} sudah memiliki Kepala Keluarga (${existingKepala.nama}).`
            );
          }
        }

        const [maxUrutRow] = await tx
          .select({ maxUrut: max(penduduk.no_urut) })
          .from(penduduk)
          .where(eq(penduduk.keluarga_id, targetKeluargaId));
        nextUrut = Number(maxUrutRow?.maxUrut ?? 0) + 1;
      }

      const [saved] = await tx
        .insert(penduduk)
        .values({
          nik: body.nik.trim(),
          keluarga_id: targetKeluargaId,
          no_urut: nextUrut,
          nama: body.nama.trim(),
          hubungan_id: targetHubunganId,
          is_kepala: isKepala,
          jenis_kelamin: body.jenis_kelamin,
          tempat_lahir: body.tempat_lahir.trim(),
          tgl_lahir: body.tgl_lahir,
          status_kawin_id: body.status_kawin_id,
          tgl_kawin: tglKawin,
          agama_id: body.agama_id,
          pendidikan_id: body.pendidikan_id,
          status_sekolah: body.status_sekolah,
          pekerjaan_id: body.pekerjaan_id,
          nama_ayah: body.nama_ayah.trim(),
          nama_ibu: body.nama_ibu.trim(),
          gol_darah_id: body.gol_darah_id?.trim() || null,
          etnis_id: body.etnis_id?.trim() || null,
          disabilitas_id: body.disabilitas_id?.trim() || null,
          kewarganegaraan: body.kewarganegaraan ?? "WNI",
          tgl_mulai_tinggal: body.tgl_mulai_tinggal?.trim() || null,
          tgl_pindah: body.tgl_pindah?.trim() || null,
          status_penduduk: "AKTIF",
          tgl_update: today,
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "penduduk",
        entitas_id: saved!.id,
        keterangan: `Menambah penduduk "${saved!.nama}" (NIK ${saved!.nik})`,
      });

      return saved!.id;
    });

    const listRes = await KependudukanService.listPenduduk(
      { all: "true" },
      actor.role_kode
    );
    return listRes.data.find((p) => p.id === createdId)!;
  }

  static async updatePenduduk(
    pendudukId: string,
    body: UpdatePendudukBody,
    actor: UserRow
  ): Promise<PendudukResponse> {
    const today = todayJakarta();
    if (body.tgl_lahir > today) {
      throw new ResponseError(
        400,
        "Tanggal lahir tidak boleh melebihi tanggal hari ini."
      );
    }
    const tglKawin = body.tgl_kawin?.trim() || null;
    if (tglKawin && tglKawin < body.tgl_lahir) {
      throw new ResponseError(
        400,
        "Tanggal kawin tidak boleh lebih awal dari tanggal lahir."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.penduduk.findFirst({
        where: eq(penduduk.id, pendudukId),
      });
      if (!existing) throw new ResponseError(404, "Data penduduk tidak ditemukan.");

      const nikDup = await tx.query.penduduk.findFirst({
        where: and(
          eq(penduduk.nik, body.nik.trim()),
          ne(penduduk.id, existing.id)
        ),
      });
      if (nikDup) {
        throw new ResponseError(409, `NIK ${body.nik.trim()} sudah terdaftar.`);
      }

      const hubRow = await tx.query.refHubunganKeluarga.findFirst({
        where: eq(refHubunganKeluarga.id, body.hubungan_id),
      });
      if (!hubRow) {
        throw new ResponseError(404, "Hubungan keluarga tidak ditemukan.");
      }

      if (hubRow.is_kepala) {
        const otherKepala = await tx.query.penduduk.findFirst({
          where: and(
            eq(penduduk.keluarga_id, existing.keluarga_id),
            eq(penduduk.is_kepala, true),
            ne(penduduk.id, existing.id)
          ),
        });
        if (otherKepala) {
          throw new ResponseError(
            409,
            `KK ini sudah memiliki Kepala Keluarga (${otherKepala.nama}).`
          );
        }
      }

      if (body.no_kk || body.rt_id || body.alamat || body.tgl_kk) {
        const kkUpdates: Partial<typeof keluarga.$inferInsert> = {
          diubah_pada: new Date().toISOString(),
        };
        if (body.no_kk?.trim()) {
          if (!/^\d{16}$/.test(body.no_kk.trim())) {
            throw new ResponseError(400, "Nomor KK harus tepat 16 digit angka.");
          }
          const kkDup = await tx.query.keluarga.findFirst({
            where: and(
              eq(keluarga.no_kk, body.no_kk.trim()),
              ne(keluarga.id, existing.keluarga_id)
            ),
          });
          if (kkDup) {
            throw new ResponseError(
              409,
              `Nomor KK ${body.no_kk.trim()} sudah dipakai KK lain.`
            );
          }
          kkUpdates.no_kk = body.no_kk.trim();
        }
        if (body.rt_id?.trim()) kkUpdates.rt_id = body.rt_id.trim();
        if (body.alamat?.trim()) kkUpdates.alamat = body.alamat.trim();
        if (body.tgl_kk?.trim()) kkUpdates.tgl_kk = body.tgl_kk.trim();

        await tx
          .update(keluarga)
          .set(kkUpdates)
          .where(eq(keluarga.id, existing.keluarga_id));
      }

      await tx
        .update(penduduk)
        .set({
          nik: body.nik.trim(),
          nama: body.nama.trim(),
          hubungan_id: body.hubungan_id,
          is_kepala: hubRow.is_kepala,
          jenis_kelamin: body.jenis_kelamin,
          tempat_lahir: body.tempat_lahir.trim(),
          tgl_lahir: body.tgl_lahir,
          status_kawin_id: body.status_kawin_id,
          tgl_kawin: tglKawin,
          agama_id: body.agama_id,
          pendidikan_id: body.pendidikan_id,
          status_sekolah: body.status_sekolah,
          pekerjaan_id: body.pekerjaan_id,
          nama_ayah: body.nama_ayah.trim(),
          nama_ibu: body.nama_ibu.trim(),
          gol_darah_id: body.gol_darah_id?.trim() || null,
          etnis_id: body.etnis_id?.trim() || null,
          disabilitas_id: body.disabilitas_id?.trim() || null,
          kewarganegaraan: body.kewarganegaraan ?? existing.kewarganegaraan,
          tgl_mulai_tinggal: body.tgl_mulai_tinggal?.trim() || null,
          tgl_pindah: body.tgl_pindah?.trim() || null,
          tgl_update: today,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(penduduk.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "penduduk",
        entitas_id: existing.id,
        keterangan: `Mengubah data penduduk "${body.nama.trim()}"`,
      });
    });

    const listRes = await KependudukanService.listPenduduk(
      { all: "true" },
      actor.role_kode
    );
    return listRes.data.find((p) => p.id === pendudukId)!;
  }

  static async removePenduduk(pendudukId: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.penduduk.findFirst({
        where: eq(penduduk.id, pendudukId),
      });
      if (!existing) throw new ResponseError(404, "Data penduduk tidak ditemukan.");

      await tx.delete(penduduk).where(eq(penduduk.id, existing.id));

      const remaining = await tx
        .select({ id: penduduk.id })
        .from(penduduk)
        .where(eq(penduduk.keluarga_id, existing.keluarga_id))
        .limit(1);
      if (remaining.length === 0) {
        await tx
          .delete(keluarga)
          .where(eq(keluarga.id, existing.keluarga_id));
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "penduduk",
        entitas_id: existing.id,
        keterangan: `Menghapus koreksi data penduduk "${existing.nama}"`,
      });
    });
  }

  static async listSementara(
    query: PendudukSementaraQuery,
    actorRole: RoleCode | string
  ): Promise<PendudukSementaraResponse[]> {
    const [rows, rtRows, rwRows, kawinRows, agamaRows, pendRows, pekRows] =
      await Promise.all([
        db
          .select()
          .from(pendudukSementara)
          .orderBy(desc(pendudukSementara.mulai_tinggal)),
        db.select().from(rt),
        db.select().from(rw),
        db.select().from(refStatusKawin),
        db.select().from(refAgama),
        db.select().from(refPendidikan),
        db.select().from(refPekerjaan),
      ]);

    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const kawinMap = new Map(kawinRows.map((s) => [s.id, s.nama]));
    const agamaMap = new Map(agamaRows.map((a) => [a.id, a.nama]));
    const pendMap = new Map(pendRows.map((p) => [p.id, p.nama]));
    const pekMap = new Map(pekRows.map((p) => [p.id, p.nama]));

    const qLower = query.q?.trim().toLowerCase() ?? "";

    return rows
      .map((s) => {
        const rtObj = rtMap.get(s.rt_id);
        const rwObj = rtObj ? rwMap.get(rtObj.rw_id) : undefined;
        return {
          id: s.id,
          nik: s.nik ? maskNikIfNeeded(s.nik, actorRole) : null,
          nama: s.nama,
          jenis_kelamin: s.jenis_kelamin as "L" | "P",
          tempat_lahir: s.tempat_lahir,
          tgl_lahir: s.tgl_lahir,
          status_kawin_id: s.status_kawin_id,
          status_kawin_nama: kawinMap.get(s.status_kawin_id) ?? "-",
          agama_id: s.agama_id,
          agama_nama: agamaMap.get(s.agama_id) ?? "-",
          pendidikan_id: s.pendidikan_id,
          pendidikan_nama: pendMap.get(s.pendidikan_id) ?? "-",
          pekerjaan_id: s.pekerjaan_id,
          pekerjaan_nama: pekMap.get(s.pekerjaan_id) ?? "-",
          kedudukan: s.kedudukan,
          asal_daerah: s.asal_daerah,
          kategori_asal: (s.kategori_asal ??
            "DALAM_KOTA") as PendudukSementaraResponse["kategori_asal"],
          rw_id: rwObj?.id ?? "",
          rw_no: rwObj?.no ?? "-",
          rt_id: s.rt_id,
          rt_no: rtObj?.no ?? "-",
          alamat_tujuan: s.alamat_tujuan,
          mulai_tinggal: s.mulai_tinggal,
          selesai_tinggal: s.selesai_tinggal,
          maksud_tujuan: s.maksud_tujuan,
          dokumentasi_url: s.dokumentasi_url,
          kontak: s.kontak,
          dibuat_pada: s.dibuat_pada,
          diubah_pada: s.diubah_pada,
          _rawNik: s.nik ?? "",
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
          const hay = `${item.nama} ${item._rawNik} ${item.asal_daerah} ${item.alamat_tujuan} ${item.maksud_tujuan}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .map(({ _rawNik: _, ...rest }) => rest);
  }

  static async createSementara(
    body: UpsertPendudukSementaraBody,
    actor: UserRow
  ): Promise<PendudukSementaraResponse> {
    const cleanNik = body.nik?.trim() || null;
    if (cleanNik && !/^\d{16}$/.test(cleanNik)) {
      throw new ResponseError(
        400,
        "NIK penduduk sementara (jika diisi) harus 16 digit angka."
      );
    }
    const today = todayJakarta();
    if (body.tgl_lahir > today) {
      throw new ResponseError(
        400,
        "Tanggal lahir tidak boleh melebihi tanggal hari ini."
      );
    }
    if (body.mulai_tinggal < body.tgl_lahir) {
      throw new ResponseError(
        400,
        "Tanggal mulai tinggal tidak boleh lebih awal dari tanggal lahir."
      );
    }
    const selesai = body.selesai_tinggal?.trim() || null;
    if (selesai && selesai < body.mulai_tinggal) {
      throw new ResponseError(
        400,
        "Tanggal selesai tinggal tidak boleh lebih awal dari mulai tinggal."
      );
    }

    const createdId = await db.transaction(async (tx) => {
      const [saved] = await tx
        .insert(pendudukSementara)
        .values({
          nik: cleanNik,
          nama: body.nama.trim(),
          jenis_kelamin: body.jenis_kelamin,
          tempat_lahir: body.tempat_lahir.trim(),
          tgl_lahir: body.tgl_lahir,
          status_kawin_id: body.status_kawin_id,
          agama_id: body.agama_id,
          pendidikan_id: body.pendidikan_id,
          pekerjaan_id: body.pekerjaan_id,
          kedudukan: body.kedudukan.trim() || "Penduduk Sementara",
          asal_daerah: body.asal_daerah.trim(),
          kategori_asal: body.kategori_asal,
          rt_id: body.rt_id,
          alamat_tujuan: body.alamat_tujuan.trim(),
          mulai_tinggal: body.mulai_tinggal,
          selesai_tinggal: selesai,
          maksud_tujuan: body.maksud_tujuan.trim(),
          dokumentasi_url: body.dokumentasi_url?.trim() || null,
          kontak: body.kontak.trim() || "-",
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "penduduk_sementara",
        entitas_id: saved!.id,
        keterangan: `Menambah penduduk sementara "${saved!.nama}" dari ${saved!.asal_daerah}`,
      });

      return saved!.id;
    });

    const list = await KependudukanService.listSementara({}, actor.role_kode);
    return list.find((i) => i.id === createdId)!;
  }

  static async updateSementara(
    id: string,
    body: UpsertPendudukSementaraBody,
    actor: UserRow
  ): Promise<PendudukSementaraResponse> {
    const cleanNik = body.nik?.trim() || null;
    if (cleanNik && !/^\d{16}$/.test(cleanNik)) {
      throw new ResponseError(
        400,
        "NIK penduduk sementara (jika diisi) harus 16 digit angka."
      );
    }
    const today = todayJakarta();
    if (body.tgl_lahir > today) {
      throw new ResponseError(
        400,
        "Tanggal lahir tidak boleh melebihi tanggal hari ini."
      );
    }
    if (body.mulai_tinggal < body.tgl_lahir) {
      throw new ResponseError(
        400,
        "Tanggal mulai tinggal tidak boleh lebih awal dari tanggal lahir."
      );
    }
    const selesai = body.selesai_tinggal?.trim() || null;
    if (selesai && selesai < body.mulai_tinggal) {
      throw new ResponseError(
        400,
        "Tanggal selesai tinggal tidak boleh lebih awal dari mulai tinggal."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.pendudukSementara.findFirst({
        where: eq(pendudukSementara.id, id),
      });
      if (!existing) {
        throw new ResponseError(404, "Penduduk sementara tidak ditemukan.");
      }

      await tx
        .update(pendudukSementara)
        .set({
          nik: cleanNik,
          nama: body.nama.trim(),
          jenis_kelamin: body.jenis_kelamin,
          tempat_lahir: body.tempat_lahir.trim(),
          tgl_lahir: body.tgl_lahir,
          status_kawin_id: body.status_kawin_id,
          agama_id: body.agama_id,
          pendidikan_id: body.pendidikan_id,
          pekerjaan_id: body.pekerjaan_id,
          kedudukan: body.kedudukan.trim() || "Penduduk Sementara",
          asal_daerah: body.asal_daerah.trim(),
          kategori_asal: body.kategori_asal,
          rt_id: body.rt_id,
          alamat_tujuan: body.alamat_tujuan.trim(),
          mulai_tinggal: body.mulai_tinggal,
          selesai_tinggal: selesai,
          maksud_tujuan: body.maksud_tujuan.trim(),
          dokumentasi_url: body.dokumentasi_url?.trim() || null,
          kontak: body.kontak.trim() || "-",
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(pendudukSementara.id, id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "penduduk_sementara",
        entitas_id: id,
        keterangan: `Mengubah penduduk sementara "${body.nama.trim()}"`,
      });
    });

    const list = await KependudukanService.listSementara({}, actor.role_kode);
    return list.find((i) => i.id === id)!;
  }

  static async removeSementara(id: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.pendudukSementara.findFirst({
        where: eq(pendudukSementara.id, id),
      });
      if (!existing) {
        throw new ResponseError(404, "Penduduk sementara tidak ditemukan.");
      }
      await tx.delete(pendudukSementara).where(eq(pendudukSementara.id, id));
      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "penduduk_sementara",
        entitas_id: id,
        keterangan: `Menghapus penduduk sementara "${existing.nama}"`,
      });
    });
  }

  static async listMutasi(
    query: MutasiQuery,
    actorRole: RoleCode | string
  ): Promise<MutasiResponse[]> {
    const [
      mutRows,
      wargaRows,
      rtRows,
      rwRows,
      kawinRows,
      agamaRows,
      pendRows,
      pekRows,
      hubRows,
    ] = await Promise.all([
      db
        .select()
        .from(mutasiPenduduk)
        .orderBy(desc(mutasiPenduduk.tgl_perubahan), desc(mutasiPenduduk.dibuat_pada)),
      db.select().from(penduduk),
      db.select().from(rt),
      db.select().from(rw),
      db.select().from(refStatusKawin),
      db.select().from(refAgama),
      db.select().from(refPendidikan),
      db.select().from(refPekerjaan),
      db.select().from(refHubunganKeluarga),
    ]);

    const wargaMap = new Map(wargaRows.map((w) => [w.id, w]));
    const rtMap = new Map(rtRows.map((r) => [r.id, r]));
    const rwMap = new Map(rwRows.map((r) => [r.id, r]));
    const kawinMap = new Map(kawinRows.map((s) => [s.id, s.nama]));
    const agamaMap = new Map(agamaRows.map((a) => [a.id, a.nama]));
    const pendMap = new Map(pendRows.map((p) => [p.id, p.nama]));
    const pekMap = new Map(pekRows.map((p) => [p.id, p.nama]));
    const hubMap = new Map(hubRows.map((h) => [h.id, h.nama]));

    const qLower = query.q?.trim().toLowerCase() ?? "";

    return mutRows
      .map((m) => {
        const w = wargaMap.get(m.penduduk_id);
        const rtObj = rtMap.get(m.rt_id);
        const rwObj = rtObj ? rwMap.get(rtObj.rw_id) : undefined;
        return {
          id: m.id,
          penduduk_id: m.penduduk_id,
          nik: w ? maskNikIfNeeded(w.nik, actorRole) : "****************",
          nama: w?.nama ?? "-",
          jenis_kelamin: (w?.jenis_kelamin ?? "L") as "L" | "P",
          tempat_lahir: w?.tempat_lahir ?? "-",
          tgl_lahir: w?.tgl_lahir ?? "",
          status_kawin_nama: w ? kawinMap.get(w.status_kawin_id) ?? "-" : "-",
          agama_nama: w ? agamaMap.get(w.agama_id) ?? "-" : "-",
          pendidikan_nama: w ? pendMap.get(w.pendidikan_id) ?? "-" : "-",
          pekerjaan_nama: w ? pekMap.get(w.pekerjaan_id) ?? "-" : "-",
          hubungan_nama: w ? hubMap.get(w.hubungan_id) ?? "-" : "-",
          rw_id: rwObj?.id ?? "",
          rw_no: rwObj?.no ?? "-",
          rt_id: m.rt_id,
          rt_no: rtObj?.no ?? "-",
          alamat: m.alamat,
          jenis: m.jenis as MutasiResponse["jenis"],
          tgl_perubahan: m.tgl_perubahan,
          keterangan: m.keterangan,
          dibuat_pada: m.dibuat_pada,
          _rawNik: w?.nik ?? "",
        };
      })
      .filter((item) => {
        if (query.jenis && query.jenis !== "ALL" && item.jenis !== query.jenis) {
          return false;
        }
        if (query.rw_id?.trim() && item.rw_id !== query.rw_id.trim()) {
          return false;
        }
        if (query.rt_id?.trim() && item.rt_id !== query.rt_id.trim()) {
          return false;
        }
        if (qLower) {
          const hay = `${item.nama} ${item._rawNik} ${item.alamat} ${item.jenis} ${item.keterangan ?? ""}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .map(({ _rawNik: _, ...rest }) => rest);
  }

  static async createMutasi(
    body: CreateMutasiBody,
    actor: UserRow
  ): Promise<MutasiResponse> {
    const createdId = await db.transaction(async (tx) => {
      let targetPendudukId = "";
      let targetRtId = "";
      let targetAlamat = "";

      if (body.jenis === "MATI" || body.jenis === "PINDAH") {
        const pid = body.penduduk_id?.trim() ?? "";
        if (!pid) {
          throw new ResponseError(400, "Penduduk aktif wajib dipilih.");
        }
        const warga = await tx.query.penduduk.findFirst({
          where: eq(penduduk.id, pid),
        });
        if (!warga) throw new ResponseError(404, "Penduduk tidak ditemukan.");
        if (warga.status_penduduk !== "AKTIF") {
          throw new ResponseError(
            422,
            `Penduduk berstatus ${warga.status_penduduk} tidak dapat dimutasi ${body.jenis}.`
          );
        }
        const kkRow = await tx.query.keluarga.findFirst({
          where: eq(keluarga.id, warga.keluarga_id),
        });
        targetPendudukId = warga.id;
        targetRtId = kkRow!.rt_id;
        targetAlamat = kkRow!.alamat;

        const nextStatus = body.jenis === "MATI" ? "MENINGGAL" : "PINDAH";
        if (body.jenis === "PINDAH" && body.tgl_perubahan < warga.tgl_lahir) {
          throw new ResponseError(
            400,
            "Tanggal pindah tidak boleh lebih awal dari tanggal lahir."
          );
        }
        await tx
          .update(penduduk)
          .set({
            status_penduduk: nextStatus,
            tgl_pindah: body.jenis === "PINDAH" ? body.tgl_perubahan : warga.tgl_pindah,
            tgl_update: todayJakarta(),
            diubah_pada: new Date().toISOString(),
          })
          .where(eq(penduduk.id, warga.id));
      } else {
        // LAHIR atau DATANG -> buat penduduk AKTIF baru di KK tujuan
        const kkId = body.keluarga_id?.trim() ?? "";
        const nik = body.nik?.trim() ?? "";
        const nama = body.nama?.trim() ?? "";
        if (!kkId || !/^\d{16}$/.test(nik) || !nama) {
          throw new ResponseError(
            400,
            "Kartu Keluarga tujuan, NIK (16 digit), dan nama lengkap wajib diisi."
          );
        }

        const kkRow = await tx.query.keluarga.findFirst({
          where: eq(keluarga.id, kkId),
        });
        if (!kkRow) {
          throw new ResponseError(404, "Kartu Keluarga tujuan tidak ditemukan.");
        }

        const dupNik = await tx.query.penduduk.findFirst({
          where: eq(penduduk.nik, nik),
        });
        if (dupNik) {
          throw new ResponseError(409, `NIK ${nik} sudah terdaftar.`);
        }

        const tglLahir =
          body.jenis === "LAHIR"
            ? body.tgl_perubahan
            : body.tgl_lahir?.trim() || body.tgl_perubahan;
        if (tglLahir > todayJakarta()) {
          throw new ResponseError(
            400,
            "Tanggal lahir tidak boleh melebihi hari ini."
          );
        }

        if (
          !body.hubungan_id ||
          !body.jenis_kelamin ||
          !body.tempat_lahir?.trim() ||
          !body.status_kawin_id ||
          !body.agama_id ||
          !body.pendidikan_id ||
          !body.pekerjaan_id ||
          !body.nama_ayah?.trim() ||
          !body.nama_ibu?.trim()
        ) {
          throw new ResponseError(
            400,
            "Biodata penduduk baru (hubungan, JK, TTL, agama, pendidikan, pekerjaan, orang tua) wajib lengkap."
          );
        }

        const hubRow = await tx.query.refHubunganKeluarga.findFirst({
          where: eq(refHubunganKeluarga.id, body.hubungan_id),
        });
        if (!hubRow) {
          throw new ResponseError(404, "Hubungan keluarga tidak ditemukan.");
        }
        if (hubRow.is_kepala) {
          const existingKepala = await tx.query.penduduk.findFirst({
            where: and(
              eq(penduduk.keluarga_id, kkRow.id),
              eq(penduduk.is_kepala, true)
            ),
          });
          if (existingKepala) {
            throw new ResponseError(
              409,
              `KK ${kkRow.no_kk} sudah memiliki Kepala Keluarga (${existingKepala.nama}).`
            );
          }
        }

        const [maxUrutRow] = await tx
          .select({ maxUrut: max(penduduk.no_urut) })
          .from(penduduk)
          .where(eq(penduduk.keluarga_id, kkRow.id));

        const [newWarga] = await tx
          .insert(penduduk)
          .values({
            nik,
            keluarga_id: kkRow.id,
            no_urut: Number(maxUrutRow?.maxUrut ?? 0) + 1,
            nama,
            hubungan_id: hubRow.id,
            is_kepala: hubRow.is_kepala,
            jenis_kelamin: body.jenis_kelamin,
            tempat_lahir: body.tempat_lahir.trim(),
            tgl_lahir: tglLahir,
            status_kawin_id: body.status_kawin_id,
            agama_id: body.agama_id,
            pendidikan_id: body.pendidikan_id,
            status_sekolah: "TIDAK_BELUM",
            pekerjaan_id: body.pekerjaan_id,
            nama_ayah: body.nama_ayah.trim(),
            nama_ibu: body.nama_ibu.trim(),
            kewarganegaraan: "WNI",
            tgl_mulai_tinggal: body.tgl_perubahan,
            status_penduduk: "AKTIF",
            tgl_update: todayJakarta(),
          })
          .returning();

        targetPendudukId = newWarga!.id;
        targetRtId = kkRow.rt_id;
        targetAlamat = kkRow.alamat;
      }

      const [mutSaved] = await tx
        .insert(mutasiPenduduk)
        .values({
          penduduk_id: targetPendudukId,
          jenis: body.jenis,
          tgl_perubahan: body.tgl_perubahan,
          rt_id: targetRtId,
          alamat: targetAlamat,
          keterangan: body.keterangan?.trim() || null,
          dibuat_oleh: actor.id,
        })
        .returning();

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "mutasi_penduduk",
        entitas_id: mutSaved!.id,
        keterangan: `Mencatat mutasi LAMPID ${body.jenis} pada ${body.tgl_perubahan}`,
      });

      return mutSaved!.id;
    });

    const list = await KependudukanService.listMutasi({}, actor.role_kode);
    return list.find((m) => m.id === createdId)!;
  }

  static async removeMutasi(mutasiId: string, actor: UserRow): Promise<void> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.mutasiPenduduk.findFirst({
        where: eq(mutasiPenduduk.id, mutasiId),
      });
      if (!existing) {
        throw new ResponseError(404, "Catatan mutasi tidak ditemukan.");
      }

      await tx.delete(mutasiPenduduk).where(eq(mutasiPenduduk.id, mutasiId));

      if (existing.jenis === "MATI" || existing.jenis === "PINDAH") {
        await tx
          .update(penduduk)
          .set({
            status_penduduk: "AKTIF",
            tgl_pindah: existing.jenis === "PINDAH" ? null : undefined,
            tgl_update: todayJakarta(),
            diubah_pada: new Date().toISOString(),
          })
          .where(eq(penduduk.id, existing.penduduk_id));
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "HAPUS",
        entitas: "mutasi_penduduk",
        entitas_id: mutasiId,
        keterangan: `Menghapus koreksi mutasi ${existing.jenis} (${existing.tgl_perubahan})`,
      });
    });
  }
}
