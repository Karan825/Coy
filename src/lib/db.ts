import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "./seed";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  serverlessInitPromise: Promise<void> | undefined;
};

const isServerlessTmpMode =
  process.env.VERCEL === "1" &&
  (!process.env.DATABASE_URL ||
    process.env.DATABASE_URL.startsWith("file:./"));

function createPrismaClient(): PrismaClient {
  if (isServerlessTmpMode) {
    return new PrismaClient({
      datasources: {
        db: { url: "file:/tmp/coy-discover.db" },
      },
      log: ["error"],
    });
  }

  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const SERVERLESS_DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "photoUrl" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS "Profile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "photoUrl" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "interests" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS "Swipe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "swiperId" TEXT NOT NULL,
    "swipedProfileId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Swipe_swiperId_fkey" FOREIGN KEY ("swiperId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Swipe_swipedProfileId_fkey" FOREIGN KEY ("swipedProfileId") REFERENCES "Profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "IncomingLike" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fromProfileId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IncomingLike_fromProfileId_fkey" FOREIGN KEY ("fromProfileId") REFERENCES "Profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "IncomingLike_toUserId_fkey" FOREIGN KEY ("toUserId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "Match" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "matchedProfileId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Match_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Match_matchedProfileId_fkey" FOREIGN KEY ("matchedProfileId") REFERENCES "Profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS "Swipe_swiperId_idx" ON "Swipe"("swiperId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Swipe_swiperId_swipedProfileId_key" ON "Swipe"("swiperId", "swipedProfileId")`,
  `CREATE INDEX IF NOT EXISTS "IncomingLike_toUserId_idx" ON "IncomingLike"("toUserId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "IncomingLike_fromProfileId_toUserId_key" ON "IncomingLike"("fromProfileId", "toUserId")`,
  `CREATE INDEX IF NOT EXISTS "Match_userId_createdAt_idx" ON "Match"("userId", "createdAt")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Match_userId_matchedProfileId_key" ON "Match"("userId", "matchedProfileId")`,
];

export async function ensureServerlessDbReady(db: PrismaClient): Promise<void> {
  if (!isServerlessTmpMode || db !== prisma) {
    return;
  }

  if (!globalForPrisma.serverlessInitPromise) {
    globalForPrisma.serverlessInitPromise = (async () => {
      for (const stmt of SERVERLESS_DDL_STATEMENTS) {
        await db.$executeRawUnsafe(stmt);
      }
      const existingCount = await db.profile.count();
      if (existingCount === 0) {
        await seedDatabase(db);
      }
    })().catch((err) => {
      globalForPrisma.serverlessInitPromise = undefined;
      throw err;
    });
  }

  await globalForPrisma.serverlessInitPromise;
}
