import { NextAuthOptions } from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60, // 8 hours
  },
  pages: { signIn: '/login' },
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const user = await prisma.user.findUnique({ where: { email: credentials.email } })
        if (!user || !user.password || !user.isActive) return null
        const valid = await bcrypt.compare(credentials.password, user.password)
        if (!valid) return null

        return {
          id: user.id,
          email: user.email!,
          name: user.name,
          role: user.role as string,
          mustChangePassword: user.mustChangePassword,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // On sign-in, persist user data into the JWT token
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.mustChangePassword = (user as any).mustChangePassword
      }
      // Handle session update triggered after password change
      if (trigger === 'update' && session?.mustChangePassword === false) {
        token.mustChangePassword = false
      }
      return token
    },
    async session({ session, token }) {
      // Always re-fetch user from DB to get latest role / isActive status
      if (token?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { id: true, email: true, name: true, role: true, isActive: true, mustChangePassword: true },
        })
        if (!dbUser || !dbUser.isActive) {
          return { ...session, user: undefined as any }
        }
        session.user.id = dbUser.id
        ;(session.user as any).role = dbUser.role
        ;(session.user as any).mustChangePassword = dbUser.mustChangePassword
        session.user.name = dbUser.name
        session.user.email = dbUser.email
      }
      return session
    },
  },
}
