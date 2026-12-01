import Link from "next/link";
import { ShieldCheck } from "lucide-react";

interface UtilityPageHeaderProps {
  title: string;
  subtitle: string;
  badge: string;
  badgeVariant?: "local" | "verified";
  titleClassName?: string;
}

export function UtilityPageHeader({
  title,
  subtitle,
  badge,
  badgeVariant = "local",
  titleClassName = "",
}: UtilityPageHeaderProps) {
  const pillStyle =
    badgeVariant === "local"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : "border-amber-200 bg-amber-50 text-amber-900";

  return (
    <header className="border-b border-slate-200/80 pb-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-950"
        >
          <span aria-hidden="true">←</span>
          <span>Back to Home</span>
        </Link>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${pillStyle}`}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{badge}</span>
        </span>
      </div>

      <h1
        className={`mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl ${titleClassName}`}
      >
        {title}
      </h1>
      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
        {subtitle}
      </p>
    </header>
  );
}
