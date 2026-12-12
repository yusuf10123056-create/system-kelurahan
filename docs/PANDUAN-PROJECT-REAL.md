# Panduan Project Real — Sistem Satu Data Kelurahan

> Dokumen ini adalah **panduan kerja** dan **brief untuk agen (Antigravity)** untuk mengubah **prototype** (`prototype-kelurahan`, data di browser) menjadi **sistem sungguhan**:
> **Next.js (client) · Bun + ElysiaJS (server) · PostgreSQL (DB)**, tampilan **sama persis** dengan prototype.
>
> Berikan ke agen **per fase** (§7), bukan sekaligus. Bagian §0–§5 adalah konteks tetap; satu fase dikerjakan per permintaan.

---

## 0. Jawaban Singkat: Caranya

1. **Struktur monorepo**: `client/` (Next.js, memakai `src/`), `server/` (Bun + Elysia + Drizzle), `docs/`.
2. **Server meniru pola `contact-management`**: `application / controllers / services / models / middleware / error / schema / seeder`, respons `{ data }`, `{ data, paging }`, `{ errors }`, validasi `t` Elysia, `ResponseError`, Drizzle + `postgres`.
3. **Database dirancang dulu** (sudah jadi di bundel ini): **45 tabel, 77 foreign key, berantai**, dan **sudah diuji** di PostgreSQL (`bun run db:verify`: 55 pemeriksaan integritas + seed 156 indikator, semuanya lulus).
4. **Client dipindah dari prototype tanpa mengubah tampilan**: pindah ke `src/`, buang teks "prototype/fase/modul", ganti lapisan data (`zustand` → API).
5. **Migrasi bertahap per modul** (S0–S7) dengan urutan sesuai ketergantungan data. Setelah tiap fase, aplikasi tetap bisa dijalankan.
6. **Logika berat pindah ke server**: filter, paging, agregat (umur, pendidikan, mata pencaharian, LAMPID, rollup Potensi), nomor agenda surat, transisi status, aturan hak akses.
7. **Server menjadi satu-satunya sumber kebenaran** untuk hak akses dan integritas; client hanya menampilkan.

---

## 1. Keputusan Arsitektur

| Hal | Keputusan | Alasan |
|-----|-----------|--------|
| Struktur | Monorepo `client/` + `server/` (+ `docs/`) | Satu repo, dua aplikasi terpisah, mudah dikerjakan agen |
| Client | Next.js (versi yang sama dengan prototype), **`src/`**, Tailwind v4, Radix, TanStack Table, Recharts | Tampilan identik; komponen UI dipindah apa adanya |
| Server | Bun + ElysiaJS + Drizzle ORM + `postgres` (postgres-js) | Mengikuti `contact-management` |
| Database | PostgreSQL ≥ 14 | `gen_random_uuid()` bawaan, FK komposit, indeks parsial, trigger |
| ID | **UUID** (`string`) | Bentuk data sama dengan prototype (`id: string`), tidak bisa ditebak urutannya |
| Nama kolom/properti | **snake_case** (`no_kk`, `rt_id`, `tgl_lahir`) | Sama dengan prototype dan dengan gaya `contact-management`; JSON API = tipe di client |
| Auth | Login username + kata sandi (`Bun.password`), **sesi di tabel `sessions`** (token di-hash), cookie `httpOnly` | Lebih aman daripada token di kolom `users` |
| Hubungan client–server | Next.js **`rewrites`**: `/api/*` → `http://localhost:3001/api/*` | Satu origin; cookie bekerja tanpa urusan CORS |
| Data fetching di client | **TanStack Query** + `fetch` wrapper | Cache, invalidasi setelah mutasi, status loading/error |
| Hak akses | Didefinisikan di **server**, client membacanya dari `GET /api/auth/me` | Satu sumber; tidak bisa dilewati lewat client |
| Migrasi DB | `drizzle-kit generate` + `migrate` (**bukan** `push`) | Riwayat perubahan skema tercatat |

---

## 2. Struktur Repo

```
kelurahan/
├─ client/
│  ├─ public/                      # logo-lebakgede.jpg, dst.
│  ├─ src/
│  │  ├─ app/                      # dari prototype/app (globals.css, layout, rute)
│  │  ├─ components/               # dari prototype/components (UI TIDAK diubah)
│  │  ├─ lib/
│  │  │  ├─ api/                   # BARU: http.ts, query-client, hooks per resource
│  │  │  ├─ config/                # roles.ts (menu & label), instansi.ts
│  │  │  ├─ types/                 # tipe respons API (snake_case, id: string)
│  │  │  ├─ hooks/                 # useUrlPagination, dst.
│  │  │  └─ utils.ts
│  │  └─ (guard sesi)              # lihat docs Next versi terpasang (AGENTS.md)
│  ├─ next.config.ts               # rewrites /api -> server
│  └─ tsconfig.json                # paths: "@/*": ["./src/*"]
├─ server/                         # sudah ada di bundel ini (skema + migrasi)
│  ├─ src/
│  │  ├─ application/database.ts   # drizzle(client, { schema })  -> import * as schema
│  │  ├─ controllers/              # *-controller.ts  (rute Elysia)
│  │  ├─ services/                 # *-service.ts     (logika bisnis, transaksi)
│  │  ├─ models/                   # *-model.ts       (skema validasi t.* + tipe + mapper respons)
│  │  ├─ middleware/               # auth-middleware.ts, permission-middleware.ts
│  │  ├─ error/response-error.ts
│  │  ├─ schema/                   # SUDAH JADI: 45 tabel
│  │  ├─ seeder/                   # roles, users demo, profil, katalog, standar master
│  │  └─ index.ts
│  ├─ test/                        # bun:test per modul
│  ├─ drizzle/                     # SUDAH JADI: 0000_init.sql, 0001_integrity.sql
│  └─ scripts/verify-db.mjs        # uji integritas skema (PGlite, tanpa server DB)
└─ docs/PANDUAN-PROJECT-REAL.md
```

### 2.1 Yang diambil dari `contact-management`
Pola folder dan penamaan; `ResponseError`; handler `onError` (VALIDATION → 400, NOT_FOUND → 404, lainnya 500); `Static<typeof ...>` untuk tipe dari skema `t`; fungsi mapper `toXxxResponse`; `db.query.*` dengan `relations`; `Bun.password.hash`; tes `bun:test` dengan `Utils` pembersih data.

