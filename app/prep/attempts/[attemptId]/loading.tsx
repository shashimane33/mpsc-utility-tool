export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading exam attempt"
      className="min-h-screen animate-pulse bg-slate-50 pb-16"
    >
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-6">
          <div className="space-y-1.5">
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="h-3 w-32 rounded bg-slate-100" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-16 rounded-lg bg-slate-200" />
            <div className="h-8 w-16 rounded-lg bg-slate-200" />
            <div className="h-8 w-16 rounded-lg bg-slate-200" />
          </div>
        </div>
      </div>

      <div className="mx-auto mt-4 grid max-w-7xl grid-cols-1 gap-6 px-3 sm:px-6 lg:grid-cols-[1fr_300px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="h-5 w-28 rounded bg-slate-200" />
          <div className="mt-4 h-5 w-full rounded bg-slate-200" />
          <div className="mt-2 h-5 w-4/5 rounded bg-slate-100" />
          <div className="mt-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 w-full rounded-xl bg-slate-100" />
            ))}
          </div>
        </div>
        <div className="hidden rounded-2xl border border-slate-200 bg-white p-4 lg:block">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="mt-4 grid grid-cols-5 gap-2">
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className="h-8 rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
