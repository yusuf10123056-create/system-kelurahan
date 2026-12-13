"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Download, Printer } from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { printOfficialSectionsDocument } from "@/lib/print-official";
import { useLaporanBulanan } from "@/lib/api/agregat-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";

type ReportTab =
  | "A1"
  | "A2"
  | "PENGURUS_LINMAS"
  | "LAMPID"
  | "AGAMA"
  | "PDMP"
  | "UMUR"
  | "PERKEMBANGAN"
  | "PROFIL_RW";

const BULAN_NAMA = [
  "JANUARI",
  "FEBRUARI",
  "MARET",
  "APRIL",
  "MEI",
  "JUNI",
  "JULI",
  "AGUSTUS",
  "SEPTEMBER",
  "OKTOBER",
  "NOVEMBER",
  "DESEMBER",
];

function LaporanBulananInner({ embedded = false }: { embedded?: boolean }) {
  const searchParams = useSearchParams();
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";

  const [tab, setTab] = React.useState<ReportTab>("LAMPID");
  const reportContainerRef = React.useRef<HTMLDivElement>(null);
  const [bulan, setBulan] = React.useState(() =>
    new Date().toISOString().slice(0, 7)
  );

  const { data } = useLaporanBulanan(
    bulan,
    rwParam || undefined,
    rtParam || undefined
  );

  const a1Rows = React.useMemo(() => data?.a1 ?? [], [data]);
  const a2Rows = React.useMemo(() => data?.a2 ?? [], [data]);
  const bukuPengurusLinmasRows = React.useMemo(
    () => data?.pengurus_linmas ?? [],
    [data]
  );
  const lampidRwRows = React.useMemo(() => data?.lampid ?? [], [data]);
  const agamaRwRows = React.useMemo(() => data?.agama ?? [], [data]);
  const pdmpData = React.useMemo(
    () => data?.pdmp ?? { pendRows: [], mpRows: [] },
    [data]
  );
  const umurData = React.useMemo(() => data?.umur ?? [], [data]);
  const perkembanganRows = React.useMemo(
    () => data?.perkembangan ?? [],
    [data]
  );
  const profilRwRows = React.useMemo(() => data?.profil_rw ?? [], [data]);

  const handlePrint = () => {
    const container = reportContainerRef.current;
    const TAB_TITLES: Record<ReportTab, string> = {
      A1: "Buku Induk Penduduk Tetap",
      A2: "Buku Penduduk Sementara / Musiman",
      PENGURUS_LINMAS: "Buku Data Pengurus RW-RT & Anggota Linmas",
      LAMPID: "Laporan Bulanan Penduduk (LAMPID)",
      AGAMA: "Laporan Penduduk Menurut Golongan Agama",
      PDMP: "Laporan Penduduk Menurut Pendidikan & Mata Pencaharian (PDMP)",
      UMUR: "Laporan Penduduk Menurut Kelompok Umur",
      PERKEMBANGAN: "Buku Perkembangan Penduduk",
      PROFIL_RW: "Profil RW",
    };

    const tableEl = container?.querySelector("table");
    let bodyHtml = "";
    if (tableEl) {
      const cloned = tableEl.cloneNode(true) as HTMLTableElement;
      cloned.className = "tbl compact";
      bodyHtml = cloned.outerHTML;
    } else if (container) {
      bodyHtml = container.innerHTML;
    }

    printOfficialSectionsDocument({
      docTitle: `${TAB_TITLES[tab]} — ${namaBulan} ${tahunNum}`,
      title: TAB_TITLES[tab],
      subtitle: `${INSTANSI_CONFIG.namaKelurahan} \u2022 Bulan ${namaBulan} ${tahunNum}`,
      bodyHtml,
      orientation: tab === "PROFIL_RW" ? "portrait" : "landscape",
    });
  };

  const handleExportCsv = () => {
    const esc = (v: string | number) => {
      const s = String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    let lines: string[] = [];

    if (tab === "A1") {
      const headers = [
        "NO",
        "TGL. UPDATE",
        "RT",
        "RW",
        "Alamat",
        "Kode Keluarga",
        "No.Urt.Keluarga",
        "Nama Kepala Keluarga",
        "Nama Anggota Keluarga",
        "NIK",
        "Hubungan",
        "Status",
        "Tgl.kawin",
        "Jenis Kelamin",
        "Tempat Lahir",
        "Tanggal Lahir",
        "Tempat, Tgl.lahir",
        "Usia",
        "Agama",
        "Etnis / Suku",
        "Pendidikan",
        "Standar Usia Sekolah",
        "Pekerjaan",
        "GOL DARAH",
        "NM_AYAH",
        "NM_IBU",
        "TGL.KK",
      ];
      lines = [
        headers.map(esc).join(","),
        ...a1Rows.map((r) =>
          [
            r.no,
            r.tglUpdate,
            r.rt,
            r.rw,
            r.alamat,
            r.kodeKeluarga,
            r.noUrutKeluarga,
            r.namaKepala,
            r.namaAnggota,
            r.nik,
            r.hubungan,
            r.status,
            r.tglKawin,
            r.jk,
            r.tempatLahir,
            r.tglLahir,
            r.ttl,
            r.usia,
            r.agama,
            r.etnis,
            r.pendidikan,
            r.standarUsiaSekolah,
            r.pekerjaan,
            r.golDarah,
            r.nmAyah,
            r.nmIbu,
            r.tglKk,
          ]
            .map(esc)
            .join(",")
        ),
      ];
    } else if (tab === "A2") {
      const headers = [
        "NO",
        "NAMA",
        "L/P",
        "TEMPAT, TGL. LAHIR",
        "STATUS",
        "AGAMA",
        "PENDIDIKAN",
        "PEKERJAAN",
        "KEDUDUKAN DALAM KELUARGA",
        "ALAMAT ASAL",
        "DALAM KOTA BANDUNG",
        "LUAR KOTA BANDUNG JAWA BARAT",
        "LUAR KOTA BANDUNG LUAR JAWA BARAT",
        "TGL. MULAI TINGGAL DI RT/RW",
        "DOKUMENTASI YANG ADA",
        "MAKSUD DAN TUJUAN KEDATANGAN",
      ];
      lines = [
        headers.map(esc).join(","),
        ...a2Rows.map((r) =>
          [
            r.no,
            r.nama,
            r.jk,
            r.ttl,
            r.status,
            r.agama,
            r.pendidikan,
            r.pekerjaan,
            r.kedudukan,
            r.asal,
            r.dalamKota,
            r.luarKotaJabar,
            r.luarJabar,
            r.tglMulai,
            r.dokumentasi,
            r.maksud,
          ]
            .map(esc)
            .join(",")
        ),
      ];
    } else if (tab === "PENGURUS_LINMAS") {
      const headers = [
        "No.",
        "Nama",
        "L/P",
        "Tempat, Tgl.Lahir",
        "Status",
        "Agama",
        "Pendidikan",
        "Pekerjaan",
        "Alamat RT/RW",
        "JABATAN",
        "Masa Bakti s.d",
        "Foto",
      ];
      lines = [
        headers.map(esc).join(","),
        ...bukuPengurusLinmasRows.map((r) =>
          [
            r.no,
            r.nama,
            r.jk,
            r.ttl,
            r.status,
            r.agama,
            r.pendidikan,
            r.pekerjaan,
            r.alamatRtRw,
            r.jabatan,
            r.masaBakti,
            r.foto,
          ]
            .map(esc)
            .join(",")
        ),
      ];
    } else {
      const headers = ["NO", "KELOMPOK UMUR", "LK", "PR", "LK+PR"];
      const sumLahir = lampidRwRows.reduce((s, r) => s + r.lahir.t, 0);
      const sumMati = lampidRwRows.reduce((s, r) => s + r.mati.t, 0);
      const sumPindahDatang = lampidRwRows.reduce(
        (s, r) => s + r.pindah.t + r.datang.t,
        0
      );
      lines = [
        headers.join(","),
        ...umurData.map((r, i) =>
          [i + 1, `"${r.label}"`, r.quad.total.l, r.quad.total.p, r.quad.total.t].join(",")
        ),
        ["", `"LAMPID ${bulan}"`, sumLahir, sumMati, sumPindahDatang].join(","),
      ];
    }

    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-${tab.toLowerCase()}-${bulan}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [tahunNum, bulanNum] = bulan.split("-").map(Number);
  const namaBulan = BULAN_NAMA[(bulanNum || 1) - 1] ?? "DESEMBER";

  return (
    <div className="space-y-5">
      {!embedded ? (
        <div className="print-hidden">
          <PageHeader
            eyebrow="LAPORAN KEPENDUDUKAN"
            eyebrowIcon="BarChart3"
            title={`Laporan Bulanan & Buku Perkembangan ${INSTANSI_CONFIG.namaKelurahan}`}
            subtitle="Rekap otomatis sesuai format resmi kelurahan (LAMPID, Golongan Agama, PDMP, Kelompok Umur, Perkembangan Penduduk, dan Profil RW)."
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrint}
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak PDF</span>
                </Button>
                <Button type="button" variant="outline" onClick={handleExportCsv}>
                  <Download className="h-4 w-4" />
                  <span>Export Excel/CSV</span>
                </Button>
              </>
            }
          />
        </div>
      ) : (
        <div className="print-hidden flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Laporan Bulanan Penduduk
            </h2>
            <p className="text-xs text-muted-foreground">
              Rekap data penduduk tetap, penduduk sementara, pengurus &amp; Linmas, LAMPID, golongan agama, pendidikan &amp; mata pencaharian, kelompok umur, buku perkembangan, dan profil RW.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
            >
              <Printer className="h-4 w-4" />
              <span>Cetak PDF</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
            >
              <Download className="h-4 w-4" />
              <span>Export Excel/CSV</span>
            </Button>
          </div>
        </div>
      )}

      {/* Tab Pilihan Format Laporan */}
      <div className="print-hidden flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-1 shadow-xs">
        {(
          [
            { id: "A1", label: "Penduduk Tetap" },
            { id: "A2", label: "Penduduk Sementara" },
            { id: "PENGURUS_LINMAS", label: "Pengurus & Linmas" },
            { id: "LAMPID", label: "LAMPID" },
            { id: "AGAMA", label: "Golongan Agama" },
            { id: "PDMP", label: "PDMP" },
            { id: "UMUR", label: "Kelompok Umur" },
            { id: "PERKEMBANGAN", label: "Buku Perkembangan" },
            { id: "PROFIL_RW", label: "Profil RW" },
          ] as { id: ReportTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="print-hidden">
        <FilterBar
          searchPlaceholder="Filter wilayah memakai dropdown RW/RT..."
          showRwFilter
          showRtFilter
          extraSlot={
            <div className="w-full md:w-44">
              <Input
                type="month"
                value={bulan}
                onChange={(e) => setBulan(e.target.value)}
                aria-label="Pilih Bulan Laporan"
              />
            </div>
          }
        />
      </div>

      <div ref={reportContainerRef}>
      {/* TAB A.1: BUKU INDUK PENDUDUK TETAP */}
      {tab === "A1" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              BUKU INDUK PENDUDUK TETAP (RT/RW)
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {INSTANSI_CONFIG.namaKelurahan} — BULAN: {namaBulan} {tahunNum}
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[11px] tabular-nums whitespace-nowrap">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th className="border-r border-border px-2 py-2">NO</th>
                  <th className="border-r border-border px-2 py-2">TGL. UPDATE</th>
                  <th className="border-r border-border px-2 py-2">RT</th>
                  <th className="border-r border-border px-2 py-2">RW</th>
                  <th className="border-r border-border px-3 py-2">Alamat</th>
                  <th className="border-r border-border px-2 py-2">Kode Keluarga</th>
                  <th className="border-r border-border px-2 py-2 text-center">No.Urt.Keluarga</th>
                  <th className="border-r border-border px-3 py-2">Nama Kepala Keluarga</th>
                  <th className="border-r border-border px-3 py-2">Nama Anggota Keluarga</th>
                  <th className="border-r border-border px-2 py-2">NIK</th>
                  <th className="border-r border-border px-2 py-2">Hubungan</th>
                  <th className="border-r border-border px-2 py-2">Status</th>
                  <th className="border-r border-border px-2 py-2">Tgl.kawin</th>
                  <th className="border-r border-border px-2 py-2">Jenis Kelamin</th>
                  <th className="border-r border-border px-2 py-2">Tempat Lahir</th>
                  <th className="border-r border-border px-2 py-2">Tanggal Lahir</th>
                  <th className="border-r border-border px-3 py-2">Tempat, Tgl.lahir</th>
                  <th className="border-r border-border px-2 py-2 text-center">Usia</th>
                  <th className="border-r border-border px-2 py-2">Agama</th>
                  <th className="border-r border-border px-2 py-2">Etnis / Suku</th>
                  <th className="border-r border-border px-2 py-2">Pendidikan</th>
                  <th className="border-r border-border px-2 py-2">Standar Usia Sekolah</th>
                  <th className="border-r border-border px-2 py-2">Pekerjaan</th>
                  <th className="border-r border-border px-2 py-2">GOL DARAH</th>
                  <th className="border-r border-border px-2 py-2">NM_AYAH</th>
                  <th className="border-r border-border px-2 py-2">NM_IBU</th>
                  <th className="px-2 py-2">TGL.KK</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {a1Rows.map((r) => (
                  <tr key={r.no} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-2">{r.no}</td>
                    <td className="border-r border-border px-2 py-2">{r.tglUpdate}</td>
                    <td className="border-r border-border px-2 py-2">{r.rt}</td>
                    <td className="border-r border-border px-2 py-2">{r.rw}</td>
                    <td className="border-r border-border px-3 py-2">{r.alamat}</td>
                    <td className="border-r border-border px-2 py-2 font-mono">{r.kodeKeluarga}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.noUrutKeluarga}</td>
                    <td className="border-r border-border px-3 py-2">{r.namaKepala}</td>
                    <td className="border-r border-border px-3 py-2 font-semibold">{r.namaAnggota}</td>
                    <td className="border-r border-border px-2 py-2 font-mono">{r.nik}</td>
                    <td className="border-r border-border px-2 py-2">{r.hubungan}</td>
                    <td className="border-r border-border px-2 py-2">{r.status}</td>
                    <td className="border-r border-border px-2 py-2">{r.tglKawin}</td>
                    <td className="border-r border-border px-2 py-2">{r.jk}</td>
                    <td className="border-r border-border px-2 py-2">{r.tempatLahir}</td>
                    <td className="border-r border-border px-2 py-2">{r.tglLahir}</td>
                    <td className="border-r border-border px-3 py-2">{r.ttl}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.usia}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama}</td>
                    <td className="border-r border-border px-2 py-2">{r.etnis}</td>
                    <td className="border-r border-border px-2 py-2">{r.pendidikan}</td>
                    <td className="border-r border-border px-2 py-2">{r.standarUsiaSekolah}</td>
                    <td className="border-r border-border px-2 py-2">{r.pekerjaan}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.golDarah}</td>
                    <td className="border-r border-border px-2 py-2">{r.nmAyah}</td>
                    <td className="border-r border-border px-2 py-2">{r.nmIbu}</td>
                    <td className="px-2 py-2">{r.tglKk}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB A.2: PENDUDUK SEMENTARA */}
      {tab === "A2" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              BUKU PENDUDUK SEMENTARA / MUSIMAN
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {INSTANSI_CONFIG.namaKelurahan} — BULAN: {namaBulan} {tahunNum}
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th rowSpan={2} className="border-r border-border px-2 py-2">NO</th>
                  <th rowSpan={2} className="border-r border-border px-3 py-2">NAMA</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2 text-center">L/P</th>
                  <th rowSpan={2} className="border-r border-border px-3 py-2">TEMPAT, TGL. LAHIR</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">STATUS</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">AGAMA</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">PENDIDIKAN</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">PEKERJAAN</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">KEDUDUKAN DALAM KELUARGA</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5 text-center">ALAMAT ASAL</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">TGL. MULAI TINGGAL</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">DOKUMENTASI</th>
                  <th rowSpan={2} className="px-3 py-2">MAKSUD & TUJUAN</th>
                </tr>
                <tr className="border-b border-border bg-slate-50/70 text-[10px] font-semibold text-slate-500">
                  <th className="border-r border-border px-2 py-1 text-center">DALAM KOTA BANDUNG</th>
                  <th className="border-r border-border px-2 py-1 text-center">LUAR KOTA JABAR</th>
                  <th className="border-r border-border px-2 py-1 text-center">LUAR JABAR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {a2Rows.map((r) => (
                  <tr key={r.no} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-2">{r.no}</td>
                    <td className="border-r border-border px-3 py-2 font-semibold">{r.nama}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.jk}</td>
                    <td className="border-r border-border px-3 py-2">{r.ttl}</td>
                    <td className="border-r border-border px-2 py-2">{r.status}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama}</td>
                    <td className="border-r border-border px-2 py-2">{r.pendidikan}</td>
                    <td className="border-r border-border px-2 py-2">{r.pekerjaan}</td>
                    <td className="border-r border-border px-2 py-2">{r.kedudukan}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.dalamKota}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.luarKotaJabar}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.luarJabar}</td>
                    <td className="border-r border-border px-2 py-2">{r.tglMulai}</td>
                    <td className="border-r border-border px-2 py-2">{r.dokumentasi}</td>
                    <td className="px-3 py-2">{r.maksud}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB B: BUKU DATA PENGURUS RW-RT-ANGGOTA LINMAS */}
      {tab === "PENGURUS_LINMAS" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              BUKU DATA PENGURUS RW-RT-ANGGOTA LINMAS
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {INSTANSI_CONFIG.namaKelurahan} — BULAN: {namaBulan} {tahunNum}
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[11px] tabular-nums whitespace-nowrap">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th className="border-r border-border px-2 py-2">No.</th>
                  <th className="border-r border-border px-3 py-2">Nama</th>
                  <th className="border-r border-border px-2 py-2 text-center">L/P</th>
                  <th className="border-r border-border px-3 py-2">Tempat, Tgl.Lahir</th>
                  <th className="border-r border-border px-2 py-2">Status</th>
                  <th className="border-r border-border px-2 py-2">Agama</th>
                  <th className="border-r border-border px-2 py-2">Pendidikan</th>
                  <th className="border-r border-border px-2 py-2">Pekerjaan</th>
                  <th className="border-r border-border px-3 py-2">Alamat RT/RW</th>
                  <th className="border-r border-border px-2 py-2">JABATAN</th>
                  <th className="border-r border-border px-2 py-2">Masa Bakti s.d</th>
                  <th className="px-2 py-2">Foto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bukuPengurusLinmasRows.map((r) => (
                  <tr key={r.no} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-2">{r.no}</td>
                    <td className="border-r border-border px-3 py-2 font-semibold">{r.nama}</td>
                    <td className="border-r border-border px-2 py-2 text-center">{r.jk}</td>
                    <td className="border-r border-border px-3 py-2">{r.ttl}</td>
                    <td className="border-r border-border px-2 py-2">{r.status}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama}</td>
                    <td className="border-r border-border px-2 py-2">{r.pendidikan}</td>
                    <td className="border-r border-border px-2 py-2">{r.pekerjaan}</td>
                    <td className="border-r border-border px-3 py-2">{r.alamatRtRw}</td>
                    <td className="border-r border-border px-2 py-2 font-medium">{r.jabatan}</td>
                    <td className="border-r border-border px-2 py-2">{r.masaBakti}</td>
                    <td className="px-2 py-2">{r.foto}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 1: LAMPID */}
      {tab === "LAMPID" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              LAPORAN PENDUDUK {INSTANSI_CONFIG.namaKelurahan.toUpperCase()} — REGISTER PENDUDUK (LAHIR, MATI, PINDAH, DATANG)
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              BULAN: {namaBulan} {tahunNum}
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th rowSpan={2} className="border-r border-border px-2 py-2">NO</th>
                  <th rowSpan={2} className="border-r border-border px-3 py-2">RW</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">JML RT</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">JML UMPI</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">AWAL BULAN</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">LAHIR</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">MATI</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">PINDAH</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">DATANG</th>
                  <th colSpan={3} className="bg-primary-soft/50 px-2 py-1.5 text-primary">PENDUDUK AKHIR</th>
                </tr>
                <tr className="border-b border-border bg-slate-50/70 text-[10px] font-semibold text-slate-500">
                  {Array.from({ length: 6 }).map((_, gIdx) => (
                    <React.Fragment key={gIdx}>
                      <th className="border-r border-border px-2 py-1">LK</th>
                      <th className="border-r border-border px-2 py-1">PR</th>
                      <th className="border-r border-border px-2 py-1">LK+PR</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lampidRwRows.map((r) => (
                  <tr key={r.rw.id} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-2">{r.no}</td>
                    <td className="border-r border-border px-3 py-2 font-semibold">RW {r.rw.no}</td>
                    <td className="border-r border-border px-2 py-2">{r.jmlRt}</td>
                    <td className="border-r border-border px-2 py-2">{r.jmlUmpi}</td>
                    {[r.awal, r.lahir, r.mati, r.pindah, r.datang, r.akhir].map((grp, i) => (
                      <React.Fragment key={i}>
                        <td className="border-r border-border px-2 py-2">{grp.l}</td>
                        <td className="border-r border-border px-2 py-2">{grp.p}</td>
                        <td className={`border-r border-border px-2 py-2 font-semibold ${i === 5 ? "bg-primary-soft/20 text-primary" : ""}`}>{grp.t}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: AGAMA */}
      {tab === "AGAMA" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              LAPORAN PENDUDUK BERDASARKAN JUMLAH RT, RW DAN GOLONGAN AGAMA
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              BULAN: {namaBulan} {tahunNum}
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th rowSpan={2} className="border-r border-border px-2 py-2">NO</th>
                  <th rowSpan={2} className="border-r border-border px-3 py-2">RW</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">JML RT</th>
                  <th colSpan={4} className="border-r border-border px-2 py-1.5">JUMLAH UMPI (KK)</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">JML PENDUDUK</th>
                  <th colSpan={7} className="px-2 py-1.5">GOLONGAN AGAMA</th>
                </tr>
                <tr className="border-b border-border bg-slate-50/70 text-[10px] font-semibold text-slate-500">
                  <th className="border-r border-border px-2 py-1">WNI</th>
                  <th className="border-r border-border px-2 py-1">WNI KET</th>
                  <th className="border-r border-border px-2 py-1">WNA</th>
                  <th className="border-r border-border px-2 py-1">JML</th>
                  <th className="border-r border-border px-2 py-1">LK</th>
                  <th className="border-r border-border px-2 py-1">PR</th>
                  <th className="border-r border-border px-2 py-1">LK+PR</th>
                  <th className="border-r border-border px-2 py-1">ISLAM</th>
                  <th className="border-r border-border px-2 py-1">KRISTEN</th>
                  <th className="border-r border-border px-2 py-1">KATHOLIK</th>
                  <th className="border-r border-border px-2 py-1">HINDU</th>
                  <th className="border-r border-border px-2 py-1">BUDHA</th>
                  <th className="border-r border-border px-2 py-1">LAIN-LAIN</th>
                  <th className="px-2 py-1">JUMLAH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {agamaRwRows.map((r) => (
                  <tr key={r.rw.id} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-2">{r.no}</td>
                    <td className="border-r border-border px-3 py-2 font-semibold">RW {r.rw.no}</td>
                    <td className="border-r border-border px-2 py-2">{r.jmlRt}</td>
                    <td className="border-r border-border px-2 py-2">{r.umpi.wni}</td>
                    <td className="border-r border-border px-2 py-2">{r.umpi.ket}</td>
                    <td className="border-r border-border px-2 py-2">{r.umpi.wna}</td>
                    <td className="border-r border-border px-2 py-2 font-semibold">{r.umpi.jml}</td>
                    <td className="border-r border-border px-2 py-2">{r.penduduk.l}</td>
                    <td className="border-r border-border px-2 py-2">{r.penduduk.p}</td>
                    <td className="border-r border-border px-2 py-2 font-semibold">{r.penduduk.t}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama.islam}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama.kristen}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama.katholik}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama.hindu}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama.budha}</td>
                    <td className="border-r border-border px-2 py-2">{r.agama.lain}</td>
                    <td className="px-2 py-2 font-semibold text-primary">{r.agama.jml}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: PDMP */}
      {tab === "PDMP" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              LAPORAN PENDUDUK BERDASARKAN PENDIDIKAN DAN MATA PENCAHARIAN (PDMP)
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              BULAN: {namaBulan} {tahunNum}
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th rowSpan={2} className="border-r border-border px-2 py-2">NO</th>
                  <th rowSpan={2} className="border-r border-border px-3 py-2 text-left">PENDIDIKAN / MATA PENCAHARIAN</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">W.N.I.</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">W.N. KETURUNAN</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">W.N. ASING</th>
                  <th colSpan={3} className="bg-primary-soft/50 px-2 py-1.5 text-primary">JUMLAH</th>
                </tr>
                <tr className="border-b border-border bg-slate-50/70 text-[10px] font-semibold text-slate-500">
                  {Array.from({ length: 4 }).map((_, gIdx) => (
                    <React.Fragment key={gIdx}>
                      <th className="border-r border-border px-2 py-1">LK</th>
                      <th className="border-r border-border px-2 py-1">PR</th>
                      <th className="border-r border-border px-2 py-1">LK+PR</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="bg-slate-100/80 text-left font-bold text-foreground">
                  <td className="border-r border-border px-2 py-1.5">A</td>
                  <td colSpan={13} className="px-3 py-1.5">PENDIDIKAN</td>
                </tr>
                {pdmpData.pendRows.map((r) => (
                  <tr key={`p-${r.no}`} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-1.5">{r.no}</td>
                    <td className="border-r border-border px-3 py-1.5 text-left font-medium">{r.label}</td>
                    {[r.quad.wni, r.quad.ket, r.quad.wna, r.quad.total].map((grp, i) => (
                      <React.Fragment key={i}>
                        <td className="border-r border-border px-2 py-1.5">{grp.l}</td>
                        <td className="border-r border-border px-2 py-1.5">{grp.p}</td>
                        <td className={`border-r border-border px-2 py-1.5 font-semibold ${i === 3 ? "bg-primary-soft/20 text-primary" : ""}`}>{grp.t}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                ))}
                <tr className="bg-slate-100/80 text-left font-bold text-foreground">
                  <td className="border-r border-border px-2 py-1.5">B</td>
                  <td colSpan={13} className="px-3 py-1.5">MATA PENCAHARIAN</td>
                </tr>
                {pdmpData.mpRows.map((r) => (
                  <tr key={`m-${r.no}`} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-1.5">{r.no}</td>
                    <td className="border-r border-border px-3 py-1.5 text-left font-medium">{r.label}</td>
                    {[r.quad.wni, r.quad.ket, r.quad.wna, r.quad.total].map((grp, i) => (
                      <React.Fragment key={i}>
                        <td className="border-r border-border px-2 py-1.5">{grp.l}</td>
                        <td className="border-r border-border px-2 py-1.5">{grp.p}</td>
                        <td className={`border-r border-border px-2 py-1.5 font-semibold ${i === 3 ? "bg-primary-soft/20 text-primary" : ""}`}>{grp.t}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: UMUR */}
      {tab === "UMUR" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              LAPORAN PENDUDUK BERDASARKAN KELOMPOK UMUR
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              BULAN: {namaBulan} {tahunNum}
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th rowSpan={2} className="border-r border-border px-2 py-2">NO</th>
                  <th rowSpan={2} className="border-r border-border px-3 py-2">UMUR</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">WNI</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">W.N.I KET.</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">W.N.A</th>
                  <th colSpan={3} className="bg-primary-soft/50 px-2 py-1.5 text-primary">JUMLAH TOTAL</th>
                </tr>
                <tr className="border-b border-border bg-slate-50/70 text-[10px] font-semibold text-slate-500">
                  {Array.from({ length: 4 }).map((_, gIdx) => (
                    <React.Fragment key={gIdx}>
                      <th className="border-r border-border px-2 py-1">LK</th>
                      <th className="border-r border-border px-2 py-1">PR</th>
                      <th className="border-r border-border px-2 py-1">LK+PR</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {umurData.map((r) => (
                  <tr key={r.no} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-1.5">{r.no}</td>
                    <td className="border-r border-border px-3 py-1.5 font-semibold">{r.label}</td>
                    {[r.quad.wni, r.quad.ket, r.quad.wna, r.quad.total].map((grp, i) => (
                      <React.Fragment key={i}>
                        <td className="border-r border-border px-2 py-1.5">{grp.l}</td>
                        <td className="border-r border-border px-2 py-1.5">{grp.p}</td>
                        <td className={`border-r border-border px-2 py-1.5 font-semibold ${i === 3 ? "bg-primary-soft/20 text-primary" : ""}`}>{grp.t}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 5: BUKU PERKEMBANGAN PENDUDUK */}
      {tab === "PERKEMBANGAN" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border text-center">
            <CardTitle className="text-sm font-bold uppercase">
              BUKU PERKEMBANGAN PENDUDUK (RT/RW)
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Rekap Penduduk Tetap & Penduduk Sementara/Musiman berdasarkan Wilayah Asal
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-border bg-slate-50/90 font-semibold text-slate-600 uppercase">
                  <th rowSpan={2} className="border-r border-border px-2 py-2">NO</th>
                  <th rowSpan={2} className="border-r border-border px-3 py-2">RW</th>
                  <th colSpan={3} className="border-r border-border px-2 py-1.5">PENDUDUK TETAP</th>
                  <th colSpan={2} className="border-r border-border px-2 py-1.5">SEMENTARA: KOTA BANDUNG</th>
                  <th colSpan={2} className="border-r border-border px-2 py-1.5">SEMENTARA: JAWA BARAT</th>
                  <th colSpan={2} className="border-r border-border px-2 py-1.5">SEMENTARA: LUAR JABAR</th>
                  <th rowSpan={2} className="border-r border-border px-2 py-2">JML SEMENTARA</th>
                  <th colSpan={3} className="bg-primary-soft/50 px-2 py-1.5 text-primary">JUMLAH KESELURUHAN</th>
                </tr>
                <tr className="border-b border-border bg-slate-50/70 text-[10px] font-semibold text-slate-500">
                  <th className="border-r border-border px-2 py-1">LK</th>
                  <th className="border-r border-border px-2 py-1">PR</th>
                  <th className="border-r border-border px-2 py-1">JUMLAH</th>
                  <th className="border-r border-border px-2 py-1">LK</th>
                  <th className="border-r border-border px-2 py-1">PR</th>
                  <th className="border-r border-border px-2 py-1">LK</th>
                  <th className="border-r border-border px-2 py-1">PR</th>
                  <th className="border-r border-border px-2 py-1">LK</th>
                  <th className="border-r border-border px-2 py-1">PR</th>
                  <th className="border-r border-border px-2 py-1">LK</th>
                  <th className="border-r border-border px-2 py-1">PR</th>
                  <th className="px-2 py-1">JUMLAH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {perkembanganRows.map((r) => (
                  <tr key={r.rw.id} className="hover:bg-slate-50/60">
                    <td className="border-r border-border px-2 py-2">{r.no}</td>
                    <td className="border-r border-border px-3 py-2 font-semibold">RW {r.rw.no}</td>
                    <td className="border-r border-border px-2 py-2">{r.tetap.l}</td>
                    <td className="border-r border-border px-2 py-2">{r.tetap.p}</td>
                    <td className="border-r border-border px-2 py-2 font-semibold">{r.tetap.t}</td>
                    <td className="border-r border-border px-2 py-2">{r.kota.l}</td>
                    <td className="border-r border-border px-2 py-2">{r.kota.p}</td>
                    <td className="border-r border-border px-2 py-2">{r.jabar.l}</td>
                    <td className="border-r border-border px-2 py-2">{r.jabar.p}</td>
                    <td className="border-r border-border px-2 py-2">{r.luarJabar.l}</td>
                    <td className="border-r border-border px-2 py-2">{r.luarJabar.p}</td>
                    <td className="border-r border-border px-2 py-2 font-semibold">{r.semJml}</td>
                    <td className="border-r border-border px-2 py-2">{r.total.l}</td>
                    <td className="border-r border-border px-2 py-2">{r.total.p}</td>
                    <td className="bg-primary-soft/20 px-2 py-2 font-bold text-primary">{r.total.t}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 6: PROFIL RW */}
      {tab === "PROFIL_RW" && (
        <div className="grid gap-4 md:grid-cols-2">
          {profilRwRows.map((item) => (
            <Card key={item.rw.id} className="overflow-hidden">
              <CardHeader className="border-b border-border bg-slate-50/70 text-center">
                <CardTitle className="text-sm font-bold uppercase">
                  PROFIL RUKUN WARGA {item.rw.no}
                </CardTitle>
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                  {INSTANSI_CONFIG.namaKelurahan} • {INSTANSI_CONFIG.subjudulTopbar}
                </p>
              </CardHeader>
              <CardContent className="space-y-2 p-4 text-xs">
                <div className="grid grid-cols-2 gap-y-1.5 border-b border-border pb-3">
                  <span className="text-muted-foreground">RUKUN WARGA</span>
                  <span className="font-semibold">: {item.rw.no}</span>
                  <span className="text-muted-foreground">KELURAHAN</span>
                  <span className="font-semibold">: {INSTANSI_CONFIG.kodeWilayahSingkat.toUpperCase()}</span>
                  <span className="text-muted-foreground">KEADAAN BULAN</span>
                  <span className="font-semibold">: {namaBulan} {tahunNum}</span>
                </div>
                <div className="grid grid-cols-2 gap-y-1.5 pt-1">
                  <span className="text-muted-foreground">Jumlah RT Aktif</span>
                  <span className="font-semibold">: {item.jmlRt} RT</span>
                  <span className="text-muted-foreground">Jumlah KK (UMPI)</span>
                  <span className="font-semibold">: {item.jmlKk} KK</span>
                  <span className="text-muted-foreground">Penduduk Tetap</span>
                  <span className="font-semibold">: {item.pendudukTetap} Jiwa</span>
                  <span className="text-muted-foreground">Penduduk Sementara</span>
                  <span className="font-semibold">: {item.pendudukSementara} Jiwa</span>
                  <span className="text-muted-foreground">Pengurus RW</span>
                  <span className="font-semibold">: {item.pengurusRw} Orang</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}

export function LaporanBulananView({ embedded = false }: { embedded?: boolean }) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat laporan bulanan...
        </div>
      }
    >
      <LaporanBulananInner embedded={embedded} />
    </React.Suspense>
  );
}
