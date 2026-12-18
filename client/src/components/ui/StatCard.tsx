import { TrendingUp, TrendingDown, Minus, type LucideIcon } from "lucide-react";
import { cn } from "../../lib/utils";

export interface StatCardProps {
  title: string;
  value: string | number;
  change?: number | null;
  changeLabel?: string;
  icon?: LucideIcon;
  iconBg?: string;
  iconColor?: string;
  className?: string;
}

export function StatCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  className,
}: StatCardProps) {
  const isPositive = (change ?? 0) > 0;
  const isNeutral = change === 0 || change == null;
  const TrendIcon = isNeutral ? Minus : isPositive ? TrendingUp : TrendingDown;

  return (
    <div className={cn("stat-card", className)}>
      {Icon && (
        <div className="stat-icon bg-[#EDE5FA] text-[#2A1B2D]">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-[#6E5A72] uppercase tracking-wider truncate">
          {title}
        </p>
        <p className="text-2xl font-extrabold text-[#2A1B2D] mt-0.5 tracking-tight">
          {value}
        </p>
        {change != null && (
          <div className="flex items-center gap-1 mt-1 text-xs font-semibold text-[#4A354E]">
            <TrendIcon className="w-3.5 h-3.5 text-[#E4572E]" />
            <span>{Math.abs(change)}%</span>
            {changeLabel && (
              <span className="text-[#6E5A72] font-normal">{changeLabel}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
