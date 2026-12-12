import { relations } from "drizzle-orm";
import { roles, sessions, users } from "./akses";
import {
  bukuKejadian,
  layanan,
  linmas,
  pengurus,
  proyek,
  skKepengurusan,
} from "./administrasi";
import {
  keluarga,
  mutasiPenduduk,
  penduduk,
  pendudukSementara,
} from "./kependudukan";
import {
  refAgama,
  refDisabilitas,
  refEtnis,
  refGolDarah,
  refHubunganKeluarga,
  refJabatanPengurus,
  refJenisKejadian,
  refJenisLayanan,
  refMataPencaharian,
  refPekerjaan,
  refPendidikan,
  refSeksiKepengurusan,
  refStatusKawin,
} from "./master";
import {
  indikator,
  indikatorKomponen,
  indikatorOpsi,
  potensiBab,
  potensiNilai,
  potensiPeriode,
  potensiSubbab,
} from "./potensi";
import { rt, rw } from "./wilayah";
import {
  auditLog,
  disposisi,
  laporan,
  notifikasi,
  rencana,
  rencanaRiwayat,
  suratKeluar,
  suratMasuk,
} from "./workflow";

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
  subbabs: many(potensiSubbab),
  rencanas: many(rencana),
  disposisis: many(disposisi),
  suratKeluars: many(suratKeluar),
  laporans: many(laporan),
  notifikasis: many(notifikasi),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, {
    fields: [users.role_kode],
    references: [roles.kode],
  }),
  sessions: many(sessions),
  auditLogs: many(auditLog),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.user_id],
    references: [users.id],
  }),
}));

export const rwRelations = relations(rw, ({ many }) => ({
  rts: many(rt),
  skKepengurusans: many(skKepengurusan),
  pengurus: many(pengurus),
  linmas: many(linmas),
}));

export const rtRelations = relations(rt, ({ one, many }) => ({
  rw: one(rw, {
    fields: [rt.rw_id],
    references: [rw.id],
  }),
  keluargas: many(keluarga),
  pendudukSementaras: many(pendudukSementara),
  mutasiPenduduks: many(mutasiPenduduk),
  layanans: many(layanan),
  bukuKejadians: many(bukuKejadian),
  proyeks: many(proyek),
  potensiNilais: many(potensiNilai),
}));

export const refMataPencaharianRelations = relations(
  refMataPencaharian,
  ({ many }) => ({
    pekerjaans: many(refPekerjaan),
  })
);

export const refPekerjaanRelations = relations(refPekerjaan, ({ one }) => ({
  mataPencaharian: one(refMataPencaharian, {
    fields: [refPekerjaan.mata_pencaharian_id],
    references: [refMataPencaharian.id],
  }),
}));

export const keluargaRelations = relations(keluarga, ({ one, many }) => ({
  rt: one(rt, {
    fields: [keluarga.rt_id],
    references: [rt.id],
  }),
  anggota: many(penduduk),
}));

export const pendudukRelations = relations(penduduk, ({ one, many }) => ({
  keluarga: one(keluarga, {
    fields: [penduduk.keluarga_id],
    references: [keluarga.id],
  }),
  hubungan: one(refHubunganKeluarga, {
    fields: [penduduk.hubungan_id],
    references: [refHubunganKeluarga.id],
  }),
  statusKawin: one(refStatusKawin, {
    fields: [penduduk.status_kawin_id],
    references: [refStatusKawin.id],
  }),
  agama: one(refAgama, {
    fields: [penduduk.agama_id],
    references: [refAgama.id],
  }),
  etnis: one(refEtnis, {
    fields: [penduduk.etnis_id],
    references: [refEtnis.id],
  }),
  pendidikan: one(refPendidikan, {
    fields: [penduduk.pendidikan_id],
    references: [refPendidikan.id],
  }),
  pekerjaan: one(refPekerjaan, {
    fields: [penduduk.pekerjaan_id],
    references: [refPekerjaan.id],
  }),
  golDarah: one(refGolDarah, {
    fields: [penduduk.gol_darah_id],
    references: [refGolDarah.id],
  }),
  disabilitas: one(refDisabilitas, {
    fields: [penduduk.disabilitas_id],
    references: [refDisabilitas.id],
  }),
  mutasis: many(mutasiPenduduk),
  linmas: many(linmas),
}));

export const mutasiPendudukRelations = relations(mutasiPenduduk, ({ one }) => ({
  penduduk: one(penduduk, {
    fields: [mutasiPenduduk.penduduk_id],
    references: [penduduk.id],
  }),
  rt: one(rt, {
    fields: [mutasiPenduduk.rt_id],
    references: [rt.id],
  }),
}));

