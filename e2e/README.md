# MPSC.ai Playwright E2E Suite

This folder contains the Playwright end-to-end tests configured in [playwright.config.ts](../playwright.config.ts). Every test runs across **3 browser projects** (`mobile-standard` 390×844, `mobile-narrow` 360×800, and `desktop-chromium` 1280×800).

The custom reporter [skipReasonReporter.ts](./reporters/skipReasonReporter.ts) automatically prints every skipped test and its `test.skip(...)` reason at the end of the terminal output.

---

## Running Against `https://qa.mpsc.ai`

In PowerShell (with QA credentials configured in `.env.qa` / `.env.local`):

```powershell
$env:E2E_BASE_URL = "https://qa.mpsc.ai"
$env:E2E_SKIP_WEBSERVER = "1"

# Smoke suite
npm run test:e2e:smoke

# Regression suite
npm run test:e2e:regression

# Full E2E suite (use --workers=1 so desktop QA specs do not collide on the same QA user)
npx playwright test --workers=1
```

> **Note:** `npm run test:e2e:smoke` and `npm run test:e2e:regression` already include `--workers=1`. For full E2E runs with authenticated QA specs enabled, pass `--workers=1` (`npx playwright test --workers=1`) so `prep-attempt-happy-flow`, `prep-explanations`, `prep-phase6-qa`, `prep-preprod-hardening`, and `prep-rich-questions` do not race on the same desktop QA account.

---

## Expected Results (Against `https://qa.mpsc.ai` with `.env.qa` Credentials)

| Suite | Command | Total Scheduled | Expected Passed | Expected Skipped | Expected Failed |
| --- | --- | ---: | ---: | ---: | ---: |
| **Smoke (`@smoke`)** | `npm run test:e2e:smoke` | **33** | **29** | **4** | **0** |
| **Regression (`@regression`)** | `npm run test:e2e:regression` | **162** | **145** | **17** | **0** |
| **Full E2E (all specs)** | `npx playwright test --workers=1` | **192** | **173** | **19** | **0** |

> **Why `33 + 162 = 195` while Full E2E is `192`:**  
> In `e2e/prep-preprod-hardening.spec.ts`, the describe block is tagged `@regression` and the second test (`All 5 published Group C papers render in /prep/previous-papers and diagram images load cleanly @smoke`) is tagged `@smoke`. That single test case (3 project runs: 1 desktop pass + 2 mobile skips) is included in **both** `@smoke` and `@regression`.

---

## Why Expected Skips Happen (Mobile vs. Desktop Split)

Authenticated attempt-engine specs share QA test accounts (`E2E_TEST_EMAIL` on desktop; `E2E_TEST2_EMAIL` / `E2E_TEST3_EMAIL` on mobile). To avoid active-attempt collisions and duplicate coverage across viewports, specs intentionally skip non-target viewports:

### 1. Smoke (`npm run test:e2e:smoke`) — **4 Expected Skips**
All 4 skips occur on `mobile-standard` and `mobile-narrow`:
- **`e2e/prep-attempt-happy-flow.spec.ts` — `Practice Mode: Check Answer guard, instant feedback, submit & review filters @smoke`** (2 skips: `mobile-standard`, `mobile-narrow`)
  - *Expected reason:* `Desktop Attempt Engine suite (mobile viewports are covered in e2e/prep-attempt-mobile.spec.ts so desktop and mobile run in parallel without user collisions).`
  - Runs and passes on `desktop-chromium`.
- **`e2e/prep-preprod-hardening.spec.ts` — `All 5 published Group C papers render in /prep/previous-papers and diagram images load cleanly @smoke`** (2 skips: `mobile-standard`, `mobile-narrow`)
  - *Expected reason:* `Runs on desktop-chromium to avoid concurrent QA user collisions.`
  - Runs and passes on `desktop-chromium`.

### 2. Regression (`npm run test:e2e:regression`) — **17 Expected Skips**
- **`e2e/prep-attempt-happy-flow.spec.ts` (3 `@regression` tests × 2 mobile projects = 6 skips)**
  - Skipped on `mobile-standard` and `mobile-narrow` (covered on mobile by `e2e/prep-attempt-mobile.spec.ts`).
- **`e2e/prep-attempt-mobile.spec.ts` (3 `@regression` tests × 1 desktop project = 3 skips)**
  - Skipped on `desktop-chromium` (`Mobile-only Attempt Engine suite (runs on mobile-standard 390x844 and mobile-narrow 360x800).`).
- **`e2e/prep-phase6-qa.spec.ts` (2 `@regression` tests × 2 mobile projects = 4 skips)**
  - Skipped on `mobile-standard` and `mobile-narrow` (`Full cross-module flow runs on desktop-chromium to avoid concurrent QA user collisions.` / `Custom Practice flow runs on desktop-chromium.`).
- **`e2e/prep-preprod-hardening.spec.ts` (2 tests × 2 mobile projects = 4 skips)**
  - Skipped on `mobile-standard` and `mobile-narrow` (`Runs on desktop-chromium to avoid concurrent QA user collisions.`).

### 3. Full E2E (`npx playwright test --workers=1`) — **19 Expected Skips**
Combines all viewport-split skips above without double-counting `prep-preprod-hardening.spec.ts`:
- `e2e/prep-attempt-happy-flow.spec.ts`: **8 skips** (4 tests × 2 mobile projects)
- `e2e/prep-phase6-qa.spec.ts`: **4 skips** (2 tests × 2 mobile projects)
- `e2e/prep-preprod-hardening.spec.ts`: **4 skips** (2 tests × 2 mobile projects)
- `e2e/prep-attempt-mobile.spec.ts`: **3 skips** (3 tests × 1 desktop project)

---

## Additional Skips When Running Locally Without QA Env / Credentials

If you run against `http://127.0.0.1:3000` without `qa.mpsc.ai`, `E2E_RUN_*` flags, or `E2E_TEST_*` credentials in `.env.local` / `.env.qa`, the authenticated QA suites (`prep-attempt-happy-flow`, `prep-attempt-mobile`, `prep-attempt-smoke`, `prep-phase6-qa`, `prep-preprod-hardening`, `prep-rich-questions`) will also skip with an explicit message in the terminal `Skipped tests (...) — reasons:` summary.
