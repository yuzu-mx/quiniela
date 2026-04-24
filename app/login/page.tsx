import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { PhoneShell } from "@/components/PhoneShell";
import { GoogleSignInButton } from "./google-sign-in-button";

export default async function LoginPage() {
  const session = await auth();
  if (session) redirect("/home");

  return (
    <PhoneShell>
      <div className="flex-1 flex flex-col px-6 pt-16 pb-10">
        <div className="flex-1">
          <div className="text-5xl mb-6">⚽</div>
          <h1 className="text-3xl font-extrabold text-ink-900 leading-tight">
            Quiniela Familiar
            <br />
            Mundial 2026
          </h1>
          <p className="mt-3 text-ink-600 text-base leading-relaxed">
            Predice los marcadores de los 72 partidos de fase de grupos y compite por la bolsa familiar 🏆
          </p>
        </div>

        <div className="space-y-3">
          <GoogleSignInButton />
          <p className="text-xs text-ink-400 text-center leading-relaxed">
            Solo necesitas tu cuenta de Google. Sin contraseñas, sin correos.
          </p>
        </div>
      </div>
    </PhoneShell>
  );
}
