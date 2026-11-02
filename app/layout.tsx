import { Inter } from "next/font/google";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import "./globals.css";
import Footer from "@/components/Footer";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: "MPSC.ai – Every tool you need for MPSC prep",
  description: "Fast, free utilities for MPSC and government exam aspirants.",
};

const tools = [
  { name: "Photo & Signature Resizer",  href: "/photo-resizer"         },
  { name: "Eligibility Calculator",     href: "/eligibility-calculator" },
  { name: "Cut-Off History",            href: "/cut-off-history"        },
  { name: "Booklist Directory",         href: "/booklist"               },
  { name: "OMR Sheet Generator",        href: "/omr-generator"          },
  { name: "Typing Skill Simulator",     href: "/typing-simulator"       },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      style={{ colorScheme: "light" }}
      suppressHydrationWarning
    >
      <body
        className={`${inter.className} bg-surface text-ink antialiased`}
        suppressHydrationWarning
      >
        {/* ── Sticky Nav ───────────────────────────────────────────── */}
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-card" 
                suppressHydrationWarning>
          <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8" 
                suppressHydrationWarning>

            <Link
              href="/"
              className="text-2xl font-extrabold tracking-tight text-ink"
            >
              <span className="text-brand">MPSC</span>.ai
            </Link>

            <div className="group relative">
              <button
                type="button"
                className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-semibold text-ink transition-colors hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                All Tools
                <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180 group-focus-within:rotate-180" />
              </button>

              <div className="invisible absolute right-0 top-full pt-2 opacity-0 transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <ul className="w-64 rounded-lg border border-slate-200 bg-card py-2 shadow-lg">
                  {tools.map((tool) => (
                    <li key={tool.href}>
                      <Link
                        href={tool.href}
                        className="block px-4 py-2 text-sm text-ink transition-colors hover:bg-surface hover:text-brand"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

          </nav>
        </header>

        <div>{children}</div>
        <Footer></Footer>
      </body>
    </html>
  );
}