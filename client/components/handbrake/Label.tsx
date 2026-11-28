import { cn } from "@/lib/utils";

export function MonoLabel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "font-mono text-[11px] font-medium uppercase tracking-label text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}
