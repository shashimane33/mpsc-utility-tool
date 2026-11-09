import {
  CandidateProfile,
  Category,
  ExactAge,
  ExamEvaluation,
  Qualification,
} from '@/types/eligibility';

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'open', label: 'Open (General)' },
  { value: 'ews', label: 'EWS (Economically Weaker Section)' },
  { value: 'obc', label: 'OBC (Other Backward Class)' },
  { value: 'sc', label: 'SC (Scheduled Caste)' },
  { value: 'st', label: 'ST (Scheduled Tribe)' },
  { value: 'vjdt', label: 'VJ-A / DT (Vimukta Jati)' },
  { value: 'ntb', label: 'NT-B (Nomadic Tribe B)' },
  { value: 'ntc', label: 'NT-C (Nomadic Tribe C)' },
  { value: 'ntd', label: 'NT-D (Nomadic Tribe D)' },
  { value: 'sbc', label: 'SBC (Special Backward Category)' },
];

export const QUALIFICATIONS: { value: Qualification; label: string }[] = [
  { value: 'any_graduate', label: 'Any Graduate (BA, BCom, BSc, BCA, etc.)' },
  { value: 'engineering', label: 'Engineering Degree (BE / BTech)' },
  { value: 'agriculture', label: 'Agriculture / Allied Degree (BSc Agri / Biotech)' },
  { value: 'law', label: 'Law Degree (LLB)' },
  { value: 'medical', label: 'Medical / Pharmacy Degree (MBBS, BAMS, BPharm)' },
  { value: 'final_year', label: 'Final Year Undergraduate Student' },
];

export const REF_MONTHS = [
  { value: 0, label: '1st January' },
  { value: 1, label: '1st February' },
  { value: 2, label: '1st March' },
  { value: 3, label: '1st April' },
  { value: 4, label: '1st May' },
  { value: 5, label: '1st June' },
  { value: 6, label: '1st July' },
  { value: 7, label: '1st August' },
  { value: 8, label: '1st September' },
  { value: 9, label: '1st October' },
  { value: 10, label: '1st November' },
  { value: 11, label: '1st December' },
];

const currentYear = new Date().getFullYear();
export const REF_YEARS = [currentYear, currentYear + 1, currentYear + 2];

const NCL_CATEGORIES: Category[] = ['obc', 'vjdt', 'ntb', 'ntc', 'ntd', 'sbc'];

/**
 * Calculates exact chronological difference between two dates (fromDate -> toDate).
 */
