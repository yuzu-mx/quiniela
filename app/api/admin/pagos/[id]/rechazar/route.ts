import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  note: z.string().min(1).max(500),
});

export async function POST(req: Request, ctx: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "bad_body" }, { status: 400 });
  }

  const payment = await prisma.payment.update({
    where: { id: ctx.params.id },
    data: {
      status: "PAYMENT_REJECTED",
      adminNote: parsed.data.note,
    },
    select: { id: true, status: true, userId: true, adminNote: true },
  });

  await prisma.notification.create({
    data: {
      userId: payment.userId,
      type: "PAYMENT_REJECTED",
      title: "Tu reporte de pago fue rechazado ⚠️",
      body: parsed.data.note,
    },
  });

  return NextResponse.json({ payment });
}
