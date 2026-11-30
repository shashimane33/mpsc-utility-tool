"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthNavButtonProps {
  variant?: "header" | "drawer";
  onNavigate?: () => void;
}

export function AuthNavButton({
  variant = "header",
  onNavigate,
}: AuthNavButtonProps = {}) {
  const pathname = usePathname();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) {
        setUserEmail(data.user?.email ?? null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const isDrawer = variant === "drawer";

  if (userEmail) {
    return (
      <form
        action="/api/auth/signout"
        method="post"
        className={
          isDrawer
            ? "flex w-full min-w-0 items-center justify-between gap-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2"
            : "flex shrink-0 items-center gap-2"
        }
      >
        <span
          title={userEmail}
          className={
            isDrawer
              ? "min-w-0 flex-1 truncate text-xs font-medium text-slate-700"
              : "hidden max-w-[120px] truncate text-xs font-medium text-slate-600 2xl:inline"
          }
        >
          {userEmail}
        </span>
        <button
          type="submit"
          className="shrink-0 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
        >
          Sign Out
        </button>
      </form>
    );
  }

  const nextParam =
    pathname && pathname.startsWith("/prep")
      ? `?next=${encodeURIComponent(pathname)}`
      : "";

  return (
    <Link
      href={`/auth/login${nextParam}`}
      onClick={onNavigate}
      className={
        isDrawer
          ? "flex w-full items-center justify-center whitespace-nowrap rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          : "inline-flex shrink-0 items-center whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
      }
    >
      Sign In
    </Link>
  );
}