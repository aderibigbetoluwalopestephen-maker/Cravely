import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  cravelyPrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.cravelyPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.cravelyPrisma = prisma;
}
