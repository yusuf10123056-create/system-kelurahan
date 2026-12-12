import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  max,
  type SQL,
} from "drizzle-orm";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { db } from "../application/database";
import type { RoleCode } from "../application/permissions";
import { ResponseError } from "../error/response-error";
import type {
  CreateIndikatorBody,
  CreatePeriodeBody,
  IndikatorKatalogResponse,
  PotensiKatalogQuery,
  PotensiNilaiBundleResponse,
  PotensiNilaiQuery,
  PotensiPeriodeResponse,
  UpdateIndikatorBody,
  UpsertPotensiNilaiBody,
} from "../models/potensi-model";
import {
  auditLog,
  indikator,
  indikatorKomponen,
  indikatorOpsi,
  linmas,
  pengurus,
  potensiBab,
  potensiNilai,
  potensiPeriode,
  potensiSubbab,
  rt,
  skKepengurusan,
  users,
} from "../schema";

type UserRow = typeof users.$inferSelect;
type DbOrTx = Pick<typeof db, "query" | "select" | "insert" | "update" | "delete">;

interface KatalogSeedJson {
  babs: Array<{ kode: string; nama: string; urutan: number }>;
  subbabs: Array<{
    kode: string;
    bab_kode: string;
    nama: string;
    owner_role_kode: string;
    urutan: number;
  }>;
  indikators: Array<{
    kode: string;
    subbab_kode: string;
    label: string;
    satuan: string;
    tipe_input: string;
    sumber: string;
    urutan: number;
    komponen: Array<{ kode: string; label: string; urutan: number }>;
    opsi: Array<{ nilai: string; urutan: number }>;
  }>;
}

const DEFAULT_BAB_BY_PREFIX: Record<string, { kode: string; nama: string; urutan: number }> = {
  I: { kode: "I", nama: "I. Kelembagaan", urutan: 1 },
  II: { kode: "II", nama: "II. Wilayah & Lingkungan", urutan: 2 },
  IV: { kode: "IV", nama: "IV. Prasarana & Sarana", urutan: 3 },
};

export class PotensiService {
  static async listPeriode(): Promise<PotensiPeriodeResponse[]> {
    const rows = await db
      .select({
        p: potensiPeriode,
        lockerName: users.nama_lengkap,
      })
      .from(potensiPeriode)
      .leftJoin(users, eq(potensiPeriode.dikunci_oleh, users.id))
      .orderBy(desc(potensiPeriode.tahun), desc(potensiPeriode.semester));

    const activeRtRows = await db
      .select({ id: rt.id })
      .from(rt)
      .where(eq(rt.aktif, true));
    const activeRtIds = new Set(activeRtRows.map((r) => r.id));

    const activeIndRows = await db
      .select({ id: indikator.id })
      .from(indikator)
      .where(and(eq(indikator.aktif, true), eq(indikator.sumber, "INPUT")));
    const activeIndIds = new Set(activeIndRows.map((i) => i.id));

    const totalSlots = activeRtIds.size * activeIndIds.size;
    const filledMap = new Map<string, Set<string>>();

    if (rows.length > 0 && totalSlots > 0) {
      const nilaiRows = await db
        .select({
          periode_id: potensiNilai.periode_id,
          rt_id: potensiNilai.rt_id,
          indikator_id: potensiNilai.indikator_id,
        })
        .from(potensiNilai);

      for (const n of nilaiRows) {
        if (!activeRtIds.has(n.rt_id) || !activeIndIds.has(n.indikator_id)) {
          continue;
        }
        const set = filledMap.get(n.periode_id) ?? new Set<string>();
        set.add(`${n.rt_id}::${n.indikator_id}`);
        filledMap.set(n.periode_id, set);
      }
    }

    return rows.map(({ p, lockerName }) => {
      const filledSlots = filledMap.get(p.id)?.size ?? 0;
      const persen =
        totalSlots > 0
          ? Math.min(100, Math.round((filledSlots / totalSlots) * 100))
          : 0;

      return {
        id: p.id,
        tahun: p.tahun,
        semester: p.semester as 1 | 2,
        status: p.status as "TERBUKA" | "DIKUNCI",
        dikunci_oleh: p.dikunci_oleh,
        dikunci_oleh_nama: lockerName ?? null,
        dikunci_pada: p.dikunci_pada,
        filled_slots: filledSlots,
        total_slots: totalSlots,
        persen,
        dibuat_pada: p.dibuat_pada,
        diubah_pada: p.diubah_pada,
      };
    });
  }

