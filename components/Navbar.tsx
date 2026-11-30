// components/Navbar.tsx
'use client';

import React, { useState } from 'react';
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
    Menu,
    X,
    Landmark,
} from 'lucide-react';

const NAV_ITEMS: Array<{
    href: string;
    label: string;
    icon: React.ElementType;
    accent?: boolean;
}> = [
    { href: '/prep', label: 'MPSC Prep', icon: BookOpenCheck, accent: true },
    { href: '/mpsc-cut-offs', label: 'Cut-Offs', icon: BarChart3 },
    { href: '/mpsc-booklist', label: 'Booklist', icon: BookMarked },
    { href: '/omr-generator', label: 'OMR Sheet', icon: FileText },
    { href: '/photo-resizer', label: 'Photo Resizer', icon: Crop },
    { href: '/typing-simulator', label: 'Typing Test', icon: Keyboard },
    { href: '/eligibility-calculator', label: 'Eligibility', icon: Calculator },
];

export default function Navbar() {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header className="sticky top-0 z-50 w-full overflow-x-clip border-b border-slate-200 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl min-w-0 items-center justify-between gap-2 px-4 sm:px-6 lg:px-6 xl:gap-3 xl:px-8">
                {/* Institutional Brand Identity */}
                <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs group-hover:scale-105 transition-transform">
                        <Landmark className="h-5 w-5" strokeWidth={2.3} />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-lg font-black tracking-tight text-slate-950">
                            MPSC<span className="text-amber-600">.ai</span>
                        </span>
                        {/* Hide decorative badge at lg/xl (1024px–1280px) so 7 nav links + Sign Out fit without clipping */}
                        <span className="hidden sm:inline-block lg:hidden 2xl:inline-block rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                            MAHARASHTRA
                        </span>
                    </div>
                </Link>

                {/* Core Prep Hub & 6 Utilities Directly Accessible */}
                <nav aria-label="Main Navigation" className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex xl:gap-1">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                            item.href === '/prep'
                                ? pathname === '/prep' || pathname.startsWith('/prep/')
                                : pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-xs transition-colors xl:px-2.5 ${isActive
                                        ? 'font-extrabold bg-amber-50 text-amber-900 border border-amber-200/80'
                                        : item.accent
                                            ? 'font-semibold text-amber-700 hover:bg-amber-50 hover:text-amber-900'
                                            : 'font-extrabold text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                                    }`}
                            >
                                <Icon
                                    className={`h-3.5 w-3.5 shrink-0 ${isActive || item.accent ? 'text-amber-600' : 'text-slate-500'
                                        }`}
                                />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Right-side Auth Action (Desktop) & Mobile Menu Trigger */}
                <div className="flex shrink-0 items-center gap-2">
                    <div className="hidden lg:flex shrink-0 items-center">
                        <AuthNavButton />
                    </div>
                    <button
                        type="button"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        aria-label="Toggle Menu"
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-navigation-drawer"
                        className="inline-flex lg:hidden items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
                    >
                        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </div>

            {/* Mobile Navigation Drawer */}
            {mobileOpen && (
                <div
                    id="mobile-navigation-drawer"
                    className="lg:hidden w-full overflow-x-clip border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-2 shadow-lg"
                >
                    <div className="grid grid-cols-2 gap-2">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const isActive =
                                item.href === '/prep'
                                    ? pathname === '/prep' || pathname.startsWith('/prep/')
                                    : pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className={`flex items-center gap-2 rounded-xl p-3 text-xs border ${isActive
                                            ? 'font-extrabold bg-amber-50 border-amber-200 text-amber-900'
                                            : item.accent
                                                ? 'font-semibold bg-amber-50/50 border-amber-200/80 text-amber-700'
                                                : 'font-extrabold bg-slate-50/70 border-slate-200/80 text-slate-800'
                                        }`}
                                >
                                    <Icon className="h-4 w-4 text-amber-600 shrink-0" />
                                    <span className="truncate">{item.label}</span>
                                </Link>
                            );
                        })}
                    </div>
                    <div className="pt-1">
                        <AuthNavButton variant="drawer" onNavigate={() => setMobileOpen(false)} />
                    </div>
                    <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 rounded-lg py-1.5 border border-emerald-200">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Browser-local utilities • Account-synced MPSC Prep</span>
                    </div>
                </div>
            )}
        </header>
    );
}