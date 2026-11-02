import { Inter } from "next/font/google";
import Link from "next/link";
import { ChevronDown, Grid3x3 } from "lucide-react";
import type { ReactNode } from "react";
import "./globals.css";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: "MPSC.ai – Every tool you need for MPSC prep",
  description: "Fast, free utilities for MPSC and government exam aspirants.",
};

const topTools = [
  { name: "PHOTO RESIZER", href: "/photo-resizer" },
  { name: "TYPING TEST", href: "/typing-simulator" },
  { name: "CUT-OFFS", href: "/cut-off-history" },
];

const allTools = [
  { name: "Photo & Signature Resizer", href: "/photo-resizer" },
  { name: "Typing Skill Simulator", href: "/typing-simulator" },
  { name: "Cut-Off History", href: "/cut-off-history" },
  { name: "Eligibility Calculator", href: "/eligibility-calculator" },
  { name: "Booklist Directory", href: "/booklist" },
  { name: "OMR Sheet Generator", href: "/omr-generator" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ colorScheme: "light" }} suppressHydrationWarning>
      <body className={`${inter.className} bg-surface text-ink antialiased`} suppressHydrationWarning>
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-card shadow-sm" suppressHydrationWarning>
          <nav className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link href="/" className="text-3xl font-black tracking-tighter text-ink flex items-center gap-1">
                <span className="text-brand">MPSC</span>.ai
              </Link>

              {/* Desktop Direct Links */}
              <div className="hidden lg:flex items-center gap-6">
                {topTools.map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    className="text-[13px] font-bold tracking-wide text-ink hover:text-brand transition-colors"
                  >
                    {tool.name}
                  </Link>
                ))}

                {/* All Tools Dropdown */}
                <div className="group relative">
                  <button
                    type="button"
                    className="flex items-center gap-1 text-[13px] font-bold tracking-wide text-ink hover:text-brand transition-colors focus:outline-none"
                  >
                    ALL TOOLS
                    <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
                  </button>
                  <div className="invisible absolute left-0 top-full pt-4 opacity-0 transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100">
                    <ul className="w-64 rounded-xl border border-slate-200 bg-card py-2 shadow-xl">
                      {allTools.map((tool) => (
                        <li key={tool.href}>
                          <Link
                            href={tool.href}
                            className="block px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-slate-50 hover:text-brand"
                          >
                            {tool.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Auth & Mobile Menu */}
            <div className="flex items-center gap-4">
              {/* <div className="hidden sm:flex items-center gap-3 border-r border-slate-200 pr-4 mr-1">
                <Link href="/" className="text-sm font-bold text-ink hover:text-brand px-3 py-2">
                  Login
                </Link>
                <Link href="/" className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-orange-600">
                  Sign up
                </Link>
              </div> */}
              <button className="lg:hidden text-ink p-1">
                <Grid3x3 className="h-7 w-7" />
              </button>
            </div>

          </nav>
        </header>

        <div>{children}</div>
        <Footer />
      </body>
    </html>
  );
}