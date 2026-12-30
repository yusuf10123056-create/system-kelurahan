# DOKUMENTASI TEKNIS PROYEK: SISTEM INFORMASI SATU DATA KELURAHAN (KELURAHAN LEBAKGEDE)

Dokumen ini disusun berdasarkan hasil audit menyeluruh terhadap *source code* aktual pada repositori proyek `system-kelurahan` untuk menjadi sumber referensi teknis utama penyusunan Laporan Kerja Praktik (KP) Program Studi Teknik Informatika UNIKOM oleh kelompok **Dani** dan **Yusuf**.

---

## 1. Identitas dan Gambaran Umum Proyek

| Atribut | Nilai Berdasarkan Source Code | Sumber Referensi |
| :--- | :--- | :--- |
| **Nama Aplikasi** | Satu Data Lebakgede (`Sistem Informasi Satu Data Kelurahan`) | `client/src/lib/config/instansi.ts`, `README.md` |
| **Instansi / Lokasi KP** | Kelurahan Lebakgede, Kecamatan Coblong, Kota Bandung | `client/src/lib/config/instansi.ts` |
| **Alamat, Telepon, Email Instansi** | **BELUM DITEMUKAN** (kolom `alamat`, `telepon`, `email` pada tabel `kelurahan_profil` bernilai `NULL` pada *seeder*) | `server/src/schema/akses.ts`, `server/src/seeder/index.ts` |
| **Arsitektur Repositori** | Monorepo (`client/` untuk Frontend, `server/` untuk Backend, `docs/` untuk Dokumentasi) | `README.md` |
| **Aktor / Role Sistem** | 5 Role Internal: `LURAH`, `SEKEL` (Sekretaris Kelurahan), `KASI_PEM` (Kasi Pemerintahan), `KASI_EKBANG` (Kasi Ekonomi & Pembangunan), `KASI_KESOS` (Kasi Kesejahteraan Sosial) | `server/src/application/permissions.ts`, `client/src/lib/config/roles.ts` |
| **Status Implementasi** | Terimplementasi penuh (Backend API, Skema Database 45 Tabel PostgreSQL, Frontend Next.js App Router, dan Pengujian Otomatis) | `server/test/*.test.ts`, `server/scripts/verify-db.mjs` |

Sistem Informasi Satu Data Kelurahan adalah aplikasi web terpadu berbasis *Role-Based Access Control* (RBAC) yang mengelola data kependudukan sebagai *Single Source of Truth* (SSOT), layanan administrasi masyarakat, tata kelola persuratan dan perencanaan berjenjang, pelaporan seksi, serta pendataan potensi wilayah tingkat RT/RW.

---

## 2. Latar Belakang Sistem Berdasarkan Informasi yang Tersedia

Berdasarkan konfigurasi sistem dan struktur modul yang ditemukan pada kode (`client/src/app/page.tsx`, `client/src/lib/config/roles.ts`, `server/src/schema/`), pengelolaan administrasi di Kelurahan Lebakgede mencakup lima unit kerja internal yang saling bergantung: Lurah, Sekretaris Kelurahan, Kasi Pemerintahan, Kasi Ekonomi & Pembangunan, serta Kasi Kesejahteraan Sosial.

Sistem dirancang untuk menyatukan:
1. **Data Kependudukan Terpusat (SSOT)** agar data warga dan Kartu Keluarga yang dikelola oleh Kasi Pemerintahan dapat langsung dimanfaatkan untuk analisis sumber daya manusia (SDM) oleh Kasi Kesejahteraan Sosial serta laporan bulanan penduduk tanpa duplikasi pencatatan.
2. **Alur Persetujuan dan Persuratan Berjenjang** antara Kasi pelaksana, Sekretaris Kelurahan (verifikator & pencatat surat), dan Lurah (pemberi disposisi & persetujuan akhir).
3. **Pendataan Potensi Kelurahan Berbasis Periode Semester** yang membagi kepemilikan indikator per seksi dan dikunci per periode oleh Sekretaris Kelurahan.

> [!NOTE]
> Latar belakang permasalahan aktual di Kelurahan Lebakgede sebelum sistem dibangun (hasil wawancara langsung dengan Pak Lurah) tidak disimpan di dalam repositori kode, melainkan tersedia pada transkrip wawancara di konteks penyusunan laporan KP.

---

## 3. Permasalahan yang Ingin Diselesaikan

Berdasarkan implementasi fitur dan batasan aturan bisnis (*constraints*) di dalam kode, sistem ini menyelesaikan permasalahan teknis dan operasional berikut:
1. **Fragmentasi Data Kependudukan & Perlindungan Privasi NIK**: Sentralisasi data `keluarga` dan `penduduk` di `KASI_PEM`, disertai mekanisme *masking* NIK (`6 digit awal + **********`) untuk *role* selain `KASI_PEM` (`server/src/services/kependudukan-service.ts`, `server/src/services/agregat-service.ts`).
2. **Ketidakkonsistenan Data Relasional**: Penerapan *database constraints* dan *PostgreSQL triggers* untuk mencegah duplikasi Kepala Keluarga dalam satu KK, inkonsistensi RT terhadap RW, serta perubahan nilai potensi pada periode yang sudah dikunci (`server/drizzle/0001_integrity.sql`).
3. **Proses Pengajuan Rencana, Persuratan, dan Laporan yang Belum Terstruktur**: Implementasi *state machine* status pada `rencana`, `surat_masuk`, `disposisi`, `surat_keluar`, dan `laporan` lengkap dengan riwayat perubahan status (`rencana_riwayat`), notifikasi lintas *role* (`notifikasi`), dan jejak audit (*append-only* `audit_log`).
4. **Rekapitulasi Laporan Bulanan dan Analisis SDM Manual**: Otomatisasi agregasi 6 dimensi SDM dan Laporan Bulanan Penduduk langsung dari tabel SSOT `penduduk` dan `mutasi_penduduk` (`server/src/services/agregat-service.ts`).

---

## 4. Tujuan Pengembangan

1. Menyediakan sistem informasi terintegrasi bagi Kelurahan Lebakgede dengan pembagian hak akses yang tegas untuk 5 *role* (`LURAH`, `SEKEL`, `KASI_PEM`, `KASI_EKBANG`, `KASI_KESOS`).
2. Mendukung tugas **Lurah** dalam memantau ringkasan KPI kelurahan, menyetujui/merevisi/menolak rencana program kerja & giat, mendisposisikan surat masuk ke seksi terkait, menyetujui/menolak surat keluar, meninjau laporan kasi, serta memantau data potensi.
3. Mendukung tugas **Kasi Pemerintahan** dalam mengelola master wilayah (RW/RT), master referensi, data kependudukan SSOT, mutasi LAMPID, penduduk sementara, layanan masyarakat (Adminduk, Capil, Pertanahan), Trantibum/Buku Kejadian, pengurus RW/RT/Linmas, serta Data Potensi bidang Pemerintahan (`I.H`, `II.B`).
4. Mendukung tugas **Kasi Kesejahteraan Sosial** dalam menyusun rencana bidang Kesos, mengelola master referensi sosial-demografis, mengisi Data Potensi bidang Kesos (`I.D`, `I.E`, `I.G`), menganalisis 6 dimensi SDM berbasis data penduduk, serta menyusun dan mengirim laporan seksi ke Lurah.

---

## 5. Ruang Lingkup Sistem

Sistem mencakup 5 modul berdasarkan *role* pengguna:
- **Modul dalam Laporan KP Kelompok Dani & Yusuf**:
  - **Modul Lurah** (`LURAH`) — dikerjakan oleh **Dani**.
  - **Modul Kasi Pemerintahan** (`KASI_PEM`) dan **Modul Kasi Kesejahteraan Sosial** (`KASI_KESOS`) — dikerjakan oleh **Yusuf**.
- **Modul Kelompok Lain (Konteks Integrasi Sistem)**:
  - **Modul Sekretaris Kelurahan** (`SEKEL`) — dikerjakan oleh **Ndut**.
  - **Modul Kasi Ekonomi & Pembangunan** (`KASI_EKBANG`) — dikerjakan oleh **Adira**.

Batasan teknis implementasi yang ditemukan di kode:
- Autentikasi menggunakan *session cookie* `httpOnly` (`kelurahan_session`) dengan *hash* SHA-256 di tabel `sessions`, bukan JWT *stateless*.
- Unggahan berkas fisik (*file upload* multipart) belum memiliki *endpoint storage* khusus; kolom seperti `file_url` atau `dokumentasi_url` disimpan sebagai string/URL opsional.
- Modul `manajemen_sistem` tercantum pada tipe `ModuleKey` (`server/src/application/permissions.ts`), namun hak aksesnya kosong (`{}`) dan tidak memiliki halaman/endpoint.

---

## 6. Pembagian Tugas Mahasiswa

Tabel berikut memetakan kontribusi kelompok **Dani** dan **Yusuf** berdasarkan audit aktual terhadap *controller*, *service*, *schema*, halaman *frontend*, dan *test suite*:

