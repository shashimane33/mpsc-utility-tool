# MPSC Prep — Attempt Engine API Documentation

All endpoints under `/api/prep/attempts/*`:
- Require a verified Supabase session (`supabase.auth.getUser()`). Unauthenticated requests return `401 UNAUTHENTICATED`.
- Enforce D1 feature flags (`POST /api/prep/attempts` checks `prep_previous_papers`; `/api/prep/attempts/[attemptId]/*` resolves the governing flag dynamically via `getFeatureKeyForAttempt(attempt)` across `prep_previous_papers`, `prep_custom_practice`, `prep_bookmarks`, `prep_mistake_notebook`, and `prep_guest_sample`). Disabled flags return `403 FEATURE_DISABLED`.
- Enforce strict user ownership (`user_id = session.user.id`). Cross-user access returns `404` or `409`.
- Return `Cache-Control: no-store, private` so Cloudflare never caches user attempt data.

---

## 1. Create or Resume Official Paper Attempt
**`POST /api/prep/attempts`**

Creates an immutable snapshot of a published paper in `prep_attempt_questions` or resumes an existing unfinished attempt for the same `(user_id, source_exam_id, mode)`.

**Request Body:**
```json
{
  "examId": "mpsc-group-c-prelims-2018",
  "mode": "exam",
  "discardExisting": false,
  "language": "mr"
}
```

**Responses:**
- `201 Created` — New attempt created: `{ "attemptId": "uuid", "resumed": false }`
- `200 OK` — Existing active attempt resumed: `{ "attemptId": "uuid", "resumed": true }`
- `400 BAD_REQUEST` — Missing or invalid `examId`.
- `404 EXAM_NOT_FOUND` — Exam does not exist or is not published.
- `422 EXAM_EMPTY` — Published exam has zero questions.

---

## 2. Fetch Attempt State & Questions
**`GET /api/prep/attempts/:attemptId`**

Returns server-authoritative attempt metadata (`remainingSeconds`, `status`, `version`) and ordered snapshot questions with user answers.

**Answer-Key Redaction Rules:**
- **Active Exam Mode (`in_progress` / `paused`)**: `correctOption` is always `null` for non-cancelled questions.
- **Active Practice Mode**: `correctOption` is revealed only when `isPracticeSubmitted === true` (or `isCanceled === true`).
- **Submitted / Auto-Submitted**: Full `correctOption` and aggregate scores are returned.

**Responses:**
- `200 OK` — `SerializedAttemptPayload`
- `404 ATTEMPT_NOT_FOUND` — Attempt does not exist or belongs to another user.

---

## 3. Batch Autosave / Offline Flush
**`PATCH /api/prep/attempts/:attemptId/answers`**

Atomically upserts one or many dirty answers in a single D1 `batch()` call. Stale out-of-order network requests are ignored using `clientRevision >= existing.client_revision`.

**Request Body:**
```json
{
  "language": "mr",
  "answers": [
    {
      "attemptQuestionId": "uuid:q1",
      "selectedOption": 2,
      "isVisited": true,
      "isMarkedForReview": false,
      "clientRevision": 3,
      "idempotencyKey": "optional-key"
    }
  ]
}
```

**Responses:**
- `200 OK` — `{ "updated": true, "version": 4 }`
- `400 BAD_REQUEST` — `answers` is not an array.
- `409 ATTEMPT_NOT_EDITABLE` — Attempt is missing, submitted, or discarded.

---

## 4. Pause or Resume Exam Timer
**`POST /api/prep/attempts/:attemptId/pause`**

Freezes or restarts the server-authoritative timer (`deadline_at` / `paused_remaining_seconds`).

**Request Body:**
```json
{ "action": "pause" }
```
*(or `"resume"`)*

**Responses:**
- `200 OK` — `{ "status": "paused", "remainingSeconds": 2410, "deadlineAt": null, "pausedAt": "...", "version": 5 }`
- `400 BAD_REQUEST` — `action` is not `"pause"` or `"resume"`.
- `409 INVALID_STATE_TRANSITION` — Cannot pause an already-paused/submitted attempt, or resume an already-running attempt.

---

## 5. Practice Mode Instant Check
**`POST /api/prep/attempts/:attemptId/practice-check`**

Locks a single question in Practice Mode, persists the selected option, and returns immediate correctness and marks feedback.

**Request Body:**
```json
{
  "attemptQuestionId": "uuid:q1",
  "selectedOption": 2,
  "clientRevision": 1
}
```

**Responses:**
- `200 OK` — `{ "attemptQuestionId": "...", "selectedOption": 2, "correctOption": 2, "isCanceled": false, "isCorrect": true, "marksAwarded": 1 }`
- `400 BAD_REQUEST` — Missing `attemptQuestionId` or invalid `selectedOption`.
- `404 PRACTICE_CHECK_FAILED` — Attempt is not an active Practice Mode attempt or question not found.

---

## 6. Submit Attempt (Server-Only Scoring)
**`POST /api/prep/attempts/:attemptId/submit`**

Scores the attempt strictly against the snapshotted `prep_attempt_questions` rows, excludes cancelled questions, persists aggregate and subject-wise results, and returns the summary. Safe to retry (idempotent).

**Request Body:**
```json
{ "autoSubmitted": false }
```

**Responses:**
- `200 OK` — `{ "attemptId": "uuid", "summary": { ... } }`
- `404 ATTEMPT_NOT_FOUND` — Attempt not found or was discarded.

---

## 7. Discard Active Attempt
**`POST /api/prep/attempts/:attemptId/discard`**

Marks an `in_progress` or `paused` attempt as `discarded` so the user can start fresh.

**Responses:**
- `200 OK` — `{ "attemptId": "uuid", "discarded": true }`
- `404 ATTEMPT_NOT_FOUND` — Active attempt not found or already closed.
