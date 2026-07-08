"use client";

import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";

import { HealthScore } from "@/components/repositories/health-score";
import { RepoCardMenu } from "@/components/repositories/repo-card-menu";
import { Button } from "@/components/ui/button";
import { scanRepo } from "@/lib/api/pipeline-runs";
import type { RepoWithHealth } from "@/lib/api/types";

export function RepoDetailHeader({ repo }: { repo: RepoWithHealth }) {
  const { getToken } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleScan() {
    setError(null);
    startTransition(async () => {
      try {
        const token = await getToken();
        const { runId } = await scanRepo(token, repo.id);
        router.push(`/repositories/${repo.id}?run=${runId}`);
        router.refresh();
      } catch {
        setError("Couldn't start a scan. Check that the agent service is running.");
      }
    });
  }

  return (
    <div className="border-b border-border px-6 py-6 lg:px-10 lg:py-8">
      <Link
        href="/repositories"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" strokeWidth={1.75} />
        Repositories
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {repo.name}
          </h1>
          <a
            href={`https://github.com/${repo.githubRepo}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 font-mono text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {repo.githubRepo}
            <ExternalLink className="size-3" strokeWidth={1.75} />
          </a>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <HealthScore score={repo.healthScore} scanned={Boolean(repo.lastScannedAt)} />
          <Button variant="secondary" onClick={handleScan} disabled={isPending}>
            <RefreshCw className={`size-4 ${isPending ? "animate-spin" : ""}`} strokeWidth={1.75} />
            {isPending ? "Starting…" : "Scan now"}
          </Button>
          <RepoCardMenu
            repoId={repo.id}
            repoName={repo.name}
            githubRepo={repo.githubRepo}
            triggerClassName=""
            onDeleted={() => router.push("/repositories")}
          />
        </div>
      </div>

      {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
