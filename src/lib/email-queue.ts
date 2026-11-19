import "server-only";

import { prisma } from "@/lib/db";
import { mailConfigured, sendMail, type OutgoingMail } from "@/lib/mailer";

export type QueueResult = {
  id: string;
  sent: boolean;
  attempts: number;
  status: "sent" | "pending" | "failed";
};

/**
 * Persists an outgoing email into the queue table and attempts immediate delivery.
 * If SMTP fails, times out, or the worker drops, the email remains safely recorded
 * in the database with status 'pending' and can be retried by the background queue runner.
 */
export async function sendOrQueueMail(mail: OutgoingMail): Promise<QueueResult> {
  const configured = mailConfigured();

  let queued;
  try {
    queued = await prisma.queuedEmail.create({
      data: {
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
        html: mail.html ?? null,
        status: "pending",
        attempts: 0,
      },
    });
  } catch (error) {
    console.error("[email-queue] Failed to persist email to queue", error);
    const sent = await sendMail(mail);
    return { id: "transient", sent, attempts: 1, status: sent ? "sent" : "failed" };
  }

  if (!configured) {
    return { id: queued.id, sent: false, attempts: 0, status: "pending" };
  }

  // Attempt immediate send
  const success = await sendMail(mail);
  if (success) {
    await prisma.queuedEmail
      .update({
        where: { id: queued.id },
        data: {
          status: "sent",
          sentAt: new Date(),
          attempts: 1,
        },
      })
      .catch(() => undefined);

    return { id: queued.id, sent: true, attempts: 1, status: "sent" };
  }

  await prisma.queuedEmail
    .update({
      where: { id: queued.id },
      data: {
        status: "pending",
        attempts: 1,
        lastError: "Failed during initial send attempt",
      },
    })
    .catch(() => undefined);

  return { id: queued.id, sent: false, attempts: 1, status: "pending" };
}

/**
 * Processes up to `limit` pending emails that have attempts < maxAttempts.
 */
export async function processEmailQueue(
  limit = 20,
  maxAttempts = 3,
): Promise<{ processed: number; sent: number; failed: number }> {
  if (!mailConfigured()) {
    return { processed: 0, sent: 0, failed: 0 };
  }

  const items = await prisma.queuedEmail.findMany({
    where: {
      status: "pending",
      attempts: { lt: maxAttempts },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let sent = 0;
  let failed = 0;

  for (const item of items) {
    const success = await sendMail({
      to: item.to,
      subject: item.subject,
      text: item.text,
      html: item.html ?? undefined,
    });

    if (success) {
      sent++;
      await prisma.queuedEmail
        .update({
          where: { id: item.id },
          data: {
            status: "sent",
            sentAt: new Date(),
            attempts: item.attempts + 1,
            lastError: null,
          },
        })
        .catch(() => undefined);
    } else {
      failed++;
      const nextAttempts = item.attempts + 1;
      await prisma.queuedEmail
        .update({
          where: { id: item.id },
          data: {
            attempts: nextAttempts,
            status: nextAttempts >= maxAttempts ? "failed" : "pending",
            lastError: `Send attempt ${nextAttempts} failed`,
          },
        })
        .catch(() => undefined);
    }
  }

  return { processed: items.length, sent, failed };
}
