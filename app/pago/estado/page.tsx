import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhoneShell } from "@/components/PhoneShell";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatMXN, formatDateMx } from "@/lib/format";
import type { PaymentStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

const STATUS_COPY: Record<PaymentStatus, { title: string; body: string; tone: string; emoji: string }> = {
  NOT_PAID: {
    title: "Aún no has reportado tu pago",
    body: "Haz la transferencia SPEI y luego dale clic a Ya deposité.",
    tone: "text-ink-600",
    emoji: "🔴",
  },
  PAYMENT_REPORTED: {
    title: "Tu pago está en revisión",
    body: "El admin lo validará pronto. Te avisamos cuando quede confirmado.",
    tone: "text-brand-gold",
    emoji: "🟡",
  },
  PAYMENT_CONFIRMED: {
    title: "¡Pago confirmado!",
    body: "Ya estás dentro de la bolsa. Pendiente de la tabla oficial cuando arranque el Mundial.",
    tone: "text-brand-green",
    emoji: "✅",
  },
  PAYMENT_REJECTED: {
    title: "Tu reporte fue rechazado",
    body: "Revisa la nota del admin y vuelve a reportar.",
    tone: "text-brand-red",
    emoji: "⚠️",
  },
  PAYMENT_EXPIRED: {
    title: "Se venció el plazo para pagar",
    body: "Ya no puedes entrar a la bolsa, pero puedes seguir capturando marcadores.",
    tone: "text-ink-500",
    emoji: "⏰",
  },
};

export default async function PagoEstadoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const payment = await prisma.payment.findUnique({
    where: { userId: session.user.id },
  });

  const status: PaymentStatus = payment?.status ?? "NOT_PAID";
  const copy = STATUS_COPY[status];

  return (
    <PhoneShell>
      <header className="px-5 pt-6 pb-2 flex items-center gap-3">
        <Link href="/home" aria-label="Volver" className="text-ink-600 text-xl">
          ←
        </Link>
        <h1 className="text-lg font-bold text-ink-900">Estado de mi pago</h1>
      </header>

      <main className="px-5 py-4 space-y-4 pb-24">
        <Card>
          <CardBody className="space-y-2">
            <p className="text-4xl">{copy.emoji}</p>
            <h2 className={`text-xl font-bold ${copy.tone}`}>{copy.title}</h2>
            <p className="text-ink-600 text-sm leading-relaxed">{copy.body}</p>
          </CardBody>
        </Card>

        {payment && (
          <Card>
            <CardBody className="divide-y divide-ink-100 text-sm">
              <InfoRow label="Monto" value={formatMXN(payment.amount)} />
              {payment.reportedAt && (
                <InfoRow label="Reportado" value={formatDateMx(payment.reportedAt)} />
              )}
              {payment.confirmedAt && (
                <InfoRow label="Confirmado" value={formatDateMx(payment.confirmedAt)} />
              )}
              {payment.bankFrom && <InfoRow label="Banco origen" value={payment.bankFrom} />}
              {payment.adminNote && (
                <InfoRow label="Nota del admin" value={payment.adminNote} />
              )}
            </CardBody>
          </Card>
        )}

        {status === "NOT_PAID" && (
          <Link href="/pago">
            <Button variant="success" full size="lg">
              Ver datos de pago
            </Button>
          </Link>
        )}
        {status === "PAYMENT_REJECTED" && (
          <Link href="/pago/avise">
            <Button variant="primary" full size="lg">
              Reportar pago otra vez
            </Button>
          </Link>
        )}
      </main>
    </PhoneShell>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between py-3 gap-3">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-900 text-right break-words max-w-[60%]">
        {value}
      </span>
    </div>
  );
}
