"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import {
  useAnalisisSdm,
  useLaporanBulanan,
  type SdmDimensi,
} from "@/lib/api/agregat-api";
import {
  usePengurusList,
  useSkKepengurusanList,
} from "@/lib/api/pengurus-api";
import {
  usePotensiKatalog,
  usePotensiNilai,
  usePotensiPeriodeList,
} from "@/lib/api/potensi-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { printPotensiAllDocument } from "@/lib/print-potensi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { PotensiForm, type PotensiSegment } from "@/components/potensi/PotensiForm";
import { AnalisisSdmView } from "@/components/laporan/AnalisisSdmView";
import { LaporanBulananView } from "@/components/laporan/LaporanBulananView";

type PotensiBabTab = "ALL" | "I" | "II" | "III" | "IV" | "MODEL_A1_UMUR";

const BAB_TABS: { id: PotensiBabTab; label: string }[] = [
  { id: "ALL", label: "Semua (ALL)" },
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

export function DataPotensiAllPanel() {
  const { data: periodes = [] } = usePotensiPeriodeList();
  const { data: indikators = [] } = usePotensiKatalog();
  const { data: rws = [] } = useRwList({ all: true });
  const { data: rts = [] } = useRtList({ all: true });
  const { data: skList = [] } = useSkKepengurusanList();
  const { data: pengurusList = [] } = usePengurusList();

  const sortedPeriodes = React.useMemo(
    () =>
      [...periodes].sort(
        (a, b) => b.tahun - a.tahun || b.semester - a.semester
      ),
    [periodes]
  );

  const [periodeId, setPeriodeId] = React.useState("");
  const [rwId, setRwId] = React.useState("");
  const [rtId, setRtId] = React.useState("");
  const currentMonth = React.useMemo(
    () => new Date().toISOString().slice(0, 7),
    []
  );

  const activePeriode = React.useMemo(
    () =>
      (periodeId
        ? sortedPeriodes.find((p) => p.id === periodeId)
        : sortedPeriodes[0]) ?? undefined,
    [sortedPeriodes, periodeId]
  );

  const { data: nilaiBundle } = usePotensiNilai({
    periode_id: activePeriode?.id,
  });

  const activeRws = React.useMemo(
    () => rws.filter((r) => r.aktif).sort((a, b) => Number(a.no) - Number(b.no)),
    [rws]
  );
  const activeRts = React.useMemo(
    () =>
      rts
        .filter((r) => r.aktif && (!rwId || r.rw_id === rwId))
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rts, rwId]
  );

  const { data: sdmUmur } = useAnalisisSdm(
    "umur",
    rwId || undefined,
    rtId || undefined
  );
  const { data: sdmPendidikan } = useAnalisisSdm(
    "pendidikan",
    rwId || undefined,
    rtId || undefined
  );
  const { data: sdmDisabilitas } = useAnalisisSdm(
    "disabilitas",
    rwId || undefined,
    rtId || undefined
  );
  const { data: sdmTenagaKerja } = useAnalisisSdm(
    "tenaga-kerja",
    rwId || undefined,
    rtId || undefined
  );
  const { data: sdmMataPencaharian } = useAnalisisSdm(
    "mata-pencaharian",
    rwId || undefined,
    rtId || undefined
  );
  const { data: sdmAgama } = useAnalisisSdm(
    "agama",
    rwId || undefined,
    rtId || undefined
  );
  const { data: laporanBulanan } = useLaporanBulanan(
    currentMonth,
    rwId || undefined,
    rtId || undefined
  );

  const selectedRw = activeRws.find((r) => r.id === rwId);
  const selectedRt = activeRts.find((r) => r.id === rtId);

  const handlePrintAll = () => {
    printPotensiAllDocument({
      periode: activePeriode,
      rw: selectedRw,
      rt: selectedRt,
      rws,
      rts,
      indikators,
      nilaiBundle,
      skList,
      pengurusList,
      sdm: {
        umur: sdmUmur,
        pendidikan: sdmPendidikan,
        disabilitas: sdmDisabilitas,
        tenagaKerja: sdmTenagaKerja,
        mataPencaharian: sdmMataPencaharian,
        agama: sdmAgama,
      },
      laporanBulanan,
    });
  };

  const countBy = (pref: string) =>
    indikators.filter((i) => i.aktif && i.kode.startsWith(pref)).length;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 border-b border-border sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-bold">
            Laporan Lengkap Daftar Potensi (A4)
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Mencakup seluruh bagian Potensi Kelembagaan, Sumber Daya Alam, Sumber Daya Manusia, serta Prasarana &amp; Sarana dalam satu dokumen cetak resmi ukuran A4.
          </p>
        </div>
        <Button type="button" onClick={handlePrintAll}>
          <Printer className="h-4 w-4" />
          <span>Cetak Semua Potensi (A4)</span>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Periode Potensi
            </label>
            <Select
              value={activePeriode?.id ?? ""}
              onChange={(e) => setPeriodeId(e.target.value)}
            >
              {sortedPeriodes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.tahun} Sem {p.semester} ({p.status})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Cakupan RW
            </label>
            <Select
              value={rwId}
              onChange={(e) => {
                setRwId(e.target.value);
                setRtId("");
              }}
            >
              <option value="">Semua RW (Kelurahan)</option>
              {activeRws.map((r) => (
                <option key={r.id} value={r.id}>
                  RW {r.no}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">
              Cakupan RT
            </label>
            <Select
              value={rtId}
              onChange={(e) => setRtId(e.target.value)}
              disabled={!rwId}
            >
              <option value="">Semua RT</option>
              {activeRts.map((r) => (
                <option key={r.id} value={r.id}>
                  RT {r.no}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="text-xs font-bold text-foreground">
              I. Potensi Kelembagaan
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Legalitas SK RW ({skList.length}), Pengurus RW/RT ({pengurusList.length}), Ormas, Politik, Ekonomi, Pendidikan &amp; Keamanan ({countBy("I.")} indikator).
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="text-xs font-bold text-foreground">
              II. Sumber Daya Alam
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Luas Daerah, Orbitas (Sungai &amp; Banjir), serta Sumber Daya Air, Udara &amp; Taman ({countBy("II.")} indikator).
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="text-xs font-bold text-foreground">
              III. Sumber Daya Manusia
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Umur, Pendidikan, Cacat Mental &amp; Fisik, Tenaga Kerja, Mata Pencaharian Pokok &amp; Agama (LK/PR/Jumlah).
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="text-xs font-bold text-foreground">
              IV. Prasarana &amp; Sarana
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Transportasi, Komunikasi, Air Bersih, Drainase, Pemerintahan, Peribadatan, Olah Raga, Kesehatan, Pendidikan, Penerangan, Hiburan &amp; TPS ({countBy("IV.")} indikator).
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3.5 sm:col-span-2 lg:col-span-4">
            <div className="text-xs font-bold text-foreground">
              V. Laporan Kependudukan (Model A.1 &ndash; UMUR)
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              LAMPID, Golongan Agama, Kelompok Umur, serta ringkasan Penduduk Tetap (A.1), Penduduk Sementara (A.2), dan Pengurus/Linmas bulan {currentMonth}.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DataPotensiView() {
  const [activeBab, setActiveBab] = React.useState<PotensiBabTab>("ALL");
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

      {activeBab === "ALL" && <DataPotensiAllPanel />}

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
