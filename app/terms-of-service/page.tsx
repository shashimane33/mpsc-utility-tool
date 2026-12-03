import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  FileWarning,
  Mail,
  Scale,
  ServerCrash,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { SUPPORT_EMAIL } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms of Service | MPSC.ai",
  description:
    "Terms of use, non-affiliation disclaimer, accuracy notice for PYQs/cut-offs/utilities, account rules, and limitation of liability for MPSC.ai.",
  alternates: { canonical: "https://mpsc.ai/terms-of-service" },
};

export default function TermsOfServicePage() {
  return (
    <div className="bg-blueprint-light min-h-screen">
      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        {/* Header */}
        <header className="border-b border-slate-200/80 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 transition-colors hover:text-slate-950"
              >
                <span aria-hidden="true">←</span>
                <span>Back to Home</span>
              </Link>
              <span aria-hidden="true" className="text-slate-300">
                /
              </span>
              <span className="text-slate-900">Terms of Service</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900">
              <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Last Updated: December 2026</span>
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Terms of Service
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Terms governing your use of MPSC.ai&apos;s PYQ practice workspace,
            aspirant utilities, and user accounts.
          </p>
        </header>

        {/* 1. Government Non-Affiliation Disclaimer */}
        <section
          aria-label="Non-affiliation disclaimer"
          className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5 shadow-2xs sm:p-6"
        >
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B0F19] text-amber-400">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-950 sm:text-lg">
                1. Non-Affiliation with Government Bodies
              </h2>
              <p className="text-xs leading-relaxed text-slate-800 sm:text-sm">
                MPSC.ai is an independent educational platform. We are{" "}
                <strong className="underline">not</strong> affiliated with,
                endorsed by, authorized by, or officially connected to the{" "}
                <strong>Maharashtra Public Service Commission (MPSC)</strong>,
                MahaOnline, or the Government of Maharashtra. Always verify
                official exam notifications, syllabi, and final keys at{" "}
                <a
                  href="https://mpsc.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-amber-900 underline hover:text-amber-700"
                >
                  mpsc.gov.in
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* 2. Informational & Practice Nature */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-indigo-600"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900">
              2. Informational Nature &amp; Applicant Verification
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            All PYQ practice sets, answer keys, Mistake Notebook analytics,
            historical cut-off datasets, booklists, and browser utilities (Photo
            &amp; Signature Resizer, OMR PDF Generator, Remington Typing
            Simulator, Age Eligibility Calculator) are provided on an
            &ldquo;as is&rdquo; basis strictly for study and convenience.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            <li>
              <strong className="text-slate-900">
                PYQ Practice &amp; Answer Keys:
              </strong>{" "}
              While questions and final keys are curated from official MPSC
              question papers and answer keys, transcription errors can occur.
              Report discrepancies via{" "}
              <Link
                href="/contact"
                className="font-semibold text-[#ea580c] underline"
              >
                Contact &amp; Sponsorships
              </Link>
              .
            </li>
            <li>
              <strong className="text-slate-900">
                Eligibility &amp; Cut-Offs:
              </strong>{" "}
              Reservation rules, attempt limits, and upper-age relaxations
              change via Government Resolutions (GRs). Always confirm eligibility
              against the official PDF advertisement for your exam year.
            </li>
            <li>
              <strong className="text-slate-900">
                Application Photos &amp; Typing Practice:
              </strong>{" "}
              It is your responsibility to preview resized photo/signature files
              on{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                mpsconline.gov.in
              </code>{" "}
              before final submission. Passing mock typing tests does not
              guarantee qualification in official MPSC skill tests.
            </li>
          </ul>
        </section>

        {/* 3. Account Responsibilities */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <UserCheck
              className="h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900">
              3. Account Responsibilities
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            If you create or sign in to a MPSC Prep account, you are responsible
            for keeping your login credentials and email OTP access secure,
            providing accurate optional profile details if entered, and using
            your account solely for personal preparation.
          </p>
        </section>

        {/* 4. Acceptable Use & Infrastructure Protection */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <ServerCrash
              className="h-5 w-5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900">
              4. Acceptable Use &amp; Fair Access
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            MPSC.ai is intended strictly for personal, non-commercial study.
            Automated scraping, bulk downloading, or bot access of question
            papers, typing passages, or cut-off records, as well as any attempt
            to bypass login checks, exam timers, or platform security
            protections, is prohibited and may result in rate-limiting or
            account suspension.
          </p>
        </section>

        {/* 5. Limitation of Liability */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <FileWarning
              className="h-5 w-5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900">
              5. Limitation of Liability
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            To the fullest extent permitted by applicable law, MPSC.ai and its
            maintainers shall not be liable for any direct, indirect,
            incidental, or consequential damages arising from use of or
            inability to use the site, including rejected exam applications,
            eligibility miscalculations, temporary downtime, or lost attempt
            history.
          </p>
        </section>

        {/* Contact Strip */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Mail
                className="h-4 w-4 shrink-0 text-[#ea580c]"
                aria-hidden="true"
              />
              <span>Questions Regarding These Terms?</span>
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              Email{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-semibold text-[#ea580c] underline hover:text-amber-800"
              >
                {SUPPORT_EMAIL}
              </a>{" "}
              or submit an inquiry on our contact page.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            Go to Contact Page
          </Link>
        </section>
      </main>
    </div>
  );
}
