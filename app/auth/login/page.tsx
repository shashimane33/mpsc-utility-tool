import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/supabase/redirect";
import { AuthForm } from "@/features/prep/components/AuthForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In to MPSC Prep | MPSC.ai",
  description:
    "Sign in with Google, Email OTP, or password to save MPSC Previous Year Paper attempts, bookmarks, and Mistake Notebook progress.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const nextPath = sanitizeNextPath(next, "/prep");

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect(nextPath);
    }
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <div className="mb-6 text-center">
        <Link
          href="/prep"
          className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80"
        >
          MPSC Prep Account
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Sign in to MPSC.ai
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Sync your exam attempts, bookmarks, and Mistake Notebook across
          mobile and desktop.
        </p>
      </div>

      <AuthForm nextPath={nextPath} initialError={error} />

      <p className="mt-5 text-center text-xs text-slate-500">
        Browser utilities (Photo Resizer, OMR, Typing, Cut-Offs) remain usable
        without signing in.
      </p>
    </main>
  );
}