import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhoneShell } from "@/components/PhoneShell";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/CopyButton";
import { formatMXN, formatDateMx } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PagoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!settings) redirect("/home");

  return (
    <PhoneShell>
      <header className="px-5 pt-6 pb-2 flex items-center gap-3">
        <Link href="/home" aria-label="Volver" className="text-ink-600 text-xl">
          ←
        </Link>
        <h1 className="text-lg font-bold text-ink-900">Datos de pago</h1>
      </header>

      <main className="px-5 py-4 space-y-4 pb-24">
        <Card>
          <CardBody className="space-y-1">
            <p className="text-ink-500 text-xs uppercase tracking-wide">Total a depositar</p>
            <p className="text-3xl font-extrabold text-ink-900">
              {formatMXN(settings.entryAmount)}
            </p>
            <p className="text-ink-500 text-xs">
              Fecha límite: {formatDateMx(settings.deadlineAt)}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="divide-y divide-ink-100">
            <Row label="Banco" value={settings.bankName} />
            <Row label="Beneficiario" value={settings.beneficiary} />
            <Row label="CLABE" value={settings.clabe} copy mono />
            <Row label="Concepto" value={`Quiniela ${session.user.name?.split(" ")[0] ?? ""}`} />
          </CardBody>
        </Card>

        <Card className="bg-amber-50/40 border-brand-gold/30">
          <CardBody>
            <p className="text-sm text-ink-700 leading-relaxed">
              Después de hacer la transferencia SPEI, dale en <b>Ya deposité</b> para
              que el admin confirme tu pago 🏆
            </p>
          </CardBody>
        </Card>

        <Link href="/pago/avise">
          <Button variant="success" full size="lg">
            Ya deposité
          </Button>
        </Link>
      </main>
    </PhoneShell>
  );
}

function Row({
  label,
  value,
  copy = false,
  mono = false,
}: {
  label: string;
  value: string;
  copy?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-3 gap-3">
      <span className="text-sm text-ink-500">{label}</span>
      <div className="flex items-center gap-2 min-w-0">
        <span className={`text-sm font-semibold text-ink-900 truncate ${mono ? "font-mono" : ""}`}>
          {value}
        </span>
        {copy && <CopyButton text={value} />}
      </div>
    </div>
  );
}
