"use client";

import * as React from "react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { PageHeader } from "@/components/shared/PageHeader";
import { PotensiForm, type PotensiSegment } from "@/components/potensi/PotensiForm";
import { AnalisisSdmView, type SdmDimensi } from "@/components/laporan/AnalisisSdmView";
import { LaporanBulananView } from "@/components/laporan/LaporanBulananView";

type PotensiBabTab = "I" | "II" | "III" | "IV" | "MODEL_A1_UMUR";

const BAB_TABS: { id: PotensiBabTab; label: string }[] = [
  { id: "I", label: "Kelembagaan" },
  { id: "II", label: "Wilayah & Lingkungan" },
  { id: "III", label: "Sumber Daya Manusia" },
  { id: "IV", label: "Prasarana & Sarana" },
  { id: "MODEL_A1_UMUR", label: "Laporan Penduduk" },
];

const BAB_I_SEGMENTS: PotensiSegment[] = [
  { id: "I.ALL", label: "Semua Kelembagaan", prefixes: ["I."] },
  { id: "I.ABC", label: "Kepengurusan", prefixes: ["I.A", "I.B", "I.C"] },
  { id: "I.D", label: "Ormas", prefixes: ["I.D"] },
  { id: "I.E", label: "Politik", prefixes: ["I.E"] },
  { id: "I.F", label: "Ekonomi", prefixes: ["I.F"] },
  { id: "I.G", label: "Pendidikan", prefixes: ["I.G"] },
  { id: "I.H", label: "Keamanan", prefixes: ["I.H"] },
];

const BAB_II_SEGMENTS: PotensiSegment[] = [
  { id: "II.ALL", label: "Semua Wilayah", prefixes: ["II."] },
  { id: "II.A", label: "Luas Daerah", prefixes: ["II.A"] },
  { id: "II.B", label: "Orbitas", prefixes: ["II.B"] },
  { id: "II.C", label: "Sumber Daya Air", prefixes: ["II.C"] },
];

const BAB_III_DIMENSI: { id: SdmDimensi; label: string }[] = [
  { id: "umur", label: "Umur" },
  { id: "pendidikan", label: "Pendidikan" },
  { id: "disabilitas", label: "Disabilitas" },
  { id: "tenaga-kerja", label: "Tenaga Kerja" },
  { id: "mata-pencaharian", label: "Mata Pencaharian" },
  { id: "agama", label: "Agama" },
];

const BAB_IV_SEGMENTS: PotensiSegment[] = [
  { id: "IV.ALL", label: "Semua Prasarana", prefixes: ["IV."] },
  { id: "IV.A", label: "Transportasi", prefixes: ["IV.A."] },
  { id: "IV.B", label: "Komunikasi", prefixes: ["IV.B."] },
  { id: "IV.C", label: "Air Bersih", prefixes: ["IV.C."] },
  { id: "IV.D", label: "Drainase", prefixes: ["IV.D."] },
  { id: "IV.E", label: "Pemerintahan", prefixes: ["IV.E."] },
  { id: "IV.F", label: "Peribadatan", prefixes: ["IV.F."] },
  { id: "IV.G", label: "Olah Raga", prefixes: ["IV.G."] },
  { id: "IV.H", label: "Kesehatan", prefixes: ["IV.H."] },
  { id: "IV.I", label: "Pendidikan", prefixes: ["IV.I."] },
  { id: "IV.J", label: "Penerangan", prefixes: ["IV.J."] },
  { id: "IV.K", label: "Hiburan", prefixes: ["IV.K."] },
  { id: "IV.L", label: "Persampahan", prefixes: ["IV.L."] },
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
          subtitle="Rekap lengkap Data Potensi (Kelembagaan, Wilayah & Lingkungan, SDM, Prasarana & Sarana) serta Laporan Penduduk."
        />
      </div>

      {/* Tab Utama */}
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
          eyebrow="DATA POTENSI"
          title="Kelembagaan"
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
          eyebrow="DATA POTENSI"
          title="Wilayah & Lingkungan"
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
          eyebrow="DATA POTENSI"
          title="Prasarana & Sarana"
          subtitle="Data prasarana fisik dan kondisi baik/rusak per RT dan rekap kelurahan."
          subbabPrefixes={["IV."]}
          segments={BAB_IV_SEGMENTS}
        />
      )}

      {activeBab === "MODEL_A1_UMUR" && <LaporanBulananView embedded />}
    </div>
  );
}
