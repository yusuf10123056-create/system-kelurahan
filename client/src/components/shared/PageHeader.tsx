import * as React from "react";
import { MenuIcon } from "@/components/layout/MenuIcon";

interface PageHeaderProps {
  eyebrow: string;
  eyebrowIcon?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  eyebrowIcon = "FileText",
  title,
  subtitle,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-primary uppercase">
          <MenuIcon name={eyebrowIcon} className="h-3.5 w-3.5" />
          <span>{eyebrow}</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground xl:text-2xl">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-muted-foreground sm:text-[13px]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
}
