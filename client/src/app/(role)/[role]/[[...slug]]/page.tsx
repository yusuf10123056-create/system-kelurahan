"use client";

import { notFound, useParams, usePathname } from "next/navigation";
import { getRoleByPrefix } from "@/lib/config/roles";
import { BerandaRoleView } from "@/components/workflow/BerandaRoleView";
import { RencanaView } from "@/components/workflow/RencanaView";
import { SuratMasukView } from "@/components/workflow/SuratMasukView";
import { SuratKeluarView } from "@/components/workflow/SuratKeluarView";
import { LaporanKasiView } from "@/components/workflow/LaporanKasiView";
import { AuditLogView } from "@/components/workflow/AuditLogView";
import { DataPotensiView } from "@/components/potensi/DataPotensiView";
import { PeriodePotensiView } from "@/components/potensi/PeriodePotensiView";
import { KatalogIndikatorView } from "@/components/potensi/KatalogIndikatorView";
import { LaporanBulananView } from "@/components/laporan/LaporanBulananView";
import { DataPendudukView } from "@/components/kependudukan/DataPendudukView";
import { PendudukSementaraView } from "@/components/kependudukan/PendudukSementaraView";
import { MutasiPendudukView } from "@/components/kependudukan/MutasiPendudukView";
import { LayananView } from "@/components/administrasi/LayananView";
import { BukuKejadianView } from "@/components/administrasi/BukuKejadianView";
import { PengurusView } from "@/components/administrasi/PengurusView";
import { LinmasView } from "@/components/administrasi/LinmasView";
import { MasterRwView } from "@/components/master/MasterRwView";
import { MasterRtView } from "@/components/master/MasterRtView";
import { MasterReferensiView } from "@/components/master/MasterReferensiView";
import { PotensiForm, type PotensiSegment } from "@/components/potensi/PotensiForm";
import { RekapPotensiPemView } from "@/components/potensi/RekapPotensiPemView";
import { ProyekView } from "@/components/administrasi/ProyekView";
import { AnalisisPrasaranaView } from "@/components/laporan/AnalisisPrasaranaView";
import { AnalisisSdmView } from "@/components/laporan/AnalisisSdmView";

const SDA_SEGMENTS: PotensiSegment[] = [
  {
    id: "II.C.AIR",
    label: "1. Air Minum",
    prefixes: ["II.C.01", "II.C.02", "II.C.03", "II.C.04"],
  },
  {
    id: "II.C.KUALITAS",
    label: "2. Kualitas Air Minum",
    prefixes: ["II.C.05", "II.C.06", "II.C.07", "II.C.08"],
  },
  {
    id: "II.C.RESAPAN",
    label: "3. Sumur Resapan",
    prefixes: ["II.C.09"],
  },
  {
    id: "II.C.TAMAN_UDARA",
    label: "4. Taman & Udara",
    prefixes: ["II.C.10", "II.C.11"],
  },
];

