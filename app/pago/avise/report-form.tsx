"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function ReportForm() {
  const router = useRouter();
  const [bankFrom, setBankFrom] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/pago/reportar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankFrom: bankFrom.trim() || undefined,
          comment: comment.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        if (payload?.error === "rate_limited") {
          setError("Ya reportaste 3 veces hoy. Inténtalo mañana.");
        } else if (payload?.error === "already_confirmed") {
          router.replace("/pago/estado");
          return;
        } else {
          setError("No se pudo enviar. Inténtalo de nuevo.");
        }
        setSubmitting(false);
        return;
      }
      router.replace("/pago/estado");
      router.refresh();
    } catch {
      setError("Sin conexión. Inténtalo de nuevo.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Card>
        <CardBody className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold text-ink-600 uppercase tracking-wide">
              ¿De qué banco enviaste?
            </span>
            <input
              type="text"
              value={bankFrom}
              onChange={(e) => setBankFrom(e.target.value)}
              maxLength={120}
              placeholder="BBVA, Banorte, Nu…"
              className="mt-1 w-full h-11 px-3 rounded-button border border-ink-200 bg-white text-ink-900 focus:outline-none focus:ring-2 focus:ring-ink-900/20"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink-600 uppercase tracking-wide">
              Comentario (opcional)
            </span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Hora aproximada, referencia…"
              className="mt-1 w-full px-3 py-2 rounded-button border border-ink-200 bg-white text-ink-900 focus:outline-none focus:ring-2 focus:ring-ink-900/20"
            />
          </label>
        </CardBody>
      </Card>

      {error && (
        <p className="text-sm text-brand-red bg-red-50 rounded-button px-3 py-2">
          {error}
        </p>
      )}

      <Button type="submit" variant="success" full size="lg" disabled={submitting}>
        {submitting ? "Enviando…" : "Enviar reporte"}
      </Button>
    </form>
  );
}
