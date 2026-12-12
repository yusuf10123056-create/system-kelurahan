import type { Paging } from "../models/page-model";
import type { ResponseMeta, WebResponse } from "../models/web-model";

export function okResponse<T, M extends ResponseMeta = null>(
  data: T,
  message: string,
  meta?: M | null
): WebResponse<T, M> {
  return {
    success: true,
    message,
    data,
    meta: (meta ?? null) as M | null,
  };
}

export function errorResponse(
  message: string,
  meta: Record<string, unknown> | null = null
): WebResponse<null, Record<string, unknown> | null> {
  return {
    success: false,
    message,
    data: null,
    meta,
  };
}

export function isApiEnvelope(value: unknown): value is WebResponse<unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.success === "boolean" &&
    typeof obj.message === "string" &&
    "data" in obj &&
    "meta" in obj
  );
}

const DEFAULT_ERROR_MESSAGES: Record<number, string> = {
  400: "Permintaan tidak valid. Periksa kembali data yang dikirim.",
  401: "Autentikasi diperlukan atau sesi Anda telah berakhir.",
  403: "Anda tidak memiliki izin untuk melakukan tindakan ini.",
  404: "Data atau endpoint yang diminta tidak ditemukan.",
  405: "Metode HTTP tidak diizinkan untuk endpoint ini.",
  408: "Waktu tunggu permintaan habis. Silakan coba lagi.",
  409: "Terjadi konflik data atau data duplikat sudah terdaftar.",
  413: "Ukuran payload permintaan melebihi batas yang diizinkan.",
  415: "Format atau tipe konten permintaan tidak didukung.",
  422: "Data tidak dapat diproses karena melanggar aturan bisnis.",
  429: "Terlalu banyak permintaan. Silakan tunggu beberapa saat.",
  500: "Terjadi kesalahan internal pada server.",
  502: "Layanan hulu sedang tidak tersedia.",
  503: "Layanan sedang sibuk atau dalam pemeliharaan.",
};

export function getDefaultErrorMessage(status: number): string {
  return (
    DEFAULT_ERROR_MESSAGES[status] ??
    (status >= 500
      ? "Terjadi kesalahan internal pada server."
      : "Permintaan tidak dapat diproses.")
  );
}

const RAW_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;
const NUMERIC_CODE_PATTERN = /^\d+$/;

export function sanitizeErrorMessage(
  status: number,
  rawMessage?: string | null
): string {
  const trimmed = rawMessage?.trim() ?? "";
  if (!trimmed) {
    return getDefaultErrorMessage(status);
  }
  if (
    RAW_CODE_PATTERN.test(trimmed) ||
    NUMERIC_CODE_PATTERN.test(trimmed) ||
    trimmed.startsWith("{") ||
    trimmed.startsWith("[") ||
    trimmed.startsWith("Expected ") ||
    trimmed.startsWith("Property ")
  ) {
    return getDefaultErrorMessage(status);
  }
  return trimmed;
}

export function extractValidationMessage(rawMessage: string): string {
  const trimmed = rawMessage.trim();
  if (!trimmed) {
    return getDefaultErrorMessage(400);
  }

  let candidate = trimmed;
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as {
        summary?: string;
        errors?: Array<{
          message?: string;
          schema?: { error?: string };
          summary?: string;
        }>;
      };
      const first = parsed.errors?.[0];
      candidate =
        first?.schema?.error ??
        first?.summary ??
        first?.message ??
        parsed.summary ??
        "";
    } catch {
      candidate = "";
    }
  }

  return sanitizeErrorMessage(400, candidate);
}

const RESOURCE_LABELS: Array<[prefix: string, label: string]> = [
  ["/api/beranda", "ringkasan beranda"],
  ["/api/rw", "data RW"],
  ["/api/rt", "data RT"],
  ["/api/master", "data master referensi"],
  ["/api/keluarga", "data Kartu Keluarga"],
  ["/api/penduduk-sementara", "data penduduk sementara"],
  ["/api/penduduk", "data penduduk"],
  ["/api/mutasi-penduduk", "data mutasi penduduk"],
  ["/api/layanan", "data layanan kelurahan"],
  ["/api/buku-kejadian", "catatan buku kejadian"],
  ["/api/proyek", "daftar proyek pembangunan"],
  ["/api/sk-kepengurusan", "data SK kepengurusan"],
  ["/api/pengurus", "data pengurus"],
  ["/api/linmas", "data anggota Linmas"],
  ["/api/rencana", "data rencana"],
  ["/api/surat-masuk", "data surat masuk"],
  ["/api/surat-keluar", "data surat keluar"],
  ["/api/laporan-kasi", "laporan seksi"],
  ["/api/laporan-bulanan", "laporan bulanan penduduk"],
  ["/api/potensi/periode", "periode data potensi"],
  ["/api/potensi/katalog", "katalog indikator potensi"],
  ["/api/potensi/nilai", "nilai data potensi"],
  ["/api/potensi", "data potensi kelurahan"],
  ["/api/agregat", "analisis agregat SDM"],
  ["/api/audit-log", "catatan audit log"],
];

