"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // clipboard fallback: noop
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "text-xs font-semibold px-2 py-1 rounded-md bg-ink-100 text-ink-700 hover:bg-ink-200",
        className,
      )}
    >
      {copied ? "Copiado ✓" : "Copiar"}
    </button>
  );
}