### 2.2 Yang **tidak** ditiru dari `contact-management`
| Temuan di contoh | Perbaikan di project ini |
|------------------|--------------------------|
| `.env` ikut di repo (berisi kata sandi DB) | Hanya `.env.example`; `.env` masuk `.gitignore` |
| `database.ts` hanya mendaftarkan 3 tabel | `import * as schema from "../schema"` agar semua tabel dan relasi terdaftar |
| Token login disimpan **mentah** di `users.token` | Tabel `sessions`, token disimpan sebagai **hash SHA-256**, ada masa berlaku |
| `paging` tanpa total baris | Tambah `total` (UI menampilkan "Total N jiwa") |
| `drizzle logger: true` selalu | Hanya saat `NODE_ENV !== "production"` |
| Tanpa transaksi pada operasi multi-tabel | `db.transaction(...)` untuk semua operasi lintas tabel (§4.3) |
| Pemeriksaan kepemilikan data di tiap service secara manual | Pemeriksaan hak di **middleware izin** terpusat |

---

## 3. Desain Database (berantai & kokoh)

### 3.1 Prinsip
1. **Rantai referensi tidak boleh putus.** Wilayah → keluarga → penduduk → mutasi/layanan/linmas. Penduduk **tidak menyimpan RW/RT sendiri**; RW/RT selalu lewat `keluarga.rt_id → rt.rw_id`. Tidak ada angka ganda yang bisa saling bertentangan.
2. **Tidak ada penghapusan berantai pada data inti.** Semua FK data inti memakai `ON DELETE RESTRICT`. `CASCADE` hanya untuk anak murni (`sessions`, `disposisi`, `rencana_riwayat`, `indikator_komponen`, `indikator_opsi`).
3. **Master tidak dihapus bila terpakai** (FK RESTRICT) → hanya dinonaktifkan (`aktif = false`). Nama master unik tanpa membedakan huruf besar/kecil.
4. **FK komposit** untuk menjaga konsistensi dua kolom sekaligus (contoh: RT yang dipilih harus milik RW yang dipilih).
5. **CHECK constraint** untuk format dan aturan sederhana (NIK 16 digit, tanggal logis, nilai tidak negatif).
6. **Trigger** hanya untuk aturan yang tidak bisa dinyatakan dengan FK/CHECK (periode terkunci, audit append-only, konsistensi kepala keluarga).
7. **Array dan teks bebas diganti tabel**: `komponen[]` dan `opsi_enum[]` di prototype menjadi `indikator_komponen` dan `indikator_opsi`; `bab`/`subbab` (teks) menjadi `potensi_bab` dan `potensi_subbab`.
8. **Role memakai natural key** (`roles.kode`) karena himpunannya tetap dan kodenya dipakai di seluruh UI.

### 3.2 ERD (rantai utama)

```mermaid
erDiagram
  ROLES ||--o{ USERS : memiliki
  USERS ||--o{ SESSIONS : "sesi login"
  RW ||--o{ RT : "rw_id (RESTRICT)"
  RT ||--o{ KELUARGA : "rt_id"
  KELUARGA ||--o{ PENDUDUK : "keluarga_id"
  REF_MATA_PENCAHARIAN ||--o{ REF_PEKERJAAN : "mata_pencaharian_id"
  REF_PEKERJAAN ||--o{ PENDUDUK : pekerjaan_id
  REF_AGAMA ||--o{ PENDUDUK : agama_id
  REF_PENDIDIKAN ||--o{ PENDUDUK : pendidikan_id
  REF_HUBUNGAN_KELUARGA ||--o{ PENDUDUK : hubungan_id
  REF_STATUS_KAWIN ||--o{ PENDUDUK : status_kawin_id
  PENDUDUK ||--o{ MUTASI_PENDUDUK : "penduduk_id"
  RT ||--o{ MUTASI_PENDUDUK : "rt_id"
  RT ||--o{ PENDUDUK_SEMENTARA : "rt_id"
  REF_JENIS_LAYANAN ||--o{ LAYANAN : "(jenis_layanan_id, kategori)"
  RT ||--o{ LAYANAN : "rt_id"
  PENDUDUK ||--o{ LAYANAN : "pemohon / terkait"
  RT ||--o{ BUKU_KEJADIAN : "rt_id"
  REF_JENIS_KEJADIAN ||--o{ BUKU_KEJADIAN : jenis
  RT ||--o{ PROYEK : "rt_id"
  RW ||--o{ SK_KEPENGURUSAN : "rw_id; (rt_id, rw_id)"
  SK_KEPENGURUSAN ||--o{ PENGURUS : "(sk_id, rw_id)"
  RT ||--o{ PENGURUS : "(rt_id, rw_id)"
  REF_JABATAN_PENGURUS ||--o{ PENGURUS : jabatan
  PENDUDUK ||--o{ LINMAS : "penduduk_id"
  POTENSI_BAB ||--o{ POTENSI_SUBBAB : bab_kode
  ROLES ||--o{ POTENSI_SUBBAB : "pemilik"
  POTENSI_SUBBAB ||--o{ INDIKATOR : subbab_kode
  INDIKATOR ||--o{ INDIKATOR_KOMPONEN : "CASCADE"
  INDIKATOR ||--o{ INDIKATOR_OPSI : "CASCADE"
  POTENSI_PERIODE ||--o{ POTENSI_NILAI : periode_id
  RT ||--o{ POTENSI_NILAI : "rt_id (selalu per RT)"
  INDIKATOR_KOMPONEN ||--o{ POTENSI_NILAI : "(komponen_id, indikator_id)"
  RENCANA ||--o{ RENCANA : "parent_id (program -> giat)"
  RENCANA ||--o{ RENCANA_RIWAYAT : "CASCADE"
  SURAT_MASUK ||--o{ DISPOSISI : "CASCADE"
  ROLES ||--o{ DISPOSISI : kepada
  ROLES ||--o{ RENCANA : bidang
  USERS ||--o{ AUDIT_LOG : mencatat
```

### 3.3 Inventaris tabel (45)

