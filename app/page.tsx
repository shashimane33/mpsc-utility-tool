import Link from "next/link";
import { Crop, CalendarCheck, TrendingUp, Library, ClipboardCheck, Keyboard } from "lucide-react";

const tools = [
  {
    title: "Photo & Signature Resizer",
    description: "Exact KB and pixel dimensions required for MPSC form uploads.",
    href: "/photo-resizer",
    icon: Crop,
  },
  {
    title: "Typing Skill Simulator",
    description: "Practice Remington Unicode typing with strict 7% error limits.",
    href: "/typing-simulator",
    icon: Keyboard,
  },
  {
    title: "Eligibility Calculator",
    description: "Instantly check your age, category, and remaining attempts.",
    href: "/eligibility-calculator",
    icon: CalendarCheck,
  },
  {
    title: "Cut-Off History",
    description: "Analyze previous years' preliminary and mains cut-off marks.",
    href: "/cut-off-history",
    icon: TrendingUp,
  },
  {
    title: "OMR Sheet Generator",
    description: "Generate and print custom OMR sheets for offline practice.",
    href: "/omr-generator",
    icon: ClipboardCheck,
  },
  {
    title: "Booklist Directory",
    description: "Subject-wise curated booklists by previous year toppers.",
    href: "/booklist",
    icon: Library,
  },
];

export default function HomePage() {
  return (
    <main
      aria-label="MPSC Tools Homepage"
      // Reduced top and bottom padding significantly (from py-16/24 to py-8/12)
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
      suppressHydrationWarning
    >
      {/* Hero Section */}
      {/* Reduced bottom margin (from mb-16 to mb-10) to bring cards higher up */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        {/* Capped size at 5xl to prevent massive line wraps */}
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          All your <span className="text-brand">MPSC</span> utilities. Zero friction.
        </h1>
        {/* Reduced top margin and tightened text size */}
        <p className="mt-4 text-base md:text-lg text-muted leading-relaxed">
          Every utility you need for your exam prep, right at your fingertips. All are 100% FREE and easy to use! Resize photos, practice typing, calculate eligibility, and analyze cut-offs with just a few clicks.
        </p>
      </div>

      {/* Tools Grid */}
      <ul className="grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-2 lg:grid-cols-3">
        {tools.map(({ title, description, href, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-card p-8 transition-all duration-200 hover:-translate-y-1 hover:border-brand/30 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 group-hover:bg-brand transition-colors">
                  <Icon
                    className="h-6 w-6 text-brand group-hover:text-white transition-colors"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </div>
                <h2 className="text-xl font-bold text-ink">{title}</h2>
              </div>
              <p className="text-sm text-muted leading-relaxed">{description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}