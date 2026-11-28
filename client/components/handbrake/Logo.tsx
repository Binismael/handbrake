import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      aria-hidden="true"
      className={cn("h-6 w-7", className)}
    >
      <rect x="3" y="3" width="5" height="18" rx="2.5" className="fill-bone" />
      <rect
        x="15.5"
        y="3"
        width="5"
        height="18"
        rx="2.5"
        transform="rotate(28 18 12)"
        className="fill-brake"
      />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <span className="font-display text-[19px] font-semibold tracking-tight text-bone">
        handbrake
      </span>
    </span>
  );
}