| Domain | Tabel |
|--------|-------|
| Akses | `roles`, `users`, `sessions`, `kelurahan_profil` (satu baris) |
| Wilayah | `rw`, `rt` |
| Master (14) | `ref_agama`, `ref_mata_pencaharian`, `ref_pekerjaan`, `ref_pendidikan`, `ref_hubungan_keluarga`, `ref_status_kawin`, `ref_gol_darah`, `ref_etnis`, `ref_disabilitas`, `ref_jenis_layanan`, `ref_jenis_kejadian`, `ref_jabatan_pengurus`, `ref_seksi_kepengurusan`, `ref_jenis_usaha_ekonomi` |
| Kependudukan | `keluarga`, `penduduk`, `penduduk_sementara`, `mutasi_penduduk` |
| Administrasi | `layanan`, `buku_kejadian`, `proyek`, `sk_kepengurusan`, `pengurus`, `linmas` |
| Potensi | `potensi_periode`, `potensi_bab`, `potensi_subbab`, `indikator`, `indikator_komponen`, `indikator_opsi`, `potensi_nilai` |
| Alur kerja | `rencana`, `rencana_riwayat`, `surat_masuk`, `disposisi`, `surat_keluar`, `laporan`, `notifikasi`, `audit_log` |

### 3.4 Aturan integritas: siapa yang menegakkan

Semua baris bertanda ✅ **sudah diuji** oleh `bun run db:verify`.

| Aturan | Ditegakkan oleh | Uji |
|--------|-----------------|:---:|
| NIK dan No. KK tepat 16 digit; NIK dan No. KK unik | CHECK + UNIQUE | ✅ |
| Satu KK hanya satu Kepala Keluarga | indeks unik parsial `penduduk(keluarga_id) WHERE is_kepala` | ✅ |
| `is_kepala` konsisten dengan master hubungan | trigger `penduduk_kepala_konsisten` | ✅ |
| Hanya satu master hubungan bertanda `is_kepala` | indeks unik parsial | ✅ |
| No. urut anggota unik dalam KK | UNIQUE (`keluarga_id`, `no_urut`) | ✅ |
| Tanggal kawin/pindah ≥ tanggal lahir | CHECK | ✅ |
| Master/RT/RW/KK yang dipakai tidak bisa dihapus | FK `RESTRICT` | ✅ |
| Nama master unik (tanpa beda huruf besar/kecil) | indeks unik `lower(nama)` | ✅ |
| RT unik per RW; nomor RW unik | UNIQUE | ✅ |
| **RT harus milik RW yang dipilih** (pengurus, SK, linmas, lokasi rencana) | **FK komposit** `(rt_id, rw_id) → rt(id, rw_id)` | ✅ |
| **Pengurus hanya boleh memakai SK milik RW yang sama** | FK komposit `(sk_id, rw_id)` | ✅ |
| **Kategori layanan harus cocok dengan jenis layanannya** | FK komposit `(jenis_layanan_id, kategori)` | ✅ |
| Luas tanah hanya untuk layanan PERTANAHAN | CHECK | ✅ |
| **Komponen isian harus milik indikatornya** | FK komposit `(komponen_id, indikator_id)` | ✅ |
| Satu nilai per (periode, RT, komponen); nilai ≥ 0; minimal salah satu terisi | UNIQUE + CHECK | ✅ |
| Periode DIKUNCI → nilai tidak bisa diubah/dihapus/ditambah | trigger `potensi_nilai_periode_terkunci` | ✅ |
| Periode: semester 1/2; status DIKUNCI ⇔ ada `dikunci_pada` | CHECK | ✅ |
| Program Kerja tidak punya induk; Giat boleh punya induk; tidak menjadi induk dirinya | CHECK | ✅ |
| Program yang punya Giat tidak bisa dihapus | FK `RESTRICT` | ✅ |
| Nomor agenda surat unik per tahun | UNIQUE (`tahun`, `nomor_urut`) | ✅ |
| Satu disposisi per surat per role tujuan | UNIQUE | ✅ |
| Surat dihapus → disposisinya ikut terhapus | FK `CASCADE` | ✅ |
| Username unik (tanpa beda huruf besar/kecil) | indeks unik `lower(username)` | ✅ |
| Role tidak dikenal ditolak | FK ke `roles(kode)` | ✅ |
| Profil kelurahan hanya satu baris | CHECK `id = 1` | ✅ |
| Audit log tidak bisa diubah/dihapus | trigger `audit_log_tanpa_ubah_hapus` | ✅ |
| Status penduduk berubah **hanya lewat mutasi**, dalam satu transaksi | **Service** (§4.3) | – |
| Transisi status Rencana/Surat/Laporan hanya yang sah | **Service** (peta transisi) | – |
| Hak akses per role | **Middleware izin** | – |

### 3.5 Perbedaan skema real vs prototype

| Prototype | Real | Alasan |
|-----------|------|--------|
| `hari` di Buku Kejadian | dihapus (dihitung dari `tanggal`) | Data turunan |
| `layanan.kategori` ditulis bebas | tetap ada, tapi **dikunci ke jenis layanan** lewat FK komposit | Tidak bisa tidak cocok |
| `nik_pemohon`/`nama_pemohon` teks | + `pemohon_penduduk_id` (opsional, FK) | Pemohon warga terhubung ke data penduduk |
| `linmas.penduduk_id` opsional | tetap FK `RESTRICT` | Anggota Linmas tidak "hilang" saat penduduk dihapus |
| `owner_seksi` per indikator | **per subbab** (`potensi_subbab.owner_role_kode`) | Seed prototype: pemilik selalu sama dalam satu subbab |
| `indikator.komponen[]`, `opsi_enum[]` | tabel `indikator_komponen`, `indikator_opsi` | Relasional; nilai merujuk komponen lewat FK |
| `potensi_nilai.rw_id` + `rt_id` | hanya `rt_id` | RW diturunkan lewat `rt`; tidak ada data ganda |
| `potensi_nilai.komponen` (teks) | `komponen_id` (FK) | Tidak bisa menulis komponen yang tidak ada |
| `dibuat_oleh`, `oleh`, `pengguna` (teks) | FK `users.id` (+ snapshot nama di `audit_log.pengguna`) | Jejak dapat ditelusuri |
| `bidang`/`kepada_seksi`/`pembuat_seksi` (kode teks) | FK `roles.kode` | Tidak bisa berisi role fiktif |
| `no_agenda` teks | `tahun` + `nomor_urut` + `no_agenda` (unik) | Mencegah nomor ganda |
| `hubungan` "Kepala Keluarga" dikenali lewat nama | `ref_hubungan_keluarga.is_kepala` + `penduduk.is_kepala` | Tidak bergantung pada ejaan nama |
| Notifikasi per role | tetap per role (`role_kode`) | Sama seperti prototype |
| id string UUID | `uuid` (default `gen_random_uuid()`) | Identik bentuknya |
| *(baru)* batasan keunikan yang **tidak ada** di prototype | `disposisi` unik per (surat, role tujuan); `laporan` unik per (role, jenis, periode); `layanan` unik per (kategori, no. registrasi); `sk_kepengurusan` unik per (penerbit, nomor); `proyek.tahun` 2000–2100 | Mencegah data ganda. **Periksa dengan proses kerja kelurahan**; jika ada yang terlalu ketat (mis. dua disposisi ke role yang sama), longgarkan lewat migrasi baru |

