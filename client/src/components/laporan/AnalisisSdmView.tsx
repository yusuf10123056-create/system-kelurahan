"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Printer } from "lucide-react";
import { useAnalisisSdm, type SdmDimensi } from "@/lib/api/agregat-api";
import {
  escPrint,
  fmtPrintNum,
  printOfficialSectionsDocument,
} from "@/lib/print-official";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";

export type { SdmDimensi };

const DIMENSI_META: Record<SdmDimensi, { title: string; subtitle: string }> = {
  umur: {
    title: "Analisis Sumber Daya Manusia — Umur",
    subtitle:
      "Agregat penduduk aktif per usia tunggal (< 1 Tahun s.d. > 60 Tahun) sesuai data penduduk.",
  },
  pendidikan: {
    title: "Analisis Sumber Daya Manusia — Pendidikan",
    subtitle:
      "Agregat penduduk aktif menurut 24 kategori status dan jenjang pendidikan.",
  },
  disabilitas: {
    title: "Analisis Sumber Daya Manusia — Disabilitas",
    subtitle:
      "Agregat penduduk aktif penyandang disabilitas dikelompokkan per Cacat Fisik dan Cacat Mental.",
  },
  "tenaga-kerja": {
    title: "Analisis Sumber Daya Manusia — Tenaga Kerja",
    subtitle:
      "Agregat penduduk aktif usia 15 - 60 tahun, Ibu Rumah Tangga, dan penduduk masih sekolah.",
  },
  "mata-pencaharian": {
    title: "Analisis Sumber Daya Manusia — Mata Pencaharian Pokok",
    subtitle:
      "Agregat 25 mata pencaharian pokok penduduk aktif melalui relasi pekerjaan → mata pencaharian.",
  },
  agama: {
    title: "Analisis Sumber Daya Manusia — Agama",
    subtitle: "Agregat penduduk aktif menurut agama.",
  },
};

