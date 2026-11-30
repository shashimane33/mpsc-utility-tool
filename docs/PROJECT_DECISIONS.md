# MPSC.ai — Architecture & Decision Log

Living record of technical decisions, constraints, and non-obvious trade-offs so future code changes (human or AI) do not accidentally regress working behavior or violate agreed boundaries.

## Core Boundaries & Non-Negotiables
- **Do not touch working code without reason:** Existing utilities (`app/`, `components/`, `utils/`) stay untouched unless explicitly required by a phase/step, protected first by unit/E2E baselines.
- **D1 is runtime source of truth:** Question bank data comes from Cloudflare D1 (`pyq_exams`, `pyq_questions`), never bundled JSON in client code.
- **Data-driven catalogue:** New exam groups, stages, years, and papers must be driven by D1 data rather than hardcoded year lists or exam-specific code branches.
- **Server-authoritative Exam Mode:** Never send answer keys to the browser before submission; timers, scoring, and state transitions are enforced server-side.
- **Immutable attempt snapshots:** Attempt-time questions, options, marks, cancellation flags, and original question numbers are snapshotted per attempt so later question-bank fixes never alter historical attempts.
- **Privacy copy accuracy:** Keep "100% Client-Side / Zero Data Uploads" strictly for local-processing tools where true; clearly distinguish online account-backed MPSC Prep persistence.

## Environment & Infrastructure Decisions
- **2026-11-28 — Separate QA vs. Production D1:** Production uses `marvel` (`a7b7fed9-4665-4b2c-95b0-07567ba0d8a1`); QA and previews use `marvel-qa` (`84bc1d24-acf0-4d79-afa4-395756c0a248`). Migrations use explicit `--env qa` scripts locally/QA, and an explicit reviewed `--env production` step for `main`.
- **2026-11-28 — Scoped Cloudflare API Tokens:** Split task-specific permissions rather than broad tokens (e.g., QA D1 token with D1 Edit + Account Settings Read; separate deploy token for CI/CD).
- **2026-11-28 — Two Vitest Configs:** Keep `vitest.unit.config.ts` (jsdom + React 19 RTL for `utils/` and pure contracts) separate from `vitest.d1.config.ts` (`.mts` ESM with `@cloudflare/vitest-plugin` and isolated `DB`) to avoid bundler/runtime collisions.
- **2026-11-28 — Playwright Mobile-First + Desktop:** Test at project root `./e2e` across `360x800` (narrow mobile), `390x844` (standard mobile), and `1280x800` (desktop), asserting zero horizontal overflow and zero uncaught page errors on existing routes.

## Deferred / Open Items (Update When Resolved)
- Guest sample timer duration (proposed 15-min Exam Mode for 25 questions).
- ~~Multiple concurrent unfinished custom practice attempts policy.~~ *(Resolved 2026-11-30: Capped at 4 unfinished builder `custom_practice` sessions per user, surfaced with Resume / Restart / Discard and a transparent Discard-Oldest prompt.)*
- Offline timer/grace policy during network loss in Exam Mode.
- Guest auth handoff mechanism across login/OAuth callback.
- ~~Weak-subject minimum sample threshold.~~ *(Resolved 2026-11-30: Require `>= 10` attempted non-cancelled questions; `< 50%` = Weak, `50–74.9%` = Moderate, `>= 75%` = Strong, `< 10` = Needs more data.)*

