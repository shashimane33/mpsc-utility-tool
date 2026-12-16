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

## Sync QA DB (`marvel-qa`) Data to Local D1
Use this when you want your local `.wrangler` D1 database to match the current `marvel-qa` schema and data (run from `mpsc-ai/`):

1. Export QA database to a temporary SQL file:
   `npx wrangler d1 export DB --remote --env qa --output tmp/marvel-qa-dump.sql`
2. Clear local D1 state so `CREATE TABLE` and `d1_migrations` rows import cleanly (PowerShell):
   `Remove-Item -Recurse -Force .wrangler\state\v3\d1 -ErrorAction SilentlyContinue`
3. Import the QA dump into local D1:
   `npx wrangler d1 execute DB --local --env qa --file=tmp/marvel-qa-dump.sql`
4. Verify local migration state and data integrity:
   `npm run db:migrate:list:local`
   `npm run db:validate:local`

### Sync a Single Table or Specific Query from QA to Local
Use this when you don't want to wipe your entire local D1 database:

- **Single table data refresh (`--table` + `--no-schema`):**
  1. Export only that table's rows from QA:
     `npx wrangler d1 export DB --remote --env qa --table=prep_guest_sample_questions --no-schema --output tmp/qa-table.sql`
  2. Clear that table locally and import:
     `npx wrangler d1 execute DB --local --env qa --command="DELETE FROM prep_guest_sample_questions;"`
     `npx wrangler d1 execute DB --local --env qa --file=tmp/qa-table.sql`
- **Apply a specific migration/SQL file or command only to local D1:**
  `npx wrangler d1 execute DB --local --env qa --file=migrations/0017_explanations_mpsc-group-c-prelims-2021.sql`
  `npx wrangler d1 execute DB --local --env qa --command="UPDATE ...;"`
- **Inspect a specific query on QA (`--json`):**
  `npx wrangler d1 execute DB --remote --env qa --command="SELECT * FROM prep_guest_sample_questions ORDER BY display_order;" --json`