> **Catatan katalog:** `indikator.seed.ts` prototype berisi **156 indikator** (3 bab, 28 subbab, 225 komponen, 32 opsi). Seed itu sudah dikonversi ke `server/src/seeder/data/katalog.json` dan sudah terbukti masuk ke skema tanpa pelanggaran FK. Bab III (SDM) dan V (laporan) tidak ada di katalog karena bersifat **turunan/agregat**.

---

## 4. Kontrak API & Aturan Server

### 4.1 Konvensi
- Prefiks `/api`. Respons sukses `{ "data": ... }`. Daftar: `{ "data": [...], "paging": { "current_page", "size", "total_page", "total" } }`. Galat: `{ "errors": "pesan Bahasa Indonesia" }` dengan kode HTTP yang tepat (400/401/403/404/409/422/500).
- Parameter daftar standar: `q`, `rw_id`, `rt_id`, `page` (default 1), `size` (default 10, maks 100), `sort`, `order`. Untuk dropdown master: `all=true` (tanpa paging).
- Pelanggaran **UNIQUE/FK/CHECK** dari database diterjemahkan ke **409/422 dengan pesan yang ramah** (peta nama constraint → pesan), bukan 500.
- Validasi masukan dengan `t` dari Elysia di `*-model.ts`; pesan galat pertama dikembalikan (seperti `contact-management`).

### 4.2 Daftar endpoint

| Kelompok | Endpoint |
|----------|----------|
| Auth | `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` (profil + role + **izin**) |
| Profil | `GET /profil` · `PUT /profil` (SEKEL) |
| Master | `GET/POST /master/:nama` · `PUT/DELETE /master/:nama/:id` · `PATCH /master/:nama/:id/aktif` · `POST /master/:nama/standar` (Muat Data Standar) · setiap item memuat `dipakai` (jumlah pemakai). `:nama` ∈ agama, mata-pencaharian, pekerjaan, pendidikan, hubungan-keluarga, status-perkawinan, golongan-darah, etnis, disabilitas, jenis-layanan, jenis-kejadian, jabatan-pengurus, seksi-kepengurusan, jenis-usaha-ekonomi. Satu implementasi generik berbasis konfigurasi (cermin `MasterCrudPage`). |
| Wilayah | `GET/POST/PUT/DELETE /rw` · `GET/POST/PUT/DELETE /rt` · `POST /rt/bulk` (`{ rw_id, sampai }`, lewati nomor yang sudah ada) |
| Persiapan | `GET /persiapan/checklist` · `GET /persiapan/gating?fitur=` (pengganti `gating.ts`) |
| Kependudukan | `/keluarga` · `/penduduk` (+ `POST` mode `kk_baru` / `anggota`) · `/penduduk-sementara` · `/mutasi` · `GET /penduduk/export.csv` |
| Administrasi | `/layanan?kategori=` · `/buku-kejadian` · `/proyek` · `/sk-kepengurusan` · `/pengurus` · `/linmas` |
| Potensi | `GET/POST /potensi/periode` · `POST /potensi/periode/:id/kunci` · `GET /potensi/katalog` · `POST/PUT /potensi/indikator` · `GET /potensi/nilai?periode_id&rt_id&subbab` · `PUT /potensi/nilai/bulk` (upsert) · `GET /potensi/matriks?periode_id&rw_id&subbab` · `GET /potensi/rollup?periode_id&rw_id` · `GET /potensi/kelengkapan` |
| Agregat | `GET /agregat/{umur,pendidikan,mata-pencaharian,agama,disabilitas,tenaga-kerja,lampid,konsistensi}` · `GET /laporan/bulanan-penduduk` (semua menerima `rw_id`, `rt_id`, `tgl_acuan`) |
| Alur kerja | `/rencana` + `POST /rencana/:id/{ajukan,verifikasi,kembalikan,setujui,revisi,tolak}` · `/surat-masuk` + `/surat-masuk/:id/disposisi` · `/surat-keluar` + `POST …/{ajukan,setujui,tolak,kirim}` · `/laporan-kasi` + `POST …/{kirim,terima,kembalikan}` · `/notifikasi` · `/audit-log` |
| Beranda | `GET /beranda` (ringkasan sesuai role) |

### 4.3 Aturan transaksi dan logika (wajib dalam `db.transaction`)

