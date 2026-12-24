# Sistem Informasi Satu Data Kelurahan

Monorepo sistem informasi kelurahan (Next.js + Bun/ElysiaJS + PostgreSQL):

- `client/` — Next.js App Router (`src/`), TanStack Query, Tailwind CSS v4, Radix UI, TanStack Table, Recharts.
- `server/` — Bun + ElysiaJS + Drizzle ORM + PostgreSQL (45 tabel, migrasi & skrip verifikasi integritas).
- `docs/` — Panduan arsitektur, tahapan pembangunan, dan contoh pola frontend (`PANDUAN-PROJECT-REAL.md`).

## Prasyarat (Sekali Install di Komputer Host)

- **Git** (untuk clone repository)
- **Node.js** (sudah termasuk `npm`, untuk `client/`)
- **Bun** (untuk `server/`)
- **PostgreSQL** (pastikan service aktif, port default `5432`)

> **Catatan:** Cukup **1 komputer host** saja yang perlu menginstall prasyarat di atas. Perangkat lain (termasuk Lurah dan role lainnya) cukup terhubung di **Wi-Fi yang sama** dan membuka link di browser.

## Clone & Setup Awal (Windows, Cukup Sekali)

1. Clone repository:
   ```powershell
   git clone https://github.com/yusuf10123056-create/system-kelurahan.git
   cd system-kelurahan
   ```

2. Siapkan database PostgreSQL bernama `kelurahan`.

3. Setup **Server (`server/`)**:
   - Salin `server/.env.example` menjadi `server/.env`.
   - Sesuaikan `DATABASE_URL` (ganti password PostgreSQL).
   - Pastikan `COOKIE_SECURE=false` agar sesi login berfungsi lewat `http://` di Wi-Fi lokal.
   - Jalankan:
     ```powershell
     cd server
     bun install
     bun run db:migrate
     bun run db:seed
     bun run db:verify
     ```

4. Setup **Client (`client/`)**:
   - Salin `client/.env.example` menjadi `client/.env.local` (pastikan berisi `API_ORIGIN=http://localhost:3001`).
   - Jalankan:
     ```powershell
     cd ..\client
     npm install
     ```

5. **Buat Shortcut Desktop berlogo kelurahan** (sekali saja):
   - Kembali ke folder utama project, lalu klik dua kali **`BUAT-SHORTCUT-DESKTOP.bat`**.
   - Shortcut **Sistem Kelurahan** berlogo kelurahan akan otomatis muncul di Desktop.

## Menjalankan via Launcher Desktop (Akses Bersama Wi-Fi / LAN)

1. Klik dua kali shortcut **Sistem Kelurahan** di Desktop.
2. Pastikan indikator **PostgreSQL** berwarna hijau.
3. Klik **Jalankan Semua**, tunggu hingga indikator **Server API** dan **Client Web** menjadi hijau.
4. Gunakan **Link Akses Bersama** (`http://<IP_HOST>:3000`) yang tampil:
   - Klik **Salin Link** untuk dibagikan ke semua role di Wi-Fi yang sama.
   - Klik **Buka** untuk membuka langsung di **Google Chrome**.
   - Klik **Refresh IP** jika laptop berpindah jaringan Wi-Fi (jika server sudah berjalan dengan IP lama, klik **Hentikan Semua** lalu **Jalankan Semua**).
5. Gunakan **Log Server** / **Log Client** jika perlu mengecek error.

### Jika Perangkat Lain Tidak Bisa Membuka Link

Izinkan port `3000` di **Windows Firewall** (jalankan sekali di PowerShell **as Administrator**):

```powershell
New-NetFirewallRule -DisplayName "Sistem Kelurahan Client 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
```

## File Launcher yang Tersedia

- `kelurahan-launcher-ui.ps1` — Antarmuka desktop (WinForms) dengan indikator status real-time, salin link bersama, buka Chrome, start/stop layanan, dan akses log.
- `JALANKAN-KELURAHAN.bat` — Menjalankan UI launcher tanpa jendela command prompt.
- `BUAT-SHORTCUT-DESKTOP.bat` — Membuat shortcut Desktop otomatis lengkap dengan ikon `launcher-icon.ico`.
- `launcher-icon.ico` — Ikon Windows dari logo kelurahan (`client/public/logo-lebakgede.jpg`).
- `start-lan.ps1` — Versi alternatif berbasis terminal (CLI).

## Menjalankan Manual (Untuk Development)

### 1. Server (`server/`)
```powershell
bun run dev
```
Server berjalan di `http://localhost:3001`.

### 2. Client (`client/`)
```powershell
npm run dev
```
Buka `http://localhost:3000`.
