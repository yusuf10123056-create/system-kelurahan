"use client";

import * as React from "react";
import { Download, FileCheck2, Printer, ShieldAlert, Users, UserCheck } from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { printOfficialTableDocument } from "@/lib/print-official";
import { usePengurusList, useSkKepengurusanList } from "@/lib/api/pengurus-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { formatTanggalId } from "@/lib/data/kependudukanHelpers";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface RekapRwRow {
  rwId: string;
  rwNo: string;
  keterangan?: string | null;
  skCount: number;
  skNomorTerbaru: string;
  masaBaktiTerbaru: string;
  legalitasStatus: "AKTIF" | "HABIS" | "BELUM_ADA";
  pengurusRwCount: number;
  rtCount: number;
  pengurusRtCount: number;
  totalPersonal: number;
}

export function RekapPotensiPemView() {
  const { data: rwList = [] } = useRwList({ all: true });
  const { data: rtList = [] } = useRtList({ all: true });
  const { data: skList = [] } = useSkKepengurusanList();
  const { data: pengurusList = [] } = usePengurusList();

  const { rows, totals } = React.useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const sortedRw = [...rwList]
      .filter((r) => r.aktif)
      .sort((a, b) => Number(a.no) - Number(b.no) || a.no.localeCompare(b.no));

    const computed: RekapRwRow[] = sortedRw.map((rw) => {
      const rwSks = skList
        .filter((s) => s.rw_id === rw.id && !s.rt_id)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      const latestSk = rwSks[0];
      const activeSk = rwSks.find((s) => s.masa_bakti_akhir >= today);

      const legalitasStatus: RekapRwRow["legalitasStatus"] = activeSk
        ? "AKTIF"
        : rwSks.length > 0
          ? "HABIS"
          : "BELUM_ADA";

      const pengurusRwCount = pengurusList.filter(
        (p) => p.aktif && p.rw_id === rw.id && !p.rt_id
      ).length;

      const rtCount = rtList.filter(
        (rt) => rt.aktif && rt.rw_id === rw.id
      ).length;

      const pengurusRtCount = pengurusList.filter(
        (p) => p.aktif && p.rw_id === rw.id && Boolean(p.rt_id)
      ).length;

      return {
        rwId: rw.id,
        rwNo: rw.no,
        keterangan: rw.keterangan,
        skCount: rwSks.length,
        skNomorTerbaru: (activeSk ?? latestSk)?.nomor ?? "—",
        masaBaktiTerbaru:
          activeSk ?? latestSk
            ? `${formatTanggalId((activeSk ?? latestSk)!.masa_bakti_mulai)} s.d. ${formatTanggalId((activeSk ?? latestSk)!.masa_bakti_akhir)}`
            : "—",
        legalitasStatus,
        pengurusRwCount,
        rtCount,
        pengurusRtCount,
        totalPersonal: pengurusRwCount + pengurusRtCount,
      };
    });

    const totals = computed.reduce(
      (acc, r) => ({
        skAktif: acc.skAktif + (r.legalitasStatus === "AKTIF" ? 1 : 0),
        skHabis: acc.skHabis + (r.legalitasStatus === "HABIS" ? 1 : 0),
        pengurusRw: acc.pengurusRw + r.pengurusRwCount,
        rt: acc.rt + r.rtCount,
        pengurusRt: acc.pengurusRt + r.pengurusRtCount,
        totalPersonal: acc.totalPersonal + r.totalPersonal,
      }),
      {
        skAktif: 0,
        skHabis: 0,
        pengurusRw: 0,
        rt: 0,
        pengurusRt: 0,
        totalPersonal: 0,
      }
    );

    return { rows: computed, totals };
  }, [rwList, rtList, skList, pengurusList]);

  const handlePrint = () => {
    printOfficialTableDocument({
      title: "Rekap Potensi Kelembagaan",
      subtitle: "Rekap otomatis dari data SK Kepengurusan dan Pengurus RW/RT",
      columns: [
        { key: "rw", label: "RW", align: "center" },
        { key: "legalitas", label: "Legalitas SK RW", align: "center" },
        { key: "sk", label: "Nomor SK & Masa Bakti" },
        { key: "pengurusRw", label: "Pengurus RW", type: "number" },
        { key: "jumlahRt", label: "Jumlah RT", type: "number" },
        { key: "pengurusRt", label: "Pengurus RT", type: "number" },
        { key: "total", label: "Total Personal", type: "number" },
      ],
      rows: rows.map((r) => ({
        rw: `RW ${r.rwNo}`,
        legalitas: r.legalitasStatus,
        sk: `${r.skNomorTerbaru} (${r.masaBaktiTerbaru})`,
        pengurusRw: r.pengurusRwCount,
        jumlahRt: r.rtCount,
        pengurusRt: r.pengurusRtCount,
        total: r.totalPersonal,
      })),
      orientation: "landscape",
    });
  };

  const handleExportCsv = () => {
    const headers = [
      "RW",
      "STATUS LEGALITAS SK",
      "NOMOR SK TERBARU",
      "MASA BAKTI",
      "PENGURUS RW",
      "JUMLAH RT",
      "PENGURUS RT",
      "TOTAL PERSONAL",
    ];
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          `RW ${r.rwNo}`,
          r.legalitasStatus,
          `"${r.skNomorTerbaru}"`,
          `"${r.masaBaktiTerbaru}"`,
          r.pengurusRwCount,
          r.rtCount,
          r.pengurusRtCount,
          r.totalPersonal,
        ].join(",")
      ),
      [
        '"TOTAL KELURAHAN"',
        "",
        "",
        "",
        totals.pengurusRw,
        totals.rt,
        totals.pengurusRt,
        totals.totalPersonal,
      ].join(","),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-potensi-kelembagaan-iac-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="print-hidden">
        <PageHeader
          eyebrow="REKAP POTENSI • KASI PEM"
          eyebrowIcon="TableProperties"
          title="Rekap Potensi Kelembagaan"
          subtitle="Dihitung otomatis dari data SK Kepengurusan dan Pengurus RW/RT (baca saja)."
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handlePrint}
                disabled={rows.length === 0}
              >
                <Printer className="h-4 w-4" />
                <span>Cetak PDF</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleExportCsv}
                disabled={rows.length === 0}
              >
                <Download className="h-4 w-4" />
                <span>Export Excel/CSV</span>
              </Button>
            </>
          }
        />
      </div>

      {/* Ringkasan KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Legalitas SK RW Aktif</span>
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-foreground">
              {totals.skAktif} / {rows.length} RW
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            {totals.skHabis > 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                <ShieldAlert className="h-3.5 w-3.5" />
                {totals.skHabis} RW masa bakti SK habis
              </span>
            ) : (
              "Seluruh RW memiliki SK aktif"
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <UserCheck className="h-3.5 w-3.5 text-primary" />
              <span>Personal Pengurus RW</span>
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-foreground">
              {totals.pengurusRw} orang
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Tersebar di {rows.length} RW aktif
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <Users className="h-3.5 w-3.5 text-primary" />
              <span>Personal Pengurus RT</span>
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-foreground">
              {totals.pengurusRt} orang
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Dari total {totals.rt} RT terdaftar
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">
              Total Personal (RW + RT)
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-primary">
              {totals.totalPersonal} orang
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Sumber: Data Pengurus &amp; SK
          </CardContent>
        </Card>
      </div>

      {/* Tabel Rekap per RW */}
      <Card className="print-table-container overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="px-4 py-3.5">RW</th>
                <th className="px-4 py-3.5">LEGALITAS SK RW</th>
                <th className="px-4 py-3.5">NOMOR SK &amp; MASA BAKTI</th>
                <th className="px-4 py-3.5 text-right">PENGURUS RW</th>
                <th className="px-4 py-3.5 text-right">JUMLAH RT</th>
                <th className="px-4 py-3.5 text-right">PENGURUS RT</th>
                <th className="bg-primary-soft/50 px-4 py-3.5 text-right text-primary">
                  TOTAL PERSONAL
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-sm text-muted-foreground"
                  >
                    Belum ada data RW aktif.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.rwId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">
                        RW {r.rwNo}
                      </div>
                      {r.keterangan && (
                        <div className="text-[11px] text-muted-foreground">
                          {r.keterangan}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={
                          r.legalitasStatus === "AKTIF"
                            ? "SK Aktif"
                            : r.legalitasStatus === "HABIS"
                              ? "Masa Bakti Habis"
                              : "Belum Ada SK"
                        }
                        variant={
                          r.legalitasStatus === "AKTIF"
                            ? "success"
                            : r.legalitasStatus === "HABIS"
                              ? "danger"
                              : "neutral"
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-foreground tabular-nums">
                        {r.skNomorTerbaru}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {r.masaBaktiTerbaru}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {r.pengurusRwCount}
                    </td>
                    <td className="px-4 py-3 text-right text-muted-foreground tabular-nums">
                      {r.rtCount}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {r.pengurusRtCount}
                    </td>
                    <td className="bg-primary-soft/20 px-4 py-3 text-right font-bold text-primary tabular-nums">
                      {r.totalPersonal}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-border bg-primary-soft/50 font-bold text-primary">
                  <td className="px-4 py-3.5" colSpan={3}>
                    TOTAL {INSTANSI_CONFIG.namaKelurahan.toUpperCase()}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {totals.pengurusRw}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {totals.rt}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {totals.pengurusRt}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {totals.totalPersonal}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>
    </div>
  );
}
