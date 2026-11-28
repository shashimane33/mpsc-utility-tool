import { describe, it, expect } from 'vitest';
import { calculateAgeOnCutoff, evaluateAllExams } from '@/utils/eligibilityEngine';
import { CandidateProfile } from '@/types/eligibility';

const makeProfile = (overrides: Partial<CandidateProfile> = {}): CandidateProfile => ({
  dobDay: '1',
  dobMonth: '1',
  dobYear: '2000',
  gender: 'male',
  isDomicile: true,
  category: 'open',
  isPwd: false,
  isExServiceman: false,
  isSports: false,
  isGovtOrOrphan: false,
  qualification: 'any_graduate',
  ...overrides,
});

const evaluateFor = (overrides: Partial<CandidateProfile>, cutoffDate: Date) => {
  const profile = makeProfile(overrides);
  const age = calculateAgeOnCutoff(profile.dobDay, profile.dobMonth, profile.dobYear, cutoffDate);
  if (!age) throw new Error('Expected valid age for test fixture');
  return evaluateAllExams(profile, age, cutoffDate);
};

const cardById = (cards: ReturnType<typeof evaluateAllExams>, id: string) => {
  const found = cards.find((c) => c.id === id);
  if (!found) throw new Error(`Missing card ${id}`);
  return found;
};

describe('calculateAgeOnCutoff', () => {
  it('computes exact years, months, and days with month/day borrowing', () => {
    const age = calculateAgeOnCutoff('20', '8', '1998', new Date(2026, 0, 1));
    expect(age).not.toBeNull();
    expect(age).toMatchObject({ years: 27, months: 4, days: 12 });
    expect(age!.decimalYears).toBeGreaterThan(27);
  });

  it('handles exact birthday and dob === cutoffDate boundaries', () => {
    expect(calculateAgeOnCutoff('1', '6', '2000', new Date(2026, 5, 1))).toMatchObject({
      years: 26,
      months: 0,
      days: 0,
      decimalYears: 26,
    });
    expect(calculateAgeOnCutoff('1', '1', '2026', new Date(2026, 0, 1))).toMatchObject({
      years: 0,
      months: 0,
      days: 0,
      decimalYears: 0,
    });
  });

  it('rejects invalid calendar dates, pre-1960 years, empty inputs, and future DOBs', () => {
    const cutoff = new Date(2026, 0, 1);
    expect(calculateAgeOnCutoff('30', '2', '2000', cutoff)).toBeNull();
    expect(calculateAgeOnCutoff('29', '2', '2001', cutoff)).toBeNull();
    expect(calculateAgeOnCutoff('29', '2', '2000', cutoff)).not.toBeNull();
    expect(calculateAgeOnCutoff('31', '4', '2000', cutoff)).toBeNull();
    expect(calculateAgeOnCutoff('1', '1', '1959', cutoff)).toBeNull();
    expect(calculateAgeOnCutoff('1', '1', '1960', cutoff)).not.toBeNull();
    expect(calculateAgeOnCutoff('2', '1', '2026', cutoff)).toBeNull();
    expect(calculateAgeOnCutoff('', '1', '2000', cutoff)).toBeNull();
  });
});

