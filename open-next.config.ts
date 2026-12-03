import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";
import type {
  CacheEntryType,
  CacheValue,
  IncrementalCache,
  WithLastModified,
} from "@opennextjs/aws/types/overrides.js";

const ONE_HOUR_SEC = 3600;
const CACHE_NAME = "incremental-cache";

// Routes that read D1 at runtime and must NOT serve empty build-time static cache
const D1_ISR_KEYS = new Set([
  "",
  "index",
  "prep",
  "prep/previous-papers",
  "sitemap.xml",
]);

function extractRouteKey(key: string): string {
  const normalized = key.replace(/\\/g, "/");
  const idx = normalized.indexOf("/$/");
  if (idx !== -1) {
    return normalized.slice(idx + 3).replace(/^\/+/, "");
  }
  return normalized.replace(/^\/+/, "");
}

function getEdgeCacheUrl(key: string, cacheType?: CacheEntryType): string {
  const buildId = process.env.OPEN_NEXT_BUILD_ID ?? "default";
  const cleanKey = key.replace(/\\/g, "/").replace(/^\/+/, "");
  return `https://cache.local/${buildId}/${cleanKey}.${cacheType ?? "cache"}`;
}

/**
 * 100% Free-Tier Cloudflare Incremental Cache:
 * - Static SSG tool routes load directly from Workers Static Assets (`ASSETS`).
 * - Dynamic ISR pages (`/`, `/prep`, `/prep/previous-papers`, `/prep/[group]/[stage]`, paper pages, `/sitemap.xml`)
 *   bypass build-time empty D1 HTML and cache live D1 renders in Cloudflare's free Cache API (`caches.open`).
 * - Zero R2, KV, or Durable Object bindings required.
 */
const freeTierHybridCache: IncrementalCache = {
  name: staticAssetsIncrementalCache.name,

  async get<CacheType extends CacheEntryType = "cache">(
    key: string,
    cacheType?: CacheType
  ): Promise<WithLastModified<CacheValue<CacheType>> | null> {
    try {
      if (typeof caches !== "undefined") {
        const cache = await caches.open(CACHE_NAME);
        const match = await cache.match(getEdgeCacheUrl(key, cacheType));
        if (match) {
          return (await match.json()) as WithLastModified<CacheValue<CacheType>>;
        }
      }
    } catch {
      // Cache API unavailable (e.g. local Node); fall through
    }

    const routeKey = extractRouteKey(key);
    if (D1_ISR_KEYS.has(routeKey)) {
      return null;
    }

    return staticAssetsIncrementalCache.get(key, cacheType);
  },

  async set<CacheType extends CacheEntryType = "cache">(
    key: string,
    value: CacheValue<CacheType>,
    cacheType?: CacheType
  ): Promise<void> {
    try {
      if (typeof caches === "undefined") return;
      const cache = await caches.open(CACHE_NAME);
      const ttl =
        "revalidate" in value && typeof value.revalidate === "number" && value.revalidate > 0
          ? value.revalidate
          : ONE_HOUR_SEC;

      await cache.put(
        getEdgeCacheUrl(key, cacheType),
        new Response(
          JSON.stringify({
            value,
            lastModified: Date.now(),
          }),
          {
            headers: {
              "cache-control": `max-age=${ttl}`,
            },
          }
        )
      );
    } catch {
      // Non-fatal if Cache API write fails
    }
  },

  async delete(key: string): Promise<void> {
    try {
      if (typeof caches === "undefined") return;
      const cache = await caches.open(CACHE_NAME);
      await cache.delete(getEdgeCacheUrl(key, "cache"));
    } catch {
      // Non-fatal
    }
  },
};

export default defineCloudflareConfig({
  incrementalCache: () => freeTierHybridCache,
  queue: "direct",
  tagCache: "dummy",
});
