import { Badge, type BadgeProps } from "@/components/ui/badge";

export type StatusVariant = NonNullable<BadgeProps["variant"]>;

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
  className?: string;
}

const STATUS_PRESET: Record<string, StatusVariant> = {
  AKTIF: "info",
  SELESAI: "success",
  DISETUJUI: "success",
  DIVERIFIKASI: "info",
  DITERIMA: "success",
  MENUNGGU: "warning",
  MENUNGGU_PERSETUJUAN: "warning",
  MENUNGGU_DISPOSISI: "warning",
  DIAJUKAN: "warning",
  REVISI: "warning",
  DITOLAK: "danger",
  DIKEMBALIKAN: "danger",
  RUSAK: "danger",
  NONAKTIF: "neutral",
  DRAF: "neutral",
};

export function StatusBadge({ label, variant, className }: StatusBadgeProps) {
  const normalized = label.trim().toUpperCase().replace(/\s+/g, "_");
  const resolvedVariant = variant ?? STATUS_PRESET[normalized] ?? "neutral";
  return (
    <Badge variant={resolvedVariant} className={className}>
      {label}
    </Badge>
  );
}
