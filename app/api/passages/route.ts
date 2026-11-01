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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get('lang') || 'en';
  const sql = 'SELECT passage FROM typing_passages WHERE language = ? ORDER BY RANDOM() LIMIT 1';

  try {
    const isDev = process.env.NODE_ENV === 'development';

    // 1. Production / Cloudflare Worker Runtime Binding (OpenNext)
    // Only attempt to use the local D1 binding if we are NOT in development
    if (!isDev) {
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
          const { results } = await d1.prepare(sql).bind(lang).all();
          if (results?.[0]?.passage) {
            return NextResponse.json({ passage: results[0].passage, source: 'd1-binding' });
          }
        } catch (d1Error) {
          console.warn('Production D1 Binding failed, falling back to HTTP...', d1Error);
        }
      }
    }

    // 2. Local Development (`npm run dev`) or Fallback -> Direct query to remote 'marvel' D1 via HTTP API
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