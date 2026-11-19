import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock mailer
let mockMailResult = true;
vi.mock("@/lib/mailer", () => ({
  mailConfigured: vi.fn(() => true),
  sendMail: vi.fn(async () => mockMailResult),
}));

// Mock prisma
interface MockQueuedEmail {
  id: string;
  status: string;
  attempts: number;
  createdAt: Date;
  [key: string]: unknown;
}
const mockQueuedEmails: MockQueuedEmail[] = [];
vi.mock("@/lib/db", () => ({
  prisma: {
    queuedEmail: {
      create: vi.fn(async ({ data }) => {
        const item = { id: `email-${mockQueuedEmails.length + 1}`, createdAt: new Date(), attempts: 0, status: "pending", ...data };
        mockQueuedEmails.push(item);
        return item;
      }),
      update: vi.fn(async ({ where, data }) => {
        const idx = mockQueuedEmails.findIndex((e) => e.id === where.id);
        if (idx >= 0) {
          mockQueuedEmails[idx] = { ...mockQueuedEmails[idx], ...data };
          return mockQueuedEmails[idx];
        }
        return null;
      }),
      findMany: vi.fn(async ({ where, take }) => {
        let results = mockQueuedEmails.filter((e) => {
          if (where.status && e.status !== where.status) return false;
          if (where.attempts?.lt && (e.attempts ?? 0) >= where.attempts.lt) return false;
          return true;
        });
        if (take) results = results.slice(0, take);
        return results;
      }),
      count: vi.fn(async ({ where }) => {
        return mockQueuedEmails.filter((e) => !where?.status || e.status === where.status).length;
      }),
    },
  },
}));

import { sendOrQueueMail, processEmailQueue } from "@/lib/email-queue";

describe("email-queue", () => {
  beforeEach(() => {
    mockQueuedEmails.length = 0;
    mockMailResult = true;
  });

  it("persists outgoing email and marks sent when delivery succeeds", async () => {
    mockMailResult = true;
    const result = await sendOrQueueMail({
      to: "customer@example.com",
      subject: "Your Order #SWT-1234",
      text: "Thank you for your order.",
    });

    expect(result.sent).toBe(true);
    expect(result.status).toBe("sent");
    expect(mockQueuedEmails).toHaveLength(1);
    expect(mockQueuedEmails[0].to).toBe("customer@example.com");
    expect(mockQueuedEmails[0].status).toBe("sent");
  });

  it("keeps email pending when immediate SMTP delivery fails", async () => {
    mockMailResult = false;
    const result = await sendOrQueueMail({
      to: "customer@example.com",
      subject: "Your Order #SWT-5678",
      text: "Thank you for your order.",
    });

    expect(result.sent).toBe(false);
    expect(result.status).toBe("pending");
    expect(mockQueuedEmails).toHaveLength(1);
    expect(mockQueuedEmails[0].status).toBe("pending");
    expect(mockQueuedEmails[0].attempts).toBe(1);
  });

  it("retries pending emails when processEmailQueue runs", async () => {
    // Add a pending email
    mockQueuedEmails.push({
      id: "pending-1",
      to: "retry@example.com",
      subject: "Receipt retry",
      text: "Receipt body",
      status: "pending",
      attempts: 1,
      createdAt: new Date(),
    });

    mockMailResult = true;
    const outcome = await processEmailQueue(10, 3);
    expect(outcome.processed).toBe(1);
    expect(outcome.sent).toBe(1);
    expect(mockQueuedEmails[0].status).toBe("sent");
  });

  it("marks email failed if maximum attempts are exceeded", async () => {
    mockQueuedEmails.push({
      id: "failing-1",
      to: "fail@example.com",
      subject: "Failing receipt",
      text: "Body",
      status: "pending",
      attempts: 2,
      createdAt: new Date(),
    });

    mockMailResult = false;
    const outcome = await processEmailQueue(10, 3);
    expect(outcome.processed).toBe(1);
    expect(outcome.failed).toBe(1);
    expect(mockQueuedEmails[0].status).toBe("failed");
    expect(mockQueuedEmails[0].attempts).toBe(3);
  });
});
