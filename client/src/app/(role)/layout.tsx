"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { getRoleByPrefix } from "@/lib/config/roles";
import { useAuthMe } from "@/lib/api/auth-api";
import { AppShell } from "@/components/layout/AppShell";

function RoleLayoutGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const params = useParams<{ role?: string }>();
  const { data: activeUser, isLoading } = useAuthMe();

  const roleParam = typeof params.role === "string" ? params.role : "";
  const urlRoleDef = getRoleByPrefix(roleParam);
  const activeRole = activeUser?.role.kode;

  React.useEffect(() => {
    if (isLoading) return;

    if (!activeUser) {
      router.replace("/");
      return;
    }

    if (!urlRoleDef || urlRoleDef.code !== activeUser.role.kode) {
      router.replace(`/${activeUser.role.prefix}`);
    }
  }, [isLoading, activeUser, urlRoleDef, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="card-shell flex items-center gap-3 px-6 py-4 text-sm text-muted-foreground">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary" />
          <span>Memuat sesi...</span>
        </div>
      </div>
    );
  }

  if (!activeRole || !urlRoleDef || urlRoleDef.code !== activeRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="card-shell px-6 py-4 text-sm text-muted-foreground">
          Mengalihkan ke halaman yang sesuai...
        </div>
      </div>
    );
  }

  return <AppShell role={activeRole}>{children}</AppShell>;
}

export default function RoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="card-shell flex items-center gap-3 px-6 py-4 text-sm text-muted-foreground">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary" />
            <span>Memuat ruang kerja...</span>
          </div>
        </div>
      }
    >
      <RoleLayoutGuard>{children}</RoleLayoutGuard>
    </React.Suspense>
  );
}
