"use client";

import { useCallback, useMemo, useState } from "react";
import type { AttemptLanguage } from "@/features/prep/repositories/attemptRepository";
import {
  computeCustomPracticeDerived,
  type CustomPracticeCellBase,
  type CustomPracticeInitialFilters,
} from "@/features/prep/domain/customPracticeFilters";

interface UseCustomPracticeFiltersOptions<TCell extends CustomPracticeCellBase> {
  cells: TCell[];
  availableSubjects: string[];
  availableGroupKeys: string[];
  maxQuestionsPerSession: number;
  initialFilters?: CustomPracticeInitialFilters;
}

export function useCustomPracticeFilters<TCell extends CustomPracticeCellBase>({
  cells,
  availableSubjects,
  availableGroupKeys,
  maxQuestionsPerSession,
  initialFilters,
}: UseCustomPracticeFiltersOptions<TCell>) {
  const [selectedGroupKey, setSelectedGroupKey] = useState<string>(() => {
    if (
      initialFilters?.groupKey &&
      availableGroupKeys.includes(initialFilters.groupKey)
    ) {
      return initialFilters.groupKey;
    }
    return "all";
  });

  const [selectedYears, setSelectedYears] = useState<number[]>(
    () => initialFilters?.years ?? []
  );

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() => {
    const initial = initialFilters?.subjects ?? [];
    return initial.filter((s) => availableSubjects.includes(s));
  });

  const [requestedCountInput, setRequestedCountInput] = useState<string>(() =>
    initialFilters?.count ? String(initialFilters.count) : "20"
  );

  const [language, setLanguage] = useState<AttemptLanguage>(
    () => initialFilters?.language ?? "mr"
  );

  const derived = useMemo(
    () =>
      computeCustomPracticeDerived({
        cells,
        selectedGroupKey,
        selectedYears,
        selectedSubjects,
        requestedCountInput,
        maxQuestionsPerSession,
      }),
    [
      cells,
      selectedGroupKey,
      selectedYears,
      selectedSubjects,
      requestedCountInput,
      maxQuestionsPerSession,
    ]
  );

  const toggleYear = useCallback((year: number) => {
    setSelectedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    );
  }, []);

  const toggleSubject = useCallback((subject: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : [...prev, subject]
    );
  }, []);

  const selectAllYears = useCallback(() => setSelectedYears([]), []);
  const selectAllSubjects = useCallback(() => setSelectedSubjects([]), []);

  return {
    selectedGroupKey,
    setSelectedGroupKey,
    selectedYears,
    setSelectedYears,
    selectedSubjects,
    setSelectedSubjects,
    requestedCountInput,
    setRequestedCountInput,
    language,
    setLanguage,
    toggleYear,
    toggleSubject,
    selectAllYears,
    selectAllSubjects,
    ...derived,
  };
}
