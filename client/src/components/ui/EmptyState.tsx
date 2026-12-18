import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: () => void;
  actionLabel?: string;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  actionLabel,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("empty-state", className)}>
      {Icon && (
        <div className="empty-state-icon">
          <Icon className="w-8 h-8 text-[#2A1B2D]" />
        </div>
      )}
      <h3 className="text-base font-bold text-[#2A1B2D] mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-[#6E5A72] max-w-xs">{description}</p>
      )}
      {action && actionLabel && (
        <Button onClick={action} className="mt-5" size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
