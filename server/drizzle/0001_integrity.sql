-- Custom integrity constraints: case-insensitive unique indexes, partial unique indexes, and triggers

-- 1. Case-insensitive unique indexes
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_lower ON users (lower(username));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_rw_nama_lower ON rw (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_agama_nama_lower ON ref_agama (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_mata_pencaharian_nama_lower ON ref_mata_pencaharian (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_pekerjaan_nama_lower ON ref_pekerjaan (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_pendidikan_nama_lower ON ref_pendidikan (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_hubungan_keluarga_nama_lower ON ref_hubungan_keluarga (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_status_kawin_nama_lower ON ref_status_kawin (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_gol_darah_nama_lower ON ref_gol_darah (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_etnis_nama_lower ON ref_etnis (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_disabilitas_nama_lower ON ref_disabilitas (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_jenis_layanan_nama_lower ON ref_jenis_layanan (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_jenis_kejadian_nama_lower ON ref_jenis_kejadian (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_jabatan_pengurus_nama_lower ON ref_jabatan_pengurus (lower(nama));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_seksi_kepengurusan_nama_tingkat_lower ON ref_seksi_kepengurusan (lower(nama), tingkat);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_jenis_usaha_ekonomi_nama_lower ON ref_jenis_usaha_ekonomi (lower(nama));
--> statement-breakpoint

-- 2. Partial unique indexes
CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_hubungan_keluarga_kepala
  ON ref_hubungan_keluarga (is_kepala)
  WHERE is_kepala = true;
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS uq_penduduk_satu_kepala
  ON penduduk (keluarga_id)
  WHERE is_kepala = true;
--> statement-breakpoint

-- 3. Trigger: konsistensi is_kepala penduduk dengan master hubungan keluarga
CREATE OR REPLACE FUNCTION fn_penduduk_kepala_konsisten()
RETURNS TRIGGER AS $$
DECLARE
  v_hubungan_kepala boolean;
BEGIN
  SELECT is_kepala INTO v_hubungan_kepala
  FROM ref_hubungan_keluarga
  WHERE id = NEW.hubungan_id;

  IF v_hubungan_kepala IS NULL THEN
    RAISE EXCEPTION 'Hubungan keluarga tidak ditemukan.' USING ERRCODE = '23503';
  END IF;

  IF NEW.is_kepala IS DISTINCT FROM v_hubungan_kepala THEN
    RAISE EXCEPTION 'Status is_kepala penduduk tidak konsisten dengan master hubungan keluarga.'
      USING ERRCODE = 'P0001', HINT = 'penduduk_kepala_konsisten';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint

DROP TRIGGER IF EXISTS penduduk_kepala_konsisten ON penduduk;
--> statement-breakpoint
CREATE TRIGGER penduduk_kepala_konsisten
  BEFORE INSERT OR UPDATE OF hubungan_id, is_kepala ON penduduk
  FOR EACH ROW
  EXECUTE FUNCTION fn_penduduk_kepala_konsisten();
--> statement-breakpoint

-- 4. Trigger: periode potensi DIKUNCI menolak perubahan/penambahan/penghapusan nilai
CREATE OR REPLACE FUNCTION fn_potensi_nilai_periode_terkunci()
RETURNS TRIGGER AS $$
DECLARE
  v_status varchar(20);
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT status INTO v_status FROM potensi_periode WHERE id = OLD.periode_id;
    IF v_status = 'DIKUNCI' THEN
      RAISE EXCEPTION 'Periode potensi sudah DIKUNCI; nilai tidak dapat diubah atau dihapus.'
        USING ERRCODE = 'P0001', HINT = 'potensi_nilai_periode_terkunci';
    END IF;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT status INTO v_status FROM potensi_periode WHERE id = NEW.periode_id;
    IF v_status = 'DIKUNCI' THEN
      RAISE EXCEPTION 'Periode potensi sudah DIKUNCI; nilai tidak dapat ditambah atau diubah.'
        USING ERRCODE = 'P0001', HINT = 'potensi_nilai_periode_terkunci';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint

DROP TRIGGER IF EXISTS potensi_nilai_periode_terkunci ON potensi_nilai;
--> statement-breakpoint
CREATE TRIGGER potensi_nilai_periode_terkunci
  BEFORE INSERT OR UPDATE OR DELETE ON potensi_nilai
  FOR EACH ROW
  EXECUTE FUNCTION fn_potensi_nilai_periode_terkunci();
--> statement-breakpoint

-- 5. Trigger: audit_log append-only (tidak bisa diubah atau dihapus)
CREATE OR REPLACE FUNCTION fn_audit_log_tanpa_ubah_hapus()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit log bersifat append-only dan tidak dapat diubah atau dihapus.'
    USING ERRCODE = 'P0001', HINT = 'audit_log_tanpa_ubah_hapus';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint

DROP TRIGGER IF EXISTS audit_log_tanpa_ubah_hapus ON audit_log;
--> statement-breakpoint
CREATE TRIGGER audit_log_tanpa_ubah_hapus
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW
  EXECUTE FUNCTION fn_audit_log_tanpa_ubah_hapus();
