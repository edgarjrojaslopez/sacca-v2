import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { hashPassword, verifyPassword } from './password';
import prisma from './prisma';

declare module 'next-auth' {
  interface Session {
    user?: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
    };
  }

  interface User {
    id?: string;
    role?: string;
  }
}

export const { handlers, auth } = NextAuth({
  providers: [
    Credentials({
      name: 'InternalAccess',
      credentials: {
        email: { type: 'email' },
        password: { type: 'password' },
      },
            async authorize(credentials, _request) {
        const email = typeof credentials?.email === 'string' ? credentials.email : '';
        const password = typeof credentials?.password === 'string' ? credentials.password : '';
        if (!email || !password) {
          return null;
        }
        const user = await prisma.user.findUnique({
          where: { email },
        });
        if (!user?.passwordHash) {
          return null;
        }
        if (user.status !== 'ACTIVE') {
          return null;
        }
        const check = await verifyPassword(password, user.passwordHash);
        if (!check.ok) {
          return null;
        }
        if (check.needsRehash) {
          // Migración transparente del hash heredado SHA-256 a bcrypt.
          await prisma.user.update({
            where: { id: user.id },
            data: { passwordHash: await hashPassword(password) },
          });
        }
        return {
          id: user.id,
          name: user.fullName,
          email: user.email,
          role: user.internalRole ?? undefined,
        };
      },
    }),
  ],
  session: { strategy: 'jwt' },
  trustHost: true,
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        (token as { role?: string }).role = user.role;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        if (token.sub) session.user.id = token.sub;
        session.user.role = (token as { role?: string }).role;
      }
      return session;
    },
  },
});

export default auth;
