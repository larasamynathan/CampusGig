export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-[#D8CBB8]/60 rounded-xl ${className}`}
    />
  );
}

export function GigCardSkeleton() {
  return (
    <div className="card overflow-hidden animate-pulse">
      <div className="h-40 bg-[#EFE5D8] border-b-[1.5px] border-[#D8CBB8]" />
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#D8CBB8]" />
          <div className="space-y-1.5 flex-1">
            <div className="h-3 bg-[#D8CBB8] rounded w-1/2" />
            <div className="h-2.5 bg-[#EFE5D8] rounded w-1/3" />
          </div>
        </div>
        <div className="h-4 bg-[#D8CBB8] rounded w-5/6" />
        <div className="h-8 bg-[#EFE5D8] rounded" />
      </div>
      <div className="px-5 py-3.5 border-t-[1.5px] border-[#D8CBB8] bg-[#F4ECE1]/60 flex justify-between">
        <div className="h-4 bg-[#D8CBB8] rounded w-20" />
        <div className="h-7 bg-[#D8CBB8] rounded-xl w-16" />
      </div>
    </div>
  );
}
