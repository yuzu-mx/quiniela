# Quiniela Familiar Mundial 2026 — Spec técnica completa

> Esta spec describe una app web (PWA) para organizar una quiniela familiar del Mundial 2026 entre ~30 personas. Pagos por transferencia SPEI con confirmación manual del admin. Un solo usuario admin (Arturo), el resto son participantes normales.

---

## 1. Resumen ejecutivo

**Producto:** PWA móvil-first en español mexicano para familia extendida (~30 personas, rango 20-70 años).

**Flujo principal del usuario:**
1. Ana recibe link por WhatsApp → abre en su celular
2. Login con Google (sin contraseñas, sin correos)
3. Tutorial de 3 slides (cómo funciona, puntos, premios)
4. Llena sus 72 predicciones (12 grupos × 6 partidos)
5. Deposita $1,000 MXN por SPEI a la cuenta de Arturo
6. Llena form "Ya deposité" → notifica a Arturo
7. Arturo confirma manualmente en su panel admin
8. Ana entra a la tabla oficial, compite por premios
9. Durante el Mundial: gana puntos, ve feed familiar, compara con la familia

**Reglas de puntos:**
- Marcador exacto (ej: predijo 2-1, fue 2-1) = **4 puntos**
- Resultado correcto pero marcador erróneo (ej: predijo 2-0, fue 3-1, ganó el mismo equipo) = **1 punto**
- Fallo = **0 puntos**

**Premios (configurables por admin):**
- 1º lugar: 50% de la bolsa
- 2º lugar: 25%
- 3º lugar: 15%
- 4º lugar: 10%
- Bolsa = (número de participantes confirmados) × $1,000 MXN

**Reglas de bloqueo:**
- Cada partido se bloquea al kickoff. Después, la predicción de ese partido no se puede editar.
- Deadline general de pago: 24h antes del primer partido del Mundial.

---

## 2. Stack técnico recomendado

**Frontend:**
- Next.js 14 (App Router) o Remix
- TypeScript estricto
- Tailwind CSS + shadcn/ui
- Plus Jakarta Sans como tipografía base
- React Query / SWR para fetching
- PWA con manifest + service worker (para "Añadir a pantalla de inicio")

**Backend:**
- Next.js API routes / Remix actions
- Prisma ORM
- PostgreSQL (Neon / Supabase / Railway)
- NextAuth.js con Google provider únicamente
- Vercel para deploy

**Infra:**
- Resultados del Mundial: cron job diario que hace fetch a una API deportiva (football-data.org, API-Sports, o manual por admin si es más barato)
- Notificaciones push: web push opcional, WhatsApp/email para avisos críticos (pago confirmado/rechazado)

**No usar:**
- No tokens, no crypto, no pasarelas de pago (Stripe/Conekta) — el pago es puro SPEI manual.
- No autenticación con email/password — solo Google.

---

## 3. Modelo de datos (Prisma schema)

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String
  image         String?
  isAdmin       Boolean  @default(false)
  createdAt     DateTime @default(now())

  predictions   Prediction[]
  payment       Payment?
  posts         FeedPost[]
  reactions     Reaction[]
}

model Group {
  id     String  @id // "A", "B", ... "L"
  name   String  // "Grupo A"
  order  Int
  matches Match[]
}

model Team {
  code   String  @id // "MEX", "RSA", etc.
  name   String          // "México"
  flag   String?         // url o emoji
  groupId String
  group   Group @relation(fields: [groupId], references: [id])
  homeMatches Match[] @relation("home")
  awayMatches Match[] @relation("away")
}

model Match {
  id        Int      @id @default(autoincrement())
  groupId   String
  group     Group    @relation(fields: [groupId], references: [id])
  homeCode  String
  awayCode  String
  home      Team     @relation("home", fields: [homeCode], references: [code])
  away      Team     @relation("away", fields: [awayCode], references: [code])
  kickoffAt DateTime
  venue     String?

  status    MatchStatus @default(SCHEDULED) // SCHEDULED, LIVE, FINISHED
  homeScore Int?
  awayScore Int?

  predictions Prediction[]

  @@index([kickoffAt])
}

enum MatchStatus { SCHEDULED LIVE FINISHED }

model Prediction {
  id        String @id @default(cuid())
  userId    String
  matchId   Int
  user      User   @relation(fields: [userId], references: [id])
  match     Match  @relation(fields: [matchId], references: [id])
  homeScore Int
  awayScore Int
  points    Int    @default(0) // 0, 1, o 4 — calculado cuando termina el partido
  updatedAt DateTime @updatedAt

  @@unique([userId, matchId])
}

