import type { FastifyInstance } from "fastify";

import { prisma } from "../lib/prisma";
import { requireClerkAuth, requireClerkAuthForStream } from "../middleware/clerkAuth";

const TERMINAL_STATUSES = ["pr_opened", "no_changes", "no_impact", "error"];

const PATCHABLE_FIELDS = [
  "status",
  "changeEventJson",
  "impactReportJson",
  "fixesJson",
  "prUrl",
  "errorMessage",
  "completedAt",
] as const;

export async function scanRoutes(app: FastifyInstance) {
  app.post(
    "/repos/:id/scan",
    { preHandler: requireClerkAuth },
    async (request, reply) => {
      const { id } = request.params as { id: string };

      const repo = await prisma.repo.findUnique({ where: { id } });
      if (!repo) {
        reply.code(404);
        return { error: "Repo not found" };
      }

      const watchedPackages = JSON.parse(repo.watchedPackagesJson);

      const run = await prisma.pipelineRun.create({
        data: { repoId: repo.id, status: "queued" },
      });

      const agentServiceUrl = process.env.AGENT_SERVICE_URL;
      const serverCallbackUrl =
        process.env.SERVER_URL ?? `http://localhost:${process.env.PORT ?? 4000}`;

      fetch(`${agentServiceUrl}/run-pipeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repo: repo.githubRepo,
          watched_packages: watchedPackages,
          run_id: run.id,
          server_callback_url: serverCallbackUrl,
        }),
      }).catch((err) => {
        app.log.error(err, "Failed to trigger agent pipeline");
      });

      return { runId: run.id };
    },
  );

  app.get(
    "/pipeline-runs/org/:orgId",
    { preHandler: requireClerkAuth },
    async (request) => {
      const { orgId } = request.params as { orgId: string };

      return prisma.pipelineRun.findMany({
        where: { repo: { orgId } },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          repo: { select: { name: true, githubRepo: true } },
        },
      });
    },
  );

  app.get(
    "/pipeline-runs/:repoId",
    { preHandler: requireClerkAuth },
    async (request) => {
      const { repoId } = request.params as { repoId: string };

      return prisma.pipelineRun.findMany({
        where: { repoId },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
    },
  );

  app.get(
    "/pipeline-runs/detail/:runId",
    { preHandler: requireClerkAuth },
    async (request, reply) => {
      const { runId } = request.params as { runId: string };

      const run = await prisma.pipelineRun.findUnique({ where: { id: runId } });
      if (!run) {
        reply.code(404);
        return { error: "Pipeline run not found" };
      }

      return run;
    },
  );

  app.patch("/pipeline-runs/:runId", async (request, reply) => {
    const schedulerSecret = request.headers["x-scheduler-secret"];
    if (!schedulerSecret || schedulerSecret !== process.env.SCHEDULER_SECRET) {
      reply.code(401);
      return { error: "Unauthorized" };
    }

    const { runId } = request.params as { runId: string };
    const body = (request.body ?? {}) as Record<string, unknown>;

    const data: Record<string, unknown> = {};
    for (const field of PATCHABLE_FIELDS) {
      if (field in body) {
        data[field] = field === "completedAt" ? new Date(body[field] as string) : body[field];
      }
    }

    const run = await prisma.pipelineRun.update({
      where: { id: runId },
      data,
    });

    return run;
  });

  app.get("/pipeline-runs/:runId/stream", { preHandler: requireClerkAuthForStream }, async (request, reply) => {
    const { runId } = request.params as { runId: string };

    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });

    const interval = setInterval(async () => {
      const run = await prisma.pipelineRun.findUnique({ where: { id: runId } });

      if (!run) {
        clearInterval(interval);
        reply.raw.end();
        return;
      }

      reply.raw.write(`data: ${JSON.stringify(run)}\n\n`);

      if (TERMINAL_STATUSES.includes(run.status)) {
        clearInterval(interval);
        reply.raw.end();
      }
    }, 2000);

    request.raw.on("close", () => {
      clearInterval(interval);
    });

    return reply;
  });
}
