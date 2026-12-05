# D1 Automated Backup & Disaster Recovery Guide

This document covers the automated Cloudflare D1 SQL backup Worker (`mpsc-db-backup-qa`) and the step-by-step commands to test, deploy, and restore backups in Local, QA, and Production.

---

## 1. Architecture & Files

- **Wrangler Config:** `wrangler.backup.jsonc`
  - **QA Worker (default):** `mpsc-db-backup-qa` (`BACKUP_PREFIX = "qa"`, `CLOUDFLARE_DATABASE_ID = 84bc1d24-acf0-4d79-afa4-395756c0a248`, Cron `0 21 * * *` UTC / **2:30 AM IST**)
  - **Production Worker (`--env production`):** `mpsc-db-backup-prod` (`BACKUP_PREFIX = "production"`, `CLOUDFLARE_DATABASE_ID = a7b7fed9-4665-4b2c-95b0-07567ba0d8a1`, Cron `15 21 * * *` UTC / **2:45 AM IST**)
  - **R2 binding:** `BACKUPS_BUCKET` → `marvel-db-backups` (private bucket, no public access)
  - `keep_vars: true` (preserves Dashboard secrets/variables on deploy)
- **Worker Entrypoint:** `scripts/d1-backup-worker.ts`
  - Invoked by Cloudflare's `scheduled(controller, env, ctx)` cron handler.
  - Calls `POST /accounts/{account_id}/d1/database/{database_id}/export` with `output_format: "polling"`.
  - Polls continuously with `current_bookmark` until `status === "complete"`.
  - Immediately downloads the SQL dump from the signed URL and stores it in `BACKUPS_BUCKET` under `<BACKUP_PREFIX>/<YYYY-MM-DD>.sql` (e.g. `qa/2026-12-05.sql`).

---

## 2. Deployment: Manual vs. Merging `qa`

**Merging into the `qa` branch will NOT automatically deploy `mpsc-db-backup-qa`.**
- The main app CI/CD deploys `wrangler.jsonc` (`mpsc-ai-qa` / `mpsc-ai`).
- Deploy the backup Worker manually from the `mpsc-ai` root whenever `wrangler.backup.jsonc` or `scripts/d1-backup-worker.ts` changes:

```powershell
# Deploy QA backup Worker
npx wrangler deploy -c wrangler.backup.jsonc

# Deploy Production backup Worker (creates mpsc-db-backup-prod if it does not exist yet)
npx wrangler deploy -c wrangler.backup.jsonc --env production

# First-time only for Prod: set the runtime secret AFTER the first deploy creates the Worker
npx wrangler secret put CLOUDFLARE_API_TOKEN -c wrangler.backup.jsonc --env production
```

*(Optional: If you want automatic deploys on `qa` merge, connect the `mpsc-db-backup-qa` Worker in Cloudflare Dashboard → Build / Git Integration with deploy command `npx wrangler deploy -c wrangler.backup.jsonc`.)*

---

## 3. Cloudflare Dashboard Settings (`mpsc-db-backup-qa`)

Go to **Cloudflare Dashboard → Workers & Pages → `mpsc-db-backup-qa` → Settings**:

### Variables and Secrets
| Name | Type | Value |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | **Secret** | Custom API Token with **Account → D1 → Edit** permission |
| `CLOUDFLARE_ACCOUNT_ID` | **Secret** (or Var) | Your Cloudflare Account ID |
| `CLOUDFLARE_DATABASE_ID` | **Secret** (or Var) | `84bc1d24-acf0-4d79-afa4-395756c0a248` (`marvel-qa`) |
| `BACKUP_PREFIX` | Plaintext Var | `"qa"` (managed by `wrangler.backup.jsonc`) |

> [!IMPORTANT]
> Read-only D1 tokens can return `401` on the `/export` endpoint. Use **Account → D1 → Edit**.

### Bindings & Triggers (managed by `wrangler.backup.jsonc`)
- **R2 Bucket Binding:** `BACKUPS_BUCKET` → `mpsc-db-backups`
- **Cron Trigger:** `0 21 * * *` (21:00 UTC / 2:30 AM IST)

