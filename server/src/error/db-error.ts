import { ResponseError } from "./response-error";

interface PgErrorLike {
  code?: string;
  constraint?: string;
  constraint_name?: string;
  message?: string;
  cause?: PgErrorLike;
}

const CONSTRAINT_MESSAGES: Record<string, { status: number; message: string }> = {
  // Unique constraints
  uq_users_username_lower: { status: 409, message: "Username sudah digunakan." },
  rw_no_unique: { status: 409, message: "Nomor RW sudah terdaftar." },
  uq_rw_nama_lower: { status: 409, message: "Nama RW sudah terdaftar." },
  uq_rt_rw_no: { status: 409, message: "Nomor RT sudah ada di RW ini." },
  keluarga_no_kk_unique: { status: 409, message: "Nomor KK sudah terdaftar." },
  penduduk_nik_unique: { status: 409, message: "NIK sudah terdaftar." },
  uq_penduduk_satu_kepala: {
    status: 409,
    message: "Satu KK hanya boleh memiliki satu Kepala Keluarga.",
  },
  uq_penduduk_keluarga_no_urut: {
    status: 409,
    message: "Nomor urut anggota keluarga sudah digunakan dalam KK ini.",
  },
  uq_ref_hubungan_keluarga_kepala: {
    status: 409,
    message: "Hanya boleh ada satu referensi hubungan bertanda Kepala Keluarga.",
  },
  uq_layanan_kategori_noreg: {
    status: 409,
    message: "Nomor registrasi sudah terdaftar untuk kategori layanan ini.",
  },
  uq_sk_penerbit_nomor: {
    status: 409,
    message: "SK kepengurusan dengan penerbit dan nomor tersebut sudah terdaftar.",
  },
  uq_potensi_periode_tahun_semester: {
    status: 409,
    message: "Periode potensi untuk tahun dan semester tersebut sudah ada.",
  },
  uq_potensi_nilai_periode_rt_komponen: {
    status: 409,
    message: "Nilai potensi untuk periode, RT, dan komponen tersebut sudah ada.",
  },
  uq_surat_masuk_tahun_urut: {
    status: 409,
    message: "Nomor agenda surat masuk pada tahun ini bentrok; silakan coba lagi.",
  },
  uq_surat_keluar_tahun_urut: {
    status: 409,
    message: "Nomor agenda surat keluar pada tahun ini bentrok; silakan coba lagi.",
  },
  uq_disposisi_surat_role: {
    status: 409,
    message: "Disposisi ke seksi tujuan tersebut sudah ada untuk surat ini.",
  },
  uq_laporan_role_jenis_periode: {
    status: 409,
    message: "Laporan untuk seksi, jenis, dan periode tersebut sudah ada.",
  },

  // Composite / strict foreign keys
  fk_sk_rt_rw: {
    status: 422,
    message: "RT yang dipilih tidak termasuk dalam RW yang dipilih.",
  },
  fk_pengurus_rt_rw: {
    status: 422,
    message: "RT yang dipilih tidak termasuk dalam RW yang dipilih.",
  },
  fk_pengurus_sk_rw: {
    status: 422,
    message: "SK kepengurusan yang dipilih bukan milik RW tersebut.",
  },
  fk_linmas_rt_rw: {
    status: 422,
    message: "RT yang dipilih tidak termasuk dalam RW yang dipilih.",
  },
  fk_rencana_lokasi_rt_rw: {
    status: 422,
    message: "Lokasi RT tidak sesuai dengan lokasi RW yang dipilih.",
  },
  fk_layanan_jenis_kategori: {
    status: 422,
    message: "Jenis layanan tidak sesuai dengan kategori layanan yang dipilih.",
  },
  fk_potensi_nilai_komponen_indikator: {
    status: 422,
    message: "Komponen isian tidak cocok dengan indikator potensi yang dipilih.",
  },

  // Check constraints
  chk_keluarga_no_kk_16: {
    status: 422,
    message: "Nomor KK harus terdiri dari tepat 16 digit angka.",
  },
  chk_penduduk_nik_16: {
    status: 422,
    message: "NIK harus terdiri dari tepat 16 digit angka.",
  },
  chk_penduduk_sementara_nik_16: {
    status: 422,
    message: "NIK penduduk sementara harus 16 digit angka.",
  },
  chk_layanan_nik_pemohon: {
    status: 422,
    message: "NIK pemohon harus terdiri dari tepat 16 digit angka.",
  },
  chk_layanan_luas_tanah: {
    status: 422,
    message: "Luas tanah hanya boleh diisi untuk layanan PERTANAHAN dan tidak boleh negatif.",
  },
  chk_potensi_nilai_nonneg: {
    status: 422,
    message: "Nilai potensi angka tidak boleh bernilai negatif.",
  },
  chk_potensi_nilai_terisi: {
    status: 422,
    message: "Nilai potensi wajib diisi.",
  },
  chk_rencana_parent_rule: {
    status: 422,
    message: "Program Kerja tidak boleh memiliki induk dan Giat tidak boleh menjadi induk dirinya sendiri.",
  },
};

export function translateDbError(error: unknown): ResponseError | null {
  const err = error as PgErrorLike | undefined;
  const code = err?.code ?? err?.cause?.code;
  const constraint =
    err?.constraint ??
    err?.constraint_name ??
    err?.cause?.constraint ??
    err?.cause?.constraint_name;

  if (!code) return null;

  if (constraint && CONSTRAINT_MESSAGES[constraint]) {
    const mapped = CONSTRAINT_MESSAGES[constraint];
    return new ResponseError(mapped.status, mapped.message);
  }

  if (code === "23505") {
    if (constraint?.startsWith("uq_ref_")) {
      return new ResponseError(409, "Nama data referensi sudah terdaftar.");
    }
    return new ResponseError(409, "Data duplikat sudah terdaftar.");
  }

  if (code === "23503") {
    const rawMsg = err?.message ?? err?.cause?.message ?? "";
    if (rawMsg.toLowerCase().includes("still referenced")) {
      return new ResponseError(
        409,
        "Data sedang dipakai oleh data lain sehingga tidak dapat dihapus."
      );
    }
    return new ResponseError(
      422,
      "Referensi data tidak valid atau masih dipakai oleh data lain."
    );
  }

  if (code === "23514") {
    return new ResponseError(
      422,
      "Data tidak memenuhi aturan validasi basis data."
    );
  }

  if (code === "23502") {
    return new ResponseError(400, "Kolom wajib tidak boleh kosong.");
  }

  if (code === "P0001") {
    const msg = err?.message ?? err?.cause?.message ?? "Operasi ditolak oleh aturan basis data.";
    return new ResponseError(422, msg);
  }

  return null;
}