model Payment {
  id          String        @id @default(cuid())
  userId      String        @unique
  user        User          @relation(fields: [userId], references: [id])
  status      PaymentStatus @default(NOT_PAID)
  amount      Int           @default(1000) // MXN
  reportedAt  DateTime?     // cuando el usuario llena "Ya deposité"
  confirmedAt DateTime?     // cuando admin confirma
  bankFrom    String?
  comment     String?
  adminNote   String?       // razón de rechazo si aplica
}

enum PaymentStatus {
  NOT_PAID           // 🔴 todavía no pagó
  PAYMENT_REPORTED   // 🟡 reportó pero admin no ha confirmado
  PAYMENT_CONFIRMED  // ✅ admin confirmó
  PAYMENT_REJECTED   // ⚠️ admin rechazó, puede reportar de nuevo
  PAYMENT_EXPIRED    // 🔴 pasó el deadline
}

model Settings {
  id              Int    @id @default(1)
  bankName        String @default("STP")
  beneficiary     String
  clabe           String
  entryAmount     Int    @default(1000)
  deadlineAt      DateTime
  pointsExact     Int    @default(4)
  pointsOutcome   Int    @default(1)
  prizeDistribution Json // [{ rank: 1, pct: 50 }, ...]
}

model FeedPost {
  id        String   @id @default(cuid())
  userId    String?
  type      String   // "EXACT_HIT", "OUTCOME_HIT", "MATCH_FINAL", "NEW_LEADER", "ADMIN_ANNOUNCE"
  payload   Json
  createdAt DateTime @default(now())

  reactions Reaction[]
  user      User? @relation(fields: [userId], references: [id])
}

model Reaction {
  id      String @id @default(cuid())
  postId  String
  userId  String
  emoji   String  // "heart", "fire", "laugh"
  post    FeedPost @relation(fields: [postId], references: [id])
  user    User @relation(fields: [userId], references: [id])

  @@unique([postId, userId, emoji])
}

model Notification {
  id        String   @id @default(cuid())
  userId    String
  type      String   // "PAYMENT_CONFIRMED", "EXACT_HIT", "NEW_LEADER", "MATCH_SOON", etc.
  title     String
  body      String
  readAt    DateTime?
  createdAt DateTime @default(now())
}
```

---

## 4. Rutas (Next.js App Router)

```
/                           → redirect según estado del usuario
/login                      → Google OAuth
/onboarding                 → tutorial de 3 slides
/home                       → home dinámico (5 estados según progreso + pago)
/quiniela                   → captura por grupos
/quiniela/grupo/[id]        → detalle grupo (opcional)
/quiniela/mia               → resumen de mis 72 predicciones
/partido/[id]               → detalle partido (antes/durante/después)
/pago                       → datos de depósito
/pago/avise                 → form "ya deposité"
/pago/estado                → estado actual del pago
/tabla                      → leaderboard oficial (solo si pago confirmado)
/premios                    → bolsa + distribución
/feed                       → actividad familiar
/avisos                     → centro de notificaciones
/perfil                     → mi perfil
/admin                      → dashboard (solo arturo@yuzu.mx)
/admin/pagos                → revisar pagos pendientes
/admin/config               → settings
```

---

## 5. Endpoints API

```
GET    /api/me                         → user + payment status + progress
GET    /api/matches                    → todos los partidos
GET    /api/matches/[id]               → un partido + todas las predicciones (si ya empezó)
GET    /api/predictions                → mis predicciones
PUT    /api/predictions/[matchId]      → { homeScore, awayScore } — falla si locked
GET    /api/leaderboard                → solo si payment confirmed
GET    /api/leaderboard/partido/[id]   → puntos de un partido
GET    /api/feed                       → últimos N posts
POST   /api/feed/[postId]/reaccion     → { emoji }
POST   /api/pago/reportar              → { reportedAt, bankFrom?, comment? }
GET    /api/pago/estado                → mi payment
GET    /api/notificaciones             → mis notifs
POST   /api/notificaciones/leer        → { ids: [] }
GET    /api/settings                   → public settings (clabe, monto, deadline)