## Phase 2 — D1 Schema, Migrations & Validation Decisions
- **2026-11-29 — Baseline Migration (`0001_baseline_existing_tables.sql`):** Uses `CREATE TABLE IF NOT EXISTS` matching the live `marvel-qa` / `marvel` DDL (`pyq_exams`, `pyq_questions`, `typing_passages`). No-op on live DBs; initializes fresh local/CI/Vitest DBs identically so all environments share one migration chain.
- **2026-11-29 — TEXT Primary Keys & Additive Hardening (`0002`):** Preserved existing `TEXT` IDs on `pyq_exams` and `pyq_questions`. Added `publication_status` (default `'draft'`), `slug`, `seo_title`, `seo_description`, `published_at`, and `updated_at`. Upgraded `(exam_id, q_no)` to a `UNIQUE` index and added `(exam_id, subject, is_canceled)` for Custom PYQ Practice.
- **2026-11-29 — Attempt Concurrency & Immutability (`0003`):** Enforced one active/paused official-paper attempt per `(user_id, source_exam_id, mode)` via partial unique index `uq_prep_attempts_active_official` without blocking `custom_practice`. `prep_attempt_questions` snapshots question content, options, marks, and `correct_option` without `ON DELETE CASCADE` from `pyq_questions`.
- **2026-11-29 — Study Tools & Server-Side Flags (`0004`, `0005`):** Added `prep_bookmarks`, append-only `prep_mistake_events`, stateful `prep_mistake_items`, `prep_feature_flags`, and `prep_guest_sample_questions`.
- **2026-11-29 — Migration-Backed Integration Tests:** `vitest.d1.config.mts` loads all `migrations/*.sql` files into isolated Miniflare D1 and executes statements sequentially in `tests/integration/applyMigrations.ts` (normalizing Windows `\r\n` endings).
- **2026-11-29 — Publication Gate Validator (`scripts/validate-pyq-data.mjs`):** Papers remain `'draft'` until validated. Validator enforces 1-based `correct_option` (`NULL` allowed only when `is_canceled = 1`), bilingual JSON integrity, `options: [null]` mapped to 4 selectable image choices, and `public/` image asset existence.
- **2026-11-29 — Curated Guest Sample (`0006`):** Deterministically seeded 25 non-cancelled questions from `mpsc-group-c-prelims-2018` balanced round-robin across subjects and ordered by original `q_no`. Safe no-op on empty test DBs.


## Phase 3 — Public PYQ Catalogue, SEO & Navigation Decisions
- **2026-11-29 — Hyphenated SEO URLs vs. Underscore DB Codes:** D1 `pyq_exams.exam_code` remains underscore-formatted (`group_c`), while public routes normalize to hyphens (`/prep/group-c/prelims/[year]/[slug]`) via `features/prep/domain/slugs.ts`.
- **2026-11-29 — Strict `published` Gate:** `catalogueRepository.ts` filters exclusively on `publication_status = 'published'` and never selects `correct_option`. Draft/archived/unknown slugs return HTTP `404`.
- **2026-11-29 — Graceful D1 Fallback (`getPrepDb.ts`):** Wraps `getCloudflareContext({ async: true })` so Cloudflare Workers (`qa.mpsc.ai` / `mpsc.ai`) query live D1 while plain Node `next build` / local Playwright runs degrade cleanly without crashing.
- **2026-11-29 — Homepage & Navbar Positioning:** Added a full-width MPSC Prep Spotlight band above Section 1 (preserving the 3-card utility/data grid symmetry), placed `MPSC Prep` first in navigation, and scoped "100% Client-Side / Zero Uploads" strictly to local browser utilities.
- **2026-11-29 — Dynamic Sitemap & QA No-Index:** `app/sitemap.ts` (`force-dynamic`) reads published D1 papers at request time; `app/robots.ts` disallows `/api/`, `/auth/`, and private `/prep/*` routes, and blocks indexing entirely on `qa.` hosts.


## Phase 4 — Auth, Session & Server-Side Access Control Decisions
- **2026-11-29 — Strict Supabase Auth Isolation:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) is used exclusively for authentication (Google OAuth, 6-digit Email OTP, Email/Password). Zero Supabase Postgres tables or Edge Functions are used; all Prep data lives in Cloudflare D1 keyed by verified `user.id`.
- **2026-11-29 — Server-Verified Identity Only:** Protected routes and Server Components validate identity via `supabase.auth.getUser()` inside `features/prep/server/authGuard.ts` (`requirePrepUser()`), never trusting client-sent `user_id` values.
- **2026-11-29 — Open-Redirect & Cache Hardening:** `sanitizeNextPath()` restricts post-login/signout redirects to relative internal paths. Auth APIs (`/api/prep/me`) return `Cache-Control: no-store, private`.
- **2026-11-29 — Fail-Closed D1 Feature Flags:** `requirePrepFeature()` checks `prep_feature_flags` in D1 and returns HTTP `403` (`FEATURE_DISABLED`) if a flag is disabled or missing.


## Phase 5 — Official Paper Attempt Engine Decisions
- **2026-11-30 — Immutable Snapshot Architecture (`0003_prep_attempts.sql`):** Starting an attempt copies all paper questions into `prep_attempt_questions` via a single atomic `INSERT ... SELECT`, isolating historical results from any later PYQ edits.
- **2026-11-30 — Server-Authoritative Timer & Pause/Resume:** Exam countdowns are anchored to D1 `deadline_at` and `paused_remaining_seconds`; client timers are display-only.
- **2026-11-30 — Offline-Safe Batch Autosave & Revision Ordering:** Client clicks write immediately to `localStorage` and flush dirty deltas via `PATCH /api/prep/attempts/[id]/answers` using `db.batch()`. Out-of-order network responses are rejected via `client_revision >= existing.client_revision`.
- **2026-11-30 — Strict Answer-Key Redaction:** `serializeAttemptResponse()` strips `correctOption` during active Exam Mode attempts, reveals it per-question in Practice Mode only after `practice-check`, and reveals all keys only after `submitted` / `auto_submitted`.

