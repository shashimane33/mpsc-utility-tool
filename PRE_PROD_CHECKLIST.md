# MPSC.ai — Pre-Production Deployment Checklist

Follow this sequence strictly before deploying `main` or applying any migration to Production (`marvel` D1).

---

## 1. Mandatory Pre-Migration Production Backup

Always export a full snapshot of Production D1 (`marvel`) **before** applying any migration:

```powershell
npx wrangler d1 export DB --remote --env production --output tmp/marvel-backup-YYYY-MM-DD.sql
```

Confirm the exported `.sql` file is non-empty before proceeding.

---

## 2. Verification Gates (Local + QA)

Run all automated checks locally and confirm every gate passes:

```powershell
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm run build:qa
```

Validate QA D1 question data and image assets:

```powershell
npm run db:validate:qa
```

---

## 3. Production D1 Migrations & Data Validation

1. Inspect pending migrations on Production:
   ```powershell
   npx wrangler d1 migrations list DB --remote --env production
   ```
2. Apply migrations (after verifying backup in Step 1):
   ```powershell
   npx wrangler d1 migrations apply DB --remote --env production
   ```
3. Validate every published paper, JSON payload, answer key, and `public/images/questions/*` asset against Production D1:
   ```powershell
   node scripts/validate-pyq-data.mjs --prod
   ```

---

## 4. Environment & Auth Parity Check

- Verify Production Cloudflare Worker (`mpsc-ai`) secrets match the Production Supabase project (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- Verify `NEXT_PUBLIC_SITE_URL` is `https://mpsc.ai` (configured in `wrangler.jsonc`).
- Confirm Supabase Production Auth redirect URLs allow `https://mpsc.ai/auth/callback`.

---

## 5. Deploy & Live Smoke Verification

1. Deploy production build:
   ```powershell
   npm run deploy:production
   ```
2. Smoke-check live production endpoints:
   - `https://mpsc.ai/robots.txt` (allows `/` and `/prep/sample`; disallows `/api/`, `/auth/`, `/prep/attempts/`, `/prep/profile`)
   - `https://mpsc.ai/sitemap.xml` (lists all published papers)
   - `https://mpsc.ai/prep/previous-papers` (all published papers & diagram images load cleanly)
   - Sign in, start/pause/resume/submit one Exam Mode attempt and one Practice Mode attempt.
