import { Skeleton } from "@/components/ui/skeleton";

export default function RepositoryDetailLoading() {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-6 py-6 lg:px-10 lg:py-8">
        <Skeleton className="mb-4 h-4 w-24" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-9 w-14" />
        </div>
      </div>
      <div className="flex flex-1 flex-col lg:flex-row">
        <div className="shrink-0 space-y-1 border-b border-border p-4 lg:w-72 lg:border-b-0 lg:border-r">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
        <div className="flex-1 space-y-4 p-6 lg:p-10">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    </div>
  );
}