const PRASARANA_SEGMENTS: PotensiSegment[] = [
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

export default function DynamicRolePage() {
  const params = useParams<{ role: string; slug?: string[] }>();
  const pathname = usePathname();

  const roleDef = getRoleByPrefix(params.role ?? "");
  if (!roleDef) {
    notFound();
  }

  const slugParts = Array.isArray(params.slug) ? params.slug : [];
  if (slugParts.length === 0) {
    return <BerandaRoleView role={roleDef.code} />;
  }

  // Modul SEKEL
  if (pathname === "/sekel/rencana-program-kerja") {
    return (
      <RencanaView
        key="sekel-program-kerja"
        mode="SEKEL"
        defaultJenis="PROGRAM_KERJA"
      />
    );
  }
  if (pathname === "/sekel/rencana-giat") {
    return (
      <RencanaView
        key="sekel-rencana-giat"
        mode="SEKEL"
        defaultJenis="RENCANA_GIAT"
      />
    );
  }
  if (pathname === "/sekel/surat-masuk") {
    return <SuratMasukView mode="SEKEL" />;
  }
  if (pathname === "/sekel/surat-keluar") {
    return <SuratKeluarView mode="SEKEL" />;
  }
  if (pathname === "/sekel/audit-log") {
    return <AuditLogView />;
  }
  if (pathname === "/sekel/periode-potensi") {
    return <PeriodePotensiView />;
  }
  if (pathname === "/sekel/katalog-indikator") {
    return <KatalogIndikatorView />;
  }

  // Modul LURAH
  if (pathname === "/lurah/persetujuan-rencana") {
    return <RencanaView mode="LURAH" />;
  }
  if (pathname === "/lurah/disposisi-surat") {
    return <SuratMasukView mode="LURAH" />;
  }
  if (pathname === "/lurah/persetujuan-surat-keluar") {
    return <SuratKeluarView mode="LURAH" />;
  }
  if (pathname === "/lurah/laporan-kasi") {
    return <LaporanKasiView mode="LURAH" />;
  }
  if (pathname === "/lurah/data-potensi") {
    return <DataPotensiView />;
  }

  // Modul KASI_PEM (Kasi Pemerintahan)
  if (pathname === "/kasipem/rencana-program-kerja") {
    return (
      <RencanaView
        key="kasipem-program-kerja"
        mode="KASI"
        defaultJenis="PROGRAM_KERJA"
      />
    );
  }
  if (pathname === "/kasipem/rencana-giat") {
    return (
      <RencanaView
        key="kasipem-rencana-giat"
        mode="KASI"
        defaultJenis="RENCANA_GIAT"
      />
    );
  }
  if (pathname === "/kasipem/laporan-bulanan-penduduk") {
    return <LaporanBulananView />;
  }
  if (pathname === "/kasipem/data-penduduk") {
    return <DataPendudukView />;
  }
  if (pathname === "/kasipem/penduduk-sementara") {
    return <PendudukSementaraView />;
  }
  if (pathname === "/kasipem/mutasi-penduduk") {
    return <MutasiPendudukView />;
  }
  if (pathname === "/kasipem/administrasi-kependudukan") {
    return <LayananView key="ADMINDUK" kategori="ADMINDUK" />;
  }
  if (pathname === "/kasipem/pencatatan-sipil") {
    return <LayananView key="CAPIL" kategori="CAPIL" />;
  }
  if (pathname === "/kasipem/administrasi-pertanahan") {
    return <LayananView key="PERTANAHAN" kategori="PERTANAHAN" />;
  }
  if (pathname === "/kasipem/trantibum") {
    return <BukuKejadianView />;
  }
  if (pathname === "/kasipem/data-pengurus") {
    return <PengurusView key="RW" mode="RW" />;
  }
  if (pathname === "/kasipem/data-pengurus-rt") {
    return <PengurusView key="RT" mode="RT" />;
  }
  if (pathname === "/kasipem/linmas") {
    return <LinmasView />;
  }
  if (pathname === "/kasipem/master/rw") {
    return <MasterRwView />;
  }
  if (pathname === "/kasipem/master/rt") {
    return <MasterRtView />;
  }
  if (pathname === "/kasipem/master/hubungan-keluarga") {
    return (
      <MasterReferensiView
        key="hubungan-keluarga"
        slug="hubungan-keluarga"
      />
    );
  }
  if (pathname === "/kasipem/master/status-perkawinan") {
    return (
      <MasterReferensiView
        key="status-perkawinan"
        slug="status-perkawinan"
      />
    );
  }
  if (pathname === "/kasipem/master/jenis-layanan") {
    return <MasterReferensiView key="jenis-layanan" slug="jenis-layanan" />;
  }
  if (pathname === "/kasipem/master/jenis-kejadian") {
    return <MasterReferensiView key="jenis-kejadian" slug="jenis-kejadian" />;
  }
  if (pathname === "/kasipem/master/jabatan-pengurus") {
    return (
      <MasterReferensiView key="jabatan-pengurus" slug="jabatan-pengurus" />
    );
  }
  if (pathname === "/kasipem/master/seksi-kepengurusan") {
    return (
      <MasterReferensiView
        key="seksi-kepengurusan"
        slug="seksi-kepengurusan"
      />
    );
  }
  if (pathname === "/kasipem/potensi/keamanan") {
    return (
      <PotensiForm
        key="potensi-keamanan"
        eyebrow="DATA POTENSI · BAB I.H"
        title="Kelembagaan Keamanan (I.H)"
        subtitle="Input kondisi Pos Keamanan, CCTV, Cermin Tikung, APAR, KOJING, Satpam, serta agregasi otomatis Linmas per RW/RT."
        subbabPrefixes={["I.H"]}
      />
    );
  }
  if (pathname === "/kasipem/potensi/orbitas") {
    return (
      <PotensiForm
        key="potensi-orbitas"
        eyebrow="DATA POTENSI · BAB II.B"
        title="Orbitas — Sungai & Kerawanan Banjir (II.B)"
        subtitle="Input jumlah sungai/kali, nama sungai/kali yang melintas, dan status kerawanan banjir per RW/RT."
        subbabPrefixes={["II.B"]}
      />
    );
  }
  if (pathname === "/kasipem/potensi/rekap") {
    return <RekapPotensiPemView />;
  }

  // Modul KASI_EKBANG (Kasi Ekonomi & Pembangunan)
  if (pathname === "/kasiekbang/rencana-program-kerja") {
    return (
      <RencanaView
        key="kasiekbang-program-kerja"
        mode="KASI"
        defaultJenis="PROGRAM_KERJA"
      />
    );
  }
  if (pathname === "/kasiekbang/rencana-giat") {
    return (
      <RencanaView
        key="kasiekbang-rencana-giat"
        mode="KASI"
        defaultJenis="RENCANA_GIAT"
      />
    );
  }
  if (pathname === "/kasiekbang/potensi/ekonomi") {
    return (
      <PotensiForm
        key="potensi-ekonomi"
        eyebrow="DATA POTENSI · BAB I.F"
        title="Kelembagaan Ekonomi (I.F)"
        subtitle="Input jumlah unit, anggota koperasi, dan tenaga kerja pada 16 jenis usaha kelembagaan ekonomi per RW/RT."
        subbabPrefixes={["I.F"]}
      />
    );
  }
  if (pathname === "/kasiekbang/potensi/luas-daerah") {
    return (
      <PotensiForm
        key="potensi-luas-daerah"
        eyebrow="DATA POTENSI · BAB II.A"
        title="Luas Daerah (II.A)"
        subtitle="Input luas wilayah menurut penggunaan lahan dan titik parkir per RW/RT."
        subbabPrefixes={["II.A"]}
      />
    );
  }
  if (pathname === "/kasiekbang/potensi/sda") {
    return (
      <PotensiForm
        key="potensi-sda"
        eyebrow="DATA POTENSI · BAB II.C"
        title="Sumber Daya Air (II.C)"
        subtitle="Input sarana air minum, kualitas air minum, sumur resapan, serta taman dan kualitas udara per RW/RT."
        subbabPrefixes={["II.C"]}
        segments={SDA_SEGMENTS}
      />
    );
  }
  if (pathname === "/kasiekbang/potensi/prasarana") {
    return (
      <PotensiForm
        key="potensi-prasarana"
        eyebrow="DATA POTENSI · BAB IV.A–L"
        title="Prasarana & Sarana (IV.A–L)"
        subtitle="Input 12 bidang prasarana & sarana fisik beserta kondisi baik/rusak per RW/RT."
        subbabPrefixes={["IV."]}
        segments={PRASARANA_SEGMENTS}
      />
    );
  }
  if (pathname === "/kasiekbang/daftar-proyek") {
    return <ProyekView />;
  }
  if (pathname === "/kasiekbang/master/mata-pencaharian") {
    return (
      <MasterReferensiView key="mata-pencaharian" slug="mata-pencaharian" />
    );
  }
  if (pathname === "/kasiekbang/master/pekerjaan") {
    return <MasterReferensiView key="pekerjaan" slug="pekerjaan" />;
  }
  if (pathname === "/kasiekbang/master/jenis-usaha-ekonomi") {
    return (
      <MasterReferensiView
        key="jenis-usaha-ekonomi"
        slug="jenis-usaha-ekonomi"
      />
    );
  }
  if (pathname === "/kasiekbang/analisis-prasarana") {
    return <AnalisisPrasaranaView />;
  }
  if (pathname === "/kasiekbang/laporan") {
    return <LaporanKasiView mode="KASI" />;
  }

  // Modul KASI_KESOS (Kasi Kesejahteraan Sosial)
  if (pathname === "/kasikesos/rencana-program-kerja") {
    return (
      <RencanaView
        key="kasikesos-program-kerja"
        mode="KASI"
        defaultJenis="PROGRAM_KERJA"
      />
    );
  }
  if (pathname === "/kasikesos/rencana-giat") {
    return (
      <RencanaView
        key="kasikesos-rencana-giat"
        mode="KASI"
        defaultJenis="RENCANA_GIAT"
      />
    );
  }
  if (pathname === "/kasikesos/potensi/ormas") {
    return (
      <PotensiForm
        key="potensi-ormas"
        eyebrow="DATA POTENSI · BAB I.D"
        title="Ormas / Kelompok (I.D)"
        subtitle="Input jumlah unit/kelompok dan anggota Karang Taruna, Posyandu, Pengajian, Arisan, dan Relawan Kebencanaan per RW/RT."
        subbabPrefixes={["I.D"]}
      />
    );
  }
  if (pathname === "/kasikesos/potensi/politik") {
    return (
      <PotensiForm
        key="potensi-politik"
        eyebrow="DATA POTENSI · BAB I.E"
        title="Kelembagaan Politik (I.E)"
        subtitle="Input nama partai politik dan lokasi jalan sekretariat per RW/RT (kosong = NIHIL)."
        subbabPrefixes={["I.E"]}
      />
    );
  }
  if (pathname === "/kasikesos/potensi/pendidikan") {
    return (
      <PotensiForm
        key="potensi-pendidikan"
        eyebrow="DATA POTENSI · BAB I.G"
        title="Lembaga Pendidikan (I.G)"
        subtitle="Input jumlah unit dan tenaga pengajar/guru/dosen pada 13 jenis lembaga pendidikan per RW/RT."
        subbabPrefixes={["I.G"]}
      />
    );
  }
  if (pathname === "/kasikesos/master/agama") {
    return <MasterReferensiView key="agama" slug="agama" />;
  }
  if (pathname === "/kasikesos/master/pendidikan") {
    return <MasterReferensiView key="pendidikan" slug="pendidikan" />;
  }
  if (pathname === "/kasikesos/master/golongan-darah") {
    return <MasterReferensiView key="golongan-darah" slug="golongan-darah" />;
  }
  if (pathname === "/kasikesos/master/etnis") {
    return <MasterReferensiView key="etnis" slug="etnis" />;
  }
  if (pathname === "/kasikesos/master/disabilitas") {
    return <MasterReferensiView key="disabilitas" slug="disabilitas" />;
  }
  if (pathname === "/kasikesos/analisis-sdm/umur") {
    return <AnalisisSdmView key="sdm-umur" dimensi="umur" />;
  }
  if (pathname === "/kasikesos/analisis-sdm/pendidikan") {
    return <AnalisisSdmView key="sdm-pendidikan" dimensi="pendidikan" />;
  }
  if (pathname === "/kasikesos/analisis-sdm/disabilitas") {
    return <AnalisisSdmView key="sdm-disabilitas" dimensi="disabilitas" />;
  }
  if (pathname === "/kasikesos/analisis-sdm/tenaga-kerja") {
    return <AnalisisSdmView key="sdm-tenaga-kerja" dimensi="tenaga-kerja" />;
  }
  if (pathname === "/kasikesos/analisis-sdm/mata-pencaharian") {
    return (
      <AnalisisSdmView key="sdm-mata-pencaharian" dimensi="mata-pencaharian" />
    );
  }
  if (pathname === "/kasikesos/analisis-sdm/agama") {
    return <AnalisisSdmView key="sdm-agama" dimensi="agama" />;
  }
  if (pathname === "/kasikesos/laporan") {
    return <LaporanKasiView mode="KASI" />;
  }

  notFound();
}