| Mahasiswa | Modul | Backend (Hasil Audit) | Frontend (Hasil Audit) |
| :--- | :--- | :--- | :--- |
| **Dani** | **Lurah (`LURAH`)** | - `beranda-controller.ts` & `beranda-service.ts` (blok KPI `LURAH`: rencana menunggu persetujuan, surat menunggu disposisi, surat keluar menunggu, penduduk aktif, maks 5 notifikasi)<br>- `rencana-controller.ts` & `rencana-service.ts` (`lurahDecide`: `POST /api/rencana/:id/setujui`, `/revisi`, `/tolak`, wajib catatan untuk revisi/tolak)<br>- `surat-masuk-controller.ts` & `surat-masuk-service.ts` (`createDisposisi`: `POST /api/surat-masuk/:id/disposisi` multi-seksi)<br>- `surat-keluar-controller.ts` & `surat-keluar-service.ts` (`lurahDecide`: `POST /api/surat-keluar/:id/setujui`, `/tolak`)<br>- `laporan-kasi-controller.ts` & `laporan-kasi-service.ts` (`terima`, `kembalikan`: `POST /api/laporan-kasi/:id/terima`, `/kembalikan`)<br>- Akses baca (`R`) pada `potensi-controller.ts` & `agregat-controller.ts` (dengan masking NIK)<br>- Pengujian: `server/test/lurah.test.ts` | - Route `/lurah` & `/lurah/*` di `client/src/app/(role)/[role]/[[...slug]]/page.tsx`<br>- `BerandaRoleView.tsx` (mode `LURAH`)<br>- `RencanaView.tsx` (`mode="LURAH"`)<br>- `SuratMasukView.tsx` (`mode="LURAH"`)<br>- `SuratKeluarView.tsx` (`mode="LURAH"`)<br>- `LaporanKasiView.tsx` (`mode="LURAH"`)<br>- `DataPotensiView.tsx` (tampilan baca data potensi seluruh bab) |
| **Yusuf** | **Kasi Pemerintahan (`KASI_PEM`) & Kasi Kesejahteraan Sosial (`KASI_KESOS`)** | **KASI_PEM:**<br>- `wilayah-controller.ts` & `wilayah-service.ts` (CRUD RW, RT, bulk RT, toggle status)<br>- `master-controller.ts` & `master-service.ts` (Master Referensi & `/api/master/readiness`)<br>- `kependudukan-controller.ts` & `kependudukan-service.ts` (KK, Penduduk SSOT dengan NIK penuh untuk `KASI_PEM` & masking untuk role lain, Penduduk Sementara, Mutasi LAMPID)<br>- `administrasi-controller.ts` & `administrasi-service.ts` (Layanan Adminduk/Capil/Pertanahan & Buku Kejadian Trantibum)<br>- `pengurus-controller.ts` & `pengurus-service.ts` (SK Kepengurusan, Pengurus RW/RT, Linmas)<br>- `potensi-controller.ts` & `potensi-service.ts` (input subbab `I.H`, `II.B` & agregasi otomatis `I.A`, `I.B`, `I.C`, `I.H.02`)<br>- `agregat-controller.ts` & `agregat-service.ts` (`GET /api/laporan/bulanan-penduduk`)<br>**KASI_KESOS:**<br>- `rencana-service.ts` (CRUD & pengajuan rencana bidang `KASI_KESOS`)<br>- `master-service.ts` (master agama, pendidikan, golongan darah, etnis, disabilitas)<br>- `potensi-service.ts` (input subbab `I.D`, `I.E`, `I.G`)<br>- `agregat-controller.ts` & `agregat-service.ts` (Analisis SDM 6 dimensi: umur, pendidikan, disabilitas, tenaga kerja, mata pencaharian, agama)<br>- `laporan-kasi-controller.ts` & `laporan-kasi-service.ts` (`create`, `kirim` laporan bidang `KASI_KESOS`)<br>- Pengujian: `server/test/kasipem.test.ts`, `server/test/kasikesos.test.ts` | **KASI_PEM (`/kasipem/*`):**<br>- `BerandaRoleView.tsx` (mode `KASI_PEM`)<br>- `RencanaView.tsx` (`mode="KASI"`), `LaporanBulananView.tsx` (termasuk cetak resmi `print-official.ts`)<br>- `DataPendudukView.tsx`, `PendudukFormModal.tsx`, `PendudukDetailModal.tsx`, `PendudukSementaraView.tsx`, `MutasiPendudukView.tsx`<br>- `LayananView.tsx` (Adminduk, Capil, Pertanahan), `BukuKejadianView.tsx`<br>- `PengurusView.tsx` (RW & RT), `LinmasView.tsx`<br>- `MasterRwView.tsx`, `MasterRtView.tsx`, `MasterReferensiView.tsx`, `ChecklistPersiapanData.tsx`<br>- `PotensiForm.tsx` (`I.H`, `II.B`), `RekapPotensiPemView.tsx`<br>**KASI_KESOS (`/kasikesos/*`):**<br>- `BerandaRoleView.tsx` (mode `KASI_KESOS`)<br>- `RencanaView.tsx` (`mode="KASI"`), `PotensiForm.tsx` (`I.D`, `I.E`, `I.G`)<br>- `MasterReferensiView.tsx` (5 slug Kesos)<br>- `AnalisisSdmView.tsx` (6 dimensi SDM + grafik Recharts + cetak A4)<br>- `LaporanKasiView.tsx` (`mode="KASI"`) |
| **Perlu Konfirmasi** | Fondasi Bersama (*Shared Infrastructure*) | `app.ts`, `auth-controller.ts`, `auth-service.ts`, `auth-middleware.ts`, `permission-middleware.ts`, `api-response.ts`, `db-error.ts`, `logger.ts`, dan skema database gabungan (`server/src/schema/*`) | `AppShell.tsx`, `http.ts`, `auth-api.ts`, `roles.ts`, `DataTable.tsx`, `FormModal.tsx`, `FilterBar.tsx`, `page.tsx` (login), `proxy.ts` |

---

## 7. Teknologi yang Digunakan

### Backend (`server/package.json`)
- **Runtime**: Bun (`bun:test`, `Bun.CryptoHasher`, `Bun.password`, `Bun.env`)
- **Bahasa**: TypeScript (`^5.8.3`, strict mode)
- **Web Framework**: ElysiaJS (`^1.4.30`) dengan `@elysiajs/cors` (`^1.3.3`) dan `@bogeychan/elysia-logger` (`^0.1.10`)
- **Database**: PostgreSQL (driver `postgres` `^3.4.9`)
- **ORM & Migrasi**: Drizzle ORM (`^0.45.2`) dan Drizzle Kit (`^0.31.10`)
- **Pengujian Database In-Memory**: PGlite (`@electric-sql/pglite` `^0.3.15`)

### Frontend (`client/package.json`)
- **Framework**: Next.js (`16.5.1`, App Router + Turbopack)
- **UI Library**: React (`19.3.1`) & TypeScript (`^5`)
- **Styling & Komponen**: Tailwind CSS v4 (`4.3.3`), Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`), `lucide-react`, `class-variance-authority`, `clsx`, `tailwind-merge`
- **Data Fetching & Caching**: TanStack Query (`@tanstack/react-query` `^5.90.5`)
- **Tabel & Visualisasi**: TanStack Table (`@tanstack/react-table` `^8.21.3`), Recharts (`^3.11.3`)
- **Notifikasi / Alert**: SweetAlert2 (`^11.26.3`)
- **State Management**: Zustand (`^5.1.0`)

---

## 8. Arsitektur Sistem

Sistem menggunakan arsitektur **Client-Server Monorepo** dengan komunikasi **RESTful API (HTTP + JSON)** melalui mekanisme *reverse proxy/rewrite* Next.js (`client/next.config.ts`).

```mermaid
flowchart LR
    Browser["Browser Pengguna (React 19 / Next.js Client)"]
    NextProxy["Next.js Server & Rewrite (/api/* -> API_ORIGIN)"]
    Middleware["ElysiaJS Middleware (CORS, Auth Cookie SHA-256, RBAC Permission)"]
    Controllers["Controllers (Validasi TypeBox + Routing /api/*)"]
    Services["Services (Business Logic, Transaksi, Audit Log, Notifikasi)"]
    Drizzle["Drizzle ORM + PostgreSQL (45 Tabel + Triggers)"]

    Browser -->|"HTTP + Cookie kelurahan_session"| NextProxy
    NextProxy -->|"Proxy ke localhost:3001"| Middleware
    Middleware --> Controllers
    Controllers --> Services
    Services --> Drizzle
```

### Mekanisme Kunci Arsitektur:
1. **Komunikasi Backend-Frontend**: Semua *request* dari frontend menggunakan `apiFetch` (`client/src/lib/api/http.ts`) ke prefix `/api/...` dengan `credentials: "include"`. Next.js meneruskan `/api/:path*` ke `API_ORIGIN` (`http://localhost:3001/api/:path*`) sehingga terhindar dari masalah *cross-origin cookie*.
2. **Autentikasi & Sesi**: Saat login berhasil (`POST /api/auth/login`), server menghasilkan token acak 32-byte, menyimpan *hash* SHA-256 di tabel `sessions`, dan mengirim token mentah dalam cookie `httpOnly` bernama `kelurahan_session` (`server/src/controllers/auth-controller.ts`, `server/src/services/auth-service.ts`). Masa berlaku sesi dikontrol oleh `SESSION_TTL_HOURS` (default 12 jam).
3. **Otorisasi (RBAC)**: Setiap *endpoint* diproteksi oleh `requirePermission(moduleKey, action)` (`server/src/middleware/permission-middleware.ts`) yang memeriksa matriks `ROLE_PERMISSIONS` (`server/src/application/permissions.ts`). Di sisi frontend, `client/src/proxy.ts` mengecek keberadaan cookie sesi pada rute `/(role)/*`, dan `RoleLayoutGuard` (`client/src/app/(role)/layout.tsx`) memastikan *prefix* URL sesuai dengan `role.prefix` milik pengguna aktif.
4. **Format Respons API Standar**: Seluruh respons dibungkus oleh hook global `onAfterHandle` dan `onError` di `server/src/app.ts` menjadi format `{ success: boolean, message: string, data: T, meta: Paging | null }`.