  static async createPeriode(
    body: CreatePeriodeBody,
    actor: UserRow
  ): Promise<PotensiPeriodeResponse> {
    const tahun = Math.floor(body.tahun);
    const semester = body.semester;
    if (!Number.isInteger(tahun) || tahun < 2020 || tahun > 2100) {
      throw new ResponseError(400, "Tahun periode tidak valid.");
    }

    const createdId = await db.transaction(async (tx) => {
      const duplicate = await tx.query.potensiPeriode.findFirst({
        where: and(
          eq(potensiPeriode.tahun, tahun),
          eq(potensiPeriode.semester, semester)
        ),
      });
      if (duplicate) {
        throw new ResponseError(
          409,
          `Periode Tahun ${tahun} Semester ${semester} sudah ada.`
        );
      }

      const [prevPeriode] = await tx
        .select()
        .from(potensiPeriode)
        .orderBy(desc(potensiPeriode.tahun), desc(potensiPeriode.semester))
        .limit(1);

      const [saved] = await tx
        .insert(potensiPeriode)
        .values({
          tahun,
          semester,
          status: "TERBUKA",
          dikunci_oleh: null,
          dikunci_pada: null,
        })
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal membuka periode potensi baru.");
      }

      let copiedCount = 0;
      if (body.salin_dari_sebelumnya !== false && prevPeriode) {
        const prevValues = await tx
          .select()
          .from(potensiNilai)
          .where(eq(potensiNilai.periode_id, prevPeriode.id));

        if (prevValues.length > 0) {
          await tx.insert(potensiNilai).values(
            prevValues.map((v) => ({
              periode_id: saved.id,
              rt_id: v.rt_id,
              indikator_id: v.indikator_id,
              komponen_id: v.komponen_id,
              nilai_num: v.nilai_num,
              nilai_text: v.nilai_text,
              diubah_oleh: actor.id,
            }))
          );
          copiedCount = prevValues.length;
        }
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "potensi_periode",
        entitas_id: saved.id,
        keterangan:
          copiedCount > 0
            ? `Membuka Periode Potensi ${tahun} Semester ${semester} (menyalin ${copiedCount} nilai)`
            : `Membuka Periode Potensi ${tahun} Semester ${semester}`,
      });

      return saved.id;
    });

    const all = await PotensiService.listPeriode();
    return all.find((p) => p.id === createdId)!;
  }

  static async setPeriodeStatus(
    periodeId: string,
    nextStatus: "TERBUKA" | "DIKUNCI",
    actor: UserRow
  ): Promise<PotensiPeriodeResponse> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.potensiPeriode.findFirst({
        where: eq(potensiPeriode.id, periodeId),
      });
      if (!existing) {
        throw new ResponseError(404, "Periode potensi tidak ditemukan.");
      }

      const nowIso = new Date().toISOString();
      await tx
        .update(potensiPeriode)
        .set({
          status: nextStatus,
          dikunci_oleh: nextStatus === "DIKUNCI" ? actor.id : null,
          dikunci_pada: nextStatus === "DIKUNCI" ? nowIso : null,
          diubah_pada: nowIso,
        })
        .where(eq(potensiPeriode.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "potensi_periode",
        entitas_id: existing.id,
        keterangan: `${nextStatus === "DIKUNCI" ? "Mengunci" : "Membuka kembali"} Periode Potensi ${existing.tahun} Sem ${existing.semester}`,
      });
    });

    const all = await PotensiService.listPeriode();
    return all.find((p) => p.id === periodeId)!;
  }

  static async listKatalog(
    query?: PotensiKatalogQuery
  ): Promise<IndikatorKatalogResponse[]> {
    const filters: SQL[] = [];
    if (query?.include_nonaktif !== "true") {
      filters.push(eq(indikator.aktif, true));
    }
    if (query?.owner_seksi && query.owner_seksi !== "ALL") {
      filters.push(eq(potensiSubbab.owner_role_kode, query.owner_seksi));
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const rows = await db
      .select({
        ind: indikator,
        sub: potensiSubbab,
        bab: potensiBab,
      })
      .from(indikator)
      .innerJoin(potensiSubbab, eq(indikator.subbab_kode, potensiSubbab.kode))
      .innerJoin(potensiBab, eq(potensiSubbab.bab_kode, potensiBab.kode))
      .where(whereClause)
      .orderBy(asc(indikator.urutan), asc(indikator.kode));

    const komponens = await db
      .select()
      .from(indikatorKomponen)
      .orderBy(asc(indikatorKomponen.urutan));
    const opsis = await db
      .select()
      .from(indikatorOpsi)
      .orderBy(asc(indikatorOpsi.urutan));

    const kompMap = new Map<string, string[]>();
    for (const k of komponens) {
      const list = kompMap.get(k.indikator_id) ?? [];
      list.push(k.kode);
      kompMap.set(k.indikator_id, list);
    }

    const opsiMap = new Map<string, string[]>();
    for (const o of opsis) {
      const list = opsiMap.get(o.indikator_id) ?? [];
      list.push(o.nilai);
      opsiMap.set(o.indikator_id, list);
    }

    const qLower = query?.q?.trim().toLowerCase() ?? "";

    return rows
      .map(({ ind, sub, bab }) => ({
        id: ind.id,
        kode: ind.kode,
        bab: bab.nama,
        subbab: sub.nama,
        subbab_kode: sub.kode,
        label: ind.label,
        satuan: ind.satuan,
        tipe_input: ind.tipe_input as "NUMBER" | "ENUM" | "TEXT",
        opsi_enum: opsiMap.get(ind.id) ?? [],
        komponen: kompMap.get(ind.id) ?? [],
        owner_seksi: sub.owner_role_kode as RoleCode,
        sumber: ind.sumber as "INPUT" | "TURUNAN",
        urutan: ind.urutan,
        aktif: ind.aktif,
      }))
      .filter((item) => {
        if (!qLower) return true;
        return `${item.kode} ${item.subbab} ${item.label} ${item.owner_seksi}`
          .toLowerCase()
          .includes(qLower);
      });
  }

  private static async resolveSubbabKode(
    tx: DbOrTx,
    subbabNamaInput: string,
    ownerSeksi: RoleCode,
    babInput?: string
  ): Promise<string> {
    const subbabNama = subbabNamaInput.trim();
    const subLower = subbabNama.toLowerCase();
    const existingSubbabs = await tx
      .select()
      .from(potensiSubbab)
      .orderBy(asc(potensiSubbab.urutan));

    const matchedByName = existingSubbabs.find(
      (s) =>
        s.nama.trim().toLowerCase() === subLower &&
        s.owner_role_kode === ownerSeksi
    );
    if (matchedByName) {
      return matchedByName.kode;
    }

    const prefixToken = subbabNama.split(/\s+/)[0]?.toUpperCase() ?? "";
    const matchedByPrefix = existingSubbabs.find(
      (s) =>
        s.kode.toUpperCase() === prefixToken &&
        s.owner_role_kode === ownerSeksi
    );
    if (matchedByPrefix) {
      return matchedByPrefix.kode;
    }

    const upperBab = (babInput ?? subbabNama).trim().toUpperCase();
    const babPrefix = upperBab.startsWith("IV")
      ? "IV"
      : upperBab.startsWith("II")
        ? "II"
        : "I";
    const babMeta = DEFAULT_BAB_BY_PREFIX[babPrefix]!;

    await tx
      .insert(potensiBab)
      .values({
        kode: babMeta.kode,
        nama: babMeta.nama,
        urutan: babMeta.urutan,
      })
      .onConflictDoNothing();

    const existingCodes = new Set(
      existingSubbabs.map((s) => s.kode.toUpperCase())
    );
    const baseSlug =
      prefixToken && prefixToken.length <= 16 && /^[IVX]+\.[A-Z0-9-]+$/.test(prefixToken)
        ? `${prefixToken}-${ownerSeksi.replace("KASI_", "")}`
        : `C-${ownerSeksi.replace("KASI_", "")}`;

    let candidate = baseSlug.slice(0, 32);
    let idx = 1;
    while (existingCodes.has(candidate.toUpperCase())) {
      candidate = `${baseSlug.slice(0, 27)}-${idx}`;
      idx += 1;
    }

    await tx.insert(potensiSubbab).values({
      kode: candidate,
      bab_kode: babMeta.kode,
      nama: subbabNama,
      owner_role_kode: ownerSeksi,
      urutan: existingSubbabs.length + 1,
    });

    return candidate;
  }

  static async createIndikator(
    body: CreateIndikatorBody,
    actor: UserRow
  ): Promise<IndikatorKatalogResponse> {
    const cleanKode = body.kode.trim().toUpperCase();
    const subbabNama = body.subbab.trim();
    const label = body.label.trim();
    const satuan = body.satuan?.trim() || "unit";
    const komponen = Array.from(
      new Set(body.komponen.map((k) => k.trim()).filter(Boolean))
    );

    if (!cleanKode || !subbabNama || !label || komponen.length === 0) {
      throw new ResponseError(
        400,
        "Kode, subbab, label, dan minimal satu komponen wajib diisi."
      );
    }

    const createdId = await db.transaction(async (tx) => {
      const dup = await tx.query.indikator.findFirst({
        where: eq(indikator.kode, cleanKode),
      });
      if (dup) {
        throw new ResponseError(
          409,
          `Kode indikator ${cleanKode} sudah terdaftar.`
        );
      }

      const subbabKode = await PotensiService.resolveSubbabKode(
        tx,
        subbabNama,
        body.owner_seksi,
        body.bab
      );

      const [maxUrutan] = await tx
        .select({ maxVal: max(indikator.urutan) })
        .from(indikator);

      const [saved] = await tx
        .insert(indikator)
        .values({
          kode: cleanKode,
          subbab_kode: subbabKode,
          label,
          satuan,
          tipe_input: "NUMBER",
          sumber: "INPUT",
          urutan: Number(maxUrutan?.maxVal ?? 0) + 1,
          aktif: true,
        })
        .returning();

      if (!saved) {
        throw new ResponseError(500, "Gagal menyimpan indikator baru.");
      }

      await tx.insert(indikatorKomponen).values(
        komponen.map((k, idx) => ({
          indikator_id: saved.id,
          kode: k,
          label: k,
          urutan: idx + 1,
        }))
      );

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "indikator",
        entitas_id: saved.id,
        keterangan: `Menambah indikator ${cleanKode} (${label})`,
      });

      return saved.id;
    });

    const list = await PotensiService.listKatalog({ include_nonaktif: "true" });
    return list.find((i) => i.id === createdId)!;
  }

  static async updateIndikator(
    indikatorId: string,
    body: UpdateIndikatorBody,
    actor: UserRow
  ): Promise<IndikatorKatalogResponse> {
    const cleanKode = body.kode.trim().toUpperCase();
    const subbabNama = body.subbab.trim();
    const label = body.label.trim();
    const satuan = body.satuan?.trim() || "unit";
    const komponen = Array.from(
      new Set(body.komponen.map((k) => k.trim()).filter(Boolean))
    );

    if (!cleanKode || !subbabNama || !label || komponen.length === 0) {
      throw new ResponseError(
        400,
        "Kode, subbab, label, dan minimal satu komponen wajib diisi."
      );
    }

    await db.transaction(async (tx) => {
      const existing = await tx.query.indikator.findFirst({
        where: eq(indikator.id, indikatorId),
      });
      if (!existing) {
        throw new ResponseError(404, "Indikator tidak ditemukan.");
      }

      const dup = await tx.query.indikator.findFirst({
        where: eq(indikator.kode, cleanKode),
      });
      if (dup && dup.id !== existing.id) {
        throw new ResponseError(
          409,
          `Kode indikator ${cleanKode} sudah terdaftar.`
        );
      }

      const subbabKode = await PotensiService.resolveSubbabKode(
        tx,
        subbabNama,
        body.owner_seksi,
        body.bab
      );

      await tx
        .update(indikator)
        .set({
          kode: cleanKode,
          subbab_kode: subbabKode,
          label,
          satuan,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(indikator.id, existing.id));

      const existingKomps = await tx
        .select()
        .from(indikatorKomponen)
        .where(eq(indikatorKomponen.indikator_id, existing.id));

      const existingByKode = new Map(existingKomps.map((k) => [k.kode, k]));
      const nextKodeSet = new Set(komponen);

      const toDeleteIds = existingKomps
        .filter((k) => !nextKodeSet.has(k.kode))
        .map((k) => k.id);

      if (toDeleteIds.length > 0) {
        const used = await tx
          .select({ id: potensiNilai.id })
          .from(potensiNilai)
          .where(inArray(potensiNilai.komponen_id, toDeleteIds))
          .limit(1);

        if (used.length > 0) {
          throw new ResponseError(
            409,
            "Komponen yang sudah memiliki data nilai potensi tidak dapat dihapus."
          );
        }

        await tx
          .delete(indikatorKomponen)
          .where(inArray(indikatorKomponen.id, toDeleteIds));
      }

      for (let i = 0; i < komponen.length; i++) {
        const k = komponen[i]!;
        const match = existingByKode.get(k);
        if (match) {
          await tx
            .update(indikatorKomponen)
            .set({ urutan: i + 1 })
            .where(eq(indikatorKomponen.id, match.id));
        } else {
          await tx.insert(indikatorKomponen).values({
            indikator_id: existing.id,
            kode: k,
            label: k,
            urutan: i + 1,
          });
        }
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "UBAH",
        entitas: "indikator",
        entitas_id: existing.id,
        keterangan: `Mengubah indikator ${cleanKode}`,
      });
    });

    const list = await PotensiService.listKatalog({ include_nonaktif: "true" });
    return list.find((i) => i.id === indikatorId)!;
  }

  static async toggleIndikatorStatus(
    indikatorId: string,
    aktif: boolean,
    actor: UserRow
  ): Promise<IndikatorKatalogResponse> {
    await db.transaction(async (tx) => {
      const existing = await tx.query.indikator.findFirst({
        where: eq(indikator.id, indikatorId),
      });
      if (!existing) {
        throw new ResponseError(404, "Indikator tidak ditemukan.");
      }

      await tx
        .update(indikator)
        .set({
          aktif,
          diubah_pada: new Date().toISOString(),
        })
        .where(eq(indikator.id, existing.id));

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: aktif ? "UBAH" : "NONAKTIF",
        entitas: "indikator",
        entitas_id: existing.id,
        keterangan: `${aktif ? "Mengaktifkan" : "Menonaktifkan"} indikator ${existing.kode}`,
      });
    });

    const list = await PotensiService.listKatalog({ include_nonaktif: "true" });
    return list.find((i) => i.id === indikatorId)!;
  }

  static async seedKatalogStandar(
    actor: UserRow
  ): Promise<{ added: number; skipped: number }> {
    const katalogPath = resolve(
      import.meta.dir,
      "../seeder/data/katalog.json"
    );
    const raw = JSON.parse(readFileSync(katalogPath, "utf-8")) as KatalogSeedJson;

    return db.transaction(async (tx) => {
      for (const b of raw.babs) {
        await tx.insert(potensiBab).values(b).onConflictDoNothing();
      }
      for (const s of raw.subbabs) {
        await tx.insert(potensiSubbab).values(s).onConflictDoNothing();
      }

      const existingRows = await tx
        .select({ kode: indikator.kode })
        .from(indikator);
      const existingKode = new Set(
        existingRows.map((r) => r.kode.toUpperCase())
      );

      let added = 0;
      let skipped = 0;

      for (const item of raw.indikators) {
        if (existingKode.has(item.kode.toUpperCase())) {
          skipped += 1;
          continue;
        }

        const [saved] = await tx
          .insert(indikator)
          .values({
            kode: item.kode,
            subbab_kode: item.subbab_kode,
            label: item.label,
            satuan: item.satuan,
            tipe_input: item.tipe_input,
            sumber: item.sumber,
            urutan: item.urutan,
            aktif: true,
          })
          .returning();

        if (saved) {
          if (item.komponen.length > 0) {
            await tx.insert(indikatorKomponen).values(
              item.komponen.map((k) => ({
                indikator_id: saved.id,
                kode: k.kode,
                label: k.label,
                urutan: k.urutan,
              }))
            );
          }
          if (item.opsi.length > 0) {
            await tx.insert(indikatorOpsi).values(
              item.opsi.map((o) => ({
                indikator_id: saved.id,
                nilai: o.nilai,
                urutan: o.urutan,
              }))
            );
          }
        }

        existingKode.add(item.kode.toUpperCase());
        added += 1;
      }

      await tx.insert(auditLog).values({
        user_id: actor.id,
        pengguna: actor.nama_lengkap,
        role_kode: actor.role_kode,
        aksi: "TAMBAH",
        entitas: "indikator",
        entitas_id: null,
        keterangan: `Muat katalog indikator standar (ditambah: ${added}, dilewati: ${skipped})`,
      });

      return { added, skipped };
    });
  }

  static async getNilaiBundle(
    query: PotensiNilaiQuery
  ): Promise<PotensiNilaiBundleResponse> {
    const allPeriodes = await PotensiService.listPeriode();
    const targetPeriode = query.periode_id
      ? allPeriodes.find((p) => p.id === query.periode_id) ?? null
      : allPeriodes[0] ?? null;

    // Turunan data (always returned regardless of periode)
    const skRows = await db
      .select({ rw_id: skKepengurusan.rw_id })
      .from(skKepengurusan)
      .where(isNull(skKepengurusan.rt_id));

    const pengRwRows = await db
      .select({ rw_id: pengurus.rw_id })
      .from(pengurus)
      .where(and(eq(pengurus.aktif, true), isNull(pengurus.rt_id)));

    const pengRtRows = await db
      .select({ rw_id: pengurus.rw_id, rt_id: pengurus.rt_id })
      .from(pengurus)
      .where(and(eq(pengurus.aktif, true), isNotNull(pengurus.rt_id)));

    const linmasRows = await db
      .select({ rw_id: linmas.rw_id, rt_id: linmas.rt_id })
      .from(linmas)
      .where(eq(linmas.aktif, true));

    if (!targetPeriode) {
      return {
        periode: null,
        nilai: [],
        turunan: {
          sk_rw: skRows,
          pengurus_rw: pengRwRows,
          pengurus_rt: pengRtRows,
          linmas: linmasRows,
        },
      };
    }

    const filters: SQL[] = [eq(potensiNilai.periode_id, targetPeriode.id)];
    if (query.rt_id?.trim()) {
      filters.push(eq(potensiNilai.rt_id, query.rt_id.trim()));
    } else if (query.rw_id?.trim()) {
      filters.push(eq(rt.rw_id, query.rw_id.trim()));
    }

    const nilaiRows = await db
      .select({
        n: potensiNilai,
        rwId: rt.rw_id,
        kompKode: indikatorKomponen.kode,
      })
      .from(potensiNilai)
      .innerJoin(rt, eq(potensiNilai.rt_id, rt.id))
      .innerJoin(
        indikatorKomponen,
        eq(potensiNilai.komponen_id, indikatorKomponen.id)
      )
      .where(and(...filters));

    return {
      periode: targetPeriode,
      nilai: nilaiRows.map(({ n, rwId, kompKode }) => ({
        id: n.id,
        periode_id: n.periode_id,
        rw_id: rwId,
        rt_id: n.rt_id,
        indikator_id: n.indikator_id,
        komponen_id: n.komponen_id,
        komponen: kompKode,
        nilai_num: n.nilai_num !== null ? Number(n.nilai_num) : undefined,
        nilai_text: n.nilai_text ?? undefined,
      })),
      turunan: {
        sk_rw: skRows,
        pengurus_rw: pengRwRows,
        pengurus_rt: pengRtRows,
        linmas: linmasRows,
      },
    };
  }

  static async upsertNilai(
    body: UpsertPotensiNilaiBody,
    actor: UserRow
  ): Promise<{ cleared: boolean; id?: string }> {
    return db.transaction(async (tx) => {
      const periodeRow = await tx.query.potensiPeriode.findFirst({
        where: eq(potensiPeriode.id, body.periode_id),
      });
      if (!periodeRow) {
        throw new ResponseError(404, "Periode potensi tidak ditemukan.");
      }
      if (periodeRow.status !== "TERBUKA") {
        throw new ResponseError(
          422,
          "Periode potensi sudah DIKUNCI; nilai tidak dapat diubah."
        );
      }

      const rtRow = await tx.query.rt.findFirst({
        where: eq(rt.id, body.rt_id),
      });
      if (!rtRow) throw new ResponseError(404, "RT tidak ditemukan.");

      const indRows = await tx
        .select({ ind: indikator, sub: potensiSubbab })
        .from(indikator)
        .innerJoin(
          potensiSubbab,
          eq(indikator.subbab_kode, potensiSubbab.kode)
        )
        .where(eq(indikator.id, body.indikator_id))
        .limit(1);

      const indMeta = indRows[0];
      if (!indMeta) {
        throw new ResponseError(404, "Indikator tidak ditemukan.");
      }
      if (indMeta.ind.sumber !== "INPUT") {
        throw new ResponseError(
          422,
          "Indikator bertipe TURUNAN dihitung otomatis dan tidak dapat diisi manual."
        );
      }
      if (indMeta.sub.owner_role_kode !== actor.role_kode) {
        throw new ResponseError(
          403,
          `Indikator ${indMeta.ind.kode} merupakan kewenangan ${indMeta.sub.owner_role_kode}.`
        );
      }

      const kompRows = await tx
        .select()
        .from(indikatorKomponen)
        .where(eq(indikatorKomponen.indikator_id, indMeta.ind.id));

      const targetKomp = kompRows.find((k) => k.kode === body.komponen.trim());
      if (!targetKomp) {
        throw new ResponseError(
          404,
          `Komponen "${body.komponen}" tidak valid untuk indikator ${indMeta.ind.kode}.`
        );
      }

      const isNumber = indMeta.ind.tipe_input === "NUMBER";
      const hasNum =
        body.nilai_num !== undefined &&
        body.nilai_num !== null &&
        Number.isFinite(body.nilai_num);
      const trimmedText = body.nilai_text?.trim() ?? "";

      if ((isNumber && !hasNum) || (!isNumber && !trimmedText)) {
        await tx
          .delete(potensiNilai)
          .where(
            and(
              eq(potensiNilai.periode_id, periodeRow.id),
              eq(potensiNilai.rt_id, rtRow.id),
              eq(potensiNilai.komponen_id, targetKomp.id)
            )
          );
        return { cleared: true };
      }

      if (isNumber && body.nilai_num! < 0) {
        throw new ResponseError(400, "Nilai tidak boleh negatif.");
      }

      // Validasi baik + rusak <= jumlah untuk indikator NUMBER dengan komponen kondisi
      if (
        isNumber &&
        ["jumlah", "baik", "rusak"].includes(targetKomp.kode) &&
        kompRows.some((k) => k.kode === "jumlah") &&
        (kompRows.some((k) => k.kode === "baik") ||
          kompRows.some((k) => k.kode === "rusak"))
      ) {
        const existingVals = await tx
          .select({
            kompKode: indikatorKomponen.kode,
            nilaiNum: potensiNilai.nilai_num,
          })
          .from(potensiNilai)
          .innerJoin(
            indikatorKomponen,
            eq(potensiNilai.komponen_id, indikatorKomponen.id)
          )
          .where(
            and(
              eq(potensiNilai.periode_id, periodeRow.id),
              eq(potensiNilai.rt_id, rtRow.id),
              eq(potensiNilai.indikator_id, indMeta.ind.id)
            )
          );

        const valsByKode = new Map<string, number>();
        for (const v of existingVals) {
          if (v.nilaiNum !== null) valsByKode.set(v.kompKode, Number(v.nilaiNum));
        }
        valsByKode.set(targetKomp.kode, body.nilai_num!);

        const jml = valsByKode.get("jumlah") ?? 0;
        const baik = valsByKode.get("baik") ?? 0;
        const rusak = valsByKode.get("rusak") ?? 0;
        if (baik + rusak > jml) {
          throw new ResponseError(
            400,
            `Pada ${indMeta.ind.label}: Baik (${baik}) + Rusak (${rusak}) melebihi Jumlah (${jml}).`
          );
        }
      }

      const nowIso = new Date().toISOString();
      const [saved] = await tx
        .insert(potensiNilai)
        .values({
          periode_id: periodeRow.id,
          rt_id: rtRow.id,
          indikator_id: indMeta.ind.id,
          komponen_id: targetKomp.id,
          nilai_num: isNumber ? String(body.nilai_num) : null,
          nilai_text: !isNumber ? trimmedText : null,
          diubah_oleh: actor.id,
        })
        .onConflictDoUpdate({
          target: [
            potensiNilai.periode_id,
            potensiNilai.rt_id,
            potensiNilai.komponen_id,
          ],
          set: {
            nilai_num: isNumber ? String(body.nilai_num) : null,
            nilai_text: !isNumber ? trimmedText : null,
            diubah_oleh: actor.id,
            diubah_pada: nowIso,
          },
        })
        .returning();

      return { cleared: false, id: saved!.id };
    });
  }

  static async logPotensiAudit(
    keterangan: string,
    actor: UserRow
  ): Promise<{ ok: true }> {
    await db.insert(auditLog).values({
      user_id: actor.id,
      pengguna: actor.nama_lengkap,
      role_kode: actor.role_kode,
      aksi: "UBAH",
      entitas: "potensi_nilai",
      entitas_id: null,
      keterangan: keterangan.trim(),
    });
    return { ok: true };
  }
}
