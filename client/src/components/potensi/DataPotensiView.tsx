"use client";

import * as React from "react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { PageHeader } from "@/components/shared/PageHeader";
import { PotensiForm, type PotensiSegment } from "@/components/potensi/PotensiForm";
import { AnalisisSdmView, type SdmDimensi } from "@/components/laporan/AnalisisSdmView";
import { LaporanBulananView } from "@/components/laporan/LaporanBulananView";

type PotensiBabTab = "I" | "II" | "III" | "IV" | "MODEL_A1_UMUR";

const BAB_TABS: { id: PotensiBabTab; label: string }[] = [
  { id: "I", label: "I. Kelembagaan" },
  { id: "II", label: "II. Wilayah & Lingkungan" },
  { id: "III", label: "III. Sumber Daya Manusia" },
  { id: "IV", label: "IV. Prasarana & Sarana" },
  { id: "MODEL_A1_UMUR", label: "Model A.1 – UMUR" },
];

const BAB_I_SEGMENTS: PotensiSegment[] = [
  { id: "I.ALL", label: "Semua Bab I", prefixes: ["I."] },
  { id: "I.ABC", label: "I.A–C Kepengurusan", prefixes: ["I.A", "I.B", "I.C"] },
  { id: "I.D", label: "I.D Ormas", prefixes: ["I.D"] },
  { id: "I.E", label: "I.E Politik", prefixes: ["I.E"] },
  { id: "I.F", label: "I.F Ekonomi", prefixes: ["I.F"] },
  { id: "I.G", label: "I.G Pendidikan", prefixes: ["I.G"] },
  { id: "I.H", label: "I.H Keamanan", prefixes: ["I.H"] },
];

const BAB_II_SEGMENTS: PotensiSegment[] = [
  { id: "II.ALL", label: "Semua Bab II", prefixes: ["II."] },
  { id: "II.A", label: "II.A Luas Daerah", prefixes: ["II.A"] },
  { id: "II.B", label: "II.B Orbitas", prefixes: ["II.B"] },
  { id: "II.C", label: "II.C Sumber Daya Air", prefixes: ["II.C"] },
];

const BAB_III_DIMENSI: { id: SdmDimensi; label: string }[] = [
  { id: "umur", label: "III.A Umur" },
  { id: "pendidikan", label: "III.B Pendidikan" },
  { id: "disabilitas", label: "III.C Cacat Mental & Fisik" },
  { id: "tenaga-kerja", label: "III.D Tenaga Kerja" },
  { id: "mata-pencaharian", label: "III.E Mata Pencaharian" },
  { id: "agama", label: "III.F Agama" },
];

const BAB_IV_SEGMENTS: PotensiSegment[] = [
  { id: "IV.ALL", label: "Semua Bab IV", prefixes: ["IV."] },
  { id: "IV.A", label: "A. Transportasi", prefixes: ["IV.A."] },
  { id: "IV.B", label: "B. Komunikasi", prefixes: ["IV.B."] },
  { id: "IV.C", label: "C. Air Bersih", prefixes: ["IV.C."] },
  { id: "IV.D", label: "D. Drainase", prefixes: ["IV.D."] },
  { id: "IV.E", label: "E. Pemerintahan", prefixes: ["IV.E."] },
  { id: "IV.F", label: "F. Peribadatan", prefixes: ["IV.F."] },
  { id: "IV.G", label: "G. Olah Raga", prefixes: ["IV.G."] },
  { id: "IV.H", label: "H. Kesehatan", prefixes: ["IV.H."] },
  { id: "IV.I", label: "I. Pendidikan", prefixes: ["IV.I."] },
  { id: "IV.J", label: "J. Penerangan", prefixes: ["IV.J."] },
  { id: "IV.K", label: "K. Hiburan", prefixes: ["IV.K."] },
  { id: "IV.L", label: "L. Persampahan", prefixes: ["IV.L."] },
];

export function DataPotensiView() {
  const [activeBab, setActiveBab] = React.useState<PotensiBabTab>("I");
  const [activeSdmDimensi, setActiveSdmDimensi] = React.useState<SdmDimensi>("umur");

  return (
    <div className="space-y-5">
      <div className="print-hidden">
        <PageHeader
          eyebrow="DATA POTENSI KELURAHAN"
          eyebrowIcon="PieChart"
          title={`Data Potensi ${INSTANSI_CONFIG.namaKelurahan}`}
          subtitle="Rekap lengkap Data Potensi Bab I – IV (Kelembagaan, Wilayah & Lingkungan, SDM, Prasarana & Sarana) serta Laporan Penduduk Model A.1 – UMUR."
        />
      </div>

      {/* Tab Utama: Bab I - IV & Model A.1 - UMUR */}
      <div className="print-hidden flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-1.5 shadow-xs">
        {BAB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveBab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeBab === tab.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeBab === "I" && (
        <PotensiForm
          key="I"
          embedded
          readOnly
          eyebrow="DATA POTENSI • BAB I"
          title="I. Kelembagaan (I.A – I.H)"
          subtitle="Legalitas & personal kepengurusan RW/RT, ormas, politik, ekonomi, lembaga pendidikan, dan keamanan."
          subbabPrefixes={["I."]}
          segments={BAB_I_SEGMENTS}
        />
      )}

      {activeBab === "II" && (
        <PotensiForm
          key="II"
          embedded
          readOnly
          eyebrow="DATA POTENSI • BAB II"
          title="II. Wilayah & Lingkungan (II.A – II.C)"
          subtitle="Luas daerah, orbitas (sungai & rawan/bebas banjir), dan sumber daya air."
          subbabPrefixes={["II."]}
          segments={BAB_II_SEGMENTS}
        />
      )}

      {activeBab === "III" && (
        <div className="space-y-4">
          <div className="print-hidden flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-1.5 shadow-xs">
            {BAB_III_DIMENSI.map((dim) => (
              <button
                key={dim.id}
                type="button"
                onClick={() => setActiveSdmDimensi(dim.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeSdmDimensi === dim.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {dim.label}
              </button>
            ))}
          </div>
          <AnalisisSdmView dimensi={activeSdmDimensi} embedded />
        </div>
      )}

      {activeBab === "IV" && (
        <PotensiForm
          key="IV"
          embedded
          readOnly
          eyebrow="DATA POTENSI • BAB IV"
          title="IV. Prasarana & Sarana (IV.A – IV.L)"
          subtitle="Data prasarana fisik dan kondisi baik/rusak per RT dan rekap kelurahan."
          subbabPrefixes={["IV."]}
          segments={BAB_IV_SEGMENTS}
        />
      )}

      {activeBab === "MODEL_A1_UMUR" && <LaporanBulananView embedded />}
    </div>
  );
}
