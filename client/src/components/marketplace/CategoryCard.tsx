import { Link } from "react-router-dom";
import {
  Palette,
  Code2,
  PenTool,
  Video,
  GraduationCap,
  Megaphone,
  Database,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/utils";

const iconMap: Record<string, LucideIcon> = {
  Palette,
  Code2,
  PenTool,
  Video,
  GraduationCap,
  Megaphone,
  Database,
};

interface CategoryCardProps {
  label: string;
  value: string;
  iconName: string;
  subtitle?: string;
  featured?: boolean;
  className?: string;
}

export function CategoryCard({
  label,
  value,
  iconName,
  subtitle,
  featured = false,
  className,
}: CategoryCardProps) {
  const Icon = iconMap[iconName] ?? Code2;

  return (
    <Link
      to={`/gigs?category=${encodeURIComponent(label)}`}
      data-category={value}
      className={cn(
        "card-hover p-5 flex flex-col justify-between gap-4 group",
        featured ? "bg-[#FBE6B2]/55" : "bg-[#FBF6EE]",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="w-11 h-11 rounded-xl bg-[#EDE5FA] border-[1.5px] border-[#2A1B2D] flex items-center justify-center text-[#2A1B2D] group-hover:bg-[#F4B942] transition-colors">
          <Icon className="w-5 h-5 text-[#2A1B2D]" />
        </div>
        <ArrowUpRight className="w-4 h-4 text-[#6E5A72] group-hover:text-[#E4572E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
      </div>
      <div>
        <h3 className="text-lg font-bold text-[#2A1B2D]">{label}</h3>
        {subtitle && (
          <p className="text-xs text-[#4A354E] mt-1 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </Link>
  );
}
