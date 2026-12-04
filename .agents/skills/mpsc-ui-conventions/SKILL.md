---
name: mpsc-ui-conventions
description: >-
  Enforces MPSC.ai UI/UX conventions, Kinetic Study Studio visual tokens,
  bilingual Devanagari typography, above-the-fold layout framing, GPU-only
  micro-animations, and responsive guardrails. Use when designing, building,
  updating, or reviewing UI components, pages, or styles in MPSC.ai, and update
  this skill whenever the user provides new UI improvement guides, rules, or
  design prompts.
---

# MPSC.ai UI Conventions

Living UI/UX design and implementation guide for **MPSC.ai**.

## Living Maintenance Rule

Whenever the user provides new UI improvement guides, visual rules, layout preferences, or UI/UX design prompts for MPSC.ai:
1. Apply the requested changes to the codebase.
2. **Update this skill (`SKILL.md`)** in the same turn so new conventions, layout patterns, tokens, or guardrails persist for future tasks.
3. Keep rules concise, concrete, and verified against actual files in the repo (never invent unused tokens or components).

---

## 1. Aesthetic Direction: Kinetic Study Studio

MPSC.ai pairs editorial Swiss-grid clarity with a warm, high-contrast study desk aesthetic:
- **Light Blueprint Surface** (`#faf9f6`, `.bg-blueprint-light` 24px subtle grid in `app/globals.css`) for primary study, tools, and above-the-fold hero zones.
- **Deep Obsidian Showcase** (`#0b0f19`, `.bg-blueprint-dark` 24px subtle white-grid in `app/globals.css`) for high-contrast feature showcases and footer (`Footer.tsx`).
- **Card & Control Surfaces**:
  - Page surface: `--color-surface: #f8fafc` (`bg-slate-50`)
  - Elevated cards: `--color-card: #ffffff` with hairline borders (`border-slate-200/90`) and restrained shadows (`shadow-xl shadow-slate-900/5` or `shadow-xs`).
  - Frosted sticky header: `bg-[#FAF9F6]/85 backdrop-blur-md border-b border-slate-200/70` (`Navbar.tsx`).

### Color Tokens (`app/globals.css` & Brand Palette)
- **Primary Ink**: `--color-ink: #0f172a` (`slate-900`)
- **Muted Copy (WCAG AA)**: `--color-muted: #334155` (`slate-700`, avoid washed-out light grays for body copy)
- **Brand Saffron / Amber Accent**: `--color-brand: #ea580c` and primary CTA `#FF6B00` (hover `#e56000`), paired with soft amber badges (`bg-amber-50/90 text-amber-900 border-amber-200`)
- **Semantic Accents**:
  - Indigo (`#4F46E5` / `indigo-50`/`indigo-800`): Custom Practice, analytics, subject tags
  - Emerald (`#10B981` / `emerald-50`/`emerald-800`): Correct answers, improved status, privacy badges
  - Rose (`rose-50`/`rose-800`): Negative marking (`-0.25`), weak subjects (`< 50%`), `Needs Practice` status
  - Violet (`violet-500`/`violet-600`): Marked-for-review question palette states

---

## 2. Typography & Bilingual Devanagari Rules

- **Fonts (`app/layout.tsx`)**:
  - Latin UI & headings: `Inter` (`--font-inter`, `font-sans`)
  - Devanagari / Marathi: `Mukta` (`--font-mukta`, weights `400`, `500`, `600`, `700`)
  - Numeric readouts (timers, marks `+1.0` / `-0.25`, percentages, question counters): `font-mono tabular-nums` or `tabular-nums` so numbers never jitter when ticking.
- **Devanagari Clipping Guard**:
  - Always apply `.font-devanagari` (`line-height: 1.75` in `app/globals.css`) on Marathi question stems.
  - Do **not** pair tight line-height utilities (`leading-tight`, `leading-snug`) onto the Marathi stem when `language === "mr"` — keep `.font-devanagari` so matras and velantis never clip vertically.
