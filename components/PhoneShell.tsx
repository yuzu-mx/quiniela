import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

/**
 * Contenedor mobile-first: centrado en desktop, ancho total en móvil.
 * Imita el "phone shell" del design canvas.
 */
export function PhoneShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-h-dvh bg-ink-50", className)}>
      <div className="mx-auto max-w-[430px] min-h-dvh bg-white shadow-[0_0_0_1px_rgba(17,24,39,0.04)] flex flex-col">
        {children}
      </div>
    </div>
  );
}
