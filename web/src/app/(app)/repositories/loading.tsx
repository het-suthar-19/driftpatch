import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { RepoCardSkeleton } from "@/components/repositories/repo-card-skeleton";

export default function RepositoriesLoading() {
  return (
    <div>
      <PageHeader
        title="Repositories"
        description="Repositories DriftPatch watches for breaking upstream changes."
        actions={<Button disabled>Connect a repository</Button>}
      />
      <div className="grid grid-cols-1 gap-5 px-6 py-8 md:grid-cols-2 lg:px-10 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <RepoCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
