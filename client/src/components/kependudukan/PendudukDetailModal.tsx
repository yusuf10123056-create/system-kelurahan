"use client";

import type { PendudukDto } from "@/lib/api/kependudukan-api";
import {
  formatTanggalId,
  hitungStandarUsiaSekolah,
  hitungUsia,
  maskNik,
} from "@/lib/data/kependudukanHelpers";
import type { RoleCode } from "@/lib/types/models";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface PendudukDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: PendudukDto | null;
  activeRole: RoleCode | null;
}

export function PendudukDetailModal({
  open,
  onOpenChange,
  row,
  activeRole,
}: PendudukDetailModalProps) {
  if (!row) return null;

  const usia = hitungUsia(row.tgl_lahir);
  const standarUsiaSekolah = hitungStandarUsiaSekolah(usia);

  const fields: { label: string; value: string }[] = [
    { label: "NIK", value: maskNik(row.nik, activeRole) },
    { label: "Nomor KK", value: row.no_kk },
    { label: "Tanggal KK", value: formatTanggalId(row.tgl_kk) },
    { label: "Wilayah", value: `RW ${row.rw_no} / RT ${row.rt_no}` },
    { label: "Alamat", value: row.alamat },
    { label: "Kepala Keluarga", value: row.kepala_nama },
    { label: "No. Urut KK", value: String(row.no_urut) },
    { label: "Hubungan Keluarga", value: row.hubungan_nama },
    {
      label: "Jenis Kelamin",
      value: row.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan",
    },
    {
      label: "Tempat / Tgl Lahir",
      value: `${row.tempat_lahir}, ${formatTanggalId(row.tgl_lahir)}`,
    },
    { label: "Usia (Dihitung)", value: `${usia} tahun` },
    { label: "Standar Usia Sekolah", value: standarUsiaSekolah },
    { label: "Agama", value: row.agama_nama },
    { label: "Status Perkawinan", value: row.status_kawin_nama },
    { label: "Tanggal Kawin", value: formatTanggalId(row.tgl_kawin ?? undefined) },
    { label: "Pendidikan", value: row.pendidikan_nama },
    {
      label: "Status Sekolah",
      value:
        row.status_sekolah === "SEDANG"
          ? "Sedang Sekolah"
          : row.status_sekolah === "TAMAT"
            ? "Tamat"
            : "Tidak/Belum Sekolah",
    },
    { label: "Pekerjaan", value: row.pekerjaan_nama },
    { label: "Golongan Darah", value: row.gol_darah_nama || "—" },
    { label: "Etnis / Suku", value: row.etnis_nama || "—" },
    { label: "Disabilitas", value: row.disabilitas_nama || "—" },
    { label: "Nama Ayah", value: row.nama_ayah },
    { label: "Nama Ibu", value: row.nama_ibu },
    { label: "Tgl Update", value: formatTanggalId(row.tgl_update) },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <DialogTitle>{row.nama}</DialogTitle>
            <StatusBadge
              label={row.status_penduduk}
              variant={
                row.status_penduduk === "AKTIF"
                  ? "info"
                  : row.status_penduduk === "PINDAH"
                    ? "warning"
                    : "danger"
              }
            />
          </div>
          <DialogDescription>
            Detail lengkap penduduk — RW {row.rw_no} / RT {row.rt_no}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          {fields.map((f) => (
            <div
              key={f.label}
              className="rounded-xl border border-border bg-surface-muted/40 px-3.5 py-2.5"
            >
              <div className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {f.label}
              </div>
              <div className="mt-0.5 text-sm font-medium text-foreground">
                {f.value}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
