import { t, type Static } from "elysia";
import type { RoleCode } from "../application/permissions";

export const PotensiNilaiQuery = t.Object({
  periode_id: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
});

export const PotensiKatalogQuery = t.Object({
  include_nonaktif: t.Optional(t.String()),
  q: t.Optional(t.String()),
  owner_seksi: t.Optional(t.String()),
});

export const PeriodeIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID periode tidak valid." }),
});

export const CreatePeriodeBody = t.Object({
  tahun: t.Numeric({
    minimum: 2020,
    maximum: 2100,
    error: "Tahun periode minimal 2020.",
  }),
  semester: t.Union([t.Literal(1), t.Literal(2)], {
    error: "Semester harus 1 atau 2.",
  }),
  salin_dari_sebelumnya: t.Optional(t.Boolean()),
});

export const IndikatorIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID indikator tidak valid." }),
});

export const CreateIndikatorBody = t.Object({
  kode: t.String({
    minLength: 1,
    maxLength: 40,
    error: "Kode indikator wajib diisi.",
  }),
  owner_seksi: t.Union(
    [
      t.Literal("KASI_PEM"),
      t.Literal("KASI_EKBANG"),
      t.Literal("KASI_KESOS"),
    ],
    { error: "Pemilik seksi tidak valid." }
  ),
  bab: t.Optional(t.String({ maxLength: 150 })),
  subbab: t.String({
    minLength: 1,
    maxLength: 200,
    error: "Subbab wajib diisi.",
  }),
  label: t.String({
    minLength: 1,
    maxLength: 255,
    error: "Label indikator wajib diisi.",
  }),
  satuan: t.Optional(t.String({ maxLength: 60 })),
  komponen: t.Array(t.String({ minLength: 1, maxLength: 64 }), {
    minItems: 1,
    error: "Minimal satu komponen harus diisi.",
  }),
});

export const UpdateIndikatorBody = CreateIndikatorBody;

export const ToggleIndikatorStatusBody = t.Object({
  aktif: t.Boolean(),
});

export const UpsertPotensiNilaiBody = t.Object({
  periode_id: t.String({ format: "uuid", error: "ID periode tidak valid." }),
  rt_id: t.String({ format: "uuid", error: "ID RT tidak valid." }),
  indikator_id: t.String({
    format: "uuid",
    error: "ID indikator tidak valid.",
  }),
  komponen: t.String({ minLength: 1, error: "Komponen wajib diisi." }),
  nilai_num: t.Optional(t.Union([t.Number({ minimum: 0 }), t.Null()])),
  nilai_text: t.Optional(t.Union([t.String(), t.Null()])),
});

export const LogPotensiAuditBody = t.Object({
  keterangan: t.String({
    minLength: 1,
    maxLength: 500,
    error: "Keterangan audit wajib diisi.",
  }),
});

export type PotensiNilaiQuery = Static<typeof PotensiNilaiQuery>;
export type PotensiKatalogQuery = Static<typeof PotensiKatalogQuery>;
export type CreatePeriodeBody = Static<typeof CreatePeriodeBody>;
export type CreateIndikatorBody = Static<typeof CreateIndikatorBody>;
export type UpdateIndikatorBody = Static<typeof UpdateIndikatorBody>;
export type ToggleIndikatorStatusBody = Static<typeof ToggleIndikatorStatusBody>;
export type UpsertPotensiNilaiBody = Static<typeof UpsertPotensiNilaiBody>;
export type LogPotensiAuditBody = Static<typeof LogPotensiAuditBody>;

export type PotensiPeriodeResponse = {
  id: string;
  tahun: number;
  semester: 1 | 2;
  status: "TERBUKA" | "DIKUNCI";
  dikunci_oleh: string | null;
  dikunci_oleh_nama: string | null;
  dikunci_pada: string | null;
  filled_slots: number;
  total_slots: number;
  persen: number;
  dibuat_pada: string;
  diubah_pada: string;
};

export type IndikatorKatalogResponse = {
  id: string;
  kode: string;
  bab: string;
  subbab: string;
  subbab_kode: string;
  label: string;
  satuan: string;
  tipe_input: "NUMBER" | "ENUM" | "TEXT";
  opsi_enum: string[];
  komponen: string[];
  owner_seksi: RoleCode;
  sumber: "INPUT" | "TURUNAN";
  urutan: number;
  aktif: boolean;
};

export type PotensiNilaiItemResponse = {
  id: string;
  periode_id: string;
  rw_id: string;
  rt_id: string;
  indikator_id: string;
  komponen_id: string;
  komponen: string;
  nilai_num: number | undefined;
  nilai_text: string | undefined;
};

export type PotensiNilaiBundleResponse = {
  periode: PotensiPeriodeResponse | null;
  nilai: PotensiNilaiItemResponse[];
  turunan: {
    sk_rw: Array<{ rw_id: string }>;
    pengurus_rw: Array<{ rw_id: string }>;
    pengurus_rt: Array<{ rw_id: string; rt_id: string | null }>;
    linmas: Array<{ rw_id: string; rt_id: string | null }>;
  };
};
