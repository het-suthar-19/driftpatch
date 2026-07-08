import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RepoDetailHeader } from "@/components/repositories/repo-detail-header";
import { RunDetailPanel } from "@/components/repositories/run-detail-panel";
import { RunList } from "@/components/repositories/run-list";
import { getRepo } from "@/lib/api/repos";
import { listPipelineRuns } from "@/lib/api/pipeline-runs";

export default async function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const token = await session.getToken();

  const repo = await getRepo(token, id);
  if (!repo) {
    notFound();
  }

  const runs = await listPipelineRuns(token, id);

  return (
    <div className="flex h-full flex-col">
      <RepoDetailHeader repo={repo} />
      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        <aside className="shrink-0 overflow-y-auto border-b border-border lg:w-72 lg:border-b-0 lg:border-r">
          <Suspense>
            <RunList runs={runs} />
          </Suspense>
        </aside>
        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <Suspense>
            <RunDetailPanel runs={runs} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
