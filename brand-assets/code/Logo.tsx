// Handbrake logo. Use <Mark /> alone in tight spaces, <Logo /> in the header.
type Props = { size?: number; className?: string };

export function Mark({ size = 28, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="10 12 44 40" className={className} aria-hidden="true">
      <rect x="15" y="17" width="9" height="30" rx="4.5" fill="currentColor" />
      <g transform="rotate(24 36.5 45)">
        <rect x="32" y="17" width="9" height="30" rx="4.5" fill="#2FD48A" />
      </g>
    </svg>
  );
}

export function Logo({ size = 28, className }: Props) {
  return (
    <span className={`inline-flex items-center gap-2 text-bone ${className ?? ""}`} aria-label="Handbrake">
      <Mark size={size} />
      <span className="font-sans font-semibold tracking-tight" style={{ fontSize: size * 0.8 }}>
        handbrake
      </span>
    </span>
  );
}

export function StatusPill({ state }: { state: "pending" | "cancelled" | "executed" }) {
  const c = { pending: "text-amber border-amber", cancelled: "text-brake border-brake", executed: "text-muted border-muted" }[state];
  return (
    <span className={`num inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs uppercase ${c}`}>
      <span className="h-2 w-2 rounded-full bg-current" />
      {state}
    </span>
  );
}
