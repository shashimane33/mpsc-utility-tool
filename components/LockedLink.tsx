"use client";

import { useRef, useState, type ComponentProps, type MouseEvent } from "react";
import Link from "next/link";

type LinkProps = ComponentProps<typeof Link>;

interface LockedLinkProps extends LinkProps {
  pendingLabel?: string;
}

/**
 * Next.js Link wrapper with synchronous double-tap locking and an inline
 * spinner on slow networks, while preserving native anchor semantics.
 */
export function LockedLink({
  onClick,
  children,
  className = "",
  pendingLabel,
  ...rest
}: LockedLinkProps) {
  const lockedRef = useRef(false);
  const [navigating, setNavigating] = useState(false);

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    if (lockedRef.current) {
      e.preventDefault();
      return;
    }
    lockedRef.current = true;
    setNavigating(true);
    onClick?.(e);
  }

  return (
    <Link
      {...rest}
      onClick={handleClick}
      aria-busy={navigating || undefined}
      className={`${className} ${navigating ? "pointer-events-none opacity-80" : ""}`}
    >
      {navigating ? (
        <span className="inline-flex items-center gap-1.5">
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
          <span>{pendingLabel ?? children}</span>
        </span>
      ) : (
        children
      )}
    </Link>
  );
}
