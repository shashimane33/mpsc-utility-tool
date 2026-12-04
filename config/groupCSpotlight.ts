/**
 * Feature flag and configuration for the temporary homepage Group C Prelims
 * 6-Paper Spotlight and Custom PYQ Drill Builder bands.
 *
 * Set `SHOW_GROUP_C_SPOTLIGHT` to `false` to hide both homepage sections with
 * zero leftover spacing.
 */
export const SHOW_GROUP_C_SPOTLIGHT = true;

export const GROUP_C_SPOTLIGHT_CONFIG = {
  targetExamBadgeDate: "24 JAN 2027",
  targetExamFullDate: "24 January 2027",
  examCode: "group_c",
  stage: "prelims",
  officialYears: [2018, 2019, 2021, 2022, 2024, 2025] as const,
  featuredLatestYear: 2025,
} as const;
