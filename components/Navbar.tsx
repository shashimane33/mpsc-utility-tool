// components/Navbar.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    ChevronDown,
    Crop,
    Keyboard,
    CalendarCheck,
    TrendingUp,
    ClipboardCheck,
    Library,
    ShieldCheck,
    Menu,
    X,
} from 'lucide-react';

const primaryNav = [
    { name: 'Cut-Off Explorer', href: '/mpsc-cut-offs', icon: TrendingUp },
    { name: 'Topper Booklist', href: '/mpsc-booklist', icon: Library },
    { name: 'OMR Generator', href: '/omr-generator', icon: ClipboardCheck },
    { name: 'Photo Resizer', href: '/photo-resizer', icon: Crop },
];

const allTools = [
    {
        name: 'Historical Cut-Off Explorer',
        desc: 'Multi-year Prelims & Mains merit vs. vacancies',
        href: '/mpsc-cut-offs',
        icon: TrendingUp,
        badge: 'Updated',
    },
    {
        name: 'Topper Marathi Booklist',
        desc: 'Standard Marathi reference books for MPSC',
        href: '/mpsc-booklist',
        icon: Library,
        badge: 'Marathi',
    },
    {
        name: 'Printable OMR Sheet Generator',
        desc: '50, 80 & 100-question A4 practice OMR PDFs',
        href: '/omr-generator',
        icon: ClipboardCheck,
        badge: 'A4 PDF',
    },
    {
        name: 'Photo & Signature Resizer',
        desc: 'Exact 20–50 KB & 3.5×4.5 cm portal compliance',
        href: '/photo-resizer',
        icon: Crop,
        badge: 'Popular',
    },
    {
        name: 'Remington Typing Simulator',
        desc: 'Marathi 30 WPM & English 40 WPM skill test',
        href: '/typing-simulator',
        icon: Keyboard,
        badge: null,
    },
    {
        name: 'Age & Category Eligibility Engine',
        desc: 'Age limit, attempts & reservation calculator',
        href: '/eligibility-calculator',
        icon: CalendarCheck,
        badge: null,
    },
];