---

## 9. Struktur Folder Proyek

```text
system-kelurahan/
├── README.md
├── docs/
│   ├── PANDUAN-PROJECT-REAL.md
│   └── contoh-frontend/
├── client/
│   ├── next.config.ts               # Konfigurasi Turbopack & rewrite /api/* -> backend
│   ├── package.json
│   ├── public/logo-lebakgede.jpg    # Aset logo Kelurahan Lebakgede
│   └── src/
│       ├── proxy.ts                 # Guard cookie sesi pada rute role
│       ├── app/
│       │   ├── page.tsx             # Halaman Login
│       │   ├── layout.tsx           # Root layout & QueryProvider
│       │   └── (role)/
│       │       ├── layout.tsx       # RoleLayoutGuard + AppShell
│       │       └── [role]/[[...slug]]/page.tsx  # Router dinamis seluruh halaman role
│       ├── components/
│       │   ├── administrasi/        # LayananView, BukuKejadianView, ProyekView, PengurusView, LinmasView
│       │   ├── kependudukan/        # DataPendudukView, PendudukFormModal, PendudukDetailModal, PendudukSementaraView, MutasiPendudukView
│       │   ├── laporan/             # LaporanBulananView, AnalisisSdmView, AnalisisPrasaranaView
│       │   ├── layout/              # AppShell, MenuIcon
│       │   ├── master/              # MasterRwView, MasterRtView, MasterReferensiView, ChecklistPersiapanData
│       │   ├── potensi/             # PotensiForm, DataPotensiView, RekapPotensiPemView, PeriodePotensiView, KatalogIndikatorView
│       │   ├── shared/              # DataTable, FilterBar, FormModal, ConfirmDialog, PageHeader, StatusBadge, FeatureGate, SearchSelect
│       │   ├── ui/                  # Komponen primitif Radix/Tailwind (button, card, dialog, input, select, badge, dropdown-menu)
│       │   └── workflow/            # BerandaRoleView, RencanaView, SuratMasukView, SuratKeluarView, LaporanKasiView, AuditLogView
│       └── lib/
│           ├── api/                 # http.ts, query-client.tsx, dan modul API per domain
│           ├── config/              # instansi.ts, roles.ts, standardMasters.ts, indikator.seed.ts
│           ├── hooks/               # useUrlPagination.ts
│           ├── store/               # useAppStore.ts (Zustand)
│           ├── types/               # models.ts
│           ├── print-official.ts    # Utilitas cetak resmi A4 (Laporan Bulanan & SDM)
│           └── print-potensi.ts     # Utilitas cetak Data Potensi
└── server/
    ├── drizzle.config.ts
    ├── drizzle/
    │   ├── 0000_init.sql            # Migrasi DDL 45 tabel
    │   └── 0001_integrity.sql       # Unique index lower(), partial unique index, & 3 triggers
    ├── scripts/verify-db.mjs        # Skrip verifikasi integritas skema database (60 cek)
    ├── test/                        # 8 file test integrasi & unit (bun:test)
    └── src/
        ├── index.ts                 # Entrypoint server HTTP (port 3001)
        ├── app.ts                   # Konfigurasi ElysiaJS, CORS, global onError & onAfterHandle
        ├── application/             # database.ts, permissions.ts
        ├── controllers/             # 14 file controller REST API
        ├── error/                   # response-error.ts, db-error.ts
        ├── middleware/              # auth-middleware.ts, permission-middleware.ts
        ├── models/                  # Skema validasi TypeBox & tipe DTO (15 file)
        ├── schema/                  # Definisi 45 tabel Drizzle ORM & relasi (8 file)
        ├── seeder/                  # index.ts, demo-lurah.ts, katalog.json, standar-master.ts
        ├── services/                # 14 file service business logic
        └── utils/                   # api-response.ts, logger.ts
```

---

## 10. Analisis Kebutuhan Sistem

### A. Kebutuhan Fungsional (Berdasarkan Implementasi Aktual)
1. **Autentikasi & Otorisasi**: Sistem harus menyediakan login berbasis *username* (case-insensitive) dan *password*, manajemen sesi cookie `httpOnly`, serta pembatasan akses fitur sesuai matriks 5 *role*.
2. **Dashboard / Beranda Per Role**: Sistem harus menampilkan KPI spesifik *role* dan maksimal 5 notifikasi terbaru (`GET /api/beranda`).
3. **Manajemen Perencanaan (Program Kerja & Rencana Giat)**: Kasi dan Sekel dapat membuat/mengubah/mengajukan rencana; Sekel memverifikasi/mengembalikan; Lurah menyetujui/meminta revisi/menolak dengan pencatatan riwayat status.
4. **Manajemen Surat Masuk & Disposisi**: Sekel mencatat surat masuk (penomoran agenda otomatis `SM-XXXX`); Lurah mendisposisikan surat ke satu atau lebih seksi tujuan disertai instruksi dan batas waktu.
5. **Manajemen Surat Keluar**: Sekel membuat surat keluar (penomoran `SK-XXXX`); Lurah menyetujui atau menolak; Sekel menandai surat yang telah disetujui sebagai `TERKIRIM`.
6. **Manajemen Laporan Seksi**: Kasi membuat draf laporan dan mengirimkannya ke Lurah; Lurah dapat menerima atau mengembalikan laporan dengan catatan wajib.
7. **Kependudukan SSOT (Kasi Pemerintahan)**: Pengelolaan Kartu Keluarga (`keluarga`), Data Penduduk (`penduduk`) dengan 16-digit NIK & aturan 1 Kepala Keluarga per KK, Penduduk Sementara, dan Mutasi Penduduk LAMPID (`LAHIR`, `MATI`, `PINDAH`, `DATANG`) yang otomatis menyinkronkan status penduduk.
8. **Layanan Masyarakat & Trantibum (Kasi Pemerintahan)**: Pencatatan layanan `ADMINDUK`, `CAPIL`, dan `PERTANAHAN` (termasuk validasi luas tanah khusus Pertanahan) serta Buku Kejadian keamanan/ketertiban.
9. **Kepengurusan RW/RT & Linmas (Kasi Pemerintahan)**: Pengelolaan SK Kepengurusan, Pengurus RW/RT dengan validasi kesesuaian RT-RW dan SK-RW, serta data anggota Linmas.
10. **Master Wilayah & Referensi**: Pengelolaan RW/RT (termasuk *bulk create* RT) dan 14 tabel referensi beserta pengecekan kesiapan data (*master readiness*) dan proteksi hapus apabila data masih direferensikan.
11. **Data Potensi & Katalog Indikator**: Pengelolaan periode semester (`TERBUKA`/`DIKUNCI`), input nilai indikator per RT sesuai kepemilikan subbab (`owner_role_kode`), serta pemantauan rekap oleh Lurah dan seluruh seksi.
12. **Analisis SDM & Laporan Bulanan Penduduk**: Agregasi otomatis data penduduk aktif ke dalam 6 dimensi SDM (umur, pendidikan, disabilitas, tenaga kerja, mata pencaharian, agama) dan rekapitulasi Laporan Bulanan Penduduk lengkap dengan fitur cetak resmi A4.
13. **Audit Log**: Pencatatan otomatis aktivitas penting (`TAMBAH`, `UBAH`, `HAPUS`, `NONAKTIF`, `EKSPOR`, `LOGIN`, `LOGOUT`, `RESET`) secara *append-only*.

### B. Kebutuhan Nonfungsional (Terbukti dari Kode)
1. **Keamanan & Privasi Data**:
   - Kata sandi di-hash menggunakan `Bun.password.hash` (bcrypt/argon2 bawaan Bun); token sesi di-hash dengan SHA-256 sebelum disimpan di DB (`server/src/services/auth-service.ts`).
   - Cookie sesi menggunakan atribut `httpOnly: true` dan `sameSite: "lax"` (`server/src/controllers/auth-controller.ts`).
   - Masking NIK otomatis pada API untuk *role* selain `KASI_PEM` (`maskNikIfNeeded` & `maskNikForRole`).
   - Sanitasi pesan error agar kode internal database PostgreSQL tidak bocor ke klien (`server/src/error/db-error.ts`, `server/src/utils/api-response.ts`).
2. **Integritas Data**:
   - Seluruh perubahan status penting dibungkus dalam *database transaction* (`db.transaction`).
   - Penegakan aturan bisnis pada level *database* melalui *check constraints*, *composite foreign keys*, *partial unique indexes*, dan 3 *PostgreSQL triggers* (`server/drizzle/0001_integrity.sql`).
   - Jejak audit `audit_log` dilindungi trigger `audit_log_tanpa_ubah_hapus` agar tidak dapat diubah maupun dihapus.
