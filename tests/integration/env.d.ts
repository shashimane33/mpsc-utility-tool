declare module "cloudflare:workers" {
  export interface ProvidedEnv {
    DB: import("@/lib/cloudflare/d1").D1DatabaseLike;
  }
  export const env: ProvidedEnv;
}