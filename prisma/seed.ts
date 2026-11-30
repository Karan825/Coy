import { prisma } from "../src/lib/db";
import { seedDatabase } from "../src/lib/seed";

async function main() {
  await seedDatabase(prisma);
  console.log("Seeded Coy Discover database with 32 profiles and 10 incoming likes.");
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