export default function Navbar() {
    const pathname = usePathname();
    const [desktopOpen, setDesktopOpen] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    const desktopMenuRef = useRef<HTMLDivElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);

    // Automatically close both dropdowns whenever the route changes
    // This lets React immediately throw away the stale render pass and retry with the menus closed
    const [prevPathname, setPrevPathname] = useState(pathname);
    if (pathname !== prevPathname) {
        setPrevPathname(pathname);
        setDesktopOpen(false);
        setMobileOpen(false);
    }

    // Close menus on outside click or Escape key
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (desktopMenuRef.current && !desktopMenuRef.current.contains(e.target as Node)) {
                setDesktopOpen(false);
            }
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
                setMobileOpen(false);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setDesktopOpen(false);
                setMobileOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    return (
        <header
            className="sticky top-0 z-50 border-b border-slate-200 bg-card/95 backdrop-blur-md"
            suppressHydrationWarning
        >
            <nav
                aria-label="Global Navigation"
                className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
            >
                {/* Left: Brand Identity + Primary Utilities */}
                <div className="flex items-center gap-5 xl:gap-7">
                    <Link
                        href="/"
                        onClick={() => {
                            setDesktopOpen(false);
                            setMobileOpen(false);
                        }}
                        className="flex items-center gap-2.5 group shrink-0"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 256 256"
                            className="h-8 w-8 shadow-2xs transition-transform group-hover:scale-105"
                            aria-hidden="true"
                        >
                            <rect width="256" height="256" rx="56" fill="#FF6B00" />
                            <path
                                d="M 58 190 L 58 66 L 88 66 L 128 134 L 168 66 L 198 66 L 198 190 L 168 190 L 168 116 L 136 170 L 120 170 L 88 116 L 88 190 Z"
                                fill="#FFFFFF"
                            />
                        </svg>
                        <div className="flex items-baseline">
                            <span className="text-xl font-black tracking-tight text-ink">MPSC</span>
                            <span className="text-xl font-black tracking-tight text-brand">.ai</span>
                            <span className="ml-2 hidden sm:inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-muted border border-slate-200">
                                Maharashtra
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Direct Links */}
                    <div className="hidden lg:flex items-center gap-1">
                        {primaryNav.map(({ name, href, icon: Icon }) => {
                            const isActive = pathname === href;
                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${isActive
                                            ? 'bg-brand/10 text-brand font-extrabold'
                                            : 'text-ink hover:bg-slate-100'
                                        }`}
                                >
                                    <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-brand' : 'text-muted'}`} />
                                    {name}
                                </Link>
                            );
                        })}

                        {/* Desktop Mega-Dropdown (Right-aligned so it never overflows the right viewport edge) */}
                        <div
                            ref={desktopMenuRef}
                            className="relative ml-1"
                            onMouseEnter={() => setDesktopOpen(true)}
                            onMouseLeave={() => setDesktopOpen(false)}
                        >
                            <button
                                type="button"
                                aria-expanded={desktopOpen}
                                onClick={() => setDesktopOpen((prev) => !prev)}
                                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors focus:outline-none cursor-pointer ${desktopOpen ? 'bg-slate-100 text-ink' : 'text-ink hover:bg-slate-100'
                                    }`}
                            >
                                All 6 Utilities
                                <ChevronDown
                                    className={`h-3.5 w-3.5 text-muted transition-transform duration-150 ${desktopOpen ? 'rotate-180 text-ink' : ''
                                        }`}
                                />
                            </button>

                            {desktopOpen && (
                                <div className="absolute right-0 top-full pt-2 w-[560px] max-w-[calc(100vw-2rem)] z-50">
                                    <div className="rounded-2xl border border-slate-200 bg-card p-4 shadow-xl ring-1 ring-slate-900/5">
                                        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 px-1">
                                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
                                                Complete MPSC Aspirant Suite
                                            </span>
                                            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                                100% Free &amp; Ad-Light
                                            </span>
                                        </div>

                                        <ul className="grid grid-cols-2 gap-2">
                                            {allTools.map(({ name, desc, href, icon: Icon, badge }) => {
                                                const isActive = pathname === href;
                                                return (
                                                    <li key={href}>
                                                        <Link
                                                            href={href}
                                                            onClick={() => setDesktopOpen(false)}
                                                            className={`flex items-start gap-3 rounded-xl p-3 transition-all group/item ${isActive
                                                                    ? 'bg-brand/5 border border-brand/30'
                                                                    : 'hover:bg-surface border border-transparent hover:border-slate-200/80'
                                                                }`}
                                                        >
                                                            <div
                                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors mt-0.5 ${isActive
                                                                        ? 'border-brand bg-brand text-white'
                                                                        : 'border-slate-200 bg-surface text-ink group-hover/item:border-brand group-hover/item:bg-brand group-hover/item:text-white'
                                                                    }`}
                                                            >
                                                                <Icon className="h-4 w-4" />
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center justify-between gap-1.5">
                                                                    <span className="text-xs font-extrabold text-ink leading-snug">
                                                                        {name}
                                                                    </span>
                                                                    {badge && (
                                                                        <span className="shrink-0 rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-muted">
                                                                            {badge}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-[11px] font-medium text-muted mt-0.5 leading-snug">
                                                                    {desc}
                                                                </p>
                                                            </div>
                                                        </Link>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right: Genuine Privacy Badge & Controlled Mobile Menu */}
                <div className="flex items-center gap-3">
                    <div className="hidden xl:flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-900 shrink-0">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>100% Client-Side • Zero Data Uploads</span>
                    </div>

                    {/* Mobile Dropdown Trigger (State-controlled so it closes immediately on selection) */}
                    <div ref={mobileMenuRef} className="relative lg:hidden">
                        <button
                            type="button"
                            aria-expanded={mobileOpen}
                            aria-label="Toggle MPSC Tools Menu"
                            onClick={() => setMobileOpen((prev) => !prev)}
                            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${mobileOpen
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-300 bg-surface text-ink hover:bg-slate-100'
                                }`}
                        >
                            {mobileOpen ? (
                                <>
                                    <X className="h-3.5 w-3.5" />
                                    Close
                                </>
                            ) : (
                                <>
                                    <Menu className="h-3.5 w-3.5 text-brand" />
                                    All Tools
                                    <ChevronDown className="h-3.5 w-3.5 text-muted" />
                                </>
                            )}
                        </button>

                        {mobileOpen && (
                            <div className="absolute right-0 top-full mt-2 w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-card p-2.5 shadow-2xl ring-1 ring-slate-900/5 z-50">
                                <div className="mb-1.5 px-2.5 py-1 flex items-center justify-between border-b border-slate-100">
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                                        Select MPSC Utility
                                    </span>
                                    <span className="text-[10px] font-bold text-emerald-700">6 Free Tools</span>
                                </div>
                                <ul className="space-y-1">
                                    {allTools.map(({ name, desc, href, icon: Icon, badge }) => {
                                        const isActive = pathname === href;
                                        return (
                                            <li key={href}>
                                                <Link
                                                    href={href}
                                                    onClick={() => setMobileOpen(false)}
                                                    className={`flex items-start gap-3 rounded-xl px-3 py-2.5 text-xs transition-colors ${isActive
                                                            ? 'bg-brand/10 font-extrabold text-brand'
                                                            : 'font-bold text-ink hover:bg-surface'
                                                        }`}
                                                >
                                                    <Icon className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center justify-between gap-1.5">
                                                            <span className="font-extrabold text-ink truncate">{name}</span>
                                                            {badge && (
                                                                <span className="shrink-0 rounded bg-slate-100 border border-slate-200 px-1.5 py-0.2 text-[9px] font-extrabold uppercase text-muted">
                                                                    {badge}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="block text-[11px] font-medium text-muted truncate mt-0.5">
                                                            {desc}
                                                        </span>
                                                    </div>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </nav>
        </header>
    );
}