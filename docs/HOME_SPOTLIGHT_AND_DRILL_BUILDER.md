# Homepage Group C Spotlight & Custom PYQ Drill Builder

Documentation for the two temporary, feature-flagged sections on the MPSC.ai homepage (`app/page.tsx`):

1. **Group C Prelims 6-Paper Spotlight** (`features/home/GroupCSpotlightSection.tsx`) — Dark `#0B1120` (`.bg-blueprint-navy`)
2. **Interactive Custom PYQ Drill Builder** (`features/home/HomeCustomDrillBuilder.tsx`) — Light `#FAF9F6` (`.bg-blueprint-light`)

---

## 1. Feature Flag & Exam Date Configuration

Both sections are controlled from a single config file: **`config/groupCSpotlight.ts`**.

```ts
export const SHOW_GROUP_C_SPOTLIGHT = true;

export const GROUP_C_SPOTLIGHT_CONFIG = {
  targetExamBadgeDate: "24 JAN 2027",
  targetExamFullDate: "24 January 2027",
  examCode: "group_c",
  stage: "prelims",
  officialYears: [2018, 2019, 2021, 2022, 2024, 2025] as const,
  featuredLatestYear: 2025,
} as const;
```

### How the Flag Works
- **`SHOW_GROUP_C_SPOTLIGHT = true`**: `app/page.tsx` queries D1 for the published Group C Prelims papers and public pool matrix, and renders both sections between Section 1 (Hero + Trust Strip) and `"Everything You Need to Crack MPSC"`.
- **`SHOW_GROUP_C_SPOTLIGHT = false`**: `app/page.tsx` skips the extra D1 queries and renders `null`—leaving **zero** wrapper DOM elements and **zero** vertical spacing gap.
- **Target Exam Date**: Updating `targetExamBadgeDate` and `targetExamFullDate` in `config/groupCSpotlight.ts` updates both the top pulsing pill (`TARGET EXAM: ...`) and the calendar meta badge (`Target Exam Date: ...`) without editing JSX.

---

## 2. Homepage Section Rhythm

| Order | Section | Surface | Component / File |
|---|---|---|---|
| 1 | Hero + Trust Strip | Light (`#FAF9F6`) | `app/page.tsx` + `HeroMiniQuiz.tsx` |
| 2 *(Flagged)* | **Group C 6-Paper Spotlight** | Dark (`#0B1120`) | `features/home/GroupCSpotlightSection.tsx` |
| 3 *(Flagged)* | **Interactive Custom PYQ Drill Builder** | Light (`#FAF9F6`) | `features/home/HomeCustomDrillBuilder.tsx` |
| 4 | Everything You Need to Crack MPSC | Dark (`#0B0F19`) | `app/page.tsx` + `ShowcaseCards.tsx` |
| 5 | Free MPSC Utilities | Light (`#FAF9F6`) | `features/home/UtilitiesMarquee.tsx` |
| 6 | Footer | Dark (`#0B0F19`) | `components/Footer.tsx` |

---

## 3. Data Flow, ISR Safety & Auth Hydration

Because `app/page.tsx` is ISR-cached (`export const revalidate = 3600`), no user-specific data is ever queried or serialized during SSR:

1. **Server Render (`app/page.tsx`)**:
   - `listPublishedExamsByGroupStage(db, "group_c", "prelims")` supplies the 6 published Group C Prelims papers (`2018, 2019, 2021, 2022, 2024, 2025`) and their canonical routes (`/prep/group-c/prelims/<year>/<slug>`).
   - `getPublicCustomPracticeMetadata(db)` (`features/prep/repositories/customPracticeRepository.ts`) aggregates published, non-cancelled question counts (`e.publication_status = 'published' AND q.is_canceled = 0`) by `(exam_code, stage, exam_year, subject)` without `userId` or `correct_option`.
2. **Client Hydration (`HomeCustomDrillBuilder.tsx`)**:
   - Guests see live total counts (e.g., `84 Qs`) and the `"Free to try"` badge with zero `/api/prep/*` calls (avoiding `401` console errors).
   - Signed-in users (detected via `createSupabaseBrowserClient()?.auth.getUser()`) fetch `/api/prep/custom-practice/meta` (`cache: "no-store"`) to upgrade cells with personal `unseenCount` values (`(X new)`) and switch the footer pill to `"Account-synced progress"`.

---

## 4. Shared Custom Practice Logic & Query-Param Handoff

Business logic is shared between the homepage drill builder and `/prep/custom-practice` (`CustomPracticeBuilder.tsx`)—never duplicated:

- **`features/prep/domain/customPracticeFilters.ts`**:
  - `computeCustomPracticeDerived()` — filters cells by exam group/stage, years, and subjects; sums `totalEligible` / `totalUnseen`; runs `computeWaterFillAllocation()`; and validates count limits (`1–100` and `<= totalEligible`).
  - `buildCustomPracticeHref()` — builds `/prep/custom-practice?examCode=...&stage=...&years=...&subjects=...&count=...&lang=...`.
  - `parseCustomPracticeSearchParams()` & `buildCustomPracticeQueryString()` — parses incoming URL params and preserves them across `/auth/login?next=...` redirects in `app/prep/custom-practice/page.tsx`.
- **`features/prep/hooks/useCustomPracticeFilters.ts`**:
  - Shared React hook wrapping filter state, toggle helpers, and memoized `computeCustomPracticeDerived()` calculations for both `HomeCustomDrillBuilder.tsx` and `CustomPracticeBuilder.tsx`.

---

## 5. Compact Sizing & Motion Design

- **Single-Screen Viewport Fit**: `HomeCustomDrillBuilder.tsx` uses compact padding (`py-7 lg:py-8`, card `p-4 sm:p-5`, `space-y-3.5`) and dense responsive grids (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4` for subjects) so the entire builder fits comfortably within a standard desktop viewport (`<= 660px` section height).
- **Pure-CSS & `requestAnimationFrame` Micro-Animations** (all respect `prefers-reduced-motion: reduce` / `motion-reduce:`):
  - **Timeline Beam & Sequential Nodes** (`app/globals.css`): `.animate-timeline-beam` sweeps left-to-right across the 6-paper connector track while `.animate-timeline-node` pulses each year node in staggered sequence.
  - **Card Hover**: `-translate-y-1.5` lift, brighter orange glow, and `100 Qs · 60 min` tooltip reveal.
  - **Animated Pool Counter**: `useAnimatedNumber()` tweens `{N} Questions matching your selection` over `260ms` while pulsing the match pill (`scale-[1.04]` + `ring-2 ring-orange-400/50`) and rotating the `Layers` icon.
  - **Tactile Controls**: `active:scale-95` on year pills, subject cards, and count presets; CTA arrow nudge (`group-hover:translate-x-1`); and one-shot `IntersectionObserver` scroll-reveal.

---

## 6. Verification

- Unit tests: `tests/unit/homeSpotlightAndDrillBuilder.test.tsx`
- Playwright E2E + responsive viewport & height checks (`375px`, `768px`, `1440px`): `e2e/home-spotlight.spec.ts`
