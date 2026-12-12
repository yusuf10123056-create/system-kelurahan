import { t, type Static } from "elysia";
import type { RoleCode } from "../application/permissions";

export const SuratMasukQuery = t.Object({
  q: t.Optional(t.String()),
  status_disposisi: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
});

export const SuratMasukIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID surat masuk tidak valid." }),
});

export const CreateDisposisiBody = t.Object({
  kepada_seksi: t.Array(
    t.Union([
      t.Literal("KASI_PEM"),
      t.Literal("KASI_EKBANG"),
      t.Literal("KASI_KESOS"),
    ]),
    {
      minItems: 1,
      error: "Pilih minimal satu seksi tujuan disposisi.",
    }
  ),
  instruksi: t.String({
    minLength: 1,
    maxLength: 2000,
    error: "Instruksi disposisi wajib diisi.",
  }),
  batas_waktu: t.Optional(t.String()),
});

export const CreateSuratMasukBody = t.Object({
  nomor_surat: t.String({
    minLength: 1,
    maxLength: 120,
    error: "Nomor surat wajib diisi.",
  }),
  tgl_surat: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Format tanggal surat harus YYYY-MM-DD.",
  }),
  asal_instansi: t.String({
    minLength: 1,
    maxLength: 200,
    error: "Instansi asal wajib diisi.",
  }),
  perihal: t.String({
    minLength: 1,
    maxLength: 2000,
    error: "Perihal surat wajib diisi.",
  }),
  sifat: t.Union(
    [
      t.Literal("BIASA"),
      t.Literal("PENTING"),
      t.Literal("SEGERA"),
      t.Literal("RAHASIA"),
    ],
    { error: "Sifat surat tidak valid." }
  ),
});

export type SuratMasukQuery = Static<typeof SuratMasukQuery>;
export type CreateSuratMasukBody = Static<typeof CreateSuratMasukBody>;
export type CreateDisposisiBody = Static<typeof CreateDisposisiBody>;

export type DisposisiItemResponse = {
  id: string;
  surat_id: string;
  dari_user_id: string;
  dari_user: string;
  kepada_seksi: RoleCode;
  instruksi: string;
  batas_waktu: string | null;
  status: "MENUNGGU" | "SELESAI";
  catatan_tindak_lanjut: string | null;
  dibuat_pada: string;
};

export type SuratMasukResponse = {
  id: string;
  tahun: number;
  nomor_urut: number;
  no_agenda: string;
  nomor_surat: string;
  tgl_surat: string;
  tgl_diterima: string;
  asal_instansi: string;
  perihal: string;
  sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
  file_url: string | null;
  status_disposisi:
    | "DITERIMA"
    | "MENUNGGU_DISPOSISI"
    | "DIDISPOSISIKAN"
    | "SELESAI";
  disposisi_count: number;
  disposisi: DisposisiItemResponse[];
  dibuat_pada: string;
  diubah_pada: string;
};
