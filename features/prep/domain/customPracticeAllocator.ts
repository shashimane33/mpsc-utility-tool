/**
 * @file customPracticeAllocator.ts
 * @description
 * Pure domain algorithms for Step 6B Custom PYQ Practice:
 * 1. Iterative water-filling equal subject allocation without replacement.
 *    When one selected subject has fewer eligible questions than its equal share,
 *    its surplus quota spills evenly across the remaining subjects that still have
 *    spare capacity so the user receives their full `requestedCount` whenever
 *    `requestedCount <= totalEligible`.
 * 2. Unseen-first question sampling (`isSeen === false` shuffled before `isSeen === true`).
 *
 * Used identically on the client (for zero-roundtrip live breakdown preview)
 * and on the server (for authoritative snapshot creation).
 */

export interface SubjectPoolInput {
  subject: string;
  available: number;
}

export interface SubjectAllocationItem {
  subject: string;
  available: number;
  allocated: number;
  /** True when the subject hit its max available pool before reaching equal share */
  isCapped: boolean;
}

export interface WaterFillAllocationResult {
  totalRequested: number;
  totalAvailable: number;
  totalAllocated: number;
  hasShortfallSpillover: boolean;
  perSubject: SubjectAllocationItem[];
}

export class AllocationValidationError extends Error {
  readonly code: "INVALID_COUNT" | "NO_SUBJECTS" | "INSUFFICIENT_POOL";

  constructor(
    code: "INVALID_COUNT" | "NO_SUBJECTS" | "INSUFFICIENT_POOL",
    message: string
  ) {
    super(message);
    this.code = code;
  }
}

/**
 * Computes water-filling equal allocation across selected subjects.
 *
 * Example: requested = 30, pools = [Polity: 20, History: 20, Science: 4]
 * -> Science is capped at 4; its remaining 6 spill evenly to Polity (13) & History (13).
 */
export function computeWaterFillAllocation(
  subjectPools: SubjectPoolInput[],
  requestedCount: number
): WaterFillAllocationResult {
  if (!Number.isInteger(requestedCount) || requestedCount < 1) {
    throw new AllocationValidationError(
      "INVALID_COUNT",
      "Requested question count must be a positive integer."
    );
  }

  const normalized = subjectPools
    .filter((item) => item.available > 0)
    .map((item) => ({
      subject: item.subject,
      available: Math.floor(item.available),
      allocated: 0,
      isCapped: false,
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject));

  if (normalized.length === 0) {
    throw new AllocationValidationError(
      "NO_SUBJECTS",
      "At least one subject with eligible questions is required."
    );
  }

  const totalAvailable = normalized.reduce((sum, s) => sum + s.available, 0);
  if (requestedCount > totalAvailable) {
    throw new AllocationValidationError(
      "INSUFFICIENT_POOL",
      `Requested ${requestedCount} questions, but only ${totalAvailable} eligible questions are available.`
    );
  }

  let remaining = requestedCount;

  while (remaining > 0) {
    const active = normalized
      .filter((s) => s.allocated < s.available)
      .sort(
        (a, b) =>
          a.allocated - b.allocated || a.subject.localeCompare(b.subject)
      );
    if (active.length === 0) break;

    const baseShare = Math.floor(remaining / active.length);
    let allocatedThisPass = 0;

    if (baseShare === 0) {
      // Fewer remaining questions than active subjects: raise the lowest water-level
      // subjects by 1 each in deterministic alphabetical order.
      for (let i = 0; i < active.length && remaining > 0; i++) {
        const target = active[i]!;
        target.allocated += 1;
        remaining -= 1;
        allocatedThisPass += 1;
      }
    } else {
      // Distribute uniform floor share first so remainders never stack on one subject
      // ahead of shortfall spillover from capped subjects.
      for (const target of active) {
        const spare = target.available - target.allocated;
        const grant = Math.min(spare, baseShare);
        target.allocated += grant;
        allocatedThisPass += grant;
        if (grant < baseShare) {
          target.isCapped = true;
        }
      }
      remaining -= allocatedThisPass;
    }

    if (allocatedThisPass === 0) break;
  }

  // Mark any subject whose final allocation equals its max pool while another subject received more
  const maxAllocated = Math.max(...normalized.map((s) => s.allocated));
  for (const item of normalized) {
    if (item.allocated === item.available && item.allocated < maxAllocated) {
      item.isCapped = true;
    }
  }

  const hasShortfallSpillover = normalized.some((item) => item.isCapped);

  return {
    totalRequested: requestedCount,
    totalAvailable,
    totalAllocated: requestedCount,
    hasShortfallSpillover,
    perSubject: normalized,
  };
}

/**
 * Fisher-Yates shuffle without mutating input array.
 */
function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Samples `count` questions from `pool`, strictly prioritizing unseen items
 * (`isSeen === false`) before falling back to previously seen items (`isSeen === true`).
 * Each tier is shuffled randomly using `rng` (defaults to `Math.random`).
 */
export function selectUnseenFirstQuestions<T extends { isSeen: boolean }>(
  pool: T[],
  count: number,
  rng: () => number = Math.random
): T[] {
  if (count <= 0 || pool.length === 0) return [];
  const unseen = shuffleWithRng(
    pool.filter((item) => !item.isSeen),
    rng
  );
  if (unseen.length >= count) {
    return unseen.slice(0, count);
  }
  const seen = shuffleWithRng(
    pool.filter((item) => item.isSeen),
    rng
  );
  return [...unseen, ...seen.slice(0, count - unseen.length)];
}
