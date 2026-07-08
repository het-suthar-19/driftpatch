import { apiFetch } from "@/lib/api";
import type { Repo, RepoWithHealth, WatchedPackage } from "@/lib/api/types";

export async function listRepos(
  token: string | null,
  orgId: string,
): Promise<RepoWithHealth[]> {
  return apiFetch(`/repos/${orgId}`, { token });
}

export interface CreateRepoInput {
  orgId: string;
  name: string;
  githubRepo: string;
  watchedPackages: WatchedPackage[];
}

export async function createRepo(
  token: string | null,
  input: CreateRepoInput,
): Promise<Repo> {
  return apiFetch("/repos", { method: "POST", token, body: input });
}

export async function deleteRepo(token: string | null, repoId: string): Promise<void> {
  await apiFetch(`/repos/${repoId}`, { method: "DELETE", token });
}

/** Returns null (rather than throwing) when the repo doesn't exist, so pages can call notFound(). */
export async function getRepo(
  token: string | null,
  repoId: string,
): Promise<RepoWithHealth | null> {
  try {
    return await apiFetch(`/repos/detail/${repoId}`, { token });
  } catch {
    return null;
  }
}
