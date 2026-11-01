import Link from "next/link";
import {
  Crop,
  CalendarCheck,
  TrendingUp,
  Library,
  ClipboardCheck,
  Keyboard,
} from "lucide-react";

const tools = [
  {
    title: "Photo & Signature Resizer",
    description: "Resize photos for forms",
    href: "/photo-resizer",
    icon: Crop,
  },
  {
    title: "Eligibility Calculator",
    description: "Check age and attempts",
    href: "/eligibility-calculator",
    icon: CalendarCheck,
  },
  {
    title: "Cut-Off History",
    description: "Previous years' cut-off marks",
    href: "/cut-off-history",
    icon: TrendingUp,
  },
  {
    title: "Booklist Directory",
    description: "Recommended books by subject",
    href: "/booklist",
    icon: Library,
  },
  {
    title: "OMR Sheet Generator",
    description: "Practice with printable sheets",
    href: "/omr-generator",
    icon: ClipboardCheck,
  },
  {
    title: "Typing Skill Simulator",
    description: "Build speed and accuracy",
    href: "/typing-simulator",
    icon: Keyboard,
  },
];

export default function HomePage() {
  return (
    <main
      aria-label="MPSC Tools Homepage"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
      suppressHydrationWarning
    >
      <h1 className="mx-auto max-w-6xl text-center text-4xl font-extrabold tracking-tight text-ink sm:text-3xl lg:text-5xl">
        Every tool you need for <span className="text-brand">MPSC</span> prep.
      </h1>

      <ul className="mt-14 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-2 lg:grid-cols-3">
        {tools.map(({ title, description, href, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full flex-col rounded-xl border border-slate-200 bg-card p-8 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Icon
                className="h-12 w-12 text-brand"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h2 className="mt-6 text-xl font-bold text-ink">{title}</h2>
              <p className="mt-2 text-sm text-muted">{description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}