| Operasi | Aturan |
|---------|--------|
| **Tambah warga, KK baru** | Buat `keluarga` + `penduduk` (hubungan = kepala) sekaligus; `is_kepala` diisi dari `ref_hubungan_keluarga.is_kepala`; `no_urut = 1` |
| **Tambah anggota** | Kunci baris keluarga (`SELECT … FOR UPDATE`) lalu `no_urut = max + 1`; tolak jika hubungan = kepala dan KK sudah punya kepala |
| **Mutasi** | Simpan `mutasi_penduduk` **dan** ubah `penduduk.status_penduduk` / `tgl_pindah` dalam satu transaksi (MATI → MENINGGAL, PINDAH → PINDAH, DATANG → AKTIF) |
| **Hapus penduduk** | Hanya untuk koreksi salah input: ditolak bila punya mutasi/layanan/linmas (FK RESTRICT) |
| **Nonaktifkan master** | Mata Pencaharian ditolak bila masih ada Pekerjaan **aktif** yang memakainya |
| **Muat Data Standar** | Idempotent: lewati nama yang sudah ada (tanpa beda huruf besar/kecil); Pekerjaan standar = 1 pekerjaan per Mata Pencaharian aktif; catat **satu** entri audit |
| **Buat RT massal** | N 1–30; nomor dua digit; yang sudah ada dilewati |
| **No. agenda surat** | `pg_advisory_xact_lock(hashtext('surat_masuk_<tahun>'))` lalu `nomor_urut = max + 1`; format `NNN/TAHUN` |
| **Transisi status** | Peta transisi sah per entitas + role yang berhak; tiap transisi menulis `rencana_riwayat` + `notifikasi` + `audit_log` di transaksi yang sama |
| **Kunci periode Potensi** | Hanya SEKEL; isi `dikunci_oleh`/`dikunci_pada`; trigger DB mencegah perubahan nilai sesudahnya |
| **Simpan nilai Potensi** | Hanya pemilik subbab (`owner_role_kode = role user`); komponen harus milik indikator; periode harus TERBUKA |
| **Audit** | Semua C/U/D dan ekspor data penduduk menulis `audit_log` |

### 4.4 Pola SQL agregat (penting untuk hasil yang benar)

Agar kategori bernilai **0 tetap muncul** dan total sama dengan jumlah penduduk, filter wilayah harus berada di **kondisi JOIN**, bukan di `WHERE`:

```sql
SELECT mp.id, mp.nama,
       count(p.id) FILTER (WHERE p.jenis_kelamin = 'L') AS lk,
       count(p.id) FILTER (WHERE p.jenis_kelamin = 'P') AS pr,
       count(p.id)                                      AS jumlah
FROM ref_mata_pencaharian mp
LEFT JOIN ref_pekerjaan pk ON pk.mata_pencaharian_id = mp.id
LEFT JOIN (
    SELECT p.* FROM penduduk p
    JOIN keluarga k ON k.id = p.keluarga_id
    JOIN rt        ON rt.id = k.rt_id
    WHERE p.status_penduduk = 'AKTIF'
      AND (:rw_id::uuid IS NULL OR rt.rw_id = :rw_id)
      AND (:rt_id::uuid IS NULL OR rt.id    = :rt_id)
) p ON p.pekerjaan_id = pk.id
GROUP BY mp.id, mp.nama, mp.urutan
ORDER BY mp.urutan NULLS LAST, mp.nama;
```

`/agregat/konsistensi` menghitung **Σ umur = Σ agama = Σ pendidikan = Σ mata pencaharian = total penduduk aktif** dalam satu respons (aturan dari prototype).

---

## 5. Memindahkan Client dari Prototype

### 5.1 Langkah mekanis (tanpa mengubah tampilan)
1. Salin prototype ke `client/`. Pindahkan `app/`, `components/`, `lib/` ke **`client/src/`**. `public/` tetap di root `client/`.
2. `tsconfig.json`: `"paths": { "@/*": ["./src/*"] }`. Periksa impor CSS di `layout.tsx`, aturan Tailwind di `next.config.ts`, dan `eslint.config.mjs`.
3. **Jangan menyentuh** `globals.css`, `components/ui/*`, `components/shared/*`, `components/layout/*` kecuali yang tertulis di §5.4. Tampilan harus identik.
4. Pasang `@tanstack/react-query` dan `sweetalert2`. Berkas siap pakai sudah disediakan di bundel ini: `client/src/lib/api/{http,crud,query-client,auth-api}.ts(x)` dan `client/src/lib/alert.ts` (**sudah lolos typecheck dan diuji perilakunya**). Salin ke `client/src/lib/`, lalu buat modul per resource dengan pola di §5.5.
5. Tambahkan `rewrites` `/api/:path*` → `http://localhost:3001/api/:path*` di `next.config.ts`.
6. Baca `AGENTS.md` / dokumen di `node_modules/next/dist/docs/` untuk konvensi guard sesi pada versi Next yang terpasang (nama berkas dan API bisa berbeda dari versi lama).
7. Setelah semua modul pindah: hapus `zustand`, `lib/store`, `lib/data/seedDemo.ts`, `lib/data/repository.ts`, `components/kependudukan/seedPendudukDemo.ts`.

### 5.2 Mengganti lapisan data: tiga strategi

Prototype memakai repositori **sinkron** (`useList()` mengembalikan array lengkap; filter dan agregat dihitung di browser). Di sistem real semuanya **asinkron**. Ada ±316 titik pemanggilan, maka pendekatannya per jenis data:

| Strategi | Untuk | Cara |
|----------|-------|------|
| **A. Ambil semua + cache** (data kecil) | Semua master, RW, RT, daftar katalog | `useQuery` dengan `all=true`; mutasi memanggil `invalidateQueries`; tampilan hampir tidak berubah |
| **B. Paging & filter di server** (data besar) | Penduduk, Penduduk Sementara, Mutasi, Layanan, Buku Kejadian, Pengurus, Linmas, Proyek, Surat Masuk/Keluar, Rencana, Laporan Kasi, Audit Log | `FilterBar` + `useUrlPagination` yang sudah ada menjadi parameter query (`q`, `rw_id`, `rt_id`, `page`, `size`); footer "Total N … — Halaman x / y" dari `paging` |
| **C. Agregat di server** | `agregasi.ts`, Laporan Bulanan, Analisis SDM, Analisis Prasarana, Rekap Potensi PEM, Data Potensi, Beranda, Checklist, `gating.ts` | Endpoint `/agregat/*`, `/potensi/*`, `/beranda`, `/persiapan/*` (§4.2); hapus perhitungan di browser |

Khusus **PotensiForm**: ambil `GET /potensi/matriks`, simpan dengan `PUT /potensi/nilai/bulk`; kolom Total RW/Kelurahan **dihitung server**, bukan diketik.

Selama migrasi: tambahkan flag `siap` pada tiap item menu di `lib/config/roles.ts`; menu yang belum dimigrasi **disembunyikan** (bukan placeholder). Dengan begitu aplikasi selalu konsisten (ID master dari server tidak bercampur dengan data lama di browser).

