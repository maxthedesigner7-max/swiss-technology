import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { processEmailQueue } from "@/lib/email-queue";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [pending, sent, failed, recent] = await Promise.all([
    prisma.queuedEmail.count({ where: { status: "pending" } }),
    prisma.queuedEmail.count({ where: { status: "sent" } }),
    prisma.queuedEmail.count({ where: { status: "failed" } }),
    prisma.queuedEmail.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        to: true,
        subject: true,
        status: true,
        attempts: true,
        lastError: true,
        createdAt: true,
        sentAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    stats: { pending, sent, failed },
    recent,
  });
}

export async function POST() {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await processEmailQueue(25, 3);
  return NextResponse.json({ ok: true, ...result });
}