function AnalisisSdmInner({
  dimensi,
  embedded = false,
}: {
  dimensi: SdmDimensi;
  embedded?: boolean;
}) {
  const searchParams = useSearchParams();
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";

  const { data } = useAnalisisSdm(
    dimensi,
    rwParam || undefined,
    rtParam || undefined
  );

  const rows = React.useMemo(() => data?.rows ?? [], [data]);
  const extraNote = data?.extra_note;
  const disabilitasGroups = data?.disabilitas_groups ?? null;
  const totals = data?.totals ?? { l: 0, p: 0, total: 0 };

  const meta = DIMENSI_META[dimensi];

  const handlePrint = () => {
    let bodyHtml = "";
    if (disabilitasGroups) {
      const renderGroup = (
        gTitle: string,
        items: typeof disabilitasGroups.fisik.items,
        sub: typeof disabilitasGroups.fisik.sub
      ) => `
        <tr class="subhead"><td colspan="5">${escPrint(gTitle)}</td></tr>
        ${items
          .map(
            (r, i) => `
          <tr>
            <td class="no">${i + 1}.</td>
            <td>${escPrint(r.label)}</td>
            <td class="r">${fmtPrintNum(r.l)}</td>
            <td class="r">${fmtPrintNum(r.p)}</td>
            <td class="r">${fmtPrintNum(r.total)}</td>
          </tr>`
          )
          .join("")}
        <tr class="jumlah">
          <td colspan="2" class="c">Subtotal ${escPrint(gTitle)}</td>
          <td class="r">${fmtPrintNum(sub.l)}</td>
          <td class="r">${fmtPrintNum(sub.p)}</td>
          <td class="r">${fmtPrintNum(sub.total)}</td>
        </tr>`;

      bodyHtml = `
        <table class="tbl">
          <thead>
            <tr>
              <th class="no">No.</th>
              <th>Kategori Disabilitas</th>
              <th style="width:22mm;">LK</th>
              <th style="width:22mm;">PR</th>
              <th style="width:24mm;">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            ${renderGroup("Cacat Fisik", disabilitasGroups.fisik.items, disabilitasGroups.fisik.sub)}
            ${renderGroup("Cacat Mental", disabilitasGroups.mental.items, disabilitasGroups.mental.sub)}
            <tr class="jumlah">
              <td colspan="2" class="c">JUMLAH TOTAL</td>
              <td class="r">${fmtPrintNum(totals.l)}</td>
              <td class="r">${fmtPrintNum(totals.p)}</td>
              <td class="r">${fmtPrintNum(totals.total)}</td>
            </tr>
          </tbody>
        </table>`;
    } else {
      bodyHtml = `
        <table class="tbl">
          <thead>
            <tr>
              <th class="no">No.</th>
              <th>Uraian</th>
              <th style="width:22mm;">LK</th>
              <th style="width:22mm;">PR</th>
              <th style="width:24mm;">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            ${
              rows.length === 0
                ? `<tr><td class="c" colspan="5">Belum ada data.</td></tr>`
                : rows
                    .map(
                      (r, i) => `
                    <tr>
                      <td class="no">${i + 1}.</td>
                      <td>${escPrint(r.label)}</td>
                      <td class="r">${fmtPrintNum(r.l)}</td>
                      <td class="r">${fmtPrintNum(r.p)}</td>
                      <td class="r">${fmtPrintNum(r.total)}</td>
                    </tr>`
                    )
                    .join("")
            }
            <tr class="jumlah">
              <td colspan="2" class="c">JUMLAH</td>
              <td class="r">${fmtPrintNum(totals.l)}</td>
              <td class="r">${fmtPrintNum(totals.p)}</td>
              <td class="r">${fmtPrintNum(totals.total)}</td>
            </tr>
          </tbody>
        </table>
        ${extraNote ? `<div class="catatan">${escPrint(extraNote)}</div>` : ""}`;
    }

    printOfficialSectionsDocument({
      docTitle: meta.title,
      title: meta.title,
      subtitle: meta.subtitle,
      bodyHtml,
      orientation: "portrait",
    });
  };

  const handleExportCsv = () => {
    const lines = [
      "NO,KATEGORI,LK,PR,TOTAL",
      ...rows.map((r, i) => [i + 1, `"${r.label}"`, r.l, r.p, r.total].join(",")),
      `,"JUMLAH",${totals.l},${totals.p},${totals.total}`,
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analisis-sdm-${dimensi}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {!embedded ? (
        <div className="print-hidden">
          <PageHeader
            eyebrow="ANALISIS SDM (TURUNAN PENDUDUK)"
            eyebrowIcon="BarChart3"
            title={meta.title}
            subtitle={meta.subtitle}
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
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportCsv}
                >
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
            <h2 className="text-base font-bold text-foreground">{meta.title}</h2>
            <p className="text-xs text-muted-foreground">{meta.subtitle}</p>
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

      <div className="print-hidden">
        <FilterBar
          searchPlaceholder="Filter wilayah memakai dropdown RW/RT..."
          showRwFilter
          showRtFilter
        />
      </div>

      {extraNote && (
        <div className="rounded-xl border border-[var(--badge-info-border)] bg-[var(--badge-info-bg)] px-4 py-2.5 text-xs font-medium text-[var(--badge-info-fg)]">
          {extraNote}
        </div>
      )}

      {/* Grafik */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">
            Grafik Distribusi Laki-laki & Perempuan
          </CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows.filter((r) => r.total > 0 || rows.length <= 15)}
              margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={55}
              />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="l" name="Laki-laki" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="p" name="Perempuan" fill="#60a5fa" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tabel */}
      {dimensi === "umur" ? (
        <div className="space-y-4">
          {[
            { left: rows.slice(0, 18), right: rows.slice(18, 36), showTotal: false },
            { left: rows.slice(36, 54), right: rows.slice(54, 62), showTotal: true },
          ].map((block, bIdx) => (
            <Card key={bIdx} className="print-table-container overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-border bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                      <th className="border-r border-border px-3 py-2.5">UMUR</th>
                      <th className="border-r border-border px-3 py-2.5 text-right">LK</th>
                      <th className="border-r border-border px-3 py-2.5 text-right">PR</th>
                      <th className="border-r border-border px-3 py-2.5 text-right">JUMLAH</th>
                      <th className="border-r border-border px-3 py-2.5">UMUR</th>
                      <th className="border-r border-border px-3 py-2.5 text-right">LK</th>
                      <th className="border-r border-border px-3 py-2.5 text-right">PR</th>
                      <th className="px-3 py-2.5 text-right">JUMLAH</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {block.left.map((lRow, idx) => {
                      const rRow = block.right[idx];
                      const isTotalRow = block.showTotal && idx === block.right.length;
                      return (
                        <tr key={lRow.key} className="hover:bg-slate-50/60">
                          <td className="border-r border-border px-3 py-1.5 font-medium">
                            {lRow.label}
                          </td>
                          <td className="border-r border-border px-3 py-1.5 text-right font-mono">
                            {lRow.l}
                          </td>
                          <td className="border-r border-border px-3 py-1.5 text-right font-mono">
                            {lRow.p}
                          </td>
                          <td className="border-r border-border px-3 py-1.5 text-right font-mono font-semibold">
                            {lRow.total}
                          </td>
                          {rRow ? (
                            <>
                              <td className="border-r border-border px-3 py-1.5 font-medium">
                                {rRow.label}
                              </td>
                              <td className="border-r border-border px-3 py-1.5 text-right font-mono">
                                {rRow.l}
                              </td>
                              <td className="border-r border-border px-3 py-1.5 text-right font-mono">
                                {rRow.p}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono font-semibold">
                                {rRow.total}
                              </td>
                            </>
                          ) : isTotalRow ? (
                            <>
                              <td className="border-r border-border bg-primary-soft/50 px-3 py-1.5 font-bold text-primary">
                                TOTAL
                              </td>
                              <td className="border-r border-border bg-primary-soft/50 px-3 py-1.5 text-right font-mono font-bold text-primary">
                                {totals.l}
                              </td>
                              <td className="border-r border-border bg-primary-soft/50 px-3 py-1.5 text-right font-mono font-bold text-primary">
                                {totals.p}
                              </td>
                              <td className="bg-primary-soft/50 px-3 py-1.5 text-right font-mono font-bold text-primary">
                                {totals.total}
                              </td>
                            </>
                          ) : (
                            <td colSpan={4} className="bg-slate-50/40" />
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      ) : dimensi === "disabilitas" && disabilitasGroups ? (
        <Card className="print-table-container overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-4 py-3">NO</th>
                  <th className="px-4 py-3">CACAT MENTAL / FISIK</th>
                  <th className="px-4 py-3 text-right">LK</th>
                  <th className="px-4 py-3 text-right">PR</th>
                  <th className="px-4 py-3 text-right">JUMLAH (ORANG)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr className="bg-slate-100/90">
                  <td colSpan={5} className="px-4 py-2 text-xs font-bold uppercase text-slate-700">
                    1. Cacat Fisik
                  </td>
                </tr>
                {disabilitasGroups.fisik.items.map((r, idx) => (
                  <tr key={r.key} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5 font-medium">{r.label}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{r.l}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{r.p}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {r.total}
                    </td>
                  </tr>
                ))}
                <tr className="border-y border-border bg-primary-soft/30 font-semibold text-primary">
                  <td colSpan={2} className="px-4 py-2">
                    Jumlah Cacat Fisik
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {disabilitasGroups.fisik.sub.l}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {disabilitasGroups.fisik.sub.p}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {disabilitasGroups.fisik.sub.total}
                  </td>
                </tr>

                <tr className="bg-slate-100/90">
                  <td colSpan={5} className="px-4 py-2 text-xs font-bold uppercase text-slate-700">
                    2. Cacat Mental
                  </td>
                </tr>
                {disabilitasGroups.mental.items.map((r, idx) => (
                  <tr key={r.key} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5 font-medium">{r.label}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{r.l}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{r.p}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {r.total}
                    </td>
                  </tr>
                ))}
                <tr className="border-y border-border bg-primary-soft/30 font-semibold text-primary">
                  <td colSpan={2} className="px-4 py-2">
                    Jumlah Cacat Mental
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {disabilitasGroups.mental.sub.l}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {disabilitasGroups.mental.sub.p}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {disabilitasGroups.mental.sub.total}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="print-table-container overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-4 py-3">NO</th>
                  <th className="px-4 py-3">KATEGORI</th>
                  <th className="px-4 py-3 text-right">LK</th>
                  <th className="px-4 py-3 text-right">PR</th>
                  <th className="px-4 py-3 text-right">JUMLAH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r, idx) => (
                  <tr key={r.key} className="hover:bg-slate-50/60">
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5 font-medium">{r.label}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{r.l}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{r.p}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {r.total}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border bg-primary-soft/50 font-bold text-primary">
                  <td className="px-4 py-3" colSpan={2}>
                    JUMLAH
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{totals.l}</td>
                  <td className="px-4 py-3 text-right font-mono">{totals.p}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {totals.total}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export function AnalisisSdmView({
  dimensi,
  embedded = false,
}: {
  dimensi: SdmDimensi;
  embedded?: boolean;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat analisis SDM...
        </div>
      }
    >
      <AnalisisSdmInner dimensi={dimensi} embedded={embedded} />
    </React.Suspense>
  );
}
