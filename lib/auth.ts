import type { NextAuthOptions, Session } from "next-auth";
import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  // JWT strategy para que middleware pueda leer isAdmin sin hit a DB.
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user }) {
      // Defensa en profundidad: promueve a admin si el email coincide.
      // (El seed ya crea el User admin; esto cubre el caso de login antes del seed.)
      if (user.email === env.ADMIN_EMAIL) {
        await prisma.user.update({
          where: { email: user.email },
          data: { isAdmin: true },
        }).catch(() => {
          // Si el user aún no existe en DB, el PrismaAdapter lo creará justo después.
          // El callback jwt() hará el upsert de isAdmin cuando haya id.
        });
      }
      return true;
    },
    async jwt({ token, user }) {
      // En sign-in `user` está presente; después solo `token`.
      if (user?.id) {
        token.userId = user.id;
      }

      if (token.userId && typeof token.userId === "string") {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.userId },
          select: { isAdmin: true, email: true },
        });
        if (dbUser) {
          // Promueve admin al vuelo si el email coincide y aún no está marcado.
          if (dbUser.email === env.ADMIN_EMAIL && !dbUser.isAdmin) {
            await prisma.user.update({
              where: { id: token.userId },
              data: { isAdmin: true },
            });
            token.isAdmin = true;
          } else {
            token.isAdmin = dbUser.isAdmin;
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.userId === "string") {
        session.user.id = token.userId;
        session.user.isAdmin = Boolean(token.isAdmin);
      }
      return session;
    },
  },
};

export async function auth(): Promise<Session | null> {
  return getServerSession(authOptions);
}

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Response("Unauthorized", { status: 401 });
  }
  return session.user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) {
    throw new Response("Forbidden", { status: 403 });
  }
  return user;
}
