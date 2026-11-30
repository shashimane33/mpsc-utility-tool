# MPSC Prep — Phase 6 Study Tools & Cross-Session Architecture Guide

> **Audience:** Developers and AI coding assistants working on `mpsc.ai`.
> Read this alongside [PROJECT_DECISIONS.md](file:///C:/Users/ShashikantMane/Project/mpsc-tools-project/mpsc-ai/docs/PROJECT_DECISIONS.md) and [PREP_ATTEMPT_API.md](file:///C:/Users/ShashikantMane/Project/mpsc-tools-project/mpsc-ai/docs/PREP_ATTEMPT_API.md) before modifying Bookmarks, Mistake Notebook, Custom Practice, or My Preparation.

---

## 1. Core Design Invariants (Do Not Break)

1. **Server-Verified Identity Only:**
   All APIs and private pages must resolve `user.id` from `requirePrepUser()` / `requireAuthenticatedPrepContext()` (`supabase.auth.getUser()`). Never trust a client-supplied `user_id`.
2. **D1 Feature Flags (`prep_feature_flags`):**
   - Bookmarks endpoints & `/prep/bookmarks`: gated by `prep_bookmarks`.
   - Mistake Notebook endpoints & `/prep/mistakes`: gated by `prep_mistake_notebook`.
   - Custom Practice (Step 6B): gated by `prep_custom_practice`.
   - My Preparation (Step 6C): gated by `prep_my_preparation`.
   - Shared `/api/prep/attempts/[attemptId]/*` and `/prep/attempts/[attemptId]`: **never hardcode `"prep_previous_papers"`**. Always resolve the governing flag via `requireAttemptFeatureContext(attemptId)` (`features/prep/server/attemptAccess.ts`) and `getFeatureKeyForAttempt(attempt)` (`features/prep/repositories/featureFlagRepository.ts`).
3. **Published-Only Visibility:**
   Any query reading `pyq_questions` for Bookmarks, Mistake Notebook, or Custom Practice must join `pyq_exams` with `publication_status = 'published'`.
4. **Explanations Out of Scope at Launch:**
   `pyq_questions.explanation` exists in `0001_baseline_existing_tables.sql`, but explanations are intentionally omitted from API DTOs and UI per launch scope.
5. **Private Caching & SEO:**
   - All `/api/prep/*` responses must set `Cache-Control: no-store, private`.
   - `/prep/bookmarks`, `/prep/mistakes`, `/prep/custom-practice`, `/prep/my-preparation`, and `/prep/attempts/*` are `force-dynamic`, `robots: { index: false, follow: false }`, and disallowed in `app/robots.ts`.

---

## 2. Mistake Notebook State Machine & Ingestion Rules

### Tables (`migrations/0004_prep_study_tools.sql`)
- **`prep_mistake_events`** (append-only audit log):
  - `(id, user_id, question_id, attempt_id, selected_option, is_correct, occurred_at)`
  - `selected_option` is nullable: `NULL` = unattempted (skipped), `1..4` = option chosen.
- **`prep_mistake_items`** (current per-user, per-question state):
  - `(id, user_id, question_id, status, wrong_count, last_wrong_at, last_correct_at, last_attempt_id, created_at, updated_at)`
  - `UNIQUE(user_id, question_id)`
  - `status IN ('needs_practice', 'improved')`

### What Enters the Mistake Notebook? (Confirmed Policy)
Because MPSC Prelims uses negative marking (`-0.25` by default), skipping a question usually indicates a concept gap. Therefore, **both** of the following non-cancelled outcomes on submitted attempts enter `prep_mistake_items` (`is_correct = 0`):
1. **Wrong choice:** `selected_option IS NOT NULL AND selected_option != correct_option`
2. **Unattempted (skipped):** `selected_option IS NULL`

### What Does NOT Enter?
- Cancelled questions (`is_canceled = 1`).
- Discarded attempts (`status = 'discarded'`).
- Questions answered **correctly** on first encounter (when no `prep_mistake_items` row exists yet).

### State Transitions (`recordMistakeOutcomesBatch` in `studyToolsRepository.ts`)
```text
[Not tracked] ──(wrong OR unattempted on submit/check)──▶ needs_practice (wrong_count = 1)
                                                               │         ▲
                         (correct in subsequent retry/submit)  │         │ (wrong/unattempted again)
                                                               ▼         │ (wrong_count += 1)
                                                           improved ─────┘
                                                     (wrong_count PRESERVED)
```
- **Double-Count Guard:**
  - `checkPracticeQuestion()` checks `prep_attempt_answers.is_practice_submitted` *before* calling `upsertAttemptAnswersBatch` so repeated practice-check calls never increment `wrong_count` twice.
  - `submitAttempt()` skips questions where `is_practice_submitted === 1` so Practice Mode questions checked earlier are not re-processed at attempt submit.
  - `submitAttempt()` only runs mistake ingestion when transitioning out of `in_progress` / `paused`; idempotent re-submits return early.

### Distinguishing Wrong vs. Unattempted in UI
- `listUserMistakeItems()` uses a `ROW_NUMBER()` CTE over `prep_mistake_events WHERE is_correct = 0` to attach `lastWrongSelectedOption` (`null` -> `"Unattempted (Skipped)"`, `1..4` -> `"Wrong Choice (Opt N)"`).
- `MistakeNotebookView.tsx` splits mistakes into **two primary tabs** (**Incorrect** vs **Unattempted**) with targeted Practice Mode retry buttons (`Retry Incorrect`, `Retry Unattempted`, `Retry All Needs Practice`) and explanatory hints per section.

---

## 3. Bookmarks & Study-Tool Practice Drills

- **Repository:** `features/prep/repositories/studyToolsRepository.ts`
  - `upsertBookmark`, `removeBookmark`, `listUserBookmarks`, `getUserBookmarkedQuestionIds`
  - `createStudyToolPracticeAttempt(db, userId, origin: 'bookmarks' | 'mistakes', options)`
- **How Bookmark / Mistake Drills Work:**
  - Instead of creating a separate runner UI, `createStudyToolPracticeAttempt` snapshots up to 100 matching non-cancelled questions into `prep_attempts` with:
    - `attempt_kind = 'custom_practice'`
    - `mode = 'practice'`
    - `config_snapshot_json = { "origin": "bookmarks" | "mistakes", ... }`
  - `getFeatureKeyForAttempt()` reads `config_snapshot_json.origin` so Bookmark drills enforce `prep_bookmarks` and Mistake retries enforce `prep_mistake_notebook`.
  - When a user checks or submits an answer in a Mistake Retry drill, `checkPracticeQuestion()` / `submitAttempt()` automatically calls `recordMistakeOutcomesBatch()`, transitioning solved questions to `'improved'` while keeping `wrong_count` intact.
- **UI Entry Points:**
  - Bookmark toggle button (`☆ Bookmark` / `★ Bookmarked`) is available in Practice Mode (`QuestionCard.tsx`) and post-submission Review (`AttemptResultView.tsx`), omitted during active Exam Mode to keep timed testing distraction-free.
  - Dedicated views: `/prep/bookmarks` and `/prep/mistakes`.

---

## 4. API Reference (Step 6A)

| Method & Path | Feature Flag | Purpose |
| :--- | :--- | :--- |
| `GET /api/prep/bookmarks` | `prep_bookmarks` | List user bookmarks (`?subject=&examId=`) |
| `POST /api/prep/bookmarks` | `prep_bookmarks` | Add bookmark (`{ questionId }`) |
| `DELETE /api/prep/bookmarks` | `prep_bookmarks` | Remove bookmark (`{ questionId }` or `?questionId=`) |
| `POST /api/prep/bookmarks/practice` | `prep_bookmarks` | Start Practice Mode drill from bookmarks (`{ subject?, limit?, language? }`) -> `{ attemptId, questionCount }` |
| `GET /api/prep/mistakes` | `prep_mistake_notebook` | List mistake items + summary counts (`?status=needs_practice\|improved\|all&missReason=all\|wrong\|unattempted&subject=`) |
| `POST /api/prep/mistakes/practice` | `prep_mistake_notebook` | Start Practice Mode retry from mistakes (`{ subject?, missReason?, includeImproved?, limit?, language? }`) -> `{ attemptId, questionCount }` |

---

## 5. Custom PYQ Practice Builder Contracts (Step 6B)

- **Route & APIs:**
  - Page: `/prep/custom-practice` (`force-dynamic`, `noindex`, `prep_custom_practice`)
  - `GET /api/prep/custom-practice/meta` (`prep_custom_practice`, `no-store`): returns `{ examGroups, years, subjects, cells, activeAttempts, maxActiveAttempts: 4, maxQuestionsPerSession: 100 }` without exposing `correct_option`. All filter totals and water-filling previews compute client-side from `cells` with zero extra round-trips.
  - `POST /api/prep/custom-practice/start` (`prep_custom_practice`, `no-store`): validates filters/count (`1..100`, `<= totalEligible`), enforces cap of 4 unfinished builder attempts (`409 CONFLICT_ACTIVE_ATTEMPT`, or handles explicit `autoDiscardOldest` / `replaceAttemptId`), allocates via water-filling, samples unseen-first, and inserts a Practice Mode snapshot (`mode = 'practice'`, `source_exam_id = NULL`, `duration_seconds = NULL`, `deadline_at = NULL`).
  - `POST /api/prep/attempts/[attemptId]/discard`: discards an owned unfinished custom attempt.

## 6. My Preparation Dashboard Contracts (Step 6C)

- **Route & API:**
  - Page: `/prep/my-preparation` (`force-dynamic`, `noindex`, `prep_my_preparation`)
  - `GET /api/prep/my-preparation` (`prep_my_preparation`, `no-store`): executes 4 batched queries via `getMyPreparationSummary(db, userId)` returning `{ overview, subjects, activeAttempts, recentAttempts }`.
- **Subject Mastery Threshold (`MIN_WEAK_SUBJECT_SAMPLES = 10`):**
  - `< 10` attempted non-cancelled questions -> `insufficient_data` (`Needs more data (X/10 Qs)`)
  - `>= 10` and `< 50%` -> `weak`
  - `>= 10` and `50% – 74.9%` -> `moderate`
  - `>= 10` and `>= 75%` -> `strong`
  - Clicking **Practice** on a subject row links to `/prep/custom-practice?subject=<encodedSubject>` to pre-select that subject.
