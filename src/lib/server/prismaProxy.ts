import { PrismaPg } from "@prisma/adapter-pg";
import { resolvePostgresConnectionString } from "@/lib/server/cloudflareEnv";

interface PrismaLikeClient {
  $disconnect(): Promise<void>;
  $transaction(arg: unknown, options?: unknown): Promise<unknown>;
  $queryRaw?(...args: unknown[]): Promise<unknown>;
  $executeRaw?(...args: unknown[]): Promise<unknown>;
  $queryRawUnsafe?(...args: unknown[]): Promise<unknown>;
  $executeRawUnsafe?(...args: unknown[]): Promise<unknown>;
}

/**
 * Create a Cloudflare-Workers-safe Prisma proxy that opens a short-lived
 * `@prisma/adapter-pg` client (`max: 1, maxUses: 1`) per operation using
 * Hyperdrive (in Workers) or `process.env[envVarName]` (in local dev),
 * preventing cross-request socket reuse errors in `workerd`.
 */
export function createCloudflarePrismaProxy<TClient extends object>(options: {
  ClientClass: new (opts: { adapter: PrismaPg }) => TClient;
  hyperdriveBinding: string;
  envVarName: string;
}): TClient {
  const createClient = async (): Promise<TClient & PrismaLikeClient> => {
    const connectionString = await resolvePostgresConnectionString(
      options.hyperdriveBinding,
      options.envVarName,
    );
    if (!connectionString) {
      throw new Error(
        `Database connection not configured (${options.hyperdriveBinding} / ${options.envVarName}).`,
      );
    }
    const adapter = new PrismaPg({
      connectionString,
      max: 1,
      maxUses: 1,
    });
    return new options.ClientClass({ adapter }) as TClient & PrismaLikeClient;
  };

  const withClient = async <T>(fn: (client: TClient & PrismaLikeClient) => Promise<T>): Promise<T> => {
    const client = await createClient();
    try {
      return await fn(client);
    } finally {
      await client.$disconnect().catch(() => {});
    }
  };

  const rootMethods = new Set([
    "$transaction",
    "$queryRaw",
    "$executeRaw",
    "$queryRawUnsafe",
    "$executeRawUnsafe",
  ]);

  return new Proxy({} as TClient, {
    get(_target, prop) {
      if (prop === "$connect" || prop === "$disconnect") {
        return async () => {};
      }
      if (prop === "then") {
        return undefined;
      }
      if (typeof prop === "string" && rootMethods.has(prop)) {
        return (...args: unknown[]) =>
          withClient((client) => {
            const method = (client as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>)[prop];
            return method.apply(client, args);
          });
      }

      // Model delegate proxy (e.g. db.examAttempt.findMany(...))
      return new Proxy(
        {},
        {
          get(_mTarget, methodProp) {
            if (methodProp === "then") return undefined;
            return (...args: unknown[]) =>
              withClient((client) => {
                const delegate = (client as unknown as Record<string, Record<string, (...a: unknown[]) => Promise<unknown>>>)[
                  String(prop)
                ];
                return delegate[String(methodProp)](...args);
              });
          },
        },
      );
    },
  });
}
