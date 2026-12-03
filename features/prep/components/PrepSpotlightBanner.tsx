import Link from "next/link";

export function PrepSpotlightBanner() {
  return (
    <section
      aria-labelledby="mpsc-prep-spotlight-heading"
      className="mx-auto w-full max-w-6xl px-4 pt-2 pb-10 sm:px-6"
    >
      <div className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-900">
                New • Flagship Hub
              </span>
              <span className="text-xs font-medium text-slate-600">
                मागील वर्षांच्या प्रश्नपत्रिका आणि सराव
              </span>
            </div>

            <h2
              id="mpsc-prep-spotlight-heading"
              className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
            >
              MPSC Prep: Official Previous Year Papers &amp; Practice
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Solve verified MPSC PYQs in bilingual Marathi/English with official
              negative marking, subject-wise breakdowns, and Mistake Notebook
              tracking.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                Official PYQ Papers
              </span>
              <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                Custom Subject Practice
              </span>
              <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                Mistake Notebook &amp; Analytics
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
            <Link
              href="/prep/previous-papers"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#e56000]"
            >
              <span>Explore Previous Year Papers</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/prep"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              Open MPSC Prep Hub
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}