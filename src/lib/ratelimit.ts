export interface RateLimitOptions {
  /** Namespace prefix (e.g. "auth:login") */
  bucket: string;
  /** Identifier such as client IP or user ID */
  key: string;
  /** Maximum requests allowed within windowMs */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

// shortcut: in-memory Map fallback is per-process on serverless; set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN for cross-instance enforcement
const memoryStore = new Map<string, number[]>();
let lastPruneAt = Date.now();

function pruneMemoryStore(now: number) {
  if (now - lastPruneAt < 60_000 && memoryStore.size < 2000) return;
  lastPruneAt = now;
  for (const [k, timestamps] of memoryStore.entries()) {
    if (timestamps.length === 0 || now - timestamps[timestamps.length - 1] > 3_600_000) {
      memoryStore.delete(k);
    }
  }
}

function checkMemoryRateLimit(opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  pruneMemoryStore(now);

  const compositeKey = `${opts.bucket}:${opts.key}`;
  const valid = (memoryStore.get(compositeKey) ?? []).filter(
    (ts) => now - ts < opts.windowMs
  );

  if (valid.length >= opts.limit) {
    const oldest = valid[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((opts.windowMs - (now - oldest)) / 1000));
    memoryStore.set(compositeKey, valid);
    return {
      allowed: false,
      limit: opts.limit,
      remaining: 0,
      retryAfterSec,
    };
  }

  valid.push(now);
  memoryStore.set(compositeKey, valid);
  return {
    allowed: true,
    limit: opts.limit,
    remaining: Math.max(0, opts.limit - valid.length),
    retryAfterSec: 0,
  };
}

async function checkUpstashRateLimit(
  opts: RateLimitOptions,
  url: string,
  token: string
): Promise<RateLimitResult | null> {
  const redisKey = `rl:${opts.bucket}:${opts.key}`;
  try {
    // Atomic INCR + PEXPIRE (only if no TTL exists) + PTTL via Upstash REST pipeline
    const res = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["PEXPIRE", redisKey, String(opts.windowMs), "NX"],
        ["PTTL", redisKey],
      ]),
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { result?: number }[];
    const count = Number(data[0]?.result ?? 1);
    const pttl = Number(data[2]?.result ?? opts.windowMs);
    const allowed = count <= opts.limit;

    return {
      allowed,
      limit: opts.limit,
      remaining: Math.max(0, opts.limit - count),
      retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((pttl > 0 ? pttl : opts.windowMs) / 1000)),
    };
  } catch {
    return null;
  }
}

export function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export async function checkRateLimit(opts: RateLimitOptions): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (upstashUrl && upstashToken) {
    const distributed = await checkUpstashRateLimit(opts, upstashUrl, upstashToken);
    if (distributed) return distributed;
  }
  return checkMemoryRateLimit(opts);
}

export function rateLimitExceededResponse(
  result: RateLimitResult,
  message = "Terlalu banyak permintaan. Coba lagi beberapa saat lagi."
) {
  return Response.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSec),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
      },
    }
  );
}