- **Bilingual Defaults**:
  - Default interactive PYQ previews and attempts to Marathi (`"mr"`).
  - Switching `MR / EN` must toggle question/option content in-place without resetting selected answers or rewriting global app chrome.
  - Render shared rich-question elements (`preamble`, `question`, 2-column `match_pairs`, `<img>`) consistently.

---

## 3. Layout, Rhythm & Above-the-Fold Framing

- **Responsive Design Order**: Always design and verify **Mobile (`360x800`, `390x844`) → Tablet (`768x1024`) → Desktop (`1280x800`)** with **zero horizontal overflow** (`overflow-x-clip min-w-[320px]` on `body` and `header`).
- **Color Discipline**: Restrict `#FF6B00` strictly to primary CTAs, active nav/tab states, and brand accents.
- **Homepage Hero Framing (`app/page.tsx`)**:
  - Mobile-first H1 (`text-[30px] sm:text-4xl lg:text-5xl leading-[1.12] font-black tracking-tight`), 2–3 line subtitle (`text-sm sm:text-base`), and side-by-side mobile CTAs (`grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3` with concise `< sm` labels `15-Min Free Mock` / `Official PYQs` and preserved full `aria-label`s) so the top of `HeroMiniQuiz` sits above the fold on `390x844` and the full hero fits cleanly on `1280x800`.
  - Keep `HeroMiniQuiz` option wrapper on `div.space-y-2` (for Playwright selector stability), use `py-2.5 px-3 text-sm leading-snug` (`min-h-[44px]`) on option buttons, `mt-2.5` above post-answer feedback (`mt-2` above explanation), and lock the card footer into a single non-wrapping row (`flex items-center justify-between gap-2 pt-3 border-t border-slate-100`).
  - Anchor the fold with a **Moving Trust Ticker** (`border-y border-slate-200/80 bg-white/80`): `.animate-marquee` on `< md` (`py-2.5 text-xs font-medium text-slate-600`, respecting `prefers-reduced-motion`) and static centered single-row flex bar (`md:flex md:items-center md:justify-center md:gap-8`) on `md+`.
  - Never replace the live interactive `HeroMiniQuiz` with static mock boxes when D1 preview questions are available (`open-next.config.ts` must keep `"index"` in `D1_ISR_KEYS`). Never bundle static JSON questions as a runtime fallback.
- **Utilities Marquee (`features/home/UtilitiesMarquee.tsx`)**:
  - Card width `w-[265px] sm:w-[300px]` (~1.3 cards visible on `390px`), `onTouchStart` / `onPointerDown` pause-state handling, `.no-scrollbar` + `overflow-x-auto` fallback under `prefers-reduced-motion`, and bottom preview frame (`rounded-xl bg-slate-50/80 p-3`).
- **Section Vertical Rhythm**:
  - Keep major homepage bands consistent at `py-14 lg:py-16` instead of oversized vertical gaps.
  - Keep inner preview cards compact (`p-4 sm:p-5`, `space-y-2` option rows).
- **Homepage Group C Spotlight & Compact Custom PYQ Drill Builder (`features/home/GroupCSpotlightSection.tsx`, `features/home/HomeCustomDrillBuilder.tsx`)**:
  - Gate both bands via `SHOW_GROUP_C_SPOTLIGHT` in `config/groupCSpotlight.ts` and preserve alternating Light (`#FAF9F6`) / Dark (`#0B1120` `.bg-blueprint-navy` / `#0b0f19` `.bg-blueprint-dark`) rhythm.
  - Keep `HomeCustomDrillBuilder` compact (`py-7 lg:py-8`, `p-4 sm:p-5`, `space-y-3.5`, `min-h-[36px]–[42px]` dense controls, 2-col mobile / 3–4-col tablet-desktop subject grid) so the entire section + CTA bar fits comfortably within a single desktop viewport (`<= 660px` height alongside the sticky navbar).
  - Use GPU-only micro-animations (CSS `.animate-timeline-beam` / `.animate-timeline-node`, `useAnimatedNumber` + match pill scale/ring pop, tactile `active:scale-95`, hover arrow nudge) with `motion-reduce:` / `prefers-reduced-motion` fallbacks.
