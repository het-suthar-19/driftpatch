import { Skeleton } from "@/components/ui/skeleton";

export function RepoCardSkeleton() {
  return (
    <div className="flex flex-col justify-between gap-5 rounded-md border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Skeleton className="h-7 w-10" />
          <Skeleton className="h-2.5 w-8" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-3 w-24" />
      </div>

      <div className="flex gap-1.5 border-t border-border pt-4">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-14" />
      </div>
    </div>
  );
}
