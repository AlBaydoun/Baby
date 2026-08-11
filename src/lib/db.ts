import { PrismaClient } from '@prisma/client'

/**
 * Prisma client singleton.
 *
 * Next.js clears the module registry on every hot reload in development, which
 * would otherwise open a new connection pool on each save until the database
 * refuses connections. Stashing the client on `globalThis` survives reloads.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? [{ level: 'warn', emit: 'stdout' }, { level: 'error', emit: 'stdout' }]
        : [{ level: 'error', emit: 'stdout' }],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export type { Prisma } from '@prisma/client'
