import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Bug, FileCheck2, Mail, Sparkles } from "lucide-react";
import { ContactInquiryForm } from "@/components/ContactInquiryForm";
import { SUPPORT_EMAIL } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact & Sponsorships | MPSC.ai",
  description:
    "Reach MPSC.ai for general support, PYQ or answer-key corrections, technical bug reports, and educational sponsorship inquiries.",
  alternates: { canonical: "https://mpsc.ai/contact" },
};

export default function ContactPage() {
  return (
    <div className="bg-blueprint-light min-h-screen">
      <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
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
              <span className="text-slate-900">Contact &amp; Sponsorships</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Typical Reply: 24–48 Hours</span>
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Contact &amp; Sponsorships
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Get in touch for general aspirant support, PYQ or answer-key
            corrections, bug reports, or academic sponsorships.
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Direct Channels */}
          <div className="space-y-4 lg:col-span-5">
            {/* General & PYQ Feedback */}
            <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
              <h2 className="text-base font-bold text-slate-900">
                Support &amp; PYQ Corrections
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                Email us for account/Prep workspace help, typing or photo-tool
                bugs, cut-off PDF updates, or Marathi/English question &amp;
                answer-key corrections.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                  <Bug className="h-3.5 w-3.5 text-[#ea580c]" aria-hidden="true" />
                  Bug Reports
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                  <FileCheck2
                    className="h-3.5 w-3.5 text-emerald-600"
                    aria-hidden="true"
                  />
                  PYQ &amp; Key Feedback
                </span>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    "[Support] MPSC.ai Inquiry"
                  )}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-100 sm:text-sm"
                >
                  <span className="truncate">{SUPPORT_EMAIL}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </section>

            {/* Sponsorships Obsidian Card */}
            <section className="space-y-3 rounded-2xl border border-slate-800 bg-[#0B0F19] p-5 text-slate-200 shadow-sm sm:p-6">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Academic Partnerships
                </span>
              </div>

              <h2 className="font-devanagari text-base font-bold text-white sm:text-lg">
                Coaching &amp; Publication Sponsorships (जाहिरात व भागीदारी)
              </h2>
              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                Feature MPSC Rajyaseva / Combined batches, test series, or
                standard reference books in clearly labeled study spaces without
                distracting active exam sessions.
              </p>

              <div className="border-t border-slate-800 pt-3">
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    "[Sponsorship] MPSC.ai Partnership Inquiry"
                  )}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 sm:text-sm"
                >
                  <span>Email Partnership Desk</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </section>
          </div>

          {/* Right Column: Interactive Inquiry Form */}
          <div className="lg:col-span-7">
            <ContactInquiryForm supportEmail={SUPPORT_EMAIL} />
          </div>
        </div>
      </main>
    </div>
  );
}