3. **Ketersediaan & Pemeliharaan**:
   - Validasi tipe statis *end-to-end* menggunakan TypeScript pada *server* dan *client*.
   - Pengujian otomatis menggunakan `bun:test` (39 kasus uji) dan `verify-db.mjs` (60 pemeriksaan integritas skema).

---

## 11. Analisis dan Perancangan Sistem

### A. Use Case Diagram (Fokus Modul Lurah, Kasi Pemerintahan, dan Kasi Kesos)

```mermaid
flowchart LR
    Lurah(["Aktor: Lurah (Dani)"])
    KasiPem(["Aktor: Kasi Pemerintahan (Yusuf)"])
    KasiKesos(["Aktor: Kasi Kesos (Yusuf)"])

    subgraph Sistem ["Sistem Informasi Satu Data Kelurahan"]
        UC_Auth["Login & Logout Sesi"]
        UC_Beranda["Lihat Dashboard KPI & Notifikasi"]
        UC_Rencana_A["Putuskan Rencana (Setujui/Revisi/Tolak)"]
        UC_Disp["Disposisi Surat Masuk ke Seksi"]
        UC_SK_A["Putuskan Surat Keluar (Setujui/Tolak)"]
        UC_Lap_A["Terima / Kembalikan Laporan Kasi"]
        UC_Pot_R["Pantau Data Potensi & Laporan Bulanan"]

        UC_Master["Kelola Master Wilayah (RW/RT) & Referensi"]
        UC_Penduduk["Kelola Kependudukan SSOT, Sementara & LAMPID"]
        UC_Layanan["Kelola Layanan (Adminduk, Capil, Pertanahan)"]
        UC_Trantibum["Kelola Trantibum / Buku Kejadian"]
        UC_Pengurus["Kelola SK, Pengurus RW/RT & Linmas"]
        UC_Pot_Pem["Isi Data Potensi PEM (I.H, II.B) & Cetak Lapbul"]

        UC_Rencana_C["Susun & Ajukan Rencana Bidang Kesos"]
        UC_Master_Kesos["Kelola Master Referensi Sosial"]
        UC_Pot_Kesos["Isi Data Potensi Kesos (I.D, I.E, I.G)"]
        UC_SDM["Analisis SDM 6 Dimensi & Cetak"]
        UC_Lap_C["Buat & Kirim Laporan Seksi ke Lurah"]
    end

    Lurah --> UC_Auth
    Lurah --> UC_Beranda
    Lurah --> UC_Rencana_A
    Lurah --> UC_Disp
    Lurah --> UC_SK_A
    Lurah --> UC_Lap_A
    Lurah --> UC_Pot_R

    KasiPem --> UC_Auth
    KasiPem --> UC_Beranda
    KasiPem --> UC_Master
    KasiPem --> UC_Penduduk
    KasiPem --> UC_Layanan
    KasiPem --> UC_Trantibum
    KasiPem --> UC_Pengurus
    KasiPem --> UC_Pot_Pem

    KasiKesos --> UC_Auth
    KasiKesos --> UC_Beranda
    KasiKesos --> UC_Rencana_C
    KasiKesos --> UC_Master_Kesos
    KasiKesos --> UC_Pot_Kesos
    KasiKesos --> UC_SDM
    KasiKesos --> UC_Lap_C
```

### B. Activity Diagram: Alur Persetujuan Rencana Program Kerja & Rencana Giat

```mermaid
flowchart TD
    Start([Mulai]) --> KasiBuat["Kasi (Kesos/Pem/Ekbang) buat Rencana (DRAF)"]
    KasiBuat --> KasiAjukan["Kasi klik Ajukan -> Status: DIAJUKAN"]
    KasiAjukan --> NotifSekel["Sistem kirim notifikasi ke SEKEL"]
    NotifSekel --> SekelCek{"Sekel Verifikasi?"}
    SekelCek -->|Kembalikan + Catatan| StatusRevisi1["Status: REVISI -> Notif ke Kasi"]
    StatusRevisi1 --> KasiBuat
    SekelCek -->|Verifikasi| StatusVerif["Status: DIVERIFIKASI -> Notif ke LURAH"]
    StatusVerif --> LurahCek{"Keputusan Lurah?"}
    LurahCek -->|Minta Revisi + Catatan| StatusRevisi2["Status: REVISI -> Notif ke Kasi"]
    StatusRevisi2 --> KasiBuat
    LurahCek -->|Tolak + Catatan| StatusTolak["Status: DITOLAK -> Notif ke Kasi"]
    LurahCek -->|Setujui| StatusSetuju["Status: DISETUJUI -> Notif ke Kasi"]
    StatusTolak --> End([Selesai])
    StatusSetuju --> End
```

### C. Sequence Diagram: Disposisi Surat Masuk oleh Lurah

```mermaid
sequenceDiagram
    actor Lurah
    participant UI as SuratMasukView (LURAH)
    participant API as POST /api/surat-masuk/:id/disposisi
    participant Auth as requirePermission("surat_masuk","A")
    participant Svc as SuratMasukService.createDisposisi
    participant DB as PostgreSQL

    Lurah->>UI: Pilih seksi tujuan, isi instruksi & batas waktu
    UI->>API: Kirim JSON { kepada_seksi, instruksi, batas_waktu }
    API->>Auth: Validasi cookie sesi & hak akses A
    Auth-->>API: Context user LURAH valid
    API->>Svc: createDisposisi(id, body, user)
    Svc->>DB: BEGIN TRANSACTION
    Svc->>DB: Cek surat_masuk (status harus MENUNGGU_DISPOSISI)
    loop Untuk setiap seksi tujuan
        Svc->>DB: INSERT INTO disposisi (status='MENUNGGU')
        Svc->>DB: INSERT INTO notifikasi (role_kode=seksi)
    end
    Svc->>DB: UPDATE surat_masuk SET status_disposisi='DIDISPOSISIKAN'
    Svc->>DB: INSERT INTO audit_log (aksi='UBAH')
    Svc->>DB: COMMIT
    Svc-->>API: SuratMasukResponse + daftar disposisi
    API-->>UI: 200 OK { success: true, data }
    UI-->>Lurah: Tampilkan notifikasi sukses & perbarui tabel
```

### D. Perancangan Antarmuka (Pola Aktual)
Antarmuka dibangun secara seragam melalui komponen `AppShell.tsx` yang terdiri dari:
- **Sidebar Kiri**: Identitas instansi (`Satu Data Lebakgede`), badge *role* aktif, serta menu navigasi bertingkat (`Beranda`, grup modul, dan subgrup) yang didefinisikan di `client/src/lib/config/roles.ts`.
- **Topbar**: Judul instansi, subjudul wilayah (`Kecamatan Coblong, Kota Bandung`), serta menu profil pengguna dan tombol keluar (*logout*).
- **Area Konten Utama**: Menggunakan komponen bersama `PageHeader`, `FilterBar` (pencarian, filter status, filter RW/RT), `DataTable` (berbasis TanStack Table dengan paginasi), `FormModal` / modal khusus (`PendudukFormModal`), serta tampilan cetak A4 (`window.print()` dengan CSS `@media print` di `print-official.ts`).

---

## 12. Desain Database

Sistem menggunakan **PostgreSQL** dengan **Drizzle ORM** dan terdiri dari **45 tabel** yang terbagi ke dalam 7 file skema di `server/src/schema/`.

### Ringkasan 45 Tabel dan Pemetaan Modul

| Kelompok Skema | Daftar Tabel (Jumlah) | Penggunaan Utama oleh Modul |
| :--- | :--- | :--- |
| `akses.ts` | `roles`, `users`, `sessions`, `kelurahan_profil` (4) | Autentikasi & RBAC seluruh modul (Shared) |
| `wilayah.ts` | `rw`, `rt` (2) | Dikelola `KASI_PEM`; dibaca `LURAH`, `KASI_KESOS`, `SEKEL`, `KASI_EKBANG` |
| `master.ts` | `ref_agama`, `ref_mata_pencaharian`, `ref_pekerjaan`, `ref_pendidikan`, `ref_hubungan_keluarga`, `ref_status_kawin`, `ref_gol_darah`, `ref_etnis`, `ref_disabilitas`, `ref_jenis_layanan`, `ref_jenis_kejadian`, `ref_jabatan_pengurus`, `ref_seksi_kepengurusan`, `ref_jenis_usaha_ekonomi` (14) | Referensi SSOT: 6 tabel dikelola `KASI_PEM`, 5 tabel oleh `KASI_KESOS`, 3 tabel oleh `KASI_EKBANG` |
| `kependudukan.ts` | `keluarga`, `penduduk`, `penduduk_sementara`, `mutasi_penduduk` (4) | Dikelola penuh (`CRUD`) oleh `KASI_PEM`; dibaca untuk Analisis SDM oleh `KASI_KESOS` & ringkasan `LURAH` (NIK *masked*) |
| `administrasi.ts` | `layanan`, `buku_kejadian`, `proyek`, `sk_kepengurusan`, `pengurus`, `linmas` (6) | `layanan`, `buku_kejadian`, `sk_kepengurusan`, `pengurus`, `linmas` dikelola `KASI_PEM`; `proyek` dikelola `KASI_EKBANG` |
| `potensi.ts` | `potensi_periode`, `potensi_bab`, `potensi_subbab`, `indikator`, `indikator_komponen`, `indikator_opsi`, `potensi_nilai` (7) | Periode & Katalog oleh `SEKEL`; Nilai diisi per subbab oleh `KASI_PEM` (`I.H`, `II.B`), `KASI_KESOS` (`I.D`, `I.E`, `I.G`), `KASI_EKBANG` (`I.F`, `II.A`, `II.C`, `IV.A–L`); dibaca `LURAH` |
| `workflow.ts` | `rencana`, `rencana_riwayat`, `surat_masuk`, `disposisi`, `surat_keluar`, `laporan`, `notifikasi`, `audit_log` (8) | Alur keputusan oleh `LURAH`; pengajuan rencana & laporan oleh `KASI_KESOS` / `KASI_PEM` / `KASI_EKBANG`; verifikasi & persuratan oleh `SEKEL` |

