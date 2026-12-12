export {
  createStoreRepository,
  type Repository,
  type ListQuery,
  type CreateInput,
  type UpdateInput,
} from "./repository";
export { authRepo, useAuth, useHasHydrated } from "./authRepo";
export { auditRepo } from "./auditRepo";
export {
  useFeatureGating,
  useMasterChecklist,
  type GatingFeature,
  type MasterKey,
  type MissingMasterInfo,
  type ChecklistItemInfo,
} from "./gating";
export {
  STANDAR_USIA_SEKOLAH_RANGES,
  DILUAR_USIA_SEKOLAH_LABEL,
  hitungUsia,
  hitungStandarUsiaSekolah,
  maskNik,
  getNextNoUrut,
  isValid16Digit,
  formatTanggalId,
} from "./kependudukanHelpers";
export {
  filterPendudukAktifWilayah,
  agregasiKelompokUmur,
  agregasiByMaster,
  agregasiPendidikan,
  agregasiMataPencaharian,
  agregasiTenagaKerja,
  agregasiDisabilitas,
  cekKonsistensiData,
  agregasiLampidBulanan,
  type AgregasiRow,
  type KonsistensiResult,
} from "./agregasi";

import { createStoreRepository } from "./repository";

/**
 * Repositori entitas siap pakai untuk seluruh fase.
 * Halaman & komponen hanya mengimpor dari "@/lib/data".
 */
export const rwRepo = createStoreRepository("rw");
export const rtRepo = createStoreRepository("rt");
export const agamaRepo = createStoreRepository("ref_agama");
export const mataPencaharianRepo = createStoreRepository("ref_mata_pencaharian");
export const pekerjaanRepo = createStoreRepository("ref_pekerjaan");
export const pendidikanRepo = createStoreRepository("ref_pendidikan");
export const hubunganKeluargaRepo = createStoreRepository("ref_hubungan_keluarga");
export const statusKawinRepo = createStoreRepository("ref_status_kawin");
export const golDarahRepo = createStoreRepository("ref_gol_darah");
export const etnisRepo = createStoreRepository("ref_etnis");
export const disabilitasRepo = createStoreRepository("ref_disabilitas");
export const jenisLayananRepo = createStoreRepository("ref_jenis_layanan");
export const jenisKejadianRepo = createStoreRepository("ref_jenis_kejadian");
export const jabatanPengurusRepo = createStoreRepository("ref_jabatan_pengurus");
export const seksiKepengurusanRepo = createStoreRepository("ref_seksi_kepengurusan");
export const jenisUsahaEkonomiRepo = createStoreRepository("ref_jenis_usaha_ekonomi");

export const keluargaRepo = createStoreRepository("keluarga");
export const pendudukRepo = createStoreRepository("penduduk");
export const pendudukSementaraRepo = createStoreRepository("penduduk_sementara");
export const mutasiPendudukRepo = createStoreRepository("mutasi_penduduk");
export const layananRepo = createStoreRepository("layanan");
export const bukuKejadianRepo = createStoreRepository("buku_kejadian");
export const skKepengurusanRepo = createStoreRepository("sk_kepengurusan");
export const pengurusRepo = createStoreRepository("pengurus");
export const linmasRepo = createStoreRepository("linmas");
export const potensiPeriodeRepo = createStoreRepository("potensi_periode");
export const indikatorRepo = createStoreRepository("indikator");
export const potensiNilaiRepo = createStoreRepository("potensi_nilai");
export const proyekRepo = createStoreRepository("proyek");
export const rencanaRepo = createStoreRepository("rencana");
export const rencanaRiwayatRepo = createStoreRepository("rencana_riwayat");
export const suratMasukRepo = createStoreRepository("surat_masuk");
export const disposisiRepo = createStoreRepository("disposisi");
export const suratKeluarRepo = createStoreRepository("surat_keluar");
export const laporanRepo = createStoreRepository("laporan");
export const notifikasiRepo = createStoreRepository("notifikasi");
