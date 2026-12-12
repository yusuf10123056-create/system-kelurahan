"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./http";

export type SdmDimensi =
  | "umur"
  | "pendidikan"
  | "disabilitas"
  | "tenaga-kerja"
  | "mata-pencaharian"
  | "agama";

export interface AgregatRowDto {
  key: string;
  label: string;
  l: number;
  p: number;
  total: number;
}

export interface AnalisisSdmDto {
  dimensi: SdmDimensi;
  rows: AgregatRowDto[];
  extra_note?: string;
  disabilitas_groups?: {
    fisik: { items: AgregatRowDto[]; sub: { l: number; p: number; total: number } };
    mental: { items: AgregatRowDto[]; sub: { l: number; p: number; total: number } };
  };
  totals: { l: number; p: number; total: number };
}

export interface TripleCountDto {
  l: number;
  p: number;
  t: number;
}

export interface QuadKwnDto {
  wni: TripleCountDto;
  ket: TripleCountDto;
  wna: TripleCountDto;
  total: TripleCountDto;
}

export interface LaporanBulananDto {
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
    awal: TripleCountDto;
    lahir: TripleCountDto;
    mati: TripleCountDto;
    pindah: TripleCountDto;
    datang: TripleCountDto;
    akhir: TripleCountDto;
  }>;
  agama: Array<{
    no: number;
    rw: { id: string; no: string; nama: string };
    jmlRt: number;
    umpi: { wni: number; ket: number; wna: number; jml: number };
    penduduk: TripleCountDto;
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
    pendRows: Array<{ no: number; label: string; quad: QuadKwnDto }>;
    mpRows: Array<{ no: number; label: string; quad: QuadKwnDto }>;
  };
  umur: Array<{
    no: number;
    label: string;
    min: number;
    max: number;
    quad: QuadKwnDto;
  }>;
  perkembangan: Array<{
    no: number;
    rw: { id: string; no: string; nama: string };
    tetap: TripleCountDto;
    kota: { l: number; p: number };
    jabar: { l: number; p: number };
    luarJabar: { l: number; p: number };
    semJml: number;
    total: TripleCountDto;
  }>;
  profil_rw: Array<{
    rw: { id: string; no: string; nama: string };
    jmlRt: number;
    jmlKk: number;
    pendudukTetap: number;
    pendudukSementara: number;
    pengurusRw: number;
  }>;
}

export function useAnalisisSdm(
  dimensi: SdmDimensi,
  rw_id?: string,
  rt_id?: string
) {
  return useQuery({
    queryKey: ["agregat", "sdm", { dimensi, rw_id: rw_id ?? "", rt_id: rt_id ?? "" }],
    queryFn: async () => {
      const res = await apiFetch<AnalisisSdmDto>("/agregat/sdm", {
        method: "GET",
        query: {
          dimensi,
          rw_id: rw_id || undefined,
          rt_id: rt_id || undefined,
        },
      });
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}

export function useLaporanBulanan(
  bulan: string,
  rw_id?: string,
  rt_id?: string
) {
  return useQuery({
    queryKey: [
      "laporan",
      "bulanan-penduduk",
      { bulan, rw_id: rw_id ?? "", rt_id: rt_id ?? "" },
    ],
    queryFn: async () => {
      const res = await apiFetch<LaporanBulananDto>(
        "/laporan/bulanan-penduduk",
        {
          method: "GET",
          query: {
            bulan,
            rw_id: rw_id || undefined,
            rt_id: rt_id || undefined,
          },
        }
      );
      if (!res.ok) throw new Error(res.errors);
      return res.data;
    },
  });
}
