import type { FastifyInstance } from "fastify";

import { prisma } from "../lib/prisma";
import { requireClerkAuth } from "../middleware/clerkAuth";

interface CreateOrgBody {
  name?: string;
  email?: string;
}

export async function orgRoutes(app: FastifyInstance) {
  app.post(
    "/orgs",
    { preHandler: requireClerkAuth },
    async (request) => {
      const clerkUserId = request.clerkUserId as string;
      const body = (request.body ?? {}) as CreateOrgBody;

      const existingUser = await prisma.user.findUnique({
        where: { clerkId: clerkUserId },
      });

      if (existingUser) {
        const org = await prisma.org.findUnique({
          where: { id: existingUser.orgId },
        });
        return { org, user: existingUser };
      }

      const org = await prisma.org.create({
        data: { name: body.name ?? `${clerkUserId}'s org` },
      });

      const user = await prisma.user.create({
        data: {
          clerkId: clerkUserId,
          orgId: org.id,
          email: body.email ?? "",
        },
      });

      return { org, user };
    },
  );
}
