interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md";
  iconOnly?: boolean;
}

export function BrandLogo({
  variant = "light",
  size = "md",
  iconOnly = false,
}: BrandLogoProps) {
  const iconSize = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  const textSize = size === "sm" ? "text-base" : "text-lg";
  const mpscColor = variant === "dark" ? "text-white" : "text-slate-900";

  return (
    <span className="inline-flex shrink-0 items-center gap-2">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`${iconSize} shrink-0`}
      >
        <path
          d="M5 26V7.5L16 19.5L12.5 23.2L8.5 18.8V26H5Z"
          fill="#FF6B00"
        />
        <path
          d="M27 26V7.5L16 19.5L19.5 23.2L23.5 18.8V26H27Z"
          fill="#F59E0B"
        />
        <path
          d="M16 5L18.2 10.2L16 14.2L13.8 10.2L16 5Z"
          fill="#EA580C"
        />
      </svg>
      {!iconOnly && (
        <span className={`${textSize} font-black tracking-tight ${mpscColor}`}>
          MPSC<span className="font-semibold text-[#FF6B00]">.ai</span>
        </span>
      )}
    </span>
  );
}
