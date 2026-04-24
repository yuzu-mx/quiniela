import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhoneShell } from "@/components/PhoneShell";
import { Card, CardBody } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/home");

  const [pending, confirmed, totalUsers] = await Promise.all([
    prisma.payment.count({ where: { status: "PAYMENT_REPORTED" } }),
    prisma.payment.count({ where: { status: "PAYMENT_CONFIRMED" } }),
    prisma.user.count(),
  ]);

  return (
    <PhoneShell>
      <header className="px-5 pt-6 pb-2 flex items-center gap-3">
        <Link href="/home" aria-label="Volver" className="text-ink-600 text-xl">
          ←
        </Link>
        <h1 className="text-lg font-bold text-ink-900">Panel admin</h1>
      </header>

      <main className="px-5 py-4 space-y-3 pb-24">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Usuarios" value={totalUsers} />
          <Stat label="Confirmados" value={confirmed} tone="text-brand-green" />
          <Stat label="Pendientes" value={pending} tone="text-brand-gold" />
        </div>

        <Link href="/admin/pagos" className="block">
          <Card>
            <CardBody className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-ink-900">Revisar pagos</p>
                <p className="text-xs text-ink-500">
                  {pending} pendiente{pending === 1 ? "" : "s"} por revisar
                </p>
              </div>
              <span aria-hidden className="text-ink-400">→</span>
            </CardBody>
          </Card>
        </Link>
      </main>
    </PhoneShell>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <Card>
      <CardBody className="py-3">
        <p className={`text-2xl font-extrabold ${tone ?? "text-ink-900"}`}>{value}</p>
        <p className="text-xs text-ink-500">{label}</p>
      </CardBody>
    </Card>
  );
}
