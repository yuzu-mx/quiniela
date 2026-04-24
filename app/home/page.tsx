import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getMeSnapshot, homeState, type HomeState } from "@/lib/me";
import { PhoneShell } from "@/components/PhoneShell";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatMXN, daysUntil, formatDateMx } from "@/lib/format";

export default async function HomePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const snap = await getMeSnapshot(session.user.id);
  const state = homeState(snap);
  const firstName = snap.user.name.split(" ")[0] ?? snap.user.name;

  return (
    <PhoneShell>
      <header className="px-5 pt-8 pb-4">
        <p className="text-ink-500 text-sm">Hola,</p>
        <h1 className="text-2xl font-extrabold text-ink-900">{firstName} 👋</h1>
      </header>

      <main className="px-5 pb-28 space-y-4">
        <ProgressCard filled={snap.progress.filled} total={snap.progress.total} />
        <StateCard state={state} snap={snap} />
        {snap.user.isAdmin && (
          <Link href="/admin" className="block">
            <Card>
              <CardBody className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-brand-purple font-semibold">Panel admin</p>
                  <p className="text-xs text-ink-500">Revisa pagos y configura la quiniela</p>
                </div>
                <span aria-hidden className="text-ink-400">→</span>
              </CardBody>
            </Card>
          </Link>
        )}
      </main>
    </PhoneShell>
  );
}

function ProgressCard({ filled, total }: { filled: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((filled / total) * 100);
  return (
    <Card>
      <CardBody>
        <div className="flex items-baseline justify-between">
          <p className="text-sm text-ink-600">Tu quiniela</p>
          <p className="font-mono text-sm text-ink-900">
            <span className="font-bold">{filled}</span>
            <span className="text-ink-400">/{total}</span>
          </p>
        </div>
        <div className="mt-3 h-2 rounded-full bg-ink-100 overflow-hidden">
          <div
            className="h-full bg-brand-green transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-ink-500">{pct}% completa</p>
      </CardBody>
    </Card>
  );
}

function StateCard({
  state,
  snap,
}: {
  state: HomeState;
  snap: Awaited<ReturnType<typeof getMeSnapshot>>;
}) {
  switch (state) {
    case "NOT_STARTED":
      return (
        <StatePanel
          title="Arranca tu quiniela"
          body="Llena los 72 marcadores antes del kickoff. Puedes editar cada partido hasta que empiece."
          cta={{ href: "/quiniela", label: "Empezar a capturar", variant: "primary" }}
          tone="neutral"
        />
      );

    case "FILLING_NO_PAYMENT":
      return (
        <StatePanel
          title="Falta tu pago para entrar a premios"
          body={`Deposita ${formatMXN(snap.payment.amount)} por SPEI. Mientras, puedes seguir capturando marcadores.`}
          cta={{ href: "/pago", label: "Ver datos de pago", variant: "success" }}
          tone="warn"
        />
      );

    case "PAYMENT_IN_REVIEW":
      return (
        <StatePanel
          title="Tu pago está en revisión 🟡"
          body="Avisaste del depósito. En cuanto el admin lo confirme, entras a la tabla oficial."
          cta={{ href: "/pago/estado", label: "Ver estado del pago", variant: "secondary" }}
          tone="neutral"
        />
      );

    case "PAYMENT_REJECTED":
      return (
        <StatePanel
          title="Tu pago no pudo confirmarse ⚠️"
          body={snap.payment.adminNote ?? "El admin rechazó el reporte. Puedes volver a reportar."}
          cta={{ href: "/pago/avise", label: "Reportar pago otra vez", variant: "primary" }}
          tone="danger"
        />
      );

    case "READY_WAITING_KICKOFF": {
      const days = snap.tournament.firstKickoffAt
        ? daysUntil(snap.tournament.firstKickoffAt)
        : null;
      return (
        <StatePanel
          title={`Ya estás dentro ✅`}
          body={
            days === null
              ? "Pago confirmado. Revisa tu quiniela antes del kickoff."
              : days <= 0
                ? "Pago confirmado. El Mundial arranca hoy 🇲🇽"
                : `Pago confirmado. Faltan ${days} día${days === 1 ? "" : "s"} para el primer silbatazo.`
          }
          cta={{ href: "/quiniela", label: "Revisar mi quiniela", variant: "primary" }}
          tone="success"
        />
      );
    }

    case "TOURNAMENT_LIVE":
      return (
        <StatePanel
          title="¡El Mundial arrancó! 🏆"
          body="Checa la tabla oficial y el feed familiar."
          cta={{ href: "/tabla", label: "Ver la tabla", variant: "primary" }}
          tone="success"
        />
      );

    case "PAYMENT_EXPIRED":
      return (
        <StatePanel
          title="Se venció el plazo para pagar ⏰"
          body={`La fecha límite era ${formatDateMx(snap.tournament.deadlineAt)}. Puedes seguir haciendo predicciones, pero quedaste fuera de premios.`}
          cta={{ href: "/quiniela", label: "Seguir capturando", variant: "secondary" }}
          tone="danger"
        />
      );
  }
}

function StatePanel({
  title,
  body,
  cta,
  tone,
}: {
  title: string;
  body: string;
  cta: { href: string; label: string; variant: "primary" | "secondary" | "success" };
  tone: "neutral" | "warn" | "danger" | "success";
}) {
  const toneClasses: Record<typeof tone, string> = {
    neutral: "",
    warn: "border-brand-gold/40 bg-amber-50/50",
    danger: "border-brand-red/40 bg-red-50/40",
    success: "border-brand-green/40 bg-emerald-50/40",
  };
  return (
    <Card className={toneClasses[tone]}>
      <CardBody className="space-y-3">
        <h2 className="text-lg font-bold text-ink-900 leading-snug">{title}</h2>
        <p className="text-ink-600 text-sm leading-relaxed">{body}</p>
        <Link href={cta.href}>
          <Button variant={cta.variant} full size="lg">
            {cta.label}
          </Button>
        </Link>
      </CardBody>
    </Card>
  );
}
