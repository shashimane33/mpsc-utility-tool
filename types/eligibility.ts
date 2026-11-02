export type Gender = 'male' | 'female' | 'transgender';

export type Category =
  | 'open'
  | 'obc'
  | 'sc'
  | 'st'
  | 'vjdt'
  | 'ntb'
  | 'ntc'
  | 'ntd'
  | 'sbc'
  | 'ews';

export type Qualification =
  | 'any_graduate'
  | 'engineering'
  | 'law'
  | 'agriculture'
  | 'medical'
  | 'final_year';

export interface CandidateProfile {
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  gender: Gender;
  isDomicile: boolean;
  category: Category;
  isPwd: boolean;
  isExServiceman: boolean;
  isSports: boolean;
  isGovtOrOrphan: boolean;
  qualification: Qualification;
}

export interface ExactAge {
  years: number;
  months: number;
  days: number;
  decimalYears: number;
}

export type EligibilityStatus = 'eligible' | 'conditional' | 'ineligible';

export interface ExamEvaluation {
  id: string;
  title: string;
  group: string;
  status: EligibilityStatus;
  badgeText: string;
  minAge: number;
  maxAge: number;
  yearsRemaining: number;
  notes: string[];
  documents: string[];
  showTypingLink?: boolean;
}