### Struktur Tabel Utama (Hasil Audit Schema Drizzle)

#### 1. Tabel Akses (`server/src/schema/akses.ts`)
- **`roles`**: `kode` (varchar(32), PK), `prefix` (varchar(32), unique), `nama_ui` (varchar(100)), `label_sidebar` (varchar(100)), `inisial` (varchar(8)), `deskripsi` (text), `dibuat_pada`, `diubah_pada`.
- **`users`**: `id` (uuid, PK), `username` (varchar(64), unique lower index), `password_hash` (text), `nama_lengkap` (varchar(150)), `role_kode` (FK -> `roles.kode`), `aktif` (boolean), `dibuat_pada`, `diubah_pada`.
- **`sessions`**: `id` (uuid, PK), `user_id` (FK -> `users.id` cascade), `token_hash` (varchar(64), unique), `user_agent` (text), `ip_address` (varchar(64)), `expires_at` (timestamp), `dibuat_pada`.
- **`kelurahan_profil`**: `id` (integer, PK, check `id = 1`), `nama_aplikasi`, `nama_kelurahan`, `kecamatan`, `kota`, `subjudul_topbar`, `kode_wilayah_singkat`, `alamat`, `telepon`, `email`.

#### 2. Tabel Wilayah (`server/src/schema/wilayah.ts`)
- **`rw`**: `id` (uuid, PK), `no` (varchar(10), unique), `nama` (varchar(100)), `keterangan` (text), `aktif` (boolean), `urutan` (integer).
- **`rt`**: `id` (uuid, PK), `rw_id` (FK -> `rw.id`), `no` (varchar(10)), `nama` (varchar(100)), `aktif` (boolean), `urutan` (integer). *Unique*: `(rw_id, no)` dan `(id, rw_id)`.

#### 3. Tabel Kependudukan (`server/src/schema/kependudukan.ts`)

| Tabel | Kolom Kunci & Tipe Data Utama | Relasi & Constraint |
| :--- | :--- | :--- |
| `keluarga` | `id` (uuid, PK), `no_kk` (varchar(16), unique), `rt_id` (uuid, FK), `alamat` (text), `tgl_kk` (date) | FK -> `rt.id`; Check `no_kk ~ '^[0-9]{16}$'` |
| `penduduk` | `id` (uuid, PK), `nik` (varchar(16), unique), `keluarga_id` (uuid, FK), `no_urut` (int), `nama` (varchar(150)), `hubungan_id` (uuid, FK), `is_kepala` (boolean), `jenis_kelamin` ('L'\|'P'), `tempat_lahir`, `tgl_lahir`, `status_kawin_id`, `tgl_kawin`, `agama_id`, `etnis_id`, `pendidikan_id`, `status_sekolah` ('TIDAK_BELUM'\|'SEDANG'\|'TAMAT'), `pekerjaan_id`, `gol_darah_id`, `nama_ayah`, `nama_ibu`, `disabilitas_id`, `kewarganegaraan` ('WNI'\|'WNI_KET'\|'WNA'), `tgl_mulai_tinggal`, `tgl_pindah`, `status_penduduk` ('AKTIF'\|'PINDAH'\|'MENINGGAL'), `tgl_update` | FK -> `keluarga.id`, `rt`/master refs; Partial unique `(keluarga_id) WHERE is_kepala = true`; Trigger `penduduk_kepala_konsisten` |
| `penduduk_sementara` | `id` (uuid, PK), `nik` (varchar(16), nullable), `nama`, `jenis_kelamin`, `tempat_lahir`, `tgl_lahir`, `status_kawin_id`, `agama_id`, `pendidikan_id`, `pekerjaan_id`, `kedudukan`, `asal_daerah`, `kategori_asal` ('DALAM_KOTA'\|'LUAR_KOTA_JABAR'\|'LUAR_JABAR'), `rt_id` (FK), `alamat_tujuan`, `mulai_tinggal`, `selesai_tinggal`, `maksud_tujuan`, `dokumentasi_url`, `kontak` | FK -> `rt.id` & master refs; Check `mulai_tinggal >= tgl_lahir` |
| `mutasi_penduduk` | `id` (uuid, PK), `penduduk_id` (uuid, FK), `jenis` ('LAHIR'\|'MATI'\|'PINDAH'\|'DATANG'), `tgl_perubahan` (date), `rt_id` (uuid, FK), `alamat` (text), `keterangan` (text), `dibuat_oleh` (uuid, FK) | FK -> `penduduk.id`, `rt.id`, `users.id` |

#### 4. Tabel Administrasi & Kepengurusan (`server/src/schema/administrasi.ts`)