- **Prep Workspace Consistency (`/prep/*`, `features/prep/components/PrepWorkspaceShell.tsx`)**:
  - Apply `.bg-blueprint-light` across Prep workspace routes (`/prep`, `/prep/previous-papers`, `/prep/custom-practice`, `/prep/my-preparation`, `/prep/mistakes`, `/prep/bookmarks`, `/prep/profile`, `/prep/sample`).
  - Keep `/prep` hero CTAs strictly hierarchical (`app/prep/page.tsx`): 3 core CTAs (`Browse Previous Year Papers →` `#FF6B00` primary full-width on `< md` + `Start 15-Min Free Mock` + `Custom PYQ Practice` side-by-side below on `< md`, single `md:` flex row on desktop), and demote `My Preparation`, `Mistake Notebook`, and `Saved Bookmarks` to a compact 3-col quick-link row (`lg:hidden`) and a subtle text quick-link strip (`hidden lg:flex`) so catalogue content stays high up the viewport.
  - Standardize Prep cards & filter panels to `rounded-2xl border border-slate-200/80 bg-white shadow-2xs` (`p-4 sm:p-6`), tablet grids `md:grid-cols-2 lg:grid-cols-3`, and headers `text-2xl sm:text-3xl font-bold text-slate-900` with `MPSC Prep / <Section>` breadcrumbs on sub-pages.
  - **Mobile (`< lg`)**: sticky edge-to-edge horizontal pill tab bar (`sticky top-16 z-30 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-slate-200/70`) wrapped in `relative` with `overflow-x-auto no-scrollbar pr-10`, `#FF6B00` active pill, and a soft right-edge fade overlay (`w-10 bg-gradient-to-l from-[#FAF9F6] via-[#FAF9F6]/80 to-transparent`). **Desktop (`lg:`)**: collapsible left sidebar (`w-60` / `w-16`).
  - **Keep `/prep/attempts/*` Distraction-Free**: Never add global chrome, blueprint backgrounds, or extra headers to the live exam runner. Use a clean solid dark scrim (`bg-slate-900/65`, no `backdrop-blur`) on live exam overlays (such as the `"Test Paused"` auto-pause modal) for smooth 60fps mobile performance.
- **Shared Utility Page Header (`components/UtilityPageHeader.tsx`)**:
  - Wrap `/mpsc-cut-offs`, `/photo-resizer`, `/omr-generator`, `/typing-simulator`, `/mpsc-booklist`, and `/eligibility-calculator` on `.bg-blueprint-light` using `<UtilityPageHeader />` (`← Back to Home` + `100% Browser-Local` / `Verified Official Data` trust pill + `text-2xl sm:text-3xl font-bold` H1 + 1-line subtitle). Ensure `min-h-[44px]` touch targets on utility buttons/selects/filter pills.
- **Profile & Onboarding UI (`/prep/profile`, `ProfileForm.tsx`, `OnboardingModal.tsx`)**:
  - Use crisp white `rounded-2xl border border-stone-200 bg-white` cards, left-aligned section headers, pill chips (`border-stone-200 bg-white text-slate-700` inactive, `border-orange-500 bg-orange-50 text-orange-700` active), and single `#FF6B00` bottom-right CTA.
  - Top identity header uses `AvatarRing` (Google photo or monogram fallback) + user display name heading (`fullName || "Aspirant Profile"`) + clean completion progress bar (without inline boost chip clutter) + right-side `Account Connected` pill (`Google` or `Email` + `Member since ...`).
  - Use uniform `min-h-[24px]` label header rows in 2-column form grids (e.g., Full Name + Verified Email) so inputs stay horizontally aligned, and use flex-row input wrappers (`shrink-0` icons + `min-w-0 flex-1` input) for searchable comboboxes so icons/clear/chevron controls never overlap input text.
  - First-time onboarding uses a lightweight 2-step modal (`OnboardingModal.tsx`, `bg-slate-900/65` scrim, top-right `Skip for now`, never redirecting users away from clicked papers/tools, suppressed on `/prep/profile`, `/prep/sample`, and `/prep/attempts/*`).

