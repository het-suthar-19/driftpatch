import { Prisma } from "@prisma/client";
import type { FastifyInstance } from "fastify";

import { prisma } from "../lib/prisma";
import { requireClerkAuth } from "../middleware/clerkAuth";

interface WatchedPackage {
  name: string;
  source: string;
  lastKnownVersion: string;
}

interface CreateRepoBody {
  orgId: string;
  name: string;
  githubRepo: string;
  watchedPackages: WatchedPackage[];
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

async function computeHealthScore(repoId: string): Promise<number> {
  const since = new Date(Date.now() - THIRTY_DAYS_MS);
  const recentRuns = await prisma.pipelineRun.findMany({
    where: { repoId, createdAt: { gte: since } },
  });

  let healthScore = 100;
  for (const run of recentRuns) {
    if (run.status === "error") healthScore -= 15;
    if (run.prUrl) healthScore -= 10;
  }
  return Math.max(0, healthScore);
}

export async function repoRoutes(app: FastifyInstance) {
  app.post(
    "/repos",
    { preHandler: requireClerkAuth },
    async (request, reply) => {
      const body = request.body as CreateRepoBody;

      try {
        return await prisma.repo.create({
          data: {
            orgId: body.orgId,
            name: body.name,
            githubRepo: body.githubRepo,
            watchedPackagesJson: JSON.stringify(body.watchedPackages ?? []),
          },
        });
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
          reply.code(409);
          return { error: `${body.githubRepo} is already connected` };
        }
        throw e;
      }
    },
  );

  app.get(
    "/repos/:orgId",
    { preHandler: requireClerkAuth },
    async (request) => {
      const { orgId } = request.params as { orgId: string };

      const repos = await prisma.repo.findMany({
        where: { orgId },
        include: {
          runs: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });

      return Promise.all(
        repos.map(async (repo) => {
          const { runs, ...rest } = repo;
          return {
            ...rest,
            latestRun: runs[0] ?? null,
            healthScore: await computeHealthScore(repo.id),
          };
        }),
      );
    },
  );

  app.get(
    "/repos/detail/:id",
    { preHandler: requireClerkAuth },
    async (request, reply) => {
      const { id } = request.params as { id: string };

      const repo = await prisma.repo.findUnique({
        where: { id },
        include: {
          runs: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      });

      if (!repo) {
        reply.code(404);
        return { error: "Repo not found" };
      }

      const { runs, ...rest } = repo;
      return {
        ...rest,
        latestRun: runs[0] ?? null,
        healthScore: await computeHealthScore(repo.id),
      };
    },
  );

  app.delete(
    "/repos/:id",
    { preHandler: requireClerkAuth },
    async (request) => {
      const { id } = request.params as { id: string };

      await prisma.pipelineRun.deleteMany({ where: { repoId: id } });
      await prisma.repo.delete({ where: { id } });

      return { success: true };
    },
  );
}