### 5.3 Autentikasi
- Ganti halaman pemilih role (`app/page.tsx`) menjadi **form login** (username + kata sandi) dengan **gaya visual yang sama**.
- Role, nama, dan izin berasal dari `GET /api/auth/me`; hapus `usernameDemo`, `namaDemo`, dan logika `activeRole` di store.
- Menu **Keluar** memanggil `POST /api/auth/logout`.
- Guard: sesi tidak ada → `/`; prefiks URL tidak cocok dengan role → alihkan ke prefiks role sendiri (perilaku yang sama dengan prototype).
- Tampilan **tombol Tambah/Ubah/Hapus** mengikuti izin dari `/auth/me`, **namun server tetap memeriksa**.

### 5.4 Teks "prototype / fase / modul" yang dihapus

Hasil pemindaian kode prototype. Hapus atau ganti teks berikut (selebihnya tidak diubah):

| Berkas | Teks / elemen | Tindakan |
|--------|---------------|----------|
| `app/layout.tsx` | `description: "Prototype UI Sistem Data …"` | Ganti: `Sistem Data ${namaKelurahan}, ${subjudulTopbar}` |
| `app/(role)/layout.tsx` | komentar "prototype" | Hapus |
| `app/(role)/[role]/[[...slug]]/page.tsx` | label **"MODUL PROTOTYPE"**, judul **"Halaman dalam pengembangan"**, deskripsi "akan diimplementasikan pada fase berikutnya", komentar `(Fase 3)` … `(Fase 7 & 8)`, ikon `Construction`/`ShieldCheck` + kartu placeholder | Hapus seluruh placeholder. Slug tidak dikenal → `notFound()`. Impor `Card*`/`Badge`/ikon yang tak terpakai dibersihkan |
| `app/page.tsx` | kartu pemilih role, tombol **"Reset Data Demo"** | Ganti dengan form login (§5.3) |
| `components/layout/AppShell.tsx` | menu **"Reset Data Demo"** | Hapus; tambah **Keluar** |
| `components/kependudukan/DataPendudukView.tsx` | tombol **"Muat Data Demo"** (3×), catatan "data fiktif", komentar "Fase 3C" | Hapus |
| `components/workflow/BerandaRoleView.tsx` | tombol **"Muat Data Demo"** | Hapus |
| `components/kependudukan/PendudukFormModal.tsx` | banner **"Gunakan data fiktif; data hanya tersimpan di browser ini"** | Hapus |
| `components/kependudukan/seedPendudukDemo.ts`, `lib/data/seedDemo.ts` | pembangkit data demo | Hapus dari client (data demo untuk dev, bila perlu, menjadi seeder server) |
| `components/master/ChecklistPersiapanData.tsx` | kalimat "Modul kependudukan siap digunakan" | Ganti kalimat netral, mis. "Data master lengkap" |
| `components/master/MasterReferensiView.tsx` | deskripsi yang menyebut "modul Trantibum" | Ganti kata "modul" dengan "menu"/nama halaman |
| `lib/data/gating.ts` | komentar `TODO … Fase 3C` | Hapus (logikanya pindah ke server) |
| `lib/data/authRepo.ts`, `lib/store/useAppStore.ts` | "prototype", "localStorage", `resetDemoData` | Hapus (diganti `lib/api`) |
| `lib/config/roles.ts` | `usernameDemo`, `namaDemo`; teks `deskripsi` bila hanya dipakai di kartu pemilih role | Hapus yang tidak terpakai |
| `README.md`, `AGENTS.md` | teks prototype | Tulis ulang README untuk project real |

> Daftar ini adalah penafsiran saya atas "text-text modul". Jika yang Anda maksud teks lain, tambahkan ke tabel ini sebelum diberikan ke agen.

---

## 5.5 Pola Logika Frontend (dari React Router → Next.js)

Pola kode lama (fungsi API per resource + komponen yang memanggilnya + `alertSuccess/alertError`) **dipertahankan**. Yang berubah hanya hal-hal yang memang berbeda di Next.js. Contoh lengkap ada di `docs/contoh-frontend/`:
`contact-create.page.tsx` (form tambah), `contact-list.page.tsx` (daftar + cari + paging lewat URL), `address-list.page.tsx` (daftar + hapus dengan konfirmasi), `rw-api.example.ts` (penerapan untuk kelurahan).

### Padanan langsung

| Kode lama (Vite + React Router) | Next.js (project ini) |
|---|---|
| `import {Link, useNavigate} from "react-router"` | `import Link from "next/link"` · `useRouter` dari `next/navigation` |
| `<Link to="/x">` | `<Link href="/x">` |
| `navigate({pathname: "/x"})` | `router.push("/x")` |
| `useParams()` (react-router) | `useParams<{ id: string }>()` dari `next/navigation` (di Next 15+/16 props `params` berupa **Promise**; di Client Component pakai hook) |
| `import.meta.env.VITE_API_PATH` | `process.env.NEXT_PUBLIC_API_PATH` (default `/api`) |
| `useLocalStorage("token")` + header `Authorization` di tiap fungsi | **Tidak dipakai.** Sesi = cookie `httpOnly` dari server; tidak ada token yang dioper |
| Fungsi API mengembalikan `Response` mentah | Mengembalikan `ApiResult<T>`: `{ ok, status, data, paging }` atau `{ ok: false, status, errors }` |
| `const body = await response.json(); if (response.status === 200)` | `const res = await contactCreate(input); if (res.ok) … else alertError(res.errors)` |
| Satu `useState` per kolom form | Satu objek `form` + satu handler `onChange(name)` |
| Daftar diambil di `useEffect` | `useQuery` dengan `queryKey` yang memuat filter; setelah tambah/ubah/hapus: `invalidateQueries` |
| Halaman di `routes` | Berkas `page.tsx` di `src/app/...` |

### Rangkaian pola yang dipakai di semua modul

1. **Fungsi API** di `src/lib/api/<resource>-api.ts` memakai `apiFetch` (atau `createCrudApi("/rw")` untuk CRUD standar). Tidak ada `fetch` langsung di komponen.
2. **Komponen formulir:** `"use client"` → `useState` objek form → `handleSubmit` → `setSubmitting(true)` → panggil API → `res.ok ? alertSuccess + invalidate + router.push : alertError(res.errors)`.
3. **Daftar:** filter berada di **URL** (`?rw_id=&rt_id=&q=&page=`), dibaca dengan `useSearchParams` **di dalam `<Suspense>`**; ganti filter ⇒ `page` kembali ke 1; data dari `useQuery` dengan filter di `queryKey`.
4. **Hapus:** `alertConfirm(...)` → `useMutation` → `invalidateQueries`.
5. **Kesalahan** selalu berupa `res.errors` (string Bahasa Indonesia dari server); jangan menyusun pesan sendiri dari kode status.

