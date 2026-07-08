import Link from "next/link";

import { RepoCardMenu } from "@/components/repositories/repo-card-menu";
import { HealthScore } from "@/components/repositories/health-score";
import { RunStatusBadge } from "@/components/status-badge";
import type { RepoWithHealth, WatchedPackage } from "@/lib/api/types";
import { formatRelativeTime } from "@/lib/utils";

function parseWatchedPackages(json: string): WatchedPackage[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function RepoCard({ repo }: { repo: RepoWithHealth }) {
  const packages = parseWatchedPackages(repo.watchedPackagesJson);

  return (
    <div className="group/repo-card relative flex flex-col justify-between gap-5 rounded-md border border-border bg-card p-5 transition-colors hover:border-border-strong">
      <Link
        href={`/repositories/${repo.id}`}
        className="absolute inset-0"
        aria-label={`View ${repo.name}`}
      />

      <div className="absolute right-3 top-3 z-10">
        <RepoCardMenu
          repoId={repo.id}
          repoName={repo.name}
          githubRepo={repo.githubRepo}
        />
      </div>

      <div className="flex items-start justify-between gap-4 pr-8">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">
            {repo.name}
          </h3>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {repo.githubRepo}
          </p>
        </div>
        <HealthScore score={repo.healthScore} scanned={Boolean(repo.lastScannedAt)} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <RunStatusBadge status={repo.latestRun?.status ?? null} />
        <span className="shrink-0 text-xs text-muted-foreground">
          {repo.lastScannedAt
            ? `Scanned ${formatRelativeTime(repo.lastScannedAt)}`
            : "Never scanned"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-4">
        {packages.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            No packages watched yet
          </span>
        ) : (
          <>
            {packages.slice(0, 3).map((pkg) => (
              <span
                key={pkg.name}
                className="rounded-sm bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
              >
                {pkg.name}
                <span className="text-muted-foreground/60">@{pkg.lastKnownVersion}</span>
              </span>
            ))}
            {packages.length > 3 ? (
              <span className="text-[11px] text-muted-foreground">
                +{packages.length - 3} more
              </span>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
