/**
 * Runtime bindings & environment accessor for Cloudflare Workers + Node.js dev.
 *
 * Inside Cloudflare Workers (`workerd`), bindings (R2, KV, Hyperdrive) live on
 * `env` imported from `"cloudflare:workers"`. Outside Workers (Node.js scripts
 * or Next.js dev), falls back cleanly to `process.env`.
 */

type CfEnv = Partial<Cloudflare.Env> & Record<string, unknown>;

/** Return the Cloudflare Worker `env` object, or `{}` outside `workerd`. */
export async function getCloudflareEnv(): Promise<CfEnv> {
  try {
    const mod = await import("cloudflare:workers");
    return ((mod as { env?: CfEnv }).env ?? {}) as CfEnv;
  } catch {
    return {};
  }
}

/** Read a string secret/var from Cloudflare `env` first, then `process.env`. */
export async function getRuntimeEnv(key: string): Promise<string | undefined> {
  const cfEnv = await getCloudflareEnv();
  const cfVal = cfEnv[key];
  if (typeof cfVal === "string" && cfVal.length > 0) {
    return cfVal;
  }
  return process.env[key];
}

/** Resolve a PostgreSQL connection string from Hyperdrive binding or env var. */
export async function resolvePostgresConnectionString(
  hyperdriveBinding: string,
  fallbackEnvVar: string,
): Promise<string | undefined> {
  const cfEnv = await getCloudflareEnv();
  const hd = cfEnv[hyperdriveBinding] as { connectionString?: string } | undefined;
  if (hd?.connectionString) {
    return hd.connectionString;
  }
  const direct = cfEnv[fallbackEnvVar];
  if (typeof direct === "string" && direct.length > 0) {
    return direct;
  }
  return process.env[fallbackEnvVar];
}

/** Check whether a database binding or fallback URL is configured. */
export async function hasDatabaseConfig(
  hyperdriveBinding: string,
  fallbackEnvVar: string,
): Promise<boolean> {
  return Boolean(await resolvePostgresConnectionString(hyperdriveBinding, fallbackEnvVar));
}
