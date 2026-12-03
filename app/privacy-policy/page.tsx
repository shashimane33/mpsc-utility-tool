import type { Metadata } from "next";
import Link from "next/link";
import {
  Cookie,
  Database,
  HardDrive,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { SUPPORT_EMAIL } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy | MPSC.ai",
  description:
    "How MPSC.ai handles signed-in MPSC Prep account data while keeping photo, OMR, typing, and age utilities private on your device.",
  alternates: { canonical: "https://mpsc.ai/privacy-policy" },
};

export default function PrivacyPolicyPage() {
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
              <span className="text-slate-900">Privacy Policy</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Last Updated: December 2026</span>
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Privacy Policy
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            What MPSC.ai stores when you choose to sign in, and how our
            on-device utilities keep your files private.
          </p>
        </header>

        {/* Quick Summary Strip */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              On-Device Utilities
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">
              Photo &amp; Signature Resizer, OMR PDF Generator, Typing Simulator,
              and Age Eligibility work directly on your device - zero photo or
              form uploads.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0B0F19] p-4 text-slate-200 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-300">
              Optional Account Sync
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              Only when you sign in do we save your Prep attempts, Mistake
              Notebook, Bookmarks, and optional profile preferences across
              devices.
            </p>
          </div>
        </section>

        {/* Section 1: Signed-In Account & Prep Data */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <Database
              className="h-5 w-5 shrink-0 text-indigo-600"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900">
              1. Data Stored When You Sign In (MPSC Prep)
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            Signing in is optional for browsing papers, using utilities, or
            taking the 15-Minute Free Mock. When you create an account or sign in
            (via Google, Email OTP, or Email &amp; Password), we store only what
            is needed for your preparation workspace:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            <li>
              <strong className="text-slate-900">
                Account Sign-In Information:
              </strong>{" "}
              Your email address and sign-in details needed to authenticate your
              account and keep your workspace secure.
            </li>
            <li>
              <strong className="text-slate-900">
                Practice &amp; Mock Test Progress:
              </strong>{" "}
              Your mock tests, practice sessions, selected options, pause/resume
              progress, language preference (मराठी/EN), and score summaries.
            </li>
            <li>
              <strong className="text-slate-900">
                Mistake Notebook &amp; Bookmarks:
              </strong>{" "}
              Questions you bookmark and questions you missed or skipped so you
              can revise them later.
            </li>
            <li>
              <strong className="text-slate-900">
                Optional Profile Preferences:
              </strong>{" "}
              If you choose to fill out your profile, we store your full name,
              target exams, and optional fields you add (such as target attempt
              year, category, age, phone number, or avatar choice).
            </li>
          </ul>
        </section>

        {/* Section 2: On-Device Processing & Temporary Browser Storage */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <HardDrive
              className="h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900">
              2. On-Device Tools &amp; Temporary Browser Storage
            </h2>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            <li>
              <strong className="text-slate-900">
                Zero Server Uploads for Utilities:
              </strong>{" "}
              Cropping and compressing photos/signatures, generating practice
              OMR sheets, measuring typing speed, and checking age eligibility
              all stay on your device. Your images and personal dates are never
              uploaded to our servers.
            </li>
            <li>
              <strong className="text-slate-900">
                15-Minute Free Trial:
              </strong>{" "}
              You can take the free sample test without signing in or saving
              personal records to an account.
            </li>
            <li>
              <strong className="text-slate-900">
                Temporary Progress Protection:
              </strong>{" "}
              During an active test, your browser temporarily holds your unsaved
              answers on your device so brief mobile connection drops do not
              lose your work.
            </li>
          </ul>
        </section>

        {/* Section 3: Cookies, Sessions & No Data Selling */}
        <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <Cookie
              className="h-5 w-5 shrink-0 text-[#ea580c]"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-slate-900">
              3. Cookies, Sessions &amp; Strict No-Spam Commitment
            </h2>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            <li>
              <strong className="text-slate-900">
                Essential Session Cookies Only:
              </strong>{" "}
              When signed in, strictly necessary session cookies keep you logged
              in reliably across practice sessions and 60-minute mock exams. We
              do not use invasive third-party advertising trackers.
            </li>
            <li>
              <strong className="text-slate-900">
                No Sale of Data &amp; No Spam:
              </strong>{" "}
              We do <strong>not</strong> sell, rent, or share your email, phone
              number, profile details, or exam performance with third-party data
              brokers, advertisers, or coaching spammers.
            </li>
            <li>
              <strong className="text-slate-900">
                External Partner &amp; Bookstore Links:
              </strong>{" "}
              Clearly labeled educational sponsor cards or book links redirect
              to external sites governed by their own privacy policies.
            </li>
          </ul>
        </section>

        {/* Section 4: Account Control & Contact */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserCheck
                className="h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>Questions or Data Deletion Requests</span>
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              Contact{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-semibold text-[#ea580c] underline hover:text-amber-800"
              >
                {SUPPORT_EMAIL}
              </a>{" "}
              for privacy questions or account removal requests.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Contact Support</span>
          </Link>
        </section>
      </main>
    </div>
  );
}