# Admin
GET    /api/admin/pagos?status=REPORTED
POST   /api/admin/pagos/[id]/confirmar
POST   /api/admin/pagos/[id]/rechazar  → { note }
PUT    /api/admin/settings
POST   /api/admin/recalcular           → recalcula todos los puntos
PUT    /api/admin/match/[id]/resultado → { homeScore, awayScore, status }
```

---

## 6. Reglas de negocio críticas

### 6.1 Bloqueo de predicciones
- Una predicción solo se puede editar si `match.kickoffAt > now()`.
- El endpoint `PUT /api/predictions/[matchId]` debe validar esto en el servidor, no solo en UI.
- Mostrar warning "Se bloquea en X min" cuando faltan <60min para kickoff.

### 6.2 Cálculo de puntos
```ts
function scorePoints(pred: {homeScore, awayScore}, real: {homeScore, awayScore}): number {
  if (!pred || real.homeScore == null) return 0;
  // exacto
  if (pred.homeScore === real.homeScore && pred.awayScore === real.awayScore) return 4;
  // mismo resultado (ganó el mismo equipo o empate)
  const predSign = Math.sign(pred.homeScore - pred.awayScore);
  const realSign = Math.sign(real.homeScore - real.awayScore);
  if (predSign === realSign) return 1;
  return 0;
}
```
Se ejecuta automáticamente cuando admin mete resultado final, actualizando todas las `Prediction.points` del partido + generando FeedPosts.

### 6.3 Acceso a tabla y feed social
- Usuario con payment != CONFIRMED: ve su propia quiniela y predicciones, pero NO puede ver tabla ni feed. Pantalla "Tabla solo para participantes" con CTA a pagar.
- Admin siempre ve todo.

### 6.4 Empates en premios
Si 2 personas empatan en posición con premio, se suman los premios de las posiciones afectadas y se dividen entre las empatadas. Documentado en `/premios`.

### 6.5 Deadline vencido
Si `now() > settings.deadlineAt` y el usuario tiene payment = NOT_PAID o REPORTED sin confirmar, pasa a PAYMENT_EXPIRED. No se recupera — queda fuera de premios pero puede seguir haciendo predicciones por diversión.

---

## 7. Referencia visual

Adjunto `Quiniela Familiar.html` — es un design canvas con **30+ pantallas** en React/JSX mostrando exactamente cómo se ve cada flujo y estado. Úsalo como **source of truth visual**:

- `screens-onboarding.jsx` — Welcome, Tutorial (4 slides), Login
- `screens-home.jsx` — 5 estados del home
- `screens-quiniela.jsx` — Captura, grupo completo, bloqueado, mi quiniela, detalle partido
- `screens-payment.jsx` — Instrucciones, form, 5 estados de pago, premios
- `screens-social.jsx` — Tabla oficial, tabla bloqueada, feed, avisos, perfil
- `screens-admin.jsx` — Dashboard admin, revisión pagos, configuración, estados edge
- `styles.css` — design tokens (colors, spacing, type)
- `shared.jsx` — PhoneShell, BottomNav, Avatar, Flag
- `icons.jsx` — iconos SVG stroke

**Design system (colores y tipografía ya definidos en `styles.css`):**
- Ink scale: 900 `#111827` / 600 `#4B5563` / 400 `#9CA3AF`
- Accents: green `#16A34A`, red `#EF4444`, gold `#F59E0B`, blue `#2563EB`, purple `#7C3AED`
- Font: Plus Jakarta Sans (400/500/600/700/800)
- Mono: JetBrains Mono
- Radios: 10/14/20 para cards/botones/containers
- Sombras suaves, bordes `#E5E7EB`

---

## 8. Copy en español mexicano

Toda la UI está en español mexicano casual familiar. Tono: cálido, directo, con algún emoji ocasional (🏆 🎯 ⚽ 🇲🇽). Ejemplos:
- "Hola, Ana 👋"
- "Llena los marcadores antes del kickoff"
- "Ya deposité"
- "Tu pago está en revisión"
- "🎯 Marcador exacto +4"
- "Participa por los premios 🏆"

NO usar español neutro/castellano. Evitar "vosotros", "coger", "ordenador", etc.

---

## 9. Prioridades de implementación

**MVP (semanas 1-2):**
1. Auth Google + roles (admin vs player)
2. Modelo de datos + seed con partidos del Mundial
3. Home + captura de quiniela con steppers +/-
4. Settings admin (CLABE, deadline, reglas)
5. Flujo de pago: instrucciones + form "ya deposité" + panel admin

**Post-MVP (semana 3):**
6. Tabla oficial + cálculo de puntos
7. Detalle de partido con predicciones de todos (post-kickoff)
8. Admin: meter resultados + recalcular

**Nice to have (semana 4+):**
9. Feed familiar con reacciones
10. Notificaciones push + email
11. PWA manifest + instalable
12. Empates / reglas avanzadas / historial

---

## 10. Seguridad y edge cases

- Autorización server-side en TODOS los endpoints — no confiar en UI.
- `isAdmin` se setea manualmente en DB para arturo@yuzu.mx, no hay UI para promover.
- Validar scores con zod: enteros 0-20.
- Rate limit en reportar pago (máx 3 intentos/día).
- No exponer emails de otros usuarios en tabla pública — solo nombre + avatar.
- Backup diario de predicciones y payments a Vercel Blob / S3.
