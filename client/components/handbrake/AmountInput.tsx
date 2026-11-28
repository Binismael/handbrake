import { cn } from "@/lib/utils";
import { formatSol, lamportsToInput } from "@/lib/solana";

export function AmountInput({
  id,
  value,
  onChange,
  max,
  maxLabel = "Available",
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  max?: bigint;
  maxLabel?: string;
  error?: string | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] text-muted-foreground">
          Amount
        </label>
        {max !== undefined && (
          <span className="font-mono text-[12px] text-subtle">
            {maxLabel} {formatSol(max)} SOL
          </span>
        )}
      </div>
      <div
        className={cn(
          "flex h-16 items-center gap-3 rounded-lg border bg-obsidian px-4 transition-colors focus-within:border-bone/30",
          error ? "border-danger" : "border-input",
        )}
      >
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(",", "."))}
          aria-invalid={!!error}
          className="min-w-0 flex-1 bg-transparent font-mono text-[28px] text-bone tabular outline-none placeholder:text-subtle"
        />
        <span className="font-mono text-[15px] text-muted-foreground">SOL</span>
        {max !== undefined && max > 0n && (
          <button
            type="button"
            onClick={() => onChange(lamportsToInput(max))}
            className="h-7 rounded-md border border-border px-2 font-mono text-[11px] uppercase tracking-label text-muted-foreground hover:border-bone/30 hover:text-bone"
          >
            Max
          </button>
        )}
      </div>
      {error && <p className="text-[12.5px] text-danger">{error}</p>}
    </div>
  );
}
