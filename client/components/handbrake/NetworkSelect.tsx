import { CLUSTERS, SELECTABLE_CLUSTERS, type ClusterId } from "@/lib/solana";
import { useHandbrake } from "@/lib/handbrake-context";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function NetworkSelect({ className }: { className?: string }) {
  const { cluster, setCluster } = useHandbrake();
  return (
    <Select value={cluster} onValueChange={(v) => setCluster(v as ClusterId)}>
      <SelectTrigger
        aria-label="Solana network"
        className={cn(
          "h-9 w-auto gap-2 border-border bg-transparent px-3 font-mono text-[12px] text-bone focus:ring-1 focus:ring-offset-0",
          className,
        )}
      >
        <span className="size-1.5 rounded-full bg-brake" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="border-border bg-popover">
        {SELECTABLE_CLUSTERS.map((id) => (
          <SelectItem key={id} value={id} className="font-mono text-[12px]">
            {CLUSTERS[id].label}
          </SelectItem>
        ))}
        <SelectItem value="mainnet-beta" disabled className="font-mono text-[12px]">
          Mainnet · after audit
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
