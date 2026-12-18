import { cn } from "../../lib/utils";

const spinnerSizes = {
  sm: "w-4 h-4 border-2",
  md: "w-6 h-6 border-2",
  lg: "w-10 h-10 border-[3px]",
  xl: "w-16 h-16 border-4",
} as const;

export function Spinner({
  size = "md",
  className,
}: {
  size?: keyof typeof spinnerSizes;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-full border-[#D8CBB8] border-t-[#E4572E] animate-spin",
        spinnerSizes[size],
        className
      )}
    />
  );
}

export function PageLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#F4ECE1] z-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[#E4572E] border-[1.5px] border-[#2A1B2D] shadow-[3px_3px_0px_#2A1B2D] flex items-center justify-center">
          <span className="text-lg font-extrabold text-[#FBF6EE] font-[var(--font-display)]">
            CG
          </span>
        </div>
        <Spinner size="lg" />
        <p className="text-sm text-[#4A354E] font-medium">Loading CampusGig...</p>
      </div>
    </div>
  );
}
