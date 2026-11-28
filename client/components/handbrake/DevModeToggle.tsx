import { Switch } from "@/components/ui/switch";
import { useHandbrake } from "@/lib/handbrake-context";
import { useQueryClient } from "@tanstack/react-query";
import { resetDevAdapter } from "@/lib/solana";

export function DevModeToggle() {
  const { devMode, setDevMode } = useHandbrake();
  const qc = useQueryClient();
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-obsidian/50 p-3">
      <Switch
        checked={devMode}
        onCheckedChange={(on) => {
          if (!on) resetDevAdapter();
          setDevMode(on);
          qc.removeQueries({ queryKey: ["vault"] });
        }}
        className="mt-0.5 data-[state=checked]:bg-solana data-[state=unchecked]:bg-graphite"
      />
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-bone">Development data</span>
        <span className="mt-0.5 block text-[11.5px] leading-snug text-muted-foreground">
          Preview the interface with labelled fixtures. Nothing is read from Solana.
        </span>
      </span>
    </label>
  );
}
