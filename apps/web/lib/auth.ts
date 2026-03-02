import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import AzureAD from "next-auth/providers/microsoft-entra-id";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      image?: string;
      tenantId: string;
      role: string;
    };
  }

  interface JWT {
    userId?: string;
    tenantId?: string;
    role?: string;
  }
}

const ALLOWED_GOOGLE_DOMAIN = process.env.ALLOWED_GOOGLE_DOMAIN;

export const authConfig: NextAuthConfig = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
    AzureAD({
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      tenantId: process.env.AZURE_AD_TENANT_ID!,
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;

      // Restrict Google sign-in to allowed domain if configured
      if (account?.provider === "google" && ALLOWED_GOOGLE_DOMAIN) {
        const emailDomain = user.email.split("@")[1];
        if (emailDomain !== ALLOWED_GOOGLE_DOMAIN) {
          return false;
        }
      }

      // Upsert user in database
      try {
        const { upsertUserOnSignIn } = await import("@attribridge/db");
        await upsertUserOnSignIn({
          email: user.email,
          name: user.name ?? user.email.split("@")[0],
          image: user.image ?? null,
          provider: account?.provider ?? "unknown",
          providerAccountId: account?.providerAccountId ?? "",
        });
      } catch (error) {
        console.error("Failed to upsert user on sign in:", error);
        // Allow sign-in even if DB upsert fails for now
      }

      return true;
    },

    async jwt({ token, user }) {
      if (user?.email) {
        try {
          const { getUserByEmail } = await import("@attribridge/db");
          const dbUser = await getUserByEmail(user.email);
          if (dbUser) {
            token.userId = dbUser.id;
            token.tenantId = dbUser.defaultTenantId ?? undefined;
            token.role = dbUser.role ?? "viewer";
          }
        } catch (error) {
          console.error("Failed to fetch user data for JWT:", error);
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId as string;
      }
      if (token.tenantId) {
        session.user.tenantId = token.tenantId as string;
      }
      if (token.role) {
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export const {
  auth,
  handlers: { GET, POST },
  signIn,
  signOut,
} = NextAuth(authConfig);
