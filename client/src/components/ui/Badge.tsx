import * as React from "react";
import { cn } from "../../lib/utils";

// Map all semantic & legacy variant keys strictly to the CampusGig warm editorial palette
const variants = {
  coral: "badge-coral",
  marigold: "badge-marigold",
  lilac: "badge-lilac",
  plum: "badge-plum",
  sand: "badge-sand",
  // Legacy keys mapped cleanly to editorial tokens (no navy/green/teal)
  blue: "badge-lilac",
  teal: "badge-marigold",
  green: "badge-marigold",
  yellow: "badge-marigold",
  red: "badge-coral",
  slate: "badge-sand",
  navy: "badge-plum",
  verified: "badge-marigold",
  purple: "badge-lilac",
  orange: "badge-coral",
} as const;

export type BadgeVariant = keyof typeof variants;

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  children,
  variant = "sand",
  className,
  ...props
}: BadgeProps) {
  return (
    <span className={cn("badge", variants[variant], className)} {...props}>
      {children}
    </span>
  );
}
