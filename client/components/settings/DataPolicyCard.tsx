import { Check, X } from "lucide-react";
import { Panel } from "@/components/handbrake/Panel";

const STORED = [
  "Your wallet address, from a verified signature",
  "Display name and default network",
  "Private names for vault addresses",
];

const NEVER = [
  "Private keys or seed phrases",
  "Vault balances or ownership",
  "Withdrawal permissions or timers",
  "Guardian authorization",
];

export function DataPolicyCard() {
  return (
    <Panel title="What HandBrake stores">
      <div className="flex flex-col gap-5">
        <ul className="flex flex-col gap-2.5">
          {STORED.map((s) => (
            <li key={s} className="flex gap-2.5 text-[13.5px] text-bone">
              <Check className="mt-0.5 size-3.5 shrink-0 text-brake" strokeWidth={2.5} />
              {s}
            </li>
          ))}
        </ul>
        <div className="h-px bg-border" />
        <ul className="flex flex-col gap-2.5">
          {NEVER.map((s) => (
            <li key={s} className="flex gap-2.5 text-[13.5px] text-muted-foreground">
              <X className="mt-0.5 size-3.5 shrink-0 text-danger" strokeWidth={2.5} />
              {s}
            </li>
          ))}
        </ul>
        <p className="text-[12.5px] leading-relaxed text-subtle">
          Security state is read from the HandBrake program on Solana. Off-chain data is display
          only and can be deleted without affecting your vault.
        </p>
      </div>
    </Panel>
  );
}
