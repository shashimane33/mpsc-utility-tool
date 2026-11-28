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
- Multiple concurrent unfinished custom practice attempts policy.
- Offline timer/grace policy during network loss in Exam Mode.
- Guest auth handoff mechanism across login/OAuth callback.
- Weak-subject minimum sample threshold.