import { t, type Static } from "elysia";

export type SdmDimensi =
  | "umur"
  | "pendidikan"
  | "disabilitas"
  | "tenaga-kerja"
  | "mata-pencaharian"
  | "agama";

export const AgregatSdmQuery = t.Object({
  dimensi: t.Optional(
    t.Union([
      t.Literal("umur"),
      t.Literal("pendidikan"),
      t.Literal("disabilitas"),
      t.Literal("tenaga-kerja"),
      t.Literal("mata-pencaharian"),
      t.Literal("agama"),
    ])
  ),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  tgl_acuan: t.Optional(t.String()),
});

export const AgregatWilayahQuery = t.Object({
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  tgl_acuan: t.Optional(t.String()),
});

export const LaporanBulananQuery = t.Object({
  bulan: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
});

export type AgregatSdmQuery = Static<typeof AgregatSdmQuery>;
export type AgregatWilayahQuery = Static<typeof AgregatWilayahQuery>;
export type LaporanBulananQuery = Static<typeof LaporanBulananQuery>;

export type AgregatRow = {
  key: string;
  label: string;
  l: number;
  p: number;
  total: number;
};

export type DisabilitasGroups = {
  fisik: { items: AgregatRow[]; sub: { l: number; p: number; total: number } };
  mental: { items: AgregatRow[]; sub: { l: number; p: number; total: number } };
};

export type AnalisisSdmResponse = {
  dimensi: SdmDimensi;
  rows: AgregatRow[];
  extra_note?: string;
  disabilitas_groups?: DisabilitasGroups;
  totals: { l: number; p: number; total: number };
};

export type TripleCount = { l: number; p: number; t: number };
export type QuadKwn = {
  wni: TripleCount;
  ket: TripleCount;
  wna: TripleCount;
  total: TripleCount;
};

export type LaporanBulananResponse = {
  bulan: string;
  a1: Array<{
    no: number;
    tglUpdate: string;
    rt: string;
    rw: string;
    alamat: string;
    kodeKeluarga: string;
    noUrutKeluarga: number;
    namaKepala: string;
    namaAnggota: string;
    nik: string;
    hubungan: string;
    status: string;
    tglKawin: string;
    jk: string;
    tempatLahir: string;
    tglLahir: string;
    ttl: string;
    usia: number;
    agama: string;
    etnis: string;
    pendidikan: string;
    standarUsiaSekolah: string;
    pekerjaan: string;
    golDarah: string;
    nmAyah: string;
    nmIbu: string;
    tglKk: string;
  }>;
  a2: Array<{
    no: number;
    nama: string;
    jk: string;
    ttl: string;
    status: string;
    agama: string;
    pendidikan: string;
    pekerjaan: string;
    kedudukan: string;
    asal: string;
    dalamKota: string;
    luarKotaJabar: string;
    luarJabar: string;
    tglMulai: string;
    dokumentasi: string;
    maksud: string;
  }>;
  pengurus_linmas: Array<{
    no: number;
    nama: string;
    jk: string;
    ttl: string;
    status: string;
    agama: string;
    pendidikan: string;
    pekerjaan: string;
    alamatRtRw: string;
    jabatan: string;
    masaBakti: string;
    foto: string;
  }>;
  lampid: Array<{
    no: number;
    rw: { id: string; no: string; nama: string };
    jmlRt: number;
    jmlUmpi: number;
    awal: TripleCount;
    lahir: TripleCount;
    mati: TripleCount;
    pindah: TripleCount;
    datang: TripleCount;
    akhir: TripleCount;
  }>;
  agama: Array<{
    no: number;
    rw: { id: string; no: string; nama: string };
    jmlRt: number;
    umpi: { wni: number; ket: number; wna: number; jml: number };
    penduduk: TripleCount;
    agama: {
      islam: number;
      kristen: number;
      katholik: number;
      hindu: number;
      budha: number;
      lain: number;
      jml: number;
    };
  }>;
  pdmp: {
    pendRows: Array<{ no: number; label: string; quad: QuadKwn }>;
    mpRows: Array<{ no: number; label: string; quad: QuadKwn }>;
  };
  umur: Array<{
    no: number;
    label: string;
    min: number;
    max: number;
    quad: QuadKwn;
  }>;
  perkembangan: Array<{
    no: number;
    rw: { id: string; no: string; nama: string };
    tetap: TripleCount;
    kota: { l: number; p: number };
    jabar: { l: number; p: number };
    luarJabar: { l: number; p: number };
    semJml: number;
    total: TripleCount;
  }>;
  profil_rw: Array<{
    rw: { id: string; no: string; nama: string };
    jmlRt: number;
    jmlKk: number;
    pendudukTetap: number;
    pendudukSementara: number;
    pengurusRw: number;
  }>;
};
