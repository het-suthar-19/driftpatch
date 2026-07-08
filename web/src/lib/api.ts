export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  /** Clerk session token. Pass `await getToken()` (client) or `await auth().getToken()` (server). */
  token?: string | null;
  body?: unknown;
}

/**
 * Thin fetch wrapper around the DriftPatch server API. Deliberately has no
 * Clerk import of its own — callers fetch their own token and pass it in, so
 * this works the same from server components, client components, and route
 * handlers.
 */
export async function apiFetch<T>(
  path: string,
  { token, body, headers, ...rest }: ApiFetchOptions = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiError(response.status, payload?.error ?? response.statusText);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
