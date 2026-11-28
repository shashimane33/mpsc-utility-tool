# D1 Migrations

Sequential, additive SQL migrations for MPSC.ai (`DB` binding).

## Naming Convention
`NNNN_<short_description>.sql` (e.g., `0001_prep_attempts.sql`).
Never edit a migration file after it has been applied to QA or Production.

## Workflow
1. Test locally first:
   `npm run db:migrate:list:local`
   `npm run db:migrate:local`
2. Apply to QA (`marvel-qa`):
   `npm run db:migrate:list:qa`
   `npm run db:migrate:qa`
3. Production (`marvel`) is applied only during a reviewed release step:
   `npx wrangler d1 migrations list DB --remote --env production`
   `npx wrangler d1 migrations apply DB --remote --env production`