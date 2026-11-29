import Link from "next/link";

interface PaperLaunchActionsProps {
  canonicalPath: string;
  isAuthenticated: boolean;
  isFeatureEnabled: boolean;
}

export function PaperLaunchActions({
  canonicalPath,
  isAuthenticated,
  isFeatureEnabled,
}: PaperLaunchActionsProps) {
  if (!isFeatureEnabled) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        Previous Year Paper attempts are temporarily paused for maintenance.
      </div>
    );
  }

  if (!isAuthenticated) {
    const loginHref = `/auth/login?next=${encodeURIComponent(canonicalPath)}`;

    return (
      <div className="mt-6 border-t border-slate-100 pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href={loginHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#e56000]"
          >
            <span>Sign in to Start Exam Mode</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href={loginHref}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Sign in for Practice Mode
          </Link>
        </div>
        <p className="mt-2.5 text-xs text-slate-500">
          Free account required to save timed attempts, negative-marking scores,
          and Mistake Notebook history.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 border-t border-slate-100 pt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex cursor-not-allowed items-center justify-center rounded-xl bg-[#FF6B00]/75 px-5 py-3 text-sm font-semibold text-white"
        >
          Start Exam Mode (Engine in Phase 5)
        </button>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex cursor-not-allowed items-center justify-center rounded-xl bg-slate-900/75 px-5 py-3 text-sm font-semibold text-white"
        >
          Start Practice Mode (Engine in Phase 5)
        </button>
      </div>
      <p className="mt-2.5 text-xs font-medium text-emerald-700">
        Signed in — your account is ready to launch attempts once the Attempt
        Engine is enabled.
      </p>
    </div>
  );
}
