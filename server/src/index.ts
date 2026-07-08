/// <reference path="./types/fastify.d.ts" />
import "dotenv/config";

import { clerkPlugin } from "@clerk/fastify";
import cors from "@fastify/cors";
import Fastify from "fastify";

import { orgRoutes } from "./routes/orgs";
import { repoRoutes } from "./routes/repos";
import { scanRoutes } from "./routes/scans";

const DATABASE_URL = process.env.DATABASE_URL;
const WEB_URL = process.env.WEB_URL ?? "http://localhost:3000";

const app = Fastify({ logger: true });

async function main() {
  if (!DATABASE_URL) {
    app.log.warn("DATABASE_URL is not set");
  }

  await app.register(cors, {
    origin: WEB_URL,
  });

  await app.register(clerkPlugin, {
    secretKey: process.env.CLERK_SECRET_KEY,
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
  });

  app.get("/health", async () => {
    return { status: "ok" };
  });

  await app.register(orgRoutes);
  await app.register(repoRoutes);
  await app.register(scanRoutes);

  const port = Number(process.env.PORT ?? 4000);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((err) => {
  app.log.error(err);
  process.exit(1);
});
