import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { db } from "@/lib/db";
import { users, providers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

declare module "next-auth" {
  interface User {
    role: string;
    providerId?: string;
  }
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
      providerId?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
    providerId?: string;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = credentials.email as string;
        const password = credentials.password as string;

        const user = db.select().from(users).where(eq(users.email, email)).get();
        if (!user) return null;

        const isValid = await compare(password, user.passwordHash);
        if (!isValid) return null;

        // Get provider ID if this user is a provider
        const provider = db
          .select()
          .from(providers)
          .where(eq(providers.userId, user.id))
          .get();

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          providerId: provider?.id,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.providerId = user.providerId;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!;
        session.user.role = token.role;
        session.user.providerId = token.providerId;
      }
      return session;
    },
  },
});
