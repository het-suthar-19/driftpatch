export interface Org {
  id: string;
  name: string;
  createdAt: string;
}

export interface User {
  id: string;
  clerkId: string;
  orgId: string;
  email: string;
  createdAt: string;
}

export interface PipelineRun {
  id: string;
  repoId: string;
  status: string;
  changeEventJson: string | null;
  impactReportJson: string | null;
  fixesJson: string | null;
  prUrl: string | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface WatchedPackage {
  name: string;
  source: "pypi" | "npm" | "github";
  lastKnownVersion: string;
  /** Upstream "owner/repo" to check releases for. Required when source is
   * "github" — the Watcher agent has no other way to resolve which repo's
   * releases correspond to this package. */
  repo?: string;
}

export interface Repo {
  id: string;
  orgId: string;
  name: string;
  githubRepo: string;
  watchedPackagesJson: string;
  lastScannedAt: string | null;
}

export interface RepoWithHealth extends Repo {
  latestRun: PipelineRun | null;
  healthScore: number;
}

export interface PipelineRunWithRepo extends PipelineRun {
  repo: { name: string; githubRepo: string };
}

/** Parsed shape of PipelineRun.changeEventJson — set by the Watcher agent. */
export interface ChangeEvent {
  package: string;
  old_version: string;
  new_version: string;
  source: string;
  is_breaking: boolean;
  deprecated_patterns: string[];
  new_patterns: string[];
  migration_summary: string;
}

/** Parsed shape of PipelineRun.fixesJson — one entry per file the Fix agent rewrote. */
export interface Fix {
  file: string;
  original_content: string;
  updated_content: string;
  changes_made: string;
}

/** Parsed shape of PipelineRun.impactReportJson — set by the Impact Analysis agent. */
export interface ImpactReport {
  total_files_affected: number;
  affected_files: {
    file: string;
    affected_lines: { line_number: number; current_code: string; needs_change: string }[];
    overall_assessment: string;
  }[];
  change_event: ChangeEvent;
}

const TERMINAL_RUN_STATUSES = ["pr_opened", "no_changes", "no_impact", "error"];

export function isTerminalRunStatus(status: string): boolean {
  return TERMINAL_RUN_STATUSES.includes(status);
}
