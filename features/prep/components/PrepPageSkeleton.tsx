export function PrepPageSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading MPSC Prep page"
      className="mx-auto w-full max-w-6xl animate-pulse px-4 py-8 sm:px-6 sm:py-10"
    >
      {/* Header bar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="h-5 w-36 rounded-full bg-slate-200" />
        <div className="mt-4 h-8 w-2/3 max-w-md rounded-lg bg-slate-200" />
        <div className="mt-3 h-4 w-full max-w-xl rounded bg-slate-100" />
        <div className="mt-5 flex flex-wrap gap-3">
          <div className="h-10 w-40 rounded-xl bg-slate-200" />
          <div className="h-10 w-36 rounded-xl bg-slate-100" />
        </div>
      </div>

      {/* 3 KPI cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="h-3.5 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-7 w-16 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      {/* Content block */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="h-5 w-48 rounded bg-slate-200" />
        <div className="mt-4 space-y-3">
          <div className="h-14 w-full rounded-xl bg-slate-100" />
          <div className="h-14 w-full rounded-xl bg-slate-100" />
          <div className="h-14 w-full rounded-xl bg-slate-100" />
        </div>
      </div>
    </main>
  );
}