describe('evaluateAllExams', () => {
  it('evaluates all 7 cadres and enforces min age 19 (and 21 for JMFC) down to the exact day', () => {
    // 1 day before 19th birthday
    const under19 = evaluateFor({ dobDay: '2', dobMonth: '1', dobYear: '2007' }, new Date(2026, 0, 1));
    expect(under19).toHaveLength(7);
    expect(cardById(under19, 'rajyaseva')).toMatchObject({
      status: 'ineligible',
      badgeText: 'Under-age by 1d',
      minAge: 19,
    });

    // Exact 19th birthday
    const exact19 = evaluateFor({ dobDay: '1', dobMonth: '1', dobYear: '2007' }, new Date(2026, 0, 1));
    expect(cardById(exact19, 'rajyaseva').status).toBe('eligible');
    expect(cardById(exact19, 'combine-c')).toMatchObject({
      status: 'conditional',
      badgeText: 'Eligible (Requires Typing Cert)',
      showTypingLink: true,
    });

    // 1 day before 21st birthday for JMFC vs exact 21st birthday
    const under21Law = evaluateFor(
      { dobDay: '2', dobMonth: '1', dobYear: '2005', qualification: 'law' },
      new Date(2026, 0, 1)
    );
    expect(cardById(under21Law, 'jmfc')).toMatchObject({
      status: 'ineligible',
      badgeText: 'Under-age by 1d',
      minAge: 21,
    });

    const exact21Law = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '2005', qualification: 'law' },
      new Date(2026, 0, 1)
    );
    expect(cardById(exact21Law, 'jmfc').status).toBe('eligible');
  });

  it('enforces upper age boundaries for Open (38/31/35) and Reserved Domicile (43/34/40)', () => {
    // Exact 38th birthday for Open
    const open38 = evaluateFor({ dobDay: '1', dobMonth: '1', dobYear: '1988' }, new Date(2026, 0, 1));
    expect(cardById(open38, 'rajyaseva')).toMatchObject({
      status: 'eligible',
      maxAge: 38,
      yearsRemaining: 0,
    });
    expect(cardById(open38, 'psi')).toMatchObject({
      status: 'ineligible',
      maxAge: 31,
      badgeText: 'Over-age by 7y',
    });

    // 1 day past 38th birthday for Open -> Over-age by 1d
    const openOver38 = evaluateFor({ dobDay: '31', dobMonth: '12', dobYear: '1987' }, new Date(2026, 0, 1));
    expect(cardById(openOver38, 'rajyaseva')).toMatchObject({
      status: 'ineligible',
      badgeText: 'Over-age by 1d',
    });

    // Reserved + Domicile gets 43 / 34 / 40
    const obc43 = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '1983', category: 'obc', qualification: 'law' },
      new Date(2026, 0, 1)
    );
    expect(cardById(obc43, 'rajyaseva')).toMatchObject({ status: 'eligible', maxAge: 43 });
    expect(cardById(obc43, 'jmfc')).toMatchObject({ status: 'ineligible', maxAge: 40 });

    const sc34 = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '1992', category: 'sc' },
      new Date(2026, 0, 1)
    );
    expect(cardById(sc34, 'psi')).toMatchObject({ status: 'eligible', maxAge: 34 });
  });

  it('strips category and special relaxations when isDomicile is false', () => {
    const nonDomicile = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '1985', category: 'obc', isDomicile: false, isPwd: true },
      new Date(2026, 0, 1)
    );
    const rajyaseva = cardById(nonDomicile, 'rajyaseva');
    expect(rajyaseva.maxAge).toBe(38);
    expect(rajyaseva.status).toBe('ineligible');
    // Still evaluates PSI as ineligible for PwD
    expect(cardById(nonDomicile, 'psi').badgeText).toBe('Requires Physical Fitness Standard');

    const nonDomicileEligible = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '2000', category: 'obc', isDomicile: false },
      new Date(2026, 0, 1)
    );
    expect(cardById(nonDomicileEligible, 'rajyaseva').documents).toEqual([
      'Non-Domicile Alert: Reserved category relaxations require a Maharashtra Domicile Certificate. Evaluated under Open category.',
    ]);
  });

  it('applies Sports/Ex-Serviceman/GovtOrOrphan and PwD relaxations for Domicile candidates', () => {
    const sports = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '1990', isSports: true },
      new Date(2026, 0, 1)
    );
    expect(cardById(sports, 'rajyaseva').maxAge).toBe(43);
    expect(cardById(sports, 'psi')).toMatchObject({ status: 'eligible', maxAge: 36 });

    const govtOrphan = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '1990', isGovtOrOrphan: true },
      new Date(2026, 0, 1)
    );
    expect(cardById(govtOrphan, 'rajyaseva').maxAge).toBe(43);
    expect(cardById(govtOrphan, 'psi').maxAge).toBe(31);

    const pwd = evaluateFor(
      { dobDay: '1', dobMonth: '1', dobYear: '1981', isPwd: true },
      new Date(2026, 0, 1)
    );
    expect(cardById(pwd, 'rajyaseva')).toMatchObject({ status: 'eligible', maxAge: 45 });
    expect(cardById(pwd, 'psi')).toMatchObject({
      status: 'ineligible',
      badgeText: 'Requires Physical Fitness Standard',
    });
  });

  it('gates technical and judicial cadres by qualification and builds accurate document checklists', () => {
    const eng = evaluateFor({ qualification: 'engineering' }, new Date(2026, 0, 1));
    expect(cardById(eng, 'engineering').status).toBe('eligible');
    expect(cardById(eng, 'agri').status).toBe('eligible');
    expect(cardById(eng, 'jmfc').status).toBe('ineligible');

    const agri = evaluateFor({ qualification: 'agriculture' }, new Date(2026, 0, 1));
    expect(cardById(agri, 'agri').status).toBe('eligible');
    expect(cardById(agri, 'engineering').status).toBe('ineligible');

    const ewsFinal = evaluateFor(
      { category: 'ews', qualification: 'final_year', gender: 'female' },
      new Date(2026, 0, 1)
    );
    expect(cardById(ewsFinal, 'rajyaseva').documents).toEqual([
      'Maharashtra Domicile Certificate is mandatory to claim age & category relaxation.',
      'Valid Maharashtra State EWS Certificate required.',
      'Provisional Degree / Final Marksheet required before the Mains application cutoff.',
    ]);
    expect(cardById(ewsFinal, 'psi').notes.some((n) => n.includes('157 cm'))).toBe(true);
  });
});
