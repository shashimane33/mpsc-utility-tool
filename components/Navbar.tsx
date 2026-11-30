'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AuthNavButton } from '@/components/AuthNavButton';
import {
  BarChart3,
  BookMarked,
  FileText,
  Crop,
  Keyboard,
  Calculator,
  ShieldCheck,
  BookOpenCheck,
  ChevronDown,
  Menu,
  X,
  Landmark,
  Wrench,
} from 'lucide-react';

interface NavLinkItem {
  href: string;
  label: string;
  icon: React.ElementType;
  accent?: boolean;
}

const FREE_TOOLS_ITEMS: NavLinkItem[] = [
  { href: '/photo-resizer', label: 'Photo Resizer', icon: Crop },
  { href: '/omr-generator', label: 'OMR Sheet', icon: FileText },
  { href: '/typing-simulator', label: 'Typing Test', icon: Keyboard },
  { href: '/eligibility-calculator', label: 'Eligibility', icon: Calculator },
];

const MOBILE_NAV_ITEMS: NavLinkItem[] = [
  { href: '/prep', label: 'MPSC Prep', icon: BookOpenCheck, accent: true },
  { href: '/mpsc-cut-offs', label: 'Cut-Offs', icon: BarChart3 },
  { href: '/mpsc-booklist', label: 'Booklist', icon: BookMarked },
  ...FREE_TOOLS_ITEMS,
];

export default function Navbar() {
  const pathname = usePathname() ?? '';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toolsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolsOpen]);

  const isPrepActive = pathname === '/prep' || pathname.startsWith('/prep/');
  const isToolActive = FREE_TOOLS_ITEMS.some((item) => pathname === item.href);

  return (
    <header className="sticky top-0 z-50 w-full overflow-x-clip border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl min-w-0 items-center justify-between gap-2 px-4 sm:px-6 lg:px-6 xl:px-8">
        {/* Brand Identity */}
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs transition-transform group-hover:scale-105">
            <Landmark className="h-5 w-5" strokeWidth={2.3} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-black tracking-tight text-slate-950">
              MPSC<span className="text-amber-600">.ai</span>
            </span>
            <span className="hidden rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700 sm:inline-block lg:hidden 2xl:inline-block">
              MAHARASHTRA
            </span>
          </div>
        </Link>

        {/* Decluttered 4-Item Desktop Navigation */}
        <nav
          aria-label="Main Navigation"
          className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex xl:gap-2"
        >
          <Link
            href="/prep"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs transition-colors ${
              isPrepActive
                ? 'border border-amber-200/80 bg-amber-50 font-extrabold text-amber-900'
                : 'font-bold text-amber-700 hover:bg-amber-50 hover:text-amber-900'
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>MPSC Prep</span>
          </Link>

          {/* Free Tools Dropdown */}
          <div
            ref={toolsRef}
            className="relative"
            onMouseEnter={() => setToolsOpen(true)}
            onMouseLeave={() => setToolsOpen(false)}
          >
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen((prev) => !prev)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs transition-colors ${
                isToolActive
                  ? 'border border-amber-200/80 bg-amber-50 font-extrabold text-amber-900'
                  : 'font-extrabold text-slate-700 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Wrench
                className={`h-3.5 w-3.5 shrink-0 ${
                  isToolActive ? 'text-amber-600' : 'text-slate-500'
                }`}
              />
              <span>Free Tools</span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                  toolsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {toolsOpen && (
              <div
                role="menu"
                aria-label="Free Tools"
                className="absolute left-0 top-full z-50 w-52 pt-1.5"
              >
                <div className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  {FREE_TOOLS_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setToolsOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-amber-50 font-bold text-amber-900'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                        }`}
                      >
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-amber-600' : 'text-slate-500'
                          }`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/mpsc-cut-offs"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs transition-colors ${
              pathname === '/mpsc-cut-offs'
                ? 'border border-amber-200/80 bg-amber-50 font-extrabold text-amber-900'
                : 'font-extrabold text-slate-700 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <BarChart3
              className={`h-3.5 w-3.5 shrink-0 ${
                pathname === '/mpsc-cut-offs' ? 'text-amber-600' : 'text-slate-500'
              }`}
            />
            <span>Cut-Offs</span>
          </Link>

          <Link
            href="/mpsc-booklist"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs transition-colors ${
              pathname === '/mpsc-booklist'
                ? 'border border-amber-200/80 bg-amber-50 font-extrabold text-amber-900'
                : 'font-extrabold text-slate-700 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <BookMarked
              className={`h-3.5 w-3.5 shrink-0 ${
                pathname === '/mpsc-booklist' ? 'text-amber-600' : 'text-slate-500'
              }`}
            />
            <span>Booklist</span>
          </Link>
        </nav>

        {/* Right-side Auth Avatar / Sign In & Mobile Menu Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden shrink-0 items-center lg:flex">
            <AuthNavButton />
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="w-full space-y-2 overflow-x-clip border-t border-slate-200 bg-white px-4 pt-3 pb-5 shadow-lg lg:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/prep'
                  ? isPrepActive
                  : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${
                    isActive
                      ? 'border-amber-200 bg-amber-50 font-extrabold text-amber-900'
                      : item.accent
                        ? 'border-amber-200/80 bg-amber-50/50 font-semibold text-amber-700'
                        : 'border-slate-200/80 bg-slate-50/70 font-extrabold text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-amber-600" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
          <div className="pt-1">
            <AuthNavButton
              variant="drawer"
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
          <div className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 py-1.5 text-[11px] font-bold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Browser-local utilities • Account-synced MPSC Prep</span>
          </div>
        </div>
      )}
    </header>
  );
}