function getDateDiff(fromDate: Date, toDate: Date): { years: number; months: number; days: number } {
  let years = toDate.getFullYear() - fromDate.getFullYear();
  let months = toDate.getMonth() - fromDate.getMonth();
  let days = toDate.getDate() - fromDate.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(toDate.getFullYear(), toDate.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

/**
 * Calculates exact chronological age as of the selected Reference Cutoff Date.
 */
export function calculateAgeOnCutoff(
  dayStr: string,
  monthStr: string,
  yearStr: string,
  cutoffDate: Date
): ExactAge | null {
  const d = parseInt(dayStr, 10);
  const m = parseInt(monthStr, 10);
  const y = parseInt(yearStr, 10);

  if (!d || !m || !y || y < 1960 || y > cutoffDate.getFullYear()) return null;

  const dob = new Date(y, m - 1, d);
  if (dob.getFullYear() !== y || dob.getMonth() !== m - 1 || dob.getDate() !== d) {
    return null; // Invalid calendar date (e.g., Feb 30)
  }

  if (dob > cutoffDate) return null;

  const { years, months, days } = getDateDiff(dob, cutoffDate);
  const decimalYears = years + months / 12 + days / 365.25;
  return { years, months, days, decimalYears };
}

function getStandardMaxAge(profile: CandidateProfile): number {
  const effectiveCategory = profile.isDomicile ? profile.category : 'open';
  let max = effectiveCategory === 'open' ? 38 : 43;

  if (profile.isDomicile) {
    if (profile.isSports || profile.isExServiceman || profile.isGovtOrOrphan) {
      max = Math.max(max, 43);
    }
    if (profile.isPwd) {
      max = Math.max(max, 45);
    }
  }
  return max;
}

function getPsiMaxAge(profile: CandidateProfile): number {
  const effectiveCategory = profile.isDomicile ? profile.category : 'open';
  let max = effectiveCategory === 'open' ? 31 : 34;

  if (profile.isDomicile && (profile.isSports || profile.isExServiceman)) {
    max = Math.max(max, 36);
  }
  return max;
}

function getDocumentChecklist(profile: CandidateProfile): string[] {
  const docs: string[] = [];

  if (!profile.isDomicile && profile.category !== 'open') {
    docs.push(
      'Non-Domicile Alert: Reserved category relaxations require a Maharashtra Domicile Certificate. Evaluated under Open category.'
    );
    return docs;
  }

  if (profile.isDomicile && profile.category !== 'open') {
    docs.push('Maharashtra Domicile Certificate is mandatory to claim age & category relaxation.');
  }

  if (profile.isDomicile && NCL_CATEGORIES.includes(profile.category)) {
    docs.push('Valid Non-Creamy Layer (NCL) Certificate required for current financial year.');
  }

  if (profile.isDomicile && profile.category === 'ews') {
    docs.push('Valid Maharashtra State EWS Certificate required.');
  }

  if (profile.isPwd) {
    docs.push('UDID / Benchmark Disability Certificate (minimum 40% disability) required.');
  }

  if (profile.qualification === 'final_year') {
    docs.push('Provisional Degree / Final Marksheet required before the Mains application cutoff.');
  }

  return docs;
}

function formatSpan(y: number, m: number, d: number): string {
  const parts: string[] = [];
  if (y > 0) parts.push(`${y}y`);
  if (m > 0) parts.push(`${m}m`);
  if (y === 0 && d > 0) parts.push(`${d}d`); // Show days when under 1 year!
  return parts.length > 0 ? parts.join(' ') : '0d (On Cutoff Boundary)';
}

export function evaluateAllExams(
  profile: CandidateProfile,
  age: ExactAge,
  cutoffDate: Date
): ExamEvaluation[] {
  const standardMax = getStandardMaxAge(profile);
  const psiMax = getPsiMaxAge(profile);
  const baseDocs = getDocumentChecklist(profile);

  const dob = new Date(
    parseInt(profile.dobYear, 10),
    parseInt(profile.dobMonth, 10) - 1,
    parseInt(profile.dobDay, 10)
  );

  const isGrad = true;
  const isEng = profile.qualification === 'engineering';
  const isAgri = profile.qualification === 'agriculture' || profile.qualification === 'engineering';
  const isLaw = profile.qualification === 'law';

  const buildCard = (
    id: string,
    title: string,
    group: string,
    minAge: number,
    maxAge: number,
    degreeAllowed: boolean,
    requiredDegreeName: string,
    customNotes: string[],
    isGroupC = false
  ): ExamEvaluation => {
    const minEligibilityDate = new Date(dob.getFullYear() + minAge, dob.getMonth(), dob.getDate());
    const maxEligibilityDate = new Date(dob.getFullYear() + maxAge, dob.getMonth(), dob.getDate());

    if (!degreeAllowed) {
      return {
        id,
        title,
        group,
        status: 'ineligible',
        badgeText: `Requires ${requiredDegreeName}`,
        minAge,
        maxAge,
        yearsRemaining: 0,
        notes: customNotes,
        documents: [],
        showTypingLink: isGroupC,
      };
    }

    // 1. Check Under-Age down to the exact day
    if (cutoffDate < minEligibilityDate) {
      const wait = getDateDiff(cutoffDate, minEligibilityDate);
      return {
        id,
        title,
        group,
        status: 'ineligible',
        badgeText: `Under-age by ${formatSpan(wait.years, wait.months, wait.days)}`,
        minAge,
        maxAge,
        yearsRemaining: maxAge - minAge,
        notes: [
          `You turn ${minAge} on ${minEligibilityDate.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}. Try switching the Reference Cutoff Date above to a later month/year.`,
          ...customNotes,
        ],
        documents: baseDocs,
        showTypingLink: isGroupC,
      };
    }

    // 2. Check Over-Age down to the exact day
    if (cutoffDate > maxEligibilityDate) {
      const over = getDateDiff(maxEligibilityDate, cutoffDate);
      return {
        id,
        title,
        group,
        status: 'ineligible',
        badgeText: `Over-age by ${formatSpan(over.years, over.months, over.days)}`,
        minAge,
        maxAge,
        yearsRemaining: 0,
        notes: [
          `Your upper age limit (${maxAge} yrs) expired on ${maxEligibilityDate.toLocaleDateString(
            'en-IN',
            { day: 'numeric', month: 'short', year: 'numeric' }
          )}.`,
          ...customNotes,
        ],
        documents: [],
        showTypingLink: isGroupC,
      };
    }

    // 3. Eligible! Calculate exact remaining window
    const rem = getDateDiff(cutoffDate, maxEligibilityDate);
    return {
      id,
      title,
      group,
      status: isGroupC ? 'conditional' : 'eligible',
      badgeText: isGroupC ? 'Eligible (Requires Typing Cert)' : 'Eligible',
      minAge,
      maxAge,
      yearsRemaining: rem.years,
      notes: [
        `Exact Window Remaining: ${rem.years} Years, ${rem.months} Months, ${rem.days} Days (eligible until ${maxEligibilityDate.toLocaleDateString(
          'en-IN',
          { day: 'numeric', month: 'short', year: 'numeric' }
        )}).`,
        ...customNotes,
      ],
      documents: baseDocs,
      showTypingLink: isGroupC,
    };
  };

  const psiNotes: string[] = [];
  if (profile.gender === 'male') {
    psiNotes.push('Physical Standard: Minimum height 165 cm and chest 79 cm (+5 cm expansion) required.');
  } else if (profile.gender === 'female') {
    psiNotes.push('Physical Standard: Minimum height 157 cm required.');
  }
  if (profile.isPwd) {
    psiNotes.push('Candidates with benchmark physical disabilities are not eligible for uniformed PSI field duty.');
  }

  return [
    buildCard(
      'rajyaseva',
      'MPSC State Services (Rajyaseva)',
      'Group A & Group B Gazetted',
      19,
      standardMax,
      isGrad,
      'Any Graduate Degree',
      ['Covers Deputy Collector, DySP, Tahsildar, BDO, and Assistant Commissioner of State Tax.']
    ),
    buildCard(
      'combine-b',
      'MPSC Combined Non-Gazetted (ASO / STI / SR)',
      'Group B Non-Gazetted',
      19,
      standardMax,
      isGrad,
      'Any Graduate Degree',
      ['Note: ASO & STI require min 19 yrs; Sub-Registrar (SR) requires min 20 yrs.']
    ),
    buildCard(
      'psi',
      'MPSC Police Sub-Inspector (PSI)',
      'Group B Uniformed Service',
      19,
      psiMax,
      isGrad && !profile.isPwd,
      profile.isPwd ? 'Physical Fitness Standard' : 'Any Graduate Degree',
      psiNotes
    ),
    buildCard(
      'combine-c',
      'MPSC Combined Group C (Clerk-Typist & Tax Asst)',
      'Group C Non-Gazetted',
      19,
      standardMax,
      isGrad,
      'Any Graduate Degree',
      ['Mandatory Skill Test: Marathi Typing (30 WPM) and/or English Typing (40 WPM) in Remington Unicode.'],
      true
    ),
    buildCard(
      'engineering',
      'Maharashtra Engineering Services (MES)',
      'Group A & B Technical',
      19,
      standardMax,
      isEng,
      'Engineering Degree (BE/BTech)',
      ['Applicable for Civil, Mechanical, and Electrical Engineering cadres in PWD & WRD.']
    ),
    buildCard(
      'agri',
      'Maharashtra Agricultural Services',
      'Group A & B Technical',
      19,
      standardMax,
      isAgri,
      'Agriculture / Engineering Degree',
      ['Covers District Agricultural Officer and Technical Officer posts.']
    ),
    buildCard(
      'jmfc',
      'Maharashtra Judicial Services (JMFC)',
      'Group A Judicial',
      21,
      profile.isDomicile && profile.category !== 'open' ? 40 : 35,
      isLaw,
      'Bachelor of Laws (LLB)',
      ['Fresh Law Graduates limit is 25 yrs (Open) / 30 yrs (Reserved); Practicing Advocates up to 35/40 yrs.']
    ),
  ];
}