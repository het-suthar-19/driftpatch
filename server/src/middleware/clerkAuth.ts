import { getAuth } from "@clerk/fastify";
import type { FastifyReply, FastifyRequest } from "fastify";

export async function requireClerkAuth(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    reply.code(401).send({ error: "Unauthorized — missing Bearer token" });
    return reply;
  }

  const auth = getAuth(request);
  if (!auth?.userId) {
    reply.code(401).send({ error: "Unauthorized — invalid token" });
    return reply;
  }

  request.clerkUserId = auth.userId;
}

/**
 * Same check as requireClerkAuth, but also accepts the token as a `?token=`
 * query param. Scoped to the SSE stream route only — browsers' EventSource
 * can't set an Authorization header, and this is the accepted workaround for
 * that platform limitation. Not used anywhere else: query-string tokens get
 * logged by proxies/access logs, so this acceptance is deliberately narrow.
 */
export async function requireClerkAuthForStream(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { token } = request.query as { token?: string };
  if (!request.headers.authorization && token) {
    request.headers.authorization = `Bearer ${token}`;
  }

  return requireClerkAuth(request, reply);
}
