"use client";

import { useMemo, useState, useTransition } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { formatKickoff, minutesUntil } from "@/lib/format";
import { SCORE_MAX, SCORE_MIN } from "@/lib/predictions";

type Team = { code: string; name: string; flag: string | null };
type MatchVM = {
  id: number;
  kickoffAt: string;
  locked: boolean;
  home: Team;
  away: Team;
  prediction: { homeScore: number; awayScore: number } | null;
};

export function GroupSection({
  group,
  matches,
}: {
  group: { id: string; name: string };
  matches: MatchVM[];
}) {
  const filled = matches.filter((m) => m.prediction).length;
  return (
    <section>
      <div className="flex items-baseline justify-between px-1 mb-2">
        <h2 className="text-sm font-extrabold tracking-wide text-ink-900 uppercase">
          {group.name}
        </h2>
        <span className="font-mono text-xs text-ink-500">
          {filled}/{matches.length}
        </span>
      </div>
      <div className="space-y-2">
        {matches.map((m) => (
          <MatchRow key={m.id} match={m} />
        ))}
      </div>
    </section>
  );
}

function MatchRow({ match }: { match: MatchVM }) {
  const [home, setHome] = useState<number | null>(match.prediction?.homeScore ?? null);
  const [away, setAway] = useState<number | null>(match.prediction?.awayScore ?? null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const kickoff = useMemo(() => new Date(match.kickoffAt), [match.kickoffAt]);
  const minsLeft = minutesUntil(kickoff);
  const warnLock = !match.locked && minsLeft <= 60;

  async function save(nextHome: number, nextAway: number) {
    setState("saving");
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/predictions/${match.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeScore: nextHome, awayScore: nextAway }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        if (payload?.error === "match_locked") {
          setErrorMsg("Ya inició, ya no se puede cambiar.");
        } else {
          setErrorMsg("No se pudo guardar. Inténtalo de nuevo.");
        }
        setState("error");
        return;
      }
      setState("saved");
      startTransition(() => {
        setTimeout(() => setState("idle"), 900);
      });
    } catch {
      setErrorMsg("Sin conexión. Inténtalo de nuevo.");
      setState("error");
    }
  }

  function bump(side: "home" | "away", delta: 1 | -1) {
    if (match.locked) return;
    const current = side === "home" ? home : away;
    const next = Math.max(SCORE_MIN, Math.min(SCORE_MAX, (current ?? 0) + delta));
    const nextHome = side === "home" ? next : (home ?? 0);
    const nextAway = side === "away" ? next : (away ?? 0);
    if (side === "home") setHome(nextHome);
    else setAway(nextAway);
    void save(nextHome, nextAway);
  }

  const locked = match.locked;

  return (
    <Card
      className={cn(
        locked && "bg-ink-50 border-ink-200",
        state === "saved" && "ring-1 ring-brand-green/40",
        state === "error" && "ring-1 ring-brand-red/50",
      )}
    >
      <CardBody className="py-3">
        <div className="flex items-center gap-3">
          <TeamCell team={match.home} align="right" />
          <ScorePair
            home={home}
            away={away}
            locked={locked}
            onBump={bump}
          />
          <TeamCell team={match.away} align="left" />
        </div>

        <div className="mt-2 flex items-center justify-between">
          <p className="text-[11px] text-ink-500 font-mono">
            {formatKickoff(kickoff)}
          </p>
          <p className="text-[11px] font-medium">
            {locked ? (
              <span className="text-ink-400">Bloqueado</span>
            ) : state === "saving" ? (
              <span className="text-ink-500">Guardando…</span>
            ) : state === "saved" ? (
              <span className="text-brand-green">✓ Guardado</span>
            ) : state === "error" ? (
              <span className="text-brand-red">{errorMsg}</span>
            ) : warnLock ? (
              <span className="text-brand-gold">Se bloquea en {minsLeft} min</span>
            ) : null}
          </p>
        </div>
      </CardBody>
    </Card>
  );
}

function TeamCell({ team, align }: { team: Team; align: "left" | "right" }) {
  return (
    <div
      className={cn(
        "flex-1 min-w-0 flex items-center gap-2",
        align === "right" && "flex-row-reverse text-right",
      )}
    >
      <span className="text-xl leading-none">{team.flag ?? "🏳️"}</span>
      <span className="text-sm font-semibold text-ink-900 truncate">{team.name}</span>
    </div>
  );
}

function ScorePair({
  home,
  away,
  locked,
  onBump,
}: {
  home: number | null;
  away: number | null;
  locked: boolean;
  onBump: (side: "home" | "away", delta: 1 | -1) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 font-mono">
      <Stepper value={home} locked={locked} onBump={(d) => onBump("home", d)} />
      <span className="text-ink-300">:</span>
      <Stepper value={away} locked={locked} onBump={(d) => onBump("away", d)} />
    </div>
  );
}

function Stepper({
  value,
  locked,
  onBump,
}: {
  value: number | null;
  locked: boolean;
  onBump: (delta: 1 | -1) => void;
}) {
  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        aria-label="Subir"
        disabled={locked}
        onClick={() => onBump(1)}
        className="w-7 h-5 text-ink-400 hover:text-ink-900 disabled:opacity-30"
      >
        ▲
      </button>
      <div
        className={cn(
          "w-9 h-8 rounded-md border text-base font-bold text-ink-900 flex items-center justify-center",
          locked ? "bg-white border-ink-200" : "bg-ink-50 border-ink-200",
          value === null && "text-ink-300",
        )}
      >
        {value ?? "–"}
      </div>
      <button
        type="button"
        aria-label="Bajar"
        disabled={locked || (value ?? 0) <= SCORE_MIN}
        onClick={() => onBump(-1)}
        className="w-7 h-5 text-ink-400 hover:text-ink-900 disabled:opacity-30"
      >
        ▼
      </button>
    </div>
  );
}