---

## 4. Navigation, Chrome & Semantic Rules

- **Brand Identity**: Use `BrandLogo` (`components/BrandLogo.tsx`) across `Navbar`, `Footer`, and `PrepWorkspaceShell` (`variant="light" | "dark"`).
- **Desktop Navbar (`components/Navbar.tsx`)**:
  - Keep top-level desktop navigation decluttered (4 items: `MPSC Prep`, `Free Tools` dropdown, `Cut-Offs`, `Booklist`) plus `AuthNavButton`.
  - Gate desktop user email pill visibility to `2xl:inline` (`>= 1536px`) and use `min-w-0` flex containers so `"Sign Out"` never clips at `1280x800`.
- **Distraction-Free Attempt Routes (`components/AppChrome.tsx`)**:
  - Hide `Navbar` and `Footer` on `/prep/attempts/*`; keep `/prep/sample` and `/prep/attempts/*` outside `PrepWorkspaceShell` sidebar chrome.
- **Interactive Semantics & Touch Targets**:
  - Never nest `<button>` inside `<Link>` / `<a>` (e.g., use `<article>` with a header `<Link>` when a card contains interactive tab buttons like `ShowcaseCards` Card 03).
  - Interactive buttons and links must clearly signal interactivity (`cursor-pointer`, visible hover/focus-visible states) and aim for `>= 42–44px` tap height on mobile.
  - Add `data-scroll-behavior="smooth"` on `<html>` (`app/layout.tsx`) to avoid Next.js 16 smooth-scroll warnings.

---

## 5. Motion, Scroll Reveals & Performance

- **Lightweight, GPU-Only CSS Motion**:
  - Prefer pure CSS transitions (`transition-colors`, `transition-transform`, `transition-[width] duration-700 ease-out`) and CSS keyframes (`.animate-marquee` in `app/globals.css`) over heavy JS animation libraries.
- **Scroll-Triggered Reveals (`features/home/ShowcaseCards.tsx`)**:
  - Use `IntersectionObserver` with `threshold: 0.25` and disconnect immediately after first intersection (`trigger once`) so elements do not jitter on repeated scrolling.
  - Initialize client reveal state identically to SSR (`false`) and fall back asynchronously via `requestAnimationFrame` when `IntersectionObserver` is unavailable (zero hydration mismatches, compliant with `react-hooks/set-state-in-effect`).
  - Pause live preview intervals on hover (`onMouseEnter`/`onMouseLeave`) and clear timers on unmount.
- **Reduced Motion**:
  - Always include `motion-reduce:transition-none` / `motion-reduce:animate-none` or `@media (prefers-reduced-motion: reduce)` fallbacks.

---

## 6. Copy & Product Truthfulness

- **Scope Privacy Messaging Accurately**:
  - Use `"100% Browser-Local • Zero File Uploads"` / `"Browser-local upload tools"` strictly for client-side utilities (`Photo Resizer`, `OMR Generator`, `Typing`, `Eligibility`).
  - Explicitly reflect `"Account-Synced Progress"` for MPSC Prep features backed by Supabase Auth + Cloudflare D1.
- **Official Marking & Data Honesty**:
  - Display official MPSC scoring (`+1.0` / `-0.25`), surface `Needs Practice` vs `Improved` states honestly, and never display unverified/static claims.

---

## 7. Verification Checklist (After UI Changes)

Run these checks after modifying UI files:
```powershell
npx tsc --noEmit --incremental false
npx eslint app components features tests e2e
npm run test:unit
npm run test:integration
```
And for full visual/responsive checks (when running locally): verify `1280x800` desktop and `390x844` / `360x800` mobile viewports with zero horizontal overflow, zero console/page errors, and intact Marathi matra rendering.
