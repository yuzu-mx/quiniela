/**
 * Seed — Mundial 2026 (48 equipos, 12 grupos, 72 partidos de fase de grupos)
 *
 * Nota: La repartición de grupos y las fechas son PLACEHOLDERS plausibles.
 * El Sorteo Final oficial y el calendario real de FIFA deben actualizarse
 * desde /admin/config cuando estén disponibles. Los 48 equipos incluyen a los
 * 3 anfitriones (MEX, USA, CAN) + 45 selecciones probables según rankings
 * FIFA 2024-2025.
 */

import { PrismaClient, MatchStatus, PaymentStatus, Prisma } from "@prisma/client";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────
// Equipos por grupo (4 × 12 = 48)
// ─────────────────────────────────────────────────────────────

type TeamDef = { code: string; name: string; flag: string };

const GROUPS: Record<string, TeamDef[]> = {
  A: [
    { code: "MEX", name: "México", flag: "🇲🇽" },
    { code: "POR", name: "Portugal", flag: "🇵🇹" },
    { code: "NOR", name: "Noruega", flag: "🇳🇴" },
    { code: "GHA", name: "Ghana", flag: "🇬🇭" },
  ],
  B: [
    { code: "CAN", name: "Canadá", flag: "🇨🇦" },
    { code: "ARG", name: "Argentina", flag: "🇦🇷" },
    { code: "IRL", name: "Irlanda", flag: "🇮🇪" },
    { code: "ALG", name: "Argelia", flag: "🇩🇿" },
  ],
  C: [
    { code: "BRA", name: "Brasil", flag: "🇧🇷" },
    { code: "ITA", name: "Italia", flag: "🇮🇹" },
    { code: "CMR", name: "Camerún", flag: "🇨🇲" },
    { code: "WAL", name: "Gales", flag: "🏴󠁧󠁢󠁷󠁬󠁳󠁿" },
  ],
  D: [
    { code: "USA", name: "Estados Unidos", flag: "🇺🇸" },
    { code: "ENG", name: "Inglaterra", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
    { code: "URU", name: "Uruguay", flag: "🇺🇾" },
    { code: "PAN", name: "Panamá", flag: "🇵🇦" },
  ],
  E: [
    { code: "ESP", name: "España", flag: "🇪🇸" },
    { code: "CRO", name: "Croacia", flag: "🇭🇷" },
    { code: "IRN", name: "Irán", flag: "🇮🇷" },
    { code: "PAR", name: "Paraguay", flag: "🇵🇾" },
  ],
  F: [
    { code: "FRA", name: "Francia", flag: "🇫🇷" },
    { code: "BEL", name: "Bélgica", flag: "🇧🇪" },
    { code: "SEN", name: "Senegal", flag: "🇸🇳" },
    { code: "SCO", name: "Escocia", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿" },
  ],
  G: [
    { code: "GER", name: "Alemania", flag: "🇩🇪" },
    { code: "COL", name: "Colombia", flag: "🇨🇴" },
    { code: "JPN", name: "Japón", flag: "🇯🇵" },
    { code: "JAM", name: "Jamaica", flag: "🇯🇲" },
  ],
  H: [
    { code: "NED", name: "Países Bajos", flag: "🇳🇱" },
    { code: "MAR", name: "Marruecos", flag: "🇲🇦" },
    { code: "AUT", name: "Austria", flag: "🇦🇹" },
    { code: "EGY", name: "Egipto", flag: "🇪🇬" },
  ],
  I: [
    { code: "POL", name: "Polonia", flag: "🇵🇱" },
    { code: "KOR", name: "Corea del Sur", flag: "🇰🇷" },
    { code: "UKR", name: "Ucrania", flag: "🇺🇦" },
    { code: "CIV", name: "Costa de Marfil", flag: "🇨🇮" },
  ],
  J: [
    { code: "DEN", name: "Dinamarca", flag: "🇩🇰" },
    { code: "SUI", name: "Suiza", flag: "🇨🇭" },
    { code: "NGA", name: "Nigeria", flag: "🇳🇬" },
    { code: "PER", name: "Perú", flag: "🇵🇪" },
  ],
  K: [
    { code: "SRB", name: "Serbia", flag: "🇷🇸" },
    { code: "AUS", name: "Australia", flag: "🇦🇺" },
    { code: "TUR", name: "Turquía", flag: "🇹🇷" },
    { code: "ECU", name: "Ecuador", flag: "🇪🇨" },
  ],
  L: [
    { code: "CZE", name: "República Checa", flag: "🇨🇿" },
    { code: "SWE", name: "Suecia", flag: "🇸🇪" },
    { code: "CHI", name: "Chile", flag: "🇨🇱" },
    { code: "VEN", name: "Venezuela", flag: "🇻🇪" },
  ],
};

// ─────────────────────────────────────────────────────────────
// Calendario: 11 jun 2026 → 28 jun 2026, 4 partidos/día
// ─────────────────────────────────────────────────────────────

const SLOTS_UTC = [12, 15, 18, 21] as const; // 4 slots diarios
const FIRST_MATCH_DAY = new Date(Date.UTC(2026, 5, 11, 12, 0, 0)); // jun=5 (0-indexed)

function kickoffForIndex(i: number): Date {
  const day = Math.floor(i / SLOTS_UTC.length);
  const hour = SLOTS_UTC[i % SLOTS_UTC.length]!;
  return new Date(Date.UTC(2026, 5, 11 + day, hour, 0, 0));
}

// Round-robin de 4 equipos: 6 partidos en orden oficial
const RR_PAIRS: Array<[number, number]> = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
  [0, 3],
  [1, 2],
];

// ─────────────────────────────────────────────────────────────
// Admin único
// ─────────────────────────────────────────────────────────────

const ADMIN_EMAIL = "arturo@yuzu.mx";
const ADMIN_NAME = "Arturo";

// ─────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────

async function main() {
  console.log("🌱 Seed arrancando…");

  // Grupos
  const groupEntries = Object.entries(GROUPS);
  for (let i = 0; i < groupEntries.length; i++) {
    const [id] = groupEntries[i]!;
    await prisma.group.upsert({
      where: { id },
      create: { id, name: `Grupo ${id}`, order: i + 1 },
      update: { name: `Grupo ${id}`, order: i + 1 },
    });
  }
  console.log(`  ✓ ${groupEntries.length} grupos`);

  // Equipos
  let teamCount = 0;
  for (const [groupId, teams] of groupEntries) {
    for (const t of teams) {
      await prisma.team.upsert({
        where: { code: t.code },
        create: { code: t.code, name: t.name, flag: t.flag, groupId },
        update: { name: t.name, flag: t.flag, groupId },
      });
      teamCount++;
    }
  }
  console.log(`  ✓ ${teamCount} equipos`);

  // Partidos — empezamos limpio para que los IDs sean deterministas en dev.
  // En producción, si ya hay predicciones, NO borramos.
  const existingPredictions = await prisma.prediction.count();
  if (existingPredictions === 0) {
    await prisma.match.deleteMany();
  }

  const matchesPayload: Array<{
    groupId: string;
    homeCode: string;
    awayCode: string;
    kickoffAt: Date;
  }> = [];

  for (const [groupId, teams] of groupEntries) {
    for (const [a, b] of RR_PAIRS) {
      matchesPayload.push({
        groupId,
        homeCode: teams[a]!.code,
        awayCode: teams[b]!.code,
        kickoffAt: new Date(0), // placeholder, se asigna abajo
      });
    }
  }

  // Asignar kickoff intercalando grupos: match i del grupo 0, i del grupo 1, ...
  // para que no todos los partidos del Grupo A caigan el mismo día.
  const interleaved: typeof matchesPayload = [];
  for (let round = 0; round < RR_PAIRS.length; round++) {
    for (let g = 0; g < groupEntries.length; g++) {
      interleaved.push(matchesPayload[g * RR_PAIRS.length + round]!);
    }
  }

  for (let i = 0; i < interleaved.length; i++) {
    interleaved[i]!.kickoffAt = kickoffForIndex(i);
  }

  if (existingPredictions === 0) {
    await prisma.match.createMany({ data: interleaved });
    console.log(`  ✓ ${interleaved.length} partidos (${FIRST_MATCH_DAY.toISOString()} → …)`);
  } else {
    console.log(
      `  ⚠️  Hay ${existingPredictions} predicciones existentes — NO se borraron los partidos.`,
    );
  }

  // Admin user
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    create: { email: ADMIN_EMAIL, name: ADMIN_NAME, isAdmin: true },
    update: { isAdmin: true },
  });
  console.log(`  ✓ Admin: ${admin.email}`);

  // Settings
  const firstKickoff = kickoffForIndex(0);
  const deadline = new Date(firstKickoff.getTime() - 24 * 60 * 60 * 1000);

  await prisma.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      bankName: "STP",
      beneficiary: "Arturo (cámbialo en /admin/config)",
      clabe: "000000000000000000", // placeholder — admin edita
      entryAmount: 1000,
      deadlineAt: deadline,
      pointsExact: 4,
      pointsOutcome: 1,
      prizeDistribution: [
        { rank: 1, pct: 50 },
        { rank: 2, pct: 25 },
        { rank: 3, pct: 15 },
        { rank: 4, pct: 10 },
      ] as Prisma.InputJsonValue,
    },
    update: {
      deadlineAt: deadline,
    },
  });
  console.log(`  ✓ Settings (deadline: ${deadline.toISOString()})`);

  // Silencia "unused" en dev
  void PaymentStatus;
  void MatchStatus;

  console.log("✅ Seed completo.");
}

main()
  .catch((e) => {
    console.error("❌ Seed falló:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
