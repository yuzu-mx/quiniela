import { prisma } from "@/lib/prisma";
import type { PaymentStatus } from "@prisma/client";

export type MeSnapshot = {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    isAdmin: boolean;
  };
  payment: {
    status: PaymentStatus;
    amount: number;
    reportedAt: Date | null;
    confirmedAt: Date | null;
    adminNote: string | null;
  };
  progress: {
    filled: number;
    total: number;
  };
  tournament: {
    firstKickoffAt: Date | null;
    deadlineAt: Date;
    started: boolean;
    deadlinePassed: boolean;
  };
};

const DEFAULT_AMOUNT = 1000;

export async function getMeSnapshot(userId: string): Promise<MeSnapshot> {
  const [user, payment, predictionCount, matchTotal, firstMatch, settings] =
    await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { id: true, name: true, email: true, image: true, isAdmin: true },
      }),
      prisma.payment.findUnique({
        where: { userId },
        select: {
          status: true,
          amount: true,
          reportedAt: true,
          confirmedAt: true,
          adminNote: true,
        },
      }),
      prisma.prediction.count({ where: { userId } }),
      prisma.match.count(),
      prisma.match.findFirst({
        orderBy: { kickoffAt: "asc" },
        select: { kickoffAt: true },
      }),
      prisma.settings.findUnique({ where: { id: 1 } }),
    ]);

  const now = new Date();
  const firstKickoffAt = firstMatch?.kickoffAt ?? null;
  const deadlineAt = settings?.deadlineAt ?? new Date(now.getTime() + 86_400_000);

  return {
    user,
    payment: payment ?? {
      status: "NOT_PAID",
      amount: settings?.entryAmount ?? DEFAULT_AMOUNT,
      reportedAt: null,
      confirmedAt: null,
      adminNote: null,
    },
    progress: { filled: predictionCount, total: matchTotal },
    tournament: {
      firstKickoffAt,
      deadlineAt,
      started: firstKickoffAt ? firstKickoffAt <= now : false,
      deadlinePassed: deadlineAt <= now,
    },
  };
}

export type HomeState =
  | "NOT_STARTED"
  | "FILLING_NO_PAYMENT"
  | "PAYMENT_IN_REVIEW"
  | "PAYMENT_REJECTED"
  | "READY_WAITING_KICKOFF"
  | "TOURNAMENT_LIVE"
  | "PAYMENT_EXPIRED";

export function homeState(snap: MeSnapshot): HomeState {
  const { payment, progress, tournament } = snap;

  if (tournament.started && payment.status === "PAYMENT_CONFIRMED") {
    return "TOURNAMENT_LIVE";
  }
  if (payment.status === "PAYMENT_EXPIRED") return "PAYMENT_EXPIRED";
  if (payment.status === "PAYMENT_CONFIRMED") return "READY_WAITING_KICKOFF";
  if (payment.status === "PAYMENT_REPORTED") return "PAYMENT_IN_REVIEW";
  if (payment.status === "PAYMENT_REJECTED") return "PAYMENT_REJECTED";
  if (progress.filled === 0) return "NOT_STARTED";
  return "FILLING_NO_PAYMENT";
}
