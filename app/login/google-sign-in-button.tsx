"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/Button";

export function GoogleSignInButton() {
  return (
    <Button
      size="lg"
      full
      onClick={() => signIn("google", { callbackUrl: "/home" })}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#fff"
          d="M21.35 11.1h-9.17v2.92h5.26c-.23 1.38-1.58 4.04-5.26 4.04-3.17 0-5.75-2.62-5.75-5.86s2.58-5.86 5.75-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.93 3.9 14.79 3 12.18 3 6.86 3 2.62 7.24 2.62 12.2c0 4.96 4.24 9.2 9.56 9.2 5.52 0 9.17-3.88 9.17-9.34 0-.63-.07-1.1-.17-1.56z"
        />
      </svg>
      Continuar con Google
    </Button>
  );
}
