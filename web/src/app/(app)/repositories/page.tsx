import { auth } from "@clerk/nextjs/server";
import { FolderGit2, ServerCrash } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ConnectRepoDialog } from "@/components/repositories/connect-repo-dialog";
import { RepoCard } from "@/components/repositories/repo-card";
import { ensureOrg } from "@/lib/api/orgs";
import { listRepos } from "@/lib/api/repos";

export default async function RepositoriesPage() {
  const session = await auth();
  const token = await session.getToken();

  let repos;
  let orgId;
  try {
    const { org } = await ensureOrg(token);
    orgId = org.id;
    repos = await listRepos(token, org.id);
  } catch {
    return (
      <div>
        <PageHeader
          title="Repositories"
          description="Repositories DriftPatch watches for breaking upstream changes."
        />
        <div className="px-6 py-10 lg:px-10">
          <EmptyState
            icon={ServerCrash}
            title="Can't reach the DriftPatch server"
            description="The dashboard couldn't load your repositories. Check that the server is running and try again."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Repositories"
        description="Repositories DriftPatch watches for breaking upstream changes."
        actions={<ConnectRepoDialog orgId={orgId} />}
      />
      <div className="px-6 py-8 lg:px-10">
        {repos.length === 0 ? (
          <EmptyState
            icon={FolderGit2}
            title="No repositories yet"
            description="Connect a GitHub repository and tell DriftPatch which packages to watch. We'll take it from there."
            action={<ConnectRepoDialog orgId={orgId} />}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {repos.map((repo) => (
              <RepoCard key={repo.id} repo={repo} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
