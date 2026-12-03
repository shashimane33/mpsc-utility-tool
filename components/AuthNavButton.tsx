"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getInitials } from "@/features/prep/domain/profile";
import { AvatarRing } from "@/features/prep/components/AvatarRing";
import {
  publishPrepMe,
  type PrepMePayload,
} from "@/features/prep/components/OnboardingModal";

interface AuthNavButtonProps {
  variant?: "header" | "drawer";
  onNavigate?: () => void;
}

interface ProfileSummaryState {
  completionPercent: number;
  displayName: string | null;
  avatarKey: string | null;
  avatarUrl: string | null;
}

const DEFAULT_PROFILE_SUMMARY: ProfileSummaryState = {
  completionPercent: 0,
  displayName: null,
  avatarKey: null,
  avatarUrl: null,
};

export function AuthNavButton({
  variant = "header",
  onNavigate,
}: AuthNavButtonProps = {}) {
  const pathname = usePathname();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [profileSummary, setProfileSummary] = useState<ProfileSummaryState>(
    DEFAULT_PROFILE_SUMMARY
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;

    async function hydrateProfileSummary() {
      if (typeof fetch !== "function") return;
      try {
        const res = await fetch("/api/prep/me", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as PrepMePayload;
        if (mounted) {
          setProfileSummary({
            completionPercent:
              typeof data.profileCompletionPercent === "number"
                ? data.profileCompletionPercent
                : 0,
            displayName: data.displayName ?? null,
            avatarKey: data.avatarKey ?? null,
            avatarUrl: data.user?.avatarUrl ?? null,
          });
          publishPrepMe(data);
        }
      } catch {
        // Ignore transient network errors for header indicator
      }
    }

    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      const email = data.user?.email ?? null;
      setUserEmail(email);
      if (email) {
        void hydrateProfileSummary();
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user?.email ?? null;
      setUserEmail(email);
      if (email) {
        void hydrateProfileSummary();
      } else {
        setProfileSummary(DEFAULT_PROFILE_SUMMARY);
        publishPrepMe(null);
        setMenuOpen(false);
      }
    });

    const handleProfileUpdated = (event: Event) => {
      const detail = (event as CustomEvent<Partial<ProfileSummaryState>>).detail;
      if (!detail) return;
      setProfileSummary((prev) => ({
        completionPercent:
          typeof detail.completionPercent === "number"
            ? detail.completionPercent
            : prev.completionPercent,
        displayName:
          detail.displayName !== undefined ? detail.displayName : prev.displayName,
        avatarKey:
          detail.avatarKey !== undefined ? detail.avatarKey : prev.avatarKey,
        avatarUrl:
          detail.avatarUrl !== undefined ? detail.avatarUrl : prev.avatarUrl,
      }));
    };

    window.addEventListener("prep-profile-updated", handleProfileUpdated);

    return () => {
      mounted = false;
      subscription.unsubscribe();
      window.removeEventListener("prep-profile-updated", handleProfileUpdated);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const isDrawer = variant === "drawer";
  const initials = getInitials(profileSummary.displayName, userEmail);
  const percent = profileSummary.completionPercent;

  if (userEmail) {
    if (isDrawer) {
      return (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <AvatarRing
              initials={initials}
              avatarKey={profileSummary.avatarKey}
              avatarUrl={profileSummary.avatarUrl}
              percent={percent}
              size={36}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {profileSummary.displayName || userEmail}
              </p>
              <p className="text-[11px] font-semibold text-[#F97316]">
                Profile {percent}% complete
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-semibold">
            <Link
              href="/prep/profile"
              onClick={onNavigate}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-800 hover:bg-slate-50"
            >
              My Profile
            </Link>
            <Link
              href="/prep/my-preparation"
              onClick={onNavigate}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-800 hover:bg-slate-50"
            >
              My Prep
            </Link>
            <Link
              href="/prep/bookmarks"
              onClick={onNavigate}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-800 hover:bg-slate-50"
            >
              Bookmarks
            </Link>
          </div>

          <form action="/api/auth/signout" method="post" className="min-w-0">
            <button
              type="submit"
              className="w-full shrink-0 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              Sign Out
            </button>
          </form>
        </div>
      );
    }

    return (
      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={`Account menu (${percent}% profile complete)`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className="flex items-center rounded-full p-0.5 transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
        >
          <AvatarRing
            initials={initials}
            avatarKey={profileSummary.avatarKey}
            avatarUrl={profileSummary.avatarUrl}
            percent={percent}
            size={36}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            aria-label="Account navigation"
            className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
          >
            <div className="rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="truncate text-xs font-bold text-slate-900">
                {profileSummary.displayName || userEmail}
              </p>
              {profileSummary.displayName && (
                <p className="truncate text-[11px] text-slate-500">{userEmail}</p>
              )}
              <div className="mt-2">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-slate-600">Profile {percent}% complete</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#F97316] transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-1.5 space-y-0.5">
              <Link
                href="/prep/profile"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-950"
              >
                My Profile
              </Link>
              <Link
                href="/prep/my-preparation"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-950"
              >
                My Preparation
              </Link>
              <Link
                href="/prep/bookmarks"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-950"
              >
                Bookmarks
              </Link>
            </div>

            <div className="my-1.5 border-t border-slate-100" />

            <form action="/api/auth/signout" method="post" className="min-w-0">
              <button
                type="submit"
                className="w-full shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
              >
                Sign Out
              </button>
            </form>
          </div>
        )}
      </div>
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
