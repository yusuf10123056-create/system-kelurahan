"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Download, Lock, Printer, Save } from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { printPotensiSegmentDocument } from "@/lib/print-potensi";
import { useAuthMe } from "@/lib/api/auth-api";
import {
  useLogPotensiAudit,
  usePotensiKatalog,
  usePotensiNilai,
  usePotensiPeriodeList,
  useUpsertPotensiNilai,
  type IndikatorKatalogDto,
} from "@/lib/api/potensi-api";
import { useRtList, useRwList } from "@/lib/api/wilayah-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { FilterBar } from "@/components/shared/FilterBar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FeatureGate } from "@/components/shared/FeatureGate";

function formatSubbab(s: string): string {
  return s
    .replace(
      /^[IVX]+(?:\.[A-Z])?(?:–[IVX]+(?:\.[A-Z])?|-[A-Z])?(?:\.(?=\d)|\s+)/i,
      ""
    )
    .trim();
}

export interface PotensiSegment {
  id: string;
  label: string;
  prefixes: string[];
}

interface PotensiFormProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  subbabPrefixes?: string[];
  segments?: PotensiSegment[];
  readOnly?: boolean;
  embedded?: boolean;
}

function PotensiFormInner({
  eyebrow,
  title,
  subtitle,
  subbabPrefixes,
  segments,
  readOnly = false,
  embedded = false,
}: PotensiFormProps) {
  const searchParams = useSearchParams();
  const { data: activeUser } = useAuthMe();
  const activeRole = activeUser?.role.kode;

  const { data: periodes = [] } = usePotensiPeriodeList();
  const { data: indikators = [] } = usePotensiKatalog();
  const { data: rwList = [], isLoading: rwLoading } = useRwList({ all: true });
  const { data: rtList = [], isLoading: rtLoading } = useRtList({ all: true });

  const sortedPeriodes = React.useMemo(
    () =>
      [...periodes].sort(
        (a, b) => b.tahun - a.tahun || b.semester - a.semester
      ),
    [periodes]
  );

  const [selectedPeriodeId, setSelectedPeriodeId] = React.useState("");
  const activePeriode = React.useMemo(() => {
    if (selectedPeriodeId) {
      return sortedPeriodes.find((p) => p.id === selectedPeriodeId);
    }
    return sortedPeriodes[0];
  }, [sortedPeriodes, selectedPeriodeId]);

  const { data: nilaiBundle } = usePotensiNilai({
    periode_id: activePeriode?.id,
  });
  const nilaiList = React.useMemo(
    () => nilaiBundle?.nilai ?? [],
    [nilaiBundle]
  );
  const upsertNilaiMutation = useUpsertPotensiNilai();
  const logAuditMutation = useLogPotensiAudit();
  const [draftOverrides, setDraftOverrides] = React.useState<
    Record<string, { num?: number; text?: string; cleared?: boolean }>
  >({});
  const debounceTimers = React.useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const gatingReady =
    rwLoading ||
    rtLoading ||
    (rwList.some((r) => r.aktif) && rtList.some((r) => r.aktif));

  const rwParam = searchParams.get("rw") ?? "";
  const rtParam = searchParams.get("rt") ?? "";
  const qParam = (searchParams.get("q") ?? "").trim().toLowerCase();

  const [activeSegmentId, setActiveSegmentId] = React.useState(
    () => segments?.[0]?.id ?? ""
  );
  const activeSegment = React.useMemo(
    () =>
      segments?.find((s) => s.id === activeSegmentId) ?? segments?.[0],
    [segments, activeSegmentId]
  );

  const activeRws = React.useMemo(
    () =>
      rwList
        .filter((r) => r.aktif)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rwList]
  );

  const activeRtsInRw = React.useMemo(
    () =>
      rtList
        .filter((r) => r.aktif && r.rw_id === rwParam)
        .sort((a, b) => Number(a.no) - Number(b.no)),
    [rtList, rwParam]
  );

  const effectivePrefixes = activeSegment?.prefixes ?? subbabPrefixes;

  const visibleIndikators = React.useMemo(() => {
    return indikators
      .filter((i) => {
        if (!i.aktif) return false;
        if (effectivePrefixes && effectivePrefixes.length > 0) {
          const match = effectivePrefixes.some((pref) =>
            i.kode.startsWith(pref)
          );
          if (!match) return false;
        }
        if (qParam) {
          const hay = `${i.kode} ${i.subbab} ${i.label}`.toLowerCase();
          if (!hay.includes(qParam)) return false;
        }
        return true;
      })
      .sort((a, b) => a.urutan - b.urutan || a.kode.localeCompare(b.kode));
  }, [indikators, effectivePrefixes, qParam]);

  // Lookup nilai tersimpan + draft lokal: `${rtId}::${indikatorId}::${komponen}`
  const valueMap = React.useMemo(() => {
    const map = new Map<string, { id: string; num?: number; text?: string }>();
    if (!activePeriode) return map;
    for (const v of nilaiList) {
      if (v.periode_id !== activePeriode.id) continue;
      map.set(`${v.rt_id}::${v.indikator_id}::${v.komponen}`, {
        id: v.id,
        num: v.nilai_num,
        text: v.nilai_text,
      });
    }
    const prefix = `${activePeriode.id}::`;
    for (const [fullKey, ov] of Object.entries(draftOverrides)) {
      if (!fullKey.startsWith(prefix)) continue;
      const cellKey = fullKey.slice(prefix.length);
      if (ov.cleared) {
        map.delete(cellKey);
      } else {
        const prev = map.get(cellKey);
        map.set(cellKey, {
          id: prev?.id ?? cellKey,
          num: ov.num,
          text: ov.text,
        });
      }
    }
    return map;
  }, [nilaiList, activePeriode, draftOverrides]);

  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);

  const mode: "FORM_RT" | "MATRIKS_RT" | "ROLLUP_KELURAHAN" =
    rwParam && rtParam
      ? "FORM_RT"
      : rwParam
        ? "MATRIKS_RT"
        : "ROLLUP_KELURAHAN";

  const isLocked = activePeriode?.status === "DIKUNCI";

  const canEditIndikator = (ind: IndikatorKatalogDto) =>
    !readOnly &&
    !isLocked &&
    Boolean(activePeriode) &&
    ind.sumber === "INPUT" &&
    ind.owner_seksi === activeRole;

  const upsertCell = (
    rtId: string,
    _rwId: string,
    ind: IndikatorKatalogDto,
    komponen: string,
    rawValue: string
  ) => {
    if (!activePeriode || !canEditIndikator(ind)) return;
    setValidationError(null);

    const overrideKey = `${activePeriode.id}::${rtId}::${ind.id}::${komponen}`;
    const trimmed = rawValue.trim();

    if (ind.tipe_input === "NUMBER") {
      const parsed = trimmed === "" ? null : Number(trimmed);
      if (parsed !== null && (!Number.isFinite(parsed) || parsed < 0)) {
        setValidationError("Nilai angka tidak boleh negatif.");
        return;
      }

      if (
        ["jumlah", "baik", "rusak"].includes(komponen) &&
        ind.komponen.includes("jumlah")
      ) {
        const getVal = (k: string) =>
          k === komponen
            ? parsed ?? 0
            : valueMap.get(`${rtId}::${ind.id}::${k}`)?.num ?? 0;
        const jml = getVal("jumlah");
        const baik = getVal("baik");
        const rusak = getVal("rusak");
        if (baik + rusak > jml) {
          setValidationError(
            `Pada "${ind.label}": Baik (${baik}) + Rusak (${rusak}) melebihi Jumlah (${jml}).`
          );
          return;
        }
      }

      setDraftOverrides((prev) => ({
        ...prev,
        [overrideKey]:
          parsed === null ? { cleared: true } : { num: parsed },
      }));

      if (debounceTimers.current[overrideKey]) {
        clearTimeout(debounceTimers.current[overrideKey]);
      }
      debounceTimers.current[overrideKey] = setTimeout(async () => {
        const res = await upsertNilaiMutation.mutateAsync({
          periode_id: activePeriode.id,
          rt_id: rtId,
          indikator_id: ind.id,
          komponen,
          nilai_num: parsed,
        });
        if (!res.ok) {
          setValidationError(res.errors);
        }
      }, 300);
      return;
    }

    const textVal = rawValue.trim() === "" ? null : rawValue;
    setDraftOverrides((prev) => ({
      ...prev,
      [overrideKey]: textVal === null ? { cleared: true } : { text: textVal },
    }));

    const commitText = async () => {
      const res = await upsertNilaiMutation.mutateAsync({
        periode_id: activePeriode.id,
        rt_id: rtId,
        indikator_id: ind.id,
        komponen,
        nilai_text: textVal,
      });
      if (!res.ok) {
        setValidationError(res.errors);
      }
    };

    if (ind.tipe_input === "ENUM") {
      void commitText();
    } else {
      if (debounceTimers.current[overrideKey]) {
        clearTimeout(debounceTimers.current[overrideKey]);
      }
      debounceTimers.current[overrideKey] = setTimeout(() => {
        void commitText();
      }, 350);
    }
  };

  // Hitung nilai turunan untuk indikator TURUNAN (I.A, I.B, I.C, I.H.02)
  const getTurunanValue = (
    ind: IndikatorKatalogDto,
    scope: { rwId?: string; rtId?: string }
  ): number => {
    const turunan = nilaiBundle?.turunan;
    if (!turunan) return 0;
    if (ind.kode === "I.A.01") {
      return turunan.sk_rw.filter(
        (s) => !scope.rwId || s.rw_id === scope.rwId
      ).length;
    }
    if (ind.kode === "I.B.01") {
      return turunan.pengurus_rw.filter(
        (p) => !scope.rwId || p.rw_id === scope.rwId
      ).length;
    }
    if (ind.kode === "I.C.01") {
      return turunan.pengurus_rt.filter(
        (p) =>
          (!scope.rwId || p.rw_id === scope.rwId) &&
          (!scope.rtId || p.rt_id === scope.rtId)
      ).length;
    }
    if (ind.kode === "I.H.02") {
      return turunan.linmas.filter(
        (l) =>
          (!scope.rwId || l.rw_id === scope.rwId) &&
          (!scope.rtId || l.rt_id === scope.rtId)
      ).length;
    }
    return 0;
  };

  // Hitung jumlah satu komponen di kumpulan RT
  const sumKomponen = (
    ind: IndikatorKatalogDto,
    rtIds: string[],
    komp: string
  ): number =>
    rtIds.reduce(
      (acc, rtId) =>
        acc + (valueMap.get(`${rtId}::${ind.id}::${komp}`)?.num ?? 0),
      0
    );

  // Rollup agregat satu indikator di kumpulan RT
  const rollupIndikatorForRts = (
    ind: IndikatorKatalogDto,
    rtIds: string[],
    rwIdScope?: string
  ): string => {
    if (ind.sumber === "TURUNAN") {
      return String(getTurunanValue(ind, { rwId: rwIdScope }));
    }

    if (ind.tipe_input === "ENUM") {
      const counts = new Map<string, number>();
      for (const rtId of rtIds) {
        const raw = valueMap.get(`${rtId}::${ind.id}::${ind.komponen[0]}`)?.text;
        if (!raw) continue;
        const upper = raw.trim().toUpperCase();
        const label =
          upper === "BEBAS" || upper === "BEBAS BANJIR"
            ? "Bebas"
            : upper === "RAWAN" || upper === "RAWAN BANJIR"
              ? "Rawan"
              : raw;
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
      if (counts.size === 0) return "—";
      return Array.from(counts.entries())
        .map(([k, v]) => `${k}: ${v}`)
        .join(" · ");
    }

    if (ind.tipe_input === "TEXT") {
      return "";
    }

    // NUMBER: jumlahkan komponen utama
    return String(sumKomponen(ind, rtIds, ind.komponen[0]));
  };

  const handleSaveAudit = async () => {
    if (!activePeriode) return;
    const res = await logAuditMutation.mutateAsync(
      `Menyimpan data potensi: ${title} (Periode ${activePeriode.tahun} Sem ${activePeriode.semester})`
    );
    if (!res.ok) {
      setValidationError(res.errors);
      return;
    }
    setSavedNotice("Catatan audit dan data Potensi berhasil disimpan ke server.");
    setTimeout(() => setSavedNotice(null), 4000);
  };

  const handlePrint = () => {
    const selectedRw = activeRws.find((r) => r.id === rwParam);
    const selectedRt = activeRtsInRw.find((r) => r.id === rtParam);
    const sectionTitle = activeSegment
      ? `${title} — ${activeSegment.label}`
      : title;

    if (mode === "FORM_RT" && selectedRt) {
      const rows = visibleIndikators.map((ind) => {
        if (ind.sumber === "TURUNAN") {
          return {
            label: ind.label,
            satuan: ind.satuan,
            cells: [
              String(
                getTurunanValue(ind, {
                  rwId: selectedRw?.id,
                  rtId: selectedRt.id,
                })
              ),
            ],
          };
        }
        const vals = ind.komponen.map((k) => {
          const entry = valueMap.get(`${selectedRt.id}::${ind.id}::${k}`);
          if (ind.tipe_input === "NUMBER") {
            return String(entry?.num ?? 0);
          }
          return entry?.text?.trim() || "-";
        });
        return {
          label: ind.label,
          satuan: ind.satuan,
          cells: [
            ind.komponen.length > 1
              ? ind.komponen.map((k, idx) => `${k}: ${vals[idx]}`).join(" • ")
              : (vals[0] ?? "-"),
          ],
        };
      });
      printPotensiSegmentDocument({
        title: sectionTitle,
        subtitle: "Form RT",
        periode: activePeriode,
        rw: selectedRw,
        rt: selectedRt,
        columns: [`Isian (RT ${selectedRt.no})`],
        rows,
      });
      return;
    }

    if (mode === "MATRIKS_RT" && selectedRw) {
      const rts = activeRtsInRw;
      const rows = visibleIndikators.map((ind) => {
        const rtCells = rts.map((rt) => {
          if (ind.sumber === "TURUNAN") {
            return String(
              getTurunanValue(ind, { rwId: selectedRw.id, rtId: rt.id })
            );
          }
          const entry = valueMap.get(
            `${rt.id}::${ind.id}::${ind.komponen[0] ?? "jumlah"}`
          );
          if (ind.tipe_input === "NUMBER") {
            return String(entry?.num ?? 0);
          }
          return entry?.text?.trim() || "-";
        });
        const totalRw = rollupIndikatorForRts(
          ind,
          rts.map((r) => r.id),
          selectedRw.id
        );
        return {
          label: ind.label,
          satuan: ind.satuan,
          cells: [...rtCells, totalRw || "-"],
        };
      });
      printPotensiSegmentDocument({
        title: sectionTitle,
        subtitle: `Matriks RT (RW ${selectedRw.no})`,
        periode: activePeriode,
        rw: selectedRw,
        columns: [...rts.map((r) => `RT ${r.no}`), `Total RW ${selectedRw.no}`],
        rows,
      });
      return;
    }

    const allActiveRtIds = rtList.filter((r) => r.aktif).map((r) => r.id);
    const rows = visibleIndikators
      .filter((ind) => ind.tipe_input !== "TEXT")
      .map((ind) => {
        const rwCells = activeRws.map((rw) => {
          const rtsInRw = rtList
            .filter((r) => r.aktif && r.rw_id === rw.id)
            .map((r) => r.id);
          return rollupIndikatorForRts(ind, rtsInRw, rw.id) || "-";
        });
        const totalKel = rollupIndikatorForRts(ind, allActiveRtIds) || "-";
        return {
          label: ind.label,
          satuan: ind.satuan,
          cells: [...rwCells, totalKel],
        };
      });

    printPotensiSegmentDocument({
      title: sectionTitle,
      subtitle: "Rollup Kelurahan",
      periode: activePeriode,
      columns: [
        ...activeRws.map((r) => `RW ${r.no}`),
        `Total ${INSTANSI_CONFIG.kodeWilayahSingkat}`,
      ],
      rows,
    });
  };

  const handleExportCsv = () => {
    const allActiveRtIds = rtList.filter((r) => r.aktif).map((r) => r.id);
    const headers = ["KODE", "SUBBAB", "INDIKATOR", "SATUAN", "ROLLUP KELURAHAN"];
    const lines = [
      headers.join(","),
      ...visibleIndikators.map((ind) =>
        [
          ind.kode,
          `"${ind.subbab}"`,
          `"${ind.label}"`,
          ind.satuan,
          `"${rollupIndikatorForRts(ind, allActiveRtIds)}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `potensi-kelurahan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {!embedded ? (
        <div className="print-hidden">
          <PageHeader
            eyebrow={eyebrow}
            eyebrowIcon="PieChart"
            title={title}
            subtitle={subtitle}
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrint}
                  disabled={visibleIndikators.length === 0}
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak PDF</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportCsv}
                  disabled={visibleIndikators.length === 0}
                >
                  <Download className="h-4 w-4" />
                  <span>Export Excel/CSV</span>
                </Button>
                {!readOnly && !isLocked && activePeriode && (
                  <Button type="button" onClick={handleSaveAudit}>
                    <Save className="h-4 w-4" />
                    <span>Simpan Catatan Audit</span>
                  </Button>
                )}
              </>
            }
          />
        </div>
      ) : (
        <div className="print-hidden flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-foreground">{title}</h2>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
              disabled={visibleIndikators.length === 0}
            >
              <Printer className="h-4 w-4" />
              <span>Cetak PDF</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={visibleIndikators.length === 0}
            >
              <Download className="h-4 w-4" />
              <span>Export Excel/CSV</span>
            </Button>
          </div>
        </div>
      )}

      {!gatingReady ? (
        <FeatureGate
          fitur="data_potensi"
          featureLabel={title}
          canManageMasters={activeRole === "KASI_PEM"}
        >
          {null}
        </FeatureGate>
      ) : visibleIndikators.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Katalog indikator belum dimuat. Sekretaris Kelurahan dapat memuat katalog standar di menu{" "}
            <span className="font-semibold text-foreground">
              Katalog Indikator
            </span>
            .
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="print-hidden">
            <FilterBar
              searchPlaceholder="Cari kode atau nama indikator Potensi..."
              showRwFilter
              showRtFilter
              extraSlot={
                <div className="flex items-center gap-2">
                  <div className="w-56">
                    <Select
                      value={activePeriode?.id ?? ""}
                      onChange={(e) => setSelectedPeriodeId(e.target.value)}
                      aria-label="Pilih Periode Potensi"
                    >
                      {sortedPeriodes.length === 0 ? (
                        <option value="">Belum ada periode</option>
                      ) : (
                        sortedPeriodes.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.tahun} Sem {p.semester} ({p.status})
                          </option>
                        ))
                      )}
                    </Select>
                  </div>
                  <StatusBadge
                    label={
                      mode === "FORM_RT"
                        ? "Mode: Form RT"
                        : mode === "MATRIKS_RT"
                          ? "Mode: Matriks RT"
                          : "Mode: Rollup Kelurahan"
                    }
                    variant="info"
                  />
                </div>
              }
            />
          </div>

          {segments && segments.length > 0 && (
            <div className="print-hidden flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-1.5 shadow-xs">
              {segments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setActiveSegmentId(seg.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    activeSegment?.id === seg.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
          )}

          {!activePeriode && (
            <div className="rounded-xl border border-[var(--badge-warning-border)] bg-[var(--badge-warning-bg)] px-4 py-3 text-xs text-[var(--badge-warning-fg)]">
              Belum ada Periode Potensi terbuka. Hubungi Sekretaris Kelurahan untuk membuka periode baru di menu{" "}
              <span className="font-semibold">Periode Potensi</span>.
            </div>
          )}

          {isLocked && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--badge-warning-border)] bg-[var(--badge-warning-bg)] px-4 py-2.5 text-xs font-medium text-[var(--badge-warning-fg)]">
              <Lock className="h-4 w-4 shrink-0" />
              <span>
                Periode ini sudah DIKUNCI oleh Sekretaris Kelurahan (mode baca saja).
              </span>
            </div>
          )}

          {validationError && (
            <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
              {validationError}
            </div>
          )}

          {savedNotice && (
            <div className="rounded-xl border border-[var(--badge-success-border)] bg-[var(--badge-success-bg)] px-4 py-2.5 text-xs font-medium text-[var(--badge-success-fg)]">
              {savedNotice}
            </div>
          )}

          {!readOnly && !isLocked && activePeriode && mode !== "FORM_RT" && (
            <div className="print-hidden rounded-xl border border-primary/20 bg-primary-soft/50 px-4 py-2.5 text-xs text-foreground">
              {mode === "ROLLUP_KELURAHAN" ? (
                <>
                  <span className="font-semibold text-primary">
                    Cara Input Data:
                  </span>{" "}
                  Pilih <span className="font-semibold">RW</span> dan{" "}
                  <span className="font-semibold">RT</span> pada filter di atas
                  untuk mengisi data per RT. Saat ini menampilkan rekap seluruh
                  kelurahan (baca saja).
                </>
              ) : (
                <>
                  <span className="font-semibold text-primary">
                    Mode Matriks RW:
                  </span>{" "}
                  Anda dapat langsung mengisi angka utama tiap RT di bawah ini,
                  atau pilih <span className="font-semibold">RT</span> spesifik
                  pada filter di atas untuk mengisi rincian kondisi (Baik /
                  Rusak).
                </>
              )}
            </div>
          )}

          {/* Mode 1: Form RT */}
          {mode === "FORM_RT" && (() => {
            const hasKondisiCols = visibleIndikators.some(
              (i) =>
                i.tipe_input === "NUMBER" &&
                (i.komponen.includes("baik") || i.komponen.includes("rusak"))
            );
            const hasOnlyNumber = visibleIndikators.every(
              (i) => i.tipe_input === "NUMBER"
            );

            return (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                        <th className="min-w-[240px] px-4 py-3">INDIKATOR</th>
                        <th className="w-24 px-3 py-3">SATUAN</th>
                        {hasKondisiCols && hasOnlyNumber ? (
                          <>
                            <th className="w-28 px-3 py-3 text-center">
                              JUMLAH
                            </th>
                            <th className="w-28 px-3 py-3 text-center">
                              BAIK
                            </th>
                            <th className="w-28 px-3 py-3 text-center">
                              RUSAK
                            </th>
                          </>
                        ) : (
                          <th className="px-4 py-3">ISIAN (RT)</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {visibleIndikators.map((ind, idx) => {
                        const showSectionHeader =
                          new Set(visibleIndikators.map((i) => i.subbab)).size > 1 &&
                          (idx === 0 || visibleIndikators[idx - 1].subbab !== ind.subbab);
                        const editable = canEditIndikator(ind);
                        const sectionRow = showSectionHeader ? (
                          <tr className="border-y border-border bg-slate-100/90">
                            <td
                              colSpan={hasKondisiCols && hasOnlyNumber ? 5 : 3}
                              className="px-4 py-2 text-[11px] font-bold tracking-wide text-slate-700 uppercase"
                            >
                              {formatSubbab(ind.subbab)}
                            </td>
                          </tr>
                        ) : null;
                        if (hasKondisiCols && hasOnlyNumber) {
                          return (
                            <React.Fragment key={ind.id}>
                              {sectionRow}
                              <tr
                                className="even:bg-slate-50/40 hover:bg-primary-soft/20"
                              >
                              <td className="px-4 py-2.5">
                                <div className="text-[13px] font-medium text-foreground">
                                  {ind.label}
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                  {formatSubbab(ind.subbab)}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-xs capitalize text-muted-foreground">
                                {ind.satuan}
                              </td>
                              {ind.sumber === "TURUNAN" ? (
                                <td
                                  colSpan={3}
                                  className="px-3 py-2.5 text-center text-sm font-semibold tabular-nums text-foreground"
                                >
                                  {getTurunanValue(ind, {
                                    rwId: rwParam,
                                    rtId: rtParam,
                                  })}{" "}
                                  <span className="text-xs font-normal text-muted-foreground">
                                    (otomatis)
                                  </span>
                                </td>
                              ) : (
                                ["jumlah", "baik", "rusak"].map((komp) => {
                                  if (!ind.komponen.includes(komp)) {
                                    return (
                                      <td
                                        key={komp}
                                        className="px-3 py-2.5 text-center text-muted-foreground"
                                      >
                                        —
                                      </td>
                                    );
                                  }
                                  const saved = valueMap.get(
                                    `${rtParam}::${ind.id}::${komp}`
                                  );
                                  return (
                                    <td
                                      key={komp}
                                      className="px-2 py-2 text-center"
                                    >
                                      <Input
                                        type="number"
                                        min={0}
                                        value={
                                          saved?.num !== undefined
                                            ? String(saved.num)
                                            : ""
                                        }
                                        disabled={!editable}
                                        placeholder="0"
                                        className="mx-auto h-8 w-24 text-center text-xs tabular-nums"
                                        onChange={(e) =>
                                          upsertCell(
                                            rtParam,
                                            rwParam,
                                            ind,
                                            komp,
                                            e.target.value
                                          )
                                        }
                                      />
                                    </td>
                                  );
                                })
                              )}
                            </tr>
                            </React.Fragment>
                          );
                        }

                        return (
                          <React.Fragment key={ind.id}>
                            {sectionRow}
                            <tr
                              className="even:bg-slate-50/40 hover:bg-primary-soft/20"
                            >
                            <td className="px-4 py-2.5">
                              <div className="text-[13px] font-medium text-foreground">
                                {ind.label}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {formatSubbab(ind.subbab)}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-xs capitalize text-muted-foreground">
                              {ind.satuan}
                            </td>
                            <td className="px-4 py-2.5">
                              {ind.sumber === "TURUNAN" ? (
                                <span className="text-sm font-semibold tabular-nums text-foreground">
                                  {getTurunanValue(ind, {
                                    rwId: rwParam,
                                    rtId: rtParam,
                                  })}{" "}
                                  <span className="text-xs font-normal text-muted-foreground">
                                    (otomatis)
                                  </span>
                                </span>
                              ) : (
                                <div className="flex flex-wrap gap-3">
                                  {ind.komponen.map((komp) => {
                                    const saved = valueMap.get(
                                      `${rtParam}::${ind.id}::${komp}`
                                    );
                                    if (ind.tipe_input === "ENUM") {
                                      return (
                                        <div key={komp} className="w-40">
                                          <Select
                                            value={saved?.text ?? ""}
                                            disabled={!editable}
                                            onChange={(e) =>
                                              upsertCell(
                                                rtParam,
                                                rwParam,
                                                ind,
                                                komp,
                                                e.target.value
                                              )
                                            }
                                          >
                                            <option value="">Pilih</option>
                                            {(ind.opsi_enum ?? []).map((opt) => (
                                              <option key={opt} value={opt}>
                                                {opt}
                                              </option>
                                            ))}
                                          </Select>
                                        </div>
                                      );
                                    }
                                    if (ind.tipe_input === "TEXT") {
                                      const textLabel =
                                        komp === "nama_partai"
                                          ? "Nama Partai"
                                          : komp === "lokasi_jalan"
                                            ? "Lokasi di Jl."
                                            : null;
                                      return (
                                        <div
                                          key={komp}
                                          className="flex items-center gap-1.5"
                                        >
                                          {textLabel && (
                                            <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">
                                              {textLabel}:
                                            </span>
                                          )}
                                          <Input
                                            value={saved?.text ?? ""}
                                            disabled={!editable}
                                            placeholder="Kosong = NIHIL"
                                            className="w-56"
                                            onChange={(e) =>
                                              upsertCell(
                                                rtParam,
                                                rwParam,
                                                ind,
                                                komp,
                                                e.target.value
                                              )
                                            }
                                          />
                                        </div>
                                      );
                                    }
                                    return (
                                      <div
                                        key={komp}
                                        className="flex items-center gap-1.5"
                                      >
                                        <span className="text-[11px] font-medium text-muted-foreground">
                                          {komp === "pengguna_kk"
                                            ? "Pengguna (KK)"
                                            : komp === "kurang_baik"
                                              ? "Kurang Baik"
                                              : komp === "staf_pengajar"
                                                ? "Jumlah Staf Pengajar"
                                                : komp === "tenaga_kerja"
                                                  ? "Jumlah Tenaga Kerja"
                                                  : komp === "guru"
                                                    ? "Jumlah Guru"
                                                    : komp === "dosen"
                                                      ? "Jumlah Dosen"
                                                      : komp.charAt(0).toUpperCase() +
                                                        komp.slice(1)}
                                          :
                                        </span>
                                        <Input
                                          type="number"
                                          min={0}
                                          value={
                                            saved?.num !== undefined
                                              ? String(saved.num)
                                              : ""
                                          }
                                          disabled={!editable}
                                          className="h-8 w-24 text-center text-xs tabular-nums"
                                          onChange={(e) =>
                                            upsertCell(
                                              rtParam,
                                              rwParam,
                                              ind,
                                              komp,
                                              e.target.value
                                            )
                                          }
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          </tr>
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            );
          })()}

          {/* Mode 2: Matriks RT */}
          {mode === "MATRIKS_RT" && (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <th className="sticky left-0 z-10 min-w-[260px] border-r border-border bg-slate-50 px-4 py-3">
                        INDIKATOR
                      </th>
                      {activeRtsInRw.map((rt) => (
                        <th
                          key={rt.id}
                          className="px-3 py-3 text-center whitespace-nowrap"
                        >
                          RT {rt.no}
                        </th>
                      ))}
                      <th className="bg-primary-soft/60 px-4 py-3 text-right whitespace-nowrap text-primary">
                        TOTAL RW
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {visibleIndikators.map((ind, idx) => {
                      const showSectionHeader =
                        new Set(visibleIndikators.map((i) => i.subbab)).size > 1 &&
                        (idx === 0 || visibleIndikators[idx - 1].subbab !== ind.subbab);
                      const editable = canEditIndikator(ind);
                      const mainKomp = ind.komponen[0];
                      return (
                        <React.Fragment key={ind.id}>
                          {showSectionHeader && (
                            <tr className="border-y border-border bg-slate-100/90">
                              <td
                                colSpan={activeRtsInRw.length + 2}
                                className="px-4 py-2 text-[11px] font-bold tracking-wide text-slate-700 uppercase"
                              >
                                {formatSubbab(ind.subbab)}
                              </td>
                            </tr>
                          )}
                          <tr
                            className="even:bg-slate-50/40 hover:bg-primary-soft/20"
                          >
                          <td className="sticky left-0 z-10 border-r border-border bg-surface px-4 py-2.5">
                            <span className="font-medium text-foreground">
                              {ind.label}
                            </span>
                          </td>
                          {activeRtsInRw.map((rt) => {
                            if (ind.sumber === "TURUNAN") {
                              return (
                                <td
                                  key={rt.id}
                                  className="px-3 py-2 text-center tabular-nums"
                                >
                                  {getTurunanValue(ind, {
                                    rwId: rwParam,
                                    rtId: rt.id,
                                  })}
                                </td>
                              );
                            }
                            const saved = valueMap.get(
                              `${rt.id}::${ind.id}::${mainKomp}`
                            );
                            if (ind.tipe_input === "NUMBER") {
                              return (
                                <td key={rt.id} className="px-2 py-1.5 text-center">
                                  <Input
                                    type="number"
                                    min={0}
                                    disabled={!editable}
                                    value={
                                      saved?.num !== undefined
                                        ? String(saved.num)
                                        : ""
                                    }
                                    placeholder="0"
                                    className="mx-auto h-8 w-20 text-center text-xs tabular-nums"
                                    onChange={(e) =>
                                      upsertCell(
                                        rt.id,
                                        rwParam,
                                        ind,
                                        mainKomp,
                                        e.target.value
                                      )
                                    }
                                  />
                                </td>
                              );
                            }
                            return (
                              <td
                                key={rt.id}
                                className="px-3 py-2 text-center text-muted-foreground"
                              >
                                {saved?.text || "—"}
                              </td>
                            );
                          })}
                          <td className="bg-primary-soft/30 px-4 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums text-primary">
                            {rollupIndikatorForRts(
                              ind,
                              activeRtsInRw.map((r) => r.id),
                              rwParam
                            )}
                          </td>
                        </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Mode 3: Rollup Kelurahan */}
          {mode === "ROLLUP_KELURAHAN" && (() => {
            const hasKondisiCols = visibleIndikators.some(
              (i) =>
                i.tipe_input === "NUMBER" &&
                (i.komponen.includes("baik") || i.komponen.includes("rusak"))
            );
            const allActiveRtIds = rtList
              .filter((r) => r.aktif)
              .map((r) => r.id);

            return (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                        <th className="sticky left-0 z-10 min-w-[260px] border-r border-border bg-slate-50 px-4 py-3">
                          INDIKATOR
                        </th>
                        <th className="px-3 py-3 text-left whitespace-nowrap">
                          SATUAN
                        </th>
                        {activeRws.map((rw) => (
                          <th
                            key={rw.id}
                            className="px-3 py-3 text-right whitespace-nowrap"
                          >
                            RW {rw.no}
                          </th>
                        ))}
                        <th className="bg-primary-soft/60 px-4 py-3 text-right whitespace-nowrap text-primary">
                          TOTAL {INSTANSI_CONFIG.kodeWilayahSingkat.toUpperCase()}
                        </th>
                        {hasKondisiCols && (
                          <>
                            <th className="bg-emerald-50/80 px-3 py-3 text-right whitespace-nowrap text-emerald-700">
                              BAIK
                            </th>
                            <th className="bg-rose-50/80 px-3 py-3 text-right whitespace-nowrap text-rose-700">
                              RUSAK
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {visibleIndikators
                        .filter((ind) => ind.tipe_input !== "TEXT")
                        .map((ind, idx, filteredList) => {
                        const showSectionHeader =
                          new Set(filteredList.map((i) => i.subbab)).size > 1 &&
                          (idx === 0 || filteredList[idx - 1].subbab !== ind.subbab);
                        const hasBaik = ind.komponen.includes("baik");
                        const hasRusak = ind.komponen.includes("rusak");
                        const totalBaik = hasBaik
                          ? sumKomponen(ind, allActiveRtIds, "baik")
                          : null;
                        const totalRusak = hasRusak
                          ? sumKomponen(ind, allActiveRtIds, "rusak")
                          : null;

                        return (
                          <React.Fragment key={ind.id}>
                            {showSectionHeader && (
                              <tr className="border-y border-border bg-slate-100/90">
                                <td
                                  colSpan={activeRws.length + 3 + (hasKondisiCols ? 2 : 0)}
                                  className="px-4 py-2 text-[11px] font-bold tracking-wide text-slate-700 uppercase"
                                >
                                  {formatSubbab(ind.subbab)}
                                </td>
                              </tr>
                            )}
                            <tr
                              className="even:bg-slate-50/40 hover:bg-primary-soft/20"
                            >
                            <td className="sticky left-0 z-10 border-r border-border bg-surface px-4 py-2.5">
                              <span className="font-medium text-foreground">
                                {ind.label}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 capitalize text-muted-foreground">
                              {ind.satuan}
                            </td>
                            {activeRws.map((rw) => {
                              const rtsInRw = rtList
                                .filter((r) => r.aktif && r.rw_id === rw.id)
                                .map((r) => r.id);
                              const rwBaik = hasBaik
                                ? sumKomponen(ind, rtsInRw, "baik")
                                : 0;
                              const rwRusak = hasRusak
                                ? sumKomponen(ind, rtsInRw, "rusak")
                                : 0;
                              return (
                                <td
                                  key={rw.id}
                                  title={
                                    hasBaik || hasRusak
                                      ? `Baik: ${rwBaik}, Rusak: ${rwRusak}`
                                      : undefined
                                  }
                                  className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums"
                                >
                                  {rollupIndikatorForRts(ind, rtsInRw, rw.id)}
                                </td>
                              );
                            })}
                            <td className="bg-primary-soft/30 px-4 py-2.5 text-right font-bold whitespace-nowrap tabular-nums text-primary">
                              {rollupIndikatorForRts(ind, allActiveRtIds)}
                            </td>
                            {hasKondisiCols && (
                              <>
                                <td className="bg-emerald-50/40 px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums text-emerald-700">
                                  {totalBaik !== null ? totalBaik : "—"}
                                </td>
                                <td className="bg-rose-50/40 px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums text-rose-700">
                                  {totalRusak !== null ? totalRusak : "—"}
                                </td>
                              </>
                            )}
                          </tr>
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            );
          })()}
        </>
      )}
    </div>
  );
}

export function PotensiForm(props: PotensiFormProps) {
  return (
    <React.Suspense
      fallback={
        <div className="card-shell p-6 text-sm text-muted-foreground">
          Memuat Data Potensi...
        </div>
      }
    >
      <PotensiFormInner {...props} />
    </React.Suspense>
  );
}
