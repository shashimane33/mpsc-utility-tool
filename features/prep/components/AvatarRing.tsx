import { AVATAR_PRESETS } from "@/features/prep/domain/profile";

interface AvatarRingProps {
  initials: string;
  avatarKey?: string | null;
  percent: number;
  size?: number;
  strokeWidth?: number;
  textClassName?: string;
}

export function AvatarRing({
  initials,
  avatarKey,
  percent,
  size = 36,
  strokeWidth = 3,
  textClassName = "text-xs",
}: AvatarRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const center = size / 2;

  const preset =
    AVATAR_PRESETS.find((p) => p.key === avatarKey) ?? AVATAR_PRESETS[0];

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#F97316"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className={`flex items-center justify-center rounded-full font-extrabold tracking-tight ${preset.bgClass} ${textClassName}`}
        style={{
          width: size - strokeWidth * 2 - 4,
          height: size - strokeWidth * 2 - 4,
        }}
      >
        {initials}
      </span>
    </span>
  );
}
