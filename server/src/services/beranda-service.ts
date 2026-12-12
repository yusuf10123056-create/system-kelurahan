import { and, count, desc, eq } from "drizzle-orm";
import { db } from "../application/database";
import type { RoleCode } from "../application/permissions";
import {
  keluarga,
  mutasiPenduduk,
  notifikasi,
  penduduk,
  pendudukSementara,
  potensiPeriode,
  rencana,
  suratKeluar,
  suratMasuk,
} from "../schema";

export interface BerandaNotifikasiItem {
  id: string;
  role_tujuan: string;
  judul: string;
  pesan: string;
  dibaca: boolean;
  tautan: string | null;
  dibuat_pada: string;
}

export interface BerandaResponse {
  role: RoleCode;
  kpi: Record<string, string | number>;
  notifikasi: BerandaNotifikasiItem[];
}

export class BerandaService {
  static async getSummary(roleKode: RoleCode): Promise<BerandaResponse> {
    const notifRows = await db
      .select()
      .from(notifikasi)
      .where(eq(notifikasi.role_kode, roleKode))
      .orderBy(desc(notifikasi.dibuat_pada))
      .limit(5);

    const mappedNotifs: BerandaNotifikasiItem[] = notifRows.map((n) => ({
      id: n.id,
      role_tujuan: n.role_kode,
      judul: n.judul,
      pesan: n.pesan,
      dibaca: n.dibaca,
      tautan: n.tautan,
      dibuat_pada: n.dibuat_pada,
    }));

    if (roleKode === "LURAH") {
      const [rencanaWait] = await db
        .select({ total: count() })
        .from(rencana)
        .where(eq(rencana.status, "DIVERIFIKASI"));
      const [suratMasukWait] = await db
        .select({ total: count() })
        .from(suratMasuk)
        .where(eq(suratMasuk.status_disposisi, "MENUNGGU_DISPOSISI"));
      const [suratKeluarWait] = await db
        .select({ total: count() })
        .from(suratKeluar)
        .where(eq(suratKeluar.status, "MENUNGGU_PERSETUJUAN"));
      const [pendudukAktif] = await db
        .select({ total: count() })
        .from(penduduk)
        .where(eq(penduduk.status_penduduk, "AKTIF"));

      return {
        role: roleKode,
        kpi: {
          rencana_menunggu_persetujuan: Number(rencanaWait?.total ?? 0),
          surat_menunggu_disposisi: Number(suratMasukWait?.total ?? 0),
          surat_keluar_menunggu: Number(suratKeluarWait?.total ?? 0),
          total_penduduk_aktif: Number(pendudukAktif?.total ?? 0),
        },
        notifikasi: mappedNotifs,
      };
    }

    if (roleKode === "KASI_PEM") {
      const [aktifL] = await db
        .select({ total: count() })
        .from(penduduk)
        .where(
          and(
            eq(penduduk.status_penduduk, "AKTIF"),
            eq(penduduk.jenis_kelamin, "L")
          )
        );
      const [aktifP] = await db
        .select({ total: count() })
        .from(penduduk)
        .where(
          and(
            eq(penduduk.status_penduduk, "AKTIF"),
            eq(penduduk.jenis_kelamin, "P")
          )
        );
      const [kkTotal] = await db.select({ total: count() }).from(keluarga);
      const [mutasiTotal] = await db
        .select({ total: count() })
        .from(mutasiPenduduk);
      const [sementaraTotal] = await db
        .select({ total: count() })
        .from(pendudukSementara);

      const lk = Number(aktifL?.total ?? 0);
      const pr = Number(aktifP?.total ?? 0);
      return {
        role: roleKode,
        kpi: {
          penduduk_aktif_total: lk + pr,
          penduduk_aktif_l: lk,
          penduduk_aktif_p: pr,
          jumlah_kk: Number(kkTotal?.total ?? 0),
          total_mutasi: Number(mutasiTotal?.total ?? 0),
          penduduk_sementara: Number(sementaraTotal?.total ?? 0),
        },
        notifikasi: mappedNotifs,
      };
    }

    if (roleKode === "SEKEL") {
      const [rencanaWait] = await db
        .select({ total: count() })
        .from(rencana)
        .where(eq(rencana.status, "DIAJUKAN"));
      const [suratMasukWait] = await db
        .select({ total: count() })
        .from(suratMasuk)
        .where(eq(suratMasuk.status_disposisi, "MENUNGGU_DISPOSISI"));
      const [suratKeluarTotal] = await db
        .select({ total: count() })
        .from(suratKeluar);
      const activePeriode = await db.query.potensiPeriode.findFirst({
        where: eq(potensiPeriode.status, "TERBUKA"),
        orderBy: [desc(potensiPeriode.tahun), desc(potensiPeriode.semester)],
      });

      return {
        role: roleKode,
        kpi: {
          rencana_menunggu_verifikasi: Number(rencanaWait?.total ?? 0),
          surat_masuk_belum_disposisi: Number(suratMasukWait?.total ?? 0),
          surat_keluar_total: Number(suratKeluarTotal?.total ?? 0),
          periode_potensi_aktif: activePeriode
            ? `${activePeriode.tahun} Sem ${activePeriode.semester}`
            : "Belum ada",
        },
        notifikasi: mappedNotifs,
      };
    }

    if (roleKode === "KASI_EKBANG" || roleKode === "KASI_KESOS") {
      const [myTotal] = await db
        .select({ total: count() })
        .from(rencana)
        .where(eq(rencana.bidang_role_kode, roleKode));
      const [myApproved] = await db
        .select({ total: count() })
        .from(rencana)
        .where(
          and(
            eq(rencana.bidang_role_kode, roleKode),
            eq(rencana.status, "DISETUJUI")
          )
        );
      const [pendudukAktif] = await db
        .select({ total: count() })
        .from(penduduk)
        .where(eq(penduduk.status_penduduk, "AKTIF"));

      return {
        role: roleKode,
        kpi: {
          rencana_bidang: Number(myTotal?.total ?? 0),
          rencana_disetujui: Number(myApproved?.total ?? 0),
          total_penduduk_aktif: Number(pendudukAktif?.total ?? 0),
        },
        notifikasi: mappedNotifs,
      };
    }

    return {
      role: roleKode,
      kpi: {},
      notifikasi: mappedNotifs,
    };
  }
}