### Konfigurasi yang diperlukan

```ts
// client/next.config.ts  (tambahan; pertahankan konfigurasi Tailwind/Turbopack prototype)
const nextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_ORIGIN ?? "http://localhost:3001"}/api/:path*` }];
  },
};
```
```
# client/.env.local
API_ORIGIN=http://localhost:3001
# NEXT_PUBLIC_API_PATH=/api   (biarkan default)
```
Pada server, endpoint login harus mengatur cookie sesi (`httpOnly`, `sameSite=lax`, `secure` di produksi) dan `GET /auth/me`, `POST /auth/logout` seperti §4.2.

### Hal yang sering salah saat pindah ke Next.js
| Gejala | Penyebab | Perbaikan |
|---|---|---|
| Error "useState/useRouter only works in Client Components" | Lupa `"use client"` di baris pertama | Tambahkan pada halaman/komponen yang memakai state, event, atau hook navigasi |
| `next build` gagal di halaman daftar | `useSearchParams` tanpa `<Suspense>` | Bungkus komponen yang memakainya |
| Simpan berhasil tetapi muncul pesan gagal | Memeriksa `status === 200`, padahal server membalas **201** untuk pembuatan | Gunakan `res.ok` |
| Daftar tidak berubah setelah tambah data | Cache TanStack Query belum diinvalidasi | `invalidateQueries({ queryKey: [...] })` |
| `fetch("/api/...")` gagal di Server Component | URL relatif tidak punya origin di server | Halaman data dibuat Client Component (keputusan project ini); jika perlu di server, pakai `API_ORIGIN` penuh dan teruskan cookie |
| Ikon `<i className="fas …">` tidak tampil | Font Awesome tidak dimuat di Next | Pakai `lucide-react` seperti prototype |
| Form menandai `required` untuk kolom yang opsional di server | Validasi form tidak sinkron dengan model server | Samakan dengan `*-model.ts` (mis. kontak: hanya `first_name` wajib) |
| Konfirmasi hapus tampil beda dari desain | `sweetalert2` default | Warna sudah diset ke `--primary`; untuk konfirmasi di dalam halaman gunakan `ConfirmDialog` prototype |

> **Jika tetap ingin token di header `Authorization`** (seperti kode lama): simpan token di **memori/cookie**, bukan `localStorage`, dan kirim lewat satu tempat saja (`apiFetch`), jangan lewat parameter tiap fungsi. Server harus menerima keduanya. Itu tidak direkomendasikan di sini karena token di `localStorage` bisa dibaca skrip apa pun (XSS).

---

## 6. Setup Lokal (Windows)

1. Pasang **Bun**, **Node.js**, dan **PostgreSQL** (atau Docker). Buat database `kelurahan`.
2. `server/.env` (salin dari `.env.example`):
   ```
   DATABASE_URL="postgres://postgres:GANTI_PASSWORD@localhost:5432/kelurahan"
   PORT=3001
   CORS_ORIGIN="http://localhost:3000"
   SESSION_TTL_HOURS=12
   COOKIE_SECURE=false
   ```
3. Di `server/`: `bun install` → `bun run db:migrate` → `bun run db:verify` (harus hijau) → `bun run dev`.
4. Di `client/`: `npm install` → `npm run dev` → buka `http://localhost:3000`.

---

## 7. Fase Pembangunan & Prompt untuk Agen

### 7.0 Aturan kerja agen (berlaku di semua fase)
1. Baca `docs/PANDUAN-PROJECT-REAL.md`, `server/src/schema/*`, dan kode prototype yang relevan **sebelum** menulis kode.
2. Beri **rencana singkat** dulu (berkas yang dibuat/diubah, endpoint, tes); **tunggu persetujuan**.
3. Kerjakan **satu fase per permintaan**. Jangan mengubah tampilan (§5.1 poin 3).
4. **Skema database sudah final.** Jangan mengubah tabel tanpa persetujuan; jika perlu, buat migrasi baru (`db:generate`) dan jalankan `db:verify`.
5. Setiap endpoint punya tes `bun:test` (sukses, validasi, tidak berhak, tidak ditemukan).
6. Setelah selesai: jalankan server dan client, jalankan tes, jelaskan cara menguji.

### S0 — Fondasi server + login + client dipindah
```
Baca docs/PANDUAN-PROJECT-REAL.md. Kerjakan HANYA Fase S0. Beri rencana singkat dulu, tunggu persetujuan.

Server (server/): lengkapi application/database.ts (import * as schema), error/response-error.ts,
index.ts (logger, cors, onError seperti contact-management, + penerjemah galat constraint DB -> 409/422),
seeder (roles 5, kelurahan_profil, 5 user demo dengan Bun.password, katalog dari data/katalog.json),
auth: POST /auth/login, POST /auth/logout, GET /auth/me (profil + izin), tabel sessions (token di-hash),
cookie httpOnly. middleware auth + middleware izin terpusat. Tes untuk auth.

Client: salin prototype ke client/, pindahkan ke src/ (§5.1), pakai lib/api + lib/alert yang sudah disediakan
dan ikuti pola §5.5 (contoh di docs/contoh-frontend), hapus teks prototype (§5.4),
ganti halaman pemilih role menjadi form login (gaya sama), rewrites /api, QueryProvider,
guard sesi. Tambah flag "siap" pada menu (§5.2) dan sembunyikan menu yang belum siap.
Selesai bila: login 5 role berhasil, sidebar tiap role tampil identik dengan prototype,
refresh tetap login, URL role lain dialihkan, db:verify hijau.
```

