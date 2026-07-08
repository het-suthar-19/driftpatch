"use client";

import { useAuth } from "@clerk/nextjs";
import { useSearchParams } from "next/navigation";
import { Workflow } from "lucide-react";
import { useEffect, useState } from "react";

import { DiffViewer } from "@/components/DiffViewer";
import { EmptyState } from "@/components/empty-state";
import { PipelineView } from "@/components/PipelineView";
import { RunResultSummary } from "@/components/repositories/run-result-summary";
import { RunStatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getPipelineRun } from "@/lib/api/pipeline-runs";
import type { Fix, PipelineRun } from "@/lib/api/types";
import { formatRelativeTime, parseJson } from "@/lib/utils";

export function RunDetailPanel({ runs }: { runs: PipelineRun[] }) {
  const { getToken } = useAuth();
  const searchParams = useSearchParams();
  const selectedRunId = searchParams.get("run") ?? runs[0]?.id ?? null;

  const [run, setRun] = useState<PipelineRun | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!selectedRunId) {
        setRun(null);
        return;
      }

      setIsLoading(true);
      const token = await getToken();
      const fetchedRun = await getPipelineRun(token, selectedRunId);
      if (!cancelled) {
        setRun(fetchedRun);
        setIsLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [selectedRunId, getToken]);

  if (runs.length === 0) {
    return (
      <EmptyState
        icon={Workflow}
        title="No runs yet"
        description="Once a scan starts, you'll see each agent stage complete here in real time."
      />
    );
  }

  if (isLoading || !run) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const fixes = parseJson<Fix[]>(run.fixesJson);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <RunStatusBadge status={run.status} />
        <span className="text-xs text-muted-foreground">
          Started {formatRelativeTime(run.createdAt)}
        </span>
      </div>

      <PipelineView
        key={run.id}
        runId={run.id}
        initialStatus={run.status}
        initialPrUrl={run.prUrl ?? undefined}
      />

      <RunResultSummary run={run} />

      {run.status === "pr_opened" && fixes && fixes.length > 0 ? (
        <DiffViewer fixes={fixes} />
      ) : null}
    </div>
  );
}
