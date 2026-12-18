# Threat model: mpsc-ai
<!-- threat-model-format: 1 -->

## System
MPSC.ai is a Next.js 16 web application deployed to Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`), backed by Cloudflare D1 (SQLite) for exam/prep state and Supabase Auth (Google OAuth & Email OTP) for user identity.
It serves both public MPSC exam utilities (client-side OMR generator, photo resizer, eligibility calculator, cut-offs, booklist) and an authenticated MPSC Prep platform (PYQ attempts, custom practice, bookmarks, mistake notebook, user profiles, and feedback).
Directories that do not ship to production: `tests/`, `e2e/`, `scripts/`, `docs/`, `migrations/README.md`, and `devDependencies` (including `jsdom`).

## Principals
- P1 Anonymous internet visitor: any unauthenticated client on the public internet. Controls: HTTP requests, query params, JSON bodies, headers (`X-Forwarded-For`, `CF-Connecting-IP` if spoofable outside Cloudflare). Trusted for: nothing.
- P2 Authenticated Prep user: a visitor with a valid Supabase session cookie (`user.id`). Controls: same as P1, plus attempt IDs, answer payloads, profile fields, custom practice filters, bookmarks, and mistake notebook actions. Trusted for: managing only their own prep attempts, profile, bookmarks, and mistakes.
- P3 Operator / Maintainer: repository and Cloudflare/Supabase administrator (`wrangler` deployments, D1 migrations, feature flags). Controls: environment secrets, `wrangler.jsonc`, D1 data. Trusted for: full system administration (assumed).

## Assets
- A1 User prep data & PII: user email, profile details (`prep_user_profiles`), exam attempts, answers, bookmarks, and mistake history in D1.
- A2 Official PYQ answer keys & scoring integrity: correct answers and explanations must not leak to unsubmitted/active exam attempts or bypass scoring rules.
- A3 Supabase session & OAuth tokens: cookie-based session integrity and open-redirect prevention during auth callback/signout.
- A4 Cloudflare D1 availability & integrity: protection against unauthenticated writes, SQL injection, and abusive feedback/API flooding.

## Wanted
- W1 Cross-user access (IDOR) to attempts, answers, results, bookmarks, mistakes, or profiles. Where: S1. Why: P2 must only read or mutate rows owned by `user.id`.
- W2 Auth bypass, session fixation, or open redirect in login/callback/signout flows. Where: S2. Why: P1 must not impersonate P2 or redirect users to attacker domains.
- W3 Premature answer-key leakage or scoring manipulation on active/unsubmitted attempts or guest samples. Where: S1, S3. Why: Preserves exam/practice integrity (A2).
- W4 SQL injection or unauthorized D1 writes via parameterized/dynamic queries or public endpoints. Where: S1, S3, S4. Why: Protects D1 data integrity (A4).
- W5 Feature-flag bypass or rate-limit bypass on public endpoints (`/api/feedback`, `/api/prep/guest-sample`). Where: S1, S3. Why: Prevents disabled modules from executing and limits abuse (assumed).

## Not wanted
- N1 Vulnerabilities or missing security controls in purely client-side static utilities (`app/omr-generator/**`, `app/photo-resizer/**`, `app/eligibility-calculator/**`, `app/mpsc-booklist/**`, `app/mpsc-cut-offs/**`, `utils/**`) that have no server trust boundary or user data persistence.
  Reason: no server trust boundary or persistent sensitive state. Source: repository architecture (assumed).
- N2 Advisories or parser bugs in `devDependencies` (e.g., `jsdom`, `vitest`, `playwright`) or `tests/` / `e2e/` files.
  Reason: does not ship to Cloudflare Worker production runtime. Source: `package.json`.
- N3 Missing generic HTTP hardening headers on static/marketing pages that are managed at the Cloudflare edge/CDN layer.
  Reason: handled elsewhere (assumed). Source: Cloudflare deployment.

## Validation
- V1 A finding must name the exact route/handler, the principal (P1/P2), the controllable input, the missing or bypassed check, and the concrete security impact on A1–A4.
- V2 Findings are verified statically against the codebase (`npm run typecheck` and `npm run test:unit` / `npm run test:integration` may be used by owners to validate fixes).

## Surfaces
### S1 Authenticated Prep & Attempt APIs
- paths: `app/api/prep/**`, `features/prep/server/**`, `features/prep/repositories/**`, `features/prep/schemas/**`
- reached by: P2 (and P1 testing for missing auth)
- input: route params (`attemptId`), query params, JSON request bodies
- invariants:
  - I1 Every authenticated prep route resolves `user.id` via `requireAuthenticatedPrepContext` or `requireAttemptFeatureContext` before reading or mutating user-scoped D1 rows. Enforced: `features/prep/server/authGuard.ts` `requireAuthenticatedPrepContext`, `features/prep/server/attemptAccess.ts` `requireAttemptFeatureContext`.
  - I2 Attempt queries scope by both `attempt_id` and `user_id` (`getAttemptRowByUser`) and check the governing feature flag (`requirePrepFeature`). Enforced: `features/prep/server/attemptAccess.ts` `requireAttemptFeatureContext`.
- sinks: D1 SQL queries (`db.prepare(...).bind(...)`), attempt state transitions, answer/explanation serialization.

### S2 Authentication & Session Management
- paths: `middleware.ts`, `app/auth/**`, `app/api/auth/**`, `lib/supabase/**`
- reached by: P1, P2
- input: cookies, OAuth `code`, `token_hash`, `type`, `next` redirect query parameter
- invariants:
  - I3 Post-auth redirects sanitize the `next` parameter to relative paths without protocol-relative prefixes (`//`, `/\`). Enforced: `lib/supabase/redirect.ts` `sanitizeNextPath`, `app/auth/callback/route.ts` `GET`.
  - I4 Protected `/prep/*` routes refresh/check Supabase session via middleware. Enforced: `middleware.ts` `middleware`, `lib/supabase/middleware.ts` `updateSupabaseSession`.
- sinks: `NextResponse.redirect`, Supabase `exchangeCodeForSession` / `verifyOtp`, cookie mutations.

### S3 Public / Unauthenticated APIs
- paths: `app/api/feedback/**`, `app/api/passages/**`, `app/api/prep/guest-sample/**`, `features/feedback/**`
- reached by: P1, P2
- input: JSON payloads, query parameters, request headers (`CF-Connecting-IP`, `X-Forwarded-For`)
- invariants:
  - I5 Feedback submissions validate payload shape/length, check honeypot, and enforce IP rate limiting before inserting into D1. Enforced: `app/api/feedback/route.ts` `POST`, `features/feedback/feedbackRepository.ts` `isFeedbackIpRateLimited`.
- sinks: D1 `INSERT` / `SELECT` queries, public JSON responses.

### S4 Cloudflare Worker & D1 Data Layer
- paths: `lib/cloudflare/**`, `wrangler.jsonc`, `next.config.ts`
- reached by: P1, P2 (indirectly through S1–S3), P3
- input: Worker bindings, environment variables, D1 queries
- invariants:
  - I6 D1 queries use bound parameters via `D1DatabaseLike` rather than string-interpolated untrusted input. Enforced: `lib/cloudflare/d1.ts`.
- sinks: D1 database binding (`DB`), Next.js / OpenNext runtime config.

## Global invariants
- G1 Every server-side mutation or read of user-owned D1 records must bind `user.id` from the verified Supabase `auth.getUser()` session, never from a client-supplied `userId`. Enforced: `features/prep/server/authGuard.ts` `getAuthenticatedPrepUser`.
