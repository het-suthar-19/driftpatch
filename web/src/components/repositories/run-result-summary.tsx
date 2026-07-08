import { FileWarning } from "lucide-react";

import type { ChangeEvent, PipelineRun } from "@/lib/api/types";
import { parseJson } from "@/lib/utils";

/** Copy for terminal statuses that are normal, expected outcomes rather than
 * missing data — "no changes found" isn't the same thing as "we lost the
 * details," and the copy should say which one actually happened. */
const NO_DETAIL_COPY: Record<string, string> = {
  no_changes: "DriftPatch checked this repository's watched packages and found no breaking changes.",
  no_impact: "A change was detected upstream, but no matching call sites were found in this repository.",
  queued: "This run hasn't started yet.",
};

/** The upstream-change summary card. PR/error banners live in PipelineView,
 * and file diffs live in DiffViewer — this only covers "what changed." */
export function RunResultSummary({ run }: { run: PipelineRun }) {
  const changeEvent = parseJson<ChangeEvent>(run.changeEventJson);

  if (changeEvent) {
    return (
      <div className="rounded-md border border-border p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-foreground">
            {changeEvent.package}
          </h3>
          <span className="font-mono text-xs text-muted-foreground">
            {changeEvent.old_version} → {changeEvent.new_version}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {changeEvent.migration_summary}
        </p>
      </div>
    );
  }

  if (run.status === "error") return null;

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <FileWarning className="size-4 shrink-0" strokeWidth={1.75} />
      {NO_DETAIL_COPY[run.status] ?? "No change details were recorded for this run."}
    </div>
  );
}
