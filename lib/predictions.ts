import { z } from "zod";

export const SCORE_MIN = 0;
export const SCORE_MAX = 20;

export const predictionSchema = z.object({
  homeScore: z.number().int().min(SCORE_MIN).max(SCORE_MAX),
  awayScore: z.number().int().min(SCORE_MIN).max(SCORE_MAX),
});

export type PredictionInput = z.infer<typeof predictionSchema>;

export function isMatchLocked(kickoffAt: Date, now = new Date()): boolean {
  return kickoffAt.getTime() <= now.getTime();
}

export function scorePoints(
  pred: { homeScore: number; awayScore: number } | null | undefined,
  real: { homeScore: number | null; awayScore: number | null },
  weights: { exact: number; outcome: number } = { exact: 4, outcome: 1 },
): number {
  if (!pred || real.homeScore == null || real.awayScore == null) return 0;
  if (pred.homeScore === real.homeScore && pred.awayScore === real.awayScore) {
    return weights.exact;
  }
  const predSign = Math.sign(pred.homeScore - pred.awayScore);
  const realSign = Math.sign(real.homeScore - real.awayScore);
  if (predSign === realSign) return weights.outcome;
  return 0;
}
