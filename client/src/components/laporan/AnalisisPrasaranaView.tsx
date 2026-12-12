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
import {
  usePotensiKatalog,
  usePotensiNilai,
  usePotensiPeriodeList,
} from "@/lib/api/potensi-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";

function AnalisisPrasaranaInner() {
  const searchParams = useSearchParams();
  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";

  const { data: periodes = [] } = usePotensiPeriodeList();
  const { data: indikators = [] } = usePotensiKatalog();
  const { data: rwList = [] } = useRwList({ all: true });
  const { data: rtList = [] } = useRtList({ all: true });

  const latestPeriode = React.useMemo(
    () =>
      [...periodes].sort(
        (a, b) => b.tahun - a.tahun || b.semester - a.semester
      )[0],
    [periodes]
  );

  const { data: nilaiBundle, isLoading } = usePotensiNilai({
    periode_id: latestPeriode?.id,
  });

  const summary = React.useMemo(() => {
    const nilaiList = nilaiBundle?.nilai ?? [];
    const prasaranaIndikators = indikators.filter(
      (i) => i.aktif && i.kode.startsWith("IV.")
    );
    const indMap = new Map(prasaranaIndikators.map((i) => [i.id, i]));
    const rwMap = new Map(rwList.map((r) => [r.id, r]));
    const rtMap = new Map(rtList.map((r) => [r.id, r]));

    const bySubbab = new Map<
      string,
      { label: string; baik: number; rusak: number }
    >();
    const rusakByWilayah = new Map<
      string,
      { wilayah: string; rusak: number; baik: number }
    >();

    if (latestPeriode) {
      for (const n of nilaiList) {
        const ind = indMap.get(n.indikator_id);
        if (!ind) continue;
        if (rwParam && n.rw_id !== rwParam) continue;
        if (rtParam && n.rt_id !== rtParam) continue;

        if (n.komponen === "baik" || n.komponen === "rusak") {
          const val = Number(n.nilai_num ?? 0);
          const subEntry = bySubbab.get(ind.subbab) ?? {
            label: ind.subbab,
            baik: 0,
            rusak: 0,
          };
          subEntry[n.komponen] += val;
          bySubbab.set(ind.subbab, subEntry);

          const rw = rwMap.get(n.rw_id);
          const rt = rtMap.get(n.rt_id);
          const wKey = rwParam ? n.rt_id : n.rw_id;
          const wLabel = rwParam
            ? `RT ${rt?.no ?? "??"}`
            : `RW ${rw?.no ?? "??"}`;
          const wEntry = rusakByWilayah.get(wKey) ?? {
            wilayah: wLabel,
            rusak: 0,
            baik: 0,
          };
          wEntry[n.komponen] += val;
          rusakByWilayah.set(wKey, wEntry);
        }
      }
    }

    return {
      subbabRows: Array.from(bySubbab.values()),
      wilayahRows: Array.from(rusakByWilayah.values()).sort(
        (a, b) => b.rusak - a.rusak
      ),
    };
  }, [nilaiBundle, latestPeriode, indikators, rwList, rtList, rwParam, rtParam]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ANALISIS PRASARANA • KASI EKBANG"
        eyebrowIcon="TrendingUp"
        title="Analisis Kondisi Prasarana & Sarana"
        subtitle={
          latestPeriode
            ? `Ringkasan kondisi baik vs rusak (IV.A–L) pada periode ${latestPeriode.tahun} Semester ${latestPeriode.semester}.`
            : "Ringkasan prasarana kondisi baik vs rusak sebagai dasar usulan program kerja."
        }
      />

      <FilterBar
        searchPlaceholder="Filter RW/RT memakai dropdown di samping..."
        showRwFilter
        showRtFilter
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">
              Kondisi Baik vs Rusak per Bidang (IV.A–L)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {isLoading ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Memuat data analisis prasarana...
              </div>
            ) : summary.subbabRows.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Belum ada data Potensi IV.A–L pada periode aktif.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.subbabRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="baik"
                    name="Baik"
                    fill="#047857"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="rusak"
                    name="Rusak"
                    fill="#dc2626"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">
              Wilayah dengan Prasarana Rusak Terbanyak
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                Memuat daftar peringkat wilayah...
              </div>
            ) : summary.wilayahRows.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                Belum ada data prasarana rusak tercatat.
              </div>
            ) : (
              <div className="space-y-2">
                {summary.wilayahRows.map((w) => (
                  <div
                    key={w.wilayah}
                    className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2 text-xs"
                  >
                    <span className="font-semibold text-foreground">
                      {w.wilayah}
                    </span>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="text-emerald-700">Baik: {w.baik}</span>
                      <span className="font-bold text-red-600">
                        Rusak: {w.rusak}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AnalisisPrasaranaView() {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat analisis prasarana...
        </div>
      }
    >
      <AnalisisPrasaranaInner />
    </React.Suspense>
  );
}
