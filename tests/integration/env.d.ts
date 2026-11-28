declare module "cloudflare:workers" {
  export interface ProvidedEnv {
    DB: import("@/lib/cloudflare/d1").D1DatabaseLike & {
      exec: (query: string) => Promise<unknown>;
    };
    TEST_MIGRATIONS: Array<{ name: string; sql: string }>;
  }
  export const env: ProvidedEnv;
}