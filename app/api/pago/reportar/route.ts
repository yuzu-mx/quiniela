import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const reportSchema = z.object({
  bankFrom: z.string().max(120).optional(),
  comment: z.string().max(500).optional(),
});

const MAX_ATTEMPTS_PER_DAY = 3;
const WINDOW_MS = 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "bad_body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Bloquea si ya está confirmado
  const current = await prisma.payment.findUnique({
    where: { userId: session.user.id },
    select: { status: true },
  });
  if (current?.status === "PAYMENT_CONFIRMED") {
    return NextResponse.json({ error: "already_confirmed" }, { status: 409 });
  }

  // Rate limit: máx 3 intentos / 24h
  const since = new Date(Date.now() - WINDOW_MS);
  const attempts = await prisma.paymentAttempt.count({
    where: { userId: session.user.id, createdAt: { gte: since } },
  });
  if (attempts >= MAX_ATTEMPTS_PER_DAY) {
    return NextResponse.json(
      { error: "rate_limited", retryAfterMs: WINDOW_MS },
      { status: 429 },
    );
  }

  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  const amount = settings?.entryAmount ?? 1000;

  const [payment] = await prisma.$transaction([
    prisma.payment.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        status: "PAYMENT_REPORTED",
        amount,
        reportedAt: new Date(),
        bankFrom: parsed.data.bankFrom,
        comment: parsed.data.comment,
      },
      update: {
        status: "PAYMENT_REPORTED",
        reportedAt: new Date(),
        bankFrom: parsed.data.bankFrom,
        comment: parsed.data.comment,
        adminNote: null,
      },
    }),
    prisma.paymentAttempt.create({
      data: { userId: session.user.id },
    }),
  ]);

  return NextResponse.json({ payment });
}