### S1 — Master wilayah & referensi
```
Kerjakan HANYA Fase S1: endpoint master generik (14 master) + rw + rt (+bulk) + Muat Data Standar
(data dari server/src/seeder/data/standar-master.ts) + /persiapan/checklist.
Client: sambungkan MasterCrudPage, MasterRwView, MasterRtView, MasterReferensiView,
ChecklistPersiapanData (strategi A, §5.2). Aturan §4.3: nonaktifkan, idempotent, kolom "dipakai" nyata.
Aktifkan menu master dan Beranda Kasi PEM. Tes: unik huruf besar/kecil, hapus ditolak bila terpakai.
```

### S2 — Kependudukan
```
Kerjakan HANYA Fase S2: keluarga, penduduk (kk_baru/anggota), penduduk_sementara, mutasi (transaksi),
export CSV, agregat dasar + /laporan/bulanan-penduduk (SQL pola §4.4).
Client (strategi B & C): DataPendudukView, PendudukFormModal, PendudukDetailModal, PendudukSementaraView,
MutasiPendudukView, LaporanBulananView. Server-side paging/filter RW/RT. NIK dimasking untuk non-KASI_PEM.
Tes: kepala ganda ditolak, NIK kembar ditolak, mutasi PINDAH/MATI mengubah status.
```

### S3 — Administrasi
```
Kerjakan HANYA Fase S3: sk-kepengurusan, pengurus, linmas, layanan, buku-kejadian, proyek (CRUD + paging).
Client: PengurusView, LinmasView, LayananView, BukuKejadianView, ProyekView (strategi B).
Pastikan pesan galat ramah untuk pelanggaran FK komposit (RT bukan milik RW, SK beda RW, kategori layanan).
```

### S4 — Potensi
```
Kerjakan HANYA Fase S4: katalog (bab/subbab/indikator/komponen/opsi), periode (+kunci), nilai bulk,
matriks per RT, rollup RW & Kelurahan, kelengkapan. Hak: hanya pemilik subbab yang boleh menyimpan.
Client: KatalogIndikatorView, PeriodePotensiView, PotensiForm, DataPotensiView (tampilan sama).
Tes: periode DIKUNCI menolak simpan (service + trigger), komponen salah ditolak.
```

### S5 — Analisis & laporan turunan
```
Kerjakan HANYA Fase S5: /agregat/* (umur, pendidikan, mata pencaharian, agama, disabilitas, tenaga kerja,
lampid, konsistensi) dan agregat prasarana. Client: AnalisisSdmView, AnalisisPrasaranaView,
RekapPotensiPemView. Hapus lib/data/agregasi.ts dari client. Pakai pola SQL §4.4.
```

### S6 — Alur kerja
```
Kerjakan HANYA Fase S6: rencana (+riwayat), surat-masuk (+disposisi), surat-keluar, laporan-kasi,
notifikasi, audit-log, /beranda per role. Transisi status via peta transisi + role berhak, dalam transaksi,
nomor agenda dengan advisory lock. Client: RencanaView, SuratMasukView, SuratKeluarView, LaporanKasiView,
AuditLogView, BerandaRoleView.
```

### S7 — Pengerasan & rilis
```
Kerjakan HANYA Fase S7: uji hak akses seluruh endpoint (tiap role x tiap modul), hapus sisa zustand/seed demo,
ekspor CSV/PDF, README, skrip backup (pg_dump), variabel lingkungan produksi, build client & server,
panduan deploy. Jalankan db:verify dan seluruh tes.
```

---

## 8. Pemetaan Prototype → Tabel → Endpoint

| Koleksi prototype | Tabel | Endpoint | Strategi |
|-------------------|-------|----------|:--------:|
| `rw`, `rt` | `rw`, `rt` | `/rw`, `/rt` | A |
| `ref_*` (14) | `ref_*` | `/master/:nama` | A |
| `keluarga`, `penduduk` | `keluarga`, `penduduk` | `/keluarga`, `/penduduk` | B |
| `penduduk_sementara` | `penduduk_sementara` | `/penduduk-sementara` | B |
| `mutasi_penduduk` | `mutasi_penduduk` | `/mutasi` | B |
| `layanan` | `layanan` | `/layanan` | B |
| `buku_kejadian` | `buku_kejadian` | `/buku-kejadian` | B |
| `proyek` | `proyek` | `/proyek` | B |
| `sk_kepengurusan`, `pengurus` | idem | `/sk-kepengurusan`, `/pengurus` | B |
| `linmas` | `linmas` | `/linmas` | B |
| `potensi_periode` | `potensi_periode` | `/potensi/periode` | A |
| `indikator` | `potensi_bab/subbab`, `indikator`, `_komponen`, `_opsi` | `/potensi/katalog` | A |
| `potensi_nilai` | `potensi_nilai` | `/potensi/nilai`, `/matriks`, `/rollup` | C |
| `rencana`, `rencana_riwayat` | idem | `/rencana` | B |
| `surat_masuk`, `disposisi`, `surat_keluar` | idem | `/surat-masuk`, `/surat-keluar` | B |
| `laporan` | `laporan` | `/laporan-kasi` | B |
| `notifikasi` | `notifikasi` | `/notifikasi` | B |
| `auditLog` (store) | `audit_log` | `/audit-log` | B |
| `lib/data/agregasi.ts` | — (SQL) | `/agregat/*` | C |
| `lib/data/gating.ts` | — | `/persiapan/*` | C |

---

## 9. Pertanyaan Terbuka

1. **Penafsiran "text-text modul"** di §5.4: apakah sudah sesuai, atau ada teks lain yang ingin dihapus?
2. **Data produksi vs demo**: apakah perlu seeder data demo di **server** (untuk dev/presentasi), atau cukup mulai dari database kosong + Muat Data Standar?
3. **Pengelolaan akun**: akun dibuat lewat seeder saja, atau perlu halaman kelola pengguna (tambah/nonaktifkan/reset kata sandi) untuk Sekretaris/Admin?
4. **Lampiran** (`file_url`, `foto_url`, `dokumentasi_url`): nanti diunggah ke penyimpanan lokal server atau layanan penyimpanan eksternal?
5. **Hosting**: server dan database akan dijalankan di mana (VPS kelurahan/dinas, cloud)? Menentukan setelan cookie (`COOKIE_SECURE`), HTTPS, dan backup.
6. **Katalog Potensi**: prototype baru memuat 156 indikator (hasil pengelompokan), sedangkan formulir asli lebih rinci. Rincian tambahan cukup lewat halaman Katalog Indikator setelah sistem berjalan?