---

## 4. Local Testing & Recovery Verification

### Run Backup Worker Locally
1. Ensure `.env.local` has `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_DATABASE_ID` (`84bc1d24-acf0-4d79-afa4-395756c0a248`), and `CLOUDFLARE_API_TOKEN`.
2. Start the local dev server:
   ```powershell
   npx wrangler dev -c wrangler.backup.jsonc --port 8787
   ```
3. In another terminal, trigger the scheduled handler:
   ```powershell
   curl "http://localhost:8787/cdn-cgi/local/scheduled"
   ```
4. Verify the backup object in local R2:
   ```powershell
   npx wrangler r2 object get mpsc-db-backups/qa/YYYY-MM-DD.sql --local --file .\tmp\backup-check.sql -c wrangler.backup.jsonc
   ```

### Test Recovery Locally (Isolated — Safe)
Restore into a temporary `--persist-to` directory so your main local D1 state is untouched:
```powershell
npx wrangler d1 execute DB --local --persist-to .\tmp\d1-recovery-test --file .\tmp\backup-check.sql
npx wrangler d1 execute DB --local --persist-to .\tmp\d1-recovery-test --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
```

---

## 5. Disaster Recovery Guide (QA & Production)

### Step 1: Download the Target Backup from Remote R2
Replace `qa/2026-12-05.sql` with the date key you want to restore:
```powershell
npx wrangler r2 object get mpsc-db-backups/qa/2026-12-05.sql --remote --file .\tmp\restore-2026-12-05.sql -c wrangler.backup.jsonc
```

### Step 2: Dry-Run Locally First
Always verify the downloaded `.sql` file executes cleanly in an isolated local D1 before touching QA or Production:
```powershell
npx wrangler d1 execute DB --local --persist-to .\tmp\d1-dryrun --file .\tmp\restore-2026-12-05.sql
```

### Step 3: Take a Safety Snapshot of the Current Target DB (If Accessible)
Before overwriting QA or Production, export its current state:
```powershell
# QA
npx wrangler d1 export marvel-qa --remote --output .\tmp\pre-restore-qa.sql

# Production
npx wrangler d1 export marvel --remote --output .\tmp\pre-restore-prod.sql
```

### Step 4: Restore to QA (`marvel-qa`) or Production (`marvel`)
> [!WARNING]
> D1 `/export` dumps contain `CREATE TABLE` statements. If the target database already has those tables, executing the dump directly will fail unless you either:
> - Restore into a **fresh D1 database** (recommended for zero-downtime swap by updating `database_id` in `wrangler.jsonc`), **or**
> - Drop existing tables first on the target database before running `--file`.

**Option A (Recommended — Restore to a fresh D1 database):**
1. Create a new D1 database in Cloudflare (e.g., `marvel-qa-restored` or `marvel-restored`).
2. Execute the backup file against it:
   ```powershell
   npx wrangler d1 execute <NEW_DB_NAME> --remote --file .\tmp\restore-2026-12-05.sql
   ```
3. Verify tables & row counts, then update `database_id` in `wrangler.jsonc` and deploy.

**Option B (In-place restore on QA):**
```powershell
npx wrangler d1 execute DB --remote --env qa --file .\tmp\restore-2026-12-05.sql
```

**Option C (In-place restore on Production — use extreme caution):**
```powershell
npx wrangler d1 execute DB --remote --env production --file .\tmp\restore-2026-12-05.sql
```

### Step 5: Post-Restore Verification
Check tables, migrations, and row counts:
```powershell
# QA
npx wrangler d1 execute DB --remote --env qa --command "SELECT COUNT(*) AS exams FROM pyq_exams; SELECT COUNT(*) AS questions FROM pyq_questions;"
npx wrangler d1 migrations list DB --remote --env qa

# Production
npx wrangler d1 execute DB --remote --env production --command "SELECT COUNT(*) AS exams FROM pyq_exams; SELECT COUNT(*) AS questions FROM pyq_questions;"
npx wrangler d1 migrations list DB --remote --env production
```

Clean up temporary SQL files in `.\tmp\` after verification so no database dumps remain on disk.
