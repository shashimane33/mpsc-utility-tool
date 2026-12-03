"use client";

import { useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { OnboardingModal } from "@/features/prep/components/OnboardingModal";
import {
  LayoutGrid,
  FileStack,
  SlidersHorizontal,
  BarChart2,
  AlertCircle,
  Bookmark,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

const STORAGE_KEY = "mpsc_prep_sidebar_collapsed";

const PREP_NAV_ITEMS = [
  { href: "/prep", label: "Overview", mobileLabel: "Overview", icon: LayoutGrid },
  {
    href: "/prep/previous-papers",
    label: "Previous Papers",
    mobileLabel: "Papers",
    icon: FileStack,
  },
  {
    href: "/prep/custom-practice",
    label: "Custom Practice",
    mobileLabel: "Custom",
    icon: SlidersHorizontal,
  },
  {
    href: "/prep/my-preparation",
    label: "My Preparation",
    mobileLabel: "My Prep",
    icon: BarChart2,
  },
  {
    href: "/prep/mistakes",
    label: "Mistake Notebook",
    mobileLabel: "Mistakes",
    icon: AlertCircle,
  },
  {
    href: "/prep/bookmarks",
    label: "Bookmarks",
    mobileLabel: "Bookmarks",
    icon: Bookmark,
  },
] as const;

const BREADCRUMB_TITLES: Record<string, string> = {
  "/prep/my-preparation": "My Preparation",
  "/prep/mistakes": "Mistake Notebook",
  "/prep/bookmarks": "Saved Bookmarks",
  "/prep/custom-practice": "Custom Practice",
  "/prep/profile": "My Profile",
  "/prep/previous-papers": "Previous Year Papers",
};

function isItemActive(pathname: string, href: string): boolean {
  if (href === "/prep") return pathname === "/prep";
  if (href === "/prep/previous-papers") {
    return (
      pathname.startsWith("/prep/previous-papers") ||
      (pathname.startsWith("/prep/") &&
        !pathname.startsWith("/prep/custom-practice") &&
        !pathname.startsWith("/prep/my-preparation") &&
        !pathname.startsWith("/prep/mistakes") &&
        !pathname.startsWith("/prep/bookmarks") &&
        !pathname.startsWith("/prep/profile"))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

const SIDEBAR_EVENT = "prep-sidebar-change";

function subscribeSidebar(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function PrepWorkspaceShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/prep";
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => false
  );

  const toggleCollapsed = useCallback(() => {
    const next = !getSidebarSnapshot();
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage access errors
    }
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }, []);

  const isExcluded =
    pathname.startsWith("/prep/attempts/") ||
    pathname === "/prep/sample" ||
    pathname.startsWith("/prep/sample/");

  if (isExcluded) {
    return <>{children}</>;
  }

  const normalizedPath = pathname.replace(/\/+$/, "") || "/prep";
  const breadcrumbLabel = BREADCRUMB_TITLES[normalizedPath] ?? null;

  return (
    <div className="bg-blueprint-light min-h-screen">
      {/* Mobile Sticky Edge-to-Edge Horizontal Pill Tab Bar */}
      <nav
        aria-label="MPSC Prep Navigation"
        className="sticky top-16 z-30 border-b border-slate-200/70 bg-[#FAF9F6]/90 backdrop-blur-md lg:hidden"
      >
        <div className="relative">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 py-2 pr-10">
            {PREP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#FF6B00] text-white shadow-xs"
                      : "bg-white/85 text-slate-700 ring-1 ring-slate-200/80 hover:bg-white hover:text-slate-950"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? "text-white" : "text-slate-400"
                    }`}
                  />
                  <span>{item.mobileLabel}</span>
                </Link>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            data-testid="prep-mobile-nav-fade"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#FAF9F6] via-[#FAF9F6]/80 to-transparent"
          />
        </div>
      </nav>

      {/* Desktop Collapsible Sidebar + Content */}
      <div className="mx-auto flex w-full max-w-7xl items-start gap-6 lg:px-6 xl:px-8">
        <aside
          aria-label="Prep Workspace Sidebar"
          className={`sticky top-20 mt-6 hidden shrink-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-2 shadow-2xs transition-[width] duration-200 lg:flex ${
            collapsed ? "w-16" : "w-60"
          }`}
        >
          <div className="mb-1.5 flex items-center justify-between px-1.5 py-1">
            {!collapsed && <BrandLogo variant="light" size="sm" />}
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className="ml-auto inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {collapsed ? (
                <ChevronsRight className="h-4 w-4" />
              ) : (
                <ChevronsLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav aria-label="Prep Sections" className="space-y-1">
            {PREP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                    collapsed ? "justify-center" : ""
                  } ${
                    active
                      ? "bg-orange-50 font-bold text-[#EA580C] ring-1 ring-orange-200/80"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#FF6B00]" : "text-slate-500"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          {breadcrumbLabel && (
            <nav
              aria-label="Breadcrumb"
              className="mx-auto max-w-6xl px-4 pt-4 text-xs font-medium text-slate-500 sm:px-6 sm:pt-5"
            >
              <Link href="/prep" className="hover:text-slate-900">
                MPSC Prep
              </Link>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-900">
                {breadcrumbLabel}
              </span>
            </nav>
          )}
          {children}
        </div>
      </div>
      <OnboardingModal />
    </div>
  );
}
