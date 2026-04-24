"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function PaymentActions({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"none" | "confirm" | "reject">("none");
  const [showReject, setShowReject] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy("confirm");
    setError(null);
    const res = await fetch(`/api/admin/pagos/${paymentId}/confirmar`, {
      method: "POST",
    });
    if (!res.ok) {
      setError("No se pudo confirmar.");
      setBusy("none");
      return;
    }
    router.refresh();
  }

  async function reject() {
    if (!note.trim()) {
      setError("Escribe la razón del rechazo.");
      return;
    }
    setBusy("reject");
    setError(null);
    const res = await fetch(`/api/admin/pagos/${paymentId}/rechazar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: note.trim() }),
    });
    if (!res.ok) {
      setError("No se pudo rechazar.");
      setBusy("none");
      return;
    }
    setShowReject(false);
    setNote("");
    router.refresh();
  }

  if (showReject) {
    return (
      <div className="space-y-2">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={500}
          placeholder="Razón del rechazo (ej: no apareció el depósito)"
          className="w-full px-3 py-2 rounded-button border border-ink-200 text-sm"
        />
        {error && <p className="text-xs text-brand-red">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setShowReject(false);
              setError(null);
            }}
          >
            Cancelar
          </Button>
          <Button variant="danger" size="sm" onClick={reject} disabled={busy !== "none"}>
            {busy === "reject" ? "…" : "Rechazar"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-xs text-brand-red">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={() => setShowReject(true)}>
          Rechazar
        </Button>
        <Button variant="success" size="sm" onClick={confirm} disabled={busy !== "none"}>
          {busy === "confirm" ? "…" : "Confirmar"}
        </Button>
      </div>
    </div>
  );
}
