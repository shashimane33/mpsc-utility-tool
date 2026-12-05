interface R2PutOptions {
  httpMetadata?: {
    contentType?: string;
  };
  customMetadata?: Record<string, string>;
}

interface R2Object {
  key: string;
  size: number;
}

interface R2BucketLike {
  put(
    key: string,
    value: ReadableStream<Uint8Array> | ArrayBuffer | ArrayBufferView | string | Blob | null,
    options?: R2PutOptions
  ): Promise<R2Object | null>;
}

interface ScheduledControllerLike {
  cron: string;
  scheduledTime: number;
  noRetry(): void;
}

interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface Env {
  BACKUPS_BUCKET: R2BucketLike;
  CLOUDFLARE_ACCOUNT_ID: string;
  CLOUDFLARE_DATABASE_ID: string;
  CLOUDFLARE_API_TOKEN: string;
  BACKUP_PREFIX?: string;
}

interface D1ExportResult {
  at_bookmark?: string;
  error?: string;
  filename?: string;
  messages?: string[];
  result?: {
    filename: string;
    signed_url: string;
  };
  status: string;
  success?: boolean;
  type?: string;
}

interface D1ExportApiResponse {
  success: boolean;
  errors?: Array<{ code: number; message: string }>;
  messages?: string[];
  result?: D1ExportResult;
}

const MAX_POLL_ATTEMPTS = 120;
const POLL_INTERVAL_MS = 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getBackupKey(prefix: string | undefined, scheduledTime: number): string {
  const cleanPrefix = (prefix || "qa").replace(/^\/+|\/+$/g, "");
  const date = new Date(scheduledTime || Date.now()).toISOString().slice(0, 10);
  return `${cleanPrefix}/${date}.sql`;
}

async function requestD1Export(
  accountId: string,
  databaseId: string,
  apiToken: string,
  currentBookmark?: string
): Promise<D1ExportResult> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/export`;
  const body: Record<string, string> = { output_format: "polling" };
  if (currentBookmark) {
    body.current_bookmark = currentBookmark;
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `D1 export API HTTP ${response.status} ${response.statusText}: ${errorText}`
    );
  }

  const payload = (await response.json()) as D1ExportApiResponse;
  if (!payload.success || !payload.result) {
    const details = payload.errors?.map((e) => `${e.code}: ${e.message}`).join("; ");
    throw new Error(`D1 export API failed: ${details || "Unknown error"}`);
  }

  return payload.result;
}

/**
 * Initiates a D1 SQL export and polls with `current_bookmark` until complete.
 * Continuous polling is required because Cloudflare auto-cancels idle exports.
 */
async function exportD1Database(env: Env): Promise<{ signedUrl: string; filename?: string }> {
  let bookmark: string | undefined;

  for (let attempt = 1; attempt <= MAX_POLL_ATTEMPTS; attempt++) {
    const result = await requestD1Export(
      env.CLOUDFLARE_ACCOUNT_ID,
      env.CLOUDFLARE_DATABASE_ID,
      env.CLOUDFLARE_API_TOKEN,
      bookmark
    );

    if (result.status === "complete") {
      const signedUrl = result.result?.signed_url;
      if (!signedUrl) {
        throw new Error("D1 export completed without a signed_url");
      }
      return {
        signedUrl,
        filename: result.result?.filename ?? result.filename,
      };
    }

    if (result.status === "error") {
      throw new Error(`D1 export errored: ${result.error || "Unknown export error"}`);
    }

    if (result.at_bookmark) {
      bookmark = result.at_bookmark;
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    throw new Error(
      `D1 export returned unexpected response (status="${result.status}"): ${JSON.stringify(result)}`
    );
  }

  throw new Error(`D1 export timed out after ${MAX_POLL_ATTEMPTS} poll attempts`);
}

function assertEnv(env: Env): void {
  const missing: string[] = [];
  if (!env.CLOUDFLARE_ACCOUNT_ID) missing.push("CLOUDFLARE_ACCOUNT_ID");
  if (!env.CLOUDFLARE_DATABASE_ID) missing.push("CLOUDFLARE_DATABASE_ID");
  if (!env.CLOUDFLARE_API_TOKEN) missing.push("CLOUDFLARE_API_TOKEN");
  if (!env.BACKUPS_BUCKET) missing.push("BACKUPS_BUCKET");

  if (missing.length > 0) {
    throw new Error(`Missing required environment bindings/secrets: ${missing.join(", ")}`);
  }
}

const worker = {
  async scheduled(
    controller: ScheduledControllerLike,
    env: Env,
    _ctx: ExecutionContextLike
  ): Promise<void> {
    assertEnv(env);

    const startedAt = Date.now();
    const key = getBackupKey(env.BACKUP_PREFIX, controller.scheduledTime);
    console.log(`Starting D1 backup for database ${env.CLOUDFLARE_DATABASE_ID} -> ${key}`);

    const { signedUrl, filename } = await exportD1Database(env);

    // Download immediately before the signed URL expires.
    const dumpResponse = await fetch(signedUrl);
    if (!dumpResponse.ok || !dumpResponse.body) {
      throw new Error(
        `Failed to download D1 SQL dump: HTTP ${dumpResponse.status} ${dumpResponse.statusText}`
      );
    }

    // Stream when Content-Length is provided; buffer otherwise so R2 put always knows size.
    const body = dumpResponse.headers.get("content-length")
      ? dumpResponse.body
      : await dumpResponse.arrayBuffer();

    const uploaded = await env.BACKUPS_BUCKET.put(key, body, {
      httpMetadata: {
        contentType: "application/sql",
      },
      customMetadata: {
        databaseId: env.CLOUDFLARE_DATABASE_ID,
        exportedAt: new Date(startedAt).toISOString(),
        sourceFilename: filename ?? "",
      },
    });

    console.log(
      `D1 backup complete: ${uploaded?.key ?? key} (${uploaded?.size ?? "unknown"} bytes) in ${Date.now() - startedAt}ms`
    );
  },
};

export default worker;
