import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>(colName?: string) => Promise<T | null>;
  run: <T = Record<string, unknown>>() => Promise<{
    success: boolean;
    meta?: Record<string, unknown>;
    results?: T[];
  }>;
  all: <T = Record<string, unknown>>() => Promise<{
    success: boolean;
    meta?: Record<string, unknown>;
    results: T[];
  }>;
}

export interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
  batch: <T = Record<string, unknown>>(
    statements: D1PreparedStatementLike[]
  ) => Promise<
    Array<{
      success: boolean;
      meta?: Record<string, unknown>;
      results?: T[];
    }>
  >;
}

export class D1BindingUnavailableError extends Error {
  readonly code = "D1_BINDING_UNAVAILABLE";

  constructor(message = "Cloudflare D1 binding 'DB' is not available in this context.") {
    super(message);
    this.name = "D1BindingUnavailableError";
  }
}

function isD1DatabaseLike(candidate: unknown): candidate is D1DatabaseLike {
  if (!candidate || typeof candidate !== "object") {
    return false;
  }
  const record = candidate as Record<string, unknown>;
  return typeof record.prepare === "function" && typeof record.batch === "function";
}

/**
 * Resolves the 'DB' D1 binding from the OpenNext/Cloudflare runtime context.
 * Throws D1BindingUnavailableError if called outside a context with a valid DB binding.
 */
export async function getD1Binding(): Promise<D1DatabaseLike> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const envRecord = env as Record<string, unknown> | undefined;
    if (envRecord && isD1DatabaseLike(envRecord.DB)) {
      return envRecord.DB;
    }
  } catch {
    // Expected when running outside Cloudflare/OpenNext runtime context
  }

  if (typeof process !== "undefined") {
    const processEnv = process.env as unknown as Record<string, unknown>;
    if (isD1DatabaseLike(processEnv.DB)) {
      return processEnv.DB;
    }
  }

  throw new D1BindingUnavailableError();
}

export async function queryFirst<T>(
  db: D1DatabaseLike,
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const stmt = db.prepare(sql);
  const bound = params.length > 0 ? stmt.bind(...params) : stmt;
  return bound.first<T>();
}

export async function queryAll<T>(
  db: D1DatabaseLike,
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const stmt = db.prepare(sql);
  const bound = params.length > 0 ? stmt.bind(...params) : stmt;
  const result = await bound.all<T>();
  return result.results ?? [];
}