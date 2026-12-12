"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bell } from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import { findMenuItemByPath, getRoleDefinition } from "@/lib/config/roles";
import { useAuthMe } from "@/lib/api/auth-api";
import { useBeranda } from "@/lib/api/beranda-api";
import type { RoleCode } from "@/lib/types/models";

const EXTRA_READY_ROUTES = new Set([
  "/sekel/periode-potensi",
  "/sekel/katalog-indikator",
]);
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/shared/PageHeader";

export function BerandaRoleView({ role }: { role: RoleCode }) {
  const { data: activeUser } = useAuthMe();
  const { data: beranda } = useBeranda();
  const roleDef = getRoleDefinition(role);
  const displayName = activeUser?.nama_lengkap ?? roleDef.namaUi;

  const kpi = beranda?.kpi ?? {};
  const myNotifs = beranda?.notifikasi ?? [];

  const statCards: { label: string; value: string | number; href?: string }[] =
    React.useMemo(() => {
      if (role === "KASI_PEM") {
        const total = Number(kpi.penduduk_aktif_total ?? 0);
        const lk = Number(kpi.penduduk_aktif_l ?? 0);
        const pr = Number(kpi.penduduk_aktif_p ?? 0);
        return [
          {
            label: "Penduduk Aktif",
            value: `${total} jiwa (${lk} L / ${pr} P)`,
            href: "/kasipem/data-penduduk",
          },
          {
            label: "Jumlah KK",
            value: Number(kpi.jumlah_kk ?? 0),
            href: "/kasipem/data-penduduk",
          },
          {
            label: "Total Mutasi (LAMPID)",
            value: Number(kpi.total_mutasi ?? 0),
            href: "/kasipem/mutasi-penduduk",
          },
          {
            label: "Penduduk Sementara",
            value: Number(kpi.penduduk_sementara ?? 0),
            href: "/kasipem/penduduk-sementara",
          },
        ];
      }

      if (role === "LURAH") {
        return [
          {
            label: "Rencana Menunggu Persetujuan",
            value: Number(kpi.rencana_menunggu_persetujuan ?? 0),
            href: "/lurah/persetujuan-rencana",
          },
          {
            label: "Surat Menunggu Disposisi",
            value: Number(kpi.surat_menunggu_disposisi ?? 0),
            href: "/lurah/disposisi-surat",
          },
          {
            label: "Surat Keluar Menunggu",
            value: Number(kpi.surat_keluar_menunggu ?? 0),
            href: "/lurah/persetujuan-surat-keluar",
          },
          {
            label: "Total Penduduk Aktif",
            value: `${Number(kpi.total_penduduk_aktif ?? 0)} jiwa`,
            href: "/lurah/data-potensi",
          },
        ];
      }

      if (role === "SEKEL") {
        return [
          {
            label: "Rencana Menunggu Verifikasi",
            value: Number(kpi.rencana_menunggu_verifikasi ?? 0),
            href: "/sekel/rencana-program-kerja",
          },
          {
            label: "Surat Masuk Belum Disposisi",
            value: Number(kpi.surat_masuk_belum_disposisi ?? 0),
            href: "/sekel/surat-masuk",
          },
          {
            label: "Surat Keluar",
            value: Number(kpi.surat_keluar_total ?? 0),
            href: "/sekel/surat-keluar",
          },
          {
            label: "Periode Potensi Aktif",
            value: String(kpi.periode_potensi_aktif ?? "Belum ada"),
            href: "/sekel/periode-potensi",
          },
        ];
      }

      if (role === "KASI_EKBANG") {
        return [
          {
            label: "Rencana Bidang Ekbang",
            value: Number(kpi.rencana_bidang ?? 0),
            href: "/kasiekbang/rencana-program-kerja",
          },
          {
            label: "Rencana Disetujui",
            value: Number(kpi.rencana_disetujui ?? 0),
          },
          {
            label: "Analisis Prasarana",
            value: "Lihat Analisis",
            href: "/kasiekbang/analisis-prasarana",
          },
        ];
      }

      if (role === "KASI_KESOS") {
        return [
          {
            label: "Rencana Bidang Kesos",
            value: Number(kpi.rencana_bidang ?? 0),
            href: "/kasikesos/rencana-program-kerja",
          },
          {
            label: "Penduduk Aktif (Agregat)",
            value: `${Number(kpi.total_penduduk_aktif ?? 0)} jiwa`,
            href: "/kasikesos/analisis-sdm/umur",
          },
          {
            label: "Lembaga & Ormas",
            value: "Lihat Data",
            href: "/kasikesos/potensi/ormas",
          },
        ];
      }

      return [
        { label: "Total Penduduk Aktif", value: 0 },
        { label: "Total Rencana", value: 0 },
        { label: "Total Surat Masuk", value: 0 },
      ];
    }, [role, kpi]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`BERANDA • ${roleDef.namaUi.toUpperCase()}`}
        eyebrowIcon="LayoutGrid"
        title={`Selamat Datang, ${displayName}`}
        subtitle={`${INSTANSI_CONFIG.namaAplikasi} — ${INSTANSI_CONFIG.namaKelurahan}, ${INSTANSI_CONFIG.subjudulTopbar}`}
      />

      {/* Kartu Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((c) => {
          const targetMenu = c.href
            ? findMenuItemByPath(role, c.href)
            : undefined;
          const linkReady = Boolean(
            c.href &&
              (targetMenu?.siap === true || EXTRA_READY_ROUTES.has(c.href))
          );
          return (
            <Card key={c.label}>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">{c.label}</CardDescription>
                <CardTitle className="text-xl font-bold text-foreground">
                  {c.value}
                </CardTitle>
              </CardHeader>
              {linkReady && c.href && (
                <CardContent className="pt-1">
                  <Link
                    href={c.href}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>Buka modul</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Notifikasi */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-primary" />
            <span>Notifikasi Terbaru</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {myNotifs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada notifikasi untuk {roleDef.namaUi}.
            </p>
          ) : (
            <div className="space-y-2">
              {myNotifs.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-border bg-surface-muted/40 px-3 py-2 text-xs"
                >
                  <div className="font-semibold text-foreground">
                    {n.judul}
                  </div>
                  <div className="text-muted-foreground">{n.pesan}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
