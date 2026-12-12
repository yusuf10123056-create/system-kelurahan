import type { PendudukItem, RoleCode } from "@/lib/types/models";

export const STANDAR_USIA_SEKOLAH_RANGES = [
  { label: "PAUD", min: 3, max: 6 },
  { label: "SD", min: 7, max: 12 },
  { label: "SMP", min: 13, max: 15 },
  { label: "SMA", min: 16, max: 18 },
] as const;

export const DILUAR_USIA_SEKOLAH_LABEL = "Di luar usia sekolah";

/**
 * Menghitung usia dalam tahun penuh antara tgl_lahir dan tanggal acuan (hari ini).
 */
export function hitungUsia(tglLahir: string, refDate: Date = new Date()): number {
  if (!tglLahir) return 0;
  const birth = new Date(tglLahir);
  if (Number.isNaN(birth.getTime())) return 0;

  let age = refDate.getFullYear() - birth.getFullYear();
  const monthDiff = refDate.getMonth() - birth.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && refDate.getDate() < birth.getDate())
  ) {
    age -= 1;
  }
  return Math.max(0, age);
}

/**
 * Menghitung Standar Usia Sekolah dari usia (data turunan, tidak disimpan).
 */
export function hitungStandarUsiaSekolah(usia: number): string {
  for (const range of STANDAR_USIA_SEKOLAH_RANGES) {
    if (usia >= range.min && usia <= range.max) {
      return `${range.label} (${range.min}–${range.max} th)`;
    }
  }
  return DILUAR_USIA_SEKOLAH_LABEL;
}

/**
 * Masking NIK untuk role selain KASI_PEM (§3, §12).
 */
export function maskNik(nik: string, role: RoleCode | null | undefined): string {
  if (role === "KASI_PEM") return nik;
  if (!nik || nik.length < 6) return "****************";
  return `${nik.slice(0, 6)}${"*".repeat(Math.max(0, nik.length - 6))}`;
}

/**
 * Menghitung no_urut berikutnya dalam satu KK.
 */
export function getNextNoUrut(
  keluargaId: string,
  pendudukList: PendudukItem[]
): number {
  const members = pendudukList.filter((p) => p.keluarga_id === keluargaId);
  if (members.length === 0) return 1;
  return Math.max(...members.map((m) => m.no_urut || 0)) + 1;
}

/**
 * Validasi format 16 digit angka (NIK dan No. KK).
 */
export function isValid16Digit(value: string): boolean {
  return /^\d{16}$/.test(value.trim());
}

/**
 * Format tanggal ISO (YYYY-MM-DD) ke DD-MM-YYYY untuk tampilan tabel (seperti screenshot).
 */
export function formatTanggalId(isoDate: string | undefined): string {
  if (!isoDate) return "—";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}
