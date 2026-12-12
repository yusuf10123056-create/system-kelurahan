"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
  Shield,
  User,
} from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { useAuthMe, useLogin } from "@/lib/api/auth-api";
import { Button } from "@/components/ui/button";

const HERO_FEATURES = [
  "Persetujuan berjenjang Program Kerja & Rencana Giat ke Lurah",
  "Pencatatan Surat Masuk & Disposisi Instan ke Seksi Pelaksana",
  "Single Source of Truth Kependudukan, LAMPID, RW/RT & Sarpras",
  "Pemantauan Data Potensi Bab I–IV & Laporan Kependudukan Terintegrasi",
];

export default function LoginPage() {
  const router = useRouter();
  const { data: activeUser } = useAuthMe();
  const loginMutation = useLogin();

  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const uname = username.trim();
    if (!uname) {
      setError("Nama pengguna (username) wajib diisi.");
      return;
    }
    if (!password) {
      setError("Kata sandi wajib diisi.");
      return;
    }

    setError(null);
    const res = await loginMutation.mutateAsync({
      username: uname,
      password,
    });

    if (!res.ok) {
      setError(res.errors);
      return;
    }

    router.push(`/${res.data.role.prefix}`);
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Panel Kiri: Identitas & Ringkasan Sistem */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1e3a8a] via-[#1b367f] to-[#0f2259] px-8 py-10 text-white sm:px-12 lg:px-14 lg:py-12">
        {/* Dekorasi halus */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />

        <div className="relative z-10 space-y-10">
          {/* Header Instansi */}
          <div className="flex items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-lebakgede.jpg"
              alt={`Logo ${INSTANSI_CONFIG.namaKelurahan}`}
              className="h-12 w-12 shrink-0 rounded-full border-2 border-white/30 bg-white object-cover shadow-md"
            />
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-blue-200 uppercase">
                PEMERINTAH {INSTANSI_CONFIG.kota}
              </div>
              <div className="text-base font-bold leading-tight text-white">
                {INSTANSI_CONFIG.namaKelurahan}
              </div>
              <div className="text-xs text-blue-200/90">
                {INSTANSI_CONFIG.kecamatan}
              </div>
            </div>
          </div>

          {/* Pill & Judul Hero */}
          <div className="max-w-lg space-y-5 pt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-blue-100 backdrop-blur-xs">
              <Shield className="h-3.5 w-3.5 text-sky-300" />
              <span>Satu Data Kelurahan Terpadu</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:leading-[1.15]">
              Sistem Informasi Satu Data{" "}
              <span className="block">{INSTANSI_CONFIG.namaKelurahan}</span>
            </h1>

            <p className="text-sm leading-relaxed text-blue-100/90 sm:text-[15px]">
              Pusat pelayanan data kependudukan, pengawasan program kerja
              terpadu, administrasi persuratan, sarpras tahunan, dan pemantauan
              data potensi kelurahan.
            </p>
          </div>

          {/* Daftar Fitur */}
          <ul className="max-w-lg space-y-3.5 pt-2">
            {HERO_FEATURES.map((feat) => (
              <li
                key={feat}
                className="flex items-start gap-3 text-sm text-blue-100/95"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer Kiri */}
        <div className="relative z-10 pt-10 text-xs text-blue-200/75">
          © 2026 {INSTANSI_CONFIG.namaKelurahan} — {INSTANSI_CONFIG.subjudulTopbar}
        </div>
      </section>

      {/* Panel Kanan: Form Masuk */}
      <section className="flex flex-col items-center justify-center bg-slate-50/70 px-6 py-10 sm:px-10">
        <div className="w-full max-w-[460px] space-y-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-sm sm:p-8">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Masuk ke Sistem
              </h2>
              <p className="text-sm text-slate-500">
                Gunakan akun internal kelurahan sesuai tupoksi Anda.
              </p>
            </div>

            {/* Banner Sesi Aktif */}
            {activeUser && (
              <div className="mt-5 flex items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/80 px-3.5 py-2.5 text-xs text-blue-800">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 shrink-0 text-blue-600" />
                  <span>{`Sesi aktif: ${activeUser.role.nama_ui}`}</span>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/${activeUser.role.prefix}`)}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  <span>Lanjut</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Username */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nama Pengguna (Username)
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setError(null);
                    }}
                    placeholder="Masukkan username"
                    autoComplete="username"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-sm text-slate-900 transition-colors outline-none placeholder:text-slate-400 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/15"
                  />
                </div>
              </div>

              {/* Kata Sandi */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder="Masukkan kata sandi"
                    autoComplete="current-password"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-10 text-sm text-slate-900 transition-colors outline-none placeholder:text-slate-400 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="h-11 w-full rounded-xl bg-[#1e3a8a] text-sm font-semibold text-white hover:bg-[#1a3278]"
              >
                {loginMutation.isPending ? "Memproses..." : "Masuk ke Dashboard"}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
