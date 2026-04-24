# Quiniela Familiar — Mundial 2026

PWA móvil-first en español mexicano para organizar una quiniela familiar (~30 personas) del Mundial 2026. Pagos por SPEI con confirmación manual del admin. Un solo admin (`arturo@yuzu.mx`), el resto son jugadores.

Ver `CODEX_SPEC.md` para la spec técnica completa (modelo de datos, rutas, API, reglas de negocio, copy, etc).

---

## Stack

- **Next.js 14** (App Router) + **TypeScript** estricto
- **Tailwind CSS** + componentes propios (shadcn-style)
- **Prisma 5** + **PostgreSQL** (Neon recomendado)
- **NextAuth v4** con Google provider (JWT strategy)
- **Zod** para validación en endpoints
- **Plus Jakarta Sans** como tipografía base

---

## Setup local

### 1. Dependencias

```bash
pnpm install
```

### 2. Variables de entorno

Copia `.env.example` a `.env.local` y llena los valores:

```bash
cp .env.example .env.local
```

- **`DATABASE_URL`** → Crea un proyecto gratuito en [Neon](https://console.neon.tech) y copia la connection string.
- **`NEXTAUTH_SECRET`** → Genera con `openssl rand -base64 32`.
- **`GOOGLE_CLIENT_ID`** y **`GOOGLE_CLIENT_SECRET`** → En [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
  1. Crea un OAuth 2.0 Client (Web application).
  2. Authorized redirect URI: `http://localhost:3000/api/auth/callback/google` (y la de producción cuando despliegues).
- **`ADMIN_EMAIL`** → default `arturo@yuzu.mx`. Este usuario se hace admin automáticamente al entrar por primera vez.

### 3. Base de datos

```bash
# Aplica el schema (primera vez o cada vez que cambie schema.prisma)
pnpm db:push

# Pobla con 12 grupos, 48 equipos, 72 partidos placeholder y el admin
pnpm db:seed
```

### 4. Arrancar dev server

```bash
pnpm dev
```

Abre <http://localhost:3000> → te redirige a `/login`.

---

## Comandos

```bash
pnpm dev           # Next.js en dev mode (puerto 3000)
pnpm build         # Build de producción
pnpm start         # Arranca el build de producción
pnpm typecheck     # tsc --noEmit
pnpm lint          # ESLint
pnpm db:push       # Aplica schema.prisma a la DB (sin migraciones)
pnpm db:migrate    # Crea una migración nueva
pnpm db:seed       # Corre prisma/seed.ts
pnpm db:studio     # Abre Prisma Studio (GUI para la DB)
pnpm db:generate   # Regenera el cliente Prisma
```

---

## Estructura

```
app/
  api/
    auth/[...nextauth]/     NextAuth handler
    me/                     GET /api/me — snapshot user + payment + progress
    predictions/[matchId]/  PUT — guardar predicción (lock al kickoff)
    pago/reportar/          POST — reportar depósito (rate limit 3/día)
    admin/pagos/[id]/       POST confirmar / rechazar
  login/                    Google sign-in
  home/                     Home dinámico con 5 estados
  quiniela/                 Captura de las 72 predicciones por grupo
  pago/                     Instrucciones + form + estado
  admin/                    Dashboard + cola de pagos
components/
  ui/                       Button, Card (shadcn-style)
  PhoneShell                Contenedor mobile-first
  CopyButton, SessionProvider
lib/
  auth.ts                   NextAuth config + requireUser/requireAdmin
  prisma.ts                 Prisma client singleton
  me.ts                     getMeSnapshot + homeState
  predictions.ts            scorePoints + isMatchLocked + schema
  format.ts                 formatMXN, formatKickoff, daysUntil…
  env.ts                    Validación zod de env vars
prisma/
  schema.prisma             Modelos
  seed.ts                   Seed con grupos/equipos/partidos placeholder
types/
  next-auth.d.ts            Extiende Session con `isAdmin`
CODEX_SPEC.md               Spec técnica de referencia
```

---

## Reglas de negocio (resumen)

- **Lock de predicciones:** se bloquea la edición cuando `match.kickoffAt <= now()`. Validado server-side en `PUT /api/predictions/[matchId]`.
- **Puntos:** marcador exacto = 4, resultado correcto = 1, fallo = 0 (en `lib/predictions.ts`).
- **Admin:** el email `ADMIN_EMAIL` se promueve a `isAdmin=true` automáticamente al hacer login (además del seed).
- **Rate limit de reporte de pago:** máx 3 intentos/24h por usuario, via tabla `PaymentAttempt`.
- **Tabla y feed:** solo visibles para usuarios con `payment.status === "PAYMENT_CONFIRMED"`. (Post-MVP.)

---

## Deploy

Vercel + Neon. Al crear el proyecto en Vercel:

1. Apunta al branch `main`.
2. Pega las variables de entorno del paso 2.
3. El `postinstall` corre `prisma generate` automáticamente.
4. En la primera corrida, ejecuta `pnpm db:push && pnpm db:seed` desde local apuntando a la DB de producción.

---

## Pendientes (post-MVP)

Ver §9 de `CODEX_SPEC.md`. En orden:

- Tabla oficial + cálculo de puntos cuando admin mete resultados
- Detalle de partido con predicciones de todos (post-kickoff)
- Feed familiar con reacciones
- Notificaciones push + PWA manifest
- Empates en premios / historial / export
