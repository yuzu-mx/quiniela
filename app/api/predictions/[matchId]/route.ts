import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isMatchLocked, predictionSchema } from "@/lib/predictions";

const paramsSchema = z.object({
  matchId: z.coerce.number().int().positive(),
});

export async function PUT(
  req: Request,
  ctx: { params: { matchId: string } },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsedParams = paramsSchema.safeParse(ctx.params);
  if (!parsedParams.success) {
    return NextResponse.json({ error: "bad_params" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsedBody = predictionSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "bad_body", details: parsedBody.error.flatten() },
      { status: 400 },
    );
  }

  const match = await prisma.match.findUnique({
    where: { id: parsedParams.data.matchId },
    select: { id: true, kickoffAt: true },
  });
  if (!match) {
    return NextResponse.json({ error: "match_not_found" }, { status: 404 });
  }

  if (isMatchLocked(match.kickoffAt)) {
    return NextResponse.json(
      { error: "match_locked", kickoffAt: match.kickoffAt },
      { status: 403 },
    );
  }

  const prediction = await prisma.prediction.upsert({
    where: {
      userId_matchId: { userId: session.user.id, matchId: match.id },
    },
    create: {
      userId: session.user.id,
      matchId: match.id,
      homeScore: parsedBody.data.homeScore,
      awayScore: parsedBody.data.awayScore,
    },
    update: {
      homeScore: parsedBody.data.homeScore,
      awayScore: parsedBody.data.awayScore,
    },
    select: {
      matchId: true,
      homeScore: true,
      awayScore: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ prediction });
}
