"use client";

import { useAuth } from "@clerk/nextjs";
import {
  AlertTriangle,
  CheckCircle,
  ExternalLink,
  GitFork,
  GitPullRequest,
  Info,
  Search,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { API_URL } from "@/lib/api";
import type { ChangeEvent, Fix, ImpactReport } from "@/lib/api/types";
import { parseJson } from "@/lib/utils";

interface PipelineRunEvent {
  status: string;
  changeEventJson: string | null;
  impactReportJson: string | null;
  fixesJson: string | null;
  prUrl: string | null;
  errorMessage: string | null;
}

interface Stage {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Status strings (or prefixes — the server sends "{node}_completed") that
   * mean the pipeline has reached this stage. */
  matches: string[];
}

const STAGES: Stage[] = [
  { key: "watch", label: "Watch", icon: Search, matches: ["watch_node"] },
  { key: "analyze", label: "Analyze", icon: GitFork, matches: ["clone_node", "analyze_node"] },
  { key: "fix", label: "Fix", icon: Wrench, matches: ["fix_node"] },
  { key: "verify", label: "Verify", icon: CheckCircle, matches: ["verify_node"] },
  { key: "publish", label: "Publish", icon: GitPullRequest, matches: ["publish_node", "pr_opened"] },
];

const TERMINAL_STATUSES = ["pr_opened", "no_changes", "no_impact", "error"];

function stageIndexForStatus(status: string): number {
  if (status === "queued") return 0;
  const index = STAGES.findIndex((stage) =>
    stage.matches.some((match) => status.startsWith(match)),
  );
  return index === -1 ? 0 : index;
}

export function PipelineView({
  runId,
  initialStatus,
  initialPrUrl,
}: {
  runId: string;
  initialStatus: string;
  initialPrUrl?: string;
}) {
  const { getToken } = useAuth();
  const [status, setStatus] = useState(initialStatus);
  const [prUrl, setPrUrl] = useState<string | null>(initialPrUrl ?? null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [changeEventJson, setChangeEventJson] = useState<string | null>(null);
  const [impactReportJson, setImpactReportJson] = useState<string | null>(null);
  const [fixesJson, setFixesJson] = useState<string | null>(null);

  // Remembers the last non-error stage reached, so an "error" status (which
  // doesn't say which node failed) can still highlight the right stage.
  // Derived during render (React's documented "adjusting state when a prop
  // changes" pattern) rather than in an effect, to avoid an extra render pass.
  const [prevStatus, setPrevStatus] = useState(status);
  const [lastActiveStage, setLastActiveStage] = useState(0);
  if (status !== prevStatus) {
    setPrevStatus(status);
    if (status !== "error") {
      setLastActiveStage(stageIndexForStatus(status));
    }
  }

  useEffect(() => {
    if (TERMINAL_STATUSES.includes(initialStatus)) return;

    let eventSource: EventSource | undefined;
    let cancelled = false;

    async function connect() {
      const token = await getToken();
      if (cancelled) return;

      eventSource = new EventSource(
        `${API_URL}/pipeline-runs/${runId}/stream?token=${token ?? ""}`,
      );

      eventSource.onmessage = (event) => {
        const run: PipelineRunEvent = JSON.parse(event.data);
        setStatus(run.status);
        setPrUrl(run.prUrl);
        setErrorMessage(run.errorMessage);
        setChangeEventJson(run.changeEventJson);
        setImpactReportJson(run.impactReportJson);
        setFixesJson(run.fixesJson);

        if (TERMINAL_STATUSES.includes(run.status)) {
          eventSource?.close();
        }
      };

      eventSource.onerror = () => {
        eventSource?.close();
      };
    }

    connect();

    return () => {
      cancelled = true;
      eventSource?.close();
    };
  }, [runId, initialStatus, getToken]);

  const currentStageIndex = stageIndexForStatus(status);
  const erroredStageIndex = status === "error" ? lastActiveStage : -1;
  const isPipelineComplete = status === "pr_opened";

  const changeEvent = parseJson<ChangeEvent>(changeEventJson);
  const impactReport = parseJson<ImpactReport>(impactReportJson);
  const fixes = parseJson<Fix[]>(fixesJson);

  function resultTextFor(stageIndex: number): string | null {
    if (stageIndex === 0 && currentStageIndex > 0 && changeEvent) {
      return `${changeEvent.package} ${changeEvent.old_version} → ${changeEvent.new_version}`;
    }
    if (stageIndex === 1 && currentStageIndex > 1 && impactReport) {
      const count = impactReport.total_files_affected;
      return `${count} file${count === 1 ? "" : "s"} found`;
    }
    if (stageIndex === 2 && currentStageIndex > 2 && fixes) {
      return `${fixes.length} fix${fixes.length === 1 ? "" : "es"} generated`;
    }
    if (stageIndex === 3 && currentStageIndex > 3) {
      return "Tests passed";
    }
    if (stageIndex === 4 && isPipelineComplete) {
      return "PR opened";
    }
    return null;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {STAGES.map((stage, index) => {
          const Icon = stage.icon;
          const isDone = index < currentStageIndex || (erroredStageIndex >= 0 && index < erroredStageIndex);
          const isErrored = index === erroredStageIndex;
          const isActive = !isErrored && index === currentStageIndex && !TERMINAL_STATUSES.includes(status);
          const resultText = resultTextFor(index);

          return (
            <div key={stage.key} className="relative flex flex-1 flex-col items-center gap-2 text-center">
              {index > 0 ? (
                <span
                  aria-hidden
                  className={
                    "absolute top-[19px] right-1/2 hidden h-0.5 w-full sm:block " +
                    (index <= currentStageIndex || (erroredStageIndex >= 0 && index <= erroredStageIndex)
                      ? "bg-green-500"
                      : "bg-gray-200 dark:bg-gray-700")
                  }
                />
              ) : null}

              <div className="relative z-10 flex size-10 items-center justify-center">
                {isActive ? (
                  <span className="absolute inset-0 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                ) : null}
                <div
                  className={
                    "flex size-8 items-center justify-center rounded-full " +
                    (isErrored
                      ? "bg-red-500 text-white"
                      : isDone
                        ? "bg-green-500 text-white"
                        : isActive
                          ? "bg-white text-indigo-500 dark:bg-gray-900"
                          : "bg-gray-200 text-gray-400 dark:bg-gray-700 dark:text-gray-500")
                  }
                >
                  {isErrored ? (
                    <X className="size-4" strokeWidth={2.5} />
                  ) : isDone ? (
                    <CheckCircle className="size-4" strokeWidth={2.5} />
                  ) : (
                    <Icon className="size-4" strokeWidth={1.75} />
                  )}
                </div>
              </div>

              <span className="text-xs font-medium text-foreground">{stage.label}</span>
              {resultText ? (
                <span className="text-[11px] text-muted-foreground">{resultText}</span>
              ) : null}
            </div>
          );
        })}
      </div>

      {status === "pr_opened" && prUrl ? (
        <div className="flex flex-col items-center gap-4 rounded-md border border-green-200 bg-green-50 p-6 text-center dark:border-green-900 dark:bg-green-950">
          <div className="text-lg font-semibold text-green-700 dark:text-green-400">
            ✓ Pull Request Opened
          </div>
          <a
            href={prUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
          >
            View Pull Request
            <ExternalLink className="size-4" strokeWidth={1.75} />
          </a>
        </div>
      ) : null}

      {status === "no_changes" ? (
        <div className="flex items-center gap-3 rounded-md border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
          <Info className="size-4 shrink-0" strokeWidth={1.75} />
          No breaking changes detected in this scan.
        </div>
      ) : null}

      {status === "no_impact" ? (
        <div className="flex items-center gap-3 rounded-md border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
          <Info className="size-4 shrink-0" strokeWidth={1.75} />
          Breaking change found but no affected code in this repository.
        </div>
      ) : null}

      {status === "error" ? (
        <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          {errorMessage ?? "The pipeline failed and didn't record a specific error message."}
        </div>
      ) : null}
    </div>
  );
}
