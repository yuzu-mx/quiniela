import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhoneShell } from "@/components/PhoneShell";
import { ReportForm } from "./report-form";

export const dynamic = "force-dynamic";

export default async function PagoAvisePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const payment = await prisma.payment.findUnique({
    where: { userId: session.user.id },
    select: { status: true },
  });

  if (payment?.status === "PAYMENT_CONFIRMED") {
    redirect("/pago/estado");
  }

  return (
    <PhoneShell>
      <header className="px-5 pt-6 pb-2 flex items-center gap-3">
        <Link href="/pago" aria-label="Volver" className="text-ink-600 text-xl">
          ←
        </Link>
        <h1 className="text-lg font-bold text-ink-900">Ya deposité</h1>
      </header>

      <main className="px-5 py-4 space-y-4 pb-24">
        <p className="text-ink-600 text-sm leading-relaxed">
          Llena estos datos para que el admin confirme tu pago. No es obligatorio, pero
          ayuda a identificar tu transferencia más rápido.
        </p>
        <ReportForm />
      </main>
    </PhoneShell>
  );
}
