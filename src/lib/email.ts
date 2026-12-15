import { after } from 'next/server';
import { prisma } from '@/lib/prisma';

const FROM = 'Work Proxy <onboarding@workproxy.fun>';
const MAX_ATTEMPTS = 5;

let queueTableReady: Promise<void> | null = null;

function isMissingQueuedEmailTable(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  if (code === 'P2021' || code === '42P01') return true;
  const message = String((error as { message?: unknown }).message ?? '');
  return /QueuedEmail/i.test(message) && /does not exist|doesn't exist/i.test(message);
}

/**
 * Idempotently bootstrap `QueuedEmail` if production skipped the
 * `20260612_scaling_indexes_email_queue` Prisma migration.
 */
async function ensureQueuedEmailTable(): Promise<void> {
  if (!queueTableReady) {
    queueTableReady = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "QueuedEmail" (
          "id" TEXT NOT NULL,
          "to" TEXT NOT NULL,
          "subject" TEXT NOT NULL,
          "html" TEXT NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'PENDING',
          "attempts" INTEGER NOT NULL DEFAULT 0,
          "lastError" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "sentAt" TIMESTAMP(3),
          CONSTRAINT "QueuedEmail_pkey" PRIMARY KEY ("id")
        )
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "QueuedEmail_status_createdAt_idx"
        ON "QueuedEmail"("status", "createdAt")
      `);
    })().catch((err) => {
      queueTableReady = null;
      throw err;
    });
  }
  await queueTableReady;
}

async function deliver(id: string | null, to: string, subject: string, html: string) {
  try {
    const { Resend } = await import('resend');
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({ from: FROM, to, subject, html });
    if (id) {
      await prisma.queuedEmail
        .update({
          where: { id },
          data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 } },
        })
        .catch(() => {});
    }
  } catch (e) {
    console.error(`Email delivery failed (queued ${id ?? 'direct'}):`, e);
    if (id) {
      await prisma.queuedEmail
        .update({
          where: { id },
          data: {
            status: 'FAILED',
            attempts: { increment: 1 },
            lastError: String(e instanceof Error ? e.message : e).slice(0, 1000),
          },
        })
        .catch(() => {});
    }
  }
}

async function enqueueRow(to: string, subject: string, html: string): Promise<string | null> {
  try {
    const queued = await prisma.queuedEmail.create({
      data: { to, subject, html },
      select: { id: true },
    });
    return queued.id;
  } catch (error) {
    if (isMissingQueuedEmailTable(error)) {
      try {
        await ensureQueuedEmailTable();
        const queued = await prisma.queuedEmail.create({
          data: { to, subject, html },
          select: { id: true },
        });
        return queued.id;
      } catch (retryError) {
        console.error('QueuedEmail bootstrap/insert failed; falling back to direct send:', retryError);
        return null;
      }
    }
    console.error('QueuedEmail insert failed; falling back to direct send:', error);
    return null;
  }
}

// Queues an email and sends it after the HTTP response has been flushed, so
// Resend latency never blocks the request. If the send fails, the cron drain
// (/api/cron/process-emails) retries it.
export async function sendEmail(to: string, subject: string, html: string) {
  const queuedId = await enqueueRow(to, subject, html);
  after(() => deliver(queuedId, to, subject, html));
}

// Retries queued emails that never made it out. Called by the cron route.
export async function processEmailQueue(batchSize = 20) {
  const fetchPending = () =>
    prisma.queuedEmail.findMany({
      where: {
        status: { in: ['PENDING', 'FAILED'] },
        attempts: { lt: MAX_ATTEMPTS },
        // Skip emails created in the last minute — their in-request send may
        // still be in flight.
        createdAt: { lt: new Date(Date.now() - 60_000) },
      },
      orderBy: { createdAt: 'asc' },
      take: batchSize,
    });

  let pending;
  try {
    pending = await fetchPending();
  } catch (error) {
    if (!isMissingQueuedEmailTable(error)) throw error;
    await ensureQueuedEmailTable();
    pending = await fetchPending();
  }

  for (const email of pending) {
    await deliver(email.id, email.to, email.subject, email.html);
  }

  return pending.length;
}
