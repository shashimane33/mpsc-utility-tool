# MPSC Prep — QA & Playwright E2E Testing Guide

This guide documents how to run the MPSC.ai Playwright end-to-end (E2E) tests against `https://qa.mpsc.ai` (including parallel desktop + mobile execution) and where reports, videos, and screenshots are saved.

---

## 1. Environment Variables & Test Accounts

The QA E2E specs ([prep-attempt-happy-flow.spec.ts](../e2e/prep-attempt-happy-flow.spec.ts) and [prep-attempt-mobile.spec.ts](../e2e/prep-attempt-mobile.spec.ts)) load configuration via [qaAttemptHelpers.ts](../e2e/helpers/qaAttemptHelpers.ts) in this order (lowest → highest precedence):

1. `.env`
2. `.env.local`
3. `.env.qa`
4. Custom env file specified by `E2E_ENV_FILE` (e.g., `E2E_ENV_FILE=.env.qa`)
5. Process environment variables (`$env:...` in PowerShell / `VAR=...` in Bash)

### Required & Optional Keys

| Variable | Used By | Purpose |
| :--- | :--- | :--- |
| `E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` | `desktop-chromium` (`1280x800`) | Primary QA Supabase user for desktop Attempt Engine tests (`prep-attempt-happy-flow.spec.ts`). |
| `E2E_TEST2_EMAIL` / `E2E_TEST2_PASSWORD` | `mobile-standard` (`390x844`) | Separate QA user for mobile tests (`prep-attempt-mobile.spec.ts`) so desktop & mobile run **in parallel** without active-attempt collisions. Falls back to `E2E_MOBILE_TEST_*` then `E2E_TEST_*` if unset. |
| `E2E_TEST3_EMAIL` / `E2E_TEST3_PASSWORD` | `mobile-narrow` (`360x800`) *(optional)* | Optional 3rd QA user if running `mobile-narrow` concurrently with `mobile-standard`. Falls back to `E2E_TEST2_*`. |
| `E2E_BASE_URL` | All QA attempt specs *(optional)* | Target URL override (defaults to `https://qa.mpsc.ai`). |
| `E2E_ENV_FILE` | All QA attempt specs *(optional)* | Explicit env file path to load last (e.g., `.env.qa`). |
| `E2E_SKIP_WEBSERVER` | [playwright.config.ts](../playwright.config.ts) *(optional)* | Set to `1` when testing remote `qa.mpsc.ai` so Playwright skips starting a local `next dev` server. |

Example `.env.qa` / `.env.local` snippet:
```env
E2E_TEST_EMAIL=mpsctest+qa1@gmail.com
E2E_TEST_PASSWORD=your-qa-password
E2E_TEST2_EMAIL=mpsctest+qa2@gmail.com
E2E_TEST2_PASSWORD=your-qa-password
```

---

## 2. Running QA E2E Tests Against `https://qa.mpsc.ai`

### Parallel Run: Desktop (`1280x800`) + Mobile Standard (`390x844`)
Uses `E2E_TEST_EMAIL` for desktop and `E2E_TEST2_EMAIL` for mobile simultaneously in 2 workers:

**PowerShell:**
```powershell
$env:E2E_SKIP_WEBSERVER="1"; $env:E2E_ENV_FILE=".env.qa"; npx playwright test e2e/prep-attempt-happy-flow.spec.ts e2e/prep-attempt-mobile.spec.ts --project=desktop-chromium --project=mobile-standard --workers=2
```

**Bash / macOS / Linux:**
```bash
E2E_SKIP_WEBSERVER=1 E2E_ENV_FILE=.env.qa npx playwright test e2e/prep-attempt-happy-flow.spec.ts e2e/prep-attempt-mobile.spec.ts --project=desktop-chromium --project=mobile-standard --workers=2
```

### Mobile Narrow (`360x800`)
Run `mobile-narrow` separately (or pass `E2E_TEST3_EMAIL` / `E2E_TEST3_PASSWORD` if running all 3 projects together in parallel):

**PowerShell:**
```powershell
$env:E2E_SKIP_WEBSERVER="1"; $env:E2E_ENV_FILE=".env.qa"; npx playwright test e2e/prep-attempt-mobile.spec.ts --project=mobile-narrow
```

### Both Mobile Viewports Serially (`390x844` + `360x800`)
If `E2E_TEST3_EMAIL` is not set, run both mobile viewports with `--workers=1`:

**PowerShell:**
```powershell
$env:E2E_SKIP_WEBSERVER="1"; $env:E2E_ENV_FILE=".env.qa"; npx playwright test e2e/prep-attempt-mobile.spec.ts --project=mobile-standard --project=mobile-narrow --workers=1
```

---

## 3. Reports, Videos, Screenshots & Traces

Configured in [playwright.config.ts](../playwright.config.ts):

- **HTML Report:** `playwright-report/index.html` (generated on every run). Open interactively with:
  ```powershell
  npx playwright show-report
  ```
- **Videos (`video.webm`):** Recorded on **both pass and failure** (`video: "on"`) and saved in `test-results/<test-folder>/` + embedded in the HTML report.
- **Screenshots (`test-finished-1.png` / `test-failed-1.png`):** Captured on **every test** (`screenshot: "on"`) and embedded in the HTML report.
- **Traces (`trace.zip`):** Retained on failures (`trace: "retain-on-failure"`). Inspect with:
  ```powershell
  npx playwright show-trace test-results/<test-folder>/trace.zip
  ```

---

## 4. Full Local Verification Gates

```powershell
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm run test:e2e
```
