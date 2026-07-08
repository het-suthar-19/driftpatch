import { apiFetch } from "@/lib/api";
import type { Org, User } from "@/lib/api/types";

/** Creates the caller's org on first sign-in, or returns their existing one. */
export async function ensureOrg(
  token: string | null,
): Promise<{ org: Org; user: User }> {
  return apiFetch("/orgs", { method: "POST", token, body: {} });
}
