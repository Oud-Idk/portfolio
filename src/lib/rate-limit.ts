import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";

/** Shape of the Workers Rate Limiting binding (`ratelimits` in wrangler.jsonc). */
interface RateLimitBinding {
    limit(options: {
        key: string;
        delta?: number;
    }): Promise<{ success: boolean }>;
}

declare global {
    interface CloudflareEnv {
        FORM_RATE_LIMITER?: RateLimitBinding;
    }
}

/**
 * Per-IP, per-form rate limit backed by the Workers Rate Limiting binding.
 *
 * This replaces an in-memory Map, which on Workers only counts requests that
 * happen to land in the same isolate. Counters here are shared per Cloudflare
 * location and are approximate (they update in the background), which is
 * enough for form abuse; a strict global limit would need a Durable Object.
 *
 * Fails open: local `next dev` has no binding, and a form should keep working
 * if the limiter is ever unavailable rather than reject everyone.
 */
export async function isRateLimited(scope: string): Promise<boolean> {
    let limiter: RateLimitBinding | undefined;
    try {
        const { env } = await getCloudflareContext({ async: true });
        limiter = env.FORM_RATE_LIMITER;
    } catch {
        return false;
    }
    if (!limiter) return false;

    const requestHeaders = await headers();
    const ip =
        requestHeaders.get("cf-connecting-ip") ??
        requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        "unknown";

    try {
        const { success } = await limiter.limit({ key: `${scope}:${ip}` });
        return !success;
    } catch {
        return false;
    }
}