## Phase 6 — Cross-Session Study Loop Decisions
- **2026-11-30 — Mistake Notebook Scope (Wrong + Unattempted):** Because MPSC Prelims enforces negative marking, unattempted (skipped) non-cancelled questions on submitted attempts also enter `prep_mistake_items` (`status = 'needs_practice'`, `wrong_count` incremented) and `prep_mistake_events` (`selected_option = NULL`, `is_correct = 0`), alongside incorrect selections. UI distinguishes `Wrong Choice` vs `Unattempted (Skipped)` and explains the rule to aspirants.
- **2026-11-30 — Recovery Preserves `wrong_count`:** Answering a tracked Mistake Notebook item correctly in a Practice Mode check or submitted attempt transitions `prep_mistake_items.status` to `'improved'` and sets `last_correct_at`, while preserving historical `wrong_count`. Double-counting in Practice Mode is prevented via `is_practice_submitted` guards in `checkPracticeQuestion()` and `submitAttempt()`.
- **2026-11-30 — Dynamic Attempt Feature-Flag Resolution:** `app/prep/attempts/[attemptId]/page.tsx` and `/api/prep/attempts/[attemptId]/*` resolve the governing `PrepFeatureKey` from `attempt.attempt_kind` and `config_snapshot_json.origin` via `requireAttemptFeatureContext()` / `getFeatureKeyForAttempt()`, allowing `official_paper`, `custom_practice`, Bookmark drills (`prep_bookmarks`), and Mistake retries (`prep_mistake_notebook`) to share one attempt engine safely.
- **2026-11-30 — Header Clipping & `overflow-x-clip`:** `Navbar.tsx` and `AuthNavButton.tsx` gate desktop email pill visibility to `2xl:inline` (`>= 1536px`) and hide the decorative `MAHARASHTRA` badge at `lg`/`xl` (`1024px–1535px`) with `min-w-0` flex containers and `overflow-x-clip` on `body`/`header` so `"Sign Out"` never clips at `1280x800` or mobile viewports.
- **2026-11-30 — Custom Practice Mode & Sampling Rules (Step 6B):** Custom PYQ Practice is **Practice Mode only** (`attempt_kind = 'custom_practice'`, `mode = 'practice'`, `source_exam_id = NULL`, `duration_seconds = NULL`, `deadline_at = NULL`; no Exam Mode or timers). Eligible pool uses `publication_status = 'published'` and `is_canceled = 0`, computes counts client-side from `/api/prep/custom-practice/meta` with zero extra checkbox round-trips, allocates across subjects via **iterative water-filling**, and samples **unseen-first** (`is_seen = 0` before `1`).
- **2026-11-30 — Custom Practice 4-Session Cap & Mistake Notebook 2-Section Split:** Unfinished builder `custom_practice` sessions are capped at **4** (`MAX_ACTIVE_CUSTOM_ATTEMPTS = 4`); `/api/prep/custom-practice/start` returns `409 CONFLICT_ACTIVE_ATTEMPT` unless `autoDiscardOldest: true` or `replaceAttemptId` is explicitly supplied from the transparent Resume / Restart / Discard prompt. `/prep/mistakes` splits **Incorrect** vs **Unattempted** into two distinct primary tabs with independent Retry actions.
- **2026-11-30 — My Preparation Dashboard & Analytics Guardrails (Step 6C):** `myPreparationRepository.ts` uses a single 4-query `db.batch()` directly over `prep_attempts` + `prep_attempt_questions` + `prep_attempt_answers` (`is_canceled = 0`, `status IN ('submitted', 'auto_submitted')`), avoiding fragile `subject_summary_json` parsing and omitting external charting libraries. Subject mastery requires `>= 10` attempted questions (`< 50%` Weak, `50–74.9%` Moderate, `>= 75%` Strong; `< 10` displays `Needs more data`). See [PREP_STUDY_TOOLS.md](file:///C:/Users/ShashikantMane/Project/mpsc-tools-project/mpsc-ai/docs/PREP_STUDY_TOOLS.md) for full contracts.

