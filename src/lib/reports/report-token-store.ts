import { getCloudflareEnv } from "@/lib/server/cloudflareEnv";

/**
 * Temporary report file store for public report downloads via Meta WhatsApp Cloud API.
 * Uses Cloudflare R2 (`SMARTUP_R2`) on Workers, falling back to Cloudflare KV (`SMARTUP_KV`)
 * or an in-memory map in local non-Workers environments. Files expire after 1 hour.
 */

export interface CachedReportFile {
  buffer: Buffer;
  filename: string;
  contentType: string;
  expiresAt: number;
}

const REPORT_TTL_SECONDS = 3600;
const R2_PREFIX = "temp-reports/";
const KV_PREFIX = "temp-report:";
const memoryFallbackStore = new Map<string, CachedReportFile>();

/**
 * Store a report file buffer and return a unique download token.
 */
export async function storeReportFile(
  buffer: Buffer,
  filename: string,
  contentType: string = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
): Promise<string> {
  const token = `rpt_${crypto.randomUUID().replace(/-/g, "")}`;
  const expiresAt = Date.now() + REPORT_TTL_SECONDS * 1000;
  const cfEnv = await getCloudflareEnv();

  const r2 = cfEnv.SMARTUP_R2 as R2Bucket | undefined;
  if (r2) {
    await r2.put(`${R2_PREFIX}${token}`, new Uint8Array(buffer), {
      httpMetadata: { contentType },
      customMetadata: {
        filename,
        contentType,
        expiresAt: String(expiresAt),
      },
    });
    return token;
  }

  const kv = cfEnv.SMARTUP_KV as KVNamespace | undefined;
  if (kv) {
    await kv.put(
      `${KV_PREFIX}${token}`,
      JSON.stringify({
        base64: buffer.toString("base64"),
        filename,
        contentType,
        expiresAt,
      }),
      { expirationTtl: REPORT_TTL_SECONDS },
    );
    return token;
  }

  memoryFallbackStore.set(token, { buffer, filename, contentType, expiresAt });
  return token;
}

/**
 * Retrieve a cached report file buffer by token.
 */
export async function getReportFile(token: string): Promise<CachedReportFile | null> {
  const cfEnv = await getCloudflareEnv();

  const r2 = cfEnv.SMARTUP_R2 as R2Bucket | undefined;
  if (r2) {
    const obj = await r2.get(`${R2_PREFIX}${token}`);
    if (!obj) return null;
    const expiresAt = Number(obj.customMetadata?.expiresAt || 0);
    if (expiresAt > 0 && expiresAt < Date.now()) {
      await r2.delete(`${R2_PREFIX}${token}`).catch(() => {});
      return null;
    }
    const arrayBuffer = await obj.arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      filename: obj.customMetadata?.filename || "report.xlsx",
      contentType:
        obj.customMetadata?.contentType ||
        obj.httpMetadata?.contentType ||
        "application/octet-stream",
      expiresAt: expiresAt || Date.now() + REPORT_TTL_SECONDS * 1000,
    };
  }

  const kv = cfEnv.SMARTUP_KV as KVNamespace | undefined;
  if (kv) {
    const raw = await kv.get(`${KV_PREFIX}${token}`);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as {
        base64: string;
        filename: string;
        contentType: string;
        expiresAt: number;
      };
      if (parsed.expiresAt < Date.now()) {
        await kv.delete(`${KV_PREFIX}${token}`).catch(() => {});
        return null;
      }
      return {
        buffer: Buffer.from(parsed.base64, "base64"),
        filename: parsed.filename,
        contentType: parsed.contentType,
        expiresAt: parsed.expiresAt,
      };
    } catch {
      return null;
    }
  }

  const file = memoryFallbackStore.get(token);
  if (!file) return null;
  if (file.expiresAt < Date.now()) {
    memoryFallbackStore.delete(token);
    return null;
  }
  return file;
}
