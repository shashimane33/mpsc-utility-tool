import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1DatabaseLike } from "@/lib/cloudflare/d1";

export async function getPrepDb(): Promise<D1DatabaseLike | null> {
  try {
    const context = await getCloudflareContext({ async: true });
    const env = context.env as { DB?: D1DatabaseLike } | undefined;
    return env?.DB ?? null;
  } catch {
    return null;
  }
}