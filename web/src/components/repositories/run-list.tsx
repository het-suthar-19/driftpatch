"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Workflow } from "lucide-react";

import { RunStatusBadge } from "@/components/status-badge";
import type { ChangeEvent, PipelineRun } from "@/lib/api/types";
import { cn, formatRelativeTime, parseJson } from "@/lib/utils";

export function RunList({ runs }: { runs: PipelineRun[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedRunId = searchParams.get("run") ?? runs[0]?.id;

  if (runs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
        <Workflow className="size-4 text-muted-foreground" strokeWidth={1.75} />
        <p className="text-xs text-muted-foreground">No runs yet</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-border">
      {runs.map((run) => {
        const isSelected = run.id === selectedRunId;
        const changeEvent = parseJson<ChangeEvent>(run.changeEventJson);

        return (
          <Link
            key={run.id}
            href={`${pathname}?run=${run.id}`}
            scroll={false}
            aria-current={isSelected ? "true" : undefined}
            className={cn(
              "relative flex flex-col gap-1.5 px-4 py-3 text-sm transition-colors",
              isSelected ? "bg-accent" : "hover:bg-accent/60",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-full bg-brand transition-opacity duration-150",
                isSelected ? "opacity-100" : "opacity-0",
              )}
            />
            <RunStatusBadge status={run.status} />
            {changeEvent ? (
              <div className="truncate font-mono text-xs text-muted-foreground">
                {changeEvent.package} · {changeEvent.old_version} → {changeEvent.new_version}
              </div>
            ) : null}
            <div className="text-xs text-muted-foreground">
              {formatRelativeTime(run.createdAt)}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
