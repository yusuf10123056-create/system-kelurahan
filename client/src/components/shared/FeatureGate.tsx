"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { useFeatureGating, type GatingFeature } from "@/lib/data";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface GatedButtonProps extends ButtonProps {
  fitur: GatingFeature;
  children: React.ReactNode;
}

/**
 * Tombol yang otomatis dinonaktifkan dengan tooltip penjelasan
 * apabila master wajib untuk fitur terkait belum terisi (§4.3).
 */
export function GatedButton({
  fitur,
  disabled,
  title,
  children,
  ...props
}: GatedButtonProps) {
  const { ready, tooltip } = useFeatureGating(fitur);
  const isDisabled = Boolean(disabled) || !ready;

  return (
    <span title={!ready ? tooltip : title} className="inline-flex">
      <Button disabled={isDisabled} {...props}>
        {children}
      </Button>
    </span>
  );
}

interface FeatureGateProps {
  fitur: GatingFeature;
  featureLabel: string;
  canManageMasters?: boolean;
  children: React.ReactNode;
}

/**
 * Pembungkus konten/formulir fitur yang menampilkan EmptyState dengan tautan
 * ke master yang kurang bila prasyarat §4.3 belum terpenuhi.
 */
export function FeatureGate({
  fitur,
  featureLabel,
  canManageMasters = true,
  children,
}: FeatureGateProps) {
  const { ready, missing } = useFeatureGating(fitur);

  if (ready) {
    return <>{children}</>;
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center px-6 py-10 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--badge-warning-bg)] text-[var(--badge-warning-fg)]">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          Master wajib untuk {featureLabel} belum lengkap
        </h3>
        <p className="mt-1 max-w-lg text-sm text-muted-foreground">
          Lengkapi minimal 1 data aktif pada master berikut sebelum mengisi{" "}
          {featureLabel}:
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {missing.map((m) =>
            canManageMasters ? (
              <Link
                key={m.key}
                href={m.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--badge-warning-border)] bg-[var(--badge-warning-bg)] px-3 py-1 text-xs font-medium text-[var(--badge-warning-fg)] transition-colors hover:bg-amber-100"
              >
                <span>{m.label}</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            ) : (
              <span
                key={m.key}
                className="inline-flex items-center rounded-full border border-[var(--badge-warning-border)] bg-[var(--badge-warning-bg)] px-3 py-1 text-xs font-medium text-[var(--badge-warning-fg)]"
              >
                {m.label}
              </span>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
}
