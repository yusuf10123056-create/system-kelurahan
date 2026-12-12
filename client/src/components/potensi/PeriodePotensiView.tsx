"use client";

import * as React from "react";
import Link from "next/link";
import { ListTree, Lock, Plus, Unlock } from "lucide-react";
import { canUser, useAuthMe } from "@/lib/api/auth-api";
import {
  useCreatePotensiPeriode,
  usePotensiPeriodeList,
  useTogglePotensiPeriodeLock,
  type PotensiPeriodeDto,
} from "@/lib/api/potensi-api";
import { alertError, alertSuccess } from "@/lib/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormModal } from "@/components/shared/FormModal";

export function PeriodePotensiView() {
  const { data: activeUser } = useAuthMe();
  const canManage = canUser(activeUser, "potensi_sendiri", "V");
  const { data: periodes = [] } = usePotensiPeriodeList();
  const createPeriodeMutation = useCreatePotensiPeriode();
  const toggleLockMutation = useTogglePotensiPeriodeLock();

  const [openModal, setOpenModal] = React.useState(false);
  const [tahun, setTahun] = React.useState(String(new Date().getFullYear()));
  const [semester, setSemester] = React.useState<"1" | "2">("1");
  const [copyPrev, setCopyPrev] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const sortedPeriodes = React.useMemo(
    () =>
      [...periodes].sort(
        (a, b) => b.tahun - a.tahun || b.semester - a.semester
      ),
    [periodes]
  );

  const handleCreatePeriode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const yr = Number(tahun);
    const sem = Number(semester) as 1 | 2;
    if (!Number.isInteger(yr) || yr < 2020) {
      setError("Tahun tidak valid (minimal 2020).");
      return;
    }
    if (periodes.some((p) => p.tahun === yr && p.semester === sem)) {
      setError(`Periode Tahun ${yr} Semester ${sem} sudah ada.`);
      return;
    }

    const res = await createPeriodeMutation.mutateAsync({
      tahun: yr,
      semester: sem,
      salin_dari_sebelumnya: sortedPeriodes.length > 0 ? copyPrev : false,
    });

    if (!res.ok) {
      setError(res.errors);
      return;
    }

    setOpenModal(false);
    await alertSuccess(`Periode Potensi ${yr} Semester ${sem} berhasil dibuka.`);
  };

  const handleToggleLock = async (p: PotensiPeriodeDto) => {
    const aksi = p.status === "TERBUKA" ? "kunci" : "buka";
    const res = await toggleLockMutation.mutateAsync({ id: p.id, aksi });
    if (!res.ok) {
      await alertError(res.errors);
      return;
    }
    await alertSuccess(
      `Periode ${p.tahun} Semester ${p.semester} berhasil ${
        aksi === "kunci" ? "dikunci" : "dibuka kembali"
      }.`
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PENGELOLAAN PERIODE POTENSI"
        eyebrowIcon="Lock"
        title="Periode Data Potensi Kelurahan"
        subtitle="Buka periode semesteran, pantau kelengkapan pengisian per RT, dan kunci periode."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeUser?.role.kode === "SEKEL" && (
              <Link href="/sekel/katalog-indikator">
                <Button type="button" variant="outline">
                  <ListTree className="h-4 w-4 text-primary" />
                  <span>Katalog Indikator</span>
                </Button>
              </Link>
            )}
            {canManage && (
              <Button
                type="button"
                onClick={() => {
                  setError(null);
                  setTahun(String(new Date().getFullYear()));
                  setSemester("1");
                  setCopyPrev(true);
                  setOpenModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                <span>Buka Periode Baru</span>
              </Button>
            )}
          </div>
        }
      />

      {sortedPeriodes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada Periode Potensi. Klik &quot;+ Buka Periode Baru&quot; untuk memulai.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sortedPeriodes.map((p) => (
            <Card key={p.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Tahun {p.tahun} — Semester {p.semester}
                  </CardTitle>
                  <StatusBadge
                    label={p.status}
                    variant={p.status === "TERBUKA" ? "success" : "warning"}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Kelengkapan pengisian RT</span>
                    <span className="font-semibold text-foreground">
                      {p.persen}% ({p.filled_slots}/{p.total_slots} sel)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${p.persen}%` }}
                    />
                  </div>
                </div>

                {p.status === "DIKUNCI" && p.dikunci_pada && (
                  <div className="text-[11px] text-muted-foreground">
                    Dikunci {p.dikunci_oleh_nama ? `oleh ${p.dikunci_oleh_nama} ` : ""}
                    pada {new Date(p.dikunci_pada).toLocaleString("id-ID")}
                  </div>
                )}

                {canManage && (
                  <div className="pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={toggleLockMutation.isPending}
                      onClick={() => handleToggleLock(p)}
                    >
                      {p.status === "TERBUKA" ? (
                        <>
                          <Lock className="h-3.5 w-3.5 text-amber-600" />
                          <span>Kunci Periode</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Buka Kembali</span>
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FormModal
        open={openModal}
        onOpenChange={setOpenModal}
        title="Buka Periode Potensi Baru"
        submitLabel={
          createPeriodeMutation.isPending ? "Menyimpan..." : "Buka Periode"
        }
        onSubmit={handleCreatePeriode}
      >
        {error && (
          <div className="rounded-xl border border-[var(--badge-danger-border)] bg-[var(--badge-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--badge-danger-fg)]">
            {error}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Tahun *</label>
            <Input
              type="number"
              min={2020}
              value={tahun}
              onChange={(e) => setTahun(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold">Semester *</label>
            <Select
              value={semester}
              onChange={(e) => setSemester(e.target.value as "1" | "2")}
            >
              <option value="1">Semester 1</option>
              <option value="2">Semester 2</option>
            </Select>
          </div>
        </div>
        {sortedPeriodes.length > 0 && (
          <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={copyPrev}
              onChange={(e) => setCopyPrev(e.target.checked)}
              className="rounded border-border"
            />
            <span>
              Salin nilai dari periode terakhir (Tahun {sortedPeriodes[0].tahun} Sem{" "}
              {sortedPeriodes[0].semester})
            </span>
          </label>
        )}
      </FormModal>
    </div>
  );
}
