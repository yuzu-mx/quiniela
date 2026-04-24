import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_req: Request, ctx: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const payment = await prisma.payment.update({
    where: { id: ctx.params.id },
    data: {
      status: "PAYMENT_CONFIRMED",
      confirmedAt: new Date(),
      adminNote: null,
    },
    select: { id: true, status: true, userId: true, confirmedAt: true },
  });

  // Notificación para el usuario
  await prisma.notification.create({
    data: {
      userId: payment.userId,
      type: "PAYMENT_CONFIRMED",
      title: "¡Tu pago fue confirmado! 🏆",
      body: "Ya estás dentro de la bolsa. Suerte en la quiniela.",
    },
  });

  return NextResponse.json({ payment });
}
