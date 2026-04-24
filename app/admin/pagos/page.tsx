import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhoneShell } from "@/components/PhoneShell";
import { Card, CardBody } from "@/components/ui/Card";
import { formatMXN, formatKickoff } from "@/lib/format";
import { PaymentActions } from "./payment-actions";

export const dynamic = "force-dynamic";

export default async function AdminPagosPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/home");

  const payments = await prisma.payment.findMany({
    where: { status: { in: ["PAYMENT_REPORTED", "PAYMENT_REJECTED"] } },
    orderBy: { reportedAt: "asc" },
    include: {
      user: { select: { name: true, email: true, image: true } },
    },
  });

  return (
    <PhoneShell>
      <header className="px-5 pt-6 pb-2 flex items-center gap-3">
        <Link href="/admin" aria-label="Volver" className="text-ink-600 text-xl">
          ←
        </Link>
        <div>
          <h1 className="text-lg font-bold text-ink-900">Pagos por revisar</h1>
          <p className="text-xs text-ink-500">{payments.length} en la cola</p>
        </div>
      </header>

      <main className="px-5 py-4 space-y-3 pb-24">
        {payments.length === 0 && (
          <Card>
            <CardBody>
              <p className="text-ink-600 text-sm">No hay pagos pendientes por ahora.</p>
            </CardBody>
          </Card>
        )}

        {payments.map((p) => (
          <Card key={p.id}>
            <CardBody className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-ink-100 flex items-center justify-center text-sm font-bold text-ink-700">
                  {p.user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-ink-900 truncate">{p.user.name}</p>
                  <p className="text-xs text-ink-500 truncate">{p.user.email}</p>
                </div>
                <span className="text-sm font-mono text-ink-700">
                  {formatMXN(p.amount)}
                </span>
              </div>

              <div className="text-xs text-ink-500 space-y-0.5">
                {p.reportedAt && <p>Reportado: {formatKickoff(p.reportedAt)}</p>}
                {p.bankFrom && <p>Banco: {p.bankFrom}</p>}
                {p.comment && <p>Nota: {p.comment}</p>}
                {p.status === "PAYMENT_REJECTED" && p.adminNote && (
                  <p className="text-brand-red">Rechazo previo: {p.adminNote}</p>
                )}
              </div>

              <PaymentActions paymentId={p.id} />
            </CardBody>
          </Card>
        ))}
      </main>
    </PhoneShell>
  );
}
