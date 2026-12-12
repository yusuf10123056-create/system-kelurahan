CREATE TABLE "kelurahan_profil" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"nama_aplikasi" varchar(120) NOT NULL,
	"nama_kelurahan" varchar(120) NOT NULL,
	"kecamatan" varchar(120) NOT NULL,
	"kota" varchar(120) NOT NULL,
	"subjudul_topbar" varchar(200) NOT NULL,
	"kode_wilayah_singkat" varchar(60) NOT NULL,
	"alamat" text,
	"telepon" varchar(40),
	"email" varchar(120),
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_kelurahan_profil_singleton" CHECK ("kelurahan_profil"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"kode" varchar(32) PRIMARY KEY NOT NULL,
	"prefix" varchar(32) NOT NULL,
	"nama_ui" varchar(100) NOT NULL,
	"label_sidebar" varchar(100) NOT NULL,
	"inisial" varchar(8) NOT NULL,
	"deskripsi" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_prefix_unique" UNIQUE("prefix")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"user_agent" text,
	"ip_address" varchar(64),
	"expires_at" timestamp with time zone NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" varchar(64) NOT NULL,
	"password_hash" text NOT NULL,
	"nama_lengkap" varchar(150) NOT NULL,
	"role_kode" varchar(32) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rw_id" uuid NOT NULL,
	"no" varchar(10) NOT NULL,
	"nama" varchar(100) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_rt_rw_no" UNIQUE("rw_id","no"),
	CONSTRAINT "uq_rt_id_rw" UNIQUE("id","rw_id")
);
--> statement-breakpoint
CREATE TABLE "rw" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"no" varchar(10) NOT NULL,
	"nama" varchar(100) NOT NULL,
	"keterangan" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rw_no_unique" UNIQUE("no")
);
--> statement-breakpoint
CREATE TABLE "ref_agama" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_disabilitas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"kelompok" varchar(20) NOT NULL,
	CONSTRAINT "chk_ref_disabilitas_kelompok" CHECK ("ref_disabilitas"."kelompok" IN ('FISIK', 'MENTAL'))
);
--> statement-breakpoint
CREATE TABLE "ref_etnis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_gol_darah" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_hubungan_keluarga" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"is_kepala" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_jabatan_pengurus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"tingkat" varchar(20) NOT NULL,
	CONSTRAINT "chk_ref_jabatan_pengurus_tingkat" CHECK ("ref_jabatan_pengurus"."tingkat" IN ('RW', 'RT', 'KEDUANYA'))
);
--> statement-breakpoint
CREATE TABLE "ref_jenis_kejadian" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_jenis_layanan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"kategori" varchar(20) NOT NULL,
	CONSTRAINT "uq_ref_jenis_layanan_id_kategori" UNIQUE("id","kategori"),
	CONSTRAINT "chk_ref_jenis_layanan_kategori" CHECK ("ref_jenis_layanan"."kategori" IN ('ADMINDUK', 'CAPIL', 'PERTANAHAN'))
);
--> statement-breakpoint
CREATE TABLE "ref_jenis_usaha_ekonomi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_mata_pencaharian" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_pekerjaan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"mata_pencaharian_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_pendidikan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"jenjang" varchar(20),
	CONSTRAINT "chk_ref_pendidikan_jenjang" CHECK ("ref_pendidikan"."jenjang" IS NULL OR "ref_pendidikan"."jenjang" IN ('PRA', 'DASAR', 'MENENGAH', 'TINGGI'))
);
--> statement-breakpoint
CREATE TABLE "ref_seksi_kepengurusan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"tingkat" varchar(20) NOT NULL,
	CONSTRAINT "chk_ref_seksi_kepengurusan_tingkat" CHECK ("ref_seksi_kepengurusan"."tingkat" IN ('RW', 'RT'))
);
--> statement-breakpoint
CREATE TABLE "ref_status_kawin" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(150) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"urutan" integer,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "keluarga" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"no_kk" varchar(16) NOT NULL,
	"rt_id" uuid NOT NULL,
	"alamat" text NOT NULL,
	"tgl_kk" date NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "keluarga_no_kk_unique" UNIQUE("no_kk"),
	CONSTRAINT "chk_keluarga_no_kk_16" CHECK ("keluarga"."no_kk" ~ '^[0-9]{16}$')
);
--> statement-breakpoint
CREATE TABLE "mutasi_penduduk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"penduduk_id" uuid NOT NULL,
	"jenis" varchar(20) NOT NULL,
	"tgl_perubahan" date NOT NULL,
	"rt_id" uuid NOT NULL,
	"alamat" text NOT NULL,
	"keterangan" text,
	"dibuat_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_mutasi_penduduk_jenis" CHECK ("mutasi_penduduk"."jenis" IN ('LAHIR', 'MATI', 'PINDAH', 'DATANG'))
);
--> statement-breakpoint
CREATE TABLE "penduduk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nik" varchar(16) NOT NULL,
	"keluarga_id" uuid NOT NULL,
	"no_urut" integer NOT NULL,
	"nama" varchar(150) NOT NULL,
	"hubungan_id" uuid NOT NULL,
	"is_kepala" boolean DEFAULT false NOT NULL,
	"jenis_kelamin" varchar(1) NOT NULL,
	"tempat_lahir" varchar(100) NOT NULL,
	"tgl_lahir" date NOT NULL,
	"status_kawin_id" uuid NOT NULL,
	"tgl_kawin" date,
	"agama_id" uuid NOT NULL,
	"etnis_id" uuid,
	"pendidikan_id" uuid NOT NULL,
	"status_sekolah" varchar(20) NOT NULL,
	"pekerjaan_id" uuid NOT NULL,
	"gol_darah_id" uuid,
	"nama_ayah" varchar(150) NOT NULL,
	"nama_ibu" varchar(150) NOT NULL,
	"disabilitas_id" uuid,
	"kewarganegaraan" varchar(20) DEFAULT 'WNI' NOT NULL,
	"tgl_mulai_tinggal" date,
	"tgl_pindah" date,
	"status_penduduk" varchar(20) DEFAULT 'AKTIF' NOT NULL,
	"tgl_update" date DEFAULT CURRENT_DATE NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "penduduk_nik_unique" UNIQUE("nik"),
	CONSTRAINT "uq_penduduk_keluarga_no_urut" UNIQUE("keluarga_id","no_urut"),
	CONSTRAINT "chk_penduduk_nik_16" CHECK ("penduduk"."nik" ~ '^[0-9]{16}$'),
	CONSTRAINT "chk_penduduk_no_urut_pos" CHECK ("penduduk"."no_urut" >= 1),
	CONSTRAINT "chk_penduduk_jk" CHECK ("penduduk"."jenis_kelamin" IN ('L', 'P')),
	CONSTRAINT "chk_penduduk_status_sekolah" CHECK ("penduduk"."status_sekolah" IN ('TIDAK_BELUM', 'SEDANG', 'TAMAT')),
	CONSTRAINT "chk_penduduk_kewarganegaraan" CHECK ("penduduk"."kewarganegaraan" IN ('WNI', 'WNI_KET', 'WNA')),
	CONSTRAINT "chk_penduduk_status" CHECK ("penduduk"."status_penduduk" IN ('AKTIF', 'PINDAH', 'MENINGGAL')),
	CONSTRAINT "chk_penduduk_tgl_kawin" CHECK ("penduduk"."tgl_kawin" IS NULL OR "penduduk"."tgl_kawin" >= "penduduk"."tgl_lahir"),
	CONSTRAINT "chk_penduduk_tgl_mulai_tinggal" CHECK ("penduduk"."tgl_mulai_tinggal" IS NULL OR "penduduk"."tgl_mulai_tinggal" >= "penduduk"."tgl_lahir"),
	CONSTRAINT "chk_penduduk_tgl_pindah" CHECK ("penduduk"."tgl_pindah" IS NULL OR "penduduk"."tgl_pindah" >= "penduduk"."tgl_lahir")
);
--> statement-breakpoint
CREATE TABLE "penduduk_sementara" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nik" varchar(16),
	"nama" varchar(150) NOT NULL,
	"jenis_kelamin" varchar(1) NOT NULL,
	"tempat_lahir" varchar(100) NOT NULL,
	"tgl_lahir" date NOT NULL,
	"status_kawin_id" uuid NOT NULL,
	"agama_id" uuid NOT NULL,
	"pendidikan_id" uuid NOT NULL,
	"pekerjaan_id" uuid NOT NULL,
	"kedudukan" varchar(100) NOT NULL,
	"asal_daerah" varchar(200) NOT NULL,
	"kategori_asal" varchar(30),
	"rt_id" uuid NOT NULL,
	"alamat_tujuan" text NOT NULL,
	"mulai_tinggal" date NOT NULL,
	"selesai_tinggal" date,
	"maksud_tujuan" text NOT NULL,
	"dokumentasi_url" text,
	"kontak" varchar(50) NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_penduduk_sementara_nik_16" CHECK ("penduduk_sementara"."nik" IS NULL OR "penduduk_sementara"."nik" ~ '^[0-9]{16}$'),
	CONSTRAINT "chk_penduduk_sementara_jk" CHECK ("penduduk_sementara"."jenis_kelamin" IN ('L', 'P')),
	CONSTRAINT "chk_penduduk_sementara_kategori_asal" CHECK ("penduduk_sementara"."kategori_asal" IS NULL OR "penduduk_sementara"."kategori_asal" IN ('DALAM_KOTA', 'LUAR_KOTA_JABAR', 'LUAR_JABAR')),
	CONSTRAINT "chk_penduduk_sementara_mulai" CHECK ("penduduk_sementara"."mulai_tinggal" >= "penduduk_sementara"."tgl_lahir"),
	CONSTRAINT "chk_penduduk_sementara_selesai" CHECK ("penduduk_sementara"."selesai_tinggal" IS NULL OR "penduduk_sementara"."selesai_tinggal" >= "penduduk_sementara"."mulai_tinggal")
);
--> statement-breakpoint
CREATE TABLE "buku_kejadian" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tanggal" date NOT NULL,
	"jam" varchar(16) NOT NULL,
	"lokasi" text NOT NULL,
	"rt_id" uuid NOT NULL,
	"jenis_kejadian_id" uuid NOT NULL,
	"asal_kejadian" text,
	"korban_jiwa" text,
	"kerugian_kekayaan" text,
	"upaya_penanggulangan" text NOT NULL,
	"dokumentasi_url" text,
	"dibuat_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "layanan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kategori" varchar(20) NOT NULL,
	"jenis_layanan_id" uuid NOT NULL,
	"no_registrasi" varchar(100) NOT NULL,
	"pemohon_penduduk_id" uuid,
	"nik_pemohon" varchar(16) NOT NULL,
	"nama_pemohon" varchar(150) NOT NULL,
	"nama_pelapor" varchar(150),
	"terkait_penduduk_id" uuid,
	"nik_terkait" varchar(16),
	"rt_id" uuid NOT NULL,
	"luas_tanah_m2" numeric(12, 2),
	"perihal" text,
	"status" varchar(20) DEFAULT 'PROSES' NOT NULL,
	"tgl_masuk" date NOT NULL,
	"tgl_selesai" date,
	"dibuat_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_layanan_kategori_noreg" UNIQUE("kategori","no_registrasi"),
	CONSTRAINT "chk_layanan_kategori" CHECK ("layanan"."kategori" IN ('ADMINDUK', 'CAPIL', 'PERTANAHAN')),
	CONSTRAINT "chk_layanan_nik_pemohon" CHECK ("layanan"."nik_pemohon" ~ '^[0-9]{16}$'),
	CONSTRAINT "chk_layanan_nik_terkait" CHECK ("layanan"."nik_terkait" IS NULL OR "layanan"."nik_terkait" ~ '^[0-9]{16}$'),
	CONSTRAINT "chk_layanan_luas_tanah" CHECK ("layanan"."luas_tanah_m2" IS NULL OR ("layanan"."kategori" = 'PERTANAHAN' AND "layanan"."luas_tanah_m2" >= 0)),
	CONSTRAINT "chk_layanan_status" CHECK ("layanan"."status" IN ('PROSES', 'SELESAI', 'DITOLAK')),
	CONSTRAINT "chk_layanan_tgl_selesai" CHECK ("layanan"."tgl_selesai" IS NULL OR "layanan"."tgl_selesai" >= "layanan"."tgl_masuk")
);
--> statement-breakpoint
CREATE TABLE "linmas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rw_id" uuid NOT NULL,
	"rt_id" uuid,
	"penduduk_id" uuid,
	"nik" varchar(16),
	"nama" varchar(150) NOT NULL,
	"jenis_kelamin" varchar(1) NOT NULL,
	"tempat_lahir" varchar(100) NOT NULL,
	"tgl_lahir" date NOT NULL,
	"status_kawin_id" uuid NOT NULL,
	"agama_id" uuid NOT NULL,
	"pendidikan_id" uuid NOT NULL,
	"pekerjaan_id" uuid NOT NULL,
	"alamat" text NOT NULL,
	"jabatan" varchar(100) NOT NULL,
	"masa_bakti_akhir" date NOT NULL,
	"foto_url" text,
	"kontak" varchar(50),
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_linmas_nik_16" CHECK ("linmas"."nik" IS NULL OR "linmas"."nik" ~ '^[0-9]{16}$'),
	CONSTRAINT "chk_linmas_jk" CHECK ("linmas"."jenis_kelamin" IN ('L', 'P'))
);
--> statement-breakpoint
CREATE TABLE "pengurus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rw_id" uuid NOT NULL,
	"rt_id" uuid,
	"nama" varchar(150) NOT NULL,
	"jabatan_id" uuid NOT NULL,
	"seksi_id" uuid,
	"jenis_kelamin" varchar(1) NOT NULL,
	"kontak" varchar(50) NOT NULL,
	"alamat" text NOT NULL,
	"sk_id" uuid,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_pengurus_jk" CHECK ("pengurus"."jenis_kelamin" IN ('L', 'P'))
);
--> statement-breakpoint
CREATE TABLE "proyek" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tahun" integer NOT NULL,
	"rt_id" uuid NOT NULL,
	"jenis_proyek" varchar(200) NOT NULL,
	"ukuran" varchar(100) NOT NULL,
	"sifat_proyek" varchar(20) NOT NULL,
	"apbd_prov" numeric(16, 2) DEFAULT '0' NOT NULL,
	"apbd_kota" numeric(16, 2) DEFAULT '0' NOT NULL,
	"swadaya" numeric(16, 2) DEFAULT '0' NOT NULL,
	"keterangan" text,
	"dibuat_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_proyek_tahun" CHECK ("proyek"."tahun" >= 2000 AND "proyek"."tahun" <= 2100),
	CONSTRAINT "chk_proyek_sifat" CHECK ("proyek"."sifat_proyek" IN ('BARU', 'REHAB', 'PERLUASAN')),
	CONSTRAINT "chk_proyek_dana_nonneg" CHECK ("proyek"."apbd_prov" >= 0 AND "proyek"."apbd_kota" >= 0 AND "proyek"."swadaya" >= 0)
);
--> statement-breakpoint
CREATE TABLE "sk_kepengurusan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rw_id" uuid NOT NULL,
	"rt_id" uuid,
	"penerbit" varchar(150) NOT NULL,
	"nomor" varchar(100) NOT NULL,
	"tanggal" date NOT NULL,
	"masa_bakti_mulai" date NOT NULL,
	"masa_bakti_akhir" date NOT NULL,
	"file_url" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_sk_penerbit_nomor" UNIQUE("penerbit","nomor"),
	CONSTRAINT "uq_sk_id_rw" UNIQUE("id","rw_id"),
	CONSTRAINT "chk_sk_masa_bakti" CHECK ("sk_kepengurusan"."masa_bakti_akhir" >= "sk_kepengurusan"."masa_bakti_mulai")
);
--> statement-breakpoint
CREATE TABLE "indikator" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kode" varchar(40) NOT NULL,
	"subbab_kode" varchar(32) NOT NULL,
	"label" varchar(255) NOT NULL,
	"satuan" varchar(60) NOT NULL,
	"tipe_input" varchar(20) NOT NULL,
	"sumber" varchar(20) DEFAULT 'INPUT' NOT NULL,
	"urutan" integer NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "indikator_kode_unique" UNIQUE("kode"),
	CONSTRAINT "chk_indikator_tipe_input" CHECK ("indikator"."tipe_input" IN ('NUMBER', 'ENUM', 'TEXT')),
	CONSTRAINT "chk_indikator_sumber" CHECK ("indikator"."sumber" IN ('INPUT', 'TURUNAN'))
);
--> statement-breakpoint
CREATE TABLE "indikator_komponen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"indikator_id" uuid NOT NULL,
	"kode" varchar(64) NOT NULL,
	"label" varchar(150) NOT NULL,
	"urutan" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "uq_indikator_komponen_kode" UNIQUE("indikator_id","kode"),
	CONSTRAINT "uq_indikator_komponen_id_indikator" UNIQUE("id","indikator_id")
);
--> statement-breakpoint
CREATE TABLE "indikator_opsi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"indikator_id" uuid NOT NULL,
	"nilai" varchar(150) NOT NULL,
	"urutan" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "uq_indikator_opsi_nilai" UNIQUE("indikator_id","nilai")
);
--> statement-breakpoint
CREATE TABLE "potensi_bab" (
	"kode" varchar(16) PRIMARY KEY NOT NULL,
	"nama" varchar(150) NOT NULL,
	"urutan" integer NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "potensi_bab_nama_unique" UNIQUE("nama")
);
--> statement-breakpoint
CREATE TABLE "potensi_nilai" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"periode_id" uuid NOT NULL,
	"rt_id" uuid NOT NULL,
	"indikator_id" uuid NOT NULL,
	"komponen_id" uuid NOT NULL,
	"nilai_num" numeric(16, 4),
	"nilai_text" text,
	"diubah_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_potensi_nilai_periode_rt_komponen" UNIQUE("periode_id","rt_id","komponen_id"),
	CONSTRAINT "chk_potensi_nilai_nonneg" CHECK ("potensi_nilai"."nilai_num" IS NULL OR "potensi_nilai"."nilai_num" >= 0),
	CONSTRAINT "chk_potensi_nilai_terisi" CHECK ("potensi_nilai"."nilai_num" IS NOT NULL OR ("potensi_nilai"."nilai_text" IS NOT NULL AND btrim("potensi_nilai"."nilai_text") <> ''))
);
--> statement-breakpoint
CREATE TABLE "potensi_periode" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tahun" integer NOT NULL,
	"semester" integer NOT NULL,
	"status" varchar(20) DEFAULT 'TERBUKA' NOT NULL,
	"dikunci_oleh" uuid,
	"dikunci_pada" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_potensi_periode_tahun_semester" UNIQUE("tahun","semester"),
	CONSTRAINT "chk_potensi_periode_tahun" CHECK ("potensi_periode"."tahun" >= 2000 AND "potensi_periode"."tahun" <= 2100),
	CONSTRAINT "chk_potensi_periode_semester" CHECK ("potensi_periode"."semester" IN (1, 2)),
	CONSTRAINT "chk_potensi_periode_status" CHECK ("potensi_periode"."status" IN ('TERBUKA', 'DIKUNCI')),
	CONSTRAINT "chk_potensi_periode_dikunci_konsisten" CHECK (("potensi_periode"."status" = 'DIKUNCI' AND "potensi_periode"."dikunci_pada" IS NOT NULL) OR ("potensi_periode"."status" = 'TERBUKA' AND "potensi_periode"."dikunci_pada" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "potensi_subbab" (
	"kode" varchar(32) PRIMARY KEY NOT NULL,
	"bab_kode" varchar(16) NOT NULL,
	"nama" varchar(200) NOT NULL,
	"owner_role_kode" varchar(32) NOT NULL,
	"urutan" integer NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"pengguna" varchar(150) NOT NULL,
	"role_kode" varchar(32) NOT NULL,
	"aksi" varchar(20) NOT NULL,
	"entitas" varchar(100) NOT NULL,
	"entitas_id" varchar(100),
	"keterangan" text NOT NULL,
	CONSTRAINT "chk_audit_log_aksi" CHECK ("audit_log"."aksi" IN ('TAMBAH', 'UBAH', 'HAPUS', 'NONAKTIF', 'EKSPOR', 'LOGIN', 'LOGOUT', 'RESET'))
);
--> statement-breakpoint
CREATE TABLE "disposisi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"surat_id" uuid NOT NULL,
	"dari_user_id" uuid NOT NULL,
	"kepada_role_kode" varchar(32) NOT NULL,
	"instruksi" text NOT NULL,
	"batas_waktu" date,
	"status" varchar(20) DEFAULT 'MENUNGGU' NOT NULL,
	"catatan_tindak_lanjut" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_disposisi_surat_role" UNIQUE("surat_id","kepada_role_kode"),
	CONSTRAINT "chk_disposisi_status" CHECK ("disposisi"."status" IN ('MENUNGGU', 'SELESAI'))
);
--> statement-breakpoint
CREATE TABLE "laporan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_kode" varchar(32) NOT NULL,
	"jenis" varchar(100) NOT NULL,
	"periode" varchar(50) NOT NULL,
	"ringkasan" text NOT NULL,
	"file_url" text,
	"status" varchar(20) DEFAULT 'DRAF' NOT NULL,
	"catatan_lurah" text,
	"dibuat_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_laporan_role_jenis_periode" UNIQUE("role_kode","jenis","periode"),
	CONSTRAINT "chk_laporan_status" CHECK ("laporan"."status" IN ('DRAF', 'DIKIRIM', 'DITERIMA', 'DIKEMBALIKAN'))
);
--> statement-breakpoint
CREATE TABLE "notifikasi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_kode" varchar(32) NOT NULL,
	"judul" varchar(200) NOT NULL,
	"pesan" text NOT NULL,
	"dibaca" boolean DEFAULT false NOT NULL,
	"tautan" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rencana" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jenis" varchar(20) NOT NULL,
	"parent_id" uuid,
	"tahun" integer NOT NULL,
	"bidang_role_kode" varchar(32) NOT NULL,
	"nama" varchar(255) NOT NULL,
	"penanggung_jawab" varchar(150) NOT NULL,
	"anggaran" numeric(16, 2) DEFAULT '0' NOT NULL,
	"lokasi_rw_id" uuid,
	"lokasi_rt_id" uuid,
	"lokasi_teks" text NOT NULL,
	"tgl_mulai" date,
	"tgl_selesai" date,
	"status" varchar(20) DEFAULT 'DRAF' NOT NULL,
	"dibuat_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_rencana_jenis" CHECK ("rencana"."jenis" IN ('PROGRAM_KERJA', 'RENCANA_GIAT')),
	CONSTRAINT "chk_rencana_tahun" CHECK ("rencana"."tahun" >= 2000 AND "rencana"."tahun" <= 2100),
	CONSTRAINT "chk_rencana_anggaran_nonneg" CHECK ("rencana"."anggaran" >= 0),
	CONSTRAINT "chk_rencana_status" CHECK ("rencana"."status" IN ('DRAF', 'DIAJUKAN', 'DIVERIFIKASI', 'REVISI', 'DISETUJUI', 'DITOLAK')),
	CONSTRAINT "chk_rencana_parent_rule" CHECK (("rencana"."jenis" = 'PROGRAM_KERJA' AND "rencana"."parent_id" IS NULL) OR ("rencana"."jenis" = 'RENCANA_GIAT' AND ("rencana"."parent_id" IS NULL OR "rencana"."parent_id" <> "rencana"."id"))),
	CONSTRAINT "chk_rencana_lokasi_rt_butuh_rw" CHECK ("rencana"."lokasi_rt_id" IS NULL OR "rencana"."lokasi_rw_id" IS NOT NULL),
	CONSTRAINT "chk_rencana_tgl" CHECK ("rencana"."tgl_selesai" IS NULL OR "rencana"."tgl_mulai" IS NULL OR "rencana"."tgl_selesai" >= "rencana"."tgl_mulai")
);
--> statement-breakpoint
CREATE TABLE "rencana_riwayat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"rencana_id" uuid NOT NULL,
	"dari_status" varchar(20) NOT NULL,
	"ke_status" varchar(20) NOT NULL,
	"oleh_user_id" uuid NOT NULL,
	"catatan" text,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "surat_keluar" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tahun" integer NOT NULL,
	"nomor_urut" integer NOT NULL,
	"no_agenda" varchar(50) NOT NULL,
	"nomor_surat" varchar(120) NOT NULL,
	"tanggal" date NOT NULL,
	"tujuan_instansi" varchar(200) NOT NULL,
	"perihal" text NOT NULL,
	"sifat" varchar(20) NOT NULL,
	"pembuat_role_kode" varchar(32) NOT NULL,
	"dibuat_oleh" uuid NOT NULL,
	"file_url" text,
	"status" varchar(30) DEFAULT 'DRAF' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "surat_keluar_no_agenda_unique" UNIQUE("no_agenda"),
	CONSTRAINT "uq_surat_keluar_tahun_urut" UNIQUE("tahun","nomor_urut"),
	CONSTRAINT "chk_surat_keluar_tahun" CHECK ("surat_keluar"."tahun" >= 2000 AND "surat_keluar"."tahun" <= 2100),
	CONSTRAINT "chk_surat_keluar_urut_pos" CHECK ("surat_keluar"."nomor_urut" >= 1),
	CONSTRAINT "chk_surat_keluar_sifat" CHECK ("surat_keluar"."sifat" IN ('BIASA', 'PENTING', 'SEGERA', 'RAHASIA')),
	CONSTRAINT "chk_surat_keluar_status" CHECK ("surat_keluar"."status" IN ('DRAF', 'MENUNGGU_PERSETUJUAN', 'DISETUJUI', 'TERKIRIM', 'DITOLAK'))
);
--> statement-breakpoint
CREATE TABLE "surat_masuk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tahun" integer NOT NULL,
	"nomor_urut" integer NOT NULL,
	"no_agenda" varchar(50) NOT NULL,
	"nomor_surat" varchar(120) NOT NULL,
	"tgl_surat" date NOT NULL,
	"tgl_diterima" date NOT NULL,
	"asal_instansi" varchar(200) NOT NULL,
	"perihal" text NOT NULL,
	"sifat" varchar(20) NOT NULL,
	"file_url" text,
	"status_disposisi" varchar(30) DEFAULT 'DITERIMA' NOT NULL,
	"dibuat_oleh" uuid NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "surat_masuk_no_agenda_unique" UNIQUE("no_agenda"),
	CONSTRAINT "uq_surat_masuk_tahun_urut" UNIQUE("tahun","nomor_urut"),
	CONSTRAINT "chk_surat_masuk_tahun" CHECK ("surat_masuk"."tahun" >= 2000 AND "surat_masuk"."tahun" <= 2100),
	CONSTRAINT "chk_surat_masuk_urut_pos" CHECK ("surat_masuk"."nomor_urut" >= 1),
	CONSTRAINT "chk_surat_masuk_tgl" CHECK ("surat_masuk"."tgl_diterima" >= "surat_masuk"."tgl_surat"),
	CONSTRAINT "chk_surat_masuk_sifat" CHECK ("surat_masuk"."sifat" IN ('BIASA', 'PENTING', 'SEGERA', 'RAHASIA')),
	CONSTRAINT "chk_surat_masuk_status_disposisi" CHECK ("surat_masuk"."status_disposisi" IN ('DITERIMA', 'MENUNGGU_DISPOSISI', 'DIDISPOSISIKAN', 'SELESAI'))
);
--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_kode_roles_kode_fk" FOREIGN KEY ("role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rt" ADD CONSTRAINT "rt_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ref_pekerjaan" ADD CONSTRAINT "ref_pekerjaan_mata_pencaharian_id_ref_mata_pencaharian_id_fk" FOREIGN KEY ("mata_pencaharian_id") REFERENCES "public"."ref_mata_pencaharian"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "keluarga" ADD CONSTRAINT "keluarga_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mutasi_penduduk" ADD CONSTRAINT "mutasi_penduduk_penduduk_id_penduduk_id_fk" FOREIGN KEY ("penduduk_id") REFERENCES "public"."penduduk"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mutasi_penduduk" ADD CONSTRAINT "mutasi_penduduk_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mutasi_penduduk" ADD CONSTRAINT "mutasi_penduduk_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_keluarga_id_keluarga_id_fk" FOREIGN KEY ("keluarga_id") REFERENCES "public"."keluarga"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_hubungan_id_ref_hubungan_keluarga_id_fk" FOREIGN KEY ("hubungan_id") REFERENCES "public"."ref_hubungan_keluarga"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_status_kawin_id_ref_status_kawin_id_fk" FOREIGN KEY ("status_kawin_id") REFERENCES "public"."ref_status_kawin"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_agama_id_ref_agama_id_fk" FOREIGN KEY ("agama_id") REFERENCES "public"."ref_agama"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_etnis_id_ref_etnis_id_fk" FOREIGN KEY ("etnis_id") REFERENCES "public"."ref_etnis"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_pendidikan_id_ref_pendidikan_id_fk" FOREIGN KEY ("pendidikan_id") REFERENCES "public"."ref_pendidikan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_pekerjaan_id_ref_pekerjaan_id_fk" FOREIGN KEY ("pekerjaan_id") REFERENCES "public"."ref_pekerjaan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_gol_darah_id_ref_gol_darah_id_fk" FOREIGN KEY ("gol_darah_id") REFERENCES "public"."ref_gol_darah"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk" ADD CONSTRAINT "penduduk_disabilitas_id_ref_disabilitas_id_fk" FOREIGN KEY ("disabilitas_id") REFERENCES "public"."ref_disabilitas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk_sementara" ADD CONSTRAINT "penduduk_sementara_status_kawin_id_ref_status_kawin_id_fk" FOREIGN KEY ("status_kawin_id") REFERENCES "public"."ref_status_kawin"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk_sementara" ADD CONSTRAINT "penduduk_sementara_agama_id_ref_agama_id_fk" FOREIGN KEY ("agama_id") REFERENCES "public"."ref_agama"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk_sementara" ADD CONSTRAINT "penduduk_sementara_pendidikan_id_ref_pendidikan_id_fk" FOREIGN KEY ("pendidikan_id") REFERENCES "public"."ref_pendidikan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk_sementara" ADD CONSTRAINT "penduduk_sementara_pekerjaan_id_ref_pekerjaan_id_fk" FOREIGN KEY ("pekerjaan_id") REFERENCES "public"."ref_pekerjaan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penduduk_sementara" ADD CONSTRAINT "penduduk_sementara_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "buku_kejadian" ADD CONSTRAINT "buku_kejadian_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "buku_kejadian" ADD CONSTRAINT "buku_kejadian_jenis_kejadian_id_ref_jenis_kejadian_id_fk" FOREIGN KEY ("jenis_kejadian_id") REFERENCES "public"."ref_jenis_kejadian"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "buku_kejadian" ADD CONSTRAINT "buku_kejadian_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layanan" ADD CONSTRAINT "layanan_jenis_layanan_id_ref_jenis_layanan_id_fk" FOREIGN KEY ("jenis_layanan_id") REFERENCES "public"."ref_jenis_layanan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layanan" ADD CONSTRAINT "layanan_pemohon_penduduk_id_penduduk_id_fk" FOREIGN KEY ("pemohon_penduduk_id") REFERENCES "public"."penduduk"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layanan" ADD CONSTRAINT "layanan_terkait_penduduk_id_penduduk_id_fk" FOREIGN KEY ("terkait_penduduk_id") REFERENCES "public"."penduduk"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layanan" ADD CONSTRAINT "layanan_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layanan" ADD CONSTRAINT "layanan_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layanan" ADD CONSTRAINT "fk_layanan_jenis_kategori" FOREIGN KEY ("jenis_layanan_id","kategori") REFERENCES "public"."ref_jenis_layanan"("id","kategori") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linmas" ADD CONSTRAINT "linmas_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linmas" ADD CONSTRAINT "linmas_penduduk_id_penduduk_id_fk" FOREIGN KEY ("penduduk_id") REFERENCES "public"."penduduk"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linmas" ADD CONSTRAINT "linmas_status_kawin_id_ref_status_kawin_id_fk" FOREIGN KEY ("status_kawin_id") REFERENCES "public"."ref_status_kawin"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linmas" ADD CONSTRAINT "linmas_agama_id_ref_agama_id_fk" FOREIGN KEY ("agama_id") REFERENCES "public"."ref_agama"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linmas" ADD CONSTRAINT "linmas_pendidikan_id_ref_pendidikan_id_fk" FOREIGN KEY ("pendidikan_id") REFERENCES "public"."ref_pendidikan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linmas" ADD CONSTRAINT "linmas_pekerjaan_id_ref_pekerjaan_id_fk" FOREIGN KEY ("pekerjaan_id") REFERENCES "public"."ref_pekerjaan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linmas" ADD CONSTRAINT "fk_linmas_rt_rw" FOREIGN KEY ("rt_id","rw_id") REFERENCES "public"."rt"("id","rw_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengurus" ADD CONSTRAINT "pengurus_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengurus" ADD CONSTRAINT "pengurus_jabatan_id_ref_jabatan_pengurus_id_fk" FOREIGN KEY ("jabatan_id") REFERENCES "public"."ref_jabatan_pengurus"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengurus" ADD CONSTRAINT "pengurus_seksi_id_ref_seksi_kepengurusan_id_fk" FOREIGN KEY ("seksi_id") REFERENCES "public"."ref_seksi_kepengurusan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengurus" ADD CONSTRAINT "fk_pengurus_rt_rw" FOREIGN KEY ("rt_id","rw_id") REFERENCES "public"."rt"("id","rw_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengurus" ADD CONSTRAINT "fk_pengurus_sk_rw" FOREIGN KEY ("sk_id","rw_id") REFERENCES "public"."sk_kepengurusan"("id","rw_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proyek" ADD CONSTRAINT "proyek_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proyek" ADD CONSTRAINT "proyek_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sk_kepengurusan" ADD CONSTRAINT "sk_kepengurusan_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sk_kepengurusan" ADD CONSTRAINT "fk_sk_rt_rw" FOREIGN KEY ("rt_id","rw_id") REFERENCES "public"."rt"("id","rw_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indikator" ADD CONSTRAINT "indikator_subbab_kode_potensi_subbab_kode_fk" FOREIGN KEY ("subbab_kode") REFERENCES "public"."potensi_subbab"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indikator_komponen" ADD CONSTRAINT "indikator_komponen_indikator_id_indikator_id_fk" FOREIGN KEY ("indikator_id") REFERENCES "public"."indikator"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indikator_opsi" ADD CONSTRAINT "indikator_opsi_indikator_id_indikator_id_fk" FOREIGN KEY ("indikator_id") REFERENCES "public"."indikator"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_nilai" ADD CONSTRAINT "potensi_nilai_periode_id_potensi_periode_id_fk" FOREIGN KEY ("periode_id") REFERENCES "public"."potensi_periode"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_nilai" ADD CONSTRAINT "potensi_nilai_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_nilai" ADD CONSTRAINT "potensi_nilai_indikator_id_indikator_id_fk" FOREIGN KEY ("indikator_id") REFERENCES "public"."indikator"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_nilai" ADD CONSTRAINT "potensi_nilai_diubah_oleh_users_id_fk" FOREIGN KEY ("diubah_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_nilai" ADD CONSTRAINT "fk_potensi_nilai_komponen_indikator" FOREIGN KEY ("komponen_id","indikator_id") REFERENCES "public"."indikator_komponen"("id","indikator_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_periode" ADD CONSTRAINT "potensi_periode_dikunci_oleh_users_id_fk" FOREIGN KEY ("dikunci_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_subbab" ADD CONSTRAINT "potensi_subbab_bab_kode_potensi_bab_kode_fk" FOREIGN KEY ("bab_kode") REFERENCES "public"."potensi_bab"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "potensi_subbab" ADD CONSTRAINT "potensi_subbab_owner_role_kode_roles_kode_fk" FOREIGN KEY ("owner_role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_role_kode_roles_kode_fk" FOREIGN KEY ("role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disposisi" ADD CONSTRAINT "disposisi_surat_id_surat_masuk_id_fk" FOREIGN KEY ("surat_id") REFERENCES "public"."surat_masuk"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disposisi" ADD CONSTRAINT "disposisi_dari_user_id_users_id_fk" FOREIGN KEY ("dari_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disposisi" ADD CONSTRAINT "disposisi_kepada_role_kode_roles_kode_fk" FOREIGN KEY ("kepada_role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "laporan" ADD CONSTRAINT "laporan_role_kode_roles_kode_fk" FOREIGN KEY ("role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "laporan" ADD CONSTRAINT "laporan_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_role_kode_roles_kode_fk" FOREIGN KEY ("role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rencana" ADD CONSTRAINT "rencana_bidang_role_kode_roles_kode_fk" FOREIGN KEY ("bidang_role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rencana" ADD CONSTRAINT "rencana_lokasi_rw_id_rw_id_fk" FOREIGN KEY ("lokasi_rw_id") REFERENCES "public"."rw"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rencana" ADD CONSTRAINT "rencana_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rencana" ADD CONSTRAINT "fk_rencana_parent" FOREIGN KEY ("parent_id") REFERENCES "public"."rencana"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rencana" ADD CONSTRAINT "fk_rencana_lokasi_rt_rw" FOREIGN KEY ("lokasi_rt_id","lokasi_rw_id") REFERENCES "public"."rt"("id","rw_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rencana_riwayat" ADD CONSTRAINT "rencana_riwayat_rencana_id_rencana_id_fk" FOREIGN KEY ("rencana_id") REFERENCES "public"."rencana"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rencana_riwayat" ADD CONSTRAINT "rencana_riwayat_oleh_user_id_users_id_fk" FOREIGN KEY ("oleh_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surat_keluar" ADD CONSTRAINT "surat_keluar_pembuat_role_kode_roles_kode_fk" FOREIGN KEY ("pembuat_role_kode") REFERENCES "public"."roles"("kode") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surat_keluar" ADD CONSTRAINT "surat_keluar_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surat_masuk" ADD CONSTRAINT "surat_masuk_dibuat_oleh_users_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;