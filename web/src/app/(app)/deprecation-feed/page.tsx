import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { RadioTower, ServerCrash } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { ensureOrg } from "@/lib/api/orgs";
import { listOrgPipelineRuns } from "@/lib/api/pipeline-runs";
import type { ChangeEvent } from "@/lib/api/types";
import { cn, formatRelativeTime, parseJson } from "@/lib/utils";

export default async function DeprecationFeedPage() {
  const session = await auth();
  const token = await session.getToken();

  let items;
  try {
    const { org } = await ensureOrg(token);
    const runs = await listOrgPipelineRuns(token, org.id);
    items = runs
      .map((run) => ({ run, changeEvent: parseJson<ChangeEvent>(run.changeEventJson) }))
      .filter(
        (item): item is { run: (typeof runs)[number]; changeEvent: ChangeEvent } =>
          item.changeEvent !== null,
      );
  } catch {
    return (
      <div>
        <PageHeader
          title="Deprecation feed"
          description="Breaking changes and deprecations the Watcher agent has classified."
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
        title="Deprecation feed"
        description="Breaking changes and deprecations the Watcher agent has classified."
      />
      <div className="px-6 py-8 lg:px-10">
        {items.length === 0 ? (
          <EmptyState
            icon={RadioTower}
            title="No deprecations detected yet"
            description="DriftPatch will surface breaking changes here as soon as the Watcher agent finds one in a package you're tracking."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map(({ run, changeEvent }) => (
              <div key={run.id} className="rounded-md border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {changeEvent.package}
                      </h3>
                      <Badge
                        className={cn(
                          "border-transparent",
                          changeEvent.is_breaking
                            ? "bg-destructive-subtle text-destructive-subtle-foreground"
                            : "bg-brand-subtle text-brand-subtle-foreground",
                        )}
                      >
                        {changeEvent.is_breaking ? "Breaking" : "Deprecation"}
                      </Badge>
                    </div>
                    <div className="mt-1 font-mono text-xs text-muted-foreground">
                      {changeEvent.old_version} → {changeEvent.new_version}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelativeTime(run.createdAt)}
                  </span>
                </div>

                <p className="mt-3 text-sm text-muted-foreground">
                  {changeEvent.migration_summary}
                </p>

                <Link
                  href={`/repositories/${run.repoId}?run=${run.id}`}
                  className="mt-3 inline-block text-xs font-medium text-brand hover:underline"
                >
                  View in {run.repo.name}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
