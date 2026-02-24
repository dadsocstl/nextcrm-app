import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

declare global {
  var cachedPrisma: PrismaClient | undefined;
}

// Prisma Client configuration with connection pooling and lifecycle management
const prismaClientSingleton = () => {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Please set it to a valid PostgreSQL connection string."
    );
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);

  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  // Ensure graceful shutdown on hot reload in development
  if (process.env.NODE_ENV !== "production") {
    const cleanup = async () => {
      await client.$disconnect();
    };

    process.on("beforeExit", cleanup);
    process.on("SIGINT", cleanup);
    process.on("SIGTERM", cleanup);
  }

  return client;
};

// Lazy getter - only creates the PrismaClient when first accessed
function getPrismaClient(): PrismaClient {
  if (process.env.NODE_ENV === "production") {
    return prismaClientSingleton();
  }
  if (!global.cachedPrisma) {
    global.cachedPrisma = prismaClientSingleton();
  }
  return global.cachedPrisma;
}

// Use a Proxy so that importing prismadb doesn't immediately create a connection.
// The PrismaClient is only instantiated on first property access (e.g., prismadb.users.findFirst).
export const prismadb: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});
