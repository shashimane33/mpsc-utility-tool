This is a [Next.js](https://nextjs.org) project for **MPSC.ai** (MPSC Prep + browser-local aspirant utilities), deployed on Cloudflare Workers via `@opennextjs/cloudflare` and Cloudflare D1.

## Getting Started

First, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Testing & Verification Commands

```powershell
# Static checks
npm run typecheck
npm run lint

# Vitest unit & Cloudflare D1 integration suites
npm run test:unit
npm run test:integration

# Full local Playwright E2E suite (starts local Next.js dev server)
npm run test:e2e
```

### Parallel Desktop + Mobile QA E2E Run (`https://qa.mpsc.ai`)

Runs Desktop (`desktop-chromium` with `E2E_TEST_EMAIL`) and Mobile (`mobile-standard` with `E2E_TEST2_EMAIL`) in parallel across 2 workers:

```powershell
$env:E2E_SKIP_WEBSERVER="1"; $env:E2E_ENV_FILE=".env.qa"; npx playwright test e2e/prep-attempt-happy-flow.spec.ts e2e/prep-attempt-mobile.spec.ts --project=desktop-chromium --project=mobile-standard --workers=2
```

View the generated HTML report (with screenshots and videos for both passing and failing tests):

```powershell
npx playwright show-report
# Validate question bank data & image assets (local / QA / production)
npm run db:validate:local
npm run db:validate:qa
npm run db:validate:prod
```

## Mandatory Pre-Migration Production Backup

Before applying any D1 migration to Production (`marvel`), always export a backup first:

```powershell
npx wrangler d1 export DB --remote --env production --output tmp/marvel-backup-YYYY-MM-DD.sql
```

## Documentation

- [PRE_PROD_CHECKLIST.md](PRE_PROD_CHECKLIST.md) — Mandatory production backup, D1 migration, validation (`--prod`), and live smoke checklist.
- [docs/QA_E2E_TESTING.md](docs/QA_E2E_TESTING.md) — Environment variables (`E2E_TEST_EMAIL`, `E2E_TEST2_EMAIL`), parallel & mobile Playwright commands, and report/video/trace locations.
- [docs/PREP_ATTEMPT_API.md](docs/PREP_ATTEMPT_API.md) — MPSC Prep Attempt Engine API endpoints, status codes, and redaction rules.
- [docs/HOME_SPOTLIGHT_AND_DRILL_BUILDER.md](docs/HOME_SPOTLIGHT_AND_DRILL_BUILDER.md) — Feature flag (`SHOW_GROUP_C_SPOTLIGHT`), Group C Prelims spotlight, and compact Custom PYQ Drill Builder architecture.
- [docs/PROJECT_DECISIONS.md](docs/PROJECT_DECISIONS.md) — Architecture and engineering decision log.
