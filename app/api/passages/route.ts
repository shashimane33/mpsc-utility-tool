// app/api/passages/route.ts
import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';

type D1DatabaseBinding = {
  prepare: (q: string) => {
    bind: (...a: unknown[]) => {
      all: () => Promise<{ results: Array<{ passage: string }> }>;
    };
  };
};

const PASSAGE_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get('lang') === 'mr' ? 'mr' : 'en';
  const poolSql = 'SELECT passage FROM typing_passages WHERE language = ? LIMIT 50';

  try {
    const isDev = process.env.NODE_ENV === 'development';

    // 1. Production / Cloudflare Worker Runtime Binding (OpenNext)
    if (!isDev) {
      // Cache the language pool inside Cloudflare's free Cache API for 1h to avoid scanning D1 on every typing run
      try {
        if (typeof caches !== 'undefined') {
          const edgeCache = await caches.open('typing-passages');
          const poolKey = `https://cache.local/typing-passages-pool/${lang}`;
          const cachedPool = await edgeCache.match(poolKey);
          if (cachedPool) {
            const list = (await cachedPool.json()) as string[];
            if (Array.isArray(list) && list.length > 0) {
              const passage = list[Math.floor(Math.random() * list.length)];
              return NextResponse.json(
                { passage, source: 'd1-edge-cache' },
                { headers: PASSAGE_CACHE_HEADERS }
              );
            }
          }
        }
      } catch {
        // Cache API unavailable; fall through to D1
      }

      let d1: D1DatabaseBinding | undefined;

      try {
        const { env } = await getCloudflareContext({ async: true });
        d1 = (env as { DB?: D1DatabaseBinding })?.DB;
      } catch {
        // getCloudflareContext may throw in pure local Node environments without dev context
      }

      if (!d1 && typeof process !== 'undefined') {
        d1 = (process.env as unknown as { DB?: D1DatabaseBinding })?.DB;
      }

      if (d1 && typeof d1.prepare === 'function') {
        try {
          const { results } = await d1.prepare(poolSql).bind(lang).all();
          const pool = (results ?? [])
            .map((r) => r.passage)
            .filter((p): p is string => typeof p === 'string' && p.length > 0);
          if (pool.length > 0) {
            try {
              if (typeof caches !== 'undefined') {
                const edgeCache = await caches.open('typing-passages');
                await edgeCache.put(
                  `https://cache.local/typing-passages-pool/${lang}`,
                  new Response(JSON.stringify(pool), {
                    headers: { 'cache-control': 'max-age=3600' },
                  })
                );
              }
            } catch {
              // Non-fatal
            }
            const passage = pool[Math.floor(Math.random() * pool.length)];
            return NextResponse.json(
              { passage, source: 'd1-binding' },
              { headers: PASSAGE_CACHE_HEADERS }
            );
          }
        } catch (d1Error) {
          console.warn('Production D1 Binding failed, falling back to HTTP...', d1Error);
        }
      }
    }

    // 2. Local Development (`npm run dev`) or Fallback -> Direct query to remote 'marvel' D1 via HTTP API
    const sql = 'SELECT passage FROM typing_passages WHERE language = ? ORDER BY RANDOM() LIMIT 1';
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const databaseId = process.env.CLOUDFLARE_DATABASE_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;

    if (accountId && databaseId && apiToken) {
      const cfRes = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sql,
            params: [lang],
          }),
          cache: 'no-store',
        }
      );

      const cfData = await cfRes.json();
      const passage = cfData?.result?.[0]?.results?.[0]?.passage;

      if (passage) {
        return NextResponse.json({ passage, source: 'd1-remote-http' });
      } else {
        console.error('D1 API Error or Empty Table:', JSON.stringify(cfData, null, 2));
      }
    }
  } catch (error) {
    console.error('D1 Fetch Error:', error);
  }

  // 3. Fallback only if both fail
  const fallback =
    lang === 'mr'
      ? 'महाराष्ट्र शासनाच्या विविध विभागांमध्ये पारदर्शक कारभार चालवणे हे प्रत्येक प्रशासकीय अधिकाऱ्याचे कर्तव्य आहे.'
      : 'effective governance requires absolute transparency and accountability at every level of public administration.';

  return NextResponse.json({ passage: fallback, source: 'fallback' });
}