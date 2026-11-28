import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { getDevScenario, resetDevAdapter, type DevScenario } from "@/lib/solana";
import { cn } from "@/lib/utils";

const SCENARIOS: { id: DevScenario; label: string }[] = [
  { id: "seeded", label: "Seeded vault" },
  { id: "empty", label: "Fresh start" },
];

export function DevScenarioControls() {
  const qc = useQueryClient();
  const [current, setCurrent] = useState<DevScenario>(getDevScenario);

  const reset = (id: DevScenario) => {
    resetDevAdapter(id);
    setCurrent(id);
    for (const key of ["vault", "withdrawals", "activity"]) qc.invalidateQueries({ queryKey: [key] });
  };

  return (
    <div className="flex items-center gap-1">
      <RotateCcw className="mr-1 size-3 text-solana" />
      {SCENARIOS.map((s) => (
        <button
          key={s.id}
          onClick={() => reset(s.id)}
          title={`Reset development data: ${s.label}`}
          className={cn(
            "h-6 rounded px-2 font-mono text-[11px] transition-colors",
            current === s.id ? "bg-solana/20 text-solana" : "text-solana/70 hover:bg-solana/10 hover:text-solana",
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
