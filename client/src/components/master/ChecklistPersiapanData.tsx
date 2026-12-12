"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
} from "lucide-react";
import { useMasterChecklist } from "@/lib/data";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ChecklistPersiapanData() {
  const {
    requiredItems,
    optionalItems,
    completedRequired,
    totalRequired,
    allRequiredReady,
  } = useMasterChecklist();

  const [collapsed, setCollapsed] = React.useState(false);

  const progressPct = Math.round((completedRequired / totalRequired) * 100);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">
                Checklist Persiapan Data Master
              </CardTitle>
              {allRequiredReady ? (
                <Badge variant="success">Siap</Badge>
              ) : (
                <Badge variant="warning">
                  {completedRequired} / {totalRequired} Wajib
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs">
              {allRequiredReady
                ? "Seluruh master wajib sudah memiliki minimal 1 data aktif. Data master lengkap."
                : "Lengkapi master wajib secara berurutan sebelum menginput data warga dan layanan."}
            </CardDescription>
          </div>

          {allRequiredReady && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCollapsed((prev) => !prev)}
              className="self-start sm:self-auto"
            >
              {collapsed ? (
                <>
                  <span>Tampilkan Rincian</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <span>Ciutkan</span>
                  <ChevronUp className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-3 space-y-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                allRequiredReady ? "bg-emerald-600" : "bg-primary"
              )}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </CardHeader>

      {!collapsed && (
        <CardContent className="space-y-5 pt-2">
          {/* Daftar Wajib */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              Master Wajib ({completedRequired}/{totalRequired})
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {requiredItems.map((item, idx) => (
                <div
                  key={item.key}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-colors",
                    item.filled
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-border bg-surface"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {item.filled ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-foreground">
                        {idx + 1}. {item.label}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {item.filled ? "Terisi" : "Belum diisi"}
                      </div>
                    </div>
                  </div>
                  {item.owner === "KASI_PEM" ? (
                    <Link
                      href={item.href}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary-soft"
                    >
                      <span>Buka master</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ) : (
                    <Badge variant="neutral" className="shrink-0 text-[10px]">
                      {item.ownerLabel}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Daftar Opsional */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              Master Opsional
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {optionalItems.map((item) => (
                <div
                  key={item.key}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
                    item.filled
                      ? "border-emerald-200 bg-emerald-50/40"
                      : "border-border bg-surface"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {item.filled ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {item.filled ? "Terisi" : "Belum"}
                      </div>
                    </div>
                  </div>
                  {item.owner === "KASI_PEM" ? (
                    <Link
                      href={item.href}
                      className="shrink-0 text-[11px] font-medium text-primary hover:underline"
                    >
                      Buka master
                    </Link>
                  ) : (
                    <Badge variant="neutral" className="shrink-0 text-[10px]">
                      {item.ownerLabel}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