export const layananRelations = relations(layanan, ({ one }) => ({
  jenisLayanan: one(refJenisLayanan, {
    fields: [layanan.jenis_layanan_id],
    references: [refJenisLayanan.id],
  }),
  rt: one(rt, {
    fields: [layanan.rt_id],
    references: [rt.id],
  }),
  pemohonPenduduk: one(penduduk, {
    fields: [layanan.pemohon_penduduk_id],
    references: [penduduk.id],
  }),
}));

export const bukuKejadianRelations = relations(bukuKejadian, ({ one }) => ({
  rt: one(rt, {
    fields: [bukuKejadian.rt_id],
    references: [rt.id],
  }),
  jenisKejadian: one(refJenisKejadian, {
    fields: [bukuKejadian.jenis_kejadian_id],
    references: [refJenisKejadian.id],
  }),
}));

export const skKepengurusanRelations = relations(
  skKepengurusan,
  ({ one, many }) => ({
    rw: one(rw, {
      fields: [skKepengurusan.rw_id],
      references: [rw.id],
    }),
    rt: one(rt, {
      fields: [skKepengurusan.rt_id],
      references: [rt.id],
    }),
    pengurus: many(pengurus),
  })
);

export const pengurusRelations = relations(pengurus, ({ one }) => ({
  rw: one(rw, {
    fields: [pengurus.rw_id],
    references: [rw.id],
  }),
  rt: one(rt, {
    fields: [pengurus.rt_id],
    references: [rt.id],
  }),
  jabatan: one(refJabatanPengurus, {
    fields: [pengurus.jabatan_id],
    references: [refJabatanPengurus.id],
  }),
  seksi: one(refSeksiKepengurusan, {
    fields: [pengurus.seksi_id],
    references: [refSeksiKepengurusan.id],
  }),
  sk: one(skKepengurusan, {
    fields: [pengurus.sk_id],
    references: [skKepengurusan.id],
  }),
}));

export const potensiBabRelations = relations(potensiBab, ({ many }) => ({
  subbabs: many(potensiSubbab),
}));

export const potensiSubbabRelations = relations(
  potensiSubbab,
  ({ one, many }) => ({
    bab: one(potensiBab, {
      fields: [potensiSubbab.bab_kode],
      references: [potensiBab.kode],
    }),
    ownerRole: one(roles, {
      fields: [potensiSubbab.owner_role_kode],
      references: [roles.kode],
    }),
    indikators: many(indikator),
  })
);

export const indikatorRelations = relations(indikator, ({ one, many }) => ({
  subbab: one(potensiSubbab, {
    fields: [indikator.subbab_kode],
    references: [potensiSubbab.kode],
  }),
  komponens: many(indikatorKomponen),
  opsis: many(indikatorOpsi),
  nilais: many(potensiNilai),
}));

export const indikatorKomponenRelations = relations(
  indikatorKomponen,
  ({ one }) => ({
    indikator: one(indikator, {
      fields: [indikatorKomponen.indikator_id],
      references: [indikator.id],
    }),
  })
);

export const indikatorOpsiRelations = relations(indikatorOpsi, ({ one }) => ({
  indikator: one(indikator, {
    fields: [indikatorOpsi.indikator_id],
    references: [indikator.id],
  }),
}));

export const potensiNilaiRelations = relations(potensiNilai, ({ one }) => ({
  periode: one(potensiPeriode, {
    fields: [potensiNilai.periode_id],
    references: [potensiPeriode.id],
  }),
  rt: one(rt, {
    fields: [potensiNilai.rt_id],
    references: [rt.id],
  }),
  indikator: one(indikator, {
    fields: [potensiNilai.indikator_id],
    references: [indikator.id],
  }),
  komponen: one(indikatorKomponen, {
    fields: [potensiNilai.komponen_id],
    references: [indikatorKomponen.id],
  }),
}));

export const rencanaRelations = relations(rencana, ({ one, many }) => ({
  parent: one(rencana, {
    fields: [rencana.parent_id],
    references: [rencana.id],
    relationName: "rencana_parent",
  }),
  children: many(rencana, {
    relationName: "rencana_parent",
  }),
  riwayats: many(rencanaRiwayat),
}));

export const rencanaRiwayatRelations = relations(rencanaRiwayat, ({ one }) => ({
  rencana: one(rencana, {
    fields: [rencanaRiwayat.rencana_id],
    references: [rencana.id],
  }),
}));

export const suratMasukRelations = relations(suratMasuk, ({ many }) => ({
  disposisis: many(disposisi),
}));

export const disposisiRelations = relations(disposisi, ({ one }) => ({
  surat: one(suratMasuk, {
    fields: [disposisi.surat_id],
    references: [suratMasuk.id],
  }),
}));
