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

4. Export a Production backup 
   `npx wrangler d1 export DB --remote --env production --output tmp/marvel-backup-YYYY-MM-DD.sql` 

5. Force apply migration 
   `npx wrangler d1 execute DB --remote --env qa --file=migrations/0011_seed_group_c_prelims_2025.sql`
   `npx wrangler d1 execute DB --remote --env qa --file=migrations/0011_seed_group_c_prelims_2025.sql`
   `npx wrangler d1 execute DB --remote --env qa --file=migrations/0010_seed_group_c_prelims_2024.sql`