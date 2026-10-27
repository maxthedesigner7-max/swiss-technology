import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Lightweight health probe for load balancers, uptime checks and deploy
 * scripts. It reports whether the app can reach the database and nothing else.
 */
export async function GET() {
  let database: "ok" | "error" = "ok";

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "error";
  }

  const body = {
    status: database === "ok" ? "ok" : "degraded",
    database,
    uptimeSeconds: Math.round(process.uptime()),
    checkedAt: new Date().toISOString(),
  };

  return Response.json(body, {
    status: database === "ok" ? 200 : 503,
    headers: { "cache-control": "no-store" },
  });
}