export function buildDefaultSuccessMessage(
  method: string,
  pathname: string,
  status: number
): string {
  const upperMethod = method.toUpperCase();
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  if (normalizedPath === "/api/health") {
    return "Layanan server berjalan normal.";
  }
  if (normalizedPath === "/api/auth/login") {
    return "Login berhasil.";
  }
  if (normalizedPath === "/api/auth/logout") {
    return "Logout berhasil.";
  }
  if (normalizedPath === "/api/auth/me") {
    return "Profil pengguna berhasil diambil.";
  }
  if (normalizedPath === "/api/master/readiness") {
    return "Status kesiapan master data berhasil diambil.";
  }

  if (normalizedPath.endsWith("/seed-standar")) {
    return "Data standar berhasil dimuat.";
  }
  if (normalizedPath.endsWith("/bulk")) {
    return "Data massal berhasil dibuat.";
  }
  if (normalizedPath.endsWith("/status")) {
    return "Status data berhasil diperbarui.";
  }
  if (normalizedPath.endsWith("/ajukan")) {
    return "Rencana berhasil diajukan.";
  }
  if (normalizedPath.endsWith("/verifikasi")) {
    return "Rencana berhasil diverifikasi.";
  }
  if (normalizedPath.endsWith("/kembalikan")) {
    return "Data berhasil dikembalikan untuk revisi.";
  }
  if (normalizedPath.endsWith("/setujui")) {
    return "Pengajuan berhasil disetujui.";
  }
  if (normalizedPath.endsWith("/revisi")) {
    return "Permintaan revisi berhasil disimpan.";
  }
  if (normalizedPath.endsWith("/tolak")) {
    return "Pengajuan berhasil ditolak.";
  }
  if (normalizedPath.endsWith("/disposisi")) {
    return "Disposisi surat masuk berhasil dikirim.";
  }
  if (normalizedPath.endsWith("/terkirim")) {
    return "Surat keluar berhasil ditandai terkirim.";
  }
  if (normalizedPath.endsWith("/terima")) {
    return "Laporan seksi berhasil diterima.";
  }
  if (normalizedPath.endsWith("/kirim")) {
    return "Laporan seksi berhasil dikirim ke Lurah.";
  }
  if (normalizedPath.endsWith("/kunci")) {
    return "Periode potensi berhasil dikunci.";
  }
  if (normalizedPath.endsWith("/buka")) {
    return "Periode potensi berhasil dibuka kembali.";
  }
  if (normalizedPath === "/api/potensi/audit") {
    return "Catatan audit data potensi berhasil dicatat.";
  }

  const matched = RESOURCE_LABELS.find(([prefix]) =>
    normalizedPath.startsWith(prefix)
  );
  const label = matched?.[1] ?? "data";

  if (upperMethod === "GET") {
    return `${label.charAt(0).toUpperCase()}${label.slice(1)} berhasil diambil.`;
  }
  if (upperMethod === "POST" || status === 201) {
    return `${label.charAt(0).toUpperCase()}${label.slice(1)} berhasil ditambahkan.`;
  }
  if (upperMethod === "PUT" || upperMethod === "PATCH") {
    return `${label.charAt(0).toUpperCase()}${label.slice(1)} berhasil diperbarui.`;
  }
  if (upperMethod === "DELETE") {
    return `${label.charAt(0).toUpperCase()}${label.slice(1)} berhasil dihapus.`;
  }

  return "Permintaan berhasil diproses.";
}

export function extractMetaFromPayload(
  payload: Record<string, unknown>
): ResponseMeta {
  if ("meta" in payload && payload.meta !== undefined) {
    return payload.meta as ResponseMeta;
  }
  if ("paging" in payload && payload.paging !== undefined) {
    return payload.paging as Paging;
  }
  return null;
}
