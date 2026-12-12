export interface InstansiConfig {
  namaAplikasi: string;
  namaKelurahan: string;
  kecamatan: string;
  kota: string;
  subjudulTopbar: string;
  kodeWilayahSingkat: string;
}

/**
 * Konfigurasi instansi terpusat (tidak di-hardcode di halaman/komponen).
 */
export const INSTANSI_CONFIG: InstansiConfig = {
  namaAplikasi: "Satu Data Lebakgede",
  namaKelurahan: "Kelurahan Lebakgede",
  kecamatan: "Kecamatan Coblong",
  kota: "Kota Bandung",
  subjudulTopbar: "Kecamatan Coblong, Kota Bandung",
  kodeWilayahSingkat: "Lebakgede",
};
