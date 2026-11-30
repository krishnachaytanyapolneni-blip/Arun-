interface LumenLogoProps {
  className?: string;
}

export function LumenLogo({ className = "w-5 h-5" }: LumenLogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="6"
        className="fill-emerald-500/15 stroke-emerald-400/70"
        strokeWidth="1.5"
      />
      <path
        d="M12 6.5V17.5M6.5 12H17.5M8.2 8.2L15.8 15.8M15.8 8.2L8.2 15.8"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        className="text-emerald-400"
      />
    </svg>
  );
}
