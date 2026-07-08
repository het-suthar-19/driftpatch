import { apiFetch } from "@/lib/api";
import type { PipelineRun, PipelineRunWithRepo } from "@/lib/api/types";

export async function listPipelineRuns(
  token: string | null,
  repoId: string,
): Promise<PipelineRun[]> {
  return apiFetch(`/pipeline-runs/${repoId}`, { token });
}

export async function listOrgPipelineRuns(
  token: string | null,
  orgId: string,
): Promise<PipelineRunWithRepo[]> {
  return apiFetch(`/pipeline-runs/org/${orgId}`, { token });
}

export async function getPipelineRun(
  token: string | null,
  runId: string,
): Promise<PipelineRun> {
  return apiFetch(`/pipeline-runs/detail/${runId}`, { token });
}

export async function scanRepo(
  token: string | null,
  repoId: string,
): Promise<{ runId: string }> {
  return apiFetch(`/repos/${repoId}/scan`, { method: "POST", token });
}
