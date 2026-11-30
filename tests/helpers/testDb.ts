import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

export interface TestDbContext {
  dbPath: string;
  dbUrl: string;
  prisma: PrismaClient;
  cleanup: () => Promise<void>;
}

export function createTestDb(name: string): TestDbContext {
  const dbPath = path.resolve(process.cwd(), "tests", `${name}.db`);
  const dbUrl = `file:${dbPath.replace(/\\/g, "/")}`;

  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    const file = `${dbPath}${suffix}`;
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  }

  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    stdio: "pipe",
    env: {
      ...process.env,
      DATABASE_URL: dbUrl,
    },
  });

  const prisma = new PrismaClient({
    datasources: {
      db: { url: dbUrl },
    },
  });

  return {
    dbPath,
    dbUrl,
    prisma,
    cleanup: async () => {
      await prisma.$disconnect();
      for (const suffix of ["", "-journal", "-wal", "-shm"]) {
        const file = `${dbPath}${suffix}`;
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      }
    },
  };
}
