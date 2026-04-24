import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhoneShell } from "@/components/PhoneShell";
import { GroupSection } from "./group-section";

export const dynamic = "force-dynamic";

export default async function QuinielaPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [groups, predictions] = await Promise.all([
    prisma.group.findMany({
      orderBy: { order: "asc" },
      include: {
        matches: {
          orderBy: { kickoffAt: "asc" },
          include: {
            home: { select: { code: true, name: true, flag: true } },
            away: { select: { code: true, name: true, flag: true } },
          },
        },
      },
    }),
    prisma.prediction.findMany({
      where: { userId: session.user.id },
      select: { matchId: true, homeScore: true, awayScore: true },
    }),
  ]);

  const byMatch = new Map(predictions.map((p) => [p.matchId, p]));
  const now = Date.now();
  const filled = predictions.length;
  const total = groups.reduce((a, g) => a + g.matches.length, 0);

  return (
    <PhoneShell>
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-ink-200 px-5 py-3 flex items-center gap-3">
        <Link href="/home" className="text-ink-600 text-xl" aria-label="Volver">
          ←
        </Link>
        <div className="flex-1">
          <h1 className="text-base font-bold text-ink-900">Mi quiniela</h1>
          <p className="text-xs text-ink-500">
            {filled}/{total} marcadores
          </p>
        </div>
      </header>

      <main className="px-4 py-5 space-y-5 pb-20">
        {groups.map((g) => (
          <GroupSection
            key={g.id}
            group={{ id: g.id, name: g.name }}
            matches={g.matches.map((m) => ({
              id: m.id,
              kickoffAt: m.kickoffAt.toISOString(),
              locked: m.kickoffAt.getTime() <= now,
              home: m.home,
              away: m.away,
              prediction: byMatch.get(m.id) ?? null,
            }))}
          />
        ))}
      </main>
    </PhoneShell>
  );
}