| Tabel | Kolom Kunci & Tipe Data Utama | Relasi & Constraint |
| :--- | :--- | :--- |
| `layanan` | `id` (uuid, PK), `kategori` ('ADMINDUK'\|'CAPIL'\|'PERTANAHAN'), `jenis_layanan_id` (FK), `no_registrasi`, `pemohon_penduduk_id` (FK), `nik_pemohon`, `nama_pemohon`, `nama_pelapor`, `terkait_penduduk_id` (FK), `nik_terkait`, `rt_id` (FK), `luas_tanah_m2` (numeric(12,2)), `perihal`, `status` ('PROSES'\|'SELESAI'\|'DITOLAK'), `tgl_masuk`, `tgl_selesai`, `dibuat_oleh` | Composite FK `(jenis_layanan_id, kategori)` -> `ref_jenis_layanan`; Unique `(kategori, no_registrasi)`; Check `luas_tanah_m2` hanya untuk `PERTANAHAN` |
| `buku_kejadian` | `id` (uuid, PK), `tanggal`, `jam`, `lokasi`, `rt_id` (FK), `jenis_kejadian_id` (FK), `asal_kejadian`, `korban_jiwa`, `kerugian_kekayaan`, `upaya_penanggulangan`, `dokumentasi_url`, `dibuat_oleh` | FK -> `rt.id`, `ref_jenis_kejadian.id`, `users.id` |
| `sk_kepengurusan` | `id` (uuid, PK), `rw_id` (FK), `rt_id`, `penerbit`, `nomor`, `tanggal`, `masa_bakti_mulai`, `masa_bakti_akhir`, `file_url` | Composite FK `(rt_id, rw_id)` -> `rt`; Unique `(penerbit, nomor)` |
| `pengurus` | `id` (uuid, PK), `rw_id` (FK), `rt_id`, `nama`, `jabatan_id` (FK), `seksi_id` (FK), `jenis_kelamin`, `kontak`, `alamat`, `sk_id`, `aktif` | Composite FK `(rt_id, rw_id)` -> `rt`; Composite FK `(sk_id, rw_id)` -> `sk_kepengurusan` |
| `linmas` | `id` (uuid, PK), `rw_id` (FK), `rt_id`, `penduduk_id` (FK), `nik`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tgl_lahir`, `status_kawin_id`, `agama_id`, `pendidikan_id`, `pekerjaan_id`, `alamat`, `jabatan`, `masa_bakti_akhir`, `foto_url`, `kontak`, `aktif` | Composite FK `(rt_id, rw_id)` -> `rt` |
| `proyek` | `id` (uuid, PK), `tahun`, `rt_id` (FK), `jenis_proyek`, `ukuran`, `sifat_proyek` ('BARU'\|'REHAB'\|'PERLUASAN'), `apbd_prov`, `apbd_kota`, `swadaya`, `keterangan`, `dibuat_oleh` | FK -> `rt.id`, `users.id` (Modul `KASI_EKBANG`) |

#### 5. Tabel Workflow & Persetujuan (`server/src/schema/workflow.ts`)

| Tabel | Kolom Kunci & Tipe Data Utama | Relasi & Constraint |
| :--- | :--- | :--- |
| `rencana` | `id` (uuid, PK), `jenis` ('PROGRAM_KERJA'\|'RENCANA_GIAT'), `parent_id` (self-FK), `tahun`, `bidang_role_kode` (FK), `nama`, `penanggung_jawab`, `anggaran` (numeric(16,2)), `lokasi_rw_id`, `lokasi_rt_id`, `lokasi_teks`, `tgl_mulai`, `tgl_selesai`, `status` ('DRAF'\|'DIAJUKAN'\|'DIVERIFIKASI'\|'REVISI'\|'DISETUJUI'\|'DITOLAK'), `dibuat_oleh` | Self-FK `parent_id`; Composite FK `(lokasi_rt_id, lokasi_rw_id)` -> `rt`; Check `parent_rule` |
| `rencana_riwayat` | `id` (uuid, PK), `rencana_id` (FK cascade), `dari_status`, `ke_status`, `oleh_user_id` (FK), `catatan`, `waktu` | FK -> `rencana.id`, `users.id` |
| `surat_masuk` | `id` (uuid, PK), `tahun`, `nomor_urut`, `no_agenda` (unique `SM-XXXX`), `nomor_surat`, `tgl_surat`, `tgl_diterima`, `asal_instansi`, `perihal`, `sifat` ('BIASA'\|'PENTING'\|'SEGERA'\|'RAHASIA'), `file_url`, `status_disposisi` ('DITERIMA'\|'MENUNGGU_DISPOSISI'\|'DIDISPOSISIKAN'\|'SELESAI'), `dibuat_oleh` | Unique `(tahun, nomor_urut)`; Check `tgl_diterima >= tgl_surat` |
| `disposisi` | `id` (uuid, PK), `surat_id` (FK cascade), `dari_user_id` (FK), `kepada_role_kode` (FK), `instruksi`, `batas_waktu`, `status` ('MENUNGGU'\|'SELESAI'), `catatan_tindak_lanjut` | Unique `(surat_id, kepada_role_kode)` |
| `surat_keluar` | `id` (uuid, PK), `tahun`, `nomor_urut`, `no_agenda` (unique `SK-XXXX`), `nomor_surat`, `tanggal`, `tujuan_instansi`, `perihal`, `sifat`, `pembuat_role_kode` (FK), `dibuat_oleh` (FK), `file_url`, `status` ('DRAF'\|'MENUNGGU_PERSETUJUAN'\|'DISETUJUI'\|'TERKIRIM'\|'DITOLAK') | Unique `(tahun, nomor_urut)` |
| `laporan` | `id` (uuid, PK), `role_kode` (FK), `jenis`, `periode`, `ringkasan`, `file_url`, `status` ('DRAF'\|'DIKIRIM'\|'DITERIMA'\|'DIKEMBALIKAN'), `catatan_lurah`, `dibuat_oleh` | Unique `(role_kode, jenis, periode)` |
| `notifikasi` | `id` (uuid, PK), `role_kode` (FK), `judul`, `pesan`, `dibaca` (boolean), `tautan`, `dibuat_pada` | FK -> `roles.kode` |
| `audit_log` | `id` (uuid, PK), `waktu`, `user_id` (FK), `pengguna`, `role_kode` (FK), `aksi`, `entitas`, `entitas_id`, `keterangan` | Trigger `audit_log_tanpa_ubah_hapus` (append-only) |

#### 6. Tabel Data Potensi (`server/src/schema/potensi.ts`)
Terdiri dari `potensi_periode`, `potensi_bab`, `potensi_subbab` (memiliki `owner_role_kode`), `indikator` (`NUMBER`\|`ENUM`\|`TEXT`, sumber `INPUT`\|`TURUNAN`), `indikator_komponen`, `indikator_opsi`, dan `potensi_nilai` (dilindungi trigger `potensi_nilai_periode_terkunci`).

---

## 13. Implementasi Backend

Backend dibangun menggunakan pola **Controller -> Service -> Schema (Drizzle ORM)** di `server/src/`:
1. **Routing & Validasi**: Setiap modul memiliki controller ElysiaJS (`server/src/controllers/*-controller.ts`) yang memvalidasi parameter, query, dan body menggunakan `t` (TypeBox) dari `server/src/models/*-model.ts`.
2. **Middleware**:
   - `authMiddleware` (`server/src/middleware/auth-middleware.ts`): Mengekstrak cookie `kelurahan_session`, memverifikasi token hash di tabel `sessions`, memeriksa masa berlaku dan status `aktif` user.
   - `requirePermission(moduleKey, action)` (`server/src/middleware/permission-middleware.ts`): Memeriksa izin aksi (`C`, `R`, `R*`, `U`, `D`, `V`, `A`) pada `ROLE_PERMISSIONS`.
3. **Global Error Handling & Response Formatting** (`server/src/app.ts`):
   - Menangani `ResponseError`, error validasi Elysia (`VALIDATION`), `PARSE`, `NOT_FOUND`, dan menerjemahkan error PostgreSQL melalui `translateDbError` (`server/src/error/db-error.ts`) menjadi HTTP status yang tepat (`400`, `401`, `403`, `404`, `409`, `422`).
   - Membungkus semua respons sukses ke format `{ success: true, message, data, meta }` dengan pesan bahasa Indonesia otomatis dari `buildDefaultSuccessMessage`.

---

## 14. Implementasi Frontend

Frontend dibangun menggunakan **Next.js 16.5 App Router** (`client/src/`):
1. **Dynamic Role Routing**: Rute `client/src/app/(role)/[role]/[[...slug]]/page.tsx` memetakan URL prefix (`/lurah/*`, `/sekel/*`, `/kasipem/*`, `/kasiekbang/*`, `/kasikesos/*`) ke komponen view spesifik.
2. **Layout & Navigasi**: `AppShell.tsx` merender sidebar dan topbar sesuai konfigurasi `ROLE_MENUS` di `client/src/lib/config/roles.ts`.
3. **Integrasi API & Caching**: `client/src/lib/api/http.ts` menyediakan `apiFetch<T>()` yang mengembalikan `ApiResult<T>` bertipe aman (`ok: true` / `ok: false`), dikombinasikan dengan TanStack Query hooks (`useAuthMe`, `useBeranda`, `useRencana`, dll.).
4. **Komponen Bersama & Cetak**:
   - `DataTable.tsx` (TanStack Table), `FilterBar.tsx`, `FormModal.tsx`, `ConfirmDialog.tsx`, `StatusBadge.tsx`.
   - `print-official.ts` & `print-potensi.ts` untuk mencetak Laporan Bulanan Penduduk (format resmi A4), Analisis SDM, dan Rekap Data Potensi.
5. **State Management**: Zustand (`useAppStore.ts`) dipertahankan sebagai store lokal, sementara data operasional utama diambil secara langsung dari Backend API via TanStack Query.

---

## 15. Penjelasan Modul Lurah (Kontribusi Dani)

Modul Lurah berfokus pada fungsi **pengawasan, persetujuan berjenjang, dan disposisi** dengan prinsip *read-only* terhadap data master/kependudukan namun memiliki hak keputusan (`A` / Approve) pada alur kerja.

| Nama Fitur | Tujuan & Permasalahan | Alur Kerja (Input -> Proses -> Output) | Endpoint API | Halaman Frontend |
| :--- | :--- | :--- | :--- | :--- |
| **Beranda Lurah** | Memantau antrean persetujuan dan kondisi penduduk secara cepat. | Request -> Hitung rencana `DIVERIFIKASI`, surat masuk `MENUNGGU_DISPOSISI`, surat keluar `MENUNGGU_PERSETUJUAN`, penduduk aktif, + 5 notif terbaru -> KPI Cards & Notifikasi. | `GET /api/beranda` | `/lurah` (`BerandaRoleView.tsx`) |
| **Persetujuan Program Kerja & Rencana Giat** | Memutuskan rencana yang telah diverifikasi Sekel. | Pilih rencana `DIVERIFIKASI` + catatan (wajib jika revisi/tolak) -> Validasi status, update `rencana`, catat `rencana_riwayat`, kirim `notifikasi` ke bidang, catat `audit_log` -> Status `DISETUJUI` / `REVISI` / `DITOLAK`. | `GET /api/rencana`, `GET /api/rencana/:id/riwayat`, `POST /api/rencana/:id/setujui`, `/revisi`, `/tolak` | `/lurah/persetujuan-rencana` (`RencanaView.tsx`) |
| **Disposisi Surat Masuk** | Mendistribusikan surat masuk ke satu atau lebih seksi pelaksana. | Pilih surat `MENUNGGU_DISPOSISI`, pilih multi-seksi, isi instruksi & batas waktu -> Insert `disposisi` per seksi, kirim `notifikasi` ke seksi tujuan, ubah status surat menjadi `DIDISPOSISIKAN`, catat `audit_log` -> Daftar disposisi aktif. | `GET /api/surat-masuk`, `POST /api/surat-masuk/:id/disposisi` | `/lurah/disposisi-surat` (`SuratMasukView.tsx`) |
| **Persetujuan Surat Keluar** | Mengesahkan atau menolak draf surat keluar dari Sekel. | Pilih surat `MENUNGGU_PERSETUJUAN` -> Validasi status, ubah ke `DISETUJUI` atau `DITOLAK`, kirim `notifikasi` ke `SEKEL`, catat `audit_log` -> Status surat keluar diperbarui. | `GET /api/surat-keluar`, `POST /api/surat-keluar/:id/setujui`, `/tolak` | `/lurah/persetujuan-surat-keluar` (`SuratKeluarView.tsx`) |
| **Peninjauan Laporan Kasi** | Menerima atau mengembalikan laporan berkala dari Kasi. | Pilih laporan `DIKIRIM` + `catatan_lurah` (wajib saat dikembalikan) -> Update status menjadi `DITERIMA` atau `DIKEMBALIKAN`, kirim `notifikasi` ke seksi pengirim, catat `audit_log` -> Status laporan diperbarui. | `GET /api/laporan-kasi`, `POST /api/laporan-kasi/:id/terima`, `/kembalikan` | `/lurah/laporan-kasi` (`LaporanKasiView.tsx`) |
| **Pemantauan Data Potensi** | Memantau capaian data potensi seluruh Bab/Subbab (Read-Only). | Pilih periode & filter RW/RT -> Ambil bundel nilai potensi (termasuk indikator turunan) -> Tabel rekap potensi & ekspor cetak. | `GET /api/potensi/periode`, `GET /api/potensi/nilai` | `/lurah/data-potensi` (`DataPotensiView.tsx`) |

---

## 16. Penjelasan Modul Kasi Pemerintahan dan Kasi Kesejahteraan Sosial (Kontribusi Yusuf)

### A. Modul Kasi Pemerintahan (`KASI_PEM`)
Kasi Pemerintahan bertindak sebagai **pengelola utama data kependudukan (SSOT), wilayah, layanan masyarakat, keamanan/trantibum, dan kepengurusan RW/RT**.

| Nama Fitur | Tujuan & Alur Kerja (Input -> Proses -> Output) | Endpoint API | Halaman Frontend |
| :--- | :--- | :--- | :--- |
| **Beranda Kasi Pem** | Menampilkan KPI penduduk aktif (L/P), jumlah KK, total mutasi LAMPID, penduduk sementara, dan 5 notifikasi. | `GET /api/beranda` | `/kasipem` (`BerandaRoleView.tsx`) |
| **Perencanaan Bidang Pem** | Membuat, mengubah, menghapus (selama `DRAF`/`REVISI`), dan mengajukan Program Kerja & Rencana Giat bidang `KASI_PEM`. | `GET/POST /api/rencana`, `PUT/DELETE /api/rencana/:id`, `POST /api/rencana/:id/ajukan` | `/kasipem/rencana-program-kerja`, `/kasipem/rencana-giat` (`RencanaView.tsx`) |
| **Data Penduduk & KK (SSOT)** | CRUD KK & Penduduk (16-digit NIK, relasi master, aturan 1 Kepala Keluarga/KK). NIK tampil penuh khusus `KASI_PEM`. | `GET /api/keluarga`, `GET/POST /api/penduduk`, `PUT/DELETE /api/penduduk/:id` | `/kasipem/data-penduduk` (`DataPendudukView.tsx`, `PendudukFormModal.tsx`, `PendudukDetailModal.tsx`) |
| **Penduduk Sementara** | Pencatatan warga non-permanen antar-wilayah (`DALAM_KOTA`, `LUAR_KOTA_JABAR`, `LUAR_JABAR`) per RT. | `GET/POST /api/penduduk-sementara`, `PUT/DELETE /api/penduduk-sementara/:id` | `/kasipem/penduduk-sementara` (`PendudukSementaraView.tsx`) |
| **Mutasi Penduduk (LAMPID)** | Pencatatan mutasi `LAHIR`, `MATI`, `PINDAH`, `DATANG` yang terintegrasi dengan status `penduduk`. | `GET/POST /api/mutasi-penduduk`, `DELETE /api/mutasi-penduduk/:id` | `/kasipem/mutasi-penduduk` (`MutasiPendudukView.tsx`) |
| **Laporan Bulanan Penduduk** | Agregasi otomatis jumlah penduduk awal/akhir bulan, mutasi LAMPID, rekap RW/RT, dan cetak resmi A4. | `GET /api/laporan/bulanan-penduduk` | `/kasipem/laporan-bulanan-penduduk` (`LaporanBulananView.tsx`) |
| **Layanan Masyarakat** | Pencatatan permohonan `ADMINDUK`, `CAPIL`, dan `PERTANAHAN` (validasi luas tanah khusus Pertanahan). | `GET/POST /api/layanan`, `PUT/DELETE /api/layanan/:id` | `/kasipem/administrasi-kependudukan`, `/pencatatan-sipil`, `/administrasi-pertanahan` (`LayananView.tsx`) |
| **Trantibum / Buku Kejadian** | Pencatatan kejadian ketertiban/bencana (tanggal, jam, lokasi RT, jenis, korban, kerugian, upaya). | `GET/POST /api/buku-kejadian`, `PUT/DELETE /api/buku-kejadian/:id` | `/kasipem/trantibum` (`BukuKejadianView.tsx`) |
| **Pengurus RW, RT & Linmas** | Pengelolaan SK Kepengurusan, Pengurus RW/RT (validasi kesesuaian SK & RT/RW), dan Anggota Linmas. | `GET/POST/PUT/DELETE /api/sk-kepengurusan`, `/api/pengurus`, `/api/linmas` | `/kasipem/data-pengurus`, `/data-pengurus-rt`, `/linmas` (`PengurusView.tsx`, `LinmasView.tsx`) |
| **Master Wilayah & Referensi** | CRUD RW, RT (termasuk *bulk create*), 6 master referensi PEM, & *readiness checklist*. | `GET/POST/PUT/PATCH/DELETE /api/rw`, `/api/rt`, `/api/rt/bulk`, `/api/master/*` | `/kasipem/master/rw`, `/rt`, dan 6 slug referensi (`MasterRwView.tsx`, `MasterRtView.tsx`, `MasterReferensiView.tsx`) |
| **Data Potensi PEM & Rekap** | Input indikator `I.H` (Keamanan) & `II.B` (Orbitas), serta rekap kelembagaan otomatis (`I.A–I.C`, `I.H.02`). | `GET /api/potensi/nilai`, `PUT /api/potensi/nilai` | `/kasipem/potensi/keamanan`, `/orbitas`, `/rekap` (`PotensiForm.tsx`, `RekapPotensiPemView.tsx`) |

### B. Modul Kasi Kesejahteraan Sosial (`KASI_KESOS`)
Kasi Kesejahteraan Sosial mengelola **perencanaan bidang Kesos, data potensi sosial-pendidikan-politik, master referensi sosial, analisis SDM berbasis penduduk SSOT, dan laporan seksi**.

| Nama Fitur | Tujuan & Alur Kerja (Input -> Proses -> Output) | Endpoint API | Halaman Frontend |
| :--- | :--- | :--- | :--- |
| **Beranda Kasi Kesos** | Menampilkan KPI jumlah rencana bidang Kesos, rencana disetujui, total penduduk aktif, dan 5 notifikasi. | `GET /api/beranda` | `/kasikesos` (`BerandaRoleView.tsx`) |
| **Perencanaan Bidang Kesos** | CRUD dan pengajuan Program Kerja & Rencana Giat bidang `KASI_KESOS` ke Sekel/Lurah. | `GET/POST /api/rencana`, `PUT/DELETE /api/rencana/:id`, `POST /api/rencana/:id/ajukan` | `/kasikesos/rencana-program-kerja`, `/kasikesos/rencana-giat` (`RencanaView.tsx`) |
| **Data Potensi Kesos** | Pengisian nilai potensi per RT pada periode `TERBUKA` untuk subbab `I.D` (Ormas/Kelompok), `I.E` (Kelembagaan Politik), dan `I.G` (Lembaga Pendidikan). | `GET /api/potensi/periode`, `GET /api/potensi/nilai`, `PUT /api/potensi/nilai` | `/kasikesos/potensi/ormas`, `/politik`, `/pendidikan` (`PotensiForm.tsx`) |
| **Master Referensi Kesos** | Pengelolaan 5 data referensi: `agama`, `pendidikan`, `golongan-darah`, `etnis`, dan `disabilitas` (termasuk *seed* data standar). | `GET/POST/PUT/PATCH/DELETE /api/master/:slug`, `POST /api/master/:slug/seed-standar` | `/kasikesos/master/agama`, `/pendidikan`, `/golongan-darah`, `/etnis`, `/disabilitas` (`MasterReferensiView.tsx`) |
| **Analisis SDM (6 Dimensi)** | Menghitung agregat penduduk aktif secara otomatis menurut WNI/WNI Keturunan/WNA & L/P untuk 6 dimensi: Umur, Pendidikan, Disabilitas, Tenaga Kerja, Mata Pencaharian, Agama. | `GET /api/agregat/umur`, `/pendidikan`, `/disabilitas`, `/tenaga-kerja`, `/mata-pencaharian`, `/agama` | `/kasikesos/analisis-sdm/*` (`AnalisisSdmView.tsx`) |
| **Laporan Saya (Kasi Kesos)** | Membuat draf laporan seksi (`DRAF`) dan mengirimkannya ke Lurah (`DIKIRIM`); dapat mengirim ulang bila status `DIKEMBALIKAN`. | `GET/POST /api/laporan-kasi`, `POST /api/laporan-kasi/:id/kirim` | `/kasikesos/laporan` (`LaporanKasiView.tsx`) |

---

## 17. Integrasi Sistem

Modul yang dikembangkan oleh **Dani** (`LURAH`) dan **Yusuf** (`KASI_PEM`, `KASI_KESOS`) terintegrasi secara erat dengan modul kelompok lain (**Ndut** pada `SEKEL` dan **Adira** pada `KASI_EKBANG`) melalui:
1. **Alur Perencanaan Berjenjang**: `KASI_PEM` / `KASI_KESOS` / `KASI_EKBANG` mengajukan `rencana` (`DIAJUKAN`) -> `SEKEL` memverifikasi (`DIVERIFIKASI`) -> `LURAH` memutuskan (`DISETUJUI` / `REVISI` / `DITOLAK`).
2. **Alur Persuratan**: `SEKEL` mencatat `surat_masuk` -> `LURAH` menerbitkan `disposisi` ke satu atau lebih Kasi -> `SEKEL` membuat `surat_keluar` atas nama pembuat seksi -> `LURAH` menyetujui/menolak -> `SEKEL` menandai `TERKIRIM`.
3. **Single Source of Truth (SSOT) Kependudukan & Master**: Data `rw`, `rt`, dan `penduduk` yang dikelola `KASI_PEM` menjadi sumber tunggal bagi `AnalisisSdmView` milik `KASI_KESOS`, `LaporanBulananView`, `DataPotensiView` milik `LURAH`, serta lokasi proyek milik `KASI_EKBANG`.
4. **Data Potensi Terintegrasi**: `SEKEL` membuka/mengunci periode dan mengelola katalog indikator; `KASI_PEM`, `KASI_KESOS`, dan `KASI_EKBANG` mengisi nilai sesuai subbab masing-masing; sementara `LURAH` memantau keseluruhan rekap. Nilai `I.A`, `I.B`, `I.C`, dan `I.H.02` dihitung otomatis dari tabel `sk_kepengurusan`, `pengurus`, dan `linmas`.
5. **Notifikasi & Audit Log Terpadu**: Setiap transisi status lintas *role* menulis baris ke tabel `notifikasi` untuk *role* tujuan dan mencatat aktivitas ke `audit_log` yang dipantau oleh `SEKEL` dan `LURAH`.

---

## 18. Pengujian Sistem

Pengujian otomatis telah dieksekusi langsung pada workspace saat audit dilakukan dengan hasil **100% lulus tanpa ada kegagalan**:

1. **Pengujian Backend API & Business Logic (`cd server; bun test`)**:
   - **Total**: **39 pengujian lulus, 0 gagal**, dengan **397 assertions (`expect()`)** di 8 file uji:
     - `server/test/auth.test.ts` (8 test: login 5 role, case-insensitive, penolakan 400/401/403, `/me`, sesi expired, logout, permission middleware).
     - `server/test/lurah.test.ts` (7 test: KPI & maks 5 notif Beranda Lurah, filter RW/RT, persetujuan/revisi rencana, disposisi multi-seksi, persetujuan surat keluar, terima/kembalikan laporan kasi, read-only potensi & NIK masking).
     - `server/test/kasipem.test.ts` (4 test: Beranda & rencana Kasi Pem, Master Wilayah/Referensi & proteksi hapus, SSOT Kependudukan/NIK penuh vs masking/KK/Sementara/LAMPID, Layanan/Kejadian/Pengurus/Linmas/Potensi `I.H` & `II.B`).
     - `server/test/kasikesos.test.ts` (5 test: Beranda & rencana Kasi Kesos, Potensi `I.D`/`I.E`/`I.G` & penolakan milik `KASI_PEM`, Master Referensi Kesos, Analisis SDM 6 dimensi & masking NIK, Laporan Saya kirim -> diterima).
     - `server/test/kasiekbang.test.ts` (5 test), `server/test/sekel.test.ts` (5 test), `server/test/response-format.test.ts` (2 test), `server/test/logger.test.ts` (3 test).
2. **Verifikasi Integritas Skema Database (`cd server; bun run db:verify`)**:
   - **Total**: **60 pemeriksaan lulus, 0 gagal** menggunakan PGlite (verifikasi tepat 45 tabel, singleton `kelurahan_profil`, unique case-insensitive, partial unique index Kepala Keluarga, composite FK RT-RW & SK-RW, serta 3 trigger PostgreSQL).
3. **Pemeriksaan Tipe Statis (`tsc --noEmit`)**:
   - `server` (`bun run typecheck`): Exit code 0 (tanpa error).
   - `client` (`npm run typecheck`): Exit code 0 (tanpa error).

---

## 19. Hasil Implementasi

Sistem Informasi Satu Data Kelurahan telah selesai diimplementasikan dan terverifikasi secara fungsional maupun skema database.
- **Aset Visual Tersedia**: `client/public/logo-lebakgede.jpg` dan `client/src/app/icon.jpg`.
- **Screenshot Aplikasi**: **BELUM DITEMUKAN** file tangkapan layar (*screenshot*) antarmuka aplikasi di dalam repositori proyek.

---

## 20. Dokumentasi Halaman dan Fitur

Ringkasan rute halaman Frontend yang telah terimplementasi (`client/src/app/(role)/[role]/[[...slug]]/page.tsx`):
- **Umum**: `/` (Login).
- **Lurah (Dani)**: `/lurah`, `/lurah/persetujuan-rencana`, `/lurah/disposisi-surat`, `/lurah/persetujuan-surat-keluar`, `/lurah/laporan-kasi`, `/lurah/data-potensi`.
- **Kasi Pemerintahan (Yusuf)**: `/kasipem`, `/kasipem/rencana-program-kerja`, `/kasipem/rencana-giat`, `/kasipem/laporan-bulanan-penduduk`, `/kasipem/data-penduduk`, `/kasipem/penduduk-sementara`, `/kasipem/mutasi-penduduk`, `/kasipem/administrasi-kependudukan`, `/kasipem/pencatatan-sipil`, `/kasipem/administrasi-pertanahan`, `/kasipem/trantibum`, `/kasipem/data-pengurus`, `/kasipem/data-pengurus-rt`, `/kasipem/linmas`, `/kasipem/master/rw`, `/kasipem/master/rt`, `/kasipem/master/hubungan-keluarga`, `/kasipem/master/status-perkawinan`, `/kasipem/master/jenis-layanan`, `/kasipem/master/jenis-kejadian`, `/kasipem/master/jabatan-pengurus`, `/kasipem/master/seksi-kepengurusan`, `/kasipem/potensi/keamanan`, `/kasipem/potensi/orbitas`, `/kasipem/potensi/rekap`.
- **Kasi Kesejahteraan Sosial (Yusuf)**: `/kasikesos`, `/kasikesos/rencana-program-kerja`, `/kasikesos/rencana-giat`, `/kasikesos/potensi/ormas`, `/kasikesos/potensi/politik`, `/kasikesos/potensi/pendidikan`, `/kasikesos/master/agama`, `/kasikesos/master/pendidikan`, `/kasikesos/master/golongan-darah`, `/kasikesos/master/etnis`, `/kasikesos/master/disabilitas`, `/kasikesos/analisis-sdm/umur`, `/kasikesos/analisis-sdm/pendidikan`, `/kasikesos/analisis-sdm/disabilitas`, `/kasikesos/analisis-sdm/tenaga-kerja`, `/kasikesos/analisis-sdm/mata-pencaharian`, `/kasikesos/analisis-sdm/agama`, `/kasikesos/laporan`.
- **Modul Kelompok Lain (Konteks Integrasi)**: `/sekel/*` (7 rute) dan `/kasiekbang/*` (12 rute).

---

## 21. Daftar Informasi yang Masih Perlu Dikonfirmasi

1. **Identitas Akademik Mahasiswa**: Nama lengkap & NIM resmi Dani dan Yusuf, Program Studi, Fakultas, serta nama Dosen Pembimbing KP dan Pembimbing Lapangan di Kelurahan Lebakgede.
2. **Jadwal & Administrasi KP**: Tanggal mulai dan selesai pelaksanaan Kerja Praktik, serta detail lembar pengesahan.
3. **Profil Lengkap Kelurahan Lebakgede**: Alamat kantor kelurahan, nomor telepon, email resmi, serta struktur organisasi lengkap (tidak tersimpan di kode karena kolom pada `kelurahan_profil` masih `NULL`).
4. **Pembagian Kepemilikan Infrastruktur Bersama**: Konfirmasi siapa di antara tim yang mengerjakan modul fondasi bersama (autentikasi, *layout* `AppShell`, *error handler*, dan skema database awal).
5. **Screenshot Aplikasi**: Pengambilan tangkapan layar UI aktual dari browser untuk dilampirkan pada BAB III dan Lampiran laporan KP.

---

## 22. Daftar Referensi Teknis dari Source Code

- Konfigurasi Instansi & Role: `client/src/lib/config/instansi.ts`, `client/src/lib/config/roles.ts`, `server/src/application/permissions.ts`
- Arsitektur & Entrypoint Server: `server/src/index.ts`, `server/src/app.ts`, `server/src/application/database.ts`, `server/.env.example`
- Middleware & Error Handling: `server/src/middleware/auth-middleware.ts`, `server/src/middleware/permission-middleware.ts`, `server/src/utils/api-response.ts`, `server/src/error/db-error.ts`, `server/src/error/response-error.ts`
- Skema Database & Integritas: `server/src/schema/*.ts`, `server/drizzle/0000_init.sql`, `server/drizzle/0001_integrity.sql`, `server/scripts/verify-db.mjs`
- Controllers & Services: `server/src/controllers/*.ts`, `server/src/services/*.ts`, `server/src/models/*.ts`
- Frontend Routing, Layout & API Client: `client/next.config.ts`, `client/src/proxy.ts`, `client/src/app/page.tsx`, `client/src/app/(role)/layout.tsx`, `client/src/app/(role)/[role]/[[...slug]]/page.tsx`, `client/src/components/layout/AppShell.tsx`, `client/src/lib/api/http.ts`
- Pengujian: `server/test/*.test.ts`
