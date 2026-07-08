import "fastify";

declare module "fastify" {
  interface FastifyRequest {
    clerkUserId?: string;
  }
}
