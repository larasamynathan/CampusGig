import * as React from "react";
import { cn, getInitials } from "../../lib/utils";

const sizes = {
  xs: "w-6 h-6 text-2xs",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-xl",
  "2xl": "w-20 h-20 text-2xl",
} as const;

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string | null;
  name?: string;
  size?: keyof typeof sizes;
}

export function Avatar({
  src,
  name,
  size = "md",
  className,
  ...props
}: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name ?? "User avatar"}
        className={cn(
          "rounded-full object-cover border-[1.5px] border-[#2A1B2D] shrink-0",
          sizes[size],
          className
        )}
      />
    );
  }
  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold shrink-0 border-[1.5px] border-[#2A1B2D]",
        "bg-[#CDB8F0] text-[#2A1B2D]",
        sizes[size],
        className
      )}
      {...props}
    >
      {getInitials(name)}
    </div>
  );
}
