import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/**
 * Small-site caching stack:
 *
 *   R2          stores prerendered pages and ISR payloads.
 *   DO queue    deduplicates time-based revalidations across isolates.
 *   D1          stores tag/path invalidations so `revalidateTag` from the
 *               Sanity webhook reaches every isolate.
 *
 * All three have free tiers that are comfortably above a personal site.
 */
export default defineCloudflareConfig({
    incrementalCache: r2IncrementalCache,
    queue: doQueue,
    tagCache: d1NextTagCache,
});
