import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export function DevDataBadge({ className }: { className?: string }) {
  return (
    <span
      title="Development data. Not read from Solana."
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded border border-solana/40 bg-solana/10 px-1.5 font-mono text-[10px] font-medium uppercase tracking-label text-solana",
        className,
      )}
    >
      <FlaskConical className="size-3" />
      Dev data
    </span>
  );
}
