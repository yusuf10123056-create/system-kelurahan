import Link from "next/link";
import { ArrowRight, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  showAction?: boolean;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  showAction = true,
}: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Inbox className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {description}
          </p>
        )}
        {showAction && actionLabel && actionHref && (
          <Link
            href={actionHref}
            className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
        {showAction && actionLabel && !actionHref && onAction && (
          <Button type="button" onClick={onAction} className="mt-4 gap-2">
            <span>{actionLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
