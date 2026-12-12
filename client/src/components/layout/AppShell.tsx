"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Landmark,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { INSTANSI_CONFIG } from "@/lib/config/instansi";
import {
  getMenuForRole,
  getRoleDefinition,
  type MenuGroupConfig,
} from "@/lib/config/roles";
import { useAuthMe, useLogout } from "@/lib/api/auth-api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuIcon } from "@/components/layout/MenuIcon";
import type { RoleCode } from "@/lib/types/models";

interface AppShellProps {
  role: RoleCode;
  children: React.ReactNode;
}

export function AppShell({ role, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: activeUser } = useAuthMe();
  const logoutMutation = useLogout();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const roleDef = getRoleDefinition(role);
  const rawMenuConfig = getMenuForRole(role);

  const visibleGroups = React.useMemo(() => {
    const filterGroup = (group: MenuGroupConfig): MenuGroupConfig | null => {
      const items = group.items.filter((item) => item.siap === true);
      const subGroups = (group.subGroups ?? [])
        .map(filterGroup)
        .filter((g): g is MenuGroupConfig => g !== null);

      if (items.length === 0 && subGroups.length === 0) {
        return null;
      }

      return {
        ...group,
        items,
        subGroups: subGroups.length > 0 ? subGroups : undefined,
      };
    };

    return rawMenuConfig.groups
      .map(filterGroup)
      .filter((g): g is MenuGroupConfig => g !== null);
  }, [rawMenuConfig]);

  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({});

  const groupHasActivePath = (group: MenuGroupConfig): boolean => {
    if (group.items.some((item) => item.href === pathname)) return true;
    if (group.subGroups) {
      return group.subGroups.some((sub) =>
        sub.items.some((item) => item.href === pathname)
      );
    }
    return false;
  };

  const countGroupItems = (group: MenuGroupConfig): number => {
    const subCount = group.subGroups
      ? group.subGroups.reduce((acc, sub) => acc + countGroupItems(sub), 0)
      : 0;
    return group.items.length + subCount;
  };

  const isGroupOpen = (group: MenuGroupConfig): boolean => {
    if (group.id in openGroups) {
      return openGroups[group.id];
    }
    return groupHasActivePath(group) || Boolean(group.defaultOpen);
  };

  const toggleGroup = (group: MenuGroupConfig) => {
    const current = isGroupOpen(group);
    setOpenGroups((prev) => ({ ...prev, [group.id]: !current }));
  };

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace("/");
  };

  const displayName = activeUser?.nama_lengkap ?? roleDef.namaUi;
  const displayRoleName = activeUser?.role.nama_ui ?? roleDef.namaUi;
  const displayInitial = activeUser?.role.inisial ?? roleDef.inisial;
  const displaySidebarLabel = activeUser?.role.label_sidebar ?? roleDef.labelSidebar;

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-surface">
      {/* Header Sidebar */}
      <div className="border-b border-border px-5 py-4">
        <div className="text-xs font-bold tracking-wider text-primary uppercase">
          {displaySidebarLabel}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {INSTANSI_CONFIG.namaAplikasi}
        </div>
      </div>

      {/* Menu Navigasi */}
      <nav className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
        {/* Beranda */}
        {rawMenuConfig.beranda.siap !== false && (
          <Link
            href={rawMenuConfig.beranda.href}
            className={cn(
              "flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors",
              pathname === rawMenuConfig.beranda.href
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-slate-700 hover:bg-surface-muted hover:text-foreground"
            )}
          >
            <MenuIcon
              name={rawMenuConfig.beranda.icon}
              className="h-4 w-4 shrink-0"
            />
            <span>{rawMenuConfig.beranda.label}</span>
          </Link>
        )}

        {/* Grup Menu */}
        {visibleGroups.map((group: MenuGroupConfig) => {
          const isOpen = isGroupOpen(group);
          return (
            <div key={group.id} className="pt-1">
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-xs font-bold tracking-wide text-slate-600 uppercase transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <MenuIcon name={group.icon} className="h-4 w-4 text-slate-500" />
                  <span>{group.label}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-surface-muted px-1.5 text-[11px] font-semibold text-slate-600">
                    {countGroupItems(group)}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </span>
              </button>

              {isOpen && (
                <div className="mt-1 ml-4 space-y-1 border-l border-border pl-3">
                  {group.items.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "text-slate-600 hover:bg-surface-muted hover:text-foreground"
                        )}
                      >
                        <MenuIcon
                          name={item.icon}
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive ? "text-primary-foreground" : "text-slate-400"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}

                  {group.subGroups?.map((sub) => {
                    const subOpen = isGroupOpen(sub);
                    return (
                      <div key={sub.id} className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => toggleGroup(sub)}
                          className="flex w-full items-center justify-between rounded-[10px] px-2.5 py-1.5 text-left text-[11px] font-bold tracking-wide text-slate-500 uppercase transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <MenuIcon
                              name={sub.icon}
                              className="h-3.5 w-3.5 text-slate-400"
                            />
                            <span>{sub.label}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-full bg-surface-muted px-1 text-[10px] font-semibold text-slate-600">
                              {sub.items.length}
                            </span>
                            {subOpen ? (
                              <ChevronDown className="h-3 w-3 text-slate-400" />
                            ) : (
                              <ChevronRight className="h-3 w-3 text-slate-400" />
                            )}
                          </span>
                        </button>

                        {subOpen && (
                          <div className="mt-1 ml-3 space-y-0.5 border-l border-border pl-2.5">
                            {sub.items.map((item) => {
                              const isActive = pathname === item.href;
                              return (
                                <Link
                                  key={item.id}
                                  href={item.href}
                                  onClick={() => setMobileOpen(false)}
                                  className={cn(
                                    "flex items-center gap-2 rounded-[10px] px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
                                    isActive
                                      ? "bg-primary text-primary-foreground shadow-xs"
                                      : "text-slate-600 hover:bg-surface-muted hover:text-foreground"
                                  )}
                                >
                                  <MenuIcon
                                    name={item.icon}
                                    className={cn(
                                      "h-3.5 w-3.5 shrink-0",
                                      isActive
                                        ? "text-primary-foreground"
                                        : "text-slate-400"
                                    )}
                                  />
                                  <span className="truncate">{item.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar Desktop */}
      <aside className="print-hidden hidden w-[252px] shrink-0 border-r border-border bg-surface lg:block xl:w-[276px]">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-border bg-surface shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3.5 right-3 rounded-lg p-1.5 text-slate-500 hover:bg-surface-muted"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Kolom Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="print-hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-foreground leading-tight">
                {INSTANSI_CONFIG.namaKelurahan}
              </div>
              <div className="text-xs text-muted-foreground">
                {INSTANSI_CONFIG.subjudulTopbar}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-surface-muted cursor-pointer focus:outline-none"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {displayInitial}
                  </div>
                  <div className="hidden sm:block">
                    <div className="text-sm font-semibold text-foreground leading-tight">
                      {displayName}
                    </div>
                    <div className="text-xs font-medium text-primary">
                      {displayRoleName}
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <div className="text-xs font-semibold text-foreground">
                    {displayName}
                  </div>
                  <div className="text-[11px] font-normal text-muted-foreground">
                    Role aktif: {roleDef.code}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => router.push(`/${roleDef.prefix}`)}
                >
                  <User className="h-4 w-4 text-slate-500" />
                  <span>Beranda Role</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-red-600 focus:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Keluar</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Konten Halaman */}
        <main className="flex-1 p-4 lg:p-5 xl:p-6">{children}</main>
      </div>
    </div>
  );
}
