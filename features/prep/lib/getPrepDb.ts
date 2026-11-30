import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import type { D1DatabaseLike } from "@/lib/cloudflare/d1";

export async function getPrepDb(): Promise<D1DatabaseLike | null> {
  // Never query local unmigrated Wrangler D1 during `next build` SSG/ISR prerendering
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) {
    return null;
  }

  try {
    const context = await getCloudflareContext({ async: true });
    const env = context.env as { DB?: D1DatabaseLike } | undefined;
    return env?.DB ?? null;
  } catch {
    return null;
  }
}
