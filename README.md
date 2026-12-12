# Sistem Informasi Satu Data Kelurahan

Monorepo sistem informasi kelurahan (Next.js + Bun/ElysiaJS + PostgreSQL):

- `client/` — Next.js App Router (`src/`), TanStack Query, Tailwind CSS v4, Radix UI, TanStack Table, Recharts.
- `server/` — Bun + ElysiaJS + Drizzle ORM + PostgreSQL (45 tabel, migrasi & skrip verifikasi integritas).
- `docs/` — Panduan arsitektur, tahapan pembangunan, dan contoh pola frontend (`PANDUAN-PROJECT-REAL.md`).

## Menjalankan Lokal (Windows)

### 1. Server (`server/`)
1. Salin `server/.env.example` menjadi `server/.env` dan sesuaikan `DATABASE_URL`.
2. Jalankan:
   ```powershell
   bun install
   bun run db:migrate
   bun run db:seed
   bun run db:verify
   bun run dev
   ```
   Server berjalan di `http://localhost:3001`.

### 2. Client (`client/`)
1. Pastikan `client/.env.local` berisi `API_ORIGIN=http://localhost:3001`.
2. Jalankan:
   ```powershell
   npm install
   npm run dev
   ```
   Buka `http://localhost:3000`.
