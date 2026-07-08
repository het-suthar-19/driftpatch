import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { ServerCrash, Workflow } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RunStatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ensureOrg } from "@/lib/api/orgs";
import { listOrgPipelineRuns } from "@/lib/api/pipeline-runs";
import type { ChangeEvent } from "@/lib/api/types";
import { formatRelativeTime, parseJson } from "@/lib/utils";

export default async function PipelineRunsPage() {
  const session = await auth();
  const token = await session.getToken();

  let runs;
  try {
    const { org } = await ensureOrg(token);
    runs = await listOrgPipelineRuns(token, org.id);
  } catch {
    return (
      <div>
        <PageHeader
          title="Pipeline runs"
          description="Every Watcher → Impact → Fix → Verify → PR run, across all repositories."
        />
        <div className="px-6 py-10 lg:px-10">
          <EmptyState
            icon={ServerCrash}
            title="Can't reach the DriftPatch server"
            description="Check that the server is running and try again."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Pipeline runs"
        description="Every Watcher → Impact → Fix → Verify → PR run, across all repositories."
      />
      <div className="px-6 py-8 lg:px-10">
        {runs.length === 0 ? (
          <EmptyState
            icon={Workflow}
            title="No pipeline runs yet"
            description="Runs will appear here once a repository scan starts — you'll see each agent stage complete in real time."
          />
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Repository</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Started</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => {
                  const changeEvent = parseJson<ChangeEvent>(run.changeEventJson);

                  return (
                    <TableRow key={run.id}>
                      <TableCell>
                        <Link
                          href={`/repositories/${run.repoId}?run=${run.id}`}
                          className="font-medium text-foreground hover:underline"
                        >
                          {run.repo.name}
                        </Link>
                        <div className="font-mono text-xs text-muted-foreground">
                          {run.repo.githubRepo}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {changeEvent
                          ? `${changeEvent.package} ${changeEvent.old_version} → ${changeEvent.new_version}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <RunStatusBadge status={run.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatRelativeTime(run.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
