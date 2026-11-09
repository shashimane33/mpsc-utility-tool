import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-card text-ink">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="text-lg font-black tracking-tight text-ink">
                MPSC<span className="text-brand">.ai</span>
              </span>
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                Maharashtra Aspirant Suite
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-muted max-w-sm leading-relaxed">
              Precision client-side utilities and verified historical datasets built for Maharashtra Public Service Commission (Rajyaseva, Group B &amp; Group C) aspirants.
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>100% Browser Processing • Zero Server Uploads</span>
            </div>
          </div>

          {/* Core Exam Utilities (SEO Internal Link Mesh) */}
          <div className="md:col-span-4 space-y-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
              MPSC Exam Utilities &amp; Data Hubs
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold text-muted">
              <li>
                <Link href="/mpsc-cut-offs" className="hover:text-ink transition-colors">
                  MPSC Cut-Off Explorer
                </Link>
              </li>
              <li>
                <Link href="/mpsc-booklist" className="hover:text-ink transition-colors">
                  Topper Marathi Booklist
                </Link>
              </li>
              <li>
                <Link href="/omr-generator" className="hover:text-ink transition-colors">
                  Practice OMR PDF Sheet
                </Link>
              </li>
              <li>
                <Link href="/photo-resizer" className="hover:text-ink transition-colors">
                  Photo &amp; Sign Resizer
                </Link>
              </li>
              <li>
                <Link href="/typing-simulator" className="hover:text-ink transition-colors">
                  Remington Typing Test
                </Link>
              </li>
              <li>
                <Link href="/eligibility-calculator" className="hover:text-ink transition-colors">
                  Age Eligibility Calculator
                </Link>
              </li>
            </ul>
          </div>

          {/* Institutional & Legal */}
          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
              Platform &amp; Compliance
            </h2>
            <ul className="space-y-2 text-xs font-bold text-muted">
              <li>
                <Link href="/about" className="hover:text-ink transition-colors">
                  About MPSC.ai
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-ink transition-colors">
                  Contact &amp; Feedback
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-ink transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-of-service" className="hover:text-ink transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-muted">
          <p>© {new Date().getFullYear()} MPSC.ai. Independently engineered for Maharashtra civil services aspirants.</p>
          <p className="text-[11px]">
            Not affiliated with the official mpsc.gov.in portal. All cut-offs sourced from official result notifications.
          </p>
        </div>
      </div>
    </footer>
  );